/**
 * Lo que un grupo tiene en común, calculado en cada móvil con las escuchas que ya
 * comparte el grupo (no se publica nada nuevo): canciones y artistas en común,
 * cara a cara, el top de cada miembro para la playlist, el reto de la semana,
 * quién trajo cada canción y el resumen del mes.
 *
 * Todo recibe `escuchas`, un Map persona → tuplas (ver lib/localhost/escuchas.js),
 * y sólo cuenta a quienes siguen en el grupo. Una escucha cuenta con el mismo
 * criterio que el ranking: al menos el 25 % de la canción.
 */
import { claveCancion, normalizarTema } from '@/lib/temas'
import { esNoMusical, scoreMember } from '@/lib/puntuacion'
import { tuplaAEvento, ventanaPeriodo, ventanaSemana } from '@/lib/localhost/escuchas'
import { escuchaComun } from '@/lib/gruposExtras'

const DIA_MS = 24 * 3600 * 1000
const SEMANA_MS = 7 * DIA_MS

const cuenta = t => t[4] > 0 && Math.max(t[5], t[6]) / t[4] >= 0.25 && !esNoMusical(t[2], t[3])
const limites = v => ({ desde: Date.parse(v.weekStartIso), hasta: Date.parse(v.weekEndIso) })
const enVentana = (tuplas, { desde, hasta }) => (tuplas || []).filter(t => t[1] >= desde && t[1] < hasta)
const porTexto = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/** Canciones de una persona: Map clave → { clave, track, artist, n, primera, ultima }. */
function cancionesDe (tuplas) {
  const out = new Map()
  for (const t of tuplas) {
    if (!cuenta(t)) continue
    const clave = claveCancion(t[2], t[3])
    if (!clave) continue
    const c = out.get(clave)
    if (!c) out.set(clave, { clave, track: t[2], artist: t[3], n: 1, primera: t[1], ultima: t[1] })
    else {
      c.n += 1
      c.primera = Math.min(c.primera, t[1])
      c.ultima = Math.max(c.ultima, t[1])
    }
  }
  return out
}

/** Veces que alguien ha oído una canción concreta (`clave` de lib/temas.js). */
export const vecesQueLaOye = (tuplas, clave) => (tuplas || []).reduce((n, t) => n + (cuenta(t) && claveCancion(t[2], t[3]) === clave ? 1 : 0), 0)

/** Lo mismo por artista: Map clave → { clave, nombre, n }. */
function artistasDe (tuplas) {
  const out = new Map()
  for (const t of tuplas) {
    if (!cuenta(t)) continue
    const nombre = String(t[3] || '').split(/[,;]/)[0].trim()
    const clave = normalizarTema(nombre)
    if (!clave) continue
    const a = out.get(clave)
    if (a) a.n += 1
    else out.set(clave, { clave, nombre, n: 1 })
  }
  return out
}

/** Junta los Map de cada miembro en una lista con quién y cuántas veces, sólo lo de 2 o más. */
function compartidas (miembros, porMiembro) {
  const todo = new Map()
  for (const m of miembros) {
    for (const x of porMiembro.get(m.uid)?.values() || []) {
      const c = todo.get(x.clave) || { ...x, n: 0, personas: [] }
      c.n += x.n
      c.personas.push({ uid: m.uid, nombre: m.nombre, n: x.n })
      todo.set(x.clave, c)
    }
  }
  return [...todo.values()]
    .filter(c => c.personas.length > 1)
    .map(c => ({ ...c, personas: c.personas.sort((a, b) => b.n - a.n || porTexto(a.nombre, b.nombre)) }))
    .sort((a, b) => b.personas.length - a.personas.length || b.n - a.n || porTexto(a.clave, b.clave))
}

function porMiembro (miembros, escuchas, lim, resumir) {
  return new Map(miembros.map(m => [m.uid, resumir(enVentana(escuchas.get(m.uid), lim))]))
}

/**
 * Canciones que han sonado a dos o más miembros, de la que une a más gente a la
 * que menos (la primera es el himno), y los artistas que comparten.
 */
