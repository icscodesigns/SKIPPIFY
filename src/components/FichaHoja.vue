<template>
  <HojaInferior :abierta="!!cual" :titulo="cual?.titulo ? 'Ficha de canción' : 'Ficha de artista'" @cerrar="$emit('cerrar')">
    <p v-if="!ficha" class="py-8 text-center text-xs text-slate-400" data-ficha-vacia>{{ cargado ? 'No hay ninguna escucha completa que contar: sólo saltos.' : 'Leyendo tu historial…' }}</p>
    <div v-else ref="cuerpo" class="space-y-4" :data-ficha="ficha.tipo">
      <button v-if="anterior" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" data-ficha-volver @click="volver">‹ Volver</button>

      <div class="flex items-center gap-3.5">
        <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-400/[0.22] text-brand-200">
          <StatIcon :name="ficha.tipo === 'cancion' ? 'cancion' : 'artista'" class="h-8 w-8" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-lg font-extrabold leading-tight text-white [overflow-wrap:anywhere]" data-ficha-nombre>{{ ficha.titulo || ficha.artista }}</p>
          <button v-if="ficha.tipo === 'cancion'" type="button" class="mt-1 max-w-full truncate text-left text-sm font-semibold text-brand-300 underline-offset-2 hover:underline" data-ficha-artista @click="ir({ artista: ficha.artista })">{{ ficha.artista }} ›</button>
        </div>
      </div>

      <div class="rounded-card bg-white/[0.05] px-4 py-3" data-ficha-primera>
        <p class="sk-eyebrow">Primera escucha</p>
        <p class="mt-1 text-sm font-bold text-white">{{ fecha(ficha.primera) }}</p>
        <p class="sk-stat-hint">Tu historial empieza el {{ fecha(ficha.inicio) }}. Última vez: {{ fecha(ficha.ultima) }}.</p>
      </div>

      <dl class="grid grid-cols-2 gap-2" :class="ficha.tipo === 'artista' ? 'min-[420px]:grid-cols-3' : ''">
        <div v-for="d in datos" :key="d.id" class="min-w-0 rounded-card bg-white/[0.05] px-3 py-3" :class="d.clase" :data-ficha-dato="d.id">
          <dt class="sk-eyebrow truncate">{{ d.nombre }}</dt>
          <dd class="mt-1 text-xl font-extrabold leading-tight tracking-tightest text-brand-400">{{ d.valor }}</dd>
          <dd v-if="d.pie" class="mt-1 text-[11px] leading-snug text-slate-500">{{ d.pie }}</dd>
        </div>
      </dl>

      <div>
        <p class="sk-eyebrow">Mes a mes</p>
        <div v-if="maximo" class="mt-3 flex h-28 items-end gap-1" role="img" :aria-label="ficha.meses.map(tituloMes).join('. ')" data-ficha-meses>
          <div v-for="m in ficha.meses" :key="m.mes" class="flex h-full min-w-0 flex-1 flex-col justify-end" :title="tituloMes(m)">
            <div class="flex min-h-0 flex-1 items-end">
              <div class="w-full rounded-t" :class="m.mes === ficha.mejorMes.mes ? 'bg-brand-400' : 'bg-brand-400/50'" :style="{ height: m.ms ? `${Math.max(3, m.ms / maximo * 100)}%` : '0' }" />
            </div>
            <div class="h-px bg-white/[0.14]" />
            <p class="mt-1 text-center text-[10px] font-semibold uppercase text-slate-500">{{ mes(m.mes, { month: 'narrow' }) }}</p>
          </div>
        </div>
        <p v-else class="mt-2 text-xs text-slate-400">No ha sonado en los últimos 12 meses.</p>
        <p class="mt-2 text-[11px] text-slate-400">Su mejor mes: {{ mes(ficha.mejorMes.mes, { month: 'long', year: 'numeric' }) }}, con {{ formatearDuracion(ficha.mejorMes.ms) }}.</p>
      </div>

      <div v-if="ficha.tipo === 'artista'">
        <p class="sk-eyebrow">Lo que más oyes suyo</p>
        <ul class="mt-2 space-y-1.5">
          <li v-for="(c, i) in ficha.canciones" :key="c.clave">
            <button type="button" class="sk-option flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left" data-ficha-cancion @click="ir({ titulo: c.titulo, artista: c.artista })">
              <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold" :class="i ? 'bg-white/[0.08] text-slate-300' : 'bg-brand-400 text-black'">{{ i + 1 }}</span>
              <span class="min-w-0 flex-1 truncate text-sm font-semibold text-white" :title="c.titulo">{{ c.titulo }}</span>
              <span class="shrink-0 font-mono text-sm font-bold tabular-nums text-brand-400">{{ c.escuchas }}</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </HojaInferior>
</template>

<script setup>
/**
 * Ficha de un artista o de una canción, en una hoja. Desde la de un artista se
 * abre la de sus canciones y al revés; «Volver» deshace el último paso.
 */
import { computed, nextTick, ref, watch } from 'vue'
import HojaInferior from '@/components/grupos/HojaInferior.vue'
import StatIcon from '@/components/StatIcon.vue'
import { useEventStore } from '@/stores/events'
import { useHistorial } from '@/composables/useHistorial'
import { calcularFicha, fechaDeMes } from '@/lib/trayectoria'
import { formatearDuracion } from '@/lib/wrapped'

const props = defineProps({
  /** { artista, titulo? }, o null con la hoja cerrada. */
  abierta: { type: Object, default: null }
})
defineEmits(['cerrar'])

const { events } = useEventStore()
const { importado, cargado } = useHistorial()
const pila = ref([])
const cuerpo = ref(null)
watch(() => props.abierta, (v) => { if (v) pila.value = [v] }, { immediate: true })

/** Al cerrar se deja el contenido puesto mientras la hoja baja. */
const cual = computed(() => (props.abierta ? pila.value[pila.value.length - 1] : null))
const ultima = computed(() => pila.value[pila.value.length - 1])
const anterior = computed(() => pila.value.length > 1)
const ficha = computed(() => (ultima.value && cargado.value ? calcularFicha(events.value, importado.value, ultima.value) : null))

const arriba = () => nextTick(() => { if (cuerpo.value?.parentElement) cuerpo.value.parentElement.scrollTop = 0 })
function ir (a) { pila.value = [...pila.value, a]; arriba() }
function volver () { pila.value = pila.value.slice(0, -1); arriba() }

const fecha = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
const mes = (n, opciones) => fechaDeMes(n).toLocaleDateString('es-ES', opciones)
const tituloMes = m => `${mes(m.mes, { month: 'long', year: 'numeric' })}: ${formatearDuracion(m.ms)}, ${m.escuchas} ${m.escuchas === 1 ? 'escucha' : 'escuchas'}`
const maximo = computed(() => Math.max(...ficha.value.meses.map(m => m.ms)))

const datos = computed(() => {
  const f = ficha.value
  return [
    { id: 'tiempo', nombre: 'Tiempo', valor: formatearDuracion(f.ms) },
    { id: 'escuchas', nombre: 'Escuchas', valor: f.escuchas, pie: f.saltos ? `y ${f.saltos} que saltaste` : '' },
    f.tipo === 'artista' && { id: 'canciones', nombre: 'Canciones', valor: f.distintas, pie: f.distintas === 1 ? 'distinta' : 'distintas', clase: 'max-[419px]:col-span-2' }
  ].filter(Boolean)
})
</script>
