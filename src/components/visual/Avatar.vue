<template>
  <span class="flex shrink-0 items-center justify-center rounded-full font-black leading-none text-tinta" :style="{ background: color || deGrupo(nombre) }" aria-hidden="true">{{ inicialDe(nombre) }}</span>
</template>

<script setup>
/** Inicial de una persona sobre su color. El tamaño y la letra los pone quien lo usa. */
import { inject } from 'vue'
import { colorDe } from '@/lib/colores'
import { inicialDe } from '@/lib/gruposResumen'

defineProps({
  nombre: { type: String, default: '' },
  color: { type: String, default: '' }
})
/** Dentro de un grupo, sus miembros llevan colores distintos entre sí (lo da GrupoDetalle). */
const deGrupo = inject('colorPersona', colorDe)
</script>
