<template>
  <div class="sk-segment" role="group" :aria-label="ariaLabel">
    <button
      v-for="p in periodos"
      :key="p.id"
      type="button"
      class="sk-segment-item"
      :class="p.id === modelValue ? 'sk-segment-item-active' : ''"
      :aria-pressed="p.id === modelValue"
      :data-periodo="p.id"
      @click="$emit('update:modelValue', p.id)"
    >{{ p.etiqueta }}</button>
  </div>
</template>

<script setup>
/** Selector «Semana / Mes» del resumen del grupo. */
defineProps({
  modelValue: { type: String, required: true },
  /** [{ id, etiqueta }] */
  periodos: { type: Array, required: true },
  ariaLabel: { type: String, default: 'Periodo' }
})
defineEmits(['update:modelValue'])
</script>
