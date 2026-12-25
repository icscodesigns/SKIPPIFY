<template>
  <button type="button" role="switch" :aria-checked="modelValue" :aria-label="etiqueta" class="sk-switch disabled:opacity-40" :class="modelValue ? 'border-transparent bg-brand-400' : 'border-transparent bg-white/[0.18]'" @click="$emit('update:modelValue', !modelValue)">
    <span class="sk-switch-knob" :class="modelValue ? 'translate-x-6' : 'translate-x-1'" />
  </button>
</template>

<script setup>
/** Interruptor de la app. Sin estado propio: pinta el valor que recibe. */
defineProps({
  modelValue: { type: Boolean, default: false },
  etiqueta: { type: String, required: true }
})
defineEmits(['update:modelValue'])
</script>
