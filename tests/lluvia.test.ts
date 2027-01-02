import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH, LAYOUT } from '../src/config/constants';
import { BARRIOS } from '../src/data/campaign';
import { ENVIRONMENTS } from '../src/data/environments';
import { PROP_DEFS } from '../src/world/LevelLayout';
import { buildLevel } from '../src/world/levelBuilder';
import { DROP_LAYERS, dropAt, inPuddle, RAIN } from '../src/world/rain';

const all = BARRIOS.flatMap((b) => (b.levels ?? []).map((level, levelIndex) => ({ barrioId: b.id, levelIndex, level })));
const rainy = all.filter((l) => l.level.environment === 'rain');

describe('la lluvia', () => {
  it('ya es una ambientación terminada y está en diez niveles, de barrios distintos', () => {
    expect(ENVIRONMENTS.rain).toMatchObject({ ready: true, rain: true });
    expect(rainy).toHaveLength(10);
    expect(new Set(rainy.map((l) => l.barrioId)).size).toBe(10);
  });

  it('los charcos no tapan soretes ni árboles, no están en la calle y quedan al alcance de los pies', { timeout: 60_000 }, () => {
    for (const { barrioId, levelIndex, level } of rainy) {
      const l = buildLevel({ barrioId, levelIndex }).layout;
      const per1000 = (l.puddles.length / l.length) * 1000;
      expect(per1000, level.id).toBeGreaterThan(2.5);
      expect(per1000, level.id).toBeLessThan(6);
      for (const p of l.puddles) {
        const { rx, ry } = RAIN.sizes[p.kind];
        expect(p.y).toBeGreaterThanOrEqual(LAYOUT.walkMinY);
        expect(p.y).toBeLessThanOrEqual(LAYOUT.walkMaxY);
        for (const c of l.crossings) expect(p.x + rx < c.x0 || p.x - rx > c.x1, `${level.id}: charco en la calle`).toBe(true);
        for (const o of l.obstacles) expect(Math.abs(o.x - p.x) >= rx + RAIN.clear.x || Math.abs(o.y - p.y) >= ry + RAIN.clear.y, `${level.id}: charco pegado a un sorete`).toBe(true);
        for (const o of l.props) if (PROP_DEFS[o.kind].solid) expect(inPuddle(p, o.x, o.y)).toBe(false);
      }
    }
  });

  it('sin lluvia no hay charcos, y con lluvia el resto del nivel no cambia', () => {
    const ref = { barrioId: 'san-telmo', levelIndex: 0 };
    const dry = buildLevel(ref, { environment: 'day' }).layout;
    const wet = buildLevel(ref, { environment: 'rain' }).layout;
    expect(dry.puddles).toEqual([]);
    expect(wet.puddles.length).toBeGreaterThan(10);
    expect({ ...wet, puddles: [] }).toEqual(dry);
    expect(buildLevel(ref, { environment: 'rain' }).layout.puddles).toEqual(wet.puddles);
  });

  it('patina sólo adentro del charco, tal como está dibujado', () => {
    for (const kind of [0, 1, 2] as const) {
      const { rx, ry } = RAIN.sizes[kind];
      const p = { x: 100, y: 180, kind, flip: false };
      expect(inPuddle(p, 100, 180)).toBe(true);
      expect(inPuddle(p, 100 + rx * 0.95, 180)).toBe(true);
      expect(inPuddle(p, 100 + rx * 1.05, 180)).toBe(false);
      expect(inPuddle(p, 100, 180 - ry * 1.05)).toBe(false);
      for (const scale of [4, 6]) {
        const { frames } = JSON.parse(fs.readFileSync(`public/assets/lluvia/cosas@${scale}.json`, 'utf8'));
        const size = frames[`charco${kind}`].sourceSize;
        expect(Math.abs(size.w / scale - (rx * 2 + 4))).toBeLessThan(1);
        expect(Math.abs(size.h / scale - (ry * 2 + 4))).toBeLessThan(1);
      }
    }
  });

  it('están todos los cuadros que usa el juego', () => {
    for (const scale of [4, 6]) {
      const { frames } = JSON.parse(fs.readFileSync(`public/assets/lluvia/cosas@${scale}.json`, 'utf8'));
      const names = ['gota', ...[0, 1, 2, 3].flatMap((k) => [`salpica${k}`, `onda${k}`, `chapuzon${k}`]), ...[0, 1, 2, 3, 4, 5].map((k) => `paraguas${k}`)];
      for (const n of names) expect(frames[n], `${n}@${scale}`).toBeDefined();
    }
  });

  it('las gotas caen parejo por toda la pantalla y nunca se van lejos', () => {
    for (const layer of DROP_LAYERS) {
      let left = 0;
      let n = 0;
      for (let t = 0; t < 20; t += 0.37) {
        for (let i = 0; i < layer.count; i++) {
          const { x, y } = dropAt(layer, i, t, t * 90);
          expect(x).toBeGreaterThanOrEqual(-30);
          expect(x).toBeLessThanOrEqual(GAME_WIDTH + 30);
          expect(y).toBeGreaterThanOrEqual(-30);
          expect(y).toBeLessThanOrEqual(GAME_HEIGHT + 30);
          if (x < GAME_WIDTH / 2) left++;
          n++;
        }
      }
      expect(left / n).toBeGreaterThan(0.4);
      expect(left / n).toBeLessThan(0.6);
    }
  });
});
