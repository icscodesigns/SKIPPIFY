<template>
  <section v-if="hoy" class="sk-card relative overflow-hidden p-4" data-redescubrimiento>
    <div class="flex min-w-0 items-start gap-3">
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400/[0.22] text-brand-200"><MacroIcon name="reciente" class="h-5 w-5" /></span>
      <div class="min-w-0 flex-1">
        <h2 class="text-[11px] font-semibold leading-snug text-slate-400">¿Te acuerdas de esta?</h2>
        <p class="sk-clamp-2 mt-1 text-lg font-extrabold leading-tight text-white" :title="hoy.titulo">{{ hoy.titulo }}</p>
        <p class="mt-0.5 truncate text-xs font-semibold text-slate-400">{{ hoy.artista }}</p>
        <p class="mt-2 text-xs text-slate-300">{{ textoOlvido(hoy.ultima) }}</p>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <span class="sk-chip">{{ hoy.n }} escuchas</span>
          <span v-if="hoy.numeroUno" class="sk-chip sk-chip-accent">Tu nº 1 de {{ hoy.numeroUno }}</span>
        </div>
      </div>
      <BotonCorazon class="-mr-2 -mt-2" :track="hoy.titulo" :artist="hoy.artista" />
    </div>
    <div class="mt-3 flex flex-wrap gap-2">
      <BotonSpotify id="redescubrir" principal etiqueta="Poner en cola" @accion="encolar(tema(hoy), 'redescubrir')">
        <template #icono><MacroIcon name="cola" class="h-4 w-4 shrink-0" /></template>
      </BotonSpotify>
      <button v-if="olvidadas.length > 1" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" data-otra @click="salto += 1">
        <MacroIcon name="actualizar" class="h-4 w-4" />Otra
      </button>
    </div>

    <template v-if="otras.length">
      <h3 class="mt-4 text-xs font-bold text-slate-200">También olvidadas</h3>
      <ul class="mt-2 space-y-1.5">
        <FilaTema v-for="c in otras" :key="c.clave" :titulo="c.titulo" :artista="c.artista" :dato="`${c.n} escuchas`" />
      </ul>
      <BotonSpotify class="mt-3" id="olvidadas" etiqueta="Crear playlist «Olvidadas»" @accion="crear">
        <template #icono><MacroIcon name="nueva" class="h-4 w-4 shrink-0" /></template>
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
import FilaTema from '@/components/FilaTema.vue'
import BotonCorazon from '@/components/BotonCorazon.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import { useHistorial } from '@/composables/useHistorial'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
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
