"""Motor de Asset Allocation dinámico y backtest walk-forward.

Regla de causalidad: toda decisión con fecha t se calcula con `precios.loc[:t]` y
recién genera retorno a partir de la rueda siguiente. El filtro de tendencia, además, recuerda
su estado del cierre de mes anterior, que también sale de precios hasta esa fecha.
"""

from __future__ import annotations

import itertools
from collections.abc import Callable, Mapping, Sequence
from functools import lru_cache
from pathlib import Path
from types import MappingProxyType
from typing import NamedTuple

import numpy as np
import pandas as pd

RUTA_PRECIOS = Path(__file__).resolve().parent / "data" / "prices.parquet"

# --- Universo ----------------------------------------------------------------

# 24 ETFs en dólares. Cada uno entra al ranking recién cuando junta 200 ruedas propias.
CLASES = {
    # Renta variable: EE.UU., desarrollados, emergentes y sectores
    **dict.fromkeys(["SPY", "QQQ", "IWM", "VTV", "EFA", "VGK", "EWJ", "EEM", "FXI", "XLV", "XLE", "XLF"], "renta_variable"),
    # Renta fija: Tesoro, inflación, corporativos, high yield y deuda emergente en USD
    **dict.fromkeys(["TLT", "IEF", "IEI", "TIP", "LQD", "HYG", "EMB"], "renta_fija"),
    # Cobertura: oro, plata, materias primas e inmuebles
    **dict.fromkeys(["GLD", "SLV", "DBC", "VNQ"], "cobertura"),
    "SHY": "liquidez",
}
UNIVERSO = list(CLASES)
REFUGIO = "SHY"
# El refugio no compite en el ranking: por su volatilidad mínima se llevaría casi todo.
ACTIVOS_RIESGO = [t for t in UNIVERSO if t != REFUGIO]
RENTA_VARIABLE = [t for t, clase in CLASES.items() if clase == "renta_variable"]
REFERENCIA_REGIMEN = "SPY"
# Las mismas listas como posiciones y máscaras sobre UNIVERSO, para el cálculo numérico.
_POSICION = {t: i for i, t in enumerate(UNIVERSO)}
_ES_RIESGO = np.array([t != REFUGIO for t in UNIVERSO])
_ES_RENTA_VARIABLE = np.array([CLASES[t] == "renta_variable" for t in UNIVERSO])

# --- Parámetros --------------------------------------------------------------

DIAS_ANIO = 252
VENTANA_TENDENCIA = 200
VENTANA_VOL = 63
MAX_HUECO = 5  # ruedas sin dato que se completan con el último precio conocido
COSTO_BPS = 10.0
BANDA_NO_OPERACION = 0.05  # un cambio de peso menor a esto no se opera
TOLERANCIA = 1e-12  # holgura numérica al comparar contra los topes
MIN_ACTIVOS_INICIO = 5  # el backtest arranca cuando hay al menos 5 activos de riesgo con historia
REZAGO = 1  # ruedas entre la señal (cierre de t) y la operación
VENTANA_TENDENCIA_MEDIA = 126  # segunda media del filtro de tendencia escalonado (unos seis meses)
HISTERESIS = 0.02  # el precio tiene que alejarse más de 2% de una media para que su lectura cambie de lado
PISO_OPERATIVO = 0.02  # ninguna posición de riesgo queda por debajo de 2%: lo que no llega va a SHY
# Presupuesto estratégico fuera de la renta variable: un tercio a alternativos, hasta 10%; el resto a renta fija.
FRACCION_ALTERNATIVOS = 1 / 3
TOPE_ALTERNATIVOS = 0.10
_MASCARAS_CLASE_RIESGO = [
    np.array([CLASES[t] == clase for t in UNIVERSO]) for clase in ("renta_variable", "renta_fija", "cobertura")
]

# Carteras de referencia: pesos fijos, rebalanceados en las mismas fechas que la estrategia.
BENCHMARKS = {
    "60_40": {"SPY": 0.60, "IEF": 0.40},
    "spy": {"SPY": 1.00},
}

# Episodios del stress test: primer y último día calendario de cada ventana.
CRISIS = {
    "crisis_2008": ("2007-10-01", "2009-03-31"),
    "covid_2020": ("2020-02-01", "2020-03-31"),
    "tasas_2022": ("2022-01-01", "2022-10-31"),
}

# --- Formulario --------------------------------------------------------------
# Espejo de src/data/perfilador.js: mismos ids, mismo orden, respuesta = índice 0 a 3.

PREGUNTAS = ["objetivo", "horizonte", "caida", "experiencia", "liquidez", "ingresos", "capital"]
PREGUNTAS_CON_PUNTAJE = PREGUNTAS[:-1]  # "capital" no suma puntaje

# (puntaje máximo, perfil, vol_target, max_equity, max_single_asset)
PERFILES = [
    (11, "conservador", 0.06, 0.25, 0.25),
    (17, "moderado", 0.10, 0.55, 0.30),
    (24, "agresivo", 0.15, 0.85, 0.40),
]

# Topes de idoneidad: {pregunta: {índice de respuesta: (tope vol_target, tope max_equity)}}.
# Manda siempre el más estricto entre el perfil y los topes; None = no limita.
TOPES = {
    "objetivo": {0: (0.05, 0.20), 1: (0.08, 0.35), 2: (0.12, 0.65)},
    "horizonte": {0: (0.04, 0.10), 1: (0.08, 0.35), 2: (0.12, 0.65)},
    "caida": {0: (0.05, 0.20), 1: (0.08, 0.40)},
    "experiencia": {0: (None, 0.40), 1: (None, 0.60)},
    "liquidez": {0: (0.05, 0.20), 1: (0.09, 0.45)},
    "ingresos": {0: (0.10, 0.50)},
}


