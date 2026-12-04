import { ArrowRightLeft, CreditCard, Globe, Users } from 'lucide-react'
import { FOTOS, HeroBg, Rule } from '../components/Ui.jsx'
import { whatsappUrl } from '../data/contacto.js'
import { useIdioma } from '../i18n/contexto.js'

const trazo = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }

const Barras = ({ className }) => (
  <svg {...trazo} className={className}>
    <path d="M3 20v-9M9 20V4M15 20v-6M21 20V9" />
  </svg>
)

const Anillos = ({ className }) => (
  <svg {...trazo} className={className}>
    <circle cx="9" cy="9" r="6" />
    <circle cx="15" cy="15" r="6" />
  </svg>
)

const Onda = ({ className }) => (
  <svg {...trazo} className={className}>
    <path d="M3 13c2-4 5-4 9 0s7 4 9 0" />
  </svg>
)

const Documento = ({ className }) => (
  <svg {...trazo} className={className}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  </svg>
)

const Apreton = ({ className }) => (
  <svg {...trazo} strokeLinejoin="round" className={className}>
    <path d="M6 9H4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h4M18 9h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-3M6 11l5-4 3 3M8 12l3-2 6 5-2 1.5-3-2.5" />
  </svg>
)

const ICONOS = [Barras, Documento, Anillos, Onda, ArrowRightLeft, CreditCard, Users, Apreton, Globe]

const TEXTOS = {
  es: {
    eyebrow: 'Servicios',
    titulo: <>Cada objetivo, <em className="font-normal text-gold">su herramienta</em>.</>,
    bajada: 'Reunimos alternativas de inversión y financiamiento en los principales mercados del mundo, para personas, compañías y organizaciones.',
    servicios: [
      ['Renta Variable', 'Acciones y ETF de las principales bolsas del mundo. Te ayudamos a elegir regiones, sectores y compañías, cursar las órdenes y seguir cada posición.'],
      ['Renta Fija', 'Bonos soberanos y corporativos de distintos países y monedas. Comparamos emisores, plazos y flujos de pago para ordenar tus vencimientos.'],
      ['Fondos de Inversión', 'Fondos locales e internacionales de distintas administradoras y estilos de gestión. Filtramos las opciones según tu plazo, tu moneda y tu tolerancia al riesgo.'],
      ['Gestión de Liquidez', 'Colocaciones de corto plazo para saldos disponibles, en distintas monedas y con la tasa pactada al inicio. Útil para que la liquidez transitoria no quede inmóvil.'],
      ['Cambio de Divisas', 'Gestionamos operaciones de cambio entre monedas y mercados, atentos al precio, a los plazos de liquidación y a la normativa de cada país.'],
      ['Cheques, Pagarés y Facturas de Crédito', 'Descuento e inversión en instrumentos de pago diferido a través del mercado. Una vía para que las empresas adelanten cobros y los inversores coloquen fondos a plazos definidos.'],
      ['Family Office', 'Una mirada de conjunto sobre el patrimonio familiar: inversiones, liquidez y sucesión, coordinadas bajo un mismo criterio.'],
      ['Finanzas Corporativas', 'Acompañamos procesos de compra, venta o capitalización de empresas: desde la valuación inicial hasta la negociación y la firma del acuerdo.'],
      ['Clientes en el Exterior', 'Asesoramiento remoto para quienes viven o invierten desde otro país: cuentas internacionales, coordinación entre jurisdicciones y reuniones por videollamada.'],
    ],
    fondoEtiqueta: 'Fondo de ejemplo · Demo',
    fondoTexto: 'Un vehículo imaginario, creado para ilustrar esta demo. Su propósito sería preservar valor en moneda extranjera invirtiendo en deuda pública y privada, con vencimientos escalonados y un margen disponible para atender rescates.',
    estadisticasTitulo: 'Estadísticas ilustrativas',
    estadisticas: [['TIR', '6,50%'], ['Duration', '~3 años']],
    fondoAviso: 'Producto y cifras inventados con fines de demostración. No es una oferta de inversión.',
    detalles: 'Pedir más detalles →',
    contacto: 'Contacto',
    contactoTitulo: '¿Querés revisar tu situación con nosotros?',
    contactoTexto: 'Contanos qué te preocupa o qué querés lograr y vemos juntos por dónde conviene empezar, sea para vos o para tu empresa, desde cualquier país.',
    conversacion: 'Iniciar conversación →',
  },
  en: {
    eyebrow: 'Services',
    titulo: <>Every goal, <em className="font-normal text-gold">its own tool</em>.</>,
    bajada: 'We bring together investment and financing options across the world’s main markets, for individuals, companies and organizations.',
    servicios: [
      ['Equities', 'Stocks and ETFs on the world’s main exchanges. We help you choose regions, sectors and companies, place your orders and track every position.'],
      ['Fixed Income', 'Sovereign and corporate bonds across countries and currencies. We compare issuers, maturities and cash flows to organize your maturity schedule.'],
      ['Investment Funds', 'Local and international funds from different managers and management styles. We filter the options by your time frame, currency and risk tolerance.'],
      ['Cash Management', 'Short-term placements for available balances, in several currencies and at a rate fixed upfront. Useful so temporary cash doesn’t sit idle.'],
      ['Foreign Exchange', 'We handle currency transactions across currencies and markets, keeping an eye on price, settlement times and each country’s regulations.'],
      ['Checks, Promissory Notes and Trade Invoices', 'Discounting and investing in deferred-payment instruments through the market. A way for companies to collect early and for investors to place funds for set terms.'],
      ['Family Office', 'A comprehensive view of family wealth: investments, liquidity and succession, coordinated under a single approach.'],
      ['Corporate Finance', 'We support the purchase, sale or capitalization of companies: from the initial valuation through negotiation and closing.'],
      ['International Clients', 'Remote advice for people who live or invest from another country: international accounts, coordination across jurisdictions and video meetings.'],
    ],
    fondoEtiqueta: 'Sample fund · Demo',
    fondoTexto: 'An imaginary vehicle created to illustrate this demo. Its purpose would be to preserve value in foreign currency by investing in public and private debt, with staggered maturities and a cash buffer to meet redemptions.',
    estadisticasTitulo: 'Illustrative statistics',
    estadisticas: [['IRR', '6.50%'], ['Duration', '~3 years']],
    fondoAviso: 'Product and figures invented for demonstration purposes. Not an investment offer.',
    detalles: 'Request more details →',
    contacto: 'Contact',
    contactoTitulo: 'Would you like to review your situation with us?',
    contactoTexto: 'Tell us what concerns you or what you want to achieve, and we’ll work out together where to start, for you or your company, from any country.',
    conversacion: 'Start a conversation →',
  },
}

