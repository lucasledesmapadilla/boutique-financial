"""Test de causalidad: nada de lo que pase después de T puede cambiar lo decidido hasta T."""

import json

import numpy as np
import pandas as pd
import pytest

import quant_engine as qe

RESTRICCIONES = {
    "conservador": {"vol_target": 0.06, "max_equity": 0.25, "max_single_asset": 0.25},
    "agresivo": {"vol_target": 0.15, "max_equity": 0.85, "max_single_asset": 0.40},
}


# Rueda hasta la que cada uno no cotiza todavía, como en la realidad no nacieron todos juntos.
NACIMIENTOS = {"EEM": 300, "GLD": 600, "HYG": 900, "EMB": 1100}


def precios_sinteticos() -> pd.DataFrame:
    """Caminatas aleatorias con semilla fija; algunos activos empiezan más tarde."""
    fechas = pd.bdate_range("2005-01-03", periods=1800)
    rng = np.random.default_rng(7)
    mercado = rng.normal(0.0, 0.007, len(fechas))
    columnas = {}
    for i, ticker in enumerate(qe.UNIVERSO):
        escala = 0.05 if ticker == qe.REFUGIO else 1.0
        retornos = escala * (0.0003 + mercado * (0.3 + 0.1 * (i % 8)) + rng.normal(0.0, 0.006, len(fechas)))
        columnas[ticker] = 100.0 * np.cumprod(1.0 + retornos)
    precios = pd.DataFrame(columnas, index=fechas)
    for ticker, rueda in NACIMIENTOS.items():
        precios.loc[: fechas[rueda], ticker] = np.nan
    return precios


@pytest.fixture(scope="module", params=["sinteticos", "reales"])
def precios(request) -> pd.DataFrame:
    if request.param == "sinteticos":
        return precios_sinteticos()
    if not qe.RUTA_PRECIOS.exists():
        pytest.skip("Sin data/prices.parquet: correr update_data.py")
    return qe.cargar_precios()


CLAVES_CAUSALES = ["pesos_señal", "pesos_previos", "pesos_ejecutados", "retornos", "turnover", "equity", "drawdown"]


def assert_mismo_pasado(original, alterado, T):
    for clave in CLAVES_CAUSALES:
        antes = original[clave].loc[:T]
        despues = alterado[clave].loc[:T]
        assert len(antes) > 0, clave
        assert antes.index.equals(despues.index), clave
        assert np.array_equal(antes.to_numpy(), despues.to_numpy()), clave


@pytest.mark.parametrize("perfil", RESTRICCIONES)
@pytest.mark.parametrize("posicion", [0.45, 0.60, 0.85])
@pytest.mark.parametrize("en_rebalanceo", [True, False], ids=["T=fin_de_mes", "T=dia_cualquiera"])
def test_alterar_el_futuro_no_cambia_el_pasado(precios, perfil, posicion, en_rebalanceo):
    restricciones = RESTRICCIONES[perfil]
    rebalanceos = qe.fechas_de_rebalanceo(precios.index)
    T = rebalanceos[int(len(rebalanceos) * posicion)]
    if not en_rebalanceo:
        T = precios.index[precios.index.get_loc(T) + 8]

    alterados = precios.copy()
    alterados.loc[alterados.index > T] *= 5

    original = qe.simular_walk_forward(precios, restricciones)
    alterado = qe.simular_walk_forward(alterados, restricciones)

    # Pesos en T
    pesos_t = qe.calcular_pesos_adaptativos(precios.loc[:T], restricciones)
    pesos_t_alterado = qe.calcular_pesos_adaptativos(alterados.loc[:T], restricciones)
    pd.testing.assert_series_equal(pesos_t, pesos_t_alterado, check_exact=True)
    if en_rebalanceo:
        pd.testing.assert_series_equal(alterado["pesos_señal"].loc[T], pesos_t, check_exact=True, check_names=False)

    # Todas las señales, operaciones, retornos, costos y curva hasta T
    assert_mismo_pasado(original, alterado, T)

    # La primera operación posterior a la señal de T usa solo la cartera derivada hasta T:
    # aunque desde T+1 cambien todos los precios, la banda decide exactamente lo mismo.
    if en_rebalanceo:
        siguiente = precios.index[precios.index.get_loc(T) + 1]
        for clave in ["pesos_ejecutados", "turnover"]:
            assert np.array_equal(original[clave].loc[siguiente], alterado[clave].loc[siguiente]), clave

    # Los benchmarks tampoco miran hacia adelante
    for pesos in qe.BENCHMARKS.values():
        assert_mismo_pasado_benchmark(precios, alterados, pesos, original, alterado, T)

    # Control: la alteración sí se nota después de T (si no, el test no probaría nada)
    assert not np.array_equal(original["retornos"].loc[T:].to_numpy(), alterado["retornos"].loc[T:].to_numpy())


