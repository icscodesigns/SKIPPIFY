<template>
  <SeccionGrupo titulo="Sonando ahora" data-seccion="ahora">
    <template v-if="sonando.length" #fin><span class="mt-1.5 h-3 w-3 shrink-0 animate-pulse rounded-full bg-brand-400" aria-hidden="true" /></template>

    <JuntosBarra v-if="juntos" />

    <ul v-if="sonando.length" class="grid gap-3 min-[420px]:grid-cols-2" :class="sonando.length === 1 ? '!grid-cols-1' : ''">
      <li v-for="s in sonando" :key="s.uid" class="flex min-w-0 flex-col items-center rounded-3xl bg-white/[0.05] p-3.5 text-center" data-sonando>
        <Aro class="w-[112px]" :valor="s.duracion ? s.pct : 0" :grosor="5">
          <Disco :artista="s.artist" class="h-[92px] w-[92px]" />
          <Avatar :nombre="s.nombre" class="absolute -bottom-1.5 -right-1.5 h-10 w-10 text-base ring-4 ring-[#232428]" />
        </Aro>
        <p class="mt-3 max-w-full text-[15px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ s.nombre }}</p>
        <p v-if="s.conmigo || s.con" class="mt-0.5 max-w-full text-[13px] font-bold leading-tight text-brand-300 [overflow-wrap:anywhere]">a la vez que {{ s.conmigo ? 'tú' : s.con }}</p>
        <p class="sk-clamp-2 mt-1.5 max-w-full text-sm font-bold leading-tight text-white [overflow-wrap:anywhere]" :title="s.track">{{ s.track }}</p>
        <p class="mt-0.5 max-w-full truncate text-[13px] font-medium text-slate-400">{{ s.artist }}</p>
        <div class="mt-auto flex w-full flex-col gap-2 pt-3">
          <!-- Si ya escucha lo tuyo, seguirle sería daros vueltas el uno al otro. -->
          <BotonSpotify v-if="!s.conmigo && juntos?.uid !== s.uid" :id="`juntos-${s.uid}`" principal etiqueta="Escuchar a la vez" @accion="seguir(s)">
            <template #icono><GrupoIcono name="juntos" class="h-5 w-5 shrink-0" /></template>
          </BotonSpotify>
          <BotonSpotify :id="`ahora-${s.uid}`" etiqueta="A mi cola" @accion="encolar(s, `ahora-${s.uid}`)">
            <template #icono><MacroIcon name="cola" class="h-5 w-5 shrink-0" /></template>
          </BotonSpotify>
        </div>
      </li>
    </ul>
    <div v-else class="flex items-center gap-4" data-nada-suena>
      <Disco color="#3a3c44" class="h-16 w-16" />
      <p class="min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-400">No suena nada, o quien escucha no lo comparte.</p>
    </div>

    <div class="flex min-w-0 items-center gap-3">
      <AjusteIcon name="antena" class="h-7 w-7 shrink-0 text-brand-400" />
      <div class="min-w-0 flex-1">
        <p class="text-[15px] font-bold leading-tight text-white">Que vean lo que escucho</p>
        <p class="mt-0.5 text-[13px] leading-snug text-slate-400">En todos tus grupos, sólo mientras suena</p>
      </div>
      <Interruptor :model-value="compartir" etiqueta="Que mis grupos vean lo que escucho" data-compartir-ahora @update:model-value="fijarCompartir" />
    </div>
  </SeccionGrupo>
</template>

<script setup>
/** Qué escucha cada amigo en este momento: a tu cola, o a la vez que él. */
import { computed, onBeforeUnmount, onMounted } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import Aro from '@/components/visual/Aro.vue'
import Avatar from '@/components/visual/Avatar.vue'
import Disco from '@/components/visual/Disco.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import GrupoIcono from './GrupoIcono.js'
import BotonSpotify from '@/components/BotonSpotify.vue'
import JuntosBarra from '@/components/JuntosBarra.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import { useAhora } from '@/composables/useAhora'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { useAviso } from '@/composables/useAviso'
import { useSpotify } from '@/composables/useSpotify'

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
