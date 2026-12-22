/**
 * «Escuchar a la vez»: tu Spotify pone lo que va poniendo un amigo.
 *
 * Aquí está sólo la decisión de cada paso; de dónde llega lo que suena y quién
 * llama lo ponen useAhora.js (con la app abierta) y bg/main.js (con ella cerrada).
 * Cada paso recibe la última noticia del amigo y la memoria del seguimiento, que se
 * guarda entre pasos para que los dos mundos se releven sin repetir órdenes.
 *
 * Nunca pelea con la persona: si pausas o pones otra cosa en tu Spotify, se acaba.
 */
import { claveCancion } from '@/lib/temas'
import { buscarUri, esLaMisma, irA, pausar, reproducir } from '@/lib/spotifyTemas'
import { posicionEn, sigueSonando } from '@/lib/localhost/ahora'

/** Desajuste que se nota y merece mover la canción. */
const DESAJUSTE_MS = 7000
/** Cada cuánto se mira qué está haciendo de verdad tu Spotify. */
const REVISAR_MS = 30_000
/** Recién dada una orden, Spotify aún puede contar lo de antes. */
const ASENTAR_MS = 6000
/** Si tu amigo lleva esto sin poner nada, se acaba. */
const ESPERA_MAX_MS = 10 * 60_000
const DURACION_MAX_MS = 6 * 3600_000
const FALLOS_MAX = 5
/** Menos que esto al empezar no compensa: se pone desde el principio. */
const DESDE_EL_PRINCIPIO_MS = 4000
/** Quedando menos que esto, se espera a la siguiente. */
const CASI_ACABADA_MS = 4000

export const MOTIVOS = {
  amigo: n => `${n} lleva un rato sin poner nada. Ya no escucháis a la vez.`,
  pausa: n => `Has pausado Spotify: ya no escuchas a la vez que ${n}.`,
  otra: n => `Has puesto otra cosa: ya no escuchas a la vez que ${n}.`,
  premium: () => 'Escuchar a la vez necesita Spotify Premium.',
  dispositivo: () => 'Spotify no está abierto en ningún dispositivo. Pon algo a sonar y vuelve a intentarlo.',
  sesion: () => 'Tu sesión de Spotify ha caducado. Vuelve a vincular la cuenta.',
  fallo: n => `No se ha podido seguir a ${n}: Spotify no responde.`,
  limite: n => `Lleváis seis horas escuchando a la vez. Vuelve a pulsar si quieres seguir con ${n}.`,
  grupo: n => `Ya no compartes grupo con ${n}.`
}

export const nuevoSeguimiento = ({ grupoId, uid, nombre }, ahora = Date.now()) => ({
  grupoId, uid, nombre, desde: ahora, activo: ahora, clave: '', uri: '', tema: null, nota: 0, puesta: 0, posicion: 0,
  duracion: 0, revisado: 0, pausado: false, ajena: 0, fallos: 0, estado: 'esperando'
})

const esperada = (m, ahora) => m.posicion + (ahora - m.puesta)

/**
 * Qué hace tu Spotify respecto a lo último que se le puso:
 * 'bien', 'acabada' (o sin nada que decir), 'pausada' u 'otra'.
 */
function comparar (m, r, tema, ahora) {
  const dur = m.duracion || Number(r?.item?.duration_ms) || 0
  if (!r?.item || !m.uri) return 'acabada'
  const misma = r.item.uri === m.uri || r.item.linked_from?.uri === m.uri || esLaMisma(tema, r.item)
  if (m.pausado) return r.is_playing && !misma ? 'otra' : 'acabada'
  if (dur > 0 && esperada(m, ahora) > dur - 10_000) return 'acabada'
  if (!misma) return r.is_playing ? 'otra' : 'acabada'
  return r.is_playing ? 'bien' : 'pausada'
}

/**
 * Un paso. Cambia `m` (hay que guardarla después) y devuelve el motivo por el que
 * se acaba, o '' si sigue. Los fallos de red se cuentan y se reintentan.
 */
