// Reporte de dificultad de la campaña: la curva de cada barrio y, por cuadra,
// las decisiones, el esquive, los soretes y la gente (src/world/difficultyReport.ts).
//
//   npm run dificultad
//
// Para ajustar DIFFICULTY_CURVE y LOAD_TUNING (src/config/balance.ts).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

let root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.platform === 'win32' && /^[a-z]:/.test(root)) root = root.charAt(0).toUpperCase() + root.slice(1);

const { module } = await runnerImport(path.join(root, 'src', 'world', 'difficultyReport.ts'), {
  root,
  configFile: false,
  logLevel: 'error',
  define: { __APP_VERSION__: JSON.stringify('reporte') },
});
console.log(module.campaignReport());
