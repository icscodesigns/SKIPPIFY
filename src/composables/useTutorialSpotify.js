/**
 * Tutorial que acompaña a vincular la cuenta de Spotify, paso a paso.
 *
 * Los pasos se hacen fuera de la app (en la web de Spotify), y Android puede
 * cerrarla mientras tanto: el paso, lo ya copiado y si estaba abierto se guardan,
 * para que al volver esté justo donde se dejó.
 */
import { reactive } from 'vue'

const CLAVE = 'skippify-tutorial-spotify'
/** Pasado este tiempo ya no se reabre solo: se sigue desde el panel de la cuenta. */
const REABRIR_MS = 60 * 60 * 1000

export const PASOS_VINCULAR = ['requisitos', 'entrar', 'crear', 'formulario', 'copiar', 'pegar', 'conectar', 'listo']

const vacio = () => ({ abierto: false, paso: 0, hechos: {}, intentado: false, clientId: '' })
const state = reactive(vacio())

function guardar () {
  try { localStorage.setItem(CLAVE, JSON.stringify({ ...state, at: Date.now() })) } catch { /* se perdería el paso */ }
}

function cargar () {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) || 'null')
    if (!v || typeof v !== 'object') return
    state.paso = Math.max(0, Math.min(PASOS_VINCULAR.length - 2, Math.trunc(Number(v.paso)) || 0))
    state.hechos = v.hechos && typeof v.hechos === 'object' ? v.hechos : {}
    state.intentado = !!v.intentado
    state.clientId = typeof v.clientId === 'string' ? v.clientId.slice(0, 100) : ''
    state.abierto = !!v.abierto && Date.now() - Number(v.at) < REABRIR_MS
  } catch { /* empieza de cero */ }
}
cargar()

function irA (paso) {
  const i = typeof paso === 'string' ? PASOS_VINCULAR.indexOf(paso) : paso
  state.paso = Math.max(0, Math.min(PASOS_VINCULAR.length - 1, i))
  guardar()
}

function abrir (paso) {
  if (paso !== undefined) irA(paso)
  state.abierto = true
  guardar()
}

function cerrar () {
  state.abierto = false
  guardar()
}

/** Anota algo hecho («copiado el nombre») para enseñarlo marcado al volver. */
function marcar (que, valor = true) {
  state.hechos = { ...state.hechos, [que]: valor }
  guardar()
}

function anotar (cambios) {
  Object.assign(state, cambios)
  guardar()
}

/** Cuenta vinculada: si el tutorial estaba abierto, enseña la comprobación final. */
function alVincular () {
  if (state.abierto) irA('listo')
}

/** Fin: se olvida todo, y la próxima vez empieza por el principio. */
function terminar () {
  Object.assign(state, vacio())
  try { localStorage.removeItem(CLAVE) } catch { /* nada */ }
}

export function useTutorialSpotify () {
  return { state, abrir, cerrar, irA, marcar, anotar, alVincular, terminar, siguiente: () => irA(state.paso + 1), anterior: () => irA(state.paso - 1) }
}
