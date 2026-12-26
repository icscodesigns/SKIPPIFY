/**
 * Límite de almacenamiento por persona en cada grupo.
 *
 * Cada móvil guarda el registro completo del grupo, así que sin un tope un solo
 * miembro (con una app modificada) podría llenar el almacenamiento de todos. Aquí
 * cada móvil lleva la cuenta de lo que ocupa cada persona y descarta lo que pase
 * del límite, sin tocar el núcleo del kit: se envuelven `receive` (lo que llega)
 * y `writeEvent` (lo que se escribe aquí) de cada grupo abierto.
 */

/** 50 MB por persona y grupo, medidos sobre el JSON de sus eventos. */
export const CUOTA_BYTES = 50 * 1024 * 1024
/**
 * Lo propio se frena antes: quedarse corto deja sitio para retirar registros y
 * salir, y evita que otro móvil descarte algo a mitad de la numeración.
 */
export const CUOTA_PROPIA_BYTES = CUOTA_BYTES - 1024 * 1024
/** Margen aparte para las altas, bajas y llaves del grupo de quien está en el límite. */
const MARGEN_CONTROL = 1024 * 1024
/** Lo firmado por dispositivos que (aún) no son de nadie comparte un único cupo. */
const DESCONOCIDO = ''

export const MENSAJE_LLENO = 'Has llegado al límite de 50 MB en este grupo: lo nuevo ya no se comparte en él.'

const codificador = new TextEncoder()
export const pesoDe = evento => codificador.encode(JSON.stringify(evento)).length
const esDato = e => /^(rec|list)\./.test(String(e?.type))

/** Lleva la cuenta de lo que ocupa cada dispositivo. */
export class Cuota {
  constructor (group, limite = CUOTA_BYTES) {
    this.group = group
    this.limite = limite
    this.porDispositivo = new Map() // device → { bytes, seqs: Map(seq → bytes) }
  }

  anotar (evento, peso = pesoDe(evento)) {
    let d = this.porDispositivo.get(evento.author)
    if (!d) this.porDispositivo.set(evento.author, (d = { bytes: 0, seqs: new Map() }))
    d.bytes += peso - (d.seqs.get(evento.seq) || 0)
    d.seqs.set(evento.seq, peso)
  }

  personaDe (device) {
    try { return this.group.membershipView().personOf(device) || DESCONOCIDO } catch { return DESCONOCIDO }
  }

  /** Bytes por persona ('' = dispositivos que no son de ningún miembro). */
  uso () {
    const out = new Map()
    for (const [device, d] of this.porDispositivo) {
      const persona = this.personaDe(device)
      out.set(persona, (out.get(persona) || 0) + d.bytes)
    }
    return out
  }

  /** De una tanda recibida, lo que cabe. */
  admitir (eventos) {
    const uso = this.uso()
    const vistos = new Map() // lo admitido en esta misma tanda
    return eventos.filter((e) => {
      if (!e || typeof e.author !== 'string') return false
      const peso = pesoDe(e)
      const clave = `${e.author}:${e.seq}`
      const previo = vistos.get(clave) ?? this.porDispositivo.get(e.author)?.seqs.get(e.seq) ?? 0
      // Una versión nueva de algo ya guardado que no engorda entra siempre (borrados).
      const crece = Math.max(0, peso - previo)
      const persona = this.personaDe(e.author)
      const total = (uso.get(persona) || 0) + crece
      if (crece && total > this.limite + (esDato(e) ? 0 : MARGEN_CONTROL)) return false
      uso.set(persona, total)
      vistos.set(clave, Math.max(peso, previo))
      return true
    })
  }
}

/**
 * Pone el límite a un grupo recién abierto. Devuelve la cuenta, con `lleno()` para
 * saber si este móvil ya no puede publicar más en él.
 */
export async function limitarGrupo ({ group, storage }, { limite = CUOTA_BYTES, limitePropio = CUOTA_PROPIA_BYTES } = {}) {
  const cuota = new Cuota(group, limite)
  for (const e of await storage.getEvents({})) cuota.anotar(e)

  const recibir = group.receive.bind(group)
  group.receive = async (eventos) => {
    const caben = cuota.admitir(eventos)
    if (!caben.length) return
    await recibir(caben)
    // Se anota lo que de verdad quedó guardado: el kit descarta firmas falsas y repetidos.
    for (const e of caben) {
      const [guardado] = await storage.getEvents({ author: e.author, fromSeq: e.seq, toSeq: e.seq })
      if (guardado?.seq === e.seq) cuota.anotar(guardado)
    }
  }

  const propio = () => cuota.uso().get(group.me.person) || 0
  const escribir = group.writeEvent.bind(group)
  group.writeEvent = async (tipo, cuerpo, coll) => {
    if (tipo === 'rec.add' && propio() + pesoDe(cuerpo) > limitePropio) throw new Error(MENSAJE_LLENO)
    const evento = await escribir(tipo, cuerpo, coll)
    cuota.anotar(evento)
    return evento
  }
  const escribirVarios = group.writeEvents.bind(group)
  group.writeEvents = async (tanda) => {
    const eventos = await escribirVarios(tanda)
    eventos.forEach(e => cuota.anotar(e))
    return eventos
  }

  cuota.propio = propio
  cuota.lleno = () => propio() > limitePropio - 64 * 1024
  return cuota
}
