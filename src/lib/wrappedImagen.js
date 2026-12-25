/**
 * Imagen del Wrapped (1080 × 1920 px, formato historias), dibujada con Canvas 2D
 * y sin dependencias. La comparten el Wrapped mensual y el de un grupo
 * (`wrappedGrupo.js`): cada uno prepara una «vista» y aquí se pinta. Sigue la
 * apariencia de la app: lienzo #0B0B0D, tarjetas #191A1E, un color por artista,
 * vinilos, anillos y barras antes que frases, y nada de emoji.
 *
 * De arriba abajo: el mes como título · disco verde y horas, con un anillo que
 * reparte el mes · tres artistas (o personas) · la canción y dos cifras · el año
 * por meses y el reloj musical · la marca.
 *
 * INSTAGRAM STORIES tapa arriba el perfil y abajo la barra de respuesta: todo
 * va dentro de `ZONA_SEGURA` y a `REJILLA.margen` de los lados. La geometría
 * está en `DISPOSICION`; `registro` anota la caja de cada elemento para las
 * pruebas. Todo texto variable encoge o se recorta con «…» midiéndolo.
 */
import { BRAND_S_PATH, BRAND_S_WIDTH } from '@/lib/brandMark'
import { colorAparte, coloresDe, velar } from '@/lib/colores'

export const WRAPPED_ANCHO = 1080
export const WRAPPED_ALTO = 1920

/** Lo que tapa Instagram en una historia de 1920 px: perfil arriba, respuesta abajo. */
export const ZONA_SEGURA = Object.freeze({ arriba: 250, abajo: 340 })

const FUENTE = '"Figtree Variable", "Segoe UI Variable Display", "Segoe UI", system-ui, Roboto, sans-serif'

const C = {
  lienzo: '#0b0b0d',
  tarjeta: '#191a1e',
  verde: '#1ed760',
  blanco: '#ffffff',
  gris300: '#d3d4d9',
  gris400: '#b0b1b8',
  gris500: '#9a9ba3',
  gris600: '#85868e',
  barra: 'rgba(255, 255, 255, 0.16)',
  pista: 'rgba(255, 255, 255, 0.06)',
  // Las del reloj musical de Estadísticas.
  punta: '#f7c948',
  diurna: '#4fb8ff',
  nocturna: '#a78bfa'
}

/**
 * Única fuente de márgenes y huecos.
 *  - margen:  de los lados de la imagen al contenido.
 *  - titulo:  del mes al disco, casi el doble que entre los demás bloques.
 *  - bloque:  entre dos bloques (protagonista, artistas, paneles, marca).
 *  - hueco:   entre dos paneles.
 *  - relleno: del borde de un panel a su contenido.
 */
export const REJILLA = Object.freeze({ margen: 72, titulo: 100, bloque: 54, hueco: 32, relleno: 28, radio: 44 })
const { margen: M, bloque: BLOQUE, hueco: HUECO, relleno: P } = REJILLA
const CW = WRAPPED_ANCHO - M * 2
const CENTRO = WRAPPED_ANCHO / 2

/** Alto de mayúsculas y cifras respecto al cuerpo de la fuente. */
export const ALTO_CAP = 0.7
const cap = px => px * ALTO_CAP

/** Geometría: cada pieza es `{ x, y, w, h }`. */
function crearDisposicion () {
  let y = ZONA_SEGURA.arriba + 1
  const fila = (h, hueco) => { const b = { x: M, y, w: CW, h }; y += h + hueco; return b }
  const titulo = fila(62, REJILLA.titulo)
  const protagonista = fila(300, BLOQUE)
  const artistas = fila(176, BLOQUE)
  const f1 = fila(132, HUECO)
  const f2 = fila(310, BLOQUE)
  const marca = fila(54, 0)
  const w = (CW - HUECO) / 2
  const x2 = M + w + HUECO
  const w4 = (w - HUECO) / 2
  return {
    titulo,
    protagonista,
    artistas,
    cancion: { ...f1, w },
    cifra1: { ...f1, x: x2, w: w4 },
    cifra2: { ...f1, x: x2 + w4 + HUECO, w: w4 },
    // El reloj es cuadrado; el año se lleva el resto.
    meses: { ...f2, w: CW - HUECO - f2.h },
    reloj: { ...f2, x: M + CW - f2.h, w: f2.h },
    marca
  }
}
export const DISPOSICION = crearDisposicion()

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


