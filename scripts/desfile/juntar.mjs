// La gente del desfile: cuatro pasos de alguien de cada barrio (src/data/desfile.ts), en una sola lámina → public/assets/desfile.
// Usa los dibujos de npm run gente, así que va después. Se corre con npm run desfile:gente.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import { pythonConPillow } from '../plastilina/webp.mjs';

let root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
if (process.platform === 'win32' && /^[a-z]:/.test(root)) root = root.charAt(0).toUpperCase() + root.slice(1);
const { module } = await runnerImport(path.join(root, 'src', 'data', 'desfile.ts'), { root, configFile: false, logLevel: 'error' });
const r = spawnSync(pythonConPillow(), [path.join(root, 'scripts', 'desfile', 'juntar.py'), path.join(root, 'public', 'assets')], { input: JSON.stringify({ gente: module.DESFILE, pasos: module.PASOS }), encoding: 'utf8', stdio: ['pipe', 'inherit', 'inherit'] });
process.exit(r.status ?? 1);
