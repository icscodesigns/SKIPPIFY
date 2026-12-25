<template>
  <div>
    <!-- Se abre sola la primera vez; después, desde el icono de la cabecera. -->
    <GuiaInteractiva :guia="guiaMacros" />

    <CrearMacro
      v-if="creando" :key="borradorId" :inicial="borrador" :id="editandoId" :playlists="playlists" :cargando="cargandoPlaylists"
      @cerrar="cerrarCrear" @recargar="loadPlaylists"
    />

    <div v-else class="sk-stagger sk-tablero">
      <div class="sk-columna">
        <!-- La cuenta de Spotify: el mismo panel que en Inicio. Es él quien gestiona la vuelta de Spotify (OAuth). -->
        <div class="order-1 flex flex-col gap-4">
          <SpotifyCuentaPanel ocultar-invitacion-macros />
          <p v-if="connected && libraryError" class="rounded-2xl bg-rose-400/[0.16] px-4 py-3 text-sm font-semibold text-rose-200" role="alert">{{ libraryError }}</p>
        </div>

        <button
          type="button" class="order-2 flex min-h-[88px] w-full items-center gap-4 rounded-card p-5 text-left transition-colors" :class="connected ? 'bg-brand-400 text-tinta hover:bg-brand-300' : 'sk-bloqueado'"
          :data-bloqueado="connected ? undefined : ''" data-crear @click="connected ? abrirCrear() : pedirCuenta()"
        >
          <span class="min-w-0 flex-1">
            <span class="block text-xl font-black leading-tight tracking-[-0.02em]">Crear una macro</span>
            <span class="mt-0.5 block text-sm font-bold leading-tight">Elige tres piezas y listo</span>
          </span>
          <CandadoIcon v-if="!connected" class="h-6 w-6 shrink-0" />
          <span v-else class="flex shrink-0" aria-hidden="true">
            <span v-for="(icono, i) in ['novedades', 'siguiente', 'megusta']" :key="icono" class="flex h-11 w-11 items-center justify-center rounded-full bg-[#101113] text-white ring-[3px] ring-brand-400 max-[359px]:h-9 max-[359px]:w-9" :class="i ? '-ml-1.5' : ''"><MacroIcon :name="icono" class="h-6 w-6 max-[359px]:h-5 max-[359px]:w-5" /></span>
          </span>
        </button>

        <section v-if="connected" class="sk-card order-3 flex flex-col gap-3.5 p-5 max-[359px]:p-3.5" data-tus-macros>
          <div class="flex items-center gap-2">
            <h2 class="sk-title min-w-0 flex-1">Tus macros <span v-if="macros.length" class="text-slate-400">{{ macros.length }}</span></h2>
            <button type="button" class="sk-redondo" :aria-expanded="verAyuda" aria-label="Cómo se ejecutan las macros" @click="verAyuda = !verAyuda"><GrupoIcono name="info" class="h-5 w-5" /></button>
            <button v-if="macros.length > 1" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :disabled="running" @click="onRunAll"><AjusteIcon name="play" class="h-4 w-4" />{{ running ? 'Ejecutando…' : 'Todas' }}</button>
          </div>

          <ul v-if="verAyuda" class="sk-well flex flex-col gap-3 p-4 text-sm leading-snug text-slate-300" data-ayuda-macros>
            <li v-for="a in AYUDA" :key="a.titulo" class="flex items-start gap-3"><Icono :name="a.icono" class="mt-0.5 h-5 w-5 shrink-0" :class="a.color" /><span class="min-w-0"><b class="text-white">{{ a.titulo }}:</b> {{ a.texto }}</span></li>
          </ul>

          <div v-if="!macros.length" class="flex flex-col items-center gap-3 py-3 text-center">
            <FlujoMacro class="w-full opacity-60" :macro="EJEMPLO" />
            <p class="text-sm font-semibold leading-snug text-slate-400">Aún no tienes ninguna. Crea una o añade una de las listas.</p>
          </div>
          <ul v-else class="flex flex-col gap-3">
            <MacroCard
              v-for="macro in macros" :key="macro.id" v-model:abierta="abierta[macro.id]" :macro="macro" :ocupada="running" :resultado="results[macro.id]" :nombre-playlist="nombreDePlaylist"
              @ejecutar="onRun(macro)" @probar="onPreview(macro)" @editar="abrirCrear(macro, macro.id)" @deshacer="hecho => onDeshacer(macro, hecho)"
            />
          </ul>
        </section>

        <!-- Sin cuenta, una muestra de para qué sirve todo esto. -->
        <section v-else class="sk-card order-3 flex flex-col gap-4 p-5">
          <h2 class="sk-title">Un ejemplo</h2>
          <FlujoMacro :macro="EJEMPLO" />
          <p class="text-sm font-semibold leading-snug text-slate-400">Cada canción nueva de una playlist acaba sola en Tus me gusta, sin abrir la app.</p>
        </section>
      </div>

      <div class="sk-columna">
        <MacrosPredefinidas class="order-4" @elegir="abrirCrear" />
        <template v-if="connected">
          <LimpiarRepetidas class="order-5" :playlists="escribibles" @cambiada="loadPlaylists" />
          <BotonAuricular v-if="nativeState.disponible && macros.length" class="order-6" />
          <MacrosDeTuGrupo class="order-7" :playlists="playlists" />
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * Macros: crear una, las guardadas, las listas para usar, limpiar repetidas, el
 * botón del auricular y las del grupo. Crear y editar ocupan toda la pestaña
 * (`/macros?crear`), así que el botón atrás del móvil vuelve a la lista.
 */
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AjusteIcon from '@/components/AjusteIcon.vue'
import CandadoIcon from '@/components/CandadoIcon.vue'
import GuiaInteractiva from '@/components/GuiaInteractiva.vue'
import LimpiarRepetidas from '@/components/LimpiarRepetidas.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import MacrosDeTuGrupo from '@/components/MacrosDeTuGrupo.vue'
import MacrosPredefinidas from '@/components/MacrosPredefinidas.vue'
import SpotifyCuentaPanel from '@/components/SpotifyCuentaPanel.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import BotonAuricular from '@/components/macros/BotonAuricular.vue'
import CrearMacro from '@/components/macros/CrearMacro.vue'
import FlujoMacro from '@/components/macros/FlujoMacro.vue'
import MacroCard from '@/components/macros/MacroCard.vue'
import Icono from '@/components/visual/Icono.vue'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { useMacros } from '@/composables/useMacros'
import { useSpotify } from '@/composables/useSpotify'
import { useTour } from '@/composables/useTour'
import { guiaMacros } from '@/guias'

