<template>
  <section class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-4" data-funcion="duplicadas">
    <Cabecera titulo="Saltar repetidas" :detalle="resumen" :clase-detalle="saltando ? 'text-brand-300' : 'text-slate-400'">
      <template #icono><FeatureIcon name="salto" /></template>
      <Interruptor :model-value="saltando" etiqueta="Saltar repetidas" @update:model-value="alternar" />
    </Cabecera>

    <div data-tour="listening-modes" class="flex flex-col gap-4">
      <!-- Los tres modos son los mismos que ofrece la notificación persistente. -->
      <div class="grid grid-cols-3 gap-2" role="group" aria-label="Modo de escucha">
        <button
          v-for="modo in MODOS" :key="modo.id" type="button" :aria-pressed="features.listeningMode === modo.id" :data-modo="modo.id"
          class="flex min-w-0 flex-col items-center gap-2 rounded-3xl border-[3px] bg-white/[0.07] px-1 pb-4 pt-3.5 text-center transition-colors duration-150 hover:bg-white/[0.11]"
          :class="features.listeningMode === modo.id ? 'border-brand-400' : 'border-transparent'" @click="elegirModo(modo.id)"
        >
          <Tesela :tono="modo.tono"><AjusteIcon :name="modo.icono" /></Tesela>
          <span class="text-[13px] font-extrabold leading-tight text-white sm:text-sm">{{ modo.nombre }}</span>
          <span class="text-xs font-semibold leading-tight text-slate-400">{{ modo.detalle }}</span>
        </button>
      </div>

      <!-- La escala: qué canciones se saltarían según hace cuánto las oíste. -->
      <div class="sk-well flex flex-col gap-3 px-3.5 py-4">
        <h3 class="text-[15px] font-extrabold leading-tight text-white">¿Cuándo la oíste por última vez?</h3>
        <ul class="grid grid-cols-6 gap-1">
          <li v-for="m in MUESTRAS" :key="m.dias" class="flex min-w-0 flex-col items-center gap-1.5">
            <span class="relative block w-full max-w-[52px]">
              <Disco :color="m.color" class="aspect-square w-full transition-opacity duration-200" :class="m.dias < limiteDias ? 'opacity-40' : ''" />
              <span v-if="m.dias < limiteDias" class="absolute inset-0 flex items-center justify-center" data-se-salta>
                <span class="flex h-[60%] w-[60%] items-center justify-center rounded-full bg-white text-tinta"><FeatureIcon name="salto" class="h-[72%] w-[72%]" /></span>
              </span>
            </span>
            <span class="text-center text-xs font-bold leading-tight text-slate-400">{{ m.texto }}<span class="sr-only">{{ m.dias < limiteDias ? ': se salta' : ': suena' }}</span></span>
          </li>
        </ul>
        <div class="flex h-11 items-center">
          <input
            type="range" class="sk-range" min="0" :max="INTERVALOS.length - 1" step="1" :value="posicion" aria-label="No repetir una canción en"
            :aria-valuetext="INTERVALOS[posicion].nombre" data-intervalo :style="pista" @input="elegirIntervalo(INTERVALOS[$event.target.value].valor)"
          >
        </div>
        <p class="text-center text-[17px] font-extrabold leading-tight text-white" aria-live="polite" data-limite>{{ frase }}</p>
      </div>
    </div>

    <button type="button" data-tour="calibration-cta" class="flex min-h-[48px] items-center gap-3 rounded-2xl text-left" @click="$router.push({ path: '/calibration' })">
      <Tesela tono="violet" tam="s"><AjusteIcon name="calibrar" /></Tesela>
      <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">¿Salta mal? Calíbralo</span>
      <MacroIcon name="siguiente" class="h-5 w-5 shrink-0 text-slate-400" />
    </button>
  </section>
</template>

<script setup>
/**
 * «Saltar repetidas»: tres modos (los de la notificación persistente) y una
 * escala que enseña qué se saltaría según hace cuánto se oyó cada canción.
 *
 * Mover la escala pasa a «A mi medida» con ese plazo. El interruptor no guarda
 * nada aparte: apagado es Casual y encendido recupera el plazo propio.
 */
import { computed, onMounted } from 'vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FeatureIcon from '@/components/FeatureIcon.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import Cabecera from '@/components/visual/Cabecera.vue'
import Disco from '@/components/visual/Disco.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useDuplicateStats } from '@/composables/useDuplicateStats'
import { useFeatures } from '@/composables/useFeatures'
import { PALETA } from '@/lib/colores'

const MODOS = [
  { id: 'discovery', nombre: 'Descubrir', detalle: '1 año sin repetir', icono: 'brujula', tono: 'violet' },
  { id: 'casual', nombre: 'Casual', detalle: 'No salta nada', icono: 'casual', tono: 'sky' },
  { id: 'custom', nombre: 'A mi medida', detalle: 'Tú decides', icono: 'ajustes', tono: 'brand' }
]
const INTERVALOS = [
  { valor: '1w', nombre: '1 semana', dias: 7 },
  { valor: '2w', nombre: '2 semanas', dias: 14 },
  { valor: '1m', nombre: '1 mes', dias: 30 },
  { valor: '3m', nombre: '3 meses', dias: 90 },
  { valor: '6m', nombre: '6 meses', dias: 180 }
]
const MUESTRAS = [[3, '3 días'], [10, '10 días'], [25, '25 días'], [45, '45 días'], [120, '4 meses'], [210, '7 meses']]
  .map(([dias, texto], i) => ({ dias, texto, color: PALETA[i % PALETA.length] }))

const { state: features, setListeningMode } = useFeatures()
const { refresh, rango, hasData } = useDuplicateStats()
onMounted(refresh)

const saltando = computed(() => features.listeningMode !== 'casual')
const posicion = computed(() => Math.max(0, INTERVALOS.findIndex(o => o.valor === features.skipDuplicatesInterval)))
const limiteDias = computed(() => {
  if (features.listeningMode === 'discovery') return 365
  return features.listeningMode === 'casual' ? 0 : INTERVALOS[posicion.value].dias
})
const frase = computed(() => {
  if (features.listeningMode === 'discovery') return 'Se saltan las de menos de 1 año'
  return saltando.value ? `Se saltan las de menos de ${INTERVALOS[posicion.value].nombre}` : 'Suenan todas'
})
const pista = computed(() => {
  const n = posicion.value / (INTERVALOS.length - 1) * 100
  return saltando.value ? { background: `linear-gradient(90deg, #1ed760 ${n}%, rgba(255,255,255,0.16) ${n}%)` } : {}
})
const resumen = computed(() => {
  if (!saltando.value) return 'Apagado'
  if (!hasData.value) return 'Encendido'
  const hoy = new Date()
  const { skipped } = rango(hoy.setHours(0, 0, 0, 0), hoy.getTime() + 86_400_000)
  return `Hoy ha saltado ${skipped}`
})

function elegirModo (id) {
  setListeningMode(id)
  // En «A mi medida» el salto siempre está activo: para no saltar nada está Casual.
  if (id === 'custom') features.skipDuplicates = true
}

function elegirIntervalo (valor) {
  elegirModo('custom')
  features.skipDuplicatesInterval = valor
}

const alternar = encender => elegirModo(encender ? 'custom' : 'casual')
</script>
