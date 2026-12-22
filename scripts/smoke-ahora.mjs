/**
 * Lo que suena en directo: la nota cifrada de «ahora» (quién puede leerla y
 * mandarla), la escucha abierta de los relays, «Escuchar a la vez» paso a paso con
 * un reloj simulado, y «Tu historia con esta canción».
 */
import 'fake-indexeddb/auto'
import { crearSpotify } from './lib/spotify-falso.mjs'

const almacen = new Map()
globalThis.localStorage = { getItem: k => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, String(v)), removeItem: k => almacen.delete(k) }

const { LocalHost, MemoryTransport } = await import('../src/vendor/localhost-core/index.ts')
const { IdbStorage } = await import('../src/lib/localhost/idbStorage.js')
const { abrirAhora, etiquetasDe, posicionEn, sellarAhora, sigueSonando } = await import('../src/lib/localhost/ahora.js')
const { NostrTransport, LH_KIND } = await import('../src/lib/localhost/nostrTransport.js')
const { MOTIVOS, nuevoSeguimiento, paso } = await import('../src/lib/escucharJuntos.js')
const { historiaDe } = await import('../src/lib/historiaCancion.js')
const { olvidarUris } = await import('../src/lib/spotifyTemas.js')

let fallos = 0
function check (t, ok, d = '') { console.log(`  ${ok ? '✓' : '✗'} ${t}${ok ? '' : `\n      ${typeof d === 'string' ? d : JSON.stringify(d)}`}`); if (!ok) fallos += 1 }
const titulo = t => console.log(`\n${t}`)
const MIN = 60_000
const pausa = ms => new Promise(resolve => setTimeout(resolve, ms))

// ── La nota ─────────────────────────────────────────────────────────────────
titulo('La nota de lo que suena')
const RELAYS = ['wss://a.test', 'wss://b.test']
const red = new MemoryTransport(RELAYS, 7)
const nuevo = n => ({ storage: new IdbStorage(n), transport: red })
const ana = await LocalHost.createGroup(nuevo('ana'), { name: 'G', relays: RELAYS, deviceName: 'Ana' })
const entrar = async (n) => {
  const g = await LocalHost.joinGroup(nuevo(n), await ana.createInvite(), n)
  for (let i = 0; i < 5 && g.status !== 'ready'; i += 1) { await g.sync(); await ana.sync() }
  await g.sync()
  return g
}
const bea = await entrar('Bea')
const carlos = await entrar('Carlos')
await bea.sync()
const otro = await LocalHost.createGroup(nuevo('otro'), { name: 'Otro', relays: RELAYS, deviceName: 'X' })
const t0 = Date.now()
const dato = { suena: true, track: 'Uno', artist: 'A', uri: 'spotify:track:4uLU6hMCjMI75M1A2tKUQC', duracion: 200000, posicion: 50000 }
const nota = await sellarAhora(bea, dato, t0)
const leida = abrirAhora(ana, nota, t0)
check('otro miembro la lee entera y sabe de quién es', leida?.persona === bea.me.person && leida.track === 'Uno' && leida.uri === dato.uri && leida.posicion === 50000, leida)
check('va cifrada: ni la canción ni el nombre se ven', !/Uno|Bea/.test(JSON.stringify(nota)))
check('quien no es del grupo no la abre', abrirAhora(otro, nota, t0) === null)
check('la encuentra por la misma etiqueta', (await etiquetasDe(ana)).includes(nota.tags[0]))
check('caduca al poco de acabar la canción', nota.vidaMs === 150000 + 15 * MIN)
check('dañada, se ignora', abrirAhora(ana, { ...nota, content: nota.content.slice(0, -4) + 'AAAA' }, t0) === null)
check('con la hora muy adelantada, se ignora', abrirAhora(ana, await sellarAhora(bea, dato, t0 + 10 * MIN), t0) === null)
check('la parada no lleva canción', JSON.stringify(abrirAhora(ana, await sellarAhora(bea, { suena: false }, t0), t0)) === JSON.stringify({ persona: bea.me.person, en: t0, suena: false }))
const rara = abrirAhora(ana, await sellarAhora(bea, { suena: true, track: 'x'.repeat(5000), artist: 'a\u0000\nb', uri: 'javascript:alert(1)', duracion: -5, posicion: 1e15 }, t0), t0)
check('los datos raros se acotan', rara.track.length === 200 && rara.artist === 'a b' && rara.uri === '' && rara.duracion === 0 && rara.posicion <= 6 * 60 * MIN, rara)
check('sigue sonando hasta su final, con un margen', sigueSonando(leida, t0 + 149000) && sigueSonando(leida, t0 + 170000) && !sigueSonando(leida, t0 + 190000))
check('sin duración conocida, diez minutos', sigueSonando({ ...leida, duracion: 0 }, t0 + 9 * MIN) && !sigueSonando({ ...leida, duracion: 0 }, t0 + 11 * MIN))
check('la posición corre y no pasa del final', posicionEn(leida, t0 + 10000) === 60000 && posicionEn(leida, t0 + 9e6) === 200000)