def _leer_respuestas(form_data) -> dict[str, int]:
    """Acepta {"respuestas": [...]}, {"respuestas": {id: índice}} o {id: índice}."""
    datos = form_data
    if isinstance(datos, Mapping) and "respuestas" in datos:
        datos = datos["respuestas"]

    if isinstance(datos, Mapping):
        faltan = [p for p in PREGUNTAS_CON_PUNTAJE if p not in datos]
        if faltan:
            raise ValueError(f"Faltan respuestas: {', '.join(faltan)}")
        respuestas = {p: datos[p] for p in PREGUNTAS if p in datos}
    elif isinstance(datos, Sequence) and not isinstance(datos, str):
        if len(datos) != len(PREGUNTAS):
            raise ValueError(f"Se esperaban {len(PREGUNTAS)} respuestas y llegaron {len(datos)}")
        respuestas = dict(zip(PREGUNTAS, datos))
    else:
        raise ValueError("form_data debe contener las respuestas como lista o diccionario")

    for pregunta, valor in respuestas.items():
        if isinstance(valor, bool) or not isinstance(valor, (int, np.integer)) or not 0 <= valor <= 3:
            raise ValueError(f"Respuesta inválida en '{pregunta}': {valor!r} (se espera un entero de 0 a 3)")
    return {p: int(v) for p, v in respuestas.items()}


def map_form_to_constraints(form_data) -> dict:
    """Traduce las respuestas del perfilador a restricciones numéricas de cartera."""
    respuestas = _leer_respuestas(form_data)
    puntaje = sum(respuestas[p] + 1 for p in PREGUNTAS_CON_PUNTAJE)
    perfil, vol_base, equity_base, max_single = next(
        (nombre, vol, equity, single) for maximo, nombre, vol, equity, single in PERFILES if puntaje <= maximo
    )

    vol_target, max_equity = vol_base, equity_base
    ajustes = []
    for pregunta, topes in TOPES.items():
        tope_vol, tope_equity = topes.get(respuestas[pregunta], (None, None))
        limita_vol = tope_vol is not None and tope_vol < vol_base
        limita_equity = tope_equity is not None and tope_equity < equity_base
        if limita_vol:
            vol_target = min(vol_target, tope_vol)
        if limita_equity:
            max_equity = min(max_equity, tope_equity)
        if limita_vol or limita_equity:
            ajustes.append(
                {
                    "pregunta": pregunta,
                    "respuesta": respuestas[pregunta],
                    "tope_vol_target": tope_vol if limita_vol else None,
                    "tope_max_equity": tope_equity if limita_equity else None,
                }
            )

    return {
        "vol_target": vol_target,
        "max_equity": max_equity,
        "max_single_asset": max_single,
        "puntaje": puntaje,
        "perfil": perfil,
        "ajustes": ajustes,
    }


@lru_cache(maxsize=1)
def limites_posibles() -> tuple[tuple[float, float, float], ...]:
    """Todas las combinaciones (vol_target, max_equity, max_single_asset) que puede dar el formulario.

    De la más frecuente a la menos frecuente entre las respuestas posibles, que es el orden en que
    conviene tenerlas listas. "capital" no puntúa ni topea, así que no cambia la combinación.
    """
    frecuencia: dict[tuple[float, float, float], int] = {}
    for respuestas in itertools.product(range(4), repeat=len(PREGUNTAS_CON_PUNTAJE)):
        c = map_form_to_constraints({"respuestas": [*respuestas, 0]})
        limites = (c["vol_target"], c["max_equity"], c["max_single_asset"])
        frecuencia[limites] = frecuencia.get(limites, 0) + 1
    return tuple(sorted(frecuencia, key=lambda limites: (-frecuencia[limites], limites)))


# --- Asignación --------------------------------------------------------------


def _validar_restricciones(constraints: Mapping) -> tuple[float, float, float]:
    vol_target = float(constraints["vol_target"])
    max_equity = float(constraints["max_equity"])
    max_single = float(constraints["max_single_asset"])
    if not vol_target > 0:
        raise ValueError("vol_target debe ser mayor que 0")
    if not 0 <= max_equity <= 1:
        raise ValueError("max_equity debe estar entre 0 y 1")
    if not 0 < max_single <= 1:
        raise ValueError("max_single_asset debe estar entre 0 y 1")
    return vol_target, max_equity, max_single


def _validar_precios(precios: pd.DataFrame) -> None:
    faltan = [t for t in UNIVERSO if t not in precios.columns]
    if faltan:
        raise ValueError(f"Faltan columnas de precios: {', '.join(faltan)}")
    if precios.empty:
        raise ValueError("No hay precios")
    if not (precios.index.is_monotonic_increasing and precios.index.is_unique):
        raise ValueError("El índice de precios debe ser de fechas únicas y ordenadas")


def _ventana_tendencia(precios_hasta_t: pd.DataFrame) -> pd.DataFrame:
    """Últimas 200 ruedas conocidas en t, completando huecos cortos solo hacia adelante."""
    cola = precios_hasta_t.iloc[-(VENTANA_TENDENCIA + MAX_HUECO) :][UNIVERSO]
    return cola.ffill(limit=MAX_HUECO).iloc[-VENTANA_TENDENCIA:]


def _activos_con_historia(
    precios_hasta_t: pd.DataFrame, ventana: pd.DataFrame, publicados: pd.Series | None = None
) -> list[str]:
    """Activos de riesgo que existen para el motor en la última fecha.

    Exige 200 precios publicados hasta esa fecha (los huecos completados no cuentan) y
    la ventana de 200 ruedas sin faltantes. `publicados`, si se pasa, es precios_hasta_t.count().
    """
    if len(ventana) < VENTANA_TENDENCIA:
        return []
    if publicados is None:
        publicados = precios_hasta_t.count()
    suficientes = publicados[ACTIVOS_RIESGO].to_numpy() >= VENTANA_TENDENCIA
    completos = ventana[ACTIVOS_RIESGO].notna().all().to_numpy()
    return [t for t, existe in zip(ACTIVOS_RIESGO, suficientes & completos) if existe]


def _covarianza(ventana: pd.DataFrame, activos: list[str]) -> pd.DataFrame:
    """Covarianza anualizada de las últimas 63 ruedas de la ventana."""
    retornos = ventana[activos].iloc[-(VENTANA_VOL + 1) :].pct_change(fill_method=None).iloc[1:]
    return retornos.cov() * DIAS_ANIO


