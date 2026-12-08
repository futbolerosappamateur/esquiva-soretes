// El logo de la portada, por capas, a partir del logo principal de plastilina
// (art/source/marca/logo-principal.png, 1254 × 1254, sin animar).
//
//   npm run logo                 → atlas del juego, capas de la portada y src/data/logoArt.json
//   npm run logo -- --debug      → además, imágenes de control en art/debug/logo/
//
// El dibujo viene quieto, así que se separan las piezas que se mueven y se
// animan encima de la placa, como el GIF de antes (art/source/logo.gif):
//   - el sorete salta, se aplasta y se estira;
//   - sus cuatro chispas amarillas crecen cuando salta;
//   - la luz del farol titila.
// El hueco que deja cada pieza se rellena con lo que la rodea (el azul del
// cartel, las baldosas), porque cuando el sorete salta se ve lo que tiene atrás.
// La animación va "de a saltos", a 12 cuadros por segundo, como el stop-motion:
// los pasos están en PASOS (abajo) y los usan el juego y la portada.
//
// Salidas:
//   public/assets/ui/logo-capas.webp|json   atlas del juego (el menú lo muestra de 104 u de alto)
//   src/data/logoArt.json                   dónde va cada pieza y los pasos de la animación
//   sitio/logo/*.webp + sitio/logo/logo.css la portada (las mismas capas, más grandes; el HTML va en sitio/index.html)
//   sitio/og-image.jpg                       la imagen para compartir (logo horizontal)
//   sitio/favicon-32.png, favicon-64.png, apple-touch-icon.png, icon-512.png (y en public/)
//
// WebP y JPEG los escribe Python con Pillow (si no está, quedan los PNG y avisa).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { load, save, blank, crop, over, resample, erode, dilate, feather, pack, phaserAtlas } from '../vehiculos/imagen.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEBUG = process.argv.includes('--debug');
const SRC = path.join(ROOT, 'art/source/marca');
const DBG = path.join(ROOT, 'art/debug/logo');

/** Alto del logo en el menú (unidades del juego), medido sobre el lienzo de 1254 px. */
const LOGO_UNITS = 104;
/** Escalas de salida: el juego (×6: 104 u → 624 px) y la portada (hasta 430 px CSS en pantallas ×2). */
const GAME_SCALE = 0.5;
const SITE_SCALE = 0.75;
/** Las piezas se recortan en múltiplos de 4 px: así caen en píxeles enteros a 0,5 y a 0,75. */
const GRID = 4;

/**
 * La animación, de a 12 pasos por segundo (stop-motion). Cada paso: cuánto sube
 * el sorete (`up`, en píxeles del lienzo original), cuánto se ensancha (`sx`) y
 * se estira (`sy`) desde la base, el tamaño de las chispas (`spark`) y la luz
 * del farol (`luz`: 1 prendido, menos es más tenue).
 */
const FPS = 12;
const PASOS = [
  { up: 0, sx: 1, sy: 1, spark: 1, luz: 1 },
  { up: 0, sx: 1, sy: 1, spark: 1, luz: 1 },
  { up: 0, sx: 1.01, sy: 0.99, spark: 1, luz: 0.72 },
  { up: 0, sx: 1, sy: 1, spark: 1, luz: 1 },
  { up: 0, sx: 1, sy: 1, spark: 1, luz: 1 },
  { up: 0, sx: 1.1, sy: 0.88, spark: 0.92, luz: 1 },
  { up: 14, sx: 0.93, sy: 1.1, spark: 1.12, luz: 1 },
  { up: 34, sx: 0.97, sy: 1.04, spark: 1.3, luz: 1 },
  { up: 40, sx: 1, sy: 1, spark: 1.34, luz: 0.86 },
  { up: 26, sx: 0.96, sy: 1.06, spark: 1.22, luz: 1 },
  { up: 0, sx: 1.14, sy: 0.85, spark: 1.08, luz: 1 },
  { up: 0, sx: 0.97, sy: 1.04, spark: 1, luz: 0.6 },
  { up: 0, sx: 1.02, sy: 0.98, spark: 1, luz: 1 },
  { up: 0, sx: 1, sy: 1, spark: 1, luz: 1 },
  { up: 0, sx: 1, sy: 1, spark: 1, luz: 0.8 },
  { up: 0, sx: 1, sy: 1, spark: 1, luz: 1 },
];

/** La sombra de apoyo: entera con el sorete en el piso; más chica y más clara cuanto más sube. */
const UP_MAX = Math.max(...PASOS.map((p) => p.up));
const sombraScale = (p) => 1 - (0.28 * p.up) / UP_MAX;
const sombraAlpha = (p) => 1 - (0.45 * p.up) / UP_MAX;

// ------------------------------------------------------------------ colores

function hsv(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max / 255];
}

/** Máscara (1 = sí) de los píxeles opacos de la caja que cumplen `test(h, s, v)`. */
function colorMask(img, box, test) {
  const m = new Uint8Array(img.w * img.h);
  for (let y = box.y0; y < box.y1; y++) {
    for (let x = box.x0; x < box.x1; x++) {
      const i = (y * img.w + x) * 4;
      if (img.data[i + 3] < 200) continue;
      const [h, s, v] = hsv(img.data[i], img.data[i + 1], img.data[i + 2]);
      if (test(h, s, v)) m[y * img.w + x] = 1;
    }
  }
  return m;
}

// ------------------------------------------------------------------ máscaras

/** Componentes conexas (8 vecinos) de una máscara: etiquetas, área, caja y centro. */
function labels(mask, w, h) {
  const label = new Int32Array(w * h);
  const comps = [];
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || label[start]) continue;
    const c = { id: comps.length + 1, area: 0, x0: w, y0: h, x1: -1, y1: -1, sx: 0, sy: 0 };
    label[start] = c.id;
    stack.push(start);
    while (stack.length) {
      const j = stack.pop();
      const x = j % w;
      const y = (j - x) / w;
      c.area++;
      c.sx += x;
      c.sy += y;
      if (x < c.x0) c.x0 = x;
      if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y;
      if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const k = ny * w + nx;
          if (mask[k] && !label[k]) {
            label[k] = c.id;
            stack.push(k);
          }
        }
      }
    }
    c.cx = c.sx / c.area;
    c.cy = c.sy / c.area;
    comps.push(c);
  }
  return { label, comps };
}

function only(label, id) {
  const out = new Uint8Array(label.length);
  for (let i = 0; i < label.length; i++) if (label[i] === id) out[i] = 1;
  return out;
}

