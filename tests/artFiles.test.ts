import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ROOT = 'public/assets';
const files = readdirSync(ROOT, { recursive: true }).map((f) => f.replace(/\\/g, '/'));

describe('archivos de dibujos', () => {
  it('ninguno está vacío', () => {
    const empty = files.filter((f) => {
      const s = statSync(`${ROOT}/${f}`);
      return s.isFile() && s.size === 0;
    });
    expect(empty).toEqual([]);
  });

  it('ninguna hoja pasa de lo que aguanta la placa de video de un celular', () => {
    const long = files.filter((f) => {
      if (!/@\d\.json$/.test(f)) return false;
      const size = JSON.parse(readFileSync(`${ROOT}/${f}`, 'utf8')).meta?.size;
      return size && Math.max(size.w, size.h) > 4096;
    });
    expect(long).toEqual([]);
  });
});
