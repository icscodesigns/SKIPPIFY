/**
 * useAhora — lo que suena en este momento en los grupos.
 *
 *   · Compartir: apagado de fábrica. Encendido, cada canción que empieza (o su
 *     pausa) se manda a tus grupos. Con la app a la vista lo hace App.vue; con ella
 *     cerrada, el servicio (bg/main.js).
 *   · Ver: sólo mientras se mira un grupo se mantiene abierta la escucha de sus
 *     relays; el resto del tiempo no se gasta nada.
 *   · Escuchar a la vez: sigue a un amigo (lib/escucharJuntos.js). Lo lleva la app
 *     mientras está a la vista y el servicio cuando no.
 */
import { computed, reactive, ref } from 'vue'
import { grupoListo, useLocalLeague } from '@/composables/useLocalLeague'
import { abrirAhora, etiquetasDe, MIRAR_ATRAS_MS, posicionEn, sellarAhora, sigueSonando } from '@/lib/localhost/ahora'
import { MOTIVOS, nuevoSeguimiento, paso } from '@/lib/escucharJuntos'
import { claveCancion } from '@/lib/temas'
import { esExcluida } from '@/lib/wrapped'
import { guardarUris, uriConocido } from '@/lib/spotifyTemas'

const COMPARTIR_KEY = 'skippify-ahora-compartir'
const JUNTOS_KEY = 'skippify-escuchar-juntos'
const FIN_KEY = 'skippify-escuchar-juntos-fin'
/** Las canciones que se pasan de largo no se mandan. */
const REPOSO_MS = 3000
/** Entre dos canciones hay una pausa breve que no es tal. */
const REPOSO_PARADA_MS = 6000
const REINTENTO_MS = 20_000
/** Con cuánto desvío la misma canción vuelve a contarse (la han movido o repite). */
const SALTO_MS = 8000
/** Cada cuánto da un paso el seguimiento aunque no llegue nada nuevo. */
export const RITMO_JUNTOS_MS = 15_000
/** Lo que se le pide al motor que no salte repetidas, renovado en cada paso. */
const SIN_SALTOS_MS = 5 * 60_000

const leer = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const escribir = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* sin almacén */ } }
const pluginBg = () => (typeof window !== 'undefined' ? window.Capacitor?.Plugins?.LocalHostBg : null)
const puenteBg = () => (typeof window !== 'undefined' ? window.SkippifyLh : null)

const compartir = ref(leer(COMPARTIR_KEY) === '1')
/** { [groupId]: { [persona]: última noticia } } */
const noticias = reactive({})
/** Avanza cada pocos segundos mientras se mira: lo acabado desaparece y las barras corren. */
const reloj = ref(Date.now())
const juntos = ref(leerJuntos())
const finJuntos = ref('')

// ── Compartir lo que suena ──────────────────────────────────────────────────

let actual = null
let mandado = null
/** Hay que volver a mandarlo aunque sea lo mismo: ha cambiado con quién se escucha. */
let reenviar = false
let espera = null

/** Lo que suena según el código nativo, con la posición exacta. */
async function leerNativo () {
  try {
    const crudo = puenteBg()?.ahora ? puenteBg().ahora() : (await pluginBg()?.ahora?.())?.json
    const r = crudo ? JSON.parse(crudo) : null
    return r?.track ? r : null
  } catch {
    return null
  }
}

/** Del estado de «Reproducción actual» a lo que se comparte. */
function deEstado (estado) {
  // Los anuncios y la voz del DJ no se comparten.
  if (estado?.mode !== 'playing' || !estado.track || esExcluida(estado)) return { suena: false }
  const duracion = Number(estado.durationMs) || 0
  const pct = Number(estado.progressPct) || 0
  return { suena: true, track: estado.track, artist: estado.artist || '', duracion, posicion: duracion * pct / 100, leido: Number(estado.progressSyncedAt) || Date.now() }
}

const posicionDe = (d, ahora) => d.posicion + Math.max(0, ahora - d.leido)

