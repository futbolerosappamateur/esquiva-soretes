// Convierte las láminas de árboles animados (art/source/arboles/, configuración en
// scripts/arboles/arboles.json) en un atlas por árbol para el juego.
//
//   npm run arboles            → public/assets/arboles/<id>.png|json y src/data/treeArt.json
//   npm run arboles -- --debug → además, art/debug/arboles/<id>.png (los cuadros en su lienzo, con el
//                                pie y la base) y _todos.png (el primer cuadro de cada uno, a la misma escala)
//
// Para cada árbol:
//  0. Si la lámina viene de un "quitar fondo" ('limpiar'), le saca la bruma casi invisible y los bordes
//     teñidos, y lleva el dibujo a opaco (viene con alfa 248 a 253).
//  1. Corta la lámina en su grilla (los cuadros vienen en orden, fila por fila). Si las celdas no son
//     exactas ('celdas': 'sueltas'), cada pieza del dibujo va a la celda donde cae su centro.
//  2. Los cuadros redibujados ("registrar") se alinean con el primero por el tronco y la base: se busca
//     el corrimiento que más superpone lo opaco de la parte de abajo. Los de brisa ya traen el pie quieto.
//  3. La escala sale del alto del primer cuadro ('alto', en unidades). El dibujo no se re-muestrea: queda
//     a la resolución del paquete (la misma de los árboles quietos) y el juego lo dibuja a 1/ppu.
//  4. Todos los cuadros comparten un lienzo con el pie en el centro, así se pueden dar vuelta sin que el
//     tronco se corra. En el atlas van recortados (Phaser los ubica con spriteSourceSize).
//  5. La silueta (lo opaco de todos los cuadros juntos, en franjas de 3 px) sirve para elegir dónde el
//     árbol no tapa soretes, monedas ni la misión (como la de los árboles quietos).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bbox, blank, cleanAlpha, components, crop, fill, keepMain, load, over, pack, resample, save } from '../vehiculos/imagen.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEBUG = process.argv.includes('--debug');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/arboles/arboles.json'), 'utf8'));
const SRC = path.join(ROOT, cfg.fuente);
const OUT = path.join(ROOT, cfg.salida);
const DBG = path.join(ROOT, 'art/debug/arboles');
fs.mkdirSync(OUT, { recursive: true });
if (DEBUG) fs.mkdirSync(DBG, { recursive: true });

/** Lo que cuenta como opaco para medir y alinear. */
const SOLID = 128;
/** Lo que se guarda: lo más transparente no se ve y agranda los recortes. */
const KEEP = 8;
/** La silueta, con el mismo umbral que la de los árboles quietos (scripts/urbanos). */
const ROW_ALPHA = 140;

/** Al cortar por piezas: margen alrededor de cada celda (lo que se pasa de la suya no se pierde) y motas que se descartan (px). */
const CELL_PAD = 48;
const MIN_PIECE = 40;

const alpha = (img, x, y) => img.data[(y * img.w + x) * 4 + 3];

/**
 * Láminas sacadas de un "quitar fondo": queda una bruma casi invisible llena de colores (alfa 1 a 12)
 * y el dibujo no llega a opaco (alfa 248 a 253). Se borra la bruma, los bordes toman el color del
 * dibujo de al lado y el alfa se estira hasta 255.
 */
function cleanSheet(sheet) {
  cleanAlpha(sheet, { minAlpha: 24, solid: 236, radius: 2 });
  for (let i = 3; i < sheet.data.length; i += 4) sheet.data[i] = Math.min(255, Math.round(sheet.data[i] * 1.06));
}

/**
 * Los cuadros de una lámina, en orden. Con la grilla exacta se corta derecho. Si no ('sueltas': la
 * lámina no se divide justo, o los dibujos no están centrados en su celda), cada pieza del dibujo va
 * entera a la celda donde cae su centro, en un lienzo con margen.
 */
