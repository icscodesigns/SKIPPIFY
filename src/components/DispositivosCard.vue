<template>
  <section class="sk-card flex flex-col gap-4 p-5" data-dispositivos>
    <header class="flex items-center justify-between gap-2">
      <h2 class="sk-title min-w-0">Dónde escuchas</h2>
      <span class="sk-chip shrink-0">{{ DIAS_DISPOSITIVOS }} días</span>
    </header>

    <div class="grid grid-cols-2 gap-3">
      <div v-for="d in lados" :key="d.id" class="flex min-w-0 flex-col items-center gap-1 text-center" v-bind="{ [`data-disp-${d.id}`]: '' }">
        <Tesela :tono="d.tono" tam="l"><StatIcon :name="d.icono" /></Tesela>
        <p class="mt-1.5 text-[26px] font-black leading-none tracking-[-0.03em] tabular-nums text-white">{{ vacio ? '—' : `${d.pct} %` }}</p>
        <p class="text-sm font-bold leading-tight text-white">{{ d.nombre }}</p>
        <p class="text-[13px] leading-snug text-slate-400">{{ d.detalle }}</p>
      </div>
    </div>

    <!-- Barra proporcional: verde = este dispositivo, azul = otros. -->
    <div
      class="flex h-[22px] w-full gap-1"
      role="img"
      :aria-label="vacio ? 'Sin escuchas en los últimos 30 días' : `Este dispositivo ${reparto.pctEste} %, otros dispositivos ${reparto.pctOtros} %`"
    >
      <div v-if="vacio" class="h-full w-full rounded-full bg-white/[0.08]" />
      <div v-if="!vacio && reparto.pctEste > 0" class="h-full min-w-[12px] rounded-full bg-brand-400" :style="{ flex: `${reparto.pctEste} 1 0` }" data-barra-este />
      <div v-if="!vacio && reparto.pctOtros > 0" class="h-full min-w-[12px] rounded-full bg-sky-400" :style="{ flex: `${reparto.pctOtros} 1 0` }" data-barra-otros />
    </div>

    <p v-if="vacio" class="text-[13px] leading-snug text-slate-400">Aún no hay escuchas en los últimos {{ DIAS_DISPOSITIVOS }} días.</p>
    <p v-else-if="!reparto.hayApi" class="text-[13px] leading-snug text-slate-400" data-disp-pista>
      Vincula tu cuenta de Spotify en Inicio para registrar también lo que escuchas en otros dispositivos.
    </p>
  </section>
</template>

<script setup>
/**
 * Reparto de las escuchas entre «este dispositivo» y «otros dispositivos» en los
 * últimos 30 días. Se apoya en `source` de cada evento: `notification` y
 * `notification_background` (o sin fuente) = este dispositivo; `spotify_api` =
 * otros (la lectura por API sólo añade lo que el móvil no llegó a ver). El
 * porcentaje principal es de escuchas; el de tiempo va en la descripción.
 */
import { computed } from 'vue'
import StatIcon from '@/components/StatIcon.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useEventStore } from '@/stores/events'
import { DIAS_DISPOSITIVOS, formatearDuracion, repartoDispositivos } from '@/lib/wrapped'

const { events } = useEventStore()

const props = defineProps({
  /** Reloj compartido de la vista, para que el periodo avance con la app abierta. */
  ahora: { type: Number, default: () => Date.now() }
})

const reparto = computed(() => repartoDispositivos(events.value, props.ahora))
const vacio = computed(() => reparto.value.vacio)

function describir (bolsa, pctTiempo) {
  const n = bolsa.count
  const base = `${n} ${n === 1 ? 'escucha' : 'escuchas'}`
  if (!bolsa.ms) return base
  const t = formatearDuracion(bolsa.ms)
  return pctTiempo === null ? `${base} · ${t}` : `${base} · ${t} (${pctTiempo} % del tiempo)`
}

const lados = computed(() => {
  const r = reparto.value
  const detalle = (bolsa, pct) => (vacio.value ? 'Sin escuchas registradas' : describir(bolsa, pct))
  return [
    { id: 'este', nombre: 'Este dispositivo', icono: 'movil', tono: 'brand', pct: r.pctEste, detalle: detalle(r.este, r.pctEsteTiempo) },
    { id: 'otros', nombre: 'Otros dispositivos', icono: 'otros', tono: 'sky', pct: r.pctOtros, detalle: detalle(r.otros, r.pctOtrosTiempo) }
  ]
})
</script>
