<template>
  <section class="sk-card flex flex-col gap-4 p-5" data-historial>
    <header class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <h2 class="sk-title">Historial</h2>
        <p class="sk-subtitle">{{ visibleEvents.length.toLocaleString('es-ES') }} escuchas</p>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <button type="button" class="sk-redondo" :class="buscando ? '!bg-white !text-ink-800' : ''" aria-label="Buscar" title="Buscar" :aria-expanded="buscando" data-historial-buscar @click="alternarBusqueda">
          <svg class="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
        </button>
        <button type="button" class="sk-redondo !text-rose-300" aria-label="Eliminar historial" title="Eliminar historial" @click="openModal">
          <MacroIcon name="vaciar" class="h-[22px] w-[22px]" />
        </button>
      </div>
    </header>

    <div v-if="buscando" class="relative">
      <input ref="campoBusqueda" v-model="search" type="text" placeholder="Buscar canción o artista…" aria-label="Buscar canción o artista" class="sk-input pr-12" />
      <button v-if="search" type="button" class="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-white" aria-label="Limpiar búsqueda" @click="search = ''">
        <AjusteIcon name="cruz" class="h-5 w-5" />
      </button>
    </div>

    <!-- Mes -->
    <div ref="monthFilterRef" class="relative">
      <button type="button" class="sk-input flex items-center gap-3 text-left font-bold" :aria-expanded="monthMenuOpen" @click="toggleMonthMenu">
        <StatIcon name="calendario" class="h-[22px] w-[22px] shrink-0 text-brand-400" />
        <span class="min-w-0 flex-1 truncate">{{ selectedMonthLabel }}</span>
        <svg class="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-150" :class="monthMenuOpen ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <Transition name="month-menu">
        <div v-if="monthMenuOpen" class="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-pozo bg-ink-400 p-1.5 shadow-lift">
          <button
            v-for="item in [{ key: 'all', label: 'Todos los meses', count: visibleEvents.length }, ...monthIndex]" :key="`month-opt-${item.key}`" type="button"
            class="flex min-h-[44px] w-full items-center gap-2 rounded-2xl px-3 text-left text-[15px] font-bold transition-colors"
            :class="selectedMonth === item.key ? 'bg-white text-ink-800' : 'text-slate-200 hover:bg-white/[0.08]'"
            @click="selectMonth(item.key)"
          ><span class="min-w-0 flex-1 truncate">{{ item.label }}</span><span class="shrink-0 text-[13px] tabular-nums opacity-70">{{ item.count }}</span></button>
        </div>
      </Transition>
    </div>

    <p v-if="feedback" class="text-[13px] text-slate-400" role="status">{{ feedback }}</p>

    <div class="overflow-x-hidden" :class="todo ? 'max-h-[600px] overflow-y-auto' : ''">
      <template v-for="g in grupos" :key="g.dia">
        <h3 class="sk-eyebrow pb-2 pt-1 first-letter:uppercase">{{ g.dia }}</h3>
        <ol class="space-y-2 pb-3">
          <li v-for="e in g.filas" :key="e.key">
            <FilaDisco :titulo="e.track" :artista="e.artist">
              <span class="flex shrink-0 items-center gap-2 text-[13px] font-semibold tabular-nums text-slate-400">
                {{ e.time }}
                <StatIcon
                  v-if="e.origen" :name="e.origen === 'api' ? 'otros' : 'movil'" class="h-5 w-5 max-[359px]:hidden" role="img" :aria-hidden="false"
                  :aria-label="e.origen === 'api' ? 'Registrada desde la API de Spotify' : 'Registrada desde las notificaciones'" :data-origen="e.origen"
                />
              </span>
              <BotonCorazon class="-ml-2" :track="e.track" :artist="e.artist" />
            </FilaDisco>
          </li>
        </ol>
      </template>

      <p v-if="!filteredEvents.length" class="py-6 text-center text-sm text-slate-400">
        {{ search ? `Sin resultados para «${search}»` : 'No hay reproducciones registradas' }}
      </p>
    </div>

    <template v-if="hasMore">
      <button type="button" class="sk-btn sk-btn-ghost w-full" data-historial-mas @click="showMore">{{ todo ? 'Mostrar más' : 'Ver todo' }}</button>
      <p v-if="todo" class="text-center text-[13px] text-slate-400">Mostrando {{ visibleRows.length }} de {{ filteredEvents.length }}</p>
    </template>
  </section>

  <!-- Delete history modal -->
  <Transition name="modal">
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="showModal = false" />
      <div class="sk-card sk-card-lit relative w-full max-w-sm p-6">

        <!-- Header -->
        <div class="mb-6 flex items-center gap-3">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-500/[0.18]">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-rose-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
            </svg>
          </div>
          <div class="min-w-0">
            <h3 class="sk-title">Eliminar historial</h3>
            <p class="sk-subtitle">Arrastra para seleccionar el rango</p>
          </div>
        </div>

        <!-- Selected label -->
        <div class="mb-4 text-center">
          <span
            class="inline-block max-w-full truncate rounded-full px-4 py-1.5 text-sm font-bold transition-colors"
            :class="sliderIndex === steps.length - 1
              ? 'bg-rose-500/[0.18] text-rose-200'
              : 'bg-white/[0.10] text-white'"
          >
            {{ steps[sliderIndex].label }}
          </span>
        </div>

        <!-- Slider -->
        <div class="px-1 mb-3">
          <input
            v-model.number="sliderIndex"
            type="range"
            min="0"
            :max="steps.length - 1"
            step="1"
            class="slider w-full"
            :style="{ '--pct': sliderPct }"
          />
          <!-- Tick labels -->
          <div class="flex justify-between mt-2">
            <span
              v-for="(s, i) in steps"
              :key="i"
              class="text-xs text-center transition-colors"
              :class="i === sliderIndex ? 'text-slate-200 font-semibold' : 'text-slate-500'"
              :style="{ width: (100 / steps.length) + '%' }"
            >{{ s.tick }}</span>
          </div>
        </div>

        <!-- Warning for "all" -->
        <p v-if="sliderIndex === steps.length - 1" class="mb-4 text-center text-[13px] text-rose-300">
          Esta acción eliminará todo el historial y no se puede deshacer.
        </p>
        <p v-else class="mb-4 text-center text-[13px] text-slate-400">
          Se eliminarán los eventos anteriores a {{ steps[sliderIndex].label.toLowerCase() }}.
        </p>

        <!-- Actions -->
        <div class="flex gap-2">
          <button
            @click="showModal = false"
            class="sk-btn sk-btn-ghost flex-1"
          >
            Cancelar
          </button>
          <button
            @click="confirmDelete"
            class="sk-btn flex-1"
            :class="sliderIndex === steps.length - 1
              ? 'bg-rose-500 text-white hover:bg-rose-400'
              : 'bg-rose-500/[0.18] text-rose-200 hover:bg-rose-500/30'"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, nextTick, watch, watchEffect, onMounted, onBeforeUnmount } from 'vue'
