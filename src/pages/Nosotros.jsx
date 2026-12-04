import { Award, Compass, Eye, HeartHandshake, ShieldCheck, Target } from 'lucide-react'
import { HeroBg, Rule } from '../components/Ui.jsx'
import { EQUIPO } from '../data/equipo.js'

const PROPOSITO = [
  {
    Icono: Target,
    titulo: 'Misión',
    texto:
      'Ayudar a cada persona y organización, esté donde esté, a invertir con un plan propio: entendiendo qué riesgos asume, por qué los asume y cómo se vinculan con lo que quiere conseguir.',
  },
  {
    Icono: Compass,
    titulo: 'Visión',
    texto:
      'Ser una referencia de asesoramiento prudente: una firma a la que se llega por la calidad de su análisis y en la que se permanece por la claridad y la constancia de su trato.',
  },
]

const Maletin = ({ className, strokeWidth }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" className={className}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
  </svg>
)

const VALORES = [
  { Icono: Award, titulo: 'Rigor', texto: 'Cada recomendación parte de un análisis documentado y se revisa con regularidad.' },
  { Icono: HeartHandshake, titulo: 'Cercanía', texto: 'Conocemos tu situación de primera mano y respondemos con nombre y apellido.' },
  { Icono: ShieldCheck, titulo: 'Reserva', texto: 'Tu información se trata con discreción y solo se usa para asesorarte.' },
  { Icono: Maletin, titulo: 'Idoneidad', texto: 'Nos formamos de manera continua para leer mercados que nunca se quedan quietos.' },
  { Icono: Eye, titulo: 'Claridad', texto: 'Explicamos costos, riesgos y resultados en un lenguaje directo y sin letra chica.' },
]

export default function Nosotros() {
  return (
    <>
      <section className="relative isolate flex min-h-[min(60svh,626px)] flex-col justify-end bg-navy pt-[140px] pb-[57px] text-white">
        <HeroBg motivo="nosotros" />
        <div className="mx-auto w-fit max-w-full px-6">
          <p className="eyebrow">Nosotros</p>
          <h1 className="title-serif text-[34px] md:text-[44px] md:!leading-[52px]">
            Trato cercano, alcance internacional.
          </h1>
        </div>
      </section>

      <section className="bg-cream py-[110px]">
        <div className="container-mm grid gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="eyebrow text-gold">Cómo trabajamos</h2>
            <Rule className="mt-[19px]" />
          </div>
          <div className="max-w-[520px] text-[16px] leading-[25.6px]">
            <p>
              Somos un equipo reducido por decisión propia. Preferimos acompañar a menos clientes y
              hacerlo bien: con tiempo para escuchar, explicar cada alternativa sin tecnicismos y
              revisar juntos el rumbo cuando cambian el contexto o tus planes. La distancia no cambia eso:
              acompañamos a clientes de distintos países con la misma cercanía.
            </p>
            <p className="mt-[22px]">
              Trabajamos con <strong>arquitectura abierta</strong> y acceso a los principales mercados del
              mundo, para elegir en cada caso las alternativas que mejor se ajustan a tu perfil.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-night py-[110px] text-white">
        <div className="container-mm">
          <p className="eyebrow">Lo que buscamos</p>
          <h2 className="title-serif text-[34px] md:text-[42px] md:!leading-[48px]">Para qué existimos</h2>
          <Rule className="mt-[18px]" />
          <div className="mt-[40px] grid gap-8 md:grid-cols-2">
            {PROPOSITO.map(({ Icono, titulo, texto }) => (
              <article key={titulo} className="min-h-[278px] border border-line-dark px-9 pt-[47px] pb-10">
                <Icono className="size-[26px] text-gold" strokeWidth={1.8} />
                <h3 className="mt-[38px] text-[13.2px] font-bold uppercase leading-5 tracking-[0.09em] text-gold">{titulo}</h3>
                <Rule className="mt-[14px] !w-[32px]" />
                <p className="mt-[17px] text-[15px] leading-6 text-white/70">{texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-cream pt-[110px] pb-[88px]">
        <div className="container-mm">
          <p className="eyebrow text-gold">El equipo</p>
          <h2 className="title-serif text-[24px] leading-[29px]">Quiénes van a acompañarte.</h2>
          <Rule className="mt-[19px]" />
        </div>
      </section>

      <section className="bg-night pt-24 pb-[110px] text-white">
        <ul className="container-mm grid gap-7 md:grid-cols-3">
          {EQUIPO.map((p) => (
            <li key={p.nombre} className="mx-auto w-full max-w-[420px]">
              <div aria-hidden="true" className="flex aspect-[4/3] items-center justify-center border border-line-dark bg-navy">
                <span className="flex size-[132px] items-center justify-center rounded-full border border-gold/60 font-serif text-[46px] font-medium leading-none tracking-[0.04em] text-gold">
                  {p.iniciales}
                </span>
              </div>
              <h3 className="title-serif mt-[17px] text-[20px] leading-[24px]">{p.nombre}</h3>
              <p className="mt-[5px] text-[11.6px] font-bold uppercase leading-[17px] tracking-[0.04em] text-gold">{p.cargo}</p>
              <p className="mt-[11px] text-[13.5px] leading-[21.7px] text-white/65">{p.bio}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-cream py-[110px]">
        <div className="container-mm">
          <p className="eyebrow text-gold">Principios</p>
          <h2 className="title-serif text-[24px] leading-[29px]">Así tomamos cada decisión.</h2>
          <Rule className="mt-[19px]" />
          <ul className="mt-[61px] grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {VALORES.map(({ Icono, titulo, texto }) => (
              <li key={titulo} className="min-h-[278px] border border-sand bg-white px-7 pt-[30px] pb-7 lg:last:pr-5">
                <Icono className="size-[25px] text-gold" strokeWidth={1.7} />
                <h3 className="mt-[30px] text-[19px] font-bold leading-[30px]">{titulo}</h3>
                <p className="mt-[8px] text-[14px] leading-[22.4px] text-slate">{texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
