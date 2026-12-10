package com.skippify.app;

import java.text.Normalizer;

/**
 * La locución del DJ de Spotify («Up next», «A continuación», artista «DJ X»).
 * Clase pura (sin Android) para probarla con javac.
 *
 * No es una canción: el título se repite en cada entrada, así que el motor la
 * tomaba por duplicada y la saltaba (31 veces en los registros de diciembre),
 * contaba para el freno de cadena y metía transiciones «sin fundido» que no lo
 * eran. Mismo criterio que las estadísticas (src/lib/wrapped.js, puntuacion.js).
 */
final class VozDj {

    private static final String[] AVISOS = { "a continuacion", "up next", "next up", "coming up next" };

    private VozDj() {
    }

    static boolean es(String track, String artist) {
        String t = normaliza(track);
        String a = normaliza(artist);
        if (t.isEmpty() && a.isEmpty()) return false;
        if (contienePalabra(t, "dj x") || contienePalabra(a, "dj x")) return true;
        if (a.equals("dj")) return true;
        // El título solo, o seguido de algo si el artista es el DJ: «Next Up to Bat» es una canción.
        boolean artistaDj = contienePalabra(a, "dj");
        for (String aviso : AVISOS) {
            if (t.equals(aviso) || (artistaDj && t.startsWith(aviso + " "))) return true;
        }
        return false;
    }

    private static boolean contienePalabra(String texto, String palabra) {
        return texto.equals(palabra) || texto.startsWith(palabra + " ")
                || texto.endsWith(" " + palabra) || texto.contains(" " + palabra + " ");
    }

    static String normaliza(String valor) {
        if (valor == null) return "";
        String s = Normalizer.normalize(valor, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return s.toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim();
    }
}
