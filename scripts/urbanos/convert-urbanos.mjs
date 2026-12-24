// Separa la plantilla de objetos de la vereda (árboles, faroles, tachos y
// soretes, art/source/urbanos/graficos-1.png) en un atlas para el juego.
//
//   npm run urbanos            → public/assets/urbanos/urbanos.png|json y src/data/urbanArt.json
//   npm run urbanos -- --debug → además, art/debug/urbanos.png (todos sobre gris, con sus puntos de apoyo)
//
// Cada objeto se recorta de su caja (scripts/urbanos/urbanos.json), se limpia
// (la bruma del fondo y los bordes teñidos de rojo y amarillo) y se guarda a
// la resolución de la plantilla: el juego lo muestra al tamaño que dice la
// configuración (alto en unidades, o ancho para los soretes). El punto de
// apoyo (pie) es el centro de la base; en los faroles, además, dónde está la luz.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bbox, blank, cleanAlpha, crop, fill, keepMain, load, over, pack, phaserAtlas, save } from '../vehiculos/imagen.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEBUG = process.argv.includes('--debug');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/urbanos/urbanos.json'), 'utf8'));
const src = load(path.join(ROOT, cfg.source));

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
  if (it.canopy) {
    // Copa para el primer plano: el tronco se desvanece hacia abajo (cuelga desde arriba de la pantalla).
    const [cut, fade] = it.canopy;
    const y0 = Math.round(img.h * cut);
    const y1 = Math.round(img.h * (cut + fade));
    for (let y = y0; y < img.h; y++) {
      const k = y >= y1 ? 0 : 1 - (y - y0) / Math.max(1, y1 - y0);
      for (let x = 0; x < img.w; x++) img.data[(y * img.w + x) * 4 + 3] *= k * k;
    }
    img = crop(img, 0, 0, img.w, y1);
  }
  const solid = bbox(img, 128);
  // Píxeles por unidad del juego: por el alto (o el ancho, en los soretes). Las copas, por el alto del árbol entero.
  const ppu = it.width ? solid.w / it.width : (it.canopy ? bb.h : solid.h) / it.height;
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
  save(atlas, path.join(outDir, `${name}.png`));
  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(phaserAtlas(`${name}.png`, atlas, rects, 1)));
  packed[name] = { atlas, rects };
  const kb = Math.round(fs.statSync(path.join(outDir, `${name}.png`)).size / 1024);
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
