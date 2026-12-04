import { LOCALES } from '../i18n/contexto.js'
import { MARCA } from './contacto.js'
import { PREGUNTAS } from './perfilador.js'

const MAXIMO_PUNTOS = 5

const porId = (respuestas) => Object.fromEntries(PREGUNTAS.es.map((p, i) => [p.id, respuestas[i]]))

// [título, detalle] de cada punto clave
const TEXTOS_PUNTOS = {
  es: {
    ticketPrioritario: ['Ticket prioritario', 'Capital estimado de más de USD 200.000.'],
    altaSensibilidad: ['Alta sensibilidad a la volatilidad', 'Vendería todo ante una caída del 15%: conversar escenarios de pérdida.'],
    liquidezElevada: ['Necesidad de liquidez elevada', 'Podría retirar más del 50% en el corto plazo.'],
    consistencia: ['Revisar la consistencia del perfil', 'El puntaje es agresivo, pero alguna respuesta pide cautela.'],
    expectativas: ['Revisar expectativas', 'Busca maximizar el crecimiento con un perfil conservador.'],
    horizonteCorto: ['Horizonte corto', 'El capital tiene un plazo menor a 1 año.'],
    sensibilidad: ['Sensibilidad a las caídas', 'Reduciría riesgo ante una baja: acordar límites de antemano.'],
    reservaLiquidez: ['Prever reserva de liquidez', 'Podría necesitar entre el 25% y el 50% del capital.'],
    ingresosVariables: ['Ingresos variables o inciertos', 'Confirmar que cuenta con un fondo para imprevistos.'],
    sinExperiencia: ['Sin experiencia previa', 'Explicar los conceptos básicos y evitar tecnicismos.'],
    ticketRelevante: ['Ticket relevante', 'Capital estimado entre USD 50.000 y USD 200.000.'],
    toleraVolatilidad: ['Tolera la volatilidad', 'Aprovecharía una baja para invertir más capital.'],
    conExperiencia: ['Inversor con experiencia', 'Se puede profundizar en la construcción de la cartera.'],
    largoPlazo: ['Horizonte de largo plazo', 'No prevé usar este capital en más de 5 años.'],
    objetivo: ['Objetivo principal'],
  },
  en: {
    ticketPrioritario: ['Priority ticket', 'Estimated capital above USD 200,000.'],
    altaSensibilidad: ['High sensitivity to volatility', 'Would sell everything after a 15% drop: discuss loss scenarios.'],
    liquidezElevada: ['High liquidity needs', 'May withdraw more than 50% in the short term.'],
    consistencia: ['Check profile consistency', 'The score is aggressive, but some answers call for caution.'],
    expectativas: ['Review expectations', 'Seeks maximum growth with a conservative profile.'],
    horizonteCorto: ['Short horizon', 'The capital has a horizon of less than 1 year.'],
    sensibilidad: ['Sensitive to drawdowns', 'Would reduce risk after a drop: agree on limits in advance.'],
    reservaLiquidez: ['Plan a liquidity reserve', 'May need between 25% and 50% of the capital.'],
    ingresosVariables: ['Variable or uncertain income', 'Confirm there is an emergency fund in place.'],
    sinExperiencia: ['No prior experience', 'Explain the basics and avoid jargon.'],
    ticketRelevante: ['Significant ticket', 'Estimated capital between USD 50,000 and USD 200,000.'],
    toleraVolatilidad: ['Tolerates volatility', 'Would use a drop to invest more capital.'],
    conExperiencia: ['Experienced investor', 'Portfolio construction can be discussed in depth.'],
    largoPlazo: ['Long-term horizon', 'Does not expect to use this capital for more than 5 years.'],
    objetivo: ['Main goal'],
  },
}

