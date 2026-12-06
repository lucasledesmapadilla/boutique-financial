"""API del perfilador: recibe el formulario, corre el motor y guarda todo en SQLite.

Pensada para correr en local. GET /api/submissions no tiene autenticación y devuelve
datos de todos los clientes: hay que agregarla antes de exponer la API a internet.
"""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, ConfigDict, Field, StrictInt, StringConstraints

import quant_engine as qe

RUTA_PRECIOS = qe.RUTA_PRECIOS
RUTA_DB = Path(os.getenv("BFA_DB") or Path(__file__).resolve().parent / "clientes.db")


def _lista_env(nombre: str) -> list[str]:
    return [v.strip() for v in os.getenv(nombre, "").split(",") if v.strip()]


# CORS: cualquier puerto de la propia máquina, más lo que se declare para producción.
# No se usa "*": cualquier página abierta en el navegador podría leer los datos de los clientes.
ORIGEN_LOCAL = r"https?://(localhost|127\.0\.0\.1)(:\d+)?"
ORIGENES_EXTRA = _lista_env("BFA_CORS_ORIGINS")
HOSTS_PERMITIDOS = ["localhost", "127.0.0.1", *_lista_env("BFA_ALLOWED_HOSTS")]

app = FastAPI(title="Boutique Financial Advisory · Motor cuantitativo")
app.add_middleware(TrustedHostMiddleware, allowed_hosts=HOSTS_PERMITIDOS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENES_EXTRA,
    allow_origin_regex=ORIGEN_LOCAL,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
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


# --- Motor, con caché ----------------------------------------------------------


def _version_precios() -> int:
    try:
        return RUTA_PRECIOS.stat().st_mtime_ns
    except FileNotFoundError:
        raise HTTPException(503, "Faltan los precios: correr backend/update_data.py") from None


@lru_cache(maxsize=1)
def _precios(ruta: Path, version: int) -> pd.DataFrame:
    return qe.cargar_precios(ruta)


def _series_semanales(series: dict) -> dict:
    """Un punto por semana para el gráfico. El drawdown toma el peor día de cada semana."""
    diario = pd.DataFrame(series, index=pd.to_datetime(series["fechas"]))
    resto = diario.iloc[1:]
    semanal = resto.groupby(resto.index.to_period("W")).agg(
        fechas=("fechas", "last"), equity=("equity", "last"), drawdown=("drawdown", "min")
    )
    puntos = pd.concat([diario.iloc[:1], semanal])
    return {columna: puntos[columna].tolist() for columna in ("fechas", "equity", "drawdown")}


@lru_cache(maxsize=128)
def _backtest(ruta: Path, version: int, vol_target: float, max_equity: float, max_single: float) -> dict:
    restricciones = {"vol_target": vol_target, "max_equity": max_equity, "max_single_asset": max_single}
    resultado = qe.run_backtest(_precios(ruta, version), restricciones)
    resultado["series"] = _series_semanales(resultado["series"])
    return resultado


def correr_motor(respuestas: list[int]) -> tuple[dict, dict]:
    """Devuelve (restricciones, resultado) con los precios que haya hoy en disco."""
    restricciones = qe.map_form_to_constraints({"respuestas": respuestas})
    resultado = _backtest(
        RUTA_PRECIOS,
        _version_precios(),
        restricciones["vol_target"],
        restricciones["max_equity"],
        restricciones["max_single_asset"],
    )
    return restricciones, resultado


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


# --- Endpoints -----------------------------------------------------------------


@app.post("/api/submit")
def submit(envio: Envio) -> dict:
    restricciones, resultado = correr_motor(envio.respuestas)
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
                json.dumps(resultado, allow_nan=False),
                ahora,
                ahora,
            ),
        ).fetchone()

    return {
        "id": identificador,
        "creado": fila["creado"],
        "actualizado": ahora,
        "nombre": envio.nombre,
        "idioma": envio.idioma,
        "respuestas": envio.respuestas,
        "restricciones": restricciones,
        "resultado": resultado,
    }


@app.get("/api/submissions")
def submissions(limite: Annotated[int, Query(ge=1, le=200)] = 50) -> dict:
    """Clientes más recientes primero. Régimen, pesos y backtest se calculan con los precios actuales."""
    with base_de_datos() as db:
        total = db.execute("SELECT COUNT(*) FROM clientes").fetchone()[0]
        filas = db.execute(
            "SELECT id, nombre, idioma, respuestas, creado, actualizado FROM clientes "
            "ORDER BY actualizado DESC, rowid DESC LIMIT ?",
            (limite,),
        ).fetchall()

    precios = _precios(RUTA_PRECIOS, _version_precios())
    clientes = []
    for fila in filas:
        respuestas = json.loads(fila["respuestas"])
        restricciones, resultado = correr_motor(respuestas)
        clientes.append({**dict(fila), "respuestas": respuestas, "restricciones": restricciones, "resultado": resultado})

    return {
        "regimen": qe.resumen_regimen(precios),
        "fecha_datos": precios.index[-1].date().isoformat(),
        "total": total,
        "clientes": clientes,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
