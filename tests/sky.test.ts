import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/assets/manifest';
import { GAME_WIDTH, LAYOUT } from '../src/config/constants';
import { FACADE_SPECS, VERSALLES_SPECS } from '../src/graphics/facadeSpecs';
import { facadeHeight } from '../src/graphics/textures/facadeTextures';
import { CITY_LAP, CITY_PERIOD, CITY_TOP, CLOUD_LAYERS, CLOUD_MARGIN, CLOUD_SPAN, CLOUDS, cityX, cloudX, MOON, starAlpha, starSpots } from '../src/world/sky/skyMath';

interface Atlas {
  frames: Record<string, { frame: { w: number; h: number } }>;
  meta: { displayScale: number };
}
const ATLASES = import.meta.glob('../public/assets/cielo/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const FILES = Object.keys(import.meta.glob('../public/assets/cielo/*.webp', { query: '?url' })).map((f) => f.split('/').pop()!);
const atlas = (scale: number) => ATLASES[`../public/assets/cielo/cosas@${scale}.json`];
/** Alto del dibujo de la ciudad (CITY.h en scripts/cielo/generar-cielo.mjs). */
const CITY_H = 92;

describe('Cielo de plastilina', () => {
  it('están todos los dibujos, en los dos detalles', () => {
    const sky = ASSET_MANIFEST.filter((e) => e.url.startsWith('assets/cielo/')).map((e) => e.url.replace('assets/cielo/', ''));
    expect(sky.length).toBe(7);
    for (const scale of [4, 6]) {
      for (const file of sky) expect(FILES).toContain(file.replace(/@\d/, `@${scale}`));
      const { frames, meta } = atlas(scale);
      expect(meta.displayScale).toBe(1 / scale);
      const used = new Set([...CLOUDS.map((c) => c.frame), ...starSpots().map((s) => s.frame), 'luna', 'sol']);
      for (const frame of used) expect(frames[frame], `${frame}@${scale}`).toBeDefined();
    }
  });

  it('las nubes entran y salen fuera de la pantalla, nunca de golpe', () => {
    const { frames } = atlas(4);
    for (const spot of CLOUDS) {
      const width = frames[spot.frame].frame.w / 4;
      // Al dar la vuelta, tiene que haber salido entera por la izquierda y entrar por afuera de la derecha.
      expect(width, spot.frame).toBeLessThan(CLOUD_MARGIN);
      expect(CLOUD_SPAN - CLOUD_MARGIN).toBeGreaterThan(GAME_WIDTH);
      let last = cloudX(spot, 0, 0);
      for (let s = 0.25; s < 400; s += 0.25) {
        const x = cloudX(spot, 0, s);
        if (x > last) {
          expect(last + width).toBeLessThan(0);
          expect(x).toBeGreaterThan(GAME_WIDTH);
        } else expect(last - x).toBeCloseTo(CLOUD_LAYERS[spot.layer].drift * 0.25, 6);
        last = x;
      }
    }
  });

  it('las nubes de una misma capa no se enciman', () => {
    const { frames } = atlas(4);
    for (const layer of ['far', 'near'] as const) {
      const row = CLOUDS.filter((c) => c.layer === layer).sort((a, b) => a.x - b.x);
      row.forEach((c, i) => {
        const next = row[(i + 1) % row.length];
        const gap = (next.x - c.x + CLOUD_SPAN) % CLOUD_SPAN;
        expect(gap, `${layer} ${c.frame}`).toBeGreaterThan(frames[c.frame].frame.w / 4);
      });
    }
  });

  it('dos copias de la ciudad cubren siempre la pantalla', () => {
    for (let scroll = 0; scroll < 6000; scroll += 7.3) {
      const x = cityX(scroll);
      expect(x).toBeLessThanOrEqual(0);
      expect(x).toBeGreaterThan(-CITY_PERIOD);
      expect(x + 2 * CITY_PERIOD + CITY_LAP).toBeGreaterThan(GAME_WIDTH);
    }
  });

  it('las casas más bajas tapan el pie de la ciudad', () => {
    const lowest = Math.min(...[...FACADE_SPECS, ...VERSALLES_SPECS].map(facadeHeight));
    expect(CITY_TOP + CITY_H).toBeGreaterThan(LAYOUT.facadeBaseY - lowest + 20);
  });

  it('las estrellas son siempre las mismas, no tapan la luna y titilan suave', () => {
    const stars = starSpots();
    expect(starSpots()).toEqual(stars);
    expect(stars.some((s) => s.twinkle > 0)).toBe(true);
    for (const s of stars) {
      expect(Math.hypot(s.x - MOON.x, s.y - MOON.y)).toBeGreaterThan(MOON.r + 10);
      for (let t = 0; t < 12; t += 0.1) {
        const a = starAlpha(s, t);
        expect(a).toBeGreaterThan(0.5);
        expect(a).toBeLessThanOrEqual(1);
        // Sin destellos: en un cuadro casi no cambia.
        expect(Math.abs(starAlpha(s, t + 1 / 60) - a)).toBeLessThan(0.02);
      }
    }
  });
});
