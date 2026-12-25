<template>
  <section class="sk-card flex flex-col gap-4 p-5" data-reloj-musical>
    <h2 class="sk-title">Tu reloj musical</h2>
    <div class="sk-segment -mx-3 !w-auto !flex-nowrap !gap-0 !p-0.5" role="group" aria-label="Día de la semana">
      <button
        v-for="(d, i) in DIAS" :key="d.nombre" type="button" class="sk-segment-item !px-0" :class="dia === i ? 'sk-segment-item-active' : ''"
        :aria-label="d.nombre" :aria-pressed="dia === i" :title="d.nombre" @click="dia = dia === i ? -1 : i"
      >{{ d.inicial }}</button>
    </div>

    <div class="relative mx-auto aspect-square w-full max-w-[300px]">
      <svg viewBox="0 0 300 300" class="h-full w-full" role="img" :aria-label="descripcion">
        <line
          v-for="h in horas" :key="h.hora" x1="150" y1="78" x2="150" :y2="78 - h.largo" :stroke="h.color" stroke-width="11" stroke-linecap="round"
          :transform="`rotate(${h.hora * 15} 150 150)`"
        ><title>{{ h.titulo }}</title></line>
        <text v-for="r in ROTULOS" :key="r[2]" :x="r[0]" :y="r[1]" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">{{ r[2] }}</text>
      </svg>
      <StatIcon name="sesion" class="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 text-amber-400" />
    </div>

    <p class="text-center text-base font-extrabold leading-snug text-white">{{ puntas.length ? textoPuntas : 'Sin escuchas' }}</p>
    <div class="flex items-center justify-center">
      <button v-if="dia >= 0" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="dia = -1">Ver toda la semana</button>
      <p v-else class="text-[13px] text-slate-400">Toda la semana, en los últimos 12 meses</p>
    </div>
  </section>
</template>

<script setup>
/**
 * «Tu reloj musical»: cuánto suena a cada hora, en una esfera de 24 h, de toda la
 * semana o de un día. Las tres horas con más tiempo van en amarillo.
 */
import { computed, ref } from 'vue'
import StatIcon from '@/components/StatIcon.vue'
import { useEventStore } from '@/stores/events'
import { formatearDuracion, msDeEvento } from '@/lib/wrapped'

const props = defineProps({
  /** Reloj de la vista, para que el periodo avance con la app abierta. */
  ahora: { type: Number, default: () => Date.now() }
})

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((nombre, i) => ({ nombre, inicial: 'LMXJVSD'[i] }))
const ROTULOS = [[150, 102, '0 h'], [196, 155, '6 h'], [150, 208, '12 h'], [104, 155, '18 h']]
const PUNTAS = 3

const { events } = useEventStore()
/** 0 = lunes; -1, toda la semana. */
const dia = ref(-1)

/** Tiempo por día de la semana y hora de los últimos 12 meses, en ms. */
const matriz = computed(() => {
  const m = Array.from({ length: 7 }, () => new Array(24).fill(0))
  const corte = props.ahora - 365 * 86400000
  for (const e of events.value) {
    const d = new Date(e.played_at)
    if (!(d.getTime() >= corte)) continue
    const ms = msDeEvento(e)
    if (ms > 0) m[(d.getDay() + 6) % 7][d.getHours()] += ms
  }
  return m
})
const totales = computed(() => (dia.value >= 0
  ? matriz.value[dia.value]
  : matriz.value.reduce((suma, fila) => suma.map((v, h) => v + fila[h]), new Array(24).fill(0))))
const puntas = computed(() => totales.value
  .map((ms, hora) => ({ ms, hora }))
  .filter(h => h.ms > 0)
  .sort((a, b) => b.ms - a.ms)
  .slice(0, PUNTAS)
  .map(h => h.hora))

const horas = computed(() => {
  const max = Math.max(...totales.value)
  return totales.value.map((ms, hora) => ({
    hora,
    largo: max ? ms / max * 64 : 0,
    // Amarillo, las punta; azul, de día; violeta, de noche.
    color: !ms ? 'rgba(255,255,255,0.12)' : puntas.value.includes(hora) ? '#f7c948' : hora > 6 && hora < 20 ? '#4fb8ff' : '#a78bfa',
    titulo: `${hora}:00: ${formatearDuracion(ms)}`
  }))
})
const textoPuntas = computed(() => {
  const l = puntas.value.map(h => `${h}:00`)
  return l.length === 1 ? `Hora punta: ${l[0]}` : `Horas punta: ${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`
})
const descripcion = computed(() => `Tiempo de escucha por hora. ${horas.value.filter(h => h.largo).map(h => h.titulo).join('. ')}`)
</script>
