"""Descarga precios diarios ajustados (retorno total) y los guarda en data/prices.parquet.

Uso: python update_data.py [archivo de destino]

Cada ETF conserva su fecha real de inicio: antes de cotizar la columna queda vacía,
sin rellenar hacia atrás ni empalmar índices sustitutos.
"""

from __future__ import annotations

import os
import sys
import time
from pathlib import Path

import pandas as pd
import yfinance as yf

from quant_engine import RUTA_PRECIOS, UNIVERSO

INTENTOS = 3


def descargar(ticker: str) -> pd.Series:
    ultimo_error = None
    for intento in range(1, INTENTOS + 1):
        try:
            # auto_adjust=True: el cierre viene ajustado por splits y dividendos.
            historia = yf.Ticker(ticker).history(period="max", auto_adjust=True)
            cierre = historia["Close"].dropna()
            if cierre.empty:
                raise ValueError("respuesta sin datos")
            cierre.index = cierre.index.tz_localize(None).normalize()
            return cierre[~cierre.index.duplicated(keep="last")].rename(ticker)
        except Exception as error:  # yfinance falla con tipos de excepción variados
            ultimo_error = error
            if intento < INTENTOS:
                time.sleep(2 * intento)
    raise RuntimeError(f"No se pudo descargar {ticker}: {ultimo_error}")


def sin_rueda_en_curso(precios: pd.DataFrame) -> pd.DataFrame:
    """Descarta la barra de hoy si el mercado de Nueva York todavía no cerró."""
    ahora = pd.Timestamp.now(tz="America/New_York")
    if ahora.hour >= 17:
        return precios
    return precios[precios.index < ahora.tz_localize(None).normalize()]


def reemplazar(origen: Path, destino: Path, intentos: int = 20, espera: float = 0.5) -> None:
    """Reemplazo atómico. En Windows falla mientras otro proceso tiene abierto el destino: se reintenta."""
    for intento in range(1, intentos + 1):
        try:
            origen.replace(destino)
            return
        except PermissionError:
            if intento == intentos:
                raise
            time.sleep(espera)


def main(destino: Path = RUTA_PRECIOS) -> int:
    series = []
    for ticker in UNIVERSO:
        serie = descargar(ticker)
        print(f"{ticker}: {len(serie):>5} ruedas  {serie.index[0].date()} -> {serie.index[-1].date()}")
        series.append(serie)

    precios = sin_rueda_en_curso(pd.concat(series, axis=1).sort_index())
    precios.index.name = "fecha"

    if (precios <= 0).any().any():
        raise RuntimeError("Hay precios no positivos en la descarga")
    atrasados = [t for t in UNIVERSO if precios[t].last_valid_index() != precios.index[-1]]
    if atrasados:
        raise RuntimeError(f"Sin dato en la última rueda: {', '.join(atrasados)}. No se guardó nada.")

    destino.parent.mkdir(parents=True, exist_ok=True)
    temporal = destino.with_suffix(f".{os.getpid()}.tmp")  # dos descargas a la vez no se pisan
    try:
        precios.to_parquet(temporal)
        reemplazar(temporal, destino)  # nunca queda un archivo a medias
    finally:
        temporal.unlink(missing_ok=True)
    print(f"\nGuardado {destino} ({len(precios)} ruedas, hasta {precios.index[-1].date()})")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]) if len(sys.argv) > 1 else RUTA_PRECIOS))
