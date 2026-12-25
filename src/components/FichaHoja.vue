<template>
  <HojaInferior :abierta="!!cual" :titulo="cual?.titulo ? 'Ficha de canción' : 'Ficha de artista'" :fondo="ficha ? oscurecer(color, 0.6) : ''" @cerrar="$emit('cerrar')">
    <p v-if="!ficha" class="py-8 text-center text-sm text-slate-400" data-ficha-vacia>{{ cargado ? 'No hay ninguna escucha completa que contar: sólo saltos.' : 'Leyendo tu historial…' }}</p>
    <div v-else ref="cuerpo" class="space-y-4" :data-ficha="ficha.tipo">
      <!-- La cabecera ocupa todo el ancho de la hoja y se funde con ella. -->
      <div class="-mx-5 flex flex-col items-center gap-3.5 px-5 pb-6 text-center" :style="{ background: `linear-gradient(180deg, ${oscurecer(color, 0.6)}, ${oscurecer(color, 0.12)})` }">
        <button v-if="anterior" type="button" class="sk-redondo self-start !bg-black/30" aria-label="Volver" data-ficha-volver @click="volver">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <Disco :artista="ficha.artista" class="h-auto w-[45%] max-w-[190px]" />
        <p class="max-w-full text-[32px] font-black leading-none tracking-[-0.04em] text-white [overflow-wrap:anywhere] max-[359px]:text-[26px]" data-ficha-nombre>{{ ficha.titulo || ficha.artista }}</p>
        <button v-if="ficha.tipo === 'cancion'" type="button" class="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full bg-black/30 px-4 text-sm font-bold text-white" data-ficha-artista @click="ir({ artista: ficha.artista })">
          <StatIcon name="artista" class="h-4 w-4 shrink-0" /><span class="truncate">{{ ficha.artista }}</span>
        </button>
        <span v-else class="inline-flex items-center gap-2 rounded-full bg-black/30 px-4 py-2 text-sm font-bold text-white" data-ficha-dato="canciones">
          <StatIcon name="disco" class="h-4 w-4" />{{ ficha.distintas }} {{ ficha.distintas === 1 ? 'canción' : 'canciones' }}
        </span>
      </div>

      <dl class="grid grid-cols-3 gap-2">
        <div v-for="d in datos" :key="d.id" class="sk-well flex min-w-0 flex-col items-center gap-1 px-1.5 py-4 text-center" :data-ficha-dato="d.id">
          <component :is="d.icono" :name="d.dibujo" class="h-7 w-7" :style="{ color }" />
          <dd class="text-xl font-black leading-tight tracking-[-0.03em] text-white max-[359px]:text-base">{{ d.valor }}</dd>
          <dt class="text-[13px] font-semibold leading-tight text-slate-400">{{ d.nombre }}</dt>
        </div>
      </dl>

      <!-- De la primera a la última vez, con su mejor mes en medio. -->
      <div class="sk-well p-4" data-ficha-primera>
        <h3 class="text-base font-extrabold text-white">Vuestra historia</h3>
        <div class="relative mt-4 flex justify-between gap-2">
          <span class="absolute inset-x-4 top-[13px] h-1.5 rounded-full" :style="{ background: `linear-gradient(90deg, ${oscurecer(color, 0.45)}, ${color})` }" aria-hidden="true" />
          <div v-for="(h, i) in hitos" :key="h.nombre" class="relative flex min-w-0 flex-1 flex-col gap-1.5" :class="['items-start text-left', 'items-center text-center', 'items-end text-right'][i]">
            <Disco :color="h.color" class="h-8 w-8" />
            <p class="text-[13px] font-extrabold leading-tight text-white">{{ h.fecha }}</p>
            <p class="text-xs font-semibold leading-tight text-slate-400">{{ h.nombre }}</p>
          </div>
        </div>
        <p class="mt-3 text-xs leading-snug text-slate-400">Tu historial empieza el {{ fecha(ficha.inicio) }}.</p>
      </div>

      <div class="sk-well p-4">
        <h3 class="text-base font-extrabold text-white">Mes a mes</h3>
        <Barras
          v-if="maximo" class="mt-3 h-32" :valores="ficha.meses.map(m => m.ms)" :etiquetas="ficha.meses.map(m => mes(m.mes, { month: 'narrow' }))"
          :titulos="ficha.meses.map(tituloMes)" :color="color" :destacada="ficha.meses.findIndex(m => m.ms === maximo)" data-ficha-meses
        />
        <p v-else class="mt-2 text-[13px] text-slate-400">No ha sonado en los últimos 12 meses.</p>
        <p class="mt-3 text-[13px] leading-snug text-slate-400">Su mejor mes: {{ mes(ficha.mejorMes.mes, { month: 'long', year: 'numeric' }) }}, con {{ formatearDuracion(ficha.mejorMes.ms) }}.</p>
      </div>

      <div v-if="ficha.tipo === 'artista'" class="sk-well p-4">
        <h3 class="text-base font-extrabold text-white">Lo que más oyes</h3>
        <ul class="mt-3 space-y-2">
          <li v-for="c in ficha.canciones" :key="c.clave">
            <button type="button" class="flex w-full min-w-0 items-center gap-3 text-left" data-ficha-cancion @click="ir({ titulo: c.titulo, artista: c.artista })">
              <span class="relative flex h-[52px] min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-full bg-white/[0.07] pl-1.5 pr-4">
                <span class="absolute inset-y-0 left-0 rounded-full" :style="{ width: `${c.escuchas / ficha.canciones[0].escuchas * 100}%`, background: oscurecer(color, 0.55) }" aria-hidden="true" />
                <Disco :color="color" class="relative h-10 w-10" />
                <span class="relative min-w-0 flex-1 truncate text-[15px] font-extrabold text-white" :title="c.titulo">{{ c.titulo }}</span>
              </span>
              <span class="w-8 shrink-0 text-right text-lg font-black tabular-nums text-white">{{ c.escuchas }}</span>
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
import AjusteIcon from '@/components/AjusteIcon.vue'
import FeatureIcon from '@/components/FeatureIcon.vue'
import Barras from '@/components/visual/Barras.vue'
import Disco from '@/components/visual/Disco.vue'
import { colorDe, oscurecer } from '@/lib/colores'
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

const color = computed(() => colorDe(ficha.value?.artista || ''))
const mesYAnio = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
const hitos = computed(() => {
  const f = ficha.value
  return [
    { nombre: 'Primera vez', fecha: mesYAnio(f.primera), color: '#85868e' },
    { nombre: 'Mejor mes', fecha: mes(f.mejorMes.mes, { month: 'short', year: 'numeric' }), color: '#f7c948' },
    { nombre: 'Última vez', fecha: mesYAnio(f.ultima), color: color.value }
  ]
})
const datos = computed(() => {
  const f = ficha.value
  return [
    { id: 'tiempo', nombre: 'de música', valor: formatearDuracion(f.ms), icono: StatIcon, dibujo: 'reloj' },
    { id: 'escuchas', nombre: f.escuchas === 1 ? 'escucha' : 'escuchas', valor: f.escuchas, icono: AjusteIcon, dibujo: 'play' },
    { id: 'saltos', nombre: f.saltos === 1 ? 'saltada' : 'saltadas', valor: f.saltos, icono: FeatureIcon, dibujo: 'salto' }
  ]
})
</script>
