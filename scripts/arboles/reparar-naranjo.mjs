// Repara la lámina del naranjo del paquete de frutales (art/source/arboles/frutales/01_naranjo_gato_3x4.png).
//
//   node scripts/arboles/reparar-naranjo.mjs  →  art/source/arboles/frutales/01_naranjo_gato_reparado_2x4.png
//
// Qué tiene la lámina: es de 1536×1152 y el paquete la cortó como si fueran 12 cuadros de 384×384, pero
// son 8 cuadros de 384×576 (dos filas de cuatro: el naranjo es más alto que una celda). Además, al
// cortarla le borró 11 px en cada borde de celda: a cada árbol le falta una franja de 22 filas.
//  - Fila de arriba (cuadros 0 a 3): la franja cae en el tronco (filas 373 a 394). Se rellena con el
//    tronco de arriba y de abajo espejados y fundidos entre sí, siguiendo el contorno.
//  - Fila de abajo (cuadros 4 a 7): la franja cae en la copa (filas 757 a 778), que no se puede
//    inventar. Se usa la copa entera de un cuadro de la fila de arriba y, del cuadro propio, el tronco
//    con el gato y la base, unidos en un tramo de tronco liso.
// Cuando llegue la lámina original sin cortar, este archivo y la lámina reparada se pueden borrar.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blank, crop, blit, load, save } from '../vehiculos/imagen.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = path.join(ROOT, 'art/source/arboles/frutales/01_naranjo_gato_3x4.png');
const OUT = path.join(ROOT, 'art/source/arboles/frutales/01_naranjo_gato_reparado_2x4.png');

const CW = 384;
const CH = 576;
/** Filas borradas dentro de cada celda de 384×576: [última entera de arriba, primera entera de abajo]. */
const GAP_TOP_ROW = [372, 395];
const GAP_BOTTOM_ROW = [756 - CH, 779 - CH];
/** Qué copa (cuadro de la fila de arriba) lleva cada cuadro de la fila de abajo: va y vuelve, así cierra con el primero. */
const DONOR = { 4: 3, 5: 2, 6: 1, 7: 0 };
/** Margen de la celda de salida (la copa prestada se corre para calzar con el tronco). */
const PAD_X = 32;
const PAD_Y = 16;
/** Filas del fundido entre la copa prestada y el tronco propio. */
const BLEND = 12;
const SOLID = 128;

const sheet = load(SRC);
if (sheet.w !== CW * 4 || sheet.h !== CH * 2) throw new Error(`lámina inesperada: ${sheet.w}×${sheet.h}`);
const cells = [];
for (let i = 0; i < 8; i++) cells.push(crop(sheet, (i % 4) * CW, Math.floor(i / 4) * CH, CW, CH));

const opaque = (img, x, y) => x >= 0 && y >= 0 && x < img.w && y < img.h && img.data[(y * img.w + x) * 4 + 3] >= SOLID;

/** Tramos opacos de una fila: [[x0, x1), ...]. */
function runs(img, y) {
  const out = [];
  let s = -1;
  for (let x = 0; x <= img.w; x++) {
    const on = x < img.w && opaque(img, x, y);
    if (on && s < 0) s = x;
    if (!on && s >= 0) {
      out.push([s, x]);
      s = -1;
    }
  }
  return out;
}

/** El tramo de la fila que contiene (o tiene más cerca) a `cx`, junto con los que estén pegados (huecos de hasta `join` px). */
function mainSpan(img, y, cx, join = 5) {
  const rs = runs(img, y);
  if (!rs.length) return null;
  let k = 0;
  let best = Infinity;
  rs.forEach(([a, b], i) => {
    const d = cx < a ? a - cx : cx >= b ? cx - b + 1 : 0;
    if (d < best) {
      best = d;
      k = i;
    }
  });
  let [l, r] = rs[k];
  for (let i = k - 1; i >= 0 && l - rs[i][1] <= join; i--) l = rs[i][0];
  for (let i = k + 1; i < rs.length && rs[i][0] - r <= join; i++) r = rs[i][1];
  return { l, r };
}

