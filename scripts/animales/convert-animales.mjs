// Convierte las láminas de animales (art/source/animales/, configuración en
// scripts/animales/animales.json) en un atlas por animal para el juego.
//
//   npm run animales            → public/assets/animales/<id>.png|json y src/data/animalArt.json
//   npm run animales -- --debug → además, art/debug/animales/<id>.png (cada animación con su punto de
//                                 apoyo y el piso) y _todos.png (todos a la escala del juego, junto al pibe)
//
// Para cada animación:
//  1. Limpia la lámina: la bruma casi invisible que dejan los "quitar fondo" y los bordes teñidos.
//  2. Separa cada cuadro por sus figuras (no por un rectángulo: así no entran pedazos del vecino).
//  3. Registra los cuadros por su celda (las láminas traen al animal en el mismo lugar de cada celda) y
//     los apoya en el piso de la animación (o en el suyo, con "suelo": "cuadro").
//  4. Escala todo el animal con la misma medida (alto de la cabeza, alto o largo de un cuadro de
//     referencia): nunca un cuadro por separado.
// Todos los cuadros de un animal comparten un lienzo con el punto de apoyo en el mismo lugar: al
// pasar de caminar a quedarse quieto, el animal no salta.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blank, blit, cleanAlpha, components, fill, load, over, pack, resample, save } from '../vehiculos/imagen.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEBUG = process.argv.includes('--debug');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/animales/animales.json'), 'utf8'));
const SRC_DIR = path.join(ROOT, 'art/source/animales');
const OUT_DIR = path.join(ROOT, 'public/assets/animales');
const DBG_DIR = path.join(ROOT, 'art/debug/animales');
const PPU = cfg.ppu;

fs.mkdirSync(OUT_DIR, { recursive: true });
if (DEBUG) fs.mkdirSync(DBG_DIR, { recursive: true });

// ------------------------------------------------------------------ láminas

const sheets = new Map();
/** Lámina limpia con sus figuras (se carga una sola vez). */
function sheet(file) {
  let s = sheets.get(file);
  if (s) return s;
  const img = cleanAlpha(load(path.join(SRC_DIR, file)), { minAlpha: 40 });
  const { label, comps } = components(img);
  for (const c of comps) {
    c.cx = 0;
    c.cy = 0;
  }
  // Centro de cada figura (para saber en qué celda cae).
  for (let i = 0; i < label.length; i++) {
    const id = label[i];
    if (!id) continue;
    const c = comps[id - 1];
    c.cx += i % img.w;
    c.cy += Math.floor(i / img.w);
  }
  for (const c of comps) {
    c.cx /= c.area;
    c.cy /= c.area;
  }
  s = { img, label, comps };
  sheets.set(file, s);
  return s;
}

/** Celdas de una animación: rectángulos [x, y, w, h] en la lámina. */
function cellsOf(anim, s) {
  if (anim.grilla) {
    const [cols, rows] = anim.grilla;
    const w = s.img.w / cols;
    const h = s.img.h / rows;
    const out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: c * w, y: r * h, w, h });
    return out;
  }
  if (anim.fila) {
    const { x0, paso, n, y0, y1 } = anim.fila;
    return Array.from({ length: n }, (_, i) => ({ x: x0 + i * paso, y: y0, w: paso, h: y1 - y0 }));
  }
  if (anim.figuras) {
    // Sin grilla: cada figura grande de la banda es un cuadro, centrado en sí mismo.
    const { y0, y1, xmin } = anim.figuras;
    const big = s.comps.filter((c) => c.area >= 1500 && c.cy >= y0 && c.cy <= y1 && c.x0 >= xmin).sort((a, b) => a.cx - b.cx);
    return big.map((c) => {
      const w = c.x1 - c.x0 + 1;
      return { x: (c.x0 + c.x1) / 2 - w, y: y0, w: w * 2, h: y1 - y0, only: c.id };
    });
  }
  throw new Error(`animación sin celdas: ${JSON.stringify(anim)}`);
}

/** Recorta un cuadro: las figuras cuyo centro cae en la celda (y los pedacitos pegados a ellas). */
function frameOf(s, cell) {
  const inCell = (c) => c.cx >= cell.x && c.cx < cell.x + cell.w && c.cy >= cell.y && c.cy < cell.y + cell.h;
  const minArea = Math.max(200, cell.w * cell.h * 0.004);
  const main = cell.only ? s.comps.filter((c) => c.id === cell.only) : s.comps.filter((c) => c.area >= minArea && inCell(c));
  if (!main.length) throw new Error(`celda vacía en ${JSON.stringify(cell)}`);
  let x0 = Math.min(...main.map((c) => c.x0));
  let y0 = Math.min(...main.map((c) => c.y0));
  let x1 = Math.max(...main.map((c) => c.x1));
  let y1 = Math.max(...main.map((c) => c.y1));
  // Bigotes, la punta de una oreja: pedacitos chicos dentro de la caja (agrandada un poco).
  const gx = Math.round((x1 - x0) * 0.05);
  const keep = new Set(main.map((c) => c.id));
  for (const c of s.comps) {
    if (keep.has(c.id) || c.area < 12 || c.area >= minArea) continue;
    if (c.x1 >= x0 - gx && c.x0 <= x1 + gx && c.y1 >= y0 - gx && c.y0 <= y1 + gx && (cell.only || inCell(c))) {
      keep.add(c.id);
      x0 = Math.min(x0, c.x0);
      y0 = Math.min(y0, c.y0);
      x1 = Math.max(x1, c.x1);
      y1 = Math.max(y1, c.y1);
    }
  }
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const img = blank(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y + y0) * s.img.w + (x + x0);
      if (!keep.has(s.label[si])) continue;
      const di = (y * w + x) * 4;
      img.data.set(s.img.data.subarray(si * 4, si * 4 + 4), di);
    }
  }
  return { img, x: x0, y: y0, w, h };
}

