// Convierte un paquete de capas de fondo (un "tramo" de cuadra) al formato del juego.
//
//   npm run fondos -- scripts/fondos/aguaribay-01.json            → convierte
//   npm run fondos -- scripts/fondos/aguaribay-01.json --debug    → y además arma imágenes de control en art/debug/
//
// El paquete trae el dibujo del tramo separado en capas del mismo tamaño
// (cielo, ciudad lejana, vegetación de atrás, fachadas, vereda, calle y un
// árbol suelto). Las capas vienen de una separación automática por color: los
// cortes entre fachada, vereda y calle no caen donde termina cada cosa en el
// dibujo, quedan nubes y manchitas sueltas, y el cielo tiene parches. Acá:
//
//  - Las fachadas se cortan en la línea real donde apoyan las casas
//    (`lines.facadeBase`), se borran las manchas indicadas en `erase` y los
//    pedacitos sueltos más chicos que `minArea` píxeles.
//  - El suelo (vereda + cordón + calle) sale del dibujo completo, debajo de esa
//    línea, y se vuelve repetible: lo que sale por la derecha sigue por la izquierda.
//    Si el paquete trae su propio suelo visto desde arriba (`ground.parts`, ya en
//    unidades del juego: `pxPerUnit` píxeles por unidad), se usa ese, sin estirar.
//  - El cielo se arregla copiando cielo limpio sobre los parches (`fix`) y
//    también se vuelve repetible.
//  - La ciudad lejana y la vegetación se recortan en un hueco (una franja sin
//    dibujo) para que al repetirlas no quede nada cortado.
//  - El árbol se recorta y se mide: dónde apoya el tronco y dónde empieza la copa.
//
// Salida: las imágenes en `output` (public/...) y un JSON con las medidas en
// `data` (src/data/backdrops/...), que el juego importa. Ver la sección
// "Fondos por capas" de art/README.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const debug = args.includes('--debug');
const configPath = args.find((a) => !a.startsWith('--'));
if (!configPath) {
  console.error('Uso: npm run fondos -- scripts/fondos/<tramo>.json [--debug]');
  process.exit(1);
}
const config = JSON.parse(stripComments(fs.readFileSync(path.resolve(ROOT, configPath), 'utf8')));
const SRC = path.resolve(ROOT, config.source);
const OUT = path.resolve(ROOT, config.output);
const DATA = path.resolve(ROOT, config.data);
const DEBUG_DIR = path.join(ROOT, 'art', 'debug');
const warnings = [];

function stripComments(text) {
  return text.replace(/^\s*\/\/.*$/gm, '');
}

// ---------------------------------------------------------------------------
// Imágenes (RGBA, 8 bits)
// ---------------------------------------------------------------------------

function load(file) {
  const png = PNG.sync.read(fs.readFileSync(path.join(SRC, file)));
  return { width: png.width, height: png.height, data: png.data };
}

function blank(width, height) {
  return { width, height, data: Buffer.alloc(width * height * 4) };
}

function save(img, file) {
  const png = new PNG({ width: img.width, height: img.height });
  img.data.copy(png.data);
  const buf = PNG.sync.write(png, { colorType: 6 });
  fs.writeFileSync(file, buf);
  return buf.length;
}

function crop(img, x, y, w, h) {
  const out = blank(w, h);
  for (let row = 0; row < h; row++) {
    const sy = y + row;
    if (sy < 0 || sy >= img.height) continue;
    const x0 = Math.max(0, x);
    const x1 = Math.min(img.width, x + w);
    if (x1 <= x0) continue;
    img.data.copy(out.data, (row * w + (x0 - x)) * 4, (sy * img.width + x0) * 4, (sy * img.width + x1) * 4);
  }
  return out;
}

const alphaAt = (img, x, y) => img.data[(y * img.width + x) * 4 + 3];