def _volatilidad_ex_ante(pesos: pd.Series, cov: pd.DataFrame) -> float:
    valores = pesos[cov.index].to_numpy()
    return float(np.sqrt(max(valores @ cov.to_numpy() @ valores, 0.0)))


# Estado del filtro de tendencia por activo: (sobre la media de 200, sobre la media de 126).
EstadoTendencia = Mapping[str, tuple[bool, bool]]
SIN_ESTADO: EstadoTendencia = MappingProxyType({})


def _cruces_con_histeresis(ultimo: np.ndarray, media: np.ndarray, previo: np.ndarray) -> np.ndarray:
    """Sobre (True) o bajo (False) la media, con banda de histéresis.

    Más de 2% por encima: sobre. Más de 2% por debajo: bajo. Dentro de la banda se mantiene la
    lectura anterior (`previo`), que para un activo sin estado previo es precio >= media.
    """
    distancia = ultimo / media - 1.0
    return np.where(distancia > HISTERESIS, True, np.where(distancia < -HISTERESIS, False, previo))


def _exposicion_por_tendencia(
    ventana: pd.DataFrame, activos: list[str], previo: EstadoTendencia = SIN_ESTADO
) -> tuple[np.ndarray, dict[str, tuple[bool, bool]]]:
    """Filtro de tendencia escalonado con memoria: cuánto de su presupuesto usa cada activo (1, 0,5 o 0).

    Dos lecturas con precios hasta la fecha de la señal: el último precio contra su media de 200
    ruedas y contra su media de 126, cada una con la banda de histéresis de _cruces_con_histeresis.
    Con las dos a favor el activo usa el 100% de su parte; con una, el 50%; con ninguna, nada.
    Lo que no usa va a SHY. `previo` es el estado del cierre de mes anterior; devuelve el nuevo.
    Las medias son suma sobre cantidad, con la suma de cada activo sobre sus precios seguidos en memoria
    (el mismo cálculo que hace Series.mean()), para no cambiar un bit respecto de pandas.
    """
    if not activos:
        return np.zeros(0), {}
    valores = ventana[activos].to_numpy()
    filas = np.ascontiguousarray(valores.T)
    larga = filas.sum(axis=1) / len(ventana)
    media = np.ascontiguousarray(filas[:, -VENTANA_TENDENCIA_MEDIA:]).sum(axis=1) / VENTANA_TENDENCIA_MEDIA
    ultimo = valores[-1]
    sin_estado = [t not in previo for t in activos]
    previo_larga = np.array([ultimo[i] >= larga[i] if falta else previo[t][0] for i, (t, falta) in enumerate(zip(activos, sin_estado))])
    previo_media = np.array([ultimo[i] >= media[i] if falta else previo[t][1] for i, (t, falta) in enumerate(zip(activos, sin_estado))])
    sobre_larga = _cruces_con_histeresis(ultimo, larga, previo_larga)
    sobre_media = _cruces_con_histeresis(ultimo, media, previo_media)
    exposicion = (sobre_larga.astype(float) + sobre_media.astype(float)) / 2.0
    return exposicion, {t: (bool(a), bool(b)) for t, a, b in zip(activos, sobre_larga, sobre_media)}


def asignacion_estrategica(max_equity: float) -> dict[str, float]:
    """Presupuesto de cada clase de activo para el perfil: el objetivo antes del filtro de tendencia.

    La renta variable recibe todo su tope (max_equity). De lo que queda, un tercio va a activos
    alternativos, con un máximo de 10%, y el resto a renta fija. La liquidez no tiene presupuesto
    propio: es lo que el filtro de tendencia y el control de volatilidad dejan sin invertir.
    """
    alternativos = min(TOPE_ALTERNATIVOS, (1.0 - max_equity) * FRACCION_ALTERNATIVOS)
    return {
        "renta_variable": max_equity,
        "renta_fija": 1.0 - max_equity - alternativos,
        "cobertura": alternativos,
        "liquidez": 0.0,
    }


@lru_cache(maxsize=64)
def _presupuesto_por_activo(max_equity: float) -> np.ndarray:
    presupuesto = asignacion_estrategica(max_equity)
    por_activo = np.array([presupuesto[CLASES[t]] for t in UNIVERSO])
    por_activo.flags.writeable = False
    return por_activo


class Lectura(NamedTuple):
    """Lo que dice el mercado al cierre de una fecha, antes de los límites de cada cliente."""

    # Parte del presupuesto de su clase que le toca a cada activo: inversa a la volatilidad entre los
    # activos de su clase con historia, multiplicada por la exposición de tendencia. Suma 1 o menos por clase.
    base: np.ndarray
    cov: np.ndarray  # covarianza anualizada de 63 ruedas; 0 donde base es 0
    tendencia: np.ndarray  # exposición por tendencia de cada activo (1, 0,5 o 0); NaN si no tiene historia o es SHY
    estado: EstadoTendencia = SIN_ESTADO  # memoria del filtro para la lectura siguiente (solo lectura)


