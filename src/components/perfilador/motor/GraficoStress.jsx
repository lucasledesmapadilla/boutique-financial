import { porcentaje } from './formatos.js'
import { CARTERAS, COLOR_CARTERA, nombresCarteras, TEXTOS } from './textos.js'

const ESPACIO_ETIQUETA = 0.28 // parte del rango que se suma de cada lado con valores, para que la etiqueta entre

/**
 * Barras horizontales del retorno de cada cartera en cada crisis, con una misma escala para todos
 * los episodios, el cero marcado, la leyenda arriba y el valor escrito al final de cada barra.
 */
export default function GraficoStress({ episodios, idioma }) {
  const t = TEXTOS[idioma]
  const nombres = nombresCarteras(t)
  const valores = episodios.flatMap((e) => CARTERAS.map((c) => e[c].retorno))
  const minimo = Math.min(0, ...valores)
  const maximo = Math.max(0, ...valores)
  const rango = maximo - minimo || 1
  const desde = minimo - (minimo < 0 ? rango * ESPACIO_ETIQUETA : 0)
  const hasta = maximo + (maximo > 0 ? rango * ESPACIO_ETIQUETA : 0)
  const posicion = (v) => ((v - desde) / (hasta - desde)) * 100
  const cero = posicion(0)
  const etiqueta = (v) => `${v > 0 ? '+' : ''}${porcentaje(v, idioma)}`

  return (
    <figure>
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px]">
        <span className="sr-only">{t.stressLeyenda}: </span>
        {CARTERAS.map((c) => (
          <span key={c} className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-3 w-5 rounded-[2px]" style={{ background: COLOR_CARTERA[c] }} />
            <span className={c === 'estrategia' ? 'font-bold' : ''}>{nombres[c]}</span>
          </span>
        ))}
      </figcaption>

      <div className="mt-4 space-y-5">
        {episodios.map((e) => {
          const [nombre, periodo] = t.crisis[e.id]
          return (
            <section key={e.id} aria-label={`${nombre}, ${periodo}`}>
              <p className="text-[14px] font-bold leading-5">
                {nombre} <span className="font-normal text-slate">· {periodo}</span>
              </p>
              <div className="relative mt-1.5">
                <span aria-hidden="true" className="absolute inset-y-0 w-px bg-slate/60" style={{ left: `${cero}%` }} />
                <ul className="space-y-1">
                  {CARTERAS.map((c) => {
                    const v = e[c].retorno
                    const izquierda = Math.min(posicion(v), cero)
                    const ancho = Math.abs(posicion(v) - cero)
                    return (
                      <li key={c} className="relative h-6" aria-label={`${nombres[c]}: ${etiqueta(v)}`}>
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-[3px] rounded-[2px]"
                          style={{ left: `${izquierda}%`, width: `max(${ancho}%, 2px)`, background: COLOR_CARTERA[c] }}
                        />
                        <span
                          aria-hidden="true"
                          className={`absolute top-0 whitespace-nowrap text-[12.5px] leading-6 tabular-nums ${c === 'estrategia' ? 'font-bold' : ''} ${v < 0 ? 'pr-1.5' : 'pl-1.5'}`}
                          style={v < 0 ? { right: `${100 - izquierda}%` } : { left: `${izquierda + ancho}%` }}
                        >
                          {etiqueta(v)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </section>
          )
        })}
      </div>
    </figure>
  )
}
