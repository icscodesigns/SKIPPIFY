<template>
  <div data-grupo-detalle>
    <div class="sk-tablero sk-tablero--3">
      <div class="sk-columna">
        <div v-if="$slots.aviso" class="order-1 flex flex-col gap-3 empty:hidden"><slot name="aviso" /></div>

        <AhoraGrupo v-if="grupoId" :key="grupoId" class="order-2" :grupo-id="grupoId" />

        <!-- ── Portada: el podio y el tiempo del grupo en el periodo elegido. -->
        <section class="sk-card order-3 flex flex-col gap-4 p-5 max-[359px]:p-4" data-portada>
          <header class="flex items-start gap-2">
            <div class="min-w-0 flex-1">
              <h3 class="sk-title">Podio</h3>
              <p class="mt-1 text-sm font-semibold leading-snug text-slate-400">{{ etiquetaPeriodo }}, {{ quedan }}</p>
            </div>
            <button v-if="esAdmin" type="button" class="sk-redondo" :aria-expanded="editando" title="Cambiar el nombre del grupo" aria-label="Cambiar el nombre del grupo" data-renombrar @click="abrirEdicion"><GrupoIcono name="pencil" class="h-5 w-5" /></button>
            <button type="button" class="sk-redondo disabled:opacity-40" :disabled="actualizando" :title="ultimaSync ? `Última sincronización: ${ultimaSync}` : 'Actualizar'" aria-label="Actualizar" @click="$emit('actualizar')"><GrupoIcono name="refresh" class="h-5 w-5" :class="actualizando ? 'girar' : ''" /></button>
          </header>

          <form v-if="editando" class="flex flex-col gap-2" @submit.prevent="guardarNombre">
            <input v-model.trim="nombreNuevo" class="sk-input w-full" maxlength="32" placeholder="Mínimo 3 caracteres" aria-label="Nombre del grupo" data-nombre-grupo>
            <div class="flex gap-2">
              <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm flex-1" @click="editando = false">Cancelar</button>
              <button type="submit" class="sk-btn sk-btn-primary sk-btn-sm flex-1" :disabled="!nombreValido">Guardar nombre</button>
            </div>
          </form>

          <SelectorPeriodo v-model="periodo" :periodos="PERIODOS" aria-label="Periodo del resumen" />

          <!-- Sin mover nodos: el orden visual (2º, 1º, 3º) lo da `order`, así nada
               reinicia su animación cuando alguien sube o baja de puesto. -->
          <ul v-if="podio.length" class="flex items-end justify-center gap-2.5" data-podio>
            <li
              v-for="item in podio"
              :key="item.id"
              class="podio-col flex min-w-0 flex-1 flex-col items-center"
              :style="{ order: ORDEN_PODIO[item.puesto - 1], maxWidth: '9rem' }"
              :data-podio-puesto="item.puesto"
              :aria-label="`${item.puesto}.º ${item.nombre}, ${formatearHoras(item.minutos)}`"
            >
              <Avatar :nombre="item.nombre" :class="item.puesto === 1 ? 'h-16 w-16 text-[26px]' : 'h-12 w-12 text-xl'" />
              <span class="sk-clamp-2 mt-2 max-w-full text-center text-[15px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]" :title="item.nombre">{{ item.yo ? 'Tú' : item.nombre }}</span>
              <span class="barra-podio mt-2 flex w-full flex-col items-center justify-center rounded-t-[20px] text-center" :class="item.puesto === 1 ? 'bg-[#f7c948] text-tinta' : 'bg-[#3a3c44] text-white'" :style="{ height: `${item.alto}px` }">
                <span class="text-[30px] font-black leading-none tracking-[-0.04em]">{{ item.puesto }}</span>
                <span class="mt-1 text-sm font-extrabold leading-none tabular-nums">{{ formatearHorasCorto(item.minutos) }}</span>
              </span>
            </li>
          </ul>
          <p v-else class="text-sm font-semibold leading-snug text-slate-400">{{ filas.length ? `No hay escuchas ${periodo === 'mes' ? 'este mes' : 'esta semana'}.` : 'Todavía no se ha podido leer la lista de miembros.' }}</p>

          <!-- Tú, cuando no estás en el podio. -->
          <div v-if="miPuesto" class="flex items-center gap-3 rounded-[20px] bg-brand-400/[0.12] p-3" data-mi-puesto>
            <span class="w-6 shrink-0 text-center text-lg font-black text-white">{{ miPuesto.puesto }}</span>
            <Avatar :nombre="miPuesto.nombre" class="h-10 w-10 text-base" />
            <span class="min-w-0 flex-1 text-[15px] font-bold text-white">Tú</span>
            <span class="shrink-0 text-[15px] font-black tabular-nums text-white">{{ formatearHorasCorto(miPuesto.minutos) }}</span>
          </div>

          <div class="flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <p class="text-2xl font-black leading-tight tracking-[-0.03em] text-white tabular-nums" data-total-horas>{{ formatearHoras(totalMinutos) }}</p>
              <p class="mt-0.5 text-sm font-semibold leading-snug text-slate-400">entre todos, {{ totalCanciones }} canciones</p>
            </div>
            <button type="button" class="sk-redondo" :aria-expanded="notaAbierta" aria-controls="portada-nota" aria-label="Sobre estas cifras" data-info-provisional @click="notaAbierta = !notaAbierta"><GrupoIcono name="info" class="h-5 w-5" /></button>
          </div>
          <div id="portada-nota" class="desplegable -mt-4 grid" :class="notaAbierta ? 'abierta' : ''" :inert="!notaAbierta">
            <div class="min-h-0 overflow-hidden">
              <p class="mt-4 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm leading-snug text-slate-300" data-nota-provisional>
                Cifras provisionales: pueden cambiar cuando los demás miembros abran la app y publiquen sus últimas escuchas.
              </p>
            </div>
          </div>
        </section>

        <!-- ── Miembros ─────────────────────────────────────────────────────── -->
        <section class="sk-card order-4 flex flex-col gap-3.5 p-5 max-[359px]:p-3.5" data-seccion="miembros">
          <h3 class="sk-title">Miembros <span class="text-slate-400">{{ miembros.length }}</span></h3>
          <!-- Sin mover nodos: el orden visual lo da `order`. -->
          <ul v-if="filas.length" class="flex flex-col gap-2.5">
            <MiembroFicha
              v-for="(item, idx) in filasVisibles"
              :key="item.id"
              :ficha="item"
              :posicion="idx + 1"
              :indice="idx"
              :progreso="aporte.get(item.id) || 0"
              :puede-expulsar="esAdmin && !item.yo"
              :comun="item.yo ? null : comunConMiembro(rankingActual, item.id)"
              :sin-datos-texto="periodo === 'mes' ? 'Sin escuchas este mes' : 'Sin escuchas esta semana'"
              :registro="registroDe(item.id)"
              :descargar="descargarRegistro"
              :style="{ order: idx }"
              @expulsar="$emit('expulsar', item.id)"
              @comparar="comparar(item)"
            />
          </ul>
          <button v-if="filas.length > TOP_PLEGADO" type="button" class="sk-btn sk-btn-ghost sk-btn-sm self-center" :aria-expanded="verTodos" data-ver-todos @click="verTodos = !verTodos">
            {{ verTodos ? 'Ver menos' : `Ver todos (${filas.length})` }}
          </button>
        </section>
      </div>

      <div class="sk-columna">
        <template v-if="grupoId">
          <RetoSemana class="order-5" :reto="extras?.reto || null" />
          <EnComun class="order-6" :grupo-id="grupoId" :nombre="nombre" :periodo="periodo" :datos="extras?.[periodo] || null" />
          <Recomendaciones class="order-8" :grupo-id="grupoId" :miembros="miembros" @recomendar="abrirRecomendar(null)" />
        </template>
      </div>

      <div class="sk-columna">
        <template v-if="grupoId">
          <PlaylistGrupo class="order-7" :grupo-id="grupoId" :es-admin="esAdmin" :miembros="miembros" />
          <QuienLoTrajo class="order-9" :lista="extras?.trajo || []" />
          <WrappedGrupo class="order-10" :nombre="nombre" :datos="extras?.wrapped || null" />
        </template>

        <!-- ── Invitar y abandonar ──────────────────────────────────────────── -->
        <footer class="sk-card order-11 flex flex-col gap-4 p-5 max-[359px]:p-4" data-seccion="invitar">
          <h3 class="sk-title">{{ esAdmin ? 'Trae a alguien' : 'Tu sitio en el grupo' }}</h3>
          <slot name="invitacion" />
          <div class="flex flex-wrap gap-2">
            <button v-if="esAdmin && !$slots.invitacion" type="button" class="sk-btn sk-btn-primary flex-1" :disabled="!puedeInvitar || invitando" @click="$emit('invitar')">
              <GrupoIcono name="userPlus" class="h-5 w-5" />{{ invitando ? 'Generando…' : 'Invitar' }}
            </button>
            <button type="button" class="sk-btn sk-btn-danger flex-1" @click="abandonar">
              <GrupoIcono name="logout" class="h-5 w-5" />{{ confirmando ? '¿Seguro? Pulsa otra vez' : 'Abandonar' }}
            </button>
          </div>
        </footer>
      </div>
    </div>

    <template v-if="grupoId">
      <CaraACara
        :abierta="caraAbierta" :grupo-id="grupoId" :uid="rival.id" :nombre="rival.nombre" :yo="miNombre" :periodo-inicial="periodo"
        @cerrar="caraAbierta = false" @recomendar="abrirRecomendar"
      />
      <RecomendarHoja :abierta="recomendarAbierta" :grupo-id="grupoId" :miembros="miembros" :inicial="recomendacion" @cerrar="recomendarAbierta = false" />
    </template>
  </div>
