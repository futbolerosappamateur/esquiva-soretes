import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { DIRS, keyOf, ManiquiesRun, placeOf, type ManiquiesEvent } from '../src/maniquies/ManiquiesRun';
import { BUTTONS, COLS, isOpen, MANIQUIES, MAX_COINS, MIN_TIME, ROWS } from '../src/maniquies/maniquiesTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const around = (c: number, r: number) => DIRS.flatMap(([x, y], d) => (isOpen(c + x, r + y) ? [{ c: c + x, r: r + y, d }] : []));

/** Lo que se tarda en llegar a cada pasillo desde un casillero. */
function steps(c: number, r: number): Map<number, number> {
  const far = new Map([[keyOf(c, r), 0]]);
  const queue = [[c, r]];
  for (let q = queue.shift(); q; q = queue.shift()) for (const n of around(q[0], q[1])) {
    if (far.has(keyOf(n.c, n.r))) continue;
    far.set(keyOf(n.c, n.r), far.get(keyOf(q[0], q[1]))! + 1);
    queue.push([n.c, n.r]);
  }
  return far;
}
const CELLS = MANIQUIES.map.flatMap((row, r) => [...row].flatMap((cell, c) => (cell === '.' ? [{ c, r }] : [])));
const FAR = new Map(CELLS.map(({ c, r }) => [keyOf(c, r), steps(c, r)]));
const between = (a: { c: number; r: number }, b: { c: number; r: number }) => FAR.get(keyOf(a.c, a.r))?.get(keyOf(b.c, b.r)) ?? 9;

