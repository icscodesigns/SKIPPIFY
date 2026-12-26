<template>
  <li
    class="ficha overflow-hidden rounded-3xl"
    :class="ficha.yo ? 'bg-brand-400/[0.12]' : 'bg-white/[0.06]'"
    :style="{ '--retardo': `${indice * 70}ms` }"
    :data-miembro="ficha.id"
  >
    <!-- Tocar la cabecera abre las cifras. El parecido contigo va aparte: abre el cara a cara. -->
    <div class="flex items-center gap-1.5 p-3">
      <button
        type="button" class="flex min-w-0 flex-1 items-center gap-3 text-left" :class="expandible ? '' : 'cursor-default'"
        :aria-expanded="expandible ? abierta : undefined" :aria-controls="expandible ? `ficha-${ficha.id}` : undefined" :disabled="!expandible" @click="abierta = !abierta"
      >
        <!-- El anillo es su tiempo respecto al que más ha escuchado. -->
        <span class="relative h-14 w-14 shrink-0" :class="sinDatos ? 'saturate-[0.35]' : ''">
          <svg viewBox="0 0 56 56" class="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="28" cy="28" r="25.5" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="5" />
            <circle cx="28" cy="28" r="25.5" fill="none" :stroke="colorPersona(ficha.nombre)" stroke-width="5" stroke-linecap="round" class="anillo" :stroke-dasharray="CIRCUNFERENCIA" :stroke-dashoffset="CIRCUNFERENCIA * (1 - (visible ? progreso : 0))" />
          </svg>
          <Avatar :nombre="ficha.nombre" class="absolute inset-2 text-lg" />
          <span class="absolute -bottom-1 -left-1 flex rounded-full ring-[3px] ring-ink-600"><Medalla tamano="sm" :posicion="posicion" :sin-datos="sinDatos" /></span>
        </span>
        <span class="min-w-0 flex-1">
          <span class="sk-clamp-2 text-base font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ ficha.nombre }}<span v-if="ficha.yo" class="text-brand-300"> (tú)</span></span>
          <span v-if="!sinDatos" class="mt-0.5 block text-sm font-bold leading-snug text-slate-300">{{ formatearHoras(ficha.minutos) }}</span>
          <span class="block text-[13px] font-semibold leading-snug text-slate-400">{{ sinDatos ? sinDatosTexto : `${ficha.canciones} canciones` }}<template v-if="ficha.admin"> · admin</template></span>
        </span>
      </button>
      <button v-if="comun !== null && comun !== undefined" type="button" class="shrink-0 rounded-full" :aria-label="`${comun} % en común: comparar`" title="La parte de su escucha que coincide con la tuya, artista a artista" data-comun @click="$emit('comparar', ficha.id)">
        <Aro class="w-14" :valor="comun" :grosor="9"><span class="text-[13px] font-black leading-none text-white tabular-nums">{{ comun }} %</span><span class="sr-only">{{ comun }} % en común</span></Aro>
      </button>
      <GrupoIcono v-if="expandible" name="chevron" class="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 max-[359px]:hidden" :class="abierta ? '-rotate-90' : 'rotate-90'" />
    </div>

    <div v-if="expandible" :id="`ficha-${ficha.id}`" class="desplegable grid" :class="abierta ? 'abierta' : ''" :inert="!abierta">
      <div class="min-h-0 overflow-hidden">
        <div class="flex flex-col gap-3 px-3 pb-3">
          <ul v-if="!sinDatos && (ficha.artista || ficha.tema)" class="flex flex-col gap-3 rounded-[20px] bg-white/[0.06] p-3">
            <li v-for="x in tops" :key="x.rotulo" class="flex min-w-0 items-center gap-3">
              <Disco :artista="x.disco" class="h-12 w-12" />
              <span class="min-w-0 flex-1"><span class="block text-[13px] font-semibold text-slate-400">{{ x.rotulo }}</span><span class="block truncate text-[15px] font-bold text-white" :title="x.texto">{{ x.texto }}</span></span>
              <span v-if="x.veces > 1" class="veces shrink-0 text-[15px] font-black text-white tabular-nums">×{{ x.veces }}</span>
            </li>
          </ul>

          <ul v-if="!sinDatos && cifras.length" class="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <li v-for="(c, i) in cifras" :key="c.clave" class="cifra min-w-0 rounded-[18px] bg-white/[0.06] p-3" :style="{ '--orden': i }" :data-cifra="c.clave">
              <GrupoIcono :name="c.icono" class="h-6 w-6" :style="{ color: colorPersona(ficha.nombre) }" />
              <span class="mt-2 block text-[17px] font-black leading-tight text-white [overflow-wrap:anywhere]">{{ c.valor }}</span>
              <span class="mt-0.5 block text-[13px] font-semibold leading-tight text-slate-300">{{ c.etiqueta }}</span>
              <span v-if="c.progreso !== undefined" class="mt-2 block h-2 overflow-hidden rounded-full bg-white/[0.1]"><span class="barra block h-full rounded-full" :style="{ width: `${Math.round((abierta && visible ? c.progreso : 0) * 100)}%`, background: colorPersona(ficha.nombre) }" /></span>
              <span v-if="c.detalle" class="mt-1 block text-xs font-medium leading-tight text-slate-400">{{ c.detalle }}</span>
            </li>
          </ul>

          <p v-if="ficha.desde" class="text-[13px] text-slate-400">Miembro desde {{ ficha.desde }}</p>

          <!-- Registro de funcionalidad de este miembro. -->
          <button
            v-if="descargar" type="button" class="flex min-h-[44px] items-center gap-3 text-left" :aria-expanded="registroAbierto" :aria-controls="`registro-${ficha.id}`"
            :aria-label="`Registro de funcionalidad de ${ficha.nombre}`" data-info-registro @click="registroAbierto = !registroAbierto"
          >
            <GrupoIcono name="info" class="h-6 w-6 shrink-0 text-slate-400" /><span class="min-w-0 flex-1 text-sm font-bold text-white">Registro del motor</span>
            <GrupoIcono name="chevron" class="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200" :class="registroAbierto ? '-rotate-90' : 'rotate-90'" />
          </button>
          <RegistroMiembro v-if="descargar" v-show="registroAbierto" :id="`registro-${ficha.id}`" :registro="registro" :descargar="descargar" />

          <!-- Sólo el administrador, nunca sobre sí mismo, y sólo con la ficha abierta. -->
          <button v-if="puedeExpulsar" type="button" class="sk-btn sk-btn-danger sk-btn-sm self-start" :data-expulsar="ficha.id" @click="pedirExpulsion">
            <GrupoIcono name="userX" class="h-5 w-5" />{{ confirmandoExpulsion ? '¿Seguro? Pulsa otra vez' : 'Expulsar' }}
          </button>
        </div>
      </div>
    </div>
  </li>
