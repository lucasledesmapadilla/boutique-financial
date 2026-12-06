import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import DolarWidget from '../components/DolarWidget.jsx'
import FormularioNombre from '../components/perfilador/FormularioNombre.jsx'
import { usePerfilador } from '../components/perfilador/contexto.js'
import { FOTOS, HeroBg, Rule } from '../components/Ui.jsx'
import { API_BASE_URL, despertarApi } from '../data/api.js'
import { ATENCION, DIRECCION, TELEFONO, whatsappUrl } from '../data/contacto.js'
import { useIdioma } from '../i18n/contexto.js'

const ANCHOS_CIFRAS = ['sm:w-[196.5px]', 'sm:w-[226px]', '']
const ICONOS_SOLUCIONES = ['◎', '💼', '🏛']

const dorado = (texto) => <em className="font-normal text-gold">{texto}</em>

const TEXTOS = {
  es: {
    eyebrow: 'Asesoría patrimonial global · Base en Buenos Aires',
    titulo: (
      <>
        Criterio y calma para <em className="whitespace-nowrap font-normal text-gold">tu patrimonio</em>.
      </>
    ),
    bajada: 'Una firma de escala humana dedicada a las inversiones, con clientes en distintos países. Diseñamos con vos una estrategia clara, estés donde estés.',
    abrir: 'Abrí tu cuenta →',
    firma: 'La firma',
    deslizar: '— Deslizá',
    firmaTitulo: <>Un equipo acotado para {dorado('cuidar cada detalle')}.</>,
    firmaTexto: 'Reunimos a profesionales de los mercados en una estructura deliberadamente pequeña. Antes de proponer una inversión escuchamos qué querés lograr, en qué plazo y con cuánto margen de riesgo; recién entonces armamos la estrategia y la acompañamos en el tiempo.',
    arquitectura: (
      <>
        Trabajamos con <strong>arquitectura abierta</strong> y acceso a los principales mercados del mundo, para
        elegir en cada caso las alternativas que mejor se ajustan a tu perfil.
      </>
    ),
    cifras: [
      ['15+', 'Años en', 'los mercados'],
      ['1:1', 'Asesor', 'dedicado'],
      ['12', 'Países con', 'clientes'],
    ],
    paraQuien: 'Para quién trabajamos',
    paraQuienTitulo: 'Necesidades distintas, la misma dedicación.',
    soluciones: [
      ['Personas y familias', 'Ordenamos tus metas y tus plazos para armar una cartera que acompañe cada etapa de tu vida, con un seguimiento cercano, vivas donde vivas.'],
      ['Compañías', 'Gestionamos excedentes de caja y evaluamos vías de financiamiento para que tus planes de expansión, dentro o fuera del país, tengan sustento.'],
      ['Organizaciones', 'Diseñamos políticas de inversión prudentes, pensadas para resguardar el patrimonio común y sostenerlo en el tiempo.'],
    ],
    conversemos: 'Conversemos →',
    cuenta: 'Abrí tu cuenta',
    cuentaTitulo: <>El primer paso es {dorado('conocer tu perfil')}.</>,
    cuentaTexto: 'Respondé 7 preguntas breves y conocé tu perfil de inversor, con una distribución sugerida por clase de activo. Es gratis y no te obliga a avanzar.',
    ventajas: [
      'Un asesor que conoce tu caso',
      'Costos y riesgos explicados sin vueltas',
      'Revisiones periódicas de tu cartera',
      'Reuniones por videollamada, desde cualquier país',
    ],
    perfilador: 'Perfilador de inversor',
    perfiladorTitulo: 'Descubrí tu perfil en pocos minutos.',
    aviso: 'Es una demo: tus respuestas no se envían ni se guardan.',
    avisoConGuardado: 'Es una demo: tu nombre y tus respuestas se envían y se guardan en su servidor. No cargues datos sensibles.',
    baseTitulo: <>Base en Buenos Aires, {dorado('clientes en todo el mundo')}.</>,
    direccion: 'Dirección',
    telefono: 'Teléfono',
    atencion: 'Atención',
    consultar: 'Consultar por WhatsApp →',
    mapa: '[Mapa de su oficina]',
  },
  en: {
    eyebrow: 'Global wealth advisory · Based in Buenos Aires',
    titulo: (
      <>
        Judgment and calm for <em className="whitespace-nowrap font-normal text-gold">your wealth</em>.
      </>
    ),
    bajada: 'A human-scale investment firm with clients in many countries. Together we design a clear strategy, wherever you are.',
    abrir: 'Open an account →',
    firma: 'The firm',
    deslizar: '— Scroll',
    firmaTitulo: <>A small team to {dorado('take care of every detail')}.</>,
    firmaTexto: 'We bring together market professionals in a deliberately small structure. Before proposing any investment we listen to what you want to achieve, over what time frame and with how much room for risk; only then do we build the strategy and stay with you over time.',
    arquitectura: (
      <>
        We work with <strong>open architecture</strong> and access to the world’s main markets, choosing in each
        case the options that best fit your profile.
      </>
    ),
    cifras: [
      ['15+', 'Years in', 'the markets'],
      ['1:1', 'Dedicated', 'advisor'],
      ['12', 'Countries with', 'clients'],
    ],
    paraQuien: 'Who we work with',
    paraQuienTitulo: 'Different needs, the same dedication.',
    soluciones: [
      ['Individuals and families', 'We map out your goals and time frames to build a portfolio that supports every stage of your life, with close follow-up, wherever you live.'],
      ['Companies', 'We manage cash surpluses and assess financing options so your expansion plans, at home or abroad, are on solid ground.'],
      ['Organizations', 'We design prudent investment policies built to protect shared assets and sustain them over time.'],
    ],
    conversemos: 'Let’s talk →',
    cuenta: 'Open an account',
    cuentaTitulo: <>The first step is {dorado('knowing your profile')}.</>,
    cuentaTexto: 'Answer 7 short questions and discover your investor profile, with a suggested allocation by asset class. It’s free and there’s no obligation.',
    ventajas: [
      'An advisor who knows your case',
      'Costs and risks explained plainly',
      'Regular reviews of your portfolio',
      'Video meetings, from any country',
    ],
    perfilador: 'Investor profiler',
    perfiladorTitulo: 'Discover your profile in a few minutes.',
    aviso: 'This is a demo: your answers are not sent or stored.',
    avisoConGuardado: 'This is a demo: your name and answers are sent to and stored on its server. Do not enter sensitive data.',
    baseTitulo: <>Based in Buenos Aires, {dorado('clients worldwide')}.</>,
    direccion: 'Address',
    telefono: 'Phone',
    atencion: 'Meetings',
    consultar: 'Ask on WhatsApp →',
    mapa: '[Your office map]',
  },
}

