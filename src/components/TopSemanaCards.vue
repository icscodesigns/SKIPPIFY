<template>
  <section class="grid grid-cols-2 gap-3">
    <button
      type="button"
      class="flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-card p-4 text-left text-tinta transition-transform duration-150 active:scale-[0.98]"
      :class="cancion ? '' : 'bg-ink-700 !text-white'"
      :style="cancion ? { background: aclarar(colorDe(cancion.artist), 0.5) } : undefined"
      data-top-cancion
      :aria-label="etiquetaCancion"
      @click="irAEstadisticas"
    >
      <span class="text-[13px] font-extrabold leading-tight">Canción de la semana</span>
      <Disco :artista="cancion?.artist || ''" class="h-auto w-full max-w-[104px] self-center" />
      <template v-if="cancion">
        <span class="line-clamp-2 text-[19px] font-black leading-[1.1] tracking-[-0.02em] [overflow-wrap:anywhere]">{{ cancion.track }}</span>
        <span class="mt-auto min-w-0 text-[13px] font-bold leading-snug"><span class="line-clamp-1 font-semibold [overflow-wrap:anywhere]">{{ cancion.artist }}</span>{{ veces(cancion.count) }}</span>
      </template>
      <span v-else class="text-[13px] font-semibold leading-snug text-slate-400">Escucha música esta semana y aparecerá aquí</span>
    </button>

    <button
      type="button"
      class="flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-card p-4 text-left text-tinta transition-transform duration-150 active:scale-[0.98]"
      :class="artista ? '' : 'bg-ink-700 !text-white'"
      :style="artista ? { background: aclarar(colorDe(artista.artist), 0.5) } : undefined"
      data-top-artista
      :aria-label="etiquetaArtista"
      @click="irAEstadisticas"
    >
      <span class="text-[13px] font-extrabold leading-tight">Artista de la semana</span>
      <Disco :artista="artista?.artist || ''" class="h-auto w-full max-w-[104px] self-center" />
      <template v-if="artista">
        <span class="line-clamp-2 text-[19px] font-black leading-[1.1] tracking-[-0.02em] [overflow-wrap:anywhere]">{{ artista.artist }}</span>
        <span class="mt-auto min-w-0 text-[13px] font-bold leading-snug">{{ veces(artista.count) }}</span>
      </template>
      <span v-else class="text-[13px] font-semibold leading-snug text-slate-400">Escucha música esta semana y aparecerá aquí</span>
    </button>
  </section>
</template>

<script setup>
/**
 * Carteles «Canción de la semana» y «Artista de la semana».
 *
 * «Semana» es la misma que usan los demás carteles de Inicio: los últimos 7
 * días (`weekEvents` de useAnalytics). El recuento es el número de escuchas
 * registradas en esa semana. Pulsar cualquiera lleva a la pestaña Estadísticas.
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import Disco from '@/components/visual/Disco.vue'
import { aclarar, colorDe } from '@/lib/colores'
import { useAnalytics } from '@/composables/useAnalytics'
import { cancionTop, artistaTop } from '@/lib/inicioStats'

const router = useRouter()
const { weekEvents } = useAnalytics()

const cancion = computed(() => cancionTop(weekEvents.value))
const artista = computed(() => artistaTop(weekEvents.value))

function veces (n) {
  return n === 1 ? '1 vez' : `${n} veces`
}

const etiquetaCancion = computed(() => cancion.value
  ? `Canción de la semana: ${cancion.value.track}, ${veces(cancion.value.count)}. Abrir estadísticas`
  : 'Canción de la semana: sin datos. Abrir estadísticas')
const etiquetaArtista = computed(() => artista.value
  ? `Artista de la semana: ${artista.value.artist}, ${veces(artista.value.count)}. Abrir estadísticas`
  : 'Artista de la semana: sin datos. Abrir estadísticas')

function irAEstadisticas () {
  router.push('/stats')
}
</script>
