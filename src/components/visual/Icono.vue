<template>
  <component :is="JUEGOS[juego] || AjusteIcon" :name="nombre" />
</template>

<script setup>
/** Un icono de cualquiera de los juegos de la app: «macro:copiar», «stat:reloj», «ajuste:play»… */
import { computed } from 'vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FeatureIcon from '@/components/FeatureIcon.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import StatIcon from '@/components/StatIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'

const JUEGOS = { ajuste: AjusteIcon, feature: FeatureIcon, macro: MacroIcon, stat: StatIcon, grupo: GrupoIcono }
const props = defineProps({ name: { type: String, required: true } })
const juego = computed(() => props.name.split(':')[0])
const nombre = computed(() => props.name.split(':')[1])
</script>
