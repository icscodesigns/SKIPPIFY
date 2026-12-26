/**
 * Borrar todos mis datos: sale de los grupos (retirando de ellos lo propio) y
 * deja la app como recién instalada.
 *
 * El borrado lo hace Android entero en vez de ir almacén por almacén: así no se
 * queda atrás nada de lo que guardan el motor, los widgets o la WebView.
 */
import { ref } from 'vue'
import { useEventStore } from '@/stores/events'
import { useLocalLeague } from '@/composables/useLocalLeague'

const ocupado = ref(false)
const error = ref('')

async function vaciarNavegador () {
  // Antes que nada: el historial se vuelca al cerrar la página y reaparecería.
  useEventStore().clearEvents()
  localStorage.clear()
  for (const { name } of await (indexedDB.databases?.() ?? [])) indexedDB.deleteDatabase(name)
  window.location.reload()
}

async function borrarTodo () {
  if (ocupado.value) return
  ocupado.value = true
  error.value = ''
  try {
    const { groups, leaveGroup } = useLocalLeague()
    const grupos = [...groups.value]
    // Al salir se pierde la llave del grupo: sin red no habría segunda oportunidad.
    if (grupos.length && navigator.onLine === false) {
      error.value = 'Sin conexión no se pueden retirar tus datos de los grupos. Conéctate e inténtalo otra vez.'
      return
    }
    const sinRetirar = []
    for (const g of grupos) {
      if (!await leaveGroup(g.groupId)) sinRetirar.push(g.name)
    }
    if (sinRetirar.length) {
      error.value = `Has salido, pero no se han podido retirar tus datos de: ${sinRetirar.join(', ')}. Pide a un administrador que te expulse. En este móvil aún no se ha borrado nada más: pulsa otra vez para terminar.`
      return
    }
    const NL = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NotifListener : null
    if (NL) await NL.borrarTodosLosDatos()
    else await vaciarNavegador()
  } catch {
    error.value = 'No se han podido borrar los datos. Inténtalo otra vez, o hazlo desde Ajustes de Android › Aplicaciones › Skippify › Almacenamiento.'
  } finally {
    ocupado.value = false
  }
}

export function useBorrarDatos () {
  return { ocupado, error, borrarTodo }
}
