import { armarActivo, PREGUNTAS } from '../../../data/perfilador.js'
import Asignacion from '../Asignacion.jsx'
import { tarjeta } from '../estilos.js'
import { aEnteros, fechaCorta, numero, porcentaje } from './formatos.js'
import GraficoSerie from './GraficoSerie.jsx'

// Clase de activo del motor -> [clave de color, nombre] del perfilador
const CLASES = {
  renta_variable: ['rv', 'rv'],
  renta_fija: ['rf', 'rf'],
  cobertura: ['alt', 'cobertura'],
  liquidez: ['liq', 'liq'],
}

const ETFS = {
  SPY: 'renta_variable',
  QQQ: 'renta_variable',
  EFA: 'renta_variable',
  EEM: 'renta_variable',
  TLT: 'renta_fija',
  IEF: 'renta_fija',
  GLD: 'cobertura',
  SHY: 'liquidez',
}

const TEXTOS = {
  es: {
    restricciones: 'Restricciones de la cartera',
    volObjetivo: 'Volatilidad objetivo',
    maxEquity: 'Máx. renta variable',
    maxActivo: 'Máx. por activo de riesgo',
    topes: (lista) => `Topes más estrictos que el perfil por: ${lista}.`,
    sinTopes: 'Rigen los límites del perfil, sin topes adicionales.',
    regimen: 'Régimen de mercado actual',
    regimenes: { 'Risk-On': 'Risk-On', 'Risk-Off': 'Risk-Off', Transición: 'Transición' },
    tendencia: (d) => `SPY ${d} respecto de su media de 200 ruedas.`,
    amplitud: (n, total) => `${n} de ${total} activos de riesgo en tendencia alcista.`,
    volatilidad: (v, nivel) => `Volatilidad del SPY (63 ruedas): ${v}, nivel ${nivel}.`,
    niveles: { alta: 'alto', normal: 'normal', baja: 'bajo' },
    division: 'División de activos sugerida hoy',
    alCierre: (f) => `Al cierre del ${f}`,
    instrumento: 'ETF',
    clase: 'Clase de activo',
    peso: 'Peso',
    backtest: 'Backtest walk-forward',
    periodo: (a, b) => `Del ${a} al ${b}`,
    cagr: 'Rendimiento anual (CAGR)',
    vol: 'Volatilidad anual',
    sharpe: 'Sharpe (sobre SHY)',
    maxDD: 'Máxima caída',
    calmar: 'Calmar',
    turnover: 'Rotación anual',
    equity: 'Evolución del capital (base 100)',
    drawdown: 'Caída desde el máximo',
    tabla: 'Ver tabla por año',
    anio: 'Año',
    cierre: 'Capital al cierre',
    peorCaida: 'Peor caída',
    nota: 'Simulación histórica sin datos futuros, con rebalanceo mensual y costo de 0,10% sobre lo operado. Las ventanas, los topes y la lista de ETFs se eligieron a posteriori. Puntos semanales; el último año puede estar incompleto. Rendimientos pasados no garantizan resultados.',
  },
  en: {
    restricciones: 'Portfolio constraints',
    volObjetivo: 'Target volatility',
    maxEquity: 'Max. equities',
    maxActivo: 'Max. per risk asset',
    topes: (lista) => `Caps tighter than the profile due to: ${lista}.`,
    sinTopes: 'Profile limits apply, with no extra caps.',
    regimen: 'Current market regime',
    regimenes: { 'Risk-On': 'Risk-On', 'Risk-Off': 'Risk-Off', Transición: 'Transition' },
    tendencia: (d) => `SPY ${d} versus its 200-day average.`,
    amplitud: (n, total) => `${n} of ${total} risk assets in an uptrend.`,
    volatilidad: (v, nivel) => `SPY volatility (63 days): ${v}, ${nivel} level.`,
    niveles: { alta: 'high', normal: 'normal', baja: 'low' },
    division: 'Suggested allocation today',
    alCierre: (f) => `As of the ${f} close`,
    instrumento: 'ETF',
    clase: 'Asset class',
    peso: 'Weight',
    backtest: 'Walk-forward backtest',
    periodo: (a, b) => `From ${a} to ${b}`,
    cagr: 'Annual return (CAGR)',
    vol: 'Annual volatility',
    sharpe: 'Sharpe (over SHY)',
    maxDD: 'Max drawdown',
    calmar: 'Calmar',
    turnover: 'Annual turnover',
    equity: 'Equity curve (base 100)',
    drawdown: 'Drawdown from peak',
    tabla: 'Show yearly table',
    anio: 'Year',
    cierre: 'Year-end equity',
    peorCaida: 'Worst drawdown',
    nota: 'Historical simulation with no future data, rebalanced monthly with a 0.10% cost on traded amounts. Windows, caps and the ETF list were chosen in hindsight. Weekly points; the last year may be partial. Past performance does not guarantee results.',
  },
}

