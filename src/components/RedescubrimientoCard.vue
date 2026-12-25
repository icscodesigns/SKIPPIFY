<template>
  <section v-if="hoy" class="sk-card flex flex-col gap-4 p-5" data-redescubrimiento>
    <header class="flex items-center justify-between gap-3">
      <h2 class="sk-title min-w-0">¿Te acuerdas de esta?</h2>
      <BotonCorazon class="bg-white/[0.10]" :track="hoy.titulo" :artist="hoy.artista" />
    </header>

    <div class="flex min-w-0 flex-wrap items-center gap-4">
      <!-- El disco asoma de su funda; en la funda, cuándo fue tu número 1. -->
      <div class="relative h-[124px] w-[164px] shrink-0" aria-hidden="true">
        <Disco :artista="hoy.artista" class="absolute left-[54px] top-[7px] h-[110px] w-[110px]" />
        <div class="absolute left-0 top-0 flex h-[124px] w-[116px] items-end rounded-[14px] p-3 text-[13px] font-extrabold leading-tight text-white" :style="{ background: oscurecer(colorDe(hoy.artista), 0.5) }">
          {{ hoy.numeroUno ? `Tu nº 1 de ${hoy.numeroUno}` : `${hoy.n} escuchas` }}
        </div>
      </div>
      <div class="min-w-0 flex-1 basis-[110px]">
        <p class="sk-clamp-2 text-xl font-black leading-tight tracking-[-0.02em] text-white" :title="hoy.titulo">{{ hoy.titulo }}</p>
        <p class="mt-1 truncate text-sm font-semibold text-slate-400">{{ hoy.artista }}</p>
        <p class="mt-1.5 text-sm font-extrabold leading-snug text-amber-400">{{ textoOlvido(hoy.ultima) }}</p>
        <p v-if="hoy.numeroUno" class="mt-1 text-[13px] text-slate-400">{{ hoy.n }} escuchas</p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <BotonSpotify class="!min-h-[48px] flex-1" id="redescubrir" principal etiqueta="Poner en cola" @accion="encolar(tema(hoy), 'redescubrir')">
        <template #icono><MacroIcon name="cola" class="h-5 w-5 shrink-0" /></template>
      </BotonSpotify>
      <button v-if="olvidadas.length > 1" type="button" class="sk-redondo !h-12 !w-12" aria-label="Otra canción" title="Otra canción" data-otra @click="salto += 1">
        <MacroIcon name="actualizar" class="h-6 w-6" />
      </button>
    </div>

    <template v-if="otras.length">
      <h3 class="sk-eyebrow">También olvidadas</h3>
      <ul class="space-y-3">
        <li v-for="c in otras" :key="c.clave">
          <FilaDisco :titulo="c.titulo" :artista="c.artista"><span class="shrink-0 text-[13px] font-bold tabular-nums text-slate-400">{{ c.n }} escuchas</span></FilaDisco>
        </li>
      </ul>
      <BotonSpotify class="w-full" id="olvidadas" etiqueta="Crear playlist «Olvidadas»" @accion="crear">
        <template #icono><MacroIcon name="nueva" class="h-5 w-5 shrink-0" /></template>
      </BotonSpotify>
    </template>
  </section>
</template>

<script setup>
/**
 * Redescubrimiento: cada día, una canción que oías mucho y llevas al menos 60
 * días sin poner. Sin ninguna olvidada la tarjeta no sale.
 */
import { computed, ref } from 'vue'
import MacroIcon from '@/components/MacroIcon.vue'
import Disco from '@/components/visual/Disco.vue'
import FilaDisco from '@/components/visual/FilaDisco.vue'
import BotonCorazon from '@/components/BotonCorazon.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import { useHistorial } from '@/composables/useHistorial'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { colorDe, oscurecer } from '@/lib/colores'
import { indiceDelDia, textoOlvido } from '@/lib/redescubrimiento'

const { olvidadas: calculadas, dia } = useHistorial()
const { encolar, crearPlaylistCon } = useAccionesSpotify()
const olvidadas = computed(() => calculadas.value || [])
/** Cuántas veces se ha pedido otra; al recargar vuelve la del día. */
const salto = ref(0)

const indice = computed(() => (dia.value, indiceDelDia(olvidadas.value.length, Date.now(), salto.value)))
const hoy = computed(() => olvidadas.value[indice.value] || null)
const otras = computed(() => olvidadas.value.filter(c => c !== hoy.value).slice(0, 3))
const tema = c => ({ track: c.titulo, artist: c.artista, uri: c.uri })

function crear () {
  return crearPlaylistCon({
    clave: 'olvidadas',
    nombre: 'Olvidadas',
    descripcion: 'Canciones que oías mucho y llevabas tiempo sin poner. Creada con Skippify.',
    temas: olvidadas.value.slice(0, 30).map(tema)
  }, 'olvidadas')
}
</script>
