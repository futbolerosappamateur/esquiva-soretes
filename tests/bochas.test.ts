import { describe, expect, it } from 'vitest';
import { BochasRun, type Ball, type BochasEvent } from '../src/bochas/BochasRun';
import { BOCHAS, MAX_HANDS, lengthOf, powerFor, speedFor } from '../src/bochas/bochasTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const { court, from } = BOCHAS;

/** Un azar parejo para los errores del robot. */
const dice = (seed: number): (() => number) => {
  let n = seed;
  return () => ((Math.sin((n += 1.37) * 12.9898) * 43758.5453) % 1);
};

/** El robot: apunta derecho al bochín. `hand`: cuánto le erra al ángulo (radianes); `late`: a la barra (s). */
function play(seed: number, { hand = 0, late = 0 } = {}): { run: BochasRun; events: BochasEvent[] } {
  const run = new BochasRun(seed);
  const events: BochasEvent[] = [];
  const err = dice(seed);
  let [offA, offT] = [err() * hand, err() * late];
  let armed = -1;
  for (let i = 0; run.phase !== 'won' && run.phase !== 'lost' && i < 120 * 900; i++) {
    let [y, press] = [0, false];
    if (run.turn === 'yo' && run.phase === 'aim') {
      const want = Math.atan2(run.jack.y - from.y, run.jack.x - from.x) + offA;
      const gap = Math.max(-BOCHAS.aim.max, Math.min(BOCHAS.aim.max, want)) - run.angle;
      const d = run.dog;
      const inWay = d && run.clock > 2 && Math.abs((d.y - from.y) * Math.cos(want) - (d.x - from.x) * Math.sin(want)) < 26;
      if (Math.abs(gap) < 0.004) press = !inWay;
      else y = Math.sign(gap);
      armed = -1;
    } else if (run.turn === 'yo' && run.phase === 'power') {
      armed = armed < 0 ? 0 : armed + DT;
      press = armed >= (run.needed - 0.01) * BOCHAS.power.secs + offT;
    }
    const seen = run.step(DT, { y, press });
    if (seen.some((e) => e.type === 'turn')) [offA, offT] = [err() * hand, err() * late];
    events.push(...seen);
  }
  if (run.phase === 'won') expectInLimits('bochas', run);
  return { run, events };
}
const many = (n: number, how = {}) => Array.from({ length: n }, (_, i) => play(900 + i, how));
const share = (runs: { run: BochasRun }[], ok: (r: BochasRun) => boolean): number => runs.filter(({ run }) => ok(run)).length / runs.length;
const table = (runs: { run: BochasRun }[]) => runs.map(({ run: r }) => `${r.points.yo}-${r.points.el}/${Math.round(r.time)}`).join(' ');

