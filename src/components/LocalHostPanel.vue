<template>
  <div>
    <GrupoDetalle
      v-if="activeGroup && abierto && abierto === activeGroupId"
      :key="activeGroupId"
      :nombre="activeGroup.name"
      :grupo-id="activeGroupId"
      :extras="extras[activeGroupId] || null"
      :miembros="miembrosVista"
      :ranking="rankingVista"
      :es-admin="esAdmin"
      :puede-invitar="activeStatus === 'ready'"
      :invitando="invitingExpres"
      :actualizando="syncing"
      :ultima-sync="lastSync"
      :registros="registrosVista"
      :descargar-registro="onDescargarRegistro"
      @actualizar="onRefresh"
      @invitar="onExpres"
      @abandonar="leaveGroup(activeGroup.groupId)"
      @expulsar="onExpulsar"
      @renombrar="onRenombrar"
    >
      <template v-if="activeStatus !== 'ready' || message || error || llenos[activeGroupId]" #aviso>
        <p v-if="llenos[activeGroupId]" class="rounded-2xl bg-amber-400/[0.16] px-4 py-3 text-sm font-semibold leading-snug text-amber-100" role="status">Has llegado al límite de 50 MB en este grupo: lo nuevo ya no se comparte en él. Para empezar de cero, sal y vuelve a entrar con otra invitación.</p>
        <div v-if="activeStatus !== 'ready'" class="flex items-start gap-3.5 rounded-card bg-sky-500/[0.16] p-4 text-sm font-semibold leading-snug text-sky-100" role="status">
          <GrupoIcono :name="activeStatus === 'expelled' ? 'userX' : activeStatus === 'joining' ? 'key' : 'restore'" class="h-7 w-7 shrink-0 text-sky-300" />
          <p class="min-w-0">
            <template v-if="activeStatus === 'joining'">
              Esperando a que un miembro del grupo tenga la app abierta y te deje entrar. Mantén esta app abierta: se comprueba cada pocos segundos.
            </template>
            <template v-else-if="activeStatus === 'expelled'">
              Ya no formas parte de este grupo: un administrador te ha expulsado, o llevabas 30 días sin
              enviar nada y se te dio de baja. Lo que ya tenías sigue en este móvil. Pulsa «Abandonar»
              para quitarlo y pide una invitación nueva si quieres volver.
            </template>
            <template v-else>
              Restaurando: este móvil recibirá las llaves del grupo en cuanto otro miembro sincronice.
            </template>
          </p>
        </div>
        <p v-if="message || error" class="rounded-2xl px-4 py-3 text-sm font-semibold leading-snug" :class="error ? 'bg-rose-400/[0.16] text-rose-200' : 'bg-brand-400/[0.14] text-brand-200'" role="status">{{ error || message }}</p>
      </template>

      <template v-if="expres" #invitacion>
        <InvitacionExpres :codigo="expres.codigo" :caduca="expres.caduca" :nombre-grupo="activeGroup.name" @nueva="onExpres" />
      </template>
    </GrupoDetalle>

    <!-- Al salir del último grupo no queda ficha donde contar cómo ha ido. -->
    <p v-if="!activeGroup && !nuevo && (message || error)" class="mx-auto mt-4 w-full max-w-2xl rounded-2xl px-4 py-3 text-sm font-semibold leading-snug" :class="error ? 'bg-rose-400/[0.16] text-rose-200' : 'bg-white/[0.07] text-slate-300'" role="status" data-aviso-salida>{{ error || message }}</p>

    <!-- Crear o unirme: sube desde abajo al pulsar el «+». -->
    <HojaInferior :abierta="!!nuevo" titulo="Nuevo grupo" @cerrar="$emit('update:nuevo', '')">
      <div class="flex flex-col gap-5">
        <div class="grid grid-cols-2 gap-2.5">
          <button
            v-for="opcion in opciones" :key="opcion.id" type="button" :aria-pressed="accion === opcion.id" :data-opcion="opcion.id"
            class="flex min-w-0 flex-col items-center gap-2 rounded-3xl border-[3px] bg-white/[0.07] px-2 py-4 text-center transition-colors"
            :class="accion === opcion.id ? 'border-brand-400' : 'border-transparent hover:bg-white/[0.11]'"
            @click="accion = opcion.id"
          >
            <Tesela :tono="opcion.tono"><GrupoIcono :name="opcion.icon" /></Tesela>
            <span class="text-base font-extrabold leading-tight text-white">{{ opcion.title }}</span>
            <span class="text-[13px] font-semibold leading-snug text-slate-400">{{ opcion.description }}</span>
          </button>
        </div>

        <label class="block">
          <span class="text-[15px] font-extrabold text-white">Tu nombre en los rankings</span>
          <input v-model.trim="displayName" class="sk-input mt-2 w-full" maxlength="24" placeholder="Mínimo 3 caracteres">
        </label>
        <label v-if="accion === 'crear'" class="block">
          <span class="text-[15px] font-extrabold text-white">Nombre del grupo</span>
          <input v-model.trim="groupNameInput" class="sk-input mt-2 w-full" maxlength="32" placeholder="Opcional">
        </label>
        <label v-else class="block">
          <span class="text-[15px] font-extrabold text-white">Código de invitación</span>
          <input v-model.trim="codigoInput" class="sk-input mt-2 w-full text-lg font-bold tracking-wide" placeholder="K7QM-4TXD" autocapitalize="characters" autocomplete="off" spellcheck="false">
          <span class="mt-1.5 block text-[13px] leading-snug text-slate-400">Lo genera el administrador del grupo y vale 1 hora.</span>
        </label>

        <!-- Aviso de privacidad: qué ven los demás antes de crear o entrar. -->
        <div class="sk-well flex flex-col gap-3.5 p-4" data-aviso-grupos>
          <p class="text-sm leading-relaxed text-slate-300">
            En un grupo, todos los miembros ven tu nombre y lo que escuchas de los últimos 40 días: título,
            artista, hora y duración. Viaja cifrado de extremo a extremo por relays públicos de Nostr, que no
            pueden leerlo pero sí ven la IP de tu móvil. También se comparten la estructura de tus macros (se
            apaga en Macros), cuándo estás activo y la versión de tu app. Al salir, lo tuyo se borra de los
            móviles del grupo cuando sincronicen.
          </p>
          <label class="flex min-h-[44px] items-center gap-3 text-[15px] font-bold leading-tight text-white">
            <input v-model="aceptaAviso" type="checkbox" class="h-6 w-6 shrink-0 accent-[#1ed760]" data-acepto-grupos>
            <span class="min-w-0">Entendido, quiero compartirlo con el grupo</span>
          </label>
        </div>

        <button v-if="accion === 'crear'" type="button" class="sk-btn sk-btn-primary w-full" :disabled="!canUseName || !aceptaAviso || busy" @click="onCreate">Crear grupo</button>
        <button v-else type="button" class="sk-btn sk-btn-primary w-full" :disabled="!canUseName || !aceptaAviso || !codigoInput || busy" @click="onJoin">Unirme al grupo</button>

        <p v-if="error" class="rounded-2xl bg-rose-400/[0.16] px-4 py-3 text-sm font-semibold leading-snug text-rose-200" role="alert">{{ error }}</p>
        <p v-else-if="message" class="text-sm font-semibold text-brand-300">{{ message }}</p>
      </div>
    </HojaInferior>
  </div>
