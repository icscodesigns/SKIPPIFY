<template>
  <button type="button" class="flex min-w-0 flex-col items-center justify-between gap-3 rounded-3xl border-[3px] bg-white/[0.07] px-2 py-4 text-center transition-colors" :class="activo ? 'border-brand-400' : 'border-transparent hover:bg-white/[0.11]'" :aria-pressed="activo" :title="sintoma.title" :data-sintoma="sintoma.id">
    <span class="flex items-center" aria-hidden="true">
      <Disco :color="sintoma.disco" class="h-16 w-16" />
      <Tesela :tono="sintoma.tono" class="z-[1] -ml-3 !rounded-full !bg-ink-600 ring-[3px] ring-ink-600"><Icono :name="sintoma.icono" /></Tesela>
    </span>
    <span class="flex min-h-[2.4em] items-center text-sm font-extrabold leading-tight text-white">{{ sintoma.corto }}</span>
  </button>
</template>

<script setup>
/** Un problema del salto, en dibujo. */
import Disco from '@/components/visual/Disco.vue'
import Icono from '@/components/visual/Icono.vue'
import Tesela from '@/components/visual/Tesela.vue'

defineProps({
  sintoma: { type: Object, required: true },
  activo: { type: Boolean, default: false }
})
</script>
