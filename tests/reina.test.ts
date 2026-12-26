import { describe, expect, it } from 'vitest';
import { ReinaRun, type ReinaEvent, type ReinaInput } from '../src/reina/ReinaRun';
import { REINA } from '../src/reina/reinaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: ReinaInput = { x: 0, y: 0, jump: false };
const { field } = REINA;

/** El robot: esquiva lo que ve venir, junta bombuchas y las tira cuando la Reina le queda arriba. `every`: cada cuánto decide. */
function play(seed: number, { every = 0.1, dodge = true } = {}): { run: ReinaRun; events: ReinaEvent[] } {
  const run = new ReinaRun(seed);
  const events: ReinaEvent[] = [];
  let input = STILL;
  for (let i = 0; run.phase === 'fight' && i < 60 * 400; i++) {
    if (i % Math.round(every / DT) === 0) {
      const { queen: q } = run;
      const lead = q.x + (q.state === 'air' && q.flinch === 0 ? q.vx * REINA.balloon.flight : 0);
      const armed = run.carried.length > 0;
      const aim = armed && run.reachable;
      const near = [...run.balloons].sort((a, b) => Math.hypot(a.x - run.x, a.y - run.y) - Math.hypot(b.x - run.x, b.y - run.y))[0];
      const coin = run.coinDrops[0];
      const goal = aim ? { x: lead, y: run.y } : (coin ?? (run.carried.length < REINA.balloon.carry && near) ?? run) || run;
      let best = Infinity;
      for (let k = -1; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const [ix, iy] = k < 0 ? [0, 0] : [Math.cos(a), Math.sin(a)];
        let cost = 0;
        if (dodge) for (let t = 0.05; t < 1; t += 0.08) {
          const x = Math.min(field.maxX, Math.max(field.minX, run.x + ix * REINA.run.speed * t));
          const y = Math.min(field.maxY, Math.max(field.minY, run.y + iy * REINA.run.speed * REINA.run.depth * t));
          for (const b of run.bombs) if (Math.abs(b.t - t) < 0.08 && Math.hypot((b.x - x) / 24, (b.y - y) / 15) < 1) cost += 300;
          for (const p of run.puddles) if (Math.hypot((p.x - x) / 17, (p.y - y) / 10) < 1) cost += 6;
          if ((q.state === 'away' || q.state === 'swoop') && t > 0.3 && Math.abs(q.y - y) < 17) cost += 60;
          if (run.flock) for (const b of run.flock.birds) {
            const bx = b.x + run.flock.dir * REINA.flock.speed * Math.max(0, t - run.flock.t);
            if (Math.abs(b.y - y) < 12 && (Math.abs(bx - x) < 26 || run.flock.t > t)) cost += Math.abs(bx - x) < 26 ? 200 : 8;
          }
        }
        cost += Math.hypot(run.x + ix * 40 - goal.x, (run.y + iy * 30 - goal.y) * (aim ? 0 : 1));
        if (cost < best) [best, input] = [cost, { x: ix, y: iy, jump: false }];
      }
      input = { ...input, jump: aim && Math.abs(run.x - lead) < 20 && run.throws.length === 0 && q.flinch < 0.3 };
    }
    events.push(...run.step(DT, input));
    input = { ...input, jump: false };
  }
  if (run.phase === 'won') expectInLimits('reina', run);
  return { run, events };
}
const many = (n: number, how = {}) => Array.from({ length: n }, (_, i) => play(100 + i, how));

/** La Reina quieta y lejos, para probar una cosa por vez. */
function calm(): ReinaRun {
  const run = new ReinaRun(5);
  Object.assign(run.queen, { state: 'call', t: 999, x: 240 });
  run.balloons = [];
  return run;
}
const steps = (run: ReinaRun, secs: number, input: ReinaInput = STILL): string[] => {
  const seen: string[] = [];
  for (let i = 0; i < secs / DT; i++) seen.push(...run.step(DT, { ...input, jump: input.jump && i === 0 }).map((e) => e.type));
  return seen;
};
const balloon = { id: 900, look: 0, x: 0, y: 0 };