</template>

<script setup>
/**
 * Un grupo entero. En el móvil, de arriba abajo; en ventanas anchas, en dos o tres
 * columnas:
 *
 *   · lo que suena ahora mismo;
 *   · el podio de la semana o del mes, con el tiempo del grupo, cambiar el nombre
 *     (administrador) y actualizar;
 *   · los miembros: en cada ficha, cuánto coincide contigo (al tocarlo, el cara a
 *     cara), sus cifras y su registro del motor. Plegado, sólo el top 3;
 *   · el reto de la semana, lo que os une, la playlist del grupo, las
 *     recomendaciones, quién trajo cada canción y el wrapped del último mes;
 *   · invitar y abandonar.
 *
 * Es sólo presentación. Invitar y expulsar son cosa del administrador: sólo salen
 * con `esAdmin`, y el kit lo vuelve a exigir al escribir.
 */
import { computed, onBeforeUnmount, provide, ref } from 'vue'
import GrupoIcono from './GrupoIcono.js'
import AhoraGrupo from './AhoraGrupo.vue'
import EnComun from './EnComun.vue'
import RetoSemana from './RetoSemana.vue'
import PlaylistGrupo from './PlaylistGrupo.vue'
import Recomendaciones from './Recomendaciones.vue'
import RecomendarHoja from './RecomendarHoja.vue'
import QuienLoTrajo from './QuienLoTrajo.vue'
import WrappedGrupo from './WrappedGrupo.vue'
import CaraACara from './CaraACara.vue'
import MiembroFicha from './MiembroFicha.vue'
import SelectorPeriodo from './SelectorPeriodo.vue'
import { formatearHoras, formatearHorasCorto, proporciones } from '@/lib/gruposResumen'
import Avatar from '@/components/visual/Avatar.vue'
import { coloresDe } from '@/lib/colores'
import { comunConMiembro } from '@/lib/gruposExtras'