const encabezado = 'text-[12.3px] font-bold uppercase tracking-[0.08em] text-slate'
const celdaTitulo = 'text-[12px] uppercase tracking-[0.08em] text-slate'
const celdaValor = 'mt-2 font-serif text-[21px] font-medium lining-nums leading-[26px]'

function Datos({ items }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-px border border-sand bg-sand sm:grid-cols-3">
      {items.map(([titulo, valor]) => (
        <div key={titulo} className="bg-white p-4">
          <dt className={celdaTitulo}>{titulo}</dt>
          <dd className={celdaValor}>{valor}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Último capital y peor caída de cada año: la versión en tabla de los dos gráficos. */
function porAnio({ fechas, equity, drawdown }) {
  const anios = new Map()
  fechas.forEach((f, i) => {
    const anio = f.slice(0, 4)
    anios.set(anio, { cierre: equity[i], peor: Math.min(drawdown[i], anios.get(anio)?.peor ?? 0) })
  })
  return [...anios]
}

/** Salida del motor cuantitativo para un cliente (una entrada de la API). */
export default function InformeMotor({ datos, idioma }) {
  const t = TEXTOS[idioma]
  const { restricciones, resultado } = datos
  const { regimen, metricas, series, periodo } = resultado
  const pct = (v, d) => porcentaje(v, idioma, d)
  const fecha = (f) => fechaCorta(f, idioma)

  const clases = Object.entries(resultado.pesos_por_clase)
  const enteros = aEnteros(clases.map(([, peso]) => peso))
  const asignacion = clases
    .map(([clase], i) => armarActivo(idioma, ...CLASES[clase], enteros[i]))
    .filter((a) => a.peso > 0)
    .sort((a, b) => b.peso - a.peso)

  const limitantes = restricciones.ajustes.map((a) => PREGUNTAS[idioma].find((p) => p.id === a.pregunta).corto)
  const enTendencia = regimen.activos_en_tendencia.length
  const evaluados = enTendencia + regimen.activos_fuera_de_tendencia.length
  const distancia = `${regimen.spy_vs_sma200 >= 0 ? '+' : ''}${pct(regimen.spy_vs_sma200)}`

  return (
    <div className="space-y-6">
      <div className={tarjeta}>
        <h4 className={encabezado}>{t.restricciones}</h4>
        <Datos
          items={[
            [t.volObjetivo, pct(restricciones.vol_target, 0)],
            [t.maxEquity, pct(restricciones.max_equity, 0)],
            [t.maxActivo, pct(restricciones.max_single_asset, 0)],
          ]}
        />
        <p className="mt-3 text-[13px] leading-5 text-slate">
          {limitantes.length ? t.topes(limitantes.join(', ')) : t.sinTopes}
        </p>
      </div>

      <div className="rounded-[4px] bg-night p-6 text-white md:px-10 md:py-8">
        <h4 className="text-[12.3px] font-bold uppercase tracking-[0.08em] text-gold">{t.regimen}</h4>
        <p className="title-serif mt-2 text-[28px]">{t.regimenes[regimen.regimen]}</p>
        <ul className="mt-2 space-y-1 text-[14.5px] leading-[22px] text-white/70">
          <li>{t.tendencia(distancia)}</li>
          <li>{t.amplitud(enTendencia, evaluados)}</li>
          <li>{t.volatilidad(pct(regimen.spy_vol_63d), t.niveles[regimen.nivel_volatilidad])}</li>
        </ul>
      </div>

      <div className={tarjeta}>
        <h4 className={encabezado}>{t.division}</h4>
        <p className="mt-1 mb-4 text-[13px] text-slate">{t.alCierre(fecha(resultado.fecha_pesos))}</p>
        <Asignacion asignacion={asignacion} />
        <table className="mt-5 w-full border-collapse text-[14px]">
          <thead>
            <tr className="border-b border-sand text-left text-[12px] uppercase tracking-[0.06em] text-slate">
              <th scope="col" className="py-2 font-normal">{t.instrumento}</th>
              <th scope="col" className="py-2 font-normal">{t.clase}</th>
              <th scope="col" className="py-2 text-right font-normal">{t.peso}</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(ETFS).map(([etf, clase]) => (
              <tr key={etf} className={`border-b border-sand last:border-b-0 ${resultado.pesos_hoy[etf] ? '' : 'text-slate/60'}`}>
                <th scope="row" className="py-2 text-left font-bold">{etf}</th>
                <td className="py-2">{armarActivo(idioma, ...CLASES[clase]).nombre}</td>
                <td className="py-2 text-right tabular-nums">{pct(resultado.pesos_hoy[etf])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={tarjeta}>
        <h4 className={encabezado}>{t.backtest}</h4>
        <p className="mt-1 text-[13px] text-slate">{t.periodo(fecha(periodo.inicio), fecha(periodo.fin))}</p>
        <Datos
          items={[
            [t.cagr, pct(metricas.cagr)],
            [t.vol, pct(metricas.volatilidad)],
            [t.sharpe, numero(metricas.sharpe, idioma)],
            [t.maxDD, pct(metricas.max_drawdown)],
            [t.calmar, numero(metricas.calmar, idioma)],
            [t.turnover, pct(metricas.turnover_anual, 0)],
          ]}
        />
        <div className="mt-6 space-y-6">
          <GraficoSerie
            titulo={t.equity}
            fechas={series.fechas}
            valores={series.equity}
            color="#9c8326"
            formatoValor={(v) => numero(v, idioma, 1)}
            formatoEje={(v) => numero(v, idioma, 0)}
            formatoFecha={fecha}
          />
          <GraficoSerie
            titulo={t.drawdown}
            fechas={series.fechas}
            valores={series.drawdown}
            color="#a8452f"
            formatoValor={(v) => pct(v)}
            formatoEje={(v) => pct(v, 0)}
            formatoFecha={fecha}
            conArea
          />
        </div>
        <details className="mt-4 text-[13px]">
          <summary className="cursor-pointer font-bold hover:text-gold">{t.tabla}</summary>
          <table className="mt-3 w-full border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-sand text-left text-[12px] uppercase tracking-[0.06em] text-slate">
                <th scope="col" className="py-1.5 font-normal">{t.anio}</th>
                <th scope="col" className="py-1.5 text-right font-normal">{t.cierre}</th>
                <th scope="col" className="py-1.5 text-right font-normal">{t.peorCaida}</th>
              </tr>
            </thead>
            <tbody>
              {porAnio(series).map(([anio, { cierre, peor }]) => (
                <tr key={anio} className="border-b border-sand last:border-b-0">
                  <th scope="row" className="py-1.5 text-left font-normal">{anio}</th>
                  <td className="py-1.5 text-right">{numero(cierre, idioma, 1)}</td>
                  <td className="py-1.5 text-right">{pct(peor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <p className="mt-4 text-[12.5px] leading-5 text-slate">{t.nota}</p>
      </div>
    </div>
  )
}