def _leer_mercado(
    precios_hasta_t: pd.DataFrame, publicados: pd.Series | None = None, previo: EstadoTendencia = SIN_ESTADO
) -> Lectura:
    """Lectura al cierre de la última fecha. `previo` es el estado del filtro del cierre de mes anterior."""
    ventana = _ventana_tendencia(precios_hasta_t)
    if pd.isna(ventana[REFUGIO].iloc[-1]):
        raise ValueError(f"No hay precio del activo refugio ({REFUGIO}) en la fecha de cálculo")

    base = np.zeros(len(UNIVERSO))
    cov = np.zeros((len(UNIVERSO), len(UNIVERSO)))
    tendencia = np.full(len(UNIVERSO), np.nan)
    candidatos = _activos_con_historia(precios_hasta_t, ventana, publicados)
    estado = dict(previo)  # un activo que hoy no está entre los candidatos conserva su último estado
    if candidatos:
        posiciones = np.array([_POSICION[t] for t in candidatos])
        exposicion, nuevos = _exposicion_por_tendencia(ventana, candidatos, previo)
        estado.update(nuevos)
        tendencia[posiciones] = exposicion
        retornos = ventana[candidatos].iloc[-(VENTANA_VOL + 1) :].pct_change(fill_method=None).iloc[1:]
        vol = (retornos.std() * np.sqrt(DIAS_ANIO)).to_numpy()
        inversa = np.where(vol > 0, 1.0 / np.where(vol > 0, vol, 1.0), 0.0)
        for mascara in _MASCARAS_CLASE_RIESGO:
            de_la_clase = mascara[posiciones]
            total = inversa[de_la_clase].sum()
            if total > 0:
                base[posiciones[de_la_clase]] = inversa[de_la_clase] / total * exposicion[de_la_clase]
        invertidos = [t for t in candidatos if base[_POSICION[t]] > 0]
        if invertidos:
            en_cartera = [_POSICION[t] for t in invertidos]
            cov[np.ix_(en_cartera, en_cartera)] = _covarianza(ventana, invertidos).to_numpy()
    return Lectura(base, cov, tendencia, MappingProxyType(estado))


def _volatilidad(pesos: np.ndarray, cov: np.ndarray) -> float:
    return float(np.sqrt(max(pesos @ cov @ pesos, 0.0)))


def _piso_y_volatilidad(pesos: np.ndarray, cov: np.ndarray, vol_target: float) -> tuple[np.ndarray, float]:
    """Piso operativo y control de volatilidad sobre los pesos de riesgo; el remanente va a SHY.

    Las posiciones de riesgo menores a PISO_OPERATIVO pasan a 0 (su peso va a SHY, no se reparte).
    Si la volatilidad estimada supera el techo, todo el riesgo se reduce en proporción; como eso
    puede dejar posiciones debajo del piso, se repite hasta que ninguna lo esté y la volatilidad
    no supere el techo. Cada vuelta que recorta saca al menos una posición en la siguiente, así que
    termina. Devuelve los pesos (suman 1) y el factor total del recorte (1 si no recortó).
    """
    pesos = np.where(_ES_RIESGO, pesos, 0.0)
    factor = 1.0
    while True:
        pesos[_ES_RIESGO & (pesos < PISO_OPERATIVO)] = 0.0
        vol = _volatilidad(pesos, cov)
        if vol <= vol_target + TOLERANCIA:
            break
        pesos *= vol_target / vol
        factor *= vol_target / vol
    pesos[_POSICION[REFUGIO]] = max(1.0 - pesos[_ES_RIESGO].sum(), 0.0)
    return pesos, factor


def _asignar_con_detalle(
    lectura: Lectura, vol_target: float, max_equity: float, max_single: float
) -> tuple[np.ndarray, float]:
    """Pesos del cliente y el factor que aplicó el control de volatilidad (1 si no recortó)."""
    pesos = lectura.base * _presupuesto_por_activo(max_equity)
    pesos = np.minimum(pesos, max_single)
    total_equity = pesos[_ES_RENTA_VARIABLE].sum()
    if total_equity > max_equity:  # por construcción no pasa; queda como resguardo
        pesos[_ES_RENTA_VARIABLE] *= max_equity / total_equity
    return _piso_y_volatilidad(pesos, lectura.cov, vol_target)


def _asignar(lectura: Lectura, vol_target: float, max_equity: float, max_single: float) -> np.ndarray:
    """Aplica los límites de un cliente a la lectura del mercado."""
    return _asignar_con_detalle(lectura, vol_target, max_equity, max_single)[0]


def calcular_pesos_adaptativos(
    precios_hasta_t: pd.DataFrame, constraints: Mapping, lectura: Lectura | None = None
) -> pd.Series:
    """Pesos objetivo al cierre de la última fecha de `precios_hasta_t`. Suman 1.

    `lectura`, si se pasa, tiene que ser leer_mercado_hoy(precios_hasta_t): sirve para no repetirla.

    1. Presupuesto estratégico por clase (asignacion_estrategica): la renta variable recibe su tope
       del perfil; el resto se reparte entre renta fija y alternativos.
    2. Dentro de cada clase, ponderación inversa a la volatilidad de las últimas 63 ruedas entre los
       activos con 200 ruedas de historia.
    3. Filtro de tendencia escalonado: cada activo usa el 100%, el 50% o nada de su parte según su
       precio esté sobre sus medias de 200 y 126 ruedas (las dos, una o ninguna). Cada lectura cambia
       de lado recién cuando el precio se aleja más de 2% de la media; dentro de esa banda se mantiene
       la del cierre de mes anterior.
    4. Tope por activo. El excedente no se reparte: va al refugio.
    5. Piso operativo: una posición de riesgo menor a 2% no se arma; su peso va al refugio.
    6. Volatility targeting con la covarianza de 63 ruedas; solo reduce, nunca apalanca. Si el recorte
       deja posiciones debajo del piso, salen y se vuelve a medir.
    7. El remanente va a SHY (al que no se le aplica max_single_asset): es el único refugio defensivo.
    """
    limites = _validar_restricciones(constraints)
    _validar_precios(precios_hasta_t)
    if lectura is None:
        lectura = leer_mercado_hoy(precios_hasta_t)
    return pd.Series(_asignar(lectura, *limites), index=UNIVERSO)


# --- Banda de no-operación ---------------------------------------------------


def _operar_con_banda(
    objetivo: np.ndarray,
    actuales: np.ndarray,
    cov: np.ndarray,
    limites: tuple[float, float, float],
    banda: float,
) -> np.ndarray:
    vol_target, max_equity, max_single = limites
    # Lo que derivó por debajo del piso no se mantiene: vuelve al objetivo (o sale, si el objetivo es 0).
    mantener = (np.abs(objetivo - actuales) < banda) & (objetivo > 0) & (actuales >= PISO_OPERATIVO)
    pesos = np.where(mantener, actuales, objetivo)
    pesos = np.where(pesos > max_single + TOLERANCIA, objetivo, pesos)

    for grupo, limite in ((_ES_RENTA_VARIABLE, max_equity), (_ES_RIESGO, 1.0)):
        posiciones = np.flatnonzero(grupo)
        excedente = pesos[posiciones] - objetivo[posiciones]
        for i in posiciones[np.argsort(-excedente, kind="stable")]:
            if pesos[grupo].sum() <= limite + TOLERANCIA:
                break
            pesos[i] = objetivo[i]

    return _piso_y_volatilidad(pesos, cov, vol_target)[0]


