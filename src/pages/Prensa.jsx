import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import { HeroBg } from '../components/Ui.jsx'
import { NOTAS } from '../data/prensa.js'

function Nota({ n, id }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <article>
      <div className="flex min-h-[18px] flex-wrap items-center gap-x-3 text-[12px] uppercase leading-[18px] tracking-[0.08em]">
        <span className="font-bold text-gold">{n.medio}</span>
        <span className="flex items-center gap-1.5 text-slate">
          <Calendar className="size-[13px]" />
          {n.fecha}
        </span>
      </div>
      <h2 className="title-serif mt-[19.5px] text-[24px] !leading-[34.4px] md:text-[30px]">{n.titulo}</h2>
      <p className="mt-[19px] text-[16px] leading-[25.6px] text-slate">{n.texto}</p>
      <p id={id} hidden={!abierto} className="mt-[18px] border-l-2 border-gold pl-4 text-[15px] leading-6">
        {n.resumen}
      </p>
      <div className="mt-[22px] flex flex-wrap gap-x-6 gap-y-2 text-[12px] font-bold uppercase leading-[18px] tracking-[0.06em]">
        <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-controls={id} className="cursor-pointer uppercase hover:text-gold">
          {abierto ? 'Ocultar resumen ↑' : 'Leer resumen →'}
        </button>
        <span className="text-slate">Nota ficticia</span>
      </div>
    </article>
  )
}

export default function Prensa() {
  return (
    <>
      <section className="relative isolate flex min-h-[min(60svh,626px)] flex-col justify-end bg-navy pt-[140px] pb-[60px] text-white">
        <HeroBg motivo="prensa" />
        <div className="mx-auto w-full max-w-[664px] px-6 md:px-8">
          <Link to="/" className="block w-fit text-[13px] uppercase leading-5 tracking-[0.02em] text-white/65 hover:text-gold">
            ← Inicio
          </Link>
          <p className="eyebrow mt-[20px]">Prensa</p>
          <h1 className="title-serif text-[34px] md:text-[44px] md:!leading-[52px]">
            Ideas y <em className="font-normal text-gold">miradas del equipo</em>.
          </h1>
          <p className="mt-[14px] text-[16px] leading-[25.6px]">
            Una selección de artículos sobre inversiones, planificación y mercados en los que opina
            nuestro equipo. Medios y notas ficticios, creados para esta demo.
          </p>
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
