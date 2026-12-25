/**
 * Imagen del Wrapped mensual: 1080 × 1920 px (formato historias, vertical),
 * dibujada con Canvas 2D y sin dependencias. Sigue SIEMPRE la apariencia de la
 * app (norma 7): lienzo #0B0B0D, tarjetas #191A1E redondeadas, verde de marca
 * #1ED760 y su gama, la misma pila tipográfica, la marca de la cabecera (disco
 * verde con la «S» oscura), iconos propios de `statIconos.js` y nada de emoji.
 *
 * Mismo lenguaje que la interfaz: un color por artista, vinilos, anillos y
 * barras antes que frases. De arriba abajo:
 *   mes y marca · anillo con las horas del mes repartido entre tus tres
 *   artistas · tus artistas con su barra · tu canción y el descubrimiento ·
 *   el año por meses con tu mejor día · artistas, canciones, variedad y sesión.
 *
 * INSTAGRAM STORIES tapa arriba el perfil y abajo la barra de respuesta: todo
 * el contenido va dentro de `ZONA_SEGURA` (250 px arriba y 340 px abajo libres)
 * y a `REJILLA.margen` de los lados.
 *
 * ESPACIADO: los bloques se apilan con el mismo `REJILLA.hueco`; dentro de cada
 * panel el contenido queda a `relleno` de sus bordes. La geometría está en
 * `DISPOSICION`, y `dibujarWrapped` puede anotar la caja de cada elemento
 * (tercer parámetro) para comprobarlo en las pruebas.
 *
 * Todo texto variable se recorta con «…» MIDIENDO con `ctx.measureText`, y las
 * cifras encogen hasta caber: nada se sale de su panel.
 */
import { BRAND_S_PATH, BRAND_S_WIDTH } from '@/lib/brandMark'
import { STAT_ICONOS } from '@/lib/statIconos'
import { coloresDe, velar } from '@/lib/colores'

export const WRAPPED_ANCHO = 1080
export const WRAPPED_ALTO = 1920

/** Lo que tapa Instagram en una historia de 1920 px: perfil arriba, respuesta abajo. */
export const ZONA_SEGURA = Object.freeze({ arriba: 250, abajo: 340 })

const FUENTE = '"Figtree Variable", "Segoe UI Variable Display", "Segoe UI", system-ui, Roboto, sans-serif'

const C = {
  lienzo: '#0b0b0d',
  tarjeta: '#191a1e',
  verde: '#1ed760',
  verde200: '#96eab8',
  blanco: '#ffffff',
  gris300: '#d3d4d9',
  gris400: '#b0b1b8',
  gris500: '#9a9ba3',
  gris600: '#85868e',
  tesela: 'rgba(30, 215, 96, 0.18)',
  pastilla: 'rgba(30, 215, 96, 0.14)',
  chip: 'rgba(255, 255, 255, 0.06)',
  barra: 'rgba(255, 255, 255, 0.16)',
  futuro: 'rgba(255, 255, 255, 0.12)',
  filete: 'rgba(255, 255, 255, 0.08)'
}

/**
 * Rejilla de espaciado. Única fuente de márgenes y huecos.
 *  - margen:  de los lados de la imagen al contenido.
 *  - hueco:   entre dos bloques consecutivos (vertical).
 *  - relleno: del borde de un panel a su contenido (horizontal / vertical).
 */
export const REJILLA = Object.freeze({
  margen: 72,
  hueco: 20,
  rellenoX: 30,
  rellenoY: 20,
  radio: 48
})
const { margen: M, hueco: HUECO, rellenoX: PX, rellenoY: PY, radio: RADIO } = REJILLA

/** Margen lateral y ancho útil (se exportan también para las pruebas). */
export { M }
export const CW = WRAPPED_ANCHO - M * 2

/** Alto de mayúsculas y cifras respecto al cuerpo de la fuente. */
export const ALTO_CAP = 0.7
const cap = px => px * ALTO_CAP

/** Tamaños (px de la imagen final). */
const T = {
  ceja: 66, // alto de la fila de mes y marca
  pastilla: 26,
  marca: 54,
  marcaTexto: 30,
  aro: 330, // diámetro del anillo protagonista
  aroGrosor: 32,
  horas: 130,
  artistas: 248,
  pareja: 216,
  anio: 178,
  cifras: 156
}

