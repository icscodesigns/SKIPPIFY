<template>
  <div class="sk-stagger sk-tablero sk-tablero--3">
    <div class="sk-columna">
      <!-- ── Permisos del sistema ─────────────────────────────────────────── -->
      <section class="sk-card order-1 flex flex-col gap-4 p-5 max-[359px]:p-4" data-tour="permissions-required" data-permisos>
        <header class="flex items-baseline justify-between gap-3">
          <h2 class="sk-title min-w-0">Todo a punto</h2>
          <span class="shrink-0 text-base font-extrabold tabular-nums" :class="allPermissionsGranted ? 'text-brand-300' : 'text-amber-300'">{{ grantedCount }} de {{ orderedPermissionCards.length }}</span>
        </header>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="card in orderedPermissionCards" :key="card.id" type="button"
            class="flex min-w-0 flex-col items-center gap-2 rounded-3xl border-[3px] px-1 py-4 text-center transition-colors"
            :class="[card.granted ? 'bg-brand-400/[0.16] text-brand-400' : 'bg-amber-300/[0.16] text-amber-300', expandedPermissionId === card.id ? 'border-current' : 'border-transparent']"
            :aria-expanded="expandedPermissionId === card.id" :data-permiso="card.id" @click="togglePermissionInfo(card.id)"
          >
            <span class="relative" aria-hidden="true">
              <AjusteIcon :name="card.icon" class="h-[42px] w-[42px]" />
              <span class="absolute -bottom-1.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-current"><MacroIcon :name="card.granted ? 'guardar' : 'mas'" class="h-4 w-4 text-tinta" /></span>
            </span>
            <span class="mt-1 text-[13px] font-extrabold leading-tight text-white">{{ card.corto }}</span>
            <span class="text-[13px] font-bold leading-none">{{ card.granted ? 'Listo' : 'Activar' }}</span>
          </button>
        </div>

        <div v-if="permisoAbierto" :key="permisoAbierto.id" class="sk-well flex flex-col gap-3 p-4">
          <p class="text-[15px] font-extrabold leading-tight text-white">{{ permisoAbierto.title }} <span class="font-semibold text-slate-400">({{ permisoAbierto.meta }})</span></p>
          <p class="text-sm leading-snug text-slate-300">{{ permisoAbierto.description }}</p>
          <button v-if="!permisoAbierto.granted && isCapacitor" type="button" class="sk-btn bg-amber-300 text-tinta hover:bg-amber-200" :disabled="checkingPermissions" @click="activarPermiso(permisoAbierto.id)">
            {{ checkingPermissions ? 'Verificando…' : (permisoIntentado(permisoAbierto.id) ? 'Reintentar' : permisoAbierto.actionLabel) }}
          </button>
          <!-- Instrucciones manuales: sólo tras pulsar el botón y seguir sin
               concederse. Android puede negarse a abrir el ajuste, o dejar de
               preguntar tras dos negativas. -->
          <p v-if="ayudaManual(permisoAbierto.id, permisoAbierto.granted)" class="text-sm font-semibold leading-snug text-amber-200">{{ ayudaManual(permisoAbierto.id, permisoAbierto.granted) }}</p>
        </div>
        <p v-if="notifError" class="rounded-2xl bg-rose-400/[0.16] px-4 py-3 text-sm font-semibold leading-snug text-rose-200" role="alert">Error al verificar permisos: {{ notifError }}</p>
      </section>

      <!-- ── Tu cuenta ────────────────────────────────────────────────────── -->
      <SpotifyCuentaPanel class="order-2" siempre-abierto ocultar-invitacion-macros />

      <!-- ── Cuándo cuenta una canción ────────────────────────────────────── -->
      <section class="sk-card order-4 flex flex-col gap-4 p-5 max-[359px]:p-4" data-umbrales>
        <h2 class="sk-title">Cuándo cuenta una canción</h2>
        <div aria-hidden="true">
          <div class="relative h-5 text-[15px] font-extrabold leading-5 text-white tabular-nums">
            <span class="absolute -translate-x-1/2" :style="{ left: formatPercent(REGISTER_NEW_SONG_PROGRESS_RATIO) }">{{ formatPercent(REGISTER_NEW_SONG_PROGRESS_RATIO) }}</span>
            <span class="absolute -translate-x-1/2" :style="{ left: formatPercent(REGISTER_LISTEN_TIME_PROGRESS_RATIO) }">{{ formatPercent(REGISTER_LISTEN_TIME_PROGRESS_RATIO) }}</span>
          </div>
          <div class="mt-2.5 flex h-7 overflow-hidden rounded-full">
            <span class="bg-[#5b5d66]" :style="{ flexGrow: REGISTER_NEW_SONG_PROGRESS_RATIO }" />
            <span class="bg-sky-400" :style="{ flexGrow: REGISTER_LISTEN_TIME_PROGRESS_RATIO - REGISTER_NEW_SONG_PROGRESS_RATIO }" />
            <span class="bg-brand-400" :style="{ flexGrow: 1 - REGISTER_LISTEN_TIME_PROGRESS_RATIO }" />
          </div>
          <div class="mt-2 flex justify-between gap-2 text-[13px] font-bold"><span class="text-slate-400">Nada</span><span class="text-sky-300">Se registra</span><span class="text-brand-300">Suma tiempo</span></div>
        </div>
        <p class="text-sm font-semibold leading-snug text-slate-400"><span class="sr-only">Se registra a partir del {{ formatPercent(REGISTER_NEW_SONG_PROGRESS_RATIO) }} y suma tiempo a partir del {{ formatPercent(REGISTER_LISTEN_TIME_PROGRESS_RATIO) }}. </span>Si vuelve a sonar y pasa del {{ formatPercent(REGISTER_DUPLICATE_PROGRESS_RATIO) }}, es repetida.</p>
      </section>
    </div>

    <div class="sk-columna">
      <!-- ── Tu historial ─────────────────────────────────────────────────── -->
      <section class="sk-card order-3 flex flex-col gap-4 p-5 max-[359px]:p-4" data-historial>
        <h2 class="sk-title">Tu historial</h2>
        <div class="grid grid-cols-2 gap-2.5">
          <button v-for="c in COPIAS" :key="c.titulo" type="button" class="flex min-w-0 flex-col items-start gap-3 rounded-3xl bg-white/[0.07] p-4 text-left transition-colors hover:bg-white/[0.11] max-[359px]:p-3" @click="c.accion">
            <Tesela :tono="c.tono"><Icono :name="c.icono" /></Tesela>
            <span class="min-w-0"><span class="block text-base font-extrabold leading-tight text-white">{{ c.titulo }}</span><span class="mt-1 block text-[13px] font-semibold leading-snug text-slate-400">{{ c.detalle }}</span></span>
          </button>
          <input ref="importInputRef" type="file" accept="application/json,.json" class="hidden" @change="onImportFileChange">
        </div>

        <div v-if="backupPreview" class="sk-well flex flex-col gap-3.5 p-4" data-vista-previa>
          <p class="text-[15px] font-extrabold text-white">Esto es lo que trae la copia</p>
          <dl class="grid grid-cols-3 gap-2 text-center">
            <div v-for="c in [['Escuchas', backupPreview.totalTracks], ['Canciones', backupPreview.uniqueTracks], ['Artistas', backupPreview.uniqueArtists]]" :key="c[0]" class="flex min-w-0 flex-col-reverse"><dt class="text-[13px] font-semibold text-slate-400">{{ c[0] }}</dt><dd class="text-xl font-black tabular-nums text-white">{{ c[1] }}</dd></div>
          </dl>
          <p class="text-[13px] leading-snug text-slate-400">{{ backupPreview.rangeLabel }}. Esquema {{ backupPreview.schema }}, versión {{ backupPreview.version }}.</p>
          <!--
            La importación SIEMPRE reemplaza. Fusionar dejaba un historial mezcla
            de dos dispositivos con escuchas solapadas que ninguna estadística
            sabía interpretar, así que se avisa de lo que va a pasar y ya está.
          -->
          <p class="rounded-2xl bg-amber-400/[0.14] px-4 py-3 text-sm leading-snug text-amber-100">
            <b>Se reemplazará tu historial.</b>
            Las {{ currentTrackCount }} canciones que tienes ahora se sustituyen por las
            {{ backupPreview.totalTracks }} de la copia. No se puede deshacer: guarda antes una
            si quieres conservarlas.
          </p>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="sk-btn sk-btn-ghost flex-1" @click="clearPendingImport">Cancelar</button>
            <button type="button" class="sk-btn sk-btn-primary flex-1" @click="applyPendingImport">Reemplazar</button>
          </div>
        </div>

        <div v-if="backupMessage || backupWarning || backupError" class="flex flex-col gap-1.5 text-sm font-semibold leading-snug [overflow-wrap:anywhere]" role="status">
          <p v-if="backupMessage" class="text-brand-300">{{ backupMessage }}</p>
          <p v-if="backupWarning" class="text-amber-200">{{ backupWarning }}</p>
          <p v-if="backupError" class="text-rose-200">{{ backupError }}</p>
        </div>

        <div class="rounded-3xl bg-white/[0.05] p-4 max-[359px]:p-3">
          <h3 class="text-base font-extrabold leading-tight text-white">Traer tu historial de Spotify</h3>
          <p class="mb-4 mt-1 text-[13px] font-semibold leading-snug text-slate-400">Suma lo que escuchaste antes de instalar Skippify a «Hace un año», «¿Te acuerdas de esta?», las fichas, tus etapas y tus récords. No cambia el resto de tus estadísticas.</p>
          <ImportarHistorial />
        </div>

        <BorrarDatos />
      </section>

      <!-- ── Registro del motor ───────────────────────────────────────────── -->
      <!--
        Una fila por canción con su decisión, los criterios y el calibrado de ese
        momento y la medición de fundido. Sirve para averiguar por qué una canción
        no se saltó y para medir con qué precisión se detecta un fundido, así que
        se exporta aparte de la copia.
      -->
      <section v-if="isCapacitor" class="sk-card order-5 flex flex-col gap-3 p-5 max-[359px]:p-4" data-registro>
        <h2 class="sk-title">Registro del motor</h2>
        <div v-for="a in ajustesRegistro" :key="a.titulo" class="flex flex-col gap-2.5 rounded-3xl bg-white/[0.06] p-3">
          <div class="flex items-center gap-3">
            <Tesela :tono="a.tono"><Icono :name="a.icono" /></Tesela>
            <button type="button" class="min-w-0 flex-1 py-1 text-left text-[15px] font-bold leading-tight text-white" :aria-expanded="ayudaRegistro === a.titulo" @click="ayudaRegistro = ayudaRegistro === a.titulo ? '' : a.titulo">{{ a.titulo }}&nbsp;<GrupoIcono name="info" class="ml-0.5 inline h-[18px] w-[18px] align-[-4px] text-slate-400" /></button>
            <Interruptor :model-value="a.valor" :etiqueta="a.etiqueta" @update:model-value="a.poner" />
          </div>
          <p v-if="ayudaRegistro === a.titulo" class="px-1 pb-1 text-sm leading-snug text-slate-300">{{ a.ayuda }}</p>
        </div>
        <button type="button" class="sk-btn sk-btn-ghost w-full" :disabled="playLogBusy" @click="exportSkipLog"><AjusteIcon name="registro" class="h-5 w-5" />{{ playLogBusy ? 'Exportando…' : `Exportar registro${playLogTotal ? ` (${playLogTotal})` : ''}` }}</button>
        <p v-if="playLogMessage" class="text-sm font-semibold leading-snug text-brand-300 [overflow-wrap:anywhere]" role="status">{{ playLogMessage }}</p>
        <p v-if="playLogError" class="text-sm font-semibold leading-snug text-rose-200" role="alert">{{ playLogError }}</p>
      </section>
    </div>

    <div class="sk-columna">
      <!--
        La comprobación automática al arrancar es silenciosa a propósito: sin
        cobertura no debe dar la lata. El precio es que un fallo real se ve igual
        que «no hay nada nuevo», así que aquí sí se enseña lo que ocurre.
      -->
      <section class="sk-card order-6 flex flex-col gap-4 p-5 max-[359px]:p-4" data-actualizaciones>
        <div class="flex flex-wrap items-center gap-3.5">
          <Aro class="w-16" :valor="100" :color="hayNueva ? '#f7c948' : '#1ed760'" :grosor="10">
            <UpdateIcon v-if="hayNueva" class="h-9 w-9 text-amber-300" />
            <MacroIcon v-else-if="alDia" name="guardar" class="h-9 w-9 text-brand-400" />
            <AjusteIcon v-else name="version" class="h-9 w-9 text-brand-400" />
          </Aro>
          <div class="min-w-0 flex-1 basis-[5.5rem]">
            <h2 class="text-xl font-black leading-tight tracking-[-0.02em] text-white">{{ hayNueva ? 'Hay una nueva' : (alDia ? 'Al día' : 'Tu versión') }}</h2>
            <p class="mt-0.5 text-sm font-semibold leading-snug text-slate-400" data-version-instalada>
              <template v-for="(parte, i) in installedVersionParts" :key="i"><span class="inline-block whitespace-nowrap">{{ parte }}</span>{{ ' ' }}</template>
            </p>
          </div>
          <!-- Mientras comprueba sólo gira el icono: el botón no cambia de ancho. No usa
               disabled (cambia el aspecto): un guardián ignora el segundo toque. -->
          <button v-if="!ES_PLAY" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :aria-busy="updateBusy" data-buscar-actualizaciones @click="checkForUpdates"><GrupoIcono name="refresh" class="h-5 w-5" :class="updateBusy ? 'animate-spin' : ''" />Buscar</button>
        </div>
        <!-- El mensaje ocupa su hueco desde la primera pulsación y pasa de
             «Comprobando…» al resultado sin mover nada. -->
        <p v-if="updateCheckMessage" class="flex min-h-[3.25rem] items-center rounded-2xl px-4 py-3 text-sm font-semibold leading-snug" :class="updateCheckFailed ? 'bg-rose-500/[0.16] text-rose-100' : 'bg-brand-400/[0.14] text-brand-100'" role="status" data-resultado-actualizacion>{{ updateCheckMessage }}</p>
        <p v-if="ES_PLAY" class="text-sm font-semibold leading-snug text-slate-400">Las actualizaciones llegan desde Google Play.</p>
        <p v-else-if="!isCapacitor" class="text-sm font-semibold leading-snug text-slate-400">Sólo en la app instalada; en el navegador no hay nada que actualizar.</p>
      </section>

      <!-- Punto fijo de entrada al tour: aquí se repite cuando ya se terminó. -->
      <section class="sk-card order-7 flex flex-col gap-4 p-5 max-[359px]:p-4" data-tour="help" data-ayuda>
        <h2 class="sk-title">Ayuda</h2>
        <div class="grid grid-cols-3 gap-2">
          <button v-for="a in AYUDAS" :key="a.titulo" type="button" class="flex min-w-0 flex-col items-center gap-2.5 rounded-3xl bg-white/[0.07] px-1 py-4 text-center transition-colors hover:bg-white/[0.11]" :data-ayuda-id="a.id" @click="a.accion">
            <Tesela :tono="a.tono"><AjusteIcon :name="a.icono" /></Tesela>
            <span class="text-[13px] font-extrabold leading-tight text-white">{{ a.titulo }}</span>
          </button>
        </div>
        <DiagnosticoPanel ref="diagnostico" />
        <p class="text-[13px] font-semibold text-slate-400">{{ APP_SIGNATURE }}</p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { useNotifListener } from '@/composables/useNotifListener'
