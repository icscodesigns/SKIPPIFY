<template>
  <div class="flex flex-col gap-4" data-importar-historial>
    <div v-if="pasos">
      <ol class="flex items-start gap-1">
        <template v-for="(p, i) in PASOS" :key="p.titulo">
          <li v-if="i" class="mt-[18px] shrink-0" aria-hidden="true"><GrupoIcono name="chevron" class="h-5 w-5 text-slate-500" /></li>
          <li class="min-w-0 flex-1">
            <button type="button" class="flex w-full flex-col items-center gap-2 text-center" :aria-expanded="pasoAbierto === i" @click="pasoAbierto = i">
              <Tesela :tono="pasoAbierto === i ? 'brand' : 'slate'" class="!h-14 !w-14 !rounded-[18px]"><Icono :name="p.icono" /></Tesela>
              <span class="text-[13px] font-bold leading-tight" :class="pasoAbierto === i ? 'text-white' : 'text-slate-400'">{{ p.titulo }}</span>
            </button>
          </li>
        </template>
      </ol>
      <p class="mt-3 text-sm leading-snug text-slate-300" aria-live="polite">{{ PASOS[pasoAbierto].detalle }}</p>
    </div>

    <p v-if="resumen" class="rounded-2xl bg-brand-400/[0.14] px-4 py-3 text-sm font-semibold leading-snug text-brand-100" data-importado>
      {{ resumen.escuchas.toLocaleString('es-ES') }} escuchas importadas, del {{ fecha(resumen.desde) }} al {{ fecha(resumen.hasta) }}.
    </p>

    <div class="flex flex-wrap gap-2">
      <button v-if="pasos" type="button" class="sk-btn flex-1 whitespace-nowrap" :class="resumen || pasoAbierto === 2 ? 'sk-btn-ghost' : 'sk-btn-primary'" @click="abrirEnlace(URL_PRIVACIDAD_SPOTIFY)">Pedirlo a Spotify</button>
      <button type="button" class="sk-btn flex-1 whitespace-nowrap" :class="!pasos || resumen || pasoAbierto === 2 ? 'sk-btn-primary' : 'sk-btn-ghost'" :disabled="!!importando" @click="entrada?.click()">
        <StatIcon name="descargar" class="h-5 w-5" />{{ importando ? 'Leyendo…' : (resumen ? 'Añadir otro archivo' : 'Importar historial') }}
      </button>
      <button v-if="resumen" type="button" class="sk-btn sk-btn-danger flex-1 whitespace-nowrap" :disabled="!!importando" @click="quitar">{{ confirmando ? '¿Seguro? Pulsa otra vez' : 'Borrar lo importado' }}</button>
    </div>
    <input ref="entrada" type="file" multiple accept=".zip,.json,application/zip,application/json" class="hidden" aria-hidden="true" tabindex="-1" @change="elegidos">

    <div v-if="importando" role="progressbar" aria-label="Leyendo el historial" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="avance" class="h-3 w-full overflow-hidden rounded-full bg-white/[0.1]">
      <div class="h-full rounded-full bg-brand-400 transition-[width] duration-200" :style="{ width: `${avance}%` }" />
    </div>
    <p v-if="errorImportar" role="alert" class="text-sm font-semibold leading-snug text-rose-200">{{ errorImportar }}</p>
    <p class="text-[13px] leading-snug text-slate-400">Se lee en tu móvil y no se sube a ningún sitio. Sólo se guardan la canción, la hora y cuánto sonó.</p>
  </div>
</template>

<script setup>
/** Importar el historial que Spotify manda a petición: pasos, archivo, avance y borrado. */
import { computed, onBeforeUnmount, ref } from 'vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import StatIcon from '@/components/StatIcon.vue'
import Icono from '@/components/visual/Icono.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useHistorial } from '@/composables/useHistorial'
import { useAviso } from '@/composables/useAviso'
import { abrirEnlace } from '@/lib/enlaces'

defineProps({
  /** Enseña cómo conseguir el archivo. */
  pasos: { type: Boolean, default: true }
})

const URL_PRIVACIDAD_SPOTIFY = 'https://www.spotify.com/account/privacy/'
const PASOS = [
  { icono: 'grupo:share', titulo: 'Pídelo a Spotify', detalle: 'Entra en la página de privacidad de Spotify, marca «Historial de streaming ampliado» y confirma en el correo que te llega.' },
  { icono: 'ajuste:reloj', titulo: 'Espera su correo', detalle: 'Es el segundo, con un ZIP. Spotify puede tardar hasta 30 días en prepararlo.' },
  { icono: 'stat:descargar', titulo: 'Abre el ZIP aquí', detalle: 'Tal cual, sin descomprimir.' }
]

const { importando, errorImportar, resumen, importar, borrar } = useHistorial()
const { avisar } = useAviso()
const entrada = ref(null)
const pasoAbierto = ref(0)
const confirmando = ref(false)
let temporizador = null

const avance = computed(() => importando.value?.total ? Math.round(importando.value.hechos / importando.value.total * 100) : 0)
const fecha = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

async function elegidos (e) {
  const archivos = [...(e.target.files || [])]
  e.target.value = '' // para poder volver a elegir el mismo
  if (archivos.length && await importar(archivos)) avisar('Historial importado.')
}

async function quitar () {
  clearTimeout(temporizador)
  if (!confirmando.value) {
    confirmando.value = true
    temporizador = setTimeout(() => { confirmando.value = false }, 4000)
    return
  }
  confirmando.value = false
  try {
    await borrar()
    avisar('Historial importado borrado.')
  } catch {
    avisar('No se ha podido borrar. Inténtalo otra vez.', { error: true })
  }
}
onBeforeUnmount(() => clearTimeout(temporizador))
</script>
