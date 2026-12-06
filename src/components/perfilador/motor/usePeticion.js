import { useCallback, useEffect, useState } from 'react'

/**
 * Ejecuta `pedido(signal)` al montar y cada vez que cambia. `pedido` debe venir de useCallback;
 * con `null` no hace nada. Devuelve `{ estado: 'cargando' | 'ok' | 'error', datos, error, reintentar }`.
 */
export function usePeticion(pedido) {
  const [intento, setIntento] = useState(0)
  const [resultado, setResultado] = useState({ estado: 'cargando', datos: null })
  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  useEffect(() => {
    if (!pedido) return
    const control = new AbortController()
    setResultado((previo) => ({ datos: previo.datos, estado: 'cargando' }))
    pedido(control.signal).then(
      (datos) => !control.signal.aborted && setResultado({ estado: 'ok', datos }),
      (error) => !control.signal.aborted && setResultado({ estado: 'error', datos: null, error }),
    )
    return () => control.abort()
  }, [pedido, intento])

  return { ...resultado, reintentar }
}
