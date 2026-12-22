/**
 * Operaciones con canciones en la Web API de Spotify: encontrar el URI de una
 * canción a partir de su texto, «Tus me gusta», la cola y las playlists.
 *
 * Todas reciben el cliente (`{ api, apiPaged }`): el de `useSpotify` con la app
 * abierta, o el del servicio en segundo plano (bg/spotifyFondo.js).
 */
import { claveCancion, normalizarTema } from '@/lib/temas'

/** Máximo de URIs por llamada en /me/library y /me/library/contains. */
export const LOTE_BIBLIOTECA = 40
/** Máximo de canciones por llamada en /playlists/{id}/items. */
export const LOTE_PLAYLIST = 100

export function enLotes (lista, tamano) {
  const out = []
  for (let i = 0; i < lista.length; i += tamano) out.push(lista.slice(i, i + tamano))
  return out
}

export const esUriDeCancion = uri => /^spotify:track:[A-Za-z0-9]{10,40}$/.test(String(uri || ''))
export const esIdDePlaylist = id => /^[A-Za-z0-9]{10,40}$/.test(String(id || ''))

// ── Caché de URIs ───────────────────────────────────────────────────────────

const CACHE_KEY = 'skippify-uris'
const MAX_CACHE = 2000
let cacheUris = null
let guardado = null

function uris () {
  if (cacheUris) return cacheUris
  cacheUris = new Map()
  try {
    const lista = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]')
    for (const [clave, id] of Array.isArray(lista) ? lista : []) {
      if (typeof clave === 'string' && esUriDeCancion(`spotify:track:${id}`)) cacheUris.set(clave, id)
    }
  } catch { /* caché ilegible: se rehace sola */ }
  return cacheUris
}

function volcar () {
  guardado = null
  try { localStorage.setItem(CACHE_KEY, JSON.stringify([...uris()].slice(-MAX_CACHE))) } catch { /* sólo es una caché */ }
}

/** Guarda ya lo pendiente (el servicio en segundo plano puede cerrarse sin avisar). */
export function guardarUris () {
  if (guardado) { clearTimeout(guardado); volcar() }
}

export function recordarUri (tema, uri) {
  const clave = claveCancion(tema?.track, tema?.artist)
  if (!clave || !esUriDeCancion(uri)) return
  const mapa = uris()
  mapa.delete(clave)
  mapa.set(clave, uri.slice('spotify:track:'.length))
  if (!guardado) guardado = setTimeout(volcar, 1000)
}

export function uriConocido (tema) {
  const id = uris().get(claveCancion(tema?.track, tema?.artist))
  return id ? `spotify:track:${id}` : ''
}

/** Olvida la caché en memoria (pruebas). */
export function olvidarUris () {
  if (guardado) clearTimeout(guardado)
  guardado = null
  cacheUris = null
}

// ── Búsqueda ────────────────────────────────────────────────────────────────

const artistasDe = t => (t?.artists || []).map(a => a?.name).filter(Boolean)

/** Coletillas de edición que no cambian la canción: «- Remastered 2011», «(feat. X)». */
function tituloBase (titulo) {
  return normalizarTema(String(titulo || '')
    .replace(/\s*[([](?:feat|ft|with|con)\b[^)\]]*[)\]]/gi, '')
    .replace(/\s+-\s+.*(?:remaster|version|versión|edit|mono|stereo).*$/i, ''))
}

/**
 * ¿Es esta la canción buscada? El título tiene que ser el mismo (sin coletillas
 * de edición) y alguno de sus artistas, el buscado. Mejor no encontrarla que
 * meter otra en la biblioteca o en la playlist de alguien.
 */
export function esLaMisma (tema, resultado) {
  if (!resultado?.uri || !resultado?.name) return false
  const a = tituloBase(tema?.track)
  const b = tituloBase(resultado.name)
  if (!a || a !== b) return false
  const buscados = String(tema?.artist || '').split(/[,;]/).map(normalizarTema).filter(Boolean)
  if (!buscados.length) return false
  const completo = normalizarTema(tema.artist)
  return artistasDe(resultado).map(normalizarTema).some(n => n && (n === completo || buscados.includes(n)))
}