/** Caja de lo que tiene dibujo (alfa >= min). */
function bbox(img, min = 8) {
  let x0 = img.width;
  let y0 = img.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (alphaAt(img, x, y) < min) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Borra (deja transparente) un rectángulo. */
function erase(img, [x, y, w, h]) {
  for (let yy = Math.max(0, y); yy < Math.min(img.height, y + h); yy++) {
    for (let xx = Math.max(0, x); xx < Math.min(img.width, x + w); xx++) img.data[(yy * img.width + xx) * 4 + 3] = 0;
  }
}

/** Copia un rectángulo de la imagen sobre otra parte de sí misma (para tapar parches). */
function copyRect(img, [sx, sy, w, h], [dx, dy]) {
  const part = crop(img, sx, sy, w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tx = dx + x;
      const ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= img.width || ty >= img.height) continue;
      part.data.copy(img.data, (ty * img.width + tx) * 4, (y * w + x) * 4, (y * w + x) * 4 + 4);
    }
  }
}

/**
 * Borra los pedacitos sueltos (grupos de píxeles con dibujo, conectados entre
 * sí, de menos de `minArea` píxeles): restos de la separación automática.
 */
function removeSpecks(img, minArea, minAlpha = 24) {
  const { width: w, height: h } = img;
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let removed = 0;
  let groups = 0;
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || img.data[start * 4 + 3] < minAlpha) continue;
    // Recorrido del grupo (8 vecinos).
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    const members = [];
    while (top > 0) {
      const i = stack[--top];
      members.push(i);
      const x = i % w;
      const y = (i - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (seen[j] || img.data[j * 4 + 3] < minAlpha) continue;
          seen[j] = 1;
          stack[top++] = j;
        }
      }
    }
    if (members.length < minArea) {
      groups++;
      removed += members.length;
      for (const i of members) img.data[i * 4 + 3] = 0;
    }
  }
  // El borde semitransparente de los grupos borrados también se va.
  for (let i = 0; i < w * h; i++) if (img.data[i * 4 + 3] < minAlpha) img.data[i * 4 + 3] = 0;
  return { groups, removed };
}

/**
 * Los píxeles transparentes junto al dibujo toman su color (con alfa cero):
 * así, al agrandar con filtro suave, el borde no se oscurece. Los demás
 * transparentes quedan en negro (el archivo pesa mucho menos).
 */
function bleed(img, radius = 2) {
  const { width: w, height: h } = img;
  const src = Buffer.from(img.data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (src[o + 3] > 0) continue;
      let best = -1;
      let bestD = Infinity;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = (ny * w + nx) * 4;
          if (src[j + 3] < 128) continue;
          const d = dx * dx + dy * dy;
          if (d < bestD) {
            bestD = d;
            best = j;
          }
        }
      }
      if (best >= 0) {
        img.data[o] = src[best];
        img.data[o + 1] = src[best + 1];
        img.data[o + 2] = src[best + 2];
      } else {
        img.data[o] = img.data[o + 1] = img.data[o + 2] = 0;
      }
    }
  }
}

/** Cobertura (cuántos píxeles con dibujo) de cada columna. */
function columnCoverage(img, minAlpha = 16) {
  const cols = new Array(img.width).fill(0);
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (alphaAt(img, x, y) >= minAlpha) cols[x]++;
  return cols;
}

/** Rachas de columnas vacías (sin dibujo) de al menos `minRun` píxeles. */
function emptyRuns(img, minRun = 8) {
  const cols = columnCoverage(img);
  const runs = [];
  let start = -1;
  for (let x = 0; x <= cols.length; x++) {
    const empty = x < cols.length && cols[x] === 0;
    if (empty && start < 0) start = x;
    if (!empty && start >= 0) {
      if (x - start >= minRun) runs.push([start, x]);
      start = -1;
    }
  }
  return runs;
}

