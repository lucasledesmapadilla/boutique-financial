import { IDIOMAS, useIdioma } from '../i18n/contexto.js'

const NOMBRES = { es: 'Español', en: 'English' }

export default function SelectorIdioma({ className = '' }) {
  const { idioma, cambiarIdioma } = useIdioma()
  return (
    <div role="group" aria-label={idioma === 'en' ? 'Language' : 'Idioma'} className={`flex items-center ${className}`}>
      {IDIOMAS.map((codigo, i) => (
        <span key={codigo} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-white/30" />}
          <button
            type="button"
            lang={codigo}
            aria-label={NOMBRES[codigo]}
            aria-pressed={idioma === codigo}
            onClick={() => cambiarIdioma(codigo)}
            className={`cursor-pointer px-1.5 py-2 text-[12.4px] font-bold uppercase tracking-[0.08em] transition-colors hover:text-gold ${
              idioma === codigo ? 'text-gold' : 'text-white/60'
            }`}
          >
            {codigo}
          </button>
        </span>
      ))}
    </div>
  )
}
