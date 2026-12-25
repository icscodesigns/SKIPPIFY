<template>
  <div class="relative flex aspect-square shrink-0 items-center justify-center">
    <svg viewBox="0 0 100 100" class="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" :r="radio" fill="none" :stroke="pista" :stroke-width="grosor" />
      <circle
        v-if="parte > 0" cx="50" cy="50" :r="radio" fill="none" :stroke="color" :stroke-width="grosor" stroke-linecap="round"
        pathLength="100" :stroke-dasharray="`${parte} 200`" class="transition-[stroke-dasharray] duration-700 ease-out"
      />
    </svg>
    <div class="relative flex max-w-full flex-col items-center text-center"><slot /></div>
  </div>
</template>

<script setup>
/** Anillo de progreso; en el centro, lo que se le ponga dentro. */
import { computed } from 'vue'

const props = defineProps({
  /** 0-100. */
  valor: { type: Number, default: 0 },
  color: { type: String, default: '#1ed760' },
  pista: { type: String, default: 'rgba(255,255,255,0.1)' },
  /** Sobre un lienzo de 100. */
  grosor: { type: Number, default: 10 }
})
const radio = computed(() => 50 - props.grosor / 2)
const parte = computed(() => Math.max(0, Math.min(100, Number(props.valor) || 0)))
</script>
