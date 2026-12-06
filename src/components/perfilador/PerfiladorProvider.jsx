import { useCallback, useState } from 'react'
import { despertarApi } from '../../data/api.js'
import { PerfiladorContext } from './contexto.js'
import Perfilador from './Perfilador.jsx'

export default function PerfiladorProvider({ children }) {
  const [sesion, setSesion] = useState(null)
  const abrir = useCallback((nombre = '') => {
    despertarApi() // mientras responde las preguntas, la API termina de despertar
    setSesion({ nombre })
  }, [])
  const cerrar = useCallback(() => setSesion(null), [])

  return (
    <PerfiladorContext.Provider value={abrir}>
      {children}
      {sesion && <Perfilador nombreInicial={sesion.nombre} onCerrar={cerrar} />}
    </PerfiladorContext.Provider>
  )
}
