import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { isFragile, MudanzaRun, shapeOf, sizeOf, type MudanzaEvent, type MudanzaInput } from '../src/mudanza/MudanzaRun';
import { FRAGILES, MAX_COINS, MIN_TIME, MUDANZA, THINGS, TOTAL, type ThingKind } from '../src/mudanza/mudanzaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const { cols, rows } = MUDANZA;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const REST: MudanzaInput = { x: 0, down: false, turn: false };

/** Lo mala que es una ubicación: lo que sobresale, los huecos que tapa, lo alto y lo frágil que aplasta. */
function cost(run: MudanzaRun, kind: ThingKind, turn: number, col: number): number {
  const y = run.landing(kind, turn, col);
  const cells = shapeOf(kind, turn);
  const mine = new Set(cells.map(([c, r]) => `${col + c},${y + r}`));
  let sum = 0;
  for (const [c, r] of cells) {
    const [a, b] = [col + c, y + r];
    if (b < 0) sum += 200;
    sum += (rows - b) * 0.9;
    for (let d = b + 1; d < rows && !mine.has(`${a},${d}`); d++) {
      const under = run.at(a, d);
      if (under) {
        if (d === b + 1 && isFragile(under.kind) && !under.broken) sum += 40;
        break;
      }
      sum += 9;
    }
    for (const side of [-1, 1]) if (a + side < 0 || a + side >= cols || run.at(a + side, b)) sum -= 0.9;
  }
  // Lo frágil, donde estorbe menos: contra un costado.
  return sum + (isFragile(kind) ? Math.min(col, cols - 1 - col) * 0.8 : 0);
}

