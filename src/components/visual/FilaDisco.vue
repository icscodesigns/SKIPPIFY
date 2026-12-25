<template>
  <div class="flex min-w-0 items-center gap-3" data-fila-disco>
    <Disco :artista="artista" :color="color" class="h-12 w-12" />
    <span class="min-w-0 flex-1">
      <span class="block truncate text-[15px] font-bold leading-snug text-white" :title="titulo">{{ titulo }}</span>
      <span class="block truncate text-[13px] leading-snug text-slate-400">{{ detalle ?? artista }}</span>
    </span>
    <slot />
  </div>
</template>

<script setup>
/** Una canción: su disco, el título sobre el artista y, a la derecha, lo que haga falta. */
import Disco from '@/components/visual/Disco.vue'

defineProps({
  titulo: { type: String, required: true },
  artista: { type: String, default: '' },
  detalle: { type: String, default: undefined },
  color: { type: String, default: '' }
})
</script>
