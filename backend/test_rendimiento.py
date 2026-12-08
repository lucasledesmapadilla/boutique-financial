"""Las optimizaciones de velocidad no pueden cambiar ni un bit de lo que calcula el motor.

Cada test compara el camino rápido contra una copia literal de lo que se hacía antes de optimizar
(las funciones `*_original`), sobre precios sintéticos y sobre los reales si están descargados.
"""

import itertools
import json
import threading
import time

import numpy as np
import pandas as pd
import pytest

import main
import quant_engine as qe
from test_api import CLAVE, envio
from test_no_lookahead import RESTRICCIONES, precios, precios_sinteticos  # noqa: F401  (precios es una fixture)

# --- Lo que se hacía antes ------------------------------------------------------


def simular_cartera_original(precios, fechas_ejecucion, decidir, costo_bps, diarios=None):
    retornos = qe._retornos_diarios(precios)
    inicio = precios.index.get_loc(fechas_ejecucion[0])
    fechas = precios.index[inicio:]
    matriz_retornos = retornos.iloc[inicio:].to_numpy()
    ordenes = set(fechas_ejecucion)

    actuales = np.zeros(len(qe.UNIVERSO))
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
    base = precios.index[inicio - 1]
    equity = pd.concat([pd.Series([100.0], index=[base]), 100.0 * (1.0 + retornos_netos).cumprod()])
    drawdown = equity / equity.cummax() - 1.0

    def tabla(filas):
        return pd.DataFrame.from_dict(filas, orient="index", columns=qe.UNIVERSO)

    return {
        "retornos": retornos_netos,
        "retornos_refugio": retornos[qe.REFUGIO].loc[fechas],
        "turnover": pd.Series(turnover, name="turnover"),
        "pesos_previos": tabla(previos),
        "pesos_ejecutados": tabla(ejecutados),
        "equity": equity,
        "drawdown": drawdown,
    }


def lado_original(precio, media, previo):
    """Sobre (True) o bajo (False) la media, con la banda de histéresis, escrito escalar por escalar."""
    distancia = precio / media - 1.0
    if distancia > qe.HISTERESIS:
        return True
    if distancia < -qe.HISTERESIS:
        return False
    return previo if previo is not None else bool(precio >= media)


def escalon_original(serie, previo):
    """(exposición, estado) de un activo: medias de pandas de 200 y 126 ruedas, cada una con su memoria."""
    precio = serie.iloc[-1]
    larga = lado_original(precio, serie.mean(), previo[0] if previo else None)
    media = lado_original(precio, serie.iloc[-qe.VENTANA_TENDENCIA_MEDIA :].mean(), previo[1] if previo else None)
    return (float(larga) + float(media)) / 2.0, (larga, media)


def leer_mercado_original(precios_hasta_t, previo):
    ventana = qe._ventana_tendencia(precios_hasta_t)
    base = np.zeros(len(qe.UNIVERSO))
    cov = np.zeros((len(qe.UNIVERSO), len(qe.UNIVERSO)))
    publicados = precios_hasta_t.count()
    candidatos = (
        [
            t
            for t in qe.ACTIVOS_RIESGO
            if publicados[t] >= qe.VENTANA_TENDENCIA and ventana[t].notna().all()
        ]
        if len(ventana) >= qe.VENTANA_TENDENCIA
        else []
    )
    tendencia = np.full(len(qe.UNIVERSO), np.nan)
    estado = dict(previo)
    if candidatos:
        # Filtro escalonado con memoria, activo por activo y con la media de pandas: SMA200 y SMA126.
        exposicion = {}
        for t in candidatos:
            exposicion[t], estado[t] = escalon_original(ventana[t], previo.get(t))
        retornos = ventana[candidatos].iloc[-(qe.VENTANA_VOL + 1) :].pct_change(fill_method=None).iloc[1:]
        vol = retornos.std() * np.sqrt(qe.DIAS_ANIO)
        for clase in ("renta_variable", "renta_fija", "cobertura"):
            de_la_clase = [t for t in candidatos if qe.CLASES[t] == clase and vol[t] > 0]
            if de_la_clase:
                inversa = 1.0 / vol[de_la_clase].to_numpy()
                for t, parte in zip(de_la_clase, inversa / inversa.sum()):
                    base[qe._POSICION[t]] = parte * exposicion[t]
        for t in candidatos:
            tendencia[qe._POSICION[t]] = exposicion[t]
        invertidos = [t for t in candidatos if base[qe._POSICION[t]] > 0]
        if invertidos:
            posiciones = [qe._POSICION[t] for t in invertidos]
            cov[np.ix_(posiciones, posiciones)] = qe._covarianza(ventana, invertidos).to_numpy()
    return base, cov, tendencia, estado


