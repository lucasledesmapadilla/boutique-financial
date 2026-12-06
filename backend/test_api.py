"""Tests de la API contra precios sintéticos y una base temporal."""

import uuid

import pytest
from fastapi.testclient import TestClient

import main
from test_no_lookahead import precios_sinteticos


@pytest.fixture
def cliente(tmp_path, monkeypatch):
    ruta = tmp_path / "prices.parquet"
    precios_sinteticos().to_parquet(ruta)
    monkeypatch.setattr(main, "RUTA_PRECIOS", ruta)
    monkeypatch.setattr(main, "RUTA_DB", tmp_path / "clientes.db")
    return TestClient(main.app, base_url="http://localhost")


def envio(**cambios):
    return {"nombre": "  Persona de Prueba ", "idioma": "es", "respuestas": [2, 3, 2, 2, 2, 2, 1], **cambios}


def test_submit_guarda_y_el_listado_lo_devuelve(cliente):
    respuesta = cliente.post("/api/submit", json=envio())
    assert respuesta.status_code == 200
    creado = respuesta.json()
    assert creado["nombre"] == "Persona de Prueba"
    assert creado["restricciones"]["perfil"] == "agresivo"
    assert sum(creado["resultado"]["pesos_hoy"].values()) == pytest.approx(1.0)
    series = creado["resultado"]["series"]
    assert series["equity"][0] == 100.0
    assert len(series["fechas"]) == len(series["equity"]) == len(series["drawdown"])
    # El muestreo semanal no esconde la peor caída
    assert min(series["drawdown"]) == pytest.approx(creado["resultado"]["metricas"]["max_drawdown"], abs=1e-5)

    listado = cliente.get("/api/submissions").json()
    assert listado["total"] == 1
    assert listado["clientes"][0]["id"] == creado["id"]
    assert listado["clientes"][0]["respuestas"] == [2, 3, 2, 2, 2, 2, 1]
    assert listado["regimen"]["regimen"] in {"Risk-On", "Risk-Off", "Transición"}
    assert listado["clientes"][0]["resultado"] == creado["resultado"]


def test_el_mismo_id_actualiza_sin_duplicar(cliente):
    identificador = str(uuid.uuid4())
    primero = cliente.post("/api/submit", json=envio(id=identificador)).json()
    segundo = cliente.post("/api/submit", json=envio(id=identificador, respuestas=[0] * 7)).json()
    assert segundo["creado"] == primero["creado"]
    listado = cliente.get("/api/submissions").json()
    assert listado["total"] == 1
    assert listado["clientes"][0]["restricciones"]["perfil"] == "conservador"


@pytest.mark.parametrize(
    "cambios",
    [
        {"nombre": "   "},
        {"nombre": "x" * 81},
        {"respuestas": [0] * 6},
        {"respuestas": [4, 0, 0, 0, 0, 0, 0]},
        {"respuestas": ["1", 0, 0, 0, 0, 0, 0]},
        {"id": "no-es-uuid"},
        {"campo_extra": 1},
    ],
)
def test_rechaza_envios_invalidos(cliente, cambios):
    assert cliente.post("/api/submit", json=envio(**cambios)).status_code == 422
    assert cliente.get("/api/submissions").json()["total"] == 0


def test_sin_precios_responde_503_y_no_guarda(cliente, tmp_path, monkeypatch):
    monkeypatch.setattr(main, "RUTA_PRECIOS", tmp_path / "no-existe.parquet")
    assert cliente.post("/api/submit", json=envio()).status_code == 503
    assert not main.RUTA_DB.exists()


def test_cors_solo_para_origenes_locales(cliente):
    local = cliente.get("/api/submissions", headers={"Origin": "http://localhost:5173"})
    assert local.headers["access-control-allow-origin"] == "http://localhost:5173"
    ajeno = cliente.get("/api/submissions", headers={"Origin": "https://sitio-ajeno.example"})
    assert "access-control-allow-origin" not in ajeno.headers
    assert cliente.get("/api/submissions", headers={"Host": "sitio-ajeno.example"}).status_code == 400
