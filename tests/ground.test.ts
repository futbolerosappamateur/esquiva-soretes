import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/assets/manifest';
import { LAYOUT } from '../src/config/constants';
import { BARRIOS } from '../src/data/campaign';
import { ANIMATED_TREES } from '../src/data/trees';
import { CLAY_POOPS, CLAY_SQUASHES, CLAY_TREES, claySquashFor, fallenTints } from '../src/data/urban';
import { OBSTACLE_TYPES } from '../src/entities/obstacles/ObstacleTypes';
import { BROKEN_DECAL_FRAMES, DECAL_FRAMES, FX_FRAMES, PETAL_FRAME, PROP_FRAMES, STOP_LINE_FRAME, TEX } from '../src/graphics/keys';
import { decalX, GROUND_LAP, GROUND_PERIOD, groundPieces, sidewalkSpans } from '../src/world/ground/groundMath';
import { buildLevel } from '../src/world/levelBuilder';

interface Atlas {
  frames: Record<string, { sourceSize: { w: number; h: number } }>;
  meta: { displayScale?: number; smooth?: boolean };
}
const ATLASES = import.meta.glob('../public/assets/suelo/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const IMAGES = Object.keys(import.meta.glob('../public/assets/suelo/*.webp', { query: '?url' }));
const SCALES = [4, 6];
const atlas = (name: string, scale: number) => ATLASES[`../public/assets/suelo/${name}@${scale}.json`];

const LEVELS = BARRIOS.flatMap((b) => b.levels.map((l, levelIndex) => ({ id: l.id, layout: buildLevel({ barrioId: b.id, levelIndex }).layout })));

describe('piso de plastilina: los dibujos', () => {
  it('cada dibujo del manifiesto está en los dos detalles', () => {
    const ground = ASSET_MANIFEST.filter((e) => e.url.startsWith('assets/suelo/'));
    expect(ground.map((e) => e.key).sort()).toEqual(
      [TEX.claySidewalk, TEX.clayStreet, TEX.crossingRoad, TEX.crossStreet, TEX.decals, TEX.looseTile, TEX.leafPile, TEX.leafCover, TEX.claySquash].sort(),
    );
    for (const e of ground) {
      const name = e.url.replace(/^assets\/suelo\/(.+)@\d\.webp$/, '$1');
      for (const s of SCALES) expect(IMAGES).toContain(`../public/assets/suelo/${name}@${s}.webp`);
      if (e.kind === 'atlas') for (const s of SCALES) expect(atlas(name, s)?.meta, `${name}@${s}`).toMatchObject({ displayScale: 1 / s, smooth: true });
      else expect(SCALES.map((s) => 1 / s)).toContain(e.displayScale);
    }
  });

  it('tienen todos los cuadros que el juego les pide, de la misma medida que los provisionales', () => {
    for (const s of SCALES) {
      const details = atlas('detalles', s).frames;
      for (const f of [...DECAL_FRAMES, ...BROKEN_DECAL_FRAMES, 'drain', PROP_FRAMES.treePit, PROP_FRAMES.rootTiles, FX_FRAMES.leaf, PETAL_FRAME, STOP_LINE_FRAME]) {
        expect(details[f], f).toBeDefined();
      }
      // Los que ocupan una baldosa entera, justo una baldosa.
      for (const f of ['cover', 'patch', 'hole']) expect(details[f].sourceSize).toEqual({ w: LAYOUT.tileW * s, h: LAYOUT.tileH * s });
      expect(atlas('floja', s).frames.idle.sourceSize).toEqual({ w: 16 * s, h: 10 * s });
      expect(atlas('floja', s).frames.triggered.sourceSize).toEqual({ w: 20 * s, h: 12 * s });
      expect(Object.keys(atlas('hojas', s).frames)).toEqual(['pile0', 'pile1']);
      for (const f of Object.values(CLAY_SQUASHES).flat()) expect(atlas('pisados', s).frames[f], f).toBeDefined();
    }
  });

  it('cada sorete de plastilina tiene cómo quedar pisado; la baldosa floja, no', () => {
    expect(Object.keys(CLAY_SQUASHES).sort()).toEqual(Object.keys(CLAY_POOPS).sort());
    for (const type of Object.keys(CLAY_POOPS)) {
      for (let v = 0; v < OBSTACLE_TYPES[type as keyof typeof CLAY_POOPS].variants.length + 2; v++) expect(claySquashFor(type, v)).toBeTruthy();
    }
    expect(claySquashFor('looseTile', 0)).toBeNull();
  });

  it('lo que cae de cada árbol es del color de sus flores', () => {
    const jacaranda = fallenTints('arbol-jacaranda');
    expect(jacaranda).not.toBeNull();
    expect(fallenTints('brisa-jacaranda')).toEqual(jacaranda);
    expect(fallenTints('rosa-gato-trepa')).toEqual(fallenTints('arbol-rosa'));
    expect(fallenTints('arbol-verde')).toBeNull();
    // Todos los nombres de árbol se reconocen, menos los que sólo tienen hojas.
    const plain = [...CLAY_TREES, ...Object.keys(ANIMATED_TREES)].filter((id) => !fallenTints(id));
    expect(plain.sort()).toEqual(['arbol-verde', 'brisa-verde', 'frutal-pajaro']);
  });
});

describe('piso de plastilina: los tramos', () => {
  it('cubren la vereda entera, sin huecos y sin meterse en las esquinas', () => {
    for (const { id, layout } of LEVELS) {
      const spans = sidewalkSpans(layout);
      expect(spans.length, id).toBe(layout.blocks.length + 1);
      const corners = [...layout.crossings.map((c) => [c.x0, c.x1]), [layout.crossStreetX, spans[spans.length - 1].anchor]];
      corners.forEach(([x0, x1], i) => {
        // La vereda llega hasta la esquina y se mete apenas debajo.
        expect(spans[i].x1, id).toBe(x0 + GROUND_LAP);
        expect(spans[i + 1].x0, id).toBe(x1 - GROUND_LAP);
        expect(spans[i + 1].anchor, id).toBe(x1);
      });
      expect(spans[0].x0).toBe(0);
      expect(spans[spans.length - 1].x1).toBe(layout.worldWidth);
    }
  });

  it('las repeticiones se tocan, se tapan apenas y no salen del dibujo', () => {
    for (const span of [{ anchor: 0, x0: 0, x1: 19292 }, { anchor: 3830, x0: 3828, x1: 7522 }, { anchor: 500, x0: 484, x1: 640 }]) {
      const pieces = groundPieces(span);
      expect(pieces[0].x + pieces[0].from).toBe(span.x0);
      expect(pieces[pieces.length - 1].x + pieces[pieces.length - 1].to).toBe(span.x1);
      pieces.forEach((p, i) => {
        expect((p.x - span.anchor) % GROUND_PERIOD).toBeCloseTo(0);
        expect(p.from).toBeGreaterThanOrEqual(0);
        expect(p.to).toBeGreaterThan(p.from);
        expect(p.to).toBeLessThanOrEqual(GROUND_PERIOD + GROUND_LAP);
        const next = pieces[i + 1];
        if (next) expect(p.x + p.to - (next.x + next.from)).toBeCloseTo(Math.min(GROUND_LAP, span.x1 - next.x));
      });
    }
  });

  it('las baldosas flojas, las tapas, los remiendos y los pozos caen justo sobre una baldosa del dibujo', () => {
    let loose = 0;
    let decals = 0;
    let moved = 0;
    for (const { id, layout } of LEVELS) {
      const spans = sidewalkSpans(layout);
      const inTile = (x: number) => {
        const span = spans.find((s) => x >= s.x0 && x < s.x1);
        expect(span, `${id} x=${x}`).toBeDefined();
        return (((x - span!.anchor) % LAYOUT.tileW) + LAYOUT.tileW) % LAYOUT.tileW;
      };
      const inRow = (y: number) => (y - LAYOUT.sidewalkTop) % LAYOUT.tileH;
      for (const o of layout.obstacles.filter((ob) => ob.type === 'looseTile')) {
        expect(inTile(o.x), `${id} floja en ${o.x}`).toBe(LAYOUT.tileW / 2);
        expect(inRow(o.y), `${id} floja en ${o.x}`).toBe(LAYOUT.tileH / 2);
        loose++;
      }
      for (const d of layout.decals.filter((dd) => dd.texture === TEX.decals && ['cover', 'patch', 'hole'].includes(dd.frame ?? ''))) {
        const x = decalX(d.frame, d.x, spans);
        expect(inTile(x), `${id} ${d.frame} en ${d.x}`).toBe(LAYOUT.tileW / 2);
        expect(inRow(d.y)).toBe(LAYOUT.tileH / 2);
        // Va a la baldosa que ya pisaba: nunca se corre más de media.
        expect(Math.abs(x - d.x)).toBeLessThanOrEqual(LAYOUT.tileW / 2);
        decals++;
        if (x !== d.x) moved++;
      }
    }
    expect(loose).toBeGreaterThan(100);
    expect(decals).toBeGreaterThan(100);
    expect(moved).toBeGreaterThan(0);
    // Los demás detalles quedan donde los puso el nivel.
    expect(decalX('paper', 4001, [{ anchor: 3830, x0: 3828, x1: 7522 }])).toBe(4001);
  });
});
