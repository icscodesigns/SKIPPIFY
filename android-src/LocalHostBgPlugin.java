package com.skippify.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Puente entre la app y {@link LocalHostBackground}: JS dice si hay grupos sin
 * servidor (`configure`) y pide el paso antes de tocarlos (`acquire`).
 */
@CapacitorPlugin(name = "LocalHostBg")
public class LocalHostBgPlugin extends Plugin {

    @PluginMethod
    public void configure(PluginCall call) {
        boolean activo = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        LocalHostBackground.configurar(getContext(), activo);
        call.resolve();
    }

    /** La canción que suena en este móvil y por dónde va, en JSON ("" si nada). */
    @PluginMethod
    public void ahora(PluginCall call) {
        JSObject o = new JSObject();
        o.put("json", LocalHostBackground.ahora());
        call.resolve(o);
    }

    /** Escuchando a la vez que un amigo: el motor no salta repetidas hasta entonces. */
    @PluginMethod
    public void sinSaltos(PluginCall call) {
        Double hasta = call.getDouble("hasta", 0d);
        DuplicateSkipEngine.sinSaltosHasta(getContext(), hasta == null ? 0L : hasta.longValue());
        call.resolve();
    }

    /** Resuelve cuando el servicio ya no escribe; `bgRan` dice si llegó a hacerlo. */
    @PluginMethod
    public void acquire(final PluginCall call) {
        LocalHostBackground.adquirir(new LocalHostBackground.Respuesta() {
            @Override
            public void hecho(boolean haEscrito) {
                JSObject o = new JSObject();
                o.put("bgRan", haEscrito);
                call.resolve(o);
            }
        });
    }
}
