<template>
  <HojaInferior :abierta="state.abierto" titulo="Vincula tu Spotify" @cerrar="cerrar">
    <div data-tutorial-spotify :data-paso="paso">
      <div class="flex items-center gap-3">
        <div class="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-valuemin="1" :aria-valuemax="PASOS_VINCULAR.length" :aria-valuenow="state.paso + 1" aria-label="Progreso">
          <div class="h-full rounded-full bg-brand-400 transition-[width] duration-300" :style="{ width: `${(state.paso + 1) / PASOS_VINCULAR.length * 100}%` }" />
        </div>
        <span class="shrink-0 text-[11px] font-bold tabular-nums text-slate-400">Paso {{ state.paso + 1 }} de {{ PASOS_VINCULAR.length }}</span>
      </div>

      <EscenaVincular v-if="paso !== 'listo'" :key="paso" class="mt-4" :paso="paso" :uri="redirectUri()" />

      <h3 ref="tituloPaso" class="mt-4 text-lg font-extrabold leading-tight text-white outline-none" tabindex="-1">{{ TEXTOS[paso].titulo }}</h3>
      <p class="mt-1.5 text-sm leading-relaxed text-slate-300">{{ TEXTOS[paso].texto }}</p>

      <!-- 1 · Requisitos -->
      <template v-if="paso === 'requisitos'">
        <ul class="mt-3 space-y-2">
          <OpcionFila as="li" plana compacta color-tesela titulo="Spotify Premium" detalle="Spotify sólo deja crear la conexión a cuentas Premium.">
            <template #icono><MacroIcon name="top" class="h-6 w-6" /></template>
          </OpcionFila>
          <OpcionFila as="li" plana compacta color-tesela tono="sky" titulo="Unos 5 minutos" detalle="Se hace una sola vez. Puedes salir y volver: la guía te espera en el mismo paso.">
            <template #icono><AjusteIcon name="reloj" class="h-6 w-6" /></template>
          </OpcionFila>
        </ul>
        <button type="button" class="mt-3 text-xs font-semibold text-brand-300 underline-offset-2 hover:underline" data-ya-tengo @click="irA('pegar')">Ya tengo mi Client ID</button>
      </template>

      <!-- 2 y 3 · En la web de Spotify -->
      <template v-else-if="paso === 'entrar' || paso === 'crear' || paso === 'copiar'">
        <button type="button" class="sk-btn mt-3 w-full" :class="paso === 'entrar' && !state.hechos.dashboard ? 'sk-btn-primary' : 'sk-btn-ghost'" data-abrir-dashboard @click="abrirDashboard">
          {{ state.hechos.dashboard ? 'Volver a la web de Spotify' : 'Abrir la web de Spotify' }}
        </button>
        <Ayudas :lista="TEXTOS[paso].ayudas" />
      </template>

      <!-- 4 · Formulario: cada dato con su botón de copiar -->
      <template v-else-if="paso === 'formulario'">
        <ol class="mt-3 space-y-2">
          <li v-for="c in campos" :key="c.id" class="rounded-xl bg-black/30 p-3" :data-campo="c.id">
            <div class="flex items-center justify-between gap-2">
              <span class="min-w-0 text-[11px] font-bold text-slate-400">{{ c.campo }}</span>
              <button type="button" class="sk-btn sk-btn-sm shrink-0" :class="state.hechos[c.id] ? 'sk-btn-ghost' : 'sk-btn-primary'" @click="copiar(c)">
                <MacroIcon :name="state.hechos[c.id] ? 'guardar' : 'copiar'" class="h-4 w-4" />{{ state.hechos[c.id] ? 'Copiado' : 'Copiar' }}
              </button>
            </div>
            <code class="mt-1.5 block select-all font-mono text-xs text-brand-300 [overflow-wrap:anywhere]">{{ c.valor }}</code>
            <p v-if="c.nota" class="mt-1.5 text-[11px] leading-relaxed text-slate-500">{{ c.nota }}</p>
          </li>
        </ol>
        <p v-if="avisoCopia" role="alert" class="mt-2 text-[11px] text-amber-200">{{ avisoCopia }}</p>
        <p class="mt-3 text-xs leading-relaxed text-slate-300">Marca «Web API» si aparece, acepta los términos y pulsa <b class="text-white">Save</b>. Si Spotify no te deja guardar, comprueba que pulsaste <b class="text-white">Add</b> junto a la dirección.</p>
        <button type="button" class="sk-btn sk-btn-ghost mt-3 w-full" @click="abrirDashboard">Volver a la web de Spotify</button>
      </template>

      <!-- 6 · Pegar y comprobar -->
      <template v-else-if="paso === 'pegar'">
        <div class="mt-3 flex flex-wrap gap-2">
          <input
            ref="campoId" :value="state.clientId" type="text" class="sk-input min-w-0 flex-1 basis-52 font-mono text-xs"
            placeholder="Client ID (32 caracteres)" aria-label="Client ID de Spotify" autocapitalize="off" autocomplete="off" spellcheck="false"
            :aria-invalid="!!problema" data-client-id @input="escribir($event.target.value)"
          >
          <button type="button" class="sk-btn sk-btn-ghost shrink-0" data-pegar @click="pegar">Pegar</button>
        </div>
        <p v-if="problema" role="alert" class="mt-2 text-xs leading-relaxed text-amber-200" data-problema>{{ problema }}</p>
        <p v-else-if="comprobando" class="mt-2 text-xs text-slate-400">Comprobándolo con Spotify…</p>
        <p v-else-if="idValido && existe" class="mt-2 text-xs font-semibold text-brand-300" data-id-ok>Spotify reconoce tu aplicación.</p>
        <p v-else-if="idValido" class="mt-2 text-xs text-slate-300" data-id-forma>El formato es correcto.</p>
      </template>

      <!-- 7 · Conectar, y qué hacer si algo falla -->
      <template v-else-if="paso === 'conectar'">
        <button type="button" class="sk-btn sk-btn-primary mt-3 w-full" :disabled="spotify.state.connecting" data-conectar @click="conectar">
          {{ spotify.state.connecting ? 'Esperando a Spotify…' : (state.intentado ? 'Volver a intentarlo' : 'Conectar con Spotify') }}
        </button>
        <p v-if="spotify.state.error" role="alert" class="mt-3 rounded-card bg-rose-500/[0.16] px-3 py-2.5 text-xs text-rose-200" data-error>{{ spotify.state.error }}</p>
        <div v-if="state.intentado && !spotify.state.connecting" class="mt-4" data-diagnostico>
          <p class="text-xs font-bold text-white">¿Qué has visto en Spotify?</p>
          <div class="mt-2 space-y-2">
            <div v-for="f in FALLOS" :key="f.id" class="overflow-hidden rounded-xl bg-black/30">
              <button type="button" class="flex w-full items-center gap-2 px-3 py-3 text-left text-xs font-semibold text-slate-100" :aria-expanded="fallo === f.id" :data-fallo="f.id" @click="fallo = fallo === f.id ? '' : f.id">
                <span class="min-w-0 flex-1 [overflow-wrap:anywhere]">{{ f.titulo }}</span>
                <MacroIcon name="siguiente" class="h-4 w-4 shrink-0 text-slate-500 transition-transform" :class="fallo === f.id ? 'rotate-90' : ''" />
              </button>
              <div v-if="fallo === f.id" class="px-3 pb-3">
                <p class="text-xs leading-relaxed text-slate-300">{{ f.solucion }}</p>
                <div class="mt-2 flex flex-wrap gap-2">
                  <button v-if="f.copiar" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="copiar(campos[2])">{{ state.hechos.uri ? 'Copiada' : 'Copiar la dirección' }}</button>
                  <button v-if="f.web" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="abrirDashboard">Abrir la web de Spotify</button>
                  <button v-if="f.ir" type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="irA(f.ir)">Revisar el Client ID</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 8 · Comprobación real de la cuenta -->
      <template v-else-if="paso === 'listo'">
        <ul class="mt-3 space-y-2" data-comprobaciones>
          <li v-for="c in comprobaciones" :key="c.id" class="flex items-start gap-3 rounded-xl bg-black/30 p-3" :data-comprobacion="c.id" :data-ok="c.ok">
            <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full" :class="c.ok ? 'bg-brand-400 text-black' : (c.ok === null ? 'bg-white/[0.1] text-slate-300' : 'bg-amber-400 text-black')">
              <MacroIcon v-if="c.ok" name="guardar" class="h-4 w-4" />
              <AjusteIcon v-else :name="c.ok === null ? 'reloj' : 'alerta'" class="h-4 w-4" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-xs font-bold text-white">{{ c.titulo }}</span>
              <span class="mt-0.5 block text-[11px] leading-relaxed text-slate-400 [overflow-wrap:anywhere]">{{ c.detalle }}</span>
            </span>
          </li>
        </ul>
        <button v-if="algoFalla" type="button" class="sk-btn sk-btn-ghost mt-3 w-full" :disabled="revisando" @click="revisar">Comprobar otra vez</button>
        <button v-if="faltaPermiso" type="button" class="sk-btn sk-btn-primary mt-2 w-full" @click="reconectar">Conectar de nuevo</button>
      </template>

      <div class="mt-5 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-4">
        <button type="button" class="sk-btn sk-btn-ghost" :disabled="state.paso === 0" @click="paso === 'listo' ? cerrar() : anterior()">{{ paso === 'listo' ? 'Cerrar' : 'Atrás' }}</button>
        <button v-if="paso === 'listo'" type="button" class="sk-btn sk-btn-primary" data-terminar @click="terminar">Terminar</button>
        <button v-else-if="paso !== 'conectar'" type="button" class="sk-btn sk-btn-primary" :disabled="paso === 'pegar' && !puedePegar" data-siguiente @click="avanzar">{{ TEXTOS[paso].siguiente || 'Siguiente' }}</button>
      </div>
    </div>
  </HojaInferior>
