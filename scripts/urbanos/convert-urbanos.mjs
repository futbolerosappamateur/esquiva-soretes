// Separa la plantilla de objetos de la vereda (árboles, faroles, tachos y
// soretes, art/source/urbanos/graficos-1.png) en un atlas para el juego.
//
//   npm run urbanos            → public/assets/urbanos/urbanos.webp|json y src/data/urbanArt.json
//   npm run urbanos -- --debug → además, art/debug/urbanos.png (todos sobre gris, con sus puntos de apoyo)
//
// Cada objeto se recorta de su caja (scripts/urbanos/urbanos.json), se limpia
// (la bruma del fondo y los bordes teñidos de rojo y amarillo) y se guarda a
// la resolución de la plantilla: el juego lo muestra al tamaño que dice la
// configuración (alto en unidades, o ancho para los soretes). El punto de
// apoyo (pie) es el centro de la base; en los faroles, además, dónde está la luz.
//
// Las copas de primer plano ("kind": "canopy") salen de los mismos árboles de
// la vereda: la copa entera, sin el tronco, y fuera de foco (están entre la
// cámara y la calle, como lo que queda cerca del lente en una foto de maqueta).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escribirWebp } from '../plastilina/webp.mjs';
import { bbox, blank, cleanAlpha, crop, dilate, erode, fill, keepMain, load, over, pack, phaserAtlas, save, softBlur } from '../vehiculos/imagen.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEBUG = process.argv.includes('--debug');
/** Calidad de los .webp: a simple vista, iguales a la plantilla, con la tercera parte de lo que pesan en .png. */
const QUALITY = 90;
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/urbanos/urbanos.json'), 'utf8'));
const src = load(path.join(ROOT, cfg.source));

/** Color de la corteza (marrón: rojo > verde > azul, sin llegar al amarillo ni al naranja de las hojas). */
const isBark = (r, g, b) => r > g && g > b && r - g >= 18 && r - g <= 95 && g - b >= 8 && g - b <= 70 && r >= 60 && r <= 215 && r - b >= 40;

/**
 * La copa sola de un árbol: sin el tronco, sin el pasto y sin las ramas que
 * asoman por debajo de las hojas. Queda la masa de hojas con su borde natural
 * (nada de cortes rectos).
 *  1. El tronco es la tira más larga de filas angostas (entre la copa y el
 *     pasto): de ahí para abajo se borra todo.
 *  2. Hojas = lo opaco que no tiene color de corteza. Se le sacan los hilos y
 *     las motas, y se conserva lo que queda pegado a esa masa.
 *  3. Las ramas encerradas entre las hojas se conservan (si no, quedarían agujeros).
 */
function crownOnly(tree) {
  const img = crop(tree, 0, 0, tree.w, tree.h);
  const { w, h, data } = img;
  const span = [];
  for (let y = 0; y < h; y++) {
    let l = -1;
    let r = -1;
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < 128) continue;
      if (l < 0) l = x;
      r = x;
    }
    span.push(l < 0 ? 0 : r - l + 1);
  }
  const widest = Math.max(...span);
  let trunk = [h, h];
  let run = null;
  for (let y = Math.round(h * 0.3); y <= h; y++) {
    if (y < h && span[y] < widest * 0.3) {
      run ??= [y, y];
      run[1] = y;
    } else if (run) {
      if (run[1] - run[0] > trunk[1] - trunk[0]) trunk = run;
      run = null;
    }
  }
  const trunkTop = trunk[0];
  const leaf = new Uint8Array(w * h);
  for (let y = 0; y < trunkTop; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] >= 128 && !isBark(data[i], data[i + 1], data[i + 2])) leaf[y * w + x] = 1;
    }
  }
  const keep = dilate(dilate(erode(leaf, w, h, 2), w, h, 2), w, h, 3);
  // Lo de afuera: lo que se alcanza desde los bordes sin cruzar la masa de hojas.
  const outside = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = y * w + x;
    if (outside[k] || keep[k]) return;
    outside[k] = 1;
    stack.push(k);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (stack.length) {
    const k = stack.pop();
    const x = k % w;
    const y = (k - x) / w;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  for (let k = 0; k < w * h; k++) if (outside[k] || Math.floor(k / w) >= trunkTop) data[k * 4] = data[k * 4 + 1] = data[k * 4 + 2] = data[k * 4 + 3] = 0;
  return keepMain(img, { gap: 0.02, minArea: 60 });
}

