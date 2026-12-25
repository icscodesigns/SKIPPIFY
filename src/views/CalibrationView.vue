<template>
  <!-- Sin motor nativo no hay nada que calibrar -->
  <div v-if="!available" class="sk-card mx-auto flex w-full max-w-2xl items-center gap-4 p-5" data-sin-motor>
    <Disco color="#3a3c44" class="h-20 w-20" />
    <div class="min-w-0 flex-1">
      <h2 class="sk-title">Sólo en la app de Android</h2>
      <p class="mt-1 text-sm font-semibold leading-snug text-slate-400">En el navegador no hay ningún reproductor al que engancharse: aquí no hay nada que medir ni que ajustar.</p>
    </div>
  </div>

  <CalibrationWizard v-else-if="mode === 'wizard'" :iniciales="sintomas" @close="cerrarAsistente" />

  <div v-else class="sk-stagger sk-tablero sk-tablero--3">
    <div class="sk-columna">
      <!-- ── ¿Qué te pasa? ────────────────────────────────────────────────── -->
      <section class="sk-card order-1 flex flex-col gap-4 p-5 max-[359px]:p-4" data-sintomas>
        <div>
          <h2 class="sk-title">¿Qué te pasa?</h2>
          <p class="mt-1 text-sm font-semibold leading-snug text-slate-400">Elige uno o dos y busca el ajuste contigo</p>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <Sintoma v-for="s in WIZARD_SYMPTOMS" :key="s.id" :sintoma="s" :activo="sintomas.includes(s.id)" @click="elegirSintoma(s.id)" />
        </div>
        <button type="button" class="sk-btn sk-btn-primary w-full" data-empezar-prueba @click="mode = 'wizard'"><AjusteIcon name="calibrar" class="h-5 w-5" />Empezar la prueba guiada</button>
      </section>

      <!-- ── Puntos guardados ─────────────────────────────────────────────── -->
      <section class="sk-card order-6 flex flex-col gap-4 p-5 max-[359px]:p-4" data-puntos>
        <Cabecera titulo="Puntos guardados" detalle="Para volver si algo empeora" tono="brand"><template #icono><MacroIcon name="deshacer" /></template><span class="shrink-0 text-sm font-bold tabular-nums text-slate-400">{{ checkpoints.length }} / 8</span></Cabecera>
        <ul v-if="checkpoints.length" class="flex flex-col gap-2.5">
          <li v-for="point in checkpoints" :key="point.id" class="flex flex-wrap items-center gap-2 rounded-3xl bg-white/[0.06] p-3">
            <div class="min-w-0 flex-1 basis-32 pl-1"><p class="text-[15px] font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ point.name }}</p><p class="mt-0.5 text-[13px] font-semibold text-slate-400">{{ formatCheckpoint(point) }}</p></div>
            <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :disabled="busy" @click="onRestoreCheckpoint(point)">Volver a él</button>
            <button type="button" class="sk-redondo" :aria-label="`Borrar ${point.name}`" @click="deleteCheckpoint(point.id)"><MacroIcon name="vaciar" class="h-5 w-5" /></button>
          </li>
        </ul>
        <div class="flex flex-wrap gap-2">
          <input v-model="checkpointName" type="text" maxlength="40" placeholder="Nombre, por ejemplo «Va bien»" aria-label="Nombre del punto" class="sk-input min-w-0 flex-1 basis-40" @keyup.enter="onSaveCheckpoint">
          <button type="button" class="sk-btn sk-btn-primary flex-auto" @click="onSaveCheckpoint">Guardar como está</button>
        </div>
        <p v-if="checkpointMessage" class="text-sm font-semibold text-brand-300" role="status">{{ checkpointMessage }}</p>
      </section>

      <!-- ── Empezar de cero ──────────────────────────────────────────────── -->
      <section class="sk-card order-7 flex flex-col gap-4 p-5 max-[359px]:p-4" data-riesgo>
        <Cabecera titulo="Olvidar lo escuchado" detalle="Durante un tiempo no saltará nada. Tus estadísticas no cambian" tono="rose"><template #icono><MacroIcon name="vaciar" /></template></Cabecera>
        <button type="button" class="sk-btn sk-btn-danger w-full" :disabled="busy" @click="onResetHistory">{{ confirmReset ? '¿Seguro? Pulsa otra vez' : 'Olvidar' }}</button>
      </section>
    </div>

    <div class="sk-columna">
      <!-- ── Así decide el motor ──────────────────────────────────────────── -->
      <section class="sk-card order-2 flex flex-col gap-5 p-5 max-[359px]:p-4" data-parametros>
        <header class="flex items-start gap-3">
          <h2 class="sk-title min-w-0 flex-1">Así decide el motor</h2>
          <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :disabled="busy" @click="resetConfig">De fábrica</button>
        </header>
        <div class="flex items-center gap-2" role="img" :aria-label="params.map(p => `${p.label}: ${config[p.key]} ${p.unit}`).join('. ')">
          <Disco color="#a78bfa" class="h-12 w-12" />
          <div class="min-w-0 flex-1">
            <div class="flex h-11 gap-1">
              <span v-for="t in tramos" :key="t.id" class="flex min-w-[8px] items-center justify-center rounded-xl transition-[flex-grow] duration-300" :style="{ flexGrow: t.ms, flexBasis: 0, background: t.color }"><AjusteIcon v-if="t.id === 'suena'" name="play" class="h-5 w-5 shrink-0 text-tinta" /></span>
            </div>
            <div class="mt-1.5 h-2 rounded-full bg-white/[0.08]"><span class="block h-full max-w-full rounded-full bg-rose-400 transition-[width] duration-300" :style="{ width: `${silencio}%` }" /></div>
          </div>
        </div>

        <div v-for="param in params" :key="param.key" class="flex flex-col gap-2" :data-parametro="param.key">
          <div class="flex items-center gap-2.5">
            <button type="button" class="flex min-h-[32px] min-w-0 flex-1 items-center gap-2.5 text-left text-[15px] font-bold leading-tight text-white" :aria-expanded="openParam === param.key" @click="toggleParam(param.key)">
              <span class="h-3.5 w-3.5 shrink-0 rounded-full" :style="{ background: COLORES[param.key] }" />
              <span class="min-w-0">{{ param.label }}&nbsp;<GrupoIcono name="info" class="ml-0.5 inline h-[18px] w-[18px] align-[-4px] text-slate-400" /></span>
            </button>
            <span class="shrink-0 text-[15px] font-black tabular-nums text-white">{{ config[param.key] }} {{ param.unit }}</span>
          </div>
          <div class="flex items-center gap-3">
            <button type="button" class="sk-redondo disabled:opacity-40" :disabled="busy || config[param.key] <= param.min" :aria-label="`Bajar ${stepOf(param)} ${param.unit}`" @click="nudge(param, -1)"><MacroIcon name="menos" class="h-5 w-5" /></button>
            <input
              type="range" class="sk-range min-w-0 flex-1" :min="param.min" :max="param.max" :step="param.step" :value="config[param.key]" :disabled="busy" :aria-label="param.label"
              :style="{ background: `linear-gradient(90deg, ${COLORES[param.key]} ${parte(param)}%, rgba(255,255,255,0.16) ${parte(param)}%)` }" @change="apply({ [param.key]: Number($event.target.value) })"
            >
            <button type="button" class="sk-redondo disabled:opacity-40" :disabled="busy || config[param.key] >= param.max" :aria-label="`Subir ${stepOf(param)} ${param.unit}`" @click="nudge(param, 1)"><MacroIcon name="mas" class="h-5 w-5" /></button>
          </div>
          <div v-if="openParam === param.key" class="sk-well flex flex-col gap-2.5 p-4 text-sm leading-snug text-slate-300">
            <p>{{ param.summary }}</p>
            <p><b class="text-brand-300">Si lo subes:</b> {{ param.up }}</p>
            <p><b class="text-amber-200">Si lo bajas:</b> {{ param.down }}</p>
          </div>
        </div>
        <p class="text-[13px] font-semibold leading-snug text-slate-400">Para comparar, escucha cada vez las mismas 10 canciones repetidas ({{ intervalLabel }}).</p>
      </section>
    </div>

    <div class="sk-columna">
      <!-- ── Interruptores ────────────────────────────────────────────────── -->
      <section class="sk-card order-3 flex flex-col gap-2.5 p-5 max-[359px]:p-3.5" data-comportamiento>
        <h2 class="sk-title mb-1.5">Comportamiento</h2>
        <div v-for="toggle in toggles" :key="toggle.key" class="flex flex-col gap-2.5 rounded-3xl bg-white/[0.06] p-3" :data-interruptor="toggle.key">
          <div class="flex items-center gap-3">
            <Tesela :tono="ICONOS[toggle.key].tono"><Icono :name="ICONOS[toggle.key].icono" /></Tesela>
            <button type="button" class="min-w-0 flex-1 py-1 text-left text-[15px] font-bold leading-tight text-white" :aria-expanded="openToggle === toggle.key" @click="openToggle = openToggle === toggle.key ? '' : toggle.key">
              {{ toggle.label }}&nbsp;<GrupoIcono name="info" class="ml-0.5 inline h-[18px] w-[18px] align-[-4px] text-slate-400" />
              <span v-if="toggle.legacy" class="mt-0.5 block text-[13px] font-semibold text-amber-300">No recomendado</span>
            </button>
            <Interruptor :model-value="!!config[toggle.key]" :etiqueta="toggle.label" :disabled="busy" @update:model-value="v => apply({ [toggle.key]: v })" />
          </div>
          <p v-if="openToggle === toggle.key" class="px-1 pb-1 text-sm leading-snug text-slate-300">{{ toggle.summary }}</p>
        </div>
      </section>

      <!-- ── Lo que suena ─────────────────────────────────────────────────── -->
      <section v-if="session.key" class="sk-card order-4 flex items-center gap-4 p-5 max-[359px]:p-4" data-en-curso>
        <Aro class="w-20" :valor="session.requiredMs ? session.playedMs / session.requiredMs * 100 : 0" :grosor="7"><Disco :artista="session.artist" class="h-[60px] w-[60px]" /></Aro>
        <div class="min-w-0 flex-1">
          <p class="truncate text-base font-extrabold text-white">{{ session.track || 'Sin título' }}</p>
          <p class="truncate text-sm font-semibold text-slate-400">{{ session.artist || 'Sin artista' }}</p>
          <p class="mt-1 text-[13px] font-bold leading-snug" :class="session.committed ? 'text-brand-300' : 'text-slate-300'">{{ session.committed ? 'Ya cuenta como escucha' : `${fmtMs(session.playedMs)} de ${fmtMs(session.requiredMs)} para contar` }}</p>
          <p v-if="session.muted || !session.decided" class="text-[13px] font-bold leading-snug text-amber-300">{{ session.muted ? 'En silencio mientras decide' : 'Decidiendo' }}</p>
        </div>
      </section>

      <!-- ── Últimas decisiones ───────────────────────────────────────────── -->
      <section class="sk-card order-5 flex flex-col gap-4 p-5 max-[359px]:p-4" data-decisiones>
        <header class="flex items-center gap-2">
          <h2 class="sk-title min-w-0 flex-1">Últimas decisiones</h2>
          <button type="button" class="sk-redondo" :class="autoRefresh ? '!bg-brand-400 !text-tinta' : ''" :aria-pressed="autoRefresh" aria-label="Actualizar solo" title="Actualizar solo" @click="autoRefresh = !autoRefresh; refresh()"><GrupoIcono name="refresh" class="h-5 w-5" /></button>
          <button v-if="log.length" type="button" class="sk-redondo" aria-label="Vaciar la lista" title="Vaciar" @click="clearLog"><MacroIcon name="vaciar" class="h-5 w-5" /></button>
        </header>
        <p v-if="!log.length" class="text-sm font-semibold leading-snug text-slate-400">Pon música en Spotify y vuelve aquí.</p>
        <!-- Lista con desplazamiento propio: crecería sin fin. -->
        <ul v-else class="-mr-2 flex max-h-[26rem] flex-col gap-3 overflow-y-auto pr-2">
          <li v-for="(entry, i) in log" :key="i">
            <button type="button" class="flex w-full items-center gap-3 text-left" :aria-expanded="openEntry === i" @click="toggleEntry(i)">
              <Disco :artista="entry.artist || entry.track" class="h-11 w-11" />
              <span class="min-w-0 flex-1"><span class="block truncate text-[15px] font-bold text-white">{{ entry.track || reasonLabel(entry.reason) }}</span><span class="block text-[13px] font-semibold tabular-nums text-slate-400">{{ fmtTime(entry.at) }}</span></span>
              <span class="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-bold" :class="(ACCIONES[entry.action] || ACCIONES.otra).clase">{{ ACCIONES[entry.action]?.texto || entry.action }}</span>
            </button>
            <div v-if="openEntry === i" class="sk-well mt-2 p-3 text-[13px] leading-snug text-slate-300 [overflow-wrap:anywhere]">
              <p v-if="entry.track" class="font-bold text-white">{{ entry.artist || 'Sin artista' }}</p>
              <p>{{ reasonLabel(entry.reason) }}</p>
              <p class="mt-1 text-slate-400">Fuente {{ entry.source }}<template v-if="entry.positionMs >= 0">, posición {{ entry.positionMs }} ms</template><template v-if="entry.sessionAgeMs != null">, edad {{ entry.sessionAgeMs }} ms</template><template v-if="entry.lookupUs">, consulta {{ entry.lookupUs }} µs</template></p>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import CalibrationWizard from '@/components/CalibrationWizard.vue'
