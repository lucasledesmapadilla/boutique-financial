import { ArrowRightLeft, CreditCard, Globe, Users } from 'lucide-react'
import { HeroBg, Rule } from '../components/Ui.jsx'
import { WHATSAPP_URL } from '../data/contacto.js'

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

const SERVICIOS = [
  { Icono: Barras, titulo: 'Renta Variable', texto: 'Acciones y ETF de las principales bolsas del mundo. Te ayudamos a elegir regiones, sectores y compañías, cursar las órdenes y seguir cada posición.' },
  { Icono: Documento, titulo: 'Renta Fija', texto: 'Bonos soberanos y corporativos de distintos países y monedas. Comparamos emisores, plazos y flujos de pago para ordenar tus vencimientos.' },
  { Icono: Anillos, titulo: 'Fondos de Inversión', texto: 'Fondos locales e internacionales de distintas administradoras y estilos de gestión. Filtramos las opciones según tu plazo, tu moneda y tu tolerancia al riesgo.' },
  { Icono: Onda, titulo: 'Gestión de Liquidez', texto: 'Colocaciones de corto plazo para saldos disponibles, en distintas monedas y con la tasa pactada al inicio. Útil para que la liquidez transitoria no quede inmóvil.' },
  { Icono: ArrowRightLeft, titulo: 'Cambio de Divisas', texto: 'Gestionamos operaciones de cambio entre monedas y mercados, atentos al precio, a los plazos de liquidación y a la normativa de cada país.' },
  { Icono: CreditCard, titulo: 'Cheques, Pagarés y Facturas de Crédito', texto: 'Descuento e inversión en instrumentos de pago diferido a través del mercado. Una vía para que las empresas adelanten cobros y los inversores coloquen fondos a plazos definidos.' },
  { Icono: Users, titulo: 'Family Office', texto: 'Una mirada de conjunto sobre el patrimonio familiar: inversiones, liquidez y sucesión, coordinadas bajo un mismo criterio.' },
  { Icono: Apreton, titulo: 'Finanzas Corporativas', texto: 'Acompañamos procesos de compra, venta o capitalización de empresas: desde la valuación inicial hasta la negociación y la firma del acuerdo.' },
  { Icono: Globe, titulo: 'Clientes en el Exterior', texto: 'Asesoramiento remoto para quienes viven o invierten desde otro país: cuentas internacionales, coordinación entre jurisdicciones y reuniones por videollamada.' },
]

const ESTADISTICAS = [
  ['TIR', '6,50%'],
  ['Duration', '~3 años'],
]

export default function Servicios() {
  return (
    <>
      <section className="relative isolate bg-navy pt-[180px] pb-[60px] text-white">
        <HeroBg motivo="servicios" />
        <div className="container-mm">
          <p className="eyebrow">Servicios</p>
          <h1 className="title-serif text-[36px] md:text-[48px] md:!leading-[56px]">
            Cada objetivo, <em className="font-normal text-gold">su herramienta</em>.
          </h1>
          <p className="mt-[20px] max-w-[540px] text-[16px] leading-[25.6px]">
            Reunimos alternativas de inversión y financiamiento en los principales mercados del mundo,
            para personas, compañías y organizaciones.
          </p>
        </div>
      </section>

      <ul className="grid gap-px border-x border-line bg-line md:grid-cols-2 lg:grid-cols-3">
        {SERVICIOS.map(({ Icono, titulo, texto }, i) => (
          <li key={titulo} className="relative bg-white px-10 pt-[54px] pb-12">
            <span className="absolute top-[50px] right-10 font-serif text-[14px] italic text-gold">
              {String(i + 1).padStart(2, '0')}
            </span>
            <Icono className="size-[28px] text-gold" />
            <h2 className="title-serif mt-[37px] text-[22px] leading-7">{titulo}</h2>
            <Rule className="mt-[19px] !w-[48px]" />
            <p className="mt-[28px] max-w-[580px] text-[15px] leading-6 text-slate">{texto}</p>
          </li>
        ))}
        
      </ul>

      <section className="border-b border-white/10 bg-night py-[110px] text-white">
        <div className="mx-auto max-w-[640px] px-6 md:px-8">
          <p className="inline-flex min-h-[33px] items-center border border-gold/70 px-4 text-[11px] font-medium uppercase tracking-[0.09em]">
            Fondo de ejemplo · Demo
          </p>
          <h2 className="title-serif mt-[17px] text-[24px] leading-[30px]">
            Aurora <em className="font-normal text-gold-light">Boutique Fund</em>
          </h2>
          <Rule className="mt-[19px] !w-[48px]" />
          <p className="mt-[28px] text-[16px] leading-[25.6px]">
            Un vehículo imaginario, creado para ilustrar esta demo. Su propósito sería preservar valor
            en moneda extranjera invirtiendo en deuda pública y privada, con vencimientos escalonados
            y un margen disponible para atender rescates.
          </p>
          <div className="mt-[33px] max-w-[320px] border border-line-dark text-[14px]">
            <h3 className="flex h-[38px] items-center border-b border-line-dark bg-gold/10 px-4 text-[11px] font-bold uppercase tracking-[0.1em] text-gold-light">
              Estadísticas ilustrativas
            </h3>
            <dl>
              {ESTADISTICAS.map(([nombre, valor]) => (
                <div key={nombre} className="flex h-12 items-center justify-between border-b border-line-dark px-4 last:border-b-0">
                  <dt className="text-white/65">{nombre}</dt>
                  <dd className="text-[15px] font-bold">{valor}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mt-[14px] max-w-[320px] text-[12px] leading-[18px] text-white/55">
            Producto y cifras inventados con fines de demostración. No es una oferta de inversión.
          </p>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-gold mt-[32px] h-[52px] w-[277px] max-w-full">
            Pedir más detalles →
          </a>
        </div>
      </section>

      <section className="bg-night py-[110px] text-center text-white">
        <div className="mx-auto max-w-[620px] px-6">
          <p className="eyebrow">Contacto</p>
          <h2 className="title-serif text-[24px] leading-[29px]">¿Querés revisar tu situación con nosotros?</h2>
          <p className="mx-auto mt-[18px] max-w-[490px] text-[16px] leading-[25.6px]">
            Contanos qué te preocupa o qué querés lograr y vemos juntos por dónde conviene
            empezar, sea para vos o para tu empresa, desde cualquier país.
          </p>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-gold mt-[32px] h-[52px] w-[278px] max-w-full">
            Iniciar conversación →
          </a>
        </div>
      </section>
    </>
  )
}