import { useEventStore } from '@/stores/events'
import { useFeatures, sanitizeListeningMode, sanitizeSkipInterval } from '@/composables/useFeatures'
import { useAppUpdate } from '@/composables/useAppUpdate'
import { ES_PLAY } from '@/lib/canal.js'
import { abrirPoliticaPrivacidad } from '@/lib/privacidad.js'
import { usePlayLog } from '@/composables/usePlayLog'
import { useTour } from '@/composables/useTour'
import UpdateIcon from '@/components/UpdateIcon.vue'
import ImportarHistorial from '@/components/ImportarHistorial.vue'
import BorrarDatos from '@/components/BorrarDatos.vue'
import SpotifyCuentaPanel from '@/components/SpotifyCuentaPanel.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import MacroIcon from '@/components/MacroIcon.vue'
import Aro from '@/components/visual/Aro.vue'
import Icono from '@/components/visual/Icono.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Tesela from '@/components/visual/Tesela.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import { guardarArchivo } from '@/lib/guardarArchivo'
import DiagnosticoPanel from '@/components/DiagnosticoPanel.vue'
import {
  REGISTER_DUPLICATE_PROGRESS_RATIO,
  REGISTER_NEW_SONG_PROGRESS_RATIO,
  REGISTER_LISTEN_TIME_PROGRESS_RATIO
} from '@/config/appThresholds'

