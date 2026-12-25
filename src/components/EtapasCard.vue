<template>
  <section class="sk-card sk-card-lit p-5" data-etapas>
    <header class="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="sk-title">Tus etapas</h2>
        <p class="sk-subtitle">El artista que más sonó cada mes</p>
      </div>
      <div v-if="paginas > 1" class="flex shrink-0 items-center gap-1">
        <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm !px-3" aria-label="12 meses antes" :disabled="pagina >= paginas - 1" data-etapas-antes @click="pagina += 1">‹</button>
        <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm !px-3" aria-label="12 meses después" :disabled="!pagina" @click="pagina -= 1">›</button>
      </div>
    </header>

    <p v-if="!trayectoria" class="py-6 text-center text-xs text-slate-400">Calculando…</p>
    <template v-else>
      <!-- La franja: un tramo por mes, del color de su artista. Los de una misma
           etapa van pegados. -->
      <div class="flex" role="img" :aria-label="descripcion">
        <div v-for="(m, i) in ventana" :key="m.mes" class="min-w-0 flex-1" :title="tituloMes(m)">
          <div
            class="h-9"
            :class="[
              m.duenio ? COLORES[color.get(m.duenio.clave)].fondo : 'bg-white/[0.06]',
              unido(i, -1) ? '' : 'ml-px rounded-l-md',
              unido(i, 1) ? '' : 'mr-px rounded-r-md'
            ]"
          />
          <p class="mt-1.5 text-center text-[10px] font-semibold uppercase text-slate-500">{{ inicial(m.mes) }}</p>
        </div>
      </div>
      <p class="mt-1 text-center text-[11px] text-slate-500">{{ rango }}</p>

      <ul v-if="etapas.length" class="mt-4 space-y-1.5">
        <li v-for="e in etapas" :key="e.desde">
          <button type="button" class="sk-option flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left" data-etapa @click="$emit('artista', e.artista)">
            <span class="h-8 w-1.5 shrink-0 rounded-full" :class="COLORES[color.get(e.clave)].fondo" />
            <span class="min-w-0 flex-1">
              <span class="line-clamp-2 text-sm font-semibold text-white [overflow-wrap:anywhere]">{{ e.artista }}</span>
              <span class="block text-[11px] text-slate-400">{{ textoMeses(e) }}</span>
            </span>
            <span class="shrink-0 text-right">
              <span class="block text-sm font-bold tabular-nums text-brand-400">{{ formatearHoras(e.ms, { minutosSiMenos: true }) }}</span>
              <span class="block text-[11px] tabular-nums text-slate-500">{{ porcentaje(e) }} % del total</span>
            </span>
          </button>
        </li>
      </ul>
      <p v-else class="mt-4 rounded-md border border-dashed border-white/[0.14] px-3 py-6 text-center text-xs text-slate-400">
        {{ trayectoria.meses.length ? 'En estos meses ningún artista llegó a 5 escuchas.' : 'Aún no hay escuchas para dibujar tus etapas.' }}
      </p>
    </template>
  </section>
</template>

<script setup>
/** Estadísticas · «Tus etapas»: la franja de 12 meses y la lista de etapas. */
import { computed, ref } from 'vue'
import { useTrayectoria } from '@/composables/useTrayectoria'
import { agruparEtapas, fechaDeMes, numeroMes } from '@/lib/trayectoria'
import { formatearHoras } from '@/lib/wrapped'

defineEmits(['artista'])

const MESES = 12
const COLORES = [
  { fondo: 'bg-brand-400' }, { fondo: 'bg-violet-400' }, { fondo: 'bg-amber-400' },
  { fondo: 'bg-sky-400' }, { fondo: 'bg-rose-400' }, { fondo: 'bg-slate-300' }
]

const { trayectoria } = useTrayectoria()
const pagina = ref(0)

const meses = computed(() => trayectoria.value?.meses || [])
const paginas = computed(() => Math.max(1, Math.ceil(meses.value.length / MESES)))

/** Siempre 12 tramos: los que faltan por delante del historial van vacíos. */
const ventana = computed(() => {
  const ultimo = (meses.value[meses.value.length - 1]?.mes ?? numeroMes(Date.now())) - pagina.value * MESES
  const porMes = new Map(meses.value.map(m => [m.mes, m]))
  return Array.from({ length: MESES }, (_, i) => {
    const mes = ultimo - MESES + 1 + i
    return porMes.get(mes) || { mes, ms: 0, duenio: null }
  })
})
const enOrden = computed(() => agruparEtapas(ventana.value))
/** La más reciente, arriba. */
const etapas = computed(() => [...enOrden.value].reverse())

/** Un color por artista; el de una etapa nunca coincide con el de la anterior. */
const color = computed(() => {
  const mapa = new Map()
  const lista = enOrden.value
  lista.forEach((e, i) => {
    if (mapa.has(e.clave)) return
    const vecinos = lista.flatMap((x, j) => (x.clave === e.clave ? [lista[j - 1]?.clave, lista[j + 1]?.clave] : []))
      .map(c => mapa.get(c))
    let n = mapa.size % COLORES.length
    for (let v = 0; v < COLORES.length && vecinos.includes(n); v += 1) n = (n + 1) % COLORES.length
    mapa.set(e.clave, n)
  })
  return mapa
})

function unido (i, lado) {
  const a = ventana.value[i].duenio?.clave
  return !!a && ventana.value[i + lado]?.duenio?.clave === a
}

const nombreMes = (n, opciones = { month: 'short', year: 'numeric' }) => fechaDeMes(n).toLocaleDateString('es-ES', opciones)
const inicial = n => nombreMes(n, { month: 'narrow' })
const rango = computed(() => `${nombreMes(ventana.value[0].mes)} – ${nombreMes(ventana.value[MESES - 1].mes)}`)
const textoMeses = e => (e.desde === e.hasta
  ? nombreMes(e.desde, { month: 'long', year: 'numeric' })
  : `${nombreMes(e.desde)} – ${nombreMes(e.hasta)} · ${e.hasta - e.desde + 1} meses`)
const porcentaje = e => (e.total ? Math.round(e.ms / e.total * 100) : 0)
const tituloMes = m => `${nombreMes(m.mes, { month: 'long', year: 'numeric' })}: ${m.duenio ? `${m.duenio.artista}, ${formatearHoras(m.duenio.ms, { minutosSiMenos: true })}` : 'sin artista claro'}`
const descripcion = computed(() => ventana.value.map(tituloMes).join('. '))
</script>
