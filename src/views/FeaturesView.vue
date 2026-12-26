<template>
  <div>
    <GuiaInteractiva :guia="guiaFunciones" />

    <!-- Cada función, una tarjeta abierta con todas sus opciones a la vista. -->
    <div class="sk-stagger sk-tablero">
      <div class="sk-columna"><SaltarRepetidas class="order-1" /></div>
      <div class="sk-columna"><SleepTimerSettings class="order-2" /></div>
    </div>
  </div>
</template>

<script setup>
/** Funciones — las automatizaciones de Skippify en una sola pantalla. */
import { onMounted } from 'vue'
import GuiaInteractiva from '@/components/GuiaInteractiva.vue'
import SaltarRepetidas from '@/components/SaltarRepetidas.vue'
import SleepTimerSettings from '@/components/SleepTimerSettings.vue'
import { guiaFunciones } from '@/guias'
import { useTour } from '@/composables/useTour'

const tour = useTour()

onMounted(() => {
  // Primera visita a la pestaña: la guía se abre sola, una única vez. Si el
  // tour de la app está a la vista, espera: dos paneles a la vez no se leen.
  if (!tour.state.open) guiaFunciones.autoStart()
})
</script>
