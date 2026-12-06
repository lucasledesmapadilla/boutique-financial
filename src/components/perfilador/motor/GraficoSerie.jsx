import { useEffect, useRef, useState } from 'react'

const MARGEN = { izq: 48, der: 8, arriba: 10, abajo: 22 }
const ALTO = 180

/** Marcas redondas (1, 2, 2,5 o 5 × 10ⁿ) que cubren el rango. */
function marcas(min, max, cantidad = 4) {
  const bruto = (max - min) / cantidad || 1
  const base = 10 ** Math.floor(Math.log10(bruto))
  const paso = base * [1, 2, 2.5, 5, 10].find((m) => m * base >= bruto)
  const desde = Math.floor(min / paso)
  const hasta = Math.ceil(max / paso)
  return Array.from({ length: hasta - desde + 1 }, (_, i) => (desde + i) * paso)
}

const GRIS = '#8a8f98'
const PUNTEADO = '5 4'

function Muestra({ color, punteada }) {
  return (
    <svg width="18" height="8" aria-hidden="true" className="shrink-0">
      <line x1="0" x2="18" y1="4" y2="4" stroke={color} strokeWidth={2} strokeDasharray={punteada ? PUNTEADO : undefined} />
    </svg>
  )
}

/**
 * Una serie en el tiempo y, opcionalmente, un benchmark en gris punteado sobre las mismas fechas.
 * Cursor y detalle al pasar el mouse o usar las flechas.
 */
export default function GraficoSerie({ titulo, fechas, valores, nombre, comparacion, color, formatoValor, formatoEje, formatoFecha, conArea }) {
  const contenedor = useRef(null)
  const [ancho, setAncho] = useState(0)
  const [activo, setActivo] = useState(null)

  useEffect(() => {
    const observador = new ResizeObserver(([entrada]) => setAncho(entrada.contentRect.width))
    observador.observe(contenedor.current)
    return () => observador.disconnect()
  }, [])

  const ultimo = valores.length - 1
  const todos = comparacion ? valores.concat(comparacion.valores) : valores
  const ticks = marcas(Math.min(...todos), Math.max(...todos))
  const [min, max] = [ticks[0], ticks.at(-1)]
  const anchoUtil = Math.max(ancho - MARGEN.izq - MARGEN.der, 1)
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo
  const x = (i) => MARGEN.izq + (i / Math.max(ultimo, 1)) * anchoUtil
  const y = (v) => MARGEN.arriba + ((max - v) / (max - min || 1)) * altoUtil
  const trazo = (serie) => serie.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const linea = trazo(valores)
  const resumen = (i) =>
    comparacion
      ? `${formatoFecha(fechas[i])}: ${nombre} ${formatoValor(valores[i])}, ${comparacion.nombre} ${formatoValor(comparacion.valores[i])}.`
      : `${formatoFecha(fechas[i])}: ${formatoValor(valores[i])}.`

  // Primer punto de cada año, salteando los necesarios para que las etiquetas no se pisen.
  const anios = fechas.flatMap((f, i) => (i && f.slice(0, 4) !== fechas[i - 1].slice(0, 4) ? [[i, f.slice(0, 4)]] : []))
  const salto = Math.max(1, Math.ceil(anios.length / Math.max(1, Math.floor(anchoUtil / 52))))

  const apuntar = (e) => {
    const posicion = e.clientX - e.currentTarget.getBoundingClientRect().left - MARGEN.izq
    setActivo(Math.min(ultimo, Math.max(0, Math.round((posicion / anchoUtil) * ultimo))))
  }

  const conTeclado = (e) => {
    const paso = { ArrowLeft: -4, ArrowRight: 4 }[e.key]
    if (!paso) return
    e.preventDefault()
    setActivo((i) => Math.min(ultimo, Math.max(0, (i ?? ultimo) + paso)))
  }

  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-[12px] uppercase tracking-[0.08em] text-slate">{titulo}</span>
        {comparacion && (
          <span className="flex items-center gap-4 text-[12px] text-slate">
            <span className="flex items-center gap-1.5">
              <Muestra color={color} />
              {nombre}
            </span>
            <span className="flex items-center gap-1.5">
              <Muestra color={GRIS} punteada />
              {comparacion.nombre}
            </span>
          </span>
        )}
      </figcaption>
      <div ref={contenedor} className="relative" style={{ height: ALTO }}>
        {ancho > 0 && (
          <svg
            width={ancho}
            height={ALTO}
            role="img"
            tabIndex={0}
            aria-label={`${titulo}. ${resumen(0)} ${resumen(ultimo)}`}
            onPointerMove={apuntar}
            onPointerDown={apuntar}
            onPointerLeave={() => setActivo(null)}
            onKeyDown={conTeclado}
            onBlur={() => setActivo(null)}
            className="block touch-pan-y"
          >
            {ticks.map((v) => (
              <g key={v}>
                <line x1={MARGEN.izq} x2={ancho - MARGEN.der} y1={y(v)} y2={y(v)} className="stroke-sand" />
                <text x={MARGEN.izq - 8} y={y(v) + 4} textAnchor="end" className="fill-slate text-[11px] tabular-nums">
                  {formatoEje(v)}
                </text>
              </g>
            ))}
            {anios
              .filter((_, i) => i % salto === 0)
              .map(([i, anio]) => (
                <text key={anio} x={x(i)} y={ALTO - 6} textAnchor="middle" className="fill-slate text-[11px] tabular-nums">
                  {anio}
                </text>
              ))}
            {conArea && <path d={`${linea}L${x(ultimo)},${y(max)}L${x(0)},${y(max)}Z`} fill={color} opacity={0.14} />}
            {comparacion && (
              <path d={trazo(comparacion.valores)} fill="none" stroke={GRIS} strokeWidth={1.5} strokeDasharray={PUNTEADO} strokeLinejoin="round" />
            )}
            <path d={linea} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
            {activo !== null && (
              <g>
                <line x1={x(activo)} x2={x(activo)} y1={MARGEN.arriba} y2={ALTO - MARGEN.abajo} className="stroke-slate" strokeDasharray="3 3" />
                {comparacion && (
                  <circle cx={x(activo)} cy={y(comparacion.valores[activo])} r={4} fill={GRIS} stroke="#fff" strokeWidth={2} />
                )}
                <circle cx={x(activo)} cy={y(valores[activo])} r={4.5} fill={color} stroke="#fff" strokeWidth={2} />
              </g>
            )}
          </svg>
        )}
        {activo !== null && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-0 whitespace-nowrap rounded-[2px] bg-night px-2.5 py-1.5 text-[12px] text-white shadow-lg"
            style={x(activo) > ancho / 2 ? { right: ancho - x(activo) + 8 } : { left: x(activo) + 8 }}
          >
            {comparacion ? (
              <>
                <span className="block text-white/70">{formatoFecha(fechas[activo])}</span>
                {[
                  [nombre, color, false, valores[activo]],
                  [comparacion.nombre, GRIS, true, comparacion.valores[activo]],
                ].map(([serie, trazoColor, punteada, valor]) => (
                  <span key={serie} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5">
                      <Muestra color={trazoColor} punteada={punteada} />
                      {serie}
                    </span>
                    <strong className="tabular-nums">{formatoValor(valor)}</strong>
                  </span>
                ))}
              </>
            ) : (
              <>
                {formatoFecha(fechas[activo])} · <strong>{formatoValor(valores[activo])}</strong>
              </>
            )}
          </div>
        )}
      </div>
    </figure>
  )
}
