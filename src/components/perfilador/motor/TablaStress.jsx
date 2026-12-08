import { porcentaje } from './formatos.js'
import { CARTERAS, COLOR_CARTERA, nombresCarteras, TEXTOS } from './textos.js'

/**
 * Retorno y máxima caída de la estrategia, el 60/40 y el SPY en cada crisis, cada dato con su rótulo.
 * En pantalla, una fila por dato; en la versión compacta (la hoja A4), los dos en la misma celda.
 */
export default function TablaStress({ episodios, idioma, compacta }) {
  const t = TEXTOS[idioma]
  const nombres = nombresCarteras(t)
  const pct = (v) => `${v > 0 ? '+' : ''}${porcentaje(v, idioma)}`
  const alto = compacta ? 'py-px' : 'py-1.5'
  const separacion = compacta ? 'pl-2' : 'pl-4'
  const datos = [
    ['retorno', t.retorno],
    ['max_drawdown', t.caidaMax],
  ]

  return (
    <table className={`w-full border-collapse tabular-nums ${compacta ? 'text-[11px]' : 'text-[13px]'}`}>
      <thead>
        <tr className="border-b border-sand text-[0.85em] uppercase tracking-[0.06em] text-slate">
          <th scope="col" className={`${alto} text-left font-normal`}>{t.episodio}</th>
          {!compacta && (
            <th scope="col" className={`${alto} text-left font-normal`}>
              <span className="sr-only">{t.metrica}</span>
            </th>
          )}
          {CARTERAS.map((c) => (
            <th key={c} scope="col" className={`${alto} ${separacion} text-right font-normal`}>
              <span className="inline-flex items-center gap-1">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-[2px]" style={{ background: COLOR_CARTERA[c] }} />
                {nombres[c]}
              </span>
              {compacta && (
                <span className="block normal-case tracking-normal">
                  {t.retorno} / {t.caidaMax.toLowerCase()}
                </span>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {episodios.flatMap((e) => {
          const [nombre, rango] = t.crisis[e.id]
          const episodio = (filas) => (
            <th scope={filas > 1 ? 'rowgroup' : 'row'} rowSpan={filas} className={`${alto} pr-2 text-left align-top font-bold`}>
              {nombre}
              <span className={compacta ? 'font-normal text-slate' : 'block text-[0.88em] font-normal text-slate'}>
                {compacta ? ` · ${rango}` : rango}
              </span>
            </th>
          )
          if (compacta) {
            return (
              <tr key={e.id} className="border-b border-sand last:border-b-0">
                {episodio(1)}
                {CARTERAS.map((c) => (
                  <td key={c} className={`${alto} ${separacion} text-right`}>
                    <span className={c === 'estrategia' ? 'font-bold' : ''}>{pct(e[c].retorno)}</span>
                    <span className="text-slate"> / {pct(e[c].max_drawdown)}</span>
                  </td>
                ))}
              </tr>
            )
          }
          return datos.map(([clave, rotulo], i) => (
            <tr key={`${e.id}-${clave}`} className={i === 1 ? 'border-b border-sand last:border-b-0' : ''}>
              {i === 0 && episodio(2)}
              <th scope="row" className={`${alto} whitespace-nowrap pr-2 text-left font-normal text-slate`}>{rotulo}</th>
              {CARTERAS.map((c) => (
                <td key={c} className={`${alto} ${separacion} text-right ${c === 'estrategia' ? 'font-bold' : ''}`}>
                  {pct(e[c][clave])}
                </td>
              ))}
            </tr>
          ))
        })}
      </tbody>
    </table>
  )
}
