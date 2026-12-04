import { createContext, useContext } from 'react'

export const IDIOMAS = ['es', 'en']

/** Configuración regional para fechas y números en cada idioma. */
export const LOCALES = { es: 'es-AR', en: 'en-US' }

export const IdiomaContext = createContext({ idioma: 'es', cambiarIdioma: () => {} })

/** Devuelve `{ idioma: 'es' | 'en', cambiarIdioma }`. */
export const useIdioma = () => useContext(IdiomaContext)
