<template>
  <section class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-4">
    <header class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <h3 class="sk-title [overflow-wrap:anywhere]">{{ titulo }}</h3>
        <p v-if="detalle" class="mt-1 text-sm font-semibold leading-snug text-slate-400">{{ detalle }}</p>
      </div>
      <slot name="fin" />
    </header>
    <slot />
  </section>
</template>

<script setup>
/** Tarjeta de una sección del grupo: título, una línea, lo que vaya a su derecha y el contenido. */
defineProps({
  titulo: { type: String, required: true },
  detalle: { type: String, default: '' }
})
</script>
