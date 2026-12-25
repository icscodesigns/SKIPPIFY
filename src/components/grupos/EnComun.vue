<template>
  <SeccionGrupo v-if="datos" titulo="Lo que os une" :detalle="periodo === 'mes' ? 'Este mes' : 'Esta semana'" data-seccion="en-comun">
    <div v-if="!himno" class="flex items-center gap-4">
      <Disco color="#3a3c44" class="h-16 w-16" />
      <p class="min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-400">Aún no habéis coincidido en ninguna canción {{ periodo === 'mes' ? 'este mes' : 'esta semana' }}.</p>
    </div>
    <template v-else>
      <div class="flex flex-col items-center gap-3 text-center" data-himno>
        <Venn :nombres="himno.personas.map(x => x.nombre)" :artista="himno.artist" />
        <div class="w-full min-w-0">
          <p class="text-[13px] font-bold text-slate-400">Vuestro himno</p>
          <p class="sk-clamp-2 mt-0.5 text-[22px] font-black leading-tight tracking-[-0.02em] text-white [overflow-wrap:anywhere]" :title="himno.track">{{ himno.track }}</p>
          <p class="truncate text-sm font-semibold text-slate-300">{{ himno.artist }}</p>
          <p class="mt-1 text-sm font-semibold text-slate-400">La oís {{ cuantos }}, {{ himno.n }} veces</p>
        </div>
      </div>

      <ol v-if="visibles.length" class="space-y-3">
        <FilaTema v-for="(c, i) in visibles" :key="c.clave" :puesto="i + 2" :titulo="c.track" :artista="c.artist">
          <Avatares :personas="c.personas" />
        </FilaTema>
      </ol>
      <button v-if="datos.canciones.length > 4" type="button" class="sk-btn sk-btn-ghost sk-btn-sm self-center" :aria-expanded="todas" data-ver-comunes @click="todas = !todas">
        {{ todas ? 'Ver menos' : `Ver las ${datos.canciones.length}` }}
      </button>

      <div v-if="datos.artistas.length" data-artistas-unen>
        <h4 class="text-[15px] font-extrabold text-white">Artistas que os unen</h4>
        <ul class="mt-3 grid grid-cols-3 gap-x-2 gap-y-4">
          <li v-for="a in datos.artistas" :key="a.clave" class="flex min-w-0 flex-col items-center gap-1.5 text-center">
            <Disco :artista="a.nombre" class="h-14 w-14" />
            <span class="sk-clamp-2 max-w-full text-[13px] font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ a.nombre }}</span>
            <span class="text-xs font-semibold text-slate-400">{{ a.personas.length }} de vosotros</span>
          </li>
        </ul>
      </div>

      <BotonSpotify :id="`comun-${grupoId}`" class="w-full" etiqueta="Crear playlist en común" @accion="crear">
        <template #icono><MacroIcon name="nueva" class="h-5 w-5 shrink-0" /></template>
      </BotonSpotify>
    </template>
  </SeccionGrupo>
</template>

<script setup>
/** Lo que ha sonado a dos o más miembros en el periodo elegido. */
import { computed, ref } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import Avatares from './Avatares.vue'
import Disco from '@/components/visual/Disco.vue'
import Venn from '@/components/visual/Venn.vue'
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
const NUMEROS = ['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']
const cuantos = computed(() => NUMEROS[himno.value.personas.length] || himno.value.personas.length)
const visibles = computed(() => (props.datos?.canciones || []).slice(1, todas.value ? TOPE : 4))

const { crearPlaylistCon } = useAccionesSpotify()
const crear = () => crearPlaylistCon({
  clave: `comun-${props.grupoId}-${props.periodo}`,
  nombre: `${props.nombre} · En común`,
  descripcion: 'Las canciones que escucháis varios del grupo. Creada con Skippify.',
  temas: props.datos.canciones.slice(0, TOPE)
}, `comun-${props.grupoId}`)
</script>
