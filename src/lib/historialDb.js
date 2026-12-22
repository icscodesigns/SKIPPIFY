/**
 * Almacén del historial importado de Spotify. Va en IndexedDB porque no cabe en
 * localStorage (unos 5 MB para toda la app). No sale del móvil: ni a los grupos
 * ni al respaldo.
 */
const DB = 'skippify-historial'
const TABLA = 'datos'
const CLAVE = 'spotify'

function abrir () {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => { r.result.createObjectStore(TABLA) }
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
    r.onblocked = () => reject(new Error('El almacén del historial está ocupado.'))
  })
}

async function operar (modo, fn) {
  const db = await abrir()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(TABLA, modo)
      const r = fn(tx.objectStore(TABLA))
      tx.oncomplete = () => resolve(r.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error || new Error('No hay espacio en el móvil para el historial.'))
    })
  } finally {
    db.close()
  }
}

export const leerImportado = () => operar('readonly', t => t.get(CLAVE))
export const guardarImportado = datos => operar('readwrite', t => t.put(datos, CLAVE))
export const borrarImportado = () => operar('readwrite', t => t.delete(CLAVE))
