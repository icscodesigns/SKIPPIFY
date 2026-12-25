<template>
  <TourScreen title="Configuración">
    <section class="sk-card p-5">
      <header class="flex items-baseline justify-between"><h2 class="sk-title">Todo a punto</h2><span class="font-extrabold text-brand-300">3 de 3</span></header>
      <div class="mt-4 grid grid-cols-3 gap-2">
        <div v-for="p in permisos" :key="p.texto" class="flex min-w-0 flex-col items-center gap-2 rounded-3xl bg-brand-400/[0.16] px-1 py-4 text-center text-brand-400"><AjusteIcon :name="p.icono" class="h-10 w-10" /><span class="text-[13px] font-extrabold leading-tight text-white">{{ p.texto }}</span><span class="text-[13px] font-bold">Listo</span></div>
      </div>
    </section>
    <section class="sk-card p-5">
      <h2 class="sk-title">Ayuda</h2>
      <div class="mt-4 grid grid-cols-3 gap-2">
        <div v-for="a in ayudas" :key="a.texto" class="flex min-w-0 flex-col items-center gap-2 text-center"><Tesela :tono="a.tono"><AjusteIcon :name="a.icono" /></Tesela><span class="text-[13px] font-extrabold leading-tight text-white">{{ a.texto }}</span></div>
      </div>
    </section>
  </TourScreen>
</template>

<script setup>
import TourScreen from './TourScreen.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import Tesela from '@/components/visual/Tesela.vue'

const permisos = [{ icono: 'campana', texto: 'Leer avisos' }, { icono: 'globo', texto: 'Mostrar avisos' }, { icono: 'bateria', texto: 'Batería libre' }]
const ayudas = [{ icono: 'tour', texto: 'Ver el tour', tono: 'brand' }, { icono: 'pulso', texto: '¿No detecta?', tono: 'amber' }, { icono: 'escudo', texto: 'Privacidad', tono: 'sky' }]
</script>
