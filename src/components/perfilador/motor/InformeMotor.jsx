import { armarActivo } from '../../../data/perfilador.js'
import Asignacion from '../Asignacion.jsx'
import { tarjeta } from '../estilos.js'
import { aEnteros, fechaCorta, numero, porcentaje } from './formatos.js'
import BotonPropuesta from './BotonPropuesta.jsx'
import GraficoSerie from './GraficoSerie.jsx'
import TablaStress from './TablaStress.jsx'
import { CLASES, describir, pesoVisible, repartirCartera, TEXTOS } from './textos.js'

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

  const clases = Object.entries(resultado.pesos_por_clase)
  const enteros = aEnteros(clases.map(([, peso]) => peso))
  const asignacion = clases
    .map(([clase], i) => armarActivo(idioma, ...CLASES[clase], enteros[i]))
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
        <p className="mt-1 mb-4 text-[13px] text-slate">{t.alCierre(fecha(resultado.fecha_pesos))}</p>
        <Asignacion asignacion={asignacion} />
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
          <div className="mt-3 overflow-x-auto">
            <TablaStress episodios={crisis} idioma={idioma} />
          </div>
          <p className="mt-3 text-[12.5px] leading-5 text-slate">{t.stressNota}</p>
        </div>
      )}
    </div>
  )
}
