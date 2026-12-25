import { describe, expect, it } from 'vitest';
import geoRaw from '../public/data/caba-barrios.geojson?raw';
import { BARRIOS, normalizeName } from '../src/data/campaign';
import { CITY_ART, CITY_ATLASES, cityFiles } from '../src/data/cityFiles';
import { clayTint, pickColors, touchingBarrios } from '../src/world/map/barrioColors';
import { CITY_FRAME, parseBarriosGeoJson, projectCity, rasterizeMap, scaleProjected } from '../src/world/map/geo';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Atlas {
  frames: Record<string, { frame: Box; spriteSourceSize: Box; sourceSize: { w: number; h: number } }>;
  meta: { displayScale: number; smooth: boolean };
}
const ATLASES = import.meta.glob('../public/assets/mapa/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const FILES = Object.keys(import.meta.glob('../public/assets/mapa/*', { query: '?url' })).map((f) => f.split('/').pop()!);

const map = projectCity(parseBarriosGeoJson(JSON.parse(geoRaw)));
const raster = rasterizeMap(scaleProjected(map, 2));
const order = BARRIOS.map((b) => map.barrios.findIndex((g) => g.key === normalizeName(b.geoName)));

describe('Mapa de plastilina', () => {
  it('están todos los archivos, en los dos detalles, y ninguno de más', () => {
    const wanted = [4, 6].flatMap((scale) => [CITY_ART.base, ...CITY_ATLASES].flatMap((key) => Object.values(cityFiles(key, scale)))).map((f) => f.split('/').pop()!);
    expect([...FILES].sort()).toEqual(wanted.sort());
  });

  it.each([4, 6])('cada barrio tiene su pieza, y cae en su lugar del mapa (×%i)', (scale) => {
    const seen: string[] = [];
    for (const key of CITY_ART.barrios) {
      const { frames, meta } = ATLASES[`../public/${cityFiles(key, scale).atlas}`];
      expect(meta.smooth).toBe(true);
      const u = meta.displayScale;
      for (const [name, f] of Object.entries(frames)) {
        seen.push(name);
        const i = map.barrios.findIndex((b) => b.key === name);
        expect(i, name).toBeGreaterThanOrEqual(0);
        // El cuadro entero es el mapa: si cambian las medidas o los límites, hay que volver a correr npm run mapa.
        expect([f.sourceSize.w * u, f.sourceSize.h * u], name).toEqual([map.width, map.height]);
        const xs = map.barrios[i].rings.flat().map((p) => p[0]);
        const ys = map.barrios[i].rings.flat().map((p) => p[1]);
        const { x, y, w, h } = f.spriteSourceSize;
        expect([w, h]).toEqual([f.frame.w, f.frame.h]);
        // Entra en sus límites (con un píxel de aire)...
        expect(x * u, name).toBeGreaterThan(Math.min(...xs) - 0.3);
        expect(y * u, name).toBeGreaterThan(Math.min(...ys) - 0.3);
        expect((x + w) * u, name).toBeLessThan(Math.max(...xs) + 0.3);
        expect((y + h) * u, name).toBeLessThan(Math.max(...ys) + 0.3);
        // ...y contiene el punto donde van el candado, la medalla y la cabecita.
        const label = { x: (raster.labels[i].x + 0.5) / 2, y: (raster.labels[i].y + 0.5) / 2 };
        expect(label.x > x * u && label.x < (x + w) * u && label.y > y * u && label.y < (y + h) * u, name).toBe(true);
      }
    }
    expect(seen.sort()).toEqual(map.barrios.map((b) => b.key).sort());
    expect(Object.keys(ATLASES[`../public/${cityFiles(CITY_ART.things, scale).atlas}`].frames).sort()).toEqual(['lancha', 'velero']);
  });

  it('la ciudad entra entera en la pantalla y el mapa la llena, con el zoom más alejado', () => {
    // 480 × 192 unidades es lo que queda entre la barra de arriba y la ficha del barrio.
    const zoom = 0.82;
    expect(CITY_FRAME.height * zoom).toBeLessThan(192);
    expect(map.width * zoom).toBeGreaterThanOrEqual(480);
    expect(map.height * zoom).toBeGreaterThanOrEqual(192);
  });

  it('dos barrios que se tocan nunca son del mismo color', () => {
    const touching = touchingBarrios(raster);
    const colors = pickColors(order, touching);
    const at = (name: string) => map.barrios.findIndex((b) => b.key === name);
    expect(touching[at('SAN TELMO')].has(at('MONSERRAT'))).toBe(true);
    expect(touching[at('SAN TELMO')].has(at('VERSALLES'))).toBe(false);
    touching.forEach((near, i) => {
      expect(near.size, map.barrios[i].name).toBeGreaterThan(0);
      for (const n of near) expect(colors[n], `${map.barrios[i].name} y ${map.barrios[n].name}`).not.toBe(colors[i]);
    });
  });

  it('un barrio bloqueado se ve apagado y, al destrabarse, llega a su color', () => {
    const color = '#f6a644';
    const full = clayTint(color, { status: 'available' });
    expect(full).toBe(0xf6a644);
    expect(clayTint(color, { status: 'completed' })).toBe(full);
    expect(clayTint(color, { status: 'next', unlockT: 1 })).toBe(full);
    const red = (tint: number) => tint >> 16;
    expect(red(clayTint(color, { status: 'locked' }))).toBeLessThan(red(clayTint(color, { status: 'next' })));
    expect(red(clayTint(color, { status: 'next' }))).toBeLessThan(red(full));
  });
});
