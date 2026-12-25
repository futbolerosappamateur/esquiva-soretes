// La ciudad, lista para modelar: los límites reales de los barrios (public/data/caba-barrios.geojson)
// con la misma proyección que usa el juego (src/world/map/geo.ts), en unidades del mapa sin acercar.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import { field, readField } from '../plastilina/letras.mjs';

let ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
if (process.platform === 'win32' && /^[a-z]:/.test(ROOT)) ROOT = ROOT.charAt(0).toUpperCase() + ROOT.slice(1);

/** El mapa del juego: { width, height, margin, marginY, barrios: [{ key, rings }] }. */
export async function ciudad() {
  const { module: geo } = await runnerImport(path.join(ROOT, 'src', 'world', 'map', 'geo.ts'), { root: ROOT, configFile: false, logLevel: 'error' });
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'caba-barrios.geojson'), 'utf8'));
  return { ...geo.projectCity(geo.parseBarriosGeoJson(json)), margin: geo.CITY_FRAME.margin, marginY: geo.CITY_FRAME.marginY };
}

/** Hasta dónde llega un barrio, en unidades enteras y con una de margen: [x0, y0, x1, y1]. */
export function caja(rings) {
  const xs = rings.flat().map((p) => p[0]);
  const ys = rings.flat().map((p) => p[1]);
  return [Math.floor(Math.min(...xs)) - 1, Math.floor(Math.min(...ys)) - 1, Math.ceil(Math.max(...xs)) + 1, Math.ceil(Math.max(...ys)) + 1];
}

/** Rellena una figura (regla par-impar, por renglones) en una máscara de `res` muestras por unidad que empieza en (x0, y0). */
export function rellenar(mask, w, h, rings, x0, y0, res) {
  for (let py = 0; py < h; py++) {
    const y = y0 + (py + 0.5) / res;
    const xs = [];
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ax, ay] = ring[i];
        const [bx, by] = ring[j];
        if (ay > y !== by > y) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.max(0, Math.ceil((xs[k] - x0) * res - 0.5));
      const to = Math.min(w - 1, Math.floor((xs[k + 1] - x0) * res - 0.5));
      if (to >= from) mask.fill(255, py * w + from, py * w + to + 1);
    }
  }
  return mask;
}

/** Borra de una máscara los pedacitos sueltos de menos de `min` puntos. */
function sinMigas(mask, w, h, min) {
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    const piece = [start];
    seen[start] = 1;
    for (let k = 0; k < piece.length; k++) {
      const p = piece[k];
      const x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= mask.length || !mask[q] || seen[q]) continue;
        seen[q] = 1;
        piece.push(q);
      }
    }
    if (piece.length < min) for (const p of piece) mask[p] = 0;
  }
  return mask;
}

/**
 * Distancia al borde (positiva adentro) de una máscara, como la deja la plastilina: `quita` unidades
 * más chica, con las puntas redondeadas (`punta`), sin lo que sea más finito que eso y sin migas
 * (pedacitos sueltos de menos de `miga` unidades cuadradas, sin contar el borde).
 */
export function amasar(mask, w, h, x0, y0, res, { quita = 0, punta, miga = 0 }) {
  const raw = field(w, h, mask);
  const heart = Uint8Array.from(raw.d, (d) => (d >= (quita + punta) * res ? 255 : 0));
  const core = field(w, h, miga ? sinMigas(heart, w, h, miga * res * res) : heart);
  return (x, y) => punta + readField(core, (x - x0) * res - 0.5, (y - y0) * res - 0.5) / res;
}

/** Hacia dónde van las calles de un barrio: la dirección que más se repite en sus límites. */
export function rumbo(rings) {
  let [c, s] = [0, 0];
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const dx = ring[i][0] - ring[i - 1][0];
      const dy = ring[i][1] - ring[i - 1][1];
      const a = 4 * Math.atan2(dy, dx);
      const len = Math.hypot(dx, dy);
      c += len * Math.cos(a);
      s += len * Math.sin(a);
    }
  }
  return Math.atan2(s, c) / 4;
}
