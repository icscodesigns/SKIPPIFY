/**
 * «Tu historia con esta canción»: cuándo la oíste por primera vez y cuántas
 * llevas, con lo registrado por la app y, si lo has importado, todo tu historial.
 */
import { claveCancion } from '@/lib/temas'
import { recorrerHistorial } from '@/lib/historialSpotify'

/** Una escucha empezada hace menos de esto puede ser la que suena ahora mismo. */
const RECIENTE_MS = 10 * 60_000
const MESES = 12

/**
 * @returns {{ previas: number, primera: number|null, ultima: number|null, meses: number[] } | null}
 *   `previas` no cuenta la que está sonando; las saltadas no cuentan nunca.
 *   `meses` son las escuchas de cada uno de los 12 últimos, el actual al final.
 */
export function historiaDe ({ track, artist, durationMs }, eventos, importado, ahora = Date.now()) {
  const buscada = claveCancion(track, artist)
  if (!buscada) return null
  const veces = []
  recorrerHistorial(eventos, importado, (t, clave, titulo, artista, ms, salto) => {
    if (clave === buscada && !salto && t <= ahora) veces.push(t)
  })
  veces.sort((a, b) => a - b)
  if (veces.length && ahora - veces[veces.length - 1] < Math.max(RECIENTE_MS, (Number(durationMs) || 0) * 1.5)) veces.pop()
  const meses = new Array(MESES).fill(0)
  const mesDe = (t) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth() }
  const ultimo = mesDe(ahora)
  for (const t of veces) {
    const i = MESES - 1 - (ultimo - mesDe(t))
    if (i >= 0) meses[i] += 1
  }
  return { previas: veces.length, primera: veces[0] ?? null, ultima: veces[veces.length - 1] ?? null, meses }
}
