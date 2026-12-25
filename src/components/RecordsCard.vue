<template>
  <section class="sk-card sk-card-lit p-5" data-records>
    <header class="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="sk-title">Récords personales</h2>
        <p class="sk-subtitle">Tus marcas en todo el historial</p>
      </div>
      <span class="sk-chip">Siempre</span>
    </header>

    <p v-if="!trayectoria" class="py-6 text-center text-xs text-slate-400">Calculando…</p>
    <p v-else-if="!filas.length" class="rounded-md border border-dashed border-white/[0.14] px-3 py-6 text-center text-xs text-slate-400">
      Aún no hay escuchas suficientes para tener récords.
    </p>
    <ul v-else class="space-y-2">
      <li v-for="f in filas" :key="f.id">
        <component
          :is="f.cancion ? 'button' : 'div'" :type="f.cancion ? 'button' : undefined"
          class="flex w-full items-center gap-3 rounded-card border px-3 py-3 text-left"
          :class="f.cancion ? 'sk-option' : 'border-transparent bg-white/[0.04]'"
          :data-record="f.id"
          @click="f.cancion && $emit('cancion', f.cancion)"
        >
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" :class="f.tesela"><StatIcon :name="f.icono" class="h-6 w-6" /></span>
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="text-xs font-bold text-slate-300">{{ f.titulo }}</span>
              <span v-if="f.nuevo" class="rounded-full bg-brand-400 px-2 py-0.5 text-[10px] font-bold text-black" data-record-nuevo>Nuevo</span>
            </span>
            <span class="mt-0.5 block text-xl font-extrabold leading-tight tracking-tightest text-brand-400">{{ f.valor }}</span>
            <span v-if="f.nombre" class="mt-0.5 line-clamp-2 text-xs font-semibold text-white [overflow-wrap:anywhere]">{{ f.nombre }}</span>
            <span class="mt-0.5 block text-[11px] leading-snug text-slate-400">{{ f.detalle }}</span>
          </span>
        </component>
      </li>
    </ul>
  </section>
</template>

<script setup>
/** Estadísticas · «Récords personales»: día con más música, sesión más larga y canción más repetida. */
import { computed } from 'vue'
import StatIcon from '@/components/StatIcon.vue'
import { useTrayectoria } from '@/composables/useTrayectoria'
import { formatearDuracion } from '@/lib/wrapped'

defineEmits(['cancion'])

const { trayectoria } = useTrayectoria()

const fecha = t => new Date(t).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const hora = t => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
const canciones = n => `${n} ${n === 1 ? 'canción' : 'canciones'}`

const filas = computed(() => {
  const r = trayectoria.value?.records
  if (!r) return []
  return [
    r.dia && {
      id: 'dia', titulo: 'Día con más música', icono: 'calendario', tesela: 'bg-brand-400/[0.22] text-brand-200', nuevo: r.dia.nuevo,
      valor: formatearDuracion(r.dia.ms), detalle: `${fecha(r.dia.t)} · ${canciones(r.dia.escuchas)}`
    },
    r.sesion && {
      id: 'sesion', titulo: 'Sesión más larga', icono: 'sesion', tesela: 'bg-violet-400/[0.25] text-violet-100', nuevo: r.sesion.nuevo,
      valor: formatearDuracion(r.sesion.ms), detalle: `${fecha(r.sesion.t)}, de ${hora(r.sesion.t)} a ${hora(r.sesion.hasta)} · ${canciones(r.sesion.escuchas)}`
    },
    r.repetida && {
      id: 'repetida', titulo: 'Canción más repetida en un día', icono: 'cancion', tesela: 'bg-amber-400/[0.22] text-amber-100', nuevo: r.repetida.nuevo,
      valor: `${r.repetida.n} veces`, nombre: `${r.repetida.titulo} - ${r.repetida.artista}`, detalle: fecha(r.repetida.t),
      cancion: { titulo: r.repetida.titulo, artista: r.repetida.artista }
    }
  ].filter(Boolean)
})
</script>
