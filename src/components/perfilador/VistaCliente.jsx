import { useState } from 'react'
import { MARCA, enlaceWhatsApp } from '../../data/contacto.js'
import AgendarReunion from './AgendarReunion.jsx'
import Asignacion from './Asignacion.jsx'
import { tarjeta } from './estilos.js'

const TEXTOS = {
  es: {
    eyebrow: 'Tu perfil de inversor',
    titulo: (nombre, perfil) => <>Hola, {nombre}. Tu perfil es <em className="font-normal text-gold">{perfil}</em>.</>,
    asignacion: 'Asset Allocation sugerido',
    agendar: 'Agendar reunión inicial',
    whatsapp: 'Enviar resultado por WhatsApp',
    mensaje: (nombre, perfil) => `Hola, soy ${nombre}. Completé el perfilador de inversor de ${MARCA} y mi perfil calculado es ${perfil}.`,
  },
  en: {
    eyebrow: 'Your investor profile',
    titulo: (nombre, perfil) => <>Hi, {nombre}. Your profile is <em className="font-normal text-gold">{perfil}</em>.</>,
    asignacion: 'Suggested asset allocation',
    agendar: 'Book an initial meeting',
    whatsapp: 'Send result via WhatsApp',
    mensaje: (nombre, perfil) => `Hi, I'm ${nombre}. I completed the ${MARCA} investor profiler and my calculated profile is ${perfil}.`,
  },
}

export default function VistaCliente({ nombre, perfil, idioma, tituloRef }) {
  const [agendando, setAgendando] = useState(false)
  const t = TEXTOS[idioma]
  const mensaje = t.mensaje(nombre, perfil.nombre)

  return (
    <>
      <p className="eyebrow text-gold">{t.eyebrow}</p>
      <h2 ref={tituloRef} tabIndex={-1} className="title-serif mt-3 break-words text-[30px] outline-none md:text-[38px]">
        {t.titulo(nombre, perfil.nombre)}
      </h2>
      <p className="mt-4 text-[16px] leading-[25.6px] text-slate">
        {perfil.explicacion[0]}
        <br />
        {perfil.explicacion[1]}
      </p>
      <div className={`mt-8 ${tarjeta}`}>
        <h3 className="mb-5 text-[12.3px] font-bold uppercase tracking-[0.08em] text-slate">
          {t.asignacion}
        </h3>
        <Asignacion asignacion={perfil.asignacion} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => setAgendando(true)} className="btn-gold min-h-[52px] cursor-pointer px-4 text-center">
          {t.agendar}
        </button>
        <a
          href={enlaceWhatsApp(mensaje)}
          target="_blank"
          rel="noreferrer"
          className="btn-outline min-h-[52px] px-4 text-center !border-ink !text-ink hover:!border-gold hover:!bg-white"
        >
          {t.whatsapp}
        </a>
      </div>

      {agendando && <AgendarReunion nombre={nombre} idioma={idioma} onCerrar={() => setAgendando(false)} />}
    </>
  )
}