const {
  notifEnabled,
  notifError,
  isCapacitor,
  recheckPermission,
  postNotifGranted,
  batteryOptimizationIgnored,
  refreshSystemPermissions,
  activarPermiso,
  permisoIntentado,
  ayudaManual
} = useNotifListener()

const eventStore = useEventStore()
const { state: featureState, importPlaysToNativeHistory } = useFeatures()
const importInputRef = ref(null)
const backupPreview = ref(null)
const pendingImportPayload = ref(null)
const backupMessage = ref('')
const backupWarning = ref('')
const backupError = ref('')
const expandedPermissionId = ref(null)
/** Lo que hay guardado ahora mismo: es lo que la importación va a sustituir. */
const currentTrackCount = computed(() => eventStore.state.events.length)
const APP_VERSION = __APP_VERSION__
const APP_SIGNATURE = `Skippify ${APP_VERSION}`

// ── Actualizaciones ─────────────────────────────────────────────────────────
const appUpdate = useAppUpdate()
const tour = useTour()
const updateBusy = ref(false)
const updateCheckMessage = ref('')
const updateCheckFailed = ref(false)

/**
 * Versión instalada. Se prefiere la que informa el propio Android, porque es la
 * que de verdad manda al decidir si una release es más nueva; `__APP_VERSION__`
 * es sólo la etiqueta que se incrustó al compilar el bundle web.
 */
