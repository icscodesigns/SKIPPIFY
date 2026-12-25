<template>
  <TourScreen title="Funciones" active="layers">
    <section class="sk-card flex flex-col gap-4 p-5">
      <Cabecera titulo="Saltar repetidas"><template #icono><FeatureIcon name="salto" /></template><Interruptor model-value etiqueta="Saltar repetidas" /></Cabecera>
      <div class="grid grid-cols-3 gap-2">
        <div v-for="m in modos" :key="m.titulo" class="flex min-w-0 flex-col items-center gap-2 rounded-3xl border-[3px] bg-white/[0.07] px-1 py-4 text-center" :class="m.activo ? 'border-brand-400' : 'border-transparent'"><AjusteIcon :name="m.icono" class="h-9 w-9" :class="m.color" /><span class="text-sm font-extrabold leading-tight text-white">{{ m.titulo }}</span></div>
      </div>
    </section>
    <section class="sk-card p-5"><Cabecera titulo="Callar anuncios" tono="amber"><template #icono><FeatureIcon name="anuncios" /></template><Interruptor etiqueta="Callar anuncios" /></Cabecera></section>
    <section class="sk-card flex items-center gap-4 p-5"><Aro class="w-24" :valor="60" color="#a78bfa"><span class="text-xl font-black text-white">18</span><span class="text-xs font-bold text-slate-400">min</span></Aro><h2 class="sk-title">Temporizador</h2></section>
  </TourScreen>
</template>

<script setup>
import TourScreen from './TourScreen.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FeatureIcon from '@/components/FeatureIcon.vue'
import Aro from '@/components/visual/Aro.vue'
import Cabecera from '@/components/visual/Cabecera.vue'
import Interruptor from '@/components/visual/Interruptor.vue'

const modos = [
  { titulo: 'Descubrir', icono: 'brujula', color: 'text-brand-400', activo: true },
  { titulo: 'Casual', icono: 'casual', color: 'text-sky-400' },
  { titulo: 'A mi medida', icono: 'ajustes', color: 'text-violet-400' }
]
</script>
