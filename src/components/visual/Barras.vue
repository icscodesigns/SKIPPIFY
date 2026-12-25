<template>
  <div class="flex items-end" :class="valores.length > 9 ? 'gap-1' : 'gap-1.5'" role="img" :aria-label="descripcion">
    <div v-for="(v, i) in valores" :key="i" class="flex h-full min-w-0 flex-1 flex-col items-center justify-end" :title="titulos[i]">
      <span v-if="cifras" class="mb-1.5 text-[13px] font-extrabold leading-none tabular-nums text-white">{{ v }}</span>
      <div class="flex w-full flex-1 items-end">
        <div
          class="w-full rounded-lg transition-[height] duration-500 ease-out"
          :style="{ height: v ? `${Math.max(4, v / maximo * 100)}%` : '3px', background: v ? (destacada < 0 || i === destacada ? color : velar(color, 0.42)) : 'rgba(255,255,255,0.1)' }"
        />
      </div>
      <span v-if="etiquetas.length" class="mt-1.5 text-xs font-bold leading-none text-slate-400">{{ etiquetas[i] }}</span>
    </div>
  </div>
</template>

<script setup>
/** Barras verticales con su rótulo. La altura la da quien las usa (clase h-…). */
import { computed } from 'vue'
import { velar } from '@/lib/colores'

const props = defineProps({
  valores: { type: Array, required: true },
  etiquetas: { type: Array, default: () => [] },
  /** Texto completo de cada barra: globo y lectores de pantalla. */
  titulos: { type: Array, default: () => [] },
  color: { type: String, default: '#1ed760' },
  /** Índice de la barra a pleno color; -1, todas. */
  destacada: { type: Number, default: -1 },
  cifras: { type: Boolean, default: false }
})
const maximo = computed(() => Math.max(1, ...props.valores))
const descripcion = computed(() => (props.titulos.length ? props.titulos : props.valores.map((v, i) => `${props.etiquetas[i] || ''}: ${v}`)).join('. '))
</script>
