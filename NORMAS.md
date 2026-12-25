# Normas básicas del proyecto

Estas normas valen para todo el trabajo en Skippify, salvo que Iván indique expresamente lo contrario.

## Cómo se trabaja

1. Las tareas las hace un **único agente Opus 5.5**, que las implementa y se verifica a sí mismo: comprueba que ha completado **todas** las tareas y que están bien implementadas y funcionan como deben (compilación, pruebas y revisión de la interfaz). Ya no hay agente implementador y agente verificador por separado, salvo que Iván indique otra cosa.
2. Nada se sube a `main` sin el visto bueno escrito de Iván.
3. En commits, PR, README, manifiestos y cabeceras no figura Claude ni Anthropic como autor o coautor.
4. **Funcionalidades al día.** `FUNCIONALIDADES.md` describe todas las funciones de la app: cualquier cambio que añada, quite o modifique una lo actualiza en el mismo commit.

## Cómo se ve

5. **Estética y armonía.** Toda modificación de interfaz sigue la estética y la armonía de la interfaz existente (tarjetas redondeadas sobre negro, letra Figtree, tesela de icono, iconos SVG propios, sin emoji), salvo que se indique lo contrario. Primero el dibujo y después el texto: discos con el color de cada artista, anillos y barras en vez de frases. Las piezas están en `src/components/visual/` y los colores en `src/lib/colores.js`.
6. **Cualquier proporción de ventana.** Toda modificación de interfaz se ve correctamente en cualquier tamaño de ventana, sin cortes ni desbordamientos (se comprueba como mínimo a 320, 375, 768 y 1280 px de ancho).
   Los paneles van predominantemente centrados y con márgenes constantes: 16 px a los lados y entre paneles.
7. **Tarjetas de opción acotadas.** Una tarjeta de opción no es más alta que la tarjeta «A mi medida» de Funciones: título de dos líneas como máximo y cuatro de descripción. Lo que no cabe va fuera de la tarjeta.
8. **Imágenes para compartir (Wrapped y similares).** Siempre siguen la apariencia de la app: mismos colores, tipografía, iconos y tarjetas. Son estéticas y se pueden exportar para compartir en otras apps (formato vertical).