function cutCells(sheet, cols, rows, loose, id) {
  const cw = sheet.w / cols;
  const ch = sheet.h / rows;
  const cells = [];
  if (!loose) {
    if (!Number.isInteger(cw) || !Number.isInteger(ch)) throw new Error(`${id}: la lámina (${sheet.w}×${sheet.h}) no se divide en ${cols}×${rows} (¿"celdas": "sueltas"?)`);
    for (let i = 0; i < cols * rows; i++) cells.push(crop(sheet, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch));
    return cells;
  }
  const W = Math.ceil(cw) + 2 * CELL_PAD;
  const H = Math.ceil(ch) + 2 * CELL_PAD;
  for (let i = 0; i < cols * rows; i++) cells.push(blank(W, H));
  const { label, comps } = components(sheet);
  const cellOf = new Int32Array(comps.length + 1).fill(-1);
  for (const c of comps) {
    if (c.area < MIN_PIECE) continue;
    const col = Math.min(cols - 1, Math.floor((c.x0 + c.x1 + 1) / 2 / cw));
    const row = Math.min(rows - 1, Math.floor((c.y0 + c.y1 + 1) / 2 / ch));
    cellOf[c.id] = row * cols + col;
  }
  for (let y = 0; y < sheet.h; y++) {
    for (let x = 0; x < sheet.w; x++) {
      const k = cellOf[label[y * sheet.w + x]];
      if (k < 0) continue;
      const dx = x - (Math.round((k % cols) * cw) - CELL_PAD);
      const dy = y - (Math.round(Math.floor(k / cols) * ch) - CELL_PAD);
      if (dx < 0 || dy < 0 || dx >= W || dy >= H) continue;
      const s4 = (y * sheet.w + x) * 4;
      const d4 = (dy * W + dx) * 4;
      for (let c = 0; c < 4; c++) cells[k].data[d4 + c] = sheet.data[s4 + c];
    }
  }
  return cells;
}

function mask(img) {
  const m = new Uint8Array(img.w * img.h);
  for (let i = 0; i < m.length; i++) m[i] = img.data[i * 4 + 3] >= SOLID ? 1 : 0;
  return m;
}

/**
 * Corrimiento (dx, dy) que más superpone la parte de abajo del cuadro (tronco y base) con la del primero:
 * el contenido del cuadro en (x, y) va a (x + dx, y + dy) del primero. Devuelve también la superposición (0..1).
 */
function register(ref, refMask, refBox, img, maxDx = 16, maxDy = 24, from = 0.55) {
  const m = mask(img);
  const y0 = Math.round(refBox.y + refBox.h * from);
  const y1 = refBox.y + refBox.h;
  const x0 = refBox.x;
  const x1 = refBox.x + refBox.w;
  const score = (dx, dy) => {
    let inter = 0;
    let union = 0;
    for (let y = y0; y < y1; y++) {
      const sy = y - dy;
      const rowIn = sy >= 0 && sy < img.h;
      for (let x = x0; x < x1; x++) {
        const a = refMask[y * ref.w + x];
        const sx = x - dx;
        const b = rowIn && sx >= 0 && sx < img.w ? m[sy * img.w + sx] : 0;
        inter += a & b;
        union += a | b;
      }
    }
    return union ? inter / union : 0;
  };
  let best = { dx: 0, dy: 0, s: score(0, 0) };
  for (let dy = -maxDy; dy <= maxDy; dy += 2) {
    for (let dx = -maxDx; dx <= maxDx; dx += 2) {
      const s = score(dx, dy);
      if (s > best.s) best = { dx, dy, s };
    }
  }
  const coarse = best;
  for (let dy = coarse.dy - 1; dy <= coarse.dy + 1; dy++) {
    for (let dx = coarse.dx - 1; dx <= coarse.dx + 1; dx++) {
      const s = score(dx, dy);
      if (s > best.s) best = { dx, dy, s };
    }
  }
  return best;
}

