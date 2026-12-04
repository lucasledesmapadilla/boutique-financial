import { createContext, useContext } from 'react'

export const PerfiladorContext = createContext(null)

/** Devuelve `abrir(nombre?)`. Con nombre, el onboarding arranca directo en la pregunta 1. */
export const usePerfilador = () => useContext(PerfiladorContext)
