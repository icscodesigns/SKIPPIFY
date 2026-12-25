<template>
  <header class="flex items-center gap-3">
    <Tesela :tono="tono" :tam="tam"><slot name="icono" /></Tesela>
    <div class="min-w-0 flex-1">
      <h2 class="sk-title [overflow-wrap:anywhere]">{{ titulo }}</h2>
      <p v-if="detalle || $slots.detalle" class="mt-0.5 text-sm font-semibold leading-snug" :class="claseDetalle"><slot name="detalle">{{ detalle }}</slot></p>
    </div>
    <slot />
  </header>
</template>

<script setup>
/** Cabecera de tarjeta: icono grande en color, título, una línea y, a la derecha, su control. */
import Tesela from '@/components/visual/Tesela.vue'

defineProps({
  titulo: { type: String, required: true },
  detalle: { type: String, default: '' },
  claseDetalle: { type: String, default: 'text-slate-400' },
  tono: { type: String, default: 'brand' },
  tam: { type: String, default: 'm' }
})
</script>