const frames = [];
const items = [];
for (const it of cfg.items) {
  const [x0, y0, x1, y1] = it.rect;
  // Árboles, faroles y tachos son una sola pieza: sólo la más grande (las cajas se pisan con las del vecino).
  // Los soretes pueden venir de a varios (el par, el trío).
  const single = it.kind !== 'poop';
  const piece = keepMain(cleanAlpha(crop(src, x0, y0, x1 - x0, y1 - y0), { minAlpha: 40 }), single ? { gap: -1, minArea: 1e9 } : { gap: 0.04 });
  const bb = bbox(piece, 8);
  let img = crop(piece, bb.x - 1, bb.y - 1, bb.w + 2, bb.h + 2);
  if (it.kind === 'canopy') {
    // Copa para el primer plano: entera, sin tronco, y fuera de foco ("blur": radio en px; el margen evita que se corte).
    const crown = crownOnly(img);
    const cb = bbox(crown, 8);
    const blur = it.blur ?? 2;
    const pad = 3 * blur + 2;
    img = softBlur(crop(crown, cb.x - pad, cb.y - pad, cb.w + 2 * pad, cb.h + 2 * pad), blur);
  }
  const solid = bbox(img, 128);
  // Píxeles por unidad del juego: por el alto (o el ancho, en los soretes). Las copas, por el alto del árbol entero.
  const ppu = it.width ? solid.w / it.width : (it.kind === 'canopy' ? bb.h : solid.h) / it.height;
  // Pie: centro de lo sólido en la franja de abajo (el tronco con su pasto, la base del farol).
  const band = Math.max(2, Math.round(solid.h * (it.kind === 'poop' ? 0.25 : 0.06)));
  let sx = 0;
  let n = 0;
  for (let y = solid.y + solid.h - band; y < solid.y + solid.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (img.data[(y * img.w + x) * 4 + 3] >= 128) {
        sx += x;
        n++;
      }
    }
  }
  const foot = { x: +(n ? sx / n : img.w / 2).toFixed(1), y: solid.y + solid.h };
  // Dos atlas: lo de la vereda (se carga antes del nivel) y los árboles de primer plano (se bajan después).
  const atlasName = it.atlas ?? 'urbanos';
  const entry = { id: it.id, kind: it.kind, atlas: atlasName, frame: it.id, w: img.w, h: img.h, ppu: +ppu.toFixed(3), foot };
  if (it.head) entry.head = { x: +(solid.x + solid.w * it.head[0]).toFixed(1), y: +(solid.y + solid.h * it.head[1]).toFixed(1) };
  if (it.kind === 'tree') {
    // Silueta (lo opaco de cada franja de 3 px): el juego elige el árbol que no tape soretes ni monedas.
    entry.rows = [];
    for (let y = 0; y < img.h; y += 3) {
      let l = -1;
      let r = -1;
      for (let yy = y; yy < Math.min(img.h, y + 3); yy++) {
        for (let x = 0; x < img.w; x++) {
          if (img.data[(yy * img.w + x) * 4 + 3] < 140) continue;
          if (l < 0 || x < l) l = x;
          if (x > r) r = x;
        }
      }
      if (l >= 0) entry.rows.push([y, l, r + 1]);
    }
  }
  frames.push({ name: it.id, img, atlas: atlasName });
  items.push(entry);
  console.log(`${it.id}: ${img.w}×${img.h} px, ${(img.w / ppu).toFixed(1)}×${(img.h / ppu).toFixed(1)} u (${ppu.toFixed(2)} px por unidad)`);
}

const outDir = path.join(ROOT, cfg.out);
fs.mkdirSync(outDir, { recursive: true });
const packed = {};
for (const name of [...new Set(frames.map((f) => f.atlas))]) {
  const { atlas, rects } = pack(frames.filter((f) => f.atlas === name), 2048, 2);
  const out = path.join(outDir, `${name}.webp`);
  escribirWebp([{ img: atlas, out, quality: QUALITY }]);
  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(phaserAtlas(`${name}.webp`, atlas, rects, 1)));
  packed[name] = { atlas, rects };
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(`atlas ${name}: ${atlas.w}×${atlas.h} (${kb} KB)`);
}
fs.writeFileSync(path.join(ROOT, cfg.dataFile), JSON.stringify({ note: 'Generado por scripts/urbanos/convert-urbanos.mjs: no editar a mano.', items }, null, 1) + '\n');
console.log(`${items.length} objetos → ${path.relative(ROOT, outDir)}/ y ${cfg.dataFile}`);

if (DEBUG) {
  const { atlas, rects } = packed.urbanos;
  const sheet = fill(blank(atlas.w, atlas.h), [96, 104, 112, 255]);
  over(sheet, atlas, 0, 0);
  for (const e of items.filter((i) => i.atlas === 'urbanos')) {
    const r = rects[e.frame];
    const mark = (x, y, c) => {
      for (let d = -4; d <= 4; d++) {
        for (const [px, py] of [[x + d, y], [x, y + d]]) {
          if (px >= 0 && py >= 0 && px < sheet.w && py < sheet.h) sheet.data.set(c, (py * sheet.w + px) * 4);
        }
      }
    };
    mark(Math.round(r.x + e.foot.x), Math.round(r.y + e.foot.y), [255, 40, 40, 255]);
    if (e.head) mark(Math.round(r.x + e.head.x), Math.round(r.y + e.head.y), [255, 230, 0, 255]);
  }
  fs.mkdirSync(path.join(ROOT, 'art', 'debug'), { recursive: true });
  save(sheet, path.join(ROOT, 'art', 'debug', 'urbanos.png'));
  console.log('imagen de control: art/debug/urbanos.png');
}
