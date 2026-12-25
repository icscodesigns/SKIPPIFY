/**
 * Cómo se dibuja cada pieza de una macro (origen, acción y destino): icono con el
 * prefijo de su juego (ver visual/Icono.vue), color de su tesela y nombre corto,
 * el que cabe debajo del icono. Los textos largos siguen en useMacros.js.
 */
export const ORIGENES = {
  current_track: { icono: 'macro:actual', tono: 'sky', corto: 'Lo que suena' },
  manual: { icono: 'macro:manual', tono: 'violet', corto: 'Cuando pulse' },
  playlist_new: { icono: 'macro:novedades', tono: 'amber', corto: 'Novedades de playlist' },
  playlist_all: { icono: 'macro:playlist', tono: 'brand', corto: 'Playlist entera' },
  recently_played: { icono: 'macro:reciente', tono: 'rose', corto: 'Recientes' },
  liked_new: { icono: 'macro:megusta', tono: 'rose', corto: 'Nuevos me gusta' },
  top_tracks: { icono: 'macro:top', tono: 'amber', corto: 'Mi top' },
  after_plays: { icono: 'macro:escuchas', tono: 'violet', corto: 'Tras N escuchas' },
  olvidadas: { icono: 'macro:reiniciar', tono: 'sky', corto: 'Olvidadas' },
  hace_un_ano: { icono: 'grupo:calendar', tono: 'brand', corto: 'Hace un año' },
  grupo_himnos: { icono: 'grupo:users', tono: 'rose', corto: 'Himnos del grupo' },
  grupo_numero1: { icono: 'stat:artista', tono: 'amber', corto: 'Nº 1 de amigos' }
}

export const ACCIONES = {
  copy: { icono: 'macro:copiar', corto: 'Copiar' },
  move: { icono: 'macro:mover', corto: 'Mover' },
  remove: { icono: 'macro:eliminar', corto: 'Eliminar' },
  remove_from_source: { icono: 'macro:vaciar', corto: 'Quitar' },
  queue: { icono: 'macro:cola', corto: 'A la cola' }
}

export const DESTINOS = {
  playlist: { icono: 'macro:playlist', tono: 'rose', corto: 'Una playlist' },
  new_playlist: { icono: 'macro:nueva', tono: 'brand', corto: 'Playlist nueva' },
  liked: { icono: 'macro:megusta', tono: 'rose', corto: 'Me gusta' },
  queue: { icono: 'macro:cola', tono: 'sky', corto: 'La cola' }
}

const HUECO = { icono: 'macro:mas', tono: 'slate', corto: '', vacio: true }

/** Las tres piezas de una macro o de un borrador, con el nombre de sus playlists si los tiene. */
export function piezasDe (macro) {
  const { source, action, target } = macro || {}
  const origen = ORIGENES[source?.type]
  const accion = ACCIONES[action?.type]
  let destino = DESTINOS[target?.type]
  // Sin destino propio: la cola lo es; «quitar» deja las canciones fuera del origen.
  if (action?.type === 'queue') destino = DESTINOS.queue
  if (action?.type === 'remove_from_source') destino = { icono: 'macro:eliminar', tono: 'rose', corto: 'Fuera' }

  let nombreOrigen = origen?.corto
  if (source?.type === 'after_plays') nombreOrigen = `${source.plays} escuchas en ${source.windowDays} días`
  else if (source?.playlistName) nombreOrigen = source.playlistName
  const nombreDestino = target?.playlistName || (target?.type === 'new_playlist' && target.newPlaylistName) || destino?.corto
  return {
    origen: origen ? { ...origen, nombre: nombreOrigen } : { ...HUECO, nombre: '¿Qué?' },
    accion: accion ? { ...accion, nombre: accion.corto } : { ...HUECO, nombre: '¿Cómo?' },
    destino: destino ? { ...destino, nombre: nombreDestino } : { ...HUECO, nombre: '¿Dónde?' }
  }
}
