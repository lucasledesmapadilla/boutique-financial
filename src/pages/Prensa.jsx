import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import { FOTOS, HeroBg } from '../components/Ui.jsx'
import { NOTAS } from '../data/prensa.js'
import { LOCALES, useIdioma } from '../i18n/contexto.js'

const TEXTOS = {
  es: {
    inicio: '← Inicio',
    eyebrow: 'Prensa',
    titulo: <>Ideas y <em className="font-normal text-gold">miradas del equipo</em>.</>,
    bajada: 'Una selección de artículos sobre inversiones, planificación y mercados en los que opina nuestro equipo. Medios y notas ficticios, creados para esta demo.',
    leer: 'Leer resumen →',
    ocultar: 'Ocultar resumen ↑',
    ficticia: 'Nota ficticia',
  },
  en: {
    inicio: '← Home',
    eyebrow: 'Press',
    titulo: <>Ideas and <em className="font-normal text-gold">views from the team</em>.</>,
    bajada: 'A selection of articles on investing, planning and markets featuring our team. The outlets and articles are fictitious, created for this demo.',
    leer: 'Read summary →',
    ocultar: 'Hide summary ↑',
    ficticia: 'Fictitious article',
  },
}

// Fecha ISO sin hora: se formatea en UTC para que no cambie de día según la zona horaria.
const formatoFecha = (iso, idioma) =>
  new Date(iso).toLocaleDateString(LOCALES[idioma], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function Nota({ n, id }) {
  const [abierto, setAbierto] = useState(false)
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]
  const [titulo, texto, resumen] = n[idioma]
  return (
    <article>
      <div className="flex min-h-[18px] flex-wrap items-center gap-x-3 text-[12px] uppercase leading-[18px] tracking-[0.08em]">
        <span className="font-bold text-gold">{n.medio}</span>
        <span className="flex items-center gap-1.5 text-slate">
          <Calendar className="size-[13px]" />
          <time dateTime={n.fecha}>{formatoFecha(n.fecha, idioma)}</time>
        </span>
      </div>
      <h2 className="title-serif mt-[19.5px] text-[24px] !leading-[34.4px] md:text-[30px]">{titulo}</h2>
      <p className="mt-[19px] text-[16px] leading-[25.6px] text-slate">{texto}</p>
      <p id={id} hidden={!abierto} className="mt-[18px] border-l-2 border-gold pl-4 text-[15px] leading-6">
        {resumen}
      </p>
      <div className="mt-[22px] flex flex-wrap gap-x-6 gap-y-2 text-[12px] font-bold uppercase leading-[18px] tracking-[0.06em]">
        <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-controls={id} className="cursor-pointer uppercase hover:text-gold">
          {abierto ? t.ocultar : t.leer}
        </button>
        <span className="text-slate">{t.ficticia}</span>
      </div>
    </article>
  )
}

export default function Prensa() {
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]
  return (
    <>
      <section className="relative isolate flex min-h-[min(60svh,626px)] flex-col justify-end bg-navy pt-[140px] pb-[60px] text-white">
        <HeroBg foto={FOTOS.prensa} />
        <div className="mx-auto w-full max-w-[664px] px-6 md:px-8">
          <Link to="/" className="block w-fit text-[13px] uppercase leading-5 tracking-[0.02em] text-white/65 hover:text-gold">
            {t.inicio}
          </Link>
          <p className="eyebrow mt-[20px]">{t.eyebrow}</p>
          <h1 className="title-serif text-[34px] md:text-[44px] md:!leading-[52px]">{t.titulo}</h1>
          <p className="mt-[14px] text-[16px] leading-[25.6px]">{t.bajada}</p>
        </div>
      </section>

      <section className="bg-cream pt-[61px] pb-[112px]">
        <div className="container-mm">
          <ol className="max-w-[820px]">
            {NOTAS.map((n, i) => (
              <li key={i} className="border-t border-sand py-[56px] first:border-t-0">
                <Nota n={n} id={`resumen-${i}`} />
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}
