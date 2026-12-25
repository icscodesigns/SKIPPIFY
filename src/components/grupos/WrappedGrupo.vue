<template>
  <section v-if="datos" class="flex flex-col gap-4 rounded-card bg-brand-400 p-5 text-tinta max-[359px]:p-4" data-seccion="wrapped">
    <div>
      <h3 class="text-xl font-black leading-tight tracking-[-0.02em]">Vuestro {{ datos.mes }}</h3>
      <p class="mt-2 text-[40px] font-black leading-none tracking-[-0.04em] tabular-nums">{{ formatearHoras(datos.minutos) }}</p>
      <p class="mt-1.5 text-sm font-bold">{{ datos.escuchas.toLocaleString('es-ES') }} canciones entre {{ datos.miembros }}</p>
    </div>
    <dl class="grid grid-cols-2 gap-2 max-[359px]:grid-cols-1">
      <div v-for="c in cifras" :key="c.rotulo" class="min-w-0 rounded-[20px] bg-[#101113] p-3.5 text-white last:odd:col-span-full">
        <dt class="text-[13px] font-bold leading-tight text-slate-400">{{ c.rotulo }}</dt>
        <dd class="sk-clamp-2 mt-1.5 text-base font-extrabold leading-tight [overflow-wrap:anywhere]">{{ c.valor }}</dd>
        <dd v-if="c.dato" class="mt-1 text-[13px] font-semibold leading-tight text-slate-400">{{ c.dato }}</dd>
      </div>
    </dl>
    <button type="button" class="sk-btn w-full bg-[#101113] text-white hover:bg-black" :disabled="ocupado" data-compartir-wrapped @click="compartir">
      <GrupoIcono name="share" class="h-5 w-5" />{{ ocupado ? 'Preparando…' : 'Compartir imagen' }}
    </button>
  </section>
</template>

<script setup>
/** El mes cerrado del grupo, con una imagen vertical para compartir. */
import { computed, ref } from 'vue'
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
    const [{ dibujarWrappedGrupo }, { compartirPng }, { cargarFuente }] = await Promise.all([
      import('@/lib/wrappedGrupo'), import('@/lib/compartirImagen'), import('@/lib/wrappedImagen')
    ])
    await cargarFuente()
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
