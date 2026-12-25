/**
 * Wrapped del grupo: las cifras que se enseñan y su imagen vertical (1080 × 1920),
 * con las mismas piezas, márgenes y zona segura que el Wrapped mensual.
 */
import { CW, M, REJILLA, WRAPPED_ALTO, WRAPPED_ANCHO, ZONA_SEGURA, crearLienzo } from '@/lib/wrappedImagen'
import { formatearHoras } from '@/lib/gruposResumen'

/** [{ icono, rotulo, valor, dato }] — sólo las que tienen datos. */
export function cifrasWrappedGrupo (d) {
  if (!d) return []
  return [
    d.himno && { icono: 'cancion', rotulo: 'El himno', valor: d.himno.track, dato: `${d.himno.artist}, ${d.himno.n} escuchas` },
    d.artista && { icono: 'artista', rotulo: 'El artista del grupo', valor: d.artista.nombre, dato: `${d.artista.n} escuchas` },
    d.duo && { icono: 'grupo', rotulo: 'El dúo más parecido', valor: `${d.duo.a} y ${d.duo.b}`, dato: `${d.duo.p} % en común` },
    d.distinto && { icono: 'variedad', rotulo: 'Quien va por libre', valor: d.distinto.nombre, dato: `${d.distinto.p} % en común de media` },
    d.lider && { icono: 'racha', rotulo: 'Quien más ha escuchado', valor: d.lider.nombre, dato: formatearHoras(d.lider.minutos) }
  ].filter(Boolean)
}

export function dibujarWrappedGrupo (canvas, nombre, d, registro) {
  canvas.width = WRAPPED_ANCHO
  canvas.height = WRAPPED_ALTO
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#0b0b0d'
  ctx.fillRect(0, 0, WRAPPED_ANCHO, WRAPPED_ALTO)
  const L = crearLienzo(ctx, registro)
  const verde = '#1ed760'
  const gris = '#b0b1b8'
  let y = ZONA_SEGURA.arriba + 32

  const mes = `${d.mes} ${d.anio}`.toUpperCase()
  L.pastilla('ceja', mes, M, y, 66)
  L.marca('ceja', M + CW - 54, y + 6, 54)
  L.texto('ceja', 'Skippify', M + CW - 70, y + 43, { px: 30, peso: 800, align: 'right' })
  y += 66 + REJILLA.hueco

  L.texto('titulo', nombre, M, y + 52, { px: 64, peso: 900, max: CW, ls: -1 })
  y += 52 + REJILLA.hueco + 40

  // Las horas, tan grandes como quepan.
  const horas = formatearHoras(d.minutos)
  let px = 170
  while (px > 60 && L.medir(horas, 900, px, -px * 0.03) > CW) px -= 4
  L.texto('horas', horas, M, y + px * 0.7, { px, peso: 900, color: verde, ls: -px * 0.03, max: CW })
  y += px * 0.7 + 58
  L.texto('horas', `escuchadas entre ${d.miembros} personas`, M, y, { px: 32, peso: 700, color: gris, max: CW })
  y += REJILLA.hueco + 24

  const filas = cifrasWrappedGrupo(d)
  const abajo = WRAPPED_ALTO - ZONA_SEGURA.abajo
  const hueco = 18
  const alto = Math.min(164, (abajo - y - hueco * (filas.length - 1)) / Math.max(1, filas.length))
  for (const f of filas) {
    L.tarjeta({ x: M, y, w: CW, h: alto })
    const t = Math.min(84, alto - 40)
    L.tesela('fila', f.icono, M + 30, y + (alto - t) / 2, t)
    const x = M + 30 + t + 28
    const max = M + CW - 30 - x
    const c = y + alto / 2
    L.texto('fila', f.rotulo, x, c - 32, { px: 24, peso: 700, color: '#96eab8', max })
    L.texto('fila', f.valor, x, c + 12, { px: 38, peso: 800, max })
    L.texto('fila', f.dato, x, c + 48, { px: 24, peso: 600, color: gris, max })
    y += alto + hueco
  }
}
