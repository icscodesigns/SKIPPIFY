<template>
  <section v-if="datos" class="sk-card relative overflow-hidden p-4" :data-hace-un-ano="datos.estado">
    <div class="flex min-w-0 items-start gap-3">
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400/[0.22] text-brand-200"><StatIcon name="calendario" class="h-5 w-5" /></span>
      <div class="min-w-0 flex-1">
        <h2 class="text-sm font-bold leading-snug text-white">Lo que sonaba hace un año</h2>
        <p class="mt-0.5 text-[11px] leading-snug text-slate-400">{{ datos.etiqueta }}</p>
      </div>
    </div>

    <template v-if="datos.estado === 'sin-historial'">
      <p class="mt-3 text-xs leading-relaxed text-slate-300">Tu historial aún no llega a un año. Spotify guarda el tuyo entero: tráelo y esta tarjeta empieza a funcionar hoy.</p>
      <ImportarHistorial class="mt-3" />
    </template>

    <template v-else>
      <div class="mt-3 sk-segment" role="group" aria-label="Periodo">
        <button
          v-for="m in PERIODOS" :key="m.id" type="button" class="sk-segment-item" :class="modo === m.id ? 'sk-segment-item-active' : ''"
          :aria-pressed="modo === m.id" @click="modo = m.id"
        >{{ m.texto }}</button>
      </div>

      <p v-if="datos.estado === 'sin-escuchas'" class="mt-3 text-xs leading-relaxed text-slate-400">
        {{ modo === 'dia' ? 'Ese día no escuchaste nada. Prueba con la semana.' : 'Esa semana no escuchaste nada.' }}
      </p>
      <template v-else>
        <dl class="mt-3 grid grid-cols-2 gap-2">
          <div class="sk-well min-w-0 px-3 py-2.5">
            <dt class="text-[11px] text-slate-500">Tu artista</dt>
            <dd class="mt-0.5 truncate text-sm font-bold text-white" :title="datos.artista.nombre">{{ datos.artista.nombre }}</dd>
          </div>
          <div class="sk-well min-w-0 px-3 py-2.5">
            <dt class="text-[11px] text-slate-500">Escuchaste</dt>
            <dd class="mt-0.5 text-sm font-bold tabular-nums text-white">{{ formatearHoras(datos.minutos) }}</dd>
          </div>
        </dl>
        <ol class="mt-2 space-y-1.5">
          <FilaTema v-for="(c, i) in datos.canciones.slice(0, 3)" :key="c.clave" :puesto="i + 1" :titulo="c.titulo" :artista="c.artista" :dato="c.n === 1 ? '1 vez' : `${c.n} veces`" />
        </ol>
        <p v-if="datos.sigue" class="mt-3 text-[11px] leading-relaxed text-brand-200" data-sigue>«{{ datos.sigue.titulo }}» sigue sonando esta semana.</p>
        <BotonSpotify class="mt-3" id="ano" principal :etiqueta="modo === 'dia' ? 'Crear playlist con ese día' : 'Crear playlist con esa semana'" @accion="crear">
          <template #icono><MacroIcon name="nueva" class="h-4 w-4 shrink-0" /></template>
        </BotonSpotify>
      </template>
    </template>
  </section>
</template>

<script setup>
/** «Lo que sonaba hace un año»: la misma semana o el mismo día del año pasado. */
import { computed, ref } from 'vue'
import StatIcon from '@/components/StatIcon.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import FilaTema from '@/components/FilaTema.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import ImportarHistorial from '@/components/ImportarHistorial.vue'
import { useHistorial } from '@/composables/useHistorial'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { formatearHoras } from '@/lib/gruposResumen'

const PERIODOS = [{ id: 'semana', texto: 'Esa semana' }, { id: 'dia', texto: 'Ese día' }]
const modo = ref('semana')
const { haceUnAno } = useHistorial()
const { crearPlaylistCon } = useAccionesSpotify()
const datos = computed(() => haceUnAno.value?.[modo.value] || null)

function crear () {
  const d = datos.value
  return crearPlaylistCon({
    clave: `ano-${d.modo}-${d.desde}`,
    nombre: `Hace un año · ${d.etiqueta}`,
    temas: d.canciones.slice(0, 50).map(c => ({ track: c.titulo, artist: c.artista, uri: c.uri }))
  }, 'ano')
}
</script>
