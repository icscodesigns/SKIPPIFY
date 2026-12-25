/**
 * Ficha de artista o canción, etapas (qué artista mandó cada mes) y récords
 * personales. Cálculo puro sobre todo el historial: lo de la app más lo importado
 * de Spotify (`recorrerHistorial`, que ya quita anuncios y emisiones).
 *
 *  - Un artista es el PRINCIPAL de la canción: «Ana, Luis» cuenta para Ana.
 *  - Una canción saltada no es una escucha (se cuenta aparte), pero lo que sonó
 *    de ella sí suma tiempo.
 *  - Lo que tenga fecha futura (más de 1 h) se ignora.
 */
import { recorrerHistorial } from '@/lib/historialSpotify'
import { artistaPrincipalTexto, claveArtistaPrincipal } from '@/lib/descubrimientos'
import { claveCancion } from '@/lib/temas'
import { MINUTOS_ENTRE_SESIONES, numeroDiaLocal } from '@/lib/wrapped'

const MS_HORA = 3600000
const MS_DIA = 86400000

export const MESES_FICHA = 12
export const CANCIONES_FICHA = 5
/** Con menos escuchas que éstas en el mes, un artista no «manda». */
export const MIN_ESCUCHAS_ETAPA = 5
/** Un récord es «nuevo» estos días, si el historial ya tenía con qué compararse. */
export const DIAS_RECORD_NUEVO = 7
const MIN_DIAS_HISTORIAL = 30

const esSalto = salto => (salto ? 0 : 1)
/** Mes como número corrido, para poder restarlos. */
export const numeroMes = (t) => { const f = new Date(t); return f.getFullYear() * 12 + f.getMonth() }
export const fechaDeMes = n => new Date(Math.floor(n / 12), n % 12, 1)

/** Claves de artista ya calculadas: el mismo texto se repite miles de veces. */
function claveador () {
  const hechas = new Map()
  return (artista) => {
    let c = hechas.get(artista)
    if (c === undefined) hechas.set(artista, c = claveArtistaPrincipal(artista))
    return c
  }
}

/**
 * @param {{ artista: string, titulo?: string }} cual  Con título, la ficha es de esa canción.
 * @returns null si no hay ninguna escucha.
 */
export function calcularFicha (eventos, importado, cual, ahora = Date.now()) {
  const deCancion = !!cual.titulo
  const buscada = deCancion ? claveCancion(cual.titulo, cual.artista) : claveArtistaPrincipal(cual.artista)
  if (!buscada) return null
  const claveDe = claveador()
  const mesFinal = numeroMes(ahora)
  const meses = Array.from({ length: MESES_FICHA }, (_, i) => ({ mes: mesFinal - MESES_FICHA + 1 + i, ms: 0, escuchas: 0 }))
  const canciones = new Map()
  const porMes = new Map()
  const f = { escuchas: 0, saltos: 0, ms: 0, primera: Infinity, ultima: -Infinity }
  let inicio = Infinity

  recorrerHistorial(eventos, importado, (t, clave, titulo, artista, ms, salto) => {
    if (t < inicio) inicio = t
    if ((deCancion ? clave : claveDe(artista)) !== buscada) return
    f.ms += ms
    const m = numeroMes(t)
    const delMes = porMes.get(m) || { mes: m, ms: 0, escuchas: 0 }
    delMes.ms += ms
    delMes.escuchas += esSalto(salto)
    porMes.set(m, delMes)
    if (salto) { f.saltos += 1; return }
    f.escuchas += 1
    if (t < f.primera) f.primera = t
    if (t > f.ultima) f.ultima = t
    const c = canciones.get(clave) || { clave, titulo, artista, escuchas: 0, ms: 0 }
    c.escuchas += 1
    c.ms += ms
    canciones.set(clave, c)
  }, { hasta: ahora + MS_HORA })

  if (!f.escuchas) return null
  for (const m of meses) Object.assign(m, porMes.get(m.mes))
  return {
    ...f,
    tipo: deCancion ? 'cancion' : 'artista',
    titulo: cual.titulo || '',
    artista: artistaPrincipalTexto(cual.artista),
    /** Desde cuándo hay historial: la «primera vez» no puede ser anterior. */
    inicio,
    distintas: canciones.size,
    canciones: [...canciones.values()].sort((a, b) => b.escuchas - a.escuchas || b.ms - a.ms).slice(0, CANCIONES_FICHA),
    meses,
    mejorMes: [...porMes.values()].sort((a, b) => b.ms - a.ms || b.mes - a.mes)[0]
  }
}

