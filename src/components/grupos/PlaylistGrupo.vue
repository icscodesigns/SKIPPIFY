<template>
  <SeccionGrupo v-if="p?.activa || esAdmin" titulo="Playlist del grupo" :detalle="detalle" data-seccion="playlist">
    <template #icono><MacroIcon name="playlist" class="h-5 w-5" /></template>
    <template v-if="esAdmin && p?.activa" #fin>
      <button type="button" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-slate-200 hover:bg-white/[0.16]" :aria-expanded="ajustes" aria-label="Ajustes de la playlist del grupo" data-ajustes-playlist @click="ajustes = !ajustes">
        <GrupoIcono name="pencil" class="h-4 w-4" />
      </button>
    </template>

    <!-- Sin crear: sólo el administrador la ve, para activarla. -->
    <template v-if="!p?.activa">
      <p class="mt-3 text-xs leading-relaxed text-slate-300">Una playlist con lo más escuchado por cada miembro, que cambia sola cada lunes. Se crea en tu cuenta y es pública, para que todos la puedan abrir.</p>
      <BotonSpotify class="mt-3" :id="`pl-${grupoId}`" principal etiqueta="Crear la playlist del grupo" @accion="activar">
        <template #icono><MacroIcon name="nueva" class="h-4 w-4 shrink-0" /></template>
      </BotonSpotify>
    </template>

    <template v-else>
      <p v-if="p.huerfana" class="mt-3 rounded-lg bg-amber-400/[0.14] px-3 py-2 text-xs leading-relaxed text-amber-100">
        Quien la mantenía ya no está en el grupo. {{ esAdmin ? 'Elige a otra persona en los ajustes.' : 'Un administrador tiene que elegir a otra persona.' }}
      </p>
      <div v-else-if="p.laMantengoYo && !p.acepto" class="mt-3 rounded-lg bg-brand-400/[0.12] px-3 py-2.5" data-pedir-permiso>
        <p class="text-xs leading-relaxed text-slate-200">El administrador te ha elegido para mantenerla. Se creará una playlist pública en tu cuenta de Spotify y Skippify la renovará cada lunes.</p>
        <BotonSpotify class="mt-2" :id="`pl-${grupoId}`" principal etiqueta="Crearla en mi cuenta" @accion="aceptar" />
      </div>
      <p v-else-if="p.laMantengoYo && !conectada" class="mt-3 text-xs leading-relaxed text-amber-100">Tu cuenta de Spotify no está vinculada: no se puede renovar hasta que la vincules.</p>
      <p v-else-if="p.laMantengoYo && p.fallo && !renovando" class="mt-3 text-xs leading-relaxed text-amber-100">No se ha podido renovar. Se vuelve a intentar solo dentro de un rato.</p>

      <div v-if="ajustes && esAdmin" class="mt-3 space-y-3 rounded-xl bg-black/25 p-3" data-panel-ajustes>
        <fieldset class="min-w-0">
          <legend class="text-[11px] font-bold text-slate-300">Canciones por miembro</legend>
          <div class="mt-1.5 flex flex-wrap gap-1.5">
            <button v-for="n in POR_MIEMBRO" :key="n" type="button" class="sk-btn sk-btn-sm" :class="p.porMiembro === n ? 'sk-btn-primary' : 'sk-btn-ghost'" :aria-pressed="p.porMiembro === n" :disabled="guardando" @click="cambiar({ porMiembro: n })">{{ n }}</button>
          </div>
        </fieldset>
        <fieldset class="min-w-0">
          <legend class="text-[11px] font-bold text-slate-300">Al renovar cada lunes</legend>
          <div class="mt-1.5 flex flex-wrap gap-1.5">
            <button type="button" class="sk-btn sk-btn-sm" :class="p.alRenovar === 'sustituir' ? 'sk-btn-primary' : 'sk-btn-ghost'" :aria-pressed="p.alRenovar === 'sustituir'" :disabled="guardando" @click="cambiar({ alRenovar: 'sustituir' })">Sustituir</button>
            <button type="button" class="sk-btn sk-btn-sm" :class="p.alRenovar === 'guardar' ? 'sk-btn-primary' : 'sk-btn-ghost'" :aria-pressed="p.alRenovar === 'guardar'" :disabled="guardando" data-guardar-aparte @click="cambiar({ alRenovar: 'guardar' })">Guardar la anterior aparte</button>
          </div>
        </fieldset>
        <label class="block">
          <span class="text-[11px] font-bold text-slate-300">La mantiene</span>
          <select class="sk-input mt-1.5 w-full text-xs" :value="p.huerfana ? '' : p.mantiene" :disabled="guardando" data-mantiene @change="cambiar({ mantiene: $event.target.value })">
            <option v-if="p.huerfana" value="" disabled>Elige a alguien</option>
            <option v-for="m in miembros" :key="m.id" :value="m.id">{{ m.nombre }}{{ m.yo ? ' (tú)' : '' }}</option>
          </select>
          <span class="mt-1 block text-[11px] leading-relaxed text-slate-500">Si cambias de persona, se crea otra playlist en su cuenta cuando acepte.</span>
        </label>
        <button type="button" class="sk-btn sk-btn-danger sk-btn-sm" :disabled="guardando" @click="cambiar({ activa: false })">Dejar de renovarla</button>
      </div>

      <div v-if="p.estado" class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="sk-btn sk-btn-primary sk-btn-sm" data-abrir-playlist @click="abrirEnlace(enlacePlaylist(p.estado.id))">Abrir en Spotify</button>
        <BotonSpotify v-if="!p.laMantengoYo" :id="`seguir-${grupoId}`" etiqueta="Guardar en mi biblioteca" @accion="seguirPlaylist(p.estado.id, `seguir-${grupoId}`)" />
      </div>
      <p v-else-if="renovando" class="mt-3 text-xs text-slate-300">Buscando las canciones en Spotify…</p>
      <p v-else-if="!p.laMantengoYo && !p.huerfana" class="mt-3 text-xs leading-relaxed text-slate-400">Se creará cuando {{ p.mantieneNombre || 'quien la mantiene' }} abra Skippify con su cuenta vinculada.</p>

      <template v-if="p.canciones.length">
        <h4 class="mt-4 text-xs font-bold text-slate-200">{{ p.canciones.length }} {{ p.canciones.length === 1 ? 'canción' : 'canciones' }} de la semana del {{ fecha(p.semana) }}</h4>
        <ol class="mt-2 space-y-1.5">
          <FilaTema v-for="(c, i) in p.canciones.slice(0, todas ? 100 : 5)" :key="c.clave" :puesto="i + 1" :titulo="c.track" :artista="c.artist">
            <Avatares :personas="c.de.map(nombre => ({ nombre }))" />
          </FilaTema>
        </ol>
        <button v-if="p.canciones.length > 5" type="button" class="sk-btn sk-btn-ghost sk-btn-sm mt-2" :aria-expanded="todas" @click="todas = !todas">{{ todas ? 'Ver menos' : 'Ver todas' }}</button>
      </template>
      <p v-else class="mt-3 text-xs text-slate-400">Nadie del grupo escuchó nada esa semana.</p>
    </template>
  </SeccionGrupo>
