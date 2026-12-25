/**
 * Cambios finos en una playlist: dejarla exactamente como se quiere tocando sólo
 * lo que sobra o falta, encontrar repetidas y quitarlas.
 *
 * Spotify sólo deja quitar por canción, no por posición: borrar una repetida se
 * lleva TODAS sus copias. Por eso todo pasa por `ajustarPlaylist`, que borra, mira
 * cómo ha quedado y repone las que tenían que seguir, en su sitio. No se reescribe
 * la playlist entera: las demás conservan la fecha en que se añadieron.
 *
 * `spotify` es el cliente `{ api, apiPaged }`.
 */
import { LOTE_PLAYLIST, enLotes, esUriDeCancion } from '@/lib/spotifyTemas'
import { claveCancion } from '@/lib/temas'

/** Tope de canciones de una playlist en Spotify. */
export const MAX_PLAYLIST = 10000
/** Dos grabaciones del mismo título y artista son la misma si duran casi igual. */
const TOLERANCIA_MS = 5000

const CAMBIADA = 'La playlist ha cambiado mientras tanto. Vuelve a intentarlo.'

/** Todo lo que hay en la playlist, en orden, también lo que no es una canción. */
export async function leerPlaylistEntera (spotify, id) {
  const items = await spotify.apiPaged(
    `/playlists/${id}/items?limit=100&fields=items(added_at,is_local,item(uri,name,type,duration_ms,is_local,artists(name))),next`,
    MAX_PLAYLIST
  )
  return items.map((raw) => {
    const t = raw?.item || raw?.track || {}
    const uri = t.uri || ''
    return {
      uri,
      titulo: t.name || '',
      artista: (t.artists || []).map(a => a?.name).filter(Boolean).join(', '),
      ms: Number(t.duration_ms) || 0,
      puesta: Date.parse(raw?.added_at) || 0,
      // Los episodios, los archivos locales y lo retirado no se tocan: no se podrían reponer.
      cancion: esUriDeCancion(uri) && !raw?.is_local && !t.is_local
    }
  })
}

const urisDe = async (spotify, id) => (await leerPlaylistEntera(spotify, id)).map(i => i.uri)

function contar (lista) {
  const n = new Map()
  for (const u of lista) n.set(u, (n.get(u) || 0) + 1)
  return n
}

/** Tramos que faltan en `actual` para ser `objetivo`: [{ position, uris }], en orden. */
function tramosQueFaltan (actual, objetivo) {
  const tramos = []
  let j = 0
  let anterior = -2
  for (let i = 0; i < objetivo.length; i += 1) {
    if (j < actual.length && actual[j] === objetivo[i]) { j += 1; continue }
    if (!esUriDeCancion(objetivo[i])) throw new Error(CAMBIADA)
    const ultimo = tramos[tramos.length - 1]
    if (ultimo && anterior === i - 1 && ultimo.uris.length < LOTE_PLAYLIST) ultimo.uris.push(objetivo[i])
    else tramos.push({ position: i, uris: [objetivo[i]] })
    anterior = i
  }
  // Sobra algo que no estaba previsto: alguien la está cambiando a la vez.
  if (j !== actual.length) throw new Error(CAMBIADA)
  return tramos
}

/**
 * Deja la playlist con las canciones de `objetivo`, partiendo de `actual` (lo que
 * hay ahora, recién leído). `objetivo` puede quitar y reponer, no reordenar.
 */
export async function ajustarPlaylist (spotify, id, actual, objetivo) {
  const hay = contar(actual)
  const quiero = contar(objetivo)
  const sobran = [...hay].filter(([u, n]) => n > (quiero.get(u) || 0)).map(([u]) => u)
  if (sobran.some(u => !esUriDeCancion(u))) throw new Error(CAMBIADA)

  let ahora = actual
  for (const lote of enLotes(sobran, LOTE_PLAYLIST)) {
    await spotify.api(`/playlists/${id}/items`, { method: 'DELETE', body: JSON.stringify({ items: lote.map(uri => ({ uri })) }) })
  }
  if (sobran.some(u => quiero.has(u))) ahora = await urisDe(spotify, id)
  else if (sobran.length) { const fuera = new Set(sobran); ahora = actual.filter(u => !fuera.has(u)) }

  for (const { position, uris } of tramosQueFaltan(ahora, objetivo)) {
    await spotify.api(`/playlists/${id}/items`, { method: 'POST', body: JSON.stringify({ uris, position }) })
  }
}

/**
 * Quita una copia de cada canción de `uris` (lo que añadió una macro), la última.
 * Las puestas antes de `desde` no se tocan: ya estaban, y la de la macro la ha
 * quitado otro. Devuelve cuántas ha quitado.
 */