/** Tapa los agujeros (los ojos y la boca del sorete): lo que no se alcanza desde afuera de su caja. */
function fillHoles(mask, w, h) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i]) continue;
    const x = i % w;
    const y = (i - x) / w;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const out = Uint8Array.from(mask);
  if (x1 < 0) return out;
  // Se inunda desde el marco de la caja (agrandada un píxel); lo que no se alcanza es agujero.
  x0 = Math.max(0, x0 - 1);
  y0 = Math.max(0, y0 - 1);
  x1 = Math.min(w - 1, x1 + 1);
  y1 = Math.min(h - 1, y1 + 1);
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array((x1 - x0 + 1) * (y1 - y0 + 1));
  let top = 0;
  const push = (j) => {
    if (!seen[j] && !mask[j]) {
      seen[j] = 1;
      stack[top++] = j;
    }
  };
  for (let x = x0; x <= x1; x++) {
    push(y0 * w + x);
    push(y1 * w + x);
  }
  for (let y = y0; y <= y1; y++) {
    push(y * w + x0);
    push(y * w + x1);
  }
  while (top) {
    const j = stack[--top];
    const x = j % w;
    const y = (j - x) / w;
    if (x > x0) push(j - 1);
    if (x < x1) push(j + 1);
    if (y > y0) push(j - w);
    if (y < y1) push(j + w);
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!mask[y * w + x] && !seen[y * w + x]) out[y * w + x] = 1;
  return out;
}

/**
 * Recorta cada fila a lo ancho de la vecina (± `margin`), desde la fila más
 * ancha de la mitad de abajo hacia arriba y hacia abajo: corta lo que se pega
 * de costado (la sombra del arco que toca la punta del sorete, una junta de
 * las baldosas), porque el sorete se angosta hacia la punta y hacia la base.
 */
function clipRows(mask, w, h, margin) {
  const ext = [];
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < h; y++) {
    let l = -1;
    let r = -1;
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (l < 0) l = x;
      r = x;
    }
    ext[y] = l < 0 ? null : [l, r];
    if (l >= 0) {
      if (top < 0) top = y;
      bottom = y;
    }
  }
  let widest = -1;
  for (let y = Math.round(top + (bottom - top) * 0.4); y <= bottom; y++) {
    if (ext[y] && (widest < 0 || ext[y][1] - ext[y][0] > ext[widest][1] - ext[widest][0])) widest = y;
  }
  const out = new Uint8Array(w * h);
  const keepRow = (y, l, r) => {
    let l2 = w;
    let r2 = -1;
    for (let x = Math.max(0, l); x <= Math.min(w - 1, r); x++) {
      if (!mask[y * w + x]) continue;
      out[y * w + x] = 1;
      if (x < l2) l2 = x;
      if (x > r2) r2 = x;
    }
    return r2 < 0 ? null : [l2, r2];
  };
  const start = keepRow(widest, ext[widest][0], ext[widest][1]);
  let prev = start;
  for (let y = widest - 1; y >= 0 && prev; y--) prev = keepRow(y, prev[0] - margin, prev[1] + margin);
  prev = start;
  for (let y = widest + 1; y < h && prev; y++) prev = keepRow(y, prev[0] - margin, prev[1] + margin);
  return out;
}

/** Desenfoque de caja (dos pasadas) de un mapa de 0 a 1. */
function blurMap(map, w, h, r) {
  let cur = Float32Array.from(map);
  for (let pass = 0; pass < 2; pass++) {
    const tmp = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0;
        let n = 0;
        for (let k = -r; k <= r; k++) {
          const xx = x + k;
          if (xx < 0 || xx >= w) continue;
          s += cur[y * w + xx];
          n++;
        }
        tmp[y * w + x] = s / n;
      }
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0;
        let n = 0;
        for (let k = -r; k <= r; k++) {
          const yy = y + k;
          if (yy < 0 || yy >= h) continue;
          s += tmp[yy * w + x];
          n++;
        }
        out[y * w + x] = s / n;
      }
    }
    cur = out;
  }
  return cur;
}

const largest = (mask, w, h) => {
  const { label, comps } = labels(mask, w, h);
  if (!comps.length) return null;
  const c = comps.reduce((a, b) => (b.area > a.area ? b : a));
  return { mask: only(label, c.id), comp: c };
};

/** Caja de una máscara, agrandada `pad` y alineada a la grilla. */
function maskBox(mask, w, h, pad) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  x0 = Math.floor((x0 - pad) / GRID) * GRID;
  y0 = Math.floor((y0 - pad) / GRID) * GRID;
  x1 = Math.ceil((x1 + 1 + pad) / GRID) * GRID;
  y1 = Math.ceil((y1 + 1 + pad) / GRID) * GRID;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// ------------------------------------------------------------------ piezas

/**
 * Recorta una pieza con su máscara: borde suave hacia adentro y el color del
 * borde tomado del interior (sin restos del azul o de las baldosas de atrás).
 */
function cutPiece(img, mask, box, soft) {
  const out = crop(img, box.x, box.y, box.w, box.h);
  const m = new Uint8Array(box.w * box.h);
  for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) m[y * box.w + x] = mask[(box.y + y) * img.w + box.x + x];
  const alpha = feather(m, box.w, box.h, soft);
  // Color del borde: se propaga desde el interior, anillo por anillo.
  let known = erode(m, box.w, box.h, soft + 1);
  const target = dilate(m, box.w, box.h, 1);
  for (let pass = 0; pass < soft + 3; pass++) {
    const next = Uint8Array.from(known);
    const src = Uint8ClampedArray.from(out.data);
    for (let y = 0; y < box.h; y++) {
      for (let x = 0; x < box.w; x++) {
        const i = y * box.w + x;
        if (known[i] || !target[i]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= box.w || ny >= box.h || !known[ny * box.w + nx]) continue;
            const j = (ny * box.w + nx) * 4;
            r += src[j];
            g += src[j + 1];
            b += src[j + 2];
            n++;
          }
        }
        if (!n) continue;
        // Mitad del color propio y mitad del interior: conserva el sombreado del borde.
        const k = i * 4;
        out.data[k] = (out.data[k] + r / n) / 2;
        out.data[k + 1] = (out.data[k + 1] + g / n) / 2;
        out.data[k + 2] = (out.data[k + 2] + b / n) / 2;
        next[i] = 1;
      }
    }
    known = next;
  }
  for (let i = 0; i < box.w * box.h; i++) out.data[i * 4 + 3] = Math.round(out.data[i * 4 + 3] * alpha[i]);
  return out;
}

/**
 * Línea que sigue un borde del dibujo de columna en columna (el borde de abajo
 * del arco del cartel, el borde de la vereda): `find(x)` da la fila del borde
 * en esa columna o null si no se ve (lo tapa el hueco). Las columnas tapadas se
 * completan uniendo las vecinas con una recta.
 */
function traceEdge(w, x0, x1, find) {
  const ys = new Float32Array(w).fill(NaN);
  for (let x = x0; x <= x1; x++) {
    const y = find(x);
    if (y != null) ys[x] = y;
  }
  let last = -1;
  for (let x = x0; x <= x1; x++) {
    if (Number.isNaN(ys[x])) continue;
    if (last >= 0 && x - last > 1) for (let k = last + 1; k < x; k++) ys[k] = ys[last] + ((ys[x] - ys[last]) * (k - last)) / (x - last);
    last = x;
  }
  // Los extremos sin dato toman el último valor conocido.
  const first = ys.findIndex((v) => !Number.isNaN(v));
  for (let x = 0; x < w; x++) if (Number.isNaN(ys[x])) ys[x] = x < first ? ys[first] : ys[last];
  return ys;
}

