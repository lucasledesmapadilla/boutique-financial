// Backend del motor cuantitativo (backend/main.py).
// Para producción, poner en URL_PRODUCCION la dirección pública de la API. Mientras esté vacía,
// el sitio publicado funciona como demo estática: no llama a ningún servidor.
// OJO: GET /api/submissions no tiene autenticación; agregarla antes de publicar la API.
const URL_PRODUCCION = ''
const URL_LOCAL = 'http://localhost:8000'

const esLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname)

export const API_BASE_URL = esLocal ? URL_LOCAL : URL_PRODUCCION

const ESPERA_MAXIMA = 30000 // ms

async function pedir(ruta, { signal, ...opciones } = {}) {
  const limite = AbortSignal.timeout(ESPERA_MAXIMA)
  const respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
    ...opciones,
    signal: signal ? AbortSignal.any([signal, limite]) : limite,
  })
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
  return respuesta.json()
}

export const enviarPerfil = (datos, signal) =>
  pedir('/api/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
    signal,
  })

export const listarClientes = (signal) => pedir('/api/submissions', { signal })
