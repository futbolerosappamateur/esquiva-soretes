import { defineConfig } from 'vitest/config';
import { assetVersions, atlasData } from './scripts/vite/plugins.mjs';

// Pruebas de la lógica pura del juego (sin Phaser ni navegador).
// Se ejecutan con `npm test` (ver scripts/test.mjs).
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify('test') },
  plugins: [atlasData(), assetVersions()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Las que arman niveles enteros tardan más si la PC está ocupada: que eso no parezca una falla.
    testTimeout: 20000,
  },
});
