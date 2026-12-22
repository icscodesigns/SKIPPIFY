/**
 * Historial de escucha descargado de Spotify (el «ampliado», con toda la vida de
 * la cuenta, o el normal, con el último año).
 *
 * El archivo trae mucho más de lo que hace falta: direcciones IP, país,
 * dispositivo… De cada línea sólo se leen la hora, lo que sonó y cuánto; lo
 * demás no sale de la función que la interpreta. Todo ocurre en el móvil.
 *
 * Forma guardada, compacta (una década de escuchas cabe en unos pocos MB):
 *   { v, temas: [[título, artista, idDeSpotify]], seg, idx, ms, hasta, importadoEn }
 * `seg` (segundos de época del COMIENZO), `idx` (posición en `temas`) y `ms` son
 * Uint32Array paralelos, ordenados por `seg`.
 */
import { claveCancion } from '@/lib/temas'
import { esExcluida } from '@/lib/wrapped'
import { esZip, leerEntradaZip, leerIndiceZip } from '@/lib/zip'

export const VERSION = 1
/** Spotify da por escuchada una canción a los 30 segundos; por debajo es un salto. */
export const MIN_ESCUCHA_MS = 30000

const AMPLIADO = /(^|\/)(streaming_history_audio|endsong)[^/]*\.json$/i
const NORMAL = /(^|\/)streaminghistory(_music)?_?\d*\.json$/i

export function esArchivoDeHistorial (nombre) {
  const n = String(nombre || '')
  return AMPLIADO.test(n) || NORMAL.test(n)
}

/** Una línea del archivo → { fin (s), ms, titulo, artista, id, ampliada } o null. */
export function interpretarLinea (l) {
  if (!l || typeof l !== 'object') return null
  const ampliada = 'ts' in l
  const ms = Number(ampliada ? l.ms_played : l.msPlayed)
  const titulo = ampliada ? l.master_metadata_track_name : l.trackName
  const artista = ampliada ? l.master_metadata_album_artist_name : l.artistName
  // Pódcast, audiolibros y vídeos llegan sin canción.
  if (typeof titulo !== 'string' || !titulo || typeof artista !== 'string' || !artista) return null
  if (!Number.isFinite(ms) || ms < 0 || ms > 86400000) return null
  if (ampliada && l.incognito_mode === true) return null
  const fecha = ampliada ? l.ts : `${String(l.endTime || '').replace(' ', 'T')}:00Z`
  const fin = Date.parse(fecha) / 1000
  if (!Number.isFinite(fin) || fin < 1136073600) return null // antes de 2006 no había Spotify
  const m = ampliada ? /^spotify:track:([A-Za-z0-9]{10,40})$/.exec(l.spotify_track_uri || '') : null
  return { fin, ms, titulo: titulo.slice(0, 200), artista: artista.slice(0, 200), id: m ? m[1] : '', ampliada }
}

/** Junta líneas de varios archivos, sin duplicados. */
export function crearAcumulador (previo = null) {
  const temas = []
  const porClave = new Map()
  const filas = [] // [seg, idx, ms, ampliada]

  function tema (titulo, artista, id) {
    const clave = claveCancion(titulo, artista)
    if (!clave) return -1
    let i = porClave.get(clave)
    if (i === undefined) {
      i = temas.length
      temas.push([titulo, artista, id])
      porClave.set(clave, i)
    } else if (id && !temas[i][2]) {
      temas[i][2] = id
    }
    return i
  }

  if (previo) {
    const mapa = previo.temas.map(t => tema(t[0], t[1], t[2]))
    for (let i = 0; i < previo.seg.length; i += 1) filas.push([previo.seg[i], mapa[previo.idx[i]], previo.ms[i], true])
  }

  return {
    /** Devuelve cuántas líneas valían. */
    anadir (lineas) {
      if (!Array.isArray(lineas)) return 0
      let n = 0
      for (const l of lineas) {
        const f = interpretarLinea(l)
        if (!f || esExcluida({ track: f.titulo, artist: f.artista })) continue
        const i = tema(f.titulo, f.artista, f.id)
        if (i < 0) continue
        filas.push([Math.max(0, Math.round(f.fin - f.ms / 1000)), i, Math.round(f.ms), f.ampliada])
        n += 1
      }
      return n
    },
    terminar (ahora = Date.now()) {
      // El historial normal repite lo que ya cuenta el ampliado (y sólo da el
      // minuto): de él se toma lo que quede fuera del tramo del ampliado.
      let min = Infinity
      let max = -Infinity
      for (const f of filas) {
        if (!f[3]) continue
        if (f[0] < min) min = f[0]
        if (f[0] > max) max = f[0]
      }
      const buenas = filas.filter(f => f[3] || f[0] < min - 60 || f[0] > max + 60)
      buenas.sort((a, b) => a[0] - b[0] || a[1] - b[1] || b[2] - a[2])
      const unicas = buenas.filter((f, i) => !i || f[0] !== buenas[i - 1][0] || f[1] !== buenas[i - 1][1])
      if (!unicas.length) return null
      let hasta = 0
      for (const f of unicas) hasta = Math.max(hasta, f[0] + Math.round(f[2] / 1000))
      return {
        v: VERSION,
        temas,
        seg: Uint32Array.from(unicas, f => f[0]),
        idx: Uint32Array.from(unicas, f => f[1]),
        ms: Uint32Array.from(unicas, f => f[2]),
        hasta,
        importadoEn: ahora
      }
    }
  }
}

