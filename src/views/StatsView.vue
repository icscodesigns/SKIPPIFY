<template>
  <div class="sk-tablero sk-tablero--3 sk-stagger">
    <div class="sk-columna">
      <!-- ── Lo que más suena ──────────────────────────────────────────────── -->
      <section class="sk-card order-1 flex flex-col gap-4 p-5">
        <h2 class="sr-only">Lo que más suena</h2>
        <div class="sk-segment !flex-nowrap" role="group" aria-label="Periodo">
          <button
            v-for="opt in rangeOptions" :key="opt.key" type="button" class="sk-segment-item"
            :class="rango === opt.key ? 'sk-segment-item-active' : ''" :aria-pressed="rango === opt.key" :title="opt.label" @click="rango = opt.key"
          >{{ opt.short }}</button>
        </div>
        <div class="sk-segment !flex-nowrap" role="group" aria-label="Qué ordenar">
          <button
            v-for="b in TABLAS" :key="b.id" type="button" class="sk-segment-item"
            :class="tabla === b.id ? 'sk-segment-item-active' : ''" :aria-pressed="tabla === b.id" :data-tabla="b.id" @click="tabla = b.id"
          >{{ b.nombre }}</button>
        </div>

        <!-- Burbujas: el tamaño del disco es el de sus escuchas. -->
        <div v-if="burbujas.length" class="relative mx-auto aspect-[318/276] w-full max-w-[340px]">
          <button
            v-for="b in burbujas" :key="b.key" type="button" class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-150 active:scale-95"
            :style="{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.d}%` }" :aria-label="`${b.name}: ${veces(b.count)}`" :title="b.name" @click="abrirFicha(b)"
          ><Disco :color="b.color" :texto="b.count" class="h-auto w-full" /></button>
        </div>

        <ul v-if="lista.length" class="space-y-1">
          <li v-for="(item, i) in lista" :key="item.key">
            <button type="button" class="-mx-2 flex w-[calc(100%+1rem)] min-w-0 items-center gap-3 rounded-2xl px-2 py-1.5 text-left transition-colors hover:bg-white/[0.06]" :data-abrir-ficha="tabla" @click="abrirFicha(item)">
              <Disco :color="item.color" :texto="tabla === 'tracks' ? i + 1 : ''" class="h-10 w-10" />
              <span class="min-w-0 flex-1">
                <span class="line-clamp-2 text-[15px] font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ item.name }}</span>
                <span v-if="item.sub" class="block truncate text-[13px] text-slate-400">{{ item.sub }}</span>
              </span>
              <span class="h-2.5 w-[28%] shrink-0 overflow-hidden rounded-full bg-white/[0.10]" aria-hidden="true">
                <span class="block h-full rounded-full" :style="{ width: `${item.count / lista[0].count * 100}%`, background: item.color }" />
              </span>
              <span class="min-w-[1.5rem] shrink-0 text-right text-[15px] font-extrabold tabular-nums text-white">{{ item.count }}</span>
            </button>
          </li>
        </ul>
        <p v-else class="py-6 text-center text-sm text-slate-400">Sin datos en este período</p>
      </section>

      <DispositivosCard class="order-7" :ahora="nowTick" />
    </div>

    <div class="sk-columna">
      <EtapasCard class="order-2" @artista="ficha = { artista: $event }" />

      <!-- ── Racha ─────────────────────────────────────────────────────────── -->
      <section class="sk-card order-4 flex flex-col gap-4 p-5" data-streak="racha">
        <h2 class="sk-title">Racha</h2>
        <div class="flex items-center gap-3">
          <StatIcon name="racha" class="h-[84px] w-[84px] shrink-0 text-amber-400 max-[359px]:h-16 max-[359px]:w-16" />
          <div class="min-w-0">
            <p class="text-[38px] font-black leading-none tracking-[-0.04em] text-white max-[359px]:text-3xl">{{ diasTexto(racha.current) }}</p>
            <p class="mt-1.5 text-[15px] font-bold leading-snug text-slate-400">Tu mejor racha: {{ diasTexto(racha.best) }}</p>
          </div>
        </div>
        <div class="grid gap-[5px]" style="grid-template-columns: repeat(14, minmax(0, 1fr))" role="img" :aria-label="`Últimas seis semanas: ${puntos.filter(p => p.activo).length} días con música de 42`">
          <span
            v-for="p in puntos" :key="p.dia" class="aspect-square rounded-full" :title="p.titulo"
            :class="p.enRacha ? 'bg-amber-400' : p.activo ? 'bg-amber-400/50' : 'bg-white/[0.12]'"
          />
        </div>
        <p class="text-sm font-bold text-slate-400" data-streak="activos">{{ diasTexto(racha.activeDays) }} con música en el último año</p>
      </section>

      <!-- ── Horas por mes ─────────────────────────────────────────────────── -->
      <section class="sk-card order-6 flex flex-col gap-4 p-5" data-horas-mes>
        <h2 class="sk-title">Horas por mes</h2>
        <Barras class="h-44" :valores="meses.map(m => m.horas)" :etiquetas="meses.map(m => m.inicial)" :titulos="meses.map(m => `${m.nombre}: ${m.horas} h`)" color="#4fb8ff" :destacada="mejorMes" :cifras="meses.every(m => m.horas < 100)" />
        <p class="text-sm font-bold leading-snug text-slate-400">{{ mejorMes < 0 ? 'Aún no hay escuchas en los últimos 12 meses.' : `Tu mes con más música: ${meses[mejorMes].nombre}, ${meses[mejorMes].horas} horas` }}</p>
      </section>
    </div>

    <div class="sk-columna">
      <RecordsCard class="order-3" @cancion="ficha = $event" />
      <RelojMusical class="order-5" :ahora="nowTick" />
      <WrappedPanel class="order-8" />
    </div>

    <FichaHoja :abierta="ficha" @cerrar="ficha = null" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useEventStore } from '@/stores/events'
