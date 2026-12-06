// La clave vive solo en esta pestaña: sessionStorage se borra al cerrarla.
const NOMBRE = 'bfa-clave-asesor'

// Con el almacenamiento bloqueado, la clave se pide de nuevo en cada carga.
export function leerClave() {
  try {
    return sessionStorage.getItem(NOMBRE) ?? ''
  } catch {
    return ''
  }
}

export function guardarClave(clave) {
  try {
    if (clave) sessionStorage.setItem(NOMBRE, clave)
    else sessionStorage.removeItem(NOMBRE)
  } catch {
    /* sin almacenamiento */
  }
}
