<template>
  <!-- origen ···· acción ···· destino -->
  <div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start" role="img" :aria-label="`${piezas.origen.nombre}, ${piezas.accion.nombre}, ${piezas.destino.nombre}`" data-flujo>
    <div class="flex min-w-0 flex-col items-center gap-1.5">
      <div class="flex w-full items-center">
        <span class="flex-1" />
        <Tesela :tono="piezas.origen.tono" class="h-14 w-14 rounded-[18px] [&>svg]:h-[30px] [&>svg]:w-[30px]" :class="piezas.origen.vacio ? 'opacity-50' : ''"><Icono :name="piezas.origen.icono" /></Tesela>
        <span class="ml-1.5 flex-1 border-t-[3px] border-dotted" :class="linea" />
      </div>
      <p class="line-clamp-2 w-full px-0.5 text-center text-xs font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ piezas.origen.nombre }}</p>
    </div>
    <div class="flex h-14 items-center">
      <span class="mx-1.5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-tinta" :class="piezas.accion.vacio ? 'opacity-50' : ''"><Icono :name="piezas.accion.icono" class="h-[22px] w-[22px]" /></span>
    </div>
    <div class="flex min-w-0 flex-col items-center gap-1.5">
      <div class="flex w-full items-center">
        <span class="mr-1.5 flex-1 border-t-[3px] border-dotted" :class="linea" />
        <Tesela :tono="piezas.destino.tono" class="h-14 w-14 rounded-[18px] [&>svg]:h-[30px] [&>svg]:w-[30px]" :class="piezas.destino.vacio ? 'opacity-50' : ''"><Icono :name="piezas.destino.icono" /></Tesela>
        <span class="flex-1" />
      </div>
      <p class="line-clamp-2 w-full px-0.5 text-center text-xs font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ piezas.destino.nombre }}</p>
    </div>
  </div>
</template>

<script setup>
/** Una macro dibujada: de dónde salen las canciones, qué se hace con ellas y dónde acaban. */
import { computed } from 'vue'
import Icono from '@/components/visual/Icono.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { piezasDe } from '@/lib/piezasMacro'

const props = defineProps({ macro: { type: Object, required: true } })
const piezas = computed(() => piezasDe(props.macro))
const linea = 'border-white/30'
</script>