/** `care`: a cuántos casilleros les tiene miedo; `slip`: las veces que dobla para cualquier lado; `lag`: cada cuánto mira (s). */
function play(seed: number, { care = 5, slip = 0, lag = 0.05 } = {}) {
  const run = new ManiquiesRun(seed);
  const rng = new RNG(seed + 7);
  const events: ManiquiesEvent[] = [];
  let look = 0;
  let dir: number | null = null;
  while (run.phase === 'play' && run.time < 400) {
    look -= DT;
    if (look <= 0) {
      look = lag * (0.6 + 0.8 * rng.next());
      const goal = rng.chance(slip) ? rng.int(0, 3) : steer(run, care);
      // Darse vuelta, recién cuando ya juntó lo de adelante.
      if (goal !== (run.me.dir + 2) % 4 || run.me.t === 0 || run.me.t > 0.5) dir = goal;
    }
    const near = run.mannequins.some((m) => m.wait === 0 && !m.scared && between(m, run.me) < 4);
    events.push(...run.step(DT, { dir, sprint: near }));
  }
  return { run, events };
}
/** El camino al botón más cercano, esquivando los pasillos con maniquíes cerca. */
function steer(run: ManiquiesRun, care: number): number | null {
  const loose = run.mannequins.filter((m) => m.wait === 0 && !m.scared);
  const danger = (c: number, r: number) => loose.reduce((sum, m) => sum + Math.max(0, care - between(m, { c, r })) ** 2, 0);
  const { me } = run;
  const at = me.t > 0 ? { c: me.c + DIRS[me.dir][0], r: me.r + DIRS[me.dir][1] } : { c: me.c, r: me.r };
  const cost = new Map([[keyOf(at.c, at.r), { cost: 0, first: null as number | null }]]);
  const open = [at];
  let best = { cost: Infinity, first: null as number | null };
  while (open.length) {
    open.sort((a, b) => cost.get(keyOf(a.c, a.r))!.cost - cost.get(keyOf(b.c, b.r))!.cost);
    const q = open.shift()!;
    const here = cost.get(keyOf(q.c, q.r))!;
    if (here.cost > 0 && (run.buttons.has(keyOf(q.c, q.r)) || (loose.length > 2 && run.hangers.has(keyOf(q.c, q.r))))) {
      best = here;
      break;
    }
    for (const n of around(q.c, q.r)) {
      const sum = here.cost + 1 + danger(n.c, n.r) * 3;
      if (sum >= (cost.get(keyOf(n.c, n.r))?.cost ?? Infinity)) continue;
      cost.set(keyOf(n.c, n.r), { cost: sum, first: here.first ?? n.d });
      open.push({ c: n.c, r: n.r });
    }
  }
  return best.first;
}
const share = (runs: ManiquiesRun[], ok: (r: ManiquiesRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: ManiquiesRun[]) => runs.map((r) => `${r.phase[0]}${r.hits}x/${r.buttons.size}/${Math.round(r.time)}s`).join(' ');
const HUMAN = { care: 4, slip: 0.12, lag: 0.22 };

describe('los maniquíes del Once', () => {
  it('la galería es pareja: se llega a todos lados y no hay callejones sin salida', () => {
    for (const row of MANIQUIES.map) {
      expect(row).toHaveLength(COLS);
      expect([...row].reverse().join('')).toBe(row);
    }
    expect(FAR.get(keyOf(0, 0))!.size).toBe(CELLS.length);
    for (const { c, r } of CELLS) expect(around(c, r).length, `${c},${r}`).toBeGreaterThan(1);
    for (const [c, r] of [...MANIQUIES.hangers, MANIQUIES.start]) expect(isOpen(c, r)).toBe(true);
    expect(isOpen(MANIQUIES.home[0], MANIQUIES.home[1])).toBe(false);
    expect(isOpen(MANIQUIES.home[0], MANIQUIES.home[1] - 1)).toBe(true);
    expect(ROWS).toBe(11);
  });

  it('con cuidado se gana casi siempre, y mirando poco cuesta', () => {
    const good = seeds(30).map((s) => play(s).run);
    const human = seeds(90).map((s) => play(s, HUMAN).run);
    expect(share(good, (r) => r.phase === 'won'), table(good)).toBeGreaterThan(0.9);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.97);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.05);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.5);
  });

  it('quedarse quieto o andar a ciegas no alcanza', () => {
    for (const s of seeds(30)) for (const how of ['quieto', 'loco']) {
      const run = new ManiquiesRun(s);
      const rng = new RNG(s);
      while (run.phase === 'play' && run.time < 300) run.step(DT, { dir: how === 'loco' && rng.chance(0.03) ? rng.int(0, 3) : null, sprint: false });
      expect(run.phase, `semilla ${s}, ${how}`).toBe('lost');
    }
  });

  it('nadie atraviesa un puesto', () => {
    for (const s of seeds(12)) {
      const run = new ManiquiesRun(s);
      const rng = new RNG(s);
      while (run.phase === 'play' && run.time < 90) {
        run.step(DT, { dir: rng.chance(0.05) ? rng.int(0, 3) : null, sprint: rng.chance(0.01) });
        expect(isOpen(run.me.c, run.me.r)).toBe(true);
        if (run.me.t > 0) expect(isOpen(run.me.c + DIRS[run.me.dir][0], run.me.r + DIRS[run.me.dir][1])).toBe(true);
        for (const m of run.mannequins) if (m.wait === 0 && m.t > 0) expect(isOpen(m.c + DIRS[m.dir][0], m.r + DIRS[m.dir][1]), `semilla ${s}`).toBe(true);
      }
    }
  });

  it('con la percha dorada se asustan, y al que tocás lo vestís', () => {
    const run = new ManiquiesRun(5);
    Object.assign(run.me, { c: 1, r: 2, dir: 2, t: 0 });
    const m = run.mannequins[0];
    Object.assign(m, { c: 0, r: 5, dir: 3, t: 0.2, wait: 0 });
    const events: ManiquiesEvent[] = [];
    while (run.hangers.size === 4) events.push(...run.step(DT, { dir: 2, sprint: false }));
    expect(m.scared).toBe(true);
    for (let i = 0; i < 240 && !run.dressed; i++) events.push(...run.step(DT, { dir: 1, sprint: false }));
    expect(run.dressed).toBe(1);
    expect(events.find((e) => e.type === 'dress')).toMatchObject({ points: 50 });
    expect(m.wait).toBeGreaterThan(3);
    expect(run.hits).toBe(0);
  });

  it('un susto cuesta una vida y todos vuelven a su lugar, pero los botones juntados quedan', () => {
    const run = new ManiquiesRun(5);
    while (run.buttons.size > BUTTONS.length - 3) run.step(DT, { dir: 0, sprint: false });
    const left = run.buttons.size;
    Object.assign(run.mannequins[0], { ...run.me, id: 0, wait: 0 });
    expect(run.step(DT, { dir: null, sprint: false }).map((e) => e.type)).toContain('hit');
    expect(run.lives).toBe(2);
    while (run.grace > 0) run.step(DT, { dir: null, sprint: false });
    expect(placeOf(run.me)).toEqual({ x: MANIQUIES.start[0], y: MANIQUIES.start[1] });
    expect(run.mannequins.every((m) => m.wait > 0)).toBe(true);
    expect(run.buttons.size).toBeLessThanOrEqual(left);
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(12);
    for (const s of seeds(15)) for (const how of [{}, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('maniquies', run);
    }
  });
});