function yaMandado (d, ahora) {
  if (reenviar && d.suena) return false
  if (!mandado) return !d.suena
  if (!d.suena || !mandado.suena) return d.suena === mandado.suena
  return claveCancion(d.track, d.artist) === claveCancion(mandado.track, mandado.artist) &&
    Math.abs(posicionDe(d, ahora) - posicionDe(mandado, ahora)) < SALTO_MS
}

/** La app avisa de cada cambio en «Reproducción actual». */
function anotar (estado) {
  actual = deEstado(estado)
  programar(actual.suena ? REPOSO_MS : REPOSO_PARADA_MS)
}

function programar (ms) {
  clearTimeout(espera)
  if (compartir.value) espera = setTimeout(() => { void mandar() }, ms)
}

async function mandar () {
  if (!compartir.value || !actual) return
  // Con la app escondida lo manda el servicio.
  if (pluginBg()?.acquire && !visible()) return
  let d = actual
  // La posición de la notificación es aproximada: si la canción la ve el móvil, manda la suya.
  const nativo = d.suena ? await leerNativo() : null
  if (nativo?.playing && claveCancion(nativo.track, nativo.artist) === claveCancion(d.track, d.artist)) {
    d = { ...d, duracion: nativo.durationMs || d.duracion, posicion: Math.max(0, nativo.positionMs || 0), leido: Date.now() }
  }
  if (yaMandado(d, Date.now())) return
  if (await publicar(d)) { mandado = d; reenviar = false }
  else if (d.suena) programar(REINTENTO_MS)
}

/** Lo manda a todos mis grupos. Devuelve si ha llegado a alguno. */
async function publicar (d) {
  let alguno = false
  let intentos = 0
  await Promise.all(useLocalLeague().groups.value.map(async ({ groupId }) => {
    try {
      const g = await grupoListo(groupId)
      if (!g) return
      intentos += 1
      const ahora = Date.now()
      const nota = await sellarAhora(g.group, d.suena
        ? { ...d, posicion: posicionDe(d, ahora), uri: uriConocido(d), con: juntos.value?.grupoId === groupId ? juntos.value.uid : '' }
        : { suena: false }, ahora)
      if ((await g.transport.publish(nota)).some(r => r.ok)) alguno = true
    } catch { /* un grupo sin red no frena a los demás */ }
  }))
  return alguno || !intentos
}

/** Enciende o apaga el consentimiento; al apagarlo se retira lo que se estuviera viendo. */
function fijarCompartir (valor) {
  compartir.value = !!valor
  escribir(COMPARTIR_KEY, valor ? '1' : '0')
  clearTimeout(espera)
  const antes = mandado
  mandado = null
  if (valor) programar(0)
  else if (antes?.suena) void publicar({ suena: false })
}

/** El servicio avisa de que ha cambiado lo que suena (app cerrada). */
export async function ahoraEnFondo () {
  compartir.value = leer(COMPARTIR_KEY) === '1'
  if (!compartir.value) return
  const n = await leerNativo()
  actual = n?.playing && !esExcluida(n)
    ? { suena: true, track: n.track, artist: n.artist || '', duracion: n.durationMs || 0, posicion: Math.max(0, n.positionMs || 0), leido: Date.now() }
    : { suena: false }
  if (yaMandado(actual, Date.now()) || !(await publicar(actual))) return
  mandado = actual
  reenviar = false
}

// ── Ver lo que suena ────────────────────────────────────────────────────────

const vigilados = new Map() // groupId → { usos, cerrar }
let ticReloj = null

function recibir (groupId, group, nota) {
  const d = abrirAhora(group, nota)
  if (!d || d.persona === group.me.person) return
  const deGrupo = noticias[groupId] || (noticias[groupId] = {})
  if ((deGrupo[d.persona]?.en || 0) >= d.en) return
  deGrupo[d.persona] = d
  if (juntos.value?.grupoId === groupId && juntos.value.uid === d.persona) void darPaso()
}

const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'