export function enComun (miembros, escuchas, cual, ahora = Date.now()) {
  const lim = limites(ventanaPeriodo(cual, new Date(ahora)))
  return {
    canciones: compartidas(miembros, porMiembro(miembros, escuchas, lim, cancionesDe)),
    artistas: compartidas(miembros, porMiembro(miembros, escuchas, lim, artistasDe)).slice(0, 6)
  }
}

/** Canciones que han escuchado al menos `min` miembros en la última semana cerrada y la actual. */
export function himnos (miembros, escuchas, ahora = Date.now(), min = 3) {
  const lim = { desde: limites(ventanaSemana('pasada', new Date(ahora))).desde, hasta: ahora }
  return compartidas(miembros, porMiembro(miembros, escuchas, lim, cancionesDe))
    .filter(c => c.personas.length >= min)
}

const primera = (mapa, omitir) => [...mapa.values()]
  .sort((a, b) => b.n - a.n || b.ultima - a.ultima || porTexto(a.clave, b.clave))
  .find(c => !omitir.has(c.clave)) || null

/** La canción nº 1 de cada amigo que yo no he escuchado nunca (con lo que sabe el grupo). */
export function numerosUnoQueMeFaltan (miembros, escuchas, yo, ahora = Date.now()) {
  const mias = cancionesDe(escuchas.get(yo) || [])
  const lim = { desde: limites(ventanaSemana('pasada', new Date(ahora))).desde, hasta: ahora }
  const vistas = new Set(mias.keys())
  const out = []
  for (const m of miembros) {
    if (m.uid === yo) continue
    const c = primera(cancionesDe(enVentana(escuchas.get(m.uid), lim)), new Set())
    if (!c || vistas.has(c.clave)) continue
    vistas.add(c.clave)
    out.push({ ...c, de: m.nombre })
  }
  return out
}

const conteo = marcador => (marcador.artistCounts || [])

/** Resultado de una persona en una ventana, con las cifras del «frente a frente». */
function marcador (tuplas) {
  const s = scoreMember(tuplas.map(tuplaAEvento))
  return {
    minutos: s.totalMinutes, canciones: s.distinctTracks, artistas: s.distinctArtists,
    terminadas: s.totalTracks ? Math.round(s.completionRate * 100) : 0, escuchas: s.totalTracks, artistCounts: s.artistCounts
  }
}

/**
 * Tú contra otro miembro en la semana o el mes en curso: el parecido (el mismo %
 * que su ficha), cuánto ha cambiado respecto a la semana pasada, las cifras de
 * cada uno, lo que os une y qué canción descubrir al otro.
 */
export function caraACara (escuchas, yo, otro, cual, ahora = Date.now()) {
  const lim = limites(ventanaPeriodo(cual, new Date(ahora)))
  const mias = enVentana(escuchas.get(yo), lim)
  const suyas = enVentana(escuchas.get(otro), lim)
  const a = marcador(mias)
  const b = marcador(suyas)
  const porcentaje = escuchaComun(conteo(a), conteo(b))

  let cambio = null
  if (cual === 'semana' && porcentaje !== null) {
    const antes = limites(ventanaSemana('pasada', new Date(ahora)))
    const p = escuchaComun(
      conteo(marcador(enVentana(escuchas.get(yo), antes))),
      conteo(marcador(enVentana(escuchas.get(otro), antes)))
    )
    if (p !== null) cambio = porcentaje - p
  }

  const cm = cancionesDe(mias)
  const cs = cancionesDe(suyas)
  const am = artistasDe(mias)
  const as = artistasDe(suyas)
  const cruce = (x, y) => [...x.values()].filter(v => y.has(v.clave))
    .map(v => ({ ...v, tuyas: v.n, suyas: y.get(v.clave).n }))
    .sort((p, q) => Math.min(q.tuyas, q.suyas) - Math.min(p.tuyas, p.suyas) || (q.tuyas + q.suyas) - (p.tuyas + p.suyas) || porTexto(p.clave, q.clave))

  // «No la has oído» se dice con todo lo que hay en el grupo, no sólo el periodo.
  const todasMias = new Set(cancionesDe(escuchas.get(yo) || []).keys())
  const todasSuyas = new Set(cancionesDe(escuchas.get(otro) || []).keys())
  return {
    porcentaje,
    cambio,
    yo: a,
    otro: b,
    canciones: cruce(cm, cs).slice(0, 3),
    artistas: cruce(am, as).slice(0, 3),
    paraTi: primera(cs, todasMias),
    paraOtro: primera(cm, todasSuyas)
  }
}