def texto(resultado) -> str:
    return json.dumps(resultado, allow_nan=False)


# --- El motor da lo mismo que antes ---------------------------------------------


@pytest.mark.parametrize("perfil", RESTRICCIONES)
def test_el_bucle_diario_da_los_mismos_bits(precios, perfil, monkeypatch):
    rapido = qe.run_backtest(precios, RESTRICCIONES[perfil])
    simulacion = qe.simular_walk_forward(precios, RESTRICCIONES[perfil])
    monkeypatch.setattr(qe, "_simular_cartera", simular_cartera_original)
    lento = qe.run_backtest(precios, RESTRICCIONES[perfil])
    original = qe.simular_walk_forward(precios, RESTRICCIONES[perfil])
    assert texto(rapido) == texto(lento)
    for clave in ("retornos", "equity", "drawdown", "turnover", "pesos_previos", "pesos_ejecutados"):
        assert np.array_equal(simulacion[clave].to_numpy(), original[clave].to_numpy()), clave
        assert simulacion[clave].index.equals(original[clave].index), clave


def test_un_dato_faltante_en_cartera_sigue_siendo_un_error(monkeypatch):
    precios = precios_sinteticos()
    ordenes = pd.DatetimeIndex([precios.index[400]])
    precios.iloc[430, precios.columns.get_loc("SPY")] = np.nan
    precios.iloc[431, precios.columns.get_loc("SPY")] = np.nan  # un retorno sin dato, y fuera del relleno de huecos
    precios.iloc[432:438, precios.columns.get_loc("SPY")] = np.nan
    tiene_spy = lambda fecha, actuales: np.where(np.array(qe.UNIVERSO) == "SPY", 1.0, 0.0)  # noqa: E731
    mensajes = []
    for simular in (qe._simular_cartera, simular_cartera_original):
        with pytest.raises(ValueError, match="Falta el precio") as error:
            simular(precios, ordenes, tiene_spy, qe.COSTO_BPS)
        mensajes.append(str(error.value))
    assert mensajes[0] == mensajes[1]


def test_la_lectura_del_mercado_da_los_mismos_bits(precios):
    mercado = qe.preparar_mercado(precios)
    assert len(mercado) > 40
    estado = {}  # la memoria del oráculo pasa de un mes al siguiente igual que en el motor
    cambios_por_memoria = 0
    for fecha, lectura in mercado.items():
        base, cov, tendencia, nuevo = leer_mercado_original(precios.loc[:fecha], estado)
        assert np.array_equal(lectura.base, base), fecha
        assert np.array_equal(lectura.cov, cov), fecha
        assert np.array_equal(lectura.tendencia, tendencia, equal_nan=True), fecha
        assert dict(lectura.estado) == nuevo, fecha
        sin_memoria = leer_mercado_original(precios.loc[:fecha], {})[2]
        cambios_por_memoria += int(np.nansum(np.abs(sin_memoria - tendencia)) > 0)
        estado = nuevo
    assert cambios_por_memoria > 0  # la memoria decide en algún mes: el test la ejercita