export async function quitarAnadidas (spotify, id, uris, desde = 0) {
  const items = await leerPlaylistEntera(spotify, id)
  const actual = items.map(i => i.uri)
  const pendientes = contar(uris)
  const objetivo = []
  let n = 0
  for (let i = actual.length - 1; i >= 0; i -= 1) {
    const quedan = pendientes.get(actual[i]) || 0
    const deAntes = items[i].puesta && items[i].puesta < desde
    if (quedan && !deAntes) { pendientes.set(actual[i], quedan - 1); n += 1 } else objetivo.unshift(actual[i])
  }
  if (n) await ajustarPlaylist(spotify, id, actual, objetivo)
  return n
}

/**
 * Devuelve a su sitio lo que se quitó: `quitadas` son [uri, posición] de antes.
 * Lo que ya haya vuelto no se repite. Devuelve cuántas ha repuesto.
 */
export async function reponerQuitadas (spotify, id, quitadas) {
  const actual = await urisDe(spotify, id)
  const presentes = contar(actual)
  const faltan = [...quitadas].sort((a, b) => a[1] - b[1]).filter(([uri]) => {
    const ya = presentes.get(uri) || 0
    if (ya) presentes.set(uri, ya - 1)
    return !ya
  })
  await insertar(spotify, id, actual, faltan)
  return faltan.length
}

async function insertar (spotify, id, actual, faltan) {
  if (!faltan.length) return
  const objetivo = [...actual]
  for (const [uri, posicion] of faltan) objetivo.splice(Math.min(posicion, objetivo.length), 0, uri)
  await ajustarPlaylist(spotify, id, actual, objetivo)
}

/**
 * Deja la playlist como estaba (`antes`), sin quitar lo que se haya añadido
 * después. Sirve también si una limpieza se quedó a medias. Devuelve cuántas vuelven.
 */
export async function restaurarPlaylist (spotify, id, antes) {
  const actual = await urisDe(spotify, id)
  const faltan = perdidas(antes, actual)
  await insertar(spotify, id, actual, faltan)
  return faltan.length
}

// ── Repetidas ───────────────────────────────────────────────────────────────

/**
 * Grupos de canciones repetidas: la misma canción, o la misma grabación en otro
 * disco (mismo título y artista, y duración casi igual). De cada grupo se queda la
 * primera: [{ clave, titulo, artista, posicion, sobran: [posición…], otroDisco }]
 */
export function buscarRepetidas (items) {
  const porTitulo = new Map() // clave → grupos con distinta duración
  const porUri = new Map()
  const grupos = []
  items.forEach((t, i) => {
    if (!t.cancion) return
    let g = porUri.get(t.uri)
    if (!g) {
      const clave = claveCancion(t.titulo, t.artista)
      const hermanos = clave ? porTitulo.get(clave) || [] : []
      g = t.ms ? hermanos.find(h => Math.abs(h.ms - t.ms) <= TOLERANCIA_MS) : undefined
      if (g) g.otroDisco = true
      else {
        g = { clave: t.uri, titulo: t.titulo, artista: t.artista, ms: t.ms, posicion: i, sobran: [], otroDisco: false }
        grupos.push(g)
        if (clave && t.ms) porTitulo.set(clave, [...hermanos, g])
      }
      porUri.set(t.uri, g)
    }
    if (g.posicion !== i) g.sobran.push(i)
  })
  return grupos.filter(g => g.sobran.length)
}

/** Lo que faltaría para que `actual` vuelva a tener todo lo de `antes`: [uri, posición]. */
export function perdidas (antes, actual) {
  const quedan = contar(actual)
  const out = []
  antes.forEach((uri, i) => {
    const n = quedan.get(uri) || 0
    if (n) quedan.set(uri, n - 1)
    else if (esUriDeCancion(uri)) out.push([uri, i])
  })
  return out
}

/** La playlist que está dando la música y su canción: borrarla de ahí la pararía. */
async function sonandoEn (spotify, id) {
  try {
    const r = await spotify.api('/me/player/currently-playing')
    return r?.context?.uri === `spotify:playlist:${id}` ? r?.item?.uri || '' : ''
  } catch {
    return '' // sin reproductor que mirar no hay nada que proteger
  }
}

/**
 * Quita las copias que sobran de los grupos elegidos.
 * @param {string[]} vistas  URIs que tenía la playlist en la vista previa
 * @returns {{ quitadas: number, sonando: string }} `sonando`: título que se ha
 *   dejado para luego por estar sonando desde esa misma playlist
 */
export async function limpiarRepetidas (spotify, id, vistas, grupos) {
  const actual = await urisDe(spotify, id)
  if (actual.length !== vistas.length || actual.some((u, i) => u !== vistas[i])) {
    throw new Error('La playlist ha cambiado desde la vista previa. Vuelve a buscar.')
  }
  const viva = await sonandoEn(spotify, id)
  let sonando = ''
  const fuera = new Set()
  for (const g of grupos) {
    if (viva && g.sobran.some(i => actual[i] === viva)) { sonando = g.titulo; continue }
    for (const i of g.sobran) fuera.add(i)
  }
  if (fuera.size) await ajustarPlaylist(spotify, id, actual, actual.filter((_, i) => !fuera.has(i)))
  return { quitadas: fuera.size, sonando }
}
