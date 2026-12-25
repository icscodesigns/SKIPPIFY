<template>
  <section class="sk-card flex flex-col gap-3 p-5 max-[359px]:p-3.5" data-macro-filtros>
    <h3 class="sk-title">¿Dejo alguna fuera?</h3>
    <div v-for="f in filtros" :key="f.id" class="flex flex-col gap-3 rounded-[22px] bg-white/[0.07] p-3">
      <div class="flex items-center gap-3">
        <Tesela :tono="f.tono"><Icono :name="f.icono" /></Tesela>
        <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">{{ f.texto }}</span>
        <Interruptor :model-value="f.puesto" :etiqueta="f.texto" :data-filtro="f.id" @update:model-value="f.poner" />
      </div>
      <div v-if="f.puesto && f.valores" class="sk-segment" role="radiogroup" :aria-label="f.rotulo">
        <button
          v-for="n in f.valores" :key="n" type="button" role="radio" class="sk-segment-item" :aria-checked="modelValue[f.campo] === n" :class="modelValue[f.campo] === n ? 'sk-segment-item-active' : ''"
          v-bind="{ [f.dato]: n }" @click="poner({ [f.campo]: n })"
        >{{ n }}{{ f.unidad }}</button>
      </div>
    </div>
  </section>
</template>

<script setup>
/** Filtros de una macro. Sólo enseña los que tienen sentido con sus piezas. */
import { computed } from 'vue'
import Icono from '@/components/visual/Icono.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { DIAS_SIN_OIR, MAX_ARTISTA, filtrosPosibles } from '@/lib/macrosFiltros'

const props = defineProps({
  modelValue: { type: Object, required: true },
  macro: { type: Object, required: true }
})
const emit = defineEmits(['update:modelValue'])
const poner = cambio => emit('update:modelValue', { ...props.modelValue, ...cambio })

const filtros = computed(() => {
  const { sinMeGusta, sinOirDias, maxPorArtista } = props.modelValue
  const puede = filtrosPosibles(props.macro)
  return [
    puede.sinMeGusta && {
      id: 'megusta', icono: 'macro:megusta', tono: 'rose', texto: 'Las que ya me gustan', puesto: sinMeGusta, poner: si => poner({ sinMeGusta: si })
    },
    puede.sinOirDias && {
      id: 'oir', icono: 'macro:reciente', tono: 'sky', texto: `Las oídas hace menos de ${sinOirDias || 30} días`, puesto: sinOirDias > 0, poner: si => poner({ sinOirDias: si ? 30 : 0 }),
      campo: 'sinOirDias', valores: DIAS_SIN_OIR, unidad: ' días', rotulo: 'Días sin oírla', dato: 'data-filtro-dias'
    },
    puede.maxPorArtista && {
      id: 'artista', icono: 'stat:artista', tono: 'violet', texto: `Más de ${maxPorArtista || 2} del mismo artista`, puesto: maxPorArtista > 0, poner: si => poner({ maxPorArtista: si ? 2 : 0 }),
      campo: 'maxPorArtista', valores: MAX_ARTISTA, unidad: '', rotulo: 'Canciones por artista', dato: 'data-filtro-max'
    }
  ].filter(Boolean)
})
</script>
