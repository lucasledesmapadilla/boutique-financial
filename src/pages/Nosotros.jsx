import { Award, Compass, Eye, HeartHandshake, ShieldCheck, Target } from 'lucide-react'
import { FOTOS, HeroBg, Rule } from '../components/Ui.jsx'
import { EQUIPO } from '../data/equipo.js'
import { useIdioma } from '../i18n/contexto.js'

const ICONOS_PROPOSITO = [Target, Compass]

const Maletin = ({ className, strokeWidth }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" className={className}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
  </svg>
)

const ICONOS_VALORES = [Award, HeartHandshake, ShieldCheck, Maletin, Eye]

const TEXTOS = {
  es: {
    eyebrow: 'Nosotros',
    titulo: 'Trato cercano, alcance internacional.',
    comoTrabajamos: 'Cómo trabajamos',
    equipoReducido:
      'Somos un equipo reducido por decisión propia. Preferimos acompañar a menos clientes y hacerlo bien: con tiempo para escuchar, explicar cada alternativa sin tecnicismos y revisar juntos el rumbo cuando cambian el contexto o tus planes. La distancia no cambia eso: acompañamos a clientes de distintos países con la misma cercanía.',
    arquitectura: (
      <>
        Trabajamos con <strong>arquitectura abierta</strong> y acceso a los principales mercados del mundo, para
        elegir en cada caso las alternativas que mejor se ajustan a tu perfil.
      </>
    ),
    loQueBuscamos: 'Lo que buscamos',
    paraQue: 'Para qué existimos',
    proposito: [
      ['Misión', 'Ayudar a cada persona y organización, esté donde esté, a invertir con un plan propio: entendiendo qué riesgos asume, por qué los asume y cómo se vinculan con lo que quiere conseguir.'],
      ['Visión', 'Ser una referencia de asesoramiento prudente: una firma a la que se llega por la calidad de su análisis y en la que se permanece por la claridad y la constancia de su trato.'],
    ],
    equipo: 'El equipo',
    equipoTitulo: 'Quiénes van a acompañarte.',
    principios: 'Principios',
    principiosTitulo: 'Así tomamos cada decisión.',
    valores: [
      ['Rigor', 'Cada recomendación parte de un análisis documentado y se revisa con regularidad.'],
      ['Cercanía', 'Conocemos tu situación de primera mano y respondemos con nombre y apellido.'],
      ['Reserva', 'Tu información se trata con discreción y solo se usa para asesorarte.'],
      ['Idoneidad', 'Nos formamos de manera continua para leer mercados que nunca se quedan quietos.'],
      ['Claridad', 'Explicamos costos, riesgos y resultados en un lenguaje directo y sin letra chica.'],
    ],
  },
  en: {
    eyebrow: 'About us',
    titulo: 'Personal service, international reach.',
    comoTrabajamos: 'How we work',
    equipoReducido:
      'We are a small team by choice. We would rather serve fewer clients and do it well: with time to listen, to explain every option without jargon and to review the course together when the context or your plans change. Distance doesn’t change that: we serve clients in different countries with the same personal attention.',
    arquitectura: (
      <>
        We work with <strong>open architecture</strong> and access to the world’s main markets, choosing in each
        case the options that best fit your profile.
      </>
    ),
    loQueBuscamos: 'What drives us',
    paraQue: 'Why we exist',
    proposito: [
      ['Mission', 'To help every person and organization, wherever they are, invest with a plan of their own: understanding which risks they take, why they take them and how those risks relate to what they want to achieve.'],
      ['Vision', 'To be a benchmark for prudent advice: a firm people come to for the quality of its analysis and stay with for the clarity and consistency of its service.'],
    ],
    equipo: 'The team',
    equipoTitulo: 'The people who will work with you.',
    principios: 'Principles',
    principiosTitulo: 'How we make every decision.',
    valores: [
      ['Rigor', 'Every recommendation starts from documented analysis and is reviewed regularly.'],
      ['Closeness', 'We know your situation first-hand, and you always know who you are talking to.'],
      ['Discretion', 'Your information is handled discreetly and used only to advise you.'],
      ['Expertise', 'We keep learning so we can read markets that never stand still.'],
      ['Clarity', 'We explain costs, risks and results in plain language, with no fine print.'],
    ],
  },
}

export default function Nosotros() {
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]
  return (
    <>
      <section className="relative isolate flex min-h-[min(60svh,626px)] flex-col justify-end bg-navy pt-[140px] pb-[57px] text-white">
        <HeroBg foto={FOTOS.nosotros} posicion="center 40%" />
        <div className="mx-auto w-fit max-w-full px-6">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1 className="title-serif text-[34px] md:text-[44px] md:!leading-[52px]">
            {t.titulo}
          </h1>
        </div>
      </section>

      <section className="bg-cream py-[110px]">
        <div className="container-mm grid gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="eyebrow text-gold">{t.comoTrabajamos}</h2>
            <Rule className="mt-[19px]" />
          </div>
          <div className="max-w-[520px] text-[16px] leading-[25.6px]">
            <p>{t.equipoReducido}</p>
            <p className="mt-[22px]">{t.arquitectura}</p>
          </div>
        </div>
      </section>

      <section className="bg-night py-[110px] text-white">
        <div className="container-mm">
          <p className="eyebrow">{t.loQueBuscamos}</p>
          <h2 className="title-serif text-[34px] md:text-[42px] md:!leading-[48px]">{t.paraQue}</h2>
          <Rule className="mt-[18px]" />
          <div className="mt-[40px] grid gap-8 md:grid-cols-2">
            {t.proposito.map(([titulo, texto], i) => {
              const Icono = ICONOS_PROPOSITO[i]
              return (
                <article key={i} className="min-h-[278px] border border-line-dark px-9 pt-[47px] pb-10">
                  <Icono className="size-[26px] text-gold" strokeWidth={1.8} />
                  <h3 className="mt-[38px] text-[13.2px] font-bold uppercase leading-5 tracking-[0.09em] text-gold">{titulo}</h3>
                  <Rule className="mt-[14px] !w-[32px]" />
                  <p className="mt-[17px] text-[15px] leading-6 text-white/70">{texto}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-cream pt-[110px] pb-[88px]">
        <div className="container-mm">
          <p className="eyebrow text-gold">{t.equipo}</p>
          <h2 className="title-serif text-[24px] leading-[29px]">{t.equipoTitulo}</h2>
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
              <p className="mt-[5px] text-[11.6px] font-bold uppercase leading-[17px] tracking-[0.04em] text-gold">{p[idioma].cargo}</p>
              <p className="mt-[11px] text-[13.5px] leading-[21.7px] text-white/65">{p[idioma].bio}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-cream py-[110px]">
        <div className="container-mm">
          <p className="eyebrow text-gold">{t.principios}</p>
          <h2 className="title-serif text-[24px] leading-[29px]">{t.principiosTitulo}</h2>
          <Rule className="mt-[19px]" />
          <ul className="mt-[61px] grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {t.valores.map(([titulo, texto], i) => {
              const Icono = ICONOS_VALORES[i]
              return (
                <li key={i} className="min-h-[278px] border border-sand bg-white px-7 pt-[30px] pb-7 lg:last:pr-5">
                  <Icono className="size-[25px] text-gold" strokeWidth={1.7} />
                  <h3 className="mt-[30px] text-[19px] font-bold leading-[30px]">{titulo}</h3>
                  <p className="mt-[8px] text-[14px] leading-[22.4px] text-slate">{texto}</p>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </>
  )
}
