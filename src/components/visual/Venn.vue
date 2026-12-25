<template>
  <div class="relative mx-auto w-full max-w-[300px]" :style="{ aspectRatio: `300 / ${alto}` }" role="img" :aria-label="nombres.join(', ')" data-venn>
    <svg :viewBox="`0 0 300 ${alto}`" class="absolute inset-0 h-full w-full" aria-hidden="true">
      <circle v-for="(c, i) in circulos" :key="i" :cx="c.x" :cy="c.y" r="80" :fill="colorPersona(nombres[i])" fill-opacity="0.5" />
    </svg>
    <Disco :artista="artista" class="absolute w-[29.3%] -translate-x-1/2 -translate-y-1/2" :style="{ left: '50%', top: `${centro / alto * 100}%` }" />
    <Avatar v-for="(c, i) in circulos" :key="`a${i}`" :nombre="nombres[i]" class="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-base ring-[3px] ring-[#101113]" :style="{ left: `${c.ax / 3}%`, top: `${c.ay / alto * 100}%` }" />
  </div>
</template>

<script setup>
/** Lo que comparten dos o tres personas: sus círculos se cruzan en un disco. */
import { computed, inject } from 'vue'
import Avatar from '@/components/visual/Avatar.vue'
import Disco from '@/components/visual/Disco.vue'
import { colorDe } from '@/lib/colores'

const props = defineProps({
  nombres: { type: Array, required: true },
  artista: { type: String, default: '' }
})
const colorPersona = inject('colorPersona', colorDe)
const tres = computed(() => props.nombres.length > 2)
const alto = computed(() => tres.value ? 232 : 164)
const centro = computed(() => tres.value ? 102 : 82)
const circulos = computed(() => [
  { x: 104, y: 82, ax: 52, ay: tres.value ? 62 : 82 },
  { x: 196, y: 82, ax: 248, ay: tres.value ? 62 : 82 },
  { x: 150, y: 150, ax: 150, ay: 200 }
].slice(0, tres.value ? 3 : 2))
</script>
