"""Motor de Asset Allocation dinámico y backtest walk-forward.

Regla de causalidad: toda decisión con fecha t se calcula con `precios.loc[:t]` y
recién genera retorno a partir de la rueda siguiente.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping, Sequence
from pathlib import Path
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


def _activos_con_historia(precios_hasta_t: pd.DataFrame, ventana: pd.DataFrame) -> list[str]:
    """Activos de riesgo que existen para el motor en la última fecha.

    Exige 200 precios publicados hasta esa fecha (los huecos completados no cuentan) y
    la ventana de 200 ruedas sin faltantes.
    """
    if len(ventana) < VENTANA_TENDENCIA:
        return []
    publicados = precios_hasta_t.count()
    return [t for t in ACTIVOS_RIESGO if publicados[t] >= VENTANA_TENDENCIA and ventana[t].notna().all()]


def _covarianza(ventana: pd.DataFrame, activos: list[str]) -> pd.DataFrame:
    """Covarianza anualizada de las últimas 63 ruedas de la ventana."""
    retornos = ventana[activos].iloc[-(VENTANA_VOL + 1) :].pct_change(fill_method=None).iloc[1:]
    return retornos.cov() * DIAS_ANIO


def _volatilidad_ex_ante(pesos: pd.Series, cov: pd.DataFrame) -> float:
    valores = pesos[cov.index].to_numpy()
    return float(np.sqrt(max(valores @ cov.to_numpy() @ valores, 0.0)))


class Lectura(NamedTuple):
    """Lo que dice el mercado al cierre de una fecha, antes de los límites de cada cliente."""

    base: np.ndarray  # pesos inversos a la volatilidad sobre UNIVERSO; 0 fuera de tendencia
    cov: np.ndarray  # covarianza anualizada de 63 ruedas; 0 donde base es 0


def _leer_mercado(precios_hasta_t: pd.DataFrame) -> Lectura:
    ventana = _ventana_tendencia(precios_hasta_t)
    if pd.isna(ventana[REFUGIO].iloc[-1]):
        raise ValueError(f"No hay precio del activo refugio ({REFUGIO}) en la fecha de cálculo")

    base = np.zeros(len(UNIVERSO))
    cov = np.zeros((len(UNIVERSO), len(UNIVERSO)))
    candidatos = _activos_con_historia(precios_hasta_t, ventana)
    en_tendencia = [t for t in candidatos if ventana[t].iloc[-1] >= ventana[t].mean()]
    if en_tendencia:
        retornos = ventana[en_tendencia].iloc[-(VENTANA_VOL + 1) :].pct_change(fill_method=None).iloc[1:]
        vol = retornos.std() * np.sqrt(DIAS_ANIO)
        vol = vol[vol > 0]
        if not vol.empty:
            posiciones = [_POSICION[t] for t in vol.index]
            inversa = 1.0 / vol.to_numpy()
            base[posiciones] = inversa / inversa.sum()
            cov[np.ix_(posiciones, posiciones)] = _covarianza(ventana, list(vol.index)).to_numpy()
    return Lectura(base, cov)


def _volatilidad(pesos: np.ndarray, cov: np.ndarray) -> float:
    return float(np.sqrt(max(pesos @ cov @ pesos, 0.0)))


def _asignar(lectura: Lectura, vol_target: float, max_equity: float, max_single: float) -> np.ndarray:
    """Aplica los límites de un cliente a la lectura del mercado."""
    pesos = np.minimum(lectura.base, max_single)
    total_equity = pesos[_ES_RENTA_VARIABLE].sum()
    if total_equity > max_equity:
        pesos[_ES_RENTA_VARIABLE] *= max_equity / total_equity
    vol_cartera = _volatilidad(pesos, lectura.cov)
    if vol_cartera > vol_target:
        pesos *= vol_target / vol_cartera
    pesos[_POSICION[REFUGIO]] = max(1.0 - pesos[_ES_RIESGO].sum(), 0.0)
    return pesos


def calcular_pesos_adaptativos(precios_hasta_t: pd.DataFrame, constraints: Mapping) -> pd.Series:
    """Pesos objetivo al cierre de la última fecha de `precios_hasta_t`. Suman 1.

    1. Tendencia: queda afuera todo activo por debajo de su SMA de 200 ruedas
       (o que todavía no tiene 200 ruedas de historia).
    2. Ponderación inversa a la volatilidad de las últimas 63 ruedas.
    3. Tope por activo y tope de renta variable. El excedente no se reparte: va al refugio.
    4. Volatility targeting con la covarianza de 63 ruedas; solo reduce, nunca apalanca.
    5. El remanente va a SHY (al que no se le aplica max_single_asset).
    """
    limites = _validar_restricciones(constraints)
    _validar_precios(precios_hasta_t)
    return pd.Series(_asignar(_leer_mercado(precios_hasta_t), *limites), index=UNIVERSO)


# --- Banda de no-operación ---------------------------------------------------


def _operar_con_banda(
    objetivo: np.ndarray,
    actuales: np.ndarray,
    cov: np.ndarray,
    limites: tuple[float, float, float],
    banda: float,
) -> np.ndarray:
    vol_target, max_equity, max_single = limites
    mantener = (np.abs(objetivo - actuales) < banda) & (objetivo > 0) & (actuales > 0)
    pesos = np.where(mantener, actuales, objetivo)
    pesos = np.where(pesos > max_single + TOLERANCIA, objetivo, pesos)

    for grupo, limite in ((_ES_RENTA_VARIABLE, max_equity), (_ES_RIESGO, 1.0)):
        posiciones = np.flatnonzero(grupo)
        excedente = pesos[posiciones] - objetivo[posiciones]
        for i in posiciones[np.argsort(-excedente, kind="stable")]:
            if pesos[grupo].sum() <= limite + TOLERANCIA:
                break
            pesos[i] = objetivo[i]

    riesgo = np.where(_ES_RIESGO, pesos, 0.0)
    vol = _volatilidad(riesgo, cov)
    if vol > vol_target + TOLERANCIA:
        riesgo *= vol_target / vol
    riesgo[_POSICION[REFUGIO]] = max(1.0 - riesgo.sum(), 0.0)
    return riesgo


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

    1. Si una posición abierta difiere del objetivo en menos que la banda, se queda como está.
    2. Entradas (de 0 a un objetivo positivo) y salidas (objetivo 0) se ejecutan siempre:
       con muchos activos, una posición nueva de menos de 5% no se compraría nunca.
    3. Los topes mandan sobre la banda: el activo que supera max_single_asset vuelve al
       objetivo, y si la renta variable o el total se pasan, se vuelve al objetivo
       empezando por el mayor excedente.
    4. Volatility targeting: si lo mantenido supera vol_target, se reduce en proporción.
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


def _retornos_diarios(precios: pd.DataFrame) -> pd.DataFrame:
    return precios[UNIVERSO].ffill(limit=MAX_HUECO).pct_change(fill_method=None)


def _simular_cartera(
    precios: pd.DataFrame,
    fechas_ejecucion: pd.DatetimeIndex,
    decidir: Callable[[pd.Timestamp, np.ndarray | None], np.ndarray],
    costo_bps: float,
) -> dict:
    """Recorre las ruedas desde la primera orden: opera, cobra costos y deja derivar los pesos.

    `decidir(fecha, actuales)` devuelve los pesos que pasan a regir en esa rueda; `actuales`
    es la cartera ya derivada, o None si todavía no se invirtió nada.
    """
    retornos = _retornos_diarios(precios)
    inicio = precios.index.get_loc(fechas_ejecucion[0])
    fechas = precios.index[inicio:]
    matriz_retornos = retornos.iloc[inicio:].to_numpy()
    ordenes = set(fechas_ejecucion)

    actuales = np.zeros(len(UNIVERSO))  # antes de la primera orden la cartera es efectivo sin invertir
    netos = np.empty(len(fechas))
    turnover = {}
    previos = {}
    ejecutados = {}
    for i, fecha in enumerate(fechas):
        costo = 0.0
        if fecha in ordenes:
            objetivo = np.array(decidir(fecha, actuales.copy() if turnover else None), dtype=float)
            turnover[fecha] = float(np.abs(objetivo - actuales).sum())
            costo = turnover[fecha] * costo_bps / 10_000
            previos[fecha] = actuales
            actuales = objetivo
            ejecutados[fecha] = objetivo

        del_dia = matriz_retornos[i]
        if np.isnan(del_dia[actuales > 0]).any():
            raise ValueError(f"Falta el precio de un activo en cartera el {fecha.date()}")
        del_dia = np.nan_to_num(del_dia)
        bruto = float(actuales @ del_dia)
        netos[i] = (1.0 - costo) * (1.0 + bruto) - 1.0
        actuales = actuales * (1.0 + del_dia) / (1.0 + bruto)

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
    """La lectura de cada fin de mes, calculada solo con `precios.loc[:t]`.

    No depende del cliente: sirve para todos los backtests sobre los mismos precios.
    """
    _validar_precios(precios)
    lecturas = {}
    for t in fechas_de_rebalanceo(precios.index):
        historia = precios.loc[:t]
        if not lecturas:
            ventana = _ventana_tendencia(historia)
            if pd.isna(ventana[REFUGIO].iloc[-1]) or len(_activos_con_historia(historia, ventana)) < MIN_ACTIVOS_INICIO:
                continue
        lecturas[t] = _leer_mercado(historia)
    if not lecturas:
        raise ValueError("No hay historia suficiente para correr el backtest")
    return lecturas


def simular_walk_forward(
    precios: pd.DataFrame,
    constraints: Mapping,
    costo_bps: float = COSTO_BPS,
    rezago: int = 1,
    banda: float = BANDA_NO_OPERACION,
    mercado: Mapping[pd.Timestamp, Lectura] | None = None,
) -> dict:
    """Rebalanceo mensual: señal al cierre de t, vigente desde la rueda t+rezago.

    Entre rebalanceos los pesos derivan con el mercado; el turnover se mide contra
    la cartera ya derivada, como suma de |cambios de peso| (compras + ventas).
    La primera orden compra el objetivo completo; las siguientes pasan por la banda
    de no-operación (banda=0 la desactiva).

    `mercado`, si se pasa, tiene que ser preparar_mercado() de estos mismos precios.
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

    # Rueda en que rige cada señal -> fecha en que se calculó.
    origen = {}
    for t in objetivos:
        posicion = precios.index.get_loc(t) + rezago
        if posicion < len(precios):
            origen[precios.index[posicion]] = t
    if not origen:
        raise ValueError("No hay ruedas posteriores a la primera señal")

    def decidir(fecha: pd.Timestamp, actuales: np.ndarray | None) -> np.ndarray:
        t = origen[fecha]
        if actuales is None or banda == 0:
            return objetivos[t]
        return _operar_con_banda(objetivos[t], actuales, mercado[t].cov, limites, banda)

    simulacion = _simular_cartera(precios, pd.DatetimeIndex(list(origen)), decidir, costo_bps)
    return {"pesos_señal": pesos_señal, **simulacion}


