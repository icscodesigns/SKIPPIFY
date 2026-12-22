<template>
  <li class="flex min-w-0 items-center gap-2.5 rounded-lg bg-black/25 px-2.5 py-1.5" data-fila-tema>
    <span v-if="puesto" class="w-4 shrink-0 text-center text-[11px] font-extrabold tabular-nums" :class="puesto === 1 ? 'text-brand-300' : 'text-slate-500'">{{ puesto }}</span>
    <span class="min-w-0 flex-1">
      <span class="block truncate text-xs font-semibold text-slate-100" :title="titulo">{{ titulo }}</span>
      <span class="block truncate text-[11px] text-slate-500">{{ artista }}</span>
    </span>
    <slot />
    <span v-if="dato" class="shrink-0 text-[11px] tabular-nums text-slate-400">{{ dato }}</span>
  </li>
</template>

<script setup>
/** Fila compacta de una canción: puesto, título, artista y una cifra. */
defineProps({
  titulo: { type: String, required: true },
  artista: { type: String, default: '' },
  puesto: { type: Number, default: 0 },
  dato: { type: String, default: '' }
})
</script>
