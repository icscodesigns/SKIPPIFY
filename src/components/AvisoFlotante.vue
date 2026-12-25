<template>
  <Transition name="aviso">
    <div
      v-if="aviso"
      class="aviso fixed inset-x-0 z-[70] mx-auto flex w-[calc(100%-2rem)] max-w-md items-center gap-3 rounded-card px-4 py-3 text-sm font-semibold shadow-lift"
      :class="aviso.error ? 'bg-[#4a1d2a] text-rose-100' : 'bg-white text-tinta'"
      :role="aviso.error ? 'alert' : 'status'"
      data-aviso
    >
      <span class="min-w-0 flex-1">{{ aviso.texto }}</span>
      <button v-if="aviso.enlace" type="button" class="shrink-0 rounded-full bg-black px-3 py-1.5 font-bold text-white" @click="abrirEnlace(aviso.enlace.url)">{{ aviso.enlace.texto }}</button>
      <button type="button" class="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center" aria-label="Cerrar aviso" @click="cerrar">
        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
      </button>
    </div>
  </Transition>
</template>

<script setup>
import { useAviso } from '@/composables/useAviso'
import { abrirEnlace } from '@/lib/enlaces'

const { aviso, cerrar } = useAviso()
</script>

<style scoped>
.aviso { bottom: calc(var(--sk-tabbar-h) + var(--sk-safe-bottom) + 0.75rem); }
@media (min-width: 768px) { .aviso { bottom: 1.5rem; } }
.aviso-enter-active, .aviso-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.aviso-enter-from, .aviso-leave-to { opacity: 0; transform: translateY(8px); }
@media (prefers-reduced-motion: reduce) {
  .aviso-enter-active, .aviso-leave-active { transition: none; }
}
</style>
