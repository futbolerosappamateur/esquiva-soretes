import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { lookOf, TortillasRun, type TortillasEvent, type TortillasInput } from '../src/tortillas/TortillasRun';
import { MAX_COINS, MAX_TORTILLAS, MIN_TIME, PEOPLE, TORTILLAS } from '../src/tortillas/tortillasTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const REST: TortillasInput = { x: 0, act: false, up: false };
const PRESS: TortillasInput = { ...REST, act: true };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `lag`: lo que tarda entre un toque y otro; `slip`: las veces que se adelanta; `ahead`: cuántas prepara de más; `doze`: las que se distrae. */
function play(seed: number, { lag = 0.09, slip = 0, ahead = 2, doze = 0 } = {}) {
  const run = new TortillasRun(seed);
  const rng = new RNG(seed + 9);
  const events: TortillasEvent[] = [];
  let rest = 0;
  while (run.phase === 'cook' && run.time < 600) {
    rest -= DT;
    let input = REST;
    if (rest <= 0) {
      input = think(run, rng, slip, ahead);
      if (input !== REST) rest = lag * (0.7 + 0.6 * rng.next()) + (rng.chance(doze) ? 1.6 : 0);
    }
    events.push(...run.step(DT, input));
  }
  return { run, events };
}

function think(run: TortillasRun, rng: RNG, slip: number, ahead: number): TortillasInput {
  const wants = run.people.flatMap((p) => p.order);
  const have = [...run.tray, ...run.spots.filter((t) => t && t.side === 1 && lookOf(t) !== 'quemada')] as { cheese: boolean }[];
  const needCheese = wants.filter(Boolean).length > have.filter((t) => t.cheese).length;
  const go = (spot: number, act: TortillasInput): TortillasInput => (spot === run.at ? act : { ...REST, x: Math.sign(spot - run.at) });
  // Lo que está por quemarse; si no, ponerle queso a una; si no, poner otra.
  const ready = run.spots.map((t, i) => ({ t, i })).filter(({ t }) => t && t.done >= 1);
  const urgent = ready.sort((a, b) => Math.abs(a.i - run.at) - Math.abs(b.i - run.at) - 2 * (a.t!.done - b.t!.done))[0];
  if (needCheese) {
    const plain = run.spots.findIndex((t) => t && t.side === 1 && !t.cheese && t.done < TORTILLAS.perfect);
    if (plain >= 0) return go(plain, { ...REST, up: true });
  }
  const here = run.spots[run.at];
  if (here && here.done > 0.75 && here.done < 1 && rng.chance(slip)) return PRESS;
  if (urgent) {
    const { t, i } = urgent;
    const stuck = t!.side === 1 && lookOf(t!) !== 'quemada' && run.tray.length >= TORTILLAS.tray && !run.people.some((p) => p.order.includes(t!.cheese));
    if (!stuck) return go(i, PRESS);
  }
  const cooking = run.spots.filter((t) => t && lookOf(t) !== 'quemada').length;
  const free = run.spots.map((t, i) => ({ t, i })).filter(({ t }) => !t).sort((a, b) => Math.abs(a.i - run.at) - Math.abs(b.i - run.at))[0];
  // Lo de la bandeja que nadie pide no cuenta: si no, se queda esperando con pedidos sin hacer.
  if (free && (cooking < wants.length || cooking + run.tray.length < wants.length + Math.min(ahead, run.coming))) return go(free.i, PRESS);
  return REST;
}
const share = (runs: TortillasRun[], ok: (r: TortillasRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: TortillasRun[]) => runs.map((r) => `${r.phase[0]}${r.stars}*/${r.lost}p${r.spoiled}q/${Math.round(r.time)}s`).join(' ');
const HUMAN = { lag: 0.5, slip: 0.008, ahead: 1, doze: 0.05 };

describe('tortillas a la parrilla', () => {
  it('atento se gana casi siempre, y a las corridas cuesta', () => {
    const good = seeds(40).map((s) => play(s).run);
    const human = seeds(80).map((s) => play(s, HUMAN).run);
    expect(share(good, (r) => r.phase === 'won'), table(good)).toBeGreaterThan(0.95);
    expect(share(good, (r) => r.stars === 3), table(good)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.97);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.03);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.5);
  });

  it('quieto, o tocando cualquier cosa, nunca se gana', () => {
    for (const s of seeds(30)) {
      const quiet = new TortillasRun(s);
      while (quiet.phase === 'cook' && quiet.time < 400) quiet.step(DT, REST);
      expect(quiet.phase, `semilla ${s}`).toBe('lost');
      const run = new TortillasRun(s);
      const rng = new RNG(s);
      while (run.phase === 'cook' && run.time < 400) run.step(DT, { x: rng.int(-1, 1), act: rng.chance(0.06), up: rng.chance(0.05) });
      expect(run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  it('se pone, se da vuelta y se sirve; el toque de más no la rompe', () => {
    const run = new TortillasRun(4);
    run.coming = 0;
    run.people = [{ id: 50, place: 0, order: [false], patience: 60, left: 60 }];
    expect(run.step(DT, PRESS)[0]).toMatchObject({ type: 'put', spot: 2 });
    expect(run.step(DT, PRESS)[0]).toMatchObject({ type: 'nope' });
    const until = (done: number) => { while (run.spots[2]!.done < done) run.step(DT, REST); };
    until(1.05);
    expect(run.step(DT, PRESS)[0]).toMatchObject({ type: 'flip', perfect: true });
    until(1.05);
    expect(run.step(DT, PRESS).map((e) => e.type)).toEqual(['take', 'done', 'leave']);
    expect(run).toMatchObject({ served: 1, happy: 1, perfects: 1, spoiled: 0 });
  });

  it('antes de tiempo se rompe, y olvidada se quema', () => {
    const run = new TortillasRun(4);
    run.step(DT, PRESS);
    while (run.spots[2]!.done < 0.6) run.step(DT, REST);
    expect(run.step(DT, PRESS)[0]).toMatchObject({ type: 'break' });
    run.step(DT, PRESS);
    const events: TortillasEvent[] = [];
    while (!events.some((e) => e.type === 'burn')) events.push(...run.step(DT, REST));
    expect(run.spoiled).toBe(2);
    expect(run.step(DT, PRESS)[0]).toMatchObject({ type: 'toss' });
    expect(run.spots[2]).toBeNull();
  });

  it('el queso va del segundo lado, y cada uno recibe la que pidió', () => {
    const run = new TortillasRun(4);
    run.coming = 0;
    run.people = [{ id: 50, place: 0, order: [false], patience: 90, left: 20 }, { id: 51, place: 1, order: [true], patience: 90, left: 80 }];
    run.spots[2] = { id: 1, side: 0, done: 0.5, cheese: false, perfect: false };
    expect(run.step(DT, { ...REST, up: true })[0]).toMatchObject({ type: 'nope' });
    run.spots[2] = { id: 1, side: 1, done: 1.1, cheese: false, perfect: true };
    run.step(DT, REST);
    expect(run.step(DT, { ...REST, up: true })[0]).toMatchObject({ type: 'cheese' });
    run.step(DT, PRESS);
    expect(run.people.map((p) => p.id)).toEqual([50]);
  });

  it('lo que sobra espera en la bandeja, con tope, y es del primero que la pide', () => {
    const run = new TortillasRun(4);
    const cooked = () => { run.spots[2] = { id: 1, side: 1, done: 1.1, cheese: false, perfect: true }; };
    for (let i = 0; i < TORTILLAS.tray; i++) { cooked(); run.step(DT, PRESS); }
    cooked();
    expect(run.step(DT, PRESS)[0]).toMatchObject({ type: 'full' });
    expect(run.tray).toHaveLength(TORTILLAS.tray);
    const events: TortillasEvent[] = [];
    while (!run.served) events.push(...run.step(DT, REST));
    expect(events.some((e) => e.type === 'pass')).toBe(true);
    expect(run.tray.length).toBeLessThan(TORTILLAS.tray);
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(60);
    for (const s of seeds(20)) for (const how of [{ lag: 0.03 }, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.sold).toBeLessThanOrEqual(MAX_TORTILLAS);
      expect(run.served).toBeLessThanOrEqual(PEOPLE);
      if (run.phase === 'won') expectInLimits('tortillas', run);
    }
  });
});
