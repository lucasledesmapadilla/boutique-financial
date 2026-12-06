import { porcentaje } from './formatos.js'
import { TEXTOS } from './textos.js'

const CARTERAS = ['estrategia', '60_40', 'spy']

/** Retorno y peor caída de la estrategia, el 60/40 y el SPY en cada crisis cubierta por el período. */
export default function TablaStress({ episodios, idioma, compacta }) {
  const t = TEXTOS[idioma]
  const nombres = [t.estrategia, t.bench, 'SPY']
  const pct = (v) => porcentaje(v, idioma)
  const alto = compacta ? 'py-1' : 'py-2'

  return (
    <table className={`w-full border-collapse tabular-nums ${compacta ? 'text-[11px]' : 'text-[13px]'}`}>
      <thead>
        <tr className="border-b border-sand text-[0.85em] uppercase tracking-[0.06em] text-slate">
          <th scope="col" className={`${alto} text-left font-normal`}>{t.episodio}</th>
          {nombres.map((n) => (
            <th key={n} scope="col" className={`${alto} pl-2 text-right font-normal`}>{n}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {episodios.map((e) => {
          const [nombre, rango] = t.crisis[e.id]
          return (
            <tr key={e.id} className="border-b border-sand align-top last:border-b-0">
              <th scope="row" className={`${alto} text-left font-bold`}>
                {nombre}
                <span className="block text-[0.88em] font-normal text-slate">{rango}</span>
              </th>
              {CARTERAS.map((c) => (
                <td key={c} className={`${alto} pl-2 text-right`}>
                  <span className={c === 'estrategia' ? 'font-bold' : ''}>
                    {e[c].retorno > 0 ? '+' : ''}
                    {pct(e[c].retorno)}
                  </span>
                  <span className="block text-[0.88em] text-slate">
                    <span className="sr-only">{t.caida}</span>
                    {pct(e[c].max_drawdown)}
                  </span>
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
