<template>
  <section class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-4" data-macros-grupo>
    <h2 class="sk-title">De tu grupo</h2>

    <!-- Sin grupos: invitación a unirse. -->
    <button v-if="!hasGroups" type="button" class="sk-well flex items-center gap-3 p-3.5 text-left" data-macros-sin-grupo @click="irAGrupos">
      <Tesela tono="violet"><GrupoIcono name="users" /></Tesela>
      <span class="min-w-0 flex-1"><span class="block text-[15px] font-extrabold leading-tight text-white">Únete a un grupo</span><span class="mt-0.5 block text-sm leading-snug text-slate-400">Verás aquí las macros de tus amigos.</span></span>
      <MacroIcon name="siguiente" class="h-5 w-5 shrink-0 text-slate-400" />
    </button>

    <template v-else>
      <p v-if="aviso" class="rounded-2xl bg-brand-400/[0.16] px-4 py-3 text-sm font-semibold text-brand-100" role="status">{{ aviso }}</p>
      <p v-if="!lista.length" class="sk-well p-4 text-sm font-semibold leading-snug text-slate-400">Nadie ha compartido macros todavía.</p>

      <ul v-else class="flex flex-col gap-3">
        <li v-for="m in lista" :key="m.clave" class="rounded-3xl bg-white/[0.06] p-3.5" data-macro-compartida>
          <div class="flex flex-wrap items-center gap-x-3 gap-y-2.5">
            <Avatar :nombre="m.autor" class="h-11 w-11 text-base" />
            <div class="min-w-0 flex-1 basis-24">
              <h3 class="line-clamp-2 text-base font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ m.nombre }}</h3>
              <p class="truncate text-[13px] font-semibold text-slate-400" :title="m.grupos.join(', ')">de {{ m.autor }} · {{ m.grupos.length > 1 ? `${m.grupos.length} grupos` : m.grupos[0] }}</p>
            </div>
            <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" data-clonar @click="clonar(m)"><GrupoIcono name="copy" class="h-4 w-4" />Clonar</button>
          </div>
          <FlujoMacro class="mt-3.5" :macro="m" />

          <!-- Editor de la copia: tus playlists, no las de quien la compartió. -->
          <div v-if="clon && clon.clave === m.clave" class="mt-3.5 flex flex-col gap-3 rounded-[20px] bg-violet-400/[0.14] p-3.5" data-clon>
            <h4 class="text-[15px] font-extrabold text-white">Personaliza tu copia</h4>
            <input v-model="clon.draft.name" type="text" maxlength="60" aria-label="Nombre de la macro" placeholder="Nombre de la macro" class="sk-input w-full">
            <ElegirPlaylist v-if="origenMeta?.needsPlaylist" v-model="clon.draft.source.playlistId" :playlists="origenes" etiqueta="Tu playlist de origen" @update:model-value="syncOrigen" />
            <ElegirPlaylist v-if="destinoMeta?.needsPlaylist" v-model="clon.draft.target.playlistId" :playlists="destinos" etiqueta="Tu playlist de destino" @update:model-value="syncDestino" />
            <input v-if="destinoMeta?.needsName" v-model="clon.draft.target.newPlaylistName" type="text" maxlength="60" aria-label="Nombre de la playlist nueva" placeholder="Nombre de la playlist nueva" class="sk-input w-full">
            <p v-if="errorClon" class="text-sm font-semibold leading-snug text-amber-300">{{ errorClon }}</p>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" class="sk-btn sk-btn-ghost px-2" @click="clon = null">Cancelar</button>
              <button type="button" class="sk-btn sk-btn-primary px-2" :disabled="!!errorClon" data-guardar-clon @click="guardarClon">Guardar</button>
            </div>
          </div>
        </li>
      </ul>
    </template>

    <!-- Encendido por defecto; al apagarlo se retira lo publicado. -->
    <div class="flex min-h-[44px] items-center gap-3" data-compartir-macros>
      <GrupoIcono name="share" class="h-7 w-7 shrink-0 text-violet-400" />
      <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">Compartir las mías</span>
      <Interruptor :model-value="compartirMacros" etiqueta="Compartir mis macros con mis grupos" :disabled="cambiando" @update:model-value="alternar" />
    </div>
    <p class="-mt-2 text-[13px] leading-snug text-slate-400">Sólo su nombre y sus piezas, y sólo en tus grupos: nunca tus playlists ni tu cuenta. Si lo apagas se retiran, aunque quien ya las recibió puede conservar su copia.</p>
  </section>
