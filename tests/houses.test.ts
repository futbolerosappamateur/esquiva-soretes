import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_WIDTH } from '../src/config/constants';
import { BARRIOS } from '../src/data/campaign';
import { ENVIRONMENTS } from '../src/data/environments';
import { HOUSE_HEIGHT, HOUSE_SETS, HOUSES, houseSetFor, WALLS } from '../src/data/houses';
import { CROSS_STREET_WIDTH } from '../src/world/LevelGenerator';
import { freeWalls, housesNear, LAP, planHouses, REST, SHOPS_IN_A_ROW, STAND_WIDTH, standSpots } from '../src/world/houses/housePlan';
import { levelHouses, menuStreet } from '../src/world/houses/levelHouses';
import { buildLevel } from '../src/world/levelBuilder';
import { THEMES } from '../src/world/themes';
import generator from '../scripts/fachadas/noche.mjs?raw';

const FILES = Object.keys(import.meta.glob('../public/assets/fachadas/*', { query: '?url' })).map((f) => f.split('/').pop()!);
const PLAYABLE = BARRIOS.flatMap((b) => b.levels.map((l, levelIndex) => ({ name: l.id, ref: { barrioId: b.id, levelIndex } })));
const isCorner = (id: string) => id.startsWith('esquina-');

/** Medidas de un WebP: con transparencia (cabecera VP8X) o sin (las casas que llenan todo el dibujo). */
function webpSize(file: string): [number, number] {
  const b = readFileSync(`public/assets/fachadas/${file}`);
  const kind = String.fromCharCode(...b.slice(8, 16));
  if (kind === 'WEBPVP8 ') return [(b[26] | (b[27] << 8)) & 0x3fff, (b[28] | (b[29] << 8)) & 0x3fff];
  expect(kind, file).toBe('WEBPVP8X');
  return [1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16))];
}

