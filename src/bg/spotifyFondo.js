/**
 * Cliente de la API de Spotify para el servicio en segundo plano, con la misma
 * forma que el de `useSpotify` ({ connected, api, apiPaged }).
 *
 * El WebView del servicio no tiene red ni ve la sesión: las peticiones las hace el
 * código nativo (LocalHostBackground.Puente.spotify), que sólo admite las que
 * necesita renovar la playlist de un grupo (PuenteSpotify.java).
 */
const TIEMPO_MAX_MS = 60_000

export function crearSpotifyFondo (native = () => window.SkippifyLh, { esperar = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
  const pendientes = new Map()
  let siguiente = 0

  window.__lhSpotify = (id, estado, cuerpo) => {
    pendientes.get(id)?.({ estado, cuerpo })
    pendientes.delete(id)
  }

  function pedir (path, { method = 'GET', body = '' } = {}) {
    return new Promise((resolve) => {
      const id = ++siguiente
      const limite = setTimeout(() => { pendientes.delete(id); resolve({ estado: 0, cuerpo: '' }) }, TIEMPO_MAX_MS)
      pendientes.set(id, (r) => { clearTimeout(limite); resolve(r) })
      native().spotify(id, method, path, body)
    })
  }

  async function api (path, options = {}) {
    let r = await pedir(path, options)
    // Un respiro y otra vez si Spotify pide esperar; si insiste, se deja para luego.
    if (r.estado === 429) {
      await esperar(5000)
      r = await pedir(path, options)
    }
    if (r.estado < 200 || r.estado >= 300) {
      throw Object.assign(new Error(`Spotify respondió ${r.estado}`), { status: r.estado, path })
    }
    try { return r.cuerpo ? JSON.parse(r.cuerpo) : null } catch { return null }
  }

  async function apiPaged (path, max = 200) {
    const items = []
    let next = path
    while (next && items.length < max) {
      const p = await api(next)
      items.push(...(p?.items || []))
      next = p?.next || null
    }
    return items.slice(0, max)
  }

  const conectado = () => { try { return !!native()?.spotifyConectado?.() } catch { return false } }
  return { get connected () { return { value: conectado() } }, api, apiPaged }
}