/**
 * Rellena el hueco del sorete con lo que tiene a los costados, como en un
 * espejo, pero siguiendo los bordes del dibujo: cada píxel se copia de la
 * columna espejada a la misma distancia del borde del arco (arriba) o del borde
 * de la vereda (abajo). Así el arco y el pie del cartel siguen derechos aunque
 * sean curvos, y las baldosas siguen sus filas. Las dos mitades se mezclan en
 * el medio.
 */
function curveFill(img, hole, arc, pave, valid) {
  const { w, h } = img;
  const src = Uint8ClampedArray.from(img.data);
  const inHole = (x, y) => x < 0 || x >= w || y < 0 || y >= h || hole[y * w + x] === 1;
  const left = [];
  // Las baldosas (debajo del borde de la vereda) se copian corridas de costado, todas con el
  // mismo corrimiento: así las filas y las juntas siguen derechas (el espejo las curvaba).
  let shift = 0;
  for (let y = 0; y < h; y++) {
    let a = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && hole[y * w + x] && y >= pave[x];
      if (on && a < 0) a = x;
      if (!on && a >= 0) {
        shift = Math.max(shift, x - a + 6);
        a = -1;
      }
    }
  }
  // Distancia (en píxeles, hasta 8) de cada píxel del hueco a su borde: cerca del borde, lo
  // copiado se mezcla con lo que había, así no queda un corte recto.
  const depth = new Uint8Array(w * h);
  {
    let cur = hole;
    for (let k = 1; k <= 8; k++) {
      cur = erode(cur, w, h, 1);
      for (let i = 0; i < w * h; i++) if (cur[i]) depth[i] = k;
    }
  }
  // El color medio de las baldosas de alrededor y el de las copiadas, para igualarlos.
  const around = [0, 0, 0, 0];
  const copied = [0, 0, 0, 0];
  const pavePicks = [];
  for (let y = 0; y < h; y++) {
    const run = [];
    for (let x = 0; x < w; x++) if (hole[y * w + x] && y >= pave[x]) run.push(x);
    if (!run.length) continue;
    const ok = (sx) => sx >= 0 && sx < w && !hole[y * w + sx] && valid(sx, y, true);
    const side = run.every((x) => ok(x - shift)) ? -1 : run.every((x) => ok(x + shift)) ? 1 : 0;
    for (const x of run) {
      const sx = side ? x + side * shift : ok(x - shift) ? x - shift : ok(x + shift) ? x + shift : -1;
      const di = (y * w + x) * 4;
      if (sx < 0) {
        left.push(y * w + x);
        img.data[di + 3] = 0;
        continue;
      }
      const si = (y * w + sx) * 4;
      pavePicks.push([di, si, depth[y * w + x]]);
      for (let k = 0; k < 3; k++) copied[k] += src[si + k];
      copied[3]++;
    }
    // Las baldosas de al lado del hueco (hasta 10 px), en esta fila.
    for (const x of [run[0] - 10, run[run.length - 1] + 1]) {
      for (let xx = x; xx < x + 10; xx++) {
        if (!ok(xx)) continue;
        for (let k = 0; k < 3; k++) around[k] += src[(y * w + xx) * 4 + k];
        around[3]++;
      }
    }
  }
  const offset = [0, 1, 2].map((k) => (around[3] && copied[3] ? around[k] / around[3] - copied[k] / copied[3] : 0));
  for (const [di, si, d] of pavePicks) {
    const t = Math.min(1, d / 8);
    for (let k = 0; k < 3; k++) img.data[di + k] = (src[si + k] + offset[k]) * t + src[di + k] * (1 - t);
    img.data[di + 3] = 255;
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!hole[y * w + x] || y >= pave[x]) continue;
      // El azul del cartel (y el arco): espejo alineado con el borde del arco.
      const ref = arc;
      const d = y - ref[x];
      const rowAt = (xx) => Math.round(ref[xx] + d);
      // Borde del hueco a cada lado, en la fila alineada con la línea de referencia.
      let a = x;
      while (a >= 0 && inHole(a, rowAt(Math.max(0, a)))) a--;
      let b = x;
      while (b < w && inHole(b, rowAt(Math.min(w - 1, b)))) b++;
      const pick = (sx) => {
        if (sx < 0 || sx >= w) return -1;
        const sy = rowAt(sx);
        if (sy < 0 || sy >= h || sy >= pave[sx] || hole[sy * w + sx] || !valid(sx, sy, false)) return -1;
        return (sy * w + sx) * 4;
      };
      const l = a >= 0 ? pick(a - (x - a)) : -1;
      const r = b < w ? pick(b + (b - x)) : -1;
      const di = (y * w + x) * 4;
      if (l < 0 && r < 0) {
        left.push(y * w + x);
        continue;
      }
      // Peso de la derecha según la distancia a cada borde, con una mezcla corta en el medio.
      const f = (x - a) / Math.max(1, b - a);
      let t = Math.min(1, Math.max(0, (f - 0.4) / 0.2));
      if (l < 0) t = 1;
      if (r < 0) t = 0;
      for (let k = 0; k < 3; k++) img.data[di + k] = (l < 0 ? 0 : src[l + k]) * (1 - t) + (r < 0 ? 0 : src[r + k]) * t;
      img.data[di + 3] = 255;
    }
  }
  // Lo que quedó sin fuente: promedio de los vecinos ya rellenos, de afuera hacia adentro.
  const pending = new Uint8Array(w * h);
  for (const i of left) pending[i] = 1;
  let rest = left;
  for (let pass = 0; pass < 40 && rest.length; pass++) {
    const done = [];
    const still = [];
    for (const i of rest) {
      const x = i % w;
      const y = (i - x) / w;
      const acc = [0, 0, 0];
      let cnt = 0;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const j = (y + dy) * w + x + dx;
        if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h || pending[j] || img.data[j * 4 + 3] !== 255) continue;
        for (let k = 0; k < 3; k++) acc[k] += img.data[j * 4 + k];
        cnt++;
      }
      if (!cnt) {
        still.push(i);
        continue;
      }
      for (let k = 0; k < 3; k++) img.data[i * 4 + k] = acc[k] / cnt;
      img.data[i * 4 + 3] = 255;
      done.push(i);
    }
    for (const i of done) pending[i] = 0;
    rest = still;
  }
  return rest.length;
}

/**
 * Le pega a una pieza su sombra sobre el cartel: la silueta desenfocada, corrida
 * `dx`, `dy` (la luz viene de arriba a la izquierda), debajo del dibujo.
 */
