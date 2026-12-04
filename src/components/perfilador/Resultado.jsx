import { useState } from 'react'
import { calcularResultado } from '../../data/perfilador.js'
import VistaAsesor from './VistaAsesor.jsx'
import VistaCliente from './VistaCliente.jsx'

const PESTANAS = [
  { id: 'cliente', label: 'Vista del Cliente' },
  { id: 'asesor', label: 'Vista del Asesor' },
]

const enlace = 'cursor-pointer text-[12.8px] font-bold uppercase tracking-[0.08em] hover:text-gold'

export default function Resultado({ nombre, respuestas, tituloRef, onVolver, onReiniciar }) {
  const [pestana, setPestana] = useState('cliente')
  const [fecha] = useState(() => new Date()) // momento en que se generó el resultado
  const ficha = { nombre, respuestas, fecha, ...calcularResultado(respuestas) }

  const conTeclado = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const otra = PESTANAS.find((p) => p.id !== pestana).id
    setPestana(otra)
    e.currentTarget.querySelector(`#tab-${otra}`).focus()
  }

  return (
    <>
      <div role="tablist" aria-label="Vistas del resultado" onKeyDown={conTeclado} className="grid grid-cols-2 gap-1 rounded-[4px] bg-night p-1">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            id={`tab-${p.id}`}
            type="button"
            role="tab"
            aria-selected={pestana === p.id}
            aria-controls="panel-resultado"
            tabIndex={pestana === p.id ? 0 : -1}
            onClick={() => setPestana(p.id)}
            className={`min-h-12 cursor-pointer rounded-[2px] px-2 text-[12.4px] font-bold uppercase tracking-[0.07em] transition-colors ${
              pestana === p.id ? 'bg-gold text-night' : 'text-white hover:text-gold'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div id="panel-resultado" role="tabpanel" aria-labelledby={`tab-${pestana}`} className="mt-9">
        {pestana === 'cliente' ? <VistaCliente {...ficha} tituloRef={tituloRef} /> : <VistaAsesor {...ficha} />}
      </div>

      <p className="mt-6 text-[12.5px] leading-5 text-slate">
        Resultado orientativo generado por una demo: no constituye asesoramiento ni recomendación de
        inversión. Nada se envía automáticamente ni se guarda: el CRM y la reserva son simulados.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-sand pt-6">
        <button type="button" onClick={onVolver} className={enlace}>
          ← Volver
        </button>
        <button type="button" onClick={onReiniciar} className={enlace}>
          Volver a empezar
        </button>
      </div>
    </>
  )
}
