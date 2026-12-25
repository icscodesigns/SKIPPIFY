<template>
  <!--
    Iconos de Funciones y Configuración. Dibujados a mano con el mismo trazo que
    MacroIcon y FeatureIcon (2,2 px, remates redondos, algún relleno puntual) y
    sustituyen a los emoji que había en esas pantallas. Heredan `currentColor`.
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
    <!-- Descubrimiento: brújula con la aguja en rombo. -->
    <template v-if="name === 'brujula'">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M15.7 8.3 13.5 13.5 8.3 15.7 10.5 10.5Z" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </template>

    <!-- Casual: auriculares. -->
    <template v-else-if="name === 'casual'">
      <path d="M4.5 14.6C4.1 8.9 7.4 4.6 12 4.5C16.6 4.4 19.9 8.7 19.5 14.6" />
      <path d="M4.4 13.7C5.5 13.5 6.6 13.6 7.5 13.9C7.7 15.7 7.7 17.5 7.5 19.2C6.5 19.4 5.5 19.4 4.6 19.2C4.4 17.4 4.3 15.5 4.4 13.7Z" />
      <path d="M19.6 13.7C18.5 13.5 17.4 13.6 16.5 13.9C16.3 15.7 16.3 17.5 16.5 19.2C17.5 19.4 18.5 19.4 19.4 19.2C19.6 17.4 19.7 15.5 19.6 13.7Z" />
    </template>

    <!-- Configuración: tuerca. -->
    <template v-else-if="name === 'ajustes'">
      <path d="M12 2.9l7.9 4.55v9.1L12 21.1l-7.9-4.55v-9.1z" />
      <circle cx="12" cy="12" r="3.2" />
    </template>

    <!-- Calibrar: regla. -->
    <template v-else-if="name === 'calibrar'">
      <path d="M3.5 15.5l12-12 5 5-12 12z" />
      <path d="M7.2 11.8l2 2" />
      <path d="M10.2 8.8l2.6 2.6" />
      <path d="M13.2 5.8l2 2" />
    </template>

    <!-- Palabra clave: almohadilla. -->
    <template v-else-if="name === 'etiqueta'">
      <path d="M9.7 4 7.7 20" />
      <path d="M16.5 4l-2 16" />
      <path d="M4.5 9h16" />
      <path d="M3.5 15h16" />
    </template>

    <!-- Pausa. -->
    <template v-else-if="name === 'pausa'">
      <path d="M9 6.2C9.1 10.1 9.1 13.9 9 17.8" />
      <path d="M15 6.2C15.1 10.1 15.1 13.9 15 17.8" />
    </template>

    <!-- Aviso / acceso a notificaciones: campana. -->
    <template v-else-if="name === 'campana'">
      <path d="M6.4 16.6C6.6 14.4 6.6 12.6 6.7 11C6.9 8.2 9 6 12 6C15 6 17.1 8.2 17.3 11C17.4 12.6 17.4 14.4 17.6 16.6L19 18.2L5 18.2Z" />
      <path d="M10 20.4C10.9 21.1 13.1 21.1 14 20.4" />
      <path d="M12 3.4V6" />
    </template>

    <!-- Mostrar avisos: mensaje escrito. -->
    <template v-else-if="name === 'globo'">
      <path d="M4 4.5h16V16H10l-4 3.5V16H4z" />
      <path d="M8 8.5h8" />
      <path d="M8 12h5" />
    </template>

    <!-- Batería: pila de pie. -->
    <template v-else-if="name === 'bateria'">
      <rect x="7" y="5.5" width="10" height="15.5" rx="2.5" />
      <path d="M10.3 2.8h3.4" />
      <path d="M10.5 17h3" />
      <path d="M10.5 13.3h3" />
    </template>

    <!-- Permisos: escudo con una marca. -->
    <template v-else-if="name === 'escudo'">
      <path d="M12 3.6 19 6.2C19.2 9 19.2 11.2 18.7 13.2C18 16.2 15.6 19 12 20.6C8.4 19 6 16.2 5.3 13.2C4.8 11.2 4.8 9 5 6.2Z" />
      <path d="M8.9 12.2 11 14.3 15.2 9.8" />
    </template>

    <!-- Copia de seguridad: bandeja con una flecha que baja. -->
    <template v-else-if="name === 'copia'">
      <path d="M4.2 14.4C8.1 14.2 11.9 14.2 15.8 14.4" />
      <path d="M4.2 14.4C4.1 16 4.1 17.4 4.2 19C9.4 19.2 14.6 19.2 19.8 19C19.9 17.4 19.9 16 19.8 14.4" />
      <path d="M16.2 14.4H19.8" />
      <circle cx="7.4" cy="16.8" r="1" fill="currentColor" stroke="none" />
      <path d="M12 4V11.6" />
      <path d="M8.8 8.6 12 11.8 15.2 8.6" />
    </template>

    <!-- Registro: tique. -->
    <template v-else-if="name === 'registro'">
      <path d="M5.5 3.5v17l2.2-1.7 2.1 1.7 2.2-1.7 2.2 1.7 2.1-1.7 2.2 1.7v-17z" />
      <path d="M9 8h6" />
      <path d="M9 12h6" />
    </template>

    <!-- Umbral: escalera. -->
    <template v-else-if="name === 'umbral'">
      <path d="M3.5 19.5H8v-5h4.5v-5H17v-5h3.5" />
    </template>

    <!-- Ayuda: interrogación. -->
    <template v-else-if="name === 'ayuda'">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M9.6 9.6C9.7 8.3 10.8 7.6 12 7.6C13.3 7.6 14.4 8.4 14.4 9.7C14.4 11.5 12.1 11.6 12.1 13.4" />
      <circle cx="12.1" cy="16.4" r="1" fill="currentColor" stroke="none" />
    </template>

    <!-- Recorrido: pisadas. -->
    <template v-else-if="name === 'tour'">
      <path d="M7.2 3.5c2 0 2.9 2 2.6 4.5l-.5 3H5.7l-.5-3c-.3-2.5.3-4.5 2-4.5z" />
      <path d="M6 14h3v.5a1.5 1.5 0 0 1-3 0z" />
      <path d="M16.8 7.5c-2 0-2.9 2-2.6 4.5l.5 3h3.6l.5-3c.3-2.5-.3-4.5-2-4.5z" />
      <path d="M15 18h3v.5a1.5 1.5 0 0 1-3 0z" />
    </template>

    <!-- Versión: letra uve. -->
    <template v-else-if="name === 'version'">
      <circle cx="12" cy="12" r="8.8" />
      <path d="M8.3 9.3 12 15.7l3.7-6.4" />
    </template>

    <!-- Antena: señal inalámbrica. -->
    <template v-else-if="name === 'antena'">
      <path d="M3 9.7a12.7 12.7 0 0 1 18 0" />
      <path d="M6.2 13.2a8.2 8.2 0 0 1 11.6 0" />
      <path d="M9.3 16.5a3.8 3.8 0 0 1 5.4 0" />
      <circle cx="12" cy="19.7" r="1.3" fill="currentColor" stroke="none" />
    </template>

    <!-- Cuenta: persona. -->
    <template v-else-if="name === 'cuenta'">
      <circle cx="12" cy="8.4" r="3.4" />
      <path d="M5.2 19.6C5.4 15.8 8.2 14 12 14C15.8 14 18.6 15.8 18.8 19.6" />
    </template>

    <!-- Vincular Spotify: imán. -->
    <template v-else-if="name === 'desconexion'">
      <path d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0z" />
      <path d="M5 8h4" />
      <path d="M15 8h4" />
    </template>

    <!-- Vista previa: ojo. -->
    <template v-else-if="name === 'ojo'">
      <path d="M3.4 12C5.2 8.4 8.4 6.4 12 6.4C15.6 6.4 18.8 8.4 20.6 12C18.8 15.6 15.6 17.6 12 17.6C8.4 17.6 5.2 15.6 3.4 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </template>

    <!-- Ejecutar: triángulo de reproducir. -->
    <template v-else-if="name === 'play'">
      <path d="M8 5.6C8 5.1 8.5 4.8 9 5.1L18.4 11.1C18.8 11.4 18.8 12 18.4 12.3L9 18.5C8.5 18.8 8 18.5 8 18Z" fill="currentColor" />
    </template>

    <!-- Canción nueva: nota con destello. -->
    <template v-else-if="name === 'nota'">
      <circle cx="7" cy="17.5" r="2.7" fill="currentColor" stroke="none" />
      <path d="M9.7 17.5V6l5 1.5" />
      <path d="M18 10l1 2.6 2.7 1-2.7 1L18 17.2l-1-2.6-2.7-1 2.7-1z" fill="currentColor" stroke-width="1" />
    </template>

    <!-- Umbral «tiempo escuchado»: cronómetro con el sector recorrido. -->
    <template v-else-if="name === 'tiempo'">
      <circle cx="12" cy="13.2" r="7.2" />
      <path d="M12 13.2V8.6" />
      <path d="M12 13.2 15.6 15.2" />
      <path d="M10 3.6H14" /><path d="M18.4 6.2 19.6 5" />
    </template>

    <!-- Repetida: dos discos. -->
    <template v-else-if="name === 'duplicada'">
      <circle cx="8.8" cy="12" r="6" />
      <circle cx="8.8" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <path d="M14.5 6.2a6 6 0 1 1 0 11.6" />
    </template>

    <!-- Diagnóstico: línea de pulso. -->
    <template v-else-if="name === 'pulso'">
      <path d="M3.2 12.4H7.4L9.4 7.2L13 17.6L15.2 12.4H20.8" />
    </template>

    <!-- Comprobación correcta: marca. -->
    <template v-else-if="name === 'comprobado'">
      <path d="M5.4 12.6 10 17.2 18.8 7.4" />
    </template>

    <!-- Comprobación fallida: aspa. -->
    <template v-else-if="name === 'cruz'">
      <path d="M6.6 6.6 17.4 17.4" /><path d="M17.4 6.6 6.6 17.4" />
    </template>

    <!-- Aviso: triángulo con exclamación. -->
    <template v-else-if="name === 'alerta'">
      <path d="M12 4.4C12.4 4.4 12.7 4.6 12.9 5L20 17.6C20.4 18.3 19.9 19.2 19 19.2H5C4.1 19.2 3.6 18.3 4 17.6L11.1 5C11.3 4.6 11.6 4.4 12 4.4Z" />
      <path d="M12 9.8V13.4" /><circle cx="12" cy="16.2" r="1" fill="currentColor" stroke="none" />
    </template>

    <!-- Información: «i» en un círculo. -->
    <template v-else-if="name === 'informacion'">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 11V16.2" /><circle cx="12" cy="7.9" r="1" fill="currentColor" stroke="none" />
    </template>

    <!-- No disponible: guion. -->
    <template v-else-if="name === 'guion'">
      <path d="M6.4 12H17.6" />
    </template>

    <!-- Reloj de arena / temporizador. -->
    <template v-else-if="name === 'reloj'">
      <circle cx="12" cy="12.6" r="7.4" />
      <path d="M12 8.6V12.8L14.6 14.4" />
      <path d="M9.6 3.6H14.4" />
    </template>

    <!-- Sonido de aviso: nota con ondas. -->
    <template v-else-if="name === 'aviso'">
      <circle cx="6.3" cy="17" r="2.5" fill="currentColor" stroke="none" />
      <path d="M8.8 17V6.5" />
      <path d="M12.8 9a4.6 4.6 0 0 1 0 6" />
      <path d="M16 6.5a8.5 8.5 0 0 1 0 11" />
    </template>

    <!-- Cuenta atrás del temporizador: reloj de arena. -->
    <template v-else-if="name === 'arena'">
      <path d="M6 3.5h12" />
      <path d="M6 20.5h12" />
      <path d="M7.5 3.5v3c0 2.5 4.5 4 4.5 5.5s-4.5 3-4.5 5.5v3" />
      <path d="M16.5 3.5v3c0 2.5-4.5 4-4.5 5.5s4.5 3 4.5 5.5v3" />
    </template>
  </svg>
</template>

<script setup>
defineProps({
  /**
   * 'brujula' | 'casual' | 'ajustes' | 'calibrar' | 'etiqueta' | 'pausa' |
   * 'campana' | 'globo' | 'bateria' | 'escudo' | 'copia' | 'registro' |
   * 'umbral' | 'ojo' | 'play' | 'ayuda' | 'tour' | 'version' | 'antena' | 'cuenta' | 'reloj' | 'desconexion' |
   * 'aviso' | 'arena' | 'nota' | 'tiempo' | 'duplicada' | 'pulso' | 'comprobado' | 'cruz' | 'alerta' | 'informacion' | 'guion'
   */
  name: { type: String, required: true }
})
</script>
