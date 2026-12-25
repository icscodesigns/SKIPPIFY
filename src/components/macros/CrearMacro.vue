<template>
  <div ref="raiz" class="flex scroll-mt-20 flex-col gap-4" data-crear-macro>
    <div class="flex items-center gap-3">
      <button type="button" class="sk-redondo" aria-label="Volver a Macros" data-cerrar-crear @click="$emit('cerrar')"><MacroIcon name="atras" class="h-6 w-6" /></button>
      <h2 class="min-w-0 flex-1 text-2xl font-black leading-tight tracking-[-0.03em] text-white">{{ id ? 'Editar macro' : 'Nueva macro' }}</h2>
      <button type="button" class="sk-redondo" aria-label="Empezar de cero" title="Empezar de cero" @click="vaciar"><MacroIcon name="reiniciar" class="h-5 w-5" /></button>
    </div>

    <section class="rounded-card px-3 py-5" style="background: #2b2350" data-resumen-flujo><FlujoMacro class="mx-auto max-w-lg" :macro="paraGuardar" /></section>

    <div class="sk-tablero">
      <div class="sk-columna">
        <section class="sk-card order-1 flex flex-col gap-4 p-5 max-[359px]:p-3.5">
          <h3 class="sk-title">1. ¿Qué canciones?</h3>
          <RejillaPiezas class="grid-cols-3" :model-value="draft.source.type" :opciones="origenes" etiqueta="Qué canciones" @elegir="ponerOrigen" />
          <p v-if="origen" class="text-sm font-semibold leading-snug text-slate-400">{{ origen.detail }}</p>

          <div v-if="origen?.afterPlays" class="sk-well flex flex-col gap-4 p-4" data-tras-ajustes>
            <div class="flex items-center justify-between gap-2">
              <span class="min-w-0 text-[15px] font-bold text-white">Cuántas escuchas</span>
              <span class="flex shrink-0 items-center gap-1">
                <button type="button" class="sk-redondo" :disabled="draft.source.plays <= PLAYS_MIN" aria-label="Una escucha menos" data-tras-menos @click="ajustarPlays(-1)"><MacroIcon name="menos" class="h-5 w-5" /></button>
                <span class="w-9 text-center text-2xl font-black text-white tabular-nums" aria-live="polite" data-tras-n>{{ draft.source.plays }}</span>
                <button type="button" class="sk-redondo" :disabled="draft.source.plays >= PLAYS_MAX" aria-label="Una escucha más" data-tras-mas @click="ajustarPlays(1)"><MacroIcon name="mas" class="h-5 w-5" /></button>
              </span>
            </div>
            <div class="sk-segment" role="radiogroup" aria-label="En cuánto tiempo">
              <button v-for="d in VENTANAS_DIAS" :key="d" type="button" role="radio" class="sk-segment-item" :class="draft.source.windowDays === d ? 'sk-segment-item-active' : ''" :aria-checked="draft.source.windowDays === d" :data-tras-ventana="d" @click="draft.source.windowDays = d">En {{ d }} días</button>
            </div>
          </div>

          <div v-if="origen?.needsPlaylist" class="sk-well flex flex-col gap-3 p-4" data-elegir-origen>
            <ElegirPlaylist :model-value="draft.source.playlistId" :playlists="borraDelOrigen ? escribibles : playlists" etiqueta="Elige la playlist de origen" @update:model-value="v => ponerPlaylist(draft.source, v)" />
            <p class="text-[13px] leading-snug text-slate-400">
              Las que genera Spotify (Descubrimiento semanal, Release Radar) no se pueden leer: cópialas antes a una tuya.
              <template v-if="borraDelOrigen && ajenas"> Faltan {{ ajenas }} que sólo sigues: de ellas no se puede quitar nada.</template>
            </p>
            <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm self-start" :disabled="cargando" @click="$emit('recargar')"><MacroIcon name="actualizar" class="h-4 w-4" :class="cargando ? 'animate-spin' : ''" />Actualizar la lista</button>
          </div>
        </section>
      </div>

      <div class="sk-columna">
        <section class="sk-card order-2 flex flex-col gap-4 p-5 max-[359px]:p-3.5">
          <h3 class="sk-title">2. ¿Qué hago con ellas?</h3>
          <RejillaPiezas class="grid-cols-5 max-[419px]:grid-cols-3" :model-value="draft.action.type" :opciones="acciones" etiqueta="Qué se hace con ellas" tam="s" @elegir="ponerAccion" />
          <p v-if="accion" class="text-sm font-semibold leading-snug text-slate-400">{{ accion.detail }}</p>
          <p v-if="acciones.some(a => a.apagada)" class="text-[13px] leading-snug text-slate-400">Mover y Quitar sacan las canciones de una playlist: elige una en el paso 1.</p>
        </section>

        <section v-if="!accion || accion.needsTarget" class="sk-card order-3 flex flex-col gap-4 p-5 max-[359px]:p-3.5">
          <h3 class="sk-title">3. ¿Dónde acaban?</h3>
          <RejillaPiezas class="grid-cols-4 max-[359px]:grid-cols-2" :model-value="draft.target.type" :opciones="destinos" etiqueta="Dónde acaban" @elegir="ponerDestino" />
          <div v-if="destino?.needsPlaylist" class="sk-well flex flex-col gap-3 p-4" data-elegir-destino>
            <ElegirPlaylist :model-value="draft.target.playlistId" :playlists="escribibles" etiqueta="Elige la playlist de destino" @update:model-value="v => ponerPlaylist(draft.target, v)" />
            <p v-if="ajenas" class="text-[13px] leading-snug text-slate-400">Sólo salen las tuyas y las colaborativas: en las demás Spotify no deja escribir.</p>
          </div>
          <input v-if="destino?.needsName" v-model="draft.target.newPlaylistName" type="text" maxlength="60" aria-label="Nombre de la playlist nueva" placeholder="Nombre de la playlist nueva" class="sk-input w-full" data-nombre-playlist>
        </section>

        <MacroFiltros v-if="hayFiltrosPosibles" v-model="draft.filtros" class="order-4" :macro="draft" />

        <section class="sk-card order-5 flex flex-col gap-4 p-5 max-[359px]:p-3.5">
          <h3 class="sk-title">Ponle nombre</h3>
          <input v-model="draft.name" type="text" maxlength="60" aria-label="Nombre de la macro" placeholder="Nombre (opcional)" class="sk-input w-full" data-nombre-macro>
          <p v-if="!error" class="text-sm leading-snug text-slate-300 [overflow-wrap:anywhere]" data-resumen>{{ describeMacro(paraGuardar) }}<template v-if="filtros.length">. Sólo si: {{ filtros.join(', ') }}.</template></p>
          <p v-if="avisoPrevio" class="text-sm font-semibold leading-snug text-amber-300">{{ avisoPrevio }}</p>

          <!-- Lo que haría ahora mismo, sin tocar nada. -->
          <div v-if="vista" class="sk-well flex flex-col gap-3 p-4" role="status" data-vista>
            <div v-if="vista.tracks.length || vista.descartadas" class="grid grid-cols-7 gap-2" aria-hidden="true">
              <Disco v-for="(t, i) in vista.tracks.slice(0, 14)" :key="`s${i}`" :artista="t.artists || t.name" class="w-full" />
              <Disco v-for="i in Math.min(vista.descartadas, 14 - Math.min(vista.tracks.length, 14))" :key="`n${i}`" color="#5b5d66" class="w-full opacity-30" />
            </div>
            <p class="text-center text-[17px] font-black leading-tight" :class="vista.error ? 'text-rose-300' : 'text-white'">{{ vista.titulo }}</p>
            <p v-if="vista.detalle" class="text-center text-sm leading-snug text-slate-400 [overflow-wrap:anywhere]">{{ vista.detalle }}</p>
          </div>

          <p v-if="error" class="text-sm font-semibold leading-snug text-amber-300" data-falta>{{ error }}</p>
          <div class="grid grid-cols-2 gap-2.5">
            <button type="button" class="sk-btn sk-btn-ghost px-2" :disabled="!!error || probando" data-probar @click="probar"><AjusteIcon name="ojo" class="h-5 w-5" />{{ probando ? 'Mirando…' : 'Probar' }}</button>
            <button type="button" class="sk-btn sk-btn-primary px-2" :disabled="!!error" data-guardar-macro @click="guardar"><MacroIcon name="guardar" class="h-5 w-5" />Guardar</button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * Montar o editar una macro en una sola pantalla: arriba, el dibujo que se va
 * completando; debajo, sus tres piezas, los filtros y el nombre. «Probar» dice
 * qué haría ahora mismo sin guardar ni tocar nada.
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import MacroFiltros from '@/components/MacroFiltros.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import ElegirPlaylist from '@/components/macros/ElegirPlaylist.vue'
import FlujoMacro from '@/components/macros/FlujoMacro.vue'
import RejillaPiezas from '@/components/macros/RejillaPiezas.vue'
import Disco from '@/components/visual/Disco.vue'
import { useAviso } from '@/composables/useAviso'
import {
  MACRO_ACTIONS, MACRO_SOURCES, MACRO_TARGETS, PLAYS_DEFECTO, PLAYS_MAX, PLAYS_MIN, VENTANAS_DIAS,
  actionMeta, describeMacro, sourceMeta, targetMeta, useMacros, validateDraft
} from '@/composables/useMacros'
import { ejecutarSemanales } from '@/composables/useMacrosSemanales'
import { useSpotify } from '@/composables/useSpotify'
import { SIN_FILTROS, describirFiltros, filtrosPosibles } from '@/lib/macrosFiltros'
import { ACCIONES, DESTINOS, ORIGENES, piezasDe } from '@/lib/piezasMacro'