describe('la Paloma Reina', () => {
  it('jugando bien casi siempre se le gana, pero las tres estrellas cuestan', () => {
    // Con reflejos de persona: decide cada 0,3 s.
    const runs = many(40, { every: 0.3 });
    const won = runs.filter(({ run }) => run.phase === 'won');
    const perfect = runs.filter(({ run }) => run.stars === 3).length;
    expect(won.length).toBeGreaterThanOrEqual(28);
    expect(perfect).toBeGreaterThanOrEqual(8);
    expect(perfect).toBeLessThanOrEqual(34);
    for (const { events } of won) expect(events.filter((e) => e.type === 'hit')).toHaveLength(REINA.hp);
  });

  it('sin esquivar se pierde casi siempre', () => {
    expect(many(20, { dodge: false }).filter(({ run }) => run.phase === 'won').length).toBeLessThanOrEqual(6);
  });

  it('quedándose quieto la pelea se termina sola: nadie queda trabado', () => {
    const run = new ReinaRun(3);
    steps(run, 240);
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });

  it('las tres furias se ven, y sólo enojada llama a la bandada', () => {
    const { events } = many(8).find(({ run }) => run.phase === 'won')!;
    expect(events.filter((e) => e.type === 'hit' && e.angry)).toHaveLength(2);
    const firstCall = events.findIndex((e) => e.type === 'call');
    const firstAnger = events.findIndex((e) => e.type === 'hit' && e.angry);
    if (firstCall >= 0) expect(firstCall).toBeGreaterThan(firstAnger);
  });

  it('la bombucha pega si la Reina está arriba, y si no, se pierde', () => {
    const run = calm();
    run.carried.push({ ...balloon }, { ...balloon, id: 901 });
    run.x = 240;
    expect(steps(run, 0.6, { x: 0, y: 0, jump: true })).toContain('hit');
    expect(run.hp).toBe(REINA.hp - 1);
    run.x = 60;
    expect(steps(run, 0.6, { x: 0, y: 0, jump: true })).toContain('miss');
    expect(run.hp).toBe(REINA.hp - 1);
  });

  it('avisa con tiempo: desde cualquier lugar se sale de la mancha', () => {
    const { bomb, run } = REINA;
    for (const warn of bomb.warn) expect(bomb.rx / run.speed + bomb.ry / (run.speed * run.depth)).toBeLessThan(warn * 0.5);
    // Y de la franja de la pasada, contando sólo el rato en que ya no corrige.
    expect((REINA.swoop.ry * 1.2) / (run.speed * run.depth) + 0.2).toBeLessThan(REINA.swoop.warn * 0.55);
  });

  it('la mancha ensucia una vez, y da un respiro', () => {
    const run = calm();
    for (const [i, t] of [0.1, 0.2, 0.3].entries()) run.bombs.push({ id: 800 + i, x: run.x, y: run.y, t, warn: 1 });
    expect(steps(run, 0.5).filter((t) => t === 'hurt')).toHaveLength(1);
    expect(run.lives).toBe(REINA.lives - 1);
    const x = run.x;
    steps(run, 0.6);
    // El charco frena.
    steps(run, 0.2, { x: 1, y: 0, jump: false });
    expect(run.x - x).toBeLessThan(REINA.run.speed * 0.2);
  });

  it('la bandada siempre deja un hueco, en otra franja', () => {
    for (let seed = 0; seed < 30; seed++) {
      const run = new ReinaRun(seed);
      Object.assign(run, { hp: 6, volley: 0, nextBomb: 0 });
      run.step(DT, STILL);
      expect(run.flock!.birds).toHaveLength(REINA.flock.rows - 1);
      const ys = run.flock!.birds.map((b) => b.y);
      expect(Math.min(...ys.map((y) => Math.abs(y - run.y)))).toBeLessThan(11);
    }
  });
});
