<template>
  <FeaturePanel
    title="Macros listas para usar"
    subtitle="Un toque y funcionan. Después puedes editarlas."
    icon-class="bg-brand-400/[0.18] text-brand-200"
    panel-id="predefinidas"
  >
    <template #icono><MacroIcon name="guardar" class="h-5 w-5" /></template>
    <ul class="grid gap-2 md:grid-cols-2" data-macros-predefinidas>
      <OpcionFila
        v-for="p in MACROS_PREDEFINIDAS" :key="p.id" as="li" plana compacta :color-tesela="conectada" :tenue="!conectada" class="min-w-0"
        :titulo="p.nombre" :detalle="p.detalle" :data-preset="p.id"
      >
        <template #icono><MacroIcon :name="p.icono" class="h-6 w-6" /></template>
        <template #fin>
          <span v-if="puesta(p)" class="flex h-11 w-11 shrink-0 items-center justify-center text-brand-300" role="img" :aria-label="`${p.nombre}: añadida`" data-puesta><MacroIcon name="guardar" class="h-5 w-5" /></span>
          <button
            v-else type="button" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40"
            :class="conectada ? 'bg-brand-400 text-black hover:bg-brand-300' : 'sk-bloqueado'" :disabled="!!ocupada"
            :aria-label="conectada ? `Añadir ${p.nombre}` : `Añadir ${p.nombre}. Bloqueado: vincula tu cuenta de Spotify`"
            :data-bloqueado="conectada ? undefined : ''" @click="anadir(p)"
          >
            <CandadoIcon v-if="!conectada" class="h-4 w-4" />
            <GrupoIcono v-else name="plus" class="h-5 w-5" :class="ocupada === p.id ? 'animate-spin' : ''" />
          </button>
        </template>
      </OpcionFila>
    </ul>
  </FeaturePanel>
</template>

<script setup>
/** Macros predefinidas. Sin cuenta se ven bloqueadas; con ella, un toque las crea. */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import FeaturePanel from '@/components/FeaturePanel.vue'
import OpcionFila from '@/components/OpcionFila.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import CandadoIcon from '@/components/CandadoIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import { MACROS_PREDEFINIDAS, borradorDe } from '@/lib/macrosPredefinidas'
import { useMacros } from '@/composables/useMacros'
import { ejecutarSemanales } from '@/composables/useMacrosSemanales'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { useAviso } from '@/composables/useAviso'

const emit = defineEmits(['elegir'])
const { macros, createMacro, prepararMacro, runMacro, nativeState, vincularBoton } = useMacros()
const { hasGroups } = useLocalLeague()
const { conectada, pedirCuenta } = useAccionesSpotify()
const { avisar } = useAviso()
const router = useRouter()
const ocupada = ref('')

const puesta = p => macros.some(m => m.preset === p.id)

async function anadir (p) {
  if (!conectada.value) return pedirCuenta()
  if (p.grupo && !hasGroups.value) {
    avisar('Esta macro necesita un grupo: crea uno o únete.')
    return router?.push('/comunidad')
  }
  // Hay que elegir la playlist: se termina en el asistente.
  if (p.pide) return emit('elegir', borradorDe(p))

  ocupada.value = p.id
  try {
    const macro = createMacro(borradorDe(p))
    const fallo = await prepararMacro(macro)
    if (fallo) return avisar(`Macro guardada, pero ${fallo.charAt(0).toLowerCase()}${fallo.slice(1)}`, { error: true })
    let extra = ''
    if (p.boton && nativeState.disponible) {
      // Sólo si el botón está libre: no se le quita a otra macro.
      if (!nativeState.boton.macroId) extra = await vincularBoton(macro.id) ? ' Ya está en el botón de los auriculares.' : ''
      else extra = ' Tu botón ya tiene otra macro: cámbiala en «Botón de los auriculares».'
    }
    avisar(`«${p.nombre}» añadida.${extra}`)
    if (p.source.type === 'top_tracks') await runMacro(macro)
    else void ejecutarSemanales()
  } finally {
    ocupada.value = ''
  }
}
</script>
