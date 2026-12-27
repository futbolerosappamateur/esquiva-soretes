import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { EstatuaRun, type EstatuaEvent } from '../src/estatua/EstatuaRun';
import { ESTATUA, MAX_COINS, SHOW } from '../src/estatua/estatuaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `react`: lo que tarda en ver las cosas (s), `loose`: cuánto varía, `slips`: las veces que se distrae (de 0 a 1). */
function play(seed: number, { react = 0.2, loose = 0, slips = 0 } = {}) {
  const run = new EstatuaRun(seed);
  const rng = new RNG(seed + 5);
  const events: EstatuaEvent[] = [];
  let go = Infinity;
  let bow = Infinity;
  let blind = false;
  while (run.phase === 'show') {
    const now = events.length;
    const danger = (s: number) => run.pigeons.some((p) => !p.done && p.spot === s);
    let x = 0;
    if (run.time >= go && run.moving <= 0) {
      if (run.eyes !== 'open' && !blind && danger(run.spot)) {
        const safe = [0, 1, 2].filter((s) => !danger(s)).sort((a, b) => Math.abs(a - run.spot) - Math.abs(b - run.spot))[0];
        x = Math.sign(safe - run.spot);
      } else go = Infinity;
    }
    const press = run.time >= bow;
    if (press) bow = Infinity;
    // Tecla por tecla: suelta entre paso y paso.
    events.push(...run.step(DT, { x, press }));
    if (x) events.push(...run.step(DT, { x: 0, press: false }));
    const wait = () => react + loose * rng.next();
    for (const e of events.slice(now)) {
      if (e.type === 'pigeons') blind = rng.chance(slips);
      if (e.type === 'pigeons' || e.type === 'feint') go = run.time + wait();
      if (e.type === 'gift' && !rng.chance(slips)) bow = run.time + wait();
    }
  }
  return { run, events };
}
const share = (runs: EstatuaRun[], ok: (r: EstatuaRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: EstatuaRun[]) => runs.map((r) => `${r.claps}/${r.lives}${r.phase[0]}`).join(' ');

describe('la estatua viviente', () => {
  it('atenta, siempre hay un lugar a salvo y tiempo para llegar', () => {
    for (const s of seeds(120)) {
      const { run } = play(s, { react: 0.3 });
      expect(run.lives, `semilla ${s}`).toBe(ESTATUA.lives);
      expect(run.claps).toBe(MAX_COINS);
      expect(run.stars).toBe(3);
      expect(run.time).toBeCloseTo(SHOW, 0);
    }
  });

  it('con reflejos de persona se llega casi siempre, y las tres estrellas cuestan', () => {
    const runs = seeds(150).map((s) => play(s, { react: 0.3, loose: 0.5, slips: 0.12 }).run);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeGreaterThan(0.6);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeLessThan(0.98);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeLessThan(0.45);
  });

  it('quedarse siempre en el mismo lugar no alcanza', () => {
    for (const s of seeds(80)) {
      const run = new EstatuaRun(s);
      while (run.phase === 'show') run.step(DT, { x: 0, press: false });
      expect(run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  it('moverse o hacer una reverencia con el público mirando cuesta una vida, una sola por mirada', () => {
    const run = new EstatuaRun(2);
    while (!run.watching) run.step(DT, { x: 0, press: false });
    run.pigeons = [];
    run.gift = null;
    while (run.t < 0.3) run.step(DT, { x: 0, press: false });
    const seen = [run.step(DT, { x: 1, press: false }), run.step(DT, { x: 0, press: true })].flat().map((e) => e.type);
    expect(seen).toEqual(['step', 'caught', 'bow']);
    expect(run.lives).toBe(ESTATUA.lives - 1);
    while (run.watching) expect(run.step(DT, { x: 0, press: false }).map((e) => e.type)).not.toContain('clap');
  });

  it('mientras nadie mira se puede hacer cualquier cosa', () => {
    const run = new EstatuaRun(3);
    for (let i = 0; run.eyes !== 'half'; i++) run.step(DT, { x: i % 40 < 20 ? 1 : -1, press: i % 90 === 0 });
    expect(run.lives).toBe(ESTATUA.lives);
  });

  it('nada pasa de los topes del ranking', () => {
    for (const s of seeds(60)) for (const slips of [0, 0.1]) {
      const { run } = play(s, { slips });
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('estatua', run);
    }
  });
});
