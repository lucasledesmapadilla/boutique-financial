import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FileDown } from 'lucide-react'
import Propuesta from './Propuesta.jsx'

const TEXTOS = {
  es: {
    boton: 'Descargar propuesta en PDF',
    ayuda: 'En el diálogo de impresión, elegí «Guardar como PDF».',
    archivo: 'Propuesta',
  },
  en: {
    boton: 'Download proposal as PDF',
    ayuda: 'In the print dialog, choose “Save as PDF”.',
    archivo: 'Proposal',
  },
}

/**
 * La propuesta se monta solo para imprimir, colgada de <body>: el CSS de impresión
 * (index.css) oculta el resto del sitio, incluido el diálogo del perfilador.
 */
export default function BotonPropuesta({ datos, idioma }) {
  const [imprimiendo, setImprimiendo] = useState(false)
  const t = TEXTOS[idioma]
  const nombreArchivo = `${t.archivo} - ${datos.nombre}`

  useEffect(() => {
    if (!imprimiendo) return
    const titulo = document.title
    document.title = nombreArchivo // el navegador lo propone como nombre del PDF
    const terminar = () => setImprimiendo(false)
    window.addEventListener('afterprint', terminar)
    const cuadro = requestAnimationFrame(() => window.print())
    return () => {
      cancelAnimationFrame(cuadro)
      window.removeEventListener('afterprint', terminar)
      document.title = titulo
    }
  }, [imprimiendo, nombreArchivo])

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" onClick={() => setImprimiendo(true)} className="btn-gold h-12 cursor-pointer gap-2 px-5">
        <FileDown size={16} aria-hidden="true" />
        {t.boton}
      </button>
      <p className="text-[12.5px] leading-5 text-slate">{t.ayuda}</p>
      {imprimiendo && createPortal(<Propuesta datos={datos} idioma={idioma} />, document.body)}
    </div>
  )
}