// ── Playlist del grupo ──────────────────────────────────────────────────────

/** Las canciones más escuchadas de una persona en una semana, de más a menos. */
export function topDeSemana (tuplas, desde, tope) {
  return [...cancionesDe(enVentana(tuplas, { desde, hasta: desde + SEMANA_MS })).values()]
    .sort((a, b) => b.n - a.n || b.ultima - a.ultima || porTexto(a.clave, b.clave))
    .slice(0, tope)
}

/**
 * La playlist del grupo de una semana: el top de cada miembro, alternando una de
 * cada uno. Una canción repetida sale una sola vez, con el nombre de todos los que
 * la tienen en su top, y no se sustituye por otra. Máximo 100.
 */
export function listaDelGrupo (miembros, escuchas, semana, porPersona = 10) {
  const desde = Date.parse(`${semana}T00:00:00.000Z`)
  if (!Number.isFinite(desde)) return []
  const orden = [...miembros].sort((a, b) => porTexto(a.uid, b.uid))
  const tops = orden.map(m => topDeSemana(escuchas.get(m.uid), desde, porPersona))
  const out = new Map()
  for (let i = 0; i < porPersona; i += 1) {
    orden.forEach((m, k) => {
      const c = tops[k][i]
      if (!c) return
      const previa = out.get(c.clave)
      if (previa) previa.de.push(m.nombre)
      else out.set(c.clave, { clave: c.clave, track: c.track, artist: c.artist, de: [m.nombre] })
    })
  }
  return [...out.values()].slice(0, 100)
}

// ── Reto de la semana ───────────────────────────────────────────────────────

const RETOS = ['artistas', 'horas', 'comunes']

/**
 * Un reto que el grupo cumple entre todos, distinto cada semana. Sale de la fecha
 * y de los datos del grupo, así que todos los móviles ven el mismo sin publicar
 * nada. `null` si aún no hay con qué ponerlo.
 */
