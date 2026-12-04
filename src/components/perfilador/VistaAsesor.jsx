import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Send } from 'lucide-react'
import { capitalElegido, formatoFechaHora, formatoPuntos, puntosClave, resumenEnTexto } from '../../data/ficha.js'
import { PREGUNTAS } from '../../data/perfilador.js'
import { tarjeta } from './estilos.js'

const encabezado = 'text-[12.3px] font-bold uppercase tracking-[0.08em] text-slate'

async function copiarAlPortapapeles(texto, contenedor) {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    // Alternativa para navegadores sin API de portapapeles. El área va dentro del modal para poder seleccionarla.
    const area = document.createElement('textarea')
    area.value = texto
    contenedor.appendChild(area)
    area.select()
    const copiado = document.execCommand('copy')
    area.remove()
    return copiado
  }
}

function BotonCopiar({ ficha }) {
  const [estado, setEstado] = useState(null)
  const espera = useRef(null)
  useEffect(() => () => clearTimeout(espera.current), [])

  const copiar = async (e) => {
    const copiado = await copiarAlPortapapeles(resumenEnTexto(ficha), e.currentTarget.parentElement)
    setEstado(copiado ? 'ok' : 'error')
    clearTimeout(espera.current)
    espera.current = setTimeout(() => setEstado(null), 2500)
  }

  return (
    <div>
      <button type="button" onClick={copiar} className="btn-gold h-12 min-w-[200px] cursor-pointer gap-2 px-5">
        {estado === 'ok' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        <span aria-live="polite">
          {estado === 'ok' ? 'Copiado ✓' : estado === 'error' ? 'No se pudo copiar' : 'Copiar resumen'}
        </span>
      </button>
    </div>
  )
}

export default function VistaAsesor(ficha) {
  const { nombre, perfil, puntaje, respuestas, fecha } = ficha
  const datos = [
    ['Puntaje', `${puntaje} de 24`],
    ['Perfil', perfil.nombre],
    ['Capital estimado', capitalElegido(respuestas)],
  ]

  return (
    <>
      <p className="mb-7 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] leading-[18px] text-slate">
        <span className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-3 py-1.5">
          <Send size={13} className="shrink-0 text-gold" aria-hidden="true" />
          Enviado automáticamente al CRM / Email del Asesor
        </span>
        <span>
          <time dateTime={fecha.toISOString()}>{formatoFechaHora(fecha)}</time> · envío simulado
        </span>
      </p>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow text-gold">Ficha del prospecto</p>
          <h2 className="title-serif mt-3 break-words text-[30px] md:text-[38px]">{nombre}</h2>
        </div>
        <BotonCopiar ficha={ficha} />
      </div>

      <dl className="mt-6 grid gap-px border border-sand bg-sand sm:grid-cols-3">
        {datos.map(([titulo, valor]) => (
          <div key={titulo} className="bg-white p-5">
            <dt className="text-[12px] uppercase tracking-[0.08em] text-slate">{titulo}</dt>
            <dd className="mt-2 font-serif text-[21px] font-medium lining-nums leading-[26px]">{valor}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-6 rounded-[4px] bg-night p-6 text-white md:px-10 md:py-8">
        <h3 className="text-[12.3px] font-bold uppercase tracking-[0.08em] text-gold">Puntos clave para la reunión</h3>
        <ul className="mt-4 space-y-3">
          {puntosClave(respuestas, perfil).map((p) => (
            <li key={p.titulo} className="flex gap-3 text-[14.5px] leading-[22px]">
              <span aria-hidden="true" className="mt-[8px] size-1.5 shrink-0 rounded-full bg-gold" />
              <span>
                <strong>{p.titulo}.</strong> <span className="text-white/70">{p.detalle}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className={`mt-6 ${tarjeta}`}>
        <h3 className={encabezado}>Detalle de respuestas</h3>
        <ol className="mt-3">
          {PREGUNTAS.map((p, i) => (
            <li key={p.id} className="flex items-start justify-between gap-4 border-b border-sand py-3 last:border-b-0">
              <div>
                <p className="text-[12px] uppercase tracking-[0.06em] text-slate">{p.corto}</p>
                <p className="mt-1 text-[15px] leading-6">{p.opciones[respuestas[i]]}</p>
              </div>
              <span className="shrink-0 text-[13px] font-bold tabular-nums">
                {p.sinPuntaje ? 'Sin puntaje' : formatoPuntos(respuestas[i] + 1)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}
