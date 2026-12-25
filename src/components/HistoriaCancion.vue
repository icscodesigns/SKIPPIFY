<template>
  <div v-if="historia" class="flex w-full flex-col gap-3" data-historia-cancion>
    <h3 class="sr-only">Tu historia con esta canción</h3>

    <p v-if="!historia.previas" class="text-center text-sm font-semibold text-white/85" data-historia-primera>
      {{ importado ? 'Es la primera vez que la oyes.' : 'Es la primera vez que la oyes desde que usas Skippify.' }}
    </p>
    <template v-else>
      <!-- Escuchas de los 12 últimos meses, el actual en blanco. -->
      <div class="flex h-11 items-end gap-[5px]" role="img" :aria-label="descripcionMeses">
        <span
          v-for="(n, i) in historia.meses" :key="i" class="min-w-0 flex-1 rounded-[5px]" :title="tituloMes(n, i)"
          :class="i === historia.meses.length - 1 ? 'bg-white' : 'bg-white/35'" :style="{ height: n ? `${Math.max(16, n / maximo * 100)}%` : '4px' }"
        />
      </div>
      <dl class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[13px]">
        <div class="flex min-w-0 flex-wrap gap-x-1 text-white/80">
          <dt>{{ importado ? 'La oíste por primera vez' : 'Primera vez en Skippify' }}</dt>
          <dd class="font-bold">{{ fecha(historia.primera) }}</dd>
        </div>
        <div class="flex min-w-0 flex-wrap gap-x-1 font-extrabold text-white">
          <dt>Con esta, la has oído</dt>
          <dd>{{ (historia.previas + 1).toLocaleString('es-ES') }} veces</dd>
        </div>
      </dl>
    </template>

    <div v-if="amigos.length" class="flex min-w-0 items-center gap-2.5 rounded-2xl bg-black/25 px-3 py-2.5" data-historia-grupo>
      <Avatares :personas="amigos" />
      <p class="min-w-0 text-[13px] leading-snug text-white/90 [overflow-wrap:anywhere]">{{ textoAmigos }}</p>
    </div>
  </div>
</template>

<script setup>
/**
 * Cuándo oíste por primera vez la canción que suena, cuántas veces y quién de tus
 * grupos la oye también. Recorre todo el historial, así que sólo se calcula al
 * cambiar de canción (o al llegar datos nuevos) y con la app ociosa.
 */
import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'
import Avatares from '@/components/grupos/Avatares.vue'
import { useEventStore } from '@/stores/events'
import { useHistorial } from '@/composables/useHistorial'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { historiaDe } from '@/lib/historiaCancion'

const props = defineProps({
  track: { type: String, required: true },
  artist: { type: String, default: '' },
  durationMs: { type: Number, default: 0 }
})
const { events } = useEventStore()
const { importado, cargado } = useHistorial()
const { quienOye, lastSyncByGroup } = useLocalLeague()

const historia = shallowRef(null)
const amigos = shallowRef([])
let pendiente = null

function calcular () {
  if (!cargado.value) return
  historia.value = historiaDe(props, events.value, importado.value)
  amigos.value = quienOye(props.track, props.artist)
}
watch(() => `${props.track}|${props.artist}`, () => { historia.value = null; amigos.value = [] })
watch(() => [props.track, props.artist, cargado.value, importado.value, events.value.length, Object.values(lastSyncByGroup).join()], () => {
  clearTimeout(pendiente)
  pendiente = setTimeout(calcular, 300)
}, { immediate: true })
onBeforeUnmount(() => clearTimeout(pendiente))

const maximo = computed(() => Math.max(1, ...(historia.value?.meses || [])))
function tituloMes (n, i) {
  const hoy = new Date()
  const mes = new Date(hoy.getFullYear(), hoy.getMonth() - (historia.value.meses.length - 1 - i), 1)
  return `${mes.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}: ${veces(n)}`
}
const descripcionMeses = computed(() => historia.value.meses.map(tituloMes).join('. '))
const fecha = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
const veces = n => `${n} ${n === 1 ? 'vez' : 'veces'}`
/** «Ana la ha oído 12 veces y Bea, 3, en los últimos 40 días.» */
const textoAmigos = computed(() => {
  const [a, b, ...resto] = amigos.value
  if (!a) return ''
  const otros = resto.length ? ` y ${resto.length} más del grupo` : ''
  return `${a.nombre} la ha oído ${veces(a.n)}${b ? `${resto.length ? ',' : ' y'} ${b.nombre}, ${b.n}` : ''}${otros}, en los últimos 40 días.`
})
</script>
