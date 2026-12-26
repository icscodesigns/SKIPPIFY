<template>
  <section ref="panel" class="sk-card scroll-mt-20" data-cuenta-api>
    <!-- Cabecera. Vinculada: foto, nombre e icono de desvincular (botón hermano
         del que despliega: uno dentro del otro no es HTML válido). -->
    <div class="flex items-center gap-2 p-4 max-[359px]:p-3">
      <component
        :is="siempreAbierto ? 'div' : 'button'" :type="siempreAbierto ? undefined : 'button'"
        class="flex min-w-0 flex-1 items-center gap-3.5 text-left" :aria-expanded="siempreAbierto ? undefined : abierto" :aria-controls="siempreAbierto ? undefined : 'cuenta-api-cuerpo'"
        @click="abierto = !abierto"
      >
        <span class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full" :class="conectada ? 'bg-brand-400 text-tinta' : 'bg-white/[0.1] text-white'">
          <img v-if="conectada && fotoPerfil" :src="fotoPerfil" alt="" class="h-full w-full object-cover">
          <AjusteIcon v-else :name="conectada ? 'cuenta' : 'desconexion'" class="h-7 w-7" data-cuenta-icono />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-[17px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]" data-cuenta-titulo>{{ titulo }}</span>
          <span v-if="subtitulo" class="mt-0.5 block text-sm font-semibold leading-snug text-slate-400 [overflow-wrap:anywhere]">{{ subtitulo }}</span>
        </span>
        <GrupoIcono v-if="!siempreAbierto" name="chevron" class="h-6 w-6 shrink-0 text-slate-400 transition-transform duration-200" :class="abierto ? '-rotate-90' : 'rotate-90'" />
      </component>
      <button v-if="conectada" type="button" class="sk-redondo" :class="confirmando ? '!bg-rose-500/[0.25] !text-rose-100' : ''" aria-label="Desvincular la cuenta de Spotify" title="Desvincular" data-cuenta-desvincular @click="confirmando = !confirmando"><MacroIcon name="desconectar" class="h-5 w-5" /></button>
    </div>

    <!-- Confirmación mínima antes de desvincular. -->
    <div v-if="conectada && confirmando" class="mx-4 mb-4 flex flex-col gap-3 rounded-3xl bg-rose-500/[0.14] p-4">
      <p class="text-sm font-semibold leading-snug text-rose-100">¿Desvincular tu cuenta de Spotify? Se dejarán de registrar las escuchas de otros dispositivos.</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm flex-1" @click="confirmando = false">Cancelar</button>
        <button type="button" class="sk-btn sk-btn-sm flex-1 bg-rose-400 text-tinta hover:bg-rose-300" data-cuenta-confirmar @click="desconectar">Desvincular</button>
      </div>
    </div>

    <div id="cuenta-api-cuerpo" class="grid transition-[grid-template-rows] duration-300 ease-out" :class="abierto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'" :inert="!abierto">
      <div class="min-h-0 overflow-hidden">
        <div class="flex flex-col gap-3 px-4 pb-4 max-[359px]:px-3">
          <!-- Sin vincular: lo que se desbloquea y el tutorial que acompaña a hacerlo. -->
          <template v-if="!conectada">
            <ul class="flex flex-wrap gap-1.5 py-1" aria-label="Qué se desbloquea">
              <li v-for="d in DESBLOQUEA" :key="d.texto" class="flex flex-[1_1_3.5em] flex-col items-center gap-2 text-center"><Tesela :tono="d.tono" class="max-[359px]:!h-11 max-[359px]:!w-11"><MacroIcon :name="d.icono" /></Tesela><span class="text-[13px] font-bold leading-tight text-white max-[359px]:text-xs">{{ d.texto }}</span></li>
            </ul>
            <button type="button" class="sk-btn sk-btn-primary w-full" data-cuenta-tutorial @click="tutorial.abrir()">{{ tutorial.state.paso ? `Seguir en el paso ${tutorial.state.paso + 1}` : 'Vincular paso a paso' }}</button>
            <button type="button" class="sk-btn sk-btn-ghost w-full" data-cuenta-tengo-id @click="tutorial.abrir('pegar')">Ya tengo mi Client ID</button>
            <p class="text-center text-[13px] font-semibold leading-snug text-slate-400">Necesitas Spotify Premium y unos 5 minutos, una sola vez.</p>
            <p v-if="state.error" class="rounded-2xl bg-rose-500/[0.16] px-4 py-3 text-sm font-semibold leading-snug text-rose-200" role="alert">{{ state.error }}</p>
          </template>

          <!-- Vinculada: el conmutador y la invitación a crear macros. -->
          <template v-else>
            <div class="flex items-center gap-3 py-1">
              <AjusteIcon name="antena" class="h-7 w-7 shrink-0 text-brand-400" />
              <div class="min-w-0 flex-1">
                <p class="text-[15px] font-bold leading-tight text-white">Registrar otros dispositivos</p>
                <p class="mt-0.5 text-[13px] leading-snug text-slate-400">{{ estadoTexto }}</p>
              </div>
              <Interruptor :model-value="activo" etiqueta="Registrar mis escuchas desde la API de Spotify" :disabled="!puedeActivar && !activo" @update:model-value="alternar" />
            </div>
            <p v-if="avisoError" class="rounded-2xl bg-amber-400/[0.14] px-4 py-3 text-sm font-semibold leading-snug text-amber-100">{{ avisoError }}</p>
            <button v-if="!ocultarInvitacionMacros" type="button" class="flex min-h-[56px] w-full items-center gap-3 rounded-[20px] bg-white/[0.06] p-3 text-left hover:bg-white/[0.1]" data-cuenta-macros @click="irAMacros">
              <Tesela tono="amber" tam="s"><MacroIcon name="nueva" /></Tesela>
              <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">Crea una macro</span>
              <GrupoIcono name="chevron" class="h-5 w-5 shrink-0 text-slate-400" />
            </button>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
