import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import WhatsAppButton from './components/WhatsAppButton.jsx'
import PerfiladorProvider from './components/perfilador/PerfiladorProvider.jsx'
import IdiomaProvider from './i18n/IdiomaProvider.jsx'
import { useIdioma } from './i18n/contexto.js'
import Inicio from './pages/Inicio.jsx'
import Nosotros from './pages/Nosotros.jsx'
import Servicios from './pages/Servicios.jsx'
import Prensa from './pages/Prensa.jsx'
import { MARCA } from './data/contacto.js'

const SECCIONES = {
  es: { '/nosotros': 'Nosotros', '/servicios': 'Servicios', '/prensa': 'Prensa' },
  en: { '/nosotros': 'About', '/servicios': 'Services', '/prensa': 'Press' },
}

function useTituloYScroll() {
  const { pathname, key } = useLocation()
  const { idioma } = useIdioma()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, key])

  useEffect(() => {
    const seccion = SECCIONES[idioma][pathname]
    document.title = seccion ? `${seccion} — ${MARCA}` : MARCA
  }, [pathname, idioma])
}

function Sitio() {
  useTituloYScroll()
  return (
    <PerfiladorProvider>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/servicios" element={<Servicios />} />
          <Route path="/prensa" element={<Prensa />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <WhatsAppButton />
    </PerfiladorProvider>
  )
}

export default function App() {
  return (
    <IdiomaProvider>
      <Sitio />
    </IdiomaProvider>
  )
}
