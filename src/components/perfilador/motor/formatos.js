import { LOCALES } from '../../../i18n/contexto.js'

export const porcentaje = (valor, idioma, decimales = 1) =>
  valor.toLocaleString(LOCALES[idioma], { style: 'percent', minimumFractionDigits: decimales, maximumFractionDigits: decimales })

export const numero = (valor, idioma, decimales = 2) =>
  valor === null
    ? '—'
    : valor.toLocaleString(LOCALES[idioma], { minimumFractionDigits: decimales, maximumFractionDigits: decimales })

/** Fecha 'AAAA-MM-DD' de la API, sin corrimiento por zona horaria. */
export const fechaCorta = (iso, idioma) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(LOCALES[idioma], { day: 'numeric', month: 'short', year: 'numeric' })

/** Pesos (que suman 1) a porcentajes enteros que suman 100: reparte el resto por los decimales más grandes. */
export function aEnteros(pesos) {
  const exactos = pesos.map((p) => p * 100)
  const enteros = exactos.map(Math.floor)
  const faltan = 100 - enteros.reduce((a, b) => a + b, 0)
  exactos
    .map((v, i) => [v - enteros[i], i])
    .sort((a, b) => b[0] - a[0])
    .slice(0, faltan)
    .forEach(([, i]) => (enteros[i] += 1))
  return enteros
}
