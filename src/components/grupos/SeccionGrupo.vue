<template>
  <section class="px-3 pt-4">
    <div class="rounded-card bg-white/[0.04] p-3.5">
      <div class="flex min-w-0 items-start gap-3">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-400/[0.2] text-brand-200"><slot name="icono" /></span>
        <div class="min-w-0 flex-1">
          <h3 class="text-sm font-bold leading-snug text-white">{{ titulo }}</h3>
          <p v-if="detalle" class="mt-0.5 text-[11px] leading-snug text-slate-400">{{ detalle }}</p>
        </div>
        <slot name="fin" />
      </div>
      <slot />
    </div>
  </section>
</template>

<script setup>
/** Tarjeta de una sección del grupo: icono, título, detalle y contenido. */
defineProps({
  titulo: { type: String, required: true },
  detalle: { type: String, default: '' }
})
</script>
