<template>
  <TourScreen title="Inicio" active="home">
    <NowPlaying :state="ejemplo" />
    <section class="sk-card p-5">
      <h2 class="sk-title">Tu semana</h2>
      <Barras class="mt-3 h-28" :valores="[18, 31, 12, 40, 27, 36, 22]" :etiquetas="['L', 'M', 'X', 'J', 'V', 'S', 'D']" :destacada="3" />
    </section>
  </TourScreen>
</template>

<script setup>
import TourScreen from './TourScreen.vue'
import NowPlaying from '@/components/NowPlaying.vue'
import Barras from '@/components/visual/Barras.vue'

// Datos de ejemplo: sin `progressSyncedAt` el avance no se extrapola con el
// reloj, así que el esquema queda quieto.
const ejemplo = {
  mode: 'playing',
  track: 'Canción de ejemplo',
  artist: 'Artista de ejemplo',
  album: 'Álbum de ejemplo',
  durationMs: 214000,
  progressPct: 42
}
</script>
