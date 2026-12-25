<template>
  <div class="flex flex-col gap-2">
    <input v-if="playlists.length > 12" v-model="busqueda" type="search" placeholder="Buscar playlist" :aria-label="`Buscar: ${etiqueta}`" class="sk-input w-full">
    <select class="sk-input w-full" :aria-label="etiqueta" :value="modelValue" :disabled="disabled" @change="$emit('update:modelValue', $event.target.value)">
      <option value="">{{ etiqueta }}</option>
      <option v-for="pl in visibles" :key="pl.id" :value="pl.id">{{ pl.name }} ({{ pl.items?.total ?? pl.tracks?.total ?? 0 }}){{ pl.writable ? '' : ' · solo lectura' }}</option>
    </select>
  </div>
</template>

<script setup>
/** Desplegable de playlists, con buscador cuando son muchas. */
import { computed, ref } from 'vue'
import { normalizarTema } from '@/lib/temas'

const props = defineProps({
  modelValue: { type: String, default: '' },
  playlists: { type: Array, required: true },
  etiqueta: { type: String, required: true },
  disabled: { type: Boolean, default: false }
})
defineEmits(['update:modelValue'])

const busqueda = ref('')
/** La elegida se queda siempre, aunque no case con lo buscado. */
const visibles = computed(() => {
  const q = normalizarTema(busqueda.value)
  return q ? props.playlists.filter(pl => pl.id === props.modelValue || normalizarTema(pl.name).includes(q)) : props.playlists
})
</script>
