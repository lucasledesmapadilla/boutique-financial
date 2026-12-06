import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { PREGUNTAS } from '../../data/perfilador.js'
import { useIdioma } from '../../i18n/contexto.js'
import FormularioNombre from './FormularioNombre.jsx'
import Resultado from './Resultado.jsx'

const TOTAL = PREGUNTAS.es.length

const TEXTOS = {
  es: {
    perfilador: 'Perfilador de inversor',
    cerrar: 'Cerrar',
    progreso: 'Progreso',
    pasoInicial: 'Paso inicial',
    titulo: <>Conozcamos tu <em className="font-normal text-gold">perfil de inversor</em>.</>,
    intro: `Son ${TOTAL} preguntas breves. Al final vas a ver tu perfil y una distribución sugerida por clase de activo.`,
    pregunta: (n) => `Pregunta ${n} de ${TOTAL}`,
    volver: '← Volver',
  },
  en: {
    perfilador: 'Investor profiler',
    cerrar: 'Close',
    progreso: 'Progress',
    pasoInicial: 'Getting started',
    titulo: <>Let’s get to know your <em className="font-normal text-gold">investor profile</em>.</>,
    intro: `There are ${TOTAL} short questions. At the end you’ll see your profile and a suggested allocation by asset class.`,
    pregunta: (n) => `Question ${n} of ${TOTAL}`,
    volver: '← Back',
  },
}
const PAUSA_AVANCE = 260 // ms: deja ver la opción marcada antes de pasar de pantalla

// Identifica este cuestionario en el backend: corregir una respuesta actualiza el mismo registro.
// Sin contexto seguro no hay randomUUID; en ese caso el id lo asigna el servidor.
const nuevoId = () => crypto.randomUUID?.()

/** Onboarding a pantalla completa. Paso 0: nombre · 1 a 7: preguntas · 8: resultado. */
export default function Perfilador({ nombreInicial, onCerrar }) {
  const [nombre, setNombre] = useState(nombreInicial)
  const [paso, setPaso] = useState(nombreInicial ? 1 : 0)
  const [respuestas, setRespuestas] = useState([])
  const [idEnvio, setIdEnvio] = useState(nuevoId)
  const dialogo = useRef(null)
  const contenido = useRef(null)
  const titulo = useRef(null)
  const avance = useRef(null)
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]

  useLayoutEffect(() => {
    const d = dialogo.current
    d.showModal()
    const previo = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      d.close()
      document.documentElement.style.overflow = previo
      clearTimeout(avance.current)
    }
  }, [])

  // En cada pantalla se vuelve arriba y el foco va al campo o al título.
  useEffect(() => {
    contenido.current.scrollTop = 0
    const destino = paso === 0 ? contenido.current.querySelector('input') : titulo.current
    destino?.focus({ preventScroll: true })
  }, [paso])

  const irA = (n) => {
    clearTimeout(avance.current)
    avance.current = null
    setPaso(n)
  }

  const elegir = (opcion) => {
    if (avance.current) return
    setRespuestas((r) => Object.assign([...r], { [paso - 1]: opcion }))
    avance.current = setTimeout(() => irA(paso + 1), PAUSA_AVANCE)
  }

  const reiniciar = () => {
    setRespuestas([])
    setIdEnvio(nuevoId())
    irA(0)
  }

  const pregunta = PREGUNTAS[idioma][paso - 1]
  const esResultado = paso > TOTAL
  const progreso = Math.min(paso, TOTAL)

  return (
    <dialog
      ref={dialogo}
      aria-label={t.perfilador}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        onCerrar()
      }}
      onClose={(e) => e.target === e.currentTarget && !e.currentTarget.open && onCerrar()}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-cream p-0 text-ink"
    >
      <div className="flex h-full flex-col">
        <header className="bg-navy text-white">
          <div className="mx-auto flex h-[70px] max-w-[760px] items-center justify-between px-6">
            <p className="eyebrow">{t.perfilador}</p>
            <button type="button" onClick={onCerrar} aria-label={t.cerrar} className="-mr-2 cursor-pointer p-2 hover:text-gold">
              <X size={24} />
            </button>
          </div>
        </header>
        <div
          role="progressbar"
          aria-label={t.progreso}
          aria-valuemin={0}
          aria-valuemax={TOTAL}
          aria-valuenow={progreso}
          className="h-1.5 shrink-0 bg-sand"
        >
          <div className="h-full bg-gold transition-[width] duration-300" style={{ width: `${(progreso / TOTAL) * 100}%` }} />
        </div>

        <div ref={contenido} className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[680px] px-6 py-10 md:py-14">
            {paso === 0 && (
              <>
                <p className="eyebrow text-gold">{t.pasoInicial}</p>
                <h2 className="title-serif mt-3 text-[32px] md:text-[42px]">{t.titulo}</h2>
                <p className="mt-4 mb-8 text-[16px] leading-[25.6px] text-slate">{t.intro}</p>
                <FormularioNombre
                  valorInicial={nombre}
                  onComenzar={(n) => {
                    setNombre(n)
                    irA(1)
                  }}
                />
              </>
            )}

            {pregunta && (
              <div key={pregunta.id}>
                <p className="eyebrow text-gold">{t.pregunta(paso)}</p>
                <h2 id="pregunta" ref={titulo} tabIndex={-1} className="title-serif mt-3 text-[27px] outline-none md:text-[36px]">
                  {pregunta.texto}
                </h2>
                <div role="group" aria-labelledby="pregunta" className="mt-8 grid gap-3">
                  {pregunta.opciones.map((opcion, i) => {
                    const marcada = respuestas[paso - 1] === i
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => elegir(i)}
                        aria-pressed={marcada}
                        className={`flex min-h-[64px] cursor-pointer items-center gap-4 rounded-[2px] border px-5 py-3 text-left text-[16px] leading-6 transition-colors hover:border-gold ${
                          marcada ? 'border-gold bg-gold/15' : 'border-sand bg-white'
                        }`}
                      >
                        <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${marcada ? 'border-gold' : 'border-slate/40'}`}>
                          {marcada && <span className="size-2.5 rounded-full bg-gold" />}
                        </span>
                        {opcion}
                      </button>
                    )
                  })}
                </div>
                <button type="button" onClick={() => irA(paso - 1)} className="mt-8 cursor-pointer text-[12.8px] font-bold uppercase tracking-[0.08em] hover:text-gold">
                  {t.volver}
                </button>
              </div>
            )}

            {esResultado && (
              <Resultado
                idEnvio={idEnvio}
                nombre={nombre}
                respuestas={respuestas}
                tituloRef={titulo}
                onVolver={() => irA(TOTAL)}
                onReiniciar={reiniciar}
              />
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}