</template>

<script setup>
/**
 * Tutorial para vincular la cuenta de Spotify. Acompaña de verdad: abre la web en
 * su sitio, da cada dato para copiarlo, comprueba el Client ID con Spotify antes
 * de conectar, y si algo falla pregunta qué se ha visto y lleva a arreglarlo.
 *
 * Los nombres de los botones son los de la documentación de Spotify (dic. 2026):
 * Create app · App name · App description · Redirect URIs · Save · Client ID.
 */
import { computed, h, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import HojaInferior from '@/components/grupos/HojaInferior.vue'
import EscenaVincular from '@/components/guias/EscenaVincular.vue'
import OpcionFila from '@/components/OpcionFila.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import { useSpotify } from '@/composables/useSpotify'
import { PASOS_VINCULAR, useTutorialSpotify } from '@/composables/useTutorialSpotify'
import { extraerClientId, existeAplicacion, problemaClientId } from '@/lib/clientId'
import { copiarTexto, leerPortapapeles } from '@/lib/portapapeles'
import { abrirEnlace } from '@/lib/enlaces'

const spotify = useSpotify()
const { redirectUri } = spotify
const { state, cerrar, irA, marcar, anotar, terminar, siguiente, anterior } = useTutorialSpotify()
const paso = computed(() => PASOS_VINCULAR[state.paso])

const TEXTOS = {
  requisitos: { titulo: 'Vamos a crear tu conexión', texto: 'Spotify pide que cada persona tenga su propia «llave». La creas gratis en su web y la pegas aquí.', siguiente: 'Empezar' },
  entrar: {
    titulo: 'Entra en la web de Spotify',
    texto: 'Pulsa el botón, inicia sesión con tu cuenta de siempre y, si es la primera vez, acepta los términos. Después vuelve aquí.',
    siguiente: 'Ya he entrado',
    ayudas: ['Usa la misma cuenta con la que escuchas música, la que tiene Premium.']
  },
  crear: {
    titulo: 'Pulsa «Create app»',
    texto: 'Está en la página «Dashboard». Se abre un formulario: vuelve aquí y te damos lo que tienes que poner.',
    siguiente: 'Ya veo el formulario',
    ayudas: [
      'Si no ves «Dashboard», toca tu nombre arriba a la derecha.',
      'Si el botón no aparece en el móvil, activa «Versión para ordenador» en el menú del navegador.'
    ]
  },
  formulario: { titulo: 'Copia y pega estos datos', texto: 'Cópialos uno a uno y pégalos en el campo de Spotify que se llama igual.', siguiente: 'Ya la he guardado' },
  copiar: {
    titulo: 'Copia el Client ID',
    texto: 'Al guardar se abre la página de tu aplicación. En «Basic Information» está el Client ID: 32 letras y números. Cópialo.',
    siguiente: 'Ya lo he copiado',
    ayudas: ['El «Client secret» no hace falta: no lo copies ni se lo des a nadie.', '¿No lo encuentras? Abre «Dashboard», toca «Skippify» y entra en «Settings».']
  },
  pegar: { titulo: 'Pega aquí el Client ID', texto: 'Lo comprobamos con Spotify antes de seguir.' },
  conectar: { titulo: 'Conecta y acepta', texto: 'Se abre Spotify y te pregunta si dejas que Skippify acceda a tu cuenta. Pulsa «Aceptar» y volverás aquí solo.' },
  listo: { titulo: 'Comprobando tu cuenta', texto: 'Esto es lo que Skippify ya puede hacer con tu Spotify.' }
}

const Ayudas = ({ lista }) => (lista?.length
  ? h('ul', { class: 'mt-3 space-y-1.5' }, lista.map(t => h('li', { class: 'text-[11px] leading-relaxed text-slate-400' }, t)))
  : null)

const campos = computed(() => [
  { id: 'nombre', campo: '1. App name', valor: 'Skippify' },
  { id: 'descripcion', campo: '2. App description', valor: 'Registro personal de mis escuchas' },
  { id: 'uri', campo: '3. Redirect URIs', valor: redirectUri(), nota: 'Tiene que quedar exactamente igual. Pégala y pulsa «Add».' }
])

const FALLOS = [
  { id: 'uri', titulo: '«Invalid redirect URI»', copiar: true, web: true, solucion: 'La dirección guardada en Spotify no es igual que la de Skippify. Copia la dirección, abre tu aplicación en «Dashboard», pulsa «Edit» en «Basic Information», pégala en «Redirect URIs», pulsa «Add» y luego «Save».' },
  { id: 'cliente', titulo: '«Invalid client»', ir: 'pegar', solucion: 'El Client ID no corresponde a ninguna aplicación. Vuelve a copiarlo entero desde «Basic Information».' },
  { id: 'usuario', titulo: 'Un aviso de que mi usuario no está registrado', web: true, solucion: 'Has entrado con una cuenta distinta de la que creó la aplicación. Entra con esa misma, o añade la otra en la pestaña «User Management» con el correo de su cuenta de Spotify.' },
  { id: 'nada', titulo: 'He aceptado, pero no ha pasado nada', solucion: 'Vuelve a intentarlo. Si el móvil pregunta con qué app abrir el enlace, elige Skippify. Si se queda en blanco, prueba con otro navegador, como Chrome.' },
  { id: 'cancelado', titulo: 'Lo he cancelado o cerrado', solucion: 'No pasa nada: pulsa «Volver a intentarlo» y luego «Aceptar».' }
]
const fallo = ref('')

const abrirDashboard = async () => {
  marcar('dashboard')
  await abrirEnlace('https://developer.spotify.com/dashboard')
}

const avisoCopia = ref('')
async function copiar (c) {
  const ok = await copiarTexto(c.valor)
  avisoCopia.value = ok ? '' : 'Tu móvil no deja copiar desde aquí: mantén pulsado el texto y elige «Copiar».'
  if (ok) marcar(c.id)
}

// ── Client ID ───────────────────────────────────────────────────────────────

const campoId = ref(null)
const comprobando = ref(false)
/** true / false según Spotify; null si no se sabe (sin red): entonces no bloquea. */
const existe = ref(null)
let espera = null
let turno = 0

const idValido = computed(() => extraerClientId(state.clientId))
const problema = computed(() => problemaClientId(state.clientId) ||
  (idValido.value && existe.value === false ? 'Spotify no conoce ese Client ID. Vuelve a copiarlo desde «Basic Information».' : ''))
const puedePegar = computed(() => !!idValido.value && !comprobando.value && existe.value !== false)

function escribir (texto) {
  anotar({ clientId: String(texto).slice(0, 300) })
}

async function pegar () {
  const texto = await leerPortapapeles()
  if (texto) escribir(texto)
  else campoId.value?.focus()
}

watch(idValido, (id) => {
  clearTimeout(espera)
  existe.value = null
  const mio = ++turno
  comprobando.value = !!id
  if (!id) return
  espera = setTimeout(async () => {
    const r = await existeAplicacion(id, redirectUri())
    if (mio !== turno) return
    existe.value = r
    comprobando.value = false
  }, 400)
}, { immediate: true })
onBeforeUnmount(() => { clearTimeout(espera); turno += 1 })

function avanzar () {
  if (paso.value === 'pegar') {
    spotify.setClientId(idValido.value)
    anotar({ clientId: idValido.value, intentado: false })
    spotify.state.error = ''
    fallo.value = ''
  }
  siguiente()
}

// Reabierto con el identificador ya guardado de antes: no hay que volver a pegarlo.
watch(() => state.abierto && paso.value === 'pegar', (v) => {
  if (v && !state.clientId && spotify.clientId.value) escribir(spotify.clientId.value)
}, { immediate: true })

async function conectar () {
  if (!spotify.clientId.value) { irA('pegar'); return }
  fallo.value = ''
  anotar({ intentado: true })
  await spotify.connect()
}

// ── Comprobación final ──────────────────────────────────────────────────────

const revisando = ref(false)
const perfilError = ref('')
async function revisar () {
  if (revisando.value) return
  revisando.value = true
  perfilError.value = ''
  try {
    if (!spotify.state.profile) spotify.state.profile = await spotify.api('/me')
  } catch (e) {
    perfilError.value = e?.status === 403
      ? 'Spotify no deja usar esta cuenta: entra con la que creó la aplicación o añádela en «User Management».'
      : 'No se ha podido leer tu perfil. Revisa la conexión.'
  } finally {
    revisando.value = false
  }
}
const permisos = computed(() => (spotify.connected.value ? spotify.missingScopes() : null))
const faltaPermiso = computed(() => !!permisos.value?.length)
const comprobaciones = computed(() => {
  const p = spotify.state.profile
  const espero = !p && !perfilError.value ? null : false
  return [
    { id: 'cuenta', titulo: 'Cuenta', ok: p ? true : espero, detalle: p ? `Vinculada como ${p.display_name || p.id}.` : (perfilError.value || 'Leyendo tu perfil…') },
    { id: 'permisos', titulo: 'Permisos', ok: !faltaPermiso.value, detalle: faltaPermiso.value ? 'Falta algún permiso. Conecta de nuevo y pulsa «Aceptar».' : 'Me gusta, playlists, cola e historial.' },
    { id: 'premium', titulo: 'Premium', ok: p ? (!p.product || p.product === 'premium') : espero, detalle: p && p.product && p.product !== 'premium' ? 'Esta cuenta no es Premium: la cola no funcionará y Spotify puede cortar el acceso.' : (p ? 'Puedes poner canciones en cola.' : 'Se sabrá al leer tu perfil.') }
  ]
})
const algoFalla = computed(() => comprobaciones.value.some(c => c.ok === false))

function reconectar () {
  irA('conectar')
  void conectar()
}

const tituloPaso = ref(null)
watch(() => [state.abierto, paso.value], async ([abierto, p]) => {
  if (!abierto) return
  if (p === 'listo') void revisar()
  await nextTick()
  // El foco pasa al título: el lector lo anuncia y la hoja sube al principio.
  tituloPaso.value?.focus?.({ preventScroll: true })
  tituloPaso.value?.closest('.overflow-y-auto')?.scrollTo?.({ top: 0 })
}, { immediate: true })

// Vinculada por cualquier vía (o ya lo estaba) mientras se conectaba: al final.
watch(spotify.connected, (v) => { if (v && state.abierto && paso.value === 'conectar') irA('listo') })
</script>
