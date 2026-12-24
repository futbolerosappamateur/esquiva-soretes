// Convierte los dibujos de vehículos (láminas de 8 cuadros o autos sueltos, de
// perfil y con fondo transparente) en los atlas que usa el tránsito del juego.
//
//   npm run vehiculos                    → genera public/assets/vehiculos/*.png|json y src/data/vehicleArt.json
//   npm run vehiculos -- --debug         → además, imágenes de control en art/debug/vehiculos/
//   npm run vehiculos -- --only=mach5    → sólo esos (separados por coma)
//
// Pasos por vehículo (configuración: scripts/vehiculos/vehiculos.json):
//  1. Limpia el fondo: la bruma de alfa bajo, los bordes teñidos y lo que queda
//     suelto lejos del dibujo (polvo, humo, restos). `erase` borra a mano lo
//     que viene pegado (el humo de escape, la sombra en el piso).
//  2. Busca las ruedas (ruedas.mjs) del cuadro base.
//  3. Láminas con ocupantes animados: alinea cada cuadro con el base por sus
//     ruedas y guarda sólo lo que cambia dentro de la cabina (los ocupantes).
//     Así la carrocería es siempre la misma imagen y no "baila".
//  4. Recorta el centro de cada rueda (llanta y parte del neumático) como un
//     disco aparte, que el juego hace girar encima de la carrocería.
//  5. Achica todo a `pxPerUnit` píxeles por unidad del juego y arma un atlas.
//
// Las criaturas (el tiranosaurio) no tienen ruedas: se alinean por los pies y
// se guardan los cuadros enteros (es una animación de correr).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bbox,
  blank,
  boxBlurPremul,
  cleanAlpha,
  crop,
  dilate,
  erase,
  erode,
  feather,
  fill,
  flipX,
  keepMain,
  load,
  over,
  pack,
  phaserAtlas,
  resample,
  sampleBilinear,
  save,
  warpSimilarity,
} from './imagen.mjs';
import { findWheels, houghWheels, isFloorShadow, similarityFrom } from './ruedas.mjs';

/** Ruedas de un cuadro: por Hough y, si no, por el borde de abajo. */
const detectWheels = (img) => houghWheels(img) ?? findWheels(img);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const DEBUG = args.includes('--debug');
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/vehiculos/vehiculos.json'), 'utf8'));
const PPU = cfg.pxPerUnit;
const OUT = path.join(ROOT, cfg.outDir);
const DEBUG_DIR = path.join(ROOT, 'art', 'debug', 'vehiculos');
const D = cfg.defaults;

function splitGrid(img, cols, rows) {
  const out = [];
  const cw = img.w / cols;
  const ch = img.h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = Math.round(c * cw);
      const y0 = Math.round(r * ch);
      out.push(crop(img, x0, y0, Math.round((c + 1) * cw) - x0, Math.round((r + 1) * ch) - y0));
    }
  }
  return out;
}

function cleanFrame(img, v, index) {
  const o = { ...v, ...((v.frameOptions ?? {})[index] ?? {}) };
  if (o.decontaminate === false) {
    for (let i = 3; i < img.data.length; i += 4) if (img.data[i] < (o.minAlpha ?? D.minAlpha)) img.data[i] = 0;
  } else cleanAlpha(img, { minAlpha: o.minAlpha ?? D.minAlpha });
  const rects = [...(v.erase ?? []), ...((v.eraseFrames ?? {})[index] ?? [])];
  erase(img, rects);
  keepMain(img, { minArea: o.minArea ?? D.minArea, gap: o.gap ?? D.gap, keepFar: o.keepFar ?? false });
  return img;
}

/**
 * Sombra pintada en el piso (algunos autos la traen): gris claro debajo de la
 * línea de las ruedas. Sólo se borra fuera de las ruedas y por debajo de la
 * mitad de abajo de las llantas, donde la carrocería ya no llega.
 */
