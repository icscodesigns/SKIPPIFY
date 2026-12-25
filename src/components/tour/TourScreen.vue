<template>
  <!-- Marco de un esquema: la cabecera y la barra de pestañas de la app real,
       con el contenido de ejemplo en medio. Todo es de adorno: `inert` quita
       el foco y los clics, y se oculta a los lectores de pantalla porque el
       texto del paso ya lo cuenta. -->
  <div class="tour-screen" aria-hidden="true" inert>
    <div class="tour-screen-head">
      <p class="truncate text-[17px] font-black tracking-tightest text-white">{{ title }}</p>
    </div>

    <div class="tour-screen-body">
      <div class="space-y-3">
        <slot />
      </div>
    </div>

    <nav class="tour-screen-tabs">
      <span
        v-for="t in TABS"
        :key="t.name"
        class="flex flex-1 flex-col items-center gap-0.5 py-1.5"
        :class="t.name === active ? 'rounded-2xl bg-brand-400 text-tinta' : 'text-slate-300'"
      >
        <NavIcon :name="t.name" :active="t.name === active" class="h-[18px] w-[18px]" />
        <span class="text-[10px] max-[359px]:text-[9px] font-bold">{{ t.label }}</span>
      </span>
    </nav>
  </div>
</template>

<script setup>
import NavIcon from '@/components/NavIcon.js'

defineProps({
  title: { type: String, required: true },
  /** Icono de la pestaña resaltada; Configuración no está en la barra. */
  active: { type: String, default: '' }
})

const TABS = [
  { name: 'home', label: 'Inicio' },
  { name: 'bars', label: 'Stats' },
  { name: 'layers', label: 'Funciones' },
  { name: 'trophy', label: 'Grupos' },
  { name: 'bolt', label: 'Macros' }
]
</script>

<style scoped>
.tour-screen {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  background: #0b0b0d;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  pointer-events: none;
  user-select: none;
}

.tour-screen-head {
  padding: 10px 14px 8px;
}

/* La pantalla se corta con un fundido: es un esquema, no la pantalla entera.
   `zoom` encoge los componentes reales sin rehacerlos: caben más cosas y el
   resultado sigue siendo la app, no un dibujo aparte. */
.tour-screen-body {
  zoom: 0.66;
  height: 410px;
  overflow: hidden;
  padding: 0 12px;
  -webkit-mask-image: linear-gradient(to bottom, #000 86%, transparent);
  mask-image: linear-gradient(to bottom, #000 86%, transparent);
}

.tour-screen-tabs {
  display: flex;
  gap: 2px;
  margin: 0 8px 8px;
  padding: 4px;
  border-radius: 20px;
  background: #1d1e22;
}
</style>
