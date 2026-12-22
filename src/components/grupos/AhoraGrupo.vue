<template>
  <SeccionGrupo titulo="Ahora en el grupo" detalle="Lo que está sonando en este momento." data-seccion="ahora">
    <template #icono><GrupoIcono name="directo" class="h-5 w-5" /></template>

    <JuntosBarra v-if="juntos" class="mt-3" />

    <ul v-if="sonando.length" class="mt-3 grid gap-2 lg:grid-cols-2">
      <li v-for="s in sonando" :key="s.uid" class="flex min-w-0 flex-col rounded-xl bg-black/25 p-3" data-sonando>
        <div class="flex min-w-0 items-start gap-3">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-sm font-bold text-slate-100" aria-hidden="true">{{ inicialDe(s.nombre) }}</span>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-semibold leading-snug text-brand-200 [overflow-wrap:anywhere]">{{ s.nombre }}<span v-if="s.conmigo" class="text-slate-400">, a la vez que tú</span><span v-else-if="s.con" class="text-slate-400">, a la vez que {{ s.con }}</span></p>
            <p class="sk-clamp-2 mt-0.5 text-sm font-bold leading-snug text-white [overflow-wrap:anywhere]" :title="s.track">{{ s.track }}</p>
            <p class="truncate text-[11px] text-slate-400">{{ s.artist }}</p>
          </div>
        </div>
        <div v-if="s.duracion" class="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.14]" aria-hidden="true">
          <div class="barra h-full rounded-full bg-brand-400" :style="{ width: `${s.pct}%` }" />
        </div>
        <div class="mt-auto flex flex-wrap gap-2 pt-2.5">
          <BotonSpotify :id="`ahora-${s.uid}`" etiqueta="A mi cola" @accion="encolar(s, `ahora-${s.uid}`)">
            <template #icono><MacroIcon name="cola" class="h-4 w-4 shrink-0" /></template>
          </BotonSpotify>
          <!-- Si ya escucha lo tuyo, seguirle sería daros vueltas el uno al otro. -->
          <BotonSpotify v-if="!s.conmigo && juntos?.uid !== s.uid" :id="`juntos-${s.uid}`" principal etiqueta="Escuchar a la vez" @accion="seguir(s)">
            <template #icono><GrupoIcono name="juntos" class="h-4 w-4 shrink-0" /></template>
          </BotonSpotify>
        </div>
      </li>
    </ul>
    <p v-else class="mt-3 text-xs leading-relaxed text-slate-400" data-nada-suena>Ahora mismo no suena nada, o quien está escuchando no lo comparte.</p>

    <div class="mt-3 flex min-w-0 items-start gap-3 border-t border-white/[0.07] pt-3">
      <div class="min-w-0 flex-1">
        <p :id="`compartir-${grupoId}`" class="text-xs font-bold leading-snug text-slate-100">Compartir lo que escucho</p>
        <p class="mt-0.5 text-[11px] leading-snug text-slate-400">Tus grupos ven la canción que te suena, sólo mientras suena. Puedes apagarlo cuando quieras.</p>
      </div>
      <button
        type="button" role="switch" class="sk-switch mt-0.5" :class="compartir ? 'border-transparent bg-brand-400' : 'border-transparent bg-white/[0.18]'"
        :aria-checked="compartir" :aria-labelledby="`compartir-${grupoId}`" data-compartir-ahora @click="fijarCompartir(!compartir)"
      >
        <span class="sk-switch-knob" :class="compartir ? 'translate-x-6' : 'translate-x-1'" />
      </button>
    </div>
  </SeccionGrupo>
</template>

<script setup>
/** Qué escucha cada amigo en este momento: a tu cola, o a la vez que él. */
import { computed, onBeforeUnmount, onMounted } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import GrupoIcono from './GrupoIcono.js'
import BotonSpotify from '@/components/BotonSpotify.vue'
import JuntosBarra from '@/components/JuntosBarra.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import { useAhora } from '@/composables/useAhora'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { useAviso } from '@/composables/useAviso'
import { useSpotify } from '@/composables/useSpotify'
import { inicialDe } from '@/lib/gruposResumen'

const props = defineProps({ grupoId: { type: String, required: true } })
const { compartir, fijarCompartir, vigilar, sonandoEn, juntos, escucharCon } = useAhora()
const { encolar, hacer } = useAccionesSpotify()
const { avisar } = useAviso()
const spotify = useSpotify()
const sonando = computed(() => sonandoEn(props.grupoId))

const seguir = s => hacer(`juntos-${s.uid}`, async () => {
  const fallo = await escucharCon(spotify, { grupoId: props.grupoId, uid: s.uid, nombre: s.nombre })
  avisar(fallo || `Escuchas a la vez que ${s.nombre}.`, { error: !!fallo })
}, { scope: 'player' })

let soltar = null
onMounted(() => { soltar = vigilar(props.grupoId) })
onBeforeUnmount(() => soltar?.())
</script>

<style scoped>
.barra { transition: width 5s linear; }
@media (prefers-reduced-motion: reduce) { .barra { transition: none; } }
</style>