def assert_mismo_pasado_benchmark(precios, alterados, pesos, original, alterado, T):
    antes = qe.simular_benchmark(precios, pesos, original["turnover"].index)
    despues = qe.simular_benchmark(alterados, pesos, alterado["turnover"].index)
    for clave in ["retornos", "turnover", "equity", "drawdown"]:
        assert np.array_equal(antes[clave].loc[:T].to_numpy(), despues[clave].loc[:T].to_numpy()), clave


def test_cortar_la_historia_en_T_da_el_mismo_pasado(precios):
    T = precios.index[int(len(precios) * 0.7)]
    completo = qe.simular_walk_forward(precios, RESTRICCIONES["agresivo"])
    cortado = qe.simular_walk_forward(precios.loc[:T], RESTRICCIONES["agresivo"])
    assert np.array_equal(cortado["retornos"].to_numpy(), completo["retornos"].loc[:T].to_numpy())
    for clave in ["pesos_señal", "pesos_ejecutados"]:
        filas = cortado[clave]
        pd.testing.assert_frame_equal(filas, completo[clave].loc[filas.index], check_exact=True)


def test_la_señal_rige_recien_en_la_rueda_siguiente(precios):
    simulacion = qe.simular_walk_forward(precios, RESTRICCIONES["agresivo"])
    primera_señal = simulacion["pesos_señal"].index[0]
    siguiente = precios.index[precios.index.get_loc(primera_señal) + 1]
    assert simulacion["retornos"].index[0] == siguiente
    assert simulacion["turnover"].index[0] == siguiente
    with pytest.raises(ValueError):
        qe.simular_walk_forward(precios, RESTRICCIONES["agresivo"], rezago=0)


@pytest.mark.parametrize("perfil", RESTRICCIONES)
def test_los_pesos_respetan_las_restricciones(precios, perfil):
    restricciones = RESTRICCIONES[perfil]
    pesos = qe.simular_walk_forward(precios, restricciones)["pesos_señal"]
    tolerancia = 1e-9
    assert np.allclose(pesos.sum(axis=1), 1.0)
    assert (pesos >= -tolerancia).all().all()
    assert (pesos[qe.ACTIVOS_RIESGO] <= restricciones["max_single_asset"] + tolerancia).all().all()
    assert (pesos[qe.RENTA_VARIABLE].sum(axis=1) <= restricciones["max_equity"] + tolerancia).all()
    # Ningún activo recibe peso antes de tener 200 ruedas de historia propia
    for ticker in qe.ACTIVOS_RIESGO:
        con_peso = pesos.index[pesos[ticker] > 0]
        if len(con_peso):
            assert precios[ticker].loc[: con_peso[0]].count() >= qe.VENTANA_TENDENCIA


@pytest.mark.parametrize("perfil", RESTRICCIONES)
def test_presupuesto_por_clase_filtro_escalonado_y_refugio_en_shy(precios, perfil):
    """Cada clase usa como mucho su presupuesto estratégico, un activo bajista (0%) no tiene peso
    y todo lo no invertido queda en SHY. La fórmula exacta la verifica test_rendimiento.py."""
    restricciones = RESTRICCIONES[perfil]
    presupuesto = qe.asignacion_estrategica(restricciones["max_equity"])
    assert sum(presupuesto.values()) == pytest.approx(1.0)
    assert presupuesto["liquidez"] == 0 and min(presupuesto.values()) >= 0
    mercado = qe.preparar_mercado(precios)
    clases = pd.Series(qe.CLASES)
    tolerancia = 1e-12
    for fecha, lectura in mercado.items():
        pesos = pd.Series(qe._asignar(lectura, *qe._validar_restricciones(restricciones)), index=qe.UNIVERSO)
        por_clase = pesos.groupby(clases).sum()
        for clase in ("renta_variable", "renta_fija", "cobertura"):
            assert por_clase[clase] <= presupuesto[clase] + tolerancia, (fecha, clase)
        tendencia = pd.Series(lectura.tendencia, index=qe.UNIVERSO)
        assert set(tendencia.dropna().unique()) <= {0.0, 0.5, 1.0}
        assert (pesos[tendencia == 0] == 0).all(), fecha
        assert (pesos[tendencia.isna() & (pesos.index != qe.REFUGIO)] == 0).all(), fecha
        assert pesos[qe.REFUGIO] == pytest.approx(1.0 - pesos[qe.ACTIVOS_RIESGO].sum(), abs=1e-12), fecha


def restricciones_de(perfil: str) -> dict:
    return next(
        {"vol_target": vol, "max_equity": equity, "max_single_asset": single}
        for _, nombre, vol, equity, single in qe.PERFILES
        if nombre == perfil
    )


