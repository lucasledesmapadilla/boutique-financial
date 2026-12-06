import { useCallback, useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { listarClientes } from '../../../data/api.js'
import { formatoFechaHora } from '../../../data/ficha.js'
import { PERFILES, PREGUNTAS } from '../../../data/perfilador.js'
import { guardarClave, leerClave } from './claveAsesor.js'
import { fechaCorta } from './formatos.js'
import FormularioClave from './FormularioClave.jsx'
import InformeMotor from './InformeMotor.jsx'
import { usePeticion } from './usePeticion.js'

const TEXTOS = {
  es: {
    titulo: 'Clientes registrados',
    actualizar: 'Actualizar',
    cargando: 'Cargando el listado…',
    error: 'No se pudo cargar el listado.',
    vacio: 'Todavía no hay clientes guardados.',
    mercado: (regimen, fecha) => `Régimen actual: ${regimen} · precios al ${fecha}`,
    regimenes: { 'Risk-On': 'Risk-On', 'Risk-Off': 'Risk-Off', Transición: 'Transición' },
    puntos: (n) => `${n} pts`,
    actual: 'Esta ficha',
    respuestas: 'Respuestas',
    recorte: (n, total) => `Se muestran los ${n} más recientes de ${total}.`,
  },
  en: {
    titulo: 'Registered clients',
    actualizar: 'Refresh',
    cargando: 'Loading the list…',
    error: 'The list could not be loaded.',
    vacio: 'No clients saved yet.',
    mercado: (regimen, fecha) => `Current regime: ${regimen} · prices as of ${fecha}`,
    regimenes: { 'Risk-On': 'Risk-On', 'Risk-Off': 'Risk-Off', Transición: 'Transition' },
    puntos: (n) => `${n} pts`,
    actual: 'This sheet',
    respuestas: 'Answers',
    recorte: (n, total) => `Showing the ${n} most recent of ${total}.`,
  },
}

const encabezado = 'text-[12.3px] font-bold uppercase tracking-[0.08em] text-slate'
const nota = 'text-[13px] leading-5 text-slate'

function Cliente({ cliente, esActual, idioma }) {
  const [abierto, setAbierto] = useState(false)
  const t = TEXTOS[idioma]
  const perfil = PERFILES[idioma].find((p) => p.id === cliente.restricciones.perfil)

  return (
    <li>
      <button
        type="button"
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
        className="flex w-full items-center justify-between gap-4 rounded-[2px] border border-sand bg-white px-5 py-3 text-left transition-colors hover:border-gold"
      >
        <span className="min-w-0">
          <span className="block break-words text-[15px] font-bold">
            {cliente.nombre}
            {esActual && <span className="ml-2 text-[11px] uppercase tracking-[0.08em] text-gold">{t.actual}</span>}
          </span>
          <span className={`block ${nota}`}>
            {perfil.nombre} · {t.puntos(cliente.restricciones.puntaje)} · {formatoFechaHora(new Date(cliente.actualizado), idioma)}
          </span>
        </span>
        <ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>

      {abierto && (
        <div className="mt-4 mb-6 space-y-6 border-l-2 border-gold pl-3 md:pl-4">
          <div className="rounded-[4px] border border-sand bg-white p-5">
            <h4 className={encabezado}>{t.respuestas}</h4>
            <dl className="mt-3 space-y-2">
              {PREGUNTAS[idioma].map((p, i) => (
                <div key={p.id}>
                  <dt className="text-[12px] uppercase tracking-[0.06em] text-slate">{p.corto}</dt>
                  <dd className="text-[14px] leading-6">{p.opciones[cliente.respuestas[i]]}</dd>
                </div>
              ))}
            </dl>
          </div>
          <InformeMotor datos={cliente} idioma={idioma} />
        </div>
      )}
    </li>
  )
}

export default function ListadoClientes({ idActual, idioma }) {
  const t = TEXTOS[idioma]
  // Un objeto nuevo por cada ingreso: reintentar con la misma clave vuelve a consultar.
  const [credencial, setCredencial] = useState(() => {
    const guardada = leerClave()
    return guardada ? { clave: guardada } : null
  })
  const pedido = useCallback((signal) => listarClientes(credencial.clave, signal), [credencial])
  const { estado, datos, error, reintentar } = usePeticion(credencial ? pedido : null)
  const rechazada = estado === 'error' && error?.status === 401
  const pedirClave = !credencial || rechazada

  useEffect(() => {
    if (rechazada) guardarClave('')
  }, [rechazada])

  const ingresar = (clave) => {
    guardarClave(clave)
    // Un header solo admite ASCII visible; otra cosa no puede ser la clave.
    setCredencial({ clave: /^[\x20-\x7e]+$/.test(clave) ? clave : '?' })
  }

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className={encabezado}>{t.titulo}</h3>
        {!pedirClave && (
          <button type="button" onClick={reintentar} className="text-[12.8px] font-bold uppercase tracking-[0.08em] hover:text-gold">
            {t.actualizar}
          </button>
        )}
      </div>

      {pedirClave && <FormularioClave rechazada={rechazada} onEnviar={ingresar} idioma={idioma} />}
      {!pedirClave && estado === 'error' && <p role="alert" className={`mt-3 ${nota}`}>{t.error}</p>}
      {!pedirClave && estado === 'cargando' && !datos && <p role="status" className={`mt-3 ${nota}`}>{t.cargando}</p>}
      {!pedirClave && datos && (
        <>
          <p className={`mt-1 ${nota}`}>{t.mercado(t.regimenes[datos.regimen.regimen], fechaCorta(datos.fecha_datos, idioma))}</p>
          {datos.clientes.length === 0 && <p className={`mt-3 ${nota}`}>{t.vacio}</p>}
          <ul className="mt-4 space-y-2">
            {datos.clientes.map((c) => (
              <Cliente key={c.id} cliente={c} esActual={c.id === idActual} idioma={idioma} />
            ))}
          </ul>
          {datos.total > datos.clientes.length && <p className={`mt-3 ${nota}`}>{t.recorte(datos.clientes.length, datos.total)}</p>}
        </>
      )}
    </section>
  )
}
