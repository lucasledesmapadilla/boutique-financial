import { armarActivo } from '../../../data/perfilador.js'
import Asignacion from '../Asignacion.jsx'
import { tarjeta } from '../estilos.js'
import { aEnteros, fechaCorta, numero, porcentaje } from './formatos.js'
import BotonPropuesta from './BotonPropuesta.jsx'
import Explicacion from './Explicacion.jsx'
import GraficoSerie from './GraficoSerie.jsx'
import GraficoStress from './GraficoStress.jsx'
import TablaComparativa from './TablaComparativa.jsx'
import TablaStress from './TablaStress.jsx'
import { CLASES, describir, explicarTactica, pesoVisible, repartirCartera, TEXTOS } from './textos.js'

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

/** Pesos por clase (suman 1) a porciones enteras, en el orden fijo de las clases. */
const porciones = (pesos, idioma) => {
  const clases = Object.entries(pesos)
  const enteros = aEnteros(clases.map(([, peso]) => peso))
  return clases.map(([clase], i) => ({ clase, ...armarActivo(idioma, ...CLASES[clase], enteros[i]) }))
}

/** Barra segmentada con el porcentaje escrito en cada tramo que tenga lugar. */
function Barra({ porciones: partes, etiqueta }) {
  const visibles = partes.filter((a) => a.peso > 0)
  return (
    <div className="flex h-7 gap-[2px]" role="img" aria-label={`${etiqueta}: ${visibles.map((a) => `${a.nombre} ${a.peso}%`).join(', ')}`}>
      {visibles.map((a) => (
        <div key={a.clave} className="min-w-0 rounded-[4px]" style={{ flex: `${a.peso} 1 0`, background: a.color }} title={`${a.nombre} · ${a.peso}%`}>
          {a.peso >= 15 && (
            <span aria-hidden="true" className="block truncate pl-1.5 text-[12px] font-bold leading-7" style={{ color: a.tinta }}>
              {a.peso}%
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

/** Objetivo por perfil contra la cartera de hoy, con la frase que explica la diferencia. */
function EstrategicaYTactica({ resultado, explicacion, idioma, t, fecha }) {
  const objetivo = porciones(resultado.asignacion_estrategica, idioma)
  const hoy = porciones(resultado.pesos_por_clase, idioma)
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-[14px] font-bold">{t.estrategica}</p>
          <p className="mb-2 text-[12.5px] text-slate">{t.estrategicaSub}</p>
          <Barra porciones={objetivo} etiqueta={t.estrategica} />
        </div>
        <div>
          <p className="text-[14px] font-bold">{t.tactica}</p>
          <p className="mb-2 text-[12.5px] text-slate">{t.tacticaSub(fecha(resultado.fecha_pesos))}</p>
          <Barra porciones={hoy} etiqueta={t.tactica} />
        </div>
      </div>
      <table className="mt-5 w-full border-collapse text-[14px] tabular-nums">
        <thead>
          <tr className="border-b border-sand text-left text-[12px] uppercase tracking-[0.06em] text-slate">
            <th scope="col" className="py-2 pr-3 font-normal">{t.clase}</th>
            <th scope="col" className="py-2 text-right font-normal">{t.objetivo}</th>
            <th scope="col" className="py-2 pl-3 text-right font-normal">{t.hoy}</th>
          </tr>
        </thead>
        <tbody>
          {hoy.map((a, i) => (
            <tr key={a.clase} className="border-b border-sand last:border-b-0">
              <th scope="row" className="py-2 pr-3 text-left font-normal">
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-[3px]" style={{ background: a.color }} />
                  {a.nombre}
                </span>
              </th>
              <td className="py-2 text-right text-slate">{a.clase === 'liquidez' ? '—' : `${objetivo[i].peso}%`}</td>
              <td className="py-2 pl-3 text-right font-bold">{a.peso}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 border-l-2 border-gold bg-cream px-4 py-3 text-[14px] leading-[22px]">
        <p>{explicacion.frase}</p>
        <p className="mt-1 text-[13px] text-slate">{explicacion.detalles.join(' ')}</p>
      </div>
    </>
  )
}

/** Último capital y peor caída de cada año: la versión en tabla de los dos gráficos. */
function porAnio({ fechas, equity, drawdown }, bench) {
  const anios = new Map()
  fechas.forEach((f, i) => {
    const anio = f.slice(0, 4)
    const previo = anios.get(anio)
    anios.set(anio, {
      cierre: equity[i],
      peor: Math.min(drawdown[i], previo?.peor ?? 0),
      cierreBench: bench.equity[i],
      peorBench: Math.min(bench.drawdown[i], previo?.peorBench ?? 0),
    })
  })
  return [...anios]
}

/** Salida del motor cuantitativo para un cliente (una entrada de la API). */
export default function InformeMotor({ datos, idioma }) {
  const t = TEXTOS[idioma]
  const { resultado } = datos
  const { metricas, series, periodo, benchmarks, stress_tests: crisis } = resultado
  const bench = benchmarks['60_40'].series
  const textos = describir(datos, idioma)
  const cartera = repartirCartera(resultado)
  const pct = (v, d) => porcentaje(v, idioma, d)
  const fecha = (f) => fechaCorta(f, idioma)

  const explicacion = explicarTactica(resultado, idioma)
  // Resultados guardados antes de separar objetivo y táctica: solo la cartera de hoy.
  const asignacion = porciones(resultado.pesos_por_clase, idioma)
    .filter((a) => a.peso > 0)
    .sort((a, b) => b.peso - a.peso)

  return (
    <div className="space-y-6">
      <BotonPropuesta datos={datos} idioma={idioma} />

      <div className={tarjeta}>
        <h4 className={encabezado}>{t.restricciones}</h4>
        <Datos items={textos.restricciones} />
        <p className="mt-3 text-[13px] leading-5 text-slate">{textos.topes}</p>
      </div>

      <div className="rounded-[4px] bg-night p-6 text-white md:px-10 md:py-8">
        <h4 className="text-[12.3px] font-bold uppercase tracking-[0.08em] text-gold">{t.regimen}</h4>
        <p className="title-serif mt-2 text-[28px]">{textos.regimen}</p>
        <ul className="mt-2 space-y-1 text-[14.5px] leading-[22px] text-white/70">
          {textos.senales.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>

      <div className={tarjeta}>
        <h4 className={encabezado}>{t.division}</h4>
        {explicacion ? (
          <div className="mt-4">
            <EstrategicaYTactica resultado={resultado} explicacion={explicacion} idioma={idioma} t={t} fecha={fecha} />
          </div>
        ) : (
          <>
            <p className="mt-1 mb-4 text-[13px] text-slate">{t.alCierre(fecha(resultado.fecha_pesos))}</p>
            <Asignacion asignacion={asignacion} />
          </>
        )}
        <table className="mt-5 w-full border-collapse text-[14px]">
          <thead>
            <tr className="border-b border-sand text-left text-[12px] uppercase tracking-[0.06em] text-slate">
              <th scope="col" className="py-2 pr-3 font-normal">{t.instrumento}</th>
              <th scope="col" className="py-2 font-normal">{t.clase}</th>
              <th scope="col" className="py-2 text-right font-normal">{t.peso}</th>
            </tr>
          </thead>
          <tbody>
            {cartera.conPeso.map(({ etf, peso, clase }) => (
              <tr key={etf} className="border-b border-sand last:border-b-0">
                <th scope="row" className="py-2 pr-3 text-left font-bold">{etf}</th>
                <td className="py-2 pr-2">{armarActivo(idioma, ...CLASES[clase]).nombre}</td>
                <td className="py-2 text-right tabular-nums">{pesoVisible(peso, idioma)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {cartera.cantidadSinPeso > 0 && (
          <details className="mt-4 text-[13px]">
            <summary className="cursor-pointer font-bold hover:text-gold">{t.sinPosicion(cartera.cantidadSinPeso)}</summary>
            <dl className="mt-3 space-y-1.5 text-slate">
              {cartera.sinPeso.map(([clase, etfs]) => (
                <div key={clase}>
                  <dt className="inline text-[12px] uppercase tracking-[0.06em]">{t.clasesCortas[clase]}: </dt>
                  <dd className="inline">{etfs.join(' · ')}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </div>

      <div className={tarjeta}>
        <Explicacion idioma={idioma} />
      </div>

      <div className={tarjeta}>
        <h4 className={encabezado}>{t.backtest}</h4>
        <p className="mt-1 text-[13px] text-slate">{t.periodo(fecha(periodo.inicio), fecha(periodo.fin))}</p>
        <p className="mt-4 text-[14px] font-bold">{t.comparacion}</p>
        <div className="mt-2 overflow-x-auto">
          <TablaComparativa metricas={metricas} benchmarks={benchmarks} idioma={idioma} />
        </div>
        <p className="mt-3 text-[13px] leading-5 text-slate">
          {t.volNota(pct(metricas.volatilidad), pct(datos.restricciones.vol_target, 0))}{' '}
          {t.otras(numero(metricas.calmar, idioma), pct(metricas.turnover_anual, 0), pct(metricas.turnover_anual / 2, 0))}
        </p>
        <div className="mt-6 space-y-6">
          <GraficoSerie
            titulo={t.equity}
            fechas={series.fechas}
            valores={series.equity}
            nombre={t.estrategia}
            comparacion={{ nombre: t.bench, valores: bench.equity }}
            color="#9c8326"
            formatoValor={(v) => numero(v, idioma, 1)}
            formatoEje={(v) => numero(v, idioma, 0)}
            formatoFecha={fecha}
          />
          <GraficoSerie
            titulo={t.drawdown}
            fechas={series.fechas}
            valores={series.drawdown}
            nombre={t.estrategia}
            comparacion={{ nombre: t.bench, valores: bench.drawdown }}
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
                <th scope="col" className="py-1.5 pl-2 text-right font-normal">{t.cierre} {t.bench}</th>
                <th scope="col" className="py-1.5 pl-2 text-right font-normal">{t.peorCaida} {t.bench}</th>
              </tr>
            </thead>
            <tbody>
              {porAnio(series, bench).map(([anio, { cierre, peor, cierreBench, peorBench }]) => (
                <tr key={anio} className="border-b border-sand last:border-b-0">
                  <th scope="row" className="py-1.5 text-left font-normal">{anio}</th>
                  <td className="py-1.5 text-right">{numero(cierre, idioma, 1)}</td>
                  <td className="py-1.5 text-right">{pct(peor)}</td>
                  <td className="py-1.5 pl-2 text-right text-slate">{numero(cierreBench, idioma, 1)}</td>
                  <td className="py-1.5 pl-2 text-right text-slate">{pct(peorBench)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <p className="mt-4 text-[12.5px] leading-5 text-slate">
          {t.nota} {t.notaSeries}
        </p>
      </div>

      {crisis.length > 0 && (
        <div className={tarjeta}>
          <h4 className={encabezado}>{t.stress}</h4>
          <div className="mt-4">
            <GraficoStress episodios={crisis} idioma={idioma} />
          </div>
          <p className="mt-4 text-[12.5px] leading-5 text-slate">{t.stressNota}</p>
          <details className="mt-3 text-[13px]">
            <summary className="cursor-pointer font-bold hover:text-gold">{t.verCaidas}</summary>
            <div className="mt-3 overflow-x-auto">
              <TablaStress episodios={crisis} idioma={idioma} />
            </div>
          </details>
        </div>
      )}
    </div>
  )
}
