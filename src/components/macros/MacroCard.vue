<template>
  <li class="flex min-w-0 flex-col gap-3.5 rounded-3xl bg-white/[0.06] p-3.5" :data-macro="macro.id">
    <div class="flex items-center gap-3">
      <h3 class="min-w-0 flex-1 text-[17px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ macro.name }}</h3>
      <Interruptor :model-value="macro.enabled" :etiqueta="`Activar ${macro.name}`" @update:model-value="toggleMacro(macro.id)" />
    </div>

    <!-- El dibujo abre y cierra las acciones de la macro. -->
    <button type="button" class="rounded-2xl text-left" :class="macro.enabled ? '' : 'opacity-50'" :aria-expanded="abierta" :aria-label="`${abierta ? 'Cerrar' : 'Abrir'} las opciones de ${macro.name}`" data-abrir-macro @click="$emit('update:abierta', !abierta)">
      <FlujoMacro :macro="macro" />
      <span class="mt-2 flex justify-center text-slate-400"><GrupoIcono name="chevron" class="h-5 w-5 transition-transform duration-200" :class="abierta ? '-rotate-90' : 'rotate-90'" /></span>
    </button>

    <p v-if="marcas.length || filtros.length" class="flex flex-wrap gap-1.5">
      <span v-for="m in marcas" :key="m.texto" class="sk-chip" :class="m.clase"><Icono :name="m.icono" class="h-4 w-4 shrink-0" />{{ m.texto }}</span>
      <span v-for="f in filtros" :key="f" class="sk-chip" data-chip-filtro><MacroIcon name="filtro" class="h-4 w-4 shrink-0" />{{ f }}</span>
    </p>

    <template v-if="abierta">
      <p v-if="nota" class="text-sm font-semibold leading-snug text-amber-300">{{ nota }}</p>

      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="a in acciones" :key="a.id" type="button" class="flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[18px] bg-white/[0.08] px-0.5 py-2.5 text-[13px] font-bold text-white transition-colors duration-150 hover:bg-white/[0.14] disabled:opacity-40"
          :disabled="a.apagada" :title="a.motivo" :aria-pressed="a.puesta" :data-accion="a.id" v-bind="a.datos" @click="a.hacer"
        ><Icono :name="a.icono" class="h-7 w-7" :class="a.color" />{{ a.nombre }}</button>
      </div>

      <!-- Antes de deshacer (o borrar) se dice exactamente qué va a pasar. -->
      <div v-if="confirmar === 'deshacer' && ejecucion" class="rounded-[20px] bg-amber-400/[0.12] p-4" data-confirmar-deshacer>
        <p class="text-[15px] font-extrabold leading-tight text-white">Deshacer la ejecución del {{ momento(ejecucion.at) }}</p>
        <ul class="mt-2 space-y-1 text-sm leading-snug text-slate-300 [overflow-wrap:anywhere]">
          <li v-for="frase in describirDeshacer(ejecucion, nombrePlaylist)" :key="frase">{{ frase }}</li>
        </ul>
        <div class="mt-3 grid grid-cols-2 gap-2">
          <button type="button" class="sk-btn sk-btn-ghost px-2" :disabled="ocupada" @click="confirmar = ''">Cancelar</button>
          <button type="button" class="sk-btn sk-btn-primary px-2" :disabled="ocupada" data-deshacer-si @click="deshacer">{{ ocupada ? 'Deshaciendo…' : 'Deshacer' }}</button>
        </div>
      </div>
      <div v-else-if="confirmar === 'borrar'" class="rounded-[20px] bg-rose-400/[0.14] p-4" data-confirmar-borrar>
        <p class="text-[15px] font-extrabold leading-tight text-white">¿Borrar esta macro?</p>
        <p class="mt-1 text-sm leading-snug text-slate-300">Lo que ya ha hecho en tus playlists se queda como está.</p>
        <div class="mt-3 grid grid-cols-2 gap-2">
          <button type="button" class="sk-btn sk-btn-ghost px-2" @click="confirmar = ''">Cancelar</button>
          <button type="button" class="sk-btn sk-btn-danger px-2" data-borrar-si @click="deleteMacro(macro.id)">Borrar</button>
        </div>
      </div>

      <div v-if="viendoHistorial" class="sk-well p-4" data-historial>
        <div class="flex flex-wrap items-baseline justify-between gap-x-3">
          <h4 class="text-[15px] font-extrabold text-white">Últimos 7 días</h4>
          <p class="text-[13px] font-semibold text-slate-400">{{ ejecuciones }} en total · {{ aplicadas }} canciones</p>
        </div>
        <p v-if="!dias.length" class="mt-2 text-sm text-slate-400">Sin ejecuciones esta semana.</p>
        <ul v-else class="mt-3 space-y-3">
          <li v-for="dia in dias" :key="dia.dia">
            <p class="text-[13px] font-bold text-slate-400">{{ etiquetaDia(dia.dia) }}</p>
            <ul class="mt-1.5 space-y-2">
              <li v-for="(e, i) in dia.entradas" :key="i" class="flex items-start gap-2.5 text-sm leading-snug">
                <span class="mt-1 h-3 w-3 shrink-0 rounded-full" :class="e.status === 2 ? 'bg-rose-400' : e.status === 0 ? 'bg-brand-400' : 'bg-slate-600'" />
                <span class="min-w-0 flex-1 [overflow-wrap:anywhere]" :class="e.status === 2 ? 'text-rose-200' : e.status === 0 ? 'text-white' : 'text-slate-400'">{{ e.message }}</span>
                <button v-if="ejecucion?.at === e.at" type="button" class="shrink-0 font-bold text-amber-300" :disabled="ocupada" data-deshacer-historial @click="confirmar = 'deshacer'">Deshacer</button>
                <span class="shrink-0 text-slate-400 tabular-nums" :title="e.origen === 'servicio' ? 'Con la app cerrada' : 'Desde la app'">{{ hora(e.at) }}</span>
              </li>
            </ul>
          </li>
        </ul>
      </div>

      <p v-if="!resultado && ultima" class="text-[13px] font-semibold leading-snug text-slate-400">{{ ultima }}</p>
    </template>

    <p v-if="resultado" class="rounded-2xl px-4 py-3 text-sm font-semibold leading-snug [overflow-wrap:anywhere]" :class="resultado.error ? 'bg-rose-400/[0.16] text-rose-200' : 'bg-white/[0.08] text-white'" role="status" data-resultado>{{ resultado.message }}</p>
  </li>