function withShadow(piece, mask, box, { blur, dx, dy, alpha }) {
  const local = new Float32Array(box.w * box.h);
  for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) local[y * box.w + x] = mask[(box.y + y) * W + box.x + x];
  const soft = blurMap(local, box.w, box.h, blur);
  const out = blank(box.w, box.h);
  for (let y = 0; y < box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      const sx = x - dx;
      const sy = y - dy;
      if (sx < 0 || sy < 0) continue;
      out.data.set([12, 12, 26, Math.round(255 * alpha * soft[sy * box.w + sx])], (y * box.w + x) * 4);
    }
  }
  over(out, piece, 0, 0);
  return out;
}

// ------------------------------------------------------------------ dibujos hechos acá

/** Mancha suave (la sombra del sorete o el brillo del farol): elipse con borde difuso. */
function softEllipse(w, h, rgb, alpha, inner) {
  const img = blank(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - w / 2) / (w / 2);
      const dy = (y + 0.5 - h / 2) / (h / 2);
      const r = Math.hypot(dx, dy);
      if (r >= 1) continue;
      const t = r <= inner ? 1 : 1 - (r - inner) / (1 - inner);
      const k = (y * w + x) * 4;
      img.data[k] = rgb[0];
      img.data[k + 1] = rgb[1];
      img.data[k + 2] = rgb[2];
      img.data[k + 3] = Math.round(255 * alpha * t * t * (3 - 2 * t));
    }
  }
  return img;
}

// ------------------------------------------------------------------ salida

const python = (() => {
  for (const cmd of ['python', 'python3', 'py']) {
    const r = spawnSync(cmd, ['-c', 'import PIL'], { encoding: 'utf8' });
    if (r.status === 0) return cmd;
  }
  return null;
})();

/**
 * PNG → WebP o JPEG con Pillow, todos juntos al final (arrancar Python tarda).
 * Sin Pillow quedan los PNG y avisa.
 */
const encodeJobs = [];
function encode(pngFile, outFile, quality) {
  encodeJobs.push([pngFile, outFile, quality]);
  return !!python;
}
function runEncodes() {
  if (!encodeJobs.length) return;
  if (!python) {
    for (const [png, out] of encodeJobs) console.warn(`  Sin Python + Pillow: queda ${path.relative(ROOT, png)} (pasalo a ${path.extname(out)} a mano).`);
    return;
  }
  const code = [
    'import sys, json',
    'from PIL import Image',
    'for png, out, q in json.loads(sys.stdin.read()):',
    '    im = Image.open(png)',
    "    if out.endswith('.jpg'): im.convert('RGB').save(out, 'JPEG', quality=q, optimize=True, progressive=True)",
    // method 6 con el alfa sin pérdida tarda un minuto por imagen y pesa casi lo mismo: method 4.
    "    else: im.save(out, 'WEBP', quality=q, method=4, alpha_quality=100)",
  ].join('\n');
  const r = spawnSync(python, ['-c', code], { input: JSON.stringify(encodeJobs), encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`No se pudieron escribir los WebP/JPEG: ${r.stderr}`);
  for (const [png] of encodeJobs) fs.rmSync(png);
}

const kb = (file) => `${Math.round(fs.statSync(file).size / 1024)} KB`;

// ================================================================== proceso

const logo = load(path.join(SRC, 'logo-principal.png'));
const { w: W, h: H } = logo;
if (W !== 1254 || H !== 1254) console.warn(`Ojo: el logo mide ${W}×${H} (se esperaba 1254×1254): revisá las cajas de búsqueda.`);

// Limpieza: la bruma del "quitar fondo" (alfa 1 a 15) se borra y el interior, que vino con
// alfa 250-253, queda opaco del todo.
for (let i = 3; i < logo.data.length; i += 4) {
  if (logo.data[i] < 16) logo.data[i - 3] = logo.data[i - 2] = logo.data[i - 1] = logo.data[i] = 0;
  else if (logo.data[i] >= 232) logo.data[i] = 255;
}

// --- El sorete: marrón, en la parte de abajo del centro, con los ojos y la boca adentro.
const SORETE_BOX = { x0: 430, y0: 760, x1: 870, y1: 1110 };
// Marrón bien saturado: las baldosas (rosadas y grises) quedan afuera; la sombra del arco, que
// también es marrón, se corta después por las filas (clipRows).
const brown = colorMask(logo, SORETE_BOX, (h, s, v) => (h <= 30 || h >= 335) && s >= 0.45 && v >= 0.06 && v <= 0.95);
let sorete = largest(brown, W, H);
if (!sorete) throw new Error('No encontré el sorete.');
let soreteMask = clipRows(fillHoles(sorete.mask, W, H), W, H, 3);
// En la punta, el sorete toca la sombra del arco (marrón claro, más amarillenta que el sorete):
// en los 40 px de arriba sólo queda el marrón del sorete.
{
  const top = sorete.comp.y0;
  for (let y = top; y < top + 40; y++) {
    for (let x = SORETE_BOX.x0; x < SORETE_BOX.x1; x++) {
      const i = y * W + x;
      if (!soreteMask[i]) continue;
      const [h] = hsv(logo.data[i * 4], logo.data[i * 4 + 1], logo.data[i * 4 + 2]);
      if (h > 23.5 && h < 335) soreteMask[i] = 0;
    }
  }
}
soreteMask = dilate(erode(fillHoles(soreteMask, W, H), W, H, 1), W, H, 1);
sorete = largest(soreteMask, W, H);
soreteMask = fillHoles(sorete.mask, W, H);
const sc = sorete.comp;
console.log(`Sorete: ${sc.x1 - sc.x0 + 1}×${sc.y1 - sc.y0 + 1} px en (${sc.x0}, ${sc.y0}).`);

// --- Las chispas: las cuatro manchas amarillas a los costados del sorete.
const SPARK_BOX = { x0: 380, y0: 820, x1: 920, y1: 990 };
const yellow = colorMask(logo, SPARK_BOX, (h, s, v) => h >= 34 && h <= 62 && s >= 0.45 && v >= 0.5);
const nearSorete = dilate(soreteMask, W, H, 2);
for (let i = 0; i < yellow.length; i++) if (nearSorete[i]) yellow[i] = 0;
const sparkComps = labels(yellow, W, H);
const sparks = sparkComps.comps
  .filter((c) => c.area >= 120)
  .sort((a, b) => b.area - a.area)
  .slice(0, 4)
  .sort((a, b) => a.cx - b.cx || a.cy - b.cy);
if (sparks.length !== 4) console.warn(`Ojo: encontré ${sparks.length} chispas (se esperaban 4).`);
const sparkMasks = sparks.map((c) => fillHoles(only(sparkComps.label, c.id), W, H));
console.log(`Chispas: ${sparks.map((c) => `${c.area} px en (${Math.round(c.cx)}, ${Math.round(c.cy)})`).join(', ')}.`);

// --- La luz del farol: lo amarillo y muy claro de la cabeza del farol.
const LAMP_BOX = { x0: 850, y0: 160, x1: 1130, y1: 420 };
const bright = colorMask(logo, LAMP_BOX, (h, s, v) => h >= 28 && h <= 70 && s >= 0.2 && v >= 0.86);
const bulb = largest(bright, W, H);
if (!bulb) throw new Error('No encontré la luz del farol.');
const bc = bulb.comp;
// Centro del brillo: lo más claro de la luz (el reflejo en el poste no lo corre).
{
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let i = 0; i < bulb.mask.length; i++) {
    if (!bulb.mask[i]) continue;
    const [, , v] = hsv(logo.data[i * 4], logo.data[i * 4 + 1], logo.data[i * 4 + 2]);
    if (v < 0.96) continue;
    sx += i % W;
    sy += Math.floor(i / W);
    n++;
  }
  if (n) {
    bc.cx = sx / n;
    bc.cy = sy / n;
  }
}
const bulbR = Math.sqrt(bc.area / Math.PI);
console.log(`Farol: luz de ${bc.x1 - bc.x0 + 1}×${bc.y1 - bc.y0 + 1} px, centro (${Math.round(bc.cx)}, ${Math.round(bc.cy)}).`);

