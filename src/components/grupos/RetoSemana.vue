<template>
  <SeccionGrupo v-if="reto" titulo="Reto de la semana" :detalle="reto.titulo" data-seccion="reto">
    <template #icono><GrupoIcono name="medal" class="h-5 w-5" /></template>
    <template #fin><span class="sk-chip shrink-0" :class="reto.cumplido ? 'sk-chip-accent' : ''">{{ reto.cumplido ? 'Conseguido' : (reto.diasRestantes === 1 ? 'Último día' : `${reto.diasRestantes} días`) }}</span></template>
    <div class="mt-3 h-2.5 overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" :aria-label="reto.titulo" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(reto.progreso * 100)">
      <div class="h-full rounded-full bg-brand-400 transition-[width] duration-700" :style="{ width: `${reto.progreso * 100}%` }" />
    </div>
    <p class="mt-1.5 text-[11px] tabular-nums text-slate-300">{{ cifra(reto.hecho) }} de {{ reto.meta }} {{ reto.unidad }}</p>
    <ul class="mt-2.5 flex flex-wrap gap-1.5">
      <li v-for="a in reto.aportes" :key="a.uid" class="sk-chip max-w-full"><span class="truncate">{{ a.nombre }}</span><span class="shrink-0 font-bold text-brand-300">{{ cifra(a.n) }}</span></li>
    </ul>
  </SeccionGrupo>
</template>

<script setup>
/** Un reto cooperativo, distinto cada semana (ver retoDeLaSemana). */
import SeccionGrupo from './SeccionGrupo.vue'
import GrupoIcono from './GrupoIcono.js'

defineProps({ reto: { type: Object, default: null } })
const cifra = n => Number(n).toLocaleString('es-ES', { maximumFractionDigits: 1 })
</script>
