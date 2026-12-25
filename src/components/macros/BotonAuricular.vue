<template>
  <section class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-4" data-boton-auricular>
    <div class="flex items-center gap-4">
      <div class="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-full bg-sky-400/[0.22] text-sky-400" aria-hidden="true">
        <FeatureIcon name="auriculares" class="h-12 w-12" />
        <span class="absolute -bottom-0.5 -right-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-tinta"><MacroIcon name="manual" class="h-[22px] w-[22px]" /></span>
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="sk-title">Botón del auricular</h2>
        <p class="mt-1 text-sm font-semibold leading-snug text-slate-400">Mantén pulsado y se ejecuta</p>
      </div>
      <button type="button" class="sk-redondo self-start" :aria-expanded="ayuda" aria-controls="ayuda-boton" aria-label="Más información sobre el botón del auricular" data-info-boton @click="ayuda = !ayuda"><GrupoIcono name="info" class="h-5 w-5" /></button>
    </div>

    <p v-if="ayuda" id="ayuda-boton" class="sk-well p-4 text-sm leading-snug text-slate-300">
      Ejecuta la macro aunque esté pausada. Las pulsaciones cortas (pausa, siguiente) siguen yendo a Spotify.
      Si tus auriculares usan la pulsación larga para su propia app (algunos Galaxy Buds o Pixel Buds), cámbiala allí a «asistente de voz».
      Mientras haya una macro vinculada, otra app del móvil también podría lanzarla con unos auriculares conectados, incluso bloqueado: no vincules una que no quieras que se ejecute sola.
    </p>

    <div v-if="elegibles.length" class="grid grid-cols-2 gap-2 min-[640px]:grid-cols-3 min-[1024px]:grid-cols-2" role="radiogroup" aria-label="Macro del botón">
      <button
        v-for="o in opciones" :key="o.id" type="button" role="radio" :aria-checked="o.id === vinculada" :disabled="ocupado" :data-boton-macro="o.id || 'ninguna'"
        class="flex min-h-[64px] min-w-0 items-center gap-2.5 rounded-[20px] border-[3px] bg-white/[0.07] p-2 text-left transition-colors hover:bg-white/[0.11] disabled:opacity-50"
        :class="o.id === vinculada ? 'border-brand-400' : 'border-transparent'" @click="vincular(o.id)"
      >
        <Tesela :tono="o.tono" tam="s" class="max-[359px]:hidden"><Icono :name="o.icono" /></Tesela>
        <span class="min-w-0 flex-1">
          <span class="line-clamp-2 text-[13px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{{ o.nombre }}</span>
          <span v-if="o.pausada" class="text-xs font-semibold text-slate-400">Pausada</span>
        </span>
      </button>
    </div>
    <p v-else class="rounded-2xl bg-amber-400/[0.12] px-4 py-3 text-sm font-semibold leading-snug text-amber-200">Ninguna de tus macros puede ir en el botón. {{ Object.values(boton.noElegibles)[0] || '' }}</p>

    <template v-if="vinculada">
      <div class="flex min-h-[44px] items-center gap-3" data-aviso-sonoro>
        <AjusteIcon name="aviso" class="h-7 w-7 shrink-0 text-sky-400" />
        <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">Sonido al ejecutarse</span>
        <Interruptor :model-value="boton.sonido" etiqueta="Sonido al ejecutar la macro del botón" :disabled="ocupado" @update:model-value="alternarSonido" />
      </div>

      <ol class="grid grid-cols-3 gap-2 text-center" aria-label="Cómo se usa">
        <li v-for="(p, i) in PASOS" :key="p.texto" class="flex min-w-0 flex-col items-center gap-2 rounded-[20px] bg-white/[0.06] px-1.5 py-3">
          <Tesela :tono="p.tono" tam="s"><Icono :name="p.icono" /></Tesela>
          <span class="text-xs font-bold leading-tight text-white">{{ i + 1 }}. {{ p.texto }}</span>
        </li>
      </ol>

      <button type="button" class="sk-btn sk-btn-ghost w-full" :disabled="ocupado" @click="probar"><AjusteIcon name="play" class="h-5 w-5" />{{ ocupado ? 'Ejecutando…' : 'Probar ahora' }}</button>
      <p v-if="resultado" class="rounded-2xl px-4 py-3 text-sm font-semibold leading-snug" :class="resultado.error ? 'bg-rose-400/[0.16] text-rose-200' : 'bg-white/[0.08] text-white'" role="status">{{ resultado.message }}</p>
    </template>
  </section>
</template>

<script setup>
/**
 * «Botón del auricular»: qué macro se ejecuta al mantener pulsado el botón de
 * función. Lo atiende el servicio nativo con la app cerrada, así que sólo
 * tiene sentido dentro de la app.
 */
import { computed, ref } from 'vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import FeatureIcon from '@/components/FeatureIcon.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import Icono from '@/components/visual/Icono.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useMacros } from '@/composables/useMacros'
import { piezasDe } from '@/lib/piezasMacro'

const PASOS = [
  { icono: 'macro:manual', tono: 'violet', texto: 'Mantén pulsado el botón' },
  { icono: 'ajuste:tour', tono: 'amber', texto: 'Elige «Skippify · macro» y «Siempre»' },
  { icono: 'ajuste:registro', tono: 'brand', texto: 'Un aviso dice qué ha hecho' }
]

const { macros, nativeState, vincularBoton, fijarSonidoBoton, probarBoton } = useMacros()
const boton = computed(() => nativeState.boton)
const vinculada = computed(() => nativeState.boton.macroId || '')
/** Las que el servicio puede ejecutar desde el botón, aunque estén pausadas. */
const elegibles = computed(() => macros.filter(m => nativeState.boton.elegibles.includes(m.id)))
const opciones = computed(() => [
  { id: '', nombre: 'Lo de siempre', icono: 'feature:auriculares', tono: 'slate' },
  ...elegibles.value.map(m => {
    const { destino } = piezasDe(m)
    return { id: m.id, nombre: m.name, pausada: !m.enabled, icono: destino.icono, tono: destino.tono }
  })
])

const ayuda = ref(false)
const ocupado = ref(false)
const resultado = ref(null)

async function ocupar (tarea) {
  ocupado.value = true
  resultado.value = null
  try { await tarea() } finally { ocupado.value = false }
}
const vincular = id => ocupar(() => vincularBoton(id))
const alternarSonido = si => ocupar(() => fijarSonidoBoton(si))
const probar = () => ocupar(async () => {
  const r = await probarBoton()
  // 0 aplicada · 1 omitida · 2 error (ver MacroRunner.java)
  const error = r.error || (r.status === 2 ? r.message || 'Error en segundo plano.' : '')
  resultado.value = { error: !!error, message: error || r.message || 'Hecho.' }
})
</script>
