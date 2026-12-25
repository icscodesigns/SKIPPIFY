<template>
  <div class="grid gap-2" role="radiogroup" :aria-label="etiqueta">
    <button
      v-for="o in opciones" :key="o.type" type="button" role="radio" :aria-checked="o.type === modelValue" :disabled="o.apagada" :title="o.motivo || o.detail" :data-pieza="o.type"
      class="flex min-h-[96px] min-w-0 flex-col items-center justify-center gap-2 rounded-[20px] border-[3px] bg-white/[0.07] px-0.5 py-2.5 text-center text-xs font-bold leading-[1.15] text-white transition-colors duration-150 hover:bg-white/[0.11] disabled:opacity-35"
      :class="o.type === modelValue ? 'border-brand-400' : 'border-transparent'" @click="$emit('elegir', o)"
    >
      <Tesela :tono="o.pieza.tono || '#ffffff'" :tam="tam"><Icono :name="o.pieza.icono" /></Tesela>
      <span class="max-w-full [overflow-wrap:anywhere]">{{ o.pieza.corto }}</span>
    </button>
  </div>
</template>

<script setup>
/** Rejilla de piezas de macro: icono grande, nombre corto y borde verde en la elegida. */
import Icono from '@/components/visual/Icono.vue'
import Tesela from '@/components/visual/Tesela.vue'

defineProps({
  modelValue: { type: String, default: '' },
  /** `{ type, detail, pieza, apagada, motivo }`. */
  opciones: { type: Array, required: true },
  etiqueta: { type: String, required: true },
  tam: { type: String, default: 'm' }
})
defineEmits(['elegir'])
</script>