const installedVersionLabel = computed(() => {
  const native = appUpdate.current.value
  if (native?.versionName) return `${native.versionName} · build ${native.versionCode}`
  return APP_VERSION
})

/** «4.5.5 · build 455» → ['4.5.5', '· build 455']: sólo se parte entre partes. */
const installedVersionParts = computed(() =>
  installedVersionLabel.value.split(/\s+(?=·)/).map(parte => parte.trim()).filter(Boolean))

/**
 * Comprobación a petición del usuario.
 *
 * A diferencia de la automática del arranque, ésta SÍ cuenta lo que pasa: la
 * silenciosa llegó a ocultar durante toda una versión que las peticiones se
 * estaban cancelando por CORS, y desde fuera era idéntico a «no hay novedades».
 */
async function checkForUpdates () {
  if (updateBusy.value) return
  updateBusy.value = true
  // «Comprobando…» ocupa el hueco del resultado, que ya no desaparece y vuelve.
  updateCheckMessage.value = isCapacitor.value ? 'Comprobando si hay una versión nueva…' : ''
  updateCheckFailed.value = false

  try {
    if (!isCapacitor.value) {
      updateCheckMessage.value = 'En el navegador no hay ninguna APK que actualizar.'
      return
    }

    const hayNovedad = await appUpdate.check({ manual: true })

    if (hayNovedad) {
      const nueva = appUpdate.latest.value
      // El aviso de App.vue aparece solo al detectarla; aquí basta con decirlo.
      updateCheckMessage.value = `Disponible Skippify ${nueva.version} (build ${nueva.versionCode}).`
      return
    }

    if (appUpdate.error.value) {
      updateCheckFailed.value = true
      updateCheckMessage.value = `No se pudo comprobar: ${appUpdate.error.value}`
      return
    }

    updateCheckMessage.value = 'Ya tienes la última versión publicada.'
  } finally {
    updateBusy.value = false
  }
}