export default function Servicios() {
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]
  return (
    <>
      <section className="relative isolate bg-navy pt-[180px] pb-[60px] text-white">
        <HeroBg foto={FOTOS.servicios} posicion="center 65%" velo="suave" />
        <div className="container-mm">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1 className="title-serif text-[36px] md:text-[48px] md:!leading-[56px]">{t.titulo}</h1>
          <p className="mt-[20px] max-w-[540px] text-[16px] leading-[25.6px]">{t.bajada}</p>
        </div>
      </section>

      <ul className="grid gap-px border-x border-line bg-line md:grid-cols-2 lg:grid-cols-3">
        {t.servicios.map(([titulo, texto], i) => {
          const Icono = ICONOS[i]
          return (
            <li key={i} className="relative bg-white px-10 pt-[54px] pb-12">
              <span className="absolute top-[50px] right-10 font-serif text-[14px] italic text-gold">
                {String(i + 1).padStart(2, '0')}
              </span>
              <Icono className="size-[28px] text-gold" />
              <h2 className="title-serif mt-[37px] text-[22px] leading-7">{titulo}</h2>
              <Rule className="mt-[19px] !w-[48px]" />
              <p className="mt-[28px] max-w-[580px] text-[15px] leading-6 text-slate">{texto}</p>
            </li>
          )
        })}
      </ul>

      <section className="border-b border-white/10 bg-night py-[110px] text-white">
        <div className="mx-auto max-w-[640px] px-6 md:px-8">
          <p className="inline-flex min-h-[33px] items-center border border-gold/70 px-4 text-[11px] font-medium uppercase tracking-[0.09em]">
            {t.fondoEtiqueta}
          </p>
          <h2 className="title-serif mt-[17px] text-[24px] leading-[30px]">
            Aurora <em className="font-normal text-gold-light">Boutique Fund</em>
          </h2>
          <Rule className="mt-[19px] !w-[48px]" />
          <p className="mt-[28px] text-[16px] leading-[25.6px]">{t.fondoTexto}</p>
          <div className="mt-[33px] max-w-[320px] border border-line-dark text-[14px]">
            <h3 className="flex h-[38px] items-center border-b border-line-dark bg-gold/10 px-4 text-[11px] font-bold uppercase tracking-[0.1em] text-gold-light">
              {t.estadisticasTitulo}
            </h3>
            <dl>
              {t.estadisticas.map(([nombre, valor]) => (
                <div key={nombre} className="flex h-12 items-center justify-between border-b border-line-dark px-4 last:border-b-0">
                  <dt className="text-white/65">{nombre}</dt>
                  <dd className="text-[15px] font-bold">{valor}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mt-[14px] max-w-[320px] text-[12px] leading-[18px] text-white/55">{t.fondoAviso}</p>
          <a href={whatsappUrl(idioma)} target="_blank" rel="noreferrer" className="btn-gold mt-[32px] h-[52px] w-[277px] max-w-full">
            {t.detalles}
          </a>
        </div>
      </section>

      <section className="bg-night py-[110px] text-center text-white">
        <div className="mx-auto max-w-[620px] px-6">
          <p className="eyebrow">{t.contacto}</p>
          <h2 className="title-serif text-[24px] leading-[29px]">{t.contactoTitulo}</h2>
          <p className="mx-auto mt-[18px] max-w-[490px] text-[16px] leading-[25.6px]">{t.contactoTexto}</p>
          <a href={whatsappUrl(idioma)} target="_blank" rel="noreferrer" className="btn-gold mt-[32px] h-[52px] w-[278px] max-w-full">
            {t.conversacion}
          </a>
        </div>
      </section>
    </>
  )
}