def aplicar_banda(
    objetivo: pd.Series,
    actuales: pd.Series,
    precios_hasta_t: pd.DataFrame,
    constraints: Mapping,
    banda: float = BANDA_NO_OPERACION,
) -> pd.Series:
    """Pesos a operar dado el objetivo calculado en t y la cartera que hay hoy. Suman 1.

    `actuales` son los pesos ya derivados al momento de operar; `precios_hasta_t` termina
    en la fecha de la señal, así que no se usa ningún dato posterior a ella.

    1. Si una posición abierta difiere del objetivo en menos que la banda, se queda como está,
       salvo que haya derivado por debajo del piso operativo (2%).
    2. Entradas (de 0 a un objetivo positivo) y salidas (objetivo 0) se ejecutan siempre:
       con muchos activos, una posición nueva de menos de 5% no se compraría nunca.
    3. Los topes mandan sobre la banda: el activo que supera max_single_asset vuelve al
       objetivo, y si la renta variable o el total se pasan, se vuelve al objetivo
       empezando por el mayor excedente.
    4. Volatility targeting: si lo mantenido supera vol_target, se reduce en proporción, y lo que
       ese recorte deje por debajo del piso sale.
    5. El remanente va a SHY, que no tiene banda propia.
    """
    limites = _validar_restricciones(constraints)
    if banda < 0:
        raise ValueError("banda no puede ser negativa")
    objetivo = objetivo[UNIVERSO].to_numpy(dtype=float)
    actuales = actuales[UNIVERSO].to_numpy(dtype=float)

    cov = np.zeros((len(UNIVERSO), len(UNIVERSO)))
    posiciones = np.flatnonzero(_ES_RIESGO & (objetivo > 0))
    if len(posiciones):
        activos = [UNIVERSO[i] for i in posiciones]
        cov[np.ix_(posiciones, posiciones)] = _covarianza(_ventana_tendencia(precios_hasta_t), activos).to_numpy()
    return pd.Series(_operar_con_banda(objetivo, actuales, cov, limites, banda), index=UNIVERSO)


# --- Walk-forward ------------------------------------------------------------


def fechas_de_rebalanceo(indice: pd.DatetimeIndex) -> pd.DatetimeIndex:
    """Última rueda de cada mes ya cerrado (existe una rueda posterior en otro mes)."""
    meses = indice.to_period("M")
    return indice[:-1][meses[:-1] != meses[1:]]


class Diarios(NamedTuple):
    """Los retornos diarios del universo, preparados una vez para recorrerlos rueda por rueda."""

    retornos: pd.DataFrame
    limpios: np.ndarray  # los mismos retornos, con 0 donde falta el dato (C-contiguo: filas de 24)
    uno_mas: np.ndarray  # 1 + limpios
    faltante: np.ndarray  # True donde falta el dato
    hay_faltante: np.ndarray  # True en las ruedas con algún dato faltante


def _retornos_diarios(precios: pd.DataFrame) -> pd.DataFrame:
    return precios[UNIVERSO].ffill(limit=MAX_HUECO).pct_change(fill_method=None)


def _preparar_diarios(precios: pd.DataFrame) -> Diarios:
    retornos = _retornos_diarios(precios)
    valores = retornos.to_numpy()
    limpios = np.ascontiguousarray(np.nan_to_num(valores))
    faltante = np.isnan(valores)
    return Diarios(retornos, limpios, 1.0 + limpios, faltante, faltante.any(axis=1))


def _simular_cartera(
    precios: pd.DataFrame,
    fechas_ejecucion: pd.DatetimeIndex,
    decidir: Callable[[pd.Timestamp, np.ndarray | None], np.ndarray],
    costo_bps: float,
    diarios: Diarios | None = None,
) -> dict:
    """Recorre las ruedas desde la primera orden: opera, cobra costos y deja derivar los pesos.

    `decidir(fecha, actuales)` devuelve los pesos que pasan a regir en esa rueda; `actuales`
    es la cartera ya derivada, o None si todavía no se invirtió nada. `diarios`, si se pasa,
    tiene que ser _preparar_diarios(precios).

    Por rueda hace las mismas operaciones de siempre sobre los mismos números (producto escalar
    del día, retorno neto, deriva de los pesos): lo que se saca del bucle es todo lo que no
    depende de la cartera, que se calcula una vez para toda la serie.
    """
    if diarios is None:
        diarios = _preparar_diarios(precios)
    retornos = diarios.retornos
    inicio = precios.index.get_loc(fechas_ejecucion[0])
    fechas = precios.index[inicio:]
    limpios, uno_mas = diarios.limpios[inicio:], diarios.uno_mas[inicio:]
    faltante, hay_faltante = diarios.faltante[inicio:], diarios.hay_faltante[inicio:]
    es_orden = fechas.isin(fechas_ejecucion)

    actuales = np.zeros(len(UNIVERSO))  # antes de la primera orden la cartera es efectivo sin invertir
    netos = np.empty(len(fechas))
    turnover = {}
    previos = {}
    ejecutados = {}
    for i in range(len(fechas)):
        costo = 0.0
        if es_orden[i]:
            fecha = fechas[i]
            objetivo = np.array(decidir(fecha, actuales.copy() if turnover else None), dtype=float)
            turnover[fecha] = float(np.abs(objetivo - actuales).sum())
            costo = turnover[fecha] * costo_bps / 10_000
            previos[fecha] = actuales
            actuales = objetivo
            ejecutados[fecha] = objetivo

        if hay_faltante[i] and (faltante[i] & (actuales > 0)).any():
            raise ValueError(f"Falta el precio de un activo en cartera el {fechas[i].date()}")
        bruto = float(actuales @ limpios[i])
        netos[i] = (1.0 - costo) * (1.0 + bruto) - 1.0
        actuales = actuales * uno_mas[i] / (1.0 + bruto)

    retornos_netos = pd.Series(netos, index=fechas, name="retorno")
    # Base 100 en el cierre previo a la primera rueda invertida.
    base = precios.index[inicio - 1]
    equity = pd.concat([pd.Series([100.0], index=[base]), 100.0 * (1.0 + retornos_netos).cumprod()])
    drawdown = equity / equity.cummax() - 1.0

    def tabla(filas: dict) -> pd.DataFrame:
        return pd.DataFrame.from_dict(filas, orient="index", columns=UNIVERSO)

    return {
        "retornos": retornos_netos,
        "retornos_refugio": retornos[REFUGIO].loc[fechas],
        "turnover": pd.Series(turnover, name="turnover"),
        "pesos_previos": tabla(previos),  # cartera derivada justo antes de cada operación
        "pesos_ejecutados": tabla(ejecutados),
        "equity": equity,
        "drawdown": drawdown,
    }