const MESES = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

/** Herramientas de dibujo; `registro` (opcional) recibe `{ zona, x0, y0, x1, y1 }` de cada elemento. */
function crearLienzo (ctx, registro) {
  const anota = (zona, x0, y0, x1, y1, extra) => { if (registro) registro.push({ zona, x0, y0, x1, y1, ...extra }) }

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

  /** Tamaño más grande (hasta `px`) con el que `str` cabe en `max`; `ls` es una fracción del tamaño. */
  function ajustar (str, peso, px, minimo, max, ls = 0) {
    while (px > minimo && medir(str, peso, px, px * ls) > max) px -= 2
    return px
  }

  /** `str` en una o dos líneas de `max` px; la segunda se recorta. */
  function partir (str, peso, px, max) {
    fuente(ctx, peso, px)
    const palabras = String(str ?? '').split(/\s+/).filter(Boolean)
    let n = 0
    while (n < palabras.length && ctx.measureText(palabras.slice(0, n + 1).join(' ')).width <= max) n++
    if (!n || n === palabras.length) return [recortarTexto(ctx, palabras.join(' '), max)]
    return [palabras.slice(0, n).join(' '), recortarTexto(ctx, palabras.slice(n).join(' '), max)]
  }

  function barra (zona, x, y, w, h, color, r = Math.min(w, h) / 2, extra) {
    ctx.fillStyle = color
    rect(ctx, x, y, w, h, r)
    ctx.fill()
    anota(zona, x, y, x + w, y + h, extra)
  }

  function tarjeta (p) {
    ctx.fillStyle = C.tarjeta
    rect(ctx, p.x, p.y, p.w, p.h, REJILLA.radio)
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

  return { ctx, texto, medir, ajustar, partir, barra, tarjeta, marca, disco, avatar, anota }
}

/** El mes, grande, con el año en el verde de la app. */
function dibujarTitulo (L, b, mes, anio, color) {
  const medida = px => L.medir(mes, 900, px, -px * 0.035) + (anio ? px * 0.26 + L.medir(anio, 900, px, -px * 0.035) : 0)
  let px = 84
  while (px > 40 && medida(px) > b.w) px -= 2
  const x = CENTRO - Math.min(b.w, medida(px)) / 2
  const base = b.y + (b.h + cap(px)) / 2
  const anchoAnio = anio ? px * 0.26 + L.medir(anio, 900, px, -px * 0.035) : 0
  const r = L.texto('titulo', mes, x, base, { peso: 900, px, ls: -px * 0.035, max: b.w - anchoAnio })
  if (anio) L.texto('titulo', anio, x + r.ancho + px * 0.26, base, { peso: 900, px, ls: -px * 0.035, color })
}

/** El disco verde con su anillo y, al lado, las horas: un solo bloque centrado. */
function dibujarProtagonista (L, b, { nombre, horas, sub, dia, partes }) {
  const { ctx } = L
  const d = b.h
  const hueco = 88
  const max = b.w - d - hueco
  const lineas = [
    nombre && { t: nombre, peso: 900, px: 42, min: 30, ls: -0.024 },
    { t: horas, peso: 900, px: nombre ? 174 : 214, min: 60, ls: -0.05 },
    { t: sub, peso: 900, px: nombre ? 50 : 76, min: 34, ls: -0.014 },
    { t: dia, peso: 700, px: 31, min: 24, ls: 0, color: C.gris300 }
  ].filter(Boolean)
  for (const l of lineas) {
    l.px = L.ajustar(l.t, l.peso, l.px, l.min, max, l.ls)
    l.ancho = Math.min(max, L.medir(l.t, l.peso, l.px, l.px * l.ls))
  }
  const columna = Math.max(...lineas.map(l => l.ancho))
  const x = CENTRO - (d + hueco + columna) / 2
  const cx = x + d / 2
  const cy = b.y + d / 2
  const tramo = (desde, hasta, color) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 18
    ctx.lineCap = 'butt'
    ctx.beginPath()
    ctx.arc(cx, cy, d / 2 - 9, desde * Math.PI * 2 - Math.PI / 2, hasta * Math.PI * 2 - Math.PI / 2)
    ctx.stroke()
  }
  tramo(0, 1, C.barra)
  let desde = 0
  for (const { parte, color } of partes) {
    if (parte > 0.012) tramo(desde + 0.004, desde + parte - 0.004, color)
    desde += parte
  }
  L.anota('protagonista', x, b.y, x + d, b.y + d)
  L.disco('protagonista', C.verde, x + 30, b.y + 30, d - 60)

  const aire = 24
  let y = cy - (lineas.reduce((s, l) => s + cap(l.px), 0) + aire * (lineas.length - 1)) / 2
  for (const l of lineas) {
    y += cap(l.px)
    L.texto('protagonista', l.t, x + d + hueco + columna / 2, y, { peso: l.peso, px: l.px, ls: l.px * l.ls, color: l.color, align: 'center', max })
    y += aire
  }
}