const props = defineProps({
  /** Con qué empezar: una predefinida o una macro guardada. */
  inicial: { type: Object, default: null },
  /** La macro que se edita; '' si es nueva. */
  id: { type: String, default: '' },
  /** Tus playlists, con `writable` (propias o colaborativas). */
  playlists: { type: Array, required: true },
  cargando: { type: Boolean, default: false }
})
const emit = defineEmits(['cerrar', 'recargar'])

const { state: cuenta, missingScopes } = useSpotify()
const { createMacro, updateMacro, prepararMacro, runMacro, nativeState, vincularBoton } = useMacros()
const { avisar } = useAviso()

const enBlanco = () => ({
  name: '',
  preset: '',
  filtros: { ...SIN_FILTROS },
  source: { type: '', playlistId: '', playlistName: '', playlistWritable: null, plays: PLAYS_DEFECTO, windowDays: VENTANAS_DIAS[0] },
  action: { type: '' },
  target: { type: '', playlistId: '', playlistName: '', newPlaylistName: '', playlistWritable: null }
})
function partirDe (b) {
  const d = enBlanco()
  if (!b) return d
  return {
    name: b.name || '',
    preset: b.preset || '',
    filtros: { ...d.filtros, ...b.filtros },
    source: { ...d.source, ...b.source },
    action: { type: b.action?.type || '' },
    target: { ...d.target, ...b.target }
  }
}
const draft = reactive(partirDe(props.inicial))
const vaciar = () => Object.assign(draft, enBlanco())

