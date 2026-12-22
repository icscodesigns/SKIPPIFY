/**
 * Identidad de una canción por su texto (título + primer artista), para poder
 * compararla entre fuentes que no comparten identificador: el historial del
 * móvil, las escuchas de un grupo, el historial importado y Spotify.
 *
 * Admite cualquier alfabeto: se quitan tildes y mayúsculas, no las letras.
 */

const MAX_CACHE = 20000
const cache = new Map()

export function normalizarTema (valor) {
  const texto = String(valor || '')
  const hecho = cache.get(texto)
  if (hecho !== undefined) return hecho
  const r = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
  if (cache.size >= MAX_CACHE) cache.clear()
  cache.set(texto, r)
  return r
}

/** Título + primer artista, sin tildes ni mayúsculas. Vacía si no hay título. */
export function claveCancion (titulo, artistas) {
  const t = normalizarTema(titulo)
  if (!t) return ''
  const primero = String(artistas || '').split(/[,&;]/)[0]
  return `${t}|${normalizarTema(primero)}`
}

/** Hash FNV-1a de 32 bits: elecciones estables («la de hoy») sin guardar nada. */
export function semilla (texto) {
  let h = 0x811c9dc5
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}