def preparar_mercado(precios: pd.DataFrame) -> dict[pd.Timestamp, Lectura]:
    """La lectura de cada fin de mes, calculada solo con `precios.loc[:t]`, en orden cronológico.

    Cada lectura recibe el estado del filtro de la anterior (la memoria de la histéresis), que a su
    vez salió de precios anteriores. No depende del cliente: sirve para todos los backtests.
    """
    _validar_precios(precios)
    # Precios publicados de cada activo hasta cada fecha: lo mismo que precios.loc[:t].count(), sin recontar.
    publicados = precios[UNIVERSO].notna().cumsum()
    lecturas = {}
    estado = SIN_ESTADO
    for t in fechas_de_rebalanceo(precios.index):
        historia = precios.loc[:t]
        hasta_t = publicados.loc[t]
        if not lecturas:
            ventana = _ventana_tendencia(historia)
            if pd.isna(ventana[REFUGIO].iloc[-1]) or len(_activos_con_historia(historia, ventana, hasta_t)) < MIN_ACTIVOS_INICIO:
                continue
        lecturas[t] = _leer_mercado(historia, hasta_t, estado)
        estado = lecturas[t].estado
    if not lecturas:
        raise ValueError("No hay historia suficiente para correr el backtest")
    return lecturas


def _estado_previo(mercado: Mapping[pd.Timestamp, Lectura], fecha: pd.Timestamp) -> EstadoTendencia:
    """Estado del filtro en el último cierre de mes anterior a `fecha` (vacío si no hay ninguno)."""
    previos = [t for t in mercado if t < fecha]
    return mercado[max(previos)].estado if previos else SIN_ESTADO


def leer_mercado_hoy(
    precios_hasta_t: pd.DataFrame, mercado: Mapping[pd.Timestamp, Lectura] | None = None
) -> Lectura:
    """Lectura al cierre de la última fecha, con la memoria del filtro del cierre de mes anterior.

    `mercado`, si se pasa, tiene que ser preparar_mercado() de estos precios (o de unos que los
    contengan hasta su última fecha). Sin historia suficiente para el backtest, lee sin memoria.
    """
    if mercado is None:
        try:
            mercado = preparar_mercado(precios_hasta_t)
        except ValueError:
            mercado = {}
    return _leer_mercado(precios_hasta_t, previo=_estado_previo(mercado, precios_hasta_t.index[-1]))


def _origen_de_las_ordenes(precios: pd.DataFrame, fechas_senal, rezago: int) -> dict[pd.Timestamp, pd.Timestamp]:
    """Rueda en que rige cada señal -> fecha en que se calculó."""
    origen = {}
    for t in fechas_senal:
        posicion = precios.index.get_loc(t) + rezago
        if posicion < len(precios):
            origen[precios.index[posicion]] = t
    return origen


def simular_walk_forward(
    precios: pd.DataFrame,
    constraints: Mapping,
    costo_bps: float = COSTO_BPS,
    rezago: int = REZAGO,
    banda: float = BANDA_NO_OPERACION,
    mercado: Mapping[pd.Timestamp, Lectura] | None = None,
    diarios: Diarios | None = None,
) -> dict:
    """Rebalanceo mensual: señal al cierre de t, vigente desde la rueda t+rezago.

    Entre rebalanceos los pesos derivan con el mercado; el turnover se mide contra
    la cartera ya derivada, como suma de |cambios de peso| (compras + ventas).
    La primera orden compra el objetivo completo; las siguientes pasan por la banda
    de no-operación (banda=0 la desactiva).

    `mercado`, si se pasa, tiene que ser preparar_mercado() de estos mismos precios, y `diarios`
    _preparar_diarios() de ellos.
    """
    if rezago < 1:
        raise ValueError("rezago debe ser al menos 1: operar en la misma rueda de la señal es look-ahead")
    if banda < 0:
        raise ValueError("banda no puede ser negativa")
    limites = _validar_restricciones(constraints)
    _validar_precios(precios)
    if mercado is None:
        mercado = preparar_mercado(precios)

    objetivos = {t: _asignar(lectura, *limites) for t, lectura in mercado.items()}
    pesos_señal = pd.DataFrame.from_dict(objetivos, orient="index", columns=UNIVERSO)

    origen = _origen_de_las_ordenes(precios, objetivos, rezago)
    if not origen:
        raise ValueError("No hay ruedas posteriores a la primera señal")

    def decidir(fecha: pd.Timestamp, actuales: np.ndarray | None) -> np.ndarray:
        t = origen[fecha]
        if actuales is None or banda == 0:
            return objetivos[t]
        return _operar_con_banda(objetivos[t], actuales, mercado[t].cov, limites, banda)

    simulacion = _simular_cartera(precios, pd.DatetimeIndex(list(origen)), decidir, costo_bps, diarios)
    return {"pesos_señal": pesos_señal, **simulacion}


