<template>
  <section class="sk-card flex flex-col gap-4 p-5" data-como-escuchas>
    <h2 class="sk-title">Cómo escuchas</h2>
    <ul class="grid grid-cols-3 gap-2">
      <li v-for="a in aros" :key="a.id" class="flex min-w-0 flex-col items-center gap-1.5 text-center" :data-aro="a.id">
        <Aro :valor="a.valor" :color="a.color" class="w-full max-w-[92px]">
          <span class="whitespace-nowrap text-xl font-black leading-none tracking-[-0.03em] text-white max-[389px]:text-base">{{ a.centro }}</span>
        </Aro>
        <span class="text-sm font-extrabold leading-tight text-white">{{ a.nombre }}</span>
        <span class="text-[13px] leading-snug text-slate-400">{{ a.pie }}</span>
      </li>
    </ul>
  </section>
</template>

<script setup>
/**
 * «Cómo escuchas»: variedad y repetidas saltadas de los últimos 30 días, y cuánto
 * dura de media una sesión en el último año.
 *
 *  - Variedad: % de canciones iniciadas que no eran duplicadas.
 *      iniciadas = escuchas registradas (30 d) + duplicadas saltadas (30 d)
 *      variedad  = (iniciadas − duplicadas detectadas) / iniciadas
 *  - Saltadas: % de las duplicadas detectadas que se saltaron.
 *      saltadas % = saltadas / duplicadas detectadas   (y el recuento «X de Y»)
 *
 * Las duplicadas y saltadas las cuenta el motor nativo (useDuplicateStats); las
 * escuchas, el historial (useAnalytics). Sin dato del motor se pinta «—».
 */
import { computed, onMounted } from 'vue'
import Aro from '@/components/visual/Aro.vue'
import { useAnalytics } from '@/composables/useAnalytics'
import { useDuplicateStats } from '@/composables/useDuplicateStats'
import { calcularVariedad, calcularExclusividad } from '@/lib/inicioStats'

const { last30Events, sessionsYear } = useAnalytics()
const { refresh, monthDuplicates, monthSkipped, hasData } = useDuplicateStats()

const variedad = computed(() => hasData.value
  ? calcularVariedad(last30Events.value.length, monthDuplicates.value, monthSkipped.value)
  : null)
const exclusividad = computed(() => hasData.value
  ? calcularExclusividad(monthDuplicates.value, monthSkipped.value)
  : null)

const minutosSesion = computed(() => Math.round(sessionsYear.value.averageMinutes || 0))

// Sin dato se pinta «—»: un 0 haría creer que el resultado es nulo cuando lo que
// pasa es que aún no hay con qué calcularlo.
const aros = computed(() => [
  {
    id: 'variedad', nombre: 'Variedad', color: '#a78bfa', valor: variedad.value || 0,
    centro: variedad.value === null ? '—' : `${variedad.value} %`,
    pie: variedad.value === null ? (hasData.value ? 'sin escuchas este mes' : 'aún sin datos') : 'sin repetir, este mes'
  },
  {
    id: 'saltadas', nombre: 'Saltadas', color: '#1ed760', valor: exclusividad.value || 0,
    centro: exclusividad.value === null ? '—' : `${exclusividad.value} %`,
    pie: exclusividad.value === null
      ? (hasData.value ? 'sin repetidas este mes' : 'aún sin datos')
      : `${monthSkipped.value} de ${monthDuplicates.value} repetidas`
  },
  {
    // Una hora de media llena el anillo.
    id: 'sesion', nombre: 'Sesión', color: '#4fb8ff', valor: minutosSesion.value / 60 * 100,
    centro: sessionsYear.value.count ? `${minutosSesion.value} min` : '—',
    pie: sessionsYear.value.count ? `de media en ${sessionsYear.value.count} este año` : 'aún sin sesiones'
  }
])

onMounted(refresh)
</script>
