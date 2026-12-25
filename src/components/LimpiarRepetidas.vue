<template>
  <section class="sk-card p-5 max-[359px]:p-4">
    <button type="button" class="flex w-full items-center gap-4 rounded-2xl text-left" :aria-expanded="abierto" data-limpiar-abrir @click="abierto = !abierto">
      <Pila :n="4" color="#f7c948" class="h-14 w-[92px]" />
      <span class="min-w-0 flex-1">
        <span class="sk-title block">Limpiar repetidas</span>
        <span class="mt-0.5 block text-sm font-semibold leading-snug text-slate-400">De una playlist tuya</span>
      </span>
      <GrupoIcono name="chevron" class="h-6 w-6 shrink-0 text-slate-400 transition-transform duration-200" :class="abierto ? 'rotate-90' : ''" />
    </button>

    <div v-if="abierto" class="mt-4 flex flex-col gap-4" data-limpiar>
      <ElegirPlaylist v-model="elegida" :playlists="playlists" etiqueta="Elige una playlist tuya" :disabled="ocupado" data-limpiar-playlist @update:model-value="olvidar" />

      <button v-if="!grupos" type="button" class="sk-btn sk-btn-primary w-full" :disabled="!elegida || ocupado" data-limpiar-buscar @click="buscar">
        <MacroIcon name="actualizar" class="h-5 w-5 shrink-0" :class="ocupado ? 'animate-spin' : ''" />{{ ocupado ? 'Buscando…' : 'Buscar repetidas' }}
      </button>

      <template v-if="grupos">
        <p v-if="!grupos.length" class="sk-well flex items-center gap-3 p-4 text-[15px] font-bold leading-snug text-white" data-limpiar-limpia>
          <Tesela tam="s"><MacroIcon name="guardar" /></Tesela><span class="min-w-0 flex-1">No hay ninguna repetida entre sus {{ vistas.length }} canciones.</span>
        </p>
        <template v-else>
          <!-- Antes y después, en canciones. -->
          <div class="flex items-center justify-center gap-5 py-1" data-limpiar-antes-despues>
            <div class="flex flex-col items-center gap-2">
              <Pila :n="6" vertical color="#ff9bb0" class="h-24 w-24" />
              <p class="text-2xl font-black leading-none text-white">{{ vistas.length }}</p><p class="text-[13px] font-bold leading-none text-slate-400">ahora</p>
            </div>
            <MacroIcon name="siguiente" class="h-8 w-8 shrink-0 text-slate-400" />
            <div class="flex flex-col items-center gap-2">
              <Pila :n="4" vertical color="#7ee6a4" class="h-24 w-24" />
              <p class="text-2xl font-black leading-none text-white">{{ vistas.length - sobran }}</p><p class="text-[13px] font-bold leading-none text-slate-400">después</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="min-w-0 text-[17px] font-extrabold leading-tight text-white">{{ grupos.length }} {{ grupos.length === 1 ? 'canción repetida' : 'canciones repetidas' }}</h3>
            <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="alternarTodas">{{ marcadas.size === grupos.length ? 'Ninguna' : 'Todas' }}</button>
          </div>
          <ul class="-mx-1 flex max-h-[26rem] flex-col gap-2 overflow-y-auto px-1" data-limpiar-lista>
            <li v-for="g in grupos" :key="g.clave" class="flex min-w-0 items-center gap-3 rounded-[22px] bg-white/[0.06] p-3 transition-opacity" :class="marcadas.has(g.clave) ? '' : 'opacity-60'">
              <Pila :n="Math.min(g.sobran.length + 1, 4)" :artista="g.artista" class="h-10 w-16" />
              <span class="min-w-0 flex-1">
                <span class="block truncate text-[15px] font-bold leading-tight text-white" :title="g.titulo">{{ g.titulo }}</span>
                <span class="block truncate text-[13px] font-medium text-slate-400">{{ g.artista }}</span>
                <span v-if="g.otroDisco" class="block text-[13px] font-semibold leading-snug text-amber-300">Es la misma, de otro disco</span>
              </span>
              <span class="shrink-0 text-[17px] font-black tabular-nums text-white" :aria-label="`${g.sobran.length + 1} veces`">×{{ g.sobran.length + 1 }}</span>
              <Interruptor :model-value="marcadas.has(g.clave)" :etiqueta="`Limpiar ${g.titulo}`" :disabled="ocupado" @update:model-value="alternar(g.clave)" />
            </li>
          </ul>
          <p class="text-sm leading-snug text-slate-400">Se queda la primera de cada una.</p>
          <button type="button" class="sk-btn sk-btn-primary w-full" :disabled="!sobran || ocupado" data-limpiar-quitar @click="quitar">
            <MacroIcon name="vaciar" class="h-5 w-5" />{{ ocupado ? 'Quitando…' : `Quitar ${sobran} ${sobran === 1 ? 'copia' : 'copias'}` }}
          </button>
          <button type="button" class="sk-btn sk-btn-ghost w-full" :disabled="ocupado" @click="olvidar">Cancelar</button>
        </template>
      </template>

      <p v-if="mensaje" class="rounded-2xl px-4 py-3 text-sm font-semibold leading-snug [overflow-wrap:anywhere]" :class="mensaje.error ? 'bg-rose-400/[0.16] text-rose-200' : 'bg-white/[0.08] text-white'" role="status" data-limpiar-mensaje>{{ mensaje.texto }}</p>

      <div v-if="anterior" class="flex flex-wrap items-center gap-3 rounded-[22px] bg-amber-400/[0.12] p-3.5" data-limpiar-anterior>
        <Tesela tono="amber"><MacroIcon name="deshacer" /></Tesela>
        <p class="min-w-0 flex-1 basis-32 text-sm font-semibold leading-snug text-slate-300 [overflow-wrap:anywhere]"><b class="block font-extrabold text-white">{{ anterior.nombre }}</b>Limpiada {{ cuando(anterior.at) }}</p>
        <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :disabled="ocupado" data-limpiar-deshacer @click="deshacer">Deshacer</button>
      </div>
    </div>
  </section>
