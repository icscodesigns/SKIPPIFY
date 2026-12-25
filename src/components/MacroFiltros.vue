<template>
  <div class="grid gap-2" data-macro-filtros>
    <OpcionFila
      v-if="puede.sinMeGusta" plana compacta color-tesela tono="brand" titulo="Que no esté en Tus me gusta"
      detalle="Deja fuera las que ya tienes guardadas."
    >
      <template #icono><MacroIcon name="megusta" class="h-6 w-6" /></template>
      <template #fin>
        <button type="button" role="switch" class="sk-switch shrink-0" :aria-checked="modelValue.sinMeGusta" aria-label="Que no esté en Tus me gusta" :class="fondo(modelValue.sinMeGusta)" data-filtro="megusta" @click="poner({ sinMeGusta: !modelValue.sinMeGusta })">
          <span class="sk-switch-knob" :class="modelValue.sinMeGusta ? 'translate-x-6' : 'translate-x-1'" />
        </button>
      </template>
    </OpcionFila>

    <template v-if="puede.sinOirDias">
      <OpcionFila
        plana compacta color-tesela tono="sky" titulo="Que lleves tiempo sin oírla"
        :detalle="modelValue.sinOirDias ? `Deja fuera las que has oído en los últimos ${modelValue.sinOirDias} días.` : 'Deja fuera las que has oído hace poco.'"
      >
        <template #icono><MacroIcon name="reciente" class="h-6 w-6" /></template>
        <template #fin>
          <button type="button" role="switch" class="sk-switch shrink-0" :aria-checked="modelValue.sinOirDias > 0" aria-label="Que lleves tiempo sin oírla" :class="fondo(modelValue.sinOirDias)" data-filtro="oir" @click="poner({ sinOirDias: modelValue.sinOirDias ? 0 : 30 })">
            <span class="sk-switch-knob" :class="modelValue.sinOirDias ? 'translate-x-6' : 'translate-x-1'" />
          </button>
        </template>
      </OpcionFila>
      <div v-if="modelValue.sinOirDias" class="sk-segment mb-1" role="radiogroup" aria-label="Días sin oírla">
        <button
          v-for="d in DIAS_SIN_OIR" :key="d" type="button" role="radio" class="sk-segment-item" :aria-checked="modelValue.sinOirDias === d"
          :class="modelValue.sinOirDias === d ? 'sk-segment-item-active' : ''" :data-filtro-dias="d" @click="poner({ sinOirDias: d })"
        >{{ d }} días</button>
      </div>
    </template>

    <template v-if="puede.maxPorArtista">
      <OpcionFila
        plana compacta color-tesela tono="violet" titulo="Máximo por artista" :detalle="detalleMax"
      >
        <template #icono><StatIcon name="artista" class="h-6 w-6" /></template>
        <template #fin>
          <button type="button" role="switch" class="sk-switch shrink-0" :aria-checked="modelValue.maxPorArtista > 0" aria-label="Máximo por artista" :class="fondo(modelValue.maxPorArtista)" data-filtro="artista" @click="poner({ maxPorArtista: modelValue.maxPorArtista ? 0 : 2 })">
            <span class="sk-switch-knob" :class="modelValue.maxPorArtista ? 'translate-x-6' : 'translate-x-1'" />
          </button>
        </template>
      </OpcionFila>
      <div v-if="modelValue.maxPorArtista" class="sk-segment mb-1" role="radiogroup" aria-label="Canciones por artista">
        <button
          v-for="n in MAX_ARTISTA" :key="n" type="button" role="radio" class="sk-segment-item" :aria-checked="modelValue.maxPorArtista === n"
          :class="modelValue.maxPorArtista === n ? 'sk-segment-item-active' : ''" :data-filtro-max="n" @click="poner({ maxPorArtista: n })"
        >{{ n }}</button>
      </div>
    </template>

    <p v-if="!puede.sinMeGusta && !puede.sinOirDias && !puede.maxPorArtista" class="rounded-xl bg-black/30 px-3.5 py-3 text-xs leading-relaxed text-slate-400">
      Con este origen y esta acción no hay filtros que poner.
    </p>
  </div>
</template>

<script setup>
/** Paso «Filtros» del asistente de macros. Sólo enseña los que tienen sentido en esa macro. */
import { computed } from 'vue'
import OpcionFila from '@/components/OpcionFila.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import StatIcon from '@/components/StatIcon.vue'
import { DIAS_SIN_OIR, MAX_ARTISTA, filtrosPosibles } from '@/lib/macrosFiltros'

const props = defineProps({
  modelValue: { type: Object, required: true },
  macro: { type: Object, required: true }
})
const emit = defineEmits(['update:modelValue'])

const puede = computed(() => filtrosPosibles(props.macro))
const aPlaylist = computed(() => ['playlist', 'new_playlist'].includes(props.macro.target?.type))
const detalleMax = computed(() => {
  const n = props.modelValue.maxPorArtista
  const donde = aPlaylist.value ? 'en la playlist' : 'cada vez'
  return n ? `Como mucho ${n} ${n === 1 ? 'canción suya' : 'canciones suyas'} ${donde}.` : 'Evita que un artista lo llene todo.'
})
const fondo = si => (si ? 'border-transparent bg-brand-400' : 'border-transparent bg-white/[0.18]')
const poner = cambio => emit('update:modelValue', { ...props.modelValue, ...cambio })
</script>
