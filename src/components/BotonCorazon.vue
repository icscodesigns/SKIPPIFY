<template>
  <button
    type="button"
    class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:opacity-60"
    :class="[
      conectada ? '' : 'sk-bloqueado !bg-transparent',
      destacado && conectada ? 'bg-black/30 hover:bg-black/45' : 'hover:bg-white/[0.08]',
      si ? 'text-brand-400' : (destacado ? 'text-white' : 'text-slate-400')
    ]"
    :disabled="ocupada({ track, artist })"
    :aria-pressed="conectada ? si : undefined"
    :aria-label="nombreAccesible"
    :title="nombreAccesible"
    :data-bloqueado="conectada ? undefined : ''"
    data-corazon
    @click="pulsar"
  >
    <svg
      viewBox="0 0 24 24" :class="destacado ? 'h-6 w-6' : 'h-5 w-5'" :fill="si ? 'currentColor' : 'none'"
      stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
    >
      <!-- Guardada, el corazón entero y relleno; si no, el que suma. -->
      <path v-if="si" d="M12 20C7.6 16.7 3.7 13.4 3.3 9.3C3 6.2 5.1 4.2 7.7 4.2C9.5 4.2 11 5.2 12 6.9C13 5.2 14.5 4.2 16.3 4.2C18.9 4.2 21 6.2 20.7 9.3C20.3 13.4 16.4 16.7 12 20Z" />
      <template v-else><path d="M11.5 19.5C7.3 16.2 3.7 13 3.4 9.4 3.1 6.4 5.2 4.5 7.6 4.5c1.9 0 3.5 1.1 4.4 2.9.9-1.8 2.5-2.9 4.4-2.9 2.3 0 4.3 1.8 4.2 4.6" /><path d="M17.5 13v6.5" /><path d="M14.25 16.25h6.5" /></template>
    </svg>
    <CandadoIcon v-if="!conectada" class="absolute bottom-1.5 right-1.5 h-3.5 w-3.5 rounded-full bg-ink-600 p-px" />
  </button>
</template>

<script setup>
/** «Me gusta» de Spotify para una canción. Bloqueado (con candado) sin cuenta. */
import { computed } from 'vue'
import CandadoIcon from '@/components/CandadoIcon.vue'
import { useCorazon } from '@/composables/useCorazon'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'

const props = defineProps({
  track: { type: String, required: true },
  artist: { type: String, default: '' },
  /** Versión grande, la de «Reproducción actual». */
  destacado: { type: Boolean, default: false }
})
const { conectada, guardada, alternar, ocupada } = useCorazon()
const { pedirCuenta } = useAccionesSpotify()

const si = computed(() => guardada(props) === true)
const nombreAccesible = computed(() => {
  if (!conectada.value) return `Me gusta: ${props.track}. Bloqueado: vincula tu cuenta de Spotify`
  return si.value ? `Quitar «${props.track}» de Tus me gusta` : `Guardar «${props.track}» en Tus me gusta`
})

function pulsar () {
  if (conectada.value) void alternar({ track: props.track, artist: props.artist })
  else void pedirCuenta()
}
</script>
