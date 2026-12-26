import { describe, expect, it } from 'vitest';
import { DragonRun, type DragonEvent, type DragonInput } from '../src/dragon/DragonRun';
import { DRAGON, MAX_LIGHTS } from '../src/dragon/dragonTuning';
import { buildRecorrido } from '../src/dragon/recorrido';
import { RNG } from '../src/core/rng';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: DragonInput = { x: 0, y: 0, jump: false };

/** Sigue las lucecitas y salta donde salta la perla. `late`: reflejos; `slip`: cuántos saltos se le pasan; `off`: cuánto le erra. */
function play(seed: number, { late = 0, slip = 0, off = 0 } = {}): { run: DragonRun; events: DragonEvent[] } {
  const run = new DragonRun(seed);
  const rng = new RNG(seed + 5);
  const events: DragonEvent[] = [];
  const seen: DragonInput[] = [];
  let [wander, armed, skip] = [0, true, false];
  while (run.phase === 'dance') {
    if (rng.chance(DT * 1.5)) wander = rng.range(-off, off);
    const lead = run.speed * (0.12 + late);
    const dy = run.map.pathY(run.x + lead) + wander - run.y;
    const near = run.map.pathZ(run.x + run.speed * (0.1 + late)) > 4;
    if (!near) [armed, skip] = [true, rng.chance(slip)];
    const jump = near && armed && !skip;
    if (jump) armed = false;
    seen.push({ x: 0, y: Math.abs(dy) < 2 ? 0 : Math.max(-1, Math.min(1, dy / 8)), jump });
    const act = seen.length > late / DT ? seen.shift()! : STILL;
    events.push(...run.step(DT, act));
  }
  if (run.phase === 'won') expectInLimits('dragon', run);
  return { run, events };
}
const seeds = (n: number, from = 1) => Array.from({ length: n }, (_, i) => from + i);
const empty = (run: DragonRun) => {
  run.map.things.length = 0;
  run.map.rockets.length = 0;
  return run;
};

describe('la danza del dragón', () => {
  it('el recorrido es siempre el mismo para una semilla, y todo cae en la calle', () => {
    for (const seed of seeds(30)) {
      const [a, b] = [buildRecorrido(seed), buildRecorrido(seed)];
      expect(a.things).toEqual(b.things);
      expect(a.lights.length).toBeLessThanOrEqual(MAX_LIGHTS);
      expect(a.coins.length).toBeLessThanOrEqual(DRAGON.coins);
      expect(a.coins.length).toBeGreaterThan(DRAGON.coins / 2);
      expect(a.rockets.length).toBeGreaterThan(2);
      const { minY, maxY } = DRAGON.street;
      for (const p of [...a.lights, ...a.coins, ...a.rockets, ...a.things]) expect(p.y > minY && p.y < maxY, `semilla ${seed}`).toBe(true);
    }
  });

  it('siguiendo la perla se llega con el dragón entero, sin un choque', () => {
    for (const seed of seeds(40)) {
      const { run } = play(seed);
      expect([run.phase, run.hits, run.carriers], `semilla ${seed}`).toEqual(['won', 0, DRAGON.carriers.max]);
      expect(run.stars).toBe(3);
    }
  });

  it('con reflejos de persona casi siempre se llega, y las tres estrellas cuestan', () => {
    const runs = seeds(60, 100).map((s) => play(s, { late: 0.22, slip: 0.16, off: 16 }).run);
    const won = runs.filter((r) => r.phase === 'won').length;
    const full = runs.filter((r) => r.stars === 3).length;
    expect(won, 'llegan').toBeGreaterThan(runs.length * 0.75);
    expect(full, 'tres estrellas').toBeLessThan(runs.length * 0.75);
    expect(full, 'tres estrellas').toBeGreaterThan(runs.length * 0.1);
  });

  it('sin tocar nada se desarma', () => {
    for (const seed of seeds(20)) {
      const run = new DragonRun(seed);
      while (run.phase === 'dance') run.step(DT, STILL);
      expect(run.phase, `semilla ${seed}`).toBe('lost');
      expect(run.stars).toBe(0);
      expect(run.score).toBeGreaterThanOrEqual(100);
    }
  });

  it('cada uno pisa y salta donde lo hizo la cabeza: el salto recorre el cuerpo', () => {
    const run = empty(new DragonRun(3));
    const path: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < 400; i++) {
      run.step(DT, { x: 0, y: Math.sin(i / 25), jump: i === 250 });
      path.push(run.carrierAt(0));
    }
    for (let c = 1; c < run.carriers; c++) {
      const spot = run.carrierAt(c);
      expect(spot.x).toBeCloseTo(run.x - c * DRAGON.carriers.gap, 0);
      const same = path.reduce((a, b) => (Math.abs(b.x - spot.x) < Math.abs(a.x - spot.x) ? b : a));
      expect(Math.abs(same.y - spot.y)).toBeLessThan(2.5);
      expect(Math.abs(same.z - spot.z)).toBeLessThan(4);
    }
  });

  it('los petardos cruzan toda la calle: hay que saltarlos, y entonces pasa el dragón entero', () => {
    for (const jump of [true, false]) {
      const run = empty(new DragonRun(4));
      run.map.things.push({ id: 900, kind: 'petardos', x: run.x + 100, y: 237, rx: 5, ry: 200, low: true });
      const events: DragonEvent[] = [];
      for (let i = 0; i < 260; i++) events.push(...run.step(DT, { x: 0, y: 0, jump: jump && Math.abs(run.x - DRAGON.head.startX - 78) < 1 }));
      expect(events.filter((e) => e.type === 'hit')).toHaveLength(jump ? 0 : 1);
    }
  });

  it('un buscapié le pega también a la cola, y el que se suelta es el último', () => {
    const run = empty(new DragonRun(5));
    const tail = run.carrierAt(3);
    run.rockets.push({ id: 901, x: tail.x + 6, y: tail.y });
    const [e] = run.step(DT, STILL).filter((q) => q.type === 'hit');
    expect(e).toMatchObject({ by: 'buscapie' });
    expect(run.carriers).toBe(DRAGON.carriers.start - 1);
    // Enseguida después no vuelve a pasar.
    run.rockets.push({ id: 902, x: run.x, y: run.y });
    run.step(DT, STILL);
    expect(run.carriers).toBe(DRAGON.carriers.start - 1);
  });

  it('juntando lucecitas se suma gente, hasta el dragón entero', () => {
    const { events, run } = play(7);
    const joins = events.filter((e) => e.type === 'join');
    expect(joins).toHaveLength(DRAGON.carriers.max - DRAGON.carriers.start);
    expect(run.carriers).toBe(DRAGON.carriers.max);
  });
});