@pytest.mark.parametrize("perfil", [nombre for _, nombre, *_ in qe.PERFILES])
def test_ninguna_posicion_de_riesgo_queda_debajo_del_piso(precios, perfil):
    """En la señal, en lo operado en cada rebalanceo y en la cartera de hoy, cada activo de riesgo
    tiene 0 o al menos el piso operativo de 2%; lo que no llega está en SHY."""
    restricciones = restricciones_de(perfil)
    simulacion = qe.simular_walk_forward(precios, restricciones)
    hoy = qe.calcular_pesos_adaptativos(precios, restricciones).to_frame().T
    for nombre, pesos in (("señal", simulacion["pesos_señal"]), ("operado", simulacion["pesos_ejecutados"]), ("hoy", hoy)):
        riesgo = pesos[qe.ACTIVOS_RIESGO]
        debajo = (riesgo > 0) & (riesgo < qe.PISO_OPERATIVO)
        assert not debajo.any().any(), (nombre, riesgo[debajo.any(axis=1)].index[:3].tolist())
        assert np.allclose(pesos[qe.REFUGIO], 1.0 - riesgo.sum(axis=1), atol=1e-12), nombre


def test_lo_que_queda_debajo_del_piso_va_a_shy_y_no_se_reparte():
    """Un activo con señal cuya parte no llega a 2% no se compra; su peso va a SHY y los demás no cambian."""
    lectura = qe.Lectura(
        base=np.array([{"SPY": 0.6, "EEM": 0.015}.get(t, 0.0) for t in qe.UNIVERSO]),
        cov=np.zeros((len(qe.UNIVERSO), len(qe.UNIVERSO))),
        tendencia=np.array([np.nan if t == qe.REFUGIO else 1.0 for t in qe.UNIVERSO]),
    )
    pesos = pd.Series(qe._asignar(lectura, 1.0, 1.0, 1.0), index=qe.UNIVERSO)
    assert pesos["EEM"] == 0.0  # 1,5% de renta variable: debajo del piso
    assert pesos["SPY"] == 0.6
    assert pesos["SHY"] == pytest.approx(0.4)


def ventana_con_ultimo(**ultimos) -> pd.DataFrame:
    """200 ruedas planas en 100 y un último precio por activo: las dos medias quedan apenas sobre 100."""
    return pd.DataFrame(
        {t: np.r_[np.full(qe.VENTANA_TENDENCIA - 1, 100.0), precio] for t, precio in ultimos.items()},
        index=pd.bdate_range("2020-01-01", periods=qe.VENTANA_TENDENCIA),
    )


def test_el_filtro_escalonado_da_100_50_o_0():
    fechas = pd.bdate_range("2020-01-01", periods=qe.VENTANA_TENDENCIA)
    sube = np.linspace(100.0, 150.0, qe.VENTANA_TENDENCIA)
    ventana = pd.DataFrame(
        {
            "las_dos": sube,  # bien por encima de la media de 200 y de la de 126
            "solo_larga": np.r_[np.full(100, 100.0), np.full(99, 130.0), 122.0],  # sobre la de 200, bajo la de 126
            "solo_media": np.r_[np.full(100, 150.0), np.full(99, 100.0), 125.0],  # sobre la de 126, bajo la de 200
            "ninguna": sube[::-1],
        },
        index=fechas,
    )
    exposicion, estado = qe._exposicion_por_tendencia(ventana, list(ventana))
    assert exposicion.tolist() == [1.0, 0.5, 0.5, 0.0]
    assert estado == {"las_dos": (True, True), "solo_larga": (True, False), "solo_media": (False, True), "ninguna": (False, False)}


def test_la_histeresis_conserva_la_lectura_dentro_de_la_banda():
    activos = ["adentro_arriba", "adentro_abajo", "afuera_arriba", "afuera_abajo"]
    ventana = ventana_con_ultimo(adentro_arriba=101.0, adentro_abajo=99.0, afuera_arriba=104.0, afuera_abajo=96.0)
    # Sin estado previo, dentro de la banda decide el lado de la media.
    _, sin_previo = qe._exposicion_por_tendencia(ventana, activos)
    assert sin_previo == {
        "adentro_arriba": (True, True),
        "adentro_abajo": (False, False),
        "afuera_arriba": (True, True),
        "afuera_abajo": (False, False),
    }
    # Con estado previo opuesto, dentro de la banda se mantiene; fuera de ella, manda el precio.
    opuesto = {t: (not a, not b) for t, (a, b) in sin_previo.items()}
    exposicion, estado = qe._exposicion_por_tendencia(ventana, activos, opuesto)
    assert estado["adentro_arriba"] == (False, False) and estado["adentro_abajo"] == (True, True)
    assert estado["afuera_arriba"] == (True, True) and estado["afuera_abajo"] == (False, False)
    assert exposicion.tolist() == [0.0, 1.0, 1.0, 0.0]