/**
 * Tu cuenta de Spotify: vincularla, desvincularla y registrar lo que suena en otros dispositivos.
 *
 * Componente autónomo y reutilizable (no depende de la vista que lo aloja).
 * Sin sesión se titula «Vincula tu Spotify» y, desplegado, abre el tutorial que
 * acompaña a hacerlo (TutorialSpotify.vue). Con sesión, plegado muestra foto, nombre,
 * correo y el icono de desvincular; desplegado, el conmutador de la lectura por
 * API y una invitación a crear macros.
 *
 * Al iniciar sesión desde aquí la lectura se activa sola: es para lo que se
 * conecta la cuenta en este panel, y el interruptor sigue a mano.
 */
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useSpotify } from '@/composables/useSpotify'
import AjusteIcon from '@/components/AjusteIcon.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import MacroIcon from '@/components/MacroIcon.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useRouter } from 'vue-router'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { useTutorialSpotify } from '@/composables/useTutorialSpotify'

/**
 * `ocultarInvitacionMacros`: quita la tarjeta «Crea macros» (que lleva a
 * /macros) del cuerpo con sesión. Para alojar el panel en la propia pestaña
 * Macros, donde esa invitación no tiene sentido.
 */
const props = defineProps({
  ocultarInvitacionMacros: { type: Boolean, default: false },
  /** Sin plegar: así va en Configuración. */
  siempreAbierto: { type: Boolean, default: false }
})

const spotify = useSpotify()
const { state, connected, disconnect, consumeRedirect, cancelConnecting, loadProfile } = spotify
const tutorial = useTutorialSpotify()

const isNative = !!window.Capacitor?.isNativePlatform?.()
const estado = ref({})
const confirmando = ref(false)
const router = useRouter()
let redirectHandle = null
let refrescoTimer = null
let cargandoPerfil = false

function plugin () {
  return window.Capacitor?.Plugins?.NotifListener || null
}

const activo = computed(() => !!estado.value.enabled)
const conectada = computed(() => connected.value || !!estado.value.connected)
const puedeActivar = computed(() => isNative && conectada.value && estado.value.hasScope !== false)

// Plegado por defecto, con o sin cuenta: la cabecera ya dice qué hay que hacer
// («Vincula tu Spotify») y el panel se despliega al pulsarla.
const desplegado = ref(false)
const abierto = computed({ get: () => props.siempreAbierto || desplegado.value, set: v => { desplegado.value = v } })

const DESBLOQUEA = [
  { icono: 'megusta', tono: 'rose', texto: 'Me gusta' },
  { icono: 'playlist', tono: 'brand', texto: 'Playlists' },
  { icono: 'cola', tono: 'sky', texto: 'Cola' },
  { icono: 'nueva', tono: 'amber', texto: 'Macros' }
]

const fotoPerfil = computed(() => state.profile?.images?.[0]?.url || '')
const titulo = computed(() => conectada.value
  ? (state.profile?.display_name || 'Cuenta vinculada')
  : 'Vincula tu Spotify')
const subtitulo = computed(() => conectada.value
  ? (state.profile?.id || '')
  : 'Me gusta, playlists, cola y macros')

