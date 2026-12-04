import { MARCA } from './contacto.js'
import { PREGUNTAS } from './perfilador.js'

const MAXIMO_PUNTOS = 5

const porId = (respuestas) => Object.fromEntries(PREGUNTAS.map((p, i) => [p.id, respuestas[i]]))

/** Puntos para la reunión según las respuestas, ordenados por prioridad. */
export function puntosClave(respuestas, perfil) {
  const r = porId(respuestas) // índice 0 a 3 de la opción elegida
  const reglas = [
    [r.capital === 3, 'Ticket prioritario', 'Capital estimado de más de USD 200.000.'],
    [r.caida === 0, 'Alta sensibilidad a la volatilidad', 'Vendería todo ante una caída del 15%: conversar escenarios de pérdida.'],
    [r.liquidez === 0, 'Necesidad de liquidez elevada', 'Podría retirar más del 50% en el corto plazo.'],
    [
      perfil.nombre === 'Agresivo' && (r.horizonte === 0 || r.liquidez === 0 || r.caida === 0),
      'Revisar la consistencia del perfil',
      'El puntaje es agresivo, pero alguna respuesta pide cautela.',
    ],
    [
      perfil.nombre === 'Conservador' && r.objetivo === 3,
      'Revisar expectativas',
      'Busca maximizar el crecimiento con un perfil conservador.',
    ],
    [r.horizonte === 0, 'Horizonte corto', 'El capital tiene un plazo menor a 1 año.'],
    [r.caida === 1, 'Sensibilidad a las caídas', 'Reduciría riesgo ante una baja: acordar límites de antemano.'],
    [r.liquidez === 1, 'Prever reserva de liquidez', 'Podría necesitar entre el 25% y el 50% del capital.'],
    [r.ingresos === 0, 'Ingresos variables o inciertos', 'Confirmar que cuenta con un fondo para imprevistos.'],
    [r.experiencia === 0, 'Sin experiencia previa', 'Explicar los conceptos básicos y evitar tecnicismos.'],
    [r.capital === 2, 'Ticket relevante', 'Capital estimado entre USD 50.000 y USD 200.000.'],
    [r.caida === 3, 'Tolera la volatilidad', 'Aprovecharía una baja para invertir más capital.'],
    [r.experiencia === 3, 'Inversor con experiencia', 'Se puede profundizar en la construcción de la cartera.'],
    [r.horizonte === 3, 'Horizonte de largo plazo', 'No prevé usar este capital en más de 5 años.'],
    [true, 'Objetivo principal', `${PREGUNTAS[0].opciones[r.objetivo]}.`],
  ]
  return reglas
    .filter(([aplica]) => aplica)
    .slice(0, MAXIMO_PUNTOS)
    .map(([, titulo, detalle]) => ({ titulo, detalle }))
}

export const capitalElegido = (respuestas) => {
  const i = PREGUNTAS.findIndex((p) => p.sinPuntaje)
  return PREGUNTAS[i].opciones[respuestas[i]]
}

export const formatoFechaHora = (fecha) =>
  fecha.toLocaleString('es-AR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

export const formatoPuntos = (n) => (n === 1 ? '1 pt' : `${n} pts`)

/** La ficha completa en texto plano, para pegar en un CRM o un correo. */
export function resumenEnTexto({ nombre, perfil, puntaje, respuestas, fecha }) {
  return [
    `FICHA DEL PROSPECTO · ${MARCA} (demo)`,
    `Generada: ${formatoFechaHora(fecha)}`,
    '',
    `Nombre y Apellido: ${nombre}`,
    `Puntaje: ${puntaje} de 24`,
    `Perfil: ${perfil.nombre}`,
    `Capital estimado: ${capitalElegido(respuestas)}`,
    '',
    'ASSET ALLOCATION SUGERIDO',
    ...perfil.asignacion.map((a) => `- ${a.nombre}: ${a.peso}%`),
    '',
    'PUNTOS CLAVE PARA LA REUNIÓN',
    ...puntosClave(respuestas, perfil).map((p) => `- ${p.titulo}: ${p.detalle}`),
    '',
    'DETALLE DE RESPUESTAS',
    ...PREGUNTAS.map((p, i) => {
      const puntos = p.sinPuntaje ? 'sin puntaje' : formatoPuntos(respuestas[i] + 1)
      return `${i + 1}. ${p.texto}\n   ${p.opciones[respuestas[i]]} (${puntos})`
    }),
  ].join('\n')
}
