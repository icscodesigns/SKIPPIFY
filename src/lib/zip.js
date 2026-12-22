/**
 * Lector mínimo de ZIP sobre un Blob, sin dependencias: lee el directorio
 * central y descomprime sólo las entradas que se piden, de una en una, para no
 * tener el archivo entero en memoria. Métodos 0 (sin comprimir) y 8 (deflate).
 */

const EOCD = 0x06054b50
const CENTRAL = 0x02014b50
const LOCAL = 0x04034b50
/** Tope por entrada descomprimida: frena una «bomba» de compresión. */
const MAX_ENTRADA = 96 * 1024 * 1024
const MAX_ENTRADAS = 5000

async function vista (blob, desde, hasta) {
  return new DataView(await blob.slice(desde, hasta).arrayBuffer())
}

export async function esZip (blob) {
  if (blob.size < 22) return false
  return (await vista(blob, 0, 4)).getUint32(0, true) === LOCAL
}

/** [{ nombre, metodo, comprimido, tamano, inicio }] */
export async function leerIndiceZip (blob) {
  const cola = Math.max(0, blob.size - 65557)
  const v = await vista(blob, cola, blob.size)
  let p = v.byteLength - 22
  while (p >= 0 && v.getUint32(p, true) !== EOCD) p -= 1
  if (p < 0) throw new Error('El archivo no es un ZIP válido o está incompleto.')
  const n = v.getUint16(p + 10, true)
  const tam = v.getUint32(p + 12, true)
  const inicio = v.getUint32(p + 16, true)
  if (n > MAX_ENTRADAS || inicio + tam > blob.size) throw new Error('El archivo no es un ZIP válido o está incompleto.')

  const c = await vista(blob, inicio, inicio + tam)
  const texto = new TextDecoder()
  const out = []
  let q = 0
  for (let i = 0; i < n; i += 1) {
    if (q + 46 > c.byteLength || c.getUint32(q, true) !== CENTRAL) throw new Error('El índice del ZIP está dañado.')
    const largo = c.getUint16(q + 28, true)
    const salto = 46 + largo + c.getUint16(q + 30, true) + c.getUint16(q + 32, true)
    if (q + 46 + largo > c.byteLength) throw new Error('El índice del ZIP está dañado.')
    out.push({
      nombre: texto.decode(new Uint8Array(c.buffer, c.byteOffset + q + 46, largo)),
      cifrado: (c.getUint16(q + 8, true) & 1) === 1,
      metodo: c.getUint16(q + 10, true),
      comprimido: c.getUint32(q + 20, true),
      tamano: c.getUint32(q + 24, true),
      inicio: c.getUint32(q + 42, true)
    })
    q += salto
  }
  return out
}

/** Texto UTF-8 de una entrada. */
export async function leerEntradaZip (blob, e) {
  if (e.cifrado) throw new Error('El ZIP está protegido con contraseña.')
  if (e.tamano > MAX_ENTRADA) throw new Error(`«${e.nombre}» es demasiado grande.`)
  const cab = await vista(blob, e.inicio, e.inicio + 30)
  if (cab.byteLength < 30 || cab.getUint32(0, true) !== LOCAL) throw new Error('El ZIP está dañado.')
  const desde = e.inicio + 30 + cab.getUint16(26, true) + cab.getUint16(28, true)
  const datos = blob.slice(desde, desde + e.comprimido)
  if (datos.size !== e.comprimido) throw new Error('El ZIP está incompleto.')
  if (e.metodo === 0) return datos.text()
  if (e.metodo !== 8) throw new Error('El ZIP usa una compresión que no se puede leer.')

  const lector = datos.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const dec = new TextDecoder()
  const partes = []
  let total = 0
  for (;;) {
    const { done, value } = await lector.read()
    if (done) break
    total += value.length
    if (total > MAX_ENTRADA) {
      await lector.cancel().catch(() => {})
      throw new Error(`«${e.nombre}» es demasiado grande.`)
    }
    partes.push(dec.decode(value, { stream: true }))
  }
  partes.push(dec.decode())
  return partes.join('')
}
