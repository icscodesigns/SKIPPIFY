/**
 * Deshacer una ejecución de macro.
 *
 * Al actuar, el motor (éste o el del servicio) apunta qué cambió de verdad:
 *   { at, ops: [{ t, pl?, u: [ids], p?: [posiciones] }] }
 *     add     canciones añadidas a la playlist `pl`
 *     del     quitadas de `pl`, con el sitio que ocupaban
 *     like    guardadas en «Tus me gusta» (sólo las que no estaban)
 *     unlike  quitadas de «Tus me gusta» (sólo las que estaban)
 *     set     la playlist se renovó entera: `u` es lo que había antes
 * Lo puesto en la cola no se apunta: Spotify no deja quitar nada de ella.
 *
 * Se deshace de la última a la primera, y se conservan 10 durante 7 días.
 */
import { esIdDePlaylist, guardarEnBiblioteca, reemplazarPlaylist } from '@/lib/spotifyTemas'
import { quitarAnadidas, reponerQuitadas } from '@/lib/playlistEdicion'

export const MAX_DESHACER = 10
const VENTANA_MS = 7 * 86400000
const TIPOS = ['add', 'del', 'like', 'unlike', 'set']
const PREFIJO = 'spotify:track:'
/** Lo que una ejecución puede llevar escribiendo cuando se apunta, y lo que baile el reloj. */
const MARGEN_MS = 15 * 60000

export const aIds = uris => uris.map(u => u.slice(PREFIJO.length))
const aUris = ids => ids.map(id => PREFIJO + id)

const opValida = o => !!o && TIPOS.includes(o.t) && Array.isArray(o.u) && o.u.every(id => typeof id === 'string') &&
  (o.t === 'like' || o.t === 'unlike' || esIdDePlaylist(o.pl)) &&
  (o.t !== 'del' || (Array.isArray(o.p) && o.p.length === o.u.length))

/** Entradas legibles y dentro de plazo, de la más reciente a la más antigua. */
export function podarDeshacer (lista, ahora = Date.now()) {
  return (Array.isArray(lista) ? lista : [])
    .filter(e => e && ahora - Number(e.at) < VENTANA_MS && Array.isArray(e.ops) && e.ops.length && e.ops.every(opValida))
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_DESHACER)
}

const canciones = n => `${n} ${n === 1 ? 'canción' : 'canciones'}`

/** Qué pasará al deshacer, en frases. `nombreDe(id)` da el nombre de una playlist. */
export function describirDeshacer (entrada, nombreDe = () => '') {
  const lista = id => (nombreDe(id) ? `«${nombreDe(id)}»` : 'la playlist')
  return [...entrada.ops].reverse().map((o) => {
    const n = canciones(o.u.length)
    const [sale, vuelve] = o.u.length === 1 ? ['saldrá', 'volverá'] : ['saldrán', 'volverán']
    if (o.t === 'add') return `${n} ${sale} de ${lista(o.pl)}.`
    if (o.t === 'del') return `${n} ${vuelve} a su sitio en ${lista(o.pl)}.`
    if (o.t === 'like') return `${n} ${sale} de Tus me gusta.`
    if (o.t === 'unlike') return `${n} ${vuelve} a Tus me gusta, con fecha de hoy.`
    return o.u.length ? `${lista(o.pl).replace(/^la/, 'La')} volverá a tener las ${canciones(o.u.length)} de antes.` : `${lista(o.pl).replace(/^la/, 'La')} volverá a quedarse vacía.`
  })
}

/** Deshace una entrada. Repetirla tras un fallo a medias no duplica nada. */
export async function deshacerEntrada (spotify, entrada) {
  for (const o of [...entrada.ops].reverse()) {
    const uris = aUris(o.u)
    if (o.t === 'add') await quitarAnadidas(spotify, o.pl, uris, entrada.at - MARGEN_MS)
    else if (o.t === 'del') await reponerQuitadas(spotify, o.pl, uris.map((u, i) => [u, o.p[i]]))
    else if (o.t === 'like') await guardarEnBiblioteca(spotify, uris, false)
    else if (o.t === 'unlike') await guardarEnBiblioteca(spotify, uris, true)
    else await reemplazarPlaylist(spotify, o.pl, uris)
  }
}