// --- La placa: el logo sin el sorete ni las chispas, con los huecos rellenos.
const plate = { w: W, h: H, data: Uint8ClampedArray.from(logo.data) };
// Hueco de cada chispa: la chispa con su borde anaranjado y su sombra sobre el azul. Lo único
// que hay cerca es el arco del cartel (crema): eso no se toca.
const sparkHoles = sparkMasks.map((m) => {
  const big = dilate(m, W, H, 10);
  const out = new Uint8Array(W * H);
  for (let i = 0; i < out.length; i++) {
    if (!big[i] || soreteMask[i]) continue;
    const [h, s, v] = hsv(logo.data[i * 4], logo.data[i * 4 + 1], logo.data[i * 4 + 2]);
    if (h >= 15 && h <= 45 && s < 0.5 && v > 0.7) continue;
    out[i] = 1;
  }
  return out;
});
// Un solo hueco (el sorete y las cuatro chispas), rellenado siguiendo el borde de abajo del arco
// del cartel y el borde de la vereda.
// Del sorete se saca también su sombra sobre el azul del cartel (un anillo de 14 px de azul
// oscuro alrededor): si quedara en la placa, se vería doble cuando salta. El sorete la lleva
// pegada (ver soretePiece). Sobre las baldosas alcanza con el borde.
const soreteNear = dilate(soreteMask, W, H, 4);
const soreteFar = dilate(soreteMask, W, H, 14);
const soreteHole = new Uint8Array(W * H);
for (let i = 0; i < soreteHole.length; i++) {
  if (soreteNear[i]) soreteHole[i] = 1;
  else if (soreteFar[i] && Math.floor(i / W) < 966) {
    const [h, s, v] = hsv(logo.data[i * 4], logo.data[i * 4 + 1], logo.data[i * 4 + 2]);
    if ((h >= 190 && h <= 265 && s >= 0.2) || v < 0.25) soreteHole[i] = 1;
  } else if (soreteFar[i]) {
    // Sobre las baldosas también se va la sombra de apoyo: la pone el juego (la mancha "sombra").
    soreteHole[i] = 1;
  }
}
const holes = Uint8Array.from(soreteHole);
sparkHoles.forEach((m) => {
  for (let i = 0; i < m.length; i++) if (m[i]) holes[i] = 1;
});
const isNavy = (i) => {
  const [h, s, v] = hsv(logo.data[i * 4], logo.data[i * 4 + 1], logo.data[i * 4 + 2]);
  return h >= 190 && h <= 265 && s >= 0.2 && v < 0.62;
};
const nearHole = (x, y0, y1) => {
  for (let y = y0; y <= y1; y++) if (holes[y * W + x]) return true;
  return false;
};
const SPAN = { x0: sc.x0 - 90, x1: sc.x1 + 90 };
// Las dos líneas se buscan desde el azul del pie del cartel, atravesando los huecos: hacia arriba
// hasta el arco y hacia abajo hasta la vereda (arriba del arco hay otras tiras crema, las del
// título, por eso no se busca desde arriba). Donde el borde toca un hueco no se sabe dónde está y
// se completa con las columnas vecinas.
const NAVY_START = 950;
const passable = (i) => holes[i] === 1 || isNavy(i);
const arcEdge = traceEdge(W, SPAN.x0, SPAN.x1, (x) => {
  if (!passable(NAVY_START * W + x)) return null;
  let y = NAVY_START;
  while (y > 760 && passable((y - 1) * W + x)) y--;
  return y > 760 && !nearHole(x, y - 4, y + 3) ? y : null;
});
const paveEdge = traceEdge(W, SPAN.x0, SPAN.x1, (x) => {
  if (!passable(NAVY_START * W + x)) return null;
  let y = NAVY_START;
  while (y < 1060 && passable((y + 1) * W + x)) y++;
  return y < 1060 && !nearHole(x, y - 3, y + 6) ? y + 1 : null;
});
if (DEBUG) {
  const cols = [SPAN.x0, 420, 470, 560, Math.round((sc.x0 + sc.x1) / 2), 720, 800, 850, SPAN.x1];
  console.log(`  arco: ${cols.map((x) => `${x}→${Math.round(arcEdge[x])}`).join(' ')}`);
  console.log(`  vereda: ${cols.map((x) => `${x}→${Math.round(paveEdge[x])}`).join(' ')}`);
}
const isPavement = (i) => {
  const [h, s] = hsv(logo.data[i * 4], logo.data[i * 4 + 1], logo.data[i * 4 + 2]);
  return (h <= 35 || h >= 320) && s < 0.46;
};
const unfilled = curveFill(plate, holes, arcEdge, paveEdge, (x, y, pavement) => {
  const i = y * W + x;
  if (logo.data[i * 4 + 3] !== 255) return false;
  if (pavement) return isPavement(i);
  // Debajo del arco sólo sirve el azul (o su sombra): nada de restos amarillos de las chispas.
  return y < arcEdge[x] || isNavy(i) || hsv(logo.data[i * 4], logo.data[i * 4 + 1], logo.data[i * 4 + 2])[2] < 0.22;
});
if (unfilled) console.warn(`Ojo: ${unfilled} píxeles de los huecos quedaron sin rellenar.`);

// --- Recortes de las piezas (del logo original, no de la placa).
// El sorete con su sombra pegada (desenfocada, un poco abajo a la derecha), como en el dibujo.
const soreteBox = maskBox(soreteMask, W, H, 16);
const soretePiece = withShadow(cutPiece(logo, soreteMask, soreteBox, 2), soreteMask, soreteBox, { blur: 6, dx: 2, dy: 5, alpha: 0.5 });
// Las chispas llevan su sombrita (desenfocada, abajo a la derecha): se mueve con ellas.
const SPARK_PAD = 8;
const sparkBoxes = sparkMasks.map((m) => {
  const b = maskBox(m, W, H, 3);
  return { x: b.x - SPARK_PAD, y: b.y - SPARK_PAD, w: b.w + 2 * SPARK_PAD, h: b.h + 2 * SPARK_PAD };
});
const sparkPieces = sparkMasks.map((m, k) => withShadow(cutPiece(logo, m, sparkBoxes[k], 1), m, sparkBoxes[k], { blur: 3, dx: 2, dy: 4, alpha: 0.5 }));