import WrappedPanel from '@/components/WrappedPanel.vue'
import EtapasCard from '@/components/EtapasCard.vue'
import FichaHoja from '@/components/FichaHoja.vue'
import RecordsCard from '@/components/RecordsCard.vue'
import DispositivosCard from '@/components/DispositivosCard.vue'
import { calcularRacha, esExcluida, msDeEvento, numeroDiaLocal } from '@/lib/wrapped'
import Barras from '@/components/visual/Barras.vue'
import Disco from '@/components/visual/Disco.vue'
import RelojMusical from '@/components/RelojMusical.vue'
import StatIcon from '@/components/StatIcon.vue'
import { coloresDe } from '@/lib/colores'

const { events } = useEventStore()

const TOP_LIMIT = 5
const MS_IN_DAY = 86400000
const MS_IN_HOUR = 3600000
const MONTHS_WINDOW = 12

const rangeOptions = [
  { key: 'week', label: 'Última semana', short: '7 d', days: 7 },
  { key: 'month', label: 'Último mes', short: '30 d', days: 30 },
  { key: 'sixMonths', label: 'Últimos 6 meses', short: '6 m', days: 182 },
  { key: 'year', label: 'Último año', short: '1 año', days: 365 }
]

const TABLAS = [{ id: 'artists', nombre: 'Artistas' }, { id: 'tracks', nombre: 'Canciones' }]
const rango = ref('week')
const tabla = ref('artists')

/**
 * Reloj compartido de la vista. Sin él, todo lo que dependía de `Date.now()`
 * dentro de un `computed` quedaba cacheado para siempre: la ventana de 12 meses
 * no avanzaba con la app abierta.
 */
const nowTick = ref(Date.now())
let clockTimer = null

function refreshClock () {
  nowTick.value = Date.now()
}

onMounted(() => {
  clockTimer = setInterval(refreshClock, 60_000)
  // Al volver del segundo plano el intervalo puede haberse ralentizado.
  document.addEventListener('visibilitychange', onVisibility)
})

onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer)
  document.removeEventListener('visibilitychange', onVisibility)
})

function onVisibility () {
  if (document.visibilityState === 'visible') refreshClock()
}

function eventsByRange (key) {
  const opt = rangeOptions.find(item => item.key === key) || rangeOptions[0]
  const cutoff = new Date(nowTick.value - (opt.days * MS_IN_DAY))
  return events.value.filter(e => new Date(e.played_at) >= cutoff && !esExcluida(e))
}

/**
 * Ranking por nombre. `subSelector` es opcional: cuando se pasa (el artista de
 * cada canción) la canción se agrupa por título + artista y el artista se
 * muestra junto al título, con un guion.
 */