const sinComillas = s => String(s || '').replace(/["]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100)

/** URI de una canción por título y artista, o '' si Spotify no tiene esa misma. */
export async function buscarUri (spotify, tema) {
  if (esUriDeCancion(tema?.uri)) return tema.uri
  const conocido = uriConocido(tema)
  if (conocido) return conocido
  if (!claveCancion(tema?.track, tema?.artist)) return ''
  const artista = sinComillas(String(tema.artist || '').split(/[,;]/)[0])
  const titulo = sinComillas(tema.track)
  for (const q of [`track:"${titulo}" artist:"${artista}"`, `${titulo} ${artista}`]) {
    const r = await spotify.api(`/search?type=track&limit=10&q=${encodeURIComponent(q)}`)
    const items = r?.tracks?.items || []
    const exacta = items.find(t => normalizarTema(t?.name) === normalizarTema(tema.track) && esLaMisma(tema, t))
    const hallada = exacta || items.find(t => esLaMisma(tema, t))
    if (hallada && esUriDeCancion(hallada.uri)) {
      recordarUri(tema, hallada.uri)
      return hallada.uri
    }
  }
  return ''
}

/**
 * URIs de una lista de canciones, sin repetidos y en el mismo orden.
 * `seguir` permite cortar entre una búsqueda y otra (al volver la app).
 */
export async function resolverUris (spotify, temas, { seguir = () => true } = {}) {
  const out = []
  const vistos = new Set()
  const perdidas = []
  for (const tema of temas) {
    if (!seguir()) throw Object.assign(new Error('Interrumpido'), { interrumpido: true })
    const uri = await buscarUri(spotify, tema)
    if (!uri) { perdidas.push(tema); continue }
    if (vistos.has(uri)) continue
    vistos.add(uri)
    out.push(uri)
  }
  return { uris: out, perdidas }
}

/** La canción que suena ahora en la cuenta: { track, artist, uri } o null. */
export async function temaSonando (spotify) {
  const r = await spotify.api('/me/player/currently-playing')
  const t = r?.item
  if (!t || (t.type && t.type !== 'track') || !esUriDeCancion(t.uri)) return null
  const tema = { track: t.name || '', artist: artistasDe(t).join(', '), uri: t.uri }
  recordarUri(tema, t.uri)
  return tema
}

// ── «Tus me gusta» ──────────────────────────────────────────────────────────

/** Map uri → ¿guardada? */
export async function consultarGuardadas (spotify, lista) {
  const out = new Map()
  for (const lote of enLotes([...new Set(lista)], LOTE_BIBLIOTECA)) {
    const r = await spotify.api(`/me/library/contains?uris=${encodeURIComponent(lote.join(','))}`)
    lote.forEach((uri, i) => { out.set(uri, Array.isArray(r) ? r[i] === true : false) })
  }
  return out
}

/** Guarda en (o quita de) la biblioteca: canciones o playlists. */
export async function guardarEnBiblioteca (spotify, lista, guardar = true) {
  for (const lote of enLotes(lista, LOTE_BIBLIOTECA)) {
    await spotify.api(`/me/library?uris=${encodeURIComponent(lote.join(','))}`, { method: guardar ? 'PUT' : 'DELETE' })
  }
}

// ── Cola y playlists ────────────────────────────────────────────────────────

export async function ponerEnCola (spotify, uri) {
  await spotify.api(`/me/player/queue?uri=${encodeURIComponent(uri)}`, { method: 'POST' })
}

/** Pone a sonar una canción ya, desde `posicion` (ms). */
export async function reproducir (spotify, uri, posicion = 0) {
  await spotify.api('/me/player/play', { method: 'PUT', body: JSON.stringify({ uris: [uri], position_ms: Math.max(0, Math.round(posicion)) }) })
}

// Con cuerpo aunque no haga falta: sin él, la petición nativa no manda
// Content-Length y Spotify la rechaza.
export const pausar = spotify => spotify.api('/me/player/pause', { method: 'PUT', body: '{}' })
export const irA = (spotify, posicion) => spotify.api(`/me/player/seek?position_ms=${Math.max(0, Math.round(posicion))}`, { method: 'PUT', body: '{}' })

export async function crearPlaylist (spotify, { nombre, descripcion = '', publica = false }) {
  const p = await spotify.api('/me/playlists', {
    method: 'POST',
    body: JSON.stringify({ name: String(nombre).slice(0, 100), description: String(descripcion).slice(0, 300), public: publica })
  })
  if (!esIdDePlaylist(p?.id)) throw new Error('Spotify no ha devuelto la playlist creada.')
  return { id: p.id, nombre: p.name || nombre }
}

/** Deja la playlist exactamente con `lista` (vacía incluida). */
export async function reemplazarPlaylist (spotify, id, lista) {
  const [primero = [], ...resto] = enLotes(lista, LOTE_PLAYLIST)
  await spotify.api(`/playlists/${id}/items`, { method: 'PUT', body: JSON.stringify({ uris: primero }) })
  for (const lote of resto) {
    await spotify.api(`/playlists/${id}/items`, { method: 'POST', body: JSON.stringify({ uris: lote }) })
  }
}

export async function leerPlaylist (spotify, id, max = 500) {
  const items = await spotify.apiPaged(`/playlists/${id}/items?limit=100&fields=items(item(uri,type)),next`, max)
  return items.map(i => (i?.item || i?.track)?.uri).filter(esUriDeCancion)
}

/** Añade sólo lo que la playlist aún no tiene. Devuelve cuántas entraron. */
export async function anadirSinRepetir (spotify, id, lista) {
  const ya = new Set(await leerPlaylist(spotify, id, 2000))
  const nuevas = lista.filter(u => !ya.has(u))
  for (const lote of enLotes(nuevas, LOTE_PLAYLIST)) {
    await spotify.api(`/playlists/${id}/items`, { method: 'POST', body: JSON.stringify({ uris: lote }) })
  }
  return nuevas.length
}

/**
 * Una playlist que se reutiliza: `id` si sigue en la biblioteca, o una nueva.
 * Borrar una playlist en Spotify sólo la quita de la biblioteca (se podría seguir
 * escribiendo en ella sin que nadie la viera), así que se comprueba.
 */
export async function asegurarPlaylist (spotify, id, datos) {
  if (esIdDePlaylist(id)) {
    const uri = `spotify:playlist:${id}`
    if ((await consultarGuardadas(spotify, [uri])).get(uri)) return { id, nombre: datos.nombre, nueva: false }
  }
  return { ...(await crearPlaylist(spotify, datos)), nueva: true }
}

export const enlacePlaylist = id => `https://open.spotify.com/playlist/${id}`
