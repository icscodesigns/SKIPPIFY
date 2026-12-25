<template>
  <div class="flex flex-col gap-2.5 rounded-[18px] bg-white/[0.06] p-3.5" data-registro-miembro>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="min-w-0 text-sm font-semibold leading-snug text-slate-300">
        <template v-if="filas > 0">Subido {{ cuando(registro.subidoEn) }}, {{ filas }} {{ filas === 1 ? 'fila' : 'filas' }}</template>
        <template v-else>Sin registro compartido</template>
      </p>
      <!-- La versión va en claro y la ven todos los miembros del grupo. -->
      <span class="sk-chip" :title="registro?.version ? 'Versión de la app de este miembro' : 'Todavía no ha publicado su versión'">{{ registro?.version || 'sin versión' }}</span>
    </div>
    <p v-if="!filas" class="text-[13px] leading-snug text-slate-400">Cada miembro decide en Configuración si lo comparte.</p>

    <!-- En dos toques: el registro ya está en el grupo, pero así no se descarga el de otro sin querer. -->
    <template v-else>
      <p v-if="confirmando" class="text-sm font-semibold leading-snug text-amber-200" data-confirmar-descarga>
        Contiene los títulos, artistas y horas de lo que ha escuchado {{ registro.nombre }}. Guárdalo sólo si lo necesitas para revisar un fallo.
      </p>
      <div class="flex flex-wrap gap-2">
        <button v-if="confirmando" type="button" class="sk-btn sk-btn-ghost sk-btn-sm flex-1" :disabled="ocupado" @click="confirmando = false">Cancelar</button>
        <button type="button" class="sk-btn sk-btn-sm flex-1" :class="confirmando ? 'sk-btn-primary' : 'sk-btn-ghost'" :disabled="ocupado" :data-descargar="registro.id" @click="pedir">{{ ocupado ? 'Descargando…' : (confirmando ? 'Sí, descargar' : 'Descargar') }}</button>
      </div>
    </template>
    <p v-if="error" class="text-sm font-semibold text-rose-300" role="alert">{{ error }}</p>
    <p v-else-if="mensaje" class="text-sm font-semibold text-brand-300 [overflow-wrap:anywhere]">{{ mensaje }}</p>
  </div>
</template>

<script setup>
/**
 * «Registro de funcionalidad» de UN miembro, dentro de su ficha: la versión de
 * su app, cuándo subió su registro por última vez, cuántas filas tiene y la
 * descarga como JSON tras confirmarla. Se abre con el icono de
 * información de la ficha.
 *
 * Es solo presentación: la descarga la hace quien lo monta (`descargar`).
 */
import { computed, ref } from 'vue'

const props = defineProps({
  /** { id, nombre, yo, version, subidoEn, filas, total } o null si aún no se sabe nada. */
  registro: { type: Object, default: null },
  /** async (id) => ruta del fichero guardado. */
  descargar: { type: Function, required: true }
})

const confirmando = ref(false)
const error = ref('')
const mensaje = ref('')
const ocupado = ref(false)

const filas = computed(() => Number(props.registro?.filas) || 0)

function cuando (ms) {
  if (!ms) return ''
  const d = new Date(ms)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

async function pedir () {
  error.value = ''
  mensaje.value = ''
  if (!confirmando.value) {
    confirmando.value = true
    return
  }
  confirmando.value = false
  ocupado.value = true
  try {
    const ruta = await props.descargar(props.registro.id)
    mensaje.value = `Guardado en ${ruta}.`
  } catch (e) {
    error.value = (e?.message || '').toString().trim() || 'No se pudo descargar el registro.'
  } finally {
    ocupado.value = false
  }
}
</script>
