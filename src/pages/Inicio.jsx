import { Link } from 'react-router-dom'
import DolarWidget from '../components/DolarWidget.jsx'
import FormularioNombre from '../components/perfilador/FormularioNombre.jsx'
import { usePerfilador } from '../components/perfilador/contexto.js'
import { HeroBg, Rule } from '../components/Ui.jsx'
import { ATENCION, DIRECCION, MAPA_URL, TELEFONO, WHATSAPP_URL } from '../data/contacto.js'

const CIFRAS = [
  { valor: '15+', lineas: ['Años en', 'los mercados'], ancho: 'sm:w-[196.5px]' },
  { valor: '1:1', lineas: ['Asesor', 'dedicado'], ancho: 'sm:w-[226px]' },
  { valor: '12', lineas: ['Países con', 'clientes'], ancho: '' },
]

const SOLUCIONES = [
  {
    icono: '◎',
    titulo: 'Personas y familias',
    texto:
      'Ordenamos tus metas y tus plazos para armar una cartera que acompañe cada etapa de tu vida, con un seguimiento cercano, vivas donde vivas.',
  },
  {
    icono: '💼',
    titulo: 'Compañías',
    texto:
      'Gestionamos excedentes de caja y evaluamos vías de financiamiento para que tus planes de expansión, dentro o fuera del país, tengan sustento.',
  },
  {
    icono: '🏛',
    titulo: 'Organizaciones',
    texto:
      'Diseñamos políticas de inversión prudentes, pensadas para resguardar el patrimonio común y sostenerlo en el tiempo.',
  },
]

const VENTAJAS = [
  'Un asesor que conoce tu caso',
  'Costos y riesgos explicados sin vueltas',
  'Revisiones periódicas de tu cartera',
  'Reuniones por videollamada, desde cualquier país',
]