const props = defineProps({
  nombre: { type: String, required: true },
  /** Ranura local del grupo: con ella salen lo que tenéis en común, la playlist y las recomendaciones. */
  grupoId: { type: String, default: '' },
  /** Lo calculado en lib/gruposComunes.js: { semana, mes, reto, trajo, wrapped }. */
  extras: { type: Object, default: null },
  /** [{ id, nombre, yo, admin, desde, minutos }] */
  miembros: { type: Array, default: () => [] },
  /**
   * Una clasificación por periodo: { semana, mes }, cada una con las fichas ya
   * ordenadas por tiempo: [{ id, nombre, yo, minutos, canciones, … }].
   */
  ranking: { type: Object, default: () => ({}) },
  esAdmin: { type: Boolean, default: false },
  puedeInvitar: { type: Boolean, default: true },
  invitando: { type: Boolean, default: false },
  actualizando: { type: Boolean, default: false },
  ultimaSync: { type: String, default: '' },
  /** [{ id, nombre, yo, version, subidoEn, filas, total }] — versión y registro de cada miembro. */
  registros: { type: Array, default: () => [] },
  /** async (id) => ruta del JSON descargado. */
  descargarRegistro: { type: Function, default: async () => '' }
})
const emit = defineEmits(['actualizar', 'invitar', 'abandonar', 'expulsar', 'renombrar'])

// Cada miembro, su color: el mismo en todas las secciones y distinto del de los demás.
const colores = computed(() => coloresDe(props.miembros.map(m => m.nombre)))
provide('colorPersona', nombre => colores.value(nombre))
const miNombre = computed(() => props.miembros.find(m => m.yo)?.nombre || '')

// Cara a cara y recomendar: dos hojas, una detrás de otra.
const caraAbierta = ref(false)
const rival = ref({ id: '', nombre: '' })
function comparar (ficha) {
  rival.value = { id: ficha.id, nombre: ficha.nombre }
  caraAbierta.value = true
}
const recomendarAbierta = ref(false)
const recomendacion = ref(null)
function abrirRecomendar (inicial) {
  caraAbierta.value = false
  recomendacion.value = inicial
  recomendarAbierta.value = true
}

const PERIODOS = [
  { id: 'semana', etiqueta: 'Semana' },
  { id: 'mes', etiqueta: 'Mes' }
]
const periodo = ref('semana')
/** Fichas del periodo elegido (la semana o el mes en curso). */
const rankingActual = computed(() => props.ranking[periodo.value] || [])

