// Datos y textos compartidos por el informe en pantalla y la propuesta imprimible.
import { PREGUNTAS } from '../../../data/perfilador.js'
import { aEnteros, porcentaje } from './formatos.js'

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
    volObjetivo: 'Volatilidad máxima (techo)',
    maxEquity: 'Tope de renta variable',
    maxActivo: 'Máx. por activo de riesgo',
    topes: (lista) => `Topes más estrictos que el perfil por: ${lista}.`,
    sinTopes: 'Rigen los límites del perfil, sin topes adicionales.',
    regimen: 'Régimen de mercado actual',
    regimenes: { 'Risk-On': 'Risk-On', 'Risk-Off': 'Risk-Off', Transición: 'Transición' },
    tendencia: (d) => `SPY ${d} respecto de su media de 200 ruedas.`,
    tendenciaSpy: (d, e) => `SPY ${d} respecto de su media de 200 ruedas; en el filtro de tendencia está al ${e}.`,
    amplitud: (n, total) => `${n} de ${total} activos de riesgo en tendencia alcista.`,
    filtroHoy: (a, b, c, total) =>
      `Filtro de tendencia: de los ${total} activos de riesgo, ${a} ${a === 1 ? 'está' : 'están'} al 100%, ${b} al 50% y ${c} al 0% de su parte.`,
    enCartera: (n, senal) =>
      senal === 0
        ? 'Ningún activo tiene señal: la cartera está en SHY.'
        : `En tu cartera ${n === 1 ? 'hay 1 ETF' : `hay ${n} ETFs`} de riesgo, ${n === senal ? (senal === 1 ? 'el único con señal' : `los ${senal} con señal`) : `de los ${senal} con señal`}, más SHY.`,
    fueraPorPiso: (lista, n) =>
      `${lista} ${n === 1 ? 'tiene' : 'tienen'} señal pero ${n === 1 ? 'queda' : 'quedan'} afuera por el piso mínimo operativo de 2%: su parte no llega a ese peso y va a SHY.`,
    y: 'y',
    volatilidad: (v, nivel) => `Volatilidad del SPY (63 ruedas): ${v}, nivel ${nivel}.`,
    niveles: { alta: 'alto', normal: 'normal', baja: 'bajo' },
    division: 'División de activos',
    estrategica: 'Asignación estratégica',
    estrategicaSub: 'Objetivo por tu perfil, antes del filtro de tendencia',
    tactica: 'Asignación táctica actual',
    tacticaSub: (f) => `Hoy, al cierre del ${f}`,
    objetivo: 'Objetivo',
    hoy: 'Hoy',
    estadosFiltro: {
      'Risk-Off': 'el filtro de tendencia está en modo defensivo (risk-off)',
      Transición: 'el filtro de tendencia está en transición y recorta los ETFs que perdieron su tendencia',
      'Risk-On': 'el filtro de tendencia recorta los ETFs de renta variable que perdieron su tendencia',
    },
    estadoVol: 'el control de volatilidad recorta el riesgo de la cartera',
    tacticaMenor: (obj, estado, hoy, shy) =>
      `Por tu perfil el objetivo en renta variable sería ${obj}, pero hoy ${estado}, por lo que la exposición táctica actual es ${hoy} y lo que no se invierte (${shy} de la cartera) se resguarda en SHY.`,
    tacticaIgual: (obj, shy) =>
      `Hoy la exposición táctica a renta variable coincide con el objetivo de tu perfil (${obj}). Lo que no se invierte (${shy} de la cartera) se resguarda en SHY.`,
    escalones: (a, b, c) => `Filtro escalonado sobre los ETFs de renta variable: ${a} al 100%, ${b} al 50% y ${c} al 0% de su parte.`,
    recorteVol: (p) => `El control de volatilidad, además, llevó el riesgo al ${p} de lo que permitía el filtro.`,
    alCierre: (f) => `Al cierre del ${f}`,
    instrumento: 'ETF',
    clase: 'Clase de activo',
    peso: 'Peso',
    sinPosicion: (n) => `Sin posición hoy (${n} ETFs al 0%)`,
    clasesCortas: { renta_variable: 'Renta variable', renta_fija: 'Renta fija', cobertura: 'Alternativos', liquidez: 'Liquidez' },
    backtest: 'Backtest walk-forward',
    periodo: (a, b) => `Del ${a} al ${b}`,
    comparacion: 'Estrategia dinámica vs. Cartera 60/40 vs. SPY',
    metrica: 'Métrica',
    estrategiaDinamica: 'Estrategia dinámica',
    cartera6040: 'Cartera 60/40',
    mejor: 'mejor de la fila',
    volNota: (real, techo) =>
      `La volatilidad realizada de la estrategia (${real}) queda por debajo del techo del perfil (${techo}): el filtro de tendencia pasa a SHY justamente en los períodos más volátiles y el motor no usa apalancamiento.`,
    otras: (calmar, rotacion, unLado) =>
      `Estrategia: Calmar ${calmar} · rotación anual ${rotacion} (compras + ventas; ${unLado} contando un solo lado).`,
    cagr: 'Rendimiento anual (CAGR)',
    vol: 'Volatilidad anual',
    sharpe: 'Sharpe (sobre SHY)',
    sortino: 'Sortino (sobre SHY)',
    maxDD: 'Máxima caída',
    calmar: 'Calmar',
    turnover: 'Rotación anual (compras + ventas)',
    equity: 'Evolución del capital (base 100)',
    drawdown: 'Caída desde el máximo',
    tabla: 'Ver tabla por año',
    anio: 'Año',
    cierre: 'Capital al cierre',
    peorCaida: 'Peor caída',
    estrategia: 'Estrategia',
    bench: '60/40',
    stress: 'Stress test en crisis históricas',
    stressNota: 'Cada barra es el retorno acumulado de la cartera en el episodio, desde el cierre previo a su inicio hasta su último día. 60/40: 60% SPY y 40% IEF, rebalanceado cada mes.',
    stressLeyenda: 'Carteras',
    stressNotaTabla: 'Retorno acumulado y máxima caída dentro de cada episodio. 60/40: 60% SPY y 40% IEF, rebalanceado cada mes.',
    verCaidas: 'Ver la máxima caída dentro de cada episodio',
    retorno: 'Retorno',
    caidaMax: 'Máx. caída',
    episodio: 'Episodio',
    caida: 'Máxima caída: ',
    crisis: {
      crisis_2008: ['Crisis financiera 2008', 'oct 2007 – mar 2009'],
      covid_2020: ['Crash COVID-19', 'feb – mar 2020'],
      tasas_2022: ['Suba de tasas 2022', 'ene – oct 2022'],
    },
    nota: 'Simulación histórica sin datos futuros, con rebalanceo mensual, filtro de tendencia escalonado (medias de 200 y 126 ruedas, con banda de histéresis de ±2%), piso mínimo operativo de 2% por posición (lo que no llega va a SHY), banda de no-operación de 5 puntos de peso (las entradas y salidas se ejecutan siempre) y costo de 0,10% sobre lo operado. La rotación cuenta compras más ventas. Cada ETF participa recién cuando junta 200 ruedas de historia. El benchmark 60/40 opera en las mismas fechas y con el mismo costo. Las ventanas, la banda, los topes y la lista de ETFs se eligieron a posteriori. Rendimientos pasados no garantizan resultados.',
    notaSeries: 'Puntos semanales; el último año puede estar incompleto.',
    comoFunciona: '¿Cómo funciona la estrategia dinámica?',
    pasos: [
      ['Universo', '24 ETFs en dólares: 12 de renta variable (EE.UU., desarrollados, emergentes y sectores), 7 de renta fija, 4 alternativos (oro, plata, materias primas e inmuebles) y SHY, Tesoro de EE.UU. de 1 a 3 años, como liquidez. Cada ETF participa recién cuando junta 200 ruedas de historia propia.'],
      ['Rebalanceo mensual', 'La cartera se recalcula al cierre del último día hábil de cada mes y se opera en la rueda siguiente. Los cambios de menos de 5 puntos de peso no se operan (entradas y salidas sí), y cada operación paga un costo de 0,10%.'],
      ['Presupuesto por perfil', 'La renta variable recibe el máximo de tu perfil; del resto, un tercio va a alternativos (hasta 10%) y lo demás a renta fija.'],
      ['Ponderación por volatilidad', 'Dentro de cada clase, cada ETF pesa en proporción inversa a su volatilidad de los últimos 63 días: el más estable pesa más.'],
      ['Filtro de tendencia escalonado', 'Si el precio está sobre su media de 200 y sobre su media de 126 ruedas, el ETF usa el 100% de su parte; si está sobre una sola, el 50%; si no está sobre ninguna, el 0%. Cada media tiene una banda de histéresis de ±2%: la lectura cambia de lado recién cuando el precio se aleja más de 2% de la media, y mientras tanto se mantiene la del mes anterior. Así se evitan entradas y salidas por movimientos chicos alrededor de la media.'],
      ['Control de riesgo', 'Ningún ETF supera el máximo por activo, y si la volatilidad estimada de la cartera pasa el techo del perfil, se reduce todo en proporción. Nunca se apalanca.'],
      ['Piso mínimo operativo', 'Ninguna posición de riesgo queda por debajo de 2% de la cartera: si la parte de un ETF no llega a ese peso, no se compra (o se vende) y ese peso va a SHY, sin repartirse entre los demás. Así la cartera no acumula posiciones chicas que suman costo y no cambian el riesgo.'],
      ['Remanente defensivo', 'Todo lo que no se invierte va a SHY, el único refugio: no se reparte entre los demás ETFs.'],
    ],
    queEsWalkForward: '¿Qué es un backtest walk-forward sin sesgo de anticipación?',
    walkForward: [
      'Es una simulación que avanza mes a mes como si estuviéramos en cada fecha: en cada rebalanceo el motor decide la cartera usando únicamente los precios disponibles hasta esa fecha, y esa cartera recién rinde desde la rueda siguiente. Ningún dato posterior influye en una decisión anterior (sin look-ahead bias). Los tests del motor lo verifican: alteran los precios futuros y comprueban que el pasado no cambia.',
      'Sigue siendo una simulación: la lista de ETFs, las ventanas y los topes se eligieron conociendo la historia. Rendimientos pasados no garantizan resultados futuros.',
    ],
  },
  en: {
    restricciones: 'Portfolio constraints',
    volObjetivo: 'Volatility ceiling',
    maxEquity: 'Equity cap',
    maxActivo: 'Max. per risk asset',
    topes: (lista) => `Caps tighter than the profile due to: ${lista}.`,
    sinTopes: 'Profile limits apply, with no extra caps.',
    regimen: 'Current market regime',
    regimenes: { 'Risk-On': 'Risk-On', 'Risk-Off': 'Risk-Off', Transición: 'Transition' },
    tendencia: (d) => `SPY ${d} versus its 200-day average.`,
    tendenciaSpy: (d, e) => `SPY ${d} versus its 200-day average; the trend filter has it at ${e}.`,
    amplitud: (n, total) => `${n} of ${total} risk assets in an uptrend.`,
    filtroHoy: (a, b, c, total) => `Trend filter: of the ${total} risk assets, ${a} ${a === 1 ? 'is' : 'are'} at 100%, ${b} at 50% and ${c} at 0% of their share.`,
    enCartera: (n, senal) =>
      senal === 0
        ? 'No asset has a signal: the portfolio is in SHY.'
        : `Your portfolio holds ${n === 1 ? '1 risk ETF' : `${n} risk ETFs`}, ${n === senal ? (senal === 1 ? 'the only one with a signal' : `all ${senal} with a signal`) : `out of the ${senal} with a signal`}, plus SHY.`,
    fueraPorPiso: (lista, n) =>
      `${lista} ${n === 1 ? 'has' : 'have'} a signal but ${n === 1 ? 'stays' : 'stay'} out because of the 2% minimum position size: ${n === 1 ? 'its share falls' : 'their share falls'} short of that weight and goes to SHY.`,
    y: 'and',
    volatilidad: (v, nivel) => `SPY volatility (63 days): ${v}, ${nivel} level.`,
    niveles: { alta: 'high', normal: 'normal', baja: 'low' },
    division: 'Asset allocation',
    estrategica: 'Strategic allocation',
    estrategicaSub: 'Target for your profile, before the trend filter',
    tactica: 'Current tactical allocation',
    tacticaSub: (f) => `Today, as of the ${f} close`,
    objetivo: 'Target',
    hoy: 'Today',
    estadosFiltro: {
      'Risk-Off': 'the trend filter is in defensive mode (risk-off)',
      Transición: 'the trend filter is in transition and cuts the ETFs that lost their trend',
      'Risk-On': 'the trend filter cuts the equity ETFs that lost their trend',
    },
    estadoVol: 'the volatility control is scaling down portfolio risk',
    tacticaMenor: (obj, estado, hoy, shy) =>
      `For your profile the equity target would be ${obj}, but today ${estado}, so the current tactical exposure is ${hoy} and whatever is not invested (${shy} of the portfolio) is held in SHY.`,
    tacticaIgual: (obj, shy) =>
      `Today the tactical equity exposure matches your profile's target (${obj}). Whatever is not invested (${shy} of the portfolio) is held in SHY.`,
    escalones: (a, b, c) => `Stepped filter on the equity ETFs: ${a} at 100%, ${b} at 50% and ${c} at 0% of their share.`,
    recorteVol: (p) => `The volatility control also brought risk down to ${p} of what the filter allowed.`,
    alCierre: (f) => `As of the ${f} close`,
    instrumento: 'ETF',
    clase: 'Asset class',
    peso: 'Weight',
    sinPosicion: (n) => `No position today (${n} ETFs at 0%)`,
    clasesCortas: { renta_variable: 'Equities', renta_fija: 'Fixed income', cobertura: 'Alternatives', liquidez: 'Cash' },
    backtest: 'Walk-forward backtest',
    periodo: (a, b) => `From ${a} to ${b}`,
    comparacion: 'Dynamic strategy vs. 60/40 portfolio vs. SPY',
    metrica: 'Metric',
    estrategiaDinamica: 'Dynamic strategy',
    cartera6040: '60/40 portfolio',
    mejor: 'best in the row',
    volNota: (real, techo) =>
      `The strategy's realized volatility (${real}) stays below the profile's ceiling (${techo}): the trend filter moves to SHY precisely in the most volatile periods, and the engine uses no leverage.`,
    otras: (calmar, rotacion, unLado) =>
      `Strategy: Calmar ${calmar} · annual turnover ${rotacion} (buys + sells; ${unLado} counting one side).`,
    cagr: 'Annual return (CAGR)',
    vol: 'Annual volatility',
    sharpe: 'Sharpe (over SHY)',
    sortino: 'Sortino (over SHY)',
    maxDD: 'Max drawdown',
    calmar: 'Calmar',
    turnover: 'Annual turnover (buys + sells)',
    equity: 'Equity curve (base 100)',
    drawdown: 'Drawdown from peak',
    tabla: 'Show yearly table',
    anio: 'Year',
    cierre: 'Year-end equity',
    peorCaida: 'Worst drawdown',
    estrategia: 'Strategy',
    bench: '60/40',
    stress: 'Historical crisis stress test',
    stressNota: "Each bar is the portfolio's cumulative return over the episode, from the close before it starts to its last day. 60/40: 60% SPY and 40% IEF, rebalanced monthly.",
    stressLeyenda: 'Portfolios',
    stressNotaTabla: 'Cumulative return and maximum drawdown within each episode. 60/40: 60% SPY and 40% IEF, rebalanced monthly.',
    verCaidas: 'Show the maximum drawdown within each episode',
    retorno: 'Return',
    caidaMax: 'Max drawdown',
    episodio: 'Episode',
    caida: 'Max drawdown: ',
    crisis: {
      crisis_2008: ['2008 financial crisis', 'Oct 2007 – Mar 2009'],
      covid_2020: ['COVID-19 crash', 'Feb – Mar 2020'],
      tasas_2022: ['2022 rate hikes', 'Jan – Oct 2022'],
    },
    nota: 'Historical simulation with no future data, rebalanced monthly with a stepped trend filter (200- and 126-day averages, with a ±2% hysteresis band), a 2% minimum position size (anything smaller goes to SHY), a 5-point no-trade band (entries and exits always trade) and a 0.10% cost on traded amounts. Turnover counts buys plus sells. Each ETF takes part only after building 200 sessions of history. The 60/40 benchmark trades on the same dates at the same cost. Windows, the band, caps and the ETF list were chosen in hindsight. Past performance does not guarantee results.',
    notaSeries: 'Weekly points; the last year may be partial.',
    comoFunciona: 'How does the dynamic strategy work?',
    pasos: [
      ['Universe', '24 US-dollar ETFs: 12 equity (US, developed, emerging and sectors), 7 fixed income, 4 alternatives (gold, silver, commodities and real estate) and SHY, 1–3 year US Treasuries, as cash. Each ETF takes part only after building 200 sessions of its own history.'],
      ['Monthly rebalancing', 'The portfolio is recalculated at the close of the last business day of each month and traded the next session. Changes under 5 weight points are not traded (entries and exits always are), and every trade pays a 0.10% cost.'],
      ['Budget by profile', 'Equities get your profile\'s maximum; of the rest, one third goes to alternatives (up to 10%) and the remainder to fixed income.'],
      ['Volatility weighting', 'Within each class, each ETF is weighted inversely to its 63-day volatility: the steadier one weighs more.'],
      ['Stepped trend filter', 'If the price is above both its 200-day and its 126-day average, the ETF uses 100% of its share; above only one, 50%; above neither, 0%. Each average has a ±2% hysteresis band: a reading only switches sides once the price moves more than 2% away from the average, and until then the previous month’s reading holds. This avoids trading in and out on small moves around the average.'],
      ['Risk control', 'No ETF exceeds the per-asset maximum, and if the portfolio\'s estimated volatility exceeds the profile\'s ceiling, everything is scaled down proportionally. It never uses leverage.'],
      ['Minimum position size', 'No risk position stays below 2% of the portfolio: if an ETF\'s share falls short of that weight, it is not bought (or it is sold) and that weight goes to SHY instead of being spread over the others. This keeps the portfolio free of small positions that add cost without changing its risk.'],
      ['Defensive remainder', 'Whatever is not invested goes to SHY, the only safe haven: it is not spread over the other ETFs.'],
    ],
    queEsWalkForward: 'What is a walk-forward backtest without look-ahead bias?',
    walkForward: [
      'It is a simulation that moves forward month by month as if we were standing on each date: at every rebalance the engine builds the portfolio using only the prices available up to that date, and that portfolio starts earning from the next session. No later data influences an earlier decision (no look-ahead bias). The engine\'s tests check this by altering future prices and confirming the past does not change.',
      'It is still a simulation: the ETF list, windows and caps were chosen knowing the history. Past performance does not guarantee future results.',
    ],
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

// Filas de la tabla de métricas de la propuesta en PDF (el Calmar sale de CAGR y máxima caída).
export const filasMetricas = (t) => [
  [t.cagr, 'cagr', 'porcentaje'],
  [t.vol, 'volatilidad', 'porcentaje'],
  [t.sharpe, 'sharpe', 'numero'],
  [t.sortino, 'sortino', 'numero'],
  [t.maxDD, 'max_drawdown', 'porcentaje'],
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
  const volatilidad = t.volatilidad(pct(regimen.spy_vol_63d), t.niveles[regimen.nivel_volatilidad])

  return {
    restricciones: [
      [t.volObjetivo, pct(restricciones.vol_target, 0)],
      [t.maxEquity, pct(restricciones.max_equity, 0)],
      [t.maxActivo, pct(restricciones.max_single_asset, 0)],
    ],
    topes: limitantes.length ? t.topes(limitantes.join(', ')) : t.sinTopes,
    regimen: t.regimenes[regimen.regimen],
    senales: regimen.filtro
      ? [t.tendenciaSpy(distancia, pct(resultado.tendencia_hoy.SPY, 0)), ...senalesDelFiltro(resultado, t), volatilidad]
      : [t.tendencia(distancia), t.amplitud(enTendencia, evaluados), volatilidad], // resultados guardados antes
  }
}

/** "A", "A y B", "A, B y C" */
const enumerar = (lista, y) => (lista.length < 2 ? lista.join('') : `${lista.slice(0, -1).join(', ')} ${y} ${lista.at(-1)}`)

/**
 * El estado del filtro D1 (cuántos activos al 100%, 50% y 0%) y cómo cuadra con la cartera: los ETFs
 * con señal son los que están en cartera más los que el piso mínimo de 2% dejó afuera.
 */
function senalesDelFiltro({ regimen, pesos_hoy: pesos, clases, fuera_por_piso_hoy: fuera = [] }, t) {
  const { completo, medio, cero } = regimen.filtro
  const enCartera = Object.keys(pesos).filter((etf) => clases[etf] !== 'liquidez' && pesos[etf] > 0).length
  const senales = [
    t.filtroHoy(completo.length, medio.length, cero.length, completo.length + medio.length + cero.length),
    t.enCartera(enCartera, completo.length + medio.length),
  ]
  if (fuera.length) senales.push(t.fueraPorPiso(enumerar(fuera, t.y), fuera.length))
  return senales
}

/**
 * Pesos por clase (suman 1) a porcentajes enteros que suman 100: {clase: entero}, en el orden de las clases.
 * Es el único redondeo por clase: lo usan la barra, la tabla, la frase explicativa y la propuesta en PDF.
 */
export function enterosPorClase(pesos) {
  const clases = Object.entries(pesos)
  const enteros = aEnteros(clases.map(([, peso]) => peso))
  return Object.fromEntries(clases.map(([clase], i) => [clase, enteros[i]]))
}

// Un color por cartera, el mismo en la tabla comparativa y en el stress test.
export const CARTERAS = ['estrategia', '60_40', 'spy']
export const COLOR_CARTERA = { estrategia: '#9c8326', '60_40': '#2563a8', spy: '#4f5661' }
export const nombresCarteras = (t) => ({ estrategia: t.estrategiaDinamica, '60_40': t.cartera6040, spy: 'SPY' })

/**
 * Por qué la renta variable de hoy difiere del objetivo del perfil: estado del filtro de tendencia,
 * escalones de los ETFs de renta variable y recorte del control de volatilidad.
 * Devuelve null con resultados guardados antes de que el motor separara las dos asignaciones.
 */
export function explicarTactica(resultado, idioma) {
  const { asignacion_estrategica: estrategica, tendencia_hoy: tendencia, pesos_por_clase: hoy, clases, regimen } = resultado
  if (!estrategica || !tendencia) return null
  const t = TEXTOS[idioma]
  const pct = (v) => porcentaje(v, idioma, 0)
  const entero = (n) => pct(n / 100)
  const escalones = Object.entries(tendencia)
    .filter(([etf, e]) => clases[etf] === 'renta_variable' && e !== null)
    .map(([, e]) => e)
  const cuantos = (e) => escalones.filter((x) => x === e).length
  // Los mismos enteros que la barra y la tabla de División de activos: nunca difieren en un punto.
  const objetivo = enterosPorClase(estrategica).renta_variable
  const { renta_variable: actual, liquidez } = enterosPorClase(hoy)
  const shy = entero(liquidez)
  const frase =
    actual >= objetivo
      ? t.tacticaIgual(entero(objetivo), shy)
      : t.tacticaMenor(entero(objetivo), cuantos(1) === escalones.length ? t.estadoVol : t.estadosFiltro[regimen.regimen], entero(actual), shy)
  const detalles = [t.escalones(cuantos(1), cuantos(0.5), cuantos(0))]
  if (resultado.recorte_volatilidad_hoy < 0.995) detalles.push(t.recorteVol(pct(resultado.recorte_volatilidad_hoy)))
  return { frase, detalles }
}
