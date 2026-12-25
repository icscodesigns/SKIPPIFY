<template>
  <TourScreen title="Grupos" active="trophy">
    <section class="sk-card p-5">
      <h2 class="sk-title">Podio</h2>
      <div class="mt-4 flex items-end justify-center gap-2.5">
        <div v-for="p in podio" :key="p.nombre" class="flex min-w-0 flex-1 flex-col items-center">
          <Avatar :nombre="p.nombre" :color="p.color" :class="p.puesto === 1 ? 'h-16 w-16 text-2xl' : 'h-12 w-12 text-xl'" />
          <span class="mt-1.5 text-[15px] font-extrabold text-white">{{ p.nombre }}</span>
          <span class="mt-2 flex w-full flex-col items-center justify-center rounded-t-[20px]" :class="p.puesto === 1 ? 'bg-[#f7c948] text-tinta' : 'bg-[#3a3c44] text-white'" :style="{ height: `${p.alto}px` }"><b class="text-3xl font-black leading-none">{{ p.puesto }}</b><span class="text-sm font-extrabold">{{ p.horas }} h</span></span>
        </div>
      </div>
    </section>
    <section class="sk-card p-5"><h2 class="sk-title">Lo que os une</h2><Venn class="mt-3" :nombres="['Ana', 'Leo', 'Marta']" artista="Artista de ejemplo" /></section>
  </TourScreen>
</template>

<script setup>
import TourScreen from './TourScreen.vue'
import Avatar from '@/components/visual/Avatar.vue'
import Venn from '@/components/visual/Venn.vue'

const podio = [
  { nombre: 'Leo', puesto: 2, horas: 11, alto: 92, color: '#4fb8ff' },
  { nombre: 'Ana', puesto: 1, horas: 14, alto: 120, color: '#ff6b88' },
  { nombre: 'Tú', puesto: 3, horas: 8, alto: 74, color: '#1ed760' }
]
</script>
