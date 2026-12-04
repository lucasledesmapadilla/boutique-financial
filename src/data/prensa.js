// Medios, notas y citas inventados para la demo.
const nota = (medio, fecha, titulo, texto, resumen) => ({ medio, fecha, titulo, texto, resumen })

export const NOTAS = [
  nota(
    'Diario Ejemplo',
    '27 de noviembre de 2026',
    'Cómo armar una cartera preparada para distintos escenarios',
    'Valentina Ríos, directora de inversiones de Boutique Financial Advisory, explicó que diversificar no es acumular posiciones, sino combinar activos que respondan de manera diferente ante un mismo evento.',
    'La nota propone partir del objetivo y el plazo de cada inversor, definir la proporción de cada clase de activo y revisarla con una frecuencia fijada de antemano.',
  ),
  nota(
    'Revista Capital Demo',
    '12 de noviembre de 2026',
    'Liquidez: cuánto conviene tener disponible antes de invertir',
    'Santiago Herrera, asesor patrimonial senior de Boutique Financial Advisory, sostuvo que una reserva para imprevistos evita tener que vender inversiones de largo plazo en el peor momento.',
    'Se recomienda estimar los gastos fijos, separar esa reserva del capital de inversión y ajustarla según la estabilidad de los ingresos.',
  ),
  nota(
    'Portal Inversor Modelo',
    '29 de octubre de 2026',
    'Volatilidad de mercado: la importancia de tener un plan escrito',
    'Camila Duarte, analista de Research de Boutique Financial Advisory, señaló que las decisiones tomadas en medio de una caída suelen alejarse de la estrategia original.',
    'El artículo sugiere acordar por anticipado qué hacer ante una baja: cuándo mantener, cuándo rebalancear y qué señales justifican revisar el perfil.',
  ),
  nota(
    'Gaceta Financiera Demo',
    '8 de octubre de 2026',
    'Renta fija: qué mirar más allá del rendimiento',
    'Camila Duarte, analista de Research de Boutique Financial Advisory, advirtió que el plazo, la calidad del emisor y la liquidez pesan tanto como la tasa esperada.',
    'Un repaso por los principales riesgos de la renta fija y por la forma de escalonar vencimientos para reducir la sensibilidad a los cambios de tasa.',
  ),
  nota(
    'Boletín Mercados Ejemplo',
    '17 de septiembre de 2026',
    'Planificación patrimonial: una conversación que las familias postergan',
    'Santiago Herrera, asesor patrimonial senior de Boutique Financial Advisory, afirmó que ordenar objetivos y responsabilidades a tiempo facilita cada decisión posterior.',
    'La nota recorre los primeros pasos de un plan familiar: inventario de activos, horizontes de cada meta y reglas claras para tomar decisiones en conjunto.',
  ),
  nota(
    'Radio Economía Demo',
    '25 de agosto de 2026',
    'Perfil de inversor: por qué conviene revisarlo cada año',
    'Valentina Ríos, directora de inversiones de Boutique Financial Advisory, comentó que los cambios de ingresos, de plazos o de objetivos pueden modificar la estrategia adecuada.',
    'Entre los momentos para volver a perfilarse se mencionan un cambio laboral, la llegada de un hijo, una compra importante o la cercanía del retiro.',
  ),
]