/** Hasta tres artistas (vinilos) o personas (avatares), centrados. */
function dibujarTrio (L, b, trio) {
  if (!trio.length) {
    L.texto('artistas', 'Aún sin escuchas', CENTRO, b.y + b.h / 2, { peso: 800, px: 36, color: C.gris400, align: 'center' })
    return
  }
  const paso = 250
  const d = 88
  trio.forEach((t, i) => {
    const cx = CENTRO + (i - (trio.length - 1) / 2) * paso
    if (t.personas) t.personas.forEach((p, j) => L.avatar('artistas', p.nombre, p.color, cx - d / 2 + (t.personas.length > 1 ? (j ? 28 : -28) : 0), b.y, d))
    else L.disco('artistas', t.color, cx - d / 2, b.y, d)
    const px = L.ajustar(t.valor, 800, 32, 26, paso - 26)
    L.texto('artistas', t.valor, cx, b.y + 136, { peso: 800, px, align: 'center', max: paso - 26 })
    L.texto('artistas', t.dato, cx, b.y + 174, { peso: 700, px: 24, color: C.gris400, align: 'center', max: paso - 26 })
  })
}

/** La canción: vinilo, rótulo y título (en dos líneas si es largo). */
function dibujarCancion (L, p, { rotulo, titulo, color }) {
  L.tarjeta(p)
  const d = 76
  const max = p.w - P * 2 - d - 22
  const pxRot = L.ajustar(rotulo, 700, 24, 18, max)
  const cabe = L.medir(titulo, 800, 36) <= max
  const px = cabe ? 36 : 27
  const lineas = cabe ? [titulo] : L.partir(titulo, 800, px, max)
  const ancho = Math.min(max, Math.max(L.medir(rotulo, 700, pxRot), ...lineas.map(l => L.medir(l, 800, px))))
  const x = p.x + (p.w - d - 22 - ancho) / 2
  L.disco('cancion', color || C.gris600, x, p.y + (p.h - d) / 2, d)
  const aire = lineas.length > 1 ? 13 : 20
  let y = p.y + (p.h - cap(pxRot) - lineas.length * (cap(px) + aire)) / 2 + cap(pxRot)
  L.texto('cancion', rotulo, x + d + 22, y, { peso: 700, px: pxRot, color: C.gris400, max })
  for (const l of lineas) {
    y += aire + cap(px)
    L.texto('cancion', l, x + d + 22, y, { peso: 800, px, color: color ? C.blanco : C.gris400, max })
  }
}

