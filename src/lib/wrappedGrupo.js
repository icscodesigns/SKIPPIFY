/**
 * Wrapped del grupo: las cifras que se enseñan y su imagen vertical (1080 × 1920),
 * con las mismas piezas, márgenes y zona segura que el Wrapped mensual:
 * vinilos para la música y avatares del color de cada persona.
 */
import { CW, M, REJILLA, WRAPPED_ALTO, WRAPPED_ANCHO, ZONA_SEGURA, crearLienzo, dibujarCeja, fondoWrapped } from '@/lib/wrappedImagen'
import { coloresDe } from '@/lib/colores'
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

/** Qué se dibuja con cada cifra: un vinilo, dos personas o una. */
const FORMA = { cancion: 'disco', artista: 'disco', grupo: 'duo', variedad: 'persona', racha: 'persona' }

export function dibujarWrappedGrupo (canvas, nombre, d, registro) {
  canvas.width = WRAPPED_ANCHO
  canvas.height = WRAPPED_ALTO
  const ctx = canvas.getContext('2d')
  const L = crearLienzo(ctx, registro)
  const color = coloresDe([d.himno?.artist, d.artista?.nombre, d.duo?.a, d.duo?.b, d.distinto?.nombre, d.lider?.nombre].filter(Boolean))
  const protagonista = d.artista ? color(d.artista.nombre) : '#1ed760'
  const gris = '#b0b1b8'
  let y = ZONA_SEGURA.arriba + 32

  fondoWrapped(ctx, protagonista, y + 260)
  dibujarCeja(L, `${d.mes} ${d.anio}`)
  y += 66 + REJILLA.hueco

  L.texto('titulo', nombre, WRAPPED_ANCHO / 2, y + 56, { px: 56, peso: 900, max: CW, ls: -1, align: 'center' })
  y += 76

  // Las horas, tan grandes como quepan.
  const horas = formatearHoras(d.minutos)
  let px = 150
  while (px > 60 && L.medir(horas, 900, px, -px * 0.03) > CW) px -= 4
  L.texto('horas', horas, WRAPPED_ANCHO / 2, y + px * 0.8, { px, peso: 900, ls: -px * 0.03, max: CW, align: 'center' })
  y += px * 0.8 + 52
  L.texto('horas', `escuchadas entre ${d.miembros} personas`, WRAPPED_ANCHO / 2, y, { px: 30, peso: 700, color: gris, max: CW, align: 'center' })
  y += 40

  const cifras = cifrasWrappedGrupo(d)
  const de = forma => cifras.filter(f => FORMA[f.icono] === forma)
  const filas = [de('disco'), de('duo'), de('persona')].filter(f => f.length)
  for (const fila of filas) {
    const forma = FORMA[fila[0].icono]
    const alto = forma === 'duo' ? 190 : 250
    const w = (CW - REJILLA.hueco * (fila.length - 1)) / fila.length
    fila.forEach((f, i) => {
      const x = M + i * (w + REJILLA.hueco)
      L.tarjeta({ x, y, w, h: alto })
      const cx = x + w / 2
      const max = w - 60
      const centrado = (str, base, o) => L.texto('fila', str, cx, base, { align: 'center', max, ...o })
      if (forma === 'duo') {
        L.avatar('fila', d.duo.a, color(d.duo.a), x + 30, y + 50, 90)
        L.avatar('fila', d.duo.b, color(d.duo.b), x + 96, y + 50, 90)
        const tx = x + 216
        const ancho = x + w - 30 - tx
        L.texto('fila', f.rotulo, tx, y + 58, { px: 24, peso: 700, color: gris, max: ancho })
        L.texto('fila', f.valor, tx, y + 110, { px: 42, peso: 900, max: ancho })
        L.texto('fila', f.dato, tx, y + 150, { px: 28, peso: 700, color: color(d.duo.a), max: ancho })
        return
      }
      if (forma === 'disco') L.disco('fila', color(f.icono === 'cancion' ? d.himno.artist : d.artista.nombre), cx - 48, y + 22, 96)
      else L.avatar('fila', f.valor, color(f.valor), cx - 48, y + 22, 96)
      centrado(f.rotulo, y + 156, { px: 22, peso: 700, color: gris })
      centrado(f.valor, y + 196, { px: 34, peso: 800 })
      centrado(f.dato, y + 230, { px: 22, peso: 600, color: gris })
    })
    y += alto + REJILLA.hueco
  }
}