await ana.removePerson(carlos.me.person)
for (let i = 0; i < 3; i += 1) { await ana.sync(); await bea.sync(); await carlos.sync() }
const nueva = await sellarAhora(bea, dato, t0)
check('un expulsado no lee lo nuevo', abrirAhora(carlos, nueva, t0) === null && abrirAhora(ana, nueva, t0) !== null)
let puede = true
try { const n = await sellarAhora(carlos, dato, t0); puede = abrirAhora(ana, n, t0) !== null } catch { puede = false }
check('ni nadie ve lo que mande él', !puede)

// ── La escucha abierta ──────────────────────────────────────────────────────
titulo('Escucha en directo de los relays')
const servidores = new Map()
class WsFalso {
  constructor (url) {
    this.url = url
    const s = servidores.get(url)
    s.abiertos += 1
    setTimeout(() => { if (s.caido) this.onerror?.(); else { s.sockets.add(this); this.onopen?.() } }, 1)
  }

  send (m) {
    const [tipo, a, f] = JSON.parse(m)
    const s = servidores.get(this.url)
    if (tipo === 'EVENT') { s.notas.push(a); this.onmessage?.({ data: JSON.stringify(['OK', a.id, true, '']) }); for (const w of s.sockets) w.dar?.(a) }
    if (tipo === 'REQ') { this.dar = e => { if (f['#h'].some(h => e.tags.some(t => t[0] === 'h' && t[1] === h))) this.onmessage?.({ data: JSON.stringify(['EVENT', a, e]) }) }; s.notas.forEach(this.dar) }
  }

  close () { servidores.get(this.url).sockets.delete(this); this.onclose?.() }
}
const cinco = ['a', 'b', 'c', 'd', 'e'].map(x => `wss://${x}.example.com`)
for (const u of cinco) servidores.set(u, { notas: [], sockets: new Set(), abiertos: 0, caido: false })
servidores.get(cinco[0]).caido = true
const tr = new NostrTransport(() => cinco, { WebSocket: WsFalso })
await tr.publish(nota)
const ev = servidores.get(cinco[1]).notas[0]
check('la nota pide al relay que la borre pronto', ev.kind === LH_KIND && Number(ev.tags.find(t => t[0] === 'expiration')[1]) - ev.created_at === 1050, ev)
const llegadas = []
const cerrar = tr.vigilar([nota.tags[0]], t0 - MIN, n => llegadas.push(n.id))
await pausa(60)
check('llega lo que ya estaba, una sola vez aunque esté en varios relays', llegadas.length === 1 && llegadas[0] === nota.id, llegadas)
const n2 = { ...nota, id: 'segunda' }
await tr.publish(n2); await pausa(20)
check('y lo nuevo, al momento', llegadas[1] === 'segunda', llegadas)
await pausa(4200)
const vivos = () => cinco.filter(u => servidores.get(u).sockets.size)
check('si un relay está caído pasa a otro: tres abiertos', vivos().length === 3 && !vivos().includes(cinco[0]), vivos())
;[...servidores.get(vivos()[0]).sockets][0].close()
await pausa(4300)
check('si uno se corta, se repone', vivos().length === 3, vivos())
cerrar(); await pausa(30)
const antes = cinco.map(u => servidores.get(u).abiertos).join()
await pausa(4200)
check('al cerrar no queda nada abierto ni reintentando', vivos().length === 0 && antes === cinco.map(u => servidores.get(u).abiertos).join())

