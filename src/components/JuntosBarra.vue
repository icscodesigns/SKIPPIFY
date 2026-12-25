<template>
  <section v-if="juntos" class="flex flex-wrap items-center gap-3 rounded-card bg-brand-400 p-4 text-tinta" data-juntos role="status">
    <span class="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#101113] text-brand-400" aria-hidden="true"><GrupoIcono name="juntos" class="h-8 w-8" /></span>
    <div class="min-w-0 flex-1 basis-32">
      <p class="sk-clamp-2 text-[17px] font-black leading-tight [overflow-wrap:anywhere]">A la vez que {{ juntos.nombre }}</p>
      <p class="mt-1 text-[13px] font-semibold leading-snug">{{ detalle }}</p>
    </div>
    <button type="button" class="sk-btn shrink-0 bg-[#101113] text-white hover:bg-black" data-parar-juntos @click="dejarDeEscuchar">Parar</button>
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