/**
 * Vuelve repetible una imagen: busca el ancho (cerca del original) con el que
 * el borde derecho mejor empalma con el izquierdo y funde una franja de
 * `blend` píxeles (respetando la transparencia). Devuelve la imagen nueva (un
 * poco más angosta). Con `search` = 0 no busca: corta en `ancho - blend`.
 */
function makeTileable(img, blend = 64, search = 320) {
  const { width: w, height: h } = img;
  const step = Math.max(1, Math.floor(h / 160));
  let bestP = w - blend;
  let bestErr = Infinity;
  for (let p = w - blend - search; p <= w - blend; p++) {
    let err = 0;
    for (let y = 0; y < h; y += step) {
      for (let j = 0; j < blend; j += 2) {
        const a = (y * w + p + j) * 4;
        const b = (y * w + j) * 4;
        for (let c = 0; c < 4; c++) {
          const d = img.data[a + c] - img.data[b + c];
          err += d * d;
        }
      }
    }
    if (err < bestErr) {
      bestErr = err;
      bestP = p;
    }
  }
  // La imagen nueva mide bestP: sus primeras `blend` columnas mezclan el final (desde bestP) con el principio.
  const out = crop(img, 0, 0, bestP, h);
  for (let y = 0; y < h; y++) {
    for (let j = 0; j < blend; j++) {
      const t = (j + 0.5) / blend;
      const s = t * t * (3 - 2 * t);
      const o = (y * bestP + j) * 4;
      const tail = (y * w + bestP + j) * 4;
      const head = (y * w + j) * 4;
      const ta = (img.data[tail + 3] / 255) * (1 - s);
      const ha = (img.data[head + 3] / 255) * s;
      const a = ta + ha;
      for (let c = 0; c < 3; c++) out.data[o + c] = a > 0 ? Math.round((img.data[tail + c] * ta + img.data[head + c] * ha) / a) : 0;
      out.data[o + 3] = Math.round(a * 255);
    }
  }
  return { img: out, period: bestP };
}

/** Distancia horizontal de (x, y) a una línea guía (puntos de arriba hacia abajo). */
function guideX(guide, y) {
  if (y <= guide[0][1]) return guide[0][0];
  for (let i = 1; i < guide.length; i++) {
    const [x0, y0] = guide[i - 1];
    const [x1, y1] = guide[i];
    if (y <= y1) return x0 + ((x1 - x0) * (y - y0)) / Math.max(1, y1 - y0);
  }
  return guide[guide.length - 1][0];
}

/**
 * Limpieza del árbol suelto: la separación automática dejó cielo en la copa y,
 * alrededor del tronco, pedazos de lo que había atrás (la puerta, un murito).
 *  - Se borra el cielo (celeste) de toda la imagen.
 *  - Debajo de `trunk.top`, sólo queda la corteza (marrón oscuro) que está a
 *    menos de `halfWidth` de la línea guía del tronco.
 *  - En la horqueta (`trunk.forkTop`..`trunk.top`) se borran los claros rojizos con azul (el marco de la puerta).
 */
function cleanTree(img, opts) {
  const { width: w, height: h } = img;
  let removed = 0;
  const kill = (o) => {
    if (img.data[o + 3] > 0) removed++;
    img.data[o + 3] = 0;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (img.data[o + 3] === 0) continue;
      const r = img.data[o];
      const g = img.data[o + 1];
      const b = img.data[o + 2];
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      const wallish = r > g + 25 && lum > 110;
      // Corteza: marrón oscuro (el murito de atrás es naranja: mucho más rojo que verde).
      const bark = r < 135 && r - g < 60;
      if (opts.removeSky && b > g + 15 && b > r + 15) {
        kill(o);
        continue;
      }
      const t = opts.trunk;
      if (!t) continue;
      if (y >= t.top) {
        if (Math.abs(x - guideX(t.guide, y)) > t.halfWidth || !bark) kill(o);
      } else if (y >= (t.forkTop ?? t.top) && wallish && b > 60) {
        kill(o);
      }
    }
  }
  for (const r of opts.erase ?? []) erase(img, r);
  return removed;
}

