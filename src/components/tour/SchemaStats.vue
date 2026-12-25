<template>
  <TourScreen title="Estadísticas" active="bars">
    <div class="sk-segment"><span v-for="(r, i) in ['Semana', 'Mes', 'Año']" :key="r" class="sk-segment-item" :class="i === 1 ? 'sk-segment-item-active' : ''">{{ r }}</span></div>
    <section class="sk-card p-5">
      <h2 class="sk-title">Lo que más escuchas</h2>
      <div class="mt-4 grid grid-cols-3 items-end gap-3 text-center">
        <div v-for="f in filas" :key="f.nombre" class="flex min-w-0 flex-col items-center gap-2"><Disco :color="f.color" :style="{ width: `${f.tam}px`, height: `${f.tam}px` }" /><span class="text-sm font-extrabold leading-tight text-white">{{ f.nombre }}</span><span class="text-sm font-bold text-slate-400">{{ f.veces }}</span></div>
      </div>
    </section>
    <section class="sk-card p-5"><h2 class="sk-title">Tus horas</h2><Barras class="mt-3 h-24" color="#4fb8ff" :valores="[4, 9, 6, 14, 20, 11, 7, 3]" :destacada="4" /></section>
  </TourScreen>
</template>

<script setup>
import TourScreen from './TourScreen.vue'
import Barras from '@/components/visual/Barras.vue'
import Disco from '@/components/visual/Disco.vue'

const filas = [
  { nombre: 'Otra canción', veces: 27, tam: 84, color: '#4fb8ff' },
  { nombre: 'Canción de ejemplo', veces: 38, tam: 116, color: '#a78bfa' },
  { nombre: 'Tercera canción', veces: 19, tam: 68, color: '#ff9a4d' }
]
</script>
