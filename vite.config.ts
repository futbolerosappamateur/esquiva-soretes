import { defineConfig } from 'vite';
import pkg from './package.json';
import { assetVersions, atlasData, isStartup, preloadGame } from './scripts/vite/plugins.mjs';

export default defineConfig({
  // Rutas relativas: el build se puede abrir desde cualquier subcarpeta de un hosting.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [atlasData(), assetVersions(), preloadGame()],
  server: {
    port: 5173,
    // Expone el servidor en la red local para probar desde el celular.
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    target: 'es2020',
    // Phaser ocupa ~1.2 MB minificado y el juego, unos 900 KB; es esperable y no es un error. (La
    // librería de Supabase va en un archivo aparte que sólo se descarga si el modo online está configurado.)
    chunkSizeWarningLimit: 1300,
    // Phaser va aparte: los dos archivos bajan a la vez, y el suyo no cambia cuando cambia el juego
    // (quien ya jugó no lo vuelve a bajar).
    // Los especiales van cada uno en su archivo (src/scenes/escenasEspeciales.ts); lo que usan ellos y también
    // el juego se junta en uno solo ("comun"): en archivitos sueltos serían decenas de pedidos al abrir.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Lo que usa src/start.ts para pedir los dibujos del menú: si quedara con lo demás, esperaría al motor.
            { name: (id, ctx) => (isStartup(id, ctx) ? 'inicio' : null), priority: 3 },
            { name: 'phaser', test: /node_modules[\\/]phaser[\\/]/, priority: 2 },
            { name: 'comun', test: /[\\/]src[\\/]|virtual:/, minShareCount: 2, priority: 1 },
          ],
        },
      },
    },
  },
});