function eraseFloorShadow(img, wheels) {
  const ground = Math.max(...wheels.map((w) => w.cy + w.r));
  const top = Math.min(...wheels.map((w) => w.cy));
  // Las ruedas en perspectiva son elipses: se protege la elipse (más angosta), no el círculo.
  const inWheel = (x, y) => wheels.some((w) => Math.hypot((x - w.cx) / (w.aspect ?? 1), y - w.cy) <= w.r + 1);
  const ok = (x, y) => y >= top && y < img.h && x >= 0 && x < img.w && img.data[(y * img.w + x) * 4 + 3] > 0 && !inWheel(x, y) && isFloorShadow(img, x, y);
  const seen = new Uint8Array(img.w * img.h);
  const stack = [];
  for (let y = Math.max(0, Math.floor(ground - 3)); y < img.h; y++) {
    for (let x = 0; x < img.w; x++) if (ok(x, y)) stack.push(y * img.w + x);
  }
  while (stack.length) {
    const j = stack.pop();
    if (seen[j]) continue;
    seen[j] = 1;
    img.data[j * 4 + 3] = 0;
    const x = j % img.w;
    const y = (j - x) / img.w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (ok(nx, ny) && !seen[ny * img.w + nx]) stack.push(ny * img.w + nx);
    }
  }
}

/** Disco de radio `rr` centrado en (cx, cy) (subpíxel), con el borde suavizado. */
function rotorDisc(img, cx, cy, rr, aspect = 1) {
  const size = Math.ceil(rr) * 2 + 2;
  const out = blank(size, size);
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const d = Math.hypot(dx, dy);
      const cover = Math.max(0, Math.min(1, rr - d + 0.5));
      if (cover <= 0) continue;
      const p = sampleBilinear(img, cx + dx * aspect - 0.5, cy + dy - 0.5);
      const k = (y * size + x) * 4;
      out.data[k] = p[0];
      out.data[k + 1] = p[1];
      out.data[k + 2] = p[2];
      out.data[k + 3] = p[3] * cover;
    }
  }
  return out;
}

/**
 * Lo que cambia entre un cuadro (ya alineado) y el base, dentro de la cabina:
 * se comparan las dos imágenes desenfocadas (así un borde corrido medio píxel
 * no cuenta como cambio), se descartan las líneas finas y se agranda la zona
 * con un borde suave.
 */
function occupantMask(base, warped, region, threshold) {
  const { w, h } = base;
  const B = boxBlurPremul(base, 2);
  const W = boxBlurPremul(warped, 2);
  let mask = new Uint8Array(w * h);
  for (let y = Math.max(0, region.y0); y < Math.min(h, region.y1); y++) {
    for (let x = Math.max(0, region.x0); x < Math.min(w, region.x1); x++) {
      const i = (y * w + x) * 4;
      const d = (Math.abs(B[i] - W[i]) + Math.abs(B[i + 1] - W[i + 1]) + Math.abs(B[i + 2] - W[i + 2])) / 255 + Math.abs(B[i + 3] - W[i + 3]);
      if (d > threshold) mask[y * w + x] = 1;
    }
  }
  mask = dilate(erode(mask, w, h, 2), w, h, 2);
  mask = dilate(mask, w, h, 6);
  // Fuera de la región no se toca nada (la carrocería es siempre la del base).
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < region.y0 || y >= region.y1 || x < region.x0 || x >= region.x1) mask[y * w + x] = 0;
  return feather(mask, w, h, 4);
}

