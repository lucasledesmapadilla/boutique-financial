"""Tests de la actualización automática de precios. Ninguno sale a la red."""

import os
import threading
import time
from pathlib import Path

import pandas as pd
import pytest
from fastapi.testclient import TestClient

import actualizador as act
import main
import update_data
from test_api import envio
from test_no_lookahead import precios_sinteticos

ANTIGUO = pd.Timestamp("2000-01-03", tz="UTC").timestamp()


def ny(texto):
    return pd.Timestamp(texto, tz=act.ZONA)


@pytest.mark.parametrize(
    "ahora, corte",
    [
        ("2026-12-04 17:30", "2026-12-04 17:30"),  # viernes, justo en el corte
        ("2026-12-04 17:29", "2026-12-03 17:30"),  # antes del cierre manda el día anterior
        ("2026-12-05 12:00", "2026-12-04 17:30"),  # sábado
        ("2026-12-07 09:00", "2026-12-04 17:30"),  # lunes a la mañana
        ("2026-03-09 10:00", "2026-03-06 17:30"),  # con cambio de horario en el medio
    ],
)
def test_ultimo_corte(ahora, corte):
    assert act.ultimo_corte(ny(ahora).tz_convert("UTC")) == ny(corte)


def test_vencidos_segun_cuando_se_escribio_el_archivo(tmp_path):
    ruta = tmp_path / "prices.parquet"
    ahora = ny("2026-12-05 12:00")
    assert act.vencidos(ruta, ahora)  # no existe
    ruta.write_bytes(b"x")
    for escrito, esperado in [("2026-12-04 17:00", True), ("2026-12-04 18:00", False)]:
        marca = ny(escrito).timestamp()
        os.utime(ruta, (marca, marca))
        assert act.vencidos(ruta, ahora) is esperado


def test_descarga_solo_si_vencio_y_reintenta_cada_hora(tmp_path, monkeypatch):
    ruta = tmp_path / "prices.parquet"
    ruta.write_bytes(b"x")
    descargas, refrescos, reloj = [], [], [0.0]

    def falla(destino):
        descargas.append(destino)
        raise RuntimeError("sin red")

    monkeypatch.setattr(act, "descargar", falla)
    actualizador = act.Actualizador(ruta, lambda: refrescos.append(1), reloj=lambda: reloj[0])

    actualizador.revisar()  # recién escrito: no descarga, pero mira si cambió
    assert (len(descargas), len(refrescos)) == (0, 1)

    os.utime(ruta, (ANTIGUO, ANTIGUO))
    actualizador.revisar()
    assert actualizador.fallo_la_descarga and len(descargas) == 1
    assert len(refrescos) == 2  # una descarga fallida no impide publicar lo que haya
    reloj[0] = act.REINTENTO - 1
    actualizador.revisar()
    assert len(descargas) == 1
    reloj[0] = act.REINTENTO
    monkeypatch.setattr(act, "descargar", lambda destino: descargas.append(destino))
    actualizador.revisar()
    assert len(descargas) == 2 and not actualizador.fallo_la_descarga


def test_un_archivo_que_no_se_puede_cargar_no_corta_el_ciclo(tmp_path):
    ruta = tmp_path / "prices.parquet"
    ruta.write_bytes(b"x")

    def falla():
        raise ValueError("archivo roto")

    act.Actualizador(ruta, falla).revisar()


def esperar(condicion, segundos=60):
    limite = time.monotonic() + segundos
    while not condicion():
        assert time.monotonic() < limite, "no ocurrió a tiempo"
        time.sleep(0.05)


def test_el_envio_no_espera_a_la_descarga(tmp_path, monkeypatch):
    ruta = tmp_path / "prices.parquet"
    precios = precios_sinteticos()
    precios.iloc[:-40].to_parquet(ruta)
    os.utime(ruta, (ANTIGUO, ANTIGUO))
    empezo, liberar = threading.Event(), threading.Event()

    def descarga_lenta(destino):
        empezo.set()
        assert liberar.wait(60)
        precios.to_parquet(destino)

    monkeypatch.setattr(act, "descargar", descarga_lenta)
    monkeypatch.setattr(main, "RUTA_PRECIOS", ruta)
    monkeypatch.setattr(main, "RUTA_DB", tmp_path / "clientes.db")
    monkeypatch.setenv("BFA_ACTUALIZAR_PRECIOS", "1")
    preparaciones = []
    original = main.qe.preparar_mercado
    monkeypatch.setattr(
        main.qe, "preparar_mercado", lambda p: preparaciones.append(threading.current_thread().name) or original(p)
    )

    with TestClient(main.app, base_url="http://localhost") as cliente:
        assert empezo.wait(30)
        # La descarga está trabada y el formulario responde igual, con los datos que había
        durante = cliente.post("/api/submit", json=envio()).json()["resultado"]
        assert durante["fecha_pesos"] == precios.index[-41].date().isoformat()
        anterior = main.fotos.publicada
        liberar.set()
        esperar(lambda: main.fotos.publicada is not anterior)
        # La foto nueva llega preparada y con los backtests de todas las combinaciones del formulario
        assert set(anterior.backtests) <= set(main.fotos.publicada.backtests) == set(main.qe.limites_posibles())
        despues = cliente.post("/api/submit", json=envio()).json()["resultado"]
        assert despues["fecha_pesos"] == precios.index[-1].date().isoformat()
        estado = cliente.get("/").json()
        assert estado["actualizacion_automatica"] and not estado["fallo_la_ultima_descarga"]
        assert estado["precios_al"] == despues["fecha_pesos"]

    assert preparaciones[-1] == "actualizador-precios" and len(preparaciones) == 2
    assert not main.fotos.en_segundo_plano


def test_se_puede_desactivar(monkeypatch):
    monkeypatch.setenv("BFA_ACTUALIZAR_PRECIOS", "0")
    monkeypatch.setattr(act, "descargar", lambda destino: pytest.fail("no tenía que descargar"))
    with TestClient(main.app, base_url="http://localhost") as cliente:
        assert cliente.get("/").json()["actualizacion_automatica"] is False


def test_el_reemplazo_reintenta_si_el_destino_esta_ocupado(tmp_path, monkeypatch):
    origen, destino = tmp_path / "nuevo", tmp_path / "actual"
    origen.write_text("nuevo")
    destino.write_text("viejo")
    intentos = []
    original = Path.replace

    def ocupado_dos_veces(self, otro):
        intentos.append(1)
        if len(intentos) < 3:
            raise PermissionError
        return original(self, otro)

    monkeypatch.setattr(Path, "replace", ocupado_dos_veces)
    update_data.reemplazar(origen, destino, espera=0)
    assert destino.read_text() == "nuevo" and len(intentos) == 3
