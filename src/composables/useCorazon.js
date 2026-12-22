/**
 * El corazón: «Tus me gusta» de Spotify, canción a canción.
 *
 * Enseña lo que dice Spotify, no lo que recuerda la app: el estado se consulta
 * al aparecer la canción y se olvida a los 10 minutos, por si se cambió desde
 * otro sitio. Se guarda por texto (título + artista) porque las escuchas del
 * móvil no traen el identificador de Spotify.
 */
import { reactive } from 'vue'
import { useSpotify } from '@/composables/useSpotify'
import { explainSpotifyError } from '@/composables/useMacros'
import { useAviso } from '@/composables/useAviso'
import { claveCancion } from '@/lib/temas'
import { buscarUri, consultarGuardadas, guardarEnBiblioteca, recordarUri, temaSonando, uriConocido } from '@/lib/spotifyTemas'

const VIGENCIA_MS = 10 * 60_000
const RECIENTES_MS = 3 * 60_000

/** clave → { guardada, at } */
const estados = reactive(new Map())
/** Claves con un cambio en curso: ni se pulsan dos veces ni las pisa una consulta. */
const enCurso = reactive(new Set())
let ultimasRecientes = 0

const claveDe = tema => claveCancion(tema?.track, tema?.artist)

export function useCorazon () {
  const spotify = useSpotify()
  const { avisar } = useAviso()

  /** true / false, o null si aún no se sabe. */
  function guardada (tema) {
    if (!spotify.connected.value) return null
    return estados.get(claveDe(tema))?.guardada ?? null
  }

  function anotar (clave, valor) {
    if (!enCurso.has(clave)) estados.set(clave, { guardada: valor, at: Date.now() })
  }

  const vigente = clave => Date.now() - (estados.get(clave)?.at || 0) < VIGENCIA_MS

  /** Consulta la canción que se ve en «Reproducción actual». */
  async function comprobar (tema) {
    const clave = claveDe(tema)
    if (!clave || !spotify.connected.value || vigente(clave)) return
    try {
      let uri = uriConocido(tema)
      if (!uri) {
        // Lo que suena trae su identificador exacto: mejor que buscarla por texto.
        const sonando = await temaSonando(spotify).catch(() => null)
        uri = sonando && claveDe(sonando) === clave ? sonando.uri : await buscarUri(spotify, tema)
      }
      if (uri) anotar(clave, (await consultarGuardadas(spotify, [uri])).get(uri) === true)
    } catch { /* sin red: el corazón se queda como estaba */ }
  }

  /**
   * Consulta de una vez las filas del historial cuyo identificador se conoce. Las
   * demás no se buscan (sería una petición por fila): se resuelven al pulsarlas.
   */
  async function comprobarFilas (temas) {
    if (!spotify.connected.value || !temas.length) return
    try {
      if (Date.now() - ultimasRecientes > RECIENTES_MS) {
        ultimasRecientes = Date.now()
        const r = await spotify.api('/me/player/recently-played?limit=50').catch(() => null)
        for (const i of r?.items || []) {
          const t = i?.track
          if (t?.uri) recordarUri({ track: t.name, artist: (t.artists || []).map(a => a?.name).join(', ') }, t.uri)
        }
      }
      const porUri = new Map()
      for (const tema of temas) {
        const clave = claveDe(tema)
        const uri = clave && !vigente(clave) ? uriConocido(tema) : ''
        if (uri) porUri.set(uri, clave)
      }
      if (!porUri.size) return
      const r = await consultarGuardadas(spotify, [...porUri.keys()])
      for (const [uri, clave] of porUri) anotar(clave, r.get(uri) === true)
    } catch { /* sin red: se verán al pulsarlas */ }
  }

  /** Pulsar el corazón: cambia al momento y vuelve atrás si Spotify no lo acepta. */
  async function alternar (tema) {
    const clave = claveDe(tema)
    if (!clave || enCurso.has(clave)) return
    const antes = estados.get(clave)
    enCurso.add(clave)
    try {
      const uri = await buscarUri(spotify, tema)
      if (!uri) {
        avisar(`No encuentro «${tema.track}» en Spotify.`, { error: true })
        return
      }
      // Sin saber si ya estaba, primero se pregunta: pulsar no debe quitar un
      // «me gusta» que la app no estaba enseñando.
      if (!antes) {
        const ya = (await consultarGuardadas(spotify, [uri])).get(uri) === true
        estados.set(clave, { guardada: ya, at: Date.now() })
        if (ya) {
          avisar('Ya estaba en Tus me gusta.')
          return
        }
      }
      const quiero = !antes?.guardada
      estados.set(clave, { guardada: quiero, at: Date.now() })
      await guardarEnBiblioteca(spotify, [uri], quiero)
      avisar(quiero ? 'Guardada en Tus me gusta.' : 'Quitada de Tus me gusta.')
    } catch (error) {
      if (antes) estados.set(clave, antes)
      else estados.delete(clave)
      avisar(explainSpotifyError(error), { error: true })
    } finally {
      enCurso.delete(clave)
    }
  }

  return { conectada: spotify.connected, guardada, comprobar, comprobarFilas, alternar, ocupada: tema => enCurso.has(claveDe(tema)) }
}
