import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
const appVersion = process.env.SKIPPIFY_APP_VERSION || 'v3'
// 'github' (actualizador propio) o 'play'. Ver src/lib/canal.js.
const canal = process.env.SKIPPIFY_CANAL === 'play' ? 'play' : 'github'

/**
 * Política de contenido de la app y de bg.html, sólo en la build (el servidor de
 * desarrollo necesita su propio script y su socket).
 *   · connect-src: Spotify, GitHub (actualizaciones) y los relays de los grupos,
 *     que elige cada invitación: por eso cualquier wss://.
 *   · unsafe-eval: lo exige el WebAssembly de libsodium en los WebView anteriores
 *     a Chrome 97, que no conocen wasm-unsafe-eval. Los scripts en línea y de otros
 *     servidores siguen bloqueados.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob: https://api.spotify.com https://accounts.spotify.com https://api.github.com wss:",
  "object-src 'none'",
  "frame-src 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ')
const csp = {
  name: 'skippify-csp',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }]
}

export default defineConfig({
  plugins: [vue(), csp],
  define: {
    __APP_BUILD_ID__: JSON.stringify(new Date().toISOString()),
    __APP_VERSION__: JSON.stringify(appVersion),
    __CANAL__: JSON.stringify(canal)
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // bg.html: página sin interfaz del servicio en segundo plano (LocalHost).
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        bg: resolve(__dirname, 'bg.html')
      }
    }
  },
  server: {
    port: 5173
  }
})