describe('casas de plastilina: los dibujos', () => {
  it('están todas, de día y de noche, en los dos detalles y con la medida que usa el juego', () => {
    const wanted = Object.keys(HOUSES).flatMap((id) => ['', '-noche'].flatMap((n) => [4, 6].map((s) => `${id}${n}@${s}.webp`)));
    expect([...FILES].sort()).toEqual(wanted.sort());
    for (const file of wanted) {
      const [, id, s] = /^(.+?)(?:-noche)?@(\d)\.webp$/.exec(file)!;
      expect(webpSize(file), file).toEqual([HOUSES[id].w * Number(s), HOUSE_HEIGHT * Number(s)]);
    }
  });

  it('las medidas tienen sentido y los tramos lisos van ordenados, sin salirse de la casa', () => {
    for (const [id, h] of Object.entries(HOUSES)) {
      expect(h.top, id).toBeGreaterThanOrEqual(70);
      expect(h.top, id).toBeLessThanOrEqual(HOUSE_HEIGHT);
      expect(h.wall, id).toMatch(/^#[0-9a-f]{6}$/);
      h.free.forEach(([a, b], i) => {
        expect(a, id).toBeGreaterThanOrEqual(i === 0 ? 0 : h.free[i - 1][1]);
        expect(b, id).toBeGreaterThan(a);
        expect(b, id).toBeLessThanOrEqual(h.w);
      });
    }
  });

  it('las de noche vienen pintadas con la misma luz que el resto del nivel', () => {
    const tint = /NIGHT_TINT = '#([0-9a-f]{6})'/.exec(generator)![1];
    expect(parseInt(tint, 16)).toBe(ENVIRONMENTS.night.worldTint);
  });
});

describe('casas de plastilina: cuáles van en cada barrio', () => {
  it('cada barrio que se juega tiene las suyas, y todas existen', () => {
    for (const { ref } of PLAYABLE) expect(HOUSE_SETS[buildLevel(ref).theme.id]).toBeDefined();
    for (const [theme, set] of Object.entries(HOUSE_SETS)) {
      const all = [...set.start, ...set.end, ...set.homes, ...set.shops, ...set.walls, set.billboardWall, ...set.postcard];
      for (const id of all) expect(HOUSES[id], `${theme}: ${id}`).toBeDefined();
      expect([...set.start, ...set.end].every(isCorner), theme).toBe(true);
      expect([...set.homes, ...set.shops, ...set.walls, set.billboardWall].some(isCorner), theme).toBe(false);
      expect(HOUSES[set.billboardWall].panel, theme).toBeDefined();
      expect([...set.walls, set.billboardWall].every((id) => WALLS.includes(id)), theme).toBe(true);
    }
  });

  it('todas se usan en algún barrio', () => {
    const used = new Set(Object.values(HOUSE_SETS).flatMap((s) => [...s.start, ...s.end, ...s.homes, ...s.shops, ...s.walls, s.billboardWall]));
    expect(Object.keys(HOUSES).filter((id) => !used.has(id))).toEqual([]);
  });
});

describe('casas de plastilina: la fila de un nivel', () => {
  const plans = PLAYABLE.map(({ name, ref }) => {
    const built = buildLevel(ref);
    const before = JSON.stringify(built.layout);
    return { name, built, before, houses: levelHouses(built) };
  });

  it('el nivel no cambia y las casas son siempre las mismas', () => {
    for (const { name, built, before, houses } of plans) {
      expect(JSON.stringify(built.layout), name).toBe(before);
      expect(levelHouses(built), name).toEqual(houses);
    }
  });

  it('cada cuadra va de esquina a esquina, sin huecos ni casas cortadas', () => {
    for (const { name, built, houses } of plans) {
      const { layout } = built;
      layout.blocks.forEach((block, i) => {
        const at = `${name}, cuadra ${i + 1}`;
        const x0 = i === 0 ? 0 : block.startX;
        const x1 = layout.crossings[i]?.x0 ?? layout.crossStreetX;
        const here = houses.filter((h) => h.x < x1 && h.x + h.width > x0);
        const last = here[here.length - 1];
        // Nada se mete en la calle que cruza (la primera cuadra empieza antes del borde de la pantalla).
        if (i === 0) expect(here[0].x, at).toBeLessThanOrEqual(0);
        else expect(here[0].x, at).toBe(x0);
        expect(last.x + last.width, at).toBe(x1);
        expect(here.map((h) => isCorner(h.id)), at).toEqual(here.map((_, k) => k === 0 || k === here.length - 1));
        here.slice(1).forEach((h, k) => {
          const lap = here[k].x + here[k].width - h.x;
          // Las posiciones van de a cuarto de unidad.
          expect(lap, `${at}: ${here[k].id} y ${h.id}`).toBeGreaterThanOrEqual(LAP.min - 0.25);
          expect(lap, `${at}: ${here[k].id} y ${h.id}`).toBeLessThanOrEqual(LAP.max + 0.25);
        });
      });
      // Y del otro lado de la última calle, hasta donde llega la cámara.
      const after = houses.filter((h) => h.x >= layout.crossStreetX);
      expect(after[0].x, name).toBe(layout.crossStreetX + CROSS_STREET_WIDTH);
      const end = after[after.length - 1];
      expect(end.x + end.width, name).toBeGreaterThanOrEqual(layout.worldWidth);
    }
  });

  it('no se repiten cerca, ni hay dos paredones juntos ni una fila de negocios', () => {
    for (const { name, built, houses } of plans) {
      const set = houseSetFor(built.theme.id);
      const seen = new Map<string, number>();
      let shops = 0;
      const row = houses.filter((h) => !isCorner(h.id));
      row.forEach((h, i) => {
        const at = `${name}: ${h.id} en ${Math.round(h.x)}`;
        // El paredón de la cartelera va uno por cuadra: ese sí vuelve antes.
        if (h.id !== set.billboardWall) expect(i - (seen.get(h.id) ?? -Infinity), at).toBeGreaterThan(REST);
        seen.set(h.id, i);
        const next = houses[houses.indexOf(h) + 1];
        if (next && WALLS.includes(h.id)) expect(WALLS.includes(next.id), at).toBe(false);
        shops = set.shops.includes(h.id) ? shops + 1 : 0;
        expect(shops, at).toBeLessThanOrEqual(SHOPS_IN_A_ROW);
      });
      for (const block of built.layout.blocks) {
        expect(houses.filter((h) => h.id === set.billboardWall && h.x >= block.startX && h.x < block.endX).length, name).toBe(1);
      }
      expect(new Set(houses.map((h) => h.id)).size, name).toBeGreaterThanOrEqual(18);
    }
  });

  it('con cualquier semilla se llenan todas las cuadras', () => {
    const { layout } = plans[0].built;
    for (const theme of Object.keys(HOUSE_SETS)) for (let seed = 1; seed <= 60; seed++) expect(planHouses(layout, houseSetFor(theme), seed).length).toBeGreaterThan(60);
  });

  it('los lugares para carteleras de pie son pared lisa y no están en el paredón de la apaisada', () => {
    for (const { name, houses } of plans) {
      const walls = freeWalls(houses);
      walls.forEach(([a, b], i) => i > 0 && expect(a, name).toBeGreaterThan(walls[i - 1][1]) && expect(b, name).toBeGreaterThan(a));
      for (const x of standSpots(houses)) {
        const [a, b] = walls.find((w) => w[0] < x && w[1] > x)!;
        expect(b - a, name).toBeGreaterThanOrEqual(STAND_WIDTH);
        expect(houses.some((h) => h.panel !== null && h.panel > a && h.panel < b), name).toBe(false);
      }
    }
  });

  it('al empezar se bajan pocas: las de la pantalla y un poco más', () => {
    for (const { name, built, houses } of plans) {
      const first = housesNear(houses, built.layout.startX);
      expect(first.length, name).toBeGreaterThan(3);
      expect(first.length, name).toBeLessThan(12);
      const last = houses.filter((h) => h.x < GAME_WIDTH).pop()!;
      expect(first, name).toContain(last.id);
    }
  });

  it('la vereda del menú también se llena', () => {
    const { layout, houses } = menuStreet();
    expect(layout.facades.length).toBeGreaterThan(0);
    expect(THEMES['san-telmo']).toBeDefined();
    const end = houses[houses.length - 1];
    expect(houses[0].x).toBeLessThanOrEqual(0);
    expect(end.x + end.width).toBeGreaterThanOrEqual(layout.worldWidth);
  });
});
