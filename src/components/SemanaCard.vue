<template>
  <section class="sk-card flex flex-col gap-4 p-5" data-semana>
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="sk-title">Tu semana</h2>
      <span v-if="racha" class="inline-flex items-center gap-1.5 rounded-full bg-amber-400/[0.16] px-3 py-1.5 text-[13px] font-bold text-amber-400" data-semana-racha>
        <StatIcon name="racha" class="h-4 w-4" />{{ racha === 1 ? '1 día' : `${racha} días` }} de racha
      </span>
    </header>

    <Barras class="h-36" :valores="chartData.data" :etiquetas="dias.map(d => d.inicial)" :titulos="dias.map(d => d.titulo)" :destacada="mejor" cifras />

    <div class="flex flex-wrap gap-3">
      <div v-for="m in metricas" :key="m.id" class="sk-well flex-[1_1_7rem] p-3.5 max-[359px]:p-3" :data-metrica="m.id">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2 max-[359px]:gap-x-2">
          <Tesela :tono="m.tono" tam="s"><StatIcon :name="m.icono" /></Tesela>
          <div class="flex-1">
            <p class="sk-cifra">{{ m.valor }}</p>
            <p class="mt-1 text-[13px] font-semibold leading-none text-slate-400">{{ m.nombre }}</p>
          </div>
        </div>
        <p class="mt-2.5 text-[13px] font-bold leading-snug" :class="m.cambio === null ? 'text-slate-400' : m.cambio < 0 ? 'text-rose-300' : 'text-brand-300'">
          <template v-if="m.cambio === null">Primera semana</template>
          <template v-else-if="!m.cambio">Igual que la anterior</template>
          <template v-else><span aria-hidden="true">{{ m.cambio < 0 ? '▼' : '▲' }}</span> {{ Math.abs(m.cambio) }} % {{ m.cambio < 0 ? 'menos' : 'más' }}</template>
        </p>
      </div>
    </div>
  </section>
</template>

<script setup>
/**
 * «Tu semana»: escuchas de los últimos 7 días, racha, y canciones y artistas
 * distintos comparados con los 7 días anteriores. Sin semana anterior no hay
 * porcentaje posible y se dice, en vez de fingir un +100 %.
 */
import { computed } from 'vue'
import Barras from '@/components/visual/Barras.vue'
import StatIcon from '@/components/StatIcon.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useAnalytics } from '@/composables/useAnalytics'
import { useEventStore } from '@/stores/events'
import { calcularRacha } from '@/lib/wrapped'

const { events } = useEventStore()
const { chartData, kpiTracks, kpiArtists, kpiTracksChangePct, kpiArtistsChangePct } = useAnalytics()

const racha = computed(() => (chartData.value, calcularRacha(events.value).current))
const dias = computed(() => chartData.value.data.map((n, i, lista) => {
  const hoy = new Date()
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (lista.length - 1 - i), 12)
  return {
    inicial: 'DLMXJVS'[d.getDay()],
    titulo: `${d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}: ${n} ${n === 1 ? 'escucha' : 'escuchas'}`
  }
}))
const mejor = computed(() => {
  const max = Math.max(...chartData.value.data)
  return max ? chartData.value.data.lastIndexOf(max) : -1
})
const metricas = computed(() => [
  { id: 'canciones', nombre: 'canciones', icono: 'cancion', tono: 'sky', valor: kpiTracks.value, cambio: kpiTracksChangePct.value },
  { id: 'artistas', nombre: 'artistas', icono: 'artista', tono: 'violet', valor: kpiArtists.value, cambio: kpiArtistsChangePct.value }
])
</script>