def simular_benchmark(
    precios: pd.DataFrame,
    pesos: Mapping[str, float],
    fechas_ejecucion: pd.DatetimeIndex,
    costo_bps: float = COSTO_BPS,
    diarios: Diarios | None = None,
) -> dict:
    """Cartera de pesos fijos, operada en las fechas dadas y con el mismo costo que la estrategia."""
    _validar_precios(precios)
    fijos = pd.Series(pesos, dtype=float).reindex(UNIVERSO, fill_value=0.0)
    return _simular_cartera(precios, fechas_ejecucion, lambda fecha, actuales: fijos.to_numpy(), costo_bps, diarios)


def calcular_stress_tests(simulaciones: Mapping[str, Mapping]) -> list[dict]:
    """Retorno acumulado y peor caída de cada cartera en las crisis que el período cubre enteras.

    Se mide desde el cierre previo a la ventana, y el máximo para el drawdown arranca ahí.
    """
    resultados = []
    for episodio, (desde, hasta) in CRISIS.items():
        desde, hasta = pd.Timestamp(desde), pd.Timestamp(hasta)
        carteras = {}
        for nombre, simulacion in simulaciones.items():
            equity = simulacion["equity"]
            previos = equity.index[equity.index < desde]
            if previos.empty or equity.index[-1] < hasta:
                break
            tramo = equity.loc[previos[-1] : hasta]
            carteras[nombre] = {
                "retorno": float(tramo.iloc[-1] / tramo.iloc[0] - 1.0),
                "max_drawdown": float((tramo / tramo.cummax() - 1.0).min()),
            }
        else:
            resultados.append(
                {
                    "id": episodio,
                    "inicio": tramo.index[0].date().isoformat(),  # cierre que se toma como punto de partida
                    "fin": tramo.index[-1].date().isoformat(),
                    **carteras,
                }
            )
    return resultados


def calcular_metricas(simulacion: Mapping) -> dict:
    retornos = simulacion["retornos"]
    anios = len(retornos) / DIAS_ANIO
    cagr = (simulacion["equity"].iloc[-1] / 100.0) ** (1.0 / anios) - 1.0
    exceso = retornos - simulacion["retornos_refugio"]  # Sharpe y Sortino sobre SHY como tasa libre de riesgo
    desvio = exceso.std()
    desvio_bajista = float(np.sqrt((np.minimum(exceso, 0.0) ** 2).mean()))  # solo los días bajo SHY
    max_dd = float(simulacion["drawdown"].min())
    return {
        "cagr": float(cagr),
        "volatilidad": float(retornos.std() * np.sqrt(DIAS_ANIO)),
        "sharpe": float(exceso.mean() / desvio * np.sqrt(DIAS_ANIO)) if desvio > 0 else None,
        "sortino": float(exceso.mean() / desvio_bajista * np.sqrt(DIAS_ANIO)) if desvio_bajista > 0 else None,
        "max_drawdown": max_dd,
        "calmar": float(cagr / abs(max_dd)) if max_dd < 0 else None,
        "turnover_anual": float(simulacion["turnover"].sum() / anios),
    }


def resumen_regimen(precios_hasta_t: pd.DataFrame, lectura: Lectura | None = None) -> dict:
    """Foto del mercado al cierre de la última fecha: el filtro de tendencia D1 y la volatilidad.

    Lee el mismo filtro que arma la cartera (medias de 200 y 126 ruedas con histéresis y memoria), así
    que el régimen nunca contradice los pesos. `lectura`, si se pasa, tiene que ser
    leer_mercado_hoy(precios_hasta_t). Risk-On: SPY al 100% y exposición media del filtro de al menos
    50%; Risk-Off: SPY al 0% y exposición media menor a 50%; si no, Transición.
    """
    _validar_precios(precios_hasta_t)
    if lectura is None:
        lectura = leer_mercado_hoy(precios_hasta_t)
    ventana = _ventana_tendencia(precios_hasta_t)
    exposicion = {t: float(lectura.tendencia[_POSICION[t]]) for t in ACTIVOS_RIESGO}
    candidatos = [t for t, e in exposicion.items() if not np.isnan(e)]
    if REFERENCIA_REGIMEN not in candidatos:
        raise ValueError(f"No hay historia suficiente de {REFERENCIA_REGIMEN}")

    filtro = {nombre: [t for t in candidatos if exposicion[t] == nivel] for nombre, nivel in (("completo", 1.0), ("medio", 0.5), ("cero", 0.0))}
    amplitud = float(np.mean([exposicion[t] for t in candidatos]))  # exposición media que deja el filtro
    referencia = ventana[REFERENCIA_REGIMEN]
    distancia = float(referencia.iloc[-1] / referencia.mean() - 1.0)

    serie = precios_hasta_t[REFERENCIA_REGIMEN].dropna()
    vol_movil = (serie.pct_change(fill_method=None).rolling(VENTANA_VOL).std() * np.sqrt(DIAS_ANIO)).dropna()
    vol_actual = float(vol_movil.iloc[-1])
    percentil = float((vol_movil <= vol_actual).mean())

    spy = exposicion[REFERENCIA_REGIMEN]
    if spy == 1.0 and amplitud >= 0.5:
        regimen = "Risk-On"
    elif spy == 0.0 and amplitud < 0.5:
        regimen = "Risk-Off"
    else:
        regimen = "Transición"

    return {
        "fecha": precios_hasta_t.index[-1].date().isoformat(),
        "regimen": regimen,
        "spy_vs_sma200": distancia,
        "amplitud": amplitud,
        "filtro": filtro,  # activos de riesgo con historia al 100%, al 50% y al 0% de su parte
        "activos_en_tendencia": filtro["completo"] + filtro["medio"],  # con señal (100% o 50%)
        "activos_fuera_de_tendencia": filtro["cero"],
        "spy_vol_63d": vol_actual,
        "percentil_vol": percentil,
        "nivel_volatilidad": "alta" if percentil >= 0.8 else "baja" if percentil <= 0.2 else "normal",
    }


def _series(simulacion: Mapping) -> dict:
    return {
        "equity": [round(float(v), 4) for v in simulacion["equity"]],
        "drawdown": [round(float(v), 6) for v in simulacion["drawdown"]],
    }