/** Color (premultiplicado) de la fila `y` en la posición fraccionaria `xf`. */
function sample(img, y, xf) {
  const x0 = Math.floor(xf);
  const t = xf - x0;
  const out = [0, 0, 0, 0];
  for (const [x, w] of [[x0, 1 - t], [x0 + 1, t]]) {
    if (w <= 0 || x < 0 || x >= img.w || y < 0 || y >= img.h) continue;
    const i = (y * img.w + x) * 4;
    const a = (img.data[i + 3] / 255) * w;
    out[0] += img.data[i] * a;
    out[1] += img.data[i + 1] * a;
    out[2] += img.data[i + 2] * a;
    out[3] += a;
  }
  return out;
}

function put(img, x, y, p) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h || p[3] < 0.5) return;
  const i = (y * img.w + x) * 4;
  img.data[i] = p[0] / p[3];
  img.data[i + 1] = p[1] / p[3];
  img.data[i + 2] = p[2] / p[3];
  img.data[i + 3] = 255;
}

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/**
 * Rellena las filas borradas (entre yT y yB, sin contarlas) con las de arriba y las de abajo espejadas,
 * estiradas al contorno (que va derecho de un borde al otro) y fundidas entre sí.
 */
function fillGap(cell, yT, yB) {
  const src = { w: cell.w, h: cell.h, data: new Uint8ClampedArray(cell.data) };
  const n = yB - yT - 1;
  // El tronco: el tramo más ancho de la fila de arriba (las hojas que vuelan son más chicas).
  const widest = runs(src, yT).reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
  const cx = (widest[0] + widest[1]) / 2;
  const sT = mainSpan(src, yT, cx);
  const sB = mainSpan(src, yB, cx);
  for (let k = 1; k <= n; k++) {
    const y = yT + k;
    const t = k / (n + 1);
    const s1 = mainSpan(src, yT - (k - 1), cx);
    const s2 = mainSpan(src, yB + (n - k), cx);
    const l = lerp(sT.l, sB.l, t);
    const r = lerp(sT.r, sB.r, t);
    const w = smooth(t);
    for (let x = Math.round(l); x < Math.round(r); x++) {
      const u = (x + 0.5 - l) / (r - l);
      const p1 = sample(src, yT - (k - 1), s1.l + u * (s1.r - s1.l) - 0.5);
      const p2 = sample(src, yB + (n - k), s2.l + u * (s2.r - s2.l) - 0.5);
      put(cell, x, y, [0, 1, 2, 3].map((c) => p1[c] * (1 - w) + p2[c] * w));
    }
  }
  return { cx, n };
}

/**
 * Primera fila, de `from` para abajo, donde empieza un tramo de tronco liso: `need` filas seguidas con
 * un solo tramo angosto cerca del eje y nada más a sus costados (ni hojas, ni ramas, ni el gato).
 */
function plainTrunkFrom(img, from, cx, need) {
  let count = 0;
  for (let y = from; y < img.h; y++) {
    const near = runs(img, y).filter(([a, b]) => b > cx - 110 && a < cx + 110);
    const ok = near.length === 1 && near[0][1] - near[0][0] <= 52 && near[0][1] - near[0][0] >= 14;
    count = ok ? count + 1 : 0;
    if (count >= need) return y - need + 1;
  }
  return -1;
}

/** Eje del tronco: el centro del tramo más ancho en la fila de la base donde es más angosto (cerca del pie). */
function trunkAxis(img) {
  let best = null;
  for (let y = Math.round(img.h * 0.55); y < img.h; y++) {
    const rs = runs(img, y);
    if (!rs.length) continue;
    const w = rs.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
    if (w[1] - w[0] < 14) continue;
    if (!best || w[1] - w[0] < best.w) best = { w: w[1] - w[0], cx: (w[0] + w[1]) / 2 };
  }
  return best.cx;
}

const outW = CW + 2 * PAD_X;
const outH = CH + 2 * PAD_Y;
const out = blank(outW * 4, outH * 2);
const log = [];

