<template>
  <HojaInferior :abierta="abierta" titulo="Recomendar una canción" @cerrar="$emit('cerrar')">
    <form class="flex flex-col gap-5" data-recomendar-hoja @submit.prevent="enviar">
      <fieldset class="min-w-0">
        <legend class="text-[17px] font-extrabold text-white">¿Para quién?</legend>
        <div class="mt-3 grid grid-cols-4 gap-2 max-[359px]:grid-cols-3">
          <button v-for="m in otros" :key="m.id" type="button" class="flex min-w-0 flex-col items-center gap-1.5 rounded-[20px] border-[3px] bg-white/[0.07] px-1 py-2.5" :class="para === m.id ? 'border-brand-400' : 'border-transparent'" :aria-pressed="para === m.id" :data-para="m.id" @click="para = m.id">
            <Avatar :nombre="m.nombre" class="h-11 w-11 text-lg" />
            <span class="w-full truncate text-center text-[13px] font-bold text-white">{{ m.nombre }}</span>
          </button>
        </div>
      </fieldset>
      <fieldset class="min-w-0">
        <legend class="text-[17px] font-extrabold text-white">¿Cuál?</legend>
        <p v-if="!temas.length" class="mt-2 text-sm font-semibold text-slate-400">Escucha alguna canción y aparecerá aquí.</p>
        <div class="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          <button
            v-for="t in temas" :key="t.clave" type="button" class="flex min-w-0 flex-col items-center gap-1 rounded-[20px] border-[3px] bg-white/[0.07] px-1.5 py-3 text-center" :aria-pressed="elegida === t.clave" data-tema
            :class="elegida === t.clave ? 'border-brand-400' : 'border-transparent'" @click="elegida = t.clave"
          >
            <Disco :artista="t.artist" class="mb-1 h-14 w-14" />
            <span class="sk-clamp-2 max-w-full text-[13px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ t.track }}</span>
            <span class="w-full truncate text-xs font-semibold text-slate-400">{{ t.artist }}</span>
          </button>
        </div>
      </fieldset>
      <label class="block">
        <span class="text-[17px] font-extrabold text-white">Una nota</span>
        <textarea v-model="nota" rows="2" :maxlength="MAX_NOTA" class="sk-input mt-3 w-full resize-none" placeholder="Por qué le va a gustar (opcional)" data-nota />
      </label>
      <button type="submit" class="sk-btn sk-btn-primary w-full" :disabled="!para || !tema || enviando" data-enviar><GrupoIcono name="share" class="h-5 w-5" />{{ enviando ? 'Enviando…' : 'Enviar' }}</button>
      <p class="text-[13px] leading-snug text-slate-400">Viaja cifrada con el grupo. Skippify sólo se la enseña a esa persona, pero no es un mensaje privado: todos los miembros la reciben en su móvil.</p>
    </form>
  </HojaInferior>
</template>

<script setup>
/** Elegir a quién, qué canción (las últimas que has oído) y con qué nota. */
import { computed, ref, watch } from 'vue'
import HojaInferior from './HojaInferior.vue'
import GrupoIcono from './GrupoIcono.js'
import Avatar from '@/components/visual/Avatar.vue'
import Disco from '@/components/visual/Disco.vue'
import { useEventStore } from '@/stores/events'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { useAviso } from '@/composables/useAviso'
import { claveCancion } from '@/lib/temas'
import { esNoMusical } from '@/lib/puntuacion'
import { MAX_NOTA } from '@/lib/recomendaciones'

const props = defineProps({
  abierta: { type: Boolean, default: false },
  grupoId: { type: String, required: true },
  miembros: { type: Array, default: () => [] },
  /** Lo ya elegido al abrirla: { para, track, artist }. */
  inicial: { type: Object, default: null }
})
const emit = defineEmits(['cerrar'])
const { recomendar, error } = useLocalLeague()
const { avisar } = useAviso()
const { state } = useEventStore()

const otros = computed(() => props.miembros.filter(m => !m.yo))
const para = ref('')
const elegida = ref('')
const nota = ref('')
const enviando = ref(false)
const temas = ref([])
const tema = computed(() => temas.value.find(t => t.clave === elegida.value) || null)

/** La que viene elegida y las últimas ocho distintas que has escuchado. */
function reunir () {
  const out = new Map()
  const poner = (track, artist) => {
    const clave = claveCancion(track, artist)
    if (clave && !out.has(clave) && !esNoMusical(track, artist)) out.set(clave, { clave, track, artist })
  }
  if (props.inicial?.track) poner(props.inicial.track, props.inicial.artist)
  const recientes = [...(state.events || [])].sort((a, b) => Date.parse(b.played_at) - Date.parse(a.played_at))
  for (const e of recientes) {
    if (out.size >= 8) break
    poner(e.track, e.artist)
  }
  return [...out.values()]
}

watch(() => props.abierta, (v) => {
  if (!v) return
  temas.value = reunir()
  para.value = props.inicial?.para || (otros.value.length === 1 ? otros.value[0].id : '')
  elegida.value = props.inicial?.track ? temas.value[0]?.clave || '' : ''
  nota.value = ''
}, { immediate: true })

async function enviar () {
  if (!para.value || !tema.value || enviando.value) return
  enviando.value = true
  try {
    const ok = await recomendar(props.grupoId, { para: para.value, track: tema.value.track, artist: tema.value.artist, nota: nota.value })
    if (!ok) return avisar(error.value || 'No se ha podido enviar.', { error: true })
    avisar(`Enviada a ${otros.value.find(m => m.id === para.value)?.nombre || 'tu amigo'}.`)
    emit('cerrar')
  } finally {
    enviando.value = false
  }
}
</script>
