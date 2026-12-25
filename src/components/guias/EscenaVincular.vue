<template>
  <!-- Esquema de la pantalla de Spotify en cada paso, con lo que hay que tocar
       resaltado. No es una captura: la web cambia, y lo que importa es el nombre
       del botón (los de Spotify están en inglés). -->
  <div class="ev" aria-hidden="true" :data-escena="paso">
    <div v-if="paso === 'requisitos'" class="flex items-center justify-center gap-3 py-3">
      <span class="ev-disco bg-brand-400 text-tinta"><BrandMark class="h-7 w-7" /></span>
      <span class="ev-puntos"><i /><i /><i /></span>
      <span class="ev-disco bg-white/[0.12] text-white"><MacroIcon name="playlist" class="h-7 w-7" /></span>
    </div>

    <template v-else>
      <div class="ev-barra"><i /><i /><i /><span class="truncate">{{ paso === 'conectar' || paso === 'listo' ? 'accounts.spotify.com' : 'developer.spotify.com' }}</span></div>
      <div class="ev-web">
        <template v-if="paso === 'entrar'">
          <span class="ev-t">Dashboard</span>
          <span class="ev-boton ev-toca">Log in</span>
        </template>
        <template v-else-if="paso === 'crear'">
          <span class="ev-t">Dashboard</span>
          <span class="ev-boton ev-toca">Create app</span>
        </template>
        <template v-else-if="paso === 'formulario'">
          <span class="ev-campo"><b>App name</b><i>Skippify</i></span>
          <span class="ev-campo"><b>App description</b><i>Registro personal…</i></span>
          <span class="ev-campo ev-foco"><b>Redirect URIs</b><i>{{ uri }}</i></span>
          <span class="ev-boton ev-toca">Save</span>
        </template>
        <template v-else-if="paso === 'copiar' || paso === 'pegar'">
          <span class="ev-t">Basic Information</span>
          <span class="ev-campo ev-foco"><b>Client ID</b><i>3f2a9c…b71e</i></span>
          <span class="ev-campo opacity-40"><b>Client secret</b><i>No hace falta</i></span>
        </template>
        <template v-else>
          <span class="ev-t">Skippify</span>
          <span class="ev-boton ev-toca">Aceptar</span>
        </template>
      </div>
    </template>
  </div>
</template>

<script setup>
import BrandMark from '@/components/BrandMark.vue'
import MacroIcon from '@/components/MacroIcon.vue'

defineProps({
  paso: { type: String, required: true },
  uri: { type: String, default: '' }
})
</script>

<style scoped>
.ev { border-radius: 24px; background: #232428; overflow: hidden; }
.ev-disco { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 9999px; }
.ev-puntos { display: flex; gap: 6px; }
.ev-puntos i { width: 6px; height: 6px; border-radius: 9999px; background: #1ed760; animation: ev-late 1.5s ease-in-out infinite; }
.ev-puntos i:nth-child(2) { animation-delay: 0.2s; }
.ev-puntos i:nth-child(3) { animation-delay: 0.4s; }
.ev-barra { display: flex; align-items: center; gap: 5px; padding: 8px 12px; background: rgba(255, 255, 255, 0.05); font-size: 13px; color: #9a9a9a; }
.ev-barra i { width: 7px; height: 7px; flex-shrink: 0; border-radius: 9999px; background: rgba(255, 255, 255, 0.18); }
.ev-barra span { margin-left: 6px; }
.ev-web { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 14px; }
.ev-t { font-size: 17px; font-weight: 800; color: #fff; }
.ev-boton { border-radius: 9999px; padding: 6px 16px; background: #1ed760; color: #101113; font-size: 14px; font-weight: 800; }
.ev-campo { display: block; width: 100%; min-width: 0; border-radius: 14px; padding: 6px 10px; background: rgba(255, 255, 255, 0.06); font-size: 13px; }
.ev-campo b { display: block; font-weight: 700; color: #9a9a9a; }
.ev-campo i { display: block; overflow-wrap: anywhere; font-style: normal; color: #fff; }
.ev-foco { box-shadow: inset 0 0 0 2px #1ed760; }
.ev-toca { animation: ev-anillo 1.8s ease-out infinite; }
@keyframes ev-anillo {
  0% { box-shadow: 0 0 0 0 rgba(30, 215, 96, 0.55); }
  70%, 100% { box-shadow: 0 0 0 12px rgba(30, 215, 96, 0); }
}
@keyframes ev-late { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ev-toca, .ev-puntos i { animation: none; } }
</style>
