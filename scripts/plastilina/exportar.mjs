// Lo que comparten los generadores de dibujos de plastilina (el piso y el cielo):
// cada pieza corre en su propio proceso y se guarda en .webp, en los detalles que usa el juego.
//
// Hace falta Python con Pillow para escribir los .webp (como en npm run logo).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Clay } from './plastilina.mjs';
import { escribirWebp, pythonConPillow } from './webp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** --rapido: una pasada de prueba, sólo en ×4 y con los bordes sin suavizar. */
const FAST = process.argv.includes('--rapido');
/** Píxeles por unidad del juego de cada versión: el juego baja la que necesita la pantalla. */
const SCALES = FAST ? [4] : [4, 6];
/** Muestras por unidad: 12 se dividen justo en ×4 y ×6. */
const SAMPLES = FAST ? 4 : 12;
/** El lado más largo de una hoja de dibujos: lo que aguanta cualquier placa de video. */
const MAX_SIDE = 4096;

/** Un lienzo de plastilina con el detalle de esta corrida (`zoom`: el de una pieza que se muestra agrandada). */
export const clayOf = (w, h, { zoom = 1, ...opts } = {}) => new Clay(w, h, { samples: SAMPLES * zoom, ...opts });

/**
 * Genera las piezas pedidas en la línea de comandos (o todas) en public/assets/<carpeta>.
 *   pieces   imágenes sueltas: nombre → función que devuelve el dibujo (Clay) o sus versiones ({ sufijo: Clay })
 *   atlases  dibujos que van juntos: nombre → { cuadro → función que devuelve el dibujo, o sus versiones ({ sufijo: Clay }) }
 *   soft     piezas sin detalle fino (un cielo): van en una sola versión, a esos píxeles por unidad
 *   zoom     atlas que el juego muestra agrandados: cuántas veces más detalle llevan
 *   grow     atlas que van más grandes de lo que se modelaron: cuántas veces
 *   recortar guarda cada cuadro sin el aire de alrededor (el juego lo muestra igual): para los que se mueven mucho
 *   meta     datos de cada atlas para el juego (van en "meta" de su .json). Con `origin`, los cuadros
 *            llevan ese punto de apoyo: ahí se paran y sobre ese punto se dan vuelta.
 */