const ERRORES = {
  'no-session': 'La sesión de Spotify ya no es válida: vuelve a iniciar sesión.',
  'missing-scope': 'Tu sesión no incluye el permiso para leer el historial. Desconecta e inicia sesión de nuevo.',
  forbidden: 'Spotify rechaza la consulta. Si tu aplicación está en modo desarrollo, tu cuenta debe estar en su lista de usuarios.',
  'rate-limit': 'Spotify ha pedido esperar un poco; se reintenta solo.',
  network: 'No se pudo consultar a Spotify; se reintenta solo.',
  error: 'La última consulta falló; se reintenta sola.'
}
const avisoError = computed(() => {
  if (!activo.value) return ''
  const e = estado.value.lastError
  return e && ERRORES[e] ? ERRORES[e] : ''
})
const estadoTexto = computed(() => {
  if (!isNative) return 'Sólo disponible en la app instalada.'
  if (estado.value.hasScope === false) return 'Falta un permiso: vuelve a iniciar sesión.'
  return 'Lo que oyes en el ordenador, la tele o un altavoz'
})

async function refrescar () {
  const NL = plugin()
  if (!NL?.getApiListening) return
  try {
    estado.value = (await NL.getApiListening()) || {}
  } catch { /* ignored */ }
}

/** Relee el estado a los 2,5 s; un solo temporizador, que se limpia al desmontar. */
function refrescarLuego () {
  clearTimeout(refrescoTimer)
  refrescoTimer = setTimeout(refrescar, 2500)
}

/** Carga el perfil si falta (p. ej. falló sin red): se reintenta al desplegar o volver a primer plano. */
async function asegurarPerfil () {
  if (cargandoPerfil || !connected.value || state.profile) return
  cargandoPerfil = true
  try { await loadProfile() } catch { /* se reintentará */ } finally { cargandoPerfil = false }
}

async function alternar () {
  const NL = plugin()
  if (!NL?.setApiListening) return
  try {
    estado.value = (await NL.setApiListening({ enabled: !activo.value })) || {}
    refrescarLuego()
  } catch { /* ignored */ }
}

function irAMacros () {
  router?.push('/macros')
}

async function desconectar () {
  confirmando.value = false
  const NL = plugin()
  try {
    if (activo.value) await NL?.setApiListening?.({ enabled: false })
  } catch { /* ignored */ }
  await disconnect()
  await refrescar()
}

/** Vuelta de Spotify: se guarda la sesión, se carga el perfil y se activa la lectura. */
async function alVolver (url) {
  const ok = await consumeRedirect(url)
  if (ok) {
    try { if (!state.profile) await loadProfile() } catch { /* se verá sin nombre */ }
    const NL = plugin()
    try {
      if (NL?.setApiListening) estado.value = (await NL.setApiListening({ enabled: true })) || {}
    } catch { /* ignored */ }
    abierto.value = false
    tutorial.alVincular()
    refrescarLuego()
  }
  await refrescar()
  return ok
}

/** Red de seguridad: la redirección puede haberse quedado esperando en el nativo. */
async function mirarRedireccionPendiente () {
  const NL = plugin()
  if (!NL?.consumeAuthRedirect) return false
  const pendiente = await NL.consumeAuthRedirect().catch(() => null)
  if (!pendiente?.url) return false
  return alVolver(pendiente.url)
}

async function alCambiarVisibilidad () {
  if (document.visibilityState !== 'visible') return
  const tratada = await mirarRedireccionPendiente()
  if (!tratada && !connected.value) cancelConnecting()
  refrescar()
  asegurarPerfil()
}

onMounted(async () => {
  const NL = plugin()
  if (isNative && NL?.addListener) {
    redirectHandle = await NL.addListener('spotifyAuthRedirect', payload => alVolver(payload?.url))
  }
  if (isNative) await mirarRedireccionPendiente()
  else if (/[?&](code|error)=/.test(window.location.search || '')) {
    await alVolver(window.location.href)
    // Limpiar la barra evita reprocesar el mismo `code` al recargar.
    window.history.replaceState({}, '', window.location.pathname + window.location.hash)
  }
  document.addEventListener('visibilitychange', alCambiarVisibilidad)
  // El servicio pudo refrescar el token con la app cerrada: el bueno es el suyo.
  try { await spotify.adoptarSesionNativa?.() } catch { /* ignored */ }
  await refrescar()
  if (connected.value) {
    abierto.value = false
    await asegurarPerfil()
  }
})

// Algo bloqueado ha pedido la cuenta (también desde otra pestaña, antes de montarse
// este panel): se despliega y se lleva a la vista.
const panel = ref(null)
const { peticionCuenta } = useAccionesSpotify()
async function atenderPeticion () {
  if (!peticionCuenta.value) return
  peticionCuenta.value = 0
  if (!conectada.value) abierto.value = true
  await nextTick()
  panel.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
watch(peticionCuenta, atenderPeticion)
onMounted(atenderPeticion)

watch(abierto, v => { if (v) asegurarPerfil() })

onUnmounted(() => {
  document.removeEventListener('visibilitychange', alCambiarVisibilidad)
  clearTimeout(refrescoTimer)
  try { redirectHandle?.remove?.() } catch { /* ignored */ }
})
</script>
