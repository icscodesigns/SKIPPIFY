# Funcionalidades de Skippify

Qué hace la app, pantalla a pantalla. **Versión descrita: 4.15.0.**

> **Cómo se mantiene.** Todo cambio que añada, quite o modifique una función actualiza este documento en el mismo commit (ver `NORMAS.md`). Si cambia la versión de la app, se actualiza también la de arriba. La descripción sale del código; las funciones marcadas como experimentales lo están también en la app.

Leyenda: 🔗 necesita la cuenta de Spotify vinculada · ⭐ además necesita Spotify Premium · 🧪 experimental.

## Índice

1. [General](#1-general)
2. [Inicio](#2-inicio)
3. [Estadísticas](#3-estadísticas)
4. [Funciones](#4-funciones)
5. [Calibrar](#5-calibrar)
6. [Grupos](#6-grupos)
7. [Macros](#7-macros)
8. [Configuración](#8-configuración)
9. [En segundo plano, avisos y widgets](#9-en-segundo-plano-avisos-y-widgets)

## 1. General

- **App para Android** que complementa a Spotify. No tiene servidor propio: el historial se guarda en el móvil.
- **Cómo sabe lo que suena:** lee las notificaciones de Spotify (solo las suyas). Sin ese permiso la app queda bloqueada con una guía paso a paso adaptada al móvil.
- **Navegación:** Inicio, Estadísticas, Funciones, Grupos y Macros, más Configuración. Barra lateral plegable en pantallas anchas y barra inferior en el móvil (con la letra del sistema muy grande, sólo iconos).
- **Vinculación con Spotify** (opcional, desde Inicio o Macros): tutorial interactivo paso a paso para crear tu propio Client ID, que se comprueba al pegarlo. Desbloquea «Tus me gusta», playlists, cola, macros y el registro por la API. Lo bloqueado se ve atenuado con un candado.
- **Aspecto:** todo se enseña con dibujos antes que con texto. Cada artista tiene un disco de su color, siempre el mismo, y cada persona de un grupo, el suyo; las cifras van en anillos y barras.
- **Ayudas:** tour de la app, guías rápidas en Funciones, Grupos y Macros, y aviso cuando faltan ajustes por activar.

## 2. Inicio

- **Cuenta de Spotify:** vincular, desvincular y activar «Registrar mis escuchas» (🔗), que anota también lo que oyes en otros dispositivos.
- **Reproducción actual:** canción, artista, álbum, duración y progreso, con botón de **corazón** (🔗) para «Tus me gusta».
- **Tu historia con esta canción:** primera vez que la oíste, cuántas veces y qué amigos del grupo la escuchan.
- **Escuchar a la vez:** barra con a quién sigues y botón para parar (ver Grupos).
- **Cifras de la semana:** canciones y artistas, comparados con la semana anterior.
- **Canción y artista de la semana.**
- **Descubrimiento del mes:** artistas nuevos que has empezado a escuchar en los últimos 30 días. Se desbloquea al llegar a 300 canciones distintas.
- **¿Te acuerdas de esta?:** una canción que oías mucho y llevas al menos 60 días sin poner. Puedes pedir otra, ponerla en cola (⭐) o crear la playlist «Olvidadas» (🔗).
- **Lo que sonaba hace un año:** el día o la semana de hace un año, con tu artista, tiempo y canciones, y playlist con ello (🔗). Si tu historial no llega a un año, se puede importar el de Spotify.
- **Cómo escuchas:** anillos con la variedad (escuchas no repetidas del último mes), las repetidas que se han saltado y la duración media de tus sesiones del año.
- **Escuchas por día:** gráfica de los últimos 7 días.
- **Historial de reproducciones:** buscador, filtro por mes, origen (notificación o API), corazón por canción y borrado por rango de antigüedad o completo.

## 3. Estadísticas

- **Tu resumen del mes:** imagen vertical del último mes cerrado, para compartir o guardar: tus horas y la media al día junto a un disco con el reparto entre tus tres artistas, tu canción, cuántas canciones y artistas distintos, las horas de cada mes del año y tu reloj musical con la hora punta.
- **Top artistas y Top canciones:** por 7 días, 30 días, 6 meses o 1 año. Al tocar uno se abre su ficha.
- **Ficha de artista o de canción:** primera y última escucha, tiempo, escuchas y saltos, evolución de los últimos 12 meses y mejor mes. La de un artista lleva a sus canciones más oídas, y la de una canción a su artista.
- **Tus etapas:** franja de 12 meses con el artista que más sonó en cada uno (mínimo 5 escuchas) y lista de etapas con su tiempo. Se puede retroceder a años anteriores.
- **Récords personales:** día con más música, sesión más larga y canción más repetida en un día, de todo el historial. Un récord de los últimos 7 días sale marcado como nuevo.
- **Rachas de escucha:** racha actual frente a la mejor del último año y días activos.
- **Este dispositivo vs otros:** reparto de las escuchas de los últimos 30 días.
- **Horas de escucha por mes.**
- **Distribución por hora:** mapa de calor por hora y día de la semana de los últimos 12 meses.
- Los anuncios y la voz del DJ no cuentan en los rankings.

## 4. Funciones

Cada función es una tarjeta siempre abierta, con su interruptor a la vista.

### Saltar repetidas

Salta las canciones que ya has oído dentro del plazo elegido. Modos de escucha:

| Modo | Qué hace |
|---|---|
| Descubrir | No repite nada escuchado en el último año |
| Casual | No salta nada |
| A mi medida (por defecto) | Tú eliges el plazo, de 1 semana a 6 meses |

La voz del DJ de Spotify no se trata como canción ni se salta. Desde aquí se abre la calibración.

### Temporizador

Pausa la música al acabar la canción cuando se agota el tiempo: se elige con un dial de hasta 2 horas, con atajos de 15, 30, 45, 60 y 90 minutos, o se escribe hasta 23:59. Se puede alargar 15 minutos o cancelar, y avisar con un sonido.

## 5. Calibrar

Se entra desde Funciones; solo existe en la app de Android.

- **Prueba guiada:** eliges qué te pasa entre ocho síntomas dibujados (uno o dos), y la app guarda cómo estaba todo, prepara la prueba, propone y aplica el ajuste, lo comprueba contigo y lo guarda con nombre.
- **Ajuste a mano**, en la misma pantalla:
  - Tiempos, sobre un dibujo de lo que hace el motor: esperar a que se asiente, decidir si es repetida, devolver el sonido y silencio máximo.
  - Interruptores: callar mientras decide, reiniciar si era nueva, guardar las decisiones, frenar tras 10 saltos seguidos (para 15 minutos; apagado de serie) y pausar antes de saltar (método antiguo).
  - Puntos guardados (hasta 8) y valores de fábrica.
  - Reproducción en curso y registro de las últimas decisiones con su motivo.
  - Olvidar lo escuchado: vacía el historial de repetidas sin tocar las estadísticas.

## 6. Grupos

Grupos entre amigos sin servidor: cada móvil guarda una copia y sincroniza cifrada por relés públicos (Nostr). Máximo 5 grupos.

- **Selector de grupos** arriba, con las caras de sus miembros y un botón para añadir otro.
- **Crear o unirse** con un código exprés (con QR) que vale una vez y 1 hora. La entrada se completa cuando sincroniza el móvil de alguien del grupo, en un máximo de 2 horas desde que se creó el código. El creador es administrador: invita, expulsa y cambia el nombre.
- **Resumen por semana o mes:** horas totales, miembros, canciones, podio, tu puesto y ranking completo. Las cifras son provisionales hasta que todos sincronizan.
- **Ficha de cada miembro:** horas, canciones, artista y tema top, terminadas, variedad, día top, perfil horario, sesión más larga, repertorio y % en común contigo.
- **Cara a cara:** comparación contigo, lo que os une y canciones para descubriros.
- **Ahora en el grupo:** qué suena a cada uno. «Compartir lo que escucho» viene apagado. Desde ahí puedes ponerlo en tu cola (⭐) o **escuchar a la vez** (⭐), también con la app cerrada; se detiene si pausas o pones otra cosa.
- **Canciones en común:** himno del grupo, lista y playlist (🔗), y artistas que os unen.
- **Reto de la semana:** objetivo conjunto de horas, artistas nuevos o coincidencias.
- **Playlist del grupo** (🔗): pública, con lo más escuchado por cada miembro, renovada cada lunes; puede guardar aparte la anterior.
- **Recomendaciones:** una canción con nota para un miembro, con «Me ha gustado». Caducan a los 60 días.
- **Quién lo trajo:** quién puso primero una canción que luego se pegó al resto.
- **Resumen del grupo:** resumen del mes, con una imagen para compartir como la del resumen mensual: horas entre todos, quiénes se parecen más, quien va por libre, quien más oye, el himno, canciones y artistas distintos, los meses del año y la hora punta.
- **Macros del grupo:** ver y clonar las de tus amigos (en la pestaña Macros).
- **Registro de funcionalidad:** descargar el de un miembro que lo comparta.
- **Bajas:** abandonar borra tus datos de los móviles del grupo según van sincronizando (conviene tener conexión: la salida espera hasta 45 segundos a que se envíe); quien pasa 30 días sin enviar nada se da de baja.
- **Límite de espacio:** 50 MB por persona y grupo (unas 95.000 escuchas en el peor de los casos, más de dos años a 100 al día). Al llenarse, un aviso lo explica y dejan de enviarse escuchas nuevas a ese grupo.

## 7. Macros

Automatizaciones con Spotify (🔗): **de dónde salen las canciones → qué se hace → dónde acaban**.

- **Orígenes:** canción que suena; ejecución manual; novedades de una playlist; playlist entera; reproducciones recientes; novedades en «Tus me gusta»; tu top; tras N escuchas (2 a 10, en 7 o 30 días); canciones olvidadas; tu semana de hace un año; himnos de tus grupos; la nº 1 de cada amigo.
- **Acciones:** copiar, mover, eliminar, quitar del origen y poner en cola (⭐).
- **Destinos:** playlist existente, playlist nueva, «Tus me gusta» o la cola.
- **Filtros** (opcionales): que la canción no esté en «Tus me gusta», que no la hayas oído en 7, 30 o 90 días y un máximo de 1 a 5 por artista. Solo se ofrecen los que tienen sentido en cada macro. Valen también con la app cerrada.
- **Listas para usar:** Enganches, Me gusta automático, Botón de favoritos, Para luego, Mi top siempre a mano, Buzón de amigos, Olvidadas, Tal día como hoy, Himnos del grupo y Lo que me falta.
- **Gestión:** activar, vista previa, ejecutar una o todas, historial de 7 días, editar y borrar.
- **Deshacer:** revierte la última ejecución que cambió algo (hasta 10, durante 7 días), diciendo antes qué va a pasar. Lo puesto en la cola no se puede deshacer.
- **Limpiar repetidas:** busca en una playlist tuya las canciones repetidas, también la misma grabación de otro disco, y quita las que elijas dejando la primera. Se puede deshacer durante 7 días.
- **Cuándo se ejecutan:** muchas en segundo plano (al cambiar de canción o cada 15 minutos); las manuales solo al pulsar; las semanales, al abrir la app a partir del lunes.
- **Botón de los auriculares:** mantener pulsado el botón de función ejecuta la macro elegida, con aviso sonoro opcional. Sólo responde con unos auriculares, un altavoz o un coche conectados.
- **Compartir mis macros** con los grupos (activado por defecto): solo estructura, filtros y nombre.
- Las playlists que genera Spotify (Descubrimiento semanal, Release Radar) no se pueden leer: hay que copiarlas a una propia.

## 8. Configuración

- **Permisos:** acceso a notificaciones, mostrar notificaciones y optimización de batería, con ayuda manual.
- **Copia:** guardar y recuperar historial y configuración (recuperar sustituye el historial, con vista previa).
- **Historial de Spotify:** importar el archivo que entrega Spotify; alimenta «Hace un año», «¿Te acuerdas de esta?», las fichas, las etapas y los récords, no el resto de las estadísticas. Se puede borrar.
- **Borrar todos mis datos:** sale de los grupos retirando de ellos tus datos, y deja la app como recién instalada (historial, registros, macros, ajustes y cuenta de Spotify). Pide confirmación y no se puede deshacer; las copias guardadas como archivo se conservan.
- **Registro del motor:** exportar cada canción y la decisión del motor; **medir fundido** 🧪 (crossfade, DJ, Mix), que pregunta en una notificación; **compartir registro** con tus grupos (apagado por defecto).
- **Actualizaciones** (versión de GitHub): versión instalada, búsqueda manual e instalación desde la app. Se avisa 6 horas después de publicarse; pasada una semana es obligatoria. La versión de Google Play la actualiza la tienda.
- **Ayuda:** tour, política de privacidad ([PRIVACIDAD.md](PRIVACIDAD.md)) y diagnóstico «¿No detecta?» con arreglo en un toque; aviso de que Skippify no está afiliada a Spotify.
- **Cuándo cuenta una canción:** una canción se registra al 25 % escuchado, suma tiempo al 80 % y cuenta como repetida al 25 %.

## 9. En segundo plano, avisos y widgets

- **Servicio permanente:** los saltos, el registro, las macros, el temporizador y los grupos siguen con la app cerrada y tras reiniciar el móvil.
- **Notificación persistente:** modo activo, repetidas y saltadas de hoy y botones para cambiar de modo.
- **Registro por la API** (🔗): recupera escuchas de cualquier dispositivo de la cuenta.
- **Avisos:** actualización disponible, resultados semanales de grupos (domingos a las 17:00), pregunta de fundido y «Esta lista ya la has escuchado» (freno de cadena).
- **Widgets:** «Modo de escucha» (cambiar de modo y contadores de hoy) y «Tu mes» (medias diarias de escuchas, tiempo y saltadas en 30 días).
