// Datos ficticios: este sitio es una demostración de portafolio.
export const MARCA = 'Boutique Financial Advisory'
export const TELEFONO = '+54 11 5555-0100'
export const EMAIL = 'contacto@boutiquefinancial.example'
// Texto provisorio: cada cliente completa la dirección de su oficina.
export const DIRECCION = { es: '[Dirección de su oficina]', en: '[Your office address]' }
export const ATENCION = {
  es: 'Presencial en Buenos Aires y remota en todo el mundo',
  en: 'In person in Buenos Aires, remotely worldwide',
}

// Sin número de destino: WhatsApp pide elegir el contacto, así no se escribe a nadie real.
export const enlaceWhatsApp = (texto) => `https://wa.me/?text=${encodeURIComponent(texto)}`

const SALUDO = {
  es: `Hola, estuve viendo la demo de ${MARCA}.`,
  en: `Hi, I was looking at the ${MARCA} demo.`,
}
export const whatsappUrl = (idioma) => enlaceWhatsApp(SALUDO[idioma])

export const mapaUrl = (idioma) =>
  `https://maps.google.com/maps?q=Puerto%20Madero%2C%20Buenos%20Aires&z=15&hl=${idioma}&output=embed`
export const LINKEDIN_URL = 'https://www.linkedin.com/'
export const INSTAGRAM_URL = 'https://www.instagram.com/'

export const NAV = {
  es: [
    { to: '/', label: 'Inicio' },
    { to: '/nosotros', label: 'Nosotros' },
    { to: '/servicios', label: 'Servicios' },
    { to: '/prensa', label: 'Prensa' },
  ],
  en: [
    { to: '/', label: 'Home' },
    { to: '/nosotros', label: 'About' },
    { to: '/servicios', label: 'Services' },
    { to: '/prensa', label: 'Press' },
  ],
}
