import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Logo from './Logo.jsx'
import SelectorIdioma from './SelectorIdioma.jsx'
import { usePerfilador } from './perfilador/contexto.js'
import { NAV } from '../data/contacto.js'
import { useIdioma } from '../i18n/contexto.js'

const TEXTOS = {
  es: { ingresar: 'Ingresá a tu cuenta', abrir: 'Abrí tu cuenta', noDisponible: 'No disponible en la demo', principal: 'Principal', menu: 'Menú' },
  en: { ingresar: 'Client login', abrir: 'Open an account', noDisponible: 'Not available in the demo', principal: 'Main', menu: 'Menu' },
}

const linkClass = ({ isActive }) =>
  `text-[13.8px] font-bold uppercase tracking-[0.04em] transition-colors hover:text-gold ${
    isActive ? 'text-gold' : 'text-white'
  }`

export default function Header() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const abrirPerfilador = usePerfilador()
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]

  useEffect(() => setOpen(false), [location])

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-navy/70 backdrop-blur-[3px]">
      <div className="container-mm flex h-[83px] items-center justify-between">
        <Logo />

        <nav className="hidden items-center gap-[30px] min-[1180px]:flex min-[1240px]:gap-[34px]" aria-label={t.principal}>
          {NAV[idioma].map((item) => (
            <NavLink key={item.to} to={item.to} end className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <SelectorIdioma />
          <button type="button" title={t.noDisponible} className="btn-outline hidden h-[42px] w-[198px] !text-[12.4px] !tracking-[0.06em] min-[1180px]:inline-flex">
            {t.ingresar}
          </button>
          <button type="button" onClick={() => abrirPerfilador()} className="btn-gold hidden h-[52px] w-[181px] cursor-pointer min-[1180px]:inline-flex">
            {t.abrir}
          </button>
          <button
            type="button"
            className="-mr-2 p-2 text-white min-[1180px]:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={t.menu}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="container-mm flex flex-col gap-5 border-t border-white/10 py-6 min-[1180px]:hidden">
          {NAV[idioma].map((item) => (
            <NavLink key={item.to} to={item.to} end className={linkClass}>
              {item.label}
            </NavLink>
          ))}
          <button type="button" title={t.noDisponible} className="btn-outline h-12">
            {t.ingresar}
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              abrirPerfilador()
            }}
            className="btn-gold h-12 cursor-pointer"
          >
            {t.abrir}
          </button>
        </div>
      )}
    </header>
  )
}
