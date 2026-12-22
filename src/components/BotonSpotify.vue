<template>
  <button
    type="button"
    class="sk-btn sk-btn-sm min-w-0"
    :class="[conectada ? (principal ? 'sk-btn-primary' : 'sk-btn-ghost') : 'sk-bloqueado']"
    :disabled="conectada && (disabled || !!ocupado)"
    :aria-label="conectada ? undefined : `${etiqueta}. Bloqueado: vincula tu cuenta de Spotify`"
    :title="conectada ? undefined : 'Vincula tu cuenta de Spotify para usarlo'"
    :data-bloqueado="conectada ? undefined : ''"
    @click="conectada ? $emit('accion') : pedirCuenta()"
  >
    <CandadoIcon v-if="!conectada" class="h-3.5 w-3.5 shrink-0" />
    <slot v-else name="icono" />
    <span class="min-w-0">{{ conectada && id && ocupado === id ? 'Un momento…' : etiqueta }}</span>
  </button>
</template>

<script setup>
/**
 * Botón de una acción que necesita la cuenta de Spotify. Sin vincular se ve
 * apagado, con un candado en lugar de su icono, y al pulsarlo lleva a vincularla.
 */
import CandadoIcon from '@/components/CandadoIcon.vue'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'

defineProps({
  etiqueta: { type: String, required: true },
  /** Identificador de la acción: mientras está en curso el botón lo dice. */
  id: { type: String, default: '' },
  principal: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})
defineEmits(['accion'])
const { conectada, ocupado, pedirCuenta } = useAccionesSpotify()
</script>
