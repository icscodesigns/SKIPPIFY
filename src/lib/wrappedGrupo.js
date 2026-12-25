/**
 * Wrapped del grupo: las cifras que se enseñan y su imagen vertical, con el mismo
 * dibujo que el Wrapped mensual. En el anillo y en el trío, en vez de artistas,
 * las personas del grupo.
 */
import { dibujarVista, enEscuchas } from '@/lib/wrappedImagen'
import { formatearDuracion, formatearHoras as horasRedondas } from '@/lib/wrapped'
import { formatearHoras } from '@/lib/gruposResumen'
import { coloresDe } from '@/lib/colores'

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

const MS_MIN = 60000

export function dibujarWrappedGrupo (canvas, nombre, d, registro) {
  const persona = coloresDe(d.reparto.map(p => p.nombre))
  const musica = coloresDe([d.artista?.nombre, d.himno?.artist].filter(Boolean))
  const una = n => [{ nombre: n, color: persona(n) }]
  return dibujarVista(canvas, {
    mes: d.mes.charAt(0).toUpperCase() + d.mes.slice(1),
    anio: String(d.anio),
    color: d.artista ? musica(d.artista.nombre) : '#1ed760',
    nombre,
    horas: horasRedondas(d.minutos * MS_MIN),
    sub: `${horasRedondas(d.minutos * MS_MIN) === '1' ? 'hora' : 'horas'} entre ${d.miembros}`,
    dia: `${formatearDuracion(d.minutos * MS_MIN / d.dias)} al día`,
    partes: d.reparto.map(p => ({ parte: d.minutos ? p.minutos / d.minutos : 0, color: persona(p.nombre) })),
    trio: [
      d.duo && { personas: [...una(d.duo.a), ...una(d.duo.b)], valor: `${d.duo.a} y ${d.duo.b}`, dato: 'Más parecidos' },
      d.distinto && { personas: una(d.distinto.nombre), valor: d.distinto.nombre, dato: 'Va por libre' },
      d.lider && { personas: una(d.lider.nombre), valor: d.lider.nombre, dato: 'Quien más oye' }
    ].filter(Boolean),
    cancion: d.himno
      ? { rotulo: `El himno · ${enEscuchas(d.himno.n)}`, titulo: d.himno.track, color: musica(d.himno.artist) }
      : { rotulo: 'El himno', titulo: 'Ninguno en común' },
    cifras: [
      { valor: String(d.cancionesDistintas), rotulo: d.cancionesDistintas === 1 ? 'canción' : 'canciones' },
      { valor: String(d.artistasDistintos), rotulo: d.artistasDistintos === 1 ? 'artista' : 'artistas' }
    ],
    meses: d.meses,
    reloj: d.horasDelDia
  }, registro)
}
