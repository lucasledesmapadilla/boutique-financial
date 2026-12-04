import { useState } from 'react'
import { MARCA, enlaceWhatsApp } from '../../data/contacto.js'
import AgendarReunion from './AgendarReunion.jsx'
import Asignacion from './Asignacion.jsx'
import { tarjeta } from './estilos.js'

export default function VistaCliente({ nombre, perfil, tituloRef }) {
  const [agendando, setAgendando] = useState(false)
  const mensaje = `Hola, soy ${nombre}. Completé el perfilador de inversor de ${MARCA} y mi perfil calculado es ${perfil.nombre}.`

  return (
    <>
      <p className="eyebrow text-gold">Tu perfil de inversor</p>
      <h2 ref={tituloRef} tabIndex={-1} className="title-serif mt-3 break-words text-[30px] outline-none md:text-[38px]">
        Hola, {nombre}. Tu perfil es <em className="font-normal text-gold">{perfil.nombre}</em>.
      </h2>
      <p className="mt-4 text-[16px] leading-[25.6px] text-slate">
        {perfil.explicacion[0]}
        <br />
        {perfil.explicacion[1]}
      </p>
      <div className={`mt-8 ${tarjeta}`}>
        <h3 className="mb-5 text-[12.3px] font-bold uppercase tracking-[0.08em] text-slate">
          Asset Allocation sugerido
        </h3>
        <Asignacion asignacion={perfil.asignacion} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => setAgendando(true)} className="btn-gold min-h-[52px] cursor-pointer px-4 text-center">
          Agendar reunión inicial
        </button>
        <a
          href={enlaceWhatsApp(mensaje)}
          target="_blank"
          rel="noreferrer"
          className="btn-outline min-h-[52px] px-4 text-center !border-ink !text-ink hover:!border-gold hover:!bg-white"
        >
          Enviar resultado por WhatsApp
        </a>
      </div>

      {agendando && <AgendarReunion nombre={nombre} onCerrar={() => setAgendando(false)} />}
    </>
  )
}
