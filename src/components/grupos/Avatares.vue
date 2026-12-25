<template>
  <span class="flex shrink-0 items-center" role="img" :aria-label="personas.map(p => p.nombre).join(', ')" :title="personas.map(p => `${p.nombre}${p.n ? `: ${p.n}` : ''}`).join(' · ')">
    <Avatar v-for="(p, i) in personas.slice(0, 3)" :key="p.uid || p.nombre" :nombre="p.nombre" class="h-7 w-7 text-xs ring-2 ring-ink-700" :class="i ? '-ml-1.5' : ''" />
    <span v-if="personas.length > 3" class="ml-1 text-xs font-bold text-slate-400" aria-hidden="true">+{{ personas.length - 3 }}</span>
  </span>
</template>

<script setup>
import Avatar from '@/components/visual/Avatar.vue'

/** personas: [{ uid?, nombre, n? }] */
defineProps({ personas: { type: Array, required: true } })
</script>