function dibujarCifra (L, zona, p, { valor, rotulo }) {
  L.tarjeta(p)
  const cx = p.x + p.w / 2
  const max = p.w - P * 2
  const px = L.ajustar(valor, 900, 52, 20, max, -0.03)
  const pr = 25
  const base = p.y + (p.h - cap(px) - 18 - cap(pr)) / 2 + cap(px)
  L.texto(zona, valor, cx, base, { peso: 900, px, ls: -px * 0.03, align: 'center', max })
  L.texto(zona, rotulo, cx, base + 18 + cap(pr), { peso: 700, px: pr, color: C.gris400, align: 'center', max })
}

/** Las horas de cada mes del año; los que faltan por llegar, una raya. */
function dibujarMeses (L, p, { valores, actual }, color) {
  L.tarjeta(p)
  const w = 32
  const paso = (p.w - P * 2 - w) / 11
  const suelo = p.y + p.h - P - 34
  const alto = suelo - p.y - P
  const maximo = Math.max(0, ...valores.filter(Number.isFinite))
  valores.forEach((v, i) => {
    const x = p.x + P + i * paso
    const h = v > 0 && maximo > 0 ? Math.max(8, Math.round(alto * v / maximo)) : 6
    L.barra('meses', x, suelo - h, w, h, i === actual ? color : C.barra, Math.min(11, h / 2), { barra: true, valor: v })
    L.texto('meses', MESES[i], x + w / 2, p.y + p.h - P, { peso: 800, px: 22, color: i === actual ? C.blanco : C.gris500, align: 'center' })
  })
}

/** El reloj musical de Estadísticas: 24 horas, con la hora punta en el centro. */
function dibujarReloj (L, p, horas) {
  const { ctx } = L
  L.tarjeta(p)
  const cx = p.x + p.w / 2
  const cy = p.y + p.h / 2
  const R = p.h / 2 - P
  const grosor = R * 0.075
  const r0 = R * 0.58
  const maximo = Math.max(0, ...horas)
  const orden = horas.map((v, h) => ({ v, h })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)
  const puntas = orden.slice(0, 3).map(x => x.h)
  ctx.lineWidth = grosor
  ctx.lineCap = 'round'
  const raya = (h, largo, color) => {
    const a = h * Math.PI / 12 - Math.PI / 2
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a))
    // El 0,01 dibuja el punto redondo cuando no hay largo.
    ctx.lineTo(cx + (r0 + largo + 0.01) * Math.cos(a), cy + (r0 + largo + 0.01) * Math.sin(a))
    ctx.stroke()
  }
  const tope = R - r0 - grosor / 2
  horas.forEach((v, h) => {
    raya(h, tope, C.pista)
    if (v > 0) raya(h, tope * v / maximo, puntas.includes(h) ? C.punta : h > 6 && h < 20 ? C.diurna : C.nocturna)
  })
  L.anota('reloj', cx - R, cy - R, cx + R, cy + R)
  L.texto('reloj', '0', cx, cy - R * 0.36, { peso: 800, px: 18, color: C.gris400, align: 'center' })
  L.texto('reloj', '12', cx, cy + R * 0.36 + cap(18), { peso: 800, px: 18, color: C.gris400, align: 'center' })
  L.texto('reloj', orden.length ? `${orden[0].h}:00` : '—', cx, cy + 6, { peso: 900, px: 34, ls: -1, align: 'center' })
  L.texto('reloj', 'hora punta', cx, cy + 27, { peso: 700, px: 19, color: C.gris400, align: 'center' })
}

