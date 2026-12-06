// Datos y textos compartidos por el informe en pantalla y la propuesta imprimible.
import { PREGUNTAS } from '../../../data/perfilador.js'
import { porcentaje } from './formatos.js'

// Clase de activo del motor -> [clave de color, nombre] del perfilador
export const CLASES = {
  renta_variable: ['rv', 'rv'],
  renta_fija: ['rf', 'rf'],
  cobertura: ['alt', 'cobertura'],
  liquidez: ['liq', 'liq'],
}

export const TEXTOS = {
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
    sinPosicion: (n) => `Sin posición hoy (${n} ETFs al 0%)`,
    clasesCortas: { renta_variable: 'Renta variable', renta_fija: 'Renta fija', cobertura: 'Alternativos', liquidez: 'Liquidez' },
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
    estrategia: 'Estrategia',
    bench: '60/40',
    stress: 'Stress test en crisis históricas',
    stressNota: 'Retorno acumulado y, debajo, máxima caída dentro de cada episodio. 60/40: 60% SPY y 40% IEF.',
    episodio: 'Episodio',
    caida: 'Máxima caída: ',
    crisis: {
      crisis_2008: ['Crisis financiera 2008', 'oct 2007 – mar 2009'],
      covid_2020: ['Crash COVID-19', 'feb – mar 2020'],
      tasas_2022: ['Suba de tasas 2022', 'ene – oct 2022'],
    },
    nota: 'Simulación histórica sin datos futuros, con rebalanceo mensual, banda de no-operación de 5 puntos de peso (las entradas y salidas se ejecutan siempre) y costo de 0,10% sobre lo operado. Cada ETF participa recién cuando junta 200 ruedas de historia. El benchmark 60/40 opera en las mismas fechas y con el mismo costo. Las ventanas, la banda, los topes y la lista de ETFs se eligieron a posteriori. Rendimientos pasados no garantizan resultados.',
    notaSeries: 'Puntos semanales; el último año puede estar incompleto.',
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
    sinPosicion: (n) => `No position today (${n} ETFs at 0%)`,
    clasesCortas: { renta_variable: 'Equities', renta_fija: 'Fixed income', cobertura: 'Alternatives', liquidez: 'Cash' },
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
    estrategia: 'Strategy',
    bench: '60/40',
    stress: 'Historical crisis stress test',
    stressNota: 'Cumulative return and, below it, maximum drawdown within each episode. 60/40: 60% SPY and 40% IEF.',
    episodio: 'Episode',
    caida: 'Max drawdown: ',
    crisis: {
      crisis_2008: ['2008 financial crisis', 'Oct 2007 – Mar 2009'],
      covid_2020: ['COVID-19 crash', 'Feb – Mar 2020'],
      tasas_2022: ['2022 rate hikes', 'Jan – Oct 2022'],
    },
    nota: 'Historical simulation with no future data, rebalanced monthly with a 5-point no-trade band (entries and exits always trade) and a 0.10% cost on traded amounts. Each ETF takes part only after building 200 sessions of history. The 60/40 benchmark trades on the same dates at the same cost. Windows, the band, caps and the ETF list were chosen in hindsight. Past performance does not guarantee results.',
    notaSeries: 'Weekly points; the last year may be partial.',
  },
}

/**
 * La cartera de hoy partida en dos: los ETFs con peso, de mayor a menor, y los que quedaron
 * en cero, agrupados por clase de activo.
 */
export function repartirCartera({ pesos_hoy, clases }) {
  const conPeso = Object.entries(pesos_hoy)
    .filter(([, peso]) => peso > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([etf, peso]) => ({ etf, peso, clase: clases[etf] }))
  const sinPeso = Object.keys(CLASES)
    .map((clase) => [clase, Object.keys(pesos_hoy).filter((etf) => clases[etf] === clase && !(pesos_hoy[etf] > 0))])
    .filter(([, etfs]) => etfs.length > 0)
  return { conPeso, sinPeso, cantidadSinPeso: sinPeso.reduce((n, [, etfs]) => n + etfs.length, 0) }
}

/** Una posición ínfima no se muestra como 0%. */
export const pesoVisible = (peso, idioma) =>
  peso < 0.0005 ? `< ${porcentaje(0.001, idioma)}` : porcentaje(peso, idioma)

export const filasMetricas = (t) => [
  [t.cagr, 'cagr', 'porcentaje'],
  [t.vol, 'volatilidad', 'porcentaje'],
  [t.sharpe, 'sharpe', 'numero'],
  [t.maxDD, 'max_drawdown', 'porcentaje'],
  [t.calmar, 'calmar', 'numero'],
  [t.turnover, 'turnover_anual', 'entero'],
]

/** Las frases que explican restricciones y régimen, ya armadas en el idioma pedido. */
export function describir({ restricciones, resultado }, idioma) {
  const t = TEXTOS[idioma]
  const { regimen } = resultado
  const pct = (v, d) => porcentaje(v, idioma, d)
  const limitantes = restricciones.ajustes.map((a) => PREGUNTAS[idioma].find((p) => p.id === a.pregunta).corto)
  const enTendencia = regimen.activos_en_tendencia.length
  const evaluados = enTendencia + regimen.activos_fuera_de_tendencia.length
  const distancia = `${regimen.spy_vs_sma200 >= 0 ? '+' : ''}${pct(regimen.spy_vs_sma200)}`

  return {
    restricciones: [
      [t.volObjetivo, pct(restricciones.vol_target, 0)],
      [t.maxEquity, pct(restricciones.max_equity, 0)],
      [t.maxActivo, pct(restricciones.max_single_asset, 0)],
    ],
    topes: limitantes.length ? t.topes(limitantes.join(', ')) : t.sinTopes,
    regimen: t.regimenes[regimen.regimen],
    senales: [
      t.tendencia(distancia),
      t.amplitud(enTendencia, evaluados),
      t.volatilidad(pct(regimen.spy_vol_63d), t.niveles[regimen.nivel_volatilidad]),
    ],
  }
}