/** Pie: centro de lo opaco en la franja de abajo (6 % del alto), como en los árboles quietos. */
function footX(img, box) {
  const band = Math.max(2, Math.round(box.h * 0.06));
  let sx = 0;
  let n = 0;
  for (let y = box.y + box.h - band; y < box.y + box.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (alpha(img, x, y) >= SOLID) {
        sx += x;
        n++;
      }
    }
  }
  return n ? sx / n : img.w / 2;
}

/**
 * Pie por el tronco ('pie': 'tronco'): el centro del tronco justo arriba de las raíces, en la mediana
 * de todos los cuadros (ya alineados). Sirve cuando en la base hay algo más que el árbol (un gato
 * sentado al pie corre el centro de la franja de abajo).
 */
function trunkX(cells, shifts, refBox) {
  const base = refBox.y + refBox.h;
  const centers = [];
  cells.forEach((c, i) => {
    for (let y = Math.round(base - refBox.h * 0.16); y < Math.round(base - refBox.h * 0.08); y++) {
      const sy = y - shifts[i].dy;
      if (sy < 0 || sy >= c.h) continue;
      let best = null;
      let start = -1;
      for (let x = 0; x <= c.w; x++) {
        const on = x < c.w && alpha(c, x, sy) >= SOLID;
        if (on && start < 0) start = x;
        if (!on && start >= 0) {
          if (!best || x - start > best[1] - best[0]) best = [start, x];
          start = -1;
        }
      }
      if (best) centers.push((best[0] + best[1]) / 2 + shifts[i].dx);
    }
  });
  centers.sort((a, b) => a - b);
  return centers.length ? centers[Math.floor(centers.length / 2)] : null;
}

const art = { nota: 'Generado por scripts/arboles/convert-arboles.mjs (npm run arboles): no editar a mano.', arboles: [] };
const firsts = [];
let totalGpu = 0;
let totalKb = 0;

