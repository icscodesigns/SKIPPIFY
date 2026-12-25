<template>
  <div class="flex flex-col gap-4" data-invitacion>
    <div class="flex items-center gap-4 transition-opacity max-[359px]:flex-col max-[359px]:items-start" :class="caducada ? 'opacity-40' : ''">
      <img v-if="qr" :src="qr" alt="QR con el código de invitación" class="h-[104px] w-[104px] shrink-0 rounded-2xl bg-white p-2.5">
      <div class="min-w-0 flex-1">
        <p class="select-all text-[26px] font-black leading-none tracking-[0.02em] text-white tabular-nums max-[374px]:text-[22px]" aria-label="Código de invitación">{{ codigo }}</p>
        <p class="mt-2 text-sm font-bold leading-snug" :class="caducada ? 'text-rose-300' : 'text-brand-300'">{{ caducada ? 'Caducada' : `Vale ${restante} más` }}</p>
        <p class="mt-0.5 text-[13px] font-semibold leading-snug text-slate-400">Para una sola persona</p>
      </div>
    </div>
    <p class="text-sm leading-snug text-slate-400">Mantén la app abierta hasta que entre: tu móvil es quien la deja pasar.</p>
    <div class="grid gap-2" :class="puedeCompartir && !caducada ? 'grid-cols-2' : ''">
      <template v-if="!caducada">
        <button type="button" class="sk-btn sk-btn-ghost px-2" @click="copiar"><GrupoIcono :name="copiado ? 'check' : 'copy'" class="h-5 w-5" />{{ copiado ? 'Copiado' : 'Copiar' }}</button>
        <button v-if="puedeCompartir" type="button" class="sk-btn sk-btn-primary px-2" @click="compartir"><GrupoIcono name="share" class="h-5 w-5" />Compartir</button>
      </template>
      <button type="button" class="sk-btn sk-btn-ghost" :class="puedeCompartir && !caducada ? 'col-span-2' : ''" @click="$emit('nueva')"><GrupoIcono name="refresh" class="h-5 w-5" />Otro código</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import GrupoIcono from './GrupoIcono.js'

const props = defineProps({
  /** Código ya formateado: «K7QM-4TXD». */
  codigo: { type: String, required: true },
  /** Instante de caducidad, en ms. */
  caduca: { type: Number, required: true },
  nombreGrupo: { type: String, default: '' }
})
defineEmits(['nueva'])

const ahora = ref(Date.now())
const qr = ref('')
const copiado = ref(false)
let reloj = null
let copiadoTimer = null

const caducada = computed(() => props.caduca <= ahora.value)
const restante = computed(() => {
  const s = Math.max(0, Math.ceil((props.caduca - ahora.value) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})
const puedeCompartir = computed(() => typeof navigator !== 'undefined' && typeof navigator.share === 'function')

const texto = computed(() => {
  const grupo = props.nombreGrupo ? ` «${props.nombreGrupo}»` : ''
  return `Entra en mi grupo${grupo} de Skippify: abre Grupos, pulsa «+», elige «Unirme» y escribe el código ${props.codigo}. Vale 1 hora.`
})

async function pintarQr () {
  qr.value = ''
  try {
    const { toDataURL } = await import('qrcode')
    qr.value = await toDataURL(props.codigo, { margin: 0, width: 240, errorCorrectionLevel: 'M' })
  } catch { /* sin QR: queda el código */ }
}

async function copiar () {
  try {
    await navigator.clipboard.writeText(props.codigo)
    copiado.value = true
    if (copiadoTimer) clearTimeout(copiadoTimer)
    copiadoTimer = setTimeout(() => { copiado.value = false }, 2000)
  } catch { /* sin portapapeles: el código se puede seleccionar con un toque */ }
}

async function compartir () {
  try { await navigator.share({ title: 'Invitación a Skippify', text: texto.value }) } catch { /* cancelado */ }
}

watch(() => props.codigo, pintarQr)
onMounted(() => {
  pintarQr()
  reloj = setInterval(() => { ahora.value = Date.now() }, 1000)
})
onBeforeUnmount(() => {
  if (reloj) clearInterval(reloj)
  if (copiadoTimer) clearTimeout(copiadoTimer)
})
</script>
