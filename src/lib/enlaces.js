/** Abre un enlace fuera de la app: en el navegador del sistema, o en otra pestaña en web. */
export async function abrirEnlace (url) {
  const NL = window.Capacitor?.Plugins?.NotifListener
  if (window.Capacitor?.isNativePlatform?.() && NL?.openExternalUrl) {
    try {
      const r = await NL.openExternalUrl({ url })
      if (r?.opened) return true
    } catch { /* se intenta abajo */ }
  }
  try {
    return !!window.open(url, '_blank', 'noopener')
  } catch {
    return false
  }
}
