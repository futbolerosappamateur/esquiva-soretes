import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH } from '../src/config/constants';
import { BARRIOS } from '../src/data/campaign';
import { ENVIRONMENTS } from '../src/data/environments';
import { PEOPLE_ATLASES } from '../src/data/people';
import { CLAY_TREES, URBAN_ART } from '../src/data/urban';
import { buildLevel } from '../src/world/levelBuilder';
import { RAIN } from '../src/world/rain';
import { flakeAt, WINTER } from '../src/world/winter';

const winter = BARRIOS.flatMap((b) => (b.levels ?? []).map((level, levelIndex) => ({ barrioId: b.id, levelIndex, level }))).filter((l) => l.level.environment === 'winter');
const sheet = (scale: number) => JSON.parse(fs.readFileSync(`public/assets/invierno/cosas@${scale}.json`, 'utf8'));

describe('el invierno', () => {
  it('ya es una ambientación terminada, está en nueve niveles y todos tienen hielo lejos de los soretes', { timeout: 60_000 }, () => {
    expect(ENVIRONMENTS.winter).toMatchObject({ ready: true, frost: true, rain: false, foliage: 'bare' });
    expect(winter).toHaveLength(9);
    for (const { barrioId, levelIndex, level } of winter) {
      const l = buildLevel({ barrioId, levelIndex }).layout;
      expect((l.puddles.length / l.length) * 1000, level.id).toBeGreaterThan(2.5);
      for (const p of l.puddles) {
        const { rx, ry } = RAIN.sizes[p.kind];
        for (const o of l.obstacles) expect(Math.abs(o.x - p.x) >= rx + RAIN.clear.x || Math.abs(o.y - p.y) >= ry + RAIN.clear.y, level.id).toBe(true);
      }
    }
  });

  it('nieva sólo en barrios que existen', () => {
    for (const id of WINTER.snowBarrios) expect(BARRIOS.some((b) => b.id === id)).toBe(true);
  });

  it('están todos los cuadros, y cada árbol pelado mide lo mismo que su mellizo con hojas', () => {
    for (const scale of [4, 6]) {
      const { frames } = sheet(scale);
      for (const n of ['copo', ...[0, 1, 2, 3].map((k) => `vaho${k}`), ...[0, 1, 2, 3, 4, 5].map((k) => `bufanda${k}`), ...[0, 1, 2].map((k) => `charco${k}`)]) expect(frames[n], n).toBeDefined();
      for (const id of CLAY_TREES) {
        const art = URBAN_ART[id];
        const { w, h } = frames[id].sourceSize;
        expect(Math.abs(w / scale - art.w / art.ppu), id).toBeLessThan(1.01);
        expect(Math.abs(h / scale - art.h / art.ppu), id).toBeLessThan(1.01);
      }
    }
  });

  it('se sabe dónde tienen el cuello los vecinos de los barrios con invierno (si falta alguno: npm run invierno)', () => {
    const { cuellos } = sheet(4).meta;
    const barrios = new Set(winter.map((l) => l.barrioId));
    const walkers = PEOPLE_ATLASES.filter((a) => a.barrio && barrios.has(a.barrio));
    expect(walkers.length).toBeGreaterThan(20);
    const known = walkers.filter((a) => cuellos[a.key.replace(/^npc-/, '')]);
    expect(known.length / walkers.length).toBeGreaterThan(0.9);
    for (const neck of Object.values(cuellos) as number[][]) {
      expect(neck).toHaveLength(21);
      // El cuello queda entre la cintura y la cabeza.
      for (let i = 2; i < neck.length; i += 2) expect(neck[i] / neck[0]).toBeGreaterThan(22);
    }
  });

  it('los copos no se van de la pantalla', () => {
    for (let i = 0; i < WINTER.flakes; i++) {
      for (let t = 0; t < 30; t += 1.3) {
        const { x, y } = flakeAt(i, t, t * 80);
        expect(x >= -10 && x <= GAME_WIDTH + 10 && y >= -10 && y <= GAME_HEIGHT + 10).toBe(true);
      }
    }
  });
});
