/**
 * Recomendaciones dentro de un grupo: una canción con una nota para otro miembro,
 * y su respuesta («me ha gustado»). Viajan por la colección `recomendaciones` del
 * grupo, cifradas con su llave: las lee cualquiera del grupo, aunque la app sólo se
 * las enseñe al destinatario.
 *
 *   { v: 1, t: 'rec',  para, track, artist, nota, at }
 *   { v: 1, t: 'resp', de: <id de la recomendación>, at }
 *
 * Quién la manda sale de la firma del evento, no del contenido.
 */
import { limpiarTexto } from '@/lib/localhost/registros'

export const COLL_RECOMENDACIONES = 'recomendaciones'
const VERSION = 1
export const MAX_NOTA = 140
const MAX_TEXTO = 200
/** Las mías se retiran pasado este tiempo. */
export const CADUCA_MS = 60 * 24 * 3600 * 1000
/** Tope de recomendaciones de una misma persona que se leen. */
const MAX_POR_PERSONA = 50

export function nuevaRecomendacion ({ para, track, artist, nota }, ahora = Date.now()) {
  const t = limpiarTexto(track, MAX_TEXTO)
  if (!para || !t) return null
  return { v: VERSION, t: 'rec', para, track: t, artist: limpiarTexto(artist, MAX_TEXTO), nota: limpiarTexto(nota, MAX_NOTA), at: ahora }
}

export const nuevaRespuesta = (id, ahora = Date.now()) => ({ v: VERSION, t: 'resp', de: id, at: ahora })

/**
 * `entradas`: [{ id, persona, data }] de la colección; `nombres`: Map persona → nombre.
 * Devuelve { recibidas, enviadas }, de la más nueva a la más antigua.
 */
export function leerRecomendaciones (entradas, nombres, yo, ahora = Date.now()) {
  const recs = new Map()
  const porPersona = new Map()
  const validas = entradas.filter(e => e.data?.v === VERSION && Number.isFinite(e.data.at) && e.data.at <= ahora + 24 * 3600 * 1000 && ahora - e.data.at <= CADUCA_MS)
  for (const e of validas.filter(x => x.data.t === 'rec').sort((a, b) => b.data.at - a.data.at)) {
    const track = limpiarTexto(e.data.track, MAX_TEXTO)
    const n = (porPersona.get(e.persona) || 0) + 1
    if (!track || typeof e.data.para !== 'string' || !nombres.has(e.persona) || n > MAX_POR_PERSONA) continue
    porPersona.set(e.persona, n)
    recs.set(e.id, {
      id: e.id, de: e.persona, para: e.data.para, track, artist: limpiarTexto(e.data.artist, MAX_TEXTO),
      nota: limpiarTexto(e.data.nota, MAX_NOTA), at: e.data.at, gustado: false
    })
  }
  for (const e of validas) {
    if (e.data.t !== 'resp') continue
    const r = recs.get(e.data.de)
    // Sólo puede responder la persona a la que iba.
    if (r && r.para === e.persona) r.gustado = true
  }
  const lista = [...recs.values()].map(r => ({ ...r, deNombre: nombres.get(r.de) || 'Alguien', paraNombre: nombres.get(r.para) || 'Alguien' }))
  return { recibidas: lista.filter(r => r.para === yo && r.de !== yo), enviadas: lista.filter(r => r.de === yo) }
}

/** Ids de registros míos ya caducados, para retirarlos. */
export function caducadas (entradas, yo, ahora = Date.now()) {
  return entradas.filter(e => e.persona === yo && !(ahora - Number(e.data?.at || 0) <= CADUCA_MS)).map(e => e.id)
}
