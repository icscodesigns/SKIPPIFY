<template>
  <HojaInferior :abierta="abierta" :titulo="`Tú y ${nombre}`" @cerrar="$emit('cerrar')">
    <div data-cara-a-cara>
      <SelectorPeriodo v-model="periodo" :periodos="[{ id: 'semana', etiqueta: 'Semana' }, { id: 'mes', etiqueta: 'Mes' }]" />
      <p v-if="!d || d.porcentaje === null" class="mt-4 text-sm leading-relaxed text-slate-300">
        {{ d && !d.yo.escuchas ? 'Aún no tienes escuchas' : `${nombre} aún no tiene escuchas` }} {{ periodo === 'mes' ? 'este mes' : 'esta semana' }}.
      </p>
      <template v-else>
        <div class="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
          <p class="text-5xl font-extrabold leading-none tabular-nums text-white" data-porcentaje>{{ d.porcentaje }} %</p>
          <p class="pb-1 text-xs text-slate-300">en común<template v-if="d.cambio !== null">, <span data-cambio :class="d.cambio > 0 ? 'text-brand-300' : ''">{{ d.cambio === 0 ? 'igual que' : `${Math.abs(d.cambio)} ${Math.abs(d.cambio) === 1 ? 'punto' : 'puntos'} ${d.cambio > 0 ? 'más' : 'menos'} que` }} la semana pasada</span></template></p>
        </div>

        <ul class="mt-5 space-y-3" data-frente>
          <li v-for="f in frente" :key="f.id">
            <div class="flex items-baseline justify-between gap-2 text-xs font-bold tabular-nums">
              <span class="min-w-0 text-brand-300">{{ f.a }}</span><span class="min-w-0 text-center text-[11px] font-semibold text-slate-400">{{ f.titulo }}</span><span class="min-w-0 text-right text-slate-100">{{ f.b }}</span>
            </div>
            <div class="mt-1 flex h-2 gap-1" aria-hidden="true">
              <span class="flex flex-1 justify-end overflow-hidden rounded-l-full bg-white/[0.07]"><i class="block h-full rounded-l-full bg-brand-400" :style="{ width: `${f.pa}%` }" /></span>
              <span class="flex-1 overflow-hidden rounded-r-full bg-white/[0.07]"><i class="block h-full rounded-r-full bg-slate-200" :style="{ width: `${f.pb}%` }" /></span>
            </div>
          </li>
        </ul>
        <p class="mt-2 flex justify-between gap-3 text-[11px] text-slate-500"><span>Tú</span><span class="truncate">{{ nombre }}</span></p>

        <template v-if="d.canciones.length || d.artistas.length">
          <h3 class="mt-5 text-sm font-bold text-white">Lo que os une</h3>
          <ul class="mt-2 space-y-1.5">
            <FilaTema v-for="c in d.canciones" :key="c.clave" :titulo="c.track" :artista="c.artist" :dato="`${c.tuyas} y ${c.suyas}`" />
          </ul>
          <ul v-if="d.artistas.length" class="mt-2 flex flex-wrap gap-1.5"><li v-for="a in d.artistas" :key="a.clave" class="sk-chip max-w-full"><span class="truncate">{{ a.nombre }}</span></li></ul>
        </template>

        <template v-if="d.paraTi || d.paraOtro">
          <h3 class="mt-5 text-sm font-bold text-white">Para descubriros</h3>
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            <div v-if="d.paraTi" class="min-w-0 rounded-xl bg-black/25 p-3" data-para-ti>
              <p class="text-[11px] text-slate-400 [overflow-wrap:anywhere]">{{ nombre }} la oye y tú no</p>
              <p class="sk-clamp-2 mt-1 text-sm font-bold text-white">{{ d.paraTi.track }}</p>
              <p class="truncate text-[11px] text-slate-500">{{ d.paraTi.artist }}</p>
              <BotonSpotify class="mt-2.5" id="para-ti" etiqueta="Poner en cola" @accion="encolar(d.paraTi, 'para-ti')"><template #icono><MacroIcon name="cola" class="h-4 w-4 shrink-0" /></template></BotonSpotify>
            </div>
            <div v-if="d.paraOtro" class="min-w-0 rounded-xl bg-black/25 p-3" data-para-otro>
              <p class="text-[11px] text-slate-400 [overflow-wrap:anywhere]">Tú la oyes y {{ nombre }} no</p>
              <p class="sk-clamp-2 mt-1 text-sm font-bold text-white">{{ d.paraOtro.track }}</p>
              <p class="truncate text-[11px] text-slate-500">{{ d.paraOtro.artist }}</p>
              <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm mt-2.5" data-recomendarsela @click="$emit('recomendar', { para: uid, track: d.paraOtro.track, artist: d.paraOtro.artist })">Recomendársela</button>
            </div>
          </div>
        </template>
      </template>
    </div>
  </HojaInferior>
</template>

<script setup>
/** Tu escucha frente a la de otro miembro. */
import { computed, ref, watch } from 'vue'
import HojaInferior from './HojaInferior.vue'
import SelectorPeriodo from './SelectorPeriodo.vue'
import FilaTema from '@/components/FilaTema.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { formatearHoras } from '@/lib/gruposResumen'

const props = defineProps({
  abierta: { type: Boolean, default: false },
  grupoId: { type: String, required: true },
  uid: { type: String, default: '' },
  nombre: { type: String, default: '' },
  periodoInicial: { type: String, default: 'semana' }
})
defineEmits(['cerrar', 'recomendar'])
const { compararCon, semanas } = useLocalLeague()
const { encolar } = useAccionesSpotify()
const periodo = ref('semana')
watch(() => props.abierta, v => { if (v) periodo.value = props.periodoInicial }, { immediate: true })

// `semanas` cambia con cada sincronización: con ella se rehace la comparación.
const d = computed(() => (semanas[props.grupoId], props.abierta && props.uid ? compararCon(props.grupoId, props.uid, periodo.value) : null))
const frente = computed(() => {
  const { yo, otro } = d.value
  return [
    ['minutos', 'Tiempo', formatearHoras],
    ['canciones', 'Canciones distintas', String],
    ['artistas', 'Artistas distintos', String],
    ['terminadas', 'Terminadas', n => `${n} %`]
  ].map(([id, titulo, texto]) => {
    const max = id === 'terminadas' ? 100 : Math.max(yo[id], otro[id]) || 1
    return { id, titulo, a: texto(yo[id]), b: texto(otro[id]), pa: yo[id] / max * 100, pb: otro[id] / max * 100 }
  })
})
</script>
