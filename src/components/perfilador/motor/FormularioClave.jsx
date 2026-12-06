import { useState } from 'react'

const TEXTOS = {
  es: {
    ayuda: 'El listado tiene datos de todos los clientes. Ingresá la clave de asesor para verlo.',
    clave: 'Clave de asesor',
    entrar: 'Ver clientes',
    incorrecta: 'Clave incorrecta. Revisala e intentá de nuevo.',
  },
  en: {
    ayuda: 'The list holds every client’s data. Enter the advisor key to see it.',
    clave: 'Advisor key',
    entrar: 'View clients',
    incorrecta: 'Wrong key. Check it and try again.',
  },
}

export default function FormularioClave({ rechazada, onEnviar, idioma }) {
  const [valor, setValor] = useState('')
  const t = TEXTOS[idioma]

  const enviar = (e) => {
    e.preventDefault()
    if (valor.trim()) onEnviar(valor.trim())
  }

  return (
    <form onSubmit={enviar} className="mt-3 rounded-[4px] border border-sand bg-white p-5">
      <p className="text-[13px] leading-5 text-slate">{t.ayuda}</p>
      <label htmlFor="clave-asesor" className="mt-4 block text-[12px] uppercase tracking-[0.08em] text-slate">
        {t.clave}
      </label>
      <div className="mt-2 flex flex-wrap gap-3">
        <input
          id="clave-asesor"
          type="password"
          autoComplete="off"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          aria-invalid={rechazada}
          aria-describedby={rechazada ? 'clave-asesor-error' : undefined}
          className={`h-11 min-w-0 flex-1 basis-[220px] rounded-[2px] border bg-white px-3 text-[15px] ${rechazada ? 'border-[#a8452f]' : 'border-sand'}`}
        />
        <button type="submit" disabled={!valor.trim()} className="btn-gold h-11 px-6 disabled:opacity-50">
          {t.entrar}
        </button>
      </div>
      {rechazada && (
        <p id="clave-asesor-error" role="alert" className="mt-3 text-[13px] leading-5 text-[#a8452f]">
          {t.incorrecta}
        </p>
      )}
    </form>
  )
}
