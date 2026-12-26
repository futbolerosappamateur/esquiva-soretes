import { describe, expect, it } from 'vitest';
import { PaseoRun, turnTo, type PaseoEvent, type PaseoInput } from '../src/paseaperros/PaseoRun';
import { PASEO } from '../src/paseaperros/paseoTuning';
import { buildPlaza, isFree } from '../src/paseaperros/plaza';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: PaseoInput = { x: 0, y: 0, jump: false };
const toward = (a: number): PaseoInput => ({ x: Math.cos(a), y: Math.sin(a), jump: false });

/** Qué tan mal termina ir para allá: mira un segundo y pico para adelante. */
function risk(run: PaseoRun, want: number): { bad: number; x: number; y: number } {
  let [x, y, heading, s] = [run.x, run.y, run.heading, 0];
  const v = run.speed;
  const { minX, maxX, minY, maxY } = PASEO.plaza;
  for (let t = 0; t < 1.3; t += 0.05) {
    const d = turnTo(heading, want);
    heading += Math.max(-PASEO.turn * 0.05, Math.min(PASEO.turn * 0.05, d));
    x = Math.min(maxX, Math.max(minX, x + Math.cos(heading) * v * 0.05));
    y = Math.min(maxY, Math.max(minY, y + Math.sin(heading) * v * PASEO.depth * 0.05));
    s += v * 0.05;
    const near = 1 - t / 1.3;
    if (!isFree(run.plaza.solids, x, y, 10)) return { bad: 200 + 800 * near, x, y };
    for (let i = PASEO.tangleFrom; i < run.chain.length; i++) {
      const back = PASEO.chain.first + i * PASEO.chain.gap - s;
      if (back < 0) continue;
      const p = run.placeBehind(back);
      if (Math.hypot((x - p.x) / 16, (y - p.y) / 10) < 1) return { bad: 200 + 800 * near, x, y };
    }
    if (run.poops.some((p) => Math.hypot((x - p.x) / 13, (y - p.y) / 8) < 1)) return { bad: 60 + 100 * near, x, y };
  }
  return { bad: 0, x, y };
}

/** El robot: va por el más cercano, esquivando lo que ve venir. Decide diez veces por segundo. */
function play(seed: number, every = 0.1): { run: PaseoRun; events: PaseoEvent[] } {
  const run = new PaseoRun(seed);
  const events: PaseoEvent[] = [];
  let want = 0;
  for (let i = 0; run.phase !== 'won' && run.phase !== 'lost'; i++) {
    if (i % Math.round(every / DT) === 0) {
      const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, (a.y - b.y) / PASEO.depth);
      const goal = run.complete ? PASEO.exit : run.dogs.filter((d) => d.state === 'loose').sort((a, b) => dist(a, run) - dist(b, run))[0];
      let best = Infinity;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const { bad, x, y } = risk(run, a);
        const direct = Math.abs(turnTo(a, Math.atan2((goal.y - run.y) / PASEO.depth, goal.x - run.x)));
        const cost = bad + dist({ x, y }, goal) * 0.3 + direct * 22;
        if (cost < best) [best, want] = [cost, a];
      }
    }
    events.push(...run.step(DT, toward(want)));
  }
  if (run.phase === 'won') expectInLimits('paseaperros', run);
  return { run, events };
}