const hayNueva = computed(() => !!appUpdate.latest.value && !!appUpdate.current.value && appUpdate.latest.value.versionCode > appUpdate.current.value.versionCode)
/** Sólo se dice cuando se ha podido comprobar. */
const alDia = computed(() => !hayNueva.value && !!appUpdate.latest.value && !!appUpdate.current.value && !updateCheckFailed.value)

const diagnostico = ref(null)
const AYUDAS = [
  { id: 'tour', icono: 'tour', tono: 'brand', titulo: 'Ver el tour', accion: () => tour.start() },
  { id: 'diagnostico', icono: 'pulso', tono: 'amber', titulo: '¿No detecta?', accion: () => diagnostico.value?.ejecutar() },
  { id: 'privacidad', icono: 'escudo', tono: 'sky', titulo: 'Privacidad', accion: () => abrirPoliticaPrivacidad() }
]
const COPIAS = [
  { icono: 'stat:descargar', tono: 'brand', titulo: 'Guardar copia', detalle: 'Historial y ajustes, en un archivo', accion: () => exportBackup() },
  { icono: 'grupo:share', tono: 'sky', titulo: 'Recuperar copia', detalle: 'Sustituye a lo que tienes', accion: () => triggerImport() }
]

const FEATURES_STORAGE_KEY = 'skippify-features'
const CUSTOM_SKIP_CONFIG_KEY = 'skippify-features-custom-skip'
const BACKUP_SCHEMA = 'skippify-backup-v1'
const BACKUP_VERSION = 1
const SUPPORTED_SCHEMAS = new Set([BACKUP_SCHEMA])

const checkingPermissions = ref(false)

const orderedPermissionCards = computed(() => [
  {
    id: 'notif-access',
    icon: 'campana',
    corto: 'Leer avisos',
    title: 'Acceso a notificaciones',
    description: 'Permite detectar automáticamente las canciones reproducidas en Spotify mediante NotificationListenerService. Es obligatorio en todas las versiones de Android.',
    meta: 'Requerido',
    granted: notifEnabled.value,
    actionLabel: 'Activar permiso'
  },
  {
    id: 'post-notifications',
    icon: 'globo',
    corto: 'Mostrar avisos',
    title: 'Mostrar notificaciones',
    description: 'Necesario para mostrar notificaciones y mantener operativo el servicio de detección en primer plano.',
    meta: 'Android 13+',
    granted: postNotifGranted.value,
    actionLabel: 'Solicitar permiso'
  },
  {
    id: 'battery',
    icon: 'bateria',
    corto: 'Batería libre',
    title: 'Optimización de batería',
    description: 'Excluir Skippify evita pausas agresivas del sistema y mejora la captura cuando la app está en segundo plano.',
    meta: 'Recomendado',
    granted: batteryOptimizationIgnored.value,
    actionLabel: 'Excluir de optimización'
  }
])

const permisoAbierto = computed(() => orderedPermissionCards.value.find(c => c.id === expandedPermissionId.value) || null)
const grantedCount = computed(() => orderedPermissionCards.value.filter(card => card.granted).length)
const allPermissionsGranted = computed(() => grantedCount.value === orderedPermissionCards.value.length)

