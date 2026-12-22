/**
 * La playlist del grupo: una sola playlist de Spotify, en la cuenta de un miembro,
 * que se renueva cada lunes con el top de cada uno en la última semana cerrada.
 *
 * Colección `playlist` del grupo:
 *   { v: 1, t: 'config', activa, porMiembro, alRenovar, mantiene, at }  (un admin)
 *   { v: 1, t: 'estado', semana, id, total, at }                         (quien la mantiene)
 *
 * Manda la config más reciente firmada por un administrador, y sólo vale el estado
 * firmado por quien la mantiene: nadie más puede apuntar al grupo a otra playlist.
 */
import { esIdDePlaylist, asegurarPlaylist, crearPlaylist, leerPlaylist, reemplazarPlaylist, resolverUris } from '@/lib/spotifyTemas'
import { ventanaSemana } from '@/lib/localhost/escuchas'

export const COLL_PLAYLIST = 'playlist'
const VERSION = 1
export const POR_MIEMBRO = [5, 10, 15]
export const AL_RENOVAR = ['sustituir', 'guardar']
/**
 * Hora (UTC) del lunes desde la que se renueva: deja la madrugada para que los
 * demás móviles publiquen sus últimas escuchas del domingo.
 */
const HORA_RENOVAR = 6
const REINTENTO_MS = 60 * 60 * 1000

export function nuevaConfig ({ activa = true, porMiembro = 10, alRenovar = 'sustituir', mantiene }, ahora = Date.now()) {
  return {
    v: VERSION, t: 'config', activa: !!activa, mantiene,
    porMiembro: POR_MIEMBRO.includes(porMiembro) ? porMiembro : 10,
    alRenovar: AL_RENOVAR.includes(alRenovar) ? alRenovar : 'sustituir',
    at: ahora
  }
}

export const nuevoEstado = ({ semana, id, total }, ahora = Date.now()) => ({ v: VERSION, t: 'estado', semana, id, total, at: ahora })

const masNueva = (a, b) => (!a || b.hlc > a.hlc ? b : a)

/**
 * `entradas`: [{ id, persona, hlc, data }]; `personas`: Set de quienes siguen en
 * el grupo; `admins`: Set de administradores. null si no hay playlist activa.
 */
export function leerPlaylistGrupo (entradas, personas, admins) {
  let config = null
  for (const e of entradas) {
    if (e.data?.v === VERSION && e.data.t === 'config' && admins.has(e.persona) && typeof e.data.mantiene === 'string') config = masNueva(config, e)
  }
  if (!config) return null
  const c = nuevaConfig(config.data, config.data.at)
  let estado = null
  for (const e of entradas) {
    const d = e.data
    if (d?.v !== VERSION || d.t !== 'estado' || e.persona !== c.mantiene) continue
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.semana) || !esIdDePlaylist(d.id)) continue
    estado = masNueva(estado, e)
  }
  return {
    activa: c.activa,
    porMiembro: c.porMiembro,
    alRenovar: c.alRenovar,
    mantiene: c.mantiene,
    /** Quien la mantenía se ha ido: un administrador tiene que elegir a otro. */
    huerfana: !personas.has(c.mantiene),
    estado: estado ? { semana: estado.data.semana, id: estado.data.id, total: Number(estado.data.total) || 0, at: Number(estado.data.at) || 0 } : null
  }
}

/** Semana cerrada que toca tener en la playlist ahora mismo. */
export function semanaDeTurno (ahora = Date.now()) {
  // Antes de la hora de renovar del lunes sigue tocando la de antes.
  return ventanaSemana('pasada', new Date(ahora - HORA_RENOVAR * 3600 * 1000)).weekKey
}

/** Cuándo cambia: el próximo lunes a la hora de renovar. */
export function proximaRenovacion (ahora = Date.now()) {
  const lunes = Date.parse(`${ventanaSemana('actual', new Date(ahora - HORA_RENOVAR * 3600 * 1000)).weekKey}T00:00:00Z`)
  return lunes + 7 * 24 * 3600 * 1000 + HORA_RENOVAR * 3600 * 1000
}

export function tocaRenovar (playlist, yo, fallo, ahora = Date.now()) {
  if (!playlist?.activa || playlist.mantiene !== yo) return false
  if (fallo && ahora - fallo < REINTENTO_MS) return false
  return playlist.estado?.semana !== semanaDeTurno(ahora)
}

const tituloSemana = semana => new Date(`${semana}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/**
 * Crea o renueva la playlist en la cuenta de este móvil. Primero busca todas las
 * canciones y sólo entonces toca la playlist: si algo falla antes, la de la semana
 * pasada se queda como estaba. `recordar(id)` se llama en cuanto existe, para que
 * un fallo posterior no acabe creando otra; `recordarCopia(semana)`, igual con la
 * copia aparte (`copiada` es la última semana ya copiada).
 */
export async function renovar (spotify, { nombreGrupo, lista, semana, id, alRenovar, semanaAnterior, copiada = '', recordar, recordarCopia, seguir }) {
  const { uris, perdidas } = await resolverUris(spotify, lista, { seguir })
  if (!uris.length) return null
  // Pública: así la pueden abrir y guardar los demás miembros con el enlace.
  const pl = await asegurarPlaylist(spotify, id, {
    nombre: `${nombreGrupo} · Top de la semana`,
    descripcion: 'Lo más escuchado por cada miembro del grupo. Se renueva cada lunes con Skippify.',
    publica: true
  })
  recordar?.(pl.id)
  if (alRenovar === 'guardar' && !pl.nueva && semanaAnterior && semanaAnterior !== semana && semanaAnterior !== copiada) {
    const previas = await leerPlaylist(spotify, pl.id)
    if (previas.length) {
      const copia = await crearPlaylist(spotify, {
        nombre: `${nombreGrupo} · ${tituloSemana(semanaAnterior)}`,
        descripcion: `Top del grupo de la semana del ${tituloSemana(semanaAnterior)}. Creada con Skippify.`,
        publica: true
      })
      await reemplazarPlaylist(spotify, copia.id, previas)
      recordarCopia?.(semanaAnterior)
    }
  }
  await reemplazarPlaylist(spotify, pl.id, uris)
  return { id: pl.id, total: uris.length, perdidas: perdidas.length }
}