const raiz = ref(null)
onMounted(() => {
  // Si sólo falta elegir la playlist de origen, se va directo a ese campo.
  const falta = props.inicial && sourceMeta(draft.source.type)?.needsPlaylist && !draft.source.playlistId
  const campo = falta && raiz.value?.querySelector('[data-elegir-origen]')
  if (campo) campo.scrollIntoView({ block: 'center' })
  else raiz.value?.scrollIntoView({ block: 'start' })
})

const origen = computed(() => sourceMeta(draft.source.type))
const accion = computed(() => actionMeta(draft.action.type))
const destino = computed(() => targetMeta(draft.target.type))

const origenes = MACRO_SOURCES.map(o => ({ ...o, pieza: ORIGENES[o.type] }))
const acciones = computed(() => MACRO_ACTIONS.map(a => ({
  ...a, pieza: ACCIONES[a.type], apagada: !!a.requiresPlaylistSource && !!origen.value && !origen.value.needsPlaylist
})))
const destinos = computed(() => MACRO_TARGETS.map(t => ({
  ...t, pieza: DESTINOS[t.type], apagada: !!accion.value && !accion.value.targets.includes(t.type)
})))

const escribibles = computed(() => props.playlists.filter(pl => pl.writable))
const ajenas = computed(() => props.playlists.length - escribibles.value.length)
/** «Mover» y «quitar del origen» borran de la playlist de origen: tiene que ser tuya. */
const borraDelOrigen = computed(() => !!accion.value?.requiresPlaylistSource)

const sinPlaylist = { playlistId: '', playlistName: '', playlistWritable: null }