def simular_benchmark(
    precios: pd.DataFrame,
    pesos: Mapping[str, float],
    fechas_ejecucion: pd.DatetimeIndex,
    costo_bps: float = COSTO_BPS,
) -> dict:
    """Cartera de pesos fijos, operada en las fechas dadas y con el mismo costo que la estrategia."""
    _validar_precios(precios)
    fijos = pd.Series(pesos, dtype=float).reindex(UNIVERSO, fill_value=0.0)
    return _simular_cartera(precios, fechas_ejecucion, lambda fecha, actuales: fijos.to_numpy(), costo_bps)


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
    exceso = retornos - simulacion["retornos_refugio"]  # Sharpe sobre SHY como tasa libre de riesgo
    desvio = exceso.std()
    max_dd = float(simulacion["drawdown"].min())
    return {
        "cagr": float(cagr),
        "volatilidad": float(retornos.std() * np.sqrt(DIAS_ANIO)),
        "sharpe": float(exceso.mean() / desvio * np.sqrt(DIAS_ANIO)) if desvio > 0 else None,
        "max_drawdown": max_dd,
        "calmar": float(cagr / abs(max_dd)) if max_dd < 0 else None,
        "turnover_anual": float(simulacion["turnover"].sum() / anios),
    }


def resumen_regimen(precios_hasta_t: pd.DataFrame) -> dict:
    """Foto del mercado al cierre de la última fecha: tendencia, amplitud y volatilidad."""
    _validar_precios(precios_hasta_t)
    ventana = _ventana_tendencia(precios_hasta_t)
    candidatos = _activos_con_historia(precios_hasta_t, ventana)
    if REFERENCIA_REGIMEN not in candidatos:
        raise ValueError(f"No hay historia suficiente de {REFERENCIA_REGIMEN}")

    en_tendencia = [t for t in candidatos if ventana[t].iloc[-1] >= ventana[t].mean()]
    amplitud = len(en_tendencia) / len(candidatos)
    referencia = ventana[REFERENCIA_REGIMEN]
    distancia = float(referencia.iloc[-1] / referencia.mean() - 1.0)

    serie = precios_hasta_t[REFERENCIA_REGIMEN].dropna()
    vol_movil = (serie.pct_change(fill_method=None).rolling(VENTANA_VOL).std() * np.sqrt(DIAS_ANIO)).dropna()
    vol_actual = float(vol_movil.iloc[-1])
    percentil = float((vol_movil <= vol_actual).mean())

    if distancia >= 0 and amplitud >= 0.5:
        regimen = "Risk-On"
    elif distancia < 0 and amplitud < 0.5:
        regimen = "Risk-Off"
    else:
        regimen = "Transición"

    return {
        "fecha": precios_hasta_t.index[-1].date().isoformat(),
        "regimen": regimen,
        "spy_vs_sma200": distancia,
        "amplitud": amplitud,
        "activos_en_tendencia": en_tendencia,
        "activos_fuera_de_tendencia": [t for t in candidatos if t not in en_tendencia],
        "spy_vol_63d": vol_actual,
        "percentil_vol": percentil,
        "nivel_volatilidad": "alta" if percentil >= 0.8 else "baja" if percentil <= 0.2 else "normal",
    }