// El farol tenue: la luz oscurecida, sólo donde brilla (la cabeza del farol no cambia).
const bulbBox = maskBox(dilate(bulb.mask, W, H, 10), W, H, 0);
const dim = crop(logo, bulbBox.x, bulbBox.y, bulbBox.w, bulbBox.h);
for (let i = 0; i < bulbBox.w * bulbBox.h; i++) {
  const k = i * 4;
  const [, , v] = hsv(dim.data[k], dim.data[k + 1], dim.data[k + 2]);
  const t = Math.min(1, Math.max(0, (v - 0.5) / 0.38));
  const a = (dim.data[k + 3] / 255) * t * t * (3 - 2 * t);
  dim.data[k] *= 0.58;
  dim.data[k + 1] *= 0.5;
  dim.data[k + 2] *= 0.42;
  dim.data[k + 3] = Math.round(255 * a);
}

// El brillo del farol y la sombra del sorete, dibujados acá.
const glowR = Math.round(bulbR * 2.8);
const glow = softEllipse(glowR * 2, glowR * 2, [255, 214, 120], 0.55, 0.12);
// La sombra de apoyo del sorete: tan ancha como su base, siempre a la vista (cuando salta se
// achica y se aclara).
const shadowW = Math.round((sc.x1 - sc.x0 + 1) * 1.04);
const shadow = softEllipse(shadowW, Math.round(shadowW * 0.2), [26, 16, 22], 0.62, 0.4);

// --- Medidas (en píxeles del lienzo original) para el juego y la portada.
const soreteBase = { x: (sc.x0 + sc.x1 + 1) / 2, y: sc.y1 + 1 };
const layout = {
  canvas: { w: W, h: H },
  sorete: { box: soreteBox, base: soreteBase },
  chispas: sparkBoxes.map((b, k) => ({ box: b, centro: { x: sparks[k].cx, y: sparks[k].cy }, lado: sparks[k].cx < soreteBase.x ? -1 : 1 })),
  farolTenue: { box: bulbBox },
  brillo: { centro: { x: bc.cx, y: bc.cy }, r: glowR },
  sombra: { centro: { x: soreteBase.x, y: soreteBase.y - shadow.h * 0.12 }, w: shadow.w, h: shadow.h },
};

// ================================================================== juego

function scaled(img, s) {
  return resample(img, s);
}

const g = GAME_SCALE;
const frames = [
  { name: 'placa', img: scaled(plate, g) },
  { name: 'sorete', img: scaled(soretePiece, g) },
  ...sparkPieces.map((p, k) => ({ name: `chispa${k}`, img: scaled(p, g) })),
  { name: 'farol-tenue', img: scaled(dim, g) },
  { name: 'brillo', img: scaled(glow, g) },
  { name: 'sombra', img: scaled(shadow, g) },
];
const { atlas, rects } = pack(frames, 1024, 2);
const uiDir = path.join(ROOT, 'public/assets/ui');
const atlasPng = path.join(uiDir, 'logo-capas.png');
save(atlas, atlasPng);
const atlasWebp = path.join(uiDir, 'logo-capas.webp');
const webpOk = encode(atlasPng, atlasWebp, 90);
const atlasJson = phaserAtlas(webpOk ? 'logo-capas.webp' : 'logo-capas.png', atlas, rects, LOGO_UNITS / (W * g));
fs.writeFileSync(path.join(uiDir, 'logo-capas.json'), JSON.stringify(atlasJson, null, 1) + '\n');

// Dónde va cada pieza, en unidades del juego desde la esquina de arriba a la izquierda del lienzo.
const u = LOGO_UNITS / W;
const round = (v) => Math.round(v * 1000) / 1000;
const data = {
  note: 'Generado por scripts/logo/capas-logo.mjs (npm run logo). Medidas en unidades del juego desde la esquina del lienzo del logo.',
  size: { w: round(W * u), h: round(H * u) },
  fps: FPS,
  // x, y: dónde va el punto de apoyo de cada pieza; ox, oy: ese punto dentro de su cuadro (fracción).
  sorete: {
    x: round(soreteBase.x * u),
    y: round(soreteBase.y * u),
    ox: round((soreteBase.x - soreteBox.x) / soreteBox.w),
    oy: round((soreteBase.y - soreteBox.y) / soreteBox.h),
  },
  chispas: layout.chispas.map((c) => ({
    x: round(c.centro.x * u),
    y: round(c.centro.y * u),
    ox: round((c.centro.x - c.box.x) / c.box.w),
    oy: round((c.centro.y - c.box.y) / c.box.h),
    lado: c.lado,
  })),
  farolTenue: { x: round(bulbBox.x * u), y: round(bulbBox.y * u) },
  brillo: { x: round(bc.cx * u), y: round(bc.cy * u) },
  sombra: { x: round(layout.sombra.centro.x * u), y: round(layout.sombra.centro.y * u) },
  pasos: PASOS.map((p) => ({ ...p, up: round(p.up * u), sombra: round(sombraScale(p)), sombraAlfa: round(sombraAlpha(p)) })),
};
fs.writeFileSync(path.join(ROOT, 'src/data/logoArt.json'), JSON.stringify(data, null, 2) + '\n');

// ================================================================== portada

const siteDir = path.join(ROOT, 'sitio/logo');
fs.mkdirSync(siteDir, { recursive: true });
const sv = SITE_SCALE;
const sitePieces = [
  ['placa', plate],
  ['sorete', soretePiece],
  ...sparkPieces.map((p, k) => [`chispa${k}`, p]),
  ['farol-tenue', dim],
];
for (const [name, img] of sitePieces) {
  const png = path.join(siteDir, `${name}.png`);
  save(scaled(img, sv), png);
  encode(png, path.join(siteDir, `${name}.webp`), name === 'placa' ? 86 : 90);
}
const ext = python ? 'webp' : 'png';

