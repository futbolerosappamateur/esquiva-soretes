import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { GruaRun, type GruaEvent } from '../src/grua/GruaRun';
import { GRUA, MAX_COINS, MIN_TIME } from '../src/grua/gruaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `error`: cuánto le erra al ojo (unidades), `lag`: lo que tarda en apretar (s), `slips`: las veces que no mira el equilibrio. */
function play(seed: number, { error = 0, lag = 0, slips = 0, until = 12 } = {}) {
  const run = new GruaRun(seed);
  const rng = new RNG(seed + 5);
  const events: GruaEvent[] = [];
  let column = -1;
  let aim = 0;
  let press = Infinity;
  let since = 0;
  while (run.phase === 'work') {
    let x = 0;
    if (!run.load) {
      column = -1;
      x = run.grabbing > 0 ? 0 : -1;
    } else {
      if (column < 0) {
        const free = [0, 1, 2, 3].filter((i) => run.height(i) < GRUA.barge.rows);
        const good = free.filter((i) => run.holds(i, run.load!.weight));
        const list = good.length && !rng.chance(slips) ? good : free;
        const after = (i: number) => Math.abs(run.moment + run.load!.weight * (i - 1.5));
        column = list.sort((a, b) => after(a) - after(b) || run.height(a) - run.height(b))[0];
        aim = (rng.next() * 2 - 1) * error;
        press = Infinity;
        since = run.time;
      }
      const target = run.slotX(column) + aim;
      // Frena antes de llegar y espera a que deje de hamacarse.
      const gap = target - run.x - (run.v * Math.abs(run.v)) / (2 * GRUA.trolley.brake);
      x = Math.abs(gap) < 2 ? 0 : Math.max(-1, Math.min(1, gap / 12));
      if (Math.abs(x) < 0.2) x = 0;
      const fall = Math.sqrt((2 * (run.rowY(run.height(column)) - run.loadY)) / GRUA.fall);
      const speed = run.v + GRUA.cable.length * run.spin * Math.cos(run.angle);
      const lands = run.loadX + speed * fall;
      const patience = run.time - since > until ? 12 : 3 + error * 0.5;
      if (press === Infinity && Math.abs(lands - target) < patience && Math.abs(speed) < 40) press = run.time + lag * (0.6 + 0.8 * rng.next());
    }
    const drop = run.time >= press;
    if (drop) press = Infinity;
    events.push(...run.step(DT, { x, drop }));
  }
  return { run, events };
}
const share = (runs: GruaRun[], ok: (r: GruaRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: GruaRun[]) => runs.map((r) => `${r.stack.length}/${r.perfects}p/${r.lost}x/${Math.round(r.left)}s/${r.score}${r.phase[0]}`).join(' ');
const HUMAN = { error: 9, lag: 0.16, slips: 0.1 };

describe('la grúa del puerto', () => {
  it('con buen pulso siempre se llega a tiempo', () => {
    const runs = seeds(100).map((s) => play(s).run);
    for (const r of runs) expect(r.phase, table(runs)).toBe('won');
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeGreaterThan(0.7);
  });

  it('con pulso de persona se llega casi siempre, y las tres estrellas cuestan', () => {
    const runs = seeds(150).map((s) => play(s, HUMAN).run);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeGreaterThan(0.6);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeLessThan(0.99);
    expect(share(runs, (r) => r.stars >= 2), table(runs)).toBeGreaterThan(0.2);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeLessThan(0.4);
  });

  it('soltar sin mirar no alcanza', () => {
    for (const s of seeds(40)) {
      const run = new GruaRun(s);
      const rng = new RNG(s);
      let at = 0;
      while (run.phase === 'work') {
        if (!run.load) at = GRUA.dock + rng.next() * 290;
        run.step(DT, { x: run.load ? 1 : -1, drop: !!run.load && run.loadX > at });
      }
      expect(run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  it('todo el peso de un lado: el que se pasa resbala al agua', () => {
    const run = new GruaRun(1);
    run.stack = [0, 1].map((row) => ({ id: 90 + row, weight: 1 as const, dirty: false, column: 3, row, off: 0, perfect: true }));
    expect(run.holds(3, 1)).toBe(false);
    expect(run.holds(0, 1)).toBe(true);
    run.falling = [{ id: 99, weight: 1, dirty: false, x: run.slotX(3), y: 120, vx: 0, vy: 0, lost: false }];
    const seen: string[] = [];
    for (let i = 0; i < 240; i++) seen.push(...run.step(DT, { x: 0, drop: false }).map((e) => e.type));
    expect(seen).toContain('slide');
    expect(seen).toContain('splash');
    expect(run.stack).toHaveLength(2);
  });

  it('con lo ya cargado siempre queda un lugar donde poner el que sigue', () => {
    for (const s of seeds(100)) {
      const { events } = play(s, HUMAN);
      const stack: { weight: number; column: number }[] = [];
      for (const e of events) if (e.type === 'land') {
        stack.push(e.crate);
        const m = stack.reduce((a, c) => a + c.weight * (c.column - 1.5), 0);
        const free = [0, 1, 2, 3].filter((i) => stack.filter((c) => c.column === i).length < GRUA.barge.rows);
        for (const w of [1, 2]) if (stack.length < GRUA.goal) expect(free.some((i) => Math.abs(m + w * (i - 1.5)) <= GRUA.balance), `semilla ${s}, van ${stack.length}`).toBe(true);
      }
    }
  });

  it('una paloma lo hamaca y lo ensucia: ya no puede quedar perfecto', () => {
    const run = new GruaRun(4);
    while (!run.load) run.step(DT, { x: 0, drop: false });
    run.pigeon = { id: 9, x: run.loadX - 24, dir: 1, scared: false };
    expect(run.step(DT, { x: 0, drop: false }).map((e) => e.type)).toContain('bump');
    expect(run.load.dirty).toBe(true);
    expect(run.spin).toBeGreaterThan(0.5);
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(10);
    for (const s of seeds(60)) for (const how of [{}, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('grua', run);
    }
  });
});