import Sintoma from '@/components/calibracion/Sintoma.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import MacroIcon from '@/components/MacroIcon.vue'
import Aro from '@/components/visual/Aro.vue'
import Cabecera from '@/components/visual/Cabecera.vue'
import Disco from '@/components/visual/Disco.vue'
import Icono from '@/components/visual/Icono.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { WIZARD_SYMPTOMS } from '@/composables/useCalibrationWizard'
import {
  useCalibration,
  CALIBRATION_PARAMS,
  CALIBRATION_TOGGLES,
  stepFor
} from '@/composables/useCalibration'

const REASONS = {
  duplicada: 'ya sonaba en la ventana → saltada',
  no_duplicada: 'sin escucha previa en la ventana',
  fuera_de_ventana: 'la canción ya iba muy avanzada',
  sin_posicion: 'el MediaSession no dio posición fiable',
  estabilizando: 'esperando a que asienten los metadatos',
  indice_cargando: 'el índice aún se estaba cargando',
  funcion_desactivada: 'saltar repetidas está desactivado',
  sin_metadatos: 'sin canción/artista utilizable',
  pista_cambiada: 'la pista viva ya no coincidía',
  esperando_decision: 'silenciada mientras se decide',
  cambio_de_pista: 'cambió la canción',
  tras_salto: 'tras completar el salto',
  salto_abortado: 'el salto se canceló',
  failsafe: 'venció el silencio de seguridad',
  premute_desactivado: 'silenciado desactivado por el usuario',
  detach: 'se perdió la conexión con Spotify',
  sin_transporte: 'sin acceso al reproductor'
}