// ── Escuchar a la vez ───────────────────────────────────────────────────────
titulo('Escuchar a la vez')
let reloj = 1e12
const ahora = () => reloj
const CAT = [['Uno', 'A'], ['Dos', 'B'], ['Tres', 'C'], ['Mía', 'Yo']]
function escena (opciones = {}) {
  olvidarUris(); almacen.clear()
  const sp = crearSpotify({ catalogo: CAT, reloj: ahora, ...opciones })
  const m = nuevoSeguimiento({ grupoId: 'g', uid: 'bea', nombre: 'Bea' }, reloj)
  let d = null
  return {
    sp, m,
    suena (t, posicion = 0, extra = {}) { d = { persona: 'bea', en: reloj, suena: true, track: t, artist: CAT.find(c => c[0] === t)?.[1] || 'Z', uri: '', duracion: 200000, posicion, con: '', ...extra } },
    para () { d = { persona: 'bea', en: reloj, suena: false } },
    calla () { d = null },
    paso: () => paso(sp.cliente, m, d, { ahora }),
    async pasan (ms) { const fin = reloj + ms; let r = ''; while (reloj < fin && !r) { reloj += 15000; r = await this.paso() } return r }
  }
}
const suenaEn = sp => (sp.player.suena ? sp.sonando?.name : '(parado)')
const mandos = sp => sp.escrituras().join()

let e = escena()
e.suena('Uno', 50000); reloj += 2000
check('pone su canción por donde va él', await e.paso() === '' && suenaEn(e.sp) === 'Uno' && e.sp.progreso() === 52000 && e.m.estado === 'juntos', e.sp.progreso())
const n0 = e.sp.escrituras().length
check('mientras sigue igual no manda nada', await e.pasan(90000) === '' && e.sp.escrituras().length === n0, e.sp.registro)
check('mira tu Spotify como mucho cada medio minuto', e.sp.registro.filter(x => x === 'GET /me/player').length <= 3, e.sp.registro)
e.suena('Dos'); reloj += 1000
check('salta con él', await e.paso() === '' && suenaEn(e.sp) === 'Dos' && e.sp.progreso() === 0)
reloj += 20000; e.para(); reloj += 1000
check('si para, para aquí', await e.paso() === '' && suenaEn(e.sp) === '(parado)' && e.m.estado === 'esperando')
const n1 = e.sp.escrituras().length; await e.pasan(60000)
check('y no insiste', e.sp.escrituras().length === n1)
e.suena('Dos', 21000); reloj += 1000
check('si sigue, sigue por el mismo sitio', await e.paso() === '' && suenaEn(e.sp) === 'Dos' && e.sp.progreso() === 22000)
reloj += 10000; e.suena('Dos', 120000)
check('si adelanta, adelanta', await e.paso() === '' && e.sp.progreso() === 120000)
reloj += 10000; e.suena('Dos', 131000); const n2b = e.sp.escrituras().length; await e.paso()
check('una noticia que cuadra no toca nada', e.sp.escrituras().length === n2b)
reloj += 70000; e.suena('Dos'); await e.paso()
check('si la repite, la repite', suenaEn(e.sp) === 'Dos' && e.sp.progreso() === 0)
e.sp.player.posicion -= 0; e.sp.player = { suena: true, posicion: 5000, desde: reloj }; reloj += 40000; e.sp.player.posicion += 20000
await e.paso()
check('si tu Spotify se descuadra, lo ajusta', /seek/.test(mandos(e.sp)) && Math.abs(e.sp.progreso() - 40000) < 10, e.sp.progreso())

