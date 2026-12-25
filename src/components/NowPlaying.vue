<template>
  <section class="relative flex flex-col items-center gap-4 overflow-hidden rounded-card p-5 transition-[background] duration-700" :style="{ background: fondo }">
    <div class="flex w-full min-w-0 items-center justify-between gap-3">
      <span class="inline-flex min-h-[36px] min-w-0 items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 text-[13px] font-bold text-white">
        <!-- Ecualizador mientras suena; punto de color en cualquier otro caso. -->
        <span v-if="isPlaying" class="flex h-4 shrink-0 items-center gap-[2px]" aria-hidden="true">
          <span v-for="(h, i) in WAVE_BARS" :key="i" class="sk-eq-bar" :style="{ height: h + 'px', animationDelay: WAVE_DELAYS[i] + 's' }" />
        </span>
        <span v-else class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ background: tone.ring }" aria-hidden="true" />
        <span class="truncate">{{ tone.label }}</span>
      </span>
      <BotonCorazon v-if="hayCancion" class="!h-12 !w-12" destacado :track="state.track" :artist="state.artist || ''" />
    </div>

    <!-- El disco es del color del artista y el anillo, el avance de la canción. -->
    <Aro :valor="showProgress ? progressPct : 0" :color="tone.ring" pista="rgba(255,255,255,0.16)" :grosor="3.8" class="w-full max-w-[262px]">
      <Disco :artista="state.artist || ''" :color="hayCancion ? '' : '#4a4b52'" class="h-auto w-[86%]">
        <template v-if="!isPlaying" #default>
          <path v-if="state.mode === 'paused'" d="M43.5 42v16M56.5 42v16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" />
          <rect v-else x="43" y="43" width="14" height="14" rx="3" fill="#fff" />
        </template>
      </Disco>
    </Aro>

    <div class="w-full min-w-0 text-center">
      <p class="sk-clamp-2 text-[26px] font-black leading-[1.1] tracking-[-0.03em] text-white [overflow-wrap:anywhere]">{{ trackLabel }}</p>
      <p class="sk-clamp-2 mt-1 text-base font-semibold text-white/80">{{ artistLabel }}</p>
      <p v-if="detalle" class="mt-1 truncate text-[13px] text-white/65">{{ detalle }}</p>
    </div>

    <p v-if="showProgress" class="flex w-full max-w-[262px] items-center justify-between gap-2 text-[13px] font-bold tabular-nums text-white/80">
      <span>{{ elapsedLabel }}</span>
      <span class="text-white">{{ progressPct }}%</span>
      <span>{{ durationLabel || '--:--' }}</span>
    </p>
    <p v-else-if="durationLabel" class="text-[13px] font-bold text-white/80">{{ durationLabel }}</p>

    <HistoriaCancion v-if="historia && hayCancion" :track="state.track" :artist="state.artist || ''" :duration-ms="Number(state.durationMs) || 0" />
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BotonCorazon from '@/components/BotonCorazon.vue'
import HistoriaCancion from '@/components/HistoriaCancion.vue'
import Aro from '@/components/visual/Aro.vue'
import Disco from '@/components/visual/Disco.vue'
import { colorDe, oscurecer } from '@/lib/colores'
import { useCorazon } from '@/composables/useCorazon'

const props = defineProps({
  state: {
    type: Object,
    default: () => ({ mode: 'stopped' })
  },
  /** Añade «Tu historia con esta canción». */
  historia: { type: Boolean, default: false }
})

/** Perfil simétrico: la onda nace en el centro y se abre. */
const WAVE_BARS = [8, 14, 8]
const WAVE_DELAYS = [0.14, 0, 0.14]
const nowTick = ref(Date.now())
let tickTimer = null

const { conectada, comprobar } = useCorazon()
const hayCancion = computed(() => props.state.mode !== 'stopped' && !!props.state.track)
let consulta = null

// Al cambiar de canción se pregunta a Spotify si ya está guardada, con un margen
// para no consultar las que se pasan de largo.
function consultarCorazon () {
  clearTimeout(consulta)
  if (!hayCancion.value || !conectada.value) return
  const tema = { track: props.state.track, artist: props.state.artist || '' }
  consulta = setTimeout(() => {
    if (document.visibilityState === 'visible') void comprobar(tema)
  }, 900)
}

