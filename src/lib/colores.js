/**
 * Un color por artista. Sale de su nombre, así que es el mismo en todas las
 * pantallas y entre un día y otro, sin guardar nada.
 */
import { claveArtistaPrincipal } from '@/lib/descubrimientos'
import { semilla } from '@/lib/temas'

export const PALETA = [
  '#a78bfa', '#ff6b88', '#4fb8ff', '#f7c948', '#1ed760',
  '#ff9a4d', '#2dd4bf', '#f08cf0', '#8b9cff', '#b5e655'
]
const SIN_NOMBRE = '#85868e'

const indice = clave => semilla(clave) % PALETA.length

export function colorDe (artista) {
  const clave = claveArtistaPrincipal(artista)
  return clave ? PALETA[indice(clave)] : SIN_NOMBRE
}

/**
 * Colores para una lista que se ve junta (un anillo, unas burbujas): cada artista
 * conserva el suyo salvo que ya lo lleve otro de la lista, y entonces toma el
 * siguiente libre.
 * @returns {(artista: string) => string}
 */
export function coloresDe (artistas) {
  const mapa = new Map()
  const usados = new Set()
  for (const a of artistas) {
    const clave = claveArtistaPrincipal(a)
    if (!clave || mapa.has(clave)) continue
    let i = indice(clave)
    if (usados.size < PALETA.length) while (usados.has(i)) i = (i + 1) % PALETA.length
    usados.add(i)
    mapa.set(clave, PALETA[i])
  }
  return a => mapa.get(claveArtistaPrincipal(a)) || colorDe(a)
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
/**
 * Mezcla dos colores #rrggbb; `parte` es cuánto queda del primero (0-1). Se hace
 * aquí y no con `color-mix()` porque los WebView antiguos no lo entienden.
 */
function mezclar (color, parte, con) {
  const b = rgb(con)
  return `rgb(${rgb(color).map((v, i) => Math.round(v * parte + b[i] * (1 - parte))).join(', ')})`
}
/** El color de la paleta que menos se parece a los `usados`: para algo que no debe confundirse con ellos. */
export function colorAparte (usados) {
  const distancia = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))
  const cerca = c => Math.min(Infinity, ...usados.map(u => distancia(c, u)))
  return PALETA.reduce((a, b) => (cerca(b) > cerca(a) ? b : a))
}
export const oscurecer = (color, parte) => mezclar(color, parte, '#0b0b0d')
export const aclarar = (color, parte) => mezclar(color, parte, '#ffffff')
export const velar = (color, parte) => `rgba(${rgb(color).join(', ')}, ${parte})`
