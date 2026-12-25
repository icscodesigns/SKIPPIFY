<template>
  <TourScreen title="Macros" active="bolt">
    <section class="sk-card flex flex-col gap-4 p-5">
      <div class="flex items-center gap-3"><h2 class="sk-title min-w-0 flex-1">Novedades a Tus me gusta</h2><Interruptor model-value etiqueta="Activa" /></div>
      <FlujoMacro :macro="EJEMPLO" />
      <span class="sk-btn sk-btn-primary"><AjusteIcon name="play" class="h-5 w-5" />Ejecutar</span>
    </section>
    <section class="sk-card p-5"><h2 class="sk-title">Limpiar repetidas</h2><div class="mt-3 flex items-center gap-3"><Pila class="h-14 w-24" :n="3" color="#ff9a4d" /><span class="sk-chip">×3</span></div></section>
  </TourScreen>
</template>

<script setup>
import TourScreen from './TourScreen.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FlujoMacro from '@/components/macros/FlujoMacro.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Pila from '@/components/visual/Pila.vue'

const EJEMPLO = { source: { type: 'playlist_new' }, action: { type: 'copy' }, target: { type: 'liked' } }
</script>
