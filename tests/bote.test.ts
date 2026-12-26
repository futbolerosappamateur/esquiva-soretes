import { describe, expect, it } from 'vitest';
import { BoteRun, BUOYS, currentAt, DOCKS, type BoteEvent, type BoteInput } from '../src/bote/BoteRun';
import { BOTE } from '../src/bote/boteTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: BoteInput = { x: 0, y: 0, jump: false };

/** El robot: elige el muelle que más conviene y rema esquivando. `every`: cada cuánto decide; `lag`: cuánto tarda en ver. */
function play(seed: number, every = 0.1, lag = 0, strokes = true): { run: BoteRun; events: BoteEvent[] } {
  const run = new BoteRun(seed);
  const events: BoteEvent[] = [];
  let input = STILL;
  const seen: { x: number; y: number; vx: number; vy: number }[] = [];
  for (let i = 0; run.phase !== 'won' && run.phase !== 'lost'; i++) {
    seen.push({ x: run.x, y: run.y, vx: run.vx, vy: run.vy });
    if (i % Math.round(every / DT) === 0) {
      const me = seen[Math.max(0, seen.length - 1 - Math.round(lag / DT))];
      const goals = [...run.aboard.map((p) => p.to), ...(run.aboard.length < BOTE.seats ? run.passengers.filter((p) => p.state === 'waiting').map((p) => p.from) : [])].map((d) => DOCKS[d]);
      const far = (d: { x: number; y: number }) => Math.hypot(d.x - me.x, (d.y - me.y) / BOTE.depth);
      const goal = goals.sort((a, b) => far(a) - far(b))[0] ?? DOCKS[1];
      let best = Infinity;
      input = STILL;
      // Prueba para dónde remar mirando un rato para adelante.
      for (let k = -1; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        for (const jump of strokes && k >= 0 && run.rest === 0 ? [false, true] : [false]) {
          const [ix, iy] = k < 0 ? [0, 0] : [Math.cos(a), Math.sin(a)];
          let { x, y, vx, vy } = me;
          if (jump) [vx, vy] = [vx + ix * BOTE.stroke.push, vy + iy * BOTE.stroke.push];
          let cost = jump ? 12 : 0;
          for (let t = 0; t < 0.9; t += 0.09) {
            vx = (vx + ix * BOTE.row * 0.09) * Math.exp(-BOTE.drag * 0.09);
            vy = (vy + iy * BOTE.row * 0.09) * Math.exp(-BOTE.drag * 0.09);
            x += (vx + currentAt(y)) * 0.09;
            y = Math.min(BOTE.river.maxY, Math.max(BOTE.river.minY, y + vy * BOTE.depth * 0.09));
            const near = (p: { x: number; y: number }, rx: number, ry: number) => Math.hypot((p.x - x) / (rx + BOTE.body.rx + 4), (p.y - y) / (ry + BOTE.body.ry + 3)) < 1;
            if (BUOYS.some((b) => near(b, 8, 5))) cost += 40;
            for (const d of run.drifters) if (d.kind !== 'camalote' && near(d, 8, 4)) cost += 30;
            const s = run.ship;
            if (s && near({ x: s.x + s.vx * Math.max(0, t - s.wait), y: s.y }, BOTE.ship.rx + 20, BOTE.ship.ry)) cost += 160;
          }
          cost += Math.hypot(goal.x - x, (goal.y - y) / BOTE.depth) + (far({ x: goal.x, y: goal.y }) < 60 ? Math.hypot(vx, vy) * 0.35 : 0);
          if (cost < best) [best, input] = [cost, { x: ix, y: iy, jump }];
        }
      }
    }
    events.push(...run.step(DT, input));
    input = { ...input, jump: false };
  }
  if (run.phase === 'won') expectInLimits('bote', run);
  return { run, events };
}

