// Lo que comparten los generadores de dibujos de plastilina (el piso y el cielo):
// cada pieza corre en su propio proceso y se guarda en .webp, en los detalles que usa el juego.
//
// Hace falta Python con Pillow para escribir los .webp (como en npm run logo).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pngjs from 'pngjs';
import { Clay } from './plastilina.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** --rapido: una pasada de prueba, sólo en ×4 y con los bordes sin suavizar. */
const FAST = process.argv.includes('--rapido');
/** Píxeles por unidad del juego de cada versión: el juego baja la que necesita la pantalla. */
const SCALES = FAST ? [4] : [4, 6];
/** Muestras por unidad: 12 se dividen justo en ×4 y ×6. */
const SAMPLES = FAST ? 4 : 12;

/** Un lienzo de plastilina con el detalle de esta corrida (`zoom`: el de una pieza que se muestra agrandada). */
export const clayOf = (w, h, { zoom = 1, ...opts } = {}) => new Clay(w, h, { samples: SAMPLES * zoom, ...opts });

/**
 * Genera las piezas pedidas en la línea de comandos (o todas) en public/assets/<carpeta>.
 *   pieces   imágenes sueltas: nombre → función que devuelve el dibujo (Clay) o sus versiones ({ sufijo: Clay })
 *   atlases  dibujos que van juntos: nombre → { cuadro → función }
 *   soft     piezas sin detalle fino (un cielo): van en una sola versión, a esos píxeles por unidad
 *   zoom     atlas que el juego muestra agrandados: cuántas veces más detalle llevan
 *   grow     atlas que van más grandes de lo que se modelaron: cuántas veces
 *   meta     datos de cada atlas para el juego (van en "meta" de su .json)
 */
export async function generar({ script, carpeta, pieces = {}, atlases = {}, soft = {}, zoom = {}, grow = {}, meta: extra = {} }) {
  const python = ['python', 'python3', 'py'].find((cmd) => spawnSync(cmd, ['-c', 'import PIL'], { stdio: 'ignore' }).status === 0);
  if (!python) throw new Error('Hace falta Python con Pillow para escribir los .webp (pip install pillow).');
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
  const save = (name, img, quality) => {
    const png = new pngjs.PNG({ width: img.w, height: img.h });
    img.data.copy(png.data);
    const tmp = path.join(OUT, `${name}.tmp.png`);
    fs.writeFileSync(tmp, pngjs.PNG.sync.write(png, { deflateLevel: 1 }));
    jobs.push([tmp, path.join(OUT, `${name}.webp`), quality]);
  };
  const flush = () => {
    const code = ['import sys, json', 'from PIL import Image', 'for a, b, q in json.loads(sys.stdin.read()):', "    Image.open(a).save(b, 'WEBP', quality=q, method=4, alpha_quality=95)"].join('\n');
    const r = spawnSync(python, ['-c', code], { input: JSON.stringify(jobs), encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`No se pudieron escribir los .webp: ${r.stderr}`);
    for (const [tmp, out] of jobs) {
      fs.rmSync(tmp);
      console.log(`  ${path.relative(ROOT, out)}: ${Math.round(fs.statSync(out).size / 1024)} KB`);
    }
  };
  /** Junta los dibujos sueltos en una sola imagen, en renglones, con aire alrededor de cada uno. */
  const atlas = (file, rendered, version) => {
    const scale = version * (zoom[file] ?? 1) * (grow[file] ?? 1);
    const pad = 2;
    const sheetW = Math.max(...Object.values(rendered).map((c) => c.w), 40) * scale + pad * 2;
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
  if (soft[name]) save(name, pieces[name]().pixels(soft[name]), 92);
  else if (pieces[name]) {
    // Una pieza puede tener varias versiones (de día y de noche): sufijo → dibujo.
    const made = pieces[name]();
    for (const [suffix, clay] of Object.entries(made instanceof Clay ? { '': made } : made)) {
      for (const scale of SCALES) save(`${name}${suffix}@${scale}`, clay.pixels(scale), 84);
    }
  } else {
    const rendered = Object.fromEntries(Object.entries(atlases[name]).map(([frame, draw]) => [frame, draw()]));
    for (const scale of SCALES) atlas(name, rendered, scale);
  }
  flush();
}