e = escena(); e.suena('Uno'); await e.paso(); reloj += 40000; e.sp.poner('Mía')
check('si pones otra cosa, se acaba y no te la quita', await e.pasan(120000) === 'otra' && suenaEn(e.sp) === 'Mía')
e = escena(); e.suena('Uno'); await e.paso(); reloj += 40000; e.sp.poner('Mía'); reloj += 1000; e.suena('Dos')
check('también si él cambia justo después', await e.paso() === 'otra' && suenaEn(e.sp) === 'Mía')
e = escena(); e.suena('Uno'); await e.paso(); reloj += 40000; e.sp.pausar(); reloj += 1000; e.suena('Dos')
check('si pausas, no vuelve a sonar solo', await e.paso() === 'pausa' && suenaEn(e.sp) === '(parado)')
e = escena(); e.suena('Uno'); await e.paso(); reloj += 20000; e.para(); await e.paso(); e.sp.poner('Mía'); reloj += 60000; e.suena('Dos')
check('si pones algo mientras él está parado, no te lo quita', await e.paso() === 'otra' && suenaEn(e.sp) === 'Mía')
e = escena(); e.suena('Uno'); await e.paso(); reloj += 203000; e.sp.poner('Mía'); e.suena('Tres')
check('lo que Spotify pone solo al acabar no cuenta como tuyo', await e.paso() === '' && suenaEn(e.sp) === 'Tres')
e = escena(); e.suena('Desconocida'); await e.paso()
check('si no está en Spotify, espera a la siguiente', e.m.estado === 'no-esta' && e.sp.escrituras().length === 0)
e.suena('Tres'); reloj += 1000; await e.paso(); check('y con la siguiente, sigue', suenaEn(e.sp) === 'Tres' && e.m.estado === 'juntos')
e = escena(); e.suena('Uno', 198000); await e.paso()
check('si le quedan dos segundos no la pone', e.sp.escrituras().length === 0)
e = escena(); e.suena('Uno'); await e.paso()
check('sin noticias diez minutos, se acaba', await e.pasan(9 * MIN) === '' && await e.pasan(6 * MIN) === 'amigo')
e = escena({ producto: 'free' }); e.suena('Uno'); check('sin Premium lo dice', await e.paso() === 'premium')
e = escena(); e.sp.dispositivo = false; e.suena('Uno'); check('sin Spotify abierto lo dice', await e.paso() === 'dispositivo')
e = escena(); e.suena('Uno'); await e.paso(); e.sp.fallo = () => ({ status: 503, json: null }); reloj += 40000
check('un fallo suelto se perdona', await e.paso() === '' && e.m.fallos === 1)
e.sp.fallo = null; reloj += 1000; await e.paso(); check('y se olvida al volver', e.m.fallos === 0)
e.sp.fallo = () => ({ status: 503, json: null }); reloj += 31000
check('si insiste, se deja', await e.pasan(10 * MIN) === 'fallo')
e = escena(); e.suena('Uno'); await e.paso(); e.sp.fallo = () => ({ status: 401, json: null }); reloj += 40000; check('sesión caducada', await e.paso() === 'sesion')
e = escena(); e.m.desde = reloj - 7 * 60 * MIN; e.suena('Uno'); check('a las seis horas se para', await e.paso() === 'limite')
e = escena(); e.suena('Uno'); await e.paso(); const copia = JSON.parse(JSON.stringify(e.m)); const n3 = e.sp.escrituras().length; reloj += 5000
check('al pasar de la app al servicio no repite la orden', await paso(e.sp.cliente, copia, { persona: 'bea', en: copia.nota, suena: true, track: 'Uno', artist: 'A', uri: '', duracion: 200000, posicion: 0 }, { ahora }) === '' && e.sp.escrituras().length === n3)
check('cada final se explica', ['amigo', 'pausa', 'otra', 'premium', 'dispositivo', 'sesion', 'fallo', 'limite', 'grupo'].every(k => MOTIVOS[k]('Bea').endsWith('.')))

// ── Tu historia ─────────────────────────────────────────────────────────────
titulo('Tu historia con esta canción')
const H = Date.UTC(2026, 11, 22, 12)
const evt = (ms, track, artist, extra = {}) => ({ played_at: new Date(ms).toISOString(), track, artist, duration_ms: 200000, ms_played: 190000, ...extra })
const DIA = 86400000
const evs = [evt(H - 60000, 'Uno', 'A', { ms_played: 0 }), evt(H - 9 * DIA, 'Uno', 'A, B'), evt(H - 3 * DIA, 'Uno', 'A'), evt(H - 2 * DIA, 'Uno', 'A', { ms_played: 0, resume_anchor_ms: 9000 }), evt(H - DIA, 'Dos', 'A')]
let h = historiaDe({ track: 'Uno', artist: 'A', durationMs: 200000 }, evs, null, H)
check('cuenta las de antes, sin la de ahora ni las saltadas', h.previas === 2 && h.primera === H - 9 * DIA && h.ultima === H - 3 * DIA, h)
check('la primera vez es la primera vez', historiaDe({ track: 'Uno', artist: 'A', durationMs: 200000 }, evs.slice(0, 1), null, H).previas === 0)
check('otra versión del artista cuenta igual; otro artista no', historiaDe({ track: 'uno', artist: 'Á; X' }, evs, null, H).previas === 2 && historiaDe({ track: 'Uno', artist: 'Z' }, evs, null, H).previas === 0)
const seg = [Date.UTC(2019, 2, 1) / 1000, Date.UTC(2020, 5, 1) / 1000]
const imp = { v: 1, temas: [['Uno', 'A', '']], seg: Uint32Array.from(seg), idx: Uint32Array.from([0, 0]), ms: Uint32Array.from([180000, 5000]), hasta: (H - 5 * DIA) / 1000 }
h = historiaDe({ track: 'Uno', artist: 'A', durationMs: 200000 }, evs, imp, H)
check('con el historial importado llega hasta el principio, sin contar doble', h.previas === 2 && h.primera === seg[0] * 1000, h)
check('sin título no hay historia', historiaDe({ track: '', artist: '' }, evs, null, H) === null)

console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo correcto')
process.exit(fallos ? 1 : 0)
