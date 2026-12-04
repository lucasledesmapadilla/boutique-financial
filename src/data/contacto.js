// Datos ficticios: este sitio es una demostración de portafolio.
export const MARCA = 'Boutique Financial Advisory'
export const TELEFONO = '+54 11 5555-0100'
export const EMAIL = 'contacto@boutiquefinancial.example'
export const DIRECCION = ['Calle Ficticia 1234, Piso 5', 'Puerto Madero, Buenos Aires']
export const ATENCION = 'Presencial en Buenos Aires y remota en todo el mundo'

// Sin número de destino: WhatsApp pide elegir el contacto, así no se escribe a nadie real.
export const enlaceWhatsApp = (texto) => `https://wa.me/?text=${encodeURIComponent(texto)}`
export const WHATSAPP_URL = enlaceWhatsApp(`Hola, estuve viendo la demo de ${MARCA}.`)
export const MAPA_URL = 'https://maps.google.com/maps?q=Puerto%20Madero%2C%20Buenos%20Aires&z=15&hl=es&output=embed'
export const LINKEDIN_URL = 'https://www.linkedin.com/'
export const INSTAGRAM_URL = 'https://www.instagram.com/'

export const NAV = [
  { to: '/', label: 'Inicio' },
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/servicios', label: 'Servicios' },
  { to: '/prensa', label: 'Prensa' },
]
