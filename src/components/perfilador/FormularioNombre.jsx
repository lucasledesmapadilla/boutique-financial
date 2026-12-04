import { useState } from 'react'
import { useIdioma } from '../../i18n/contexto.js'

const TEXTOS = {
  es: { nombre: 'Nombre y Apellido', comenzar: 'Comenzar →' },
  en: { nombre: 'Full name', comenzar: 'Start →' },
}

export default function FormularioNombre({ valorInicial = '', onComenzar }) {
  const [nombre, setNombre] = useState(valorInicial)
  const t = TEXTOS[useIdioma().idioma]

  const enviar = (e) => {
    e.preventDefault()
    if (nombre.trim()) onComenzar(nombre.trim())
  }

  return (
    <form onSubmit={enviar}>
      <label className="block">
        <span className="block text-[12.3px] font-bold uppercase leading-[19px] tracking-[0.04em] text-slate">
          {t.nombre} <span className="text-gold">*</span>
        </span>
        <input
          name="nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          pattern=".*\S.*"
          maxLength={80}
          autoComplete="name"
          className="mt-[7px] block h-12 w-full rounded-none border border-sand bg-white px-4 text-[15.2px] text-ink outline-none focus:border-gold"
        />
      </label>
      <button type="submit" className="btn-gold mt-[23px] h-12 w-[216px] max-w-full cursor-pointer">
        {t.comenzar}
      </button>
    </form>
  )
}