</template>

<script setup>
/**
 * Ficha de un miembro del grupo.
 *
 * Plegada enseña su puesto, su tiempo (en el anillo, respecto al que más ha
 * escuchado) y cuánto coincide contigo; al tocarla se abren lo que más escucha,
 * sus cifras y el registro del motor. Las animaciones (anillo, barras, despliegue, brillo
 * del primer puesto) se apagan con «reducir movimiento».
 */
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import GrupoIcono from './GrupoIcono.js'
import Medalla from './Medalla.vue'
import RegistroMiembro from './RegistroMiembro.vue'
import Aro from '@/components/visual/Aro.vue'
import Avatar from '@/components/visual/Avatar.vue'
import Disco from '@/components/visual/Disco.vue'
import { colorDe } from '@/lib/colores'
import { formatearHoras } from '@/lib/gruposResumen'
import { cifrasDe } from '@/lib/gruposExtras'

const CIRCUNFERENCIA = 2 * Math.PI * 25.5

const colorPersona = inject('colorPersona', colorDe)

const props = defineProps({
  ficha: { type: Object, required: true },
  posicion: { type: Number, default: 0 },
  /** Su tiempo respecto al que más ha escuchado, de 0 a 1. */
  progreso: { type: Number, default: 0 },
  indice: { type: Number, default: 0 },
  abiertaAlInicio: { type: Boolean, default: false },
  /** El usuario es administrador y esta ficha es de otra persona. */
  puedeExpulsar: { type: Boolean, default: false },
  /** % de escucha común contigo en el periodo elegido; null en tu propia ficha. */
  comun: { type: Number, default: null },
  /** Texto cuando no hay escuchas en el periodo («Sin escuchas esta semana»). */
  sinDatosTexto: { type: String, default: 'Sin escuchas' },
  /** Registro de funcionalidad de este miembro: { id, nombre, version, subidoEn, filas } o null. */
  registro: { type: Object, default: null },
  /** async (id) => ruta del JSON. Sin ella no hay icono de información. */
  descargar: { type: Function, default: null }
})
const emit = defineEmits(['expulsar', 'comparar'])

/** Expulsar cambia la llave del grupo: se pide una segunda pulsación. */
const confirmandoExpulsion = ref(false)
let confirmTimer = null
function pedirExpulsion () {
  if (!confirmandoExpulsion.value) {
    confirmandoExpulsion.value = true
    clearTimeout(confirmTimer)
    confirmTimer = setTimeout(() => { confirmandoExpulsion.value = false }, 4000)
    return
  }
  confirmandoExpulsion.value = false
  clearTimeout(confirmTimer)
  emit('expulsar', props.ficha.id)
}
onBeforeUnmount(() => clearTimeout(confirmTimer))

const sinDatos = computed(() => !(Number(props.ficha.minutos) > 0))
/** Con datos se despliegan las cifras; sin ellos, el registro y expulsar. */
const expandible = computed(() => !sinDatos.value || props.puedeExpulsar || !!props.descargar)
const abierta = ref(props.abiertaAlInicio && expandible.value)
const registroAbierto = ref(false)
const tops = computed(() => [
  { rotulo: 'Su artista', texto: props.ficha.artista, disco: props.ficha.artista, veces: props.ficha.artistaVeces },
  { rotulo: 'Su canción', texto: props.ficha.tema, disco: props.ficha.tema, veces: props.ficha.temaVeces }
].filter(x => x.texto))
const cifras = computed(() => cifrasDe(props.ficha.datos))

// El anillo y las barras parten de cero y crecen al montarse la ficha. En el
// render del servidor (pruebas) quedan a cero; el valor está en el texto.
const visible = ref(false)
onMounted(() => {
  requestAnimationFrame(() => { visible.value = true })
})

</script>

<style scoped>
.ficha {
  animation: entrada 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--retardo, 0ms);
}

@keyframes entrada {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.anillo {
  transition: stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--retardo, 0ms) + 120ms);
}

/* Despliegue por grid-template-rows: anima la altura real sin medirla. */
.desplegable {
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.desplegable.abierta { grid-template-rows: 1fr; }

.cifra {
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.25s ease, transform 0.25s ease;
  transition-delay: calc(var(--orden, 0) * 40ms);
}
.abierta .cifra { opacity: 1; transform: none; }

.barra {
  transition: width 0.8s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--orden, 0) * 40ms + 120ms);
}

@media (prefers-reduced-motion: reduce) {
  .ficha { animation: none !important; }
  .anillo, .desplegable, .cifra, .barra { transition: none !important; }
}
</style>
