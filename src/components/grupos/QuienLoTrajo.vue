<template>
  <SeccionGrupo v-if="lista.length" titulo="Quién lo trajo" data-seccion="trajo">
    <ul class="flex flex-col gap-5">
      <li v-for="t in lista" :key="t.clave" :aria-label="`${t.trajo} trajo ${t.track} el ${fecha(t.cuando)}. Se le ha pegado a ${juntar(t.seguidores)}.`">
        <div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-0.5 text-center" aria-hidden="true">
          <div class="flex min-w-0 flex-col items-center gap-1.5">
            <Avatar :nombre="t.trajo" class="h-[60px] w-[60px] text-2xl" />
            <p class="sk-clamp-2 max-w-full text-[13px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ t.trajo }}</p>
            <p class="text-xs font-semibold text-slate-400">{{ fecha(t.cuando) }}</p>
          </div>
          <MacroIcon name="siguiente" class="mt-5 h-5 w-5 text-slate-400" />
          <div class="flex min-w-0 flex-col items-center gap-1.5">
            <Disco :artista="t.artist" class="h-[60px] w-[60px]" />
            <p class="sk-clamp-2 max-w-full text-[13px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]" :title="t.track">{{ t.track }}</p>
            <p class="max-w-full truncate text-xs font-semibold text-slate-400">{{ t.artist }}</p>
          </div>
          <MacroIcon name="siguiente" class="mt-5 h-5 w-5 text-slate-400" />
          <div class="flex min-w-0 flex-col items-center gap-1.5">
            <span class="flex h-[60px] items-center"><Avatar v-for="(s, i) in t.seguidores.slice(0, 3)" :key="s" :nombre="s" class="h-10 w-10 text-base ring-2 ring-ink-700 max-[359px]:h-8 max-[359px]:w-8" :class="i ? '-ml-3' : ''" /></span>
            <p class="max-w-full text-sm font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ t.seguidores.length === 1 ? t.seguidores[0] : `${t.seguidores.length} la siguen` }}</p>
          </div>
        </div>
      </li>
    </ul>
  </SeccionGrupo>
</template>

<script setup>
/** Canciones que alguien puso primero y se pegaron a los demás. */
import SeccionGrupo from './SeccionGrupo.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import Avatar from '@/components/visual/Avatar.vue'
import Disco from '@/components/visual/Disco.vue'

defineProps({ lista: { type: Array, default: () => [] } })
const fecha = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
const juntar = l => new Intl.ListFormat('es', { type: 'conjunction' }).format(l)
</script>
