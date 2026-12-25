<template>
  <section v-if="p?.activa || esAdmin" class="sk-card flex flex-col gap-4 p-5 max-[359px]:p-4" data-seccion="playlist">
    <div class="flex items-center gap-4">
      <div class="grid w-[124px] shrink-0 grid-cols-3 gap-[5px] max-[359px]:w-[92px]" :class="p?.activa ? '' : 'opacity-40'" aria-hidden="true"><Disco v-for="(d, i) in mosaico" :key="i" :artista="d.artista" :color="d.color" class="w-full" /></div>
      <div class="flex min-w-0 flex-1 flex-col items-start gap-2">
        <h3 class="sk-title">Playlist del grupo</h3>
        <p class="text-sm font-semibold leading-snug text-slate-400 [overflow-wrap:anywhere]">{{ detalle }}</p>
        <span class="sk-chip" :title="p?.activa ? `Próxima: ${new Date(p.proxima).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}` : undefined"><MacroIcon name="actualizar" class="h-4 w-4 shrink-0" />Nueva cada lunes</span>
      </div>
    </div>

    <!-- Sin crear: sólo el administrador la ve, para activarla. -->
    <template v-if="!p?.activa">
      <p class="text-sm leading-snug text-slate-400">Se crea en tu cuenta y es pública, para que todos la puedan abrir.</p>
      <BotonSpotify class="w-full" :id="`pl-${grupoId}`" principal etiqueta="Crear la playlist" @accion="activar">
        <template #icono><MacroIcon name="nueva" class="h-5 w-5 shrink-0" /></template>
      </BotonSpotify>
    </template>

    <template v-else>
      <p v-if="p.huerfana" :class="AVISO">
        Quien la mantenía ya no está en el grupo. {{ esAdmin ? 'Elige a otra persona en los ajustes.' : 'Un administrador tiene que elegir a otra persona.' }}
      </p>
      <div v-else-if="p.laMantengoYo && !p.acepto" class="flex flex-col gap-3 rounded-[20px] bg-brand-400/[0.14] p-4" data-pedir-permiso>
        <p class="text-sm font-semibold leading-snug text-white">Te han elegido para mantenerla. Se creará una playlist pública en tu cuenta de Spotify y Skippify la renovará cada lunes.</p>
        <BotonSpotify :id="`pl-${grupoId}`" class="w-full" principal etiqueta="Crearla en mi cuenta" @accion="aceptar" />
      </div>
      <p v-else-if="p.laMantengoYo && !conectada" :class="AVISO">Tu cuenta de Spotify no está vinculada: no se puede renovar hasta que la vincules.</p>
      <p v-else-if="p.laMantengoYo && p.fallo && !renovando" :class="AVISO">No se ha podido renovar. Se vuelve a intentar solo dentro de un rato.</p>

      <div v-if="p.estado" class="flex flex-wrap gap-2">
        <button type="button" class="sk-btn sk-btn-primary min-w-max flex-1 whitespace-nowrap" data-abrir-playlist @click="abrirEnlace(enlacePlaylist(p.estado.id))"><AjusteIcon name="play" class="h-5 w-5" />Abrir en Spotify</button>
        <BotonSpotify v-if="!p.laMantengoYo" :id="`seguir-${grupoId}`" class="!min-h-[48px] !min-w-max flex-1 whitespace-nowrap" etiqueta="Guardarla" @accion="seguirPlaylist(p.estado.id, `seguir-${grupoId}`)">
          <template #icono><MacroIcon name="megusta" class="h-5 w-5 shrink-0" /></template>
        </BotonSpotify>
      </div>
      <p v-else-if="renovando" class="text-sm font-semibold text-slate-300">Buscando las canciones en Spotify…</p>
      <p v-else-if="!p.laMantengoYo && !p.huerfana" class="text-sm font-semibold leading-snug text-slate-400">Se creará cuando {{ p.mantieneNombre || 'quien la mantiene' }} abra Skippify con su cuenta vinculada.</p>

      <template v-if="p.canciones.length">
        <h4 class="text-[15px] font-extrabold leading-tight text-white">{{ p.canciones.length }} {{ p.canciones.length === 1 ? 'canción' : 'canciones' }}, semana del {{ fecha(p.semana) }}</h4>
        <ol class="space-y-3">
          <FilaTema v-for="(c, i) in p.canciones.slice(0, todas ? 100 : 4)" :key="c.clave" :puesto="i + 1" :titulo="c.track" :artista="c.artist">
            <Avatares :personas="c.de.map(nombre => ({ nombre }))" />
          </FilaTema>
        </ol>
        <button v-if="p.canciones.length > 4" type="button" class="sk-btn sk-btn-ghost sk-btn-sm self-center" :aria-expanded="todas" @click="todas = !todas">{{ todas ? 'Ver menos' : 'Ver todas' }}</button>
      </template>
      <p v-else class="text-sm font-semibold text-slate-400">Nadie del grupo escuchó nada esa semana.</p>

      <button v-if="esAdmin" type="button" class="flex min-h-[48px] w-full items-center gap-3 text-left" :aria-expanded="ajustes" data-ajustes-playlist @click="ajustes = !ajustes">
        <Tesela tono="violet" tam="s"><AjusteIcon name="ajustes" /></Tesela>
        <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">Ajustes de la playlist</span>
        <GrupoIcono name="chevron" class="h-6 w-6 shrink-0 text-slate-400 transition-transform duration-200" :class="ajustes ? 'rotate-90' : ''" />
      </button>
      <div v-if="ajustes && esAdmin" class="sk-well flex flex-col gap-4 p-4" data-panel-ajustes>
        <fieldset class="min-w-0">
          <legend class="text-[15px] font-bold text-white">Canciones por miembro</legend>
          <div class="sk-segment mt-2">
            <button v-for="n in POR_MIEMBRO" :key="n" type="button" class="sk-segment-item" :class="p.porMiembro === n ? 'sk-segment-item-active' : ''" :aria-pressed="p.porMiembro === n" :disabled="guardando" @click="cambiar({ porMiembro: n })">{{ n }}</button>
          </div>
        </fieldset>
        <div class="flex items-center gap-3">
          <span class="min-w-0 flex-1 text-[15px] font-bold leading-tight text-white">Guardar aparte la de la semana anterior</span>
          <Interruptor :model-value="p.alRenovar === 'guardar'" etiqueta="Guardar aparte la de la semana anterior" :disabled="guardando" data-guardar-aparte @update:model-value="si => cambiar({ alRenovar: si ? 'guardar' : 'sustituir' })" />
        </div>
        <label class="block">
          <span class="text-[15px] font-bold text-white">La mantiene</span>
          <select class="sk-input mt-2 w-full" :value="p.huerfana ? '' : p.mantiene" :disabled="guardando" data-mantiene @change="cambiar({ mantiene: $event.target.value })">
            <option v-if="p.huerfana" value="" disabled>Elige a alguien</option>
            <option v-for="m in miembros" :key="m.id" :value="m.id">{{ m.nombre }}{{ m.yo ? ' (tú)' : '' }}</option>
          </select>
          <span class="mt-1.5 block text-[13px] leading-snug text-slate-400">Si cambias de persona, se crea otra en su cuenta cuando acepte.</span>
        </label>
        <button type="button" class="sk-btn sk-btn-danger" :disabled="guardando" @click="cambiar({ activa: false })">Dejar de renovarla</button>
      </div>
    </template>
  </section>
