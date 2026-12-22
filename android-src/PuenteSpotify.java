package com.skippify.app;

import java.util.regex.Pattern;

/**
 * Qué puede pedir a Spotify el WebView de los grupos con la app cerrada.
 *
 * Ese WebView no tiene red propia ni ve la sesión: le pide a Java una petición
 * concreta y Java la hace con el token, que nunca sale de aquí. Sólo se admite lo
 * que necesitan renovar la playlist del grupo y escuchar a la vez que un amigo;
 * cualquier otra ruta se rechaza.
 *
 * Sin nada de Android, para poder probarla (ver PruebasPuenteSpotify).
 */
final class PuenteSpotify {

    static final String BASE = "https://api.spotify.com/v1";
    static final int MAX_CUERPO = 64 * 1024;
    private static final int MAX_RUTA = 4096;

    /** Ruta y, si la hay, su consulta: sin fragmentos, barras invertidas ni espacios. */
    private static final Pattern LIMPIA = Pattern.compile("/[A-Za-z0-9/]+(\\?[A-Za-z0-9%=&_.,()*+~!'-]*)?");
    private static final String ID = "[A-Za-z0-9]{10,40}";

    private static final Pattern BUSCAR = Pattern.compile("/search");
    private static final Pattern EN_BIBLIOTECA = Pattern.compile("/me/library/contains");
    private static final Pattern CREAR = Pattern.compile("/me/playlists");
    private static final Pattern CANCIONES = Pattern.compile("/playlists/" + ID + "/items");

    /** Escuchar a la vez que un amigo: ver qué suena, poner su canción, pausar y ajustar. */
    private static final Pattern REPRODUCTOR = Pattern.compile("/me/player");
    private static final Pattern MANDOS = Pattern.compile("/me/player/(play|pause|seek)");

    private PuenteSpotify() { }

    /** URL completa de la petición, o null si no está permitida. */
    static String url(String metodo, String ruta, String cuerpo) {
        if (metodo == null || ruta == null || ruta.length() > MAX_RUTA) return null;
        if (cuerpo != null && cuerpo.length() > MAX_CUERPO) return null;
        // La paginación llega como URL completa de la propia API.
        String r = ruta.startsWith(BASE + "/") ? ruta.substring(BASE.length()) : ruta;
        if (!LIMPIA.matcher(r).matches()) return null;
        int q = r.indexOf('?');
        String camino = q < 0 ? r : r.substring(0, q);

        boolean vale;
        if ("GET".equals(metodo)) {
            vale = BUSCAR.matcher(camino).matches() || EN_BIBLIOTECA.matcher(camino).matches()
                    || CANCIONES.matcher(camino).matches() || REPRODUCTOR.matcher(camino).matches();
        } else if ("POST".equals(metodo)) {
            vale = CREAR.matcher(camino).matches() || CANCIONES.matcher(camino).matches();
        } else {
            vale = "PUT".equals(metodo) && (CANCIONES.matcher(camino).matches() || MANDOS.matcher(camino).matches());
        }
        return vale ? BASE + r : null;
    }
}
