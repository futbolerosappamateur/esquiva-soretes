import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { GalletitasRun, type GalletitasEvent, type GalletitasInput } from '../src/galletitas/GalletitasRun';
import { ENDS, GALLETITAS, MAX_COINS, MIN_TIME, PIGEONS, TINS } from '../src/galletitas/galletitasTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const REST: GalletitasInput = { x: 0, y: 0, act: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `lag`: lo que tarda en decidir adónde ir (en el camino no duda: deja apretado); `doze`: las veces que se distrae; `birds`: si se ocupa de las palomas. */
function play(seed: number, { lag = 0.05, doze = 0, birds = true } = {}) {
  const run = new GalletitasRun(seed);
  const rng = new RNG(seed + 9);
  const events: GalletitasEvent[] = [];
  let rest = 0;
  let plan = '';
  while (run.phase === 'work' && run.time < 600) {
    let input = REST;
    if (!run.to && run.busy <= 0) {
      const idea = think(run, birds);
      if (idea.plan !== plan) {
        plan = idea.plan;
        rest = lag * (0.6 + 0.8 * rng.next()) + (rng.chance(doze) ? 1.3 : 0);
      }
      rest -= DT;
      if (rest <= 0) input = idea.input;
    }
    events.push(...run.step(DT, input));
  }
  return { run, events };
}

