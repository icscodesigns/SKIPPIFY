/**
 * Client ID de una aplicación de Spotify: 32 caracteres hexadecimales.
 *
 * Al copiarlo desde el móvil es fácil traerse espacios, la etiqueta («Client ID
 * 3f2…») o la dirección entera de la página de la aplicación, que también lo
 * lleva. Se rescata de cualquiera de esos textos.
 */
export function extraerClientId (texto) {
  const t = String(texto || '').trim()
  const m = /(?:^|[^0-9a-f])([0-9a-f]{32})(?![0-9a-f])/i.exec(t)
  return m ? m[1].toLowerCase() : ''
}

/** Qué le pasa a lo escrito, para decirlo mientras se escribe. '' si está bien o vacío. */
export function problemaClientId (texto) {
  const t = String(texto || '').trim()
  if (!t || extraerClientId(t)) return ''
  if (/^skippify:|^https?:/i.test(t)) return 'Eso es una dirección. El Client ID son 32 letras y números seguidos.'
  const junto = t.replace(/\s+/g, '')
  if (/[^0-9a-f]/i.test(junto)) return 'El Client ID sólo lleva números y letras de la «a» a la «f». Vuelve a copiarlo entero.'
  if (junto.length < 32) return `Faltan caracteres: lleva ${junto.length} de 32. Vuelve a copiarlo entero.`
  if (junto.length > 32) return `Sobran caracteres: lleva ${junto.length} y son 32.`
  return 'Quita los espacios que hay en medio.'
}

/**
 * ¿Existe esa aplicación? Se pide un canje con un código inventado: Spotify mira
 * antes la aplicación, así que responde «invalid_client» si no la conoce y
 * «invalid_grant» si la conoce y lo malo es sólo el código.
 * true / false, o null si no se ha podido saber (sin red u otra respuesta).
 */
export async function existeAplicacion (clientId, redirectUri, pedir = fetch) {
  try {
    const r = await pedir('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId, grant_type: 'authorization_code', code: 'comprobacion', redirect_uri: redirectUri, code_verifier: 'c'.repeat(64)
      })
    })
    const d = await r.json()
    if (d?.error === 'invalid_client') return false
    if (d?.error === 'invalid_grant') return true
    return null
  } catch {
    return null
  }
}