describe('el nivel del bote', () => {
  it('los pasajeros cruzan siempre de orilla, y nadie espera donde ya hay otro', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = new BoteRun(seed);
      for (const p of run.passengers) expect(p.from < 3).not.toBe(p.to < 3);
      const from = run.passengers.filter((p) => p.state === 'waiting').map((p) => p.from);
      expect(from).toHaveLength(BOTE.waiting);
      expect(new Set(from).size).toBe(BOTE.waiting);
    }
  });

  it('remando bien se gana con las tres estrellas', () => {
    const runs = Array.from({ length: 6 }, (_, i) => play(100 + i));
    for (const { run, events } of runs) {
      expect(run.phase).toBe('won');
      expect(run.delivered).toBe(BOTE.passengers);
      expect(events.filter((e) => e.type === 'deliver')).toHaveLength(BOTE.passengers);
      expect(events.filter((e) => e.type === 'win')).toHaveLength(1);
    }
    expect(runs.filter(({ run }) => run.stars === 3).length).toBeGreaterThanOrEqual(5);
  });

  it('con reflejos lentos alcanza, pero no sobra', () => {
    const runs = Array.from({ length: 10 }, (_, i) => play(100 + i, 0.7, 0.4).run);
    expect(runs.filter((r) => r.phase === 'won').length).toBeGreaterThanOrEqual(6);
    expect(runs.filter((r) => r.stars === 3).length).toBeLessThanOrEqual(5);
  });

  it('sin remar no se cruza a nadie, y se va el sol', () => {
    const run = new BoteRun(3);
    for (let i = 0; run.phase !== 'lost' && i < 60 * 200; i++) run.step(DT, STILL);
    expect(run.phase).toBe('lost');
    expect(run.time).toBeCloseTo(BOTE.time, 0);
    expect(run.stars).toBe(0);
  });

  it('el bote sigue de largo, y la corriente lo lleva', () => {
    const run = new BoteRun(4);
    run.drifters.length = 0;
    Object.assign(run, { x: 120, y: 231, vx: 0 });
    for (let i = 0; i < 40; i++) run.step(DT, { x: 1, y: 0, jump: false });
    const [x, vx] = [run.x, run.vx];
    for (let i = 0; i < 30; i++) run.step(DT, STILL);
    expect(vx).toBeGreaterThan(60);
    expect(run.x).toBeGreaterThan(x + 25);
    expect(currentAt(231)).toBeGreaterThan(currentAt(BOTE.river.minY) + 20);
  });

  it('en el muelle sólo suben y bajan si se llega despacio', () => {
    const run = new BoteRun(6);
    const p = run.passengers.find((q) => q.state === 'waiting')!;
    const from = DOCKS[p.from];
    Object.assign(run, { x: from.x, y: from.y, vx: BOTE.dock.speed * 1.6, vy: 0, drifters: [] });
    run.step(DT, STILL);
    expect(p.state).toBe('waiting');
    Object.assign(run, { x: from.x, y: from.y, vx: 0 });
    run.step(DT, STILL);
    expect(p.state).toBe('aboard');
    Object.assign(run, { x: DOCKS[p.to].x, y: DOCKS[p.to].y, vx: 0, hand: 0 });
    run.step(DT, STILL);
    expect(p.state).toBe('done');
  });

  it('un barco lo da vuelta, y los pasajeros vuelven a su muelle', () => {
    const run = new BoteRun(7);
    const p = run.passengers.find((q) => q.state === 'waiting')!;
    p.state = 'aboard';
    Object.assign(run, { x: 400, y: 230, ship: { x: 400, y: 230, vx: 90, look: 0, wait: 0 } });
    expect(run.step(DT, STILL).map((e) => e.type)).toContain('capsize');
    expect(p.state).toBe('waiting');
    expect(run.capsizes).toBe(1);
    for (let i = 0; i < 60 * 3 && run.phase === 'down'; i++) run.step(DT, STILL);
    expect(run.phase).toBe('row');
    expect(run.safe).toBeGreaterThan(0);
  });
});