/** «Esta semana» o el mes en curso («Noviembre de 2026»). */
const etiquetaPeriodo = computed(() => {
  if (periodo.value === 'mes') {
    const m = new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    return m.charAt(0).toUpperCase() + m.slice(1)
  }
  return 'Esta semana'
})

/** Lo que queda de la semana (de lunes a domingo) o del mes, contando hoy. */
const quedan = computed(() => {
  const hoy = new Date()
  const dias = periodo.value === 'mes'
    ? new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + 1, 0)).getUTCDate() - hoy.getUTCDate() + 1
    : 7 - (hoy.getUTCDay() + 6) % 7
  return dias === 1 ? 'último día' : `quedan ${dias} días`
})

/**
 * Una fila por miembro: primero quienes tienen cifras en el periodo elegido (ya
 * ordenadas por tiempo), luego el resto del grupo.
 */
const filas = computed(() => {
  const porId = new Map(props.miembros.map(m => [m.id, m]))
  const vistas = new Set()
  const conDatos = rankingActual.value.map((r) => {
    vistas.add(r.id)
    const m = porId.get(r.id)
    return { ...r, admin: !!m?.admin, desde: m?.desde || '', yo: r.yo || !!m?.yo }
  })
  const resto = props.miembros
    .filter(m => !vistas.has(m.id))
    .map(m => ({ id: m.id, nombre: m.nombre, yo: m.yo, admin: m.admin, desde: m.desde, minutos: 0, canciones: 0, extras: [] }))
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'))
  return [...conDatos, ...resto]
})
const aporte = computed(() => proporciones(filas.value))

// ── Portada ─────────────────────────────────────────────────────────────────
const totalMinutos = computed(() => filas.value.reduce((s, f) => s + (Number(f.minutos) || 0), 0))
const totalCanciones = computed(() => filas.value.reduce((s, f) => s + (Number(f.canciones) || 0), 0))

/** Alto de la barra del podio: de 64 px (casi sin escucha) a 120 px (el líder). */
const ALTO_MIN = 64
const ALTO_MAX = 120
/** Disposición clásica: el 2º a la izquierda, el 1º en el centro y el 3º a la derecha. */
const ORDEN_PODIO = [1, 0, 2]
const podio = computed(() => {
  const top = filas.value.filter(f => f.minutos > 0).slice(0, 3)
  const lider = top[0]?.minutos || 0
  return top.map((f, i) => ({
    ...f,
    puesto: i + 1,
    alto: Math.round(ALTO_MIN + (ALTO_MAX - ALTO_MIN) * (lider ? f.minutos / lider : 0))
  }))
})
/** Tu puesto, sólo si no estás ya en el podio. */
const miPuesto = computed(() => {
  const i = filas.value.findIndex(f => f.yo)
  if (i < 3 || !(filas.value[i].minutos > 0)) return null
  return { puesto: i + 1, nombre: filas.value[i].nombre, minutos: filas.value[i].minutos }
})
const notaAbierta = ref(false)

/** Plegado, sólo el top 3 de miembros; el resto sale con «Ver todos». */
const TOP_PLEGADO = 3
const verTodos = ref(false)
const filasVisibles = computed(() => verTodos.value ? filas.value : filas.value.slice(0, TOP_PLEGADO))

/** El registro de funcionalidad de un miembro, o null si aún no ha publicado nada. */
function registroDe (id) {
  return props.registros.find(r => r.id === id) || null
}

// Cambiar el nombre (sólo administrador): el campo sale al pulsar el lápiz.
const editando = ref(false)
const nombreNuevo = ref('')
const nombreValido = computed(() => nombreNuevo.value.length >= 3 && nombreNuevo.value !== props.nombre)
function abrirEdicion () {
  editando.value = !editando.value
  nombreNuevo.value = props.nombre
}
function guardarNombre () {
  if (!nombreValido.value) return
  emit('renombrar', nombreNuevo.value)
  editando.value = false
}

/** Abandonar es irreversible sin otra invitación: se pide una segunda pulsación. */
const confirmando = ref(false)
let confirmTimer = null
function abandonar () {
  if (!confirmando.value) {
    confirmando.value = true
    clearTimeout(confirmTimer)
    confirmTimer = setTimeout(() => { confirmando.value = false }, 4000)
    return
  }
  confirmando.value = false
  clearTimeout(confirmTimer)
  emit('abandonar')
}
onBeforeUnmount(() => clearTimeout(confirmTimer))
</script>

<style scoped>
.barra-podio { transition: height 0.7s cubic-bezier(0.22, 1, 0.36, 1); }
.podio-col { animation: entrada 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
@keyframes entrada {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.desplegable {
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.desplegable.abierta { grid-template-rows: 1fr; }

.girar { animation: girar 0.9s linear infinite; }
@keyframes girar { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .girar, .podio-col { animation: none !important; }
  .barra-podio, .desplegable { transition: none !important; }
}
</style>
