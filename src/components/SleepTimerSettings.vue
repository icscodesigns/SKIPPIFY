<template>
  <section class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-4" data-funcion="temporizador">
    <Cabecera titulo="Temporizador" detalle="Para al acabar la canción" tono="sky">
      <template #icono><FeatureIcon name="luna" /></template>
    </Cabecera>

    <SleepTimerEstado v-if="activo" />

    <template v-else>
      <Aro class="mx-auto w-[min(230px,100%)]" :valor="minutosElegidos / MINUTOS_ARO * 100" color="#4fb8ff" :grosor="10.4">
        <p class="font-black leading-none tracking-[-0.05em] text-white tabular-nums" :class="minutosElegidos < 100 ? 'text-6xl' : 'text-5xl'" data-minutos>{{ duracionValida ? cifra : '–' }}</p>
        <p class="mt-1 text-base font-bold text-slate-400">{{ minutosElegidos < 100 ? (minutosElegidos === 1 ? 'minuto' : 'minutos') : 'horas' }}</p>
      </Aro>

      <div class="flex h-11 items-center">
        <input
          type="range" class="sk-range" min="5" :max="MINUTOS_ARO" step="5" :value="Math.min(minutosElegidos || 5, MINUTOS_ARO)" aria-label="Minutos hasta parar"
          :aria-valuetext="formatoDuracion(minutosElegidos)" :style="pista" @input="elegir(Number($event.target.value))"
        >
      </div>

      <div class="grid grid-cols-5 gap-2 max-[359px]:gap-1.5">
        <button
          v-for="min in PRESETS_MINUTOS" :key="min" type="button" :aria-pressed="minutosElegidos === min" :aria-label="formatoDuracion(min)"
          class="min-h-[48px] min-w-0 rounded-2xl text-base font-extrabold transition-colors duration-150"
          :class="minutosElegidos === min ? 'bg-sky-400 text-tinta' : 'bg-white/10 text-white hover:bg-white/[0.16]'" @click="elegir(min)"
        >{{ min }}</button>
      </div>

      <!-- Para lo que no cabe en el dial: hasta 23 h 59 min. -->
      <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <label class="text-[15px] font-bold text-white" for="temporizador-horas">Otra duración</label>
        <div class="flex items-center gap-1.5">
          <input id="temporizador-horas" v-model="horas" type="text" inputmode="numeric" maxlength="2" aria-label="Horas" placeholder="hh" class="sk-input w-16 px-2 text-center font-bold tabular-nums" @focus="$event.target.select()">
          <span class="font-bold text-slate-400">:</span>
          <input v-model="minutos" type="text" inputmode="numeric" maxlength="2" aria-label="Minutos" placeholder="mm" class="sk-input w-16 px-2 text-center font-bold tabular-nums" @focus="$event.target.select()">
        </div>
      </div>
    </template>

    <div class="flex min-h-[44px] items-center gap-3">
      <AjusteIcon name="campana" class="h-7 w-7 shrink-0 text-sky-400" />
      <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">Avisar con un sonido</span>
      <button type="button" class="sk-redondo" aria-label="Escuchar el aviso" title="Escuchar el aviso" @click="probarSonido"><AjusteIcon name="play" class="h-5 w-5" /></button>
      <Interruptor :model-value="timer.sound" etiqueta="Avisar con un sonido" @update:model-value="sound => setOpciones({ sound })" />
    </div>

    <template v-if="!activo">
      <button type="button" class="sk-btn sk-btn-primary w-full" :disabled="!duracionValida" data-empezar @click="empezar"><AjusteIcon name="play" class="h-5 w-5" />Empezar</button>
      <p class="text-center text-sm font-semibold leading-snug" :class="duracionValida ? 'text-slate-400' : 'text-rose-300'" data-hora-prevista>
        {{ duracionValida ? `Se parará hacia las ${horaPrevista}` : 'Escribe una duración entre 00:01 y 23:59' }}
      </p>
      <p v-if="ultimoCierre" class="sk-well px-4 py-3 text-sm leading-snug text-slate-300">{{ ultimoCierre }}</p>
    </template>
  </section>
</template>

<script setup>
/**
 * Tarjeta «Temporizador» de Funciones: un dial con los minutos, atajos y, para
 * duraciones largas, hh:mm. En marcha, el dial pasa a ser la cuenta atrás. El
 * sonido de aviso se puede cambiar en cualquier momento, también corriendo.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FeatureIcon from '@/components/FeatureIcon.vue'
import SleepTimerEstado from '@/components/SleepTimerEstado.vue'
import Aro from '@/components/visual/Aro.vue'
import Cabecera from '@/components/visual/Cabecera.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import {
  useSleepTimer,
  PRESETS_MINUTOS,
  duracionMs,
  formatoDuracion,
  horaDeReloj
} from '@/composables/useSleepTimer'

const {
  state: timer,
  activo,
  init,
  refrescar,
  iniciar,
  setOpciones,
  probarSonido
} = useSleepTimer()

/** Lo que mide la vuelta completa del dial; más allá se escribe en hh:mm. */
const MINUTOS_ARO = 120
const dos = n => String(n).padStart(2, '0')
const horas = ref(dos(Math.floor(timer.ultimaDuracion / 60)))
const minutos = ref(dos(timer.ultimaDuracion % 60))

const msElegidos = computed(() => duracionMs(horas.value, minutos.value))
const minutosElegidos = computed(() => msElegidos.value / 60_000)
const cifra = computed(() => minutosElegidos.value < 100 ? minutosElegidos.value : `${Math.floor(minutosElegidos.value / 60)}:${dos(minutosElegidos.value % 60)}`)
const pista = computed(() => {
  const n = Math.max(0, Math.min(100, (minutosElegidos.value - 5) / (MINUTOS_ARO - 5) * 100))
  return { background: `linear-gradient(90deg, #4fb8ff ${n}%, rgba(255,255,255,0.16) ${n}%)` }
})
const duracionValida = computed(() => msElegidos.value > 0)
const horaPrevista = computed(() => horaDeReloj(timer.now + msElegidos.value))

function elegir (min) {
  horas.value = dos(Math.floor(min / 60))
  minutos.value = dos(min % 60)
}

function empezar () {
  if (!duracionValida.value) return
  iniciar(minutosElegidos.value)
}

// ── Último cierre ────────────────────────────────────────────────────────────

const ultimoCierre = computed(() => {
  const at = timer.lastFinishedAt
  if (!at || timer.now - at > 12 * 3600_000) return ''
  const partes = timer.lastResult.split(',')
  const hechos = [partes.includes('paused') ? 'música pausada' : 'no sonaba nada']
  return `Último temporizador: terminó a las ${horaDeReloj(at)} · ${hechos.join(' · ')}.`
})

// ── Reloj ────────────────────────────────────────────────────────────────────

let reloj = null
let latidos = 0

onMounted(() => {
  init()
  timer.now = Date.now()
  reloj = setInterval(() => {
    timer.now = Date.now()
    // El estado nativo se relee cada pocos segundos por si el temporizador
    // terminó mientras la pantalla estaba abierta y se perdió el aviso.
    if (++latidos % 4 === 0) refrescar()
  }, 1000)
})

onBeforeUnmount(() => clearInterval(reloj))
</script>
