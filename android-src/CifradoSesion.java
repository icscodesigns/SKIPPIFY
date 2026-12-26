package com.skippify.app;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.util.Log;

import java.security.KeyStore;
import java.util.concurrent.ConcurrentHashMap;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Cifra los tokens de Spotify antes de guardarlos, con una clave AES que vive en
 * el Android Keystore y no puede salir del móvil.
 *
 * Si el Keystore falla al cifrar (pasa en algunos equipos), el valor se guarda como
 * hasta ahora, en el espacio privado de la app: es preferible a dejar las macros sin
 * sesión. Si lo que falla es descifrar, no hay valor y la app pide vincular otra vez.
 */
final class CifradoSesion {

    private static final String TAG = "SkippifyCifrado";
    private static final String ALMACEN = "AndroidKeyStore";
    private static final String ALIAS = "skippify.sesion";
    private static final String MODO = "AES/GCM/NoPadding";
    /** Marca de lo cifrado: sin ella, es un valor en claro de una versión anterior. */
    private static final String PREFIJO = "ks1:";
    private static final int IV_BYTES = 12;

    /** Lo ya descifrado, para no ir al Keystore en cada petición. */
    private static final ConcurrentHashMap<String, String> ABIERTOS = new ConcurrentHashMap<>();

    private CifradoSesion() { }

    static boolean cifrado(String guardado) {
        return guardado != null && guardado.startsWith(PREFIJO);
    }

    static String cerrar(String claro) {
        if (claro == null || claro.isEmpty()) return claro;
        try {
            Cipher c = Cipher.getInstance(MODO);
            c.init(Cipher.ENCRYPT_MODE, clave());
            byte[] iv = c.getIV();
            byte[] datos = c.doFinal(claro.getBytes("UTF-8"));
            byte[] todo = new byte[iv.length + datos.length];
            System.arraycopy(iv, 0, todo, 0, iv.length);
            System.arraycopy(datos, 0, todo, iv.length, datos.length);
            String guardado = PREFIJO + Base64.encodeToString(todo, Base64.NO_WRAP);
            recordar(guardado, claro);
            return guardado;
        } catch (Throwable t) {
            Log.w(TAG, "no se pudo cifrar la sesión: " + t.getClass().getSimpleName());
            return claro;
        }
    }

    /** El valor en claro, o null si estaba cifrado y no se puede abrir. */
    static String abrir(String guardado) {
        if (!cifrado(guardado)) return guardado;
        String sabido = ABIERTOS.get(guardado);
        if (sabido != null) return sabido;
        try {
            byte[] todo = Base64.decode(guardado.substring(PREFIJO.length()), Base64.NO_WRAP);
            Cipher c = Cipher.getInstance(MODO);
            c.init(Cipher.DECRYPT_MODE, clave(), new GCMParameterSpec(128, todo, 0, IV_BYTES));
            String claro = new String(c.doFinal(todo, IV_BYTES, todo.length - IV_BYTES), "UTF-8");
            recordar(guardado, claro);
            return claro;
        } catch (Throwable t) {
            Log.w(TAG, "no se pudo abrir la sesión: " + t.getClass().getSimpleName());
            return null;
        }
    }

    private static void recordar(String guardado, String claro) {
        // Sólo hay dos valores vivos (acceso y refresco); los viejos no se acumulan.
        if (ABIERTOS.size() > 8) ABIERTOS.clear();
        ABIERTOS.put(guardado, claro);
    }

    private static synchronized SecretKey clave() throws Exception {
        KeyStore ks = KeyStore.getInstance(ALMACEN);
        ks.load(null);
        SecretKey ya = (SecretKey) ks.getKey(ALIAS, null);
        if (ya != null) return ya;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ALMACEN);
        g.init(new KeyGenParameterSpec.Builder(ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        return g.generateKey();
    }
}
