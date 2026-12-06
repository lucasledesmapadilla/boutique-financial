import { useCallback, useEffect, useState } from 'react'

/**
 * Ejecuta `pedido(signal)` al montar y cada vez que cambia. `pedido` debe venir de useCallback;
 * con `null` no hace nada. Devuelve `{ estado: 'cargando' | 'ok' | 'error', datos, reintentar }`.
 */
export function usePeticion(pedido) {
  const [intento, setIntento] = useState(0)
  const [resultado, setResultado] = useState({ estado: 'cargando', datos: null })
  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  useEffect(() => {
    if (!pedido) return
    const control = new AbortController()
    setResultado((previo) => ({ ...previo, estado: 'cargando' }))
    pedido(control.signal).then(
      (datos) => !control.signal.aborted && setResultado({ estado: 'ok', datos }),
      () => !control.signal.aborted && setResultado({ estado: 'error', datos: null }),
    )
    return () => control.abort()
  }, [pedido, intento])

  return { ...resultado, reintentar }
}