class Precalculo(NamedTuple):
    """Lo que un backtest necesita y no depende de los límites de cada cliente.

    Las carteras de referencia, el régimen y la lectura de hoy salen de los precios y nada más:
    se calculan una vez por juego de precios y sirven a todos los clientes. Es de solo lectura.
    """

    costo_bps: float
    diarios: Diarios
    ordenes: pd.DatetimeIndex  # ruedas en que se opera, las mismas para cualquier cliente
    indice: pd.DatetimeIndex  # fechas de la curva de equity
    fechas: list[str]  # el índice, en texto ISO
    simulaciones: dict[str, dict]  # simulación de cada cartera de referencia
    referencias: dict[str, dict]  # lo que sale de cada una en el resultado: pesos, métricas y series
    regimen: dict
    lectura_hoy: Lectura


def precalcular(
    precios: pd.DataFrame,
    mercado: Mapping[pd.Timestamp, Lectura] | None = None,
    costo_bps: float = COSTO_BPS,
) -> Precalculo:
    """Calcula lo común a todos los backtests sobre estos precios (ver Precalculo)."""
    _validar_precios(precios)
    if mercado is None:
        mercado = preparar_mercado(precios)
    origen = _origen_de_las_ordenes(precios, mercado, REZAGO)
    if not origen:
        raise ValueError("No hay ruedas posteriores a la primera señal")
    ordenes = pd.DatetimeIndex(list(origen))
    diarios = _preparar_diarios(precios)
    lectura_hoy = leer_mercado_hoy(precios, mercado)
    simulaciones = {
        nombre: simular_benchmark(precios, pesos, ordenes, costo_bps, diarios) for nombre, pesos in BENCHMARKS.items()
    }
    indice = next(iter(simulaciones.values()))["equity"].index
    return Precalculo(
        costo_bps=costo_bps,
        diarios=diarios,
        ordenes=ordenes,
        indice=indice,
        fechas=[f.date().isoformat() for f in indice],
        simulaciones=simulaciones,
        referencias={
            nombre: {"pesos": BENCHMARKS[nombre], "metricas": calcular_metricas(s), "series": _series(s)}
            for nombre, s in simulaciones.items()
        },
        regimen=resumen_regimen(precios, lectura_hoy),
        lectura_hoy=lectura_hoy,
    )


def run_backtest(
    precios: pd.DataFrame,
    constraints: Mapping,
    costo_bps: float = COSTO_BPS,
    banda: float = BANDA_NO_OPERACION,
    mercado: Mapping[pd.Timestamp, Lectura] | None = None,
    precalculo: Precalculo | None = None,
) -> dict:
    """Backtest walk-forward + benchmarks + stress tests + foto de hoy, serializable a JSON.

    `mercado` y `precalculo`, si se pasan, tienen que ser preparar_mercado() y precalcular() de estos
    mismos precios (con este costo): el resultado es el mismo, solo que no se repite lo común.
    Quien lo reciba no debe modificar las listas y los diccionarios que comparten los resultados.
    """
    limites = _validar_restricciones(constraints)
    if mercado is None:
        mercado = preparar_mercado(precios)
    if precalculo is None or precalculo.costo_bps != costo_bps:
        precalculo = precalcular(precios, mercado, costo_bps)
    if not precalculo.diarios.retornos.index.equals(precios.index):
        raise ValueError("El precálculo no corresponde a estos precios")
    simulacion = simular_walk_forward(
        precios, constraints, costo_bps=costo_bps, banda=banda, mercado=mercado, diarios=precalculo.diarios
    )
    equity = simulacion["equity"]
    if not (simulacion["turnover"].index.equals(precalculo.ordenes) and equity.index.equals(precalculo.indice)):
        raise ValueError("El precálculo no corresponde a estos precios")

    pesos_hoy = calcular_pesos_adaptativos(precios, constraints, lectura=precalculo.lectura_hoy)
    por_clase = pesos_hoy.groupby(pd.Series(CLASES)).sum()
    _, recorte_hoy = _asignar_con_detalle(precalculo.lectura_hoy, *limites)
    tendencia_hoy = precalculo.lectura_hoy.tendencia
    # Activos con señal del filtro que no están en cartera: el piso operativo los dejó afuera.
    fuera_por_piso = [t for t in ACTIVOS_RIESGO if tendencia_hoy[_POSICION[t]] > 0 and not pesos_hoy[t] > 0]

    return {
        "periodo": {"inicio": equity.index[0].date().isoformat(), "fin": equity.index[-1].date().isoformat()},
        "metricas": calcular_metricas(simulacion),
        "regimen": dict(precalculo.regimen),
        "fecha_pesos": precios.index[-1].date().isoformat(),
        "pesos_hoy": {t: float(pesos_hoy[t]) for t in UNIVERSO},
        "clases": CLASES,
        "pesos_por_clase": {c: float(por_clase[c]) for c in dict.fromkeys(CLASES.values())},
        # Objetivo por perfil (antes del filtro de tendencia) y lo que explica la diferencia con hoy.
        "asignacion_estrategica": asignacion_estrategica(limites[1]),
        "tendencia_hoy": {
            t: None if np.isnan(tendencia_hoy[_POSICION[t]]) else float(tendencia_hoy[_POSICION[t]])
            for t in ACTIVOS_RIESGO
        },
        "recorte_volatilidad_hoy": float(recorte_hoy),
        "piso_operativo": PISO_OPERATIVO,
        "fuera_por_piso_hoy": fuera_por_piso,
        "series": {"fechas": precalculo.fechas, **_series(simulacion)},
        # Mismas fechas que series["fechas"].
        "benchmarks": {nombre: dict(referencia) for nombre, referencia in precalculo.referencias.items()},
        "stress_tests": calcular_stress_tests({"estrategia": simulacion, **precalculo.simulaciones}),
    }


def cargar_precios(ruta: Path = RUTA_PRECIOS) -> pd.DataFrame:
    if not ruta.exists():
        raise FileNotFoundError(f"No existe {ruta}. Corré primero: python backend/update_data.py")
    return pd.read_parquet(ruta)
