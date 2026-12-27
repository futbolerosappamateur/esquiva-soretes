import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { lengthOf, pathOf, pointAt, REACH, SenalesRun, type SenalesEvent, type SenalesInput } from '../src/senales/SenalesRun';
import { MAX_COINS, MIN_TIME, SENALES } from '../src/senales/senalesTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `lag`: lo que tarda entre una jugada y la otra (s); `slip`: las veces que lee mal el color; `ahead`: desde cuándo mira cada tren (s). */
function play(seed: number, { lag = 0.05, slip = 0, ahead = 9 } = {}) {
  const run = new SenalesRun(seed);
  const rng = new RNG(seed + 7);
  const events: SenalesEvent[] = [];
  const read = new Map<number, number>();
  let busy = 0;
  while (run.phase === 'work') {
    const input: SenalesInput = { pick: null, press: false };
    busy -= DT;
    if (busy <= 0) {
      // Lo más urgente: el cambio mal puesto al que primero le llega un tren.
      const jobs = [0, 1, 2].flatMap((at) => {
        const next = run.trains.filter((t) => (at === 0 ? t.first === null : t.second === null && (t.first ?? Math.floor(want(t.id, t.platform) / 2)) === at - 1)).sort((a, b) => b.head - a.head)[0];
        if (!next || run.over(at)) return [];
        const goal = want(next.id, next.platform);
        const need = at === 0 ? Math.floor(goal / 2) : goal % 2;
        const eta = (REACH[goal][at === 0 ? 'first' : 'second'] - next.head) / next.speed;
        return run.set[at] !== need && eta < ahead ? [{ at, eta }] : [];
      }).sort((a, b) => a.eta - b.eta);
      if (jobs.length) {
        if (run.picked !== jobs[0].at) input.pick = jobs[0].at;
        else input.press = true;
        busy = lag * (0.6 + 0.8 * rng.next());
      }
    }
    events.push(...run.step(DT, input));
  }
  function want(id: number, platform: number): number {
    if (!read.has(id)) read.set(id, rng.chance(slip) ? rng.int(0, 3) : platform);
    return read.get(id)!;
  }
  return { run, events };
}
const share = (runs: SenalesRun[], ok: (r: SenalesRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: SenalesRun[]) => runs.map((r) => `${r.right}/${r.wrong}x/${Math.round(r.time)}s${r.phase[0]}`).join(' ');
const HUMAN = { lag: 0.45, slip: 0.05, ahead: 2.4 };

describe('la cabina de señales', () => {
  it('con atención, todos los trenes llegan a su andén', () => {
    const runs = seeds(100).map((s) => play(s, { lag: 0.15 }).run);
    for (const r of runs) expect(r.wrong, table(runs)).toBe(0);
    for (const r of runs) expect(r.stars).toBe(3);
  });

  it('con reflejos de persona se gana casi siempre, y las tres estrellas cuestan', () => {
    const runs = seeds(150).map((s) => play(s, HUMAN).run);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeGreaterThan(0.7);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeLessThan(0.99);
    expect(share(runs, (r) => r.stars >= 2), table(runs)).toBeGreaterThan(0.3);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeLessThan(0.5);
  });

  it('no tocar nada, o apretar sin mirar, no alcanza', () => {
    for (const s of seeds(40)) for (const how of ['quieto', 'loco']) {
      const run = new SenalesRun(s);
      const rng = new RNG(s);
      while (run.phase === 'work') run.step(DT, how === 'quieto' ? { pick: null, press: false } : { pick: rng.int(0, 2), press: rng.chance(0.03) });
      expect(run.phase, `semilla ${s}, ${how}`).toBe('lost');
    }
  });

  it('con un tren encima, el cambio no se mueve', () => {
    const run = new SenalesRun(3);
    while (!run.over(0)) run.step(DT, { pick: null, press: false });
    const before = [...run.set];
    expect(run.step(DT, { pick: null, press: true }).map((e) => e.type)).toContain('blocked');
    expect(run.set).toEqual(before);
  });

  it('una paloma traba el cambio: el primer toque la espanta y el segundo lo mueve', () => {
    const run = new SenalesRun(3);
    run.pigeon = { at: 1, left: 5, flying: 0 };
    run.step(DT, { pick: 1, press: false });
    expect(run.step(DT, { pick: null, press: true })[0].type).toBe('shoo');
    expect(run.set[1]).toBe(1);
    expect(run.step(DT, { pick: null, press: true })[0].type).toBe('toggle');
    expect(run.set[1]).toBe(0);
    for (let i = 0; i < 120; i++) run.step(DT, { pick: null, press: false });
    expect(run.pigeon).toBeNull();
  });

  it('los trenes nunca se tocan', () => {
    for (const s of seeds(40)) {
      const run = new SenalesRun(s);
      const bot = new RNG(s);
      while (run.phase === 'work') {
        run.step(DT, { pick: bot.int(0, 2), press: bot.chance(0.01) });
        run.trains.slice(1).forEach((t, i) => {
          const a = run.trains[i];
          if (pathOf(a) === pathOf(t) || t.first === null) expect(a.head - lengthOf(a) - t.head, `semilla ${s}`).toBeGreaterThan(4);
        });
      }
    }
  });

  it('las vías no dan saltos y cada una termina en su andén', () => {
    REACH.forEach((r, p) => {
      expect(pointAt(p, r.stop).y).toBeCloseTo(SENALES.stops[p].y, 0);
      for (let d = 0; d < r.stop; d += 4) {
        const [a, b] = [pointAt(p, d), pointAt(p, d + 4)];
        expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(4.1);
        expect(Math.abs(b.angle - a.angle)).toBeLessThan(0.2);
      }
    });
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(30);
    for (const s of seeds(60)) for (const how of [{}, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('senales', run);
    }
  });
});
