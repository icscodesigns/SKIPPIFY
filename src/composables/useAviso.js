/**
 * Aviso breve en la parte baja de la pantalla: el resultado de una acción de un
 * toque («Añadida a la cola») o por qué no se ha podido hacer.
 */
import { ref } from 'vue'

const aviso = ref(null)
let temporizador = null

function avisar (texto, { error = false, enlace = null } = {}) {
  clearTimeout(temporizador)
  aviso.value = { texto, error, enlace }
  temporizador = setTimeout(() => { aviso.value = null }, error || enlace ? 7000 : 3500)
}

function cerrar () {
  clearTimeout(temporizador)
  aviso.value = null
}

export function useAviso () {
  return { aviso, avisar, cerrar }
}
