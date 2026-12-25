<template>
  <div class="space-y-4">
    <!-- Cuenta de Spotify: registrar escuchas con la API, de cualquier dispositivo. -->
    <SpotifyCuentaPanel />
    <JuntosBarra />

    <!-- `order-n` es el orden en el móvil; en ventanas anchas manda la columna. -->
    <div class="sk-tablero sk-tablero--3 sk-stagger">
      <div class="sk-columna">
        <div class="order-1" data-tour="now-playing">
          <NowPlaying :state="nowPlaying" historia />
        </div>
        <DescubrimientoCard class="order-7" />
      </div>
      <div class="sk-columna">
        <SemanaCard class="order-2" />
        <TopSemanaCards class="order-3" />
        <HaceUnAnoCard class="order-5" />
      </div>
      <div class="sk-columna">
        <RedescubrimientoCard class="order-4" />
        <ComoEscuchasCard class="order-6" />
        <div class="order-8"><RecentPlays /></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import NowPlaying from '@/components/NowPlaying.vue'
import JuntosBarra from '@/components/JuntosBarra.vue'
import SpotifyCuentaPanel from '@/components/SpotifyCuentaPanel.vue'
import SemanaCard from '@/components/SemanaCard.vue'
import TopSemanaCards from '@/components/TopSemanaCards.vue'
import DescubrimientoCard from '@/components/DescubrimientoCard.vue'
import RedescubrimientoCard from '@/components/RedescubrimientoCard.vue'
import HaceUnAnoCard from '@/components/HaceUnAnoCard.vue'
import ComoEscuchasCard from '@/components/ComoEscuchasCard.vue'
import RecentPlays from '@/components/RecentPlays.vue'

defineProps({
  nowPlaying: { type: Object, default: () => ({ mode: 'stopped' }) }
})
</script>
