"""API del perfilador: recibe el formulario, corre el motor y guarda todo en SQLite.

Con el servidor en marcha, los precios se actualizan solos en segundo plano (actualizador.py);
BFA_ACTUALIZAR_PRECIOS=0 lo desactiva. Para desplegar en Render ver render.yaml.

GET /api/submissions devuelve datos de todos los clientes y exige el header X-Advisor-Key,
que se compara con la variable de entorno ADVISOR_API_KEY (ver .env.example). Si se expone
la API a internet, usar HTTPS y una clave larga y aleatoria.
"""

from __future__ import annotations

import hmac
import json
import logging
import os
import sqlite3
import threading
import uuid
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, Literal

import pandas as pd
from fastapi import Depends, FastAPI, Header, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, ConfigDict, Field, StrictInt, StringConstraints

import quant_engine as qe
from actualizador import Actualizador


def cargar_env(ruta: Path) -> None:
    """Lee líneas NOMBRE=valor de un .env. Lo que ya esté definido en el entorno manda."""
    if not ruta.exists():
        return
    for linea in ruta.read_text(encoding="utf-8-sig").splitlines():
        nombre, separador, valor = linea.strip().partition("=")
        if separador and not nombre.startswith("#"):
            os.environ.setdefault(nombre.strip(), valor.strip().strip("\"'"))


cargar_env(Path(__file__).resolve().parent / ".env")

RUTA_PRECIOS = qe.RUTA_PRECIOS
RUTA_DB = Path(os.getenv("BFA_DB") or Path(__file__).resolve().parent / "clientes.db")


def _lista_env(nombre: str) -> list[str]:
    return [v.strip() for v in os.getenv(nombre, "").split(",") if v.strip()]


def hosts_permitidos() -> list[str]:
    """Nombres con los que se acepta que llamen a la API (header Host).

    Render define RENDER_EXTERNAL_HOSTNAME con el dominio onrender.com del servicio, que es
    también el que usan sus chequeos de salud. Un dominio propio va en BFA_ALLOWED_HOSTS.
    """
    de_render = _lista_env("RENDER_EXTERNAL_HOSTNAME")
    return ["localhost", "127.0.0.1", *de_render, *_lista_env("BFA_ALLOWED_HOSTS")]


# CORS: la web publicada en GitHub Pages, cualquier puerto de la propia máquina y lo que se
# agregue en BFA_CORS_ORIGINS. Un origen es esquema y dominio, sin la ruta /boutique-financial/.
# No se usa "*": cualquier página abierta en el navegador podría leer los datos de los clientes.
ORIGEN_PAGES = "https://lucasledesmapadilla.github.io"
ORIGEN_LOCAL = r"https?://(localhost|127\.0\.0\.1)(:\d+)?"
ORIGENES = [ORIGEN_PAGES, *_lista_env("BFA_CORS_ORIGINS")]

log = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    app.state.actualizador = None
    if os.getenv("BFA_ACTUALIZAR_PRECIOS", "1").strip() == "0":
        yield
        return
    parar = threading.Event()
    try:
        foto = fotos.refrescar()  # que el primer envío no pague la lectura inicial
    except Exception as error:
        foto = None
        log.warning("Todavía no hay precios para cargar: %s", getattr(error, "detail", error))
    if foto is not None:
        # Mientras la persona completa el formulario, se dejan listos los resultados de todos los perfiles.
        threading.Thread(target=precalentar, args=(foto, parar), name="precalentador", daemon=True).start()
    actualizador = Actualizador(RUTA_PRECIOS, lambda: fotos.refrescar(precalentar=True))
    app.state.actualizador = actualizador
    fotos.en_segundo_plano = True
    actualizador.iniciar()
    try:
        yield
    finally:
        parar.set()
        actualizador.detener()
        fotos.en_segundo_plano = False
        app.state.actualizador = None


