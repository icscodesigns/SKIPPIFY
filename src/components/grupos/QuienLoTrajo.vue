<template>
  <SeccionGrupo v-if="lista.length" titulo="Quién lo trajo" detalle="Uno la puso primero y se os pegó a los demás." data-seccion="trajo">
    <template #icono><GrupoIcono name="share" class="h-5 w-5" /></template>
    <ul class="mt-3 space-y-1.5">
      <li v-for="t in lista" :key="t.clave" class="min-w-0 rounded-lg bg-black/25 px-3 py-2">
        <p class="truncate text-xs font-semibold text-slate-100" :title="t.track">{{ t.track }}</p>
        <p class="truncate text-[11px] text-slate-500">{{ t.artist }}</p>
        <p class="mt-1 text-[11px] leading-relaxed text-slate-300 [overflow-wrap:anywhere]"><b class="text-brand-200">{{ t.trajo }}</b> la trajo el {{ fecha(t.cuando) }}. Se le ha pegado a {{ juntar(t.seguidores) }}.</p>
      </li>
    </ul>
  </SeccionGrupo>
</template>

<script setup>
import SeccionGrupo from './SeccionGrupo.vue'
import GrupoIcono from './GrupoIcono.js'

defineProps({ lista: { type: Array, default: () => [] } })
const fecha = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })
const juntar = l => new Intl.ListFormat('es', { type: 'conjunction' }).format(l)
</script>
