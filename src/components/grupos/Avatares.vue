<template>
  <span class="flex shrink-0 items-center" role="img" :aria-label="personas.map(p => p.nombre).join(', ')" :title="personas.map(p => `${p.nombre}${p.n ? `: ${p.n}` : ''}`).join(' · ')">
    <span
      v-for="(p, i) in personas.slice(0, 3)" :key="p.uid || p.nombre" aria-hidden="true"
      class="flex h-6 w-6 items-center justify-center rounded-full bg-[#3a3a3a] text-[10px] font-bold text-slate-100 ring-2 ring-[#1c1c1c]" :class="i ? '-ml-1' : ''"
    >{{ inicialDe(p.nombre) }}</span>
    <span v-if="personas.length > 3" class="ml-1 text-[10px] font-bold text-slate-400" aria-hidden="true">+{{ personas.length - 3 }}</span>
  </span>
</template>

<script setup>
import { inicialDe } from '@/lib/gruposResumen'

/** personas: [{ uid?, nombre, n? }] */
defineProps({ personas: { type: Array, required: true } })
</script>
