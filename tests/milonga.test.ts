import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { makePath, MilongaRun, type MilongaEvent, type MilongaInput } from '../src/milonga/MilongaRun';
import { COLS, MAX_COINS, MILONGA, MIN_TIME, ROWS, SONGS, timeFor } from '../src/milonga/milongaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const REST: MilongaInput = { x: 0, y: 0, act: false };
const DIRS = [[1, 0], [0, 1], [0, -1], [-1, 0]];
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `forget`: la chance de olvidarse de cada paso (crece con el largo); `lag`: lo que piensa; `lamp`: si pide luz cuando duda. */
function play(seed: number, { forget = 0, lag = 0.12, lamp = true } = {}) {
  const run = new MilongaRun(seed);
  const rng = new RNG(seed + 77);
  const events: MilongaEvent[] = [];
  let rest = 0;
  let mind = '';
  let doubt = false;
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 900) {
    let input = REST;
    if (run.phase === 'dark' && run.busy <= 0) {
      const key = `${run.song}-${run.index}-${run.splats.length}`;
      if (key !== mind) {
        mind = key;
        rest = lag * (0.6 + 0.8 * rng.next());
        doubt = run.lit <= 0 && rng.chance(forget * (0.4 + (0.6 * run.index) / 5));
        if (doubt && lamp && run.lights > 0 && rng.chance(0.6)) {
          input = { ...REST, act: true };
          doubt = false;
        }
      }
      rest -= DT;
      if (rest <= 0 && !input.act) {
        const [a, b] = [run.at, run.path[run.index + 1]];
        input = { ...REST, x: b.col - a.col, y: b.row - a.row };
        if (doubt) {
          // Se acuerda mal: prueba con otra baldosa.
          const back = run.path[run.index - 1];
          const wrong = DIRS.map(([x, y]) => ({ x, y, col: a.col + x, row: a.row + y })).filter((c) => c.col >= 0 && c.col < COLS && c.row >= 0 && c.row < ROWS && !(c.col === b.col && c.row === b.row) && !(back && c.col === back.col && c.row === back.row));
          if (wrong.length) {
            const w = rng.pick(wrong);
            input = { ...REST, x: w.x, y: w.y };
          }
          doubt = false;
        }
      }
    }
    events.push(...run.step(DT, input));
  }
  return { run, events };
}
const share = (runs: MilongaRun[], ok: (r: MilongaRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: MilongaRun[]) => runs.map((r) => `${r.phase[0]}${r.stars}*/${r.song + 1}/${r.faults}f${r.lights}l/${Math.round(r.time)}s`).join(' ');
const HUMAN = { forget: 0.11, lag: 0.45 };

describe('la milonga a oscuras', () => {
  it('los caminos cruzan la pista, tienen el largo pedido y nunca pasan al lado de sí mismos', () => {
    for (const s of seeds(60)) {
      const rng = new RNG(s);
      for (const { length } of SONGS) {
        const path = makePath(length, rng);
        expect(path).toHaveLength(length);
        expect(path[0].col).toBe(0);
        expect(path[length - 1].col).toBe(COLS - 1);
        path.forEach((a, i) => path.forEach((b, j) => {
          if (j <= i) return;
          const near = Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
          if (j === i + 1) expect(near).toBe(1);
          else expect(near, `semilla ${s}: ${i} y ${j}`).toBeGreaterThan(1);
        }));
      }
    }
  });

  it('con buena memoria se gana siempre, y olvidándose un poco cuesta', () => {
    const good = seeds(40).map((s) => play(s).run);
    const human = seeds(120).map((s) => play(s, HUMAN).run);
    expect(share(good, (r) => r.stars === 3), table(good)).toBe(1);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.95);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.05);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.5);
  });

  it('pedir la luz ayuda', () => {
    const wins = (lamp: boolean) => share(seeds(120).map((s) => play(s, { ...HUMAN, lamp }).run), (r) => r.phase === 'won');
    expect(wins(true)).toBeGreaterThan(wins(false) + 0.1);
  });

  it('quieto, o tocando cualquier cosa, nunca se gana', () => {
    for (const s of seeds(30)) {
      const quiet = new MilongaRun(s);
      while (quiet.phase !== 'lost' && quiet.time < 400) quiet.step(DT, REST);
      expect(quiet.phase, `semilla ${s}`).toBe('lost');
      const run = new MilongaRun(s);
      const rng = new RNG(s);
      let input = REST;
      for (let i = 0; run.phase !== 'won' && run.phase !== 'lost' && run.time < 600; i++) {
        if (i % 40 === 0) {
          const [x, y] = rng.pick(DIRS);
          input = { x, y, act: rng.chance(0.1) };
        }
        run.step(DT, input);
      }
      expect(run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  const dark = (seed = 5) => {
    const run = new MilongaRun(seed);
    while (run.phase !== 'dark') run.step(DT, REST);
    return run;
  };
  const toward = (run: MilongaRun, i: number): MilongaInput => ({ ...REST, x: run.path[i].col - run.at.col, y: run.path[i].row - run.at.row });
  const wrong = (run: MilongaRun): MilongaInput => {
    const next = run.path[run.index + 1];
    const [x, y] = DIRS.find(([dx, dy]) => {
      const [col, row] = [run.at.col + dx, run.at.row + dy];
      return col >= 0 && col < COLS && row >= 0 && row < ROWS && !(next.col === col && next.row === row);
    })!;
    return { ...REST, x, y };
  };

  it('mientras bailan los maestros no se camina, y lo que venía apretado no cuenta', () => {
    const run = new MilongaRun(5);
    const push = { ...REST, x: 1 };
    while (run.phase === 'show') run.step(DT, push);
    for (let i = 0; i < 20; i++) run.step(DT, push);
    expect(run).toMatchObject({ index: 0, faults: 0, phase: 'dark' });
  });

  it('un toque es un solo paso, y volver por el camino no cuesta', () => {
    const run = dark();
    const go = toward(run, 1);
    for (let i = 0; i < 24; i++) run.step(DT, go);
    expect(run.index).toBe(1);
    for (let i = 0; i < 30; i++) run.step(DT, REST);
    run.step(DT, toward(run, 0));
    expect(run).toMatchObject({ index: 0, best: 1, faults: 0 });
  });

  it('fuera del camino se pisa un sorete: cuesta una vida, no se avanza y ese queda a la vista', () => {
    const run = dark();
    const bad = wrong(run);
    expect(run.step(DT, bad).map((e) => e.type)).toEqual(['splat']);
    expect(run).toMatchObject({ index: 0, faults: 1, lives: MILONGA.lives - 1, stunned: true });
    for (let i = 0; i < 240; i++) run.step(DT, REST);
    expect(run.step(DT, bad)).toEqual([]);
    expect(run.faults).toBe(1);
  });

  it('las luces se gastan, y sin ninguna avisa', () => {
    const run = dark();
    for (let i = 0; i < MILONGA.lights; i++) {
      expect(run.step(DT, { ...REST, act: true })[0].type).toBe('light');
      while (run.lit > 0) run.step(DT, REST);
    }
    expect(run.step(DT, { ...REST, act: true })[0].type).toBe('nolight');
  });

  it('si se acaba el tiempo cuesta una vida y vuelve a verse el camino', () => {
    const run = dark();
    let late = false;
    for (let i = 0; i < (timeFor(run.path.length) + 0.5) / DT && !late; i++) late = run.step(DT, REST).some((e) => e.type === 'late');
    expect(late).toBe(true);
    expect(run).toMatchObject({ faults: 1, phase: 'dark' });
    expect(run.lit).toBeGreaterThan(0);
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(60);
    for (const s of seeds(20)) for (const how of [{ lag: 0 }, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('milonga', run);
    }
  });
});
