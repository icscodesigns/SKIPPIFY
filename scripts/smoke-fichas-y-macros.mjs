/**
 * Estadísticas: ficha de artista y de canción, etapas y récords personales.
 * Macros: filtros, limpiar repetidas y deshacer una ejecución.
 *
 * Lo de Spotify, contra el Spotify en memoria (scripts/lib/spotify-falso.mjs).
 */
import { crearSpotify, idDe } from './lib/spotify-falso.mjs'

const almacen = new Map()
globalThis.localStorage = {
  getItem: k => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)),
  removeItem: k => almacen.delete(k), clear: () => almacen.clear()
}
globalThis.window = { localStorage: globalThis.localStorage, location: { origin: 'http://localhost', href: 'http://localhost/', assign () {} }, addEventListener () {}, removeEventListener () {} }
globalThis.document = { visibilityState: 'visible', addEventListener () {}, removeEventListener () {}, createElement: () => ({ content: {} }) }

let fallos = 0
function check (etiqueta, ok, detalle = '') {
  console.log(`  ${ok ? '✓' : '✗'} ${etiqueta}${ok ? '' : `\n      ${typeof detalle === 'string' ? detalle : JSON.stringify(detalle)}`}`)
  if (!ok) fallos += 1
}
const titulo = t => console.log(`\n${t}`)
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const falla = async (p) => { try { await p; return '' } catch (e) { return e.message } }
const MIN = 60000
const DIA = 86400000

const escucha = (t, track, artist, ms = 200000, dur = 200000) => ({ played_at: new Date(t).toISOString(), track, artist, duration_ms: dur, ms_played: ms })