function formatPercent (ratio) {
  const numeric = Number(ratio)
  if (!Number.isFinite(numeric)) return 'N/A'
  return `${Math.round(numeric * 100)}%`
}

function togglePermissionInfo (cardId) {
  expandedPermissionId.value = expandedPermissionId.value === cardId ? null : cardId
}

/**
 * Relee el estado de los tres permisos. La activación en sí vive en
 * `useNotifListener`, compartida con la guía rápida: tenerla por duplicado ya
 * había hecho que sólo el permiso de batería explicara qué hacer al fallar.
 */
async function refreshAllStatuses () {
  if (!isCapacitor.value || checkingPermissions.value) return
  checkingPermissions.value = true
  try {
    await recheckPermission()
    await refreshSystemPermissions()
  } finally {
    checkingPermissions.value = false
  }
}

function summarizeStats (events) {
  const totalTracks = events.length
  const totalMsPlayed = events.reduce((acc, item) => acc + Number(item?.ms_played || 0), 0)
  const uniqueTracks = new Set(events.map(item => `${item?.track || ''}|${item?.artist || ''}`)).size
  const uniqueArtists = new Set(events.map(item => `${item?.artist || ''}`)).size
  return {
    totalTracks,
    uniqueTracks,
    uniqueArtists,
    totalMsPlayed
  }
}

function stableStringify (value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const keys = Object.keys(value).sort()
  const body = keys.map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')
  return `{${body}}`
}