// CSS: posiciones en % del lienzo y la animación de a pasos (step-end), igual que en el juego.
const pct = (v, total) => `${round((v / total) * 100)}%`;
const box = (b) => `left: ${pct(b.x, W)}; top: ${pct(b.y, H)}; width: ${pct(b.w, W)};`;
const step = 100 / PASOS.length;
const keyframes = (fn) => PASOS.map((p, k) => `  ${round(k * step)}% { ${fn(p)} }`).join('\n');
const soreteH = soreteBox.h;
const baseOffset = soreteBox.y + soreteBox.h - soreteBase.y; // margen debajo de la base
const css = `/* Generado por scripts/logo/capas-logo.mjs (npm run logo): no editar a mano. */
.logo { position: relative; aspect-ratio: ${W} / ${H}; }
.logo img { position: absolute; display: block; height: auto; pointer-events: none; user-select: none; }
.logo .placa { left: 0; top: 0; width: 100%; }
.logo .sorete { ${box(soreteBox)} transform-origin: 50% ${pct(soreteBox.h - baseOffset, soreteBox.h)}; animation: logo-sorete ${round(PASOS.length / FPS)}s step-end infinite; }
${layout.chispas.map((c, k) => `.logo .chispa${k} { ${box(c.box)} transform-origin: ${pct(c.centro.x - c.box.x, c.box.w)} ${pct(c.centro.y - c.box.y, c.box.h)}; animation: logo-chispa${c.lado < 0 ? 'i' : 'd'} ${round(PASOS.length / FPS)}s step-end infinite; }`).join('\n')}
.logo .farol-tenue { ${box(bulbBox)} opacity: 0; animation: logo-farol ${round(PASOS.length / FPS)}s step-end infinite; }
.logo .brillo { position: absolute; left: ${pct(bc.cx - glowR, W)}; top: ${pct(bc.cy - glowR, H)}; width: ${pct(glowR * 2, W)}; aspect-ratio: 1; border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 214, 120, 0.55) 0%, rgba(255, 214, 120, 0.3) 35%, rgba(255, 214, 120, 0) 70%);
  mix-blend-mode: screen; animation: logo-brillo ${round(PASOS.length / FPS)}s step-end infinite; }
.logo .sombra { position: absolute; left: ${pct(layout.sombra.centro.x - shadow.w / 2, W)}; top: ${pct(layout.sombra.centro.y - shadow.h / 2, H)}; width: ${pct(shadow.w, W)}; aspect-ratio: ${shadow.w} / ${shadow.h};
  border-radius: 50%; background: radial-gradient(closest-side, rgba(28, 18, 24, 0.55), rgba(28, 18, 24, 0.2) 65%, rgba(28, 18, 24, 0));
  animation: logo-sombra ${round(PASOS.length / FPS)}s step-end infinite; }
@keyframes logo-sorete {
${keyframes((p) => `transform: translateY(${round((-p.up / soreteH) * 100)}%) scale(${p.sx}, ${p.sy});`)}
}
@keyframes logo-chispai {
${keyframes((p) => `transform: translateX(${round((1 - p.spark) * 60)}%) scale(${p.spark});`)}
}
@keyframes logo-chispad {
${keyframes((p) => `transform: translateX(${round((p.spark - 1) * 60)}%) scale(${p.spark});`)}
}
@keyframes logo-farol {
${keyframes((p) => `opacity: ${round(1 - p.luz)};`)}
}
@keyframes logo-brillo {
${keyframes((p) => `opacity: ${round(0.35 + 0.65 * p.luz)};`)}
}
@keyframes logo-sombra {
${keyframes((p) => `opacity: ${round(sombraAlpha(p))}; transform: scale(${round(sombraScale(p))});`)}
}
@media (prefers-reduced-motion: reduce) {
  .logo img, .logo .brillo, .logo .sombra { animation: none; }
}
`;
fs.writeFileSync(path.join(siteDir, 'logo.css'), css);
const html = [
  '<div class="logo" role="img" aria-label="Esquiva Soretes">',
  `  <img class="placa" src="logo/placa.${ext}" alt="" />`,
  `  <span class="sombra"></span>`,
  `  <img class="sorete" src="logo/sorete.${ext}" alt="" />`,
  ...sparkPieces.map((_, k) => `  <img class="chispa${k}" src="logo/chispa${k}.${ext}" alt="" />`),
  `  <img class="farol-tenue" src="logo/farol-tenue.${ext}" alt="" />`,
  `  <span class="brillo"></span>`,
  '</div>',
].join('\n');
// El logo va en sitio/index.html, entre <!-- logo: ... --> y <!-- /logo -->.
const indexFile = path.join(ROOT, 'sitio/index.html');
const index = fs.readFileSync(indexFile, 'utf8');
const marks = /(<!-- logo:[^>]*-->\n)[\s\S]*?(\n[ \t]*<!-- \/logo -->)/;
if (marks.test(index)) {
  const indent = (index.match(/\n([ \t]*)<!-- logo:/) ?? ['', ''])[1];
  const body = html
    .split('\n')
    .map((l) => indent + l)
    .join('\n');
  fs.writeFileSync(indexFile, index.replace(marks, (_, open, close) => open + body + close));
} else {
  console.warn('Ojo: sitio/index.html no tiene las marcas <!-- logo: --> y <!-- /logo -->: el logo no se actualizó ahí.');
}
console.log(`Portada: sitio/logo/ (${sitePieces.length} capas, lienzo de ${Math.round(W * sv)} px), logo.css y el logo en sitio/index.html.`);

// ================================================================== íconos y compartir

// Íconos: la "ES" de la lámina de piezas (piezas.png), recortada por su silueta.
const piezas = load(path.join(SRC, 'piezas.png'));
for (let i = 3; i < piezas.data.length; i += 4) if (piezas.data[i] < 16) piezas.data[i - 3] = piezas.data[i - 2] = piezas.data[i - 1] = piezas.data[i] = 0;
const ES_BOX = { x0: 1080, y0: 95, x1: 1405, y1: 420 };
const esOpaque = new Uint8Array(piezas.w * piezas.h);
for (let y = ES_BOX.y0; y < ES_BOX.y1; y++) for (let x = ES_BOX.x0; x < ES_BOX.x1; x++) if (piezas.data[(y * piezas.w + x) * 4 + 3] >= 128) esOpaque[y * piezas.w + x] = 1;
const es = largest(esOpaque, piezas.w, piezas.h);
if (!es) throw new Error('No encontré el ícono "ES" en piezas.png.');
const esMask = fillHoles(es.mask, piezas.w, piezas.h);
const ec = es.comp;
const side = Math.max(ec.x1 - ec.x0 + 1, ec.y1 - ec.y0 + 1);
const esBox = { x: Math.round((ec.x0 + ec.x1 + 1) / 2 - side / 2), y: Math.round((ec.y0 + ec.y1 + 1) / 2 - side / 2), w: side, h: side };
const esIcon = cutPiece(piezas, esMask, esBox, 1);
console.log(`Ícono "ES": ${side} px.`);

// App (apple-touch-icon e icon-512): el logo principal sobre el azul marino de la marca,
// a sangre (iOS redondea las esquinas solo y pinta de negro lo transparente).
const NAVY = [30, 49, 91, 255]; // #1E315B, "Azul marino" del brand board
function appIcon(size) {
  const img = blank(size, size);
  for (let i = 0; i < img.data.length; i += 4) img.data.set(NAVY, i);
  const s = (size * 0.9) / W;
  const l = resample(logo, s);
  over(img, l, Math.round((size - l.w) / 2), Math.round((size - l.h) / 2 + size * 0.01));
  return img;
}
const iconTargets = [path.join(ROOT, 'sitio'), path.join(ROOT, 'public')];
for (const dir of iconTargets) {
  save(resample(esIcon, 32 / side), path.join(dir, 'favicon-32.png'));
  save(resample(esIcon, 64 / side), path.join(dir, 'favicon-64.png'));
  save(appIcon(180), path.join(dir, 'apple-touch-icon.png'));
  save(appIcon(512), path.join(dir, 'icon-512.png'));
}
console.log('Íconos: favicon-32/64 ("ES"), apple-touch-icon e icon-512 (logo sobre azul), en sitio/ y public/.');

