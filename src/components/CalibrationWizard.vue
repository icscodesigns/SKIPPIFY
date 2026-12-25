<template>
  <section class="sk-card mx-auto flex w-full max-w-2xl flex-col gap-5 p-5 max-[359px]:p-4" data-asistente :data-paso="step">
    <!-- ── Cabecera con el progreso ───────────────────────────────────────── -->
    <header class="flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <h2 class="min-w-0 flex-1 text-[22px] font-black leading-tight tracking-[-0.02em] text-white">Prueba guiada</h2>
        <button type="button" class="sk-redondo" :aria-label="testActive ? 'Salir de la prueba' : 'Cerrar'" @click="onExit"><GrupoIcono name="plus" class="h-6 w-6 rotate-45" /></button>
      </div>
      <ol class="grid grid-cols-4 gap-1.5">
        <li v-for="(label, i) in STEP_LABELS" :key="label" class="min-w-0" :aria-current="i === stepIndex ? 'step' : undefined">
          <span class="block h-2.5 rounded-full transition-colors duration-300" :class="i <= stepIndex ? 'bg-brand-400' : 'bg-white/[0.1]'" />
          <span class="mt-1.5 block text-center text-[13px] font-bold leading-tight max-[359px]:text-xs" :class="i === stepIndex ? 'text-white' : 'text-slate-400'">{{ label }}</span>
        </li>
      </ol>
    </header>

    <!-- ── 1. Preparación ──────────────────────────────────────────────── -->
    <template v-if="step === 'setup'">
      <ol class="flex flex-col gap-4">
        <li v-for="(item, i) in testChecklist" :key="item.id" class="flex items-start gap-3.5">
          <Tesela :tono="PREPARAR[i].tono"><Icono :name="PREPARAR[i].icono" /></Tesela>
          <p class="min-w-0 flex-1 self-center text-[15px] font-semibold leading-snug text-slate-200">{{ item.text }}</p>
        </li>
      </ol>

      <!-- Copia de seguridad: es lo único que permite deshacer la calibración -->
      <div class="flex flex-col gap-3.5 rounded-3xl p-4" :class="backupCheckpoint ? 'bg-brand-400/[0.14]' : 'bg-white/[0.06]'">
        <div class="flex items-center gap-3.5">
          <Tesela :tono="backupCheckpoint ? 'brand' : 'amber'"><MacroIcon :name="backupCheckpoint ? 'guardar' : 'deshacer'" /></Tesela>
          <div class="min-w-0 flex-1">
            <p class="text-base font-extrabold leading-tight text-white">{{ backupCheckpoint ? 'Guardado como está ahora' : 'Guarda cómo está ahora' }}</p>
            <p class="mt-1 text-sm font-semibold leading-snug text-slate-400">{{ backupCheckpoint ? `Vuelve a «${backupCheckpoint.name}» cuando quieras, en «Puntos guardados».` : 'La prueba cambia los ajustes: así podrás volver exactamente a los tuyos.' }}</p>
          </div>
        </div>
        <div v-if="!backupCheckpoint" class="flex flex-wrap gap-2">
          <input v-model="backupName" type="text" maxlength="40" placeholder="Nombre (opcional)" aria-label="Nombre del punto" class="sk-input min-w-0 flex-1 basis-40" @keyup.enter="onSaveBackup">
          <button type="button" class="sk-btn flex-auto" :class="warnNoBackup ? 'sk-btn-ghost' : 'sk-btn-primary'" @click="onSaveBackup">Guardar</button>
        </div>
      </div>

      <!-- Aviso al intentar arrancar sin haber guardado nada -->
      <div v-if="warnNoBackup && !backupCheckpoint" class="flex flex-col gap-3 rounded-3xl bg-amber-400/[0.14] p-4" role="alert">
        <p class="text-[15px] font-bold leading-snug text-amber-100">Sin guardar no podrás recuperar tus ajustes de ahora, sólo los de fábrica.</p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="sk-btn sk-btn-primary flex-auto" @click="onSaveBackupAndStart">Guardar y empezar</button>
          <button type="button" class="sk-btn sk-btn-ghost flex-auto" @click="empezar">Empezar sin guardar</button>
        </div>
      </div>
      <button v-else type="button" class="sk-btn sk-btn-primary w-full" :disabled="!available" data-empezar @click="onStart">Empezar la prueba</button>
      <p class="text-[13px] font-semibold leading-snug text-slate-400">{{ available ? 'Al salir vuelven tu intervalo y tu modo de escucha. Lo que apruebes del motor se queda.' : 'El motor sólo existe en la app de Android.' }}</p>
    </template>

    <!-- ── 2. Síntomas y plan ──────────────────────────────────────────── -->
    <template v-else-if="step === 'diagnose'">
      <div>
        <h3 class="sk-title">¿Qué te pasa?</h3>
        <p class="mt-1 text-sm font-semibold leading-snug text-slate-400">Elige uno, o los dos si van juntos: se busca el punto medio.</p>
      </div>
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Sintoma v-for="item in symptoms" :key="item.id" :sintoma="item" :activo="symptomIds.includes(item.id)" @click="selectSymptom(item.id)" />
      </div>

      <!-- Plan recomendado: nunca se aplica nada sin enseñarlo antes -->
      <div v-if="selectedSymptoms.length" class="flex flex-col gap-4 rounded-3xl bg-white/[0.06] p-4" data-plan>
        <div>
          <h3 class="sk-title">{{ remedy.summary }}</h3>
          <p v-if="tier > 0" class="mt-1 text-sm font-bold text-amber-300">Intento {{ tier + 1 }}</p>
          <p class="mt-1.5 text-sm leading-snug text-slate-300">{{ remedy.explain }}</p>
        </div>

        <p v-if="!proposedChanges.length" class="text-sm font-bold leading-snug text-amber-200">
          Ya lo tienes así: no hay nada que cambiar. {{ hasStrongerRemedy ? 'Prueba el siguiente nivel.' : 'Prueba con otro problema.' }}
        </p>
        <ul v-else class="flex flex-col gap-3" data-cambios>
          <li v-for="change in proposedChanges" :key="change.key">
            <p class="text-[13px] font-bold text-slate-400">{{ change.label }}</p>
            <p class="mt-1 flex items-center gap-2.5 text-lg font-black leading-none tabular-nums"><span class="text-slate-400">{{ change.from }}</span><MacroIcon name="siguiente" class="h-5 w-5 text-slate-400" /><span :class="change.direction === 'up' ? 'text-brand-300' : 'text-amber-300'">{{ change.to }}</span></p>
          </li>
        </ul>

        <button type="button" class="flex min-h-[44px] items-center gap-2 text-left text-sm font-bold text-white" :aria-expanded="porQue" @click="porQue = !porQue"><GrupoIcono name="info" class="h-6 w-6 shrink-0 text-slate-400" /><span class="flex-1">Por qué pasa</span><GrupoIcono name="chevron" class="h-5 w-5 shrink-0 text-slate-400 transition-transform" :class="porQue ? '-rotate-90' : 'rotate-90'" /></button>
        <div v-if="porQue" class="flex flex-col gap-2.5 text-sm leading-snug text-slate-300">
          <p v-for="item in selectedSymptoms" :key="item.id"><b class="text-white">{{ item.title }}.</b> {{ item.cause }}</p>
          <p v-if="comboNote">{{ comboNote }}</p>
          <!-- Arbitrajes: qué ajuste pedía cada síntoma y con qué se ha quedado -->
          <p v-for="item in conflicts" :key="item.key"><b class="text-white">{{ item.label }}:</b> uno pedía {{ formatConflictValue(item.from) }} y el otro {{ formatConflictValue(item.to) }}; se queda en {{ formatConflictValue(item.resolved) }}.</p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button type="button" class="sk-btn sk-btn-ghost flex-auto" @click="clearSymptoms">Quitar</button>
          <button v-if="!proposedChanges.length && hasStrongerRemedy" type="button" class="sk-btn sk-btn-primary flex-auto" @click="markSameProblem">Siguiente nivel</button>
          <button v-else type="button" class="sk-btn sk-btn-primary flex-auto" :disabled="!proposedChanges.length" data-aplicar @click="applyRemedy">Aplicar y probar</button>
        </div>
      </div>
    </template>

    <!-- ── 3. Comprobación ─────────────────────────────────────────────── -->
    <template v-else-if="step === 'verify'">
      <div class="flex flex-col items-center gap-3 text-center">
        <Disco color="#1ed760" class="h-28 w-28 animate-spin [animation-duration:6s] motion-reduce:animate-none" />
        <h3 class="text-xl font-black leading-tight tracking-[-0.02em] text-white">Pon ahora tu playlist</h3>
        <p class="max-w-sm text-sm font-semibold leading-snug text-slate-400">Déjala sonar al menos una vuelta entera y fíjate en los cambios de canción.</p>
      </div>
      <div class="grid grid-cols-3 gap-2 max-[359px]:grid-cols-1">
        <button v-for="r in RESPUESTAS" :key="r.texto" type="button" class="flex min-w-0 flex-col items-center gap-2.5 rounded-3xl bg-white/[0.07] px-1.5 py-4 text-center transition-colors hover:bg-white/[0.11]" :data-respuesta="r.id" @click="r.accion"><Tesela :tono="r.tono"><Icono :name="r.icono" /></Tesela><span class="text-sm font-extrabold leading-tight text-white">{{ r.texto }}</span></button>
      </div>
      <p class="text-center text-[13px] font-semibold text-slate-400">Intentos en esta prueba: {{ attempts.length }}</p>
    </template>

    <!-- ── 4. Guardado ─────────────────────────────────────────────────── -->
    <template v-else-if="step === 'save'">
      <div class="flex items-center gap-4 rounded-3xl bg-brand-400/[0.14] p-4">
        <Tesela tam="l"><MacroIcon name="guardar" /></Tesela>
        <div class="min-w-0 flex-1">
          <p class="text-base font-extrabold leading-tight text-white">{{ lastAttempt?.symptomTitle || 'Ajuste a mano' }}</p>
          <p class="mt-1 text-sm font-semibold leading-snug text-slate-300">{{ lastAttempt?.summary }}</p>
          <p class="mt-1 text-[13px] font-semibold text-slate-400">{{ attempts.length }} {{ attempts.length === 1 ? 'intento' : 'intentos' }}, {{ nowLabel }}</p>
        </div>
      </div>
      <label class="block">
        <span class="text-[15px] font-extrabold text-white">Ponle nombre a este ajuste</span>
        <input v-model="presetName" type="text" maxlength="48" :placeholder="defaultPresetName" class="sk-input mt-2 w-full" @keyup.enter="onSave">
      </label>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="sk-btn sk-btn-ghost flex-auto" @click="step = 'diagnose'">Seguir ajustando</button>
        <button type="button" class="sk-btn sk-btn-primary flex-auto" data-guardar-ajuste @click="onSave">Guardar</button>
      </div>
    </template>

    <!-- ── Final ───────────────────────────────────────────────────────── -->
    <template v-else-if="step === 'done'">
      <div class="flex flex-col items-center gap-3 py-2 text-center">
        <Aro class="w-32" :valor="100"><MacroIcon name="guardar" class="h-16 w-16 text-brand-400" /></Aro>
        <p class="text-xl font-black leading-tight tracking-[-0.02em] text-white [overflow-wrap:anywhere]">«{{ savedPreset?.name }}» guardado</p>
        <p class="text-sm font-semibold leading-snug text-slate-400">{{ savedPreset?.fix?.symptomTitle || 'Ajuste a mano' }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="sk-btn sk-btn-ghost flex-auto" @click="step = 'diagnose'">Arreglar otra cosa</button>
        <button type="button" class="sk-btn sk-btn-primary flex-auto" @click="onExit">Terminar</button>
      </div>
    </template>

    <!-- ── Ajustes guardados ─────────────────────────────────────────────── -->
    <div v-if="presets.length" data-ajustes-guardados>
      <h3 class="sk-title">Tus ajustes guardados <span class="text-slate-400">{{ presets.length }}</span></h3>
      <ul class="mt-3 flex flex-col gap-2.5">
        <li v-for="preset in presets" :key="preset.id" class="flex flex-wrap items-center gap-2 rounded-3xl bg-white/[0.06] p-3">
          <div class="min-w-0 flex-1 basis-40 pl-1">
            <p class="text-[15px] font-bold leading-tight text-white [overflow-wrap:anywhere]">{{ preset.name }}</p>
            <p class="mt-0.5 text-[13px] font-semibold leading-snug text-slate-400">{{ formatDate(preset.savedAt) }}<template v-if="preset.fix">. Arregló: {{ preset.fix.symptomTitle }}</template></p>
          </div>
          <button type="button" class="sk-btn sk-btn-ghost sk-btn-sm" @click="applyPreset(preset.id)">Aplicar</button>
          <button type="button" class="sk-redondo" :aria-label="`Borrar ${preset.name}`" @click="deletePreset(preset.id)"><MacroIcon name="vaciar" class="h-5 w-5" /></button>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import Sintoma from '@/components/calibracion/Sintoma.vue'
import GrupoIcono from '@/components/grupos/GrupoIcono.js'
import MacroIcon from '@/components/MacroIcon.vue'
import Aro from '@/components/visual/Aro.vue'
import Disco from '@/components/visual/Disco.vue'
import Icono from '@/components/visual/Icono.vue'
import Tesela from '@/components/visual/Tesela.vue'
import { useCalibrationWizard } from '@/composables/useCalibrationWizard'

const props = defineProps({
  /** Problemas ya marcados antes de empezar. */
  iniciales: { type: Array, default: () => [] }
})
const emit = defineEmits(['close'])

const STEP_LABELS = ['Preparar', 'Elegir', 'Probar', 'Guardar']
const PREPARAR = [
  { icono: 'macro:playlist', tono: 'violet' },
  { icono: 'macro:actualizar', tono: 'sky' },
  { icono: 'feature:salto', tono: 'brand' }
]

const {
  available, step, stepIndex, symptomIds, selectedSymptoms, symptoms,
  comboNote, conflicts, remedy, tier, hasStrongerRemedy, proposedChanges,
  attempts, testActive, testChecklist, savedPreset, presets, backupCheckpoint,
  saveBackupCheckpoint, startTest, selectSymptom, applyRemedy, markSolved,
  markSameProblem, markOtherProblem, savePreset, applyPreset, deletePreset, finish
} = useCalibrationWizard()

const RESPUESTAS = [
  { id: 'bien', texto: 'Arreglado', icono: 'macro:guardar', tono: 'brand', accion: markSolved },
  { id: 'igual', texto: 'Sigue igual', icono: 'macro:actualizar', tono: 'amber', accion: markSameProblem },
  { id: 'otro', texto: 'Ahora pasa otra cosa', icono: 'ajuste:alerta', tono: 'rose', accion: markOtherProblem }
]
const porQue = ref(false)

/** Empieza con lo que ya se había marcado en la pantalla anterior. */
async function empezar () {
  await startTest()
  for (const id of props.iniciales) selectSymptom(id)
}

const presetName = ref('')
const backupName = ref('')
const warnNoBackup = ref(false)

const lastAttempt = computed(() => attempts.value[attempts.value.length - 1] || null)
const nowLabel = computed(() => new Date().toLocaleString('es-ES'))
const defaultPresetName = computed(() => (
  lastAttempt.value ? lastAttempt.value.symptomTitle.slice(0, 48) : 'Calibración'
))

function formatDate (iso) {
  const d = new Date(iso || 0)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('es-ES')
}

function formatConflictValue (value) {
  if (typeof value === 'boolean') return value ? 'sí' : 'no'
  return String(value ?? '—')
}

function clearSymptoms () {
  for (const item of [...symptomIds.value]) selectSymptom(item)
}

async function onSaveBackup () {
  await saveBackupCheckpoint(backupName.value)
  backupName.value = ''
  warnNoBackup.value = false
}

/** Primer intento de arrancar: si no hay copia, se insiste antes de seguir. */
function onStart () {
  if (!backupCheckpoint.value) {
    warnNoBackup.value = true
    return
  }
  empezar()
}

async function onSaveBackupAndStart () {
  await onSaveBackup()
  await empezar()
}

function onSave () {
  savePreset(presetName.value || defaultPresetName.value)
  presetName.value = ''
}

async function onExit () {
  // Los parámetros aprobados se conservan; el intervalo forzado para la prueba
  // vuelve al que el usuario tenía, que es lo que él espera de verdad.
  await finish({ keepEngine: true, keepFeature: false })
  emit('close')
}
</script>