</template>

<script setup>
/** Playlist del grupo: qué lleva, quién la mantiene y cuándo se renueva. */
import { computed, ref } from 'vue'
import SeccionGrupo from './SeccionGrupo.vue'
import Avatares from './Avatares.vue'
import GrupoIcono from './GrupoIcono.js'
import FilaTema from '@/components/FilaTema.vue'
import MacroIcon from '@/components/MacroIcon.vue'
import BotonSpotify from '@/components/BotonSpotify.vue'
import { useLocalLeague } from '@/composables/useLocalLeague'
import { useAccionesSpotify } from '@/composables/useAccionesSpotify'
import { useAviso } from '@/composables/useAviso'
import { POR_MIEMBRO } from '@/lib/playlistGrupo'
import { enlacePlaylist } from '@/lib/spotifyTemas'
import { abrirEnlace } from '@/lib/enlaces'

const props = defineProps({
  grupoId: { type: String, required: true },
  esAdmin: { type: Boolean, default: false },
  /** [{ id, nombre, yo }] */
  miembros: { type: Array, default: () => [] }
})
const { playlists, renovandoPlaylist, configurarPlaylist, aceptarPlaylist, renovarPlaylist, error } = useLocalLeague()
const { conectada, hacer, seguirPlaylist } = useAccionesSpotify()
const { avisar } = useAviso()

const p = computed(() => playlists[props.grupoId] || null)
const renovando = computed(() => renovandoPlaylist.value === props.grupoId)
const ajustes = ref(false)
const todas = ref(false)
const guardando = ref(false)

const fecha = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const detalle = computed(() => {
  if (!p.value?.activa) return 'El top de cada miembro, renovado cada lunes'
  const cuando = new Date(p.value.proxima).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return `Próxima renovación: ${cuando}${p.value.mantieneNombre ? `. La mantiene ${p.value.laMantengoYo ? 'tu cuenta' : p.value.mantieneNombre}` : ''}`
})

const contarRenovada = ok => { if (ok) avisar('Playlist del grupo creada.') }

const activar = () => hacer(`pl-${props.grupoId}`, async () => {
  if (!await configurarPlaylist(props.grupoId, { activa: true, mantiene: props.miembros.find(m => m.yo)?.id })) {
    avisar(error.value || 'No se ha podido crear.', { error: true })
    return
  }
  contarRenovada(await renovarPlaylist(props.grupoId))
}, { scope: 'playlist' })

const aceptar = () => hacer(`pl-${props.grupoId}`, async () => contarRenovada(await aceptarPlaylist(props.grupoId)), { scope: 'playlist' })

async function cambiar (cambios) {
  guardando.value = true
  try {
    if (!await configurarPlaylist(props.grupoId, cambios)) return avisar(error.value || 'No se ha podido guardar.', { error: true })
    if (cambios.activa === false) { ajustes.value = false; return avisar('La playlist se queda como está y ya no se renovará.') }
    // El tamaño se aplica ya a la de esta semana, si la mantiene esta cuenta.
    if (cambios.porMiembro && conectada.value) await hacer(`pl-${props.grupoId}`, () => renovarPlaylist(props.grupoId, { forzar: true }), { scope: 'playlist' })
    avisar('Ajustes guardados.')
  } finally {
    guardando.value = false
  }
}
</script>
