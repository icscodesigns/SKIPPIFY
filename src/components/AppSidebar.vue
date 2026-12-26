<template>
  <!-- ── Escritorio · barra lateral ─────────────────────────────────────────
       Adherida ('sticky', no 'fixed', para no reservar el hueco a mano) y con la
       pestaña activa en verde, igual que la barra del móvil. -->
  <aside
    class="hidden shrink-0 flex-col bg-ink-700 px-4 py-6 transition-[width] duration-300 ease-in-out md:sticky md:top-0 md:flex md:h-screen"
    :class="collapsed ? 'md:w-[5.25rem]' : 'md:w-[14.5rem]'"
  >
    <router-link
      to="/"
      class="flex items-center gap-3 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      :class="collapsed ? 'justify-center' : 'px-2'"
      :title="collapsed ? 'Skippify' : ''"
    >
      <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-400 text-tinta">
        <BrandMark class="h-6 w-6" />
      </span>
      <span v-if="!collapsed" class="min-w-0 truncate text-xl font-extrabold tracking-[-0.02em] text-white">Skippify</span>
    </router-link>

    <nav data-tour="sidebar-nav" class="mt-7 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden">
      <router-link
        v-for="item in desktopItems"
        :key="item.to"
        :to="item.to"
        custom
        v-slot="{ isActive, navigate }"
      >
        <button
          :data-tour="item.tour"
          :title="collapsed ? item.label : item.hint"
          :aria-label="collapsed ? item.label : undefined"
          :aria-current="isActive ? 'page' : undefined"
          class="relative flex min-h-[52px] w-full shrink-0 items-center gap-3.5 rounded-pozo text-left text-[15px] font-bold transition-colors duration-150"
          :class="[
            collapsed ? 'justify-center' : 'px-4',
            isActive ? 'bg-brand-400 text-tinta' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
          ]"
          @click="navigate()"
        >
          <NavIcon :name="item.icon" class="h-6 w-6 shrink-0" />
          <span v-if="!collapsed" class="min-w-0 flex-1 truncate">{{ item.label }}</span>
          <span
            v-if="item.highlight && needsPermissions"
            class="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400"
            :class="collapsed ? 'absolute right-2.5 top-2.5' : ''"
          />
        </button>
      </router-link>
    </nav>

    <div class="flex items-center gap-2 pt-3" :class="collapsed ? 'justify-center' : 'justify-between pl-2'">
      <p v-if="!collapsed" class="min-w-0 truncate text-xs text-slate-500">{{ APP_SIGNATURE }}</p>
      <button
        class="sk-redondo"
        :title="collapsed ? 'Expandir menú' : 'Contraer menú'"
        :aria-label="collapsed ? 'Expandir menú' : 'Contraer menú'"
        @click="collapsed = !collapsed"
      >
        <svg
          class="h-5 w-5 transition-transform duration-300" :class="collapsed ? '' : 'rotate-180'"
          viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
        ><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  </aside>

  <!-- ── Móvil · barra de pestañas flotante ──────────────────────────────────
       Configuración no va aquí: vive en el botón de la cabecera. -->
  <nav class="sk-tabbar fixed inset-x-3 z-40 mx-auto max-w-lg rounded-[28px] bg-ink-500 p-1.5 md:hidden" aria-label="Navegación principal">
    <div class="sk-tabs flex items-stretch gap-0.5 text-xs max-[359px]:text-[11px]">
      <router-link
        v-for="item in mobileItems"
        :key="item.to"
        :to="item.to"
        custom
        v-slot="{ isActive, navigate }"
      >
        <button
          :data-tour="item.tour"
          class="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[22px] py-2 transition-colors duration-150"
          :class="isActive ? 'bg-brand-400 text-tinta' : 'text-slate-300 active:text-white'"
          :aria-current="isActive ? 'page' : undefined"
          @click="navigate(); $emit('update:open', false)"
        >
          <NavIcon :name="item.icon" class="h-6 w-6" />
          <span class="sk-tab-label w-full truncate text-center text-xs font-bold leading-tight max-[359px]:text-[11px] max-[359px]:tracking-[-0.03em]">{{ item.short }}</span>
        </button>
      </router-link>
    </div>
  </nav>
</template>

<script setup>
import { computed, ref } from 'vue'
import BrandMark from '@/components/BrandMark.vue'
import NavIcon from '@/components/NavIcon.js'
import { useNotifListener } from '@/composables/useNotifListener'

// `open` se conserva aunque el cajón ya no exista: la guía rápida emite
// «ciérralo» al arrancar y App.vue sigue pasándolo. Quitar la prop obligaría a
// tocar ese contrato sin ganar nada.
defineProps({ open: Boolean })
defineEmits(['update:open'])

const collapsed = ref(false)
const APP_VERSION = __APP_VERSION__
const APP_SIGNATURE = `Skippify ${APP_VERSION}`

const notif = useNotifListener()

const BASE_ITEMS = [
  { to: '/', label: 'Inicio', short: 'Inicio', hint: 'Métricas y reproducciones', icon: 'home', tour: 'dashboard-nav' },
  { to: '/stats', label: 'Estadísticas', short: 'Stats', hint: 'Top artistas y canciones', icon: 'bars', tour: 'stats-nav' },
  { to: '/features', label: 'Funciones', short: 'Funciones', hint: 'Salto y temporizador', icon: 'layers', tour: 'features-nav' },
  { to: '/comunidad', label: 'Grupos', short: 'Grupos', hint: 'Grupos y ranking entre amigos', icon: 'trophy', tour: 'community-nav' },
  // Macros ya no se puede ocultar desde Configuración: era el único conmutador
  // de la sección y escondía una pestaña entera sin ganar nada a cambio.
  { to: '/macros', label: 'Macros', short: 'Macros', hint: 'Automatiza tu biblioteca', icon: 'bolt' }
]

// «Calibración de salto» no aparece aquí a propósito: se entra desde el panel
// de calibración de la pestaña Funciones, que es donde el problema se nota.

const SETTINGS_ITEM = {
  to: '/settings',
  label: 'Configuración',
  short: 'Ajustes',
  hint: 'Permisos y respaldos',
  icon: 'shield',
  tour: 'settings-nav',
  highlight: true
}

// En escritorio Configuración cierra la lista; en móvil no entra en la barra de
// pestañas (cinco es el tope antes de que los rótulos dejen de leerse) y se
// alcanza por el botón de la cabecera.
const desktopItems = computed(() => [...BASE_ITEMS, SETTINGS_ITEM])
const mobileItems = computed(() => [...BASE_ITEMS])

const needsPermissions = computed(() => {
  if (!notif.isCapacitor.value) return false
  if (!notif.notifChecked.value) return true
  return !notif.notifEnabled.value
})
</script>

<style scoped>
/* Flota sobre el hueco seguro del sistema (gestos de Android). */
.sk-tabbar {
  bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
}

/* Con la letra del sistema muy grande los rótulos no caben y salían cortados
   («Fun…»): se quedan sólo los iconos. El nombre sigue ahí para el lector de
   pantalla y el título de la cabecera dice en qué pestaña estás. */
.sk-tabs {
  container-type: inline-size;
}

@container (max-width: 24em) {
  .sk-tab-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
