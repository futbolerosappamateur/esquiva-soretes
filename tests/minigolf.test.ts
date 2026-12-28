import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { dogAt, gateShut, glide, MinigolfRun, type MinigolfInput } from '../src/minigolf/MinigolfRun';
import { GOLF, HOLES, MAX_COINS, MIN_TIME, type Hole } from '../src/minigolf/minigolfTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const REST: MinigolfInput = { x: 0, press: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Lo que falta caminar hasta el hoyo desde cada baldosa, esquivando canteros y agua. */
const S = 8;
const maps = new Map<string, Map<string, number>>();
function away(h: Hole, x: number, y: number): number {
  const id = `${h.name}${h.cup.y}`;
  let far = maps.get(id);
  if (!far) {
    far = new Map();
    const { x0, x1, y0, y1 } = GOLF.court;
    const free = (i: number, j: number) => { const [px, py] = [i * S, j * S]; return px > x0 && px < x1 && py > y0 && py < y1 && ![...(h.walls ?? []), ...(h.water ?? [])].some((b) => px > b[0] - 5 && px < b[2] + 5 && py > b[1] - 5 && py < b[3] + 5); };
    const todo: [number, number, number][] = [[Math.round(h.cup.x / S), Math.round(h.cup.y / S), 0]];
    far.set(`${todo[0][0]},${todo[0][1]}`, 0);
    for (let k = 0; k < todo.length; k++) {
      const [i, j, d] = todo[k];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${i + a},${j + b}`;
        if (far.has(key) || !free(i + a, j + b)) continue;
        far.set(key, d + S);
        todo.push([i + a, j + b, d + S]);
      }
    }
  }
  maps.set(id, far);
  const [i, j] = [Math.round(x / S), Math.round(y / S)];
  let best = 999;
  for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) best = Math.min(best, far.get(`${i + a},${j + b}`) ?? 999);
  return best < 40 ? Math.hypot(h.cup.x - x, h.cup.y - y) : best;
}

/** `look`: cuántos tiros imagina; `angle` y `power`: cuánto le erra al apuntar y a la barra. */
function play(seed: number, { look = 300, angle = 0, power = 0 } = {}) {
  const run = new MinigolfRun(seed);
  const rng = new RNG(seed + 91);
  const noise = () => rng.next() + rng.next() + rng.next() - 1.5;
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 900) {
    if (run.phase !== 'aim') {
      run.step(DT, REST);
      continue;
    }
    const straight = run.angle;
    let best = { cost: Infinity, a: straight, p: 0.5 };
    for (let i = 0; i < look; i++) {
      const a = i % 3 ? straight + (rng.next() - 0.5) * Math.PI * 1.6 : straight + (rng.next() - 0.5) * 0.3;
      const p = rng.next();
      const end = run.peek(a, p, 1 / 60, p * GOLF.power.secs);
      const cost = end.end === 'sunk' ? -50 + p * 20 : end.end === 'stop' ? away(run.now, end.x, end.y) : 700;
      if (cost < best.cost) best = { cost, a, p };
    }
    // Apunta y le pega: los dos toques, como en la pantalla.
    run.step(DT, { x: 0, press: true });
    run.angle = best.a + noise() * angle;
    const p = Math.min(1, Math.max(0, best.p + noise() * power));
    const charging = () => (run.phase as string) === 'power';
    while (charging()) run.step(DT, { x: 0, press: Math.abs(run.power - p) < 0.012 });
  }
  return run;
}
const share = (runs: MinigolfRun[], ok: (r: MinigolfRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: MinigolfRun[]) => runs.slice(0, 40).map((r) => `${r.phase[0]}${r.stars}*/${r.card.join('')}/${r.faults}f/${Math.round(r.time)}s`).join(' ');
const HUMAN = { look: 26, angle: 0.07, power: 0.09 };

describe('el minigolf del parque', () => {
  it('con buen pulso se ganan todas las estrellas; a pulso de persona, cuesta', () => {
    const good = seeds(6).map((s) => play(s));
    const human = seeds(40).map((s) => play(s, HUMAN));
    expect(share(good, (r) => r.stars === 3), table(good)).toBeGreaterThan(0.8);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.97);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.08);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.55);
    for (const r of [...good, ...human]) {
      expect(r.coins).toBeLessThanOrEqual(MAX_COINS);
      if (r.phase === 'won') expectInLimits('minigolf', r);
    }
  }, 60_000);

  it('apretar sin mirar no gana', () => {
    for (const s of seeds(12)) {
      const run = new MinigolfRun(s);
      for (let i = 0; run.phase !== 'won' && run.phase !== 'lost' && run.time < 900; i++) run.step(DT, { x: 0, press: i % 40 === 0 });
      expect(run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  it('en cada hoyo entran la salida, el hoyo y la moneda, y nada queda encimado', () => {
    expect(HOLES).toHaveLength(9);
    for (const h of HOLES) {
      const solid = [...(h.walls ?? []), ...(h.water ?? []), ...(h.gate ? [h.gate.box] : [])];
      for (const p of [h.tee, h.cup, ...h.soretes]) for (const [x0, y0, x1, y1] of solid) expect(p.x > x0 - 8 && p.x < x1 + 8 && p.y > y0 - 8 && p.y < y1 + 8, `${h.name} ${p.x},${p.y}`).toBe(false);
      for (const s of h.soretes) for (const p of [h.tee, h.cup, h.coin]) expect(Math.hypot(s.x - p.x, s.y - p.y), h.name).toBeGreaterThan(22);
      expect(away(h, h.tee.x, h.tee.y), h.name).toBeLessThan(900);
    }
  });

  it('el sorete y el agua devuelven la pelota adonde estaba, y el golpe cuenta', () => {
    const run = new MinigolfRun(4);
    const [s] = run.now.soretes;
    run.ball = { x: s.x - 40, y: s.y, vx: 0, vy: 0 };
    run.step(DT, { x: 0, press: true });
    run.angle = 0;
    while (run.phase === 'power') run.step(DT, { x: 0, press: run.power > 0.3 });
    const seen: string[] = [];
    while (run.phase !== 'aim') for (const e of run.step(DT, REST)) if (e.type === 'bump') seen.push(e.what);
    expect(seen).toContain('sorete');
    expect(run.ball).toMatchObject({ x: s.x - 40, y: s.y });
    expect(run.strokes).toBe(1);
    expect(run.faults).toBe(0);
  });

  it('cada golpe que pasa del par cuesta una vida', () => {
    const run = new MinigolfRun(4);
    run.ball = { x: 200, y: 137, vx: 0, vy: 0 };
    for (let i = 1; i <= 3; i++) {
      run.step(DT, { x: 0, press: true });
      run.angle = Math.PI / 2;
      while (run.phase === 'power') run.step(DT, { x: 0, press: run.power > 0.02 });
      while (run.phase !== 'aim') run.step(DT, REST);
      expect(run.faults).toBe(Math.max(0, i - run.now.par + 1));
    }
  });

  it('la arena frena, la que pasa muy rápido no entra, y el molino y el perro se mueven', () => {
    const sand = HOLES[2];
    const roll = (h: Hole, x: number, y: number) => { const b = { x, y, vx: 150, vy: 0 }; while (b.vx !== 0 || b.vy !== 0) if (glide(b, h, 0, DT)?.what === 'sunk') return 'sunk'; return b.x - x; };
    expect(roll(sand, 192, 137)).toBeLessThan((roll({ ...sand, sand: [] }, 192, 137) as number) / 3);
    const fast = { x: HOLES[0].cup.x - 2, y: HOLES[0].cup.y, vx: 260, vy: 0 };
    expect(glide(fast, HOLES[0], 0, DT)?.what).not.toBe('sunk');
    expect(gateShut(HOLES[3], 0.5)).toBe(true);
    expect(gateShut(HOLES[3], 2)).toBe(false);
    expect(dogAt(HOLES[6], 0)!.y).not.toBe(dogAt(HOLES[6], 1)!.y);
  });

  it('nadie termina antes del tiempo mínimo', () => {
    expect(MIN_TIME).toBeGreaterThan(15);
  });
});
