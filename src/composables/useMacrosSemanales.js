/**
 * Macros de origen semanal (olvidadas, hace un año, himnos del grupo): sus datos
 * sólo existen dentro de la app, así que se ejecutan la primera vez que se abre a
 * partir de cada lunes, y no en el servicio nativo.
 *
 * Las que van a la cola no: pondrían canciones a sonar sin pedirlo. Ésas, con
 * «Ejecutar».
 */
import { macrosSemanalesPendientes, runMacro } from '@/composables/useMacros'
import { useSpotify } from '@/composables/useSpotify'
// Registran sus fuentes (ver lib/fuentesMacro.js).
import '@/composables/useHistorial'
import '@/composables/useLocalLeague'

let enCurso = null

export function ejecutarSemanales () {
  const spotify = useSpotify()
  if (enCurso) return enCurso
  if (!spotify.connected.value) return Promise.resolve()
  enCurso = (async () => {
    for (const macro of macrosSemanalesPendientes()) {
      const r = await runMacro(macro, spotify)
      if (/cupo de peticiones/.test(r.error || '')) break
    }
  })().finally(() => { enCurso = null })
  return enCurso
}
