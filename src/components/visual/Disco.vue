<template>
  <svg viewBox="0 0 100 100" class="block shrink-0" aria-hidden="true" data-disco>
    <circle cx="50" cy="50" r="50" :fill="relleno" />
    <g fill="none" stroke="#000" stroke-opacity="0.2" stroke-width="1.1">
      <circle v-for="r in [44, 38, 32, 26]" :key="r" cx="50" cy="50" :r="r" />
    </g>
    <path d="M50 4A46 46 0 0 1 90 28L68 40A21 21 0 0 0 50 29Z" fill="#fff" fill-opacity="0.2" />
    <path d="M50 96A46 46 0 0 1 10 72L32 60A21 21 0 0 0 50 71Z" fill="#fff" fill-opacity="0.12" />
    <circle cx="50" cy="50" r="18" fill="#101113" />
    <slot>
      <text v-if="texto !== ''" x="50" y="54.6" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">{{ texto }}</text>
      <circle v-else cx="50" cy="50" r="4.5" fill="#fff" />
    </slot>
  </svg>
</template>

<script setup>
/** Vinilo del color de un artista: la «portada» de canciones y artistas. */
import { computed } from 'vue'
import { colorDe } from '@/lib/colores'

const props = defineProps({
  artista: { type: String, default: '' },
  /** Color fijo; si no, el del artista. */
  color: { type: String, default: '' },
  /** Cifra corta en la galleta del disco. */
  texto: { type: [String, Number], default: '' }
})
const relleno = computed(() => props.color || colorDe(props.artista))
</script>