function topFromEvents (items, selector, subSelector = null) {
  const map = new Map()
  for (const e of items) {
    const name = (selector(e) || '').toString().trim()
    if (!name) continue
    const sub = subSelector ? (subSelector(e) || '').toString().trim() : ''
    const key = subSelector ? `${name.toLowerCase()}|${sub.toLowerCase()}` : name

    let entry = map.get(key)
    if (!entry) {
      entry = { name, sub, count: 0 }
      map.set(key, entry)
    }
    entry.count += 1
  }

  return [...map.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, TOP_LIMIT)
    .map(([key, entry]) => ({ key, name: entry.name, sub: entry.sub, count: entry.count }))
}

const lista = computed(() => {
  const top = tabla.value === 'artists'
    ? topFromEvents(eventsByRange(rango.value), e => e.artist)
    : topFromEvents(eventsByRange(rango.value), e => e.track, e => e.artist)
  const color = coloresDe(top.map(t => t.sub || t.name))
  return top.map(t => ({ ...t, color: color(t.sub || t.name) }))
})

/** Sitio de cada burbuja en el lienzo de 318 × 276, y lo más que puede medir ahí. */
const SITIOS = [[92, 96, 150], [244, 70, 122], [206, 190, 98], [96, 226, 82], [285, 160, 66]]
const burbujas = computed(() => (tabla.value !== 'artists' ? [] : lista.value.map((a, i) => {
  const [x, y, max] = SITIOS[i]
  const d = Math.max(50, Math.min(max, 150 * Math.sqrt(a.count / lista.value[0].count)))
  return { ...a, x: x / 318 * 100, y: y / 276 * 100, d: d / 318 * 100 }
})))
const veces = n => `${n} ${n === 1 ? 'escucha' : 'escuchas'}`

/** Ficha abierta: { artista, titulo? } o null. */
const ficha = ref(null)

function abrirFicha (item) {
  ficha.value = tabla.value === 'tracks' ? { titulo: item.name, artista: item.sub } : { artista: item.name }
}

// ── Racha ───────────────────────────────────────────────────────────────────
const racha = computed(() => calcularRacha(events.value, nowTick.value, 365))
const diasTexto = n => `${n} ${n === 1 ? 'día' : 'días'}`

/** Las seis últimas semanas, un punto por día; los de la racha, a pleno color. */
const puntos = computed(() => {
  const activos = new Set()
  const corte = nowTick.value - 45 * MS_IN_DAY
  for (const e of events.value) {
    const d = new Date(e.played_at)
    if (d.getTime() >= corte) activos.add(numeroDiaLocal(d))
  }
  const ahora = new Date(nowTick.value)
  const hoy = numeroDiaLocal(ahora)
  // La racha sigue viva si aún no ha sonado nada hoy: entonces acaba ayer.
  const fin = activos.has(hoy) ? hoy : hoy - 1
  return Array.from({ length: 42 }, (_, i) => {
    const dia = hoy - 41 + i
    const fecha = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 41 + i, 12)
    const activo = activos.has(dia)
    return {
      dia, activo, enRacha: activo && dia <= fin && dia > fin - racha.value.current,
      titulo: `${fecha.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}: ${activo ? 'con música' : 'sin música'}`
    }
  })
})

// ── Horas por mes ───────────────────────────────────────────────────────────
const meses = computed(() => {
  const ahora = new Date(nowTick.value)
  const lista = Array.from({ length: MONTHS_WINDOW }, (_, i) => {
    const d = new Date(ahora.getFullYear(), ahora.getMonth() - (MONTHS_WINDOW - 1 - i), 1)
    return {
      ms: 0, clave: d.getFullYear() * 12 + d.getMonth(),
      inicial: d.toLocaleDateString('es-ES', { month: 'narrow' }), nombre: d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    }
  })
  const primera = lista[0].clave
  // Un solo recorrido de los eventos en lugar de 12 (uno por mes).
  for (const e of events.value) {
    const d = new Date(e.played_at)
    const m = lista[d.getFullYear() * 12 + d.getMonth() - primera]
    if (m) m.ms += msDeEvento(e)
  }
  return lista.map(m => ({ ...m, horas: Math.round(m.ms / MS_IN_HOUR) }))
})
const mejorMes = computed(() => {
  const max = Math.max(...meses.value.map(m => m.ms))
  return max ? meses.value.findIndex(m => m.ms === max) : -1
})
</script>
