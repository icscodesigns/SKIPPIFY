<template>
  <div class="space-y-3" data-importar-historial>
    <ol v-if="pasos" class="space-y-2.5">
      <li v-for="(p, i) in PASOS" :key="p.titulo" class="flex min-w-0 items-start gap-3">
        <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-400/[0.18] text-[11px] font-extrabold text-brand-200">{{ i + 1 }}</span>
        <span class="min-w-0 flex-1">
          <span class="block text-xs font-bold text-slate-100">{{ p.titulo }}</span>
          <span class="mt-0.5 block text-[11px] leading-relaxed text-slate-400">{{ p.detalle }}</span>
        </span>
      </li>
    </ol>

    <p v-if="resumen" class="sk-well px-3 py-2.5 text-[11px] leading-relaxed text-slate-300" data-importado>
      {{ resumen.escuchas.toLocaleString('es-ES') }} escuchas importadas, del {{ fecha(resumen.desde) }} al {{ fecha(resumen.hasta) }}.
    </p>

    <div class="flex flex-wrap gap-2">
      <button type="button" class="sk-btn sk-btn-primary sk-btn-sm" :disabled="!!importando" @click="entrada?.click()">
        <StatIcon name="descargar" class="h-4 w-4" />{{ importando ? 'Leyendo…' : (resumen ? 'Añadir otro archivo' : 'Importar historial') }}
      </button>
      <button v-if="pasos" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="abrirEnlace(URL_PRIVACIDAD_SPOTIFY)">Pedirlo a Spotify</button>
      <button v-if="resumen" type="button" class="sk-btn sk-btn-danger sk-btn-sm" :disabled="!!importando" @click="quitar">
        {{ confirmando ? '¿Seguro? Pulsa otra vez' : 'Borrar lo importado' }}
      </button>
    </div>
    <input ref="entrada" type="file" multiple accept=".zip,.json,application/zip,application/json" class="hidden" aria-hidden="true" tabindex="-1" @change="elegidos">

    <div v-if="importando" role="progressbar" aria-label="Leyendo el historial" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="avance" class="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
      <div class="h-full rounded-full bg-brand-400 transition-[width] duration-200" :style="{ width: `${avance}%` }" />
    </div>
    <p v-if="errorImportar" role="alert" class="text-[11px] leading-relaxed text-rose-200">{{ errorImportar }}</p>
    <p class="text-[11px] leading-relaxed text-slate-500">Se lee en tu móvil y no se sube a ningún sitio. Sólo se guardan la canción, la hora y cuánto sonó.</p>
  </div>
</template>

<script setup>
/** Importar el historial que Spotify manda a petición: pasos, archivo, avance y borrado. */
import { computed, onBeforeUnmount, ref } from 'vue'
import StatIcon from '@/components/StatIcon.vue'
import { useHistorial } from '@/composables/useHistorial'
import { useAviso } from '@/composables/useAviso'
import { abrirEnlace } from '@/lib/enlaces'

defineProps({
  /** Enseña cómo conseguir el archivo. */
  pasos: { type: Boolean, default: true }
})

const URL_PRIVACIDAD_SPOTIFY = 'https://www.spotify.com/account/privacy/'
const PASOS = [
  { titulo: 'Pide tu historial ampliado', detalle: 'En la página de privacidad de Spotify, marca «Historial de streaming ampliado» y confirma en el correo que te llega.' },
  { titulo: 'Espera su segundo correo', detalle: 'Trae un ZIP. Spotify puede tardar hasta 30 días en prepararlo.' },
  { titulo: 'Elige el archivo aquí', detalle: 'El ZIP tal cual, sin descomprimir.' }
]

const { importando, errorImportar, resumen, importar, borrar } = useHistorial()
const { avisar } = useAviso()
const entrada = ref(null)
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
