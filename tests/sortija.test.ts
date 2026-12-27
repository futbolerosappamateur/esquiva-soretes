import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { SortijaRun, type SortijaEvent } from '../src/sortija/SortijaRun';
import { LENGTH, MAX_COINS, SORTIJA } from '../src/sortija/sortijaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `error`: lo que le pifia a la altura (u); `late`: lo que tarda en saltar; `pace`: talonea (1) o sujeta (−1). */
function play(seed: number, { error = 0, late = 0, pace = 0 }: { error?: number; late?: number; pace?: number } = {}) {
  const run = new SortijaRun(seed);
  const rng = new RNG(seed + 9);
  const events: SortijaEvent[] = [];
  const off = run.rings.map(() => error * Math.sqrt(-2 * Math.log(1 - rng.next() * 0.999)) * Math.cos(rng.next() * Math.PI * 2));
  const slow = run.obstacles.map(() => rng.next() * late);
  const { low, high } = SORTIJA.tip;
  while (run.phase === 'ride') {
    const i = run.rings.findIndex((r) => r.state === 'hangs');
    const ring = run.rings[i];
    // Recién se ve cuando entra en la pantalla.
    const seen = ring && ring.x - run.x < 340;
    const aim = seen ? (run.ringZ(ring) + off[i] - low) / (high - low) - run.aim : 0;
    const k = run.obstacles.findIndex((o) => !o.hit && o.x > run.x - 10);
    const o = run.obstacles[k];
    const jump = !!o && o.x - run.x < 20 + run.v * (0.14 - slow[k]);
    events.push(...run.step(DT, { x: pace, aim: Math.abs(aim) < 0.02 ? 0 : aim * 12, jump: jump && run.z <= 0 }));
  }
  return { run, events };
}
const share = (runs: SortijaRun[], ok: (r: SortijaRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: SortijaRun[]) => runs.map((r) => `${r.caught}/${r.bumps}/${r.time.toFixed(0)}${r.phase[0]}`).join(' ');

describe('la carrera de sortija', () => {
  it('con pulso de campeón salen casi todas', () => {
    const runs = seeds(60).map((s) => play(s, { error: 1 }).run);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeGreaterThan(0.8);
  });

  it('con pulso de persona se gana casi siempre, y las tres estrellas cuestan', () => {
    const runs = seeds(150).map((s) => play(s, { error: 5, late: 0.12 }).run);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeGreaterThan(0.6);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeLessThan(0.97);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeLessThan(0.35);
  });

  it('sin tocar nada se pierde, y sujetando todo el tiempo no se llega', () => {
    for (const s of seeds(40)) {
      const idle = new SortijaRun(s);
      while (idle.phase === 'ride') idle.step(DT, { x: 0, aim: 0, jump: false });
      expect(idle.phase, `semilla ${s}`).toBe('lost');
      expect(play(s, { pace: -1 }).run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  it('todo se puede: hay lugar para saltar cada cosa y para mover el palillo', () => {
    for (const s of seeds(60)) {
      const { run, events } = play(s, { pace: 0 });
      expect(run.bumps, `semilla ${s}`).toBe(0);
      expect(run.caught, `semilla ${s}: ${table([run])}`).toBeGreaterThanOrEqual(8);
      expect(events.filter((e) => e.type === 'ring' || e.type === 'miss')).toHaveLength(SORTIJA.rings);
      for (const r of run.rings) for (const o of run.obstacles) expect(Math.abs(r.x - o.x), `semilla ${s}`).toBeGreaterThan(90);
    }
  });

  it('taloneando se llega antes, y el tiempo que sobra suma', () => {
    const [slow, fast] = [0, 1].map((pace) => play(4, { pace }).run);
    expect(fast.time).toBeLessThan(slow.time - 5);
  });

  it('un tronco lo frena más que un sorete', () => {
    const after = (kind: 'tronco' | 'sorete') => {
      const run = new SortijaRun(1);
      const o = run.obstacles[0];
      o.kind = kind;
      while (!o.hit) run.step(DT, { x: 0, aim: 0, jump: false });
      return run.v;
    };
    expect(after('tronco')).toBeLessThan(after('sorete'));
  });

  it('nada pasa de los topes del ranking', () => {
    for (const s of seeds(40)) for (const pace of [0, 1]) {
      const { run } = play(s, { pace });
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('sortija', run);
    }
    expect(LENGTH / SORTIJA.speed.cruise).toBeLessThan(SORTIJA.limit);
  });
});
