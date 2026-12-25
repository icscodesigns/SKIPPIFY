<template>
  <SeccionGrupo v-if="otros.length" titulo="Recomendaciones" :detalle="datos.recibidas.length || datos.enviadas.length ? '' : 'Mándale a alguien una canción con una nota'" data-seccion="recomendaciones">
    <template #fin>
      <button type="button" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-400 text-tinta hover:bg-brand-300" aria-label="Recomendar una canción" data-recomendar @click="$emit('recomendar')"><MacroIcon name="mas" class="h-6 w-6" /></button>
    </template>

    <ul v-if="datos.recibidas.length" class="flex flex-col gap-4" data-recibidas>
      <li v-for="r in datos.recibidas.slice(0, todas ? 50 : 3)" :key="r.id" class="flex items-start gap-2.5 max-[359px]:flex-col">
        <Avatar :nombre="r.deNombre" class="h-11 w-11 text-lg" />
        <div class="flex w-full min-w-0 flex-1 flex-col gap-3 rounded-3xl rounded-tl-md bg-[#2c4a63] p-3.5">
          <p class="text-[13px] font-bold leading-tight text-[#b9d9f0] [overflow-wrap:anywhere]">{{ r.deNombre }}, {{ fecha(r.at) }}</p>
          <FilaDisco :titulo="r.track" :artista="r.artist" />
          <p v-if="r.nota" class="text-[15px] font-semibold leading-snug text-white [overflow-wrap:anywhere]">{{ r.nota }}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="sk-btn sk-btn-sm min-w-max flex-1 whitespace-nowrap bg-white/[0.14] text-white hover:bg-white/[0.22] disabled:opacity-100" :disabled="r.gustado" :aria-label="r.gustado ? 'Le has dicho que te gusta' : 'Decirle que me ha gustado'" data-me-ha-gustado @click="gustar(r)">
              <MacroIcon name="megusta" class="h-5 w-5 shrink-0" :class="r.gustado ? 'fill-current text-brand-400' : ''" />{{ r.gustado ? 'Se lo has dicho' : 'Me gusta' }}
            </button>
            <BotonSpotify :id="`rec-${r.id}`" class="!min-w-max flex-1 whitespace-nowrap" principal etiqueta="A la cola" @accion="encolar(r, `rec-${r.id}`)">
              <template #icono><MacroIcon name="cola" class="h-5 w-5 shrink-0" /></template>
            </BotonSpotify>
          </div>
        </div>
      </li>
    </ul>
    <button v-if="datos.recibidas.length > 3" type="button" class="sk-btn sk-btn-ghost sk-btn-sm self-center" :aria-expanded="todas" @click="todas = !todas">{{ todas ? 'Ver menos' : `Ver las ${datos.recibidas.length}` }}</button>

    <div v-if="datos.enviadas.length" data-enviadas>
      <h4 class="text-[15px] font-extrabold text-white">Las que has mandado</h4>
      <ul class="mt-3 space-y-3">
        <FilaTema v-for="r in datos.enviadas.slice(0, 3)" :key="r.id" :titulo="r.track" :artista="`Para ${r.paraNombre}`" :disco="r.artist">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" :class="r.gustado ? 'bg-brand-400/[0.2] text-brand-300' : 'bg-white/[0.08] text-slate-400'" role="img" :aria-label="r.gustado ? 'Le ha gustado' : 'Enviada'" :title="r.gustado ? 'Le ha gustado' : 'Enviada'"><MacroIcon :name="r.gustado ? 'megusta' : 'guardar'" class="h-5 w-5" /></span>
        </FilaTema>
      </ul>
    </div>
  </SeccionGrupo>
</template>

<script setup>
import { computed, ref } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import Avatar from '@/components/visual/Avatar.vue'
import FilaDisco from '@/components/visual/FilaDisco.vue'
import FilaTema from '@/components/FilaTema.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { useAviso } from '@/composables/useAviso'

const props = defineProps({
  grupoId: { type: String, required: true },
  miembros: { type: Array, default: () => [] }
})
defineEmits(['recomendar'])
const { recomendaciones, agradecer, error } = useLocalLeague()
const { encolar } = useAccionesSpotify()
const { avisar } = useAviso()
const datos = computed(() => recomendaciones[props.grupoId] || { recibidas: [], enviadas: [] })
const otros = computed(() => props.miembros.filter(m => !m.yo))
const todas = ref(false)
const fecha = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })

async function gustar (r) {
  if (await agradecer(props.grupoId, r.id)) avisar(`${r.deNombre} verá que te ha gustado.`)
  else avisar(error.value, { error: true })
}
</script>
