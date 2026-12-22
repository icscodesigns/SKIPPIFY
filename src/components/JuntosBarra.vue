<template>
  <section v-if="juntos" class="flex flex-wrap items-center gap-3 rounded-card bg-brand-400/[0.14] p-3.5" data-juntos role="status">
    <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-400/[0.25] text-brand-200"><GrupoIcono name="juntos" class="h-5 w-5" /></span>
    <div class="min-w-0 flex-1 basis-40">
      <p class="sk-clamp-2 text-sm font-bold leading-snug text-white [overflow-wrap:anywhere]">A la vez que {{ juntos.nombre }}</p>
      <p class="mt-0.5 text-[11px] leading-snug text-slate-300">{{ detalle }}</p>
    </div>
    <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm shrink-0" data-parar-juntos @click="dejarDeEscuchar">Parar</button>
  </section>
</template>

<script setup>
/** Con quién se está escuchando a la vez, y el botón para dejarlo. */
import { computed } from 'vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import { useAhora } from '@/composables/useAhora'

const { juntos, dejarDeEscuchar } = useAhora()
const detalle = computed(() => ({
  juntos: 'Tu Spotify pone sus canciones, también con Skippify cerrada.',
  'no-esta': 'Lo que suena ahora no está en Spotify. Seguirás con la siguiente.',
  esperando: 'Esperando a que ponga la siguiente canción.'
}[juntos.value?.estado] || ''))
</script>