app = FastAPI(title="Boutique Financial Advisory · Motor cuantitativo", lifespan=ciclo_de_vida)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts_permitidos())
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENES,
    allow_origin_regex=ORIGEN_LOCAL,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Advisor-Key"],
)


class Envio(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: uuid.UUID | None = None  # el mismo id actualiza el registro en lugar de duplicarlo
    nombre: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    idioma: Literal["es", "en"] = "es"
    respuestas: Annotated[
        list[Annotated[StrictInt, Field(ge=0, le=3)]],
        Field(min_length=len(qe.PREGUNTAS), max_length=len(qe.PREGUNTAS)),
    ]


# --- Quien abre la API en el navegador -----------------------------------------


@app.get("/", include_in_schema=False)
def inicio() -> dict:
    foto = fotos.publicada
    actualizador = getattr(app.state, "actualizador", None)
    return {
        "servicio": app.title,
        "estado": "en línea",
        "documentacion": "/docs",
        "precios_al": foto.precios.index[-1].date().isoformat() if foto else None,
        "actualizacion_automatica": actualizador is not None,
        "fallo_la_ultima_descarga": bool(actualizador and actualizador.fallo_la_descarga),
    }


@app.get("/favicon.ico", include_in_schema=False)
def favicon() -> Response:
    return Response(status_code=204)


# --- Motor, con caché ----------------------------------------------------------


def _version_precios() -> int:
    try:
        return RUTA_PRECIOS.stat().st_mtime_ns
    except FileNotFoundError:
        raise HTTPException(503, "Faltan los precios: correr backend/update_data.py") from None


def _series_semanales(series: dict) -> dict:
    """Un punto por semana para el gráfico. El drawdown toma el peor día de cada semana."""
    diario = pd.DataFrame(series, index=pd.to_datetime(series["fechas"]))
    resto = diario.iloc[1:]
    semanal = resto.groupby(resto.index.to_period("W")).agg(
        fechas=("fechas", "last"), equity=("equity", "last"), drawdown=("drawdown", "min")
    )
    puntos = pd.concat([diario.iloc[:1], semanal])
    return {columna: puntos[columna].tolist() for columna in ("fechas", "equity", "drawdown")}


class Foto:
    """Los precios de una versión del archivo y todo lo que se calcula con ellos.

    Cada pedido toma una sola foto, así nunca mezcla datos de dos versiones.
    """

    def __init__(self, ruta: Path, version: int):
        self.ruta = ruta
        self.version = version  # fecha de modificación leída antes que el contenido
        self.precios = qe.cargar_precios(ruta)
        # Lo común a todos los clientes (tendencias y covarianzas de cada mes): se calcula una vez.
        self.mercado = qe.preparar_mercado(self.precios)
        # También lo común a todos los backtests: carteras de referencia, régimen y lectura de hoy.
        self.precalculo = qe.precalcular(self.precios, self.mercado)
        # Un backtest por combinación de límites; el formulario genera pocas (qe.limites_posibles()).
        self.backtests: dict[tuple[float, float, float], dict] = {}
        self._json: dict[tuple[float, float, float], bytes] = {}
        self._referencias_semanales: dict[str, dict] = {}
        self._candado = threading.Lock()
        self._candados: dict[tuple[float, float, float], threading.Lock] = {}

    def backtest(self, vol_target: float, max_equity: float, max_single: float) -> dict:
        limites = (vol_target, max_equity, max_single)
        resultado = self.backtests.get(limites)
        if resultado is None:
            with self._candado_de(limites):  # dos pedidos por la misma combinación no la calculan dos veces
                resultado = self.backtests.get(limites)
                if resultado is None:
                    resultado = self.backtests[limites] = self._calcular(limites)
        return resultado

    def resultado_json(self, limites: tuple[float, float, float]) -> bytes:
        """El backtest de esa combinación ya serializado, tal como va en la respuesta."""
        cuerpo = self._json.get(limites)
        if cuerpo is None:
            cuerpo = self._json[limites] = _a_json(self.backtest(*limites))
        return cuerpo

    def _candado_de(self, limites: tuple[float, float, float]) -> threading.Lock:
        with self._candado:
            return self._candados.setdefault(limites, threading.Lock())

    def _calcular(self, limites: tuple[float, float, float]) -> dict:
        vol_target, max_equity, max_single = limites
        restricciones = {"vol_target": vol_target, "max_equity": max_equity, "max_single_asset": max_single}
        resultado = qe.run_backtest(self.precios, restricciones, mercado=self.mercado, precalculo=self.precalculo)
        fechas = resultado["series"]["fechas"]
        for nombre, referencia in resultado["benchmarks"].items():
            # Las carteras de referencia son iguales para todos: su serie semanal se arma una sola vez.
            if nombre not in self._referencias_semanales:
                semanal = _series_semanales({"fechas": fechas, **referencia["series"]})
                del semanal["fechas"]  # comparten las de resultado["series"]
                self._referencias_semanales[nombre] = semanal
            referencia["series"] = self._referencias_semanales[nombre]
        resultado["series"] = _series_semanales(resultado["series"])
        return resultado


class Fotos:
    """La foto publicada, que es la que usan los pedidos."""

    def __init__(self):
        self.publicada: Foto | None = None
        self.en_segundo_plano = False  # con el actualizador activo, los cambios los publica él
        self._candado = threading.Lock()

    def vigente(self) -> Foto:
        foto = self.publicada
        if foto is not None and foto.ruta == RUTA_PRECIOS:
            if self.en_segundo_plano or foto.version == _version_precios():
                return foto
        return self.refrescar()

    def refrescar(self, precalentar: bool = False) -> Foto:
        """Publica el archivo que haya en disco, si cambió.

        La foto nueva se arma entera aparte y reemplaza a la anterior en una sola asignación.
        Con `precalentar`, antes se corren los backtests que la anterior ya tenía.
        """
        with self._candado:
            version = _version_precios()
            anterior = self.publicada
            if anterior is not None and (anterior.ruta, anterior.version) == (RUTA_PRECIOS, version):
                return anterior
            nueva = Foto(RUTA_PRECIOS, version)
            if precalentar and anterior is not None:
                for limites in dict.fromkeys([*qe.limites_posibles(), *anterior.backtests]):
                    nueva.backtest(*limites)
                    nueva.resultado_json(limites)
            self.publicada = nueva
            return nueva


fotos = Fotos()


def precalentar(foto: Foto, parar: threading.Event) -> None:
    """Deja calculados, de la combinación más común a la menos común, los resultados que puede pedir el formulario.

    Corre en segundo plano: un pedido que llegue antes calcula lo suyo y comparte el candado con este hilo.
    Se detiene si llega una foto más nueva, que se precalienta sola, o al apagar el servidor.
    """
    try:
        for limites in qe.limites_posibles():
            if parar.is_set() or fotos.publicada is not foto:
                return
            foto.resultado_json(limites)
    except Exception:
        log.exception("No se pudo precalentar los resultados")


def correr_motor(respuestas: list[int], foto: Foto) -> tuple[dict, bytes]:
    """Devuelve (restricciones, resultado en JSON) con los precios de la foto."""
    restricciones = qe.map_form_to_constraints({"respuestas": respuestas})
    limites = (restricciones["vol_target"], restricciones["max_equity"], restricciones["max_single_asset"])
    return restricciones, foto.resultado_json(limites)


def _a_json(contenido) -> bytes:
    """Lo mismo que hace FastAPI al responder un dict: JSON compacto en UTF-8, sin NaN."""
    return json.dumps(contenido, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")


def _con_resultado(datos: dict, resultado: bytes) -> bytes:
    """JSON de `datos` con el campo "resultado" al final, sin volver a serializar el resultado."""
    return _a_json(datos)[:-1] + b',"resultado":' + resultado + b"}"


# --- SQLite --------------------------------------------------------------------

ESQUEMA = """
CREATE TABLE IF NOT EXISTS clientes (
    id            TEXT PRIMARY KEY,
    nombre        TEXT NOT NULL,
    idioma        TEXT NOT NULL,
    respuestas    TEXT NOT NULL,
    restricciones TEXT NOT NULL,
    resultado     TEXT NOT NULL,  -- foto de lo sugerido al momento del envío
    creado        TEXT NOT NULL,
    actualizado   TEXT NOT NULL
)
"""


@contextmanager
def base_de_datos():
    conexion = sqlite3.connect(RUTA_DB, timeout=10)
    conexion.row_factory = sqlite3.Row
    try:
        with conexion:  # commit si todo sale bien, rollback si no
            conexion.execute(ESQUEMA)
            yield conexion
    finally:
        conexion.close()


# --- Acceso del asesor ---------------------------------------------------------


def exigir_asesor(x_advisor_key: Annotated[str | None, Header()] = None) -> None:
    esperada = os.getenv("ADVISOR_API_KEY", "").strip()
    if not esperada:  # sin clave configurada no se abre: se rechaza todo
        raise HTTPException(503, "Falta configurar ADVISOR_API_KEY (ver backend/.env.example)")
    if x_advisor_key is None or not hmac.compare_digest(x_advisor_key.encode(), esperada.encode()):
        raise HTTPException(401, "Clave de asesor ausente o incorrecta")


# --- Endpoints -----------------------------------------------------------------


@app.post("/api/submit")
def submit(envio: Envio) -> Response:
    restricciones, resultado = correr_motor(envio.respuestas, fotos.vigente())
    identificador = str(envio.id or uuid.uuid4())
    ahora = datetime.now(timezone.utc).isoformat(timespec="seconds")

    with base_de_datos() as db:
        fila = db.execute(
            """
            INSERT INTO clientes (id, nombre, idioma, respuestas, restricciones, resultado, creado, actualizado)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                nombre = excluded.nombre, idioma = excluded.idioma, respuestas = excluded.respuestas,
                restricciones = excluded.restricciones, resultado = excluded.resultado,
                actualizado = excluded.actualizado
            RETURNING creado
            """,
            (
                identificador,
                envio.nombre,
                envio.idioma,
                json.dumps(envio.respuestas),
                json.dumps(restricciones),
                resultado.decode("utf-8"),
                ahora,
                ahora,
            ),
        ).fetchone()

    datos = {
        "id": identificador,
        "creado": fila["creado"],
        "actualizado": ahora,
        "nombre": envio.nombre,
        "idioma": envio.idioma,
        "respuestas": envio.respuestas,
        "restricciones": restricciones,
    }
    return Response(_con_resultado(datos, resultado), media_type="application/json")


@app.get("/api/submissions", dependencies=[Depends(exigir_asesor)])
def submissions(limite: Annotated[int, Query(ge=1, le=200)] = 50) -> Response:
    """Clientes más recientes primero. Régimen, pesos y backtest se calculan con los precios actuales."""
    with base_de_datos() as db:
        total = db.execute("SELECT COUNT(*) FROM clientes").fetchone()[0]
        filas = db.execute(
            "SELECT id, nombre, idioma, respuestas, creado, actualizado FROM clientes "
            "ORDER BY actualizado DESC, rowid DESC LIMIT ?",
            (limite,),
        ).fetchall()

    foto = fotos.vigente()
    clientes = []
    for fila in filas:
        respuestas = json.loads(fila["respuestas"])
        restricciones, resultado = correr_motor(respuestas, foto)
        clientes.append(_con_resultado({**dict(fila), "respuestas": respuestas, "restricciones": restricciones}, resultado))

    cabecera = _a_json(
        {
            "regimen": foto.precalculo.regimen,
            "fecha_datos": foto.precios.index[-1].date().isoformat(),
            "total": total,
        }
    )
    return Response(cabecera[:-1] + b',"clientes":[' + b",".join(clientes) + b"]}", media_type="application/json")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