/** Etapas y récords, en un solo recorrido. */
export function calcularTrayectoria (eventos, importado, ahora = Date.now()) {
  const claveDe = claveador()
  const meses = new Map() // mes → { ms, artistas: Map }
  const dias = new Map() // día → { t, ms, escuchas, canciones: Map }
  const escuchas = []

  recorrerHistorial(eventos, importado, (t, clave, titulo, artista, ms, salto) => {
    const fecha = new Date(t)
    const nDia = numeroDiaLocal(fecha)
    let d = dias.get(nDia)
    if (!d) dias.set(nDia, d = { t, ms: 0, escuchas: 0, canciones: new Map() })
    d.ms += ms

    const nMes = fecha.getFullYear() * 12 + fecha.getMonth()
    let m = meses.get(nMes)
    if (!m) meses.set(nMes, m = { ms: 0, artistas: new Map() })
    m.ms += ms
    const claveArtista = claveDe(artista)
    if (claveArtista) {
      let a = m.artistas.get(claveArtista)
      if (!a) m.artistas.set(claveArtista, a = { clave: claveArtista, artista: artistaPrincipalTexto(artista), ms: 0, escuchas: 0 })
      a.ms += ms
      a.escuchas += esSalto(salto)
    }

    if (salto) return
    d.escuchas += 1
    let c = d.canciones.get(clave)
    if (!c) d.canciones.set(clave, c = { titulo, artista, n: 0, ultima: t })
    c.n += 1
    if (t > c.ultima) c.ultima = t
    escuchas.push(t)
  }, { hasta: ahora + MS_HORA })

  return { meses: mesesConDuenio(meses, ahora), records: records(dias, escuchas, ahora) }
}

/** Un elemento por mes, del primero con escuchas al actual, con quien más sonó (o null). */
function mesesConDuenio (meses, ahora) {
  if (!meses.size) return []
  const lista = []
  for (let n = Math.min(...meses.keys()); n <= numeroMes(ahora); n += 1) {
    const m = meses.get(n)
    let mejor = null
    for (const a of m?.artistas.values() || []) {
      if (a.escuchas < MIN_ESCUCHAS_ETAPA) continue
      if (!mejor || a.ms > mejor.ms || (a.ms === mejor.ms && a.escuchas > mejor.escuchas)) mejor = a
    }
    lista.push({ mes: n, ms: m?.ms || 0, duenio: mejor })
  }
  return lista
}

/** Junta los meses seguidos del mismo artista. Un mes sin dueño corta la etapa. */
export function agruparEtapas (meses) {
  const etapas = []
  for (const m of meses) {
    const ultima = etapas[etapas.length - 1]
    if (m.duenio && ultima?.clave === m.duenio.clave && ultima.hasta === m.mes - 1) {
      ultima.hasta = m.mes
      ultima.ms += m.duenio.ms
      ultima.total += m.ms
    } else if (m.duenio) {
      etapas.push({ clave: m.duenio.clave, artista: m.duenio.artista, desde: m.mes, hasta: m.mes, ms: m.duenio.ms, total: m.ms })
    }
  }
  return etapas
}

/** Los récords; en un empate se queda el más antiguo, que lo consiguió antes. */
function records (dias, escuchas, ahora) {
  if (!escuchas.length) return null
  const enOrden = [...dias.values()].sort((a, b) => a.t - b.t)

  let dia = null
  let repetida = null
  for (const d of enOrden) {
    if (d.escuchas && (!dia || d.ms > dia.ms)) dia = { t: d.t, ms: d.ms, escuchas: d.escuchas }
    for (const c of d.canciones.values()) {
      if (c.n > 1 && (!repetida || c.n > repetida.n)) repetida = { t: c.ultima, titulo: c.titulo, artista: c.artista, n: c.n }
    }
  }

  const tiempos = Float64Array.from(escuchas).sort()
  let sesion = null
  let desde = 0
  for (let i = 1; i <= tiempos.length; i += 1) {
    if (i < tiempos.length && tiempos[i] - tiempos[i - 1] <= MINUTOS_ENTRE_SESIONES * 60000) continue
    const ms = tiempos[i - 1] - tiempos[desde]
    if (ms > 0 && (!sesion || ms > sesion.ms)) sesion = { t: tiempos[desde], hasta: tiempos[i - 1], ms, escuchas: i - desde }
    desde = i
  }

  const conHistoria = ahora - tiempos[0] >= MIN_DIAS_HISTORIAL * MS_DIA
  const marcar = r => r && { ...r, nuevo: conHistoria && ahora - r.t < DIAS_RECORD_NUEVO * MS_DIA }
  return { dia: marcar(dia), sesion: marcar(sesion), repetida: marcar(repetida) }
}