</template>

<script setup>
/** Una macro guardada: su dibujo, su interruptor y, al abrirla, todo lo que se puede hacer con ella. */
import { computed, ref } from 'vue'
import MacroIcon from '@/components/MacroIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import FlujoMacro from '@/components/macros/FlujoMacro.vue'
import Icono from '@/components/visual/Icono.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import { sourceMeta, useMacros } from '@/composables/useMacros'
import { describirDeshacer } from '@/lib/macrosDeshacer'
import { describirFiltros } from '@/lib/macrosFiltros'

const props = defineProps({
  macro: { type: Object, required: true },
  abierta: { type: Boolean, default: false },
  /** Hay otra ejecución en marcha. */
  ocupada: { type: Boolean, default: false },
  /** `{ error, message }` de lo último que se hizo con ella. */
  resultado: { type: Object, default: null },
  nombrePlaylist: { type: Function, required: true }
})
const emit = defineEmits(['update:abierta', 'ejecutar', 'probar', 'editar', 'deshacer'])

const {
  toggleMacro, deleteMacro, correEnSegundoPlano, motivoSinSegundoPlano, vinculadaAlBoton,
  estadisticasNativas, historialPorDia, ultimaDeshacible
} = useMacros()

const viendoHistorial = ref(false)
/** 'deshacer' | 'borrar' | '' */
const confirmar = ref('')

