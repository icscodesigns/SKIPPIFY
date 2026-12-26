/**
 * Corazón, historial importado, «Hace un año», «Redescubrimiento», lo que un grupo
 * tiene en común, la playlist del grupo, las recomendaciones, las macros
 * predefinidas y semanales, y la vinculación de la cuenta.
 *
 * Todo contra un Spotify en memoria que aplica los límites del de verdad
 * (scripts/lib/spotify-falso.mjs).
 */
import 'fake-indexeddb/auto'
import { deflateRawSync } from 'node:zlib'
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
const DIA = 86400000
const HORA = 3600000

/** ZIP con entradas comprimidas o sin comprimir, como los que manda Spotify. */
function hacerZip (archivos, { comprimir = true, cifrado = false } = {}) {
  const locales = []
  const centrales = []
  let pos = 0
  for (const [nombre, texto] of archivos) {
    const n = Buffer.from(nombre)
    const crudo = Buffer.from(texto)
    const datos = comprimir ? deflateRawSync(crudo) : crudo
    const l = Buffer.alloc(30)
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(comprimir ? 8 : 0, 8); l.writeUInt16LE(n.length, 26)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(cifrado ? 1 : 0, 8); c.writeUInt16LE(comprimir ? 8 : 0, 10)
    c.writeUInt32LE(datos.length, 20); c.writeUInt32LE(crudo.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(pos, 42)
    locales.push(l, n, datos); centrales.push(c, n)
    pos += 30 + n.length + datos.length
  }
  const dir = Buffer.concat(centrales)
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(archivos.length, 10); fin.writeUInt32LE(dir.length, 12); fin.writeUInt32LE(pos, 16)
  return new File([Buffer.concat([...locales, dir, fin])], 'my_spotify_data.zip')
}
const linea = (fin, titulo, artista, ms = 200000, extra = {}) => ({
  ts: new Date(fin).toISOString(), ms_played: ms, master_metadata_track_name: titulo, master_metadata_album_artist_name: artista,
  spotify_track_uri: `spotify:track:${idDe(`${titulo}|${artista}`)}`, ip_addr: '203.0.113.7', ...extra
})
const falla = async (p) => { try { await p; return '' } catch (e) { return e.message } }

async function main () {
  // ── Canciones y búsqueda ──────────────────────────────────────────────────
  const { claveCancion } = await import('../src/lib/temas.js')
  const T = await import('../src/lib/spotifyTemas.js')

  titulo('Encontrar en Spotify la misma canción, y no otra')
  check('la misma clave con tildes, mayúsculas y artistas de más', claveCancion('Corazón  Partío', 'Alejandro Sanz, Otro') === claveCancion('corazon partio', 'ALEJANDRO SANZ'))
  check('también en otros alfabetos', claveCancion('夜に駆ける', 'YOASOBI') !== '|yoasobi' && claveCancion('夜に駆ける', 'YOASOBI') !== claveCancion('群青', 'YOASOBI'))
  check('sin título no hay clave', claveCancion('', 'X') === '')
  const sp = crearSpotify({
    catalogo: [['Under Pressure - Remastered 2011', 'Queen, David Bowie'], ['Under Pressure', 'Imitadores'], ['Hola', 'Ana'], ['Hola Mundo', 'Ana'], ['Yellow', 'Coldplay'],
      ...Array.from({ length: 130 }, (_, i) => [`Tema ${i} fin`, 'Lote'])]
  })
  const c = sp.cliente
  check('acepta la remasterizada del mismo artista', await T.buscarUri(c, { track: 'Under Pressure', artist: 'Queen' }) === sp.canciones[0].uri)
  check('no confunde el título con otro que lo contiene', await T.buscarUri(c, { track: 'Hola', artist: 'Ana' }) === sp.canciones[2].uri)
  check('no acepta la misma canción de otro artista', await T.buscarUri(c, { track: 'Yellow', artist: 'Otra Banda' }) === '')
  check('ni una que no existe', await T.buscarUri(c, { track: 'No existe', artist: 'Nadie' }) === '')
  const antes = sp.registro.length
  await T.buscarUri(c, { track: 'Hola', artist: 'Ana' })
  check('la segunda vez no vuelve a buscar', sp.registro.length === antes)
  T.guardarUris(); T.olvidarUris()
  check('y lo recuerda al reabrir la app', T.uriConocido({ track: 'Hola', artist: 'Ana' }) === sp.canciones[2].uri)

  titulo('Biblioteca y playlists, con los límites de Spotify')
  const lote = sp.canciones.slice(5).map(x => x.uri)
  await T.guardarEnBiblioteca(c, lote.slice(0, 95))
  check('guarda 95 en lotes de 40', sp.biblioteca.size === 95 && sp.registro.filter(r => r === 'PUT /me/library').length === 3)
  const g = await T.consultarGuardadas(c, lote)
  check('pregunta por 130 y acierta en todas', lote.every((u, i) => g.get(u) === (i < 95)))
  await T.guardarEnBiblioteca(c, lote.slice(0, 95), false)
  check('y las quita', sp.biblioteca.size === 0)
  const pl = await T.crearPlaylist(c, { nombre: 'P' })
  await T.reemplazarPlaylist(c, pl.id, lote)
  check('una playlist de 130 entra entera y en orden', igual(sp.playlists.get(pl.id).uris, lote))
  check('se lee entera, página a página', igual(await T.leerPlaylist(c, pl.id), lote))
  check('añadir sólo mete lo que falta, y dice qué', igual(await T.anadirSinRepetir(c, pl.id, [lote[0], sp.canciones[2].uri]), [sp.canciones[2].uri]) && sp.playlists.get(pl.id).uris.length === 131)
  await T.reemplazarPlaylist(c, pl.id, [])
  check('vaciarla la deja vacía', sp.playlists.get(pl.id).uris.length === 0)
  check('reutiliza la que sigue en la biblioteca', (await T.asegurarPlaylist(c, pl.id, { nombre: 'P' })).id === pl.id)
  sp.biblioteca.delete(`spotify:playlist:${pl.id}`)
  check('y crea otra si la borraste', (await T.asegurarPlaylist(c, pl.id, { nombre: 'P' })).nueva)

  // ── Historial importado ───────────────────────────────────────────────────
  const H = await import('../src/lib/historialSpotify.js')
  titulo('Importar el historial de Spotify')
  const ahora = new Date(2026, 11, 22, 12).getTime() // martes
  const haceUnAno = new Date(2025, 11, 24, 18).getTime()
  const lineas = [
    ...Array.from({ length: 6 }, (_, i) => linea(haceUnAno + i * HORA, 'Vieja', 'Rosalía')),
    ...Array.from({ length: 3 }, (_, i) => linea(haceUnAno + i * HORA + 600000, 'Otra', 'Quevedo')),
    linea(haceUnAno + 9 * HORA, 'Saltada', 'Rosalía', 5000),
    linea(haceUnAno, 'Vieja', 'Rosalía'), // repetida exacta
    { ts: '2025-12-24T10:00:00Z', ms_played: 100000, episode_name: 'Pódcast', master_metadata_track_name: null, master_metadata_album_artist_name: null },
    linea(haceUnAno + 5, 'Oculta', 'X', 200000, { incognito_mode: true })
  ]
  const zip = hacerZip([
    ['Spotify Extended Streaming History/Streaming_History_Audio_2025.json', JSON.stringify(lineas)],
    ['Spotify Extended Streaming History/Streaming_History_Video_2025.json', '[{"mal":1}]'],
    ['Spotify Extended Streaming History/ReadMeFirst.pdf', '%PDF']
  ])
  const avances = []
  const imp = await H.importarArchivos([zip], { avance: (a, b) => avances.push(`${a}/${b}`) })
  check('lee el ZIP tal cual: 10 escuchas, sin repetidas, pódcast ni incógnito', imp.seg.length === 10, imp.seg.length)
  check('sólo abre los archivos de audio y va contando', igual(avances, ['1/1']))
  check('la IP del archivo no se guarda', !JSON.stringify(imp.temas).includes('203.0.113') && Object.keys(imp).join() === 'v,temas,seg,idx,ms,hasta,importadoEn')
  check('es válido para guardarlo', H.esImportadoValido(imp))
  const otra = await H.importarArchivos([zip], { previo: imp })
  check('importarlo dos veces no duplica', otra.seg.length === 10, otra.seg.length)
  const suelto = new File([JSON.stringify([{ endTime: '2024-05-01 10:00', artistName: 'Quevedo', trackName: 'Otra', msPlayed: 180000 }])], 'StreamingHistory_music_0.json')
  const mezcla = await H.importarArchivos([suelto], { previo: imp })
  check('admite el JSON suelto del historial normal y lo suma', mezcla.seg.length === 11)
  check('un ZIP sin comprimir también', (await H.importarArchivos([hacerZip([['Streaming_History_Audio_1.json', JSON.stringify(lineas)]], { comprimir: false })])).seg.length === 10)
  check('un ZIP sin historial lo dice', /no hay historial/.test(await falla(H.importarArchivos([hacerZip([['foto.txt', 'x']])]))))
  check('un ZIP con contraseña lo dice', /contraseña/.test(await falla(H.importarArchivos([hacerZip([['Streaming_History_Audio_1.json', '[]']], { cifrado: true })]))))
  check('un ZIP cortado lo dice', /ZIP|incompleto/.test(await falla(H.importarArchivos([new File([(await zip.arrayBuffer()).slice(0, 200)], 'a.zip')]))))
  check('un JSON roto lo dice', /dañado/.test(await falla(H.importarArchivos([new File(['{'], 'StreamingHistory0.json')]))))
  check('uno sin canciones lo dice', /ninguna canción/.test(await falla(H.importarArchivos([new File(['[]'], 'StreamingHistory0.json')]))))
  const Db = await import('../src/lib/historialDb.js')
  await Db.guardarImportado(imp)
  check('se guarda y se lee igual', igual([...(await Db.leerImportado()).seg], [...imp.seg]))
  await Db.borrarImportado()
  check('y se borra', (await Db.leerImportado()) === undefined)

  // ── Hace un año ───────────────────────────────────────────────────────────
  const { calcularHaceUnAno, ventanaHaceUnAno, etiquetaVentana } = await import('../src/lib/haceUnAno.js')
  const evento = (ms, track, artist, extra = {}) => ({ played_at: new Date(ms).toISOString(), track, artist, duration_ms: 200000, ms_played: 190000, ...extra })
  titulo('Hace un año')
  const hoy = [evento(ahora - 2 * DIA, 'Otra', 'Quevedo')]
  const s = calcularHaceUnAno(hoy, imp, ahora, 'semana')
  check('la semana del 22 al 28 de diciembre de 2025', s.etiqueta === '22 al 28 de diciembre de 2025', s.etiqueta)
  check('artista, canciones y tiempo', s.estado === 'listo' && s.artista.nombre === 'Rosalía' && s.canciones[0].titulo === 'Vieja' && s.canciones[0].n === 6 && s.minutos === 30, s)
  check('el salto no cuenta como escucha', s.escuchas === 9 && !s.canciones.some(x => x.titulo === 'Saltada'))
  check('dice cuál sigue sonando', s.sigue?.titulo === 'Otra')
  check('trae el identificador para no tener que buscarla', T.esUriDeCancion(s.canciones[0].uri))
  check('el día exacto, sin escuchas, se distingue de no tener historial', calcularHaceUnAno(hoy, mezcla, ahora, 'dia').estado === 'sin-escuchas' && calcularHaceUnAno(hoy, null, ahora).estado === 'sin-historial')
  check('el 29 de febrero y el cambio de año no rompen', etiquetaVentana(ventanaHaceUnAno(new Date(2028, 1, 29, 12).getTime(), 'dia')) === '1 de marzo de 2027' && etiquetaVentana(ventanaHaceUnAno(new Date(2027, 0, 1, 12).getTime())) === '29 de diciembre de 2025 al 4 de enero de 2026', etiquetaVentana(ventanaHaceUnAno(new Date(2027, 0, 1, 12).getTime())))

  // ── Redescubrimiento ──────────────────────────────────────────────────────
  const R = await import('../src/lib/redescubrimiento.js')
  titulo('Redescubrimiento')
  const veces = (n, desdeDias, track, extra) => Array.from({ length: n }, (_, i) => evento(ahora - desdeDias * DIA - i * DIA, track, 'Artista', extra))
  const ev = [...veces(9, 90, 'Olvidada'), ...veces(12, 61, 'Más oída'), ...veces(20, 3, 'De ahora'), ...veces(7, 100, 'Pocas'),
    ...veces(9, 80, 'Con salto reciente'), evento(ahora - DIA, 'Con salto reciente', 'Artista', { ms_played: 10000 }),
    ...veces(9, 90, 'Siempre saltada', { ms_played: 10000 })]
  const o = R.cancionesOlvidadas(ev, null, ahora)
  check('salen las de 8 escuchas o más y 60 días sin sonar, por escuchas', igual(o.map(x => x.titulo), ['Más oída', 'Olvidada']), o.map(x => x.titulo))
  check('dice en qué mes fue la número 1', o[0].numeroUno === 'octubre', o[0].numeroUno)
  check('cuenta lo importado', R.cancionesOlvidadas([], H.crearAcumulador() && imp, ahora).length === 0 && R.cancionesOlvidadas(Array.from({ length: 3 }, (_, i) => evento(haceUnAno + 20 * DIA + i * DIA, 'Vieja', 'Rosalía')), imp, ahora)[0]?.n === 9)
  check('la del día no cambia en todo el día y «Otra» avanza', R.indiceDelDia(10, ahora) === R.indiceDelDia(10, ahora + HORA) && R.indiceDelDia(10, ahora, 1) === (R.indiceDelDia(10, ahora) + 1) % 10 && R.indiceDelDia(0, ahora) === -1)
  check('el texto del olvido', R.textoOlvido(ahora - 70 * DIA, ahora) === 'Hace 2 meses que no la oyes' && R.textoOlvido(ahora - 61 * DIA, ahora) === 'Hace 2 meses que no la oyes' && R.textoOlvido(ahora - 400 * DIA, ahora) === 'Hace más de un año que no la oyes')

  // ── Lo que un grupo tiene en común ────────────────────────────────────────
  const G = await import('../src/lib/gruposComunes.js')
  titulo('Canciones en común, cara a cara, reto, quién lo trajo y wrapped')
  const M = [{ uid: 'a', nombre: 'Ana' }, { uid: 'b', nombre: 'Bea' }, { uid: 'c', nombre: 'Carlos' }]
  const ref = Date.UTC(2026, 11, 23, 12) // miércoles
  const lunes = Date.UTC(2026, 11, 21)
  let eid = 0
  const tupla = (ms, track, artist, pct = 95) => [`e${eid += 1}`, ms, track, artist, 200000, pct >= 80 ? pct * 2000 : 0, pct * 2000]
  const rep = (n, base, track, artist, pct) => Array.from({ length: n }, (_, i) => tupla(base + i * HORA, track, artist, pct))
  const E = new Map([
    ['a', [...rep(3, lunes + HORA, 'Himno', 'X'), ...rep(2, lunes + 5 * HORA, 'Sólo dos', 'Y'), ...rep(5, lunes + 9 * HORA, 'Mía', 'Z'), tupla(lunes + 20 * HORA, 'Saltada', 'W', 10)]],
    ['b', [...rep(1, lunes + HORA, 'HIMNO', 'X'), ...rep(4, lunes + 5 * HORA, 'Sólo dos', 'Y'), ...rep(6, lunes + 12 * HORA, 'De Bea', 'V'), tupla(lunes + 20 * HORA, 'Saltada', 'W', 10)]],
    ['c', rep(1, lunes + HORA, 'Himno', 'X')],
    ['ido', rep(9, lunes + HORA, 'De quien se fue', 'X')]
  ])
  const com = G.enComun(M, E, 'semana', ref)
  check('el himno es la que oye más gente, no la que más suena', com.canciones[0].track === 'Himno' && com.canciones[0].personas.length === 3 && com.canciones[0].n === 5, com.canciones)
  check('sólo las de dos o más, sin saltos ni gente que se fue', com.canciones.length === 2 && com.canciones[1].personas[0].nombre === 'Bea')
  check('artistas que os unen', com.artistas[0].nombre === 'X' && com.artistas[0].personas.length === 3)
  check('la semana y el mes son periodos distintos', G.enComun(M, new Map([['a', [tupla(Date.UTC(2026, 11, 3), 'T', 'A')]], ['b', [tupla(Date.UTC(2026, 11, 4), 'T', 'A')]]]), 'mes', ref).canciones.length === 1 && G.enComun(M, new Map([['a', [tupla(Date.UTC(2026, 11, 3), 'T', 'A')]], ['b', [tupla(Date.UTC(2026, 11, 4), 'T', 'A')]]]), 'semana', ref).canciones.length === 0)
  const cara = G.caraACara(E, 'a', 'b', 'semana', ref)
  check('cara a cara: cifras de cada uno', cara.yo.canciones === 3 && cara.otro.canciones === 3 && cara.yo.escuchas === 10 && cara.otro.escuchas === 11 && cara.yo.terminadas === 100, cara)
  check('el mismo % que en la ficha del miembro', cara.porcentaje === Math.round((Math.min(0.3, 1 / 11) + Math.min(0.2, 4 / 11)) * 100), cara.porcentaje)
  check('sin semana anterior no se inventa un cambio', cara.cambio === null)
  const conAntes = new Map([['a', [...E.get('a'), ...rep(2, lunes - 3 * DIA, 'A', 'X')]], ['b', [...E.get('b'), ...rep(2, lunes - 3 * DIA, 'A', 'X')]]])
  check('con ella, dice cuánto ha cambiado', G.caraACara(conAntes, 'a', 'b', 'semana', ref).cambio === cara.porcentaje - 100)
  check('lo que os une, con las veces de cada uno', cara.canciones[0].track === 'Sólo dos' && cara.canciones[0].tuyas === 2 && cara.canciones[0].suyas === 4)
  check('para descubriros: una de cada lado', cara.paraTi.track === 'De Bea' && cara.paraOtro.track === 'Mía')
  check('sin escuchas de uno no hay %', G.caraACara(new Map([['a', E.get('a')]]), 'a', 'b', 'semana', ref).porcentaje === null)
  check('himnos para la macro: las que oyen tres o más', igual(G.himnos(M, E, ref).map(x => x.track), ['Himno']))
  check('la nº 1 de cada amigo que yo no he oído', igual(G.numerosUnoQueMeFaltan(M, E, 'a', ref).map(x => [x.track, x.de]), [['De Bea', 'Bea']]))

  const semanas = [0, 1, 2].map(i => ref + i * 7 * DIA)
  const previo = new Map(M.map(m => [m.uid, [...rep(30, ref - 7 * DIA, 'P', 'Viejo'), ...rep(30, ref, 'P', 'Viejo'), ...rep(30, ref + 7 * DIA, 'P', 'Viejo')]]))
  const retos = semanas.map(t => G.retoDeLaSemana(M, previo, t))
  check('el reto cambia cada semana y pasan los tres', new Set(retos.map(r => r.tipo)).size === 3, retos.map(r => r.tipo))
  check('sin semana anterior, el de coincidir', G.retoDeLaSemana(M, E, ref).tipo === 'comunes' && G.retoDeLaSemana(M, E, ref).hecho === 2 && G.retoDeLaSemana(M, E, ref).meta === 6 && !G.retoDeLaSemana(M, E, ref).cumplido)
  check('en solitario no hay reto', G.retoDeLaSemana([M[0]], E, ref) === null)
  const semArt = semanas.find((t, i) => retos[i].tipo === 'artistas')
  const lunArt = Date.UTC(2026, 11, 21) + (semArt - ref)
  const nuevos = new Map([['a', [...rep(3, lunArt - 5 * DIA, 'P', 'Viejo'), ...rep(1, lunArt + HORA, 'N', 'Nuevo'), ...rep(1, lunArt + 2 * HORA, 'P', 'Viejo')]], ['b', rep(4, lunArt + HORA, 'N', 'Recién llegado')]])
  const rArt = G.retoDeLaSemana(M, nuevos, semArt)
  check('artistas nuevos: cuenta los que no habías oído, y no a quien acaba de llegar', rArt.hecho === 1 && rArt.aportes[0].nombre === 'Ana', rArt)

  const base = Date.UTC(2026, 10, 1)
  const trajo = new Map([
    ['a', [...rep(1, base, 'R', 'R'), ...rep(3, base + 20 * DIA, 'Pegadiza', 'P')]],
    ['b', [...rep(1, base, 'R', 'R'), ...rep(2, base + 22 * DIA, 'Pegadiza', 'P')]],
    ['c', rep(5, base + 23 * DIA, 'Pegadiza', 'P')]
  ])
  const q = G.quienLoTrajo(M, trajo)
  check('quién lo trajo: Ana a Bea; Carlos, recién llegado, no cuenta', q.length === 1 && q[0].trajo === 'Ana' && igual(q[0].seguidores, ['Bea']), q)

  const nov = Date.UTC(2026, 10, 10)
  const W = new Map([['a', [...rep(4, nov, 'H', 'X'), ...rep(1, nov + DIA, 'q', 'Q')]], ['b', rep(3, nov, 'H', 'X')], ['c', [...rep(1, nov, 'H', 'X'), ...rep(9, nov + DIA, 'j', 'Jazz')]]])
  const w = G.wrappedDelGrupo(M, W, ref)
  check('wrapped del mes cerrado: himno, dúo, el que va por libre y líder', w.clave === '2026-11' && w.mes === 'noviembre' && w.himno.track === 'H' && w.duo.a === 'Ana' && w.duo.b === 'Bea' && w.distinto.nombre === 'Carlos' && w.lider.nombre === 'Carlos' && w.escuchas === 18, w)
  check('wrapped de grupo: reparto, distintas, meses y horas del día', igual(w.reparto.map(x => x.nombre)[0], 'Carlos') && w.reparto.length === 3 && Math.abs(w.reparto.reduce((s, x) => s + x.minutos, 0) - w.minutos) < 0.01 && w.cancionesDistintas === 3 && w.artistasDistintos === 3 && w.dias === 30 && w.meses.valores.length === 12 && w.meses.actual === 10 && Math.abs(w.meses.valores[10] - w.minutos) < 0.01 && w.meses.valores[11] === null && w.horasDelDia.length === 24 && w.horasDelDia.some(x => x > 0), w)
  check('con uno solo no hay wrapped de grupo', G.wrappedDelGrupo(M, new Map([['a', W.get('a')]]), ref) === null)
  const { cifrasWrappedGrupo } = await import('../src/lib/wrappedGrupo.js')
  const { STAT_ICONOS } = await import('../src/lib/statIconos.js')
  check('sus cinco cifras tienen icono propio', cifrasWrappedGrupo(w).length === 5 && cifrasWrappedGrupo(w).every(x => STAT_ICONOS[x.icono]))
  check('en enero mira a diciembre del año anterior', G.wrappedDelGrupo(M, new Map([['a', rep(1, Date.UTC(2026, 11, 5), 'H', 'X')], ['b', rep(1, Date.UTC(2026, 11, 5), 'H', 'X')]]), Date.UTC(2027, 0, 3)).clave === '2026-12')

  // ── Playlist del grupo ────────────────────────────────────────────────────
  const P = await import('../src/lib/playlistGrupo.js')
  titulo('Playlist del grupo')
  const sem = '2026-12-14'
  const ini = Date.parse(`${sem}T00:00:00Z`)
  const L = new Map([
    ['a', [...rep(5, ini, 'A1', 'Aa'), ...rep(3, ini + DIA, 'Común', 'Cc'), ...rep(1, ini - HORA, 'De antes', 'Aa')]],
    ['b', [...rep(4, ini, 'Común', 'Cc'), ...rep(2, ini + DIA, 'B2', 'Bb'), ...Array.from({ length: 15 }, (_, i) => tupla(ini + 2 * DIA + i * HORA, `Cola ${i}`, 'Bb'))]]
  ])
  const lista = G.listaDelGrupo(M, L, sem, 10)
  check('alterna una de cada uno y la repetida sale una vez con los dos nombres', igual(lista.slice(0, 3).map(x => [x.track, x.de]), [['A1', ['Ana']], ['Común', ['Bea', 'Ana']], ['B2', ['Bea']]]), lista.slice(0, 3))
  check('como mucho 10 por persona, y sólo de esa semana', lista.length === 11 && !lista.some(x => x.track === 'De antes'), lista.length)
  check('con 5 por persona, menos', G.listaDelGrupo(M, L, sem, 5).length === 6)
  const lunes6 = Date.UTC(2026, 11, 21, 6)
  check('cambia el lunes a las 6 UTC', P.semanaDeTurno(lunes6 - 1) === '2026-12-07' && P.semanaDeTurno(lunes6) === '2026-12-14')
  check('y anuncia el siguiente', P.proximaRenovacion(lunes6) === lunes6 + 7 * DIA && P.proximaRenovacion(lunes6 - 1) === lunes6)
  const cfg = P.nuevaConfig({ mantiene: 'a', porMiembro: 7, alRenovar: 'raro' }, 1)
  check('ajustes no válidos vuelven a los de fábrica', cfg.porMiembro === 10 && cfg.alRenovar === 'sustituir')
  const plId = idDe('pl')
  const entradas = [
    { id: '1', persona: 'a', hlc: '1', data: cfg },
    { id: '2', persona: 'b', hlc: '9', data: P.nuevaConfig({ mantiene: 'b' }) }, // no es admin
    { id: '3', persona: 'b', hlc: '8', data: P.nuevoEstado({ semana: sem, id: idDe('trampa'), total: 1 }) }, // no la mantiene
    { id: '4', persona: 'a', hlc: '3', data: P.nuevoEstado({ semana: sem, id: plId, total: 11 }) },
    { id: '5', persona: 'a', hlc: '2', data: P.nuevoEstado({ semana: '2026-12-07', id: plId, total: 9 }) }
  ]
  const leida = P.leerPlaylistGrupo(entradas, new Set(['a', 'b']), new Set(['a']))
  check('sólo manda un administrador y sólo cuenta el estado de quien la mantiene', leida.mantiene === 'a' && leida.estado.id === plId && leida.estado.semana === sem)
  check('si quien la mantiene se va, lo dice', P.leerPlaylistGrupo(entradas, new Set(['b']), new Set(['a'])).huerfana)
  check('toca renovar sólo con semana nueva, a quien la mantiene y sin fallo reciente', !P.tocaRenovar(leida, 'a', 0, lunes6 + DIA) && P.tocaRenovar(leida, 'a', 0, lunes6 + 7 * DIA) && !P.tocaRenovar(leida, 'b', 0, lunes6 + 7 * DIA) && !P.tocaRenovar(leida, 'a', lunes6 + 7 * DIA - 1000, lunes6 + 7 * DIA))
  const sg = crearSpotify({ catalogo: [['A1', 'Aa'], ['Común', 'Cc'], ['B2', 'Bb'], ['Nueva', 'Nn']] })
  let rec = ''
  const r1 = await P.renovar(sg.cliente, { nombreGrupo: 'Amigos', lista, semana: sem, id: '', alRenovar: 'sustituir', semanaAnterior: '', recordar: x => { rec = x } })
  check('la crea pública, con las que existen y en orden', igual(sg.titulos(r1.id), ['A1', 'Común', 'B2']) && sg.playlists.get(r1.id).public === true && rec === r1.id && r1.perdidas === 8, r1)
  const lista2 = [{ track: 'Nueva', artist: 'Nn' }]
  const r2 = await P.renovar(sg.cliente, { nombreGrupo: 'Amigos', lista: lista2, semana: '2026-12-21', id: r1.id, alRenovar: 'sustituir', semanaAnterior: sem })
  check('al renovar es la misma, con las canciones nuevas', r2.id === r1.id && igual(sg.titulos(r1.id), ['Nueva']) && sg.playlists.size === 1)
  let copiada = ''
  await P.renovar(sg.cliente, { nombreGrupo: 'Amigos', lista, semana: '2026-12-28', id: r1.id, alRenovar: 'guardar', semanaAnterior: '2026-12-21', recordarCopia: x => { copiada = x } })
  const copia = [...sg.playlists.values()].find(p => p.id !== r1.id)
  check('«guardar la anterior aparte» deja una copia con su fecha', copia && igual(sg.titulos(copia.id), ['Nueva']) && copia.name === 'Amigos · 21 dic' && copiada === '2026-12-21' && sg.titulos(r1.id).length === 3, copia)
  await P.renovar(sg.cliente, { nombreGrupo: 'Amigos', lista, semana: '2026-12-28', id: r1.id, alRenovar: 'guardar', semanaAnterior: '2026-12-21', copiada: '2026-12-21' })
  check('reintentar no copia dos veces', sg.playlists.size === 2)
  const antesFallo = sg.titulos(r1.id)
  sg.fallo = (m, p) => (p === '/search' ? { status: 500, json: {} } : null)
  T.olvidarUris(); almacen.delete('skippify-uris')
  check('si falla la búsqueda, la playlist se queda como estaba', !!(await falla(P.renovar(sg.cliente, { nombreGrupo: 'Amigos', lista: lista2, semana: '2027-01-04', id: r1.id, alRenovar: 'sustituir' }))) && igual(sg.titulos(r1.id), antesFallo))
  sg.fallo = null
  check('se puede cortar a medias sin tocarla', /Interrumpido/.test(await falla(P.renovar(sg.cliente, { nombreGrupo: 'A', lista: lista2, semana: '2027-01-04', id: r1.id, alRenovar: 'sustituir', seguir: () => false }))) && igual(sg.titulos(r1.id), antesFallo))
  check('sin canciones no crea nada', (await P.renovar(sg.cliente, { nombreGrupo: 'A', lista: [], semana: sem, id: '' })) === null)

  // ── Con la app cerrada ────────────────────────────────────────────────────
  titulo('Renovación con la app cerrada (puente nativo)')
  const { crearSpotifyFondo } = await import('../src/bg/spotifyFondo.js')
  let frenos = 1
  const nativo = {
    spotifyConectado: () => true,
    spotify (id, metodo, ruta, cuerpo) {
      if (metodo === 'GET' && ruta.startsWith('/search') && frenos-- > 0) return setTimeout(() => window.__lhSpotify(id, 429, ''))
      const r = sg.responder(metodo, ruta, cuerpo || null)
      setTimeout(() => window.__lhSpotify(id, r.status, r.json === null ? '' : JSON.stringify(r.json)))
    }
  }
  const sinPuente = crearSpotifyFondo(() => undefined)
  const fondo = crearSpotifyFondo(() => nativo, { esperar: async () => {} })
  check('sabe si hay sesión', fondo.connected.value === true && sinPuente.connected.value === false)
  const r3 = await P.renovar(fondo, { nombreGrupo: 'Amigos', lista, semana: '2027-01-04', id: r1.id, alRenovar: 'sustituir', semanaAnterior: '' })
  check('renueva la misma playlist, esperando si Spotify lo pide', r3.id === r1.id && r3.total === 3)
  check('un rechazo llega como error con su código', await fondo.api('/playlists/noexiste').catch(e => e.status) === 404)

  // ── Recomendaciones ───────────────────────────────────────────────────────
  const Rec = await import('../src/lib/recomendaciones.js')
  titulo('Recomendaciones')
  const nombres = new Map([['a', 'Ana'], ['b', 'Bea'], ['c', 'Carlos']])
  const nueva = Rec.nuevaRecomendacion({ para: 'b', track: 'Hola', artist: 'X', nota: 'n'.repeat(500) }, ref)
  check('la nota se recorta a 140', nueva.nota.length === 140)
  check('sin canción o sin destinatario no sale nada', Rec.nuevaRecomendacion({ para: '', track: 'x' }) === null && Rec.nuevaRecomendacion({ para: 'b', track: '  ' }) === null)
  const er = [{ id: 'r1', persona: 'a', data: nueva }, { id: 'r2', persona: 'c', data: Rec.nuevaRespuesta('r1', ref) }, { id: 'r3', persona: 'ido', data: nueva }]
  check('le llega sólo a quien iba y de quien sigue en el grupo', Rec.leerRecomendaciones(er, nombres, 'b', ref).recibidas.length === 1 && Rec.leerRecomendaciones(er, nombres, 'c', ref).recibidas.length === 0)
  check('otro no puede responder por el destinatario', Rec.leerRecomendaciones(er, nombres, 'a', ref).enviadas[0].gustado === false)
  er.push({ id: 'r4', persona: 'b', data: Rec.nuevaRespuesta('r1', ref) })
  check('quien la mandó ve que ha gustado', Rec.leerRecomendaciones(er, nombres, 'a', ref).enviadas[0].gustado === true)
  check('caducan a los 60 días y se retiran las mías', Rec.leerRecomendaciones(er, nombres, 'b', ref + 61 * DIA).recibidas.length === 0 && igual(Rec.caducadas(er, 'a', ref + 61 * DIA), ['r1']) && !Rec.caducadas(er, 'a', ref).length)

  // ── Client ID y tutorial ──────────────────────────────────────────────────
  const C = await import('../src/lib/clientId.js')
  titulo('Client ID y tutorial para vincular')
  const id = '3f2a9b8c7d6e5f4031a2b3c4d5e6f708'
  check('se rescata de lo que se haya copiado', [id, ` ${id}\n`, `Client ID ${id}`, `https://developer.spotify.com/dashboard/${id}/settings`, id.toUpperCase()].every(x => C.extraerClientId(x) === id))
  check('no se inventa uno', ['', 'hola', id.slice(1), `${id}a`, 'skippify://spotify-auth'].every(x => C.extraerClientId(x) === ''))
  check('dice qué falla', /Faltan caracteres: lleva 31/.test(C.problemaClientId(id.slice(1))) && /Sobran/.test(C.problemaClientId(`${id}a`)) && /dirección/.test(C.problemaClientId('skippify://spotify-auth')) && /«a» a la «f»/.test(C.problemaClientId('zzz')) && C.problemaClientId(id) === '' && C.problemaClientId('') === '')
  const cuentas = crearSpotify({ clientes: [id] })
  check('reconoce una aplicación que existe y una que no', await C.existeAplicacion(id, 'skippify://spotify-auth', cuentas.fetch) === true && await C.existeAplicacion('0'.repeat(32), 'skippify://spotify-auth', cuentas.fetch) === false)
  check('sin red no lo da por malo', await C.existeAplicacion(id, 'x', async () => { throw new Error('red') }) === null && await C.existeAplicacion(id, 'x', async () => new Response('<html>', { status: 503 })) === null)
  localStorage.setItem('skippify-tutorial-spotify', JSON.stringify({ abierto: true, paso: 5, hechos: { uri: true }, clientId: id, at: Date.now() - 60000 }))
  const { useTutorialSpotify, PASOS_VINCULAR } = await import('../src/composables/useTutorialSpotify.js')
  const tuto = useTutorialSpotify()
  check('si Android cierra la app, sigue donde estaba', tuto.state.abierto && PASOS_VINCULAR[tuto.state.paso] === 'pegar' && tuto.state.hechos.uri && tuto.state.clientId === id)
  tuto.irA('conectar'); tuto.alVincular()
  check('al vincular salta a la comprobación', PASOS_VINCULAR[tuto.state.paso] === 'listo')
  tuto.terminar()
  check('al terminar no deja rastro', !tuto.state.abierto && tuto.state.paso === 0 && !localStorage.getItem('skippify-tutorial-spotify'))
  tuto.alVincular()
  check('cerrado no se abre solo', !tuto.state.abierto && tuto.state.paso === 0)

  // ── La cuenta: vincular, corazón y acciones ───────────────────────────────
  const { useSpotify } = await import('../src/composables/useSpotify.js')
  const { useAccionesSpotify } = await import('../src/composables/useAccionesSpotify.js')
  const { useCorazon } = await import('../src/composables/useCorazon.js')
  const { useAviso } = await import('../src/composables/useAviso.js')
  const { createSSRApp, h } = await import('vue')
  const { renderToString } = await import('vue/server-renderer')
  const real = crearSpotify({ clientes: [id], catalogo: [['Hola', 'Ana'], ['Adiós', 'Ana'], ['Tercera', 'Bea'], ['Vieja', 'Rosalía']] })
  globalThis.fetch = real.fetch
  const cuenta = useSpotify()
  const { aviso } = useAviso()
  let corazon, acciones
  const avisosVue = console.warn
  console.warn = () => {}
  await renderToString(createSSRApp({ setup () { corazon = useCorazon(); acciones = useAccionesSpotify(); return () => h('i') } }))
  console.warn = avisosVue

  titulo('Sin cuenta vinculada')
  check('el corazón no sabe nada ni llama a Spotify', corazon.guardada({ track: 'Hola', artist: 'Ana' }) === null && (await corazon.comprobar({ track: 'Hola', artist: 'Ana' }), real.registro.length === 0))
  const pet = acciones.peticionCuenta.value
  await acciones.encolar({ track: 'Hola', artist: 'Ana' })
  check('una acción bloqueada lleva a vincular y no llama a Spotify', acciones.peticionCuenta.value === pet + 1 && real.registro.length === 0)

  titulo('Vincular la cuenta de principio a fin')
  cuenta.setClientId(id)
  let destino = ''
  window.location.assign = (u) => { destino = u }
  await cuenta.connect()
  const u = new URL(destino)
  check('va a la autorización con PKCE y la dirección que da el tutorial', u.origin === 'https://accounts.spotify.com' && u.searchParams.get('code_challenge_method') === 'S256' && u.searchParams.get('redirect_uri') === cuenta.redirectUri())
  await cuenta.consumeRedirect('http://localhost/?code=codigo-bueno&state=falso')
  check('una respuesta ajena no vincula', !cuenta.connected.value && /no corresponde/.test(cuenta.state.error))
  cuenta.state.error = ''
  await cuenta.consumeRedirect('http://localhost/?error=texto-de-otra-app')
  check('un error ajeno ni se enseña ni corta el inicio de sesión', cuenta.state.error === '')
  await cuenta.consumeRedirect(`http://localhost/?error=access_denied&state=${u.searchParams.get('state')}`)
  check('cancelar lo explica', /cancelado/.test(cuenta.state.error))
  await cuenta.consumeRedirect(`http://localhost/?code=codigo-bueno&state=${u.searchParams.get('state')}`)
  check('la buena sí, con todos los permisos y el perfil', cuenta.connected.value && cuenta.missingScopes().length === 0 && cuenta.state.profile.product === 'premium')

  titulo('Corazón')
  const hola = { track: 'Hola', artist: 'Ana' }
  real.sonando = real.canciones[0]
  real.biblioteca.add(real.canciones[0].uri)
  await corazon.comprobar(hola)
  check('enseña lo que dice Spotify', corazon.guardada(hola) === true)
  await corazon.alternar(hola)
  check('quitarlo lo quita en Spotify', corazon.guardada(hola) === false && !real.biblioteca.has(real.canciones[0].uri))
  await corazon.alternar(hola)
  check('y ponerlo lo pone', corazon.guardada(hola) === true && real.biblioteca.has(real.canciones[0].uri))
  real.fallo = m => (m === 'DELETE' ? { status: 500, json: { error: { message: 'x' } } } : null)
  await corazon.alternar(hola)
  check('si Spotify falla, vuelve a como estaba y avisa', corazon.guardada(hola) === true && aviso.value.error)
  real.fallo = null
  real.biblioteca.add(real.canciones[1].uri)
  await corazon.alternar({ track: 'Adiós', artist: 'Ana' })
  check('si ya estaba y no se sabía, no la quita', real.biblioteca.has(real.canciones[1].uri) && corazon.guardada({ track: 'Adiós', artist: 'Ana' }) === true)
  await Promise.all([corazon.alternar({ track: 'Tercera', artist: 'Bea' }), corazon.alternar({ track: 'Tercera', artist: 'Bea' })])
  check('dos toques seguidos cuentan como uno', real.biblioteca.has(real.canciones[2].uri))
  await corazon.alternar({ track: 'Inventada', artist: 'Nadie' })
  check('una que Spotify no tiene lo dice', /No encuentro/.test(aviso.value.texto))
  real.recientes = [real.canciones[3]]
  await corazon.comprobarFilas([{ track: 'Vieja', artist: 'Rosalía' }, { track: 'Nada', artist: 'Nadie' }])
  check('las filas conocidas se consultan de una vez y las otras quedan sin saber', corazon.guardada({ track: 'Vieja', artist: 'Rosalía' }) === false && corazon.guardada({ track: 'Nada', artist: 'Nadie' }) === null)

  titulo('Acciones de un toque')
  await acciones.encolar(hola)
  check('poner en cola', igual(real.cola, ['Hola']) && /a continuación/.test(aviso.value.texto))
  const temas = [hola, { track: 'Vieja', artist: 'Rosalía' }, { track: 'Inventada', artist: 'Nadie' }]
  const p1 = await acciones.crearPlaylistCon({ clave: 'k', nombre: 'Olvidadas', temas })
  check('crear playlist, y dice las que faltan', igual(real.titulos(p1.id), ['Hola', 'Vieja']) && /creada con 2 canciones. 1 no están/.test(aviso.value.texto) && aviso.value.enlace.url.includes(p1.id), aviso.value.texto)
  const p2 = await acciones.crearPlaylistCon({ clave: 'k', nombre: 'Olvidadas', temas: [hola] })
  check('repetirlo renueva la misma', p2.id === p1.id && igual(real.titulos(p1.id), ['Hola']) && /renovada con 1 canción/.test(aviso.value.texto))
  await acciones.seguirPlaylist(idDe('ajena'))
  check('guardar la playlist de otro', real.biblioteca.has(`spotify:playlist:${idDe('ajena')}`))
  real.fallo = (m, p) => (p === '/me/player/queue' ? { status: 404, json: { error: { message: 'x', reason: 'NO_ACTIVE_DEVICE' } } } : null)
  await acciones.encolar(hola)
  check('sin nada sonando lo explica en español', aviso.value.error && /[Ss]potify/.test(aviso.value.texto) && acciones.ocupado.value === '', aviso.value.texto)
  real.fallo = null

  // ── Macros ────────────────────────────────────────────────────────────────
  const Mac = await import('../src/composables/useMacros.js')
  const { MACROS_PREDEFINIDAS, borradorDe } = await import('../src/lib/macrosPredefinidas.js')
  const F = await import('../src/lib/fuentesMacro.js')
  titulo('Macros predefinidas')
  check('son diez, con nombres distintos', MACROS_PREDEFINIDAS.length === 10 && new Set(MACROS_PREDEFINIDAS.map(p => p.nombre)).size === 10)
  for (const p of MACROS_PREDEFINIDAS) {
    const error = Mac.validateDraft(borradorDe(p))
    check(`«${p.nombre}» ${p.pide ? 'pide la playlist' : 'queda lista con un toque'}`, p.pide ? !!error : !error, error)
  }
  real.top = [real.canciones[1]]
  F.registrarFuente('olvidadas', async () => [hola, { track: 'Inventada', artist: 'Nadie' }])
  F.registrarFuente('hace_un_ano', async () => [{ track: 'Vieja', artist: 'Rosalía' }])
  F.registrarFuente('grupo_himnos', async () => [{ track: 'Tercera', artist: 'Bea' }])
  F.registrarFuente('grupo_numero1', async () => [{ track: 'Adiós', artist: 'Ana' }])
  const de = i => MACROS_PREDEFINIDAS.find(p => p.id === i)
  const probar = async (i) => { const m = Mac.createMacro(borradorDe(de(i))); return [m, await Mac.runMacro(m, cuenta)] }
  for (const [i, espera] of [['olvidadas', ['Hola']], ['tal-dia', ['Vieja']], ['himnos', ['Tercera']], ['top-a-mano', ['Adiós']], ['para-luego', ['Hola']]]) {
    const [m, r] = await probar(i)
    check(`«${de(i).nombre}» crea su playlist con lo suyo`, !r.error && igual(real.titulos(m.target.playlistId), espera), [r.error, real.titulos(m.target.playlistId)])
  }
  real.cola.length = 0
  await probar('me-falta')
  check('«Lo que me falta» va a la cola', igual(real.cola, ['Adiós']))
  real.biblioteca.delete(real.canciones[0].uri)
  await probar('boton-favoritos')
  check('«Botón de favoritos» guarda la que suena', real.biblioteca.has(real.canciones[0].uri))
  // Las de escuchas repetidas: la que suena se ha oído justo las veces que piden.
  const { setEvents } = (await import('../src/stores/events.js')).useEventStore()
  const oidas = n => setEvents(Array.from({ length: n }, (_, i) => evento(Date.now() - (i + 1) * HORA, 'Hola', 'Ana')))
  for (const [i, n] of [['enganches', 3], ['megusta-auto', 5]]) {
    oidas(n - 2) // más la que suena ahora
    real.biblioteca.delete(real.canciones[0].uri)
    const [m, r] = await probar(i)
    const pronto = r.applied
    oidas(n - 1)
    await Mac.runMacro(m, cuenta)
    const hecha = i === 'enganches' ? igual(real.titulos(m.target.playlistId), ['Hola']) : real.biblioteca.has(real.canciones[0].uri)
    check(`«${de(i).nombre}» actúa a la ${n}.ª escucha, no antes`, !r.error && pronto === 0 && hecha, [r, pronto, hecha])
  }

  titulo('Macros semanales')
  const olv = Mac.useMacros().macros.find(m => m.preset === 'olvidadas')
  check('hecha esta semana, ya no está pendiente', !Mac.macrosSemanalesPendientes().includes(olv))
  olv.cursor.semana = '2026-01-05'; olv.cursor.lastRunAt = new Date(Date.now() - 8 * DIA).toISOString()
  check('a la siguiente, sí', Mac.macrosSemanalesPendientes().includes(olv))
  check('las que van a la cola nunca suenan sin pedirlo', !Mac.macrosSemanalesPendientes(Date.now() + 9 * DIA).some(m => m.preset === 'me-falta'))
  F.registrarFuente('olvidadas', async () => [{ track: 'Vieja', artist: 'Rosalía' }])
  const plOlv = olv.target.playlistId
  await Mac.runMacro(olv, cuenta)
  check('se renueva entera en la misma playlist', olv.target.playlistId === plOlv && igual(real.titulos(plOlv), ['Vieja']))
  real.playlists.set(idDe('mia'), { id: idDe('mia'), name: 'Mía', owner: { id: 'yo' }, uris: [real.canciones[2].uri] })
  const aMia = Mac.createMacro({ source: { type: 'olvidadas' }, action: { type: 'copy' }, target: { type: 'playlist', playlistId: idDe('mia'), playlistName: 'Mía' } })
  await Mac.runMacro(aMia, cuenta); await Mac.runMacro(aMia, cuenta)
  check('en una playlist tuya sólo añade lo que falta, nunca la vacía', igual(real.titulos(idDe('mia')), ['Tercera', 'Vieja']))

  titulo('Editar una macro')
  const idAntes = aMia.id
  Mac.updateMacro(aMia.id, { name: 'Renombrada', source: { type: 'olvidadas' }, action: { type: 'copy' }, target: { type: 'liked' } })
  check('cambiar nombre y destino conserva lo ya procesado', aMia.id === idAntes && aMia.name === 'Renombrada' && aMia.target.type === 'liked' && aMia.cursor.semana !== '')
  Mac.updateMacro(aMia.id, { name: 'Otra', source: { type: 'top_tracks' }, action: { type: 'copy' }, target: { type: 'liked' } })
  check('cambiar el origen empieza de cero', aMia.id !== idAntes && aMia.cursor.seen.length === 0 && aMia.cursor.semana === '')
  const m2 = Mac.useMacros().macros.find(m => m.preset === 'para-luego')
  const idPl = m2.target.playlistId
  Mac.updateMacro(m2.id, { ...borradorDe(de('para-luego')), name: 'x' })
  const conserva = m2.target.playlistId === idPl
  Mac.updateMacro(m2.id, { ...borradorDe(de('para-luego')), target: { type: 'new_playlist', newPlaylistName: 'Otra' } })
  check('la playlist creada se conserva salvo que cambie de nombre', conserva && m2.target.playlistId === '')
  check('editar una que no existe no hace nada', Mac.updateMacro('nada', {}) === null)

  const macrosGuardadas = JSON.stringify([...almacen.entries()])
  await new Promise(resolve => setTimeout(resolve, 50))
  check('todo queda guardado en el móvil', macrosGuardadas.includes('Olvidadas de la semana') || JSON.stringify([...almacen.entries()]).includes('Olvidadas de la semana'))

  console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo correcto')
  process.exit(fallos ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
