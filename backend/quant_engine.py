"""Motor de Asset Allocation dinámico y backtest walk-forward.

Regla de causalidad: toda decisión con fecha t se calcula con `precios.loc[:t]` y
recién genera retorno a partir de la rueda siguiente.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from pathlib import Path

import numpy as np
import pandas as pd

RUTA_PRECIOS = Path(__file__).resolve().parent / "data" / "prices.parquet"

# --- Universo ----------------------------------------------------------------

CLASES = {
    "SPY": "renta_variable",
    "QQQ": "renta_variable",
    "EFA": "renta_variable",
    "EEM": "renta_variable",
    "TLT": "renta_fija",
    "IEF": "renta_fija",
    "GLD": "cobertura",
    "SHY": "liquidez",
}
UNIVERSO = list(CLASES)
REFUGIO = "SHY"
# El refugio no compite en el ranking: por su volatilidad mínima se llevaría casi todo.
ACTIVOS_RIESGO = [t for t in UNIVERSO if t != REFUGIO]
RENTA_VARIABLE = [t for t, clase in CLASES.items() if clase == "renta_variable"]
REFERENCIA_REGIMEN = "SPY"

# --- Parámetros --------------------------------------------------------------

DIAS_ANIO = 252
VENTANA_TENDENCIA = 200
VENTANA_VOL = 63
MAX_HUECO = 5  # ruedas sin dato que se completan con el último precio conocido
COSTO_BPS = 10.0
MIN_ACTIVOS_INICIO = 5  # el backtest arranca cuando hay al menos 5 activos de riesgo con historia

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
    cola = precios_hasta_t[UNIVERSO].iloc[-(VENTANA_TENDENCIA + MAX_HUECO) :]
    return cola.ffill(limit=MAX_HUECO).iloc[-VENTANA_TENDENCIA:]


def _activos_con_historia(ventana: pd.DataFrame) -> list[str]:
    if len(ventana) < VENTANA_TENDENCIA:
        return []
    return [t for t in ACTIVOS_RIESGO if ventana[t].notna().all()]


def calcular_pesos_adaptativos(precios_hasta_t: pd.DataFrame, constraints: Mapping) -> pd.Series:
    """Pesos objetivo al cierre de la última fecha de `precios_hasta_t`. Suman 1.

    1. Tendencia: queda afuera todo activo por debajo de su SMA de 200 ruedas
       (o que todavía no tiene 200 ruedas de historia).
    2. Ponderación inversa a la volatilidad de las últimas 63 ruedas.
    3. Tope por activo y tope de renta variable. El excedente no se reparte: va al refugio.
    4. Volatility targeting con la covarianza de 63 ruedas; solo reduce, nunca apalanca.
    5. El remanente va a SHY (al que no se le aplica max_single_asset).
    """
    vol_target, max_equity, max_single = _validar_restricciones(constraints)
    _validar_precios(precios_hasta_t)

    ventana = _ventana_tendencia(precios_hasta_t)
    if pd.isna(ventana[REFUGIO].iloc[-1]):
        raise ValueError(f"No hay precio del activo refugio ({REFUGIO}) en la fecha de cálculo")

    pesos = pd.Series(0.0, index=UNIVERSO)

    candidatos = _activos_con_historia(ventana)
    en_tendencia = [t for t in candidatos if ventana[t].iloc[-1] >= ventana[t].mean()]
    if en_tendencia:
        retornos = ventana[en_tendencia].iloc[-(VENTANA_VOL + 1) :].pct_change(fill_method=None).iloc[1:]
        vol = retornos.std() * np.sqrt(DIAS_ANIO)
        vol = vol[vol > 0]
        if not vol.empty:
            inversa = 1.0 / vol
            riesgo = (inversa / inversa.sum()).clip(upper=max_single)

            equity = [t for t in riesgo.index if t in RENTA_VARIABLE]
            total_equity = riesgo[equity].sum()
            if total_equity > max_equity:
                riesgo[equity] *= max_equity / total_equity

            cov = retornos[riesgo.index].cov() * DIAS_ANIO
            vol_cartera = float(np.sqrt(max(riesgo.values @ cov.values @ riesgo.values, 0.0)))
            if vol_cartera > vol_target:
                riesgo *= vol_target / vol_cartera

            pesos[riesgo.index] = riesgo

    pesos[REFUGIO] = max(1.0 - pesos[ACTIVOS_RIESGO].sum(), 0.0)
    return pesos


# --- Walk-forward ------------------------------------------------------------


def fechas_de_rebalanceo(indice: pd.DatetimeIndex) -> pd.DatetimeIndex:
    """Última rueda de cada mes ya cerrado (existe una rueda posterior en otro mes)."""
    meses = indice.to_period("M")
    return indice[:-1][meses[:-1] != meses[1:]]


def simular_walk_forward(
    precios: pd.DataFrame,
    constraints: Mapping,
    costo_bps: float = COSTO_BPS,
    rezago: int = 1,
) -> dict:
    """Rebalanceo mensual: señal al cierre de t, vigente desde la rueda t+rezago.

    Entre rebalanceos los pesos derivan con el mercado; el turnover se mide contra
    la cartera ya derivada, como suma de |cambios de peso| (compras + ventas).
    """
    if rezago < 1:
        raise ValueError("rezago debe ser al menos 1: operar en la misma rueda de la señal es look-ahead")
    _validar_precios(precios)

    señales = {}
    for t in fechas_de_rebalanceo(precios.index):
        historia = precios.loc[:t]
        if not señales:
            ventana = _ventana_tendencia(historia)
            if pd.isna(ventana[REFUGIO].iloc[-1]) or len(_activos_con_historia(ventana)) < MIN_ACTIVOS_INICIO:
                continue
        señales[t] = calcular_pesos_adaptativos(historia, constraints)
    if not señales:
        raise ValueError("No hay historia suficiente para correr el backtest")
    pesos_señal = pd.DataFrame.from_dict(señales, orient="index")[UNIVERSO]

    # shift(rezago): cada fila indica los pesos que pasan a regir en esa rueda.
    ordenes = pesos_señal.reindex(precios.index).shift(rezago).dropna(how="all")
    if ordenes.empty:
        raise ValueError("No hay ruedas posteriores a la primera señal")

    retornos = precios[UNIVERSO].ffill(limit=MAX_HUECO).pct_change(fill_method=None)
    inicio = precios.index.get_loc(ordenes.index[0])
    fechas = precios.index[inicio:]
    matriz_retornos = retornos.iloc[inicio:].to_numpy()
    matriz_ordenes = ordenes.reindex(fechas).to_numpy()

    actuales = np.zeros(len(UNIVERSO))  # antes de la primera orden la cartera es efectivo sin invertir
    netos = np.empty(len(fechas))
    turnover = {}
    for i, fecha in enumerate(fechas):
        costo = 0.0
        if not np.isnan(matriz_ordenes[i]).all():
            objetivo = matriz_ordenes[i]
            turnover[fecha] = float(np.abs(objetivo - actuales).sum())
            costo = turnover[fecha] * costo_bps / 10_000
            actuales = objetivo.copy()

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

    return {
        "pesos_señal": pesos_señal,
        "retornos": retornos_netos,
        "retornos_refugio": retornos[REFUGIO].loc[fechas],
        "turnover": pd.Series(turnover, name="turnover"),
        "equity": equity,
        "drawdown": drawdown,
    }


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
    candidatos = _activos_con_historia(ventana)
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


def run_backtest(precios: pd.DataFrame, constraints: Mapping, costo_bps: float = COSTO_BPS) -> dict:
    """Backtest walk-forward + foto de hoy, en un diccionario serializable a JSON."""
    simulacion = simular_walk_forward(precios, constraints, costo_bps=costo_bps)
    pesos_hoy = calcular_pesos_adaptativos(precios, constraints)
    por_clase = pesos_hoy.groupby(pd.Series(CLASES)).sum()
    equity = simulacion["equity"]

    return {
        "periodo": {"inicio": equity.index[0].date().isoformat(), "fin": equity.index[-1].date().isoformat()},
        "metricas": calcular_metricas(simulacion),
        "regimen": resumen_regimen(precios),
        "fecha_pesos": precios.index[-1].date().isoformat(),
        "pesos_hoy": {t: float(pesos_hoy[t]) for t in UNIVERSO},
        "pesos_por_clase": {c: float(por_clase[c]) for c in dict.fromkeys(CLASES.values())},
        "series": {
            "fechas": [f.date().isoformat() for f in equity.index],
            "equity": [round(float(v), 4) for v in equity],
            "drawdown": [round(float(v), 6) for v in simulacion["drawdown"]],
        },
    }


def cargar_precios(ruta: Path = RUTA_PRECIOS) -> pd.DataFrame:
    if not ruta.exists():
        raise FileNotFoundError(f"No existe {ruta}. Corré primero: python backend/update_data.py")
    return pd.read_parquet(ruta)
