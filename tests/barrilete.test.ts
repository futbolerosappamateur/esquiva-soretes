import { describe, expect, it } from 'vitest';
import { BarrileteRun, type BarrileteEvent, type Flyer } from '../src/barrilete/BarrileteRun';
import { BARRILETE } from '../src/barrilete/barrileteTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const { kite, bows, avion } = BARRILETE;

/** A qué altura conviene ir: la del tramo que viene, salvo que haya algo volando de frente. */
function goal(run: BarrileteRun): number {
  const next = run.legs.find((l) => l.x + 30 > run.x);
  let h = next && next.kind !== 'avion' ? next.h : 100;
  const plane = run.flyers.find((f) => f.kind === 'avion' && f.x > run.x - 45);
  if (plane) return plane.h > 95 ? plane.h - 45 : plane.h + 45;
  const bird = run.flyers.find((f) => f.kind === 'paloma' && f.x > run.x - 14 && f.x < run.x + 90 && Math.abs(f.h - h) < 26);
  if (bird) h = bird.h + (h >= bird.h ? 30 : -30);
  return h;
}

/** El robot. `every`: cada cuánto decide (los reflejos); `sloppy`: cuánto le erra a la altura (u). */
function play(seed: number, { every = 0.05, sloppy = 0 } = {}): { run: BarrileteRun; events: BarrileteEvent[] } {
  const run = new BarrileteRun(seed);
  const events: BarrileteEvent[] = [];
  let pull = false;
  let miss = 0;
  for (let i = 0; run.phase === 'fly' && i < 60 * 120; i++) {
    if (i % 50 === 0) miss = Math.sin(i * 12.9898 + seed) * sloppy;
    if (i % Math.round(every / DT) === 0) pull = run.h + run.vh * 0.2 < goal(run) + miss;
    events.push(...run.step(DT, pull));
  }
  if (run.phase === 'won') expectInLimits('barrilete', run);
  return { run, events };
}
const many = (n: number, how = {}) => Array.from({ length: n }, (_, i) => play(500 + i, how).run);
const share = (runs: BarrileteRun[], ok: (r: BarrileteRun) => boolean): number => runs.filter(ok).length / runs.length;

describe('el barrilete', () => {
  it('todos los paseos se pueden volar sin un rasguño: siempre hay por dónde', () => {
    const runs = many(120);
    expect(share(runs, (r) => r.phase === 'won')).toBe(1);
    expect(share(runs, (r) => r.hits === 0)).toBe(1);
    for (const r of runs) expect(r.time).toBeLessThan(75);
  });

  it('con reflejos de persona se llega casi siempre, y las tres estrellas cuestan', () => {
    expect(share(many(80, { every: 0.25, sloppy: 20 }), (r) => r.phase === 'won')).toBeGreaterThanOrEqual(0.8);
    const perfect = share(many(80, { every: 0.2, sloppy: 16 }), (r) => r.stars === 3);
    expect(perfect).toBeGreaterThanOrEqual(0.15);
    expect(perfect).toBeLessThanOrEqual(0.8);
  });

  it('sin tocar nada, o siempre apretado, no se llega', () => {
    for (const pull of [false, true]) {
      for (let seed = 0; seed < 20; seed++) {
        const run = new BarrileteRun(seed);
        const seen: string[] = [];
        for (let i = 0; run.phase === 'fly' && i < 60 * 120; i++) seen.push(...run.step(DT, pull).map((e) => e.type));
        expect(run.phase).toBe('lost');
        expect(seen.filter((t) => t === 'cut')).toHaveLength(1);
        expect(run.stars).toBe(0);
      }
    }
  });

  /** Un cielo vacío. */
  const empty = (): BarrileteRun => {
    const run = new BarrileteRun(1);
    run.blocks.length = run.gusts.length = run.prizes.length = 0;
    run.flyers = [];
    Object.assign(run, { planes: [] });
    return run;
  };
  const wait = (run: BarrileteRun, secs: number, pull = false): string[] => {
    const seen: string[] = [];
    for (let i = 0; i < secs / DT; i++) seen.push(...run.step(DT, pull).map((e) => e.type));
    return seen;
  };

  it('tirando sube y aflojando baja, sin irse nunca de la pantalla', () => {
    const run = empty();
    wait(run, 0.6, true);
    expect(run.h).toBeGreaterThan(kite.start);
    wait(run, 3, true);
    expect(run.h).toBe(kite.max);
    wait(run, 1);
    expect(run.h).toBeLessThan(kite.max - 40);
  });

  it('tocar el pasto arranca un moño y lo hace picar; después hay un respiro', () => {
    const run = empty();
    Object.assign(run, { h: 14, vh: -80 });
    expect(wait(run, 0.3)).toEqual(['hit']);
    expect(run.bows).toBe(bows.start - 1);
    expect(run.h).toBeGreaterThan(kite.min);
    run.blocks.push({ id: 900, kind: 'arbol', look: 0, x: run.x + 20, h: 200 });
    expect(wait(run, 0.3)).toEqual([]);
  });

  it('un moño alarga la cola, hasta cinco', () => {
    const run = empty();
    for (let i = 0; i < 4; i++) {
      run.prizes.push({ id: 900 + i, kind: 'mono', x: run.x, h: run.h, taken: false });
      wait(run, DT);
    }
    expect(run.bows).toBe(bows.max);
  });

  it('la ráfaga lo empuja para su lado', () => {
    const [still, up, down] = [0, 1, -1].map((dir) => {
      const run = empty();
      if (dir) run.gusts.push({ x: run.x + 30, dir: dir as 1 | -1 });
      for (let i = 0; i < 24; i++) run.step(DT, i % 2 === 0);
      return run.h;
    });
    expect(up).toBeGreaterThan(still + 8);
    expect(down).toBeLessThan(still - 8);
  });

  it('el avión avisa antes, no lastima mientras avisa, y cruza por donde estaba el barrilete', () => {
    const run = empty();
    Object.assign(run, { planes: [run.x] });
    const seen = wait(run, avion.warn - 0.1, true);
    expect(seen).toEqual(['warn']);
    const plane = run.flyers[0] as Flyer;
    expect(plane.h).toBeCloseTo(kite.start, 0);
    Object.assign(run, { h: plane.h, vh: 0 });
    // Quieto en esa altura, lo choca.
    const hit: string[] = [];
    for (let i = 0; i < 90; i++) hit.push(...run.step(DT, run.h < plane.h).map((e) => e.type));
    expect(hit).toContain('hit');
  });
});