def test_la_tendencia_usa_la_misma_media_que_pandas():
    rng = np.random.default_rng(11)
    columnas = {}
    for i in range(300):
        tipo = i % 3
        if tipo == 0:  # caminata
            columnas[f"a{i}"] = 100.0 * np.cumprod(1.0 + rng.normal(0.0, 0.01, 200))
        elif tipo == 1:  # precio clavado: la media puede quedar a un bit del precio
            columnas[f"a{i}"] = np.full(200, rng.uniform(0.01, 900.0))
        else:  # últimos precios apenas por encima o por debajo de la media
            serie = 50.0 + rng.normal(0.0, 1.0, 200)
            serie[-1] = serie.mean() + rng.choice([-1.0, 0.0, 1.0]) * np.spacing(serie.mean())
            columnas[f"a{i}"] = serie
    ventana = pd.DataFrame(columnas)
    esperado = [t for t in ventana if ventana[t].iloc[-1] >= ventana[t].mean()]
    assert qe._en_tendencia(ventana, list(ventana)) == esperado
    assert qe._en_tendencia(ventana, []) == []
    previos = {t: (bool(rng.integers(2)), bool(rng.integers(2))) for t in list(ventana)[::2]}
    for previo in ({}, previos):
        esperado = [escalon_original(ventana[t], previo.get(t)) for t in ventana]
        exposicion, estado = qe._exposicion_por_tendencia(ventana, list(ventana), previo)
        assert exposicion.tolist() == [e for e, _ in esperado]
        assert estado == {t: lados for t, (_, lados) in zip(ventana, esperado)}
    assert len(qe._exposicion_por_tendencia(ventana, [])[0]) == 0


def test_el_precalculo_no_cambia_el_resultado():
    precios = precios_sinteticos()
    mercado = qe.preparar_mercado(precios)
    precalculo = qe.precalcular(precios, mercado)
    for restricciones in RESTRICCIONES.values():
        con = qe.run_backtest(precios, restricciones, mercado=mercado, precalculo=precalculo)
        assert texto(con) == texto(qe.run_backtest(precios, restricciones))


def test_un_precalculo_de_otros_precios_se_rechaza():
    precios = precios_sinteticos()
    otro = precalculo_de(precios.iloc[:-30])
    with pytest.raises(ValueError, match="precálculo"):
        qe.run_backtest(precios, RESTRICCIONES["agresivo"], precalculo=otro)


def precalculo_de(precios):
    return qe.precalcular(precios, qe.preparar_mercado(precios))


def test_otro_costo_no_reusa_el_precalculo():
    precios = precios_sinteticos()
    precalculo = precalculo_de(precios)
    con_costo = qe.run_backtest(precios, RESTRICCIONES["agresivo"], precalculo=precalculo)
    sin_costo = qe.run_backtest(precios, RESTRICCIONES["agresivo"], costo_bps=0, precalculo=precalculo)
    assert texto(sin_costo) == texto(qe.run_backtest(precios, RESTRICCIONES["agresivo"], costo_bps=0))
    assert sin_costo["benchmarks"]["spy"]["metricas"] != con_costo["benchmarks"]["spy"]["metricas"]


def test_los_limites_posibles_cubren_todo_el_formulario():
    posibles = qe.limites_posibles()
    assert len(set(posibles)) == len(posibles)
    frecuencia = {}
    for respuestas in itertools.product(range(4), repeat=len(qe.PREGUNTAS) - 1):
        for capital in range(4):  # la pregunta de capital no cambia nada
            c = qe.map_form_to_constraints({"respuestas": [*respuestas, capital]})
            limites = (c["vol_target"], c["max_equity"], c["max_single_asset"])
            frecuencia[limites] = frecuencia.get(limites, 0) + 1
    assert set(posibles) == set(frecuencia)
    assert [frecuencia[limites] for limites in posibles] == sorted(frecuencia.values(), reverse=True)


# --- El backend sirve lo mismo, más rápido --------------------------------------


@pytest.fixture
def foto(tmp_path):
    ruta = tmp_path / "prices.parquet"
    precios_sinteticos().to_parquet(ruta)
    return main.Foto(ruta, ruta.stat().st_mtime_ns)


