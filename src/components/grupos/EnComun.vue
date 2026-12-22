<template>
  <SeccionGrupo v-if="datos" titulo="Canciones en común" :detalle="periodo === 'mes' ? 'Este mes' : 'Esta semana'" data-seccion="en-comun">
    <template #icono><GrupoIcono name="note" class="h-5 w-5" /></template>

    <p v-if="!himno" class="mt-3 text-xs leading-relaxed text-slate-400">Aún no habéis coincidido en ninguna canción {{ periodo === 'mes' ? 'este mes' : 'esta semana' }}.</p>
    <template v-else>
      <div class="himno mt-3 rounded-xl p-3.5" data-himno>
        <p class="text-[11px] font-semibold text-brand-200">El himno del grupo</p>
        <p class="sk-clamp-2 mt-1 text-lg font-extrabold leading-tight text-white" :title="himno.track">{{ himno.track }}</p>
        <p class="truncate text-xs font-semibold text-slate-300">{{ himno.artist }}</p>
        <div class="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-slate-300">
          <Avatares :personas="himno.personas" />
          <span>{{ himno.personas.length }} la habéis oído, {{ himno.n }} veces en total</span>
        </div>
      </div>

      <ol v-if="visibles.length" class="mt-2 space-y-1.5">
        <FilaTema v-for="(c, i) in visibles" :key="c.clave" :puesto="i + 2" :titulo="c.track" :artista="c.artist" :dato="String(c.n)">
          <Avatares :personas="c.personas" />
        </FilaTema>
      </ol>

      <div class="mt-3 flex flex-wrap gap-2">
        <BotonSpotify :id="`comun-${grupoId}`" etiqueta="Crear playlist" @accion="crear">
          <template #icono><MacroIcon name="nueva" class="h-4 w-4 shrink-0" /></template>
        </BotonSpotify>
        <button v-if="datos.canciones.length > 4" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :aria-expanded="todas" data-ver-comunes @click="todas = !todas">
          {{ todas ? 'Ver menos' : `Ver las ${datos.canciones.length}` }}
        </button>
      </div>

      <div v-if="datos.artistas.length" class="mt-4" data-artistas-unen>
        <h4 class="text-xs font-bold text-slate-200">Artistas que os unen</h4>
        <ul class="mt-2 flex flex-wrap gap-1.5">
          <li v-for="a in datos.artistas" :key="a.clave" class="sk-chip max-w-full"><span class="truncate">{{ a.nombre }}</span><span class="shrink-0 text-slate-400">{{ a.personas.length }}</span></li>
        </ul>
      </div>
    </template>
  </SeccionGrupo>
</template>

<script setup>
/** Lo que ha sonado a dos o más miembros en el periodo elegido. */
import { computed, ref } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import Avatares from './Avatares.vue'
import GrupoIcono from './GrupoIcono.js'
import FilaTema from '@/components/FilaTema.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'

const props = defineProps({
  grupoId: { type: String, required: true },
  nombre: { type: String, required: true },
  periodo: { type: String, required: true },
  /** { canciones, artistas } de lib/gruposComunes.js */
  datos: { type: Object, default: null }
})
/** Más filas que éstas no ayudan: la playlist lleva las 50 primeras. */
const TOPE = 50
const todas = ref(false)
const himno = computed(() => props.datos?.canciones[0] || null)
const visibles = computed(() => (props.datos?.canciones || []).slice(1, todas.value ? TOPE : 4))

const { crearPlaylistCon } = useAccionesSpotify()
const crear = () => crearPlaylistCon({
  clave: `comun-${props.grupoId}-${props.periodo}`,
  nombre: `${props.nombre} · En común`,
  descripcion: 'Las canciones que escucháis varios del grupo. Creada con Skippify.',
  temas: props.datos.canciones.slice(0, TOPE)
}, `comun-${props.grupoId}`)
</script>

<style scoped>
.himno { background: linear-gradient(135deg, rgba(30, 215, 96, 0.26), rgba(30, 215, 96, 0.07)); }
</style>
