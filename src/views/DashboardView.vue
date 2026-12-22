<template>
  <div class="sk-stagger space-y-5">
    <!-- Cuenta de Spotify: registrar escuchas con la API, de cualquier dispositivo. -->
    <SpotifyCuentaPanel />

    <JuntosBarra />

    <div data-tour="now-playing">
      <NowPlaying :state="nowPlaying" historia />
    </div>

    <KpiCards />
    <TopSemanaCards />
    <DescubrimientoCard />
    <RedescubrimientoCard />
    <HaceUnAnoCard />
    <DuplicateKpiCards />
    <PlaysChart />
    <SessionKpiCards />
    <RecentPlays />
  </div>
</template>

<script setup>
import NowPlaying from '@/components/NowPlaying.vue'
import JuntosBarra from '@/components/JuntosBarra.vue'
import SpotifyCuentaPanel from '@/components/SpotifyCuentaPanel.vue'
import KpiCards from '@/components/KpiCards.vue'
import TopSemanaCards from '@/components/TopSemanaCards.vue'
import DescubrimientoCard from '@/components/DescubrimientoCard.vue'
import RedescubrimientoCard from '@/components/RedescubrimientoCard.vue'
import HaceUnAnoCard from '@/components/HaceUnAnoCard.vue'
import DuplicateKpiCards from '@/components/DuplicateKpiCards.vue'
import SessionKpiCards from '@/components/SessionKpiCards.vue'
import PlaysChart from '@/components/PlaysChart.vue'
import RecentPlays from '@/components/RecentPlays.vue'

defineProps({
  nowPlaying: { type: Object, default: () => ({ mode: 'stopped' }) }
})
</script>