const EJEMPLO = { source: { type: 'playlist_new' }, action: { type: 'copy' }, target: { type: 'liked' } }
const AYUDA = [
  { icono: 'macro:actualizar', color: 'text-brand-400', titulo: 'Va sola', texto: 'con la app cerrada. Al cambiar de canción, o en un repaso cada 15 minutos si mira una playlist.' },
  { icono: 'macro:manual', color: 'text-violet-400', titulo: 'A mano', texto: 'sólo cuando pulsas «Ejecutar» o el botón del auricular.' },
  { icono: 'grupo:calendar', color: 'text-sky-400', titulo: 'Cada lunes', texto: 'las semanales se renuevan la primera vez que abres la app esa semana.' }
]

const { state, connected, loadProfile, apiPaged } = useSpotify()
const { pedirCuenta } = useAccionesSpotify()
const { macros, runMacro, runAllEnabled, sincronizarConNativo, refrescarEstadoNativo, deshacerUltima, nativeState } = useMacros()
const route = useRoute()
const router = useRouter()

const verAyuda = ref(false)
const running = ref(false)
/** Qué macros están abiertas; el resultado de la última acción de cada una. */
const abierta = reactive({})
const results = reactive({})

// ── Crear y editar ──────────────────────────────────────────────────────────

const borrador = ref(null)
const editandoId = ref('')
const borradorId = ref(0)
const creando = computed(() => connected.value && 'crear' in route.query)

function abrirCrear (inicial = null, id = '') {
  borrador.value = inicial
  editandoId.value = id
  borradorId.value++
  // Puede haber playlists nuevas desde la última lectura (las que crean otras macros).
  if (!cargandoPlaylists.value) void loadPlaylists()
  router.push({ path: '/macros', query: { crear: null } })
}

function cerrarCrear () {
  if (window.history.state?.back) router.back()
  else router.replace('/macros')
}

// ── Playlists de la cuenta ──────────────────────────────────────────────────

const playlists = ref([])
const cargandoPlaylists = ref(false)
const libraryError = ref('')
const escribibles = computed(() => playlists.value.filter(pl => pl.writable))