/** Va a la punta donde primero se va a caer una, si llega; de paso, espanta. */
function think(run: GalletitasRun, birds: boolean): { plan: string; input: GalletitasInput } {
  const { at, pigeon } = run;
  const quiet = { plan: 'nada', input: REST };
  if (birds && pigeon && pigeon.belt === at.floor) return { plan: 'espantar', input: { ...REST, act: true } };
  const belt = GALLETITAS.shifts[run.shift].belt;
  const trip = (floor: number) => Math.abs(floor - at.floor) * GALLETITAS.climb + (ENDS[floor] === at.side ? 0 : GALLETITAS.cross);
  const jobs = run.tins.map((t) => ({ id: `${t.id}-${t.belt}`, floor: t.belt, ready: Math.max(0, GALLETITAS.reach - t.pos) * belt, falls: (1 - t.pos) * belt + GALLETITAS.teeter - t.edge }));
  if (birds && pigeon && jobs.every((j) => j.falls > 1.6)) return { plan: 'paloma', input: { ...REST, y: Math.sign(at.floor - pigeon.belt) } };
  // Primero lo que ya está en la punta y queda cerca, salvo que otra se caiga antes.
  const cost = (j: (typeof jobs)[number]) => Math.max(trip(j.floor), j.ready) + 0.45 * j.falls;
  const goal = jobs.sort((a, b) => cost(a) - cost(b))[0];
  if (!goal) return quiet;
  const side = ENDS[goal.floor];
  if (at.floor !== goal.floor) return { plan: goal.id, input: { ...REST, y: at.floor > goal.floor ? 1 : -1 } };
  return { plan: goal.id, input: side === at.side ? REST : { ...REST, x: side ? 1 : -1 } };
}
const share = (runs: GalletitasRun[], ok: (r: GalletitasRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: GalletitasRun[]) => runs.map((r) => `${r.phase[0]}${r.stars}*/t${r.shift + 1}/${r.broken}r${r.dirty}s/${Math.round(r.time)}s`).join(' ');
const HUMAN = { lag: 0.34, doze: 0.06 };

describe('la fábrica de galletitas', () => {
  it('atento se gana casi siempre, y a las corridas cuesta', () => {
    const good = seeds(40).map((s) => play(s).run);
    const human = seeds(80).map((s) => play(s, HUMAN).run);
    expect(share(good, (r) => r.phase === 'won'), table(good)).toBeGreaterThan(0.95);
    expect(share(good, (r) => r.stars === 3), table(good)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.98);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.03);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.5);
  });

  it('quieto, o tocando cualquier cosa, nunca se gana', () => {
    for (const s of seeds(30)) {
      const quiet = new GalletitasRun(s);
      while (quiet.phase === 'work' && quiet.time < 400) quiet.step(DT, REST);
      expect(quiet.phase, `semilla ${s}`).toBe('lost');
      const run = new GalletitasRun(s);
      const rng = new RNG(s);
      let input = REST;
      for (let i = 0; run.phase === 'work' && run.time < 400; i++) {
        if (i % 60 === 0) input = { x: rng.int(-1, 1), y: rng.int(-1, 1), act: rng.chance(0.3) };
        run.step(DT, input);
      }
      expect(run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  it('espantar palomas sirve: sin hacerlo hay más latas sucias', () => {
    const dirty = (birds: boolean) => seeds(20).reduce((n, s) => n + play(s, { birds }).run.dirty, 0);
    expect(dirty(false)).toBeGreaterThan(dirty(true) * 2);
  });

  const reach = (run: GalletitasRun, side: number, floor: number) => {
    while (run.at.floor !== floor) run.step(DT, { ...REST, y: Math.sign(run.at.floor - floor) });
    while (run.at.side !== side) run.step(DT, { ...REST, x: side ? 1 : -1 });
  };
  const until = (run: GalletitasRun, type: GalletitasEvent['type'], input = REST) => {
    for (let i = 0; i < 120 * 60; i++) {
      const e = run.step(DT, input).find((x) => x.type === type);
      if (e) return e;
    }
    throw new Error(`no pasó: ${type}`);
  };

  it('una lata sube en zigzag hasta el camión', () => {
    const run = new GalletitasRun(4);
    expect(until(run, 'catch')).toMatchObject({ from: { side: 0, floor: 0 }, last: false });
    expect(run.tins[0]).toMatchObject({ belt: 1, pos: 0 });
    reach(run, 1, 1);
    expect(until(run, 'catch')).toMatchObject({ from: { side: 1, floor: 1 }, last: false });
    run.tins = run.tins.filter((t) => t.belt === 2);
    reach(run, 0, 2);
    expect(until(run, 'catch')).toMatchObject({ from: { side: 0, floor: 2 }, last: true });
    expect(run).toMatchObject({ loaded: 1, coins: 1, neats: 1 });
  });

  it('si no hay nadie tambalea, y recién después se cae', () => {
    const run = new GalletitasRun(4);
    reach(run, 0, 1);
    until(run, 'edge');
    const from = run.time;
    until(run, 'break');
    expect(run.time - from).toBeCloseTo(GALLETITAS.teeter, 1);
    expect(run.lives).toBe(GALLETITAS.lives - 1);
  });

  it('en el camino no agarra nada, y el apretón de más no lo saca del edificio', () => {
    const run = new GalletitasRun(4);
    run.step(DT, { ...REST, y: 1 });
    expect(run.to).toBeNull();
    run.step(DT, { ...REST, x: 1 });
    expect(run.to).toEqual({ side: 1, floor: 0 });
    run.step(DT, { ...REST, x: -1 });
    expect(run.to).toEqual({ side: 1, floor: 0 });
  });

  it('la paloma ensucia la lata que pasa, y se la espanta desde su piso', () => {
    const run = new GalletitasRun(4);
    const tin = { id: 90, belt: 1, pos: 0.44, edge: 0, golden: false, dirty: false, neat: true };
    run.tins = [tin];
    run.pigeon = { belt: 1, age: -1 };
    expect(run.step(DT, { ...REST, act: true })[0]).toMatchObject({ type: 'whiff' });
    run.pigeon.age = 0;
    until(run, 'dirty');
    expect(run).toMatchObject({ dirty: 1 });
    run.at = { side: 0, floor: 1 };
    expect(run.step(DT, { ...REST, act: true })[0]).toMatchObject({ type: 'shoo', belt: 1 });
    expect(run.pigeon).toBeNull();
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(60);
    for (const s of seeds(20)) for (const how of [{ lag: 0.01 }, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.loaded).toBeLessThanOrEqual(TINS);
      expect(run.shooed).toBeLessThanOrEqual(PIGEONS);
      if (run.phase === 'won') expectInLimits('galletitas', run);
    }
  });
});