export function retoDeLaSemana (miembros, escuchas, ahora = Date.now()) {
  if (miembros.length < 2) return null
  const actual = limites(ventanaSemana('actual', new Date(ahora)))
  const pasada = limites(ventanaSemana('pasada', new Date(ahora)))
  const numero = Math.floor(actual.desde / SEMANA_MS)
  const minutosEn = (uid, lim) => marcador(enVentana(escuchas.get(uid), lim)).minutos
  const previos = miembros.reduce((s, m) => s + minutosEn(m.uid, pasada), 0)

  let tipo = RETOS[numero % RETOS.length]
  // Sin semana anterior no hay con qué medir las horas, ni qué es «nuevo».
  if (previos <= 0) tipo = 'comunes'
  const redondear = (n, a) => Math.ceil(n / a) * a
  const aportes = miembros.map(m => ({ uid: m.uid, nombre: m.nombre, n: 0 }))
  let meta
  let hecho
  let titulo
  let unidad

  if (tipo === 'horas') {
    meta = Math.max(1, redondear(previos * 1.1 / 60, 1))
    aportes.forEach(a => { a.n = minutosEn(a.uid, actual) / 60 })
    hecho = aportes.reduce((s, a) => s + a.n, 0)
    titulo = `Escuchar ${meta} ${meta === 1 ? 'hora' : 'horas'} entre todos`
    unidad = 'horas'
  } else if (tipo === 'artistas') {
    const nuevos = new Set()
    for (const a of aportes) {
      const antes = artistasDe((escuchas.get(a.uid) || []).filter(t => t[1] < actual.desde))
      if (!antes.size) continue // recién llegado: todo le sería nuevo
      for (const [clave] of artistasDe(enVentana(escuchas.get(a.uid), actual))) {
        if (antes.has(clave)) continue
        a.n += 1
        nuevos.add(`${a.uid}|${clave}`)
      }
    }
    meta = Math.max(5, Math.min(30, miembros.length * 3))
    hecho = nuevos.size
    titulo = `Descubrir ${meta} artistas nuevos entre todos`
    unidad = 'artistas'
  } else {
    const comunes = compartidas(miembros, porMiembro(miembros, escuchas, actual, cancionesDe))
    meta = Math.max(3, Math.min(20, miembros.length * 2))
    hecho = comunes.length
    for (const c of comunes) for (const p of c.personas) aportes.find(a => a.uid === p.uid).n += 1
    titulo = `Coincidir en ${meta} canciones`
    unidad = 'canciones'
  }
  return {
    tipo,
    titulo,
    unidad,
    meta,
    hecho,
    cumplido: hecho >= meta,
    progreso: Math.min(1, hecho / meta),
    diasRestantes: Math.max(1, Math.ceil((actual.desde + SEMANA_MS - ahora) / DIA_MS)),
    aportes: aportes.sort((a, b) => b.n - a.n || porTexto(a.nombre, b.nombre))
  }
}

// ── Quién lo trajo ──────────────────────────────────────────────────────────

/** Días de datos del grupo antes de poder decir que algo «es nuevo». */
const RODAJE_MS = 10 * DIA_MS

/**
 * Canciones que un miembro puso antes que nadie y luego se le pegaron a otros.
 * Quien la trajo tiene que haberla puesto 3 veces o más y los demás 2 o más,
 * siempre después. Se dejan fuera las de los primeros días de datos del grupo:
 * ahí no se sabe si alguien ya la conocía.
 */
export function quienLoTrajo (miembros, escuchas, max = 5) {
  const porPersona = new Map(miembros.map(m => [m.uid, cancionesDe(escuchas.get(m.uid) || [])]))
  const inicioDe = new Map(miembros.map(m => [m.uid, (escuchas.get(m.uid) || []).reduce((x, t) => Math.min(x, t[1]), Infinity)]))
  const out = []
  for (const c of compartidas(miembros, porPersona)) {
    const datos = c.personas.map(p => ({ ...p, ...porPersona.get(p.uid).get(c.clave), nombre: p.nombre, uid: p.uid }))
      .sort((a, b) => a.primera - b.primera)
    const [trajo, ...resto] = datos
    if (trajo.n < 3) continue
    const seguidores = resto.filter(p => p.n >= 2 && trajo.primera >= inicioDe.get(p.uid) + RODAJE_MS)
    if (!seguidores.length) continue
    out.push({ clave: c.clave, track: trajo.track, artist: trajo.artist, trajo: trajo.nombre, cuando: trajo.primera, seguidores: seguidores.map(s => s.nombre), n: seguidores.reduce((s, p) => s + p.n, 0) })
  }
  return out.sort((a, b) => b.seguidores.length - a.seguidores.length || b.cuando - a.cuando || porTexto(a.clave, b.clave)).slice(0, max)
}

// ── Wrapped del grupo ───────────────────────────────────────────────────────