export async function paso (spotify, m, dato, { ahora = Date.now } = {}) {
  let t = ahora()
  if (t - m.desde > DURACION_MAX_MS) return 'limite'
  const suena = sigueSonando(dato, t)
  if (suena) m.activo = t
  else if (t - m.activo > ESPERA_MAX_MS) return 'amigo'

  try {
    if (!suena) {
      m.estado = 'esperando'
      // Ha parado él (no es que falten noticias): se para también aquí.
      if (dato && !dato.suena && m.uri && !m.pausado && dato.en > m.nota) {
        const r = await spotify.api('/me/player')
        const como = comparar(m, r, m.tema, t)
        if (como === 'otra') return 'otra'
        if (como === 'bien') await pausar(spotify)
        m.pausado = true
        m.nota = dato.en
      }
      m.fallos = 0
      return ''
    }

    const clave = claveCancion(dato.track, dato.artist)
    const cambia = clave !== m.clave || m.pausado || repetida(m, dato)
    if (cambia) {
      const primera = !m.puesta
      const r = primera ? null : await spotify.api('/me/player')
      t = ahora()
      if (!primera && t - m.puesta > ASENTAR_MS) {
        const como = comparar(m, r, m.tema, t)
        if (como === 'otra' || como === 'pausada') return como === 'otra' ? 'otra' : 'pausa'
      }
      const uri = await buscarUri(spotify, { track: dato.track, artist: dato.artist, uri: dato.uri })
      t = ahora()
      const posicion = posicionEn(dato, t)
      if (!uri || (dato.duracion && dato.duracion - posicion < CASI_ACABADA_MS)) {
        // No está en Spotify, o ya se acaba: se espera a la siguiente.
        Object.assign(m, { clave, nota: dato.en, estado: uri ? 'esperando' : 'no-esta', fallos: 0 })
        return ''
      }
      const desde = posicion > DESDE_EL_PRINCIPIO_MS ? posicion : 0
      await reproducir(spotify, uri, desde)
      t = ahora()
      Object.assign(m, {
        clave, uri, tema: { track: dato.track, artist: dato.artist }, nota: dato.en, puesta: t, posicion: desde,
        duracion: dato.duracion, revisado: t, pausado: false, ajena: 0, fallos: 0, estado: 'juntos'
      })
      return ''
    }

    if (m.estado === 'no-esta' || !m.uri || t - m.revisado < REVISAR_MS) return ''
    const r = await spotify.api('/me/player')
    t = ahora()
    m.revisado = t
    m.fallos = 0
    const como = comparar(m, r, m.tema, t)
    if (como === 'otra' || como === 'pausada') {
      // Dos veces seguidas: una sola puede ser un corte del propio Spotify.
      m.ajena += 1
      return m.ajena < 2 ? '' : como === 'otra' ? 'otra' : 'pausa'
    }
    m.ajena = 0
    const objetivo = posicionEn(dato, t)
    if (como === 'bien' && Number.isFinite(r.progress_ms) && Math.abs(r.progress_ms - objetivo) > DESAJUSTE_MS && (!dato.duracion || dato.duracion - objetivo > CASI_ACABADA_MS * 2)) {
      await irA(spotify, objetivo)
      Object.assign(m, { puesta: ahora(), posicion: objetivo })
    }
    return ''
  } catch (e) {
    const motivo = `${e?.reason || ''} ${e?.message || ''}`
    if (e?.status === 403) return /premium|forbidden|^\s*$/i.test(motivo) || !m.puesta ? 'premium' : 'fallo'
    if (e?.status === 401 || /sesión de spotify/i.test(motivo)) return 'sesion'
    if (e?.status === 404 && !m.puesta) return 'dispositivo'
    m.fallos += 1
    return m.fallos >= FALLOS_MAX ? (e?.status === 404 ? 'dispositivo' : 'fallo') : ''
  }
}

/** La misma canción otra vez, o movida: la noticia nueva no cuadra con lo que se puso. */
function repetida (m, dato) {
  if (dato.en <= m.nota) return false
  const aqui = m.posicion + (dato.en - m.puesta)
  if (Math.abs(dato.posicion - aqui) > DESAJUSTE_MS) return true
  m.nota = dato.en
  return false
}
