"""Tests de la API contra precios sintéticos y una base temporal."""

import os
import uuid

import pytest
from fastapi.testclient import TestClient

import main
from test_no_lookahead import precios_sinteticos


CLAVE = "clave-de-prueba"


@pytest.fixture
def cliente(tmp_path, monkeypatch):
    ruta = tmp_path / "prices.parquet"
    precios_sinteticos().to_parquet(ruta)
    monkeypatch.setattr(main, "RUTA_PRECIOS", ruta)
    monkeypatch.setattr(main, "RUTA_DB", tmp_path / "clientes.db")
    monkeypatch.setenv("ADVISOR_API_KEY", CLAVE)
    return TestClient(main.app, base_url="http://localhost", headers={"X-Advisor-Key": CLAVE})


@pytest.fixture
def anonimo(cliente):
    return TestClient(main.app, base_url="http://localhost")


def test_listado_autorizado_responde_200(cliente, anonimo):
    assert anonimo.post("/api/submit", json=envio()).status_code == 200  # enviar el formulario sigue abierto
    respuesta = anonimo.get("/api/submissions", headers={"X-Advisor-Key": CLAVE})
    assert respuesta.status_code == 200
    assert respuesta.json()["total"] == 1


@pytest.mark.parametrize(
    "headers",
    [{}, {"X-Advisor-Key": ""}, {"X-Advisor-Key": "otra"}, {"X-Advisor-Key": CLAVE + "x"}, {"X-Advisor-Key": "clavé".encode("latin-1")}],
    ids=["sin_header", "vacia", "incorrecta", "con_sobrante", "no_ascii"],
)
def test_listado_sin_clave_valida_responde_401_sin_datos(cliente, anonimo, headers):
    cliente.post("/api/submit", json=envio())
    respuesta = anonimo.get("/api/submissions", headers=headers)
    assert respuesta.status_code == 401
    assert set(respuesta.json()) == {"detail"}


def test_sin_clave_configurada_no_se_abre(cliente, monkeypatch):
    monkeypatch.delenv("ADVISOR_API_KEY")
    assert cliente.get("/api/submissions").status_code == 503


def test_cargar_env_no_pisa_el_entorno(tmp_path, monkeypatch):
    ruta = tmp_path / ".env"
    ruta.write_text("\n".join(["# comentario", "BFA_PRUEBA_NUEVA='abc=1'", "BFA_PRUEBA_FIJA=del-archivo"]), encoding="utf-8")
    monkeypatch.setenv("BFA_PRUEBA_NUEVA", "x")
    monkeypatch.delenv("BFA_PRUEBA_NUEVA")
    monkeypatch.setenv("BFA_PRUEBA_FIJA", "del-entorno")
    main.cargar_env(ruta)
    assert main.os.environ.pop("BFA_PRUEBA_NUEVA") == "abc=1"
    assert main.os.environ["BFA_PRUEBA_FIJA"] == "del-entorno"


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
    # Los benchmarks comparten las fechas semanales
    for referencia in creado["resultado"]["benchmarks"].values():
        assert len(referencia["series"]["equity"]) == len(referencia["series"]["drawdown"]) == len(series["fechas"])
        assert min(referencia["series"]["drawdown"]) == pytest.approx(referencia["metricas"]["max_drawdown"], abs=1e-5)
    assert creado["resultado"]["stress_tests"][0]["id"] == "crisis_2008"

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


def test_la_respuesta_cubre_todo_el_universo(cliente):
    resultado = cliente.post("/api/submit", json=envio()).json()["resultado"]
    assert len(resultado["pesos_hoy"]) == 24
    assert resultado["clases"] == main.qe.CLASES
    assert sum(resultado["pesos_por_clase"].values()) == pytest.approx(1.0)


def test_el_cache_se_reutiliza_y_se_invalida_con_los_precios(cliente, monkeypatch):
    llamadas = []
    original = main.qe.preparar_mercado
    monkeypatch.setattr(main.qe, "preparar_mercado", lambda precios: llamadas.append(1) or original(precios))

    primero = cliente.post("/api/submit", json=envio()).json()
    cliente.post("/api/submit", json=envio(respuestas=[0] * 7))  # otro perfil, mismos precios
    cliente.get("/api/submissions")
    assert len(llamadas) == 1

    # Precios nuevos en disco: se recalcula todo
    antes = main.RUTA_PRECIOS.stat().st_mtime_ns
    precios_sinteticos().iloc[:-40].to_parquet(main.RUTA_PRECIOS)
    os.utime(main.RUTA_PRECIOS, ns=(antes + 10**9, antes + 10**9))
    listado = cliente.get("/api/submissions").json()
    assert len(llamadas) == 2
    assert listado["fecha_datos"] < primero["resultado"]["fecha_pesos"]
    assert all(c["resultado"]["fecha_pesos"] == listado["fecha_datos"] for c in listado["clientes"])


def test_sin_precios_responde_503_y_no_guarda(cliente, tmp_path, monkeypatch):
    monkeypatch.setattr(main, "RUTA_PRECIOS", tmp_path / "no-existe.parquet")
    assert cliente.post("/api/submit", json=envio()).status_code == 503
    assert not main.RUTA_DB.exists()


def test_abrir_la_api_en_el_navegador_no_da_404(anonimo):
    inicio = anonimo.get("/")
    assert inicio.status_code == 200
    assert inicio.json()["documentacion"] == "/docs"
    assert anonimo.get("/favicon.ico").status_code == 204


@pytest.mark.parametrize("metodo, ruta, header", [("POST", "/api/submit", "content-type"), ("GET", "/api/submissions", "x-advisor-key")])
def test_cors_permite_la_web_de_github_pages(cliente, metodo, ruta, header):
    pages = "https://lucasledesmapadilla.github.io"
    previo = cliente.options(
        ruta, headers={"Origin": pages, "Access-Control-Request-Method": metodo, "Access-Control-Request-Headers": header}
    )
    assert previo.status_code == 200
    assert previo.headers["access-control-allow-origin"] == pages
    ajeno = cliente.options(ruta, headers={"Origin": "https://otra-cuenta.github.io", "Access-Control-Request-Method": metodo})
    assert "access-control-allow-origin" not in ajeno.headers


def test_el_dominio_de_render_queda_permitido(monkeypatch):
    monkeypatch.delenv("RENDER_EXTERNAL_HOSTNAME", raising=False)
    monkeypatch.delenv("BFA_ALLOWED_HOSTS", raising=False)
    assert main.hosts_permitidos() == ["localhost", "127.0.0.1"]
    monkeypatch.setenv("RENDER_EXTERNAL_HOSTNAME", "mi-api.onrender.com")
    monkeypatch.setenv("BFA_ALLOWED_HOSTS", "api.ejemplo.com")
    assert main.hosts_permitidos() == ["localhost", "127.0.0.1", "mi-api.onrender.com", "api.ejemplo.com"]


def test_cors_solo_para_origenes_locales(cliente):
    local = cliente.get("/api/submissions", headers={"Origin": "http://localhost:5173"})
    assert local.headers["access-control-allow-origin"] == "http://localhost:5173"
    ajeno = cliente.get("/api/submissions", headers={"Origin": "https://sitio-ajeno.example"})
    assert "access-control-allow-origin" not in ajeno.headers
    previo = cliente.options(
        "/api/submissions",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "x-advisor-key"},
    )
    assert previo.status_code == 200
    assert "x-advisor-key" in previo.headers["access-control-allow-headers"].lower()
    assert cliente.get("/api/submissions", headers={"Host": "sitio-ajeno.example"}).status_code == 400