def _series(simulacion: Mapping) -> dict:
    return {
        "equity": [round(float(v), 4) for v in simulacion["equity"]],
        "drawdown": [round(float(v), 6) for v in simulacion["drawdown"]],
    }


def run_backtest(
    precios: pd.DataFrame,
    constraints: Mapping,
    costo_bps: float = COSTO_BPS,
    banda: float = BANDA_NO_OPERACION,
    mercado: Mapping[pd.Timestamp, Lectura] | None = None,
) -> dict:
    """Backtest walk-forward + benchmarks + stress tests + foto de hoy, serializable a JSON."""
    simulacion = simular_walk_forward(precios, constraints, costo_bps=costo_bps, banda=banda, mercado=mercado)
    referencias = {
        nombre: simular_benchmark(precios, pesos, simulacion["turnover"].index, costo_bps)
        for nombre, pesos in BENCHMARKS.items()
    }
    pesos_hoy = calcular_pesos_adaptativos(precios, constraints)
    por_clase = pesos_hoy.groupby(pd.Series(CLASES)).sum()
    equity = simulacion["equity"]

    return {
        "periodo": {"inicio": equity.index[0].date().isoformat(), "fin": equity.index[-1].date().isoformat()},
        "metricas": calcular_metricas(simulacion),
        "regimen": resumen_regimen(precios),
        "fecha_pesos": precios.index[-1].date().isoformat(),
        "pesos_hoy": {t: float(pesos_hoy[t]) for t in UNIVERSO},
        "clases": CLASES,
        "pesos_por_clase": {c: float(por_clase[c]) for c in dict.fromkeys(CLASES.values())},
        "series": {"fechas": [f.date().isoformat() for f in equity.index], **_series(simulacion)},
        # Mismas fechas que series["fechas"].
        "benchmarks": {
            nombre: {"pesos": BENCHMARKS[nombre], "metricas": calcular_metricas(s), "series": _series(s)}
            for nombre, s in referencias.items()
        },
        "stress_tests": calcular_stress_tests({"estrategia": simulacion, **referencias}),
    }


def cargar_precios(ruta: Path = RUTA_PRECIOS) -> pd.DataFrame:
    if not ruta.exists():
        raise FileNotFoundError(f"No existe {ruta}. Corré primero: python backend/update_data.py")
    return pd.read_parquet(ruta)