/** Puntos para la reunión según las respuestas, ordenados por prioridad. */
export function puntosClave(respuestas, perfil, idioma = 'es') {
  const r = porId(respuestas) // índice 0 a 3 de la opción elegida
  const reglas = [
    [r.capital === 3, 'ticketPrioritario'],
    [r.caida === 0, 'altaSensibilidad'],
    [r.liquidez === 0, 'liquidezElevada'],
    [perfil.id === 'agresivo' && (r.horizonte === 0 || r.liquidez === 0 || r.caida === 0), 'consistencia'],
    [perfil.id === 'conservador' && r.objetivo === 3, 'expectativas'],
    [r.horizonte === 0, 'horizonteCorto'],
    [r.caida === 1, 'sensibilidad'],
    [r.liquidez === 1, 'reservaLiquidez'],
    [r.ingresos === 0, 'ingresosVariables'],
    [r.experiencia === 0, 'sinExperiencia'],
    [r.capital === 2, 'ticketRelevante'],
    [r.caida === 3, 'toleraVolatilidad'],
    [r.experiencia === 3, 'conExperiencia'],
    [r.horizonte === 3, 'largoPlazo'],
    [true, 'objetivo'],
  ]
  const textos = TEXTOS_PUNTOS[idioma]
  return reglas
    .filter(([aplica]) => aplica)
    .slice(0, MAXIMO_PUNTOS)
    .map(([, clave]) => {
      const [titulo, detalle = `${PREGUNTAS[idioma][0].opciones[r.objetivo]}.`] = textos[clave]
      return { clave, titulo, detalle }
    })
}

export const capitalElegido = (respuestas, idioma = 'es') => {
  const i = PREGUNTAS[idioma].findIndex((p) => p.sinPuntaje)
  return PREGUNTAS[idioma][i].opciones[respuestas[i]]
}

export const formatoFechaHora = (fecha, idioma = 'es') =>
  fecha.toLocaleString(LOCALES[idioma], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(idioma === 'es' && { hourCycle: 'h23' }),
  })

export const formatoPuntos = (n) => (n === 1 ? '1 pt' : `${n} pts`)

const TEXTOS_RESUMEN = {
  es: {
    titulo: `FICHA DEL PROSPECTO · ${MARCA} (demo)`,
    generada: 'Generada',
    nombre: 'Nombre y Apellido',
    puntaje: (n) => `Puntaje: ${n} de 24`,
    perfil: 'Perfil',
    capital: 'Capital estimado',
    asignacion: 'ASSET ALLOCATION SUGERIDO',
    puntos: 'PUNTOS CLAVE PARA LA REUNIÓN',
    respuestas: 'DETALLE DE RESPUESTAS',
    sinPuntaje: 'sin puntaje',
  },
  en: {
    titulo: `PROSPECT SHEET · ${MARCA} (demo)`,
    generada: 'Generated',
    nombre: 'Full name',
    puntaje: (n) => `Score: ${n} of 24`,
    perfil: 'Profile',
    capital: 'Estimated capital',
    asignacion: 'SUGGESTED ASSET ALLOCATION',
    puntos: 'KEY POINTS FOR THE MEETING',
    respuestas: 'ANSWER DETAILS',
    sinPuntaje: 'no score',
  },
}

/** La ficha completa en texto plano, para pegar en un CRM o un correo. */
export function resumenEnTexto({ nombre, perfil, puntaje, respuestas, fecha, idioma = 'es' }) {
  const t = TEXTOS_RESUMEN[idioma]
  const preguntas = PREGUNTAS[idioma]
  return [
    t.titulo,
    `${t.generada}: ${formatoFechaHora(fecha, idioma)}`,
    '',
    `${t.nombre}: ${nombre}`,
    t.puntaje(puntaje),
    `${t.perfil}: ${perfil.nombre}`,
    `${t.capital}: ${capitalElegido(respuestas, idioma)}`,
    '',
    t.asignacion,
    ...perfil.asignacion.map((a) => `- ${a.nombre}: ${a.peso}%`),
    '',
    t.puntos,
    ...puntosClave(respuestas, perfil, idioma).map((p) => `- ${p.titulo}: ${p.detalle}`),
    '',
    t.respuestas,
    ...preguntas.map((p, i) => {
      const puntos = p.sinPuntaje ? t.sinPuntaje : formatoPuntos(respuestas[i] + 1)
      return `${i + 1}. ${p.texto}\n   ${p.opciones[respuestas[i]]} (${puntos})`
    }),
  ].join('\n')
}