/** La marca de la app, centrada. */
function dibujarMarca (L, b) {
  const px = 32
  const ancho = b.h + 18 + L.medir('Skippify', 800, px, -0.6)
  const x = CENTRO - ancho / 2
  L.marca('marca', x, b.y, b.h)
  L.texto('marca', 'Skippify', x + b.h + 18, b.y + (b.h + cap(px)) / 2, { peso: 800, px, ls: -0.6 })
}

/**
 * Pinta una vista en `canvas` (se ajusta a 1080 × 1920):
 * `{ mes, anio, color, nombre?, horas, sub, dia, partes: [{ parte, color }],
 *    trio: [{ color | personas, valor, dato }], cancion: { rotulo, titulo, color },
 *    cifras: [{ valor, rotulo }] × 2, meses: { valores, actual }, reloj: [24] }`.
 */
export function dibujarVista (canvas, v, registro = null) {
  canvas.width = WRAPPED_ANCHO
  canvas.height = WRAPPED_ALTO
  const ctx = canvas.getContext('2d')
  const L = crearLienzo(ctx, registro)
  const D = DISPOSICION
  const yHalo = D.protagonista.y + D.protagonista.h / 2

  ctx.fillStyle = C.lienzo
  ctx.fillRect(0, 0, WRAPPED_ANCHO, WRAPPED_ALTO)
  const g = ctx.createRadialGradient(CENTRO, yHalo, 0, CENTRO, yHalo, 720)
  g.addColorStop(0, velar(v.color, 0.24))
  g.addColorStop(1, velar(v.color, 0))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, WRAPPED_ANCHO, WRAPPED_ALTO)

  dibujarTitulo(L, D.titulo, v.mes, v.anio, C.verde)
  dibujarProtagonista(L, D.protagonista, v)
  dibujarTrio(L, D.artistas, v.trio)
  dibujarCancion(L, D.cancion, v.cancion)
  dibujarCifra(L, 'cifra1', D.cifra1, v.cifras[0])
  dibujarCifra(L, 'cifra2', D.cifra2, v.cifras[1])
  dibujarMeses(L, D.meses, v.meses, C.verde)
  dibujarReloj(L, D.reloj, v.reloj)
  dibujarMarca(L, D.marca)
  return canvas
}

export const enEscuchas = n => (n === 1 ? '1 escucha' : `${n} escuchas`)

/** Dibuja el Wrapped mensual; `datos` es el resultado de `calcularWrapped`. */
export function dibujarWrapped (canvas, datos, registro = null) {
  const artistas = datos.artistas || []
  const can = (datos.canciones || [])[0]
  const color = coloresDe(artistas.map(a => a.nombre))
  return dibujarVista(canvas, {
    mes: datos.mes,
    anio: String(datos.anio.anio),
    color: artistas[0] ? color(artistas[0].nombre) : C.verde,
    horas: datos.horas,
    sub: datos.horas === '1' ? 'hora' : 'horas',
    dia: `${datos.mediaDia} al día`,
    partes: artistas.map(a => ({ parte: a.count / datos.totalEscuchas, color: color(a.nombre) })),
    trio: artistas.map(a => ({ color: color(a.nombre), valor: a.nombre, dato: enEscuchas(a.count) })),
    cancion: can
      ? { rotulo: `Tu canción · ${enEscuchas(can.count)}`, titulo: can.titulo, color: colorAparte([C.verde, ...artistas.map(a => color(a.nombre))]) }
      : { rotulo: 'Tu canción', titulo: 'Sin escuchas' },
    cifras: [
      { valor: String(datos.cancionesDistintas), rotulo: datos.cancionesDistintas === 1 ? 'canción' : 'canciones' },
      { valor: String(datos.artistasDistintos), rotulo: datos.artistasDistintos === 1 ? 'artista' : 'artistas' }
    ],
    meses: { valores: datos.anio.horas, actual: datos.anio.mes },
    reloj: datos.horasDelDia
  }, registro)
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
