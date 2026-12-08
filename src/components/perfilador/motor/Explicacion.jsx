import { TEXTOS } from './textos.js'

const resumen = 'cursor-pointer text-[14.5px] font-bold leading-6 hover:text-gold'

/** Dos bloques desplegables: cómo arma la cartera el motor y qué garantiza el backtest walk-forward. */
export default function Explicacion({ idioma }) {
  const t = TEXTOS[idioma]
  return (
    <div className="divide-y divide-sand">
      <details className="pb-4">
        <summary className={resumen}>{t.comoFunciona}</summary>
        <ol className="mt-3 space-y-2.5 text-[14px] leading-[22px]">
          {t.pasos.map(([titulo, texto], i) => (
            <li key={titulo} className="flex gap-3">
              <span aria-hidden="true" className="w-5 shrink-0 font-serif text-[16px] font-semibold text-gold lining-nums">
                {i + 1}
              </span>
              <p>
                <strong>{titulo}.</strong> {texto}
              </p>
            </li>
          ))}
        </ol>
      </details>
      <details className="pt-4">
        <summary className={resumen}>{t.queEsWalkForward}</summary>
        <div className="mt-3 space-y-2.5 text-[14px] leading-[22px]">
          {t.walkForward.map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </div>
      </details>
    </div>
  )
}