async function conectar (groupId) {
  const v = vigilados.get(groupId)
  if (!v || v.cerrar || v.abriendo) return
  v.abriendo = true
  try {
    const g = await grupoListo(groupId)
    if (!g || vigilados.get(groupId) !== v) return
    const tags = await etiquetasDe(g.group)
    if (vigilados.get(groupId) !== v) return
    v.tags = tags.join()
    v.cerrar = g.transport.vigilar(tags, Date.now() - MIRAR_ATRAS_MS, nota => recibir(groupId, g.group, nota))
  } catch { /* sin red: se reintenta en el siguiente tic */ } finally {
    v.abriendo = false
  }
}

function desconectar (v) {
  v.cerrar?.()
  v.cerrar = null
}

/** Al expulsar a alguien cambia la llave, y con ella la etiqueta: se vuelve a abrir. */
async function repasar (groupId) {
  const v = vigilados.get(groupId)
  if (!v?.cerrar) return conectar(groupId)
  try {
    const g = await grupoListo(groupId)
    if (g && vigilados.get(groupId) === v && (await etiquetasDe(g.group)).join() !== v.tags) { desconectar(v); await conectar(groupId) }
  } catch { /* al siguiente */ }
}

/** Empieza a mirar un grupo. Devuelve la función para dejar de hacerlo. */
function vigilar (groupId) {
  const v = vigilados.get(groupId) || { usos: 0, cerrar: null, abriendo: false }
  v.usos += 1
  vigilados.set(groupId, v)
  void conectar(groupId)
  if (!ticReloj) {
    let n = 0
    ticReloj = setInterval(() => {
      if (!visible() && !enServicio) return
      reloj.value = Date.now()
      if (++n % 6 === 0) for (const id of vigilados.keys()) void repasar(id)
    }, 5000)
  }
  let suelto = false
  return () => {
    if (suelto) return
    suelto = true
    v.usos -= 1
    if (v.usos > 0) return
    desconectar(v)
    vigilados.delete(groupId)
    if (!vigilados.size) { clearInterval(ticReloj); ticReloj = null }
  }
}