/** Recorta una capa con huecos para que empiece y termine en el medio de un hueco (repetible sin cortes). */
function cutAtGaps(img) {
  const runs = emptyRuns(img);
  if (runs.length === 0) {
    warnings.push('una capa con huecos no tiene ninguna franja vacía: se repite tal cual (puede verse el corte)');
    return { img, x: 0 };
  }
  const first = runs[0];
  const last = runs[runs.length - 1];
  const start = first[0] === 0 ? 0 : Math.floor((first[0] + first[1]) / 2);
  const end = last[1] === img.width ? img.width : Math.floor((last[0] + last[1]) / 2);
  if (end - start < img.width * 0.5) {
    warnings.push('los huecos de una capa están muy juntos: se repite tal cual');
    return { img, x: 0 };
  }
  return { img: crop(img, start, 0, end - start, img.height), x: start };
}

function averageRowColor(img, y) {
  let r = 0;
  let g = 0;
  let b = 0;
  for (let x = 0; x < img.width; x++) {
    const o = (y * img.width + x) * 4;
    r += img.data[o];
    g += img.data[o + 1];
    b += img.data[o + 2];
  }
  const hex = (v) => Math.round(v / img.width).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** ¿Las filas [y0, y1) son totalmente opacas? */
function opaqueRows(img, y0, y1) {
  for (let y = y0; y < y1; y++) for (let x = 0; x < img.width; x++) if (alphaAt(img, x, y) < 255) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Conversión
// ---------------------------------------------------------------------------

const L = config.layers;
const lines = config.lines;
const base = load(config.composite);
const W = base.width;
const H = base.height;
if (!(lines.facadeBase < lines.curbTop && lines.curbTop < lines.streetTop && lines.streetTop < H)) {
  console.error(`Las líneas tienen que ir de arriba hacia abajo y caer dentro del dibujo (alto ${H}).`);
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.dirname(DATA), { recursive: true });
if (debug) fs.mkdirSync(DEBUG_DIR, { recursive: true });
const layers = {};
const sizes = {};
const write = (name, img, file) => {
  sizes[name] = save(img, path.join(OUT, file));
};

// 1) Fachadas: la capa de fachadas hasta la línea de base (completada con el dibujo entero donde la
//    separación automática la cortó antes de tiempo).
{
  const layer = load(L.facades.file);
  if (layer.width !== W || layer.height !== H) throw new Error(`${L.facades.file} no mide ${W}×${H}`);
  // Debajo de donde termina la capa (y hasta la base) va el dibujo completo, opaco.
  const layerBox = bbox(layer);
  const fillFrom = layerBox ? layerBox.y + layerBox.h : 0;
  let img = blank(W, H);
  layer.data.copy(img.data, 0, 0, W * H * 4);
  if (fillFrom < lines.facadeBase) {
    base.data.copy(img.data, fillFrom * W * 4, fillFrom * W * 4, lines.facadeBase * W * 4);
    for (let y = fillFrom; y < lines.facadeBase; y++) for (let x = 0; x < W; x++) img.data[(y * W + x) * 4 + 3] = 255;
  }
  img = crop(img, 0, 0, W, lines.facadeBase);
  // Debajo del último hueco de cielo todo es pared: el borde semitransparente que dejó la
  // separación (en Aguaribay, la fila 592) se completa con el dibujo entero y queda opaco.
  let lastHole = -1;
  for (let y = lines.facadeBase - 1; y >= 0 && lastHole < 0; y--) {
    for (let x = 0; x < W; x++) {
      if (alphaAt(img, x, y) === 0) {
        lastHole = y;
        break;
      }
    }
  }
  for (let y = lastHole + 1; y < lines.facadeBase; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      const a = img.data[o + 3] / 255;
      for (let c = 0; c < 3; c++) img.data[o + c] = Math.round(img.data[o + c] * a + base.data[o + c] * (1 - a));
      img.data[o + 3] = 255;
    }
  }
  for (const r of L.facades.erase ?? []) erase(img, r);
  const specks = removeSpecks(img, L.facades.minArea ?? 0);
  if (!opaqueRows(img, lines.facadeBase - 24, lines.facadeBase)) warnings.push('la base de las fachadas no es opaca: revisar lines.facadeBase');
  const box = bbox(img);
  // Unas filas de más por debajo de la base (del dibujo entero): en el juego quedan tapadas por el
  // suelo y evitan que entre la pared y la vereda se vea una rayita al redondear a píxeles.
  const below = Math.min(L.facades.overlapBelow ?? 6, H - lines.facadeBase);
  const out = crop(img, 0, box.y, W, lines.facadeBase + below - box.y);
  base.data.copy(out.data, (lines.facadeBase - box.y) * W * 4, lines.facadeBase * W * 4, (lines.facadeBase + below) * W * 4);
  bleed(out);
  write('facades', out, 'fachadas.png');
  layers.facades = { file: 'fachadas.png', x: 0, y: box.y, width: W, height: out.height, overlapBelow: below };
  console.log(`fachadas: ${W}×${out.height} px (desde la fila ${box.y}, ${below} filas por debajo de la base); ${specks.groups} pedacitos sueltos borrados (${specks.removed} px)`);
}

// 2) Suelo: vereda + cordón + calle.
if (L.ground.parts) {
  // Suelo propio, dibujado aparte y visto desde arriba (Aguaribay v02): ya viene con las medidas
  // del juego (`pxPerUnit` píxeles por unidad), así que no se estira. Se apilan las partes, se
  // revisa que midan lo que pide el juego y que empalmen, y se vuelve opaco (el cordón venía
  // semitransparente: se respeta su color).
  const ppu = L.ground.pxPerUnit;
  if (!(ppu > 0)) throw new Error('ground.pxPerUnit tiene que ser un número positivo');
  const dir = path.resolve(ROOT, L.ground.source ?? config.source);
  const parts = L.ground.parts.map((file) => {
    const png = PNG.sync.read(fs.readFileSync(path.join(dir, file)));
    return { file, width: png.width, height: png.height, data: png.data };
  });
  const W0 = parts[0].width;
  if (parts.some((p) => p.width !== W0)) throw new Error(`las partes del suelo tienen anchos distintos: ${parts.map((p) => `${p.file} ${p.width}`).join(', ')}`);
  // Alto de cada franja en el juego (src/config/constants.ts, LAYOUT): vereda 128–214, cordón 214–220 y calle 220–270.
  const UNITS = [86, 6, 50];
  parts.forEach((p, i) => {
    if (UNITS[i] !== undefined && p.height !== UNITS[i] * ppu) warnings.push(`${p.file} mide ${p.height} px de alto y a ×${ppu} el juego pide ${UNITS[i] * ppu} px`);
  });
  const H0 = parts.reduce((a, p) => a + p.height, 0);
  const tile = blank(W0, H0);
  let y0 = 0;
  let clear = 0;
  for (const p of parts) {
    p.data.copy(tile.data, y0 * W0 * 4);
    y0 += p.height;
  }
  for (let o = 3; o < tile.data.length; o += 4) {
    if (tile.data[o] === 0) clear++;
    tile.data[o] = 255;
  }
  if (clear > 0) warnings.push(`el suelo tiene ${clear} píxeles transparentes del todo (quedan con su color, opacos)`);
  // Empalme: el borde derecho tiene que seguir en el izquierdo (se compara con dos columnas vecinas del medio).
  const lum = (x, y) => {
    const o = (y * W0 + x) * 4;
    return 0.299 * tile.data[o] + 0.587 * tile.data[o + 1] + 0.114 * tile.data[o + 2];
  };
  let edge = 0;
  let inner = 0;
  for (let y = 0; y < H0; y++) {
    edge += Math.abs(lum(0, y) - lum(W0 - 1, y));
    inner += Math.abs(lum(W0 >> 1, y) - lum((W0 >> 1) - 1, y));
  }
  if (edge > inner * 2 + H0 * 4) warnings.push(`el suelo no parece repetible: el empalme difiere ${(edge / H0).toFixed(1)} y dos columnas del medio, ${(inner / H0).toFixed(1)}`);
  write('ground', tile, 'suelo.png');
  const sw = parts[0].height;
  const cb = sw + (parts[1]?.height ?? 0);
  layers.ground = {
    file: 'suelo.png',
    x: 0,
    y: 0,
    width: W0,
    height: H0,
    period: W0,
    pxPerUnit: ppu,
    bands: { sidewalk: [0, sw], curb: [sw, cb], street: [cb, H0] },
  };
  console.log(`suelo propio: ${W0}×${H0} px a ×${ppu} (repetible cada ${W0} px = ${W0 / ppu} u; vereda ${sw} px, cordón ${cb - sw} px, calle ${H0 - cb} px)`);
} else {
  // Del dibujo completo, debajo de la base de las casas, repetible (el juego lo extiende: groundPlan).
  const strip = crop(base, 0, lines.facadeBase, W, H - lines.facadeBase);
  if (!opaqueRows(strip, 0, strip.height)) warnings.push('el suelo tiene partes transparentes');
  const { img: tile } = makeTileable(strip, L.ground.blend ?? 64, L.ground.search ?? 320);
  write('ground', tile, 'suelo.png');
  const b = (y) => y - lines.facadeBase;
  layers.ground = {
    file: 'suelo.png',
    x: 0,
    y: lines.facadeBase,
    width: tile.width,
    height: tile.height,
    period: tile.width,
    bands: {
      sidewalk: [0, b(lines.curbTop)],
      curb: [b(lines.curbTop), b(lines.streetTop)],
      street: [b(lines.streetTop), tile.height],
    },
  };
  console.log(`suelo: ${tile.width}×${tile.height} px, repetible cada ${tile.width} px (vereda ${b(lines.curbTop)} px, cordón ${b(lines.streetTop) - b(lines.curbTop)} px, calle ${tile.height - b(lines.streetTop)} px)`);
}

// 3) Cielo: parches tapados con cielo limpio y repetible.
{
  const img = load(L.sky.file);
  for (const f of L.sky.fix ?? []) copyRect(img, f.copy, f.to);
  const { img: tile } = makeTileable(img, L.sky.blend ?? 96, L.sky.search ?? 200);
  write('sky', tile, 'cielo.png');
  layers.sky = { file: 'cielo.png', x: 0, y: 0, width: tile.width, height: tile.height, period: tile.width, topColor: averageRowColor(tile, 0) };
  console.log(`cielo: ${tile.width}×${tile.height} px, color de arriba ${layers.sky.topColor}`);
}

// 4) Ciudad lejana y vegetación de atrás: la ciudad se recorta en un hueco (los edificios no se
//    pueden fundir) y la vegetación funde sus bordes (copas encimadas no se notan).
for (const [name, file] of [
  ['city', 'ciudad.png'],
  ['rearTrees', 'vegetacion.png'],
]) {
  const def = L[name];
  const img = load(def.file);
  const specks = def.minArea ? removeSpecks(img, def.minArea) : { groups: 0, removed: 0 };
  const box = bbox(img);
  const rows = crop(img, 0, box.y, W, box.h);
  let cut = rows;
  let x = 0;
  if (def.tile === 'gap') ({ img: cut, x } = cutAtGaps(rows));
  else if (def.tile === 'blend') ({ img: cut } = makeTileable(rows, def.blend ?? 96, 0));
  bleed(cut);
  write(name, cut, file);
  layers[name] = { file, x, y: box.y, width: cut.width, height: cut.height, period: cut.width };
  const lost = W - cut.width;
  const how = def.tile === 'gap' ? 'para repetirla sin cortes se dejaron afuera' : 'se fundieron los bordes en';
  console.log(`${file}: ${cut.width}×${cut.height} px desde (${x}, ${box.y})${lost > 0 ? `; ${how} ${lost} px de ancho` : ''}${specks.groups ? `; ${specks.groups} pedacitos sueltos borrados` : ''}`);
}

// 5) Árbol suelto: limpio, recortado y medido (dónde apoya el tronco y dónde empieza la copa).
{
  const img = load(L.tree.file);
  const removed = cleanTree(img, L.tree);
  const specks = removeSpecks(img, L.tree.minArea ?? 40);
  const box = bbox(img, 16);
  const tree = crop(img, box.x, box.y, box.w, box.h);
  bleed(tree);
  // El pie: centro del tronco en las últimas filas con dibujo opaco.
  const footRows = 10;
  let n = 0;
  let sx = 0;
  for (let y = tree.height - footRows; y < tree.height; y++) {
    for (let x = 0; x < tree.width; x++) {
      if (alphaAt(tree, x, y) >= 128) {
        n++;
        sx += x;
      }
    }
  }
  const footX = Math.round(sx / Math.max(1, n));
  const trunkWidth = Math.max(1, Math.round(n / footRows));
  // La copa termina donde arranca el tronco (o, sin guía, en la mitad).
  const trunkTop = L.tree.trunk ? L.tree.trunk.top - box.y : Math.round(tree.height / 2);
  const pivotX = L.tree.trunk ? Math.round(guideX(L.tree.trunk.guide, L.tree.trunk.top) - box.x) : footX;
  write('tree', tree, 'arbol.png');
  layers.tree = { file: 'arbol.png', width: tree.width, height: tree.height, footX, footY: tree.height, trunkWidth, canopyBottom: trunkTop, canopyPivotX: pivotX };
  console.log(`árbol: ${tree.width}×${tree.height} px, apoya en x ${footX} (tronco de ${trunkWidth} px), la copa termina en la fila ${trunkTop}; limpieza: ${removed + specks.removed} px de fondo borrados`);
}

// ---------------------------------------------------------------------------
// Datos para el juego
// ---------------------------------------------------------------------------

const ref = config.reference;
const pack = {
  id: config.id,
  name: config.name,
  version: config.version,
  source: { width: W, height: H },
  lines,
  reference: ref,
  layers,
  notes: config.notes ?? [],
};
fs.writeFileSync(DATA, JSON.stringify(pack, null, 2) + '\n');
const total = Object.values(sizes).reduce((a, b) => a + b, 0);
console.log(`\n${Object.keys(sizes).length} imágenes en ${path.relative(ROOT, OUT)} (${(total / 1024 / 1024).toFixed(1)} MB) y medidas en ${path.relative(ROOT, DATA)}`);

// Resolución: el juego pide entre 4 y 6 píxeles del dibujo por unidad (ver art/README.md).
const UNITS_PER_METER = 42 / 1.35;
const refPx = ref.bottom - ref.top;
const pxPerUnit = refPx / (ref.meters * UNITS_PER_METER);
console.log(`escala realista (la ${ref.label} de ${ref.meters} m mide ${refPx} px): ${pxPerUnit.toFixed(2)} px por unidad del juego`);
if (pxPerUnit < 4) warnings.push(`el dibujo tiene ${pxPerUnit.toFixed(2)} px por unidad: para pantallas de 1920 hacen falta 4 (el tramo tendría que medir ${Math.ceil((W * 4) / pxPerUnit)} px de ancho) y para las más grandes, 6 (${Math.ceil((W * 6) / pxPerUnit)} px)`);
for (const w of warnings) console.warn(`AVISO: ${w}`);

// ---------------------------------------------------------------------------
// Imágenes de control (--debug)
// ---------------------------------------------------------------------------

if (debug) {
  const checker = (w, h) => {
    const img = blank(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = ((x >> 4) + (y >> 4)) % 2 ? 196 : 150;
        const o = (y * w + x) * 4;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
        img.data[o + 3] = 255;
      }
    }
    return img;
  };
  const place = (dst, src, dx, dy) => {
    for (let y = 0; y < src.height; y++) {
      const ty = dy + y;
      if (ty < 0 || ty >= dst.height) continue;
      for (let x = 0; x < src.width; x++) {
        const tx = dx + x;
        if (tx < 0 || tx >= dst.width) continue;
        const s = (y * src.width + x) * 4;
        const d = (ty * dst.width + tx) * 4;
        const a = src.data[s + 3] / 255;
        for (let c = 0; c < 3; c++) dst.data[d + c] = Math.round(src.data[s + c] * a + dst.data[d + c] * (1 - a));
        dst.data[d + 3] = 255;
      }
    }
  };
  const hline = (img, y, rgb) => {
    if (y < 0 || y >= img.height) return;
    for (let x = 0; x < img.width; x++) {
      const o = (y * img.width + x) * 4;
      [img.data[o], img.data[o + 1], img.data[o + 2]] = rgb;
    }
  };
  const read = (file) => {
    const png = PNG.sync.read(fs.readFileSync(path.join(OUT, file)));
    return { width: png.width, height: png.height, data: png.data };
  };
  // Cada capa sobre cuadritos (para ver bordes y huecos).
  const order = ['sky', 'city', 'rearTrees', 'facades', 'ground'];
  for (const name of order) {
    const info = layers[name];
    const img = read(info.file);
    const sheet = checker(img.width, img.height);
    place(sheet, img, 0, 0);
    save(sheet, path.join(DEBUG_DIR, `fondo-${config.id}-${name}.png`));
  }
  // Composición completa con las líneas: base de las fachadas (rojo), cordón (azul) y calle (verde).
  // Las capas repetibles se repiten a lo ancho, como en el juego (sin parallax).
  const comp = checker(W, H);
  for (const name of order) {
    const info = layers[name];
    // El suelo propio está en unidades del juego, no en píxeles del dibujo: se revisa aparte (cuadritos y empalme).
    if (info.pxPerUnit) continue;
    const img = read(info.file);
    if (info.period) for (let x = info.x; x < W; x += info.period) place(comp, img, x, info.y);
    else place(comp, img, info.x, info.y);
  }
  // El árbol, parado sobre la vereda en la posición del árbol de la maqueta.
  const treeImg = read(layers.tree.file);
  place(comp, treeImg, (config.debugTreeX ?? 430) - layers.tree.footX, lines.facadeBase + 30 - layers.tree.footY);
  hline(comp, lines.facadeBase, [255, 0, 0]);
  hline(comp, lines.curbTop, [0, 90, 255]);
  hline(comp, lines.streetTop, [0, 200, 0]);
  hline(comp, ref.top, [255, 0, 255]);
  hline(comp, ref.bottom, [255, 0, 255]);
  save(comp, path.join(DEBUG_DIR, `fondo-${config.id}-composicion.png`));
  // El suelo y el cielo repetidos dos veces: el empalme no se tiene que notar.
  for (const name of ['ground', 'sky']) {
    const img = read(layers[name].file);
    const twice = blank(img.width * 2, img.height);
    place(twice, img, 0, 0);
    place(twice, img, img.width, 0);
    save(crop(twice, img.width - 400, 0, 800, img.height), path.join(DEBUG_DIR, `fondo-${config.id}-${name}-empalme.png`));
  }
  console.log(`imágenes de control en ${path.relative(ROOT, DEBUG_DIR)}/fondo-${config.id}-*.png`);
}