const INTERVAL_LABELS = {
  '1h': 'última hora',
  '1d': 'último día',
  '1w': 'última semana',
  '2w': 'últimas 2 semanas',
  '1m': 'último mes',
  '3m': 'últimos 3 meses',
  '6m': 'últimos 6 meses',
  '1y': 'último año'
}

const {
  available, busy, config, session, log, checkpoints,
  refresh, apply, resetConfig, clearLog, resetHistory,
  saveCheckpoint, restoreCheckpoint, deleteCheckpoint
} = useCalibration()

const route = useRoute()

/** En el orden en que pasa: esperar, decidir, volver a sonar; y el tope del silencio. */
const ORDEN = ['minStableMs', 'decisionWindowMs', 'unmuteDelayMs', 'premuteMaxMs']
const params = ORDEN.map(k => CALIBRATION_PARAMS.find(p => p.key === k))
const COLORES = { minStableMs: '#f7c948', decisionWindowMs: '#4fb8ff', unmuteDelayMs: '#a78bfa', premuteMaxMs: '#ff6b88' }
const ICONOS = {
  premute: { icono: 'feature:silencio', tono: 'amber' },
  restartOnKeep: { icono: 'macro:reiniciar', tono: 'sky' },
  telemetry: { icono: 'ajuste:registro', tono: 'violet' },
  chainBrake: { icono: 'ajuste:pausa', tono: 'rose' },
  pauseToSkip: { icono: 'macro:manual', tono: 'slate' }
}
const ACCIONES = {
  saltada: { texto: 'Saltada', clase: 'bg-rose-400/[0.2] text-rose-200' },
  salto_abortado: { texto: 'Salto cancelado', clase: 'bg-amber-400/[0.2] text-amber-200' },
  silenciada: { texto: 'En silencio', clase: 'bg-violet-400/[0.2] text-violet-200' },
  pista_reiniciada: { texto: 'Desde el principio', clase: 'bg-sky-400/[0.2] text-sky-200' },
  sonido_restaurado: { texto: 'Con sonido', clase: 'bg-brand-400/[0.2] text-brand-200' },
  conservada: { texto: 'Sonó', clase: 'bg-brand-400/[0.2] text-brand-200' },
  otra: { clase: 'bg-white/[0.1] text-slate-300' }
}
const toggles = CALIBRATION_TOGGLES

