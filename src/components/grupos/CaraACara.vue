<template>
  <HojaInferior :abierta="abierta" :titulo="`Tú y ${nombre}`" @cerrar="$emit('cerrar')">
    <div class="flex flex-col gap-5" data-cara-a-cara>
      <SelectorPeriodo v-model="periodo" :periodos="[{ id: 'semana', etiqueta: 'Semana' }, { id: 'mes', etiqueta: 'Mes' }]" />
      <p v-if="!d || d.porcentaje === null" class="text-[15px] font-semibold leading-snug text-slate-300">
        {{ d && !d.yo.escuchas ? 'Aún no tienes escuchas' : `${nombre} aún no tiene escuchas` }} {{ periodo === 'mes' ? 'este mes' : 'esta semana' }}.
      </p>
      <template v-else>
        <div class="flex flex-col items-center gap-3 text-center">
          <div class="flex w-full items-center justify-center gap-3">
            <Avatar :nombre="yo" class="h-14 w-14 text-2xl" />
            <Aro class="w-36 shrink" :valor="d.porcentaje" :grosor="9">
              <p class="text-[34px] font-black leading-none tracking-[-0.04em] text-white tabular-nums" data-porcentaje>{{ d.porcentaje }} %</p>
              <p class="mt-1 text-[13px] font-bold leading-none text-slate-400">en común</p>
            </Aro>
            <Avatar :nombre="nombre" class="h-14 w-14 text-2xl" />
          </div>
          <p v-if="d.cambio !== null" class="text-sm font-bold" :class="d.cambio > 0 ? 'text-brand-300' : 'text-slate-400'" data-cambio>{{ d.cambio === 0 ? 'Igual que' : `${Math.abs(d.cambio)} ${Math.abs(d.cambio) === 1 ? 'punto' : 'puntos'} ${d.cambio > 0 ? 'más' : 'menos'} que` }} la semana pasada</p>
        </div>

        <ul class="flex flex-col gap-4" data-frente>
          <li v-for="f in frente" :key="f.id">
            <p class="text-center text-[13px] font-bold text-slate-400">{{ f.titulo }}</p>
            <div class="mt-1 flex items-baseline justify-between gap-2 text-[17px] font-black leading-tight tabular-nums text-white"><span class="min-w-0">{{ f.a }}</span><span class="min-w-0 text-right">{{ f.b }}</span></div>
            <div class="mt-1.5 flex h-3.5 gap-1" aria-hidden="true">
              <span class="flex flex-1 justify-end overflow-hidden rounded-l-full bg-white/[0.08]"><i class="block h-full rounded-l-full" :style="{ width: `${f.pa}%`, background: colorPersona(yo) }" /></span>
              <span class="flex-1 overflow-hidden rounded-r-full bg-white/[0.08]"><i class="block h-full rounded-r-full" :style="{ width: `${f.pb}%`, background: colorPersona(nombre) }" /></span>
            </div>
          </li>
        </ul>

        <section v-if="d.canciones.length || d.artistas.length">
          <h3 class="sk-title">Lo que os une</h3>
          <ul class="mt-3 space-y-3">
            <FilaTema v-for="c in d.canciones" :key="c.clave" :titulo="c.track" :artista="c.artist" :dato="`${c.tuyas} y ${c.suyas}`" />
          </ul>
          <ul v-if="d.artistas.length" class="mt-4 grid grid-cols-3 gap-2">
            <li v-for="a in d.artistas" :key="a.clave" class="flex min-w-0 flex-col items-center gap-1.5 text-center"><Disco :artista="a.nombre" class="h-14 w-14" /><span class="sk-clamp-2 max-w-full text-[13px] font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ a.nombre }}</span></li>
          </ul>
        </section>

        <section v-if="d.paraTi || d.paraOtro">
          <h3 class="sk-title">Para descubriros</h3>
          <div class="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div v-if="d.paraTi" class="sk-well flex min-w-0 flex-col gap-3 p-3.5" data-para-ti>
              <p class="text-[13px] font-bold leading-tight text-slate-400 [overflow-wrap:anywhere]">{{ nombre }} la oye y tú no</p>
              <FilaDisco :titulo="d.paraTi.track" :artista="d.paraTi.artist" />
              <BotonSpotify id="para-ti" class="w-full" etiqueta="Poner en cola" @accion="encolar(d.paraTi, 'para-ti')"><template #icono><MacroIcon name="cola" class="h-5 w-5 shrink-0" /></template></BotonSpotify>
            </div>
            <div v-if="d.paraOtro" class="sk-well flex min-w-0 flex-col gap-3 p-3.5" data-para-otro>
              <p class="text-[13px] font-bold leading-tight text-slate-400 [overflow-wrap:anywhere]">Tú la oyes y {{ nombre }} no</p>
              <FilaDisco :titulo="d.paraOtro.track" :artista="d.paraOtro.artist" />
              <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm w-full" data-recomendarsela @click="$emit('recomendar', { para: uid, track: d.paraOtro.track, artist: d.paraOtro.artist })"><MacroIcon name="mover" class="h-5 w-5" />Recomendársela</button>
            </div>
          </div>
        </section>
      </template>
    </div>
  </HojaInferior>
</template>

<script setup>
/** Tu escucha frente a la de otro miembro. */
import { computed, inject, ref, watch } from 'vue'
import HojaInferior from './HojaInferior.vue'
import SelectorPeriodo from './SelectorPeriodo.vue'
import Aro from '@/components/visual/Aro.vue'
import Avatar from '@/components/visual/Avatar.vue'
import Disco from '@/components/visual/Disco.vue'
import FilaDisco from '@/components/visual/FilaDisco.vue'
import FilaTema from '@/components/FilaTema.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { colorDe } from '@/lib/colores'
import { formatearHoras } from '@/lib/gruposResumen'

const props = defineProps({
  abierta: { type: Boolean, default: false },
  grupoId: { type: String, required: true },
  uid: { type: String, default: '' },
  nombre: { type: String, default: '' },
  /** Tu nombre en el grupo. */
  yo: { type: String, default: '' },
  periodoInicial: { type: String, default: 'semana' }
})
defineEmits(['cerrar', 'recomendar'])
const { compararCon, semanas } = useLocalLeague()
const { encolar } = useAccionesSpotify()
const colorPersona = inject('colorPersona', colorDe)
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
