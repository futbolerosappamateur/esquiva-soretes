// Letras para modelar: el texto se dibuja con la tipografía del juego (Geologica, licencia OFL)
// y se convierte en una forma como las de formas.mjs (a qué distancia está el borde).
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { within } from './formas.mjs';

const FONT = fileURLToPath(new URL('../../src/assets/fonts/geologica-semibold.ttf', import.meta.url));
/** Alto de las mayúsculas y margen en la máscara (px). */
const CAP = 96;
const PAD = 24;

const PY = `
import sys, struct
from PIL import Image, ImageDraw, ImageFont
font, cap, pad, text = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
box = ImageFont.truetype(font, 1000).getbbox('H')
f = ImageFont.truetype(font, cap * 1000 / (box[3] - box[1]))
im = Image.new('L', (int(f.getlength(text)) + pad * 2, cap * 2 + pad * 2), 0)
ImageDraw.Draw(im).text((pad, pad + cap // 2 - f.getbbox('H')[1]), text, font=f, fill=255)
sys.stdout.buffer.write(struct.pack('<II', *im.size) + im.tobytes())
`;

/** Distancia al cuadrado hasta el punto marcado más cercano (Felzenszwalb), en una fila o columna. */
function sweep(f, n, out, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s;
    do {
      const r = v[k];
      s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r));
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    out[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}

/** Distancia de cada píxel al más cercano que cumple `inside`. */
function distance(w, h, inside) {
  const g = new Float64Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = inside(i) ? 0 : 1e12;
  const n = Math.max(w, h);
  const line = new Float64Array(n);
  const out = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) line[y] = g[y * w + x];
    sweep(line, h, out, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = out[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) line[x] = g[y * w + x];
    sweep(line, w, out, v, z);
    for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(out[x]);
  }
  return g;
}

/** Una máscara (0 a 255) como campo de distancias: positiva adentro, en píxeles. */
export function field(w, h, mask) {
  const toOut = distance(w, h, (i) => mask[i] < 128);
  const toIn = distance(w, h, (i) => mask[i] >= 128);
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = toOut[i] > 0 ? toOut[i] - 0.5 : 0.5 - toIn[i];
  return { w, h, d };
}

/** Lee el campo entre píxeles; lejos de la máscara, bien afuera. */
export function readField(f, x, y) {
  if (x < 0 || y < 0 || x >= f.w - 1 || y >= f.h - 1) return -PAD;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = x - x0;
  const v = y - y0;
  const i = y0 * f.w + x0;
  return (f.d[i] * (1 - u) + f.d[i + 1] * u) * (1 - v) + (f.d[i + f.w] * (1 - u) + f.d[i + f.w + 1] * u) * v;
}

/** Las máscaras ya dibujadas, en la carpeta temporal: abrir Python por cada cartel tarda, y son cientos. */
const CACHE = path.join(os.tmpdir(), 'esquiva-letras');
let base = null;
function mask(text) {
  base ??= createHash('sha1').update(PY).update(`${CAP} ${PAD}`).update(fs.readFileSync(FONT)).digest('hex');
  const file = path.join(CACHE, `${createHash('sha1').update(base).update(text).digest('hex')}.bin`);
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const run = spawnSync('python', ['-c', PY, FONT, String(CAP), String(PAD), text], { maxBuffer: 1 << 28 });
  if (run.status !== 0) throw new Error(`No se pudieron dibujar las letras (¿está Python con Pillow?): ${run.stderr}`);
  // Entera o nada: puede haber otros procesos dibujando a la vez.
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(`${file}.${process.pid}`, run.stdout);
  try {
    fs.renameSync(`${file}.${process.pid}`, file);
  } catch {
    fs.rmSync(`${file}.${process.pid}`, { force: true });
  }
  return run.stdout;
}

const texts = new Map();
function textField(text) {
  if (!texts.has(text)) {
    const raw = mask(text);
    texts.set(text, field(raw.readUInt32LE(0), raw.readUInt32LE(4), raw.subarray(8)));
  }
  return texts.get(text);
}

/** Cuánto ocupa un texto con las mayúsculas de ese alto (unidades). */
export const textWidth = (text, cap) => ((textField(text).w - PAD * 2) * cap) / CAP;

/** Un texto como forma: centrado en `cx`, con las mayúsculas de `cap` unidades desde la altura `y`. */
export function letters(text, cap, cx, y) {
  const f = textField(text);
  const s = cap / CAP;
  const x0 = cx - (f.w * s) / 2;
  const y0 = y - (PAD + CAP / 2) * s;
  const x1 = x0 + (f.w - 1) * s;
  const y1 = y0 + (f.h - 1) * s;
  // Fuera de la máscara sigue alejándose: si no, una letra chica le hace sombra a todo.
  const far = (px, py) => Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1));
  return within((px, py) => readField(f, (px - x0) / s, (py - y0) / s) * s - far(px, py), [x0, y0, x1, y1]);
}
