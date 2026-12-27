import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { RulemanesRun, type RuleEvent } from '../src/rulemanes/RulemanesRun';
import { RULE } from '../src/rulemanes/rulemanesTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Hace peso en las bajadas y suelta en las subidas; si ve un sorete, junta impulso y lo salta. */
function decide(run: RulemanesRun): boolean {
  const poop = run.poops.find((p, i) => p.x > run.x - 4 && !run.stepped.has(i));
  const d = poop ? poop.x - run.x : 999;
  if (run.grounded) return d < 40 + run.vx * 0.45 ? d > 12 + run.vx * 0.2 : run.hills.slope(run.x + run.vx * 0.08) < -0.02;
  if (d < 30 && run.high < 40) return false;
  let { x, y, vy } = run;
  for (let i = 0; i < 180 && y >= run.hills.height(x); i++) {
    vy -= RULE.gravity * RULE.weight * DT;
    y += vy * DT;
    x += run.vx * DT;
  }
  return run.hills.slope(x) < -0.08;
}

/** `late`: lo que tarda en reaccionar; `slips`: distracciones por segundo. */
function play(seed: number, { late = 0, slips = 0 }: { late?: number; slips?: number } = {}, hold?: boolean) {
  const run = new RulemanesRun(seed);
  const rng = new RNG(seed + 3);
  const queue: boolean[] = Array(Math.round(late / DT)).fill(false);
  const events: RuleEvent[] = [];
  let away = 0;
  let act = false;
  while (run.phase === 'race' && run.time < 100) {
    if (rng.chance(slips * DT)) away = rng.range(0.3, 0.8);
    away -= DT;
    if (away <= 0) act = decide(run);
    queue.push(act);
    events.push(...run.step(DT, { hold: hold ?? queue.shift()! }));
  }
  return { run, events };
}
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

describe('la carrera de rulemanes, jugada', () => {
  const good = seeds(40).map((s) => play(s, { late: 0.1, slips: 0.2 }).run);
  const casual = seeds(40).map((s) => play(s, { late: 0.18, slips: 0.5 }).run);

  it('quien juega bien casi siempre llega entre los primeros', () => {
    expect(good.filter((r) => r.stars >= 2).length).toBeGreaterThan(34);
    expect(mean(good.map((r) => r.stars))).toBeGreaterThan(2.4);
  });

  it('distrayéndose se llega igual, pero más atrás', () => {
    const arrived = casual.filter((r) => r.phase === 'won').length;
    expect(arrived).toBeGreaterThan(28);
    expect(mean(casual.map((r) => r.stars))).toBeLessThan(mean(good.map((r) => r.stars)) - 0.5);
  });

  it('ni sin tocar nada ni apretando siempre se llega', () => {
    for (const seed of seeds(40)) for (const hold of [true, false]) {
      const { run, events } = play(seed, {}, hold);
      expect(run.phase).toBe('lost');
      expect(run.stars).toBe(0);
      expect(events[events.length - 1].type).toBe('late');
    }
  });

  it('todos los soretes se pueden saltar', () => {
    const hits = seeds(40).map((s) => play(s).run);
    expect(mean(hits.map((r) => r.poopsHit / r.poops.length))).toBeLessThan(0.12);
  });

  it('nada de lo que se logra se pasa de lo que acepta el servidor', () => {
    for (const run of [...good, ...casual, ...seeds(20).map((s) => play(s).run)]) if (run.phase === 'won') expectInLimits('rulemanes', run);
  });
});

describe('la carrera de rulemanes, por partes', () => {
  it('la barranca es suave y sin saltos', () => {
    for (const seed of seeds(20)) {
      const { hills } = new RulemanesRun(seed);
      for (let x = 0; x < RULE.length + 800; x += 4) {
        expect(Math.abs(hills.height(x + 1) - hills.height(x))).toBeLessThan(1.15);
        expect(Math.abs(hills.slope(x) - (hills.height(x + 0.5) - hills.height(x - 0.5)))).toBeLessThan(0.05);
      }
    }
  });

  it('las monedas y los soretes caen dentro de la carrera', () => {
    for (const seed of seeds(40)) {
      const run = new RulemanesRun(seed);
      expect(run.coinSpots).toHaveLength(RULE.coins);
      expect(run.poops.length).toBeGreaterThan(5);
      for (const { x } of [...run.coinSpots, ...run.poops]) {
        expect(x).toBeGreaterThan(RULE.start + 100);
        expect(x).toBeLessThan(RULE.length);
      }
    }
  });

  it('hacer peso en la bajada acelera más que dejarse ir', () => {
    const go = (hold: boolean) => {
      const run = new RulemanesRun(5);
      while (run.x < run.hills.turns[0].x) run.step(DT, { hold });
      return run.vx;
    };
    expect(go(true)).toBeGreaterThan(go(false) * 1.2);
  });

  it('al soltar salta, y un toquecito no alcanza', () => {
    const release = (held: number) => {
      const run = new RulemanesRun(5);
      for (let t = 0; t < held; t += DT) run.step(DT, { hold: true });
      return run.step(DT, { hold: false }).map((e) => e.type);
    };
    expect(release(0.3)).toContain('hop');
    expect(release(0.05)).not.toContain('hop');
  });

  it('un sorete frena una sola vez, y las ruedas se limpian', () => {
    const { run, events } = play(3, {}, true);
    const hits = events.filter((e) => e.type === 'poop').map((e) => (e as { id: number }).id);
    expect(new Set(hits).size).toBe(hits.length);
    expect(run.poopsHit).toBe(hits.length);
  });

  it('los rivales salen con vos, no van para atrás y llegan a su hora', () => {
    const run = new RulemanesRun(9);
    RULE.rivals.forEach((T, i) => {
      expect(run.rivalX(i, 0) - RULE.start).toBeLessThan(60);
      for (let t = 0; t < T; t += 0.1) expect(run.rivalX(i, t + 0.1)).toBeGreaterThan(run.rivalX(i, t) - 2);
      expect(Math.abs(run.rivalX(i, T) - RULE.length)).toBeLessThan(60);
    });
  });
});
