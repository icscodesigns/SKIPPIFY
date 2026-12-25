<template>
  <Teleport to="body">
    <div v-if="visible" ref="raiz" class="fixed inset-0 z-[60] outline-none" role="dialog" aria-modal="true" :aria-label="titulo" tabindex="-1">
      <Transition name="velo" appear>
        <div v-if="abierta" class="absolute inset-0 bg-black/60" @click="cerrar" />
      </Transition>
      <Transition name="hoja" appear @after-leave="visible = false">
        <div
          v-if="abierta"
          class="hoja absolute inset-x-0 bottom-0 mx-auto flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[1.75rem] bg-ink-700 shadow-lift"
          :style="fondo ? { background: `linear-gradient(180deg, ${fondo} 0, ${fondo} 7rem, #191a1e 7rem)` } : undefined"
        >
          <div class="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-3">
            <span class="mx-auto h-1 w-10 rounded-full bg-white/[0.18]" aria-hidden="true" />
          </div>
          <header class="flex shrink-0 items-center justify-between gap-3 px-5 pb-3">
            <h2 class="min-w-0 text-lg font-extrabold leading-tight text-white">{{ titulo }}</h2>
            <button type="button" class="sk-redondo" aria-label="Cerrar" @click="cerrar">
              <GrupoIcono name="plus" class="h-5 w-5 rotate-45" />
            </button>
          </header>
          <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <slot />
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<script setup>
/**
 * Hoja inferior: un panel que sube desde el borde de abajo de la pantalla.
 * Se monta en <body> para quedar por encima de la barra de pestañas, y se
 * desmonta cuando termina la animación de salida.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import GrupoIcono from './GrupoIcono.js'

const props = defineProps({
  abierta: { type: Boolean, default: false },
  titulo: { type: String, default: '' },
  /** Color de la cabecera, para que enlace con el principio del contenido. */
  fondo: { type: String, default: '' }
})
const emit = defineEmits(['cerrar'])

const visible = ref(props.abierta)
function bloquearScroll (v) {
  if (typeof document !== 'undefined' && document.body) document.body.style.overflow = v ? 'hidden' : ''
}
// El foco entra en la hoja al abrirse, no sale de ella mientras está abierta y
// vuelve a donde estaba al cerrarse.
const raiz = ref(null)
let anterior = null
async function tomarFoco () {
  if (typeof document === 'undefined') return
  anterior = document.activeElement
  await nextTick()
  if (props.abierta && !raiz.value?.contains(document.activeElement)) raiz.value?.focus()
}
function devolverFoco () {
  if (anterior?.isConnected) anterior.focus({ preventScroll: true })
  anterior = null
}

watch(() => props.abierta, (v) => {
  if (v) { visible.value = true; void tomarFoco() } else devolverFoco()
  bloquearScroll(v)
})

function cerrar () { emit('cerrar') }
function tecla (e) {
  if (!props.abierta) return
  if (e.key === 'Escape') return cerrar()
  if (e.key !== 'Tab' || !raiz.value) return
  const puntos = [...raiz.value.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(el => !el.disabled && !el.closest('[inert]') && el.getClientRects().length)
  if (!puntos.length) return e.preventDefault()
  const primero = puntos[0]
  const ultimo = puntos[puntos.length - 1]
  const fuera = !puntos.includes(document.activeElement)
  if (e.shiftKey && (fuera || document.activeElement === primero)) { e.preventDefault(); ultimo.focus() } else if (!e.shiftKey && (document.activeElement === ultimo || !raiz.value.contains(document.activeElement))) { e.preventDefault(); primero.focus() }
}
onMounted(() => {
  document.addEventListener('keydown', tecla)
  if (props.abierta) void tomarFoco()
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', tecla)
  if (props.abierta) devolverFoco()
  bloquearScroll(false)
})
</script>

<style scoped>
.velo-enter-active, .velo-leave-active { transition: opacity 0.28s ease; }
.velo-enter-from, .velo-leave-to { opacity: 0; }
.hoja-enter-active { transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
.hoja-leave-active { transition: transform 0.28s cubic-bezier(0.4, 0, 1, 1); }
.hoja-enter-from, .hoja-leave-to { transform: translateY(100%); }
@media (prefers-reduced-motion: reduce) {
  .velo-enter-active, .velo-leave-active, .hoja-enter-active, .hoja-leave-active { transition: none !important; }
}
</style>