def test_la_memoria_del_filtro_no_mira_el_futuro(precios):
    """Cada lectura (y su estado) depende solo de precios hasta su fecha: cortar la historia en T o
    alterar todo lo posterior a T no cambia nada hasta T, ni lo que se lee al cierre de T."""
    completo = qe.preparar_mercado(precios)
    fechas = list(completo)
    for T in (fechas[len(fechas) // 3], fechas[2 * len(fechas) // 3]):
        posicion = precios.index.get_loc(T)
        alterados = precios.copy()
        alterados.iloc[posicion + 1 :] *= np.linspace(0.5, 1.8, len(precios) - posicion - 1)[:, None]
        cortado = qe.preparar_mercado(precios.loc[:T])
        con_otro_futuro = qe.preparar_mercado(alterados)
        for t in [f for f in fechas if f < T]:
            for otro in (cortado, con_otro_futuro):
                assert np.array_equal(otro[t].base, completo[t].base), t
                assert np.array_equal(otro[t].tendencia, completo[t].tendencia, equal_nan=True), t
                assert dict(otro[t].estado) == dict(completo[t].estado), t
        assert dict(con_otro_futuro[T].estado) == dict(completo[T].estado)
        # Leer en T sin el backtest armado reconstruye la misma memoria que el backtest.
        hoy = qe.leer_mercado_hoy(precios.loc[:T])
        assert np.array_equal(hoy.base, completo[T].base) and dict(hoy.estado) == dict(completo[T].estado)
        assert np.array_equal(qe.leer_mercado_hoy(alterados.loc[:T]).base, hoy.base)


def test_los_pesos_de_hoy_usan_la_memoria_del_backtest(precios):
    restricciones = RESTRICCIONES["agresivo"]
    señales = qe.simular_walk_forward(precios, restricciones)["pesos_señal"]
    for t in señales.index[[5, len(señales) // 2, -1]]:
        pesos = qe.calcular_pesos_adaptativos(precios.loc[:t], restricciones)
        assert np.array_equal(pesos.to_numpy(), señales.loc[t].to_numpy()), t


# --- Banda de no-operación ---------------------------------------------------


@pytest.mark.parametrize("perfil", RESTRICCIONES)
def test_lo_operado_respeta_banda_topes_y_volatilidad(precios, perfil):
    restricciones = RESTRICCIONES[perfil]
    simulacion = qe.simular_walk_forward(precios, restricciones)
    señales, ejecutados = simulacion["pesos_señal"], simulacion["pesos_ejecutados"]
    tolerancia = 1e-9
    assert np.allclose(ejecutados.sum(axis=1), 1.0)
    assert (ejecutados >= -tolerancia).all().all()
    assert (ejecutados[qe.ACTIVOS_RIESGO] <= restricciones["max_single_asset"] + tolerancia).all().all()
    assert (ejecutados[qe.RENTA_VARIABLE].sum(axis=1) <= restricciones["max_equity"] + tolerancia).all()

    for fecha, pesos in ejecutados.iterrows():
        t = precios.index[precios.index.get_loc(fecha) - 1]  # fecha de la señal
        objetivo = señales.loc[t]
        # Nunca queda en cartera algo que la señal sacó
        assert (pesos[qe.ACTIVOS_RIESGO][objetivo[qe.ACTIVOS_RIESGO] == 0] == 0).all(), fecha
        en_cartera = [a for a in qe.ACTIVOS_RIESGO if pesos[a] > 0]
        if en_cartera:
            cov = qe._covarianza(qe._ventana_tendencia(precios.loc[:t]), en_cartera)
            assert qe._volatilidad_ex_ante(pesos, cov) <= restricciones["vol_target"] + tolerancia, fecha


@pytest.mark.parametrize("perfil", [nombre for _, nombre, *_ in qe.PERFILES])
def test_la_banda_se_cumple_en_cada_rebalanceo(precios, perfil):
    """Lo operado es k × (lo que ya había, si el cambio era chico y ningún tope obligó; si no, el objetivo).

    k <= 1 es el único recorte proporcional permitido: el del volatility targeting. Una posición que
    ese recorte deja debajo del piso operativo sale (queda en 0), y lo que ya había derivado debajo
    del piso no se mantiene.
    """
    restricciones = next(
        {"vol_target": vol, "max_equity": equity, "max_single_asset": single}
        for _, nombre, vol, equity, single in qe.PERFILES
        if nombre == perfil
    )
    simulacion = qe.simular_walk_forward(precios, restricciones)
    columnas = qe.ACTIVOS_RIESGO
    mantenidos = 0
    for fecha, operado in simulacion["pesos_ejecutados"].iloc[1:].iterrows():
        t = precios.index[precios.index.get_loc(fecha) - 1]
        objetivo = simulacion["pesos_señal"].loc[t, columnas].to_numpy()
        previo = simulacion["pesos_previos"].loc[fecha, columnas].to_numpy()
        operado = operado[columnas].to_numpy()
        chico = (np.abs(objetivo - previo) < qe.BANDA_NO_OPERACION) & (objetivo > 0) & (previo >= qe.PISO_OPERATIVO)
        assert (operado[objetivo == 0] == 0).all(), fecha
        if not (operado > 0).any():
            continue
        i = np.flatnonzero(operado > 0)[0]
        candidatos = [1.0, operado[i] / objetivo[i]] + ([operado[i] / previo[i]] if chico[i] else [])

        def explicado(k, base):
            return np.isclose(operado, k * base, atol=1e-10) | ((operado == 0) & (k * base < qe.PISO_OPERATIVO))

        explica = [
            k
            for k in candidatos
            if k <= 1 + 1e-9 and np.all(explicado(k, objetivo) | (chico & explicado(k, previo)))
        ]
        assert explica, fecha
        mantenidos += int((chico & np.isclose(operado, max(explica) * previo, atol=1e-10)).sum())
    assert mantenidos > 0


def test_la_banda_reduce_la_rotacion(precios):
    """No está garantizado perfil por perfil (el camino de la cartera cambia): se mide sobre los tres juntos."""
    mercado = qe.preparar_mercado(precios)
    total_sin = total_con = 0.0
    for _, _, vol, equity, single in qe.PERFILES:
        restricciones = {"vol_target": vol, "max_equity": equity, "max_single_asset": single}
        sin_banda = qe.simular_walk_forward(precios, restricciones, banda=0, mercado=mercado)
        con_banda = qe.simular_walk_forward(precios, restricciones, mercado=mercado)
        pd.testing.assert_frame_equal(sin_banda["pesos_señal"], con_banda["pesos_señal"], check_exact=True)
        total_sin += sin_banda["turnover"].sum()
        total_con += con_banda["turnover"].sum()
    assert total_con < total_sin
    # banda=0 es exactamente la estrategia de siempre: se opera el objetivo
    assert np.array_equal(sin_banda["pesos_ejecutados"].to_numpy(), sin_banda["pesos_señal"].to_numpy()[: len(sin_banda["pesos_ejecutados"])])
    with pytest.raises(ValueError):
        qe.simular_walk_forward(precios, restricciones, banda=-0.01)


def cartera(**pesos) -> pd.Series:
    serie = pd.Series(pesos, dtype=float).reindex(qe.UNIVERSO, fill_value=0.0)
    serie[qe.REFUGIO] = 1.0 - serie[qe.ACTIVOS_RIESGO].sum()
    return serie


SIN_TOPES = {"vol_target": 10.0, "max_equity": 1.0, "max_single_asset": 1.0}


def aplicar(objetivo, actuales, **restricciones):
    return qe.aplicar_banda(objetivo, actuales, precios_sinteticos(), {**SIN_TOPES, **restricciones})


def test_banda_mantiene_cambios_chicos_y_ejecuta_los_grandes():
    pesos = aplicar(cartera(SPY=0.30, TLT=0.30, GLD=0.10), cartera(SPY=0.33, TLT=0.20, GLD=0.06))
    assert pesos["SPY"] == 0.33  # diferencia de 3 puntos: no se opera
    assert pesos["TLT"] == 0.30  # 10 puntos: se opera
    assert pesos["GLD"] == 0.06
    assert pesos["SHY"] == pytest.approx(1 - 0.33 - 0.30 - 0.06)


def test_las_entradas_se_ejecutan_aunque_sean_chicas():
    pesos = aplicar(cartera(SPY=0.30, EEM=0.02), cartera(SPY=0.30))
    assert pesos["EEM"] == 0.02


def test_las_salidas_se_ejecutan_aunque_sean_chicas():
    pesos = aplicar(cartera(SPY=0.30), cartera(SPY=0.30, EEM=0.02))
    assert pesos["EEM"] == 0.0


@pytest.mark.parametrize(
    "objetivo, actuales, restricciones",
    [
        (cartera(SPY=0.40), cartera(SPY=0.43), {"max_single_asset": 0.40}),
        (cartera(SPY=0.30, QQQ=0.25), cartera(SPY=0.34, QQQ=0.24), {"max_equity": 0.55}),
        (cartera(SPY=0.50, TLT=0.40, GLD=0.10), cartera(SPY=0.54, TLT=0.43), {}),
    ],
    ids=["tope_por_activo", "tope_renta_variable", "suma_mayor_a_uno"],
)
def test_los_topes_mandan_sobre_la_banda(objetivo, actuales, restricciones):
    pesos = aplicar(objetivo, actuales, **restricciones)
    assert pesos.sum() == pytest.approx(1.0)
    assert pesos["SHY"] >= 0
    assert pesos[qe.ACTIVOS_RIESGO].max() <= restricciones.get("max_single_asset", 1.0) + 1e-9
    assert pesos[qe.RENTA_VARIABLE].sum() <= restricciones.get("max_equity", 1.0) + 1e-9
    assert pesos["SPY"] == objetivo["SPY"]  # el mayor excedente vuelve al objetivo


def test_si_lo_mantenido_pasa_la_volatilidad_objetivo_se_reduce():
    historia = precios_sinteticos()
    actuales = cartera(SPY=0.32, QQQ=0.32)
    cov = qe._covarianza(qe._ventana_tendencia(historia), ["SPY", "QQQ"])
    vol_target = qe._volatilidad_ex_ante(cartera(SPY=0.30, QQQ=0.30), cov)
    pesos = aplicar(cartera(SPY=0.30, QQQ=0.30), actuales, vol_target=vol_target)
    assert qe._volatilidad_ex_ante(pesos, cov) == pytest.approx(vol_target)
    assert pesos["SPY"] == pytest.approx(pesos["QQQ"])
    assert pesos.sum() == pytest.approx(1.0)


def test_lo_que_el_recorte_de_volatilidad_deja_debajo_del_piso_sale():
    historia = precios_sinteticos()
    cov = qe._covarianza(qe._ventana_tendencia(historia), ["SPY", "QQQ"])
    actuales = cartera(SPY=0.32, QQQ=0.021)
    vol_target = 0.9 * qe._volatilidad_ex_ante(actuales, cov)  # el recorte lleva QQQ a 1,9%
    pesos = aplicar(cartera(SPY=0.30, QQQ=0.021), actuales, vol_target=vol_target)
    assert pesos["QQQ"] == 0.0
    assert 0 < pesos["SPY"] < 0.32 and qe._volatilidad_ex_ante(pesos, cov) <= vol_target + 1e-12
    assert pesos.sum() == pytest.approx(1.0)


def test_lo_que_derivo_debajo_del_piso_vuelve_al_objetivo():
    # EEM derivó a 1,9%: el cambio es menor que la banda, pero no se mantiene una posición debajo del piso.
    pesos = aplicar(cartera(SPY=0.30, EEM=0.03), cartera(SPY=0.30, EEM=0.019))
    assert pesos["EEM"] == 0.03
    # Con el objetivo en 0 sale, como cualquier salida.
    assert aplicar(cartera(SPY=0.30), cartera(SPY=0.30, EEM=0.019))["EEM"] == 0.0


# --- Universo y fechas de inicio ---------------------------------------------


def test_universo_multiactivo():
    assert len(qe.UNIVERSO) == len(set(qe.UNIVERSO)) == 24
    por_clase = pd.Series(qe.CLASES).value_counts().to_dict()
    assert por_clase == {"renta_variable": 12, "renta_fija": 7, "cobertura": 4, "liquidez": 1}
    assert [t for t, c in qe.CLASES.items() if c == "liquidez"] == [qe.REFUGIO] == ["SHY"]
    assert {t for pesos in qe.BENCHMARKS.values() for t in pesos} <= set(qe.UNIVERSO)


def con_activo_nuevo(hueco: bool = False):
    """HYG nace en la rueda 901 y sube sin pausa: apenas exista para el motor, lo va a querer."""
    precios = precios_sinteticos()
    nacimiento = NACIMIENTOS["HYG"] + 1
    ruedas = len(precios) - nacimiento
    paso = 0.0005 + 0.001 * (np.arange(ruedas) % 2)
    precios.iloc[nacimiento:, precios.columns.get_loc("HYG")] = 100.0 * np.cumprod(1.0 + paso)
    if hueco:
        precios.iloc[nacimiento + 50, precios.columns.get_loc("HYG")] = np.nan
    return precios, nacimiento


def test_un_activo_no_existe_antes_de_sus_200_ruedas():
    precios, nacimiento = con_activo_nuevo()
    sin_el = precios.assign(HYG=np.nan)
    antes = precios.index[nacimiento + 198]  # 199 precios publicados
    justo = precios.index[nacimiento + 199]  # 200
    restricciones = RESTRICCIONES["agresivo"]

    # Hasta la rueda 199 el motor decide exactamente lo mismo que si HYG no existiera
    historia = precios.loc[:antes]
    assert historia["HYG"].count() == 199
    pd.testing.assert_series_equal(
        qe.calcular_pesos_adaptativos(historia, restricciones),
        qe.calcular_pesos_adaptativos(sin_el.loc[:antes], restricciones),
        check_exact=True,
    )
    assert qe.resumen_regimen(historia) == qe.resumen_regimen(sin_el.loc[:antes])

    assert qe.calcular_pesos_adaptativos(precios.loc[:justo], restricciones)["HYG"] > 0
    assert "HYG" in qe.resumen_regimen(precios.loc[:justo])["activos_en_tendencia"]

    # En el walk-forward: ninguna señal anterior lo tiene, el pasado no se rellena
    # y el backtest no se recorta a su fecha de nacimiento
    completo = qe.simular_walk_forward(precios, restricciones)
    señales = completo["pesos_señal"]
    assert (señales.loc[:antes, "HYG"] == 0).all()
    assert (señales.loc[justo:, "HYG"] > 0).any()
    assert señales.index[0] < precios.index[nacimiento]
    pd.testing.assert_frame_equal(
        señales.loc[:antes], qe.simular_walk_forward(sin_el, restricciones)["pesos_señal"].loc[:antes], check_exact=True
    )


def test_un_hueco_completado_no_cuenta_como_rueda_de_historia():
    precios, nacimiento = con_activo_nuevo(hueco=True)
    restricciones = RESTRICCIONES["agresivo"]
    assert qe.calcular_pesos_adaptativos(precios.iloc[: nacimiento + 200], restricciones)["HYG"] == 0
    assert qe.calcular_pesos_adaptativos(precios.iloc[: nacimiento + 201], restricciones)["HYG"] > 0


def test_con_precios_reales_nadie_entra_antes_de_tiempo():
    if not qe.RUTA_PRECIOS.exists():
        pytest.skip("Sin data/prices.parquet: correr update_data.py")
    precios = qe.cargar_precios()
    simulacion = qe.simular_walk_forward(precios, RESTRICCIONES["agresivo"])
    inicio = simulacion["pesos_señal"].index[0]
    nacidos_despues = 0
    for ticker in qe.ACTIVOS_RIESGO:
        publicados = precios[ticker].dropna().index
        habil = publicados[qe.VENTANA_TENDENCIA - 1]  # primera fecha con 200 precios
        assert (simulacion["pesos_señal"].loc[simulacion["pesos_señal"].index < habil, ticker] == 0).all(), ticker
        nacidos_despues += publicados[0] > inicio
    assert nacidos_despues >= 5  # el backtest arranca antes de que existan varios de ellos
    assert inicio < pd.Timestamp("2004-01-01")


def test_el_mercado_precalculado_no_cambia_el_resultado(precios):
    mercado = qe.preparar_mercado(precios)
    for restricciones in RESTRICCIONES.values():
        assert qe.run_backtest(precios, restricciones, mercado=mercado) == qe.run_backtest(precios, restricciones)


# --- Benchmarks y stress test ------------------------------------------------


def test_benchmarks_sobre_las_mismas_fechas(precios):
    resultado = qe.run_backtest(precios, RESTRICCIONES["agresivo"])
    puntos = len(resultado["series"]["fechas"])
    assert set(resultado["benchmarks"]) == {"60_40", "spy"}
    for referencia in resultado["benchmarks"].values():
        assert len(referencia["series"]["equity"]) == len(referencia["series"]["drawdown"]) == puntos
        assert referencia["series"]["equity"][0] == 100.0
        assert {"cagr", "volatilidad", "sharpe", "sortino", "max_drawdown"} <= set(referencia["metricas"])

    # 100% SPY: se compra una vez, paga 10 bps y desde ahí replica el retorno total
    simulacion = qe.simular_walk_forward(precios, RESTRICCIONES["agresivo"])
    spy = qe.simular_benchmark(precios, qe.BENCHMARKS["spy"], simulacion["turnover"].index)
    assert spy["equity"].index.equals(simulacion["equity"].index)
    tramo = precios["SPY"].loc[spy["equity"].index]
    assert spy["equity"].iloc[-1] == pytest.approx(100 * 0.999 * tramo.iloc[-1] / tramo.iloc[0])
    assert spy["turnover"].iloc[0] == pytest.approx(1.0)
    assert spy["turnover"].iloc[1:].max() == pytest.approx(0.0, abs=1e-12)


def test_el_60_40_rebalancea_cada_mes_con_costo(precios):
    fechas = qe.simular_walk_forward(precios, RESTRICCIONES["agresivo"])["turnover"].index
    con_costo = qe.simular_benchmark(precios, qe.BENCHMARKS["60_40"], fechas)
    sin_costo = qe.simular_benchmark(precios, qe.BENCHMARKS["60_40"], fechas, costo_bps=0)
    assert con_costo["turnover"].index.equals(fechas)
    assert (con_costo["pesos_ejecutados"]["SPY"] == 0.6).all()
    assert (con_costo["pesos_ejecutados"]["IEF"] == 0.4).all()
    primera = fechas[0]
    retornos = precios[["SPY", "IEF"]].pct_change(fill_method=None).loc[primera]
    assert sin_costo["retornos"].iloc[0] == pytest.approx(0.6 * retornos["SPY"] + 0.4 * retornos["IEF"])
    assert con_costo["retornos"].iloc[0] == pytest.approx(0.999 * (1 + sin_costo["retornos"].iloc[0]) - 1)
    assert con_costo["equity"].iloc[-1] < sin_costo["equity"].iloc[-1]


def test_stress_test_calculado_a_mano():
    fechas = pd.to_datetime(["2020-01-30", "2020-01-31", "2020-02-14", "2020-03-16", "2020-03-31", "2020-04-30"])
    equity = pd.Series([90.0, 100.0, 110.0, 77.0, 88.0, 120.0], index=fechas)
    resultado = qe.calcular_stress_tests({"estrategia": {"equity": equity}})
    assert [r["id"] for r in resultado] == ["covid_2020"]  # los otros episodios no están cubiertos
    covid = resultado[0]
    assert (covid["inicio"], covid["fin"]) == ("2020-01-31", "2020-03-31")
    assert covid["estrategia"]["retorno"] == pytest.approx(-0.12)
    assert covid["estrategia"]["max_drawdown"] == pytest.approx(-0.30)
    # Una ventana cubierta a medias no se informa
    assert qe.calcular_stress_tests({"estrategia": {"equity": equity.loc[:"2020-03-16"]}}) == []
    assert qe.calcular_stress_tests({"estrategia": {"equity": equity.loc["2020-02-14":]}}) == []


def test_stress_tests_del_backtest(precios):
    resultado = qe.run_backtest(precios, RESTRICCIONES["conservador"])
    episodios = {r["id"] for r in resultado["stress_tests"]}
    assert "crisis_2008" in episodios
    if resultado["periodo"]["fin"] >= "2022-10-31":
        assert episodios == set(qe.CRISIS)
    for episodio in resultado["stress_tests"]:
        for nombre in ["estrategia", "60_40", "spy"]:
            assert -1 < episodio[nombre]["max_drawdown"] <= 0
            assert episodio[nombre]["retorno"] >= episodio[nombre]["max_drawdown"] - 1e-12


# --- Salida y formulario -----------------------------------------------------


@pytest.mark.parametrize("perfil", [nombre for _, nombre, *_ in qe.PERFILES])
def test_el_regimen_lee_el_filtro_d1_y_cuadra_con_la_cartera(precios, perfil):
    """La tarjeta de régimen cuenta los activos al 100%, 50% y 0% con el mismo filtro que arma la
    cartera; los que tienen señal son exactamente los ETFs de riesgo en cartera más los que dejó
    afuera el piso operativo."""
    resultado = qe.run_backtest(precios, restricciones_de(perfil))
    regimen, tendencia = resultado["regimen"], resultado["tendencia_hoy"]
    filtro = regimen["filtro"]
    for nombre, nivel in (("completo", 1.0), ("medio", 0.5), ("cero", 0.0)):
        assert filtro[nombre] == [t for t, e in tendencia.items() if e == nivel], nombre
    con_señal = set(filtro["completo"] + filtro["medio"])
    assert set(regimen["activos_en_tendencia"]) == con_señal
    assert regimen["activos_fuera_de_tendencia"] == filtro["cero"]
    en_cartera = {t for t in qe.ACTIVOS_RIESGO if resultado["pesos_hoy"][t] > 0}
    fuera = set(resultado["fuera_por_piso_hoy"])
    assert en_cartera | fuera == con_señal and not en_cartera & fuera
    assert resultado["piso_operativo"] == qe.PISO_OPERATIVO
    exposicion_spy = tendencia[qe.REFERENCIA_REGIMEN]
    esperado = (
        "Risk-On" if exposicion_spy == 1 and regimen["amplitud"] >= 0.5
        else "Risk-Off" if exposicion_spy == 0 and regimen["amplitud"] < 0.5
        else "Transición"
    )
    assert regimen["regimen"] == esperado


def test_sortino_sobre_shy_calculado_a_mano():
    fechas = pd.bdate_range("2020-01-01", periods=4)
    retornos = pd.Series([0.02, -0.01, 0.03, -0.02], index=fechas)
    refugio = pd.Series([0.001, 0.001, 0.001, 0.001], index=fechas)
    equity = pd.concat([pd.Series([100.0], index=[fechas[0] - pd.Timedelta(days=1)]), 100 * (1 + retornos).cumprod()])
    simulacion = {"retornos": retornos, "retornos_refugio": refugio, "equity": equity,
                  "drawdown": equity / equity.cummax() - 1, "turnover": pd.Series([1.0], index=fechas[:1])}
    exceso = np.array([0.019, -0.011, 0.029, -0.021])
    bajista = np.sqrt((0.011**2 + 0.021**2) / 4)  # los días sobre SHY cuentan como 0
    assert qe.calcular_metricas(simulacion)["sortino"] == pytest.approx(exceso.mean() / bajista * np.sqrt(252))


def test_el_resultado_es_serializable(precios):
    resultado = qe.run_backtest(precios, RESTRICCIONES["conservador"])
    json.dumps(resultado, allow_nan=False)
    assert resultado["series"]["equity"][0] == 100.0
    assert sum(resultado["pesos_hoy"].values()) == pytest.approx(1.0)
    assert list(resultado["clases"]) == list(resultado["pesos_hoy"]) == qe.UNIVERSO


def test_mapeo_del_formulario():
    cauto = qe.map_form_to_constraints({"respuestas": [0, 0, 0, 0, 0, 0, 0]})
    assert (cauto["puntaje"], cauto["perfil"]) == (6, "conservador")
    assert (cauto["vol_target"], cauto["max_equity"]) == (0.04, 0.10)

    audaz = qe.map_form_to_constraints({"respuestas": [3, 3, 3, 3, 3, 3, 3]})
    assert (audaz["puntaje"], audaz["perfil"], audaz["ajustes"]) == (24, "agresivo", [])
    assert (audaz["vol_target"], audaz["max_equity"], audaz["max_single_asset"]) == (0.15, 0.85, 0.40)

    # Puntaje agresivo, pero vendería todo ante una caída: manda el tope
    contradictorio = qe.map_form_to_constraints(dict(zip(qe.PREGUNTAS, [3, 3, 0, 3, 3, 3, 1])))
    assert contradictorio["perfil"] == "agresivo"
    assert (contradictorio["vol_target"], contradictorio["max_equity"]) == (0.05, 0.20)

    for invalido in [[0] * 6, [4, 0, 0, 0, 0, 0, 0], {"objetivo": 1}, "3333333"]:
        with pytest.raises(ValueError):
            qe.map_form_to_constraints({"respuestas": invalido})
