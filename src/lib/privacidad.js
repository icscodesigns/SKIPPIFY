import { abrirEnlace } from '@/lib/enlaces'

/**
 * Política de privacidad: vive en el repo (PRIVACIDAD.md) para que tenga una
 * URL pública y estable, que es la que se indica también en Google Play.
 */
export const URL_POLITICA_PRIVACIDAD = 'https://github.com/icscodesigns/SKIPPIFY/blob/main/PRIVACIDAD.md'

/** Abre la política en el navegador del sistema (o en otra pestaña en web). */
export const abrirPoliticaPrivacidad = () => abrirEnlace(URL_POLITICA_PRIVACIDAD)
