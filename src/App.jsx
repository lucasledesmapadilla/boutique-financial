import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import WhatsAppButton from './components/WhatsAppButton.jsx'
import PerfiladorProvider from './components/perfilador/PerfiladorProvider.jsx'
import Inicio from './pages/Inicio.jsx'
import Nosotros from './pages/Nosotros.jsx'
import Servicios from './pages/Servicios.jsx'
import Prensa from './pages/Prensa.jsx'
import { MARCA } from './data/contacto.js'

const TITULOS = {
  '/': MARCA,
  '/nosotros': `Nosotros — ${MARCA}`,
  '/servicios': `Servicios — ${MARCA}`,
  '/prensa': `Prensa — ${MARCA}`,
}

function useScrollAlNavegar() {
  const { pathname, key } = useLocation()
  useEffect(() => {
    document.title = TITULOS[pathname] ?? MARCA
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, key])
}

export default function App() {
  useScrollAlNavegar()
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