const isPlaying = computed(() => props.state.mode === 'playing')

const TONES = {
  playing: { label: 'Suena ahora', ring: '#1ed760' },
  paused: { label: 'En pausa', ring: '#f7c948' },
  stopped: { label: 'Sin reproducción', ring: '#85868e' }
}

const tone = computed(() => TONES[props.state.mode] || TONES.stopped)

const trackLabel = computed(() => props.state.track || (props.state.mode === 'paused' ? 'Reproducción en pausa' : 'Sin música'))
const artistLabel = computed(() => props.state.artist || 'Pon algo en Spotify y aparecerá aquí')
const detalle = computed(() => [props.state.album, props.state.meta].map(v => (v || '').trim()).filter(Boolean).join(' · '))
const fondo = computed(() => {
  if (!hayCancion.value) return '#191a1e'
  const color = colorDe(props.state.artist || '')
  return `linear-gradient(180deg, ${oscurecer(color, 0.52)} 0%, ${oscurecer(color, 0.24)} 100%)`
})

/**
 * Avance real: el porcentaje que llega por la notificación se queda quieto entre
 * eventos, así que mientras suena se extrapola con el reloj local.
 */
const rawProgress = computed(() => {
  const raw = Number(props.state?.progressPct)
  if (!Number.isFinite(raw)) return null

  const durationMs = Number(props.state?.durationMs)
  const syncedAt = Number(props.state?.progressSyncedAt)
  const canEstimate = isPlaying.value && Number.isFinite(durationMs) && durationMs > 0 && Number.isFinite(syncedAt)

  const pct = canEstimate
    ? raw + ((Math.max(0, nowTick.value - syncedAt) / durationMs) * 100)
    : raw

  return Math.max(0, Math.min(100, pct))
})

const progressPct = computed(() => (rawProgress.value === null ? 0 : Math.round(rawProgress.value)))
const showProgress = computed(() => rawProgress.value !== null && props.state.mode !== 'stopped')

function fmtClock (ms) {
  const total = Math.max(0, Math.round(Number(ms) / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

const durationLabel = computed(() => {
  const durationMs = Number(props.state?.durationMs)
  return Number.isFinite(durationMs) && durationMs > 0 ? fmtClock(durationMs) : ''
})

const elapsedLabel = computed(() => {
  const durationMs = Number(props.state?.durationMs)
  if (!Number.isFinite(durationMs) || durationMs <= 0 || rawProgress.value === null) return '0:00'
  return fmtClock((rawProgress.value / 100) * durationMs)
})

// El temporizador sólo corre mientras hay reproducción visible: en pausa o con
// la app en segundo plano no hay nada que extrapolar.
function startTicker () {
  if (tickTimer) return
  tickTimer = setInterval(() => { nowTick.value = Date.now() }, 1000)
}

function stopTicker () {
  if (!tickTimer) return
  clearInterval(tickTimer)
  tickTimer = null
}

function syncTicker () {
  const shouldRun = isPlaying.value &&
    (typeof document === 'undefined' || document.visibilityState === 'visible')
  if (shouldRun) startTicker()
  else stopTicker()
}

watch(() => props.state?.mode, syncTicker)
watch(() => [hayCancion.value, props.state.track, props.state.artist, conectada.value], consultarCorazon)

onMounted(() => {
  syncTicker()
  consultarCorazon()
  document.addEventListener('visibilitychange', syncTicker)
  document.addEventListener('visibilitychange', consultarCorazon)
})

onBeforeUnmount(() => {
  stopTicker()
  clearTimeout(consulta)
  document.removeEventListener('visibilitychange', syncTicker)
  document.removeEventListener('visibilitychange', consultarCorazon)
})
</script>

<style scoped>
.sk-eq-bar {
  width: 3px;
  border-radius: 3px;
  background: #1ed760;
  transform-origin: center center;
  animation: sk-eq-bounce 1s ease-in-out infinite;
}

@keyframes sk-eq-bounce {
  0%, 100% { transform: scaleY(0.35); opacity: 0.65; }
  50% { transform: scaleY(1); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .sk-eq-bar { animation: none; }
}
</style>
