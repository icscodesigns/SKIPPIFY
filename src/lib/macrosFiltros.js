/**
 * Filtros de una macro: qué canciones del origen se quedan fuera antes de actuar.
 *
 *   · sinMeGusta     fuera las que ya están en «Tus me gusta»;
 *   · sinOirDias     fuera las que has oído en los últimos N días (0 = no se mira);
 *   · maxPorArtista  como mucho N del mismo artista (0 = sin tope). Si van a una
 *                    playlist cuentan también las que ya hay en ella.
 *
 * El servicio aplica las mismas reglas con la app cerrada (MacroRunner.filtrarPistas).
 */
import { claveCancion, normalizarTema } from '@/lib/temas'
import { consultarGuardadas } from '@/lib/spotifyTemas'
import { leerPlaylistEntera } from '@/lib/playlistEdicion'
import { recorrerHistorial } from '@/lib/historialSpotify'

export const DIAS_SIN_OIR = [7, 30, 90]
export const MAX_ARTISTA = 5
const MS_DIA = 86400000
/** La canción que suena acaba de empezar: esa escucha no cuenta como haberla oído. */
const EN_CURSO_MS = 10 * 60000

export const SIN_FILTROS = Object.freeze({ sinMeGusta: false, sinOirDias: 0, maxPorArtista: 0 })

const UNA_CANCION = ['current_track', 'manual', 'after_plays']
const YA_MIRAN_LO_OIDO = ['recently_played', 'after_plays', 'olvidadas', 'grupo_numero1']
const esPlaylist = tipo => tipo === 'playlist' || tipo === 'new_playlist'

/** Qué filtros tienen sentido en esta macro: los demás la dejarían siempre vacía o no harían nada. */
export function filtrosPosibles (macro) {
  const origen = macro?.source?.type
  const accion = macro?.action?.type
  const destino = macro?.target?.type
  const pone = accion === 'copy' || accion === 'move' || accion === 'queue'
  return {
    sinMeGusta: origen !== 'liked_new' && !(accion === 'remove' && destino === 'liked'),
    sinOirDias: !YA_MIRAN_LO_OIDO.includes(origen),
    maxPorArtista: pone && (esPlaylist(destino) || !UNA_CANCION.includes(origen))
  }
}

/** Los filtros de la macro, validados y sin los que no le tocan. */
export function normalizarFiltros (macro) {
  const f = macro?.filtros || {}
  const puede = filtrosPosibles(macro)
  const max = Number(f.maxPorArtista)
  return {
    sinMeGusta: puede.sinMeGusta && f.sinMeGusta === true,
    sinOirDias: puede.sinOirDias && DIAS_SIN_OIR.includes(Number(f.sinOirDias)) ? Number(f.sinOirDias) : 0,
    maxPorArtista: puede.maxPorArtista && Number.isInteger(max) && max >= 1 && max <= MAX_ARTISTA ? max : 0
  }
}

export const hayFiltros = f => !!f && (f.sinMeGusta || f.sinOirDias > 0 || f.maxPorArtista > 0)

/** «fuera de Tus me gusta», «sin oír en 30 días», «máx. 2 por artista». */
export function describirFiltros (macro) {
  const f = normalizarFiltros(macro)
  return [
    f.sinMeGusta && 'fuera de Tus me gusta',
    f.sinOirDias && `sin oír en ${f.sinOirDias} días`,
    f.maxPorArtista && `máx. ${f.maxPorArtista} por artista`
  ].filter(Boolean)
}

const artistaPrincipal = artistas => normalizarTema(String(artistas || '').split(',')[0])

/**
 * Las canciones que pasan los filtros, en el mismo orden. No escribe nada.
 * Va de lo que no cuesta peticiones a lo que sí.
 */
export async function aplicarFiltros (macro, pistas, { spotify, eventos, ahora = Date.now() }) {
  const f = normalizarFiltros(macro)
  let quedan = pistas

  if (f.sinOirDias && quedan.length) {
    const oidas = new Set()
    const hasta = UNA_CANCION.includes(macro.source.type) ? ahora - EN_CURSO_MS : ahora + 1
    recorrerHistorial(eventos, null, (t, clave, titulo, artista, ms, salto) => { if (!salto) oidas.add(clave) },
      { desde: ahora - f.sinOirDias * MS_DIA, hasta })
    quedan = quedan.filter(t => !oidas.has(claveCancion(t.name, t.artists)))
  }

  if (f.sinMeGusta && quedan.length) {
    const guardadas = await consultarGuardadas(spotify, quedan.map(t => t.uri))
    quedan = quedan.filter(t => !guardadas.get(t.uri))
  }

  if (f.maxPorArtista && quedan.length) {
    const n = new Map()
    // Una playlist que se renueva entera cada semana empieza de cero.
    const seRenueva = macro.target?.type === 'new_playlist' && ['olvidadas', 'hace_un_ano', 'grupo_himnos', 'grupo_numero1'].includes(macro.source.type)
    if (esPlaylist(macro.target?.type) && macro.target.playlistId && !seRenueva) {
      for (const t of await leerPlaylistEntera(spotify, macro.target.playlistId)) {
        const a = artistaPrincipal(t.artista)
        n.set(a, (n.get(a) || 0) + 1)
      }
    }
    quedan = quedan.filter((t) => {
      const a = artistaPrincipal(t.artists)
      const van = n.get(a) || 0
      if (van >= f.maxPorArtista) return false
      n.set(a, van + 1)
      return true
    })
  }
  return quedan
}
