import { Link } from 'react-router-dom'
import { Globe, Mail, MapPin, Phone } from 'lucide-react'
import Logo from './Logo.jsx'
import { usePerfilador } from './perfilador/contexto.js'
import { useIdioma } from '../i18n/contexto.js'
import { ATENCION, DIRECCION, EMAIL, INSTAGRAM_URL, LINKEDIN_URL, MARCA, NAV, TELEFONO } from '../data/contacto.js'

const social =
  'flex size-10 items-center justify-center rounded-[3px] border border-line-dark text-gold-light transition hover:border-gold'

const TEXTOS = {
  es: {
    descripcion: 'Asesoramiento de inversiones a escala humana, desde Buenos Aires para clientes de todo el mundo.',
    navegacion: 'Navegación',
    abrir: 'Abrí tu cuenta',
    contacto: 'Contacto',
    demo: 'Sitio de demostración',
    ficticios: 'Datos ficticios',
    derechos: 'Sitio de demostración con datos ficticios.',
    credito: 'Demo interactiva desarrollada por Lucas Ledesma Padilla · Desarrollo Web & Automatización para todo tipo de rubro',
  },
  en: {
    descripcion: 'Human-scale investment advice, from Buenos Aires for clients around the world.',
    navegacion: 'Navigation',
    abrir: 'Open an account',
    contacto: 'Contact',
    demo: 'Demo site',
    ficticios: 'Fictitious data',
    derechos: 'Demo site with fictitious data.',
    credito: 'Interactive demo built by Lucas Ledesma Padilla · Web Development & Automation for every industry',
  },
}

const encabezado = 'text-[13.8px] font-bold uppercase leading-[18px] tracking-[0.02em]'

export default function Footer() {
  const abrirPerfilador = usePerfilador()
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]
  return (
    <footer className="bg-night text-white">
      <div className="container-mm pt-20">
        <div className="grid gap-12 pb-10 md:grid-cols-3 lg:h-[261px] lg:grid-cols-[461.5px_284px_1fr] lg:pb-0">
          <div>
            <Logo />
            <p className="mt-[17px] max-w-[330px] text-[14px] leading-[22.4px] text-white/65">
              {t.descripcion}
            </p>
            <div className="mt-5 flex gap-3">
              <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className={social} aria-label="LinkedIn">
                <span className="text-[16px] font-extrabold leading-none">in</span>
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className={social} aria-label="Instagram">
                <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h2 className={`mt-px ${encabezado}`}>{t.navegacion}</h2>
            <ul className="mt-[22px] text-[14px] leading-[22px] text-white/65">
              {NAV[idioma].map((item) => (
                <li key={item.to} className="mb-[12.4px]">
                  <Link to={item.to} className="transition-colors hover:text-gold">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="mb-[12.4px]">
                <button type="button" onClick={() => abrirPerfilador()} className="cursor-pointer transition-colors hover:text-gold">
                  {t.abrir}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className={`mt-px ${encabezado}`}>{t.contacto}</h2>
            <ul className="mt-[22px] space-y-[20px] text-[14px] leading-[22px]">
              <li className="flex gap-3">
                <MapPin className="mt-[3px] size-4 shrink-0 text-gold" />
                <span>{DIRECCION[idioma]}</span>
              </li>
              <li className="flex gap-3">
                <Globe className="mt-[3px] size-4 shrink-0 text-gold" />
                <span>{ATENCION[idioma]}</span>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-[3px] size-4 shrink-0 text-gold" />
                <span>{TELEFONO}</span>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-[3px] size-4 shrink-0 text-gold" />
                <a href={`mailto:${EMAIL}`} className="break-all">
                  {EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex min-h-[76px] flex-wrap items-center justify-center gap-x-[17px] gap-y-1 border-t border-white/10 py-3">
          <span className="text-[12.7px] font-bold uppercase tracking-[0.16em]">{t.demo}</span>
          <span className="h-5 w-px bg-white/30" />
          <span className="font-serif text-[19px] italic text-gold-light">{t.ficticios}</span>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 pt-[24px] pb-[34px] text-[12px] leading-[18px] max-md:pb-24">
          <p>© 2026 {MARCA} — {t.derechos}</p>
          <p className="text-[11.5px] text-white/55">
            {t.credito}
          </p>
        </div>
      </div>
    </footer>
  )
}
