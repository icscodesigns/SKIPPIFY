<template>
  <svg v-if="vertical" viewBox="0 0 100 100" class="block shrink-0" aria-hidden="true">
    <g v-for="i in n" :key="i">
      <ellipse cx="50" :cy="base(i) + 7" rx="46" ry="17" fill="#000" fill-opacity="0.45" />
      <ellipse cx="50" :cy="base(i)" rx="46" ry="17" :fill="tinte" />
      <ellipse cx="50" :cy="base(i)" rx="33" ry="12" fill="none" stroke="#000" stroke-opacity="0.18" stroke-width="1.4" />
      <ellipse cx="50" :cy="base(i)" rx="13" ry="4.8" fill="#101113" />
    </g>
  </svg>
  <span v-else class="flex shrink-0 items-center" aria-hidden="true">
    <span v-for="i in n" :key="i" class="h-full min-w-0" :class="i < n ? 'flex-1' : 'shrink-0'" :style="{ opacity: 0.35 + 0.65 * (n === 1 ? 1 : (i - 1) / (n - 1)) }">
      <Disco :color="tinte" class="aspect-square h-full max-w-none" />
    </span>
  </span>
</template>

<script setup>
/** Copias de un mismo disco: en fila, solapadas, o en `vertical`, apiladas. */
import { computed } from 'vue'
import Disco from '@/components/visual/Disco.vue'
import { colorDe } from '@/lib/colores'

const props = defineProps({
  n: { type: Number, required: true },
  color: { type: String, default: '' },
  artista: { type: String, default: '' },
  vertical: { type: Boolean, default: false }
})
const tinte = computed(() => props.color || colorDe(props.artista))
/** Alto de cada disco, del de abajo al de arriba. */
const base = i => 76 - (i - 1) * 9.5
</script>