/** `null` = ajustes a mano; 'wizard' = la prueba guiada. */
const mode = ref(route.query.asistente === '1' ? 'wizard' : null)

/** Lo que se ha marcado antes de empezar la prueba: pasa al asistente. */
const sintomas = ref([])
function elegirSintoma (id) {
  sintomas.value = sintomas.value.includes(id) ? sintomas.value.filter(x => x !== id) : [...sintomas.value, id].slice(-2)
}
function cerrarAsistente () {
  mode.value = null
  sintomas.value = []
}

/** La línea del tiempo: lo que se espera, lo que queda para decidir, el sonido que vuelve y la canción. */
const tramos = computed(() => {
  const c = config.value
  return [
    { id: 'espera', ms: c.minStableMs, color: COLORES.minStableMs },
    { id: 'decide', ms: Math.max(0, c.decisionWindowMs - c.minStableMs), color: COLORES.decisionWindowMs },
    { id: 'sonido', ms: c.unmuteDelayMs, color: COLORES.unmuteDelayMs },
    { id: 'suena', ms: Math.max(2500, c.decisionWindowMs * 0.4), color: '#1ed760' }
  ]
})
const silencio = computed(() => Math.min(100, config.value.premuteMaxMs / tramos.value.reduce((s, t) => s + t.ms, 0) * 100))
const parte = p => (config.value[p.key] - p.min) / (p.max - p.min) * 100

