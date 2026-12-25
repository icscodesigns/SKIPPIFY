<template>
  <li class="flex min-w-0 items-center gap-3" data-fila-tema>
    <span v-if="puesto" class="w-5 shrink-0 text-center text-[15px] font-black tabular-nums text-slate-400">{{ puesto }}</span>
    <Disco :artista="disco || artista" class="h-11 w-11" />
    <span class="min-w-0 flex-1">
      <span class="block truncate text-[15px] font-bold leading-snug text-white" :title="titulo">{{ titulo }}</span>
      <span class="block truncate text-[13px] leading-snug text-slate-400">{{ artista }}</span>
    </span>
    <slot />
    <span v-if="dato" class="shrink-0 text-[13px] font-bold tabular-nums text-slate-300">{{ dato }}</span>
  </li>
</template>

<script setup>
/** Una canción en una lista: puesto, disco, título, artista y una cifra. */
import Disco from '@/components/visual/Disco.vue'

defineProps({
  titulo: { type: String, required: true },
  /** Segunda línea; normalmente, el artista. */
  artista: { type: String, default: '' },
  /** De quién es el color del disco, si la segunda línea no es el artista. */
  disco: { type: String, default: '' },
  puesto: { type: Number, default: 0 },
  dato: { type: String, default: '' }
})
</script>