</template>

<script setup>
/**
 * Panel de un grupo de Grupos: sus resultados, la invitación exprés y la hoja
 * para crear o unirse a otro. Los grupos viven en los móviles (LocalHost), sin
 * servidor. El selector de grupos y el «+» están en CommunityView.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { extrasBase, extrasNuevos, ordenarPorTiempo } from '@/lib/gruposExtras'
import GrupoDetalle from '@/components/grupos/GrupoDetalle.vue'
import InvitacionExpres from '@/components/grupos/InvitacionExpres.vue'
import HojaInferior from '@/components/grupos/HojaInferior.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import Tesela from '@/components/visual/Tesela.vue'
import { conectarLocal, grupoLocalPedido } from '@/lib/comunidadLocal'

const props = defineProps({
  /** Hoja de «Nuevo grupo»: '' cerrada, o la acción con la que se abre ('crear' | 'unirme'). */
  nuevo: { type: String, default: '' },
  /** Id del grupo elegido en el selector. */
  abierto: { type: String, default: '' }
})
const emit = defineEmits(['update:nuevo'])

const {
  state,
  groups,
  activeGroup,
  activeGroupId,
  statuses,
  members,
  activeMembers,
  semanas,
  lastSyncByGroup,
  funcionalidad,
  extras,
  descargarFuncionalidad,
  syncing,
  error,
  message,
  createGroup,
  joinGroup,
  leaveGroup,
  llenos,
  setActiveGroup,
  createExpressInvite,
  expulsarMiembro,
  renombrarGrupo,
  loadSemanas,
  refreshAll,
  startWatch
} = useLocalLeague()

const displayName = ref(state.value.displayName || '')
const groupNameInput = ref('')
const codigoInput = ref('')
const expres = ref(null)
const invitingExpres = ref(false)
const accion = ref('crear')

