<template>
  <div v-if="historia" class="mt-5 border-t border-white/[0.08] pt-4" data-historia-cancion>
    <h3 class="text-center text-xs font-bold text-slate-200">Tu historia con esta canción</h3>

    <p v-if="!historia.previas" class="mt-1.5 text-center text-xs leading-relaxed text-slate-400" data-historia-primera>
      {{ importado ? 'Es la primera vez que la oyes.' : 'Es la primera vez que la oyes desde que usas Skippify.' }}
    </p>
    <dl v-else class="mt-2.5 grid grid-cols-1 gap-2 min-[300px]:grid-cols-2">
      <div class="flex min-w-0 flex-col rounded-xl bg-black/25 px-3 py-2.5 text-center">
        <dt class="text-[11px] leading-snug text-slate-400">{{ importado ? 'La oíste por primera vez' : 'Primera vez en Skippify' }}</dt>
        <dd class="mt-auto pt-0.5 text-sm font-extrabold leading-snug text-white">{{ fecha(historia.primera) }}</dd>
      </div>
      <div class="flex min-w-0 flex-col rounded-xl bg-black/25 px-3 py-2.5 text-center">
        <dt class="text-[11px] leading-snug text-slate-400">Con esta, la has oído</dt>
        <dd class="mt-auto pt-0.5 text-sm font-extrabold leading-snug text-white">{{ (historia.previas + 1).toLocaleString('es-ES') }} veces</dd>
      </div>
    </dl>

    <div v-if="amigos.length" class="mt-2 flex min-w-0 items-center justify-center gap-2.5 rounded-xl bg-black/25 px-3 py-2.5" data-historia-grupo>
      <Avatares :personas="amigos" />
      <p class="min-w-0 text-xs leading-snug text-slate-300 [overflow-wrap:anywhere]">{{ textoAmigos }}</p>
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
