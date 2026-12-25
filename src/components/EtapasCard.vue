<template>
  <section class="sk-card flex flex-col gap-4 p-5" data-etapas>
    <header class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <h2 class="sk-title">Tus etapas</h2>
        <p class="sk-subtitle">{{ rango }}</p>
      </div>
      <div v-if="paginas > 1" class="flex shrink-0 items-center gap-2">
        <button type="button" class="sk-redondo" aria-label="12 meses antes" :disabled="pagina >= paginas - 1" data-etapas-antes @click="pagina += 1">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button type="button" class="sk-redondo" aria-label="12 meses después" :disabled="!pagina" @click="pagina -= 1">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </header>

    <p v-if="!trayectoria" class="py-6 text-center text-sm text-slate-400">Calculando…</p>
    <template v-else>
      <div class="relative mx-auto aspect-square w-full max-w-[260px]">
        <svg viewBox="0 0 260 260" class="absolute inset-0 h-full w-full" role="img" :aria-label="descripcion">
          <circle cx="130" cy="130" r="104" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="30" />
          <path
            v-for="a in arcos" :key="a.id" :d="a.d" fill="none" :stroke="a.color" stroke-width="30" class="cursor-pointer transition-opacity duration-200"
            :opacity="actual && a.id === idEtapa(actual) ? 1 : 0.35" @click="elegida = a.id"
          />
          <text v-for="l in letras" :key="l.mes" :x="l.x" :y="l.y" text-anchor="middle" font-size="12" font-weight="700" fill="#b0b1b8">{{ l.texto }}</text>
        </svg>
        <div v-if="actual" class="absolute inset-[29%] flex flex-col items-center justify-center text-center">
          <p class="line-clamp-3 text-[15px] font-black leading-[1.1] text-white [overflow-wrap:anywhere]">{{ actual.artista }}</p>
          <p class="mt-1 text-[13px] font-bold" :style="{ color: colorEtapa(actual.artista) }">{{ cuantosMeses(actual) }}</p>
        </div>
      </div>

      <ul v-if="etapas.length" class="space-y-1">
        <li v-for="e in etapas" :key="idEtapa(e)">
          <button
            type="button" class="flex w-full min-w-0 items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-white/[0.06]"
            :class="actual === e ? 'bg-white/[0.06]' : ''" data-etapa @click="$emit('artista', e.artista)"
          >
            <Disco :color="colorEtapa(e.artista)" class="h-10 w-10" />
            <span class="min-w-0 flex-1">
              <span class="line-clamp-2 text-[15px] font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ e.artista }}</span>
              <span class="mt-0.5 block text-[13px] leading-snug text-slate-400">{{ textoMeses(e) }}</span>
            </span>
            <span class="shrink-0 text-right">
              <span class="block text-[15px] font-extrabold tabular-nums text-white">{{ formatearHoras(e.ms, { minutosSiMenos: true }) }}</span>
              <span class="block text-xs tabular-nums text-slate-400">{{ porcentaje(e) }} % del total</span>
            </span>
          </button>
        </li>
      </ul>
      <p v-else class="text-center text-sm text-slate-400">
        {{ trayectoria.meses.length ? 'En estos meses ningún artista llegó a 5 escuchas.' : 'Aún no hay escuchas para dibujar tus etapas.' }}
      </p>
    </template>
  </section>
</template>

<script setup>
/** Estadísticas · «Tus etapas»: el anillo de 12 meses y la lista de etapas. */
import { computed, ref, watch } from 'vue'
import Disco from '@/components/visual/Disco.vue'
import { useTrayectoria } from '@/composables/useTrayectoria'
import { coloresDe } from '@/lib/colores'
import { agruparEtapas, fechaDeMes, numeroMes } from '@/lib/trayectoria'
import { formatearHoras } from '@/lib/wrapped'

defineEmits(['artista'])

const MESES = 12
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

const colorEtapa = computed(() => coloresDe(enOrden.value.map(e => e.artista)))

/** Etapa elegida en el anillo o en la lista; si no hay, la más reciente. */
const elegida = ref('')
const idEtapa = e => `${e.clave}|${e.desde}`
const actual = computed(() => etapas.value.find(e => idEtapa(e) === elegida.value) || etapas.value[0] || null)
watch(pagina, () => { elegida.value = '' })

// ── Anillo: doce arcos, el primer mes arriba. Los de una etapa van pegados. ──
const punto = (r, grados) => {
  const a = (grados - 90) * Math.PI / 180
  return `${(130 + r * Math.cos(a)).toFixed(2)} ${(130 + r * Math.sin(a)).toFixed(2)}`
}
function arco (desde, meses) {
  const a = desde * 30 + 1.5
  const b = (desde + meses) * 30 - 1.5
  // Un anillo entero no se puede dibujar con un solo arco.
  const medio = (a + b) / 2
  return `M${punto(104, a)}A104 104 0 0 1 ${punto(104, medio)}A104 104 0 0 1 ${punto(104, b)}`
}
const arcos = computed(() => enOrden.value.map(e => ({
  id: idEtapa(e), color: colorEtapa.value(e.artista), d: arco(e.desde - ventana.value[0].mes, e.hasta - e.desde + 1)
})))
const letras = computed(() => ventana.value.map((m, i) => {
  const [x, y] = punto(76, i * 30 + 15).split(' ')
  return { mes: m.mes, x, y: Number(y) + 4, texto: inicial(m.mes) }
}))

const nombreMes = (n, opciones = { month: 'short', year: 'numeric' }) => fechaDeMes(n).toLocaleDateString('es-ES', opciones)
const inicial = n => nombreMes(n, { month: 'narrow' })
const rango = computed(() => `${nombreMes(ventana.value[0].mes)} – ${nombreMes(ventana.value[MESES - 1].mes)}`)
const cuantosMeses = (e) => { const n = e.hasta - e.desde + 1; return n === 1 ? '1 mes' : `${n} meses` }
const textoMeses = e => (e.desde === e.hasta
  ? nombreMes(e.desde, { month: 'long', year: 'numeric' })
  : `${nombreMes(e.desde)} – ${nombreMes(e.hasta)} · ${e.hasta - e.desde + 1} meses`)
const porcentaje = e => (e.total ? Math.round(e.ms / e.total * 100) : 0)
const tituloMes = m => `${nombreMes(m.mes, { month: 'long', year: 'numeric' })}: ${m.duenio ? `${m.duenio.artista}, ${formatearHoras(m.duenio.ms, { minutosSiMenos: true })}` : 'sin artista claro'}`
const descripcion = computed(() => ventana.value.map(tituloMes).join('. '))
</script>
