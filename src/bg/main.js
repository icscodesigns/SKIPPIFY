/**
 * Punto de entrada del WebView oculto del servicio en segundo plano.
 *
 * Sin Vue ni interfaz: sincroniza los grupos del modo LocalHost, renueva la
 * playlist de los que mantiene este móvil, comparte lo que suena (si se ha
 * permitido) y sigue a quien se esté escuchando a la vez. El ritmo
 * lo marca el código nativo (LocalHostBackground.java), que llama a __lhTick y
 * recibe por `schedule` cuándo volver a hacerlo. Al volver la app a primer
 * plano pide __lhStop y espera a que `stopped` confirme que ya no escribe.
 */
import { backgroundTick, backgroundRelease } from '@/composables/useLocalLeague'
import { ahoraEnFondo, juntosEnFondo, soltarFondo } from '@/composables/useAhora'
import { crearSpotifyFondo } from './spotifyFondo'

const native = () => window.SkippifyLh
let parado = true
let enCurso = null
const spotify = crearSpotifyFondo(native)

/** Cuándo toca la próxima sincronización completa: seguir a alguien pide turnos más seguidos que no la necesitan. */
let proximaSync = 0

async function tanda (forzada = false) {
  if (parado) return
  if (enCurso) { if (forzada) proximaSync = 0; return }
  enCurso = (async () => {
    let falta = proximaSync - Date.now()
    if (forzada || falta <= 1000) {
      let siguiente = 300_000
      proximaSync = Infinity
      try {
        siguiente = await backgroundTick({ spotify, seguir: () => !parado })
      } catch { /* se reintenta en la siguiente */ }
      // Si mientras tanto alguien ha pedido otra, se hace en el próximo turno.
      proximaSync = proximaSync === 0 ? 0 : Date.now() + siguiente
      falta = Math.max(5000, proximaSync - Date.now())
    }
    let juntos = 0
    try { if (!parado) juntos = await juntosEnFondo(spotify) } catch { /* al siguiente turno */ }
    return juntos ? Math.min(juntos, falta) : falta
  })()
  const siguiente = await enCurso
  enCurso = null
  if (!parado) native()?.schedule?.(siguiente)
}

window.__lhStart = () => {
  parado = false
  void tanda(true)
  void ahoraEnFondo().catch(() => {})
}
/** `forzada`: hay algo que sincronizar ya (una escucha acabada, un latido). */
window.__lhTick = (forzada = false) => { void tanda(forzada) }
/** Ha cambiado lo que suena en este móvil. */
window.__lhAhora = () => { if (!parado) void ahoraEnFondo().catch(() => {}) }
window.__lhStop = async () => {
  parado = true
  try { await enCurso } catch { /* nada */ }
  try { await soltarFondo() } catch { /* nada */ }
  backgroundRelease()
  native()?.stopped?.()
}

native()?.ready?.()
