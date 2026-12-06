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


def precios_sinteticos() -> pd.DataFrame:
    """Caminatas aleatorias con semilla fija; GLD y EEM empiezan más tarde, como en la realidad."""
    fechas = pd.bdate_range("2005-01-03", periods=1800)
    rng = np.random.default_rng(7)
    mercado = rng.normal(0.0, 0.007, len(fechas))
    columnas = {}
    for i, ticker in enumerate(qe.UNIVERSO):
        escala = 0.05 if ticker == qe.REFUGIO else 1.0
        retornos = escala * (0.0003 + mercado * (0.3 + 0.1 * i) + rng.normal(0.0, 0.006, len(fechas)))
        columnas[ticker] = 100.0 * np.cumprod(1.0 + retornos)
    precios = pd.DataFrame(columnas, index=fechas)
    precios.loc[: fechas[300], "EEM"] = np.nan
    precios.loc[: fechas[600], "GLD"] = np.nan
    return precios


@pytest.fixture(scope="module", params=["sinteticos", "reales"])
def precios(request) -> pd.DataFrame:
    if request.param == "sinteticos":
        return precios_sinteticos()
    if not qe.RUTA_PRECIOS.exists():
        pytest.skip("Sin data/prices.parquet: correr update_data.py")
    return qe.cargar_precios()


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

    # Todas las señales, retornos, costos y curva hasta T
    for clave in ["pesos_señal", "retornos", "turnover", "equity", "drawdown"]:
        antes = original[clave].loc[:T]
        despues = alterado[clave].loc[:T]
        assert len(antes) > 0, clave
        assert antes.index.equals(despues.index), clave
        assert np.array_equal(antes.to_numpy(), despues.to_numpy()), clave

    # Control: la alteración sí se nota después de T (si no, el test no probaría nada)
    assert not np.array_equal(original["retornos"].loc[T:].to_numpy(), alterado["retornos"].loc[T:].to_numpy())


def test_cortar_la_historia_en_T_da_el_mismo_pasado(precios):
    T = precios.index[int(len(precios) * 0.7)]
    completo = qe.simular_walk_forward(precios, RESTRICCIONES["agresivo"])
    cortado = qe.simular_walk_forward(precios.loc[:T], RESTRICCIONES["agresivo"])
    assert np.array_equal(cortado["retornos"].to_numpy(), completo["retornos"].loc[:T].to_numpy())
    señales = cortado["pesos_señal"]
    pd.testing.assert_frame_equal(señales, completo["pesos_señal"].loc[señales.index], check_exact=True)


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


def test_el_resultado_es_serializable(precios):
    resultado = qe.run_backtest(precios, RESTRICCIONES["conservador"])
    json.dumps(resultado, allow_nan=False)
    assert resultado["series"]["equity"][0] == 100.0
    assert sum(resultado["pesos_hoy"].values()) == pytest.approx(1.0)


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