export async function generar({ script, carpeta, pieces = {}, atlases = {}, soft = {}, zoom = {}, grow = {}, recortar = false, meta: extra = {} }) {
  pythonConPillow();
  const names = [...Object.keys(pieces), ...Object.keys(atlases)];
  const wanted = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const unknown = wanted.filter((n) => !names.includes(n));
  if (unknown.length) throw new Error(`No existe: ${unknown.join(', ')} (hay ${names.join(', ')})`);
  if (wanted.length !== 1) {
    // Cada pieza en su proceso: tarda lo que la más lenta.
    const flags = process.argv.slice(2).filter((a) => a.startsWith('-'));
    const env = { ...process.env, PLASTILINA_PIEZA: '1' };
    const run = (n) => new Promise((done) => spawn(process.execPath, [fileURLToPath(script), n, ...flags], { stdio: 'inherit', env }).on('exit', done));
    // De a pocos, para no ocupar toda la computadora.
    const queue = wanted.length ? wanted : names;
    let failed = false;
    const worker = async () => {
      for (let n = queue.shift(); n; n = queue.shift()) if ((await run(n)) !== 0) failed = true;
    };
    await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism() - 2) }, worker));
    process.exit(failed ? 1 : 0);
  }

  const OUT = path.join(ROOT, 'public', 'assets', carpeta);
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [];
  const save = (name, img, quality) => jobs.push({ img, out: path.join(OUT, `${name}.webp`), quality });
  const flush = () => {
    escribirWebp(jobs);
    for (const { out } of jobs) if (!fs.statSync(out).size) throw new Error(`Salió vacío: ${path.relative(ROOT, out)}`);
    for (const { out } of jobs) console.log(`  ${path.relative(ROOT, out)}: ${Math.round(fs.statSync(out).size / 1024)} KB`);
  };
  /** Dónde hay dibujo en un cuadro: [x, y, ancho, alto], con un píxel de margen. */
  const drawn = ({ w, h, data }) => {
    let [x0, y0, x1, y1] = [w, h, -1, -1];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] < 3) continue;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
    if (x1 < 0) return [0, 0, 1, 1];
    [x0, y0, x1, y1] = [Math.max(0, x0 - 1), Math.max(0, y0 - 1), Math.min(w - 1, x1 + 1), Math.min(h - 1, y1 + 1)];
    return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  };
  /** Como atlas(), pero cada cuadro recortado y en una hoja más o menos cuadrada. */
  const tightAtlas = (file, key, rendered, version) => {
    const scale = version * (zoom[key] ?? 1);
    const pad = 2;
    const cells = Object.entries(rendered).map(([name, clay]) => {
      const img = clay.pixels(scale);
      // Una pieza de un dibujo más grande (un barrio del mapa) dice dónde va: clay.at = { x, y, w, h }.
      return { name, img, box: drawn(img), at: clay.at ?? { x: 0, y: 0, w: clay.w, h: clay.h } };
    });
    const area = cells.reduce((sum, { box }) => sum + (box[2] + pad * 2) * (box[3] + pad * 2), 0);
    const sheetW = Math.max(Math.ceil(Math.sqrt(area * 1.08)), ...cells.map(({ box }) => box[2] + pad * 2));
    // Los más altos primero: los renglones quedan parejos.
    let [x, y, rowH] = [0, 0, 0];
    for (const cell of [...cells].sort((a, b) => b.box[3] - a.box[3])) {
      const [, , w, h] = cell.box;
      if (x + w + pad * 2 > sheetW) [x, y, rowH] = [0, y + rowH, 0];
      cell.spot = [x + pad, y + pad];
      x += w + pad * 2;
      rowH = Math.max(rowH, h + pad * 2);
    }
    const sheet = { w: sheetW, h: y + rowH, data: Buffer.alloc(sheetW * (y + rowH) * 4) };
    const { origin } = extra[key] ?? {};
    const frames = {};
    for (const { name, img, box: [bx, by, w, h], spot: [ox, oy], at } of cells) {
      for (let j = 0; j < h; j++) img.data.copy(sheet.data, ((oy + j) * sheetW + ox) * 4, ((by + j) * img.w + bx) * 4, ((by + j) * img.w + bx + w) * 4);
      frames[name] = { frame: { x: ox, y: oy, w, h }, rotated: false, trimmed: true, spriteSourceSize: { x: at.x * scale + bx, y: at.y * scale + by, w, h }, sourceSize: { w: at.w * scale, h: at.h * scale }, ...(origin ? { pivot: origin } : {}) };
    }
    save(`${file}@${version}`, sheet, 90);
    const meta = { image: `${file}@${version}.webp`, format: 'RGBA8888', size: { w: sheet.w, h: sheet.h }, scale: '1', displayScale: 1 / scale, smooth: true, ...extra[key] };
    fs.writeFileSync(path.join(OUT, `${file}@${version}.json`), JSON.stringify({ frames, meta }));
  };
  /** Junta los dibujos sueltos en una sola imagen, en renglones, con aire alrededor de cada uno. */
  const atlas = (file, rendered, version) => {
    const scale = version * (zoom[file] ?? 1) * (grow[file] ?? 1);
    const pad = 2;
    const clays = Object.values(rendered);
    // Una columna con el dibujo más ancho; si queda más larga de lo que aguanta la placa de video
    // de un celular (y más de 16.383 píxeles no entran en un .webp), una hoja más o menos cuadrada.
    const column = Math.max(...clays.map((c) => c.w), 40) * scale + pad * 2;
    const area = clays.reduce((sum, c) => sum + (c.w * scale + pad * 2) * (c.h * scale + pad * 2), 0);
    const long = clays.reduce((sum, c) => sum + c.h * scale + pad * 2, 0) > MAX_SIDE;
    const sheetW = long ? Math.max(column, Math.ceil(Math.sqrt(area * 1.15))) : column;
    let x = pad;
    let y = pad;
    let rowH = 0;
    const frames = {};
    const placed = [];
    for (const [name, clay] of Object.entries(rendered)) {
      const img = clay.pixels(scale);
      if (x + img.w + pad > sheetW) {
        x = pad;
        y += rowH + pad * 2;
        rowH = 0;
      }
      frames[name] = { frame: { x, y, w: img.w, h: img.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: img.w, h: img.h }, sourceSize: { w: img.w, h: img.h } };
      placed.push([img, x, y]);
      x += img.w + pad * 2;
      rowH = Math.max(rowH, img.h);
    }
    const sheet = { w: sheetW, h: y + rowH + pad, data: Buffer.alloc(sheetW * (y + rowH + pad) * 4) };
    for (const [img, ox, oy] of placed) for (let j = 0; j < img.h; j++) img.data.copy(sheet.data, ((oy + j) * sheetW + ox) * 4, j * img.w * 4, (j + 1) * img.w * 4);
    save(`${file}@${version}`, sheet, 90);
    const meta = { image: `${file}@${version}.webp`, format: 'RGBA8888', size: { w: sheet.w, h: sheet.h }, scale: '1', displayScale: (grow[file] ?? 1) / scale, smooth: true, ...extra[file] };
    fs.writeFileSync(path.join(OUT, `${file}@${version}.json`), JSON.stringify({ frames, meta }));
  };

  const [name] = wanted;
  /** Una imagen sin el aire de alrededor. */
  const crop = (img) => {
    const [x, y, w, h] = drawn(img);
    const data = Buffer.alloc(w * h * 4);
    for (let j = 0; j < h; j++) img.data.copy(data, j * w * 4, ((y + j) * img.w + x) * 4, ((y + j) * img.w + x + w) * 4);
    return { w, h, data };
  };
  if (soft[name]) {
    const img = pieces[name]().pixels(soft[name]);
    save(name, recortar ? crop(img) : img, 92);
  } else if (pieces[name]) {
    // Una pieza puede tener varias versiones (de día y de noche): sufijo → dibujo.
    const made = pieces[name]();
    for (const [suffix, clay] of Object.entries(made instanceof Clay ? { '': made } : made)) {
      for (const scale of SCALES) save(`${name}${suffix}@${scale}`, clay.pixels(scale), 84);
    }
  } else {
    // Un atlas también puede venir en varias versiones (zapatillas limpias y embarradas): una hoja por cada una.
    const sheets = {};
    for (const [frame, draw] of Object.entries(atlases[name])) {
      const made = draw();
      for (const [suffix, clay] of Object.entries(made instanceof Clay ? { '': made } : made)) (sheets[suffix] ??= {})[frame] = clay;
    }
    for (const [suffix, rendered] of Object.entries(sheets)) for (const scale of SCALES) recortar ? tightAtlas(`${name}${suffix}`, name, rendered, scale) : atlas(`${name}${suffix}`, rendered, scale);
  }
  flush();
}
