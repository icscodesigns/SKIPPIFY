/**
 * Un Spotify en memoria para las pruebas, con las reglas que hacen fallar a la
 * API de verdad: 40 URIs por llamada en la biblioteca, 100 canciones por llamada
 * en las playlists, 10 resultados por búsqueda, 403 en playlists ajenas.
 *
 * Quitar una canción de una playlist se lleva todas sus copias, como allí.
 *
 *   const sp = crearSpotify({ catalogo: [['Título', 'Artista', duración?, disco?]] })
 *   sp.responder('PUT', '/me/library?uris=…', cuerpo) → { status, json }
 */
const PERMISOS = 'user-read-private playlist-read-private playlist-read-collaborative playlist-modify-private playlist-modify-public user-library-read user-library-modify user-read-recently-played user-read-currently-playing user-read-playback-state user-modify-playback-state user-top-read'

/** Id de 22 caracteres, como los de Spotify, estable para cada texto. */
export function idDe (texto) {
  let h = 0x811c9dc5
  let out = ''
  for (let i = 0; out.length < 22; i += 1) {
    for (const c of `${texto}#${i}`) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0
    out += h.toString(36)
  }
  return out.slice(0, 22)
}

export function crearSpotify ({ usuario = 'yo', nombre = 'Prueba', producto = 'premium', catalogo = [], sonando = null, clientes = null, reloj = Date.now } = {}) {
  const pista = (titulo, artista, ms = 200000, disco = '') => {
    const id = idDe(`${titulo}|${artista}${disco && `|${disco}`}`)
    return { type: 'track', id, uri: `spotify:track:${id}`, name: titulo, duration_ms: ms, artists: String(artista).split(', ').map(name => ({ name })) }
  }
  const canciones = catalogo.map(c => pista(...c))
  const s = {
    PERMISOS, canciones, pista,
    biblioteca: new Set(),
    playlists: new Map(),
    cola: [],
    registro: [],
    sonando: sonando ? pista(...sonando) : null,
    recientes: [],
    top: [],
    /** Reproductor: desde cuándo suena y por dónde iba; `desde` null, siempre en el minuto uno. */
    player: { suena: true, posicion: 60000, desde: null },
    /** URI de la playlist que está dando la música, o ''. */
    contexto: '',
    dispositivo: true,
    duracion: 200000,
    /** Lo que haría la persona en su Spotify: poner una canción a mano, o pausar. */
    poner (titulo, posicion = 0) { s.sonando = canciones.find(c => c.name === titulo); s.player = { suena: true, posicion, desde: reloj() } },
    pausar () { s.player = { suena: false, posicion: s.progreso(), desde: null } },
    progreso: () => (s.player.desde === null ? s.player.posicion : s.player.posicion + reloj() - s.player.desde),
    /** (método, ruta) → { status, json } para forzar un fallo, o null. */
    fallo: null,
    escrituras: () => s.registro.filter(r => !r.startsWith('GET')),
    titulos: id => (s.playlists.get(id)?.uris || []).map(u => canciones.find(c => c.uri === u)?.name),
    responder
  }
  const malo = (status, message, reason) => ({ status, json: { error: { status, message, reason } } })

  function responder (metodo, ruta, cuerpo) {
    const url = new URL(ruta.replace(/^https:\/\/api\.spotify\.com\/v1/, ''), 'https://x')
    const camino = url.pathname
    const q = url.searchParams
    s.registro.push(`${metodo} ${camino}`)
    const forzado = s.fallo?.(metodo, camino)
    if (forzado) return forzado
    const datos = cuerpo ? JSON.parse(cuerpo) : null

    if (camino === '/me') return { status: 200, json: { id: usuario, display_name: nombre, product: producto } }
    if (camino === '/search') {
      if (Number(q.get('limit')) > 10) return malo(400, 'Invalid limit')
      const texto = (q.get('q') || '').toLowerCase()
      const campo = n => new RegExp(`${n}:"([^"]*)"`).exec(texto)?.[1]
      const t = campo('track')
      const items = canciones.filter(c => t !== undefined
        ? c.name.toLowerCase().includes(t) && c.artists.some(a => a.name.toLowerCase().includes(campo('artist') || ''))
        : texto.includes(c.name.toLowerCase()))
      return { status: 200, json: { tracks: { items: items.slice(0, 10) } } }
    }
    if (camino === '/me/library/contains' || camino === '/me/library') {
      const uris = (q.get('uris') || '').split(',').filter(Boolean)
      if (!uris.length || uris.length > 40) return malo(400, 'Too many ids requested')
      if (uris.some(u => !/^spotify:(track|playlist):[A-Za-z0-9]{22}$/.test(u))) return malo(400, 'Invalid uri')
      if (camino.endsWith('contains')) return { status: 200, json: uris.map(u => s.biblioteca.has(u)) }
      for (const u of uris) metodo === 'PUT' ? s.biblioteca.add(u) : s.biblioteca.delete(u)
      return { status: 200, json: null }
    }
    if (camino === '/me/tracks') {
      return { status: 200, json: { items: canciones.filter(c => s.biblioteca.has(c.uri)).map(track => ({ track, added_at: '2026-01-01T00:00:00Z' })), next: null } }
    }
    if (camino === '/me/top/tracks') return { status: 200, json: { items: s.top, next: null } }
    if (camino === '/me/player/currently-playing' || camino === '/me/player') {
      const p = s.progreso()
      return s.sonando
        ? { status: 200, json: { is_playing: s.player.suena && p < s.duracion, progress_ms: Math.min(p, s.duracion), item: { ...s.sonando, duration_ms: s.duracion }, context: s.contexto ? { type: 'playlist', uri: s.contexto } : null, device: { id: 'd', name: 'Móvil' } } }
        : { status: 204, json: null }
    }
    if (/^\/me\/player\/(play|pause|seek)$/.test(camino)) {
      if (metodo !== 'PUT') return malo(405, 'Method not allowed')
      if (producto !== 'premium') return malo(403, 'Player command failed: Premium required', 'PREMIUM_REQUIRED')
      if (!s.dispositivo) return malo(404, 'Player command failed: No active device found', 'NO_ACTIVE_DEVICE')
      if (camino.endsWith('play')) {
        const pista = canciones.find(c => c.uri === datos?.uris?.[0])
        if (!pista) return malo(400, 'Invalid track uri')
        s.sonando = pista
        s.player = { suena: true, posicion: datos.position_ms || 0, desde: reloj() }
      } else if (camino.endsWith('pause')) s.pausar()
      else s.player = { suena: s.player.suena, posicion: Number(q.get('position_ms')), desde: s.player.suena ? reloj() : null }
      return { status: 204, json: null }
    }
    if (camino === '/me/player/recently-played') return { status: 200, json: { items: s.recientes.map(track => ({ track, played_at: new Date().toISOString() })) } }
    if (camino === '/me/player/queue') {
      if (producto !== 'premium') return malo(403, 'Player command failed: Premium required', 'PREMIUM_REQUIRED')
      s.cola.push(canciones.find(c => c.uri === q.get('uri'))?.name)
      return { status: 204, json: null }
    }
    if (camino === '/me/playlists') {
      if (metodo === 'POST') {
        const id = idDe(`pl-${usuario}-${s.playlists.size}`)
        s.playlists.set(id, { id, name: datos.name, description: datos.description, public: datos.public, owner: { id: usuario, display_name: nombre }, collaborative: false, uris: [] })
        s.biblioteca.add(`spotify:playlist:${id}`)
        return { status: 201, json: { id, name: datos.name } }
      }
      return { status: 200, json: { items: [...s.playlists.values()].map(({ uris, ...p }) => ({ ...p, items: { total: uris.length } })), next: null } }
    }
    const m = /^\/playlists\/([^/]+)(\/items)?$/.exec(camino)
    if (m) {
      const p = s.playlists.get(m[1])
      if (!p) return malo(404, 'Resource not found')
      if (!m[2]) { const { uris, ...resto } = p; return { status: 200, json: resto } }
      if (metodo === 'GET') {
        const desde = Number(q.get('offset') || 0)
        const tope = Number(q.get('limit') || 100)
        if (tope > 100) return malo(400, 'Invalid limit')
        const items = p.uris.slice(desde, desde + tope).map(uri => ({ item: canciones.find(c => c.uri === uri) || { uri, type: 'track' }, added_at: p.puestas?.get(uri) || '2026-01-01T00:00:00Z' }))
        const next = desde + tope < p.uris.length ? `https://api.spotify.com/v1/playlists/${p.id}/items?offset=${desde + tope}&limit=${tope}` : null
        return { status: 200, json: { items, next, total: p.uris.length } }
      }
      if (p.owner.id !== usuario) return malo(403, 'Forbidden')
      if (metodo === 'DELETE') {
        if (!Array.isArray(datos?.items) || !datos.items.length || datos.items.length > 100) return malo(400, 'Too many ids requested')
        const fuera = new Set(datos.items.map(i => i.uri))
        p.uris = p.uris.filter(u => !fuera.has(u))
        for (const u of fuera) p.puestas?.delete(u)
        return { status: 200, json: { snapshot_id: 'x' } }
      }
      if (!Array.isArray(datos?.uris) || datos.uris.length > 100) return malo(400, 'Too many ids requested')
      const sitio = datos.position ?? p.uris.length
      if (sitio > p.uris.length) return malo(400, 'Index out of bounds.')
      p.puestas ||= new Map()
      for (const u of datos.uris) p.puestas.set(u, new Date().toISOString())
      p.uris = metodo === 'PUT' ? [...datos.uris] : [...p.uris.slice(0, sitio), ...datos.uris, ...p.uris.slice(sitio)]
      return { status: 200, json: { snapshot_id: 'x' } }
    }
    return malo(404, `Sin simular: ${metodo} ${camino}`)
  }

  /** Servidor de sesiones (accounts.spotify.com/api/token). */
  s.canjear = (params) => {
    const p = new URLSearchParams(params)
    if (clientes && !clientes.includes(p.get('client_id'))) return { status: 400, json: { error: 'invalid_client', error_description: 'Invalid client' } }
    if (p.get('grant_type') === 'authorization_code' && p.get('code') !== 'codigo-bueno') return { status: 400, json: { error: 'invalid_grant', error_description: 'Invalid authorization code' } }
    return { status: 200, json: { access_token: 'token', refresh_token: 'refresco', expires_in: 3600, scope: PERMISOS } }
  }

  /** Cliente directo, con la misma forma que `useSpotify`. */
  s.cliente = {
    connected: { value: true },
    async api (path, options = {}) {
      const r = responder((options.method || 'GET').toUpperCase(), path, options.body)
      if (r.status >= 300) throw Object.assign(new Error(r.json?.error?.message || 'error'), { status: r.status, reason: r.json?.error?.reason, path, method: options.method || 'GET' })
      return r.json
    },
    async apiPaged (path, max = 200) {
      const items = []
      let next = path
      while (next && items.length < max) { const p = await s.cliente.api(next); items.push(...p.items); next = p.next }
      return items.slice(0, max)
    }
  }
  /** `fetch` que contesta como Spotify. */
  s.fetch = async (url, options = {}) => {
    const u = String(url)
    const r = u.startsWith('https://accounts.spotify.com/api/token') ? s.canjear(options.body) : responder((options.method || 'GET').toUpperCase(), u, options.body)
    return new Response(r.json === null || r.status === 204 ? null : JSON.stringify(r.json), { status: r.status })
  }
  return s
}
