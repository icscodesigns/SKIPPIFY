<template>
  <section class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-3.5">
    <h2 class="sk-title">Listas para usar</h2>
    <ul class="grid grid-cols-2 gap-2.5 min-[640px]:grid-cols-3 min-[1024px]:grid-cols-2" data-macros-predefinidas>
      <li v-for="p in MACROS_PREDEFINIDAS" :key="p.id" class="flex min-w-0 flex-col gap-3 rounded-3xl bg-white/[0.06] p-3" :data-preset="p.id">
        <div class="flex items-center justify-between gap-1" :class="conectada ? '' : 'opacity-50'" aria-hidden="true">
          <Tesela :tono="piezas[p.id].origen.tono" class="h-11 w-11 rounded-[14px] max-[359px]:!h-9 max-[359px]:!w-9"><Icono :name="piezas[p.id].origen.icono" class="h-6 w-6" /></Tesela>
          <MacroIcon name="siguiente" class="h-5 w-5 shrink-0 text-slate-400" />
          <Tesela :tono="piezas[p.id].destino.tono" class="h-11 w-11 rounded-[14px] max-[359px]:!h-9 max-[359px]:!w-9"><Icono :name="piezas[p.id].destino.icono" class="h-6 w-6" /></Tesela>
        </div>
        <div class="flex flex-1 flex-wrap items-center justify-end gap-1.5">
          <h3 class="min-w-0 flex-1 basis-[4.75rem] text-[13px] font-extrabold min-[420px]:text-sm leading-tight text-white [overflow-wrap:anywhere]">{{ p.nombre }}</h3>
          <span v-if="puesta(p)" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-400/[0.18] text-brand-200" role="img" :aria-label="`${p.nombre}: añadida`" data-puesta><MacroIcon name="guardar" class="h-5 w-5" /></span>
          <button
            v-else type="button" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40"
            :class="conectada ? 'bg-brand-400 text-tinta hover:bg-brand-300' : 'sk-bloqueado'" :disabled="!!ocupada"
            :aria-label="conectada ? `Añadir ${p.nombre}` : `Añadir ${p.nombre}. Bloqueado: vincula tu cuenta de Spotify`"
            :data-bloqueado="conectada ? undefined : ''" @click="anadir(p)"
          >
            <CandadoIcon v-if="!conectada" class="h-5 w-5" />
            <MacroIcon v-else :name="ocupada === p.id ? 'actualizar' : 'mas'" class="h-6 w-6" :class="ocupada === p.id ? 'animate-spin' : ''" />
          </button>
        </div>
        <p class="text-xs font-medium leading-snug text-slate-400">{{ p.detalle }}</p>
      </li>
    </ul>
  </section>
</template>

<script setup>
/** Macros predefinidas. Sin cuenta se ven bloqueadas; con ella, un toque las crea. */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MacroIcon from '@/components/MacroIcon.vue'
import CandadoIcon from '@/components/CandadoIcon.vue'
import Icono from '@/components/visual/Icono.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { piezasDe } from '@/lib/piezasMacro'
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

const piezas = Object.fromEntries(MACROS_PREDEFINIDAS.map(p => [p.id, piezasDe(borradorDe(p))]))
const puesta = p => macros.some(m => m.preset === p.id)

async function anadir (p) {
  if (!conectada.value) return pedirCuenta()
  if (p.grupo && !hasGroups.value) {
    avisar('Esta macro necesita un grupo: crea uno o únete.')
    return router?.push('/comunidad')
  }
  // Hay que elegir la playlist: se termina en «Crear una macro».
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
      else extra = ' Tu botón ya tiene otra macro: cámbiala en «Botón del auricular».'
    }
    avisar(`«${p.nombre}» añadida.${extra}`)
    if (p.source.type === 'top_tracks') await runMacro(macro)
    else void ejecutarSemanales()
  } finally {
    ocupada.value = ''
  }
}
</script>