// Fila de arriba: el hueco está en el tronco.
for (let i = 0; i < 4; i++) {
  const info = fillGap(cells[i], GAP_TOP_ROW[0], GAP_TOP_ROW[1]);
  blit(out, cells[i], i * outW + PAD_X, PAD_Y);
  log.push(`cuadro ${i}: tronco rellenado (${info.n} filas, eje ${info.cx.toFixed(0)})`);
}

// Fila de abajo: copa prestada + tronco propio.
for (let i = 4; i < 8; i++) {
  const own = cells[i];
  const donor = cells[DONOR[i]];
  const axisOwn = trunkAxis(own);
  const axisDonor = trunkAxis(donor);
  // Dónde empieza el tronco liso: en el propio, debajo de la franja borrada; en el prestado, debajo de la copa.
  const j2 = plainTrunkFrom(own, GAP_BOTTOM_ROW[1] + 1, axisOwn, BLEND + 8) + 4;
  const j1 = plainTrunkFrom(donor, 150, axisDonor, BLEND + 8) + 4;
  if (j2 < 4 || j1 < 4) throw new Error(`cuadro ${i}: no encuentro un tramo de tronco liso (propio ${j2}, prestado ${j1})`);
  const sOwn = mainSpan(own, j2, axisOwn);
  const sDon = mainSpan(donor, j1, axisDonor);
  const dx = Math.round((sOwn.l + sOwn.r) / 2 - (sDon.l + sDon.r) / 2);
  const dy = j2 - j1;
  const cell = blank(outW, outH);
  // La copa prestada (hasta la unión), corrida para que su tronco calce con el propio.
  for (let y = 0; y < j1; y++) {
    for (let x = 0; x < CW; x++) {
      if (!opaque(donor, x, y)) continue;
      const s = (y * CW + x) * 4;
      const tx = x + dx + PAD_X;
      const ty = y + dy + PAD_Y;
      if (tx < 0 || ty < 0 || tx >= outW || ty >= outH) continue;
      const d = (ty * outW + tx) * 4;
      for (let c = 0; c < 4; c++) cell.data[d + c] = donor.data[s + c];
    }
  }
  // El tronco propio, de la unión para abajo (con todo lo que tenga a los costados: el gato, las hojas que caen).
  for (let y = j2 + BLEND; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      if (!opaque(own, x, y)) continue;
      const s = (y * CW + x) * 4;
      const d = ((y + PAD_Y) * outW + x + PAD_X) * 4;
      for (let c = 0; c < 4; c++) cell.data[d + c] = own.data[s + c];
    }
  }
  // La unión: de un tronco al otro, fundidos y con el ancho que va de uno al otro.
  for (let k = 0; k < BLEND; k++) {
    const t = (k + 0.5) / BLEND;
    const a = mainSpan(donor, j1 + k, axisDonor);
    const b = mainSpan(own, j2 + k, axisOwn);
    const l = lerp(a.l + dx, b.l, t);
    const r = lerp(a.r + dx, b.r, t);
    const w = smooth(t);
    for (let x = Math.round(l); x < Math.round(r); x++) {
      const u = (x + 0.5 - l) / (r - l);
      const p1 = sample(donor, j1 + k, a.l + u * (a.r - a.l) - 0.5);
      const p2 = sample(own, j2 + k, b.l + u * (b.r - b.l) - 0.5);
      put(cell, x + PAD_X, j2 + k + PAD_Y, [0, 1, 2, 3].map((c) => p1[c] * (1 - w) + p2[c] * w));
    }
  }
  blit(out, cell, (i - 4) * outW, outH);
  log.push(`cuadro ${i}: copa del cuadro ${DONOR[i]} (hasta su fila ${j1}) + tronco propio (desde la fila ${j2}), corrida ${dx}×${dy} px, anchos ${sDon.r - sDon.l}→${sOwn.r - sOwn.l} px`);
}

save(out, OUT);
console.log(log.join('\n'));
console.log(`${path.relative(ROOT, OUT)}: ${out.w}×${out.h} (8 cuadros de ${outW}×${outH}, 4 por fila)`);