/** Medida de referencia (en píxeles de la lámina) de un cuadro apoyado en `ground`. */
function measure(fr, how, ground) {
  if (how === 'ancho') return fr.w;
  if (how === 'alto') return ground - fr.y;
  // 'cabeza': del piso a lo más alto del 45 % delantero (todos miran a la derecha), sin la cola.
  const from = Math.floor(fr.w * 0.55);
  for (let y = 0; y < fr.h; y++) {
    for (let x = from; x < fr.w; x++) if (fr.img.data[(y * fr.w + x) * 4 + 3] >= 128) return ground - (fr.y + y);
  }
  return ground - fr.y;
}

// ------------------------------------------------------------------ conversión

const art = { nota: 'Generado por scripts/animales/convert-animales.mjs (npm run animales): no editar a mano.', ppu: PPU, variantes: [] };
const lineup = [];

for (const v of cfg.variantes) {
  // 1) Todos los cuadros de todas las animaciones, registrados en su celda.
  const unique = new Map();
  const anims = {};
  for (const [name, anim] of Object.entries(v.anims)) {
    const s = sheet(anim.fuente);
    const cells = cellsOf(anim, s);
    const raw = anim.cuadros.map((i) => {
      const cell = cells[i];
      if (!cell) throw new Error(`${v.id}/${name}: no hay cuadro ${i} (hay ${cells.length})`);
      return { i, cell, fr: frameOf(s, cell) };
    });
    // Piso de la animación: el más bajo de sus cuadros (en coordenadas de celda), o el de cada uno.
    const perFrame = anim.suelo === 'cuadro';
    const ground = Math.max(...raw.map((r) => r.fr.y + r.fr.h - r.cell.y));
    const names = raw.map((r) => {
      const key = `${anim.fuente}|${JSON.stringify(anim.grilla ?? anim.fila ?? anim.figuras)}|${r.i}|${perFrame}`;
      let u = unique.get(key);
      if (!u) {
        const gy = perFrame ? r.fr.y + r.fr.h - r.cell.y : ground;
        u = {
          name: `${name}-${r.i}`,
          fr: r.fr,
          // Posición del cuadro respecto del punto de apoyo (centro de la celda, en el piso), en píxeles de la lámina.
          dx: r.fr.x - (r.cell.x + r.cell.w / 2),
          dy: r.fr.y - (r.cell.y + gy),
          groundAbs: r.cell.y + gy,
        };
        unique.set(key, u);
      }
      return u.name;
    });
    anims[name] = { frames: names, fps: anim.fps, loop: !!anim.bucle, ...(anim.velocidad ? { speed: anim.velocidad } : {}) };
  }

  // 2) Escala: una sola para todo el animal.
  const ref = v.mide;
  const refAnim = v.anims[ref.anim];
  const refName = anims[ref.anim].frames[refAnim.cuadros.indexOf(ref.cuadro)];
  const refU = [...unique.values()].find((u) => u.name === refName);
  if (!refU) throw new Error(`${v.id}: no encuentro el cuadro de referencia ${ref.anim}/${ref.cuadro}`);
  const px = measure(refU.fr, ref.como, refU.groundAbs);
  const scale = (ref.u * PPU) / px;

  // 3) Cada cuadro a la escala del juego, en un lienzo común con el punto de apoyo en el mismo lugar.
  const frames = [...unique.values()].map((u) => {
    const img = resample(u.fr.img, scale);
    return { name: u.name, img, dx: u.dx * scale, dy: u.dy * scale };
  });
  const minX = Math.floor(Math.min(...frames.map((f) => f.dx)));
  const minY = Math.floor(Math.min(...frames.map((f) => f.dy)));
  const maxX = Math.ceil(Math.max(...frames.map((f) => f.dx + f.img.w)));
  const maxY = Math.ceil(Math.max(...frames.map((f) => f.dy + f.img.h)));
  const canvas = { w: maxX - minX, h: maxY - minY };
  const anchor = { x: -minX, y: -minY };
  for (const f of frames) {
    f.ox = Math.round(f.dx - minX);
    f.oy = Math.round(f.dy - minY);
  }

  // 4) Atlas (cuadros recortados; Phaser los ubica en el lienzo con spriteSourceSize).
  const { atlas, rects } = pack(frames.map((f) => ({ name: f.name, img: f.img })), 1024, 2);
  const key = `animal-${v.id}`;
  save(atlas, path.join(OUT_DIR, `${v.id}.png`));
  // meta.smooth: dibujos con sombreado (plastilina); el juego los filtra suave en vez de por píxeles.
  const json = { frames: {}, meta: { image: `${v.id}.png`, size: { w: atlas.w, h: atlas.h }, scale: '1', smooth: true } };
  for (const f of frames) {
    const r = rects[f.name];
    json.frames[f.name] = {
      frame: { x: r.x, y: r.y, w: r.w, h: r.h },
      rotated: false,
      trimmed: true,
      spriteSourceSize: { x: f.ox, y: f.oy, w: r.w, h: r.h },
      sourceSize: { w: canvas.w, h: canvas.h },
    };
  }
  fs.writeFileSync(path.join(OUT_DIR, `${v.id}.json`), JSON.stringify(json));

  // Tamaño del cuadro de referencia, en unidades (para huellas, sombras y pruebas).
  const refF = frames.find((f) => f.name === refName);
  art.variantes.push({
    id: v.id,
    especie: v.especie,
    nombre: v.nombre,
    key,
    file: v.id,
    canvas,
    anchor,
    size: { w: +(refF.img.w / PPU).toFixed(2), h: +(refF.img.h / PPU).toFixed(2) },
    anims,
  });
  console.log(`${v.id.padEnd(14)} ${String(frames.length).padStart(2)} cuadros  lienzo ${canvas.w}×${canvas.h}  apoyo ${anchor.x},${anchor.y}  ref ${(refF.img.w / PPU).toFixed(1)}×${(refF.img.h / PPU).toFixed(1)} u  atlas ${atlas.w}×${atlas.h}`);

  if (DEBUG) {
    // Cada animación en una fila: los cuadros en su lienzo, con el piso (rojo) y el apoyo (cruz).
    const S = 3;
    const rows = Object.entries(anims);
    const cw = canvas.w * S + 8;
    const chh = canvas.h * S + 10;
    const maxN = Math.max(...rows.map(([, a]) => a.frames.length));
    const dbg = fill(blank(cw * maxN, chh * rows.length), [58, 60, 70, 255]);
    rows.forEach(([, a], ri) => {
      a.frames.forEach((n, fi) => {
        const f = frames.find((q) => q.name === n);
        const big = resample(f.img, S);
        over(dbg, big, fi * cw + 4 + f.ox * S, ri * chh + 4 + f.oy * S);
        const gy = ri * chh + 4 + anchor.y * S;
        for (let x = fi * cw + 2; x < fi * cw + cw - 2; x++) dbg.data.set([210, 70, 70, 255], (gy * dbg.w + x) * 4);
        const ax = fi * cw + 4 + anchor.x * S;
        for (let k = -4; k <= 4; k++) {
          dbg.data.set([90, 230, 120, 255], (gy * dbg.w + ax + k) * 4);
          dbg.data.set([90, 230, 120, 255], ((gy + k) * dbg.w + ax) * 4);
        }
      });
    });
    save(dbg, path.join(DBG_DIR, `${v.id}.png`));
    lineup.push({ id: v.id, f: refF, anchor });
  }
}

