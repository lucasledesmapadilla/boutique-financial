"""Mantiene los precios al día en un hilo aparte, sin frenar los pedidos a la API.

Los precios están vencidos si el archivo se escribió antes del último cierre de Nueva York
(17:30 de un día hábil). La descarga corre update_data.py en otro proceso; si falla, la API
sigue con los datos que tenía y se vuelve a intentar una hora después.
"""

from __future__ import annotations

import logging
import subprocess
import sys
import threading
import time
from collections.abc import Callable
from datetime import timedelta
from pathlib import Path

import pandas as pd

SCRIPT = Path(__file__).resolve().parent / "update_data.py"
ZONA = "America/New_York"
HORA_CORTE = (17, 30)  # media hora de margen sobre las 17:00 desde las que update_data guarda la rueda
CADA = 60  # segundos entre revisiones
REINTENTO = 3600  # segundos mínimos entre dos intentos de descarga
LIMITE_DESCARGA = 600  # segundos

log = logging.getLogger("uvicorn.error")  # para que se vea en la terminal de la API


def ultimo_corte(ahora: pd.Timestamp) -> pd.Timestamp:
    """El último día hábil a las 17:30 de Nueva York que ya pasó.

    No conoce feriados: después de uno se descarga una vez y no aparecen ruedas nuevas.
    """
    local = ahora.tz_convert(ZONA)
    dia = local.date()
    while True:
        corte = pd.Timestamp(dia).replace(hour=HORA_CORTE[0], minute=HORA_CORTE[1]).tz_localize(ZONA)
        if corte <= local and corte.weekday() < 5:
            return corte
        dia -= timedelta(days=1)


def vencidos(ruta: Path, ahora: pd.Timestamp | None = None) -> bool:
    if not ruta.exists():
        return True
    ahora = pd.Timestamp.now(tz="UTC") if ahora is None else ahora
    return ruta.stat().st_mtime < ultimo_corte(ahora).timestamp()


def descargar(ruta: Path) -> None:
    """Corre update_data.py hacia `ruta`. En otro proceso: un cuelgue de la descarga no toca a la API."""
    proceso = subprocess.run(
        [sys.executable, str(SCRIPT), str(ruta)],
        capture_output=True,
        text=True,
        errors="replace",
        timeout=LIMITE_DESCARGA,
    )
    if proceso.returncode:
        lineas = (proceso.stderr or proceso.stdout).strip().splitlines()
        raise RuntimeError(lineas[-1] if lineas else f"update_data.py terminó con código {proceso.returncode}")


class Actualizador:
    def __init__(self, ruta: Path, refrescar: Callable[[], object], reloj: Callable[[], float] = time.monotonic):
        self.ruta = ruta
        self.refrescar = refrescar  # publica el archivo que haya en disco, si cambió
        self.reloj = reloj
        self.fallo_la_descarga = False
        self._ultimo_intento: float | None = None
        self._parar = threading.Event()
        self._hilo = threading.Thread(target=self._ciclo, name="actualizador-precios", daemon=True)

    def revisar(self) -> None:
        """Una vuelta: descarga si hace falta y publica lo que haya cambiado. No lanza errores."""
        puede = self._ultimo_intento is None or self.reloj() - self._ultimo_intento >= REINTENTO
        if puede and vencidos(self.ruta):
            self._ultimo_intento = self.reloj()
            try:
                log.info("Precios vencidos: descargando en segundo plano")
                descargar(self.ruta)
                self.fallo_la_descarga = False
                log.info("Precios descargados")
            except Exception as error:
                self.fallo_la_descarga = True
                log.warning("No se descargaron los precios (%s). Reintento en %d minutos", error, REINTENTO // 60)
        # Aparte de la descarga: también toma un update_data.py corrido a mano.
        try:
            self.refrescar()
        except Exception:
            log.exception("No se pudieron cargar los precios nuevos; sigo con los anteriores")

    def _ciclo(self) -> None:
        while not self._parar.is_set():
            try:
                self.revisar()
            except Exception:  # el hilo no se puede morir en silencio
                log.exception("Falló la revisión de precios")
            self._parar.wait(CADA)

    def iniciar(self) -> None:
        self._hilo.start()

    def detener(self) -> None:
        self._parar.set()
        self._hilo.join(timeout=2)  # si está descargando no se espera: el hilo es daemon
