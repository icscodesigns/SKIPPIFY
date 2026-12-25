/**
 * Borrado de verdad de lo que un miembro retira de un grupo.
 *
 * En el kit, retirar un registro (`rec.remove`) sólo lo marca: el alta original,
 * con su contenido, se queda en todos los móviles y la recibe quien entra más
 * tarde. Aquí el autor la SUSTITUYE por la misma alta sin contenido.
 *
 * Cómo, sin tocar el núcleo ni el protocolo: si aparecen dos eventos firmados por
 * el mismo dispositivo con el mismo número de orden, todos los móviles se quedan
 * con el de menor huella (regla de equivocación del kit, `oplog.ts`). El autor
 * firma una copia vacía (`data: null`) y va cambiando un contador hasta que su
 * huella queda por debajo de la original: unos pocos intentos en lo normal. El
 * evento conserva orden, fecha y tipo, así que ni la numeración ni los permisos
 * cambian, y las versiones anteriores de la app también lo aceptan.
 *
 * Lo que NO puede hacer:
 *   · borrar por otro: hace falta la firma del autor. Lo de quien fue expulsado
 *     sin conexión sigue guardado, oculto;
 *   · borrar lo que un móvil modificado ya copió, ni las notas cifradas que los
 *     relays conservan hasta que caducan (60 días).
 */

const ALTA = 'rec.add'
const BAJA = 'rec.remove'
/** Intentos por registro. Falla 1 de cada 20.000: se reintenta en otra pasada. */
const MAX_INTENTOS = 20_000
/** Cada cuántos intentos se devuelve el hilo a la interfaz. */
const RESPIRO = 200

/**
 * Altas propias ya retiradas (por el autor o por un administrador) que aún
 * conservan su contenido.
 * @param {any[]} eventos  registro completo del grupo
 * @param {string} device  este dispositivo (sólo él puede firmar por sí mismo)
 * @param {{ validAt: Function, personOf: Function, isAdmin: Function }} vista
 */
export function pendientesDeBorrar (eventos, device, vista) {
  const yo = vista.personOf(device)
  if (!yo) return []
  const retirados = new Set()
  for (const e of eventos) {
    if (e?.type !== BAJA || !vista.validAt(e)) continue
    const persona = vista.personOf(e.author)
    if (persona === yo || vista.isAdmin(persona)) retirados.add(`${e.coll}\u0000${e.body?.id}`)
  }
  if (!retirados.size) return []
  return eventos.filter(e => e.type === ALTA && e.author === device && e.body?.data != null &&
    retirados.has(`${e.coll}\u0000${e.body.id}`))
}

/** La misma alta sin contenido, firmada y con una huella menor que la original; null si no sale. */
export async function vaciar (kit, evento, llaves) {
  const { sig, ...base } = evento
  const meta = kit.eventHash(evento)
  for (let n = 0; n < MAX_INTENTOS; n += 1) {
    const vacio = kit.signEvent({ ...base, body: { id: evento.body.id, data: null, n } }, llaves)
    if (kit.eventHash(vacio) < meta) return vacio
    if (n % RESPIRO === RESPIRO - 1) await new Promise(resolve => setTimeout(resolve, 0))
  }
  return null
}

/**
 * Vacía las altas propias ya retiradas: las sustituye en este móvil y deja las
 * copias vacías en la bandeja de salida para que los demás hagan lo mismo.
 * Devuelve cuántas ha vaciado.
 */
export async function borrarRetirados ({ kit, storage, group }, { eventos = null, tope = Infinity } = {}) {
  if (group.status !== 'ready' || !group.canSeal() || group.removedInOwnView()) return 0
  const todos = eventos || await storage.getEvents({})
  const pendientes = pendientesDeBorrar(todos, group.me.device, group.membershipView()).slice(0, tope)
  const vacios = []
  for (const e of pendientes) {
    const v = await vaciar(kit, e, group.deviceKeys())
    if (v) vacios.push(v)
  }
  if (!vacios.length || !group.canSeal()) return 0
  const epoca = group.currentEpoch()
  const notas = kit.sealNotes(group.id, epoca, group.keyring()[epoca], { kind: 'events', events: vacios }, group.groupTime())
  // Primero la salida: si la app muere aquí, el contenido sigue en local y se repite.
  for (const nota of notas) await storage.outbox.add(nota)
  await group.receive(vacios)
  return vacios.length
}

/** Una instantánea sin el contenido de lo retirado (el kit lo conserva en sus registros). */
export function sinRetirados (instantanea) {
  const estado = instantanea?.state
  if (!Array.isArray(estado?.records)) return instantanea
  return {
    ...instantanea,
    state: {
      ...estado,
      records: estado.records.map(([coll, filas]) => [coll, filas.map(([id, r]) => [id, r?.removed && r.data != null ? { ...r, data: null } : r])])
    }
  }
}

/**
 * Quita de la instantánea con la que este móvil entró al grupo el contenido de lo
 * que se haya retirado después: el kit no la vuelve a escribir.
 */
export async function limpiarBase (storage, group) {
  const base = await storage.meta.get('baseSnapshot')
  if (!Array.isArray(base?.state?.records)) return
  const retirados = new Set()
  for (const [coll, filas] of group.debugState().records) {
    for (const [id, r] of filas) if (r.removed) retirados.add(`${coll}\u0000${id}`)
  }
  let sobra = false
  const records = base.state.records.map(([coll, filas]) => [coll, filas.map(([id, r]) => {
    if (r?.data == null || !retirados.has(`${coll}\u0000${id}`)) return [id, r]
    sobra = true
    return [id, { ...r, data: null }]
  })])
  if (sobra) await storage.meta.set('baseSnapshot', { ...base, state: { ...base.state, records } })
}
