// Preguntas 1 a 6: cada opción suma de 1 a 4 puntos según su orden.
// La pregunta 7 no suma puntaje: solo califica el capital.
const BASE_PREGUNTAS = [
  { id: 'objetivo' },
  { id: 'horizonte' },
  { id: 'caida' },
  { id: 'experiencia' },
  { id: 'liquidez' },
  { id: 'ingresos' },
  { id: 'capital', sinPuntaje: true },
]

// Mismo orden que BASE_PREGUNTAS: [corto, texto, opciones]
const TEXTOS_PREGUNTAS = {
  es: [
    ['Objetivo', '¿Cuál es tu objetivo principal con esta inversión?', [
      'Preservar el capital y evitar pérdidas',
      'Generar una renta periódica estable',
      'Hacer crecer el capital de forma equilibrada',
      'Maximizar el crecimiento a largo plazo asumiendo volatilidad',
    ]],
    ['Horizonte', '¿Cuál es tu horizonte temporal para este capital?', [
      'Menos de 1 año', 'Entre 1 y 3 años', 'Entre 3 y 5 años', 'Más de 5 años',
    ]],
    ['Reacción ante una caída', 'Si tu cartera cayera un 15% en tres meses por una baja del mercado, ¿qué harías?', [
      'Vendería todo para evitar perder más',
      'Vendería una parte para pasar a algo más seguro',
      'Mantendría la estrategia sin hacer cambios',
      'Aprovecharía la baja para invertir más capital',
    ]],
    ['Experiencia', '¿Qué experiencia previa tenés invirtiendo?', [
      'Ninguna, solo ahorro tradicional',
      'Básica, en instrumentos de bajo riesgo',
      'Intermedia, combinando renta fija y variable',
      'Avanzada, gestiono o sigo carteras diversificadas',
    ]],
    ['Necesidad de liquidez', '¿Qué porcentaje de este capital podrías necesitar retirar de forma imprevista en el corto plazo?', [
      'Más del 50%', 'Entre el 25% y el 50%', 'Menos del 25%', 'Nada, es 100% para inversión',
    ]],
    ['Estabilidad de ingresos', '¿Cómo describirías la estabilidad de tus ingresos actuales?', [
      'Variables o inciertos',
      'Estables con poco margen de ahorro',
      'Estables con capacidad de ahorro mensual',
      'Altos y de múltiples fuentes',
    ]],
    ['Capital estimado', '¿Cuál es el rango de capital estimado que pensás invertir?', [
      'Menos de USD 10.000', 'Entre USD 10.000 y USD 50.000', 'Entre USD 50.000 y USD 200.000', 'Más de USD 200.000',
    ]],
  ],
  en: [
    ['Goal', 'What is your main goal for this investment?', [
      'Preserve capital and avoid losses',
      'Generate a steady periodic income',
      'Grow capital in a balanced way',
      'Maximize long-term growth, accepting volatility',
    ]],
    ['Time horizon', 'What is your time horizon for this capital?', [
      'Less than 1 year', 'Between 1 and 3 years', 'Between 3 and 5 years', 'More than 5 years',
    ]],
    ['Reaction to a drop', 'If your portfolio fell 15% in three months due to a market downturn, what would you do?', [
      'Sell everything to avoid further losses',
      'Sell part of it and move to something safer',
      'Stick with the strategy and make no changes',
      'Take advantage of the dip to invest more capital',
    ]],
    ['Experience', 'What prior investing experience do you have?', [
      'None, only traditional savings',
      'Basic, in low-risk instruments',
      'Intermediate, combining fixed income and equities',
      'Advanced, I manage or follow diversified portfolios',
    ]],
    ['Liquidity needs', 'What share of this capital might you need to withdraw unexpectedly in the short term?', [
      'More than 50%', 'Between 25% and 50%', 'Less than 25%', 'None, it is 100% for investing',
    ]],
    ['Income stability', 'How would you describe the stability of your current income?', [
      'Variable or uncertain',
      'Stable, with little room to save',
      'Stable, with monthly savings capacity',
      'High and from multiple sources',
    ]],
    ['Estimated capital', 'What range of capital are you planning to invest?', [
      'Less than USD 10,000', 'USD 10,000 to USD 50,000', 'USD 50,000 to USD 200,000', 'More than USD 200,000',
    ]],
  ],
}