const manual = computed(() => props.macro.source?.type === 'manual')
const alaCola = computed(() => props.macro.action?.type === 'queue' || props.macro.target?.type === 'queue')
const filtros = computed(() => describirFiltros(props.macro))
const marcas = computed(() => [
  correEnSegundoPlano(props.macro) && { icono: 'macro:actualizar', texto: 'Va sola', clase: 'bg-brand-400/[0.18] text-brand-200' },
  manual.value && { icono: 'macro:manual', texto: 'A mano', clase: 'bg-violet-400/[0.18] text-violet-200' },
  vinculadaAlBoton(props.macro) && { icono: 'feature:auriculares', texto: 'Botón del auricular', clase: 'bg-sky-400/[0.18] text-sky-200' }
].filter(Boolean))

/** Por qué no corre sola. Las semanales van en la app, no en el servicio; las de cola, sólo a mano. */
const nota = computed(() => {
  if (correEnSegundoPlano(props.macro) || manual.value) return ''
  const motivo = motivoSinSegundoPlano(props.macro)
  if (!motivo) return ''
  if (!sourceMeta(props.macro.source?.type)?.semanal) return `Sólo a mano: ${motivo}`
  return alaCola.value ? 'Sólo a mano: pulsa «Ejecutar» cuando quieras oírlas.' : 'Se renueva sola la primera vez que abres la app a partir de cada lunes.'
})

const ejecucion = computed(() => ultimaDeshacible(props.macro))
const dias = computed(() => historialPorDia(props.macro))

// Las cifras de las que ejecuta el servicio las lleva él: son las buenas.
const nativas = computed(() => estadisticasNativas(props.macro))
const ejecuciones = computed(() => nativas.value?.runs ?? props.macro.stats.runs)
const aplicadas = computed(() => nativas.value?.applied ?? props.macro.stats.applied)
const ultima = computed(() => {
  const at = Number(nativas.value?.lastRunAt)
  if (!at) return ''
  return [`Última vez: ${momento(at)}`, nativas.value.lastResult].filter(Boolean).join(' · ')
})

const pedir = que => { confirmar.value = confirmar.value === que ? '' : que }
const acciones = computed(() => [
  { id: 'ejecutar', nombre: 'Ejecutar', icono: 'ajuste:play', color: 'text-brand-400', apagada: props.ocupada, hacer: () => emit('ejecutar') },
  { id: 'probar', nombre: 'Probar', icono: 'ajuste:ojo', color: 'text-sky-400', apagada: props.ocupada, motivo: 'Dice qué haría, sin tocar nada', hacer: () => emit('probar') },
  { id: 'historial', nombre: 'Historial', icono: 'macro:reciente', color: '', puesta: viendoHistorial.value, hacer: () => { viendoHistorial.value = !viendoHistorial.value } },
  { id: 'editar', nombre: 'Editar', icono: 'ajuste:ajustes', color: 'text-violet-400', datos: { 'data-editar-macro': '' }, hacer: () => emit('editar') },
  {
    id: 'deshacer', nombre: 'Deshacer', icono: 'macro:deshacer', color: 'text-amber-400', apagada: props.ocupada || !ejecucion.value, datos: { 'data-deshacer-macro': '' }, hacer: () => pedir('deshacer'),
    motivo: ejecucion.value ? undefined : alaCola.value ? 'Spotify no deja quitar canciones de la cola.' : 'No hay ninguna ejecución de los últimos 7 días que deshacer.'
  },
  { id: 'borrar', nombre: 'Borrar', icono: 'macro:eliminar', color: 'text-rose-400', hacer: () => pedir('borrar') }
])

function deshacer () {
  emit('deshacer', () => { confirmar.value = '' })
}

function momento (at) {
  return new Date(at).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
const hora = at => new Date(at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

function etiquetaDia (iso) {
  const dia = ms => new Date(ms).toISOString().slice(0, 10)
  if (iso === dia(Date.now())) return 'Hoy'
  if (iso === dia(Date.now() - 86_400_000)) return 'Ayer'
  const texto = new Date(`${iso}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
</script>
