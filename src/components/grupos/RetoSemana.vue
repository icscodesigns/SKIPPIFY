<template>
  <section v-if="reto" class="sk-card flex items-center gap-4 p-5 max-[359px]:flex-col max-[359px]:items-stretch max-[359px]:p-4" data-seccion="reto">
    <div class="relative w-[132px] shrink-0 max-[359px]:mx-auto" role="progressbar" :aria-label="reto.titulo" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(reto.progreso * 100)">
      <svg viewBox="0 0 132 132" class="block w-full -rotate-90" aria-hidden="true">
        <circle cx="66" cy="66" r="56" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="18" />
        <circle v-for="t in tramos" :key="t.uid" cx="66" cy="66" r="56" fill="none" :stroke="colorPersona(t.nombre)" stroke-width="18" pathLength="100" :stroke-dasharray="`${t.parte} 200`" :stroke-dashoffset="-t.desde" />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
        <GrupoIcono v-if="reto.cumplido" name="check" class="mb-0.5 h-5 w-5 text-brand-400" />
        <p class="text-2xl font-black leading-none text-white tabular-nums">{{ cifra(reto.hecho) }}</p>
        <p class="mt-0.5 text-[13px] font-bold leading-none text-slate-400">de {{ reto.meta }} {{ reto.unidad === 'horas' ? 'h' : '' }}</p>
      </div>
    </div>
    <div class="min-w-0 flex-1">
      <h3 class="sk-title">Reto de la semana</h3>
      <p class="mt-1 text-[15px] font-semibold leading-snug text-slate-400">{{ reto.titulo }}</p>
      <p class="mt-2"><span class="sk-chip" :class="reto.cumplido ? 'sk-chip-accent' : ''">{{ reto.cumplido ? 'Conseguido' : (reto.diasRestantes === 1 ? 'Último día' : `Quedan ${reto.diasRestantes} días`) }}</span></p>
      <ul class="mt-3 flex flex-wrap gap-x-3 gap-y-2">
        <li v-for="a in reto.aportes" :key="a.uid" class="flex items-center gap-1.5 text-[13px] font-bold text-white" :title="`${a.nombre}: ${cifra(a.n)} ${reto.unidad}`"><Avatar :nombre="a.nombre" class="h-7 w-7 text-xs" /><span class="sr-only">{{ a.nombre }}:</span>{{ cifra(a.n) }}</li>
      </ul>
    </div>
  </section>
</template>

<script setup>
/** Un reto cooperativo, distinto cada semana (ver retoDeLaSemana): lo que pone cada uno llena el anillo. */
import { computed, inject } from 'vue'
import GrupoIcono from './GrupoIcono.js'
import Avatar from '@/components/visual/Avatar.vue'
import { colorDe } from '@/lib/colores'

const props = defineProps({ reto: { type: Object, default: null } })
const colorPersona = inject('colorPersona', colorDe)
const cifra = n => Number(n).toLocaleString('es-ES', { maximumFractionDigits: 1 })

const tramos = computed(() => {
  const { aportes, progreso } = props.reto
  const total = aportes.reduce((s, a) => s + a.n, 0)
  let desde = 0
  return aportes.filter(a => a.n > 0).map(a => {
    const parte = a.n / total * progreso * 100
    const t = { uid: a.uid, nombre: a.nombre, parte, desde }
    desde += parte
    return t
  })
})
</script>
