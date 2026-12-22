<template>
  <SeccionGrupo v-if="datos" :titulo="`Wrapped del grupo: ${datos.mes}`" :detalle="`${datos.miembros} miembros, ${datos.escuchas.toLocaleString('es-ES')} canciones`" data-seccion="wrapped">
    <template #icono><GrupoIcono name="disc" class="h-5 w-5" /></template>
    <p class="mt-3 text-3xl font-extrabold leading-none tabular-nums text-white">{{ formatearHoras(datos.minutos) }}</p>
    <dl class="mt-3 grid gap-2 sm:grid-cols-2">
      <div v-for="c in cifras" :key="c.rotulo" class="sk-well min-w-0 px-3 py-2.5">
        <dt class="text-[11px] text-slate-500">{{ c.rotulo }}</dt>
        <dd class="sk-clamp-2 mt-0.5 text-sm font-bold text-white">{{ c.valor }}</dd>
        <dd v-if="c.dato" class="mt-0.5 truncate text-[11px] text-slate-400">{{ c.dato }}</dd>
      </div>
    </dl>
    <button type="button" class="sk-btn sk-btn-primary sk-btn-sm mt-3" :disabled="ocupado" data-compartir-wrapped @click="compartir">
      <GrupoIcono name="share" class="h-4 w-4" />{{ ocupado ? 'Preparando…' : 'Compartir imagen' }}
    </button>
  </SeccionGrupo>
</template>

<script setup>
/** El mes cerrado del grupo, con una imagen vertical para compartir. */
import { computed, ref } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import GrupoIcono from './GrupoIcono.js'
import { formatearHoras } from '@/lib/gruposResumen'
import { useAviso } from '@/composables/useAviso'
import { cifrasWrappedGrupo } from '@/lib/wrappedGrupo'

const props = defineProps({
  nombre: { type: String, required: true },
  datos: { type: Object, default: null }
})
const { avisar } = useAviso()
const ocupado = ref(false)
const cifras = computed(() => cifrasWrappedGrupo(props.datos))

async function compartir () {
  ocupado.value = true
  try {
    const [{ dibujarWrappedGrupo }, { compartirPng }] = await Promise.all([import('@/lib/wrappedGrupo'), import('@/lib/compartirImagen')])
    const canvas = document.createElement('canvas')
    dibujarWrappedGrupo(canvas, props.nombre, props.datos)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('sin imagen')
    const r = await compartirPng(blob, `skippify-grupo-${props.datos.clave}.png`, { titulo: `Wrapped de ${props.nombre}`, texto: `Lo que hemos escuchado en ${props.datos.mes}` })
    if (r.estado === 'guardado') avisar(`Imagen guardada en ${r.ruta}.`)
    else if (r.estado === 'descargado') avisar('Imagen descargada.')
  } catch {
    avisar('No se ha podido crear la imagen.', { error: true })
  } finally {
    ocupado.value = false
  }
}
</script>
