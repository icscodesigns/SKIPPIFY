<template>
  <!-- El aviso de lectura anuncia sólo los cambios de fase, no cada segundo de
       la cuenta atrás: el texto visible no es una región viva. -->
  <div class="flex flex-col items-center gap-4">
    <span class="sr-only" role="status" aria-live="polite">{{ anuncioFase }}</span>
    <Aro class="w-[min(230px,100%)]" :valor="parte" color="#4fb8ff" :grosor="10.4">
      <template v-if="timer.phase === 'counting'">
        <p class="text-base font-bold leading-none text-slate-400">Quedan</p>
        <p class="mt-1 font-black leading-none tracking-[-0.04em] text-white tabular-nums" :class="cuenta.length > 5 ? 'text-4xl' : 'text-5xl'">{{ cuenta }}</p>
      </template>
      <AjusteIcon v-else name="pausa" class="h-16 w-16 animate-pulse text-sky-400" />
    </Aro>
    <div class="text-center">
      <p v-if="timer.phase !== 'counting'" class="text-[17px] font-extrabold leading-tight text-white">{{ titulo }}</p>
      <p class="mt-1 text-sm font-semibold leading-snug text-slate-400">{{ detalle }}</p>
    </div>
    <div v-if="timer.phase !== 'finishing'" class="flex w-full gap-2">
      <button v-if="timer.phase === 'counting'" type="button" class="sk-btn sk-btn-ghost flex-1" @click="alargar(15)">+15 min</button>
      <button type="button" class="sk-btn sk-btn-danger flex-1" @click="cancelar">Cancelar</button>
    </div>
  </div>
</template>

<script setup>
/**
 * Estado del temporizador mientras corre: anillo que se vacía, hora aproximada
 * de parada y los botones +15 min / Cancelar. Lee y gobierna `useSleepTimer`.
 */
import { computed } from 'vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import Aro from '@/components/visual/Aro.vue'
import { useSleepTimer, formatoCuenta, horaDeReloj } from '@/composables/useSleepTimer'

const { state: timer, restanteMs, alargar, cancelar } = useSleepTimer()

const cuenta = computed(() => formatoCuenta(restanteMs.value))
/** Lo que queda, sobre la duración con la que se puso en marcha. */
const parte = computed(() => timer.phase === 'counting' ? restanteMs.value / Math.max(restanteMs.value, timer.ultimaDuracion * 60_000) * 100 : 100)
const titulo = computed(() => {
  if (timer.phase === 'waiting') return 'Esperando a que acabe la canción'
  return 'Terminando…'
})

/** Lo que lee el lector de pantalla: cambia sólo al cambiar de fase. */
const anuncioFase = computed(() => {
  if (timer.phase === 'counting') return 'Temporizador en marcha'
  if (timer.phase === 'waiting') return 'Esperando a que acabe la canción'
  return 'Temporizador terminando'
})

const detalle = computed(() => {
  if (timer.phase === 'counting') return `Se pausará hacia las ${horaDeReloj(timer.endAt)}, al acabar la canción.`
  if (timer.phase === 'waiting') return 'La música se pausará justo antes de que empiece la siguiente.'
  return 'Pausa hecha. Completando los pasos finales.'
})
</script>
