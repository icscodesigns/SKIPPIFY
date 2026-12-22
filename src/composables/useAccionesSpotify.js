/**
 * Acciones de un toque sobre Spotify que comparten las tarjetas de Inicio y los
 * grupos: poner en cola, crear o renovar una playlist y seguir una ajena. Todas
 * avisan del resultado; ninguna lanza.
 */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSpotify } from '@/composables/useSpotify'
import { explainSpotifyError } from '@/composables/useMacros'
import { useAviso } from '@/composables/useAviso'
import { asegurarPlaylist, buscarUri, enlacePlaylist, guardarEnBiblioteca, ponerEnCola, reemplazarPlaylist, resolverUris } from '@/lib/spotifyTemas'

const CREADAS_KEY = 'skippify-playlists-creadas'
/** Sube cada vez que algo bloqueado pide la cuenta: el panel de Spotify se abre. */
const peticionCuenta = ref(0)
const ocupado = ref('')

function leerCreadas () {
  try {
    const v = JSON.parse(localStorage.getItem(CREADAS_KEY) || '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

export function useAccionesSpotify () {
  const spotify = useSpotify()
  const router = useRouter()
  const { avisar } = useAviso()

  /** Lleva al panel de la cuenta (está en Inicio y en Macros) y lo despliega. */
  async function pedirCuenta () {
    const ruta = router?.currentRoute?.value?.path
    if (ruta !== '/' && ruta !== '/macros') await router?.push('/')
    peticionCuenta.value += 1
  }

  /** Ejecuta una acción de una en una; `id` identifica el botón que la lanzó. */
  async function hacer (id, accion, contexto = {}) {
    if (ocupado.value) return null
    if (!spotify.connected.value) { await pedirCuenta(); return null }
    ocupado.value = id
    try {
      return await accion()
    } catch (error) {
      avisar(explainSpotifyError(error, contexto), { error: true })
      return null
    } finally {
      ocupado.value = ''
    }
  }

  const encolar = (tema, id = 'cola') => hacer(id, async () => {
    const uri = await buscarUri(spotify, tema)
    if (!uri) {
      avisar(`No encuentro «${tema.track}» en Spotify.`, { error: true })
      return false
    }
    await ponerEnCola(spotify, uri)
    avisar(`«${tema.track}» suena a continuación.`)
    return true
  }, { scope: 'player' })

  /**
   * Deja en una playlist tuya exactamente esas canciones. `clave` la identifica:
   * repetir la acción renueva la misma en vez de crear otra.
   */
  const crearPlaylistCon = ({ clave, nombre, descripcion = 'Creada con Skippify', temas }, id = 'playlist') => hacer(id, async () => {
    const { uris, perdidas } = await resolverUris(spotify, temas)
    if (!uris.length) {
      avisar('Spotify no tiene ninguna de esas canciones.', { error: true })
      return null
    }
    const pl = await asegurarPlaylist(spotify, leerCreadas()[clave], { nombre, descripcion })
    try { localStorage.setItem(CREADAS_KEY, JSON.stringify({ ...leerCreadas(), [clave]: pl.id })) } catch { /* se creará otra */ }
    await reemplazarPlaylist(spotify, pl.id, uris)
    const faltan = perdidas.length ? ` ${perdidas.length} no están en Spotify.` : ''
    avisar(`«${nombre}» ${pl.nueva ? 'creada' : 'renovada'} con ${uris.length} ${uris.length === 1 ? 'canción' : 'canciones'}.${faltan}`,
      { enlace: { texto: 'Abrir', url: enlacePlaylist(pl.id) } })
    return pl
  }, { scope: 'playlist', playlistName: nombre })

  const seguirPlaylist = (playlistId, id = 'seguir') => hacer(id, async () => {
    await guardarEnBiblioteca(spotify, [`spotify:playlist:${playlistId}`])
    avisar('Playlist guardada en tu biblioteca de Spotify.')
    return true
  })

  return { conectada: spotify.connected, ocupado, peticionCuenta, pedirCuenta, hacer, encolar, crearPlaylistCon, seguirPlaylist }
}