/** Aceptación del aviso de privacidad de los grupos: se pide una vez por móvil. */
const AVISO_KEY = 'skippify-grupos-aviso-aceptado'
const aceptaAviso = ref((() => {
  try { return localStorage.getItem(AVISO_KEY) === '1' } catch { return false }
})())
watch(aceptaAviso, (v) => {
  try { localStorage.setItem(AVISO_KEY, v ? '1' : '0') } catch { /* sólo la preferencia */ }
})

const opciones = [
  { id: 'crear', icon: 'plus', tono: 'brand', title: 'Crear uno', description: 'Tú invitas y expulsas' },
  { id: 'unirme', icon: 'key', tono: 'violet', title: 'Unirme', description: 'Con el código de un amigo' }
]

const canUseName = computed(() => (displayName.value || '').trim().length >= 3)
const busy = computed(() => syncing.value)
const activeStatus = computed(() => statuses[activeGroupId.value] || 'ready')
const esAdmin = computed(() => !!activeMembers.value.find(m => m.you && m.role === 'owner'))
const lastSync = computed(() => {
  const ms = lastSyncByGroup[activeGroupId.value]
  return ms ? new Date(ms).toLocaleString('es-ES') : ''
})

/** Fichas del ranking de un periodo (semana o mes), en el formato común de GrupoDetalle. */
function fichasDe (groupId, lb) {
  const yo = (members[groupId] || []).find(m => m.you)?.uid
  const fichas = (lb?.members || []).map((item) => {
    const nuevos = extrasNuevos(item)
    return {
      id: item.uid,
      nombre: item.displayName,
      yo: item.uid === yo,
      minutos: Number(item.totalMinutes || 0),
      canciones: Number(item.totalTracks || 0),
      artista: item.topArtist || '',
      tema: item.topTrack || '',
      ...nuevos,
      datos: item,
      extras: [...extrasBase(item), ...nuevos.extras]
    }
  })
  return ordenarPorTiempo(fichas)
}

const rankingVista = computed(() => {
  const porSemana = semanas[activeGroupId.value] || {}
  return Object.fromEntries(['semana', 'mes'].map(c => [c, fichasDe(activeGroupId.value, porSemana[c])]))
})
const miembrosVista = computed(() => {
  const minutos = new Map((rankingVista.value.semana || []).map(f => [f.id, f.minutos]))
  return activeMembers.value.map(m => ({
    id: m.uid,
    nombre: m.displayName || 'Sin nombre',
    yo: m.you,
    admin: m.role === 'owner',
    desde: '',
    minutos: minutos.get(m.uid) || 0
  }))
})

const registrosVista = computed(() => funcionalidad[activeGroupId.value] || [])

function onDescargarRegistro (uid) {
  return descargarFuncionalidad(activeGroupId.value, uid)
}

function cerrarHoja () { emit('update:nuevo', '') }

async function onCreate () {
  const id = await createGroup({ displayName: displayName.value, groupName: groupNameInput.value })
  if (!id) return
  groupNameInput.value = ''
  expres.value = null
  cerrarHoja()
  await loadSemanas(id)
}

async function onJoin () {
  const id = await joinGroup({ inviteCode: codigoInput.value, displayName: displayName.value })
  if (!id) return
  codigoInput.value = ''
  expres.value = null
  cerrarHoja()
}

async function onExpres () {
  invitingExpres.value = true
  try {
    expres.value = await createExpressInvite()
  } finally {
    invitingExpres.value = false
  }
}

async function onExpulsar (uid) {
  await expulsarMiembro(uid)
}

async function onRenombrar (nombre) {
  await renombrarGrupo(nombre)
}

async function onSelectGroup (groupId) {
  setActiveGroup(groupId)
  expres.value = null
  await loadSemanas(groupId)
}

async function onRefresh () {
  await refreshAll({ silent: false })
}

// El selector de CommunityView lee el estado en vivo (estado de entrada,
// miembros, cifras) en vez de la caché de localStorage. Se le pasan los objetos
// reactivos, no una copia, para que siga al día.
conectarLocal({ state, statuses, members, semanas })

// Un grupo elegido en el selector: se atiende al montar o al momento.
watch(grupoLocalPedido, (id) => {
  if (!id) return
  grupoLocalPedido.value = ''
  if (id !== activeGroupId.value) void onSelectGroup(id)
}, { immediate: true })

// Abrir la hoja deja el mensaje de la acción anterior fuera.
watch(() => props.nuevo, (cual) => {
  if (!cual) return
  accion.value = cual === 'unirme' ? 'unirme' : 'crear'
  error.value = ''
  message.value = ''
})

onMounted(async () => {
  startWatch()
  if (groups.value.length) await onRefresh()
})

onBeforeUnmount(() => { expres.value = null })
</script>
