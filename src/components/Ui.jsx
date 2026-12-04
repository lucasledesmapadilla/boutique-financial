export function Rule({ className = '' }) {
  return <span aria-hidden="true" className={`block h-[2px] w-[30px] bg-gold ${className}`} />
}

const FONDO = { oscuro: '#071A1E', claro: '#0B252B', oro: '#c1b067' }

const serie = (cantidad, fn) => Array.from({ length: cantidad }, (_, i) => fn(i))

// Torres abstractas: [x, y de la azotea, ancho]
const TORRES = [
  [930, 430, 130],
  [1070, 250, 170],
  [1250, 520, 110],
  [1370, 330, 190],
]

// Un motivo geométrico por portada, dibujado sobre un lienzo de 1600 × 900.
const MOTIVOS = {
  inicio: (
    <>
      {TORRES.map(([x, y, ancho]) => (
        <g key={x}>
          <path d={`M${x} 900V${y}l${ancho * 0.62} -52V900Z`} fill={FONDO.claro} fillOpacity="0.75" />
          <path d={`M${x + ancho * 0.62} 900V${y - 52}l${ancho * 0.38} 40V900Z`} fill={FONDO.oscuro} fillOpacity="0.8" />
          <path d={`M${x} 900V${y}l${ancho * 0.62} -52 ${ancho * 0.38} 40V900M${x + ancho * 0.62} ${y - 52}V900`} fill="none" stroke={FONDO.oro} strokeOpacity="0.28" />
          {serie(4, (i) => (
            <path key={i} d={`M${x + (ancho * 0.62 * (i + 1)) / 5} 900V${y - (52 * (i + 1)) / 5}`} stroke={FONDO.oro} strokeOpacity="0.09" />
          ))}
        </g>
      ))}
    </>
  ),
  nosotros: (
    <g fill="none" stroke={FONDO.oro}>
      {serie(9, (i) => (
        <circle key={i} cx="1330" cy="120" r={90 + i * 78} strokeOpacity={0.24 - i * 0.022} />
      ))}
      {serie(5, (i) => (
        <circle key={i} cx="150" cy="900" r={110 + i * 70} strokeOpacity={0.15 - i * 0.022} />
      ))}
    </g>
  ),
  servicios: (
    <g stroke={FONDO.oro} strokeOpacity="0.15">
      {serie(22, (i) => (
        <path key={i} d={`M${560 + i * 90} 0l-520 900M${i * 90 - 40} 0l520 900`} />
      ))}
    </g>
  ),
  prensa: (
    <g fill="none" stroke={FONDO.oro}>
      {serie(11, (i) => (
        <path key={i} d={`M0 ${90 + i * 76}H1600`} strokeOpacity="0.07" />
      ))}
      {/* Las series quedan a la derecha y abajo para no cruzar el texto. */}
      <path d="M1130 640L1220 560 1300 585 1390 450 1470 480 1600 320" strokeOpacity="0.38" strokeWidth="1.5" />
      <path d="M1130 690L1250 655 1350 665 1460 585 1600 560" strokeOpacity="0.18" />
      <path d="M0 720L110 690 200 705 320 640 410 650" strokeOpacity="0.2" />
    </g>
  ),
}

/* Fondo vectorial propio de las portadas; arranca debajo del encabezado fijo (84px). */
export function HeroBg({ motivo }) {
  const id = `fondo-${motivo}`
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-x-0 top-[84px] -z-10 h-[calc(100%-84px)] w-full"
    >
      <defs>
        <linearGradient id={id} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={FONDO.claro} />
          <stop offset="1" stopColor={FONDO.oscuro} />
        </linearGradient>
        <radialGradient id={`${id}-luz`} cx="0.82" cy="0.18" r="0.6">
          <stop offset="0" stopColor={FONDO.oro} stopOpacity="0.13" />
          <stop offset="1" stopColor={FONDO.oro} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${id})`} />
      <rect width="1600" height="900" fill={`url(#${id}-luz)`} />
      {MOTIVOS[motivo]}
    </svg>
  )
}