const openToggle = ref('')
const autoRefresh = ref(true)
const confirmReset = ref(false)
const checkpointName = ref('')
const checkpointMessage = ref('')
/** Detalle largo abierto: uno cada vez, para que la pantalla no crezca. */
const openParam = ref('')
const openEntry = ref(-1)
let timer = null
let messageTimer = null

const intervalLabel = computed(() => INTERVAL_LABELS[config.value.interval] || 'periodo configurado')

function stepOf (param) {
  return stepFor(param)
}

function toggleParam (key) {
  openParam.value = openParam.value === key ? '' : key
}

function toggleEntry (index) {
  openEntry.value = openEntry.value === index ? -1 : index
}

function nudge (param, direction) {
  const next = Number(config.value[param.key]) + direction * stepFor(param)
  apply({ [param.key]: Math.min(param.max, Math.max(param.min, next)) })
}

function onSaveCheckpoint () {
  const saved = saveCheckpoint(checkpointName.value)
  checkpointName.value = ''
  showMessage(`Guardado «${saved.name}».`)
}

async function onRestoreCheckpoint (point) {
  await restoreCheckpoint(point.id)
  showMessage(`Restaurada la configuración «${point.name}».`)
}

function showMessage (text) {
  checkpointMessage.value = text
  if (messageTimer) clearTimeout(messageTimer)
  messageTimer = setTimeout(() => { checkpointMessage.value = '' }, 5000)
}

async function onResetHistory () {
  // Doble pulsación: es irreversible y la pantalla se usa con música sonando.
  if (!confirmReset.value) {
    confirmReset.value = true
    setTimeout(() => { confirmReset.value = false }, 4000)
    return
  }
  confirmReset.value = false
  await resetHistory()
}

function formatCheckpoint (point) {
  const when = new Date(point.savedAt)
  const stamp = Number.isNaN(when.getTime()) ? '—' : when.toLocaleString('es-ES')
  return stamp
}

function reasonLabel (reason) {
  const texto = REASONS[reason] || reason || 'Sin motivo'
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function fmtMs (ms) {
  const n = Number(ms || 0)
  if (!Number.isFinite(n) || n <= 0) return '0s'
  return n < 1000 ? `${n}ms` : `${(n / 1000).toFixed(1)}s`
}

function fmtTime (epochMs) {
  const d = new Date(Number(epochMs || 0))
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString('es-ES')
}

onMounted(() => {
  refresh()
  timer = setInterval(() => { if (autoRefresh.value) refresh() }, 2000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (messageTimer) clearTimeout(messageTimer)
})
</script>