for (const t of cfg.arboles) {
  const sheet = load(path.join(SRC, t.lamina));
  const [cols, rows] = t.grilla;
  if (t.limpiar) cleanSheet(sheet);

  // 1) Los cuadros de la lámina y cuáles se usan, en el orden en que se ven ('secuencia'; si no, todos).
  const sheetCells = cutCells(sheet, cols, rows, t.celdas === 'sueltas', t.id);
  for (const c of sheetCells) for (let k = 3; k < c.data.length; k += 4) if (c.data[k] < KEEP) c.data[k - 3] = c.data[k - 2] = c.data[k - 1] = c.data[k] = 0;
  const order = t.secuencia ?? sheetCells.map((_, i) => i);
  for (const i of order) if (!sheetCells[i]) throw new Error(`${t.id}: la secuencia pide el cuadro ${i} y la lámina tiene ${sheetCells.length}`);
  const used = [...new Set(order)].sort((a, b) => a - b);
  const cells = used.map((i) => sheetCells[i]);

  // 2) Alineación con el primero que se ve (sólo los redibujados).
  const first = used.indexOf(order[0]);
  const ref = cells[first];
  const refBox = bbox(ref, SOLID);
  const refMask = mask(ref);
  const [maxDx, maxDy] = t.buscar ?? [16, 24];
  const shifts = cells.map((c, i) => (i === first || !t.registrar ? { dx: 0, dy: 0, s: 1 } : register(ref, refMask, refBox, c, maxDx, maxDy, t.registrarDesde ?? 0.55)));

  // 3) Escala y pie (del primer cuadro: todos quedan apoyados en su base).
  const base = refBox.y + refBox.h;
  const fx = t.pieX ?? (t.pie === 'tronco' ? trunkX(cells, shifts, refBox) : null) ?? footX(ref, refBox);
  const footNote = t.pie === 'tronco' ? `  pie por el tronco: ${(fx - footX(ref, refBox)).toFixed(1)} px del centro de la base` : '';
  const ppu = refBox.h / t.alto;

  // 4) Lienzo común con el pie en el centro.
  const frames = cells.map((c, i) => {
    const b = bbox(c, KEEP);
    return { name: `${t.id}-${used[i]}`, img: crop(c, b.x, b.y, b.w, b.h), x: b.x + shifts[i].dx, y: b.y + shifts[i].dy };
  });
  const minX = Math.min(...frames.map((f) => f.x));
  const maxX = Math.max(...frames.map((f) => f.x + f.img.w));
  const minY = Math.min(...frames.map((f) => f.y));
  const maxY = Math.max(base, ...frames.map((f) => f.y + f.img.h));
  const half = Math.ceil(Math.max(fx - minX, maxX - fx));
  const left = fx - half;
  const canvas = { w: 2 * half, h: maxY - minY };
  const foot = { x: half, y: base - minY };
  for (const f of frames) {
    f.ox = Math.round(f.x - left);
    f.oy = f.y - minY;
  }

  // 5) Silueta de todos los cuadros juntos: sólo la pieza principal de cada uno (el árbol, con el gato o
  //    el pájaro si están apoyados en él). Las hojas que caen y el pájaro que se va volando son pasajeros,
  //    y como cada franja guarda sólo sus dos bordes, una hoja suelta lejos del tronco la ensancharía entera.
  const union = new Uint8Array(canvas.w * canvas.h);
  for (const f of frames) {
    const solid = blank(f.img.w, f.img.h);
    for (let i = 3; i < solid.data.length; i += 4) solid.data[i] = f.img.data[i] >= ROW_ALPHA ? 255 : 0;
    keepMain(solid, { gap: -1, minArea: 1e9 });
    for (let y = 0; y < f.img.h; y++) {
      const cy = f.oy + y;
      if (cy < 0 || cy >= canvas.h) continue;
      for (let x = 0; x < f.img.w; x++) {
        const cx = f.ox + x;
        if (cx >= 0 && cx < canvas.w && alpha(solid, x, y) > 0) union[cy * canvas.w + cx] = 1;
      }
    }
  }
  const silhouette = [];
  for (let y = 0; y < canvas.h; y += 3) {
    let l = -1;
    let r = -1;
    for (let yy = y; yy < Math.min(canvas.h, y + 3); yy++) {
      for (let x = 0; x < canvas.w; x++) {
        if (!union[yy * canvas.w + x]) continue;
        if (l < 0 || x < l) l = x;
        if (x > r) r = x;
      }
    }
    if (l >= 0) silhouette.push([y, l, r + 1]);
  }

  // Atlas: cuatro cuadros por fila (así queda casi sin lugar vacío).
  const widest = Math.max(...frames.map((f) => f.img.w));
  const { atlas, rects } = pack(frames.map((f) => ({ name: f.name, img: f.img })), cols * (widest + 2) + 2, 2);
  save(atlas, path.join(OUT, `${t.id}.png`));
  // meta.smooth: dibujos con sombreado (plastilina); el juego los filtra suave en vez de por píxeles.
  const json = { frames: {}, meta: { image: `${t.id}.png`, size: { w: atlas.w, h: atlas.h }, scale: '1', smooth: true } };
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
  fs.writeFileSync(path.join(OUT, `${t.id}.json`), JSON.stringify(json));

  art.arboles.push({
    id: t.id,
    tipo: t.tipo,
    key: `arbol-${t.id}`,
    file: t.id,
    frames: order.map((i) => `${t.id}-${i}`),
    ms: t.ms,
    loop: t.tipo === 'brisa',
    ...(t.repite ? { repite: t.repite } : {}),
    w: canvas.w,
    h: canvas.h,
    ppu: +ppu.toFixed(3),
    foot,
    rows: silhouette,
    ...(t.gemelo ? { gemelo: t.gemelo } : {}),
    ...(t.sonidos ? { sonidos: t.sonidos } : {}),
  });

  const kb = Math.round(fs.statSync(path.join(OUT, `${t.id}.png`)).size / 1024);
  const gpu = (atlas.w * atlas.h * 4) / 1048576;
  totalGpu += gpu;
  totalKb += kb;
  const moved = shifts.filter((_, i) => i !== first);
  const reg = t.registrar
    ? `  alineado: corrimiento máx ${Math.max(...moved.map((s) => Math.abs(s.dx)))}×${Math.max(...moved.map((s) => Math.abs(s.dy)))} px, superposición mín ${Math.min(...moved.map((s) => s.s)).toFixed(2)}`
    : '';
  console.log(
    `${t.id.padEnd(22)} ${frames.length} cuadros (${order.length} en la secuencia)  lienzo ${canvas.w}×${canvas.h} (${(canvas.w / ppu).toFixed(0)}×${(canvas.h / ppu).toFixed(0)} u, ${ppu.toFixed(2)} px/u)  atlas ${atlas.w}×${atlas.h} (${kb} KB, ${gpu.toFixed(1)} MB en memoria)${reg}${footNote}`,
  );

  if (DEBUG) {
    // Los cuadros en su lienzo, sobre gris, con la base (rojo) y el pie (cruz amarilla).
    const sheetOut = fill(blank(canvas.w * frames.length + 4 * (frames.length + 1), canvas.h + 8), [96, 104, 112, 255]);
    frames.forEach((f, i) => {
      const x0 = 4 + i * (canvas.w + 4);
      over(sheetOut, f.img, x0 + f.ox, 4 + f.oy);
      for (let x = x0; x < x0 + canvas.w; x++) sheetOut.data.set([230, 60, 60, 255], ((4 + foot.y) * sheetOut.w + x) * 4);
      for (let d = -6; d <= 6; d++) {
        sheetOut.data.set([255, 230, 0, 255], ((4 + foot.y - 3 + Math.min(0, d)) * sheetOut.w + x0 + foot.x) * 4);
        sheetOut.data.set([255, 230, 0, 255], ((4 + foot.y - 3) * sheetOut.w + x0 + foot.x + d) * 4);
      }
    });
    save(sheetOut, path.join(DBG, `${t.id}.png`));
    const f0 = blank(canvas.w, canvas.h);
    over(f0, frames[first].img, frames[first].ox, frames[first].oy);
    firsts.push({ img: resample(f0, 2 / ppu), foot: { x: foot.x * (2 / ppu), y: foot.y * (2 / ppu) } });
  }
}

