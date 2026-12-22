/**
 * «Lo que sonaba hace un año»: la misma semana (de lunes a domingo) o el mismo
 * día del año pasado, en hora local. Cálculo puro.
 */
import { inicioDelHistorial, recorrerHistorial } from '@/lib/historialSpotify'
import { artistaPrincipalTexto } from '@/lib/descubrimientos'
import { normalizarTema } from '@/lib/temas'

const MS_DIA = 86400000
export const MODOS = ['semana', 'dia']

/** Tramo del año pasado que corresponde a `ahora`: { desde, hasta } en ms (hasta excluido). */
export function ventanaHaceUnAno (ahora = Date.now(), modo = 'semana') {
  const d = new Date(ahora)
  const dia = new Date(d.getFullYear() - 1, d.getMonth(), d.getDate())
  if (modo === 'dia') {
    return { desde: dia.getTime(), hasta: new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1).getTime() }
  }
  const lunes = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - ((dia.getDay() + 6) % 7))
  return {
    desde: lunes.getTime(),
    hasta: new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 7).getTime()
  }
}

/** «22 de diciembre de 2025» o «22 al 28 de diciembre de 2025». */
export function etiquetaVentana ({ desde, hasta }) {
  const a = new Date(desde)
  const b = new Date(hasta - 1)
  const mes = d => d.toLocaleDateString('es-ES', { month: 'long' })
  const fin = `${b.getDate()} de ${mes(b)} de ${b.getFullYear()}`
  if (hasta - desde < 1.5 * MS_DIA) return fin
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} al ${fin}`
  const anio = a.getFullYear() === b.getFullYear() ? '' : ` de ${a.getFullYear()}`
  return `${a.getDate()} de ${mes(a)}${anio} al ${fin}`
}

/**
 * estado: 'sin-historial' (no llega tan atrás), 'sin-escuchas' (llega, pero en
 * ese tramo no sonó nada) o 'listo'.
 */
export function calcularHaceUnAno (eventos, importado, ahora = Date.now(), modo = 'semana') {
  const v = ventanaHaceUnAno(ahora, modo)
  const base = { modo, ...v, etiqueta: etiquetaVentana(v), minutos: 0, escuchas: 0, artista: null, canciones: [], sigue: null }
  const inicio = inicioDelHistorial(eventos, importado)
  if (inicio === null || inicio >= v.hasta) return { ...base, estado: 'sin-historial' }

  const temas = new Map()
  const artistas = new Map()
  let ms = 0
  let escuchas = 0
  recorrerHistorial(eventos, importado, (t, clave, titulo, artista, msT, salto, id) => {
    ms += msT
    if (salto) return
    escuchas += 1
    const c = temas.get(clave)
    if (c) c.n += 1
    else temas.set(clave, { clave, titulo, artista, n: 1, uri: id ? `spotify:track:${id}` : '' })
    const nombre = artistaPrincipalTexto(artista)
    const k = normalizarTema(nombre)
    const a = artistas.get(k)
    if (a) a.n += 1
    else artistas.set(k, { nombre, n: 1 })
  }, v)
  if (!escuchas) return { ...base, estado: 'sin-escuchas' }

  const canciones = [...temas.values()].sort((a, b) => b.n - a.n || a.titulo.localeCompare(b.titulo, 'es'))
  const recientes = new Set()
  recorrerHistorial(eventos, importado, (t, clave, a, b, c, salto) => { if (!salto) recientes.add(clave) },
    { desde: ahora - 7 * MS_DIA, hasta: ahora + 3600000 })
  return {
    ...base,
    estado: 'listo',
    minutos: Math.round(ms / 60000),
    escuchas,
    artista: [...artistas.values()].sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'))[0],
    canciones,
    sigue: canciones.find(c => recientes.has(c.clave)) || null
  }
}
