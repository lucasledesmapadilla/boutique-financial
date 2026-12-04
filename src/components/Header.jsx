import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Logo from './Logo.jsx'
import { usePerfilador } from './perfilador/contexto.js'
import { NAV } from '../data/contacto.js'

const linkClass = ({ isActive }) =>
  `text-[13.8px] font-bold uppercase tracking-[0.04em] transition-colors hover:text-gold ${
    isActive ? 'text-gold' : 'text-white'
  }`

export default function Header() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const abrirPerfilador = usePerfilador()

  useEffect(() => setOpen(false), [location])

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-navy/[0.97] backdrop-blur">
      <div className="container-mm flex h-[83px] items-center justify-between">
        <Logo />

        <nav className="hidden items-center gap-[30px] min-[1180px]:flex min-[1240px]:gap-[34px]" aria-label="Principal">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-4 min-[1180px]:flex">
          <button type="button" title="No disponible en la demo" className="btn-outline h-[42px] w-[198px] !text-[12.4px] !tracking-[0.06em]">
            Ingresá a tu cuenta
          </button>
          <button type="button" onClick={() => abrirPerfilador()} className="btn-gold h-[52px] w-[181px] cursor-pointer">
            Abrí tu cuenta
          </button>
        </div>

        <button
          type="button"
          className="p-2 text-white min-[1180px]:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Menú"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className="container-mm flex flex-col gap-5 border-t border-white/10 py-6 min-[1180px]:hidden">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end className={linkClass}>
              {item.label}
            </NavLink>
          ))}
          <button type="button" title="No disponible en la demo" className="btn-outline h-12">
            Ingresá a tu cuenta
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              abrirPerfilador()
            }}
            className="btn-gold h-12 cursor-pointer"
          >
            Abrí tu cuenta
          </button>
        </div>
      )}
    </header>
  )
}
