// Medios, notas y citas inventados para la demo. Cada idioma: [título, texto, resumen].
const nota = (medio, fecha, es, en) => ({ medio, fecha, es, en })

export const NOTAS = [
  nota(
    'Diario Ejemplo',
    '2026-11-27',
    [
      'Cómo armar una cartera preparada para distintos escenarios',
      'Valentina Ríos, directora de inversiones de Boutique Financial Advisory, explicó que diversificar no es acumular posiciones, sino combinar activos que respondan de manera diferente ante un mismo evento.',
      'La nota propone partir del objetivo y el plazo de cada inversor, definir la proporción de cada clase de activo y revisarla con una frecuencia fijada de antemano.',
    ],
    [
      'How to build a portfolio ready for different scenarios',
      'Valentina Ríos, Chief Investment Officer at Boutique Financial Advisory, explained that diversifying is not about piling up positions, but about combining assets that respond differently to the same event.',
      'The article suggests starting from each investor’s goal and time frame, setting the weight of each asset class and reviewing it at a frequency agreed in advance.',
    ],
  ),
  nota(
    'Revista Capital Demo',
    '2026-11-12',
    [
      'Liquidez: cuánto conviene tener disponible antes de invertir',
      'Santiago Herrera, asesor patrimonial senior de Boutique Financial Advisory, sostuvo que una reserva para imprevistos evita tener que vender inversiones de largo plazo en el peor momento.',
      'Se recomienda estimar los gastos fijos, separar esa reserva del capital de inversión y ajustarla según la estabilidad de los ingresos.',
    ],
    [
      'Liquidity: how much to keep available before investing',
      'Santiago Herrera, Senior Wealth Advisor at Boutique Financial Advisory, argued that an emergency reserve avoids having to sell long-term investments at the worst possible moment.',
      'It recommends estimating fixed expenses, keeping that reserve apart from investment capital and adjusting it to how stable your income is.',
    ],
  ),
  nota(
    'Portal Inversor Modelo',
    '2026-10-29',
    [
      'Volatilidad de mercado: la importancia de tener un plan escrito',
      'Camila Duarte, analista de Research de Boutique Financial Advisory, señaló que las decisiones tomadas en medio de una caída suelen alejarse de la estrategia original.',
      'El artículo sugiere acordar por anticipado qué hacer ante una baja: cuándo mantener, cuándo rebalancear y qué señales justifican revisar el perfil.',
    ],
    [
      'Market volatility: why a written plan matters',
      'Camila Duarte, Research Analyst at Boutique Financial Advisory, noted that decisions made in the middle of a downturn tend to drift away from the original strategy.',
      'The article suggests agreeing in advance on what to do in a downturn: when to hold, when to rebalance and which signals justify revisiting the profile.',
    ],
  ),
  nota(
    'Gaceta Financiera Demo',
    '2026-10-08',
    [
      'Renta fija: qué mirar más allá del rendimiento',
      'Camila Duarte, analista de Research de Boutique Financial Advisory, advirtió que el plazo, la calidad del emisor y la liquidez pesan tanto como la tasa esperada.',
      'Un repaso por los principales riesgos de la renta fija y por la forma de escalonar vencimientos para reducir la sensibilidad a los cambios de tasa.',
    ],
    [
      'Fixed income: what to look at beyond the yield',
      'Camila Duarte, Research Analyst at Boutique Financial Advisory, warned that maturity, issuer quality and liquidity matter as much as the expected rate.',
      'An overview of the main fixed-income risks and of how to ladder maturities to reduce sensitivity to rate changes.',
    ],
  ),
  nota(
    'Boletín Mercados Ejemplo',
    '2026-09-17',
    [
      'Planificación patrimonial: una conversación que las familias postergan',
      'Santiago Herrera, asesor patrimonial senior de Boutique Financial Advisory, afirmó que ordenar objetivos y responsabilidades a tiempo facilita cada decisión posterior.',
      'La nota recorre los primeros pasos de un plan familiar: inventario de activos, horizontes de cada meta y reglas claras para tomar decisiones en conjunto.',
    ],
    [
      'Wealth planning: a conversation families keep postponing',
      'Santiago Herrera, Senior Wealth Advisor at Boutique Financial Advisory, said that sorting out goals and responsibilities early makes every later decision easier.',
      'The article walks through the first steps of a family plan: an inventory of assets, the horizon of each goal and clear rules for deciding together.',
    ],
  ),
  nota(
    'Radio Economía Demo',
    '2026-08-25',
    [
      'Perfil de inversor: por qué conviene revisarlo cada año',
      'Valentina Ríos, directora de inversiones de Boutique Financial Advisory, comentó que los cambios de ingresos, de plazos o de objetivos pueden modificar la estrategia adecuada.',
      'Entre los momentos para volver a perfilarse se mencionan un cambio laboral, la llegada de un hijo, una compra importante o la cercanía del retiro.',
    ],
    [
      'Investor profile: why it pays to review it every year',
      'Valentina Ríos, Chief Investment Officer at Boutique Financial Advisory, commented that changes in income, time frames or goals can change which strategy is right.',
      'Moments to retake the profile include a job change, a new child, a major purchase or approaching retirement.',
    ],
  ),
]