def test_el_json_de_la_respuesta_es_el_del_motor(foto):
    limites = qe.limites_posibles()[0]
    assert json.loads(foto.resultado_json(limites)) == json.loads(texto(foto.backtest(*limites)))
    assert foto.resultado_json(limites) is foto.resultado_json(limites)


def test_las_referencias_semanales_se_arman_una_vez_y_dan_lo_mismo(foto):
    chico = foto.backtest(*qe.limites_posibles()[0])
    otro = foto.backtest(*qe.limites_posibles()[-1])
    assert chico["series"] != otro["series"]
    for nombre in qe.BENCHMARKS:
        assert chico["benchmarks"][nombre] == otro["benchmarks"][nombre]
        assert len(chico["benchmarks"][nombre]["series"]["equity"]) == len(chico["series"]["fechas"])


def test_el_envio_y_el_listado_devuelven_el_mismo_resultado_que_se_guarda(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    ruta = tmp_path / "prices.parquet"
    precios_sinteticos().to_parquet(ruta)
    monkeypatch.setattr(main, "RUTA_PRECIOS", ruta)
    monkeypatch.setattr(main, "RUTA_DB", tmp_path / "clientes.db")
    monkeypatch.setenv("ADVISOR_API_KEY", CLAVE)
    cliente = TestClient(main.app, base_url="http://localhost")

    enviado = cliente.post("/api/submit", json=envio(nombre="Ñandú ✓", respuestas=[3, 3, 2, 2, 1, 1, 0]))
    assert enviado.headers["content-type"] == "application/json"
    cuerpo = enviado.json()
    assert list(cuerpo) == ["id", "creado", "actualizado", "nombre", "idioma", "respuestas", "restricciones", "resultado"]
    assert cuerpo["nombre"] == "Ñandú ✓"
    with main.base_de_datos() as db:
        guardado = db.execute("SELECT resultado FROM clientes").fetchone()["resultado"]
    assert json.loads(guardado) == cuerpo["resultado"]

    listado = cliente.get("/api/submissions", headers={"X-Advisor-Key": CLAVE})
    assert listado.headers["content-type"] == "application/json"
    datos = listado.json()
    assert list(datos) == ["regimen", "fecha_datos", "total", "clientes"]
    assert list(datos["clientes"][0]) == [
        "id", "nombre", "idioma", "respuestas", "creado", "actualizado", "restricciones", "resultado",
    ]  # fmt: skip
    assert datos["clientes"][0]["resultado"] == cuerpo["resultado"]
    assert datos["regimen"] == cuerpo["resultado"]["regimen"]
    assert datos["fecha_datos"] == cuerpo["resultado"]["fecha_pesos"]


def test_el_precalentamiento_deja_listas_todas_las_combinaciones(foto, monkeypatch):
    main.precalentar(foto, threading.Event())
    assert not foto.backtests  # sin ser la foto publicada no hace nada: esa se precalienta sola
    monkeypatch.setattr(main.fotos, "publicada", foto)
    main.precalentar(foto, threading.Event())
    assert set(foto.backtests) == set(qe.limites_posibles()) == set(foto._json)


def test_el_precalentamiento_se_detiene_al_apagar(foto, monkeypatch):
    parar = threading.Event()
    parar.set()
    monkeypatch.setattr(main.fotos, "publicada", foto)
    main.precalentar(foto, parar)
    assert not foto.backtests


def test_dos_pedidos_por_la_misma_combinacion_la_calculan_una_sola_vez(foto, monkeypatch):
    llamadas = []
    original = main.qe.run_backtest

    def lento(*args, **kwargs):
        llamadas.append(1)
        time.sleep(0.2)
        return original(*args, **kwargs)

    monkeypatch.setattr(main.qe, "run_backtest", lento)
    limites = qe.limites_posibles()[0]
    resultados = []
    hilos = [threading.Thread(target=lambda: resultados.append(foto.backtest(*limites))) for _ in range(6)]
    for hilo in hilos:
        hilo.start()
    for hilo in hilos:
        hilo.join()
    assert len(llamadas) == 1
    assert len(resultados) == 6 and all(r is resultados[0] for r in resultados)
