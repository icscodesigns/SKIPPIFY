<template>
  <!--
    Iconos de las funciones. Dibujados a mano con
    el mismo trazo que la «S» de BrandMark y el UpdateIcon: líneas algo curvas
    y remates redondos, para que no parezcan de otro juego de iconos. Heredan
    `currentColor`.
  -->
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <!-- Saltar repetidas: avance doble. -->
    <template v-if="name === 'salto'">
      <path d="M3.5 6.5v11l7.5-5.5z" />
      <path d="M12 6.5v11l7.5-5.5z" />
      <path d="M21.5 6.5v11" />
    </template>

    <!-- Silenciamiento de anuncios: altavoz con un aspa. -->
    <template v-else-if="name === 'silencio'">
      <path d="M4.3 9.7C4.1 11.2 4.1 12.8 4.3 14.3L7.5 14.4C8.9 15.7 10.3 16.9 11.7 18.1C12 14 12 10 11.7 5.9C10.3 7.1 8.9 8.4 7.5 9.6Z" />
      <path d="M15.3 9C16.9 10.8 18.5 12.7 20.1 14.8" />
      <path d="M20 8.9C18.5 10.9 16.9 12.8 15.4 14.9" />
    </template>

    <!-- Temporizador: luna creciente con una estrella. -->
    <template v-else-if="name === 'luna'">
      <path d="M18.4 14.6C17.4 15.1 16.3 15.3 15.1 15.2C11.3 14.9 8.6 11.7 8.9 8C9 6.8 9.4 5.7 10.1 4.8C6.8 5.6 4.4 8.8 4.6 12.4C4.9 16.4 8.3 19.5 12.3 19.3C15 19.1 17.3 17.3 18.4 14.6Z" />
      <path d="M17.2 3.6C17.5 5.1 18 5.7 19.5 6C18 6.3 17.5 6.9 17.2 8.4C16.9 6.9 16.4 6.3 14.9 6C16.4 5.7 16.9 5.1 17.2 3.6Z" fill="currentColor" stroke-width="1.4" />
    </template>
    <!-- Botón de los auriculares: diadema con un punto de pulsación. -->
    <template v-else-if="name === 'auriculares'">
      <path d="M4.6 15.2C4.3 9.4 7.6 5.3 12 5.2C16.4 5.1 19.8 9.2 19.4 15.2" />
      <path d="M4.5 14.1C5.6 13.9 6.7 14 7.6 14.2C7.8 15.9 7.8 17.6 7.6 19.2C6.6 19.4 5.6 19.4 4.7 19.2C4.5 17.5 4.4 15.8 4.5 14.1Z" />
      <path d="M19.5 14.1C18.4 13.9 17.3 14 16.4 14.2C16.2 15.9 16.2 17.6 16.4 19.2C17.4 19.4 18.4 19.4 19.3 19.2C19.5 17.5 19.6 15.8 19.5 14.1Z" />
      <circle cx="12" cy="13.6" r="1.6" fill="currentColor" stroke="none" />
    </template>

    <!-- Callar anuncios: altavoz tachado. -->
    <template v-else-if="name === 'anuncios'">
      <path d="M8 9.3 4 9.5v5h3.5l4.5 4v-4.7" />
      <path d="M12 9.5v-4L10.5 6.8" />
      <path d="M16 9.5a4.5 4.5 0 0 1 .3 4.3" />
      <path d="M4 3.5l16.5 17" />
    </template>
  </svg>
</template>

<script setup>
defineProps({
  /** 'salto' | 'anuncios' | 'silencio' | 'luna' | 'auriculares' */
  name: { type: String, required: true }
})
</script>
