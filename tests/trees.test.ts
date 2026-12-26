import { describe, expect, it } from 'vitest';
import { BARRIOS, getBarrio } from '../src/data/campaign';
import { ANIMATED_TREES, EVENT_TREES, TREE_TUNING, treeCycle, treeFrameAt, WIND_TREES } from '../src/data/trees';
import { CLAY_TREES, URBAN_ART } from '../src/data/urban';
import { chooseClayTree, levelTreeDesigns, planLevelTrees, plannedTree, treeOverlap, treeShapeOf, visibleBoxes } from '../src/world/clayTrees';
import { buildLevel } from '../src/world/levelBuilder';

const TREE_ATLASES = import.meta.glob('../public/assets/arboles/*.json', { eager: true, import: 'default' }) as Record<
  string,
  { frames: Record<string, { sourceSize: { w: number; h: number } }> }
>;
const PLAYABLE = BARRIOS.filter((b) => b.levels.length > 0).flatMap((b) => b.levels.map((_, i) => ({ barrioId: b.id, levelIndex: i })));

describe('árboles animados: los dibujos', () => {
  it('cada uno tiene su atlas con todos sus cuadros, en un lienzo con el pie en el centro', () => {
    expect(WIND_TREES.length).toBeGreaterThanOrEqual(TREE_TUNING.windPerLevel);
    expect(EVENT_TREES.length).toBeGreaterThanOrEqual(TREE_TUNING.eventsPerLevel);
    // Cada dibujo tiene su archivo y no quedan archivos de dibujos que ya no están.
    expect(Object.keys(TREE_ATLASES).sort()).toEqual(Object.values(ANIMATED_TREES).map((a) => `../public/assets/arboles/${a.file}.json`).sort());
    for (const art of Object.values(ANIMATED_TREES)) {
      const atlas = TREE_ATLASES[`../public/assets/arboles/${art.file}.json`];
      expect(atlas, art.id).toBeDefined();
      // La secuencia puede repetir cuadros (para que duren más, o de ida y vuelta).
      expect(art.frames.length).toBeGreaterThanOrEqual(8);
      expect(new Set(art.frames).size).toBeGreaterThanOrEqual(8);
      expect(Object.keys(atlas.frames).sort()).toEqual([...new Set(art.frames)].sort());
      // Los sonidos van en cuadros que existen.
      for (const k of Object.keys(art.sonidos ?? {})) expect(Number(k), `${art.id} sonido`).toBeLessThan(art.frames.length);
      for (const f of art.frames) expect(atlas.frames[f]?.sourceSize, `${art.id} ${f}`).toEqual({ w: art.w, h: art.h });
      // Con el pie en el centro, dar vuelta el dibujo no corre el tronco.
      expect(art.foot.x).toBe(art.w / 2);
      expect(art.ms).toBeGreaterThan(100);
      expect(art.rows.length).toBeGreaterThan(50);
      for (const [y, l, r] of art.rows) {
        expect(y).toBeLessThan(art.h);
        expect(l).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThanOrEqual(art.w);
      }
    }
  });

  it('los de brisa con gemelo miden lo mismo que el árbol quieto que reemplazan', () => {
    for (const id of WIND_TREES) {
      const art = ANIMATED_TREES[id];
      if (!art.gemelo) continue;
      const twin = URBAN_ART[art.gemelo];
      expect(twin, art.gemelo).toBeDefined();
      // Alto del dibujo (del pie a lo más alto), en unidades.
      const tall = (a: { foot: { y: number }; rows?: [number, number, number][]; ppu: number }) => (a.foot.y - (a.rows?.[0]?.[0] ?? 0)) / a.ppu;
      expect(Math.abs(tall(art) - tall(twin))).toBeLessThan(6);
    }
  });

  it('los de brisa se repiten; los eventos se ven una vez y quedan en el último cuadro', () => {
    const wind = ANIMATED_TREES[WIND_TREES[0]];
    expect(treeFrameAt(wind, 0)).toBe(0);
    expect(treeFrameAt(wind, wind.ms / 1000 + 0.001)).toBe(1);
    expect(treeFrameAt(wind, treeCycle(wind) + 0.001)).toBe(0);
    for (const id of EVENT_TREES) {
      const event = ANIMATED_TREES[id];
      const last = event.frames.length - 1;
      expect(event.loop).toBe(false);
      expect(treeFrameAt(event, -1)).toBe(0);
      expect(treeFrameAt(event, treeCycle(event) - 0.01)).toBe(last);
      expect(treeFrameAt(event, treeCycle(event) * 5)).toBe(last);
      // Los que se repiten esperan un rato antes de volver a empezar (WorldView los reinicia).
      if (event.repite !== undefined) expect(event.repite).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('árboles animados: en el nivel', () => {
  it('los de brisa reemplazan a su gemelo quieto y los que no tienen se suman', () => {
    const twin = WIND_TREES.find((id) => ANIMATED_TREES[id].gemelo)!;
    const loner = WIND_TREES.find((id) => !ANIMATED_TREES[id].gemelo);
    const designs = levelTreeDesigns(loner ? [twin, loner] : [twin]);
    expect(designs).toContain(twin);
    expect(designs).not.toContain(ANIMATED_TREES[twin].gemelo);
    if (loner) expect(designs[designs.length - 1]).toBe(loner);
    // Los demás siguen quietos.
    expect(designs.filter((id) => CLAY_TREES.includes(id)).length).toBe(CLAY_TREES.length - 1);
    expect(levelTreeDesigns([])).toEqual(CLAY_TREES);
  });

  it('siempre los mismos para el mismo nivel, y no tocan el nivel', () => {
    const built = buildLevel({ barrioId: 'versalles', levelIndex: 0 });
    const spots = built.layout.props.filter((p) => p.kind === 'tree');
    const before = JSON.stringify(built.layout);
    const boxes = visibleBoxes(built.layout);
    const span = { x0: built.layout.startX, x1: built.layout.length };
    const a = planLevelTrees(built.seed, spots, boxes, span);
    const b = planLevelTrees(built.seed, spots, boxes, span);
    expect(a).toEqual(b);
    expect(new Set(a.wind).size).toBe(TREE_TUNING.windPerLevel);
    expect(a.events.length).toBeGreaterThan(0);
    expect(JSON.stringify(built.layout)).toBe(before);
  });

  it('?arbol= sirve para probar: ninguno, todos los de brisa, o un dibujo (si es de evento, todos los eventos son ese)', () => {
    const built = buildLevel({ barrioId: 'versalles', levelIndex: 1 });
    const spots = built.layout.props.filter((p) => p.kind === 'tree');
    const boxes = visibleBoxes(built.layout);
    const span = { x0: built.layout.startX, x1: built.layout.length };
    const none = planLevelTrees(built.seed, spots, boxes, span, 'no');
    expect(none.wind).toEqual([]);
    expect(none.events).toEqual([]);
    expect(planLevelTrees(built.seed, spots, boxes, span, 'todos').wind.sort()).toEqual([...WIND_TREES].sort());
    const len = span.x1 - span.x0;
    for (const forced of EVENT_TREES) {
      const plan = planLevelTrees(built.seed, spots, boxes, span, forced);
      expect(plan.events.length, forced).toBeGreaterThan(3);
      expect(new Set(plan.events.map((e) => e.id))).toEqual(new Set([forced]));
      // El primero, enseguida (pasadas las primeras pantallas) para no tener que caminar todo el nivel.
      expect(plan.events[0].x).toBeLessThan(span.x0 + len * TREE_TUNING.eventSpan[0] + 700);
    }
    const one = WIND_TREES[WIND_TREES.length - 1];
    expect(planLevelTrees(built.seed, spots, boxes, span, one).wind).toContain(one);
  });

  it(
    'en todos los niveles: la mayoría se mece, quedan algunos quietos, ninguno tapa más que antes y cada tanto hay uno con evento',
    () => {
      let trees = 0;
      let animated = 0;
      let clear = 0;
      let hiddenPlanned = 0;
      let hiddenStatic = 0;
      const seen = new Set<string>();
      for (const ref of PLAYABLE) {
        const built = buildLevel(ref);
        const layout = built.layout;
        const boxes = visibleBoxes(layout);
        const spots = layout.props.filter((p) => p.kind === 'tree');
        const span = { x0: layout.startX, x1: layout.length };
        const plan = planLevelTrees(built.seed, spots, boxes, span);
        if (getBarrio(ref.barrioId)?.traits?.trees === 0) {
          // Un barrio sin árboles (Villa Lugano): ni quietos ni con evento.
          expect([spots.length, plan.events.length], ref.barrioId).toEqual([0, 0]);
          continue;
        }
        // Los eventos: unos pocos dibujos que se turnan, separados (nunca dos en la misma pantalla) y sin tapar nada.
        const len = span.x1 - span.x0;
        const ids = new Set(plan.events.map((e) => e.id));
        expect(ids.size, `${ref.barrioId}-${ref.levelIndex}`).toBe(TREE_TUNING.eventsPerLevel);
        expect(plan.events.length).toBeGreaterThanOrEqual(6);
        expect(plan.events.length).toBeLessThanOrEqual(Math.ceil(len / TREE_TUNING.eventEvery[0]));
        plan.events.forEach((e, i) => {
          seen.add(e.id);
          expect(EVENT_TREES).toContain(e.id);
          expect(spots.some((p) => p.x === e.x && p.y === e.y)).toBe(true);
          expect(e.x).toBeGreaterThanOrEqual(span.x0 + len * TREE_TUNING.eventSpan[0]);
          expect(e.x).toBeLessThanOrEqual(span.x0 + len * TREE_TUNING.eventSpan[1]);
          if (i > 0) expect(e.x - plan.events[i - 1].x).toBeGreaterThanOrEqual(TREE_TUNING.eventEvery[0]);
          expect(treeOverlap(ANIMATED_TREES[e.id], e.scale, e.flip, e.x, e.y, boxes)).toBe(0);
        });
        for (const p of spots) {
          trees++;
          const planned = plannedTree(p, boxes, plan);
          const before = chooseClayTree(p, boxes);
          if (ANIMATED_TREES[planned.id]) animated++;
          if (planned.overlap === 0) clear++;
          hiddenPlanned += treeOverlap(treeShapeOf(planned.id)!, planned.scale, planned.flip, p.x, p.y, boxes) > 0 ? 1 : 0;
          hiddenStatic += treeOverlap(URBAN_ART[before.id], before.scale, before.flip, p.x, p.y, boxes) > 0 ? 1 : 0;
        }
      }
      expect(trees).toBeGreaterThan(100);
      // "Dejá algunos de los de ahora": la mayoría animados, pero no todos.
      expect(animated / trees).toBeGreaterThan(0.45);
      expect(animated / trees).toBeLessThan(0.9);
      expect(clear / trees).toBeGreaterThan(0.9);
      // Los animados tapan a lo sumo un poco más que los quietos (su silueta junta todos los cuadros).
      expect(hiddenPlanned).toBeLessThanOrEqual(hiddenStatic * 1.15 + 3);
      // Entre todos los niveles se ve la mayoría de los dibujos con evento (cada nivel elige unos pocos).
      expect(seen.size).toBeGreaterThanOrEqual(Math.min(EVENT_TREES.length, TREE_TUNING.eventsPerLevel * 2));
    },
    120000,
  );

  it('según la semilla cambian los dibujos con evento: a la larga salen todos, más o menos parejos', () => {
    const built = buildLevel({ barrioId: 'versalles', levelIndex: 2 });
    const spots = built.layout.props.filter((p) => p.kind === 'tree');
    const boxes = visibleBoxes(built.layout);
    const span = { x0: built.layout.startX, x1: built.layout.length };
    const count = new Map<string, number>();
    const seeds = 300;
    for (let s = 1; s <= seeds; s++) {
      for (const id of new Set(planLevelTrees(s * 7919, spots, boxes, span).events.map((e) => e.id))) count.set(id, (count.get(id) ?? 0) + 1);
    }
    const share = TREE_TUNING.eventsPerLevel / EVENT_TREES.length;
    for (const id of EVENT_TREES) {
      expect(count.get(id) ?? 0, id).toBeGreaterThan(seeds * share * 0.6);
      expect(count.get(id) ?? 0, id).toBeLessThan(seeds * share * 1.4);
    }
  });
});
