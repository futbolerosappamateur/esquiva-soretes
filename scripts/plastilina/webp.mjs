// Escribe dibujos en .webp con Python y Pillow (Node no trae cómo).
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import pngjs from 'pngjs';

let python;
/** El Python de esta computadora que tiene Pillow. */
export function pythonConPillow() {
  python ??= ['python', 'python3', 'py'].find((cmd) => spawnSync(cmd, ['-c', 'import PIL'], { stdio: 'ignore' }).status === 0);
  if (!python) throw new Error('Hace falta Python con Pillow para escribir los .webp (pip install pillow).');
  return python;
}

const CODE = [
  'import sys, json',
  'from PIL import Image',
  'for a, b, q in json.loads(sys.stdin.read()):',
  "    Image.open(a).save(b, 'WEBP', **(dict(lossless=True) if q is None else dict(quality=q, method=4, alpha_quality=95)))",
].join('\n');

/** Guarda los dibujos ([{ img: { w, h, data (RGBA) }, out: archivo .webp, quality (null: sin pérdida) }]), todos en una pasada. */
export function escribirWebp(list) {
  const jobs = list.map(({ img, out, quality }) => {
    const png = new pngjs.PNG({ width: img.w, height: img.h });
    Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length).copy(png.data);
    const tmp = `${out.replace(/\.webp$/, '')}.tmp.png`;
    fs.writeFileSync(tmp, pngjs.PNG.sync.write(png, { deflateLevel: 1 }));
    return [tmp, out, quality];
  });
  const r = spawnSync(pythonConPillow(), ['-c', CODE], { input: JSON.stringify(jobs), encoding: 'utf8' });
  for (const [tmp] of jobs) fs.rmSync(tmp);
  if (r.status !== 0) throw new Error(`No se pudieron escribir los .webp: ${r.stderr}`);
}
