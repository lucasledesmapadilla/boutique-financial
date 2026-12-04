// Preguntas 1 a 6: cada opción suma de 1 a 4 puntos según su orden.
export const PREGUNTAS = [
  {
    id: 'objetivo',
    corto: 'Objetivo',
    texto: '¿Cuál es tu objetivo principal con esta inversión?',
    opciones: [
      'Preservar el capital y evitar pérdidas',
      'Generar una renta periódica estable',
      'Hacer crecer el capital de forma equilibrada',
      'Maximizar el crecimiento a largo plazo asumiendo volatilidad',
    ],
  },
  {
    id: 'horizonte',
    corto: 'Horizonte',
    texto: '¿Cuál es tu horizonte temporal para este capital?',
    opciones: ['Menos de 1 año', 'Entre 1 y 3 años', 'Entre 3 y 5 años', 'Más de 5 años'],
  },
  {
    id: 'caida',
    corto: 'Reacción ante una caída',
    texto: 'Si tu cartera cayera un 15% en tres meses por una baja del mercado, ¿qué harías?',
    opciones: [
      'Vendería todo para evitar perder más',
      'Vendería una parte para pasar a algo más seguro',
      'Mantendría la estrategia sin hacer cambios',
      'Aprovecharía la baja para invertir más capital',
    ],
  },
  {
    id: 'experiencia',
    corto: 'Experiencia',
    texto: '¿Qué experiencia previa tenés invirtiendo?',
    opciones: [
      'Ninguna, solo ahorro tradicional',
      'Básica, en instrumentos de bajo riesgo',
      'Intermedia, combinando renta fija y variable',
      'Avanzada, gestiono o sigo carteras diversificadas',
    ],
  },
  {
    id: 'liquidez',
    corto: 'Necesidad de liquidez',
    texto: '¿Qué porcentaje de este capital podrías necesitar retirar de forma imprevista en el corto plazo?',
    opciones: ['Más del 50%', 'Entre el 25% y el 50%', 'Menos del 25%', 'Nada, es 100% para inversión'],
  },
  {
    id: 'ingresos',
    corto: 'Estabilidad de ingresos',
    texto: '¿Cómo describirías la estabilidad de tus ingresos actuales?',
    opciones: [
      'Variables o inciertos',
      'Estables con poco margen de ahorro',
      'Estables con capacidad de ahorro mensual',
      'Altos y de múltiples fuentes',
    ],
  },
  // La pregunta 7 no suma puntaje: solo califica el capital.
  {
    id: 'capital',
    corto: 'Capital estimado',
    texto: '¿Cuál es el rango de capital estimado que pensás invertir?',
    sinPuntaje: true,
    opciones: ['Menos de USD 10.000', 'Entre USD 10.000 y USD 50.000', 'Entre USD 50.000 y USD 200.000', 'Más de USD 200.000'],
  },
]

// El color sigue a la clase de activo en todos los perfiles (paleta validada para daltonismo).
const activo = (clave, peso, nombre) => ({
  clave,
  peso,
  nombre: nombre ?? { rv: 'Renta Variable', rf: 'Renta Fija', liq: 'Liquidez' }[clave],
  color: { rv: '#9c8326', rf: '#2563a8', liq: '#0f9b8a', alt: '#a8452f' }[clave],
  tinta: { rv: '#01171c', rf: '#ffffff', liq: '#01171c', alt: '#ffffff' }[clave],
})

export const PERFILES = [
  {
    nombre: 'Conservador',
    min: 6,
    max: 11,
    explicacion: [
      'Priorizás cuidar tu capital, aun resignando parte del rendimiento.',
      'Tu cartera se apoya en renta fija y liquidez, con renta variable acotada.',
    ],
    asignacion: [activo('rf', 65), activo('liq', 20), activo('rv', 15)],
  },
  {
    nombre: 'Moderado',
    min: 12,
    max: 17,
    explicacion: [
      'Buscás hacer crecer tu capital sin asumir sobresaltos innecesarios.',
      'Tu cartera equilibra renta fija y variable, con margen de liquidez y cobertura.',
    ],
    asignacion: [activo('rf', 45), activo('rv', 40), activo('liq', 10), activo('alt', 5, 'Activos Alternativos / Cobertura')],
  },
  {
    nombre: 'Agresivo',
    min: 18,
    max: 24,
    explicacion: [
      'Apuntás al crecimiento de largo plazo y tolerás las oscilaciones del mercado.',
      'Tu cartera se concentra en renta variable, complementada para diversificar.',
    ],
    asignacion: [activo('rv', 70), activo('rf', 15), activo('alt', 10, 'Activos Alternativos / Crecimiento'), activo('liq', 5)],
  },
]

/** `respuestas` guarda el índice (0 a 3) de la opción elegida en cada pregunta. */
export function calcularResultado(respuestas) {
  const puntaje = PREGUNTAS.reduce((suma, p, i) => (p.sinPuntaje ? suma : suma + respuestas[i] + 1), 0)
  return { puntaje, perfil: PERFILES.find((p) => puntaje >= p.min && puntaje <= p.max) }
}
