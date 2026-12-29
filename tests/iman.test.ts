import { describe, expect, it } from 'vitest';
import { ImanRun, type ImanEvent } from '../src/iman/ImanRun';
import { IMAN, MAX_COINS, THROWS, TREASURES } from '../src/iman/imanTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const STILL = { x: 0, to: null, act: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Alguien que mira cada `every` s hasta `look` de distancia, elige por dónde ir y le erra por `err`. */
function play(seed: number, { every = 0.18, look = 130, err = 0, still = false } = {}) {
  const run = new ImanRun(seed);
  const events: ImanEvent[] = [];
  let to = 240;
  let wait = 0;
  while (run.phase !== 'won' && run.phase !== 'lost') {
    let act = false;
    wait -= DT;
    if (wait <= 0 && !still) {
      wait = every;
      const up = run.phase === 'up';
      const dir = up ? -1 : 1;
      let best = -Infinity;
      for (let x = 40; x <= 440; x += 10) {
        let v = -Math.abs(x - run.x) * 0.02;
        const far = Math.abs(x - run.x) / 190;
        for (const s of run.swimmers) {
          const dy = (s.y - run.y) * dir;
          if (s.gone || (up && s.kind === 'pez') || dy < -14 || dy > look) continue;
          const at = s.x + (s.vx * Math.max(0, dy)) / 120;
          v -= Math.max(0, 30 - Math.abs(at - x)) * (1 - dy / (look + 40)) * 2;
          if (dy < far * 120 + 14 && at > Math.min(x, run.x) - 16 && at < Math.max(x, run.x) + 16) v -= 20;
        }
        for (const j of run.junk) {
          const dy = run.y - j.y;
          if (up && j.state === 'river' && dy > -5 && dy < 200 && Math.abs(j.x - x) < j.r + 6 && far < (dy + 15) / 115) v += j.kg * 4 * (1 - dy / 320);
          if (!up && j.big && run.y > run.shape.depth - 260) v -= Math.abs(j.x - x) * 0.08;
        }
        if (v > best) [best, to] = [v, x];
      }
      to += Math.sin(run.time * 91.7 + seed) * err;
      act = up && run.junk.some((j) => j.state === 'river' && Math.hypot(j.x - run.x, j.y - run.y) < 70);
    }
    events.push(...run.step(DT, { x: 0, to: still ? null : to, act }));
  }
  return { run, events };
}

describe('la pesca con imán', () => {
  it('en cada tirada hay chatarra adentro del río y un tesoro en el fondo', () => {
    for (const seed of seeds(20)) {
      const run = new ImanRun(seed);
      const { depth, junk } = run.shape;
      expect(run.junk).toHaveLength(junk + 1);
      expect(run.junk.filter((j) => j.big).map((j) => j.kind)).toEqual([TREASURES[0].id]);
      for (const j of run.junk) {
        expect(j.x).toBeGreaterThan(IMAN.minX);
        expect(j.x).toBeLessThan(IMAN.maxX);
        expect(j.y).toBeGreaterThan(60);
        expect(j.y).toBeLessThan(depth);
      }
      for (const s of run.swimmers) expect(s.y).toBeGreaterThanOrEqual(IMAN.clear);
    }
  });

  it('bajando no se pega nada; al tercer golpe, para arriba', () => {
    const run = new ImanRun(4);
    let knocks = 0;
    while (run.phase === 'down') {
      const next = run.swimmers.find((s) => s.y > run.y + 4);
      const out = run.step(DT, { x: 0, to: next?.x ?? null, act: true });
      knocks += out.filter((e) => e.type === 'knock').length;
      expect(run.held).toHaveLength(0);
    }
    expect(knocks).toBe(IMAN.knocks);
    expect(run.y).toBeLessThan(run.shape.depth);
  });

  it('subiendo, un sorete hace soltar lo último que se pegó, y los peces no molestan', () => {
    const run = new ImanRun(7);
    run.phase = 'up';
    run.y = 600;
    const [a, b] = run.junk;
    Object.assign(a, { x: run.x, y: 598 });
    Object.assign(b, { x: run.x + 6, y: 597 });
    run.junk.slice(2).forEach((j) => (j.state = 'gone'));
    run.swimmers = [
      { id: 0, kind: 'pez', look: 0, x: run.x, y: 580, vx: 0, gone: false },
      { id: 1, kind: 'sorete', look: 0, x: run.x, y: 540, vx: 0, gone: false },
    ];
    const events: ImanEvent[] = [];
    while (run.y > 565) events.push(...run.step(DT, STILL));
    expect(run.held).toHaveLength(2);
    expect(events.every((e) => e.type === 'stick' || e.type === 'coin')).toBe(true);
    while (run.y > 500) events.push(...run.step(DT, STILL));
    expect(events.filter((e) => e.type === 'splat')).toHaveLength(1);
    expect(run.held).toHaveLength(1);
  });

  it('el imantazo atrae lo que está cerca, y después se tiene que cargar', () => {
    const run = new ImanRun(9);
    run.phase = 'up';
    run.y = 500;
    run.swimmers = [];
    run.junk.slice(1).forEach((j) => (j.state = 'gone'));
    Object.assign(run.junk[0], { x: run.x + 55, y: 480 });
    expect(run.step(DT, { ...STILL, act: true }).some((e) => e.type === 'pulse' && e.got === 1)).toBe(true);
    let again = 0;
    for (let t = 0; t < 1; t += DT) again += run.step(DT, { ...STILL, act: true }).filter((e) => e.type === 'pulse').length;
    expect(run.held).toHaveLength(1);
    expect(again).toBe(0);
  });

  it('no aguanta más cosas de las que puede', () => {
    const run = new ImanRun(3);
    run.phase = 'up';
    run.y = 700;
    run.swimmers = [];
    run.junk.forEach((j, i) => Object.assign(j, { x: run.x, y: 690 - i * 4 }));
    const events: ImanEvent[] = [];
    while (run.y > 400) events.push(...run.step(DT, STILL));
    expect(run.held).toHaveLength(IMAN.holds);
    expect(events.filter((e) => e.type === 'full')).toHaveLength(run.junk.length - IMAN.holds);
  });

  it('sin hacer nada se pierde; quien juega bien junta tres estrellas, y quien se distrae, casi siempre gana', () => {
    for (const s of seeds(40)) expect(play(s, { still: true }).run.phase, `semilla ${s}`).toBe('lost');
    const sharp = seeds(20).map((s) => play(s).run);
    expect(sharp.every((r) => r.phase === 'won')).toBe(true);
    expect(sharp.filter((r) => r.stars === 3).length).toBeGreaterThan(12);
    const people = seeds(40).map((s) => play(s, { every: 0.8, look: 80, err: 30 }).run);
    expect(people.filter((r) => r.phase === 'won').length).toBeGreaterThan(33);
    expect(people.filter((r) => r.stars === 3).length).toBeLessThan(20);
  });

  it('son tres tiradas y entra en los topes del servidor', () => {
    for (const seed of seeds(20)) {
      const { run, events } = play(seed);
      expect(events.filter((e) => e.type === 'out')).toHaveLength(THROWS.length);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expectInLimits('iman', run);
    }
  });
});
