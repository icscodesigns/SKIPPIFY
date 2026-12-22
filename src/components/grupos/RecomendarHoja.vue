<template>
  <HojaInferior :abierta="abierta" titulo="Recomendar una canción" @cerrar="$emit('cerrar')">
    <form class="space-y-4" data-recomendar-hoja @submit.prevent="enviar">
      <fieldset class="min-w-0">
        <legend class="text-xs font-bold text-slate-200">¿Para quién?</legend>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <button v-for="m in otros" :key="m.id" type="button" class="sk-btn sk-btn-sm max-w-full" :class="para === m.id ? 'sk-btn-primary' : 'sk-btn-ghost'" :aria-pressed="para === m.id" :data-para="m.id" @click="para = m.id"><span class="truncate">{{ m.nombre }}</span></button>
        </div>
      </fieldset>
      <fieldset class="min-w-0">
        <legend class="text-xs font-bold text-slate-200">¿Cuál?</legend>
        <p v-if="!temas.length" class="mt-2 text-xs text-slate-400">Escucha alguna canción y aparecerá aquí.</p>
        <div class="mt-2 space-y-1.5">
          <button
            v-for="t in temas" :key="t.clave" type="button" class="flex w-full min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left ring-1 ring-inset" :aria-pressed="elegida === t.clave" data-tema
            :class="elegida === t.clave ? 'bg-brand-400/[0.14] ring-brand-400' : 'bg-black/25 ring-transparent'" @click="elegida = t.clave"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-semibold text-slate-100">{{ t.track }}</span>
              <span class="block truncate text-[11px] text-slate-500">{{ t.artist }}</span>
            </span>
            <GrupoIcono v-if="elegida === t.clave" name="check" class="h-4 w-4 shrink-0 text-brand-300" />
          </button>
        </div>
      </fieldset>
      <label class="block">
        <span class="text-xs font-bold text-slate-200">Una nota (opcional)</span>
        <textarea v-model="nota" rows="2" :maxlength="MAX_NOTA" class="sk-input mt-2 w-full resize-none text-xs" placeholder="Por qué le va a gustar" data-nota />
      </label>
      <button type="submit" class="sk-btn sk-btn-primary w-full" :disabled="!para || !tema || enviando" data-enviar>{{ enviando ? 'Enviando…' : 'Enviar' }}</button>
      <p class="text-[11px] leading-relaxed text-slate-500">Viaja cifrada con el grupo. Skippify sólo se la enseña a esa persona, pero no es un mensaje privado: todos los miembros la reciben en su móvil.</p>
    </form>
  </HojaInferior>
</template>

<script setup>
/** Elegir a quién, qué canción (las últimas que has oído) y con qué nota. */
import { computed, ref, watch } from 'vue'
import HojaInferior from './HojaInferior.vue'
import GrupoIcono from './GrupoIcono.js'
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