/** El mes natural cerrado más reciente, en grupo. `null` si no escucharon al menos dos. */
export function wrappedDelGrupo (miembros, escuchas, ahora = Date.now()) {
  const hoy = new Date(ahora)
  const desde = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - 1, 1)
  const lim = { desde, hasta: Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), 1) }
  const fichas = miembros.map(m => ({ ...m, ...marcador(enVentana(escuchas.get(m.uid), lim)) })).filter(f => f.escuchas > 0)
  if (fichas.length < 2) return null
  const { propias, artistas } = {
    propias: porMiembro(fichas, escuchas, lim, cancionesDe),
    artistas: porMiembro(fichas, escuchas, lim, artistasDe)
  }
  const canciones = compartidas(fichas, propias)
  const parejas = []
  for (let i = 0; i < fichas.length; i += 1) {
    for (let j = i + 1; j < fichas.length; j += 1) {
      const p = escuchaComun(conteo(fichas[i]), conteo(fichas[j]))
      if (p !== null) parejas.push({ a: fichas[i].nombre, b: fichas[j].nombre, ids: [fichas[i].uid, fichas[j].uid], p })
    }
  }
  parejas.sort((x, y) => y.p - x.p)
  // El más distinto: el que menos se parece, de media, a los demás. Con dos no tiene sentido.
  const medias = fichas.map((f) => {
    const suyas = parejas.filter(p => p.ids.includes(f.uid))
    return { nombre: f.nombre, p: suyas.length ? suyas.reduce((s, x) => s + x.p, 0) / suyas.length : Infinity }
  }).sort((x, y) => x.p - y.p)
  const suma = new Map()
  for (const mapa of artistas.values()) {
    for (const a of mapa.values()) {
      const x = suma.get(a.clave) || { nombre: a.nombre, n: 0 }
      x.n += a.n
      suma.set(a.clave, x)
    }
  }
  // El año por meses (los que no han llegado, null) y las horas del día, en la hora de este móvil.
  const anio = new Date(desde).getUTCFullYear()
  const mesActual = new Date(desde).getUTCMonth()
  const valores = Array.from({ length: 12 }, (_, m) => m > mesActual
    ? null
    : fichas.reduce((s, f) => s + (m === mesActual ? f : marcador(enVentana(escuchas.get(f.uid), { desde: Date.UTC(anio, m, 1), hasta: Date.UTC(anio, m + 1, 1) }))).minutos, 0))
  const horasDelDia = new Array(24).fill(0)
  for (const f of fichas) {
    for (const t of enVentana(escuchas.get(f.uid), lim)) if (cuenta(t)) horasDelDia[new Date(t[1]).getHours()] += Math.max(t[5], t[6])
  }
  const nombreMes = new Date(desde).toLocaleDateString('es-ES', { month: 'long', timeZone: 'UTC' })
  return {
    clave: new Date(desde).toISOString().slice(0, 7),
    mes: nombreMes,
    anio,
    dias: Math.round((lim.hasta - desde) / DIA_MS),
    miembros: fichas.length,
    reparto: fichas.map(f => ({ nombre: f.nombre, minutos: f.minutos })).sort((a, b) => b.minutos - a.minutos),
    cancionesDistintas: new Set([...propias.values()].flatMap(m => [...m.keys()])).size,
    artistasDistintos: suma.size,
    meses: { valores, actual: mesActual },
    horasDelDia,
    minutos: fichas.reduce((s, f) => s + f.minutos, 0),
    escuchas: fichas.reduce((s, f) => s + f.escuchas, 0),
    himno: canciones[0] || null,
    artista: [...suma.values()].sort((a, b) => b.n - a.n || porTexto(a.nombre, b.nombre))[0] || null,
    duo: parejas[0]?.p > 0 ? parejas[0] : null,
    distinto: fichas.length > 2 && Number.isFinite(medias[0].p) ? { nombre: medias[0].nombre, p: Math.round(medias[0].p) } : null,
    lider: [...fichas].sort((a, b) => b.minutos - a.minutos)[0]
  }
}

/** Todo lo del grupo que se enseña junto, en una pasada. */
export function extrasDelGrupo (miembros, escuchas, ahora = Date.now()) {
  return {
    semana: enComun(miembros, escuchas, 'semana', ahora),
    mes: enComun(miembros, escuchas, 'mes', ahora),
    reto: retoDeLaSemana(miembros, escuchas, ahora),
    trajo: quienLoTrajo(miembros, escuchas),
    wrapped: wrappedDelGrupo(miembros, escuchas, ahora)
  }
}
