<template>
  <div class="rounded-3xl bg-white/[0.05] p-4 max-[359px]:p-3" data-borrar-datos>
    <h3 class="text-base font-extrabold leading-tight text-white">Borrar todos mis datos</h3>
    <p class="mb-4 mt-1 text-[13px] font-semibold leading-snug text-slate-400">Skippify queda como recién instalada: sin historial, macros, ajustes, grupos ni cuenta de Spotify.</p>
    <button v-if="!confirmando" type="button" class="sk-btn sk-btn-danger w-full" @click="confirmando = true">Borrar todos mis datos</button>
    <div v-else class="flex flex-col gap-3 rounded-3xl bg-rose-500/[0.14] p-4">
      <p class="text-sm font-semibold leading-snug text-rose-100">No se puede deshacer. También sales de tus grupos y la app se cierra al terminar. Las copias que hayas guardado como archivo se conservan.</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="sk-btn sk-btn-ghost flex-1" :disabled="ocupado" @click="confirmando = false">Cancelar</button>
        <button type="button" class="sk-btn flex-1 whitespace-nowrap bg-rose-400 text-tinta hover:bg-rose-300" :disabled="ocupado" data-borrar-confirmar @click="borrarTodo">{{ ocupado ? 'Borrando…' : 'Borrar todo' }}</button>
      </div>
    </div>
    <p v-if="error" class="mt-3 text-sm font-semibold leading-snug text-rose-200 [overflow-wrap:anywhere]" role="alert">{{ error }}</p>
  </div>
</template>

<script setup>
/** Borrado completo, con confirmación. Google Play lo pide a las apps que guardan datos personales. */
import { ref } from 'vue'
import { useBorrarDatos } from '@/composables/useBorrarDatos'

const { ocupado, error, borrarTodo } = useBorrarDatos()
const confirmando = ref(false)
</script>