/** Geometría, calculada sólo con `REJILLA`, `ZONA_SEGURA` y `T`. Cada bloque es `{ x, y, w, h }`. */
function crearDisposicion () {
  let y = ZONA_SEGURA.arriba + 32
  const bloque = h => { const b = { x: M, y, w: CW, h }; y += h + HUECO; return b }
  const ceja = bloque(T.ceja)
  const aro = bloque(T.aro)
  const artistas = bloque(T.artistas)
  const pareja = bloque(T.pareja)
  const anio = bloque(T.anio)
  const cifras = bloque(T.cifras)
  const wp = (CW - HUECO) / 2
  const mitades = [0, 1].map(i => ({ x: M + i * (wp + HUECO), y: pareja.y, w: wp, h: pareja.h }))
  const wc = CW / 4
  const celdas = [0, 1, 2, 3].map(i => ({ x: M + i * wc, y: cifras.y, w: wc, h: cifras.h }))
  return { ceja, aro, artistas, pareja, mitades, anio, cifras, celdas }
}

export const DISPOSICION = crearDisposicion()

/** Bloques con nombre, en orden de arriba abajo (para las pruebas). */
export const BLOQUES = ['ceja', 'aro', 'artistas', 'pareja', 'anio', 'cifras'].map(n => [n, DISPOSICION[n]])

function fuente (ctx, peso, px) {
  ctx.font = `${peso} ${px}px ${FUENTE}`
}