const results = [];
const vehicles = cfg.vehicles.filter((v) => !only || only.includes(v.id));
if (DEBUG) fs.mkdirSync(DEBUG_DIR, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

for (const v of vehicles) {
  const src = load(path.join(ROOT, v.source));
  const raw = v.grid ? splitGrid(src, v.grid[0], v.grid[1]) : [src];
  const frames = raw.map((f, i) => cleanFrame(f, v, i));
  const baseIndex = v.base ?? 0;
  const base = frames[baseIndex];
  const creature = v.kind === 'creature';
  const wheels = creature ? [] : (v.wheels?.map(([cx, cy, r, aspect, rotor]) => ({ cx, cy, r, aspect, rotor })) ?? detectWheels(base));
  if (!creature && (!wheels || wheels.length < 2)) {
    console.error(`${v.id}: no encontré las ruedas; poné "wheels" a mano en la configuración`);
    process.exitCode = 1;
    continue;
  }
  // Ruedas de cada cuadro (para alinearlos) y la sombra del piso fuera.
  const frameWheels = frames.map((f, i) => (creature ? null : i === baseIndex ? wheels : detectWheels(f)));
  if (!creature) {
    frames.forEach((f, i) => {
      if (v.shadow === false) return;
      eraseFloorShadow(f, frameWheels[i] ?? wheels);
      keepMain(f, { minArea: v.minArea ?? D.minArea, gap: v.gap ?? D.gap, keepFar: (v.frameOptions ?? {})[i]?.keepFar ?? false });
    });
  }
  const bb = bbox(base, 128);

  // Escala: la altura del dibujo base pasa a `height` unidades.
  const scale = (v.height * PPU) / bb.h;
  const margin = Math.ceil(3 / scale);
  const box = { x: bb.x - margin, y: bb.y - margin, w: bb.w + margin * 2, h: bb.h + margin * 2 };
  const toBody = (x, y) => ({ x: (x - box.x) * scale, y: (y - box.y) * scale });
  const body = resample(crop(base, box.x, box.y, box.w, box.h), scale);
  const outFrames = [{ name: 'body', img: body }];
  const entry = {
    id: v.id,
    key: `auto-${v.id}`,
    file: `${v.id}.png`,
    ppu: PPU,
    faces: v.faces === 'left' ? -1 : 1,
    body: { w: body.w, h: body.h },
  };

  if (creature) {
    // Cuadros enteros, alineados por los pies (fila más baja) y el centro del cuerpo.
    const cells = [];
    const boxes = frames.map((f) => bbox(f, 128));
    const maxW = Math.max(...boxes.map((b) => b.w));
    const maxH = Math.max(...boxes.map((b) => b.h));
    const fw = Math.ceil((maxW + margin * 2) * scale);
    const fh = Math.ceil((maxH + margin * 2) * scale);
    frames.forEach((f, i) => {
      const b = boxes[i];
      const cx = b.x + b.w / 2;
      const c = crop(f, Math.round(cx - fw / scale / 2), Math.round(b.y + b.h + margin - fh / scale), Math.round(fw / scale), Math.round(fh / scale));
      const small = resample(c, scale);
      cells.push(small);
      outFrames.push({ name: `f${i}`, img: small });
    });
    outFrames.shift();
    entry.body = { w: cells[0].w, h: cells[0].h };
    entry.groundY = cells[0].h - Math.round(margin * scale);
    entry.frames = cells.length;
  } else {
    const wb = wheels.map((wh) => ({ ...toBody(wh.cx, wh.cy), r: wh.r * scale }));
    entry.groundY = Math.max(...wb.map((w) => w.y + w.r));
    entry.wheels = wb.map((w, i) => {
      const src = wheels[i];
      const factor = src.rotor ?? (Array.isArray(v.rotor) ? v.rotor[i] : (v.rotor ?? D.rotor));
      const aspect = src.aspect ?? 1;
      const rr = w.r * factor;
      outFrames.push({ name: `w${i}`, img: rotorDisc(body, w.x, w.y, rr, aspect) });
      const out = { x: +w.x.toFixed(2), y: +w.y.toFixed(2), r: +w.r.toFixed(2), rr: +rr.toFixed(2) };
      // Llanta en perspectiva: el juego la gira dentro de un contenedor achatado a lo ancho.
      if (aspect !== 1) out.sx = aspect;
      return out;
    });

    // Ocupantes: lo que cambia en la cabina de cada cuadro, alineado con el base.
    if (frames.length > 1 && v.occupants !== false) {
      const cab = v.cabin ?? D.cabin;
      const region = {
        x0: Math.round(bb.x + bb.w * cab[0]),
        y0: Math.round(bb.y + bb.h * cab[1]),
        x1: Math.round(bb.x + bb.w * cab[2]),
        y1: Math.round(bb.y + bb.h * cab[3]),
      };
      entry.overlays = [];
      const reg = [];
      frames.forEach((f, i) => {
        if (i === baseIndex || (v.use && !v.use.includes(i))) {
          entry.overlays.push(null);
          return;
        }
        const fw = frameWheels[i];
        let T = v.trustCells ? { s: 1, rot: 0, tx: 0, ty: 0 } : null;
        if (fw) {
          const t = similarityFrom(fw, wheels);
          // Una alineación creíble: poco giro (los rebotes inclinan el auto) y casi el mismo tamaño, con las ruedas del mismo radio.
          const ok = Math.abs(t.rot) < (6 * Math.PI) / 180 && Math.abs(t.s - 1) < 0.07 && fw.every((w, k) => Math.abs(w.r / wheels[k].r - 1) < 0.2);
          if (ok) T = t;
        }
        // Sin alineación creíble, ese cuadro no aporta ocupantes (así nunca se deforma la carrocería).
        // Con "trustCells", los cuadros de la lámina vienen alineados en su celda y se usan tal cual.
        if (!T) {
          reg.push({ i, s: 0, rot: 0, tx: 0, ty: 0, wheels: false });
          entry.overlays.push(null);
          return;
        }
        reg.push({ i, s: +T.s.toFixed(3), rot: +((T.rot * 180) / Math.PI).toFixed(2), tx: Math.round(T.tx), ty: Math.round(T.ty), wheels: T.s !== 1 || T.tx !== 0 || T.ty !== 0 });
        const warped = warpSimilarity(f, base.w, base.h, T);
        const m = occupantMask(base, warped, region, v.diff ?? D.diff);
        let any = false;
        for (let p = 0; p < m.length; p++) {
          const a = warped.data[p * 4 + 3] * m[p];
          warped.data[p * 4 + 3] = a;
          if (a > 8) any = true;
        }
        if (!any) {
          entry.overlays.push(null);
          return;
        }
        const small = resample(crop(warped, box.x, box.y, box.w, box.h), scale);
        const ob = bbox(small, 6);
        if (!ob) {
          entry.overlays.push(null);
          return;
        }
        const piece = crop(small, ob.x, ob.y, ob.w, ob.h);
        outFrames.push({ name: `o${i}`, img: piece });
        entry.overlays.push({ x: ob.x, y: ob.y });
      });
      if (DEBUG) console.log(`  ${v.id} alineación:`, reg.map((r) => `${r.i}:s${r.s} ${r.rot}° (${r.tx},${r.ty})${r.wheels ? '' : ' sin ruedas'}`).join('  '));
    }

    // Cuadros enteros (la aparición del DeLorean): con la misma escala y en el
    // lugar de su celda, que coincide casi con el del base.
    if (v.full?.length) {
      entry.full = [];
      // El brillo de la aparición se sale de la caja del auto: se recorta con margen.
      const ext = Math.round(Math.max(box.w, box.h) * 0.2);
      const e = ext * scale;
      for (const i of v.full) {
        const small = resample(crop(frames[i], box.x - ext, box.y - ext, box.w + ext * 2, box.h + ext * 2), scale);
        const ob = bbox(small, 4);
        if (!ob) continue;
        outFrames.push({ name: `m${i}`, img: crop(small, ob.x, ob.y, ob.w, ob.h) });
        entry.full.push({ frame: i, x: Math.round(ob.x - e), y: Math.round(ob.y - e) });
      }
    }
  }

  // Carteles con letras (TAXI): en la versión espejada se vuelven a dar vuelta para que se lean.
  if (v.readable?.length && !creature) {
    const mirrored = flipX(body);
    for (const [x0, y0, x1, y1] of v.readable) {
      const a = toBody(x0, y0);
      const b = toBody(x1, y1);
      const piece = crop(body, Math.floor(a.x), Math.floor(a.y), Math.ceil(b.x - a.x), Math.ceil(b.y - a.y));
      const mx = body.w - Math.floor(a.x) - piece.w;
      for (let yy = 0; yy < piece.h; yy++) {
        for (let xx = 0; xx < piece.w; xx++) {
          const s = (yy * piece.w + xx) * 4;
          const d = ((Math.floor(a.y) + yy) * mirrored.w + mx + xx) * 4;
          for (let k = 0; k < 4; k++) mirrored.data[d + k] = piece.data[s + k];
        }
      }
    }
    outFrames.push({ name: 'body-m', img: mirrored });
    entry.mirrored = true;
  }

  const { atlas, rects } = pack(outFrames);
  save(atlas, path.join(OUT, `${v.id}.png`));
  fs.writeFileSync(path.join(OUT, `${v.id}.json`), JSON.stringify(phaserAtlas(`${v.id}.png`, atlas, rects, 1 / PPU)));
  entry.lengthU = +(entry.body.w / PPU).toFixed(1);
  entry.heightU = +(entry.body.h / PPU).toFixed(1);
  results.push(entry);
  const kb = Math.round(fs.statSync(path.join(OUT, `${v.id}.png`)).size / 1024);
  console.log(`${v.id}: ${entry.lengthU}×${entry.heightU} u, atlas ${atlas.w}×${atlas.h} (${kb} KB)${entry.overlays ? `, ocupantes en ${entry.overlays.filter(Boolean).length} cuadros` : ''}${entry.frames ? `, ${entry.frames} cuadros` : ''}`);

  if (DEBUG) {
    // Control: el base con las ruedas marcadas y cada cuadro compuesto (base + ocupantes).
    const cellW = body.w + 8;
    const n = 1 + (entry.overlays?.length ?? entry.frames ?? 0);
    const sheet = fill(blank(cellW * Math.min(n, 5), (body.h + 8) * Math.ceil(n / 5)), [96, 104, 112, 255]);
    const drawCircle = (img, ox, oy, cx, cy, r, color) => {
      for (let t = 0; t < 360; t += 0.5) {
        const x = Math.round(ox + cx + r * Math.cos((t * Math.PI) / 180));
        const y = Math.round(oy + cy + r * Math.sin((t * Math.PI) / 180));
        if (x >= 0 && y >= 0 && x < img.w && y < img.h) img.data.set(color, (y * img.w + x) * 4);
      }
    };
    if (creature) {
      outFrames.forEach((f, i) => over(sheet, f.img, (i % 5) * cellW + 4, Math.floor(i / 5) * (body.h + 8) + 4));
    } else {
      over(sheet, body, 4, 4);
      for (const w of entry.wheels) {
        drawCircle(sheet, 4, 4, w.x, w.y, w.r, [255, 40, 40, 255]);
        drawCircle(sheet, 4, 4, w.x, w.y, w.rr, [40, 255, 80, 255]);
      }
      for (let y = 0; y < sheet.h && y < body.h + 8; y++) {
        const yy = Math.round(4 + entry.groundY);
        if (y === yy) for (let x = 0; x < body.w + 8; x += 3) sheet.data.set([255, 255, 0, 255], (y * sheet.w + x) * 4);
      }
      (entry.overlays ?? []).forEach((o, i) => {
        const k = i + 1;
        const ox = (k % 5) * cellW + 4;
        const oy = Math.floor(k / 5) * (body.h + 8) + 4;
        over(sheet, body, ox, oy);
        if (o) over(sheet, outFrames.find((f) => f.name === `o${i}`).img, ox + o.x, oy + o.y);
      });
    }
    save(sheet, path.join(DEBUG_DIR, `${v.id}.png`));
  }
}

// Datos para el juego (se mezclan con los que ya estaban si se convirtió sólo una parte).
const dataPath = path.join(ROOT, cfg.dataFile);
let previous = [];
if (only && fs.existsSync(dataPath)) previous = JSON.parse(fs.readFileSync(dataPath, 'utf8')).vehicles ?? [];
const byId = new Map(previous.map((e) => [e.id, e]));
for (const e of results) byId.set(e.id, e);
const ordered = cfg.vehicles.map((v) => byId.get(v.id)).filter(Boolean);
fs.writeFileSync(dataPath, JSON.stringify({ note: 'Generado por scripts/vehiculos/convert-vehiculos.mjs: no editar a mano.', vehicles: ordered }, null, 1) + '\n');
console.log(`${results.length} vehículos → ${path.relative(ROOT, OUT)}/ y ${cfg.dataFile}`);
if (DEBUG) console.log(`imágenes de control en ${path.relative(ROOT, DEBUG_DIR)}/`);

// Hoja de control con todos (--debug): el cuerpo de cada uno con sus ruedas, para revisarlos de un vistazo.
if (DEBUG && results.length > 1) {
  const files = results.map((e) => path.join(DEBUG_DIR, `${e.id}.png`)).filter((f) => fs.existsSync(f));
  const thumbs = files.map((f) => {
    const img = load(f);
    const w = Math.min(img.w, 340);
    return { name: path.basename(f, '.png'), img: crop(img, 0, 0, w, Math.min(img.h, 300)) };
  });
  const cols = 6;
  const cw = 344;
  const ch = Math.max(...thumbs.map((t) => t.img.h)) + 4;
  const all = fill(blank(cw * cols, ch * Math.ceil(thumbs.length / cols)), [60, 64, 70, 255]);
  thumbs.forEach((t, i) => over(all, t.img, (i % cols) * cw, Math.floor(i / cols) * ch));
  save(resample(all, 0.5), path.join(DEBUG_DIR, '_todos.png'));
  console.log(`hoja con todos: ${path.relative(ROOT, path.join(DEBUG_DIR, '_todos.png'))} (orden: ${thumbs.map((t) => t.name).join(', ')})`);
}
