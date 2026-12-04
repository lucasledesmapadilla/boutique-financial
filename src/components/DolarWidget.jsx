import { useEffect, useState } from 'react'
import { LOCALES, useIdioma } from '../i18n/contexto.js'

const CASAS = [
  { casa: 'blue', es: 'Blue', en: 'Blue' },
  { casa: 'oficial', es: 'Oficial', en: 'Official' },
  { casa: 'bolsa', es: 'MEP', en: 'MEP' },
  { casa: 'contadoconliqui', es: 'CCL', en: 'CCL' },
  { casa: 'mayorista', es: 'Mayorista', en: 'Wholesale' },
]

const TEXTOS = {
  es: { titulo: 'Dólar', enVivo: 'en vivo', compra: 'compra', venta: 'venta', fuente: 'Fuente' },
  en: { titulo: 'USD / ARS', enVivo: 'live', compra: 'buy', venta: 'sell', fuente: 'Source' },
}

const formato = (n, idioma) =>
  typeof n === 'number'
    ? n.toLocaleString(LOCALES[idioma], { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '—'

export default function DolarWidget() {
  const [datos, setDatos] = useState(null)
  const [indice, setIndice] = useState(1)
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma]

  useEffect(() => {
    const control = new AbortController()
    const cargar = () =>
      fetch('https://dolarapi.com/v1/dolares', { signal: control.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .then((lista) => setDatos(Object.fromEntries(lista.map((d) => [d.casa, d]))))
        .catch((e) => {
          if (e.name !== 'AbortError') setDatos(null)
        })
    cargar()
    const reloj = setInterval(cargar, 60_000)
    return () => {
      control.abort()
      clearInterval(reloj)
    }
  }, [])

  const enVivo = datos !== null

  useEffect(() => {
    if (!enVivo) return
    const reloj = setTimeout(() => setIndice((i) => (i + 1) % CASAS.length), 5000)
    return () => clearTimeout(reloj)
  }, [enVivo, indice])

  const actual = CASAS[enVivo ? indice : 1]
  const valor = datos?.[actual.casa] // sin respuesta de la API se muestra "—"

  return (
    <aside className="fixed top-[104px] right-5 z-30 hidden w-[186px] rounded-lg border border-line-dark bg-night text-white shadow-2xl xl:block">
      <div className="px-3.5 pt-[11px]">
        <div className="flex items-center justify-between border-b border-line-dark pb-[11px]">
          <span className="text-[11.5px] font-bold uppercase leading-4 tracking-[0.04em] text-gold-light">{t.titulo}</span>
          {enVivo && (
            <span className="flex items-center gap-1.5 text-[8.5px] font-semibold text-[#86cbb6]">
              <span className="size-[6px] animate-pulse rounded-full bg-current ring-4 ring-[#86cbb6]/10" />
              {t.enVivo}
            </span>
          )}
        </div>
        <p className="mt-[12px] font-serif text-[15px] italic leading-5">{actual[idioma]}</p>
        <dl className="mt-[5px] flex justify-between">
          {['compra', 'venta'].map((tipo) => (
            <div key={tipo}>
              <dt className="text-[8.5px] uppercase leading-3 tracking-[0.04em] text-white/65">{t[tipo]}</dt>
              <dd className="mt-[6px] text-[14px] font-bold leading-5 text-gold-light">{formato(valor?.[tipo], idioma)}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-center gap-[5px] pt-[12px] pb-[9px]">
          {CASAS.map((c, i) => (
            <button
              key={c.casa}
              type="button"
              aria-label={c[idioma]}
              disabled={!enVivo}
              onClick={() => setIndice(i)}
              className={`size-[5px] rounded-full ${c.casa === actual.casa ? 'bg-gold' : 'bg-white/25'}`}
            />
          ))}
        </div>
      </div>
      <p className="border-t border-line-dark px-3.5 pt-[9px] pb-[11px] text-[9.5px] leading-[14px] text-white/65">
        {t.fuente}:{' '}
        <a href="https://dolarapi.com" target="_blank" rel="noreferrer" className="font-semibold text-gold">
          DolarApi.com
        </a>
      </p>
    </aside>
  )
}
