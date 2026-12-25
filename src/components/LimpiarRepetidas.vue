<template>
  <FeaturePanel
    title="Limpiar repetidas"
    subtitle="Quita las canciones repetidas de una playlist tuya."
    icon-class="bg-amber-400/[0.18] text-amber-100"
    panel-id="limpiar-repetidas"
  >
    <template #icono><MacroIcon name="vaciar" class="h-5 w-5" /></template>

    <div class="space-y-3" data-limpiar>
      <div>
        <label class="sk-eyebrow" :for="`${uid}-pl`">Playlist</label>
        <input
          v-if="playlists.length > 12" v-model="busqueda" type="search" placeholder="Buscar playlist…" aria-label="Buscar playlist que limpiar"
          class="mt-2 w-full sk-input px-3 py-2.5 text-xs text-slate-200 placeholder:text-slate-600"
        >
        <select :id="`${uid}-pl`" v-model="elegida" class="mt-2 w-full sk-input px-3 py-2.5 text-xs text-slate-200" :disabled="ocupado" data-limpiar-playlist @change="olvidar">
          <option value="">Elige una playlist tuya…</option>
          <option v-for="pl in visibles" :key="pl.id" :value="pl.id">{{ pl.name }} ({{ pl.items?.total ?? pl.tracks?.total ?? 0 }})</option>
        </select>
      </div>

      <button v-if="!grupos" type="button" class="sk-btn sk-btn-primary sk-btn-sm" :disabled="!elegida || ocupado" data-limpiar-buscar @click="buscar">
        <MacroIcon name="actualizar" class="h-4 w-4 shrink-0" :class="ocupado ? 'animate-spin' : ''" />{{ ocupado ? 'Buscando…' : 'Buscar repetidas' }}
      </button>

      <template v-if="grupos">
        <p v-if="!grupos.length" class="rounded-xl bg-black/30 px-3.5 py-3 text-xs leading-relaxed text-slate-300" data-limpiar-limpia>
          No hay ninguna repetida entre sus {{ vistas.length }} canciones.
        </p>
        <template v-else>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="min-w-0 text-xs text-slate-300">{{ grupos.length }} {{ grupos.length === 1 ? 'canción repetida' : 'canciones repetidas' }}. Se queda la primera de cada una.</p>
            <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="alternarTodas">{{ marcadas.size === grupos.length ? 'Ninguna' : 'Todas' }}</button>
          </div>
          <ul class="max-h-[22rem] space-y-1.5 overflow-y-auto pr-1" data-limpiar-lista>
            <li v-for="g in grupos" :key="g.clave">
              <label class="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg bg-black/25 px-3 py-2">
                <input type="checkbox" class="h-5 w-5 shrink-0 accent-brand-400" :checked="marcadas.has(g.clave)" :disabled="ocupado" @change="alternar(g.clave)">
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-xs font-semibold text-slate-100" :title="g.titulo">{{ g.titulo }}</span>
                  <span class="block truncate text-[11px] text-slate-500">{{ g.artista }}</span>
                  <span v-if="g.otroDisco" class="block text-[11px] leading-snug text-amber-200/80">Es la misma, de otro disco</span>
                </span>
                <span class="shrink-0 text-[11px] tabular-nums text-slate-400">{{ g.sobran.length + 1 }} veces</span>
              </label>
            </li>
          </ul>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="sk-btn sk-btn-primary sk-btn-sm" :disabled="!sobran || ocupado" data-limpiar-quitar @click="quitar">
              {{ ocupado ? 'Quitando…' : `Quitar ${sobran} ${sobran === 1 ? 'copia' : 'copias'}` }}
            </button>
            <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :disabled="ocupado" @click="olvidar">Cancelar</button>
          </div>
        </template>
      </template>

      <p v-if="mensaje" class="rounded-lg px-3 py-2 text-[11px] leading-relaxed" :class="mensaje.error ? 'bg-rose-500/[0.16] text-rose-200' : 'bg-white/[0.05] text-slate-200'" role="status" data-limpiar-mensaje>{{ mensaje.texto }}</p>

      <div v-if="anterior" class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/30 px-3.5 py-3" data-limpiar-anterior>
        <p class="min-w-0 flex-1 basis-40 text-[11px] leading-relaxed text-slate-400 [overflow-wrap:anywhere]">Última limpieza: «{{ anterior.nombre }}», {{ cuando(anterior.at) }}.</p>
        <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :disabled="ocupado" data-limpiar-deshacer @click="deshacer">
          <MacroIcon name="deshacer" class="h-4 w-4 shrink-0" />Deshacer
        </button>
      </div>
    </div>
  </FeaturePanel>
</template>

<script setup>
/**
 * Quitar canciones repetidas de una playlist propia, viendo antes cuáles.
 *
 * Cómo estaba la playlist se guarda ANTES de tocarla: si algo falla a medias (o se
 * cierra la app), «Deshacer» la deja como antes.
 */
import { computed, ref, useId } from 'vue'
import FeaturePanel from '@/components/FeaturePanel.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import { useSpotify } from '@/composables/useSpotify'
import { explainSpotifyError } from '@/composables/useMacros'
import { buscarRepetidas, leerPlaylistEntera, limpiarRepetidas, restaurarPlaylist } from '@/lib/playlistEdicion'
import { normalizarTema } from '@/lib/temas'

const props = defineProps({
  /** Las playlists en las que se puede escribir. */
  playlists: { type: Array, required: true }
})
const emit = defineEmits(['cambiada'])

const CLAVE = 'skippify-limpieza'
const spotify = useSpotify()
const uid = useId()
const busqueda = ref('')
const elegida = ref('')
const ocupado = ref(false)
const grupos = ref(null)
const marcadas = ref(new Set())
const mensaje = ref(null)
let vistas = []

const visibles = computed(() => {
  const q = normalizarTema(busqueda.value)
  return props.playlists.filter(pl => pl.id === elegida.value || !q || normalizarTema(pl.name).includes(q))
})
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