fs.writeFileSync(path.join(ROOT, 'src/data/animalArt.json'), JSON.stringify(art, null, 1));
console.log(`\n${art.variantes.length} animales → public/assets/animales/ y src/data/animalArt.json`);

if (DEBUG) {
  // Todos a la escala del juego (×2), junto a una barra del alto del pibe (42 u) y de un metro (31 u).
  const S = 2;
  const pad = 14;
  const W = lineup.reduce((a, l) => a + l.f.img.w * S + pad, 60);
  const H = 42 * PPU * S + 40;
  const img = fill(blank(W, H), [58, 60, 70, 255]);
  const ground = H - 20;
  for (let x = 0; x < W; x++) img.data.set([210, 70, 70, 255], (ground * W + x) * 4);
  for (let y = ground - 42 * PPU * S; y < ground; y++) for (let x = 10; x < 16; x++) img.data.set([240, 220, 120, 255], (y * W + x) * 4);
  for (let y = ground - 31 * PPU * S; y < ground; y++) for (let x = 22; x < 28; x++) img.data.set([120, 200, 240, 255], (y * W + x) * 4);
  let x = 60;
  for (const l of lineup) {
    const big = resample(l.f.img, S);
    over(img, big, x, ground - (l.anchor.y - l.f.oy) * S);
    x += big.w + pad;
  }
  save(img, path.join(DBG_DIR, '_todos.png'));
  console.log('control: art/debug/animales/');
}