async function estadisticas () {
  const T = await import('../src/lib/trayectoria.js')
  const ahora = new Date(2026, 5, 20, 12).getTime()
  const el = (mes, dia, h = 10, m = 0, anyo = 2026) => new Date(anyo, mes - 1, dia, h, m).getTime()

  titulo('Ficha de artista y de canción')
  const eventos = [
    escucha(el(3, 1), 'Uno', 'Ana'), escucha(el(3, 2), 'uno', 'ANA'), escucha(el(4, 5), 'Dos', 'Ana, Luis', 300000, 300000),
    escucha(el(4, 6), 'Uno', 'Luis'), escucha(el(4, 7), 'Tres', 'Anabel'),
    { ...escucha(el(4, 8), 'Uno', 'Ana', 0), resume_anchor_ms: 20000 },
    escucha(ahora + DIA, 'Uno', 'Ana')
  ]
  const importado = {
    v: 1, hasta: el(2, 1) / 1000, temas: [['Uno', 'Ana', ''], ['Vieja', 'Ana', '']],
    seg: [el(1, 5, 10, 0, 2024) / 1000, el(1, 6, 10, 0, 2024) / 1000], idx: [1, 0], ms: [180000, 5000]
  }
  const f = T.calcularFicha(eventos, null, { artista: 'Ana' }, ahora)
  check('cuenta sus escuchas, también como artista principal con otro', f.escuchas === 3, f)
  check('ni la de otro artista con un nombre parecido, ni la futura', f.distintas === 2 && f.ms === 200000 * 2 + 300000 + 20000, f)
  check('el salto va aparte', f.saltos === 1)
  check('primera y última', f.primera === el(3, 1) && f.ultima === el(4, 5))
  check('sus canciones, por escuchas', igual(f.canciones.map(c => [c.titulo, c.escuchas]), [['Uno', 2], ['Dos', 1]]), f.canciones)
  check('12 meses, el último el actual', f.meses.length === 12 && T.fechaDeMes(f.meses[11].mes).getMonth() === 5)
  check('mes a mes, en su mes', igual(f.meses.filter(m => m.ms).map(m => [m.mes % 12, m.ms, m.escuchas]), [[2, 400000, 2], [3, 320000, 1]]), f.meses)
  check('el mejor mes', f.mejorMes.mes % 12 === 2)
  const fi = T.calcularFicha(eventos, importado, { artista: 'Ana' }, ahora)
  check('con lo importado, la primera vez es la de verdad', fi.primera === importado.seg[0] * 1000 && fi.inicio === importado.seg[0] * 1000 && fi.escuchas === 4, fi)
  check('un salto importado tampoco es una escucha', fi.saltos === 2)
  const fc = T.calcularFicha(eventos, null, { titulo: 'Uno', artista: 'Ana' }, ahora)
  check('la de la canción sólo cuenta la canción', fc.tipo === 'cancion' && fc.escuchas === 2 && fc.saltos === 1 && fc.artista === 'Ana', fc)
  check('sin escuchas no hay ficha', T.calcularFicha(eventos, null, { artista: 'Nadie' }, ahora) === null)
  check('ni con el nombre vacío', T.calcularFicha(eventos, null, { artista: '' }, ahora) === null)

  titulo('Tus etapas')
  const varios = (n, mes, titulo_, artista, ms) => Array.from({ length: n }, (_, i) => escucha(el(mes, 1 + i, 9), `${titulo_}${i}`, artista, ms, ms))
  const historia = [
    ...varios(6, 1, 'a', 'Ana', 200000), ...varios(5, 1, 'b', 'Bea', 200000),
    ...varios(6, 2, 'a', 'Ana', 200000), ...varios(9, 2, 'b', 'Bea', 100000),
    ...varios(4, 3, 'c', 'Cris', 900000), ...varios(5, 3, 'b', 'Bea', 100000),
    ...varios(3, 4, 'a', 'Ana', 200000),
    ...varios(5, 6, 'a', 'Ana', 200000)
  ]
  const tr = T.calcularTrayectoria(historia, null, ahora)
  check('un mes por cada mes, del primero a hoy, también los vacíos', tr.meses.length === 6 && tr.meses[4].ms === 0)
  check('manda quien más tiempo suena, no quien más veces', tr.meses[1].duenio.artista === 'Ana')
  check('con menos de 5 escuchas no se manda', tr.meses[2].duenio.artista === 'Bea' && tr.meses[3].duenio === null)
  const et = T.agruparEtapas(tr.meses)
  check('los meses seguidos se juntan y un hueco corta', igual(et.map(e => [e.artista, e.hasta - e.desde + 1]), [['Ana', 2], ['Bea', 1], ['Ana', 1]]), et)
  check('con el tiempo de toda la etapa', et[0].ms === 12 * 200000 && et[0].total === 12 * 200000 + 5 * 200000 + 9 * 100000)
  check('sin historial no hay etapas ni récords', igual(T.calcularTrayectoria([], null, ahora), { meses: [], records: null }))

  titulo('Récords personales')
  const ses = [
    escucha(el(1, 10, 10, 0), 'x', 'Ana'),
    ...[0, 25, 50, 75].map((m, i) => escucha(el(3, 3, 23, 0) + m * MIN, `s${i}`, 'Ana')), // cruza la medianoche
    ...[0, 20, 40].map((m, i) => escucha(el(4, 4, 10, 0) + m * MIN, `t${i}`, 'Ana', 900000, 900000)),
    escucha(el(4, 4, 11, 11), 'u', 'Ana'), // 31 min después: otra sesión
    ...[0, 1, 2].map(i => escucha(el(5, 5, 8 + i * 3), 'Bucle', 'Bea', 60000, 60000)),
    ...[0, 1, 2].map(i => escucha(el(6, 16, 8 + i * 3), 'Otra', 'Bea', 60000, 60000)),
    { ...escucha(el(6, 16, 20), 'Otra', 'Bea', 0), resume_anchor_ms: 9000 }
  ]
  const r = T.calcularTrayectoria([...ses].reverse(), null, ahora).records
  check('día con más música', r.dia.ms === 2900000 && r.dia.escuchas === 4 && new Date(r.dia.t).getDate() === 4, r.dia)
  check('sesión más larga, de noche a madrugada', r.sesion.ms === 75 * MIN && r.sesion.escuchas === 4 && r.sesion.t === el(3, 3, 23), r.sesion)
  check('canción más repetida en un día; el empate, para la primera', r.repetida.titulo === 'Bucle' && r.repetida.n === 3, r.repetida)
  check('un récord antiguo no es nuevo', !r.dia.nuevo && !r.repetida.nuevo)
  const r2 = T.calcularTrayectoria([...ses, escucha(el(6, 16, 21), 'Otra', 'Bea', 60000, 60000)], null, ahora).records
  check('superarlo esta semana, sí', r2.repetida.titulo === 'Otra' && r2.repetida.n === 4 && r2.repetida.nuevo)
  check('con un historial recién estrenado nada es «nuevo»', !T.calcularTrayectoria(ses.slice(-7), null, ahora).records.repetida.nuevo)

  // 200.000 escuchas importadas: la pestaña no puede quedarse parada.
  const n = 200000
  const grande = {
    v: 1, hasta: ahora / 1000 - 10, temas: Array.from({ length: 5000 }, (_, i) => [`T${i}`, `A${i % 400}`, '']),
    seg: Array.from({ length: n }, (_, i) => Math.floor(ahora / 1000) - 20 - (n - i) * 700), idx: Array.from({ length: n }, (_, i) => (i * 7919) % 5000), ms: Array(n).fill(180000)
  }
  const t0 = performance.now()
  T.calcularTrayectoria([], grande, ahora)
  const t1 = performance.now()
  T.calcularFicha([], grande, { artista: 'A7' }, ahora)
  check('200.000 escuchas en un momento', t1 - t0 < 3000 && performance.now() - t1 < 1500, `${Math.round(t1 - t0)} ms y ${Math.round(performance.now() - t1)} ms`)
}