export function esImportadoValido (d) {
  return !!d && d.v === VERSION && Array.isArray(d.temas) && d.seg instanceof Uint32Array &&
    d.idx instanceof Uint32Array && d.ms instanceof Uint32Array &&
    d.seg.length > 0 && d.seg.length === d.idx.length && d.seg.length === d.ms.length
}

function leerJson (texto, nombre) {
  try { return JSON.parse(texto) } catch { throw new Error(`«${nombre}» no se puede leer: el archivo está dañado.`) }
}

/**
 * Lee los archivos elegidos (el ZIP tal como lo manda Spotify, o sus JSON sueltos).
 * `avance(hechos, total)` se llama tras cada archivo interno.
 */
export async function importarArchivos (archivos, { previo = null, avance = () => {} } = {}) {
  const tareas = []
  for (const archivo of archivos) {
    if (await esZip(archivo)) {
      for (const e of await leerIndiceZip(archivo)) {
        if (esArchivoDeHistorial(e.nombre)) tareas.push({ nombre: e.nombre, leer: () => leerEntradaZip(archivo, e) })
      }
    } else if (/\.json$/i.test(archivo.name || '')) {
      tareas.push({ nombre: archivo.name, leer: () => archivo.text() })
    }
  }
  if (!tareas.length) {
    throw new Error('Ahí no hay historial de escucha. Elige el ZIP que te envió Spotify, sin descomprimir.')
  }
  const ac = crearAcumulador(previo)
  let n = 0
  for (let i = 0; i < tareas.length; i += 1) {
    const { nombre, leer } = tareas[i]
    n += ac.anadir(leerJson(await leer(), nombre.split('/').pop()))
    avance(i + 1, tareas.length)
    // Un respiro para que la pantalla pinte el avance.
    await new Promise(resolve => setTimeout(resolve, 0))
  }
  const datos = n ? ac.terminar() : null
  if (!datos) throw new Error('El archivo no contiene ninguna canción escuchada.')
  return datos
}

// ── Recorrido conjunto ──────────────────────────────────────────────────────

function primeraDesde (seg, s) {
  let lo = 0
  let hi = seg.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (seg[mid] < s) lo = mid + 1
    else hi = mid
  }
  return lo
}

/**
 * Recorre lo importado y lo que ha registrado la app como un solo historial.
 * El archivo de Spotify ya incluye lo que sonó en este móvil hasta el día en que
 * se generó, así que de la app sólo cuenta lo posterior: nada suma dos veces.
 *
 * cb(tMs, clave, titulo, artista, ms, salto, id)
 */
export function recorrerHistorial (eventos, importado, cb, { desde = 0, hasta = Infinity } = {}) {
  const corte = importado ? importado.hasta * 1000 : -Infinity
  if (importado) {
    const { temas, seg, idx, ms } = importado
    const claves = clavesDe(importado)
    const fin = Number.isFinite(hasta) ? primeraDesde(seg, Math.ceil(hasta / 1000)) : seg.length
    for (let i = primeraDesde(seg, Math.ceil(desde / 1000)); i < fin; i += 1) {
      const t = temas[idx[i]]
      cb(seg[i] * 1000, claves[idx[i]], t[0], t[1], ms[i], ms[i] < MIN_ESCUCHA_MS, t[2])
    }
  }
  for (const e of eventos || []) {
    const t = Date.parse(e?.played_at)
    if (!Number.isFinite(t) || t <= corte || t < desde || t >= hasta || esExcluida(e)) continue
    const clave = claveCancion(e.track, e.artist)
    if (!clave) continue
    const dur = Number(e.duration_ms) || 0
    // Por debajo del 80 % la app deja ms_played a 0 y el avance en resume_anchor_ms.
    const medido = Math.max(Number(e.ms_played) || 0, Number(e.resume_anchor_ms) || 0)
    const salto = medido > 0 && dur > 0 && medido / dur < 0.25
    cb(t, clave, e.track, e.artist, medido || dur, salto, '')
  }
}

const claves = new WeakMap()
function clavesDe (importado) {
  let c = claves.get(importado)
  if (!c) {
    c = importado.temas.map(t => claveCancion(t[0], t[1]))
    claves.set(importado, c)
  }
  return c
}

/** Momento de la primera escucha conocida (ms), o null. */
export function inicioDelHistorial (eventos, importado) {
  let min = importado ? importado.seg[0] * 1000 : Infinity
  for (const e of eventos || []) {
    const t = Date.parse(e?.played_at)
    if (Number.isFinite(t) && t < min) min = t
  }
  return Number.isFinite(min) ? min : null
}