</template>

<script setup>
/** Playlist del grupo: qué lleva, quién la mantiene y cuándo se renueva. */
import { computed, ref } from 'vue'
import Avatares from './Avatares.vue'
import GrupoIcono from './GrupoIcono.js'
import Tesela from '@/components/visual/Tesela.vue'
import Disco from '@/components/visual/Disco.vue'
import { PALETA } from '@/lib/colores'
import FilaTema from '@/components/FilaTema.vue'
import AjusteIcon from '@/components/AjusteIcon.vue'
import Interruptor from '@/components/visual/Interruptor.vue'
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

const AVISO = 'rounded-2xl bg-amber-400/[0.12] px-4 py-3 text-sm font-semibold leading-snug text-amber-200'
const p = computed(() => playlists[props.grupoId] || null)
const renovando = computed(() => renovandoPlaylist.value === props.grupoId)
const ajustes = ref(false)
const todas = ref(false)
const guardando = ref(false)

const fecha = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const detalle = computed(() => {
  if (!p.value?.activa) return 'Las mejores de cada uno'
  const quien = p.value.mantieneNombre && (p.value.laMantengoYo ? 'En tu cuenta' : `En la cuenta de ${p.value.mantieneNombre}`)
  return quien || 'Las mejores de cada uno'
})
/** Los nueve discos de la portada; sin canciones aún, un muestrario apagado. */
const mosaico = computed(() => {
  const suyas = (p.value?.canciones || []).slice(0, 9)
  return Array.from({ length: 9 }, (_, i) => suyas.length ? { artista: suyas[i % suyas.length].artist } : { color: PALETA[i % PALETA.length] })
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
