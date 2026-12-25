<template>
  <span class="flex shrink-0 items-center justify-center" :class="TAMANOS[tam]" :style="{ background: velar(tinte, 0.22), color: tinte }"><slot /></span>
</template>

<script setup>
/** Cuadro redondeado de color con un icono dentro. */
import { computed } from 'vue'
import { velar } from '@/lib/colores'

const TONOS = { brand: '#1ed760', violet: '#a78bfa', amber: '#f7c948', sky: '#4fb8ff', rose: '#ff6b88', slate: '#d5d6db' }
const TAMANOS = {
  s: 'h-10 w-10 rounded-[13px] [&>svg]:h-[22px] [&>svg]:w-[22px]',
  m: 'h-12 w-12 rounded-2xl [&>svg]:h-[26px] [&>svg]:w-[26px]',
  l: 'h-[72px] w-[72px] rounded-[23px] [&>svg]:h-11 [&>svg]:w-11'
}
const props = defineProps({
  /** Un tono de la app o un color cualquiera. */
  tono: { type: String, default: 'brand' },
  tam: { type: String, default: 'm' }
})
const tinte = computed(() => TONOS[props.tono] || props.tono)
</script>
