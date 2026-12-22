/**
 * Orígenes de macro que no salen de Spotify sino de Skippify: canciones
 * olvidadas, tu semana de hace un año y lo que suena en tus grupos.
 *
 * Cada módulo registra aquí el suyo y el motor de macros lo lee por el tipo, sin
 * importar los grupos (que a su vez importan las macros).
 * Una fuente devuelve [{ track, artist, uri? }].
 */
const fuentes = new Map()

export function registrarFuente (tipo, leer) { fuentes.set(tipo, leer) }

export async function leerFuente (tipo) {
  const leer = fuentes.get(tipo)
  return leer ? (await leer()) || [] : []
}
