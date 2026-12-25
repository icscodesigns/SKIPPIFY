<template>
  <!-- Con descubrimiento: tarjeta pulsable que lleva a Estadísticas. -->
  <button
    v-if="desc"
    type="button"
    class="sk-card sk-card-hover flex w-full min-w-0 flex-col gap-4 p-5 text-left"
    data-descubrimiento="nuevo"
    :aria-label="etiqueta"
    @click="irAEstadisticas"
  >
    <span class="flex w-full min-w-0 flex-wrap items-center gap-2">
      <span class="sk-title min-w-0">Descubrimiento del mes</span>
      <span class="shrink-0 rounded-full bg-brand-400 px-2.5 py-1 text-xs font-extrabold leading-none text-tinta">Nuevo</span>
    </span>

    <span class="flex w-full min-w-0 items-center gap-4" data-descubrimiento-fila>
      <Disco :artista="desc.artista" class="h-[84px] w-[84px]" />
      <span class="min-w-0 flex-1">
        <span class="line-clamp-2 text-xl font-black leading-tight tracking-[-0.02em] text-white [overflow-wrap:anywhere]" data-descubrimiento-artista>{{ desc.artista }}</span>
        <span class="mt-1 line-clamp-3 text-[13px] leading-snug text-slate-400">{{ resumen }}</span>
      </span>
    </span>

    <span v-if="desc.canciones.length" class="flex w-full min-w-0 flex-col gap-2">
      <span
        v-for="(c, i) in desc.canciones"
        :key="i"
        class="relative flex min-h-[40px] w-full min-w-0 items-center gap-3 overflow-hidden rounded-full bg-white/[0.07] px-4 py-2"
        data-descubrimiento-cancion
      >
        <span class="absolute inset-y-0 left-0 rounded-full" :style="{ width: `${c.escuchas / desc.canciones[0].escuchas * 100}%`, background: velar(colorDe(desc.artista), 0.3) }" aria-hidden="true" />
        <span class="relative min-w-0 flex-1 truncate text-sm font-bold text-white">{{ c.titulo }}</span>
        <span class="relative shrink-0 text-[13px] font-bold tabular-nums text-white">{{ veces(c.escuchas) }}</span>
      </span>
    </span>
  </button>

  <!-- Bloqueado: progreso hasta las 300 canciones únicas. -->
  <section v-else-if="estado && !estado.desbloqueado" class="sk-card flex items-center gap-4 p-5" data-descubrimiento="bloqueado">
    <Aro
      :valor="estado.progreso * 100" color="#f7c948" class="w-[84px]"
      role="progressbar"
      aria-label="Canciones distintas para desbloquear los descubrimientos"
      aria-valuemin="0"
      :aria-valuemax="estado.umbral"
      :aria-valuenow="estado.cancionesUnicas"
      data-descubrimiento-progreso
    ><StatIcon name="descubrimiento" class="h-[34px] w-[34px] text-amber-400" /></Aro>
    <div class="min-w-0 flex-1">
      <h2 class="text-lg font-extrabold leading-tight tracking-[-0.02em] text-white">Descubrimientos</h2>
      <p class="mt-1 text-sm leading-snug text-slate-400">
        Al llegar a {{ estado.umbral }} canciones distintas, te avisaremos de los artistas nuevos que empieces a escuchar.
      </p>
      <p class="mt-1 text-sm font-extrabold tabular-nums text-amber-400">{{ estado.cancionesUnicas }} de {{ estado.umbral }} canciones</p>
    </div>
  </section>

  <!-- Desbloqueado y sin descubrimiento: una línea discreta. -->
  <section v-else-if="estado" class="sk-card flex items-center gap-4 p-5" data-descubrimiento="ninguno">
    <Tesela tono="amber"><StatIcon name="descubrimiento" /></Tesela>
    <div class="min-w-0 flex-1">
      <p class="text-base font-extrabold leading-tight text-white">Sin descubrimientos este mes</p>
      <p class="mt-1 text-sm leading-snug text-slate-400">Cuando escuches muchas canciones de un artista nuevo, aparecerá aquí.</p>
    </div>
  </section>
</template>

<script setup>
/**
 * Tarjeta «Descubrimientos» de Inicio, bajo los carteles de la semana.
 * Tres estados: bloqueado (progreso hasta 300 canciones únicas), con
 * descubrimiento (sólo el principal) y sin descubrimiento este mes. Las reglas
 * viven en `lib/descubrimientos.js`; el estado, en `useDescubrimientos`.
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import StatIcon from '@/components/StatIcon.vue'
import Aro from '@/components/visual/Aro.vue'
import Disco from '@/components/visual/Disco.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { colorDe, velar } from '@/lib/colores'
import { useDescubrimientos } from '@/composables/useDescubrimientos'
import { desdeCuando, textoCancionesNuevas, textoEscuchas } from '@/lib/descubrimientos'

const router = useRouter()
const { estado } = useDescubrimientos()

const desc = computed(() => (estado.value?.desbloqueado ? estado.value.descubrimiento : null))

const resumen = computed(() => {
  const d = desc.value
  if (!d) return ''
  const desde = desdeCuando(d.primeraEscucha, Date.now())
  return `${textoCancionesNuevas(d.cancionesNuevas)} · ${textoEscuchas(d.escuchas)}${desde ? ` · ${desde}` : ''}`
})

const etiqueta = computed(() => desc.value
  ? `Descubrimiento del mes: ${desc.value.artista}, ${resumen.value.replace(/ · /g, ', ')}. Abrir estadísticas`
  : '')

function veces (n) {
  return n === 1 ? '1 vez' : `${n} veces`
}

function irAEstadisticas () {
  router.push('/stats')
}
</script>
