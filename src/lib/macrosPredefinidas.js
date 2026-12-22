/**
 * Macros listas para usar: un toque y quedan creadas, como cualquier otra (se
 * pueden editar, pausar o borrar).
 *
 * `pide: 'playlist'` no se puede crear a ciegas (hay que elegir la playlist): abre el
 * asistente ya relleno. `grupo` necesita estar en algún grupo. `boton` se ofrece
 * al botón de los auriculares.
 */
const nueva = nombre => ({ type: 'new_playlist', playlistId: '', playlistName: '', newPlaylistName: nombre })

export const MACROS_PREDEFINIDAS = [
  {
    id: 'enganches',
    nombre: 'Enganches',
    icono: 'escuchas',
    detalle: 'La canción que oyes 3 veces en una semana va a una playlist.',
    source: { type: 'after_plays', plays: 3, windowDays: 7 },
    action: 'copy',
    target: nueva('Enganches')
  },
  {
    id: 'megusta-auto',
    nombre: 'Me gusta automático',
    icono: 'megusta',
    detalle: 'La que oyes 5 veces en un mes se guarda en Tus me gusta.',
    source: { type: 'after_plays', plays: 5, windowDays: 30 },
    action: 'copy',
    target: { type: 'liked' }
  },
  {
    id: 'boton-favoritos',
    nombre: 'Botón de favoritos',
    icono: 'manual',
    detalle: 'Mantén pulsado el botón de los auriculares y guarda la que suena.',
    source: { type: 'manual' },
    action: 'copy',
    target: { type: 'liked' },
    boton: true
  },
  {
    id: 'para-luego',
    nombre: 'Para luego',
    icono: 'nueva',
    detalle: 'Aparta la canción que suena en una playlist cuando tú lo pidas.',
    source: { type: 'manual' },
    action: 'copy',
    target: nueva('Para luego')
  },
  {
    id: 'top-a-mano',
    nombre: 'Mi top siempre a mano',
    icono: 'top',
    detalle: 'Tus más escuchadas según Spotify, siempre juntas.',
    source: { type: 'top_tracks' },
    action: 'copy',
    target: nueva('Mi top')
  },
  {
    id: 'buzon',
    nombre: 'Buzón de amigos',
    icono: 'novedades',
    detalle: 'Lo que añadan a una playlist compartida entra en tu cola.',
    source: { type: 'playlist_new' },
    action: 'queue',
    target: null,
    pide: 'playlist'
  },
  {
    id: 'olvidadas',
    nombre: 'Olvidadas',
    icono: 'reciente',
    detalle: 'Cada lunes, 20 canciones que oías mucho y ya no pones.',
    source: { type: 'olvidadas' },
    action: 'copy',
    target: nueva('Olvidadas de la semana')
  },
  {
    id: 'tal-dia',
    nombre: 'Tal día como hoy',
    icono: 'playlist',
    detalle: 'Cada lunes, lo que escuchabas esa misma semana hace un año.',
    source: { type: 'hace_un_ano' },
    action: 'copy',
    target: nueva('Tal día como hoy')
  },
  {
    id: 'himnos',
    nombre: 'Himnos del grupo',
    icono: 'actual',
    detalle: 'Cada lunes, las canciones que oyen 3 o más de tu grupo.',
    source: { type: 'grupo_himnos' },
    action: 'copy',
    target: nueva('Himnos del grupo'),
    grupo: true
  },
  {
    id: 'me-falta',
    nombre: 'Lo que me falta',
    icono: 'cola',
    detalle: 'A tu cola, la nº 1 de cada amigo que aún no has oído.',
    source: { type: 'grupo_numero1' },
    action: 'queue',
    target: null,
    grupo: true
  }
]

/** Borrador listo para `createMacro` o para el asistente. */
export function borradorDe (p) {
  return {
    name: p.nombre,
    preset: p.id,
    source: { playlistId: '', playlistName: '', playlistWritable: null, ...p.source },
    action: { type: p.action },
    target: p.target ? { ...p.target } : null
  }
}
