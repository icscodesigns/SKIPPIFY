<template>
  <!--
    Iconos de las macros (modos, acciones y pasos). Dibujados a mano con el
    mismo trazo que FeatureIcon: líneas algo curvas, remates redondos y algún
    relleno puntual. Heredan `currentColor`.
  -->
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <!-- Manual: un dedo índice que pulsa, con dos marcas de pulsación arriba. -->
    <template v-if="name === 'manual'">
      <path d="M9.4 12.3C9.3 9.6 9.3 7.6 9.4 6.4C9.5 5 11.6 5 11.7 6.4C11.8 8.4 11.8 10.4 11.8 12" />
      <path d="M11.8 11.6C11.9 10.6 14.1 10.6 14.2 11.8C14.4 10.9 16.6 11 16.7 12.2C17.6 11.9 19.2 12.5 19.2 14.2L19 16.6C18.8 19.2 16.8 20.8 14 20.8L12.4 20.8C10.7 20.7 9.6 20 8.7 18.7L5.5 14.3C4.9 13.3 6.1 12.3 7.3 13C8 13.5 8.7 14.2 9.4 15" />
      <path d="M5.8 6.2C6.4 4.9 7.4 4 8.7 3.4" stroke-width="1.8" />
      <path d="M15.2 6.2C14.6 4.9 13.6 4 12.4 3.5" stroke-width="1.8" />
    </template>

    <!-- Lo que suena: ecualizador. -->
    <template v-else-if="name === 'actual'">
      <path d="M4.5 10v4.5" />
      <path d="M9.5 5.5v13" />
      <path d="M14.5 9v6" />
      <path d="M19.5 4v16" />
    </template>

    <!-- Novedades: estallido. -->
    <template v-else-if="name === 'novedades'">
      <path d="M12 2.7v4.3" />
      <path d="M12 17v4.3" />
      <path d="M2.7 12H7" />
      <path d="M17 12h4.3" />
      <path d="M5.5 5.5l2.9 2.9" />
      <path d="M15.6 15.6l2.9 2.9" />
      <path d="M5.5 18.5l2.9-2.9" />
      <path d="M15.6 8.4l2.9-2.9" />
    </template>

    <!-- Playlist: lista de puntos. -->
    <template v-else-if="name === 'playlist'">
      <circle cx="5" cy="6" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="5" cy="18" r="1.5" fill="currentColor" stroke="none" />
      <path d="M10 6h10" />
      <path d="M10 12h7" />
      <path d="M10 18h9" />
    </template>

    <!-- Reciente: reloj con una flecha circular de historial rodeándolo a la izquierda. -->
    <template v-else-if="name === 'reciente'">
      <path d="M4.2 12C4.3 7.4 7.8 3.8 12.2 3.7C16.7 3.6 20.3 7.2 20.3 11.8C20.3 16.4 16.8 20.1 12.2 20.2C9.1 20.3 6.4 18.6 5 16" />
      <path d="M3.2 7.6C3.5 9.1 3.8 10.6 4.2 12C5.6 11.6 7 11.1 8.3 10.5" />
      <path d="M12.2 8C12.2 9.8 12.2 11.2 12.3 12.2C13.4 12.9 14.6 13.6 15.8 14.2" />
    </template>

    <!-- Tras N escuchas: marcas de conteo. -->
    <template v-else-if="name === 'escuchas'">
      <path d="M5 5v14" />
      <path d="M9.3 5v14" />
      <path d="M13.6 5v14" />
      <path d="M17.9 5v14" />
      <path d="M3 15.5 20.5 8.5" />
    </template>

    <!-- Me gusta: corazón que suma. -->
    <template v-else-if="name === 'megusta'">
      <path d="M11.5 19.5C7.3 16.2 3.7 13 3.4 9.4 3.1 6.4 5.2 4.5 7.6 4.5c1.9 0 3.5 1.1 4.4 2.9.9-1.8 2.5-2.9 4.4-2.9 2.3 0 4.3 1.8 4.2 4.6" />
      <path d="M17.5 13v6.5" />
      <path d="M14.25 16.25h6.5" />
    </template>

    <!-- Mi top: corona. -->
    <template v-else-if="name === 'top'">
      <path d="M4.7 17 3 7.5l5 4L12 5l4 6.5 5-4L19.3 17z" />
      <path d="M5 20.5h14" />
    </template>

    <!-- Copiar: dos hojas superpuestas, la de delante completa y la de atrás asomando. -->
    <template v-else-if="name === 'copiar'">
      <path d="M9.4 8.6C9.4 7.6 10.1 7 11 7L18.4 7.1C19.3 7.1 19.9 7.8 19.9 8.7L19.8 18.6C19.8 19.5 19.2 20.1 18.3 20.1L11 20C10.1 20 9.5 19.4 9.5 18.5Z" />
      <path d="M14.6 7C14.6 5.8 14.6 4.9 14.5 4.3C14.4 3.6 13.9 3.2 13.1 3.2L5.6 3.2C4.7 3.2 4.1 3.8 4.1 4.7L4.2 14.2C4.2 15 4.7 15.6 5.5 15.6L9.4 15.6" />
    </template>

    <!-- Mover: cuatro direcciones. -->
    <template v-else-if="name === 'mover'">
      <path d="M12 3v18" />
      <path d="M3 12h18" />
      <path d="M9.5 5.5 12 3l2.5 2.5" />
      <path d="M9.5 18.5 12 21l2.5-2.5" />
      <path d="M5.5 9.5 3 12l2.5 2.5" />
      <path d="M18.5 9.5 21 12l-2.5 2.5" />
    </template>

    <!-- Eliminar: papelera con tapa, asa y dos ranuras. -->
    <template v-else-if="name === 'eliminar'">
      <path d="M3.8 6.6C8.6 6.4 15.4 6.4 20.2 6.6" />
      <path d="M9.2 6.5C9.2 5.2 9.3 4.4 9.5 3.9C10.6 3.6 13.4 3.6 14.5 3.9C14.7 4.4 14.8 5.2 14.8 6.5" />
      <path d="M5.8 6.7C6 10.6 6.4 14.8 6.9 18.4C7 19.5 7.8 20.2 8.9 20.2L15.1 20.2C16.2 20.2 17 19.5 17.1 18.4C17.6 14.8 18 10.6 18.2 6.7" />
      <path d="M10 10.6C10 12.9 10 14.9 10.1 16.6" stroke-width="1.8" />
      <path d="M14 10.6C14 12.9 14 14.9 13.9 16.6" stroke-width="1.8" />
    </template>

    <!-- Vaciar: escoba que barre; mango en diagonal, cerdas abiertas y un par de motas. -->
    <template v-else-if="name === 'vaciar'">
      <path d="M20 3.6C17.6 6.2 15.4 8.6 13.4 10.8" />
      <path d="M13.4 10.8C14.4 11.2 15.4 11.9 16 12.8C17.4 14.2 18.5 15.7 19.2 17.4C16.6 19.4 12.7 20.2 8.8 19.9C6.4 19.8 4.4 19.4 3.4 18.6C4.5 17 6.6 14.4 9.2 12.2C10.6 11.3 12 11 13.4 10.8Z" />
      <path d="M8.6 15.4C9.2 16.6 9.5 17.7 9.6 19.5" stroke-width="1.8" />
      <path d="M12.4 14.8C12.8 16 12.9 17.2 12.8 19.2" stroke-width="1.8" />
      <circle cx="4.6" cy="9" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="7.6" cy="5.4" r="1" fill="currentColor" stroke="none" />
    </template>

    <!-- Cola: fila de cartas. -->
    <template v-else-if="name === 'cola'">
      <rect x="3" y="6.5" width="9.5" height="11" rx="2.5" />
      <path d="M16.3 7.5v9" />
      <path d="M20.3 9v6" />
    </template>

    <!-- Playlist nueva: lista con destello. -->
    <template v-else-if="name === 'nueva'">
      <path d="M4 6h9" />
      <path d="M4 12h6" />
      <path d="M4 18h9" />
      <path d="M17.3 6.5l1.4 4.1 4.1 1.4-4.1 1.4-1.4 4.1-1.4-4.1-4.1-1.4 4.1-1.4z" fill="currentColor" stroke-width="1" />
    </template>

    <!-- Más: añadir. -->
    <template v-else-if="name === 'mas'">
      <path d="M12 5.2C12.1 9.7 12.1 14.3 12 18.8" />
      <path d="M5.2 12C9.7 11.9 14.3 11.9 18.8 12" />
    </template>

    <!-- Menos: restar. -->
    <path v-else-if="name === 'menos'" d="M5.2 12C9.7 11.9 14.3 11.9 18.8 12" />

    <!-- Filtro: embudo. -->
    <template v-else-if="name === 'filtro'">
      <path d="M4 5.4C9.4 5.1 14.6 5.1 20 5.4C18.2 8 16.2 10.3 14.2 12.4L14.1 17.2C12.8 18.2 11.4 19 9.9 19.8C9.8 17.3 9.8 14.8 9.8 12.4C7.7 10.3 5.8 8 4 5.4Z" />
    </template>

    <!-- Atrás: flecha hacia la izquierda. -->
    <template v-else-if="name === 'atras'">
      <path d="M20 12C15.4 11.9 10 11.9 4.6 12" />
      <path d="M10.6 5.8C8.6 7.9 6.6 9.9 4.4 12C6.6 14.1 8.6 16.1 10.6 18.2" />
    </template>

    <!-- Siguiente: flecha hacia la derecha. -->
    <template v-else-if="name === 'siguiente'">
      <path d="M4 12C8.6 11.9 14 11.9 19.4 12" />
      <path d="M13.4 5.8C15.4 7.9 17.4 9.9 19.6 12C17.4 14.1 15.4 16.1 13.4 18.2" />
    </template>

    <!-- Reiniciar: flecha circular antihoraria que arranca de cero. -->
    <template v-else-if="name === 'reiniciar'">
      <path d="M5.2 8.6C6.7 5.6 9.2 3.9 12.4 3.8C17 3.7 20.4 7.3 20.4 11.9C20.4 16.6 16.9 20.2 12.3 20.2C8.4 20.2 5.4 17.8 4.1 14.2" />
      <path d="M2.9 4.4C3.3 6.1 3.8 7.6 4.5 9C6.1 9.1 7.7 8.9 9.2 8.3" />
    </template>

    <!-- Guardar: marca de verificación. -->
    <template v-else-if="name === 'guardar'">
      <path d="M4.2 12.8C6.1 14.5 7.9 16.3 9.6 18.4C12.7 13.2 16.2 8.7 20 5.6" />
    </template>

    <!-- Actualizar: dos flechas circulares que se persiguen. -->
    <template v-else-if="name === 'actualizar'">
      <path d="M19.6 10.6C18.7 7 15.7 4.6 12.2 4.6C9.3 4.6 6.8 6.1 5.5 8.5" />
      <path d="M20.4 4C20 6.2 19.8 8.4 19.6 10.6C17.4 10.6 15.2 10.4 13.2 10" />
      <path d="M4.4 13.4C5.3 17 8.3 19.4 11.8 19.4C14.7 19.4 17.2 17.9 18.5 15.5" />
      <path d="M3.6 20C4 17.8 4.2 15.6 4.4 13.4C6.6 13.4 8.8 13.6 10.8 14" />
    </template>

    <!-- Deshacer: flecha que vuelve sobre sus pasos. -->
    <template v-else-if="name === 'deshacer'">
      <path d="M8.4 4.6C6.8 6.2 5.3 7.7 3.8 9.4C5.3 11 6.8 12.6 8.4 14.2" />
      <path d="M4.2 9.4C8 9.2 11.4 9.2 14.2 9.3C17.6 9.4 20 11.6 20 14.6C20 17.6 17.6 19.6 14.4 19.6L10.6 19.6" />
    </template>

    <!-- Desconectar: puerta abierta con una flecha de salida hacia la derecha. -->
    <template v-else-if="name === 'desconectar'">
      <path d="M10.4 4.2L6 4.2C4.9 4.2 4.2 4.9 4.2 6L4.3 18C4.3 19.1 5 19.8 6.1 19.8L10.4 19.8" />
      <path d="M9.6 12C12.6 11.9 16 11.9 19.8 12" />
      <path d="M16.2 8C17.6 9.3 18.8 10.6 20.4 12C18.8 13.4 17.6 14.7 16.2 16" />
    </template>
  </svg>
</template>

<script setup>
defineProps({
  /**
   * 'manual' | 'actual' | 'novedades' | 'playlist' | 'reciente' | 'megusta' |
   * 'top' | 'escuchas' | 'copiar' | 'mover' | 'eliminar' | 'vaciar' | 'cola' | 'nueva' |
   * 'atras' | 'siguiente' | 'reiniciar' | 'guardar' | 'actualizar' |
   * 'deshacer' | 'desconectar'
   */
  name: { type: String, required: true }
})
</script>
