import { numero, porcentaje } from './formatos.js'
import { CARTERAS, COLOR_CARTERA, nombresCarteras, TEXTOS } from './textos.js'

// [texto, clave de la métrica, formato, cuál es mejor]
const FILAS = (t) => [
  [t.cagr, 'cagr', 'porcentaje', 'mayor'],
  [t.vol, 'volatilidad', 'porcentaje', 'menor'],
  [t.sharpe, 'sharpe', 'numero', 'mayor'],
  [t.sortino, 'sortino', 'numero', 'mayor'],
  [t.maxDD, 'max_drawdown', 'porcentaje', 'mayor'],
]

/**
 * Estrategia, 60/40 y SPY lado a lado. Cada celda lleva una barra proporcional al valor dentro de su
 * fila, en el color de la cartera, y el mejor valor de la fila va resaltado.
 */
export default function TablaComparativa({ metricas, benchmarks, idioma, compacta }) {
  const t = TEXTOS[idioma]
  const nombres = nombresCarteras(t)
  const cortos = { estrategia: t.estrategia, '60_40': t.bench, spy: 'SPY' }
  const valores = { estrategia: metricas, '60_40': benchmarks['60_40'].metricas, spy: benchmarks.spy.metricas }
  const formatear = (v, tipo) => (tipo === 'numero' ? numero(v, idioma) : porcentaje(v, idioma))
  const alto = compacta ? 'py-1' : 'py-2.5'

  return (
    <table className={`w-full table-fixed border-collapse tabular-nums ${compacta ? 'text-[11px]' : 'text-[13px] sm:text-[14px]'}`}>
      <thead>
        <tr className="border-b border-sand text-[0.82em] uppercase tracking-normal text-slate sm:tracking-[0.06em]">
          <th scope="col" className={`${alto} w-[28%] pr-2 text-left font-normal sm:w-[31%]`}>{t.metrica}</th>
          {CARTERAS.map((c) => (
            <th key={c} scope="col" className={`${alto} pl-1.5 text-right font-normal sm:pl-2 ${c === 'estrategia' ? 'bg-cream' : ''}`}>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[2px] ${compacta ? '' : 'hidden sm:inline-block'}`} style={{ background: COLOR_CARTERA[c] }} />
                <span className={c === 'estrategia' ? 'font-bold text-ink' : ''}>
                  {compacta ? (
                    nombres[c]
                  ) : (
                    <>
                      <span className="sm:hidden">{cortos[c]}</span>
                      <span className="hidden sm:inline">{nombres[c]}</span>
                    </>
                  )}
                </span>
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {FILAS(t).map(([fila, clave, tipo, mejorEs]) => {
          const datos = CARTERAS.map((c) => valores[c][clave] ?? null)
          const validos = datos.filter((v) => v !== null)
          const mejor = mejorEs === 'mayor' ? Math.max(...validos) : Math.min(...validos)
          const escala = Math.max(...validos.map(Math.abs)) || 1
          return (
            <tr key={clave} className="border-b border-sand last:border-b-0">
              <th scope="row" className={`${alto} pr-2 text-left font-normal`}>{fila}</th>
              {CARTERAS.map((c, i) => {
                const v = datos[i]
                const esMejor = v !== null && v === mejor
                return (
                  <td key={c} className={`${alto} pl-1.5 text-right align-top sm:pl-2 ${c === 'estrategia' ? 'bg-cream' : ''}`}>
                    <span className={esMejor ? 'font-bold text-ink' : c === 'estrategia' ? 'font-bold' : ''}>
                      {v === null ? '—' : formatear(v, tipo)}
                      {esMejor && (
                        <span className="ml-0.5 text-[0.8em] text-gold sm:ml-1" title={t.mejor} aria-label={t.mejor}>
                          ★
                        </span>
                      )}
                    </span>
                    {v !== null && (
                      <span aria-hidden="true" className={`ml-auto block ${compacta ? 'mt-0.5 h-1' : 'mt-1.5 h-1.5'} rounded-full bg-sand`}>
                        <span
                          className="ml-auto block h-full rounded-full"
                          style={{ width: `${(Math.abs(v) / escala) * 100}%`, background: COLOR_CARTERA[c] }}
                        />
                      </span>
                    )}
                  </td>
                )
              })}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