const armarPreguntas = (idioma) =>
  BASE_PREGUNTAS.map((base, i) => {
    const [corto, texto, opciones] = TEXTOS_PREGUNTAS[idioma][i]
    return { ...base, corto, texto, opciones }
  })

export const PREGUNTAS = { es: armarPreguntas('es'), en: armarPreguntas('en') }

// El color sigue a la clase de activo en todos los perfiles (paleta validada para daltonismo).
const COLOR = { rv: '#9c8326', rf: '#2563a8', liq: '#0f9b8a', alt: '#a8452f' }
const TINTA = { rv: '#01171c', rf: '#ffffff', liq: '#01171c', alt: '#ffffff' }

const NOMBRES_ACTIVO = {
  es: {
    rv: 'Renta Variable',
    rf: 'Renta Fija',
    liq: 'Liquidez',
    cobertura: 'Activos Alternativos / Cobertura',
    crecimiento: 'Activos Alternativos / Crecimiento',
  },
  en: {
    rv: 'Equities',
    rf: 'Fixed Income',
    liq: 'Cash & Equivalents',
    cobertura: 'Alternative Assets / Hedging',
    crecimiento: 'Alternative Assets / Growth',
  },
}

// asignacion: [clase de activo, nombre, peso]
const BASE_PERFILES = [
  { id: 'conservador', min: 6, max: 11, asignacion: [['rf', 'rf', 65], ['liq', 'liq', 20], ['rv', 'rv', 15]] },
  { id: 'moderado', min: 12, max: 17, asignacion: [['rf', 'rf', 45], ['rv', 'rv', 40], ['liq', 'liq', 10], ['alt', 'cobertura', 5]] },
  { id: 'agresivo', min: 18, max: 24, asignacion: [['rv', 'rv', 70], ['rf', 'rf', 15], ['alt', 'crecimiento', 10], ['liq', 'liq', 5]] },
]

const TEXTOS_PERFILES = {
  es: {
    conservador: ['Conservador', [
      'Priorizás cuidar tu capital, aun resignando parte del rendimiento.',
      'Tu cartera se apoya en renta fija y liquidez, con renta variable acotada.',
    ]],
    moderado: ['Moderado', [
      'Buscás hacer crecer tu capital sin asumir sobresaltos innecesarios.',
      'Tu cartera equilibra renta fija y variable, con margen de liquidez y cobertura.',
    ]],
    agresivo: ['Agresivo', [
      'Apuntás al crecimiento de largo plazo y tolerás las oscilaciones del mercado.',
      'Tu cartera se concentra en renta variable, complementada para diversificar.',
    ]],
  },
  en: {
    conservador: ['Conservative', [
      'You prioritize protecting your capital, even if it means giving up some return.',
      'Your portfolio relies on fixed income and liquidity, with limited exposure to equities.',
    ]],
    moderado: ['Moderate', [
      'You want to grow your capital without taking on unnecessary shocks.',
      'Your portfolio balances fixed income and equities, with room for liquidity and hedging.',
    ]],
    agresivo: ['Aggressive', [
      'You aim for long-term growth and can tolerate market swings.',
      'Your portfolio is concentrated in equities, complemented for diversification.',
    ]],
  },
}

/** Una porción de asignación con el nombre y los colores de su clase de activo. */
export const armarActivo = (idioma, clave, nombreActivo, peso) => ({
  clave,
  peso,
  nombre: NOMBRES_ACTIVO[idioma][nombreActivo],
  color: COLOR[clave],
  tinta: TINTA[clave],
})

const armarPerfiles = (idioma) =>
  BASE_PERFILES.map(({ id, min, max, asignacion }) => {
    const [nombre, explicacion] = TEXTOS_PERFILES[idioma][id]
    return {
      id,
      min,
      max,
      nombre,
      explicacion,
      asignacion: asignacion.map(([clave, nombreActivo, peso]) => armarActivo(idioma, clave, nombreActivo, peso)),
    }
  })

export const PERFILES = { es: armarPerfiles('es'), en: armarPerfiles('en') }

/** `respuestas` guarda el índice (0 a 3) de la opción elegida en cada pregunta. */
export function calcularResultado(respuestas, idioma = 'es') {
  const puntaje = BASE_PREGUNTAS.reduce((suma, p, i) => (p.sinPuntaje ? suma : suma + respuestas[i] + 1), 0)
  return { puntaje, perfil: PERFILES[idioma].find((p) => puntaje >= p.min && puntaje <= p.max) }
}
