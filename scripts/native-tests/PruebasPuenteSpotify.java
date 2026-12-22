package com.skippify.app;

/** Lo que el WebView de los grupos puede pedir a Spotify, y lo que no. */
public final class PruebasPuenteSpotify {
    private static int fallos;

    private static void comprobar(String que, boolean ok) {
        System.out.println((ok ? "  ok  " : "  MAL ") + que);
        if (!ok) fallos++;
    }

    private static boolean pasa(String m, String r) { return PuenteSpotify.url(m, r, null) != null; }

    public static void main(String[] args) {
        System.out.println("\nPuente de Spotify con la app cerrada");
        String pl = "/playlists/37i9dQZF1DXcBWIGoYBM5M";
        comprobar("buscar canciones", "https://api.spotify.com/v1/search?type=track&limit=10&q=track%3A%22A%22"
                .equals(PuenteSpotify.url("GET", "/search?type=track&limit=10&q=track%3A%22A%22", null)));
        comprobar("saber si la playlist sigue en la biblioteca", pasa("GET", "/me/library/contains?uris=spotify%3Aplaylist%3Aabc"));
        comprobar("crear la playlist", pasa("POST", "/me/playlists"));
        comprobar("leer, sustituir y añadir canciones",
                pasa("GET", pl + "/items?limit=100&fields=items(item(uri,type)),next") && pasa("PUT", pl + "/items") && pasa("POST", pl + "/items"));
        comprobar("la página siguiente, con la URL completa de la API", pasa("GET", "https://api.spotify.com/v1" + pl + "/items?offset=100&limit=100"));
        comprobar("escuchar a la vez: mirar, poner, pausar y ajustar", pasa("GET", "/me/player") && pasa("PUT", "/me/player/play")
                && pasa("PUT", "/me/player/pause") && pasa("PUT", "/me/player/seek?position_ms=1000"));
        comprobar("nada de otros servidores", !pasa("GET", "https://malo.example/v1/search?q=a") && !pasa("GET", "https://api.spotify.com.malo.example/v1/search")
                && !pasa("GET", "//malo.example/search") && !pasa("GET", "@malo.example/search"));
        comprobar("nada fuera de la lista", !pasa("GET", "/me") && !pasa("PUT", "/me/library?uris=a") && !pasa("DELETE", pl + "/items")
                && !pasa("PUT", "/me/player/volume?volume_percent=0") && !pasa("POST", "/me/player/next") && !pasa("PUT", "/me/player") && !pasa("PUT", pl) && !pasa("DELETE", "/me/library?uris=a"));
        comprobar("ni rutas retorcidas", !pasa("GET", "/playlists/../me/player/items") && !pasa("GET", "/search#x") && !pasa("GET", "/search?q=a b")
                && !pasa("GET", "/search\n") && !pasa(null, "/search") && !pasa("GET", null));
        comprobar("ni cuerpos enormes", PuenteSpotify.url("PUT", pl + "/items", new String(new char[PuenteSpotify.MAX_CUERPO + 1])) == null);
        if (fallos > 0) { System.out.println(fallos + " fallo(s)"); System.exit(1); }
    }
}
