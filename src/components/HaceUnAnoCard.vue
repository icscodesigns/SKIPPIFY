<template>
  <section v-if="datos" class="sk-card flex flex-col gap-4 p-5" :data-hace-un-ano="datos.estado">
    <header>
      <h2 class="sk-title">Hace un año</h2>
      <p class="sk-subtitle">{{ datos.etiqueta }}</p>
    </header>

    <template v-if="datos.estado === 'sin-historial'">
      <p class="text-sm leading-relaxed text-slate-300">Tu historial aún no llega a un año. Spotify guarda el tuyo entero: tráelo y esta tarjeta empieza a funcionar hoy.</p>
      <ImportarHistorial />
    </template>

    <template v-else>
      <div class="sk-segment" role="group" aria-label="Periodo">
        <button
          v-for="m in PERIODOS" :key="m.id" type="button" class="sk-segment-item" :class="modo === m.id ? 'sk-segment-item-active' : ''"
          :aria-pressed="modo === m.id" @click="modo = m.id"
        >{{ m.texto }}</button>
      </div>

      <p v-if="datos.estado === 'sin-escuchas'" class="text-sm leading-relaxed text-slate-400">
        {{ modo === 'dia' ? 'Ese día no escuchaste nada. Prueba con la semana.' : 'Esa semana no escuchaste nada.' }}
      </p>
      <template v-else>
        <!-- Tu artista de entonces frente al de esta semana. -->
        <div class="flex items-center gap-2">
          <div class="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
            <Disco :artista="datos.artista.nombre" class="h-auto w-full max-w-[92px]" />
            <p class="text-[13px] font-semibold text-slate-400">Entonces</p>
            <p class="line-clamp-2 text-[15px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ datos.artista.nombre }}</p>
          </div>
          <template v-if="actual">
            <MacroIcon name="siguiente" class="h-7 w-7 shrink-0 text-slate-400" />
            <div class="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
              <Disco :artista="actual.artist" class="h-auto w-full max-w-[92px]" />
              <p class="text-[13px] font-semibold text-slate-400">Ahora</p>
              <p class="line-clamp-2 text-[15px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ actual.artist }}</p>
            </div>
          </template>
        </div>
        <p class="text-center text-sm text-slate-400">Escuchaste <strong class="font-extrabold text-white">{{ formatearHoras(datos.minutos) }}</strong></p>
        <ol class="space-y-3">
          <li v-for="c in datos.canciones.slice(0, 3)" :key="c.clave">
            <FilaDisco :titulo="c.titulo" :artista="c.artista"><span class="shrink-0 text-[13px] font-bold tabular-nums text-slate-400">{{ c.n === 1 ? '1 vez' : `${c.n} veces` }}</span></FilaDisco>
          </li>
        </ol>
        <p v-if="datos.sigue" class="text-[13px] leading-relaxed text-brand-300" data-sigue>«{{ datos.sigue.titulo }}» sigue sonando esta semana.</p>
        <BotonSpotify class="w-full" id="ano" principal :etiqueta="modo === 'dia' ? 'Crear playlist con ese día' : 'Crear playlist con esa semana'" @accion="crear">
          <template #icono><MacroIcon name="nueva" class="h-5 w-5 shrink-0" /></template>
        </BotonSpotify>
      </template>
    </template>
  </section>
</template>

<script setup>
/** «Lo que sonaba hace un año»: la misma semana o el mismo día del año pasado. */
import { computed, ref } from 'vue'
import MacroIcon from '@/components/MacroIcon.vue'
import Disco from '@/components/visual/Disco.vue'
import FilaDisco from '@/components/visual/FilaDisco.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import ImportarHistorial from '@/components/ImportarHistorial.vue'
import { useAnalytics } from '@/composables/useAnalytics'
import { useHistorial } from '@/composables/useHistorial'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { formatearHoras } from '@/lib/gruposResumen'
import { artistaTop } from '@/lib/inicioStats'

const PERIODOS = [{ id: 'semana', texto: 'Esa semana' }, { id: 'dia', texto: 'Ese día' }]
const modo = ref('semana')
const { haceUnAno } = useHistorial()
const { crearPlaylistCon } = useAccionesSpotify()
const { weekEvents } = useAnalytics()
const actual = computed(() => artistaTop(weekEvents.value))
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