</template>

<script setup>
/**
 * «De tu grupo»: las macros que los miembros de tus grupos han compartido
 * (sólo su estructura: ver lib/macrosCompartidas.js) y el conmutador para
 * compartir las tuyas. «Clonar» abre un editor con la estructura de la otra
 * persona y SIN sus playlists: hay que elegir las tuyas (los ids de otra cuenta
 * no valen) antes de guardarla en «Tus macros».
 */
import { computed, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import MacroIcon from '@/components/MacroIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import ElegirPlaylist from '@/components/macros/ElegirPlaylist.vue'
import FlujoMacro from '@/components/macros/FlujoMacro.vue'
import Avatar from '@/components/visual/Avatar.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { actionMeta, createMacro, sourceMeta, targetMeta, validateDraft } from '@/composables/useMacros'
import { borradorDesdeCompartida } from '@/lib/macrosCompartidas'

const props = defineProps({
  /** Tus playlists, con `writable` (propias o colaborativas). */
  playlists: { type: Array, default: () => [] }
})

const router = useRouter()
const { hasGroups, compartirMacros, fijarCompartirMacros, macrosDeMisGrupos } = useLocalLeague()

const lista = computed(() => macrosDeMisGrupos.value)

const cambiando = ref(false)
async function alternar () {
  cambiando.value = true
  try { await fijarCompartirMacros(!compartirMacros.value) } finally { cambiando.value = false }
}

function irAGrupos () {
  router.push('/comunidad')
}

// ── Clonar ──────────────────────────────────────────────────────────────────

const clon = ref(null)
const aviso = ref('')
let avisoTimer = null

function clonar (m) {
  clon.value = { clave: m.clave, draft: reactive(borradorDesdeCompartida(m)) }
}

const origenMeta = computed(() => sourceMeta(clon.value?.draft.source.type))
const destinoMeta = computed(() => targetMeta(clon.value?.draft.target?.type))
const accionMeta = computed(() => actionMeta(clon.value?.draft.action.type))

/** «Mover» y «quitar del origen» borran del origen: sólo sirven tus playlists escribibles. */
const origenes = computed(() => accionMeta.value?.requiresPlaylistSource
  ? props.playlists.filter(pl => pl.writable)
  : props.playlists)
const destinos = computed(() => props.playlists.filter(pl => pl.writable))

function syncOrigen () {
  const d = clon.value?.draft
  const pl = props.playlists.find(p => p.id === d.source.playlistId)
  d.source.playlistName = pl?.name || ''
  d.source.playlistWritable = pl ? pl.writable : null
}

function syncDestino () {
  const d = clon.value?.draft
  const pl = props.playlists.find(p => p.id === d.target.playlistId)
  d.target.playlistName = pl?.name || ''
  d.target.playlistWritable = pl ? pl.writable : null
}

const errorClon = computed(() => (clon.value ? validateDraft(clon.value.draft) : ''))

function guardarClon () {
  if (!clon.value || errorClon.value) return
  const d = clon.value.draft
  const macro = createMacro({
    name: d.name,
    source: { ...d.source },
    action: { ...d.action },
    target: accionMeta.value?.needsTarget ? { ...d.target } : null,
    filtros: { ...d.filtros }
  })
  clon.value = null
  aviso.value = `Añadida a «Tus macros»: ${macro.name}`
  clearTimeout(avisoTimer)
  avisoTimer = setTimeout(() => { aviso.value = '' }, 5000)
}

onUnmounted(() => clearTimeout(avisoTimer))
</script>