// Para compartir (og:image, 1200×630): el logo horizontal sobre el atardecer de la portada.
const horizontal = load(path.join(SRC, 'logo-horizontal.png'));
for (let i = 3; i < horizontal.data.length; i += 4) {
  if (horizontal.data[i] < 16) horizontal.data[i - 3] = horizontal.data[i - 2] = horizontal.data[i - 1] = horizontal.data[i] = 0;
  else if (horizontal.data[i] >= 232) horizontal.data[i] = 255;
}
const OG_W = 1200;
const OG_H = 630;
const og = blank(OG_W, OG_H);
const sky = [
  [0, [29, 42, 90]],
  [0.42, [74, 58, 120]],
  [0.76, [200, 96, 122]],
  [1, [243, 154, 91]],
];
for (let y = 0; y < OG_H; y++) {
  const t = y / (OG_H - 1);
  let k = 0;
  while (k < sky.length - 2 && t > sky[k + 1][0]) k++;
  const [t0, c0] = sky[k];
  const [t1, c1] = sky[k + 1];
  const f = (t - t0) / (t1 - t0);
  for (let x = 0; x < OG_W; x++) {
    // El resplandor de abajo, como el radial-gradient de la portada.
    const dx = (x - OG_W / 2) / (OG_W * 0.45);
    const dy = (y - OG_H * 1.1) / (OG_H * 0.55);
    const glowT = Math.max(0, 1 - Math.hypot(dx, dy) / 1.3);
    const i = (y * OG_W + x) * 4;
    for (let c = 0; c < 3; c++) og.data[i + c] = c0[c] + (c1[c] - c0[c]) * f + ([255, 180, 92][c] - (c0[c] + (c1[c] - c0[c]) * f)) * glowT * 0.55;
    og.data[i + 3] = 255;
  }
}
const hs = (OG_W * 0.9) / horizontal.w;
const hl = resample(horizontal, hs);
over(og, hl, Math.round((OG_W - hl.w) / 2), Math.round((OG_H - hl.h) / 2));
const ogPng = path.join(ROOT, 'sitio/og-image.png');
save(og, ogPng);
encode(ogPng, path.join(ROOT, 'sitio/og-image.jpg'), 86);

runEncodes();
console.log(`Atlas del juego: ${atlas.w}×${atlas.h} px, ${kb(webpOk ? atlasWebp : atlasPng)}.`);
console.log(`Para compartir: sitio/og-image.${python ? 'jpg' : 'png'} (1200×630).`);

// ================================================================== control

if (DEBUG) {
  fs.mkdirSync(DBG, { recursive: true });
  // 1. Lo que se tomó por cada pieza, pintado encima del logo.
  const marks = { w: W, h: H, data: Uint8ClampedArray.from(logo.data) };
  const tint = (mask, rgb) => {
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      for (let k = 0; k < 3; k++) marks.data[i * 4 + k] = marks.data[i * 4 + k] * 0.45 + rgb[k] * 0.55;
    }
  };
  tint(soreteMask, [255, 0, 255]);
  sparkMasks.forEach((m) => tint(m, [0, 255, 255]));
  tint(bulb.mask, [0, 255, 0]);
  save(marks, path.join(DBG, '1-piezas.png'));
  // 2. La placa (con los huecos rellenos) y un acercamiento a la zona del sorete.
  save(plate, path.join(DBG, '2-placa.png'));
  save(crop(plate, 360, 740, 560, 380), path.join(DBG, '2-placa-zona.png'));
  // 3. Los pasos de la animación, armados como los arma el juego (a la escala del juego).
  const cw = Math.round(W * g);
  const sheetCols = 4;
  const sheet = blank(cw * sheetCols, cw * Math.ceil(PASOS.length / sheetCols));
  for (let i = 0; i < sheet.data.length; i += 4) {
    sheet.data[i] = 40;
    sheet.data[i + 1] = 36;
    sheet.data[i + 2] = 48;
    sheet.data[i + 3] = 255;
  }
  const fr = Object.fromEntries(frames.map((f) => [f.name, f.img]));
  PASOS.forEach((p, k) => {
    const ox = (k % sheetCols) * cw;
    const oy = Math.floor(k / sheetCols) * cw;
    over(sheet, fr.placa, ox, oy);
    {
      const sh = resample(fr.sombra, sombraScale(p));
      for (let i = 3; i < sh.data.length; i += 4) sh.data[i] *= sombraAlpha(p);
      over(sheet, sh, Math.round(ox + layout.sombra.centro.x * g - sh.w / 2), Math.round(oy + layout.sombra.centro.y * g - sh.h / 2));
    }
    // Sorete: escalado desde su base (sx, sy) y subido.
    const sp = fr.sorete;
    const tw = Math.max(1, Math.round(sp.w * p.sx));
    const th = Math.max(1, Math.round(sp.h * p.sy));
    const st = { w: tw, h: th, data: new Uint8ClampedArray(tw * th * 4) };
    const r1 = resample({ ...sp }, 1);
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const sx2 = Math.min(sp.w - 1, Math.floor((x / tw) * sp.w));
        const sy2 = Math.min(sp.h - 1, Math.floor((y / th) * sp.h));
        st.data.set(r1.data.subarray((sy2 * sp.w + sx2) * 4, (sy2 * sp.w + sx2) * 4 + 4), (y * tw + x) * 4);
      }
    }
    const baseX = soreteBase.x * g;
    const baseY = soreteBase.y * g;
    const marginBelow = (soreteBox.y + soreteBox.h - soreteBase.y) * g;
    over(sheet, st, Math.round(ox + baseX - tw / 2), Math.round(oy + baseY + marginBelow * p.sy - th - p.up * g));
    sparkPieces.forEach((_, j) => {
      const c = layout.chispas[j];
      const img = resample(fr[`chispa${j}`], p.spark);
      const dx = (p.spark - 1) * 0.6 * c.box.w * g * c.lado;
      over(sheet, img, Math.round(ox + c.centro.x * g - img.w / 2 + dx), Math.round(oy + c.centro.y * g - img.h / 2));
    });
    if (p.luz < 1) {
      const d = fr['farol-tenue'];
      const t = { w: d.w, h: d.h, data: Uint8ClampedArray.from(d.data) };
      for (let i = 3; i < t.data.length; i += 4) t.data[i] *= 1 - p.luz;
      over(sheet, t, Math.round(ox + bulbBox.x * g), Math.round(oy + bulbBox.y * g));
    }
  });
  save(sheet, path.join(DBG, '3-pasos.png'));
  save(esIcon, path.join(DBG, '4-icono-es.png'));
  console.log(`Control: ${path.relative(ROOT, DBG)}/ (1-piezas, 2-placa, 2-placa-zona, 3-pasos, 4-icono-es).`);
}