function espaciado (ctx, px) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`
}

function rect (ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

/**
 * Recorta `texto` con «…» para que mida como mucho `max` px con la fuente
 * actual del contexto. Búsqueda binaria sobre el nº de caracteres.
 */
export function recortarTexto (ctx, texto, max) {
  const t = String(texto ?? '').replace(/\s+/g, ' ').trim()
  if (!t || max <= 0) return ''
  if (ctx.measureText(t).width <= max) return t
  let lo = 0
  let hi = t.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (ctx.measureText(`${t.slice(0, mid).trimEnd()}…`).width <= max) lo = mid
    else hi = mid - 1
  }
  return lo > 0 ? `${t.slice(0, lo).trimEnd()}…` : '…'
}

/** Tamaño de fuente más grande (hasta `maxPx`) con el que `texto` cabe en `max`. */
function ajustarPx (ctx, peso, texto, maxPx, minPx, max, ls = 0) {
  let px = maxPx
  while (px > minPx) {
    fuente(ctx, peso, px)
    espaciado(ctx, typeof ls === 'function' ? ls(px) : ls)
    const cabe = ctx.measureText(texto).width <= max
    espaciado(ctx, 0)
    if (cabe) return px
    px -= 2
  }
  return minPx
}

const MESES = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

/**
 * Pinta la imagen. `registro` (opcional) recibe la caja de cada elemento de
 * contenido: `{ zona, x0, y0, x1, y1 }`.
 */
export function crearLienzo (ctx, registro) {
  const anota = (zona, x0, y0, x1, y1) => { if (registro) registro.push({ zona, x0, y0, x1, y1 }) }

  /** Texto (recortado a `max` si se da). Devuelve lo dibujado y su ancho. */
  function texto (zona, str, x, y, { peso = 700, px = 30, color = C.blanco, align = 'left', max = 0, ls = 0 } = {}) {
    fuente(ctx, peso, px)
    espaciado(ctx, ls)
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'alphabetic'
    const salida = max ? recortarTexto(ctx, str, max) : String(str)
    ctx.fillText(salida, x, y)
    const ancho = ctx.measureText(salida).width
    espaciado(ctx, 0)
    const x0 = align === 'center' ? x - ancho / 2 : (align === 'right' ? x - ancho : x)
    if (salida) anota(zona, x0, y - cap(px), x0 + ancho, y)
    return { salida, ancho }
  }

  function medir (str, peso, px, ls = 0) {
    fuente(ctx, peso, px)
    espaciado(ctx, ls)
    const w = ctx.measureText(String(str)).width
    espaciado(ctx, 0)
    return w
  }

  function icono (nombre, x, y, size, color, grosor = 1.75) {
    const trazos = STAT_ICONOS[nombre] || []
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size / 24, size / 24)
    ctx.strokeStyle = color
    ctx.lineWidth = grosor
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const d of trazos) ctx.stroke(new Path2D(d))
    ctx.restore()
  }

  /** Tesela de la app: cuadrado verde translúcido con el icono en verde claro. */
  function tesela (zona, nombre, x, y, size) {
    ctx.fillStyle = C.tesela
    rect(ctx, x, y, size, size, size * 0.32)
    ctx.fill()
    const ic = size * 0.52
    icono(nombre, x + (size - ic) / 2, y + (size - ic) / 2, ic, C.verde200)
    anota(zona, x, y, x + size, y + size)
  }

  function tarjeta (p) {
    ctx.fillStyle = C.tarjeta
    rect(ctx, p.x, p.y, p.w, p.h, RADIO)
    ctx.fill()
  }

  /** La marca de la cabecera de la app: disco verde con la «S» en negro. */
  function marca (zona, x, y, size) {
    ctx.fillStyle = C.verde
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2)
    ctx.fill()
    const m = size * 0.56
    ctx.save()
    ctx.translate(x + (size - m) / 2, y + (size - m) / 2)
    ctx.scale(m / 24, m / 24)
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = BRAND_S_WIDTH
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke(new Path2D(BRAND_S_PATH))
    ctx.restore()
    anota(zona, x, y, x + size, y + size)
  }

  /** Pastilla redondeada con texto en mayúsculas espaciadas. Devuelve su ancho. */
  function pastilla (zona, str, x, y, h, { px = T.pastilla, fondo = C.pastilla, color = C.verde200, ls = 3.6, relleno = 30, peso = 800 } = {}) {
    const w = medir(str, peso, px, ls) + relleno * 2
    ctx.fillStyle = fondo
    rect(ctx, x, y, w, h, h / 2)
    ctx.fill()
    anota(zona, x, y, x + w, y + h)
    texto(zona, str, x + w / 2, y + h / 2 + cap(px) / 2, { peso, px, color, ls, align: 'center' })
    return w
  }

  function circulo (x, y, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  /** El vinilo de `visual/Disco.vue`, del color de un artista. */
  function disco (zona, color, x, y, size) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size / 100, size / 100)
    circulo(50, 50, 50, color)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)'
    ctx.lineWidth = 1.1
    for (const r of [44, 38, 32, 26]) {
      ctx.beginPath()
      ctx.arc(50, 50, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.fill(new Path2D('M50 4A46 46 0 0 1 90 28L68 40A21 21 0 0 0 50 29Z'))
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
    ctx.fill(new Path2D('M50 96A46 46 0 0 1 10 72L32 60A21 21 0 0 0 50 71Z'))
    circulo(50, 50, 18, '#101113')
    circulo(50, 50, 4.5, C.blanco)
    ctx.restore()
    anota(zona, x, y, x + size, y + size)
  }

  /** Persona de un grupo: círculo de su color con la inicial (`visual/Avatar.vue`). */
  function avatar (zona, nombre, color, x, y, size) {
    circulo(x + size / 2, y + size / 2, size / 2, color)
    const px = Math.round(size * 0.44)
    texto(zona, String(nombre || '').trim().charAt(0).toUpperCase() || '?', x + size / 2, y + size / 2 + cap(px) / 2, { peso: 900, px, color: '#08120b', align: 'center' })
    anota(zona, x, y, x + size, y + size)
  }

  return { ctx, texto, medir, icono, tesela, tarjeta, marca, pastilla, disco, avatar, anota }
}

/** Fondo común: el lienzo de la app con un halo del color protagonista. */
export function fondoWrapped (ctx, color, y) {
  ctx.fillStyle = C.lienzo
  ctx.fillRect(0, 0, WRAPPED_ANCHO, WRAPPED_ALTO)
  const g = ctx.createRadialGradient(WRAPPED_ANCHO / 2, y, 0, WRAPPED_ANCHO / 2, y, 720)
  g.addColorStop(0, velar(color, 0.24))
  g.addColorStop(1, velar(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, WRAPPED_ANCHO, WRAPPED_ALTO)
}

/** Mes (pastilla) a la izquierda y marca a la derecha. */
export function dibujarCeja (L, rotulo) {
  const c = DISPOSICION.ceja
  const wTexto = L.medir('Skippify', 800, T.marcaTexto, -0.6)
  const xMarca = c.x + c.w - wTexto - 18 - T.marca
  L.marca('ceja', xMarca, c.y + (c.h - T.marca) / 2, T.marca)
  L.texto('ceja', 'Skippify', c.x + c.w, c.y + c.h / 2 + cap(T.marcaTexto) / 2, { peso: 800, px: T.marcaTexto, ls: -0.6, align: 'right' })
  const mes = String(rotulo || '').toUpperCase()
  const maxMes = xMarca - 40 - c.x
  // La pastilla del mes nunca invade la marca: encoge el texto si hace falta.
  let px = T.pastilla
  while (px > 18 && L.medir(mes, 800, px, 3.6) + 60 > maxMes) px -= 1
  L.pastilla('ceja', recortarTextoCon(L, mes, px, maxMes - 60), c.x, c.y, c.h, { px })
}

const escuchas = n => (n === 1 ? '1 escucha' : `${n} escuchas`)

/** El anillo: las horas del mes, y cuánto de ellas es de cada artista del podio. */
function dibujarAro (L, datos, color) {
  const { ctx } = L
  const b = DISPOSICION.aro
  const cx = b.x + b.w / 2
  const cy = b.y + b.h / 2
  const r = T.aro / 2 - T.aroGrosor / 2
  const tramo = (desde, hasta, c) => {
    ctx.strokeStyle = c
    ctx.lineWidth = T.aroGrosor
    ctx.lineCap = 'butt'
    ctx.beginPath()
    ctx.arc(cx, cy, r, desde * Math.PI * 2 - Math.PI / 2, hasta * Math.PI * 2 - Math.PI / 2)
    ctx.stroke()
  }
  tramo(0, 1, C.barra)
  const top = datos.artistas || []
  const total = Math.max(Number(datos.totalEscuchas) || 0, top.reduce((s, a) => s + (Number(a.count) || 0), 0))
  let desde = 0
  for (const a of top) {
    const parte = total ? (Number(a.count) || 0) / total : 0
    if (parte > 0.012) tramo(desde + 0.004, desde + parte - 0.004, color(a.nombre))
    desde += parte
  }
  L.anota('aro', cx - T.aro / 2, b.y, cx + T.aro / 2, b.y + b.h)

  const valor = String(datos.horas ?? '0')
  const px = ajustarPx(ctx, 900, valor, T.horas, 56, 204, p => -p * 0.05)
  L.texto('aro', valor, cx, cy + 16, { peso: 900, px, ls: -px * 0.05, align: 'center', max: 214 })
  L.texto('aro', valor === '1' ? 'hora' : 'horas', cx, cy + 62, { peso: 900, px: 44, ls: -1, align: 'center' })
  L.texto('aro', 'de música este mes', cx, cy + 94, { peso: 700, px: 19, color: C.gris300, align: 'center', max: 210 })
}

/** Tus tres artistas: vinilo, nombre, barra y escuchas. */
function dibujarArtistas (L, datos, color) {
  const p = DISPOSICION.artistas
  L.tarjeta(p)
  const x = p.x + PX
  const der = p.x + p.w - PX
  L.texto('artistas', 'TUS ARTISTAS', x, p.y + PY + cap(22), { peso: 800, px: 22, color: C.gris500, ls: 3 })
  const top = (datos.artistas || []).slice(0, 3)
  if (!top.length) {
    L.texto('artistas', 'Aún sin escuchas', p.x + p.w / 2, p.y + p.h / 2 + 30, { peso: 800, px: 36, color: C.gris400, align: 'center' })
    return
  }
  const max = Math.max(1, ...top.map(a => Number(a.count) || 0))
  top.forEach((a, i) => {
    const y = p.y + 56 + i * 61
    const c = color(a.nombre)
    L.disco('artistas', c, x, y, 52)
    const tx = x + 72
    const dato = escuchas(Number(a.count) || 0)
    const ancho = der - tx - 230
    L.texto('artistas', a.nombre, tx, y + 25, { peso: 800, px: 30, max: ancho + 40 })
    L.texto('artistas', dato, der, y + 34, { peso: 700, px: 24, color: C.gris400, align: 'right' })
    const w = Math.max(10, (ancho + 40) * (Number(a.count) || 0) / max)
    L.ctx.fillStyle = c
    rect(L.ctx, tx, y + 38, w, 10, 5)
    L.ctx.fill()
    L.anota('artistas', tx, y + 38, tx + w, y + 48)
  })
}

/** Media tarjeta con un vinilo: tu canción o tu descubrimiento. */
function dibujarMitad (L, m, { rotulo, valor, dato = '', color, nuevo = false }) {
  L.tarjeta(m)
  const x = m.x + PX
  const max = m.w - PX * 2
  L.disco('pareja', color || C.gris600, x, m.y + PY, 80)
  if (nuevo) L.pastilla('pareja', 'NUEVO', m.x + m.w - PX - 108, m.y + PY, 38, { px: 20, fondo: C.verde, color: '#000000', ls: 2.4, relleno: (108 - L.medir('NUEVO', 900, 20, 2.4)) / 2, peso: 900 })
  L.texto('pareja', rotulo, x, m.y + 132, { peso: 800, px: 20, color: C.gris500, ls: 3, max })
  L.texto('pareja', valor, x, m.y + 170, { peso: 800, px: 32, color: color ? C.blanco : C.gris400, max })
  if (dato) L.texto('pareja', dato, x, m.y + 200, { peso: 700, px: 23, color: C.gris400, max })
}

/** El año por meses; encima, tu mejor día. */
function dibujarAnio (L, datos, color, registro) {
  const p = DISPOSICION.anio
  L.tarjeta(p)
  const x = p.x + PX
  const der = p.x + p.w - PX
  const md = datos.mejorDia
  const base = p.y + PY + cap(26) + 2
  const e = L.texto('anio', 'Tu mejor día:', x, base, { peso: 700, px: 26, color: C.gris300 })
  L.texto('anio', md ? `${md.texto} · ${md.tiempo}` : 'sin escuchas', x + e.ancho + 12, base, { peso: 800, px: 26, max: der - (x + e.ancho + 12) })

  const horas = Array.isArray(datos.anio?.horas) ? datos.anio.horas : Array(12).fill(null)
  const actual = Number.isInteger(datos.anio?.mes) ? datos.anio.mes : -1
  const hueco = 16
  const wb = (der - x - hueco * 11) / 12
  const suelo = p.y + p.h - PY - 26
  const alto = suelo - base - 18
  const maximo = Math.max(0, ...horas.filter(v => Number.isFinite(v)))
  for (let i = 0; i < 12; i++) {
    const bx = x + i * (wb + hueco)
    const v = horas[i]
    const futuro = !Number.isFinite(v)
    const hb = futuro ? 6 : Math.max(8, maximo > 0 ? Math.round(alto * v / maximo) : 8)
    L.ctx.fillStyle = i === actual ? color : (futuro ? C.futuro : C.barra)
    rect(L.ctx, bx, suelo - hb, wb, hb, 9)
    L.ctx.fill()
    if (registro) registro.push({ zona: 'anio', x0: bx, y0: suelo - hb, x1: bx + wb, y1: suelo, barra: true, valor: v })
    L.texto('anio', MESES[i], bx + wb / 2, p.y + p.h - PY + 2, { peso: 800, px: 20, color: i === actual ? C.blanco : C.gris600, align: 'center' })
  }
}

/** Una cifra: tesela, número y rótulo. */
function dibujarCelda (L, c, { icono, valor, unidad = '', rotulo }) {
  const cx = c.x + c.w / 2
  const max = c.w - 24
  L.tesela('cifras', icono, cx - 24, c.y + 18, 48)
  const pu = px => Math.round(px * 0.5)
  let px = 46
  const ancho = p => L.medir(valor, 900, p, -p * 0.02) + (unidad ? 4 + L.medir(unidad, 800, pu(p)) : 0)
  while (px > 22 && ancho(px) > max) px -= 2
  const base = c.y + 112
  const total = Math.min(max, ancho(px))
  const r = L.texto('cifras', valor, cx - total / 2, base, { peso: 900, px, ls: -px * 0.02, max })
  if (unidad) L.texto('cifras', unidad, cx - total / 2 + r.ancho + 4, base, { peso: 800, px: pu(px), color: C.gris300 })
  L.texto('cifras', rotulo, cx, base + 28, { peso: 700, px: 20, color: C.gris500, align: 'center', max })
}

/**
 * Dibuja el Wrapped en `canvas` (se ajusta a 1080 × 1920). `datos` es el
 * resultado de `calcularWrapped`. `registro` (opcional, para pruebas) recibe
 * la caja de cada elemento dibujado.
 */
export function dibujarWrapped (canvas, datos, registro = null) {
  canvas.width = WRAPPED_ANCHO
  canvas.height = WRAPPED_ALTO
  const ctx = canvas.getContext('2d')
  const L = crearLienzo(ctx, registro)
  const D = DISPOSICION
  const can = (datos.canciones || [])[0]
  const desc = datos.descubrimiento
  const color = coloresDe([
    ...(datos.artistas || []).map(a => a.nombre), can?.artista || '', desc?.artista || ''
  ])
  const protagonista = datos.artistas?.[0] ? color(datos.artistas[0].nombre) : C.verde

  fondoWrapped(ctx, protagonista, D.aro.y + D.aro.h / 2)
  dibujarCeja(L, datos.rango)
  dibujarAro(L, datos, color)
  dibujarArtistas(L, datos, color)

  dibujarMitad(L, D.mitades[0], can
    ? { rotulo: 'TU CANCIÓN', valor: can.titulo, dato: escuchas(Number(can.count) || 0), color: color(can.artista) }
    : { rotulo: 'TU CANCIÓN', valor: 'Aún sin escuchas' })
  const nuevas = Number(desc?.cancionesNuevas) || 0
  dibujarMitad(L, D.mitades[1], desc
    ? { rotulo: 'DESCUBRIMIENTO', valor: String(desc.artista || '').trim() || 'Artista nuevo', dato: nuevas === 1 ? '1 canción' : `${nuevas} canciones`, color: color(desc.artista), nuevo: true }
    : { rotulo: 'DESCUBRIMIENTO', valor: 'Ninguno este mes' })

  dibujarAnio(L, datos, protagonista, registro)

  L.tarjeta(D.cifras)
  const [c0, c1, c2, c3] = D.celdas
  dibujarCelda(L, c0, { icono: 'grupo', valor: String(datos.artistasDistintos ?? 0), rotulo: 'artistas' })
  dibujarCelda(L, c1, { icono: 'disco', valor: String(datos.cancionesDistintas ?? 0), rotulo: 'canciones' })
  const sinVariedad = datos.variedad === null || datos.variedad === undefined
  dibujarCelda(L, c2, sinVariedad
    ? { icono: 'variedad', valor: '—', rotulo: 'variedad' }
    : { icono: 'variedad', valor: String(datos.variedad), unidad: '%', rotulo: 'variedad' })
  const min = Number.isFinite(datos.sesionMediaMin) ? Math.round(datos.sesionMediaMin) : null
  const sesion = min === null
    ? { valor: '—', unidad: '' }
    : (min >= 60 ? { valor: String(Math.round(min / 6) / 10).replace('.', ','), unidad: 'h' } : { valor: String(min), unidad: 'min' })
  dibujarCelda(L, c3, { icono: 'sesion', ...sesion, rotulo: 'sesión media' })

  return canvas
}

/** Recorta con la fuente de la pastilla (800 y espaciado 3,6). */
function recortarTextoCon (L, str, px, max) {
  fuente(L.ctx, 800, px)
  espaciado(L.ctx, 3.6)
  const r = recortarTexto(L.ctx, str, max)
  espaciado(L.ctx, 0)
  return r
}

/**
 * La última imagen generada ({ clave, blob }), compartida por toda la app para
 * no volver a dibujarla si los datos no han cambiado.
 */
export const cacheWrapped = { png: null }

/**
 * Espera a que esté cargada la tipografía de la app: el lienzo no la pide por su
 * cuenta y, sin ella, la primera imagen saldría con la letra del sistema.
 */
export async function cargarFuente () {
  try {
    await Promise.all([600, 700, 800, 900].map(peso => document.fonts.load(`${peso} 40px "Figtree Variable"`)))
  } catch { /* sin la API de fuentes se dibuja con la del sistema */ }
}

/** Genera el PNG como Blob (rechaza si el navegador no puede codificarlo). */
export async function generarWrappedPng (datos) {
  await cargarFuente()
  const canvas = document.createElement('canvas')
  dibujarWrapped(canvas, datos)
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('No se pudo generar la imagen'))), 'image/png')
  })
}
