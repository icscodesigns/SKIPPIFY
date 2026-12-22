/**
 * Historial de escucha completo: lo que ha registrado la app más lo importado del
 * archivo de Spotify, y lo que Inicio saca de él (hace un año y olvidadas).
 *
 * El importado se lee de IndexedDB una vez, y los cálculos (recorren todo) sólo
 * se rehacen si cambia el historial o el día, y con la app ociosa.
 */
import { computed, effectScope, ref, shallowRef, watch } from 'vue'
import { useEventStore } from '@/stores/events'
import { borrarImportado, guardarImportado, leerImportado } from '@/lib/historialDb'
import { esImportadoValido, importarArchivos } from '@/lib/historialSpotify'
import { calcularHaceUnAno } from '@/lib/haceUnAno'
import { cancionesOlvidadas } from '@/lib/redescubrimiento'
import { numeroDiaLocal } from '@/lib/wrapped'
import { registrarFuente } from '@/lib/fuentesMacro'

const importado = shallowRef(null)
const cargado = ref(false)
const importando = ref(null) // { hechos, total }
const errorImportar = ref('')
const olvidadas = shallowRef(null)
const haceUnAno = shallowRef(null) // { semana, dia }
const dia = ref(numeroDiaLocal(new Date()))
let carga = null
let iniciado = false

function cargar () {
  if (!carga) {
    carga = (typeof indexedDB === 'undefined' ? Promise.resolve(null) : leerImportado())
      .then(d => { if (esImportadoValido(d)) importado.value = d })
      .catch(() => { /* sin almacén: se usa sólo lo de la app */ })
      .finally(() => { cargado.value = true })
  }
  return carga
}

function calcular () {
  const { events } = useEventStore()
  const ahora = Date.now()
  olvidadas.value = cancionesOlvidadas(events.value, importado.value, ahora)
  haceUnAno.value = {
    semana: calcularHaceUnAno(events.value, importado.value, ahora, 'semana'),
    dia: calcularHaceUnAno(events.value, importado.value, ahora, 'dia')
  }
}

/** Para las macros: los datos al día aunque Inicio no se haya abierto. */
async function alDia () {
  await cargar()
  calcular()
}

const comoTema = c => ({ track: c.titulo, artist: c.artista, uri: c.uri })
registrarFuente('olvidadas', async () => { await alDia(); return olvidadas.value.slice(0, 20).map(comoTema) })
registrarFuente('hace_un_ano', async () => { await alDia(); return haceUnAno.value.semana.canciones.slice(0, 30).map(comoTema) })

function iniciar () {
  if (iniciado) return
  iniciado = true
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    cargado.value = true
    calcular()
    return
  }
  const { events } = useEventStore()
  const tic = () => { dia.value = numeroDiaLocal(new Date()) }
  setInterval(tic, 5 * 60_000)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tic() })

  effectScope(true).run(() => {
    const firma = computed(() => {
      const l = events.value
      return `${l.length}|${l[0]?.played_at || ''}|${l[l.length - 1]?.played_at || ''}`
    })
    let pendiente = null
    const programar = (espera) => {
      clearTimeout(pendiente)
      pendiente = setTimeout(async () => {
        await cargar()
        if (typeof requestIdleCallback === 'function') requestIdleCallback(calcular, { timeout: 1500 })
        else calcular()
      }, espera)
    }
    programar(2000)
    watch([firma, dia], () => programar(800))
    watch(importado, () => programar(0))
  })
}

/** Lee los archivos elegidos y los suma a lo ya importado. Devuelve si ha ido bien. */
async function importar (archivos) {
  if (importando.value) return false
  errorImportar.value = ''
  importando.value = { hechos: 0, total: 0 }
  try {
    await cargar()
    const datos = await importarArchivos(archivos, {
      previo: importado.value,
      avance: (hechos, total) => { importando.value = { hechos, total } }
    })
    await guardarImportado(datos)
    importado.value = datos
    return true
  } catch (e) {
    errorImportar.value = e?.name === 'QuotaExceededError'
      ? 'No hay espacio en el móvil para guardar el historial.'
      : (e?.message || 'No se ha podido leer el archivo.')
    return false
  } finally {
    importando.value = null
  }
}

async function borrar () {
  await borrarImportado()
  importado.value = null
}

export function useHistorial () {
  iniciar()
  return {
    importado, cargado, importando, errorImportar, olvidadas, haceUnAno, dia, importar, borrar,
    resumen: computed(() => {
      const d = importado.value
      if (!d) return null
      return { escuchas: d.seg.length, desde: d.seg[0] * 1000, hasta: d.hasta * 1000 }
    })
  }
}
