/**
 * Etapas y récords para Estadísticas. Recorren todo el historial, así que sólo se
 * calculan con la pestaña abierta, con la app ociosa y si ha cambiado algo.
 */
import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'
import { useEventStore } from '@/stores/events'
import { useHistorial } from '@/composables/useHistorial'
import { calcularTrayectoria } from '@/lib/trayectoria'

/** null hasta el primer cálculo. */
const trayectoria = shallowRef(null)
let hecha = {}

export function useTrayectoria () {
  const { events } = useEventStore()
  const { importado, cargado, dia } = useHistorial()
  const firma = computed(() => {
    const l = events.value
    return `${l.length}|${l[0]?.played_at || ''}|${l[l.length - 1]?.played_at || ''}|${dia.value}`
  })

  let espera = null
  let ociosa = null
  function calcular () {
    if (!cargado.value || (hecha.firma === firma.value && hecha.importado === importado.value)) return
    hecha = { firma: firma.value, importado: importado.value }
    trayectoria.value = calcularTrayectoria(events.value, importado.value)
  }
  function programar () {
    if (typeof window === 'undefined') return calcular()
    clearTimeout(espera)
    espera = setTimeout(() => {
      if (typeof requestIdleCallback === 'function') ociosa = requestIdleCallback(calcular, { timeout: 1000 })
      else calcular()
    }, 200)
  }
  watch([firma, importado, cargado], programar, { immediate: true })
  onBeforeUnmount(() => {
    clearTimeout(espera)
    if (ociosa !== null) cancelIdleCallback(ociosa)
  })
  return { trayectoria }
}
