import { useState } from 'react'
import { useIdioma } from '../../i18n/contexto.js'

const TEXTOS = {
  es: { tabla: 'Distribución sugerida por clase de activo', clase: 'Clase de activo', peso: 'Peso' },
  en: { tabla: 'Suggested allocation by asset class', clase: 'Asset class', peso: 'Weight' },
}

/** Barra segmentada (parte del todo) con su tabla como leyenda. */
export default function Asignacion({ asignacion }) {
  const [activa, setActiva] = useState(null)
  const t = TEXTOS[useIdioma().idioma]
  const resaltar = (clave) => ({
    onMouseEnter: () => setActiva(clave),
    onMouseLeave: () => setActiva(null),
  })

  return (
    <div>
      <div className="flex h-7 gap-[2px]">
        {asignacion.map((a) => (
          <div
            key={a.clave}
            {...resaltar(a.clave)}
            onFocus={() => setActiva(a.clave)}
            onBlur={() => setActiva(null)}
            tabIndex={0}
            role="img"
            aria-label={`${a.nombre}: ${a.peso}%`}
            className="relative min-w-0 rounded-[4px] transition-opacity"
            style={{ flex: `${a.peso} 1 0`, background: a.color, opacity: activa && activa !== a.clave ? 0.35 : 1 }}
          >
            {a.peso >= 10 && (
              <span aria-hidden="true" className={`pl-1.5 text-[12px] font-bold leading-7 ${a.peso < 15 ? 'hidden sm:inline' : ''}`} style={{ color: a.tinta }}>
                {a.peso}%
              </span>
            )}
            {activa === a.clave && (
              <span aria-hidden="true" className={`pointer-events-none absolute bottom-9 z-10 whitespace-nowrap rounded-[2px] bg-night px-2.5 py-1.5 text-[12px] text-white shadow-lg ${a === asignacion[0] ? 'left-0' : a === asignacion.at(-1) ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}>
                {a.nombre} · <strong>{a.peso}%</strong>
              </span>
            )}
          </div>
        ))}
      </div>

      <table className="mt-5 w-full border-collapse text-[15px]">
        <caption className="sr-only">{t.tabla}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{t.clase}</th>
            <th scope="col">{t.peso}</th>
          </tr>
        </thead>
        <tbody>
          {asignacion.map((a) => (
            <tr key={a.clave} {...resaltar(a.clave)} className={`border-b border-sand last:border-b-0 ${activa === a.clave ? 'bg-cream' : ''}`}>
              <th scope="row" className="py-3 pr-3 text-left font-normal">
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-[3px]" style={{ background: a.color }} />
                  {a.nombre}
                </span>
              </th>
              <td className="py-3 text-right font-bold tabular-nums">{a.peso}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
