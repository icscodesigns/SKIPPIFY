<template>
  <section class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-4" data-funcion="anuncios">
    <Cabecera titulo="Callar anuncios" detalle="Experimental" clase-detalle="text-amber-400" tono="amber">
      <template #icono><FeatureIcon name="anuncios" /></template>
      <Interruptor v-model="features.silenceAds" etiqueta="Callar anuncios" />
    </Cabecera>

    <!-- La onda se aplana en el anuncio y vuelve después. -->
    <div class="flex h-[70px] items-center gap-1 transition-opacity duration-200" :class="features.silenceAds ? '' : 'opacity-40'" aria-hidden="true">
      <span v-for="(h, i) in ANTES" :key="`a${i}`" class="flex-1 rounded-md bg-brand-400" :style="{ height: `${h}px` }" />
      <span class="flex h-full min-w-[104px] flex-[7] items-center justify-center gap-1.5 rounded-2xl bg-amber-400/[0.16] text-[13px] font-extrabold text-amber-400">
        <FeatureIcon name="anuncios" class="h-6 w-6" />Anuncio
      </span>
      <span v-for="(h, i) in DESPUES" :key="`d${i}`" class="flex-1 rounded-md bg-brand-400" :style="{ height: `${h}px` }" />
    </div>
    <p class="text-sm font-semibold leading-snug text-slate-400">Baja el volumen y lo devuelve al acabar. En Premium no hay anuncios que callar.</p>

    <!-- Las palabras se editan también con la función apagada, para dejarlas listas. -->
    <div>
      <h3 class="text-[15px] font-extrabold text-white">Lo reconoce por estas palabras</h3>
      <div class="mt-2.5 flex flex-wrap items-center gap-2">
        <span v-for="kw in features.silenceAdsKeywords" :key="kw" class="sk-chip min-h-[36px] [overflow-wrap:anywhere]" data-palabra>
          <AjusteIcon name="etiqueta" class="h-4 w-4 shrink-0 text-slate-400" />{{ kw }}
          <button v-if="!FIJAS.includes(kw)" type="button" class="-my-1.5 -mr-3 flex h-9 w-9 shrink-0 items-center justify-center text-slate-400 hover:text-rose-300" :aria-label="`Quitar ${kw}`" @click="quitar(kw)">
            <AjusteIcon name="cruz" class="h-4 w-4" />
          </button>
        </span>
        <button v-if="!escribiendo" type="button" class="flex h-11 w-11 items-center justify-center rounded-full bg-brand-400 text-tinta" aria-label="Añadir palabra" data-anadir-palabra @click="abrir">
          <MacroIcon name="mas" class="h-6 w-6" />
        </button>
      </div>
      <form v-if="escribiendo" class="mt-3 flex gap-2" @submit.prevent="anadir">
        <input ref="campo" v-model="nueva" type="text" maxlength="40" aria-label="Palabra nueva" placeholder="Palabra nueva" class="sk-input min-w-0 flex-1" @keydown.esc="escribiendo = false">
        <button class="sk-btn sk-btn-primary shrink-0">Añadir</button>
      </form>
    </div>
  </section>
</template>

<script setup>
/** «Callar anuncios»: baja el volumen mientras dura un anuncio, reconocido por palabras de su título. */
import { nextTick, ref } from 'vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FeatureIcon from '@/components/FeatureIcon.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import Cabecera from '@/components/visual/Cabecera.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import { useFeatures } from '@/composables/useFeatures'

const ANTES = [14, 30, 48, 26, 58, 40, 22]
const DESPUES = [26, 58, 40, 22, 52, 34, 46]
/** Las de serie: no se pueden quitar. */
const FIJAS = ['publicidad', 'anuncio', 'anuncios']

const { state: features } = useFeatures()
const nueva = ref('')
const escribiendo = ref(false)
const campo = ref(null)

async function abrir () {
  escribiendo.value = true
  await nextTick()
  campo.value?.focus()
}

function anadir () {
  const kw = nueva.value.trim().toLowerCase()
  if (!kw) return
  const actuales = Array.isArray(features.silenceAdsKeywords) ? features.silenceAdsKeywords : FIJAS
  if (!actuales.includes(kw)) features.silenceAdsKeywords = [...actuales, kw]
  nueva.value = ''
  escribiendo.value = false
}

const quitar = kw => { features.silenceAdsKeywords = features.silenceAdsKeywords.filter(item => item !== kw) }
</script>
