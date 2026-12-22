<template>
  <SeccionGrupo v-if="otros.length" titulo="Recomendaciones" detalle="Una canción con una nota, para alguien del grupo." data-seccion="recomendaciones">
    <template #icono><MacroIcon name="megusta" class="h-5 w-5" /></template>

    <ul v-if="datos.recibidas.length" class="mt-3 space-y-2" data-recibidas>
      <li v-for="r in datos.recibidas.slice(0, todas ? 50 : 3)" :key="r.id" class="rounded-xl bg-black/25 p-3">
        <p class="text-[11px] font-semibold text-brand-200 [overflow-wrap:anywhere]">De {{ r.deNombre }}, el {{ fecha(r.at) }}</p>
        <p class="sk-clamp-2 mt-1 text-sm font-bold text-white">{{ r.track }}</p>
        <p class="truncate text-[11px] text-slate-400">{{ r.artist }}</p>
        <p v-if="r.nota" class="mt-1.5 text-xs leading-relaxed text-slate-200 [overflow-wrap:anywhere]">«{{ r.nota }}»</p>
        <div class="mt-2.5 flex flex-wrap gap-2">
          <BotonSpotify :id="`rec-${r.id}`" principal etiqueta="Escuchar" @accion="encolar(r, `rec-${r.id}`)">
            <template #icono><MacroIcon name="cola" class="h-4 w-4 shrink-0" /></template>
          </BotonSpotify>
          <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" :disabled="r.gustado" data-me-ha-gustado @click="gustar(r)">{{ r.gustado ? 'Le has dicho que te gusta' : 'Me ha gustado' }}</button>
        </div>
      </li>
    </ul>
    <button v-if="datos.recibidas.length > 3" type="button" class="sk-btn sk-btn-ghost sk-btn-sm mt-2" :aria-expanded="todas" @click="todas = !todas">{{ todas ? 'Ver menos' : `Ver las ${datos.recibidas.length}` }}</button>

    <ul v-if="datos.enviadas.length" class="mt-3 space-y-1.5" data-enviadas>
      <FilaTema v-for="r in datos.enviadas.slice(0, 3)" :key="r.id" :titulo="r.track" :artista="`Para ${r.paraNombre}`" :dato="r.gustado ? 'Le ha gustado' : 'Enviada'" />
    </ul>
    <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm mt-3" data-recomendar @click="$emit('recomendar')"><GrupoIcono name="plus" class="h-4 w-4" />Recomendar una canción</button>
  </SeccionGrupo>
</template>

<script setup>
import { computed, ref } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import GrupoIcono from './GrupoIcono.js'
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
const fecha = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })

async function gustar (r) {
  if (await agradecer(props.grupoId, r.id)) avisar(`${r.deNombre} verá que te ha gustado.`)
  else avisar(error.value, { error: true })
}
</script>