const etiqueta = 'text-[12px] uppercase leading-5 tracking-[0.08em] text-white/60'
const dato = 'mt-[7px] text-[17px] font-semibold leading-[27px]'

export default function Inicio() {
  const abrirPerfilador = usePerfilador()
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]
  const whatsapp = whatsappUrl(idioma)

  useEffect(despertarApi, []) // la persona suele pasar por la portada antes de abrir el perfilador

  return (
    <>
      <DolarWidget />

      <section className="relative isolate flex min-h-[min(100svh,1042px)] flex-col justify-center bg-navy pt-[110px] pb-[135px] text-white">
        <HeroBg foto={FOTOS.inicio} posicion="center 35%" velo="suave" />
        <div className="mx-auto w-full max-w-[844px] px-6 md:px-8">
          <p className="eyebrow text-gold">{t.eyebrow}</p>
          <h1 className="title-serif mt-[25px] max-w-[670px] text-[44px] !leading-[1.16] md:text-[68.4px]">{t.titulo}</h1>
          <p className="mt-[28px] max-w-[512px] text-[18px] leading-[29px] text-white/70">{t.bajada}</p>
          <div className="mt-[35px] flex flex-wrap gap-4">
            <button type="button" onClick={() => abrirPerfilador()} className="btn-gold h-[53px] min-w-[197px] cursor-pointer px-5">
              {t.abrir}
            </button>
            <Link to="/nosotros" className="btn-outline h-[53px] min-w-[153px] px-5">
              {t.firma}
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
              {t.deslizar}
            </button>
          </div>
        </div>
      </section>

      <section id="quienes-somos" className="scroll-mt-[84px] bg-cream py-[110px]">
        <div className="container-mm grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow text-gold">{t.firma}</p>
            <h2 className="title-serif mt-px text-[32px] md:text-[42px] md:!leading-[48px]">{t.firmaTitulo}</h2>
            <Rule className="mt-[19px]" />
          </div>
          <div>
            <p className="text-[16px] leading-[25.6px]">{t.firmaTexto}</p>
            <p className="mt-[20px] text-[16px] leading-[25.6px]">{t.arquitectura}</p>
            <dl className="mt-10 flex flex-wrap justify-between gap-y-8 border-t border-sand pt-[41px] sm:justify-start">
              {t.cifras.map(([valor, linea1, linea2], i) => (
                <div key={valor} className={ANCHOS_CIFRAS[i]}>
                  <dt className="font-serif text-[32px] font-medium leading-[32px]">{valor}</dt>
                  <dd className="mt-[15px] text-[12px] uppercase leading-[19.4px] tracking-[0.08em] text-slate">
                    {linea1}
                    <br />
                    {linea2}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="bg-night py-[110px] text-white">
        <div className="container-mm">
          <p className="eyebrow">{t.paraQuien}</p>
          <h2 className="title-serif max-w-[620px] text-[32px] md:text-[42px] md:!leading-[48px]">{t.paraQuienTitulo}</h2>
          <Rule className="mt-[19px]" />
          <div className="mt-[56px] grid gap-6 md:grid-cols-3">
            {t.soluciones.map(([titulo, texto], i) => (
              <article key={ICONOS_SOLUCIONES[i]} className="min-h-[338px] border border-line-dark px-8 pt-[49px] pb-10">
                <span aria-hidden="true" className="block h-[34px] text-[28px] leading-[34px] text-gold">
                  {ICONOS_SOLUCIONES[i]}
                </span>
                <h3 className="title-serif mt-[24px] text-[23px] leading-7">{titulo}</h3>
                <p className="mt-[15px] text-[15px] leading-6 text-white/65">{texto}</p>
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-[29px] inline-block text-[12.9px] font-bold uppercase leading-5 tracking-[0.06em] text-gold"
                >
                  {t.conversemos}
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="abri-tu-cuenta" className="scroll-mt-[84px] bg-cream py-[110px]">
        <div className="container-mm grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow text-gold">{t.cuenta}</p>
            <h2 className="title-serif max-w-[460px] text-[32px] md:text-[42px] md:!leading-[48px]">{t.cuentaTitulo}</h2>
            <Rule className="mt-[19px]" />
            <p className="mt-[31px] max-w-[525px] text-[16px] leading-[25.6px]">{t.cuentaTexto}</p>
            <ul className="mt-[27px] space-y-[12px]">
              {t.ventajas.map((v) => (
                <li key={v} className="flex items-center gap-3 text-[15px] leading-6">
                  <span aria-hidden="true" className="font-bold text-gold">✓</span>
                  {v}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[4px] bg-white p-6 shadow-[0_20px_50px_rgba(1,23,28,0.07)] md:p-12">
            <p className="eyebrow text-gold">{t.perfilador}</p>
            <h3 className="title-serif mt-2 text-[28px]">{t.perfiladorTitulo}</h3>
            <Rule className="mt-4 mb-7" />
            <FormularioNombre onComenzar={abrirPerfilador} />
            <p className="mt-5 text-[13px] leading-[21px] text-slate">{API_BASE_URL ? t.avisoConGuardado : t.aviso}</p>
          </div>
        </div>
      </section>

      <section className="bg-night py-[110px] text-white">
        <div className="container-mm grid gap-12 lg:grid-cols-[1fr_608px] lg:gap-0">
          <div>
            <h2 className="title-serif text-[24px] leading-[30px]">{t.baseTitulo}</h2>
            <Rule className="mt-[17px]" />
            <h3 className={`mt-[28px] ${etiqueta}`}>{t.direccion}</h3>
            <p className={dato}>{DIRECCION[idioma]}</p>
            <h3 className={`mt-[22px] ${etiqueta}`}>{t.telefono}</h3>
            <p className={dato}>{TELEFONO}</p>
            <h3 className={`mt-[22px] ${etiqueta}`}>{t.atencion}</h3>
            <p className={dato}>{ATENCION[idioma]}</p>
            <a href={whatsapp} target="_blank" rel="noreferrer" className="btn-gold mt-[22px] h-[52px] w-[285px] max-w-full">
              {t.consultar}
            </a>
          </div>
          {/* Lugar reservado para el mapa: cada cliente inserta el de su oficina. */}
          <div className="flex h-[420px] w-full flex-col items-center justify-center gap-4 border border-dashed border-line-dark bg-navy/40 text-white/55">
            <MapPin className="size-8 text-gold" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-[15px] font-semibold tracking-[0.02em]">{t.mapa}</p>
          </div>
        </div>
      </section>
    </>
  )
}