import { useEventStore } from '@/stores/events'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FilaDisco from '@/components/visual/FilaDisco.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import StatIcon from '@/components/StatIcon.vue'
import BotonCorazon from '@/components/BotonCorazon.vue'
import { useCorazon } from '@/composables/useCorazon'

const { events, clearEvents, deleteOlderThan } = useEventStore()

const showModal  = ref(false)
const feedback   = ref('')
const sliderIndex = ref(0)
const search = ref('')
const selectedMonth = ref('all')
const monthMenuOpen = ref(false)
const monthFilterRef = ref(null)

function normalizeText (value) {
  return (value || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function isExcludedEntry (event) {
  const track = normalizeText(event?.track)
  const artist = normalizeText(event?.artist)
  const combined = `${track} ${artist}`.trim()
  if (!combined) return false
  if (combined.includes('publicidad')) return true
  if (combined.includes('anuncio')) return true
  if (combined.includes('spotify')) return true
  if (track.includes('dj x') || artist.includes('dj x')) return true
  return false
}

const visibleEvents = computed(() => events.value.filter(e => !isExcludedEntry(e)))

function monthKeyFromIso (iso) {
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return ''
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${d.getFullYear()}-${m}`
}

const monthIndex = computed(() => {
  const map = new Map()
  for (const e of visibleEvents.value) {
    const key = monthKeyFromIso(e.played_at)
    if (!key) continue
    map.set(key, (map.get(key) || 0) + 1)
  }

  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, count]) => {
      const [y, m] = key.split('-').map(Number)
      const labelRaw = new Date(y, m - 1, 1).toLocaleDateString('es-ES', {
        month: 'long',
        year: 'numeric'
      })
      const label = labelRaw.charAt(0).toUpperCase() + labelRaw.slice(1)
      return { key, label, count }
    })
})

watchEffect(() => {
  if (selectedMonth.value === 'all') return
  if (!monthIndex.value.some(item => item.key === selectedMonth.value)) {
    selectedMonth.value = 'all'
  }
})

const filteredEvents = computed(() => {
  const q = search.value.trim().toLowerCase()
  return visibleEvents.value.filter(e => {
    const sameMonth = selectedMonth.value === 'all' || monthKeyFromIso(e.played_at) === selectedMonth.value
    if (!sameMonth) return false
    if (!q) return true
    return e.track?.toLowerCase().includes(q) || e.artist?.toLowerCase().includes(q)
  })
})

// La tabla renderizaba TODO el historial de golpe y formateaba cada fecha dos
// veces por fila. Con miles de reproducciones el Inicio tardaba en abrir en el
// móvil. Ahora se pagina y se formatea una sola vez por fila visible.
const PAGE_SIZE = 100
/** Lo que se ve de entrada; «Ver todo» pasa a páginas de `PAGE_SIZE`. */
const INICIALES = 5
const visibleCount = ref(INICIALES)
const todo = computed(() => visibleCount.value > INICIALES)

/**
 * De dónde salió el registro: la API de Spotify o las notificaciones (el sistema
 * de siempre). Lo anterior a esta casilla, o importado, no lo sabe y no marca nada.
 */
function origenDe (source) {
  if (source === 'spotify_api') return 'api'
  if (source === 'notification' || source === 'notification_background') return 'notif'
  return ''
}

const visibleRows = computed(() =>
  filteredEvents.value.slice(0, visibleCount.value).map(e => {
    const parts = formatDateParts(e.played_at)
    return {
      key: `${e.played_at}|${e.track}|${e.artist}`,
      track: e.track,
      artist: e.artist,
      origen: origenDe(e.source),
      cuando: new Date(e.played_at),
      date: parts.date,
      time: parts.time
    }
  })
)

// Los corazones de las filas a la vista, en una sola consulta agrupada.
const { conectada, comprobarFilas } = useCorazon()
let consulta = null
function consultarCorazones () {
  clearTimeout(consulta)
  consulta = setTimeout(() => { void comprobarFilas(visibleRows.value) }, 1500)
}
watch([visibleRows, conectada], consultarCorazones)

const hasMore = computed(() => filteredEvents.value.length > visibleRows.value.length)

function showMore () {
  visibleCount.value = todo.value ? visibleCount.value + PAGE_SIZE : PAGE_SIZE
}

/** Las filas a la vista, juntas por día: «Hoy», «Ayer», «sábado, 20 de diciembre». */
const grupos = computed(() => {
  const nombre = (d) => {
    const dias = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(d).setHours(12, 0, 0, 0)) / 86400000)
    if (dias === 0) return 'Hoy'
    if (dias === 1) return 'Ayer'
    const anio = d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }
    return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', ...anio })
  }
  const out = []
  for (const f of visibleRows.value) {
    if (out[out.length - 1]?.fecha !== f.date) out.push({ fecha: f.date, dia: f.date === '-' ? 'Sin fecha' : nombre(f.cuando), filas: [] })
    out[out.length - 1].filas.push(f)
  }
  return out
})

const buscando = ref(false)
const campoBusqueda = ref(null)
function alternarBusqueda () {
  buscando.value = !buscando.value
  if (buscando.value) void nextTick(() => campoBusqueda.value?.focus())
  else search.value = ''
}

// Al cambiar de filtro se vuelve a la primera página.
watch([search, selectedMonth], () => { visibleCount.value = search.value || selectedMonth.value !== 'all' ? PAGE_SIZE : INICIALES })

const selectedMonthLabel = computed(() => {
  if (selectedMonth.value === 'all') return 'Todos los meses'
  const item = monthIndex.value.find(x => x.key === selectedMonth.value)
  return item ? `${item.label} (${item.count})` : 'Todos los meses'
})

function toggleMonthMenu () {
  monthMenuOpen.value = !monthMenuOpen.value
}

function selectMonth (value) {
  selectedMonth.value = value
  monthMenuOpen.value = false
}

function handleOutsideMonthMenu (event) {
  if (!monthMenuOpen.value) return
  const root = monthFilterRef.value
  if (!root) return
  if (root.contains(event.target)) return
  monthMenuOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', handleOutsideMonthMenu)
  consultarCorazones()
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleOutsideMonthMenu)
  clearTimeout(consulta)
})

const sliderPct = computed(() =>
  (sliderIndex.value / (steps.length - 1)) * 100
)

const steps = [
  { value: 1,     label: '1 mes',           tick: '1m'  },
  { value: 3,     label: '3 meses',          tick: '3m'  },
  { value: 5,     label: '5 meses',          tick: '5m'  },
  { value: 10,    label: '10 meses',         tick: '10m' },
  { value: 'all', label: 'Todo el historial', tick: 'Todo' },
]

function openModal () {
  sliderIndex.value = 0
  showModal.value = true
}

function formatDateParts (iso) {
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) {
    return { date: '-', time: '--:--' }
  }

  return {
    date: d.toLocaleDateString('es-ES', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    }),
    time: d.toLocaleTimeString('es-ES', {
      hour: '2-digit', minute: '2-digit', hour12: false
    })
  }
}

function confirmDelete () {
  const step = steps[sliderIndex.value]
  showModal.value = false
  if (step.value === 'all') {
    const before = events.value.length
    clearEvents()
    feedback.value = `Se eliminaron ${before} eventos. Quedan 0.`
  } else {
    const removed = deleteOlderThan(step.value)
    feedback.value = `Se eliminaron ${removed} eventos. Quedan ${events.value.length}.`
  }
}
</script>

<style scoped>
.month-menu-enter-active,
.month-menu-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.month-menu-enter-from,
.month-menu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* Slider track */
.slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 10px;
  border-radius: 9999px;
  background: linear-gradient(
    to right,
    #f4436a 0%,
    #f4436a calc(var(--pct) * 1%),
    rgba(255, 255, 255, 0.18) calc(var(--pct) * 1%),
    rgba(255, 255, 255, 0.18) 100%
  );
  outline: none;
  cursor: pointer;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #f4436a;
  border: 2px solid #ffb5c5;
  box-shadow: 0 0 0 4px rgba(244, 67, 106, 0.18);
  cursor: pointer;
  transition: box-shadow 0.15s ease;
}

.slider::-webkit-slider-thumb:hover {
  box-shadow: 0 0 0 6px rgba(244, 67, 106, 0.3);
}

.slider::-moz-range-thumb {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #f4436a;
  border: 2px solid #ffb5c5;
  box-shadow: 0 0 0 4px rgba(244, 67, 106, 0.18);
  cursor: pointer;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-active .relative,
.modal-leave-active .relative {
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.modal-enter-from .relative,
.modal-leave-to .relative {
  transform: scale(0.95);
  opacity: 0;
}
</style>
