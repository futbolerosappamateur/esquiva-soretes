import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { InundacionRun, makeRoute, mouths, STEPS, type Cell, type InundacionEvent, type InundacionInput } from '../src/inundacion/InundacionRun';
import { COLS, INUNDACION, MAX_COINS, MIN_TIME, RAINS, ROWS } from '../src/inundacion/inundacionTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const REST: InundacionInput = { x: 0, y: 0, act: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Si ese caño del camino está bien puesto. */
function placed(run: InundacionRun, i: number): boolean {
  const c = run.route[i];
  const sides = [run.route[i - 1] ?? { col: -1, row: c.row }, run.route[i + 1] ?? { col: COLS, row: c.row }];
  const m = mouths(run.pipeAt(c));
  return !run.pipeAt(c).plug && sides.every((s: Cell) => m.some((k) => c.col + STEPS[k][0] === s.col && c.row + STEPS[k][1] === s.row));
}

/**
 * `look`: lo que tarda en ver el camino, por caño; `lag`: entre un toque y otro; `slip`: la chance de girar
 * de más; `vary`: cuánto cambia el ritmo de una persona a otra.
 */
function play(seed: number, { look = 0, lag = 0.07, slip = 0, vary = 0 } = {}) {
  const run = new InundacionRun(seed);
  const rng = new RNG(seed + 91);
  const pace = 1 + vary * (rng.next() * 2 - 1);
  const events: InundacionEvent[] = [];
  let [rest, rain] = [0, -1];
  let up = true;
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 900) {
    let input = REST;
    if (run.phase === 'flow') {
      if (run.rain !== rain) {
        rain = run.rain;
        rest = pace * look * run.route.length * (0.7 + 0.6 * rng.next());
      }
      rest -= DT;
      const i = run.ready ? -1 : run.route.findIndex((c, n) => !placed(run, n) && !run.isWet(c));
      if (i >= 0 && rest <= 0) {
        const [a, b] = [run.cursor, run.route[i]];
        // Suelta entre toque y toque.
        if (!up) up = true;
        else {
          if (a.col !== b.col) input = { ...REST, x: Math.sign(b.col - a.col) };
          else if (a.row !== b.row) input = { ...REST, y: Math.sign(b.row - a.row) };
          else input = { ...REST, act: true };
          up = false;
          rest = pace * lag * (0.7 + 0.6 * rng.next());
          if (input.act && rng.chance(slip)) {
            events.push(...run.step(DT, input), ...run.step(DT, REST));
            for (let k = 0; k < 24; k++) events.push(...run.step(DT, REST));
          }
        }
      }
    }
    events.push(...run.step(DT, input));
  }
  return { run, events };
}
const share = (runs: InundacionRun[], ok: (r: InundacionRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: InundacionRun[]) => runs.map((r) => `${r.phase[0]}${r.stars}*/${r.rain + 1}/${r.faults}f/${Math.round(r.time)}s`).join(' ');
const HUMAN = { look: 0.6, lag: 0.33, slip: 0.13, vary: 0.25 };

describe('se viene el agua', () => {
  it('los caminos cruzan la grilla y tienen el largo pedido', () => {
    for (const s of seeds(60)) {
      const rng = new RNG(s);
      for (const { length } of RAINS) {
        const path = makeRoute(length, rng);
        expect(path).toHaveLength(length);
        expect([path[0].col, path[length - 1].col]).toEqual([0, COLS - 1]);
        expect(new Set(path.map((c) => `${c.col},${c.row}`)).size).toBe(length);
        path.forEach((c, i) => {
          expect(c.row >= 0 && c.row < ROWS).toBe(true);
          if (i) expect(Math.abs(c.col - path[i - 1].col) + Math.abs(c.row - path[i - 1].row)).toBe(1);
        });
      }
    }
  });

  it('nunca sale armado, y siempre se puede armar', () => {
    for (const s of seeds(80)) {
      expect(new InundacionRun(s).trace().reached, `semilla ${s}`).toBe(false);
      expect(play(s).run.phase, `semilla ${s}`).toBe('won');
    }
  });

  it('rápido se gana con todas las estrellas; a paso de persona, cuesta', () => {
    const good = seeds(40).map((s) => play(s).run);
    const human = seeds(120).map((s) => play(s, HUMAN).run);
    expect(share(good, (r) => r.stars === 3), table(good)).toBe(1);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.97);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.08);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.55);
  });

  it('quieto, o tocando cualquier cosa, no se gana', () => {
    let won = 0;
    for (const s of seeds(30)) {
      const quiet = new InundacionRun(s);
      while (quiet.phase !== 'lost' && quiet.time < 400) quiet.step(DT, REST);
      expect(quiet.phase, `semilla ${s}`).toBe('lost');
      const run = new InundacionRun(s);
      const rng = new RNG(s);
      while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 600) {
        const [x, y] = rng.pick(STEPS);
        for (let k = 0; k < 20; k++) run.step(DT, k < 4 ? { x, y, act: k === 0 } : REST);
      }
      if (run.phase === 'won') won++;
    }
    expect(won).toBe(0);
  });

  it('un toque gira un cuarto de vuelta, y el que tiene agua no se mueve', () => {
    const run = new InundacionRun(3);
    const pipe = run.pipeAt(run.cursor);
    const { turn } = pipe;
    expect(run.step(DT, { ...REST, act: true })[0].type).toBe('turn');
    expect(pipe.turn).toBe((turn + 1) % 4);
    while (!mouths(pipe).includes(2)) {
      for (let i = 0; i < 20; i++) run.step(DT, REST);
      run.step(DT, { ...REST, act: true });
    }
    while (!run.wet.length) run.step(DT, REST);
    const wet = pipe.turn;
    expect(run.step(DT, { ...REST, act: true })[0].type).toBe('stuck');
    expect(pipe.turn).toBe(wet);
  });

  it('un caño tapado no gira ni deja pasar el agua hasta que se destapa', () => {
    const run = new InundacionRun(3);
    const pipe = run.pipeAt(run.cursor);
    pipe.plug = INUNDACION.plug;
    pipe.kind = 'recto';
    pipe.turn = 0;
    expect(run.trace().cells).toHaveLength(0);
    for (let i = 0; i < INUNDACION.plug; i++) expect(run.step(DT, { ...REST, act: true })[0].type).toBe('unplug');
    expect(pipe).toMatchObject({ plug: 0, turn: 0 });
    expect(run.trace().cells.length).toBeGreaterThan(0);
  });

  it('si se derrama un rato se inunda: cuesta una vida y el agua vuelve a empezar', () => {
    const run = new InundacionRun(7);
    const seen: string[] = [];
    while (!run.faults) seen.push(...run.step(DT, REST).map((e) => e.type));
    expect(seen).toContain('leak');
    expect(seen).toContain('flood');
    expect(run).toMatchObject({ faults: 1, wet: [], phase: 'flow', lives: INUNDACION.lives - 1 });
    expect(run.coming).toBeGreaterThan(3);
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(20);
    for (const s of seeds(20)) for (const how of [{ lag: 0 }, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('inundacion', run);
    }
  });
});
