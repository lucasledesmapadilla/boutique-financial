// Backend del motor cuantitativo (backend/main.py).
// URL_PRODUCCION es la dirección pública de la API. Si queda vacía, el sitio publicado
// funciona como demo estática: no llama a ningún servidor.
// GET /api/submissions exige la clave del asesor (header X-Advisor-Key): publicar la API solo con HTTPS.
const URL_PRODUCCION = 'https://boutique-financial.onrender.com'
const URL_LOCAL = 'http://localhost:8000'

const esLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname)

export const API_BASE_URL = esLocal ? URL_LOCAL : URL_PRODUCCION

const ESPERA_MAXIMA = 75000 // ms: en el plan gratuito, Render tarda alrededor de un minuto en despertar
const ESPERA_LISTADO = 90000 // el listado puede correr un backtest por cada combinación de restricciones

// En el plan gratuito, Render duerme la API tras 15 minutos sin pedidos. Este aviso la despierta mientras
// la persona lee la portada o responde las 7 preguntas, así el envío ya la encuentra lista. No lleva datos,
// no bloquea nada y, si falla, no muestra nada: el envío de verdad ya maneja sus propios errores.
const REPETIR_AVISO = 5 * 60 * 1000
let ultimoAviso = -Infinity

export function despertarApi() {
  if (!API_BASE_URL || Date.now() - ultimoAviso < REPETIR_AVISO) return
  ultimoAviso = Date.now()
  fetch(`${API_BASE_URL}/`, {
    mode: 'no-cors', // no hace falta leer la respuesta, solo que el servidor la atienda
    cache: 'no-store',
    credentials: 'omit',
    signal: AbortSignal.timeout(ESPERA_MAXIMA),
  }).catch(() => {
    ultimoAviso = -Infinity // que el próximo intento pueda reintentar
  })
}

async function pedir(ruta, { signal, espera = ESPERA_MAXIMA, ...opciones } = {}) {
  const limite = AbortSignal.timeout(espera)
  const respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
    ...opciones,
    signal: signal ? AbortSignal.any([signal, limite]) : limite,
  })
  if (!respuesta.ok) throw Object.assign(new Error(`HTTP ${respuesta.status}`), { status: respuesta.status })
  return respuesta.json()
}

export const enviarPerfil = (datos, signal) =>
  pedir('/api/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
    signal,
  })

export const listarClientes = (clave, signal) =>
  pedir('/api/submissions', { headers: { 'X-Advisor-Key': clave }, signal, espera: ESPERA_LISTADO })