export default function Inicio() {
  const abrirPerfilador = usePerfilador()
  return (
    <>
      <DolarWidget />

      <section className="relative isolate flex min-h-[min(100svh,1042px)] flex-col justify-center bg-navy pt-[110px] pb-[135px] text-white">
        <HeroBg motivo="inicio" />
        <div className="mx-auto w-full max-w-[844px] px-6 md:px-8">
          <p className="eyebrow text-gold">Asesoría patrimonial global · Base en Buenos Aires</p>
          <h1 className="title-serif mt-[25px] max-w-[670px] text-[44px] !leading-[1.16] md:text-[68.4px]">
            Criterio y calma para <em className="whitespace-nowrap font-normal text-gold">tu patrimonio</em>.
          </h1>
          <p className="mt-[28px] max-w-[512px] text-[18px] leading-[29px] text-white/70">
            Una firma de escala humana dedicada a las inversiones, con clientes en distintos países.
            Diseñamos con vos una estrategia clara, estés donde estés.
          </p>
          <div className="mt-[35px] flex flex-wrap gap-4">
            <button type="button" onClick={() => abrirPerfilador()} className="btn-gold h-[53px] w-[197px] cursor-pointer">
              Abrí tu cuenta →
            </button>
            <Link to="/nosotros" className="btn-outline h-[53px] w-[153px]">
              La firma
            </Link>
          </div>
          <div className="mt-[59px] flex justify-between text-[12px] uppercase leading-5 tracking-[0.14em] text-white/55">
            <span>Est. 2020</span>
            {/* Botón y no ancla: con HashRouter el "#" pertenece a las rutas. */}
            <button
              type="button"
              onClick={() => document.getElementById('quienes-somos').scrollIntoView({ behavior: 'smooth' })}
              className="cursor-pointer uppercase tracking-[0.14em]"
            >
              — Deslizá
            </button>
          </div>
        </div>
      </section>

      <section id="quienes-somos" className="scroll-mt-[84px] bg-cream py-[110px]">
        <div className="container-mm grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow text-gold">La firma</p>
            <h2 className="title-serif mt-px text-[32px] md:text-[42px] md:!leading-[48px]">
              Un equipo acotado para <em className="font-normal text-gold">cuidar cada detalle</em>.
            </h2>
            <Rule className="mt-[19px]" />
          </div>
          <div>
            <p className="text-[16px] leading-[25.6px]">
              Reunimos a profesionales de los mercados en una estructura deliberadamente pequeña. Antes
              de proponer una inversión escuchamos qué querés lograr, en qué plazo y con cuánto margen
              de riesgo; recién entonces armamos la estrategia y la acompañamos en el tiempo.
            </p>
            <p className="mt-[20px] text-[16px] leading-[25.6px]">
              Trabajamos con <strong>arquitectura abierta</strong> y acceso a los principales mercados del
              mundo, para elegir en cada caso las alternativas que mejor se ajustan a tu perfil.
            </p>
            <dl className="mt-10 flex flex-wrap justify-between gap-y-8 border-t border-sand pt-[41px] sm:justify-start">
              {CIFRAS.map((c) => (
                <div key={c.valor} className={c.ancho}>
                  <dt className="font-serif text-[32px] font-medium leading-[32px]">{c.valor}</dt>
                  <dd className="mt-[15px] text-[12px] uppercase leading-[19.4px] tracking-[0.08em] text-slate">
                    {c.lineas[0]}
                    <br />
                    {c.lineas[1]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="bg-night py-[110px] text-white">
        <div className="container-mm">
          <p className="eyebrow">Para quién trabajamos</p>
          <h2 className="title-serif max-w-[620px] text-[32px] md:text-[42px] md:!leading-[48px]">
            Necesidades distintas, la misma dedicación.
          </h2>
          <Rule className="mt-[19px]" />
          <div className="mt-[56px] grid gap-6 md:grid-cols-3">
            {SOLUCIONES.map((s) => (
              <article key={s.titulo} className="min-h-[338px] border border-line-dark px-8 pt-[49px] pb-10">
                <span aria-hidden="true" className="block h-[34px] text-[28px] leading-[34px] text-gold">
                  {s.icono}
                </span>
                <h3 className="title-serif mt-[24px] text-[23px] leading-7">{s.titulo}</h3>
                <p className="mt-[15px] text-[15px] leading-6 text-white/65">{s.texto}</p>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-[29px] inline-block text-[12.9px] font-bold uppercase leading-5 tracking-[0.06em] text-gold"
                >
                  Conversemos →
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="abri-tu-cuenta" className="scroll-mt-[84px] bg-cream py-[110px]">
        <div className="container-mm grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow text-gold">Abrí tu cuenta</p>
            <h2 className="title-serif max-w-[460px] text-[32px] md:text-[42px] md:!leading-[48px]">
              El primer paso es <em className="font-normal text-gold">conocer tu perfil</em>.
            </h2>
            <Rule className="mt-[19px]" />
            <p className="mt-[31px] max-w-[525px] text-[16px] leading-[25.6px]">
              Respondé 7 preguntas breves y conocé tu perfil de inversor, con una distribución
              sugerida por clase de activo. Es gratis y no te obliga a avanzar.
            </p>
            <ul className="mt-[27px] space-y-[12px]">
              {VENTAJAS.map((v) => (
                <li key={v} className="flex items-center gap-3 text-[15px] leading-6">
                  <span aria-hidden="true" className="font-bold text-gold">✓</span>
                  {v}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[4px] bg-white p-6 shadow-[0_20px_50px_rgba(1,23,28,0.07)] md:p-12">
            <p className="eyebrow text-gold">Perfilador de inversor</p>
            <h3 className="title-serif mt-2 text-[28px]">Descubrí tu perfil en pocos minutos.</h3>
            <Rule className="mt-4 mb-7" />
            <FormularioNombre onComenzar={abrirPerfilador} />
            <p className="mt-5 text-[13px] leading-[21px] text-slate">Es una demo: tus respuestas no se envían ni se guardan.</p>
          </div>
        </div>
      </section>

      <section className="bg-night py-[110px] text-white">
        <div className="container-mm grid gap-12 lg:grid-cols-[1fr_608px] lg:gap-0">
          <div>
            <h2 className="title-serif text-[24px] leading-[30px]">
              Base en Buenos Aires, <em className="font-normal text-gold">clientes en todo el mundo</em>.
            </h2>
            <Rule className="mt-[17px]" />
            <h3 className="mt-[28px] text-[12px] uppercase leading-5 tracking-[0.08em] text-white/60">Dirección</h3>
            <p className="mt-[7px] text-[17px] font-semibold leading-[27px]">
              {DIRECCION[0]}
              <br />
              {DIRECCION[1]}
            </p>
            <h3 className="mt-[22px] text-[12px] uppercase leading-5 tracking-[0.08em] text-white/60">Teléfono</h3>
            <p className="mt-[7px] text-[17px] font-semibold leading-[27px]">{TELEFONO}</p>
            <h3 className="mt-[22px] text-[12px] uppercase leading-5 tracking-[0.08em] text-white/60">Atención</h3>
            <p className="mt-[7px] text-[17px] font-semibold leading-[27px]">{ATENCION}</p>
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-gold mt-[22px] h-[52px] w-[285px] max-w-full">
              Consultar por WhatsApp →
            </a>
          </div>
          <iframe
            title="Mapa de Puerto Madero (ubicación ficticia)"
            src={MAPA_URL}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-[420px] w-full border-0 bg-cream"
          />
        </div>
      </section>
    </>
  )
}
