/**
 * «Lo que suena ahora», para los miembros de un grupo.
 *
 * No va al registro del grupo, que es de sólo añadir y se guarda entero en cada
 * móvil: una nota por canción lo haría crecer sin fin. Viaja en notas sueltas, con
 * su propia etiqueta, que caducan solas y de las que sólo cuenta la última de cada
 * persona. Van cifradas con la llave vigente del grupo (quien fue expulsado no la
 * tiene) y firmadas por el móvil que las manda: nadie puede hablar por otro.
 */
import { aeadDecrypt, aeadEncrypt, hmac, ready, sha256, sign, unb64, verify } from '@/vendor/localhost-core/crypto.ts'
import { limpiarTexto } from '@/lib/localhost/registros'

const enc = new TextEncoder()
const dec = new TextDecoder()
const CONTEXTO = 'skippify/ahora/v1'
const MAX_TEXTO = 200
const MAX_DURACION_MS = 6 * 3600_000
/** Sin duración conocida, lo que se da por bueno que siga sonando. */
const SIN_DURACION_MS = 10 * 60_000
/** Margen tras el final: lo que tarda en llegar la canción siguiente. */
const GRACIA_MS = 30_000
/** Un reloj adelantado hasta esto se tolera; más allá, la nota se ignora. */
const DESFASE_MS = 2 * 60_000
/** Hasta cuándo se mira hacia atrás al empezar a leer. */
export const MIRAR_ATRAS_MS = 90 * 60_000

const etiqueta = (grupo, llave) => hmac(unb64(llave), `${CONTEXTO}|${grupo}`)
const ad = (grupo, epoca) => enc.encode(`${CONTEXTO}|${grupo}|${epoca}`)
const firmable = (grupo, cuerpo) => enc.encode(`${CONTEXTO}|${grupo}|${cuerpo}`)
const entero = (v, max) => (Number.isFinite(v) && v > 0 ? Math.min(Math.round(v), max) : 0)

/** Etiquetas que hay que leer: la de la llave vigente y la anterior, por si alguien aún no la ha recibido. */
export async function etiquetasDe (group) {
  await ready()
  const llaves = group.keyring()
  return Object.keys(llaves).map(Number).sort((a, b) => b - a).slice(0, 2).map(e => etiqueta(group.id, llaves[e]))
}

/**
 * Nota lista para publicar.
 * @param {{ suena: boolean, track?: string, artist?: string, uri?: string, duracion?: number, posicion?: number, con?: string }} dato
 *   `con`: persona del grupo con la que se está escuchando a la vez.
 */
export async function sellarAhora (group, dato, ahora = Date.now()) {
  await ready()
  const epoca = group.currentEpoch()
  const llave = group.keyring()[epoca]
  if (!llave || !group.canSeal()) throw new Error('sincronizando')
  const cuerpo = JSON.stringify(dato.suena
    ? {
        a: ahora, e: 1, t: limpiarTexto(dato.track, MAX_TEXTO), r: limpiarTexto(dato.artist, MAX_TEXTO),
        u: idDeUri(dato.uri), l: entero(dato.duracion, MAX_DURACION_MS), p: entero(dato.posicion, MAX_DURACION_MS), s: dato.con || ''
      }
    : { a: ahora, e: 0 })
  const { publicKey, secretKey } = group.deviceKeys()
  const sobre = JSON.stringify({ d: publicKey, c: cuerpo, f: sign(firmable(group.id, cuerpo), secretKey) })
  const content = aeadEncrypt(enc.encode(sobre), unb64(llave), ad(group.id, epoca))
  const vida = (dato.suena ? sobrante(dato.duracion, dato.posicion) : 0) + 15 * 60_000
  return { id: sha256(enc.encode(content)), tags: [etiqueta(group.id, llave)], createdAt: ahora, content, vidaMs: vida }
}

/** Lo que dice una nota, o null si no es de un miembro del grupo o no se entiende. */
export function abrirAhora (group, nota, ahora = Date.now()) {
  try {
    const llaves = group.keyring()
    for (const epoca of Object.keys(llaves)) {
      if (!nota.tags.includes(etiqueta(group.id, llaves[epoca]))) continue
      const plano = aeadDecrypt(nota.content, unb64(llaves[epoca]), ad(group.id, epoca))
      if (!plano) return null
      const { d, c, f } = JSON.parse(dec.decode(plano))
      if (typeof c !== 'string' || !verify(firmable(group.id, c), f, d)) return null
      const persona = group.membershipView().personOf(d)
      if (!persona || !group.members().some(m => m.person === persona && !m.removed)) return null
      const v = JSON.parse(c)
      if (!Number.isFinite(v?.a) || v.a > ahora + DESFASE_MS) return null
      if (v.e !== 1) return { persona, en: v.a, suena: false }
      const track = limpiarTexto(v.t, MAX_TEXTO)
      if (!track) return null
      const duracion = entero(v.l, MAX_DURACION_MS)
      const posicion = entero(v.p, MAX_DURACION_MS)
      return {
        persona, en: v.a, suena: true, track, artist: limpiarTexto(v.r, MAX_TEXTO),
        uri: idDeUri(`spotify:track:${v.u}`) ? `spotify:track:${v.u}` : '',
        duracion, posicion: duracion ? Math.min(posicion, duracion) : posicion, con: typeof v.s === 'string' ? v.s : ''
      }
    }
  } catch { /* nota ajena o dañada */ }
  return null
}

function idDeUri (uri) {
  return /^spotify:track:([A-Za-z0-9]{10,40})$/.exec(String(uri || ''))?.[1] || ''
}

const sobrante = (duracion, posicion) => (duracion > 0 ? Math.max(0, duracion - (posicion || 0)) : SIN_DURACION_MS)

/** ¿Sigue sonando? Sin noticias, se da por acabada al terminar la canción. */
export function sigueSonando (dato, ahora = Date.now()) {
  return !!dato?.suena && ahora < dato.en + sobrante(dato.duracion, dato.posicion) + GRACIA_MS
}

/** Por dónde va la canción (ms), contando desde que se mandó la nota. */
export function posicionEn (dato, ahora = Date.now()) {
  const p = (dato?.posicion || 0) + Math.max(0, ahora - (dato?.en || ahora))
  return dato?.duracion ? Math.min(p, dato.duracion) : p
}
