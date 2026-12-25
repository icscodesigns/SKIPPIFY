<template>
  <section class="sk-card flex flex-col gap-4 p-5" data-records>
    <h2 class="sk-title">Tus récords</h2>

    <p v-if="!trayectoria" class="py-6 text-center text-sm text-slate-400">Calculando…</p>
    <p v-else-if="!filas.length" class="text-sm text-slate-400">Aún no hay escuchas suficientes para tener récords.</p>
    <ul v-else class="space-y-3">
      <li v-for="f in filas" :key="f.id">
        <component
          :is="f.cancion ? 'button' : 'div'" :type="f.cancion ? 'button' : undefined"
          class="sk-well flex w-full items-center gap-4 p-4 text-left max-[359px]:gap-3 max-[359px]:p-3"
          :class="f.cancion ? 'transition-colors hover:bg-white/[0.10]' : ''"
          :data-record="f.id"
          @click="f.cancion && $emit('cancion', f.cancion)"
        >
          <!-- Cada récord, con su dibujo: el día en su mes, la sesión en el reloj, la canción repetida. -->
          <span class="flex w-[104px] shrink-0 items-center justify-center max-[359px]:w-[76px]" aria-hidden="true">
            <span v-if="f.id === 'dia'" class="grid w-full grid-cols-7 gap-1">
              <span v-for="(d, i) in f.calendario" :key="i" class="h-[11px] rounded-[4px] max-[359px]:h-2" :class="d === null ? '' : d ? 'bg-brand-400' : 'bg-white/[0.16]'" />
            </span>
            <Aro v-else-if="f.id === 'sesion'" :valor="f.parte" color="#a78bfa" :grosor="13" class="w-[92px] max-[359px]:w-[72px]"><StatIcon name="sesion" class="h-[34px] w-[34px] text-violet-400" /></Aro>
            <span v-else class="relative block h-[76px] w-full max-[359px]:h-14">
              <Disco v-for="n in 3" :key="n" :artista="f.cancion.artista" class="absolute top-0 h-full w-auto" :style="{ left: `${(n - 1) * 14}%`, opacity: [0.35, 0.6, 1][n - 1] }" />
            </span>
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-[13px] font-bold leading-tight text-slate-400">{{ f.titulo }}</span>
            <span class="mt-1 block text-[25px] font-black leading-[1.05] tracking-[-0.03em] text-white max-[359px]:text-xl">{{ f.valor }}</span>
            <span v-if="f.nombre" class="mt-1 line-clamp-2 text-[13px] font-bold text-white [overflow-wrap:anywhere]">{{ f.nombre }}</span>
            <span class="mt-1 block text-[13px] leading-snug text-slate-400">{{ f.detalle }}</span>
            <span v-if="f.nuevo" class="mt-1.5 inline-block rounded-full bg-brand-400 px-2.5 py-1 text-xs font-extrabold leading-none text-tinta" data-record-nuevo>Nuevo</span>
          </span>
        </component>
      </li>
    </ul>
  </section>
</template>

<script setup>
/** Estadísticas · «Tus récords»: día con más música, sesión más larga y canción más repetida. */
import { computed } from 'vue'
import StatIcon from '@/components/StatIcon.vue'
import Aro from '@/components/visual/Aro.vue'
import Disco from '@/components/visual/Disco.vue'
import { useTrayectoria } from '@/composables/useTrayectoria'
import { formatearDuracion } from '@/lib/wrapped'

defineEmits(['cancion'])

const { trayectoria } = useTrayectoria()

const fecha = t => new Date(t).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const hora = t => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
const canciones = n => `${n} ${n === 1 ? 'canción' : 'canciones'}`

/** El mes de ese día, de lunes a domingo: null fuera del mes, true el día. */
function calendario (t) {
  const d = new Date(t)
  const huecos = (new Date(d.getFullYear(), d.getMonth(), 1).getDay() + 6) % 7
  const dias = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return [...Array(huecos).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1 === d.getDate())]
}

const filas = computed(() => {
  const r = trayectoria.value?.records
  if (!r) return []
  return [
    r.dia && {
      id: 'dia', titulo: 'Día con más música', nuevo: r.dia.nuevo, calendario: calendario(r.dia.t),
      valor: formatearDuracion(r.dia.ms), detalle: `${fecha(r.dia.t)} · ${canciones(r.dia.escuchas)}`
    },
    r.sesion && {
      id: 'sesion', titulo: 'Sesión más larga', nuevo: r.sesion.nuevo,
      // La vuelta entera son 12 horas, como en un reloj.
      parte: r.sesion.ms / 43200000 * 100,
      valor: formatearDuracion(r.sesion.ms), detalle: `${fecha(r.sesion.t)}, de ${hora(r.sesion.t)} a ${hora(r.sesion.hasta)} · ${canciones(r.sesion.escuchas)}`
    },
    r.repetida && {
      id: 'repetida', titulo: 'Canción más repetida en un día', nuevo: r.repetida.nuevo,
      valor: `${r.repetida.n} veces`, nombre: `${r.repetida.titulo} - ${r.repetida.artista}`, detalle: fecha(r.repetida.t),
      cancion: { titulo: r.repetida.titulo, artista: r.repetida.artista }
    }
  ].filter(Boolean)
})
</script>