describe('las bochas', () => {
  it('con buen pulso se gana casi siempre', () => {
    const runs = many(80);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeGreaterThanOrEqual(0.9);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeGreaterThanOrEqual(0.4);
  });

  it('con pulso de persona es un partido: se gana más de lo que se pierde, y las tres estrellas cuestan', () => {
    const runs = many(160, { hand: 0.04, late: 0.09 });
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeGreaterThanOrEqual(0.6);
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeLessThanOrEqual(0.92);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeLessThanOrEqual(0.5);
  });

  it('en cada mano alguien suma, y el partido siempre termina', () => {
    for (const { run, events } of many(40, { hand: 0.2, late: 0.5 })) {
      const counts = events.filter((e) => e.type === 'count');
      expect(counts.length).toBeLessThanOrEqual(MAX_HANDS);
      expect(events.filter((e) => e.type === 'throw')).toHaveLength(counts.length * BOCHAS.each * 2);
      expect(['won', 'lost']).toContain(run.phase);
      for (const b of run.balls) {
        expect(b.x).toBeGreaterThanOrEqual(court.x0);
        expect(b.x).toBeLessThanOrEqual(court.x1);
        expect(b.y).toBeGreaterThanOrEqual(court.y0);
        expect(b.y).toBeLessThanOrEqual(court.y1);
      }
    }
  });

  it('sin tocar nada tira sola cuando se acaba el tiempo, y el partido se pierde', () => {
    const run = new BochasRun(5);
    let thrown = 0;
    for (let i = 0; run.phase !== 'won' && run.phase !== 'lost' && i < 120 * 1500; i++) thrown += run.step(DT, { y: 0, press: false }).filter((e) => e.type === 'throw').length;
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
    expect(thrown).toBeGreaterThan(6);
  });

  /** Una cancha vacía, con el bochín donde se diga y sin que juegue nadie. */
  const empty = (x = 340, y = 160): BochasRun => {
    const run = new BochasRun(1);
    run.soretes.length = run.coinSpots.length = 0;
    run.dog = null;
    Object.assign(run.jack, { x, y });
    return run;
  };
  const put = (run: BochasRun, kind: Ball['kind'], x: number, y: number, vx = 0, vy = 0): Ball => {
    const b: Ball = { id: 900 + run.balls.length, kind, x, y, vx, vy, r: BOCHAS.ball.r, mass: 1, muddy: false };
    run.balls.push(b);
    return b;
  };
  const roll = (run: BochasRun, secs: number): string[] => {
    Object.assign(run, { phase: 'roll', left: { yo: 1, el: 1 } });
    const seen: string[] = [];
    for (let i = 0; i < secs / DT && run.phase === 'roll'; i++) seen.push(...run.step(DT, { y: 0, press: false }).map((e) => e.type));
    return seen;
  };

  it('la barra dice hasta dónde llega la bocha', () => {
    for (const power of [0, 0.4, 0.7]) {
      const run = empty(420, 200);
      const b = put(run, 'yo', from.x, from.y, speedFor(lengthOf(power)));
      roll(run, 6);
      expect(b.x - from.x).toBeCloseTo(lengthOf(power), -1);
      expect(powerFor(lengthOf(power))).toBeCloseTo(power, 5);
    }
  });

  it('un bochazo saca a la otra y se queda en su lugar', () => {
    const run = empty(420, 200);
    const his = put(run, 'el', 250, 160);
    const mine = put(run, 'yo', 150, 160, 220);
    expect(roll(run, 6)).toContain('clack');
    expect(his.x).toBeGreaterThan(300);
    expect(mine.x).toBeLessThan(260);
  });

  it('un sorete la frena y la embarra', () => {
    const run = empty(420, 200);
    run.soretes.push({ x: 200, y: 160, look: 0, done: false });
    const b = put(run, 'yo', 100, 160, speedFor(300));
    expect(roll(run, 6)).toContain('sorete');
    expect(b.muddy).toBe(true);
    expect(b.x).toBeLessThan(240);
  });

  it('la perra la desvía, y las monedas las junta sólo quien juega', () => {
    const run = empty(420, 200);
    // A la derecha del todo de su vuelta, cruza el medio de la cancha.
    run.dog = { x: 0, y: 0, dir: 1, at: Math.PI * 1.94, busy: 0 };
    const b = put(run, 'yo', 180, 160, speedFor(230));
    expect(roll(run, 6)).toContain('dog');
    expect(Math.abs(b.y - 160)).toBeGreaterThan(12);
    for (const side of ['yo', 'el'] as const) {
      const r = empty(420, 200);
      r.coinSpots.push({ x: 200, y: 160, taken: false });
      put(r, side, 100, 160, speedFor(200));
      expect(roll(r, 6).includes('coin')).toBe(side === 'yo');
    }
  });

  it('suma cada una que esté más cerca que la mejor del otro', () => {
    const run = empty(340, 160);
    put(run, 'yo', 325, 160);
    put(run, 'yo', 340, 180);
    put(run, 'el', 300, 160);
    put(run, 'yo', 200, 160);
    expect(run.leading).toMatchObject({ side: 'yo' });
    expect(run.leading!.balls).toHaveLength(2);
  });
});