function ponerOrigen (o) {
  draft.source.type = o.type
  if (!o.needsPlaylist) {
    Object.assign(draft.source, sinPlaylist)
    // «Mover» y «quitar» exigen una playlist de origen: si deja de haberla, ya no valen.
    if (borraDelOrigen.value) draft.action.type = ''
  }
}

function ponerAccion (a) {
  draft.action.type = a.type
  if (a.requiresPlaylistSource && draft.source.playlistWritable === false) Object.assign(draft.source, sinPlaylist)
  if (!a.needsTarget || !a.targets.includes(draft.target.type)) draft.target.type = ''
}

function ponerDestino (t) {
  draft.target.type = t.type
  if (!t.needsPlaylist || draft.target.playlistWritable === false) Object.assign(draft.target, sinPlaylist)
  if (!t.needsName) draft.target.newPlaylistName = ''
}

function ponerPlaylist (pieza, id) {
  const pl = props.playlists.find(p => p.id === id)
  Object.assign(pieza, { playlistId: id, playlistName: pl?.name || '', playlistWritable: pl ? pl.writable : null })
}

/** «Tras N escuchas»: una más o menos, dentro de los límites. */
function ajustarPlays (delta) {
  draft.source.plays = Math.min(PLAYS_MAX, Math.max(PLAYS_MIN, (Number(draft.source.plays) || PLAYS_DEFECTO) + delta))
}

const paraGuardar = computed(() => ({
  name: draft.name,
  preset: draft.preset,
  source: { ...draft.source },
  action: { ...draft.action },
  target: accion.value && !accion.value.needsTarget ? null : { ...draft.target },
  filtros: { ...draft.filtros }
}))

const hayFiltrosPosibles = computed(() => !!origen.value && !!accion.value && Object.values(filtrosPosibles(draft)).some(Boolean))
const filtros = computed(() => describirFiltros(draft))
const error = computed(() => validateDraft(draft))

/** Avisos que no impiden guardar, pero sí harán fallar la macro al ejecutarse. */
const avisoPrevio = computed(() => {
  const conCola = draft.action.type === 'queue' || draft.target.type === 'queue'
  if (conCola && cuenta.profile?.product && cuenta.profile.product !== 'premium') return 'Tu cuenta no es Premium: Spotify no deja usar la cola.'
  const faltan = missingScopes() || []
  return faltan.length ? `A tu sesión le faltan permisos (${faltan.join(', ')}). Desvincula y vuelve a vincular la cuenta.` : ''
})

const probando = ref(false)
const vista = ref(null)
watch(draft, () => { vista.value = null })

async function probar () {
  probando.value = true
  const copia = JSON.parse(JSON.stringify(paraGuardar.value))
  const r = await runMacro({ ...copia, id: 'borrador', enabled: true }, { dryRun: true })
  probando.value = false
  const total = r.matched + (r.descartadas || 0)
  vista.value = {
    error: !!r.error,
    tracks: r.tracks || [],
    descartadas: r.descartadas || 0,
    titulo: r.error || (total ? `Pasan ${r.matched} de ${total}` : 'Ahora mismo, ninguna'),
    detalle: r.error
      ? ''
      : total
        ? r.tracks.slice(0, 5).map(t => t.name).join(', ') + (r.matched > 5 ? '…' : '')
        : r.nota || (origen.value?.incremental ? 'Al guardarla se anota lo que ya hay: actuará sobre lo que llegue después.' : '')
  }
}

async function guardar () {
  if (error.value) return
  const enlazada = props.id && nativeState.boton.macroId === props.id
  const { origen: de, destino: a } = piezasDe(draft)
  const datos = { ...paraGuardar.value, name: draft.name.trim() || `${de.nombre} → ${a.nombre}` }
  const macro = props.id ? updateMacro(props.id, datos) : createMacro(datos)
  emit('cerrar')
  if (!macro) return
  const fallo = await prepararMacro(macro)
  // Cambiar el origen le da otro id: el botón de los auriculares sigue siendo suyo.
  if (enlazada && macro.id !== props.id) await vincularBoton(macro.id)
  if (fallo) return avisar(fallo, { error: true })
  avisar(props.id ? 'Cambios guardados.' : `«${macro.name}» creada.`)
  void ejecutarSemanales()
}
</script>