/**
 * Relee las playlists de la cuenta. Se llama también al volver a la app: quien
 * acaba de crear o copiar una playlist en Spotify la espera en el desplegable,
 * y la lista se leía sólo al entrar en la pestaña.
 */
async function loadPlaylists () {
  if (!connected.value) return
  cargandoPlaylists.value = true
  try {
    // `/me/playlists` devuelve también las que solo sigues (editoriales, de
    // otras personas). Sobre esas Spotify responde 403 al escribir, así que se
    // marca aquí quién puede modificar cada una y la interfaz lo respeta.
    const profile = state.profile || await loadProfile()
    playlists.value = (await apiPaged('/me/playlists?limit=50', 1000))
      .filter(Boolean)
      .map(pl => ({
        ...pl,
        writable: (!!profile?.id && pl.owner?.id === profile.id) || pl.collaborative === true
      }))
    libraryError.value = ''
  } catch (error) {
    libraryError.value = error?.message || 'No se pudieron cargar tus playlists.'
  } finally {
    cargandoPlaylists.value = false
  }
}

function nombreDePlaylist (id) {
  const m = macros.find(x => x.source?.playlistId === id || x.target?.playlistId === id)
  return playlists.value.find(pl => pl.id === id)?.name ||
    (m?.target?.playlistId === id ? m.target.playlistName || m.target.newPlaylistName : m?.source?.playlistName) || ''
}

// ── Ejecutar, probar y deshacer ─────────────────────────────────────────────

const canciones = n => `${n} ${n === 1 ? 'canción' : 'canciones'}`

async function onPreview (macro) {
  running.value = true
  const r = await runMacro(macro, { dryRun: true })
  running.value = false
  let message = r.error
  if (!message && r.matched) {
    message = `Pasarían ${canciones(r.matched)}${r.limited ? ' (por tandas, para no agotar el cupo de Spotify)' : ''}: ` +
      `${r.tracks.map(t => t.name).slice(0, 5).join(', ')}${r.matched > 5 ? '…' : ''}` +
      (r.descartadas ? ` · ${r.descartadas} fuera por los filtros` : '')
  }
  results[macro.id] = {
    error: !!r.error,
    message: message || r.nota || (r.descartadas ? 'Ninguna pasa los filtros.' : 'No hay canciones pendientes ahora mismo.')
  }
}

async function onRun (macro) {
  running.value = true
  const r = await runMacro(macro)
  running.value = false
  results[macro.id] = {
    error: !!r.error,
    message: r.error || (r.applied ? `Listo: ${canciones(r.applied)}.` : r.nota || macro.stats.lastResult || 'Sin cambios.')
  }
  await loadPlaylists()
}

async function onRunAll () {
  running.value = true
  for (const { macro, result } of await runAllEnabled()) {
    results[macro.id] = { error: !!result.error, message: result.error || (result.applied ? `Listo: ${canciones(result.applied)}.` : 'Sin cambios.') }
  }
  running.value = false
}

async function onDeshacer (macro, hecho) {
  running.value = true
  const fallo = await deshacerUltima(macro)
  running.value = false
  if (!fallo) hecho()
  results[macro.id] = { error: !!fallo, message: fallo || 'Deshecho: todo vuelve a estar como antes de esa ejecución.' }
  await loadPlaylists()
}

// ── Ciclo de vida ───────────────────────────────────────────────────────────

function onVisibilityChange () {
  // Vuelta desde Spotify: puede haber playlists nuevas.
  if (document.visibilityState === 'visible' && !cargandoPlaylists.value) void loadPlaylists()
}

const tour = useTour()

onMounted(async () => {
  // Primera visita a la pestaña: la guía se abre sola, una única vez. Si el
  // tour de la app está a la vista, espera: dos paneles a la vez no se leen.
  if (!tour.state.open) guiaMacros.autoStart()
  document.addEventListener('visibilitychange', onVisibilityChange)
  await loadPlaylists()
  // Se le pasan las macros al servicio y se recoge lo que haya hecho solo.
  await sincronizarConNativo()
  await refrescarEstadoNativo()
})
onUnmounted(() => document.removeEventListener('visibilitychange', onVisibilityChange))

// Al vincular la cuenta se cargan el perfil y las playlists.
watch(connected, si => { if (si) void loadPlaylists() })
</script>