/** Quién está escuchando algo ahora mismo en un grupo. */
function sonandoEn (groupId) {
  const t = Math.max(reloj.value, 0)
  const lista = useLocalLeague().members[groupId] || []
  const nombres = new Map(lista.map(m => [m.uid, m.displayName || 'Sin nombre']))
  const yo = lista.find(m => m.you)?.uid
  return Object.values(noticias[groupId] || {})
    .filter(d => sigueSonando(d, t) && nombres.has(d.persona))
    .map(d => ({
      uid: d.persona, nombre: nombres.get(d.persona), track: d.track, artist: d.artist, uri: d.uri, en: d.en, duracion: d.duracion,
      pct: d.duracion ? Math.min(100, posicionEn(d, t) / d.duracion * 100) : 0,
      conmigo: !!d.con && d.con === yo, con: d.con && d.con !== yo ? nombres.get(d.con) || '' : ''
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

// ── Escuchar a la vez ───────────────────────────────────────────────────────

function leerJuntos () {
  try {
    const v = JSON.parse(leer(JUNTOS_KEY) || 'null')
    return v && typeof v.grupoId === 'string' && typeof v.uid === 'string' && Number.isFinite(v.desde) ? v : null
  } catch {
    return null
  }
}

let cliente = null
let soltar = null
let ritmo = null
let dando = null
let enServicio = false
/** Lo que falla nada más empezar se devuelve a quien ha pulsado, en vez de anunciarse como un final. */
let empezando = false
let noEmpezo = ''

const guardarJuntos = () => escribir(JUNTOS_KEY, juntos.value ? JSON.stringify(juntos.value) : null)

/** Mientras se sigue a alguien, el motor no salta las repetidas: mandan sus canciones. */
function sinSaltos (hasta) {
  try {
    if (puenteBg()?.sinSaltos) puenteBg().sinSaltos(hasta)
    else void pluginBg()?.sinSaltos?.({ hasta })?.catch?.(() => {})
  } catch { /* versión nativa anterior */ }
}

function darPaso () {
  if (dando || !juntos.value || !cliente) return dando
  dando = (async () => {
    const m = juntos.value
    let motivo = ''
    try {
      if (!useLocalLeague().groups.value.some(g => g.groupId === m.grupoId)) motivo = 'grupo'
      else {
        sinSaltos(Date.now() + SIN_SALTOS_MS)
        const copia = { ...m }
        motivo = await paso(cliente, copia, noticias[m.grupoId]?.[m.uid] || null)
        // Pararlo mientras se hablaba con Spotify gana.
        if (juntos.value !== m) return
        juntos.value = copia
        guardarJuntos()
        guardarUris()
      }
    } finally {
      dando = null
    }
    if (motivo && juntos.value) acabar(MOTIVOS[motivo](juntos.value.nombre))
  })()
  return dando
}

function arrancarJuntos (spotify, { conRitmo = true } = {}) {
  cliente = spotify
  if (!juntos.value || soltar) return
  soltar = vigilar(juntos.value.grupoId)
  if (conRitmo) ritmo = setInterval(() => { void darPaso() }, RITMO_JUNTOS_MS)
}

function soltarJuntos () {
  soltar?.()
  soltar = null
  clearInterval(ritmo)
  ritmo = null
}

function acabar (texto = '') {
  soltarJuntos()
  juntos.value = null
  guardarJuntos()
  sinSaltos(0)
  reenviar = true
  programar(REPOSO_MS)
  if (!texto) return
  if (empezando) noEmpezo = texto
  else if (enServicio) escribir(FIN_KEY, texto)
  else finJuntos.value = texto
}

/** Empieza a escuchar a la vez que alguien. Devuelve '' o por qué no se ha podido. */
async function escucharCon (spotify, { grupoId, uid, nombre }) {
  if (juntos.value) acabar()
  await dando
  finJuntos.value = ''
  juntos.value = nuevoSeguimiento({ grupoId, uid, nombre })
  guardarJuntos()
  arrancarJuntos(spotify)
  empezando = true
  noEmpezo = ''
  try { await darPaso() } finally { empezando = false }
  // Que tu amigo sepa que estás con él, si compartes lo que suena.
  reenviar = true
  programar(REPOSO_MS)
  return noEmpezo
}

/** La app toma el relevo (al abrirse o al volver) o lo cede al servicio (al salir). */
function relevo (spotify) {
  if (!visible()) {
    // En el navegador no hay servicio que lo siga: se queda como está.
    if (!pluginBg()?.acquire) return
    soltarJuntos()
    for (const v of vigilados.values()) desconectar(v)
    return
  }
  compartir.value = leer(COMPARTIR_KEY) === '1'
  if (pluginBg()?.acquire) {
    juntos.value = leerJuntos()
    const fin = leer(FIN_KEY)
    if (fin) { escribir(FIN_KEY, null); finJuntos.value = fin }
  }
  reloj.value = Date.now()
  for (const id of vigilados.keys()) void conectar(id)
  arrancarJuntos(spotify)
  void darPaso()
}

/** Paso con la app cerrada. Devuelve en cuánto hace falta el siguiente, o 0 si no sigue a nadie. */
export async function juntosEnFondo (spotify) {
  enServicio = true
  if (!soltar) juntos.value = leerJuntos()
  if (!juntos.value) return 0
  arrancarJuntos(spotify, { conRitmo: false })
  await darPaso()
  return juntos.value ? RITMO_JUNTOS_MS : 0
}

/** El servicio cede el paso a la app: cierra lo suyo sin acabar el seguimiento. */
export async function soltarFondo () {
  soltarJuntos()
  await dando
}

export function useAhora () {
  return {
    compartir, fijarCompartir, anotar, vigilar, sonandoEn,
    juntos: computed(() => juntos.value), finJuntos, escucharCon, dejarDeEscuchar: () => acabar(), relevo
  }
}