</template>

<script setup>
/**
 * Quitar canciones repetidas de una playlist propia, viendo antes cuáles.
 *
 * Cómo estaba la playlist se guarda ANTES de tocarla: si algo falla a medias (o se
 * cierra la app), «Deshacer» la deja como antes.
 */
import { computed, ref } from 'vue'
import MacroIcon from '@/components/MacroIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import ElegirPlaylist from '@/components/macros/ElegirPlaylist.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Pila from '@/components/visual/Pila.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useSpotify } from '@/composables/useSpotify'
import { explainSpotifyError } from '@/composables/useMacros'
import { buscarRepetidas, leerPlaylistEntera, limpiarRepetidas, restaurarPlaylist } from '@/lib/playlistEdicion'

const props = defineProps({
  /** Las playlists en las que se puede escribir. */
  playlists: { type: Array, required: true }
})
const emit = defineEmits(['cambiada'])

const CLAVE = 'skippify-limpieza'
const spotify = useSpotify()
const abierto = ref(false)
const elegida = ref('')
const ocupado = ref(false)
const grupos = ref(null)
const marcadas = ref(new Set())
const mensaje = ref(null)
let vistas = []

const sobran = computed(() => (grupos.value || []).reduce((n, g) => n + (marcadas.value.has(g.clave) ? g.sobran.length : 0), 0))

function leerAnterior () {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null')
    return d && typeof d.id === 'string' && Array.isArray(d.antes) && Date.now() - d.at < 7 * 86400000 ? d : null
  } catch { return null }
}
const anterior = ref(leerAnterior())
function guardarAnterior (d) {
  if (d) localStorage.setItem(CLAVE, JSON.stringify(d))
  else localStorage.removeItem(CLAVE)
  anterior.value = d
}

const fallo = e => explainSpotifyError(e, { scope: /\/playlists\//.test(e?.path || '') ? 'playlist' : '' })
const cuando = at => new Date(at).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function olvidar () {
  grupos.value = null
  mensaje.value = null
}

function alternar (clave) {
  const s = new Set(marcadas.value)
  if (!s.delete(clave)) s.add(clave)
  marcadas.value = s
}
function alternarTodas () {
  marcadas.value = marcadas.value.size === grupos.value.length ? new Set() : new Set(grupos.value.map(g => g.clave))
}

/** Una operación cada vez, con su error a la vista. */
async function ocupar (tarea) {
  if (ocupado.value) return
  ocupado.value = true
  mensaje.value = null
  try { await tarea() } catch (e) { mensaje.value = { error: true, texto: fallo(e) } } finally { ocupado.value = false }
}

const buscar = () => ocupar(async () => {
  const items = await leerPlaylistEntera(spotify, elegida.value)
  vistas = items.map(i => i.uri)
  grupos.value = buscarRepetidas(items)
  marcadas.value = new Set(grupos.value.map(g => g.clave))
})

const quitar = () => ocupar(async () => {
  const id = elegida.value
  const nombre = props.playlists.find(p => p.id === id)?.name || 'tu playlist'
  try {
    guardarAnterior({ id, nombre, at: Date.now(), antes: vistas })
  } catch {
    throw new Error('No hay espacio en el móvil para guardar cómo estaba. No se ha tocado nada.')
  }
  const { quitadas, sonando } = await limpiarRepetidas(spotify, id, vistas, grupos.value.filter(g => marcadas.value.has(g.clave)))
  if (!quitadas) guardarAnterior(null)
  grupos.value = null
  mensaje.value = {
    texto: `${quitadas === 1 ? 'Quitada 1 copia' : `Quitadas ${quitadas} copias`} de «${nombre}».` +
      (sonando ? ` «${sonando}» está sonando desde ella: quítala cuando acabe, para no cortar la música.` : '')
  }
  emit('cambiada')
})

const deshacer = () => ocupar(async () => {
  const { id, nombre, antes } = anterior.value
  const n = await restaurarPlaylist(spotify, id, antes)
  guardarAnterior(null)
  grupos.value = null
  mensaje.value = { texto: n ? `«${nombre}» vuelve a estar como antes (${n} ${n === 1 ? 'canción repuesta' : 'canciones repuestas'}).` : `«${nombre}» ya estaba como antes.` }
  emit('cambiada')
})
</script>