function fnv1a32 (input) {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function computeChecksum (data) {
  return fnv1a32(stableStringify(data))
}

function formatDateLabel (iso) {
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return 'N/A'
  return d.toLocaleString()
}

function createPreview (events, meta = {}) {
  const sorted = [...events].sort((a, b) => new Date(a.played_at) - new Date(b.played_at))
  const first = sorted[0]?.played_at || null
  const last = sorted[sorted.length - 1]?.played_at || null
  return {
    totalTracks: events.length,
    uniqueTracks: new Set(events.map(item => `${item.track}|${item.artist}`)).size,
    uniqueArtists: new Set(events.map(item => item.artist)).size,
    rangeLabel: first && last ? `${formatDateLabel(first)} -> ${formatDateLabel(last)}` : 'Sin rango válido',
    schema: meta.schema || BACKUP_SCHEMA,
    version: Number(meta.version || 1)
  }
}

function buildBackupPayload () {
  const events = [...eventStore.state.events]
  let customSkipConfig = {}
  try {
    customSkipConfig = JSON.parse(localStorage.getItem(CUSTOM_SKIP_CONFIG_KEY) || '{}')
  } catch {
    customSkipConfig = {}
  }

  const data = {
    events,
    features: { ...featureState },
    customSkipConfig,
    statsSummary: summarizeStats(events)
  }

  return {
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    checksum: {
      algorithm: 'fnv1a-32',
      value: computeChecksum(data)
    },
    data
  }
}

async function exportBackup () {
  backupError.value = ''
  backupMessage.value = ''
  backupWarning.value = ''

  try {
    const payload = buildBackupPayload()
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const fileName = `skippify-backup-${stamp}.json`
    const payloadJson = JSON.stringify(payload, null, 2)

    if (typeof window.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' })
        const fileHandle = await dirHandle.getFileHandle(fileName, { create: true })
        const writable = await fileHandle.createWritable()
        await writable.write(payloadJson)
        await writable.close()

        backupMessage.value = `Copia guardada en ${dirHandle.name}/${fileName} (${payload.data.events.length} canciones).`
        return
      } catch (pickerError) {
        if (pickerError?.name === 'AbortError' || pickerError?.name === 'SecurityError') {
          backupWarning.value = 'No se pudo usar el selector de carpeta. Se usó una exportación automática.'
        } else {
          throw pickerError
        }
      }
    }

    if (isCapacitor.value && Capacitor.isNativePlatform()) {
      // La carpeta puede existir ya de una exportación anterior y un archivo con
      // el mismo nombre no se pisa: guardarArchivo lo resuelve (ver su cabecera).
      const guardado = await guardarArchivo(Filesystem, {
        directory: Directory.Documents,
        carpeta: 'Skippify/backups',
        nombre: fileName,
        data: payloadJson,
        encoding: Encoding.UTF8
      })
      backupMessage.value = `Copia guardada en Documents/${guardado.ruta} (${payload.data.events.length} canciones).`
      backupWarning.value = backupWarning.value || 'Se usó carpeta predeterminada porque el selector de carpeta no está disponible en este dispositivo.'
      return
    }

    const blob = new Blob([payloadJson], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    backupMessage.value = `Copia guardada en Descargas como ${fileName} (${payload.data.events.length} canciones).`
    backupWarning.value = backupWarning.value || 'Se usó carpeta predeterminada porque el selector de carpeta no está disponible en este navegador.'
  } catch (error) {
    const detail = (error?.message || '').toString().trim()
    backupError.value = detail
      ? `No se pudo exportar el respaldo: ${detail}`
      : 'No se pudo exportar el respaldo.'
  }
}

function triggerImport () {
  backupError.value = ''
  backupMessage.value = ''
  backupWarning.value = ''
  clearPendingImport(false)
  if (importInputRef.value) {
    importInputRef.value.value = ''
    importInputRef.value.click()
  }
}

function clearPendingImport (clearInput = true) {
  backupPreview.value = null
  pendingImportPayload.value = null
  if (clearInput && importInputRef.value) importInputRef.value.value = ''
}

function sanitizeImportedEvents (items) {
  if (!Array.isArray(items)) return []
  const seen = new Set()
  const normalized = []

  for (const event of items) {
    const playedAt = (event?.played_at || '').toString()
    const track = (event?.track || '').toString().trim()
    const artist = (event?.artist || '').toString().trim()
    if (!playedAt || !track || !artist) continue
    if (!Number.isFinite(Date.parse(playedAt))) continue

    const key = `${playedAt}|${track}|${artist}`
    if (seen.has(key)) continue
    seen.add(key)

    normalized.push({
      played_at: playedAt,
      track,
      artist,
      album: (event?.album || '').toString(),
      duration_ms: Math.max(0, Number(event?.duration_ms || 0) || 0),
      ms_played: Math.max(0, Number(event?.ms_played || 0) || 0),
      genres: Array.isArray(event?.genres) ? event.genres : [],
      source: (event?.source || '').toString(),
      reason: (event?.reason || '').toString(),
      // Se perdía al importar y provocaba eventos duplicados al reanudar una
      // canción pausada tras restaurar un respaldo.
      resume_anchor_ms: Math.max(0, Number(event?.resume_anchor_ms || 0) || 0)
    })
  }

  normalized.sort((a, b) => new Date(b.played_at) - new Date(a.played_at))
  return normalized
}

function applyImportedFeatures (incoming) {
  if (!incoming || typeof incoming !== 'object') return
  // Antes se copiaban los valores del fichero tal cual: un respaldo manipulado o
  // de una versión antigua podía dejar `listeningMode`/intervalo con valores
  // inválidos y romper las vistas Modos y Funcionalidades.
  if (typeof incoming.listeningMode === 'string') {
    featureState.listeningMode = sanitizeListeningMode(incoming.listeningMode)
  }
  if (typeof incoming.skipDuplicates === 'boolean') featureState.skipDuplicates = incoming.skipDuplicates
  if (typeof incoming.skipDuplicatesInterval === 'string') {
    featureState.skipDuplicatesInterval = sanitizeSkipInterval(incoming.skipDuplicatesInterval)
  }
  if (typeof incoming.silenceAds === 'boolean') featureState.silenceAds = incoming.silenceAds
  if (Array.isArray(incoming.silenceAdsKeywords)) {
    const keywords = incoming.silenceAdsKeywords
      .map(v => (v || '').toString().trim().toLowerCase())
      .filter((v, i, arr) => v && arr.indexOf(v) === i)
    for (const kw of ['publicidad', 'anuncio', 'anuncios']) {
      if (!keywords.includes(kw)) keywords.push(kw)
    }
    featureState.silenceAdsKeywords = keywords
  }
}

async function onImportFileChange (ev) {
  backupError.value = ''
  backupMessage.value = ''
  backupWarning.value = ''
  clearPendingImport(false)

  const file = ev?.target?.files?.[0]
  if (!file) return

  try {
    const content = await file.text()
    const parsed = JSON.parse(content)

    const schema = (parsed?.schema || '').toString()
    const version = Number(parsed?.version ?? 1)
    if (!SUPPORTED_SCHEMAS.has(schema)) {
      backupError.value = 'Esquema de respaldo no compatible.'
      return
    }
    if (!Number.isFinite(version) || version < 1 || version > BACKUP_VERSION) {
      backupError.value = 'Versión de respaldo no compatible con esta app.'
      return
    }

    const checksumBlock = parsed?.checksum
    if (checksumBlock?.algorithm === 'fnv1a-32' && typeof checksumBlock?.value === 'string') {
      const expected = computeChecksum(parsed?.data || {})
      if (checksumBlock.value !== expected) {
        backupError.value = 'Checksum inválido: el archivo parece corrupto o fue modificado.'
        return
      }
    } else {
      backupWarning.value = 'El respaldo no incluye checksum verificable. Se importará bajo tu responsabilidad.'
    }

    const candidateEvents = parsed?.data?.events ?? parsed?.events
    const sanitizedEvents = sanitizeImportedEvents(candidateEvents)
    if (!sanitizedEvents.length) {
      backupError.value = 'El archivo no contiene canciones válidas para importar.'
      return
    }

    const importedFeatures = parsed?.data?.features ?? parsed?.features
    const importedCustomSkip = parsed?.data?.customSkipConfig ?? parsed?.customSkipConfig

    pendingImportPayload.value = {
      events: sanitizedEvents,
      importedFeatures,
      importedCustomSkip,
      schema,
      version
    }
    backupPreview.value = createPreview(sanitizedEvents, { schema, version })
    backupMessage.value = `Archivo validado. Revisa la vista previa y confirma la importación (${sanitizedEvents.length} canciones).`
  } catch {
    backupError.value = 'No se pudo importar el archivo. Verifica que sea un JSON válido de Skippify.'
  }
}

async function applyPendingImport () {
  backupError.value = ''
  backupMessage.value = ''
  const payload = pendingImportPayload.value
  if (!payload) return

  const importedEvents = payload.events
  const nextEvents = importedEvents

  eventStore.setEvents(nextEvents)

  if (payload.importedFeatures && typeof payload.importedFeatures === 'object') {
    applyImportedFeatures(payload.importedFeatures)
    try { localStorage.setItem(FEATURES_STORAGE_KEY, JSON.stringify({ ...featureState })) } catch { /* ignored */ }
  }

  if (payload.importedCustomSkip && typeof payload.importedCustomSkip === 'object') {
    try { localStorage.setItem(CUSTOM_SKIP_CONFIG_KEY, JSON.stringify(payload.importedCustomSkip)) } catch { /* ignored */ }
  }

  const resumen = `Historial reemplazado: ${nextEvents.length} canciones importadas.`
  backupMessage.value = resumen
  clearPendingImport()

  // El motor de duplicadas decide contra su propia base de datos nativa, no
  // contra este almacén: las escuchas importadas hay que sembrárselas aparte.
  // Sin esto aparecían en las estadísticas pero no se saltaban nunca.
  const sembradas = await importPlaysToNativeHistory(importedEvents)
  if (sembradas > 0) {
    backupMessage.value = `${resumen} ${sembradas} escuchas añadidas al historial de repetidas.`
  }
}

function onAppVisibleAgain () {
  if (document.visibilityState === 'visible') {
    refreshAllStatuses()
  }
}

const {
  busy: playLogBusy,
  total: playLogTotal,
  fundidoMedir,
  fundidoCompartir,
  exportPlayLog,
  refreshTotal: refreshPlayLogTotal,
  leerAjustesFundido,
  setFundidoMedir,
  setFundidoCompartir
} = usePlayLog()
const ayudaRegistro = ref('')
const ajustesRegistro = computed(() => [
  {
    titulo: 'Medir fundidos entre canciones',
    etiqueta: 'Medir fundido',
    icono: 'ajuste:pulso',
    tono: 'violet',
    valor: fundidoMedir.value,
    poner: setFundidoMedir,
    ayuda: 'Experimental. Cubre DJ, Mix y el crossfade de Spotify. Tras escuchar 30 minutos seguidos, te pregunta en una notificación si hubo fundido.'
  },
  {
    titulo: 'Compartir registro con mis grupos',
    etiqueta: 'Compartir mi registro de funcionalidad con mis grupos',
    icono: 'grupo:users',
    tono: 'rose',
    valor: fundidoCompartir.value,
    poner: setFundidoCompartir,
    ayuda: 'Activado por defecto. Todos los miembros de tus grupos pueden ver y descargar los títulos, artistas y horas de lo que escuchas. Desactívalo y se retira de tus grupos; la versión de tu app se sigue mostrando.'
  }
])
const playLogMessage = ref('')
const playLogError = ref('')

async function exportSkipLog () {
  playLogMessage.value = ''
  playLogError.value = ''
  try {
    const { path, rows } = await exportPlayLog()
    playLogMessage.value = `Registro de funcionalidad exportado en ${path} (${rows} canciones).`
  } catch (error) {
    const detail = (error?.message || '').toString().trim()
    playLogError.value = detail
      ? `No se pudo exportar el registro de funcionalidad: ${detail}`
      : 'No se pudo exportar el registro de funcionalidad.'
  }
}

onMounted(async () => {
  refreshPlayLogTotal()
  leerAjustesFundido()
  await refreshAllStatuses()
  window.addEventListener('focus', refreshAllStatuses)
  document.addEventListener('visibilitychange', onAppVisibleAgain)
})

onUnmounted(() => {
  window.removeEventListener('focus', refreshAllStatuses)
  document.removeEventListener('visibilitychange', onAppVisibleAgain)
})
</script>
