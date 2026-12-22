/**
 * Redescubrimiento: canciones que oías mucho y llevan tiempo sin sonar.
 *
 *   · 8 escuchas o más, y ninguna en los últimos 60 días;
 *   · fuera las que sueles saltar (la mitad de las veces o más).
 *
 * La del día se elige entre las 60 más escuchadas con una semilla de la fecha:
 * la misma todo el día, otra mañana, sin guardar nada. Cálculo puro.
 */
import { recorrerHistorial } from '@/lib/historialSpotify'
import { semilla } from '@/lib/temas'

const MS_DIA = 86400000
export const MIN_ESCUCHAS = 8
export const DIAS_OLVIDO = 60
const ENTRE_LAS = 60
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Candidatas, de más a menos escuchadas: [{ clave, titulo, artista, uri, n, ultima, numeroUno }] */
export function cancionesOlvidadas (eventos, importado, ahora = Date.now()) {
  const temas = new Map()
  const porMes = new Map() // mes → Map(clave → n)
  recorrerHistorial(eventos, importado, (t, clave, titulo, artista, ms, salto, id) => {
    let c = temas.get(clave)
    if (!c) temas.set(clave, (c = { clave, titulo, artista, uri: '', n: 0, saltos: 0, ultima: 0 }))
    if (id && !c.uri) c.uri = `spotify:track:${id}`
    // Un salto también es haberla tenido delante: no está olvidada.
    if (t > c.ultima) c.ultima = t
    if (salto) { c.saltos += 1; return }
    c.n += 1
    const d = new Date(t)
    const mes = d.getFullYear() * 12 + d.getMonth()
    let m = porMes.get(mes)
    if (!m) porMes.set(mes, (m = new Map()))
    m.set(clave, (m.get(clave) || 0) + 1)
  }, { hasta: ahora + 3600000 })

  // En qué mes fue la número 1 (el más reciente, y con un mínimo para que cuente).
  const numeroUno = new Map()
  for (const mes of [...porMes.keys()].sort((a, b) => a - b)) {
    let mejor = ''
    let max = 3
    for (const [clave, n] of porMes.get(mes)) if (n > max) { mejor = clave; max = n }
    if (mejor) numeroUno.set(mejor, mes)
  }

  const out = []
  for (const c of temas.values()) {
    if (c.n < MIN_ESCUCHAS || ahora - c.ultima < DIAS_OLVIDO * MS_DIA) continue
    if (c.saltos >= c.n) continue
    const mes = numeroUno.get(c.clave)
    const anio = mes === undefined ? 0 : Math.floor(mes / 12)
    out.push({
      ...c,
      numeroUno: mes === undefined ? '' : `${MESES[mes % 12]}${anio === new Date(ahora).getFullYear() ? '' : ` de ${anio}`}`
    })
  }
  return out.sort((a, b) => b.n - a.n || a.ultima - b.ultima || (a.clave < b.clave ? -1 : 1))
}

/** Posición de la canción del día. `salto` avanza con «Otra». */
export function indiceDelDia (total, ahora = Date.now(), salto = 0) {
  const n = Math.min(total, ENTRE_LAS)
  if (!n) return -1
  const d = new Date(ahora)
  return (semilla(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`) + salto) % n
}

/** «Hace 5 meses que no la oyes». */
export function textoOlvido (ultima, ahora = Date.now()) {
  const dias = Math.floor((ahora - ultima) / MS_DIA)
  const meses = Math.floor(dias / 30.44)
  if (meses < 12) return `Hace ${meses < 2 ? `${dias} días` : `${meses} meses`} que no la oyes`
  const anios = Math.floor(meses / 12)
  return `Hace ${anios === 1 ? 'más de un año' : `más de ${anios} años`} que no la oyes`
}
