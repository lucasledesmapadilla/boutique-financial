import { useCallback, useEffect, useMemo, useState } from 'react'
import { IDIOMAS, IdiomaContext, LOCALES } from './contexto.js'

const CLAVE = 'bfa-idioma'
const valido = (valor) => (IDIOMAS.includes(valor) ? valor : null)

function leerGuardado() {
  try {
    return valido(localStorage.getItem(CLAVE))
  } catch {
    return null // almacenamiento bloqueado por el navegador
  }
}

/** Prioridad: ?lang= en la URL, elección guardada, idioma del navegador. */
function idiomaInicial() {
  const enUrl = valido(new URLSearchParams(window.location.search).get('lang'))
  const delNavegador = navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en'
  return enUrl ?? leerGuardado() ?? delNavegador
}

export default function IdiomaProvider({ children }) {
  const [idioma, setIdioma] = useState(idiomaInicial)

  useEffect(() => {
    document.documentElement.lang = LOCALES[idioma]
  }, [idioma])

  const cambiarIdioma = useCallback((nuevo) => {
    setIdioma(nuevo)
    try {
      localStorage.setItem(CLAVE, nuevo)
    } catch {
      // sin almacenamiento la elección dura hasta recargar
    }
    // Si se entró con ?lang=, se actualiza para que recargar no vuelva al idioma anterior.
    const url = new URL(window.location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', nuevo)
      window.history.replaceState(window.history.state, '', url)
    }
  }, [])

  const valor = useMemo(() => ({ idioma, cambiarIdioma }), [idioma, cambiarIdioma])
  return <IdiomaContext.Provider value={valor}>{children}</IdiomaContext.Provider>
}