fs.writeFileSync(path.join(ROOT, cfg.datos), JSON.stringify(art, null, 1) + '\n');
console.log(`${art.arboles.length} árboles → ${cfg.salida}/ y ${cfg.datos} (${(totalKb / 1024).toFixed(1)} MB de descarga, ${totalGpu.toFixed(1)} MB en memoria si estuvieran todos)`);

if (DEBUG) {
  // El primer cuadro de cada uno a 2 px por unidad, apoyados en la misma línea (el pibe mide 42 u = 84 px).
  // Enteros: con medidas fraccionarias los píxeles se escribirían corridos.
  const h = Math.ceil(Math.max(...firsts.map((f) => f.foot.y))) + 12;
  const w = firsts.reduce((s, f) => s + f.img.w + 10, 10) + 30;
  const all = fill(blank(w, h), [96, 104, 112, 255]);
  let x = 10;
  const groundY = h - 8;
  for (const f of firsts) {
    over(all, f.img, Math.round(x), Math.round(groundY - f.foot.y));
    x += f.img.w + 10;
  }
  for (let xx = 0; xx < w; xx++) all.data.set([230, 60, 60, 255], (groundY * w + xx) * 4);
  for (let yy = groundY - 84; yy < groundY; yy++) for (let xx = w - 22; xx < w - 12; xx++) all.data.set([255, 230, 0, 255], (yy * w + xx) * 4);
  save(all, path.join(DBG, '_todos.png'));
  console.log('imágenes de control: art/debug/arboles/');
}
