<template>
  <div class="flex flex-col gap-4">
    <!-- Guía interactiva: flotante; explica cómo funcionan los grupos. -->
    <GuiaInteractiva :guia="guiaGrupos" />

    <!-- ── Tus grupos: uno elegido, los demás a un toque ────────────────── -->
    <div v-if="grupos.length" class="flex flex-wrap items-stretch justify-center gap-2.5">
      <button
        v-for="g in grupos" :key="g.id" type="button" :aria-pressed="elegido === g.id" :data-grupo="g.id" data-grupo-panel
        class="flex min-h-[68px] min-w-0 max-w-md flex-1 basis-[10.5rem] items-center gap-3 rounded-3xl border-[3px] bg-ink-700 px-3 py-2 text-left transition-colors"
        :class="elegido === g.id ? 'border-brand-400' : 'border-transparent hover:bg-ink-600'"
        @click="elegir(g.id)"
      >
        <span v-if="g.personas.length" class="flex shrink-0" aria-hidden="true"><Avatar v-for="(p, i) in g.personas.slice(0, 3)" :key="i" :nombre="p" :color="g.color(p)" class="h-8 w-8 text-[13px] ring-2 ring-ink-700" :class="i ? '-ml-2.5' : ''" /></span>
        <GrupoIcono v-else name="users" class="h-7 w-7 shrink-0 text-slate-400" />
        <span class="min-w-0 flex-1">
          <span class="sk-clamp-2 text-[15px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ g.nombre }}</span>
          <span v-if="g.detalle" class="mt-0.5 block text-[13px] font-semibold leading-tight" :class="g.aviso ? 'text-sky-300' : 'text-slate-400'">{{ g.detalle }}</span>
        </span>
      </button>
      <button type="button" class="flex min-h-[68px] w-[68px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-3xl bg-ink-700 text-white transition-colors hover:bg-ink-600" :class="lleno ? 'opacity-60' : ''" aria-label="Añadir un grupo: crear uno o unirte a otro" data-anadir-grupo @click="lleno ? (avisoLleno = !avisoLleno) : (nuevoAbierto = 'crear')">
        <GrupoIcono name="plus" class="h-7 w-7" /><span class="text-xs font-bold leading-none text-slate-400 tabular-nums">{{ grupos.length }} / {{ MAX_GROUPS }}</span>
      </button>
      <p v-if="lleno && avisoLleno" class="w-full rounded-2xl bg-white/[0.07] px-4 py-3 text-sm font-semibold leading-snug text-slate-300" role="status">Has llegado al máximo de {{ MAX_GROUPS }} grupos: abandona uno para añadir otro.</p>
    </div>

    <!-- ── Sin ningún grupo: las dos maneras de empezar ─────────────────── -->
    <section v-else class="sk-card mx-auto flex w-full max-w-2xl flex-col items-center gap-5 p-5 text-center" data-anadir-grupo>
      <Venn class="mt-2" :nombres="['Ana', 'Leo', 'Marta']" artista="Skippify" />
      <div>
        <h2 class="text-2xl font-black leading-tight tracking-[-0.03em] text-white">Escuchad juntos</h2>
        <p class="mx-auto mt-1.5 max-w-sm text-[15px] font-semibold leading-snug text-slate-400">Un podio, un reto cada semana y una playlist con lo mejor de cada uno.</p>
      </div>
      <div class="grid w-full grid-cols-2 gap-2.5">
        <button v-for="o in OPCIONES" :key="o.id" type="button" class="flex min-w-0 flex-col items-center gap-2 rounded-3xl bg-white/[0.07] px-2 py-4 transition-colors hover:bg-white/[0.11]" :data-nuevo="o.id" @click="nuevoAbierto = o.id">
          <Tesela :tono="o.tono"><GrupoIcono :name="o.icon" /></Tesela>
          <span class="text-base font-extrabold leading-tight text-white">{{ o.titulo }}</span>
          <span class="text-[13px] font-semibold leading-snug text-slate-400">{{ o.detalle }}</span>
        </button>
      </div>
    </section>

    <LocalHostPanel v-model:nuevo="nuevoAbierto" :abierto="elegido" />
  </div>
</template>

<script setup>
/**
 * Grupos — resumen de escucha compartido con grupos de amigos.
 *
 * Los grupos viven en los propios móviles (sin servidor). Arriba, un selector con
 * todos y el «+» para crear uno o unirte a otro; debajo, el grupo elegido.
 */
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import GuiaInteractiva from '@/components/GuiaInteractiva.vue'
import { guiaGrupos } from '@/guias'
import { useTour } from '@/composables/useTour'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import Avatar from '@/components/visual/Avatar.vue'
import Tesela from '@/components/visual/Tesela.vue'
import Venn from '@/components/visual/Venn.vue'
import { coloresDe } from '@/lib/colores'
// Los grupos se leen de un módulo ligero, no de useLocalLeague: así el
// selector los enseña sin cargar libsodium (ver src/lib/comunidadLocal.js).
import { grupoLocalActivo, gruposLocales, pedirGrupoLocal, releerCopiaLocal } from '@/lib/comunidadLocal'

// El núcleo criptográfico arrastra libsodium (WASM): se carga aparte.
const LocalHostPanel = defineAsyncComponent(() => import('@/components/LocalHostPanel.vue'))

/** MAX_GROUPS de useLocalLeague; no se importa aquí por el peso. */
const MAX_GROUPS = 5

/** Hoja de alta: '' cerrada, o la acción elegida ('crear' | 'unirme'). */
const nuevoAbierto = ref('')
const avisoLleno = ref(false)

const OPCIONES = [
  { id: 'crear', icon: 'plus', tono: 'brand', titulo: 'Crear grupo', detalle: 'Tú invitas y expulsas' },
  { id: 'unirme', icon: 'key', tono: 'violet', titulo: 'Unirme', detalle: 'Con el código de un amigo' }
]

const AVISOS = { joining: 'Esperando a entrar', restoring: 'Restaurando' }

const grupos = computed(() => gruposLocales.value.map(g => ({
  id: g.id,
  nombre: g.nombre,
  personas: g.personas,
  color: coloresDe(g.personas),
  aviso: AVISOS[g.estado] || '',
  detalle: AVISOS[g.estado] || (g.miembros ? `${g.miembros} ${g.miembros === 1 ? 'miembro' : 'miembros'}` : '')
})))
const lleno = computed(() => grupos.value.length >= MAX_GROUPS)

/** Siempre hay uno a la vista: el activo o, si ya no existe, el primero. */
const elegido = computed(() =>
  grupos.value.some(g => g.id === grupoLocalActivo.value) ? grupoLocalActivo.value : grupos.value[0]?.id || '')
function elegir (id) {
  avisoLleno.value = false
  if (id !== grupoLocalActivo.value) pedirGrupoLocal(id)
}
// Si el activo ya no existe (o nunca se eligió), el panel tiene que abrir el primero.
watch(elegido, (id) => { if (id && id !== grupoLocalActivo.value) pedirGrupoLocal(id) }, { immediate: true })

const tour = useTour()

onMounted(() => {
  releerCopiaLocal()
  // Primera visita a la pestaña: la guía se abre sola, una única vez. Si el
  // tour de la app está a la vista, espera: dos paneles a la vez no se leen.
  if (!tour.state.open) guiaGrupos.autoStart()
})
</script>
