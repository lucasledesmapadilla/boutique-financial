import { API_BASE_URL } from '../../../data/api.js'
import InformeMotor from './InformeMotor.jsx'
import ListadoClientes from './ListadoClientes.jsx'

const TEXTOS = {
  es: {
    eyebrow: 'Motor cuantitativo',
    titulo: 'Asset Allocation dinámico',
    cargando: 'Guardando las respuestas y corriendo el motor…',
    error: (url) => `No se pudo obtener el resultado del motor en ${url}. El resto de la ficha no se ve afectado.`,
    reintentar: 'Reintentar',
  },
  en: {
    eyebrow: 'Quantitative engine',
    titulo: 'Dynamic asset allocation',
    cargando: 'Saving the answers and running the engine…',
    error: (url) => `Could not get the engine result from ${url}. The rest of the sheet is unaffected.`,
    reintentar: 'Retry',
  },
}

/** Sección del panel del asesor alimentada por la API. `motor` es el estado del envío de esta ficha. */
export default function PanelMotor({ motor, idioma }) {
  const t = TEXTOS[idioma]

  return (
    <div className="mt-12 border-t border-sand pt-8">
      <p className="eyebrow text-gold">{t.eyebrow}</p>
      <h3 className="title-serif mt-2 mb-6 text-[27px] md:text-[32px]">{t.titulo}</h3>

      {motor.estado === 'cargando' && (
        <p role="status" className="text-[14px] text-slate">{t.cargando}</p>
      )}
      {motor.estado === 'error' && (
        <div role="alert" className="rounded-[4px] border border-sand bg-white p-5">
          <p className="break-words text-[14px] leading-6">{t.error(API_BASE_URL)}</p>
          <button type="button" onClick={motor.reintentar} className="btn-gold mt-4 h-11 px-6">
            {t.reintentar}
          </button>
        </div>
      )}
      {motor.estado === 'ok' && (
        <>
          <InformeMotor datos={motor.datos} idioma={idioma} />
          {/* La clave vuelve a pedir el listado cuando cambia el envío actual. */}
          <ListadoClientes key={motor.datos.actualizado} idActual={motor.datos.id} idioma={idioma} />
        </>
      )}
    </div>
  )
}