async function macros () {
  const E = await import('../src/lib/playlistEdicion.js')
  const F = await import('../src/lib/macrosFiltros.js')
  const M = await import('../src/composables/useMacros.js')
  const C = await import('../src/lib/macrosCompartidas.js')
  const { useEventStore } = await import('../src/stores/events.js')
  const { describirDeshacer } = await import('../src/lib/macrosDeshacer.js')

  const catalogo = [['A1', 'Ana'], ['A2', 'Ana, Luis'], ['A3', 'Ana'], ['B1', 'Bea'], ['B2', 'Bea'], ['C1', 'Cris'],
    ['Doble', 'Dani', 200000], ['Doble', 'Dani', 203000, 'recopilatorio'], ['Doble', 'Dani', 320000, 'directo'],
    ...Array.from({ length: 230 }, (_, i) => [`L${i}`, `Lote${i}`])]
  const nuevo = () => {
    const sp = crearSpotify({ catalogo })
    sp.cliente.state = { profile: { id: 'yo', product: 'premium' } }
    return sp
  }
  const lista = (sp, nombre, indices, owner = 'yo') => {
    const id = idDe(nombre)
    sp.playlists.set(id, { id, name: nombre, owner: { id: owner }, collaborative: false, uris: indices.map(i => (typeof i === 'string' ? i : sp.canciones[i].uri)) })
    return id
  }
  const indices = (sp, id) => sp.playlists.get(id).uris.map(u => { const i = sp.canciones.findIndex(c => c.uri === u); return i < 0 ? u : i })
  const macro = (source, action, target, filtros) => M.createMacro({ name: 'x', source, action: { type: action }, target, filtros })
  const { state } = useEventStore()
  const correr = (sp, m, op = {}) => M.runMacro(m, sp.cliente, { events: state.events, ...op })

  titulo('Limpiar repetidas')
  {
    const sp = nuevo()
    const local = 'spotify:local:Ana::Casera:100'
    const id = lista(sp, 'mia', [0, 3, 0, local, 6, 7, 8, 5, 0, 3, local])
    const items = await E.leerPlaylistEntera(sp.cliente, id)
    const g = E.buscarRepetidas(items)
    check('encuentra la misma canción y la misma grabación de otro disco', igual(g.map(x => [x.titulo, x.sobran, x.otroDisco]), [['A1', [2, 8], false], ['B1', [9], false], ['Doble', [5], true]]), g)
    check('un directo de otra duración no es repetida, ni un archivo local', !g.some(x => x.sobran.includes(6) || x.sobran.includes(10)))
    const antes = [...sp.playlists.get(id).uris]
    const r = await E.limpiarRepetidas(sp.cliente, id, antes, g.filter(x => x.titulo !== 'B1'))
    check('quita sólo las elegidas y deja la primera en su sitio', r.quitadas === 3 && igual(indices(sp, id), [0, 3, local, 6, 8, 5, 3, local]), indices(sp, id))
    const n = await E.restaurarPlaylist(sp.cliente, id, antes)
    check('deshacer la deja exactamente como estaba', n === 3 && igual(sp.playlists.get(id).uris, antes), indices(sp, id))
    check('y repetirlo no añade nada', await E.restaurarPlaylist(sp.cliente, id, antes) === 0 && igual(sp.playlists.get(id).uris, antes))
    sp.playlists.get(id).uris.push(sp.canciones[4].uri)
    check('si ha cambiado desde la vista previa, no toca nada', /ha cambiado/.test(await falla(E.limpiarRepetidas(sp.cliente, id, antes, g))) && sp.playlists.get(id).uris.length === 12)
    sp.playlists.get(id).uris.pop()
    sp.sonando = sp.canciones[0]; sp.contexto = `spotify:playlist:${id}`
    const s = await E.limpiarRepetidas(sp.cliente, id, antes, g)
    check('la que está sonando desde ella se deja', s.sonando === 'A1' && s.quitadas === 2 && indices(sp, id).filter(i => i === 0).length === 3)

    const grande = lista(sp, 'grande', [...Array.from({ length: 230 }, (_, i) => 9 + i), ...Array.from({ length: 230 }, (_, i) => 9 + i)])
    const gAntes = [...sp.playlists.get(grande).uris]
    const gr = E.buscarRepetidas(await E.leerPlaylistEntera(sp.cliente, grande))
    let deletes = 0
    sp.fallo = (metodo, camino) => (metodo === 'POST' && camino.endsWith('/items') && ++deletes === 2 ? { status: 500, json: { error: { message: 'caído' } } } : null)
    const error = await falla(E.limpiarRepetidas(sp.cliente, grande, gAntes, gr))
    sp.fallo = null
    const aMedias = sp.playlists.get(grande).uris.length
    await E.restaurarPlaylist(sp.cliente, grande, gAntes)
    check('si Spotify falla a medias, deshacer lo repara', !!error && aMedias < 230 && igual([...sp.playlists.get(grande).uris].sort(), [...gAntes].sort()), { error, aMedias, n: sp.playlists.get(grande).uris.length })
    await E.limpiarRepetidas(sp.cliente, grande, [...sp.playlists.get(grande).uris], E.buscarRepetidas(await E.leerPlaylistEntera(sp.cliente, grande)))
    check('más de 200 repetidas, en lotes', sp.playlists.get(grande).uris.length === 230 && new Set(sp.playlists.get(grande).uris).size === 230)
  }

  titulo('Filtros')
  {
    const sp = nuevo()
    const origen = lista(sp, 'origen', [0, 1, 2, 3, 4, 5])
    const destino = lista(sp, 'destino', [2])
    const base = [{ type: 'playlist_all', playlistId: origen, playlistName: 'origen' }, 'copy', { type: 'playlist', playlistId: destino, playlistName: 'destino', playlistWritable: true }]
    const copia = f => macro(...base.map(x => (typeof x === 'object' ? { ...x } : x)), f)
    const titulos = r => r.tracks.map(t => t.name)

    check('sin filtros pasan todas', (await correr(sp, copia(), { dryRun: true })).matched === 6)
    sp.biblioteca.add(sp.canciones[0].uri).add(sp.canciones[3].uri)
    const a = await correr(sp, copia({ sinMeGusta: true }), { dryRun: true })
    check('fuera las de Tus me gusta', igual(titulos(a), ['A2', 'A3', 'B2', 'C1']) && a.descartadas === 2, a)
    state.events = [escucha(Date.now() - 10 * DIA, 'a2', 'Ana'), { ...escucha(Date.now() - 2 * DIA, 'B2', 'Bea', 0), resume_anchor_ms: 5000 }, escucha(Date.now() - 40 * DIA, 'C1', 'Cris')]
    const b = await correr(sp, copia({ sinOirDias: 30 }), { dryRun: true })
    check('fuera las oídas hace poco; una saltada no cuenta como oída', igual(titulos(b), ['A1', 'A3', 'B1', 'B2', 'C1']), titulos(b))
    check('7 días deja pasar la de hace 10', (await correr(sp, copia({ sinOirDias: 7 }), { dryRun: true })).matched === 6)
    const c = await correr(sp, copia({ maxPorArtista: 2 }), { dryRun: true })
    check('máximo por artista, contando las que ya hay en la playlist', igual(titulos(c), ['A1', 'B1', 'B2', 'C1']), titulos(c))
    const m = copia({ sinMeGusta: true, sinOirDias: 30, maxPorArtista: 1 })
    const d = await correr(sp, m)
    check('los tres a la vez, y copia sólo ésas', d.applied === 2 && igual(indices(sp, destino), [2, 4, 5]), indices(sp, destino))
    check('el resultado dice cuántas quedan fuera', /4 fuera por los filtros/.test(m.stats.lastResult), m.stats.lastResult)
    const z = await correr(sp, m)
    check('si no pasa ninguna, no escribe nada y lo cuenta', z.applied === 0 && /Ninguna pasa los filtros/.test(m.stats.lastResult), m.stats.lastResult)

    const cola = macro({ type: 'playlist_all', playlistId: origen }, 'queue', null, { maxPorArtista: 1 })
    await correr(sp, cola)
    check('también para la cola', igual(sp.cola, ['A1', 'B1', 'C1']), sp.cola)

    const raro = copia({ sinMeGusta: 'sí', sinOirDias: 12, maxPorArtista: 99 })
    check('un filtro con valores raros se ignora', !F.hayFiltros(raro.filtros), raro.filtros)
    check('no se ofrecen los que dejarían la macro vacía', !F.filtrosPosibles({ source: { type: 'liked_new' }, action: { type: 'copy' } }).sinMeGusta && !F.filtrosPosibles({ source: { type: 'recently_played' }, action: { type: 'copy' } }).sinOirDias)
    check('se describen en cristiano', igual(F.describirFiltros(m), ['fuera de Tus me gusta', 'sin oír en 30 días', 'máx. 1 por artista']))
    check('se guardan y vuelven al normalizar', igual(M.normalizeMacro(JSON.parse(JSON.stringify(m))).filtros, m.filtros))

    const rec = macro({ type: 'recently_played' }, 'copy', { type: 'playlist', playlistId: destino, playlistName: 'destino', playlistWritable: true }, { sinMeGusta: true })
    await correr(sp, rec)
    sp.recientes = [sp.canciones[0], sp.canciones[1]]
    await correr(sp, rec)
    check('en una macro de novedades la descartada no vuelve a salir', indices(sp, destino).includes(1) && !indices(sp, destino).includes(0) && rec.cursor.seen.includes(sp.canciones[0].id), rec.cursor)

    const reg = C.macroCompartible(m)
    check('al compartirla con el grupo van los filtros, sin ids', igual(reg.filtros, { megusta: true, dias: 30, artista: 1 }) && !JSON.stringify(reg).includes(origen), reg)
    check('una sin filtros se comparte como siempre', !('filtros' in C.macroCompartible(copia())))
    const llega = C.validarMacroCompartida(JSON.parse(JSON.stringify(reg)))
    check('quien la recibe la clona con ellos', igual(C.borradorDesdeCompartida(llega).filtros, m.filtros), llega)
    check('y unos filtros inventados no entran', !F.hayFiltros(C.validarMacroCompartida({ ...reg, filtros: { megusta: 1, dias: '<b>', artista: -4 } }).filtros))
  }

  titulo('Deshacer una ejecución')
  {
    state.events = []
    const sp = nuevo()
    const origen = lista(sp, 'origen', [0, 3, 1, 3, 5])
    const destino = lista(sp, 'destino', [0, 4])
    const tgt = { type: 'playlist', playlistId: destino, playlistName: 'destino', playlistWritable: true }
    const src = { type: 'playlist_all', playlistId: origen, playlistName: 'origen', playlistWritable: true }
    const nombre = id => (id === origen ? 'origen' : 'destino')
    const deshacer = m => M.deshacerUltima(m, sp.cliente)

    const copia = macro(src, 'copy', tgt)
    check('antes de ejecutar no hay nada que deshacer', M.ultimaDeshacible(copia) === null)
    await correr(sp, copia, { dryRun: true })
    check('una vista previa tampoco deja rastro', M.ultimaDeshacible(copia) === null)
    await correr(sp, copia)
    check('dice lo que va a pasar', /saldrá.? de «destino»/.test(describirDeshacer(M.ultimaDeshacible(copia), nombre).join()), describirDeshacer(M.ultimaDeshacible(copia), nombre))
    sp.playlists.get(destino).uris.push(sp.canciones[8].uri)
    check('copiar: salen las añadidas, no las que ya estaban ni lo que pusiste después', await deshacer(copia) === '' && igual(indices(sp, destino), [0, 4, 8]), indices(sp, destino))
    check('y queda apuntado en el historial', /Deshecha la ejecución/.test(M.historialDe(copia)[0].message) && M.ultimaDeshacible(copia) === null)

    sp.playlists.get(destino).uris.pop()
    const mover = macro(src, 'move', tgt)
    await correr(sp, mover)
    check('mover vacía el origen', sp.playlists.get(origen).uris.length === 0)
    await deshacer(mover)
    check('y al deshacer todo vuelve a su sitio, repetida incluida', igual(indices(sp, origen), [0, 3, 1, 3, 5]) && igual(indices(sp, destino), [0, 4]), [indices(sp, origen), indices(sp, destino)])

    sp.biblioteca.add(sp.canciones[0].uri)
    const gusta = macro(src, 'copy', { type: 'liked' })
    await correr(sp, gusta)
    const tras = sp.biblioteca.size
    await deshacer(gusta)
    check('Me gusta: sólo salen las que puso la macro', tras === 4 && igual([...sp.biblioteca], [sp.canciones[0].uri]), [...sp.biblioteca])

    const quitar = macro(src, 'remove', { type: 'liked' })
    await correr(sp, quitar)
    const vacia = sp.biblioteca.size
    await deshacer(quitar)
    check('quitar de Me gusta: sólo vuelve la que estaba', vacia === 0 && igual([...sp.biblioteca], [sp.canciones[0].uri]))

    const cola = macro(src, 'queue', null)
    await correr(sp, cola)
    check('la cola no se puede deshacer, y no se ofrece', sp.cola.length > 0 && M.ultimaDeshacible(cola) === null)

    await correr(sp, copia)
    sp.fallo = metodo => (metodo === 'DELETE' ? { status: 500, json: { error: { message: 'caído' } } } : null)
    const error = await deshacer(copia)
    sp.fallo = null
    check('si Spotify falla lo dice y se puede reintentar', !!error && M.ultimaDeshacible(copia) !== null, error)
    check('y a la segunda queda bien', await deshacer(copia) === '' && igual(indices(sp, destino), [0, 4]))

    await correr(sp, copia)
    Object.assign(sp.playlists.get(destino), { uris: [sp.canciones[0].uri, sp.canciones[4].uri], puestas: new Map() })
    check('si ya las quitaste tú, no toca nada más', await deshacer(copia) === '' && igual(indices(sp, destino), [0, 4]), indices(sp, destino))

    const grande = lista(sp, 'grande', Array.from({ length: 230 }, (_, i) => 9 + i))
    const muchas = macro({ ...src, playlistId: grande }, 'copy', tgt)
    let posts = 0
    sp.fallo = metodo => (metodo === 'POST' && ++posts === 2 ? { status: 500, json: { error: { message: 'caído' } } } : null)
    const mitad = await correr(sp, muchas)
    sp.fallo = null
    const habia = sp.playlists.get(destino).uris.length
    await deshacer(muchas)
    check('lo que hizo antes de fallar a medias también se deshace', !!mitad.error && habia === 102 && igual(indices(sp, destino), [0, 4]), { habia, error: mitad.error, ahora: sp.playlists.get(destino).uris.length })

    for (let i = 0; i < 12; i += 1) await correr(sp, copia)
    check('se guardan las 10 últimas', copia.deshacer.length === 10, copia.deshacer.length)
    copia.deshacer.forEach((e) => { e.at -= 8 * DIA })
    check('y caducan a los 7 días', M.ultimaDeshacible(copia) === null)
  }
}

async function main () {
  await estadisticas()
  await macros()
  console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo correcto')
  process.exit(fallos ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