describe('el nivel del paseaperros', () => {
  it('la plaza es siempre la misma, y los perros y las monedas caen en lugares libres', () => {
    expect(buildPlaza(5)).toEqual(buildPlaza(5));
    for (let seed = 1; seed <= 20; seed++) {
      const plaza = buildPlaza(seed);
      expect(plaza.dogs).toHaveLength(PASEO.loose);
      for (const p of [...plaza.dogs, ...plaza.coins]) expect(isFree(plaza.solids, p.x, p.y, 12), `semilla ${seed}`).toBe(true);
    }
  });

  it('se puede terminar, y con las tres estrellas', () => {
    const runs = Array.from({ length: 5 }, (_, i) => play(100 + i).run);
    for (const r of runs) expect(r.phase).toBe('won');
    expect(runs.filter((r) => r.stars === 3).length).toBeGreaterThanOrEqual(4);
    // Tampoco es un paseo: hasta el robot tarda un buen rato.
    for (const r of runs) expect(r.time).toBeGreaterThan(22);
  });

  it('con reflejos de persona también se llega, a los tumbos', () => {
    const runs = Array.from({ length: 5 }, (_, i) => play(200 + i, 0.4).run);
    expect(runs.filter((r) => r.phase === 'won').length).toBeGreaterThanOrEqual(4);
  });

  it('nunca para solo: sin tocar nada sigue andando, y en el borde no se traba', () => {
    const run = new PaseoRun(3);
    run.dogs = [];
    run.plaza.solids.length = 0;
    let [x, y] = [run.x, run.y];
    for (let i = 0; i < 60 * 30; i++) {
      run.step(DT, STILL);
      expect(Math.hypot(run.x - x, run.y - y)).toBeGreaterThan(0);
      [x, y] = [run.x, run.y];
    }
  });

  /** Con toda la jauría atada, en una plaza vacía. */
  function pack(): PaseoRun {
    const run = new PaseoRun(9);
    run.plaza.solids.length = 0;
    run.dogs.forEach((d) => (d.state = 'tied'));
    run.chain = [...run.dogs];
    for (let i = 0; i < 100; i++) run.step(DT, STILL);
    return run;
  }

  it('los perros pisan por donde pasó él, en fila y separados', () => {
    const run = pack();
    run.chain.forEach((d, i) => {
      expect(run.x - d.x).toBeCloseTo(PASEO.chain.first + i * PASEO.chain.gap, 0);
      expect(d.y).toBeCloseTo(run.y, 0);
    });
  });

  it('si se cruza con su propia fila se enreda: se cae y se le sueltan los últimos', () => {
    const run = pack();
    const events: PaseoEvent[] = [];
    for (let i = 0; i < 60 * 3 && run.phase === 'walk'; i++) events.push(...run.step(DT, toward(run.heading + 1.2)));
    expect(events.find((e) => e.type === 'fall')).toMatchObject({ by: 'tangle', lost: PASEO.fall.lose });
    expect(run.chain).toHaveLength(PASEO.dogs - PASEO.fall.lose);
    expect(run.falls).toBe(1);
    expect(run.dogs.filter((d) => d.state === 'loose')).toHaveLength(PASEO.fall.lose);
  });

  it('llevarse un puesto por delante suelta uno solo, y nunca queda adentro', () => {
    const run = pack();
    run.plaza.solids.push({ kind: 'banco', x: run.x + 60, y: run.y, rx: 19, ry: 5 });
    const events: PaseoEvent[] = [];
    for (let i = 0; i < 60; i++) events.push(...run.step(DT, STILL));
    expect(events.find((e) => e.type === 'fall')).toMatchObject({ by: 'banco', lost: 1 });
    expect(isFree(run.plaza.solids, run.x, run.y, 0)).toBe(true);
  });

  it('un sorete hace patinar, y saltando se pasa', () => {
    for (const jump of [false, true]) {
      const run = new PaseoRun(4);
      run.plaza.solids.length = 0;
      run.poops.push({ id: 99, x: run.x + 40, y: run.y, age: 5 });
      const events: PaseoEvent[] = [];
      for (let i = 0; i < 50; i++) events.push(...run.step(DT, { x: 1, y: 0, jump: jump && i === 14 }));
      expect(events.some((e) => e.type === 'slip')).toBe(!jump);
      expect(run.steps).toBe(jump ? 0 : 1);
    }
  });

  it('los perros hacen lo suyo y pasa el gato', () => {
    const { events } = play(101);
    const kinds = new Set(events.map((e) => e.type));
    for (const kind of ['catch', 'poop', 'cat', 'bolt', 'all'] as const) expect(kinds.has(kind), kind).toBe(true);
  });

  it('si se acaba el tiempo se pierde, con algún punto por los que juntó', () => {
    const run = new PaseoRun(8);
    run.plaza.solids.length = 0;
    const events: PaseoEvent[] = [];
    for (let i = 0; i < 60 * (PASEO.time + 1); i++) events.push(...run.step(DT, STILL));
    expect(events.filter((e) => e.type === 'late')).toHaveLength(1);
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
    expect(run.score).toBeGreaterThanOrEqual(100);
  });
});
