import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'

const HORARIOS = ['10:00', '11:30', '14:00', '15:30', '17:00']

function proximosDiasHabiles(cantidad = 5) {
  const dias = []
  const fecha = new Date()
  while (dias.length < cantidad) {
    fecha.setDate(fecha.getDate() + 1)
    if (fecha.getDay() % 6 !== 0) dias.push(new Date(fecha))
  }
  return dias
}

const formato = (fecha, opciones) => fecha.toLocaleDateString('es-AR', opciones)

const opcion = (marcada) =>
  `cursor-pointer rounded-[2px] border px-2 py-2.5 text-[14px] leading-5 transition-colors hover:border-gold ${
    marcada ? 'border-gold bg-gold/20 font-bold' : 'border-sand bg-white'
  }`

const subtitulo = 'mb-2.5 text-[12.3px] font-bold uppercase tracking-[0.08em] text-slate'

/** Modal de reserva. Es una simulación: no envía invitaciones ni guarda datos. */
export default function AgendarReunion({ nombre, onCerrar }) {
  const [dias] = useState(proximosDiasHabiles)
  const [dia, setDia] = useState(null)
  const [hora, setHora] = useState(null)
  const [confirmada, setConfirmada] = useState(false)
  const dialogo = useRef(null)
  const titulo = useRef(null)

  useLayoutEffect(() => {
    const d = dialogo.current
    d.showModal()
    return () => d.close()
  }, [])

  useEffect(() => {
    titulo.current.focus() // foco en el título de cada estado del modal
  }, [confirmada])

  // stopPropagation: Escape cierra solo este modal, no el perfilador que está debajo.
  const alCancelar = (e) => {
    e.preventDefault()
    e.stopPropagation()
    onCerrar()
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="titulo-reunion"
      onCancel={alCancelar}
      onClose={(e) => {
        e.stopPropagation()
        if (!e.currentTarget.open) onCerrar()
      }}
      className="m-auto max-h-[92dvh] w-[min(92vw,480px)] overflow-y-auto rounded-[4px] border-0 bg-white p-6 text-ink shadow-2xl backdrop:bg-night/70 md:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="eyebrow text-gold">Reunión inicial</p>
        <button type="button" onClick={onCerrar} aria-label="Cerrar agenda" className="-mt-2 -mr-2 cursor-pointer p-2 hover:text-gold">
          <X size={20} />
        </button>
      </div>

      {confirmada ? (
        <div className="pt-4 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full border border-gold text-gold">
            <Check size={26} />
          </span>
          <h3 id="titulo-reunion" ref={titulo} tabIndex={-1} className="title-serif mt-4 text-[28px] outline-none">
            Reunión reservada
          </h3>
          <p className="mt-3 break-words text-[15px] leading-6">
            {nombre}, te esperamos el{' '}
            <strong>
              {formato(dias[dia], { weekday: 'long', day: 'numeric', month: 'long' })} a las {hora}
            </strong>
            .
          </p>
          <p className="mt-3 text-[12.5px] leading-5 text-slate">Simulación de demo: no se envió ninguna invitación.</p>
          <button type="button" onClick={onCerrar} className="btn-gold mt-6 h-12 cursor-pointer px-10">
            Listo
          </button>
        </div>
      ) : (
        <>
          <h3 id="titulo-reunion" ref={titulo} tabIndex={-1} className="title-serif mt-2 text-[28px] outline-none">
            Elegí día y horario
          </h3>
          <fieldset className="mt-5">
            <legend className={subtitulo}>Día</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {dias.map((d, i) => (
                <button key={d.toISOString()} type="button" aria-pressed={dia === i} onClick={() => setDia(i)} className={opcion(dia === i)}>
                  <span className="block text-[11px] uppercase tracking-[0.06em] text-slate">{formato(d, { weekday: 'short' })}</span>
                  {formato(d, { day: 'numeric', month: 'short' })}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className={subtitulo}>Horario</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {HORARIOS.map((h) => (
                <button key={h} type="button" aria-pressed={hora === h} onClick={() => setHora(h)} className={opcion(hora === h)}>
                  {h}
                </button>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            disabled={dia === null || hora === null}
            onClick={() => setConfirmada(true)}
            className="btn-gold mt-7 h-12 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:brightness-100"
          >
            Confirmar reserva
          </button>
        </>
      )}
    </dialog>
  )
}
