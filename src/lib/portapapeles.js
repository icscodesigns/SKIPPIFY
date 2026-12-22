/** Copia un texto. Devuelve si se ha podido (sin la API moderna se usa la clásica). */
export async function copiarTexto (texto) {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch { /* WebView antiguo o sin permiso: se prueba de la otra forma */ }
  try {
    const caja = document.createElement('textarea')
    caja.value = texto
    caja.setAttribute('readonly', '')
    caja.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(caja)
    caja.select()
    const ok = document.execCommand('copy')
    caja.remove()
    return ok
  } catch {
    return false
  }
}

/** Lo que hay copiado, o '' si el sistema no deja leerlo. */
export async function leerPortapapeles () {
  try {
    return await navigator.clipboard.readText()
  } catch {
    return ''
  }
}