/** `slip`: las veces que elige cualquiera de las cuatro mejores; `think`: lo que tarda en decidirse; `lag`, entre toques. */
function play(seed: number, { slip = 0, think = 0.1, lag = 0.06, rush = true } = {}) {
  const run = new MudanzaRun(seed);
  const rng = new RNG(seed + 7);
  const events: MudanzaEvent[] = [];
  let id = -1;
  let goal = { turn: 0, col: 0 };
  let rest = 0;
  while (run.phase === 'load' && run.time < 600) {
    const t = run.current;
    let input = REST;
    if (t && t.id !== id) {
      id = t.id;
      rest = think;
      const all = [0, 1, 2, 3].flatMap((turn) => Array.from({ length: cols - sizeOf(t.kind, turn).w + 1 }, (_, col) => ({ turn, col, cost: cost(run, t.kind, turn, col) }))).sort((a, b) => a.cost - b.cost);
      goal = rng.chance(slip) ? all[rng.int(0, 5)] : all[0];
    }
    rest -= DT;
    if (t && rest <= 0) {
      if (t.turn !== goal.turn) input = { ...REST, turn: true };
      else if (t.col !== goal.col) input = { ...REST, x: Math.sign(goal.col - t.col) };
      if (input !== REST) rest = lag * (0.7 + 0.6 * rng.next());
      else if (rush) input = { ...REST, down: true };
    }
    events.push(...run.step(DT, input));
  }
  return { run, events };
}
const share = (runs: MudanzaRun[], ok: (r: MudanzaRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: MudanzaRun[]) => runs.map((r) => `${r.phase[0]}${r.stars}*/${r.crashes}c${r.crushed}f/${Math.round(r.time)}s`).join(' ');
const HUMAN = { slip: 0.2, think: 0.7, lag: 0.17, rush: false };

describe('la mudanza de la milonga', () => {
  it('girar cuatro veces deja todo igual, y en cada viaje sobra lugar', () => {
    for (const kind of Object.keys(THINGS) as ThingKind[]) {
      expect(shapeOf(kind, 4)).toEqual(shapeOf(kind, 0));
      expect(shapeOf(kind, 1)).toHaveLength(shapeOf(kind, 0).length);
      expect(sizeOf(kind, 1)).toEqual({ w: sizeOf(kind, 0).h, h: sizeOf(kind, 0).w });
    }
    for (const { load } of MUDANZA.trips) {
      const area = load.reduce((sum, k) => sum + shapeOf(k, 0).length, 0);
      expect(area).toBeLessThan(cols * rows * 0.88);
      expect(area).toBeGreaterThan(cols * rows * 0.5);
    }
  });

  it('pensando se gana casi siempre, y a los apurones cuesta', () => {
    const good = seeds(40).map((s) => play(s).run);
    const human = seeds(80).map((s) => play(s, HUMAN).run);
    expect(share(good, (r) => r.phase === 'won'), table(good)).toBeGreaterThan(0.9);
    expect(share(good, (r) => r.stars === 3), table(good)).toBeGreaterThan(0.4);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.97);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.03);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.5);
  });

  it('dejar caer todo en el medio no alcanza, y tocar cualquier cosa casi nunca', () => {
    const loco = seeds(40).map((s) => {
      const quiet = new MudanzaRun(s);
      while (quiet.phase === 'load' && quiet.time < 400) quiet.step(DT, REST);
      expect(quiet.phase, `semilla ${s}`).toBe('lost');
      const run = new MudanzaRun(s);
      const rng = new RNG(s);
      while (run.phase === 'load' && run.time < 400) run.step(DT, { x: rng.int(-1, 1), down: false, turn: rng.chance(0.05) });
      expect(run.phase, `semilla ${s}`).not.toBe('load');
      return run;
    });
    expect(share(loco, (r) => r.phase === 'won'), table(loco)).toBeLessThan(0.2);
  });

  it('dejar apretado para abajo no suelta también la que sigue', () => {
    const run = new MudanzaRun(5);
    run.step(DT, REST);
    while (run.carried < 1) run.step(DT, { ...REST, down: true });
    const before = run.time;
    while (run.carried < 2) run.step(DT, { ...REST, down: true });
    expect(run.time - before).toBeGreaterThan(2);
  });

  it('nunca hay dos cosas en el mismo lugar ni nada afuera de la caja', () => {
    for (const s of seeds(12)) {
      const run = new MudanzaRun(s);
      const rng = new RNG(s);
      while (run.phase === 'load' && run.time < 120) {
        for (const e of run.step(DT, { x: rng.chance(0.1) ? rng.int(-1, 1) : 0, down: rng.chance(0.02), turn: rng.chance(0.03) })) {
          if (e.type !== 'land') continue;
          const cells = run.loaded.flatMap((t) => shapeOf(t.kind, t.turn).map(([c, r]) => [t.col + c, t.y + r]));
          expect(new Set(cells.map(String)).size, `semilla ${s}`).toBe(cells.length);
          for (const [c, r] of cells) expect(c >= 0 && c < cols && r >= 0 && r < rows && Number.isInteger(r), `${c},${r}`).toBe(true);
        }
        if (run.current) expect(run.fits(run.current.kind, run.current.turn, run.current.col, Math.ceil(run.current.y))).toBe(true);
      }
    }
  });

  it('lo frágil se rompe si le apoyan algo encima, una sola vez', () => {
    const run = new MudanzaRun(3);
    run.loaded.push({ id: 90, kind: 'bola', turn: 0, col: 4, y: rows - 1, broken: false });
    const crushes: MudanzaEvent[] = [];
    while (run.loaded.length < 3 && run.phase === 'load') crushes.push(...run.step(DT, { ...REST, down: true }).filter((e) => e.type === 'crush'));
    expect(crushes).toHaveLength(1);
    expect(run.crushed).toBe(1);
    expect(run.lives).toBe(MUDANZA.lives - 1);
  });

  it('lo que no entra se cae y cuesta una vida', () => {
    const run = new MudanzaRun(3);
    for (let i = 0; i < rows; i++) run.loaded.push({ id: 80 + i, kind: 'alfombra', turn: 0, col: 3, y: i, broken: false });
    const events: MudanzaEvent[] = [];
    while (!run.crashes) events.push(...run.step(DT, { ...REST, down: true }));
    expect(run.lives).toBe(MUDANZA.lives - 1);
    expect(run.carried).toBe(0);
    expect(events.some((e) => e.type === 'crash')).toBe(true);
  });

  it('en cada viaje viene lo que dice la lista, y lo frágil no viene primero', () => {
    for (const s of seeds(20)) {
      const run = new MudanzaRun(s);
      expect([...run.queue].sort()).toEqual([...MUDANZA.trips[0].load].sort());
      expect(run.queue.slice(0, 4).some(isFragile)).toBe(false);
    }
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(12);
    expect(FRAGILES).toBeGreaterThan(3);
    for (const s of seeds(15)) for (const how of [{ think: 0, lag: 0 }, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.carried).toBeLessThanOrEqual(TOTAL);
      if (run.phase === 'won') expectInLimits('mudanza', run);
    }
  });
});
