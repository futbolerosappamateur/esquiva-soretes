import { describe, expect, it } from 'vitest';
import { MetegolRun, type MetegolEvent } from '../src/metegol/MetegolRun';
import { JUEGO, MAX_COINS, MESA, PELOTA, VARILLAS } from '../src/metegol/metegolTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const has = (list: MetegolEvent[], type: MetegolEvent['type']) => list.some((e) => e.type === type);
const own = VARILLAS.map((v, i) => ({ ...v, i })).filter((v) => v.side === 'me');

/** Alguien que ve la pelota con `lag` s de atraso, le erra hasta `err` u y patea cuando la tiene, con `press` ganas por segundo. */
function play(seed: number, lag: number, err: number, press: number) {
  const run = new MetegolRun(seed);
  const events: MetegolEvent[] = [];
  let s = seed * 7919 + 13;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const seen: { x: number; y: number }[] = [];
  let [aim, off, next]: number[] = [MESA.mid, 0, 0];
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 600) {
    seen.push({ x: run.ball.x, y: run.ball.y });
    const b = seen[Math.max(0, seen.length - 1 - Math.round(lag / DT))];
    if (run.time >= next) [off, next] = [(rand() * 2 - 1) * err, run.time + 0.25];
    aim += Math.max(-220 * DT, Math.min(220 * DT, b.y + off - aim));
    const near = own.some((v) => Math.abs(v.x - b.x) < JUEGO.pie.x);
    events.push(...run.step(DT, aim, near && rand() < press * DT));
  }
  return { run, events };
}

describe('el metegol del club', () => {
  it('los jugadores entran en la mesa y nunca se salen', () => {
    const run = new MetegolRun(1);
    for (const aim of [0, 400, MESA.mid]) {
      for (let t = 0; t < 1; t += DT) run.step(DT, aim, false);
      VARILLAS.forEach((_, i) => {
        for (const y of run.men(i)) {
          expect(y).toBeGreaterThan(MESA.y0 + JUEGO.cuerpo);
          expect(y).toBeLessThan(MESA.y1 - JUEGO.cuerpo);
        }
      });
    }
  });

  it('cada varilla propia lleva un jugador a la altura elegida; el arquero no sale del arco', () => {
    const run = new MetegolRun(2);
    for (const aim of [MESA.y0 + 24, MESA.mid - 10, MESA.y1 - 24]) {
      for (let t = 0; t < 1; t += DT) run.step(DT, aim, false);
      for (const v of own.slice(1)) expect(Math.min(...run.men(v.i).map((y) => Math.abs(y - aim)))).toBeLessThan(3);
      expect(Math.abs(run.men(0)[0] - MESA.mid)).toBeLessThanOrEqual(MESA.arco);
    }
  });

  it('la patada manda la pelota para adelante, y con la punta del pie sale cruzada', () => {
    const shot = (dy: number) => {
      const run = new MetegolRun(3);
      const v = own[3];
      Object.assign(run.ball, { x: v.x + 6, y: run.men(v.i)[0] + dy, vx: 40, vy: 0 });
      const events = run.step(DT, run.men(v.i)[0], true);
      expect(has(events, 'kick')).toBe(true);
      return run.ball;
    };
    expect(shot(0).vx).toBeGreaterThan(300);
    expect(Math.abs(shot(0).vy)).toBeLessThan(20);
    expect(shot(8).vy).toBeGreaterThan(80);
    expect(shot(-8).vy).toBeLessThan(-80);
  });

  it('no se puede patear sin parar: hay que esperar un poquito', () => {
    const run = new MetegolRun(4);
    let swings = 0;
    for (let t = 0; t < 1; t += DT) swings += run.step(DT, MESA.mid, true).filter((e) => e.type === 'swing').length;
    expect(swings).toBeLessThanOrEqual(Math.ceil(1 / JUEGO.patada.wait));
  });

  it('el cuerpo ataja lo que viene en contra y deja pasar lo que va para el otro arco', () => {
    const at = (vx: number) => {
      const run = new MetegolRun(5);
      const v = own[1];
      const y = run.men(v.i)[0];
      Object.assign(run.ball, { x: v.x - Math.sign(vx) * 14, y, vx, vy: 0 });
      const events: MetegolEvent[] = [];
      for (let t = 0; t < 0.08; t += DT) events.push(...run.step(DT, y, false));
      return { run, events };
    };
    const saved = at(-300);
    expect(has(saved.events, 'block')).toBe(true);
    expect(saved.run.ball.vx).toBeGreaterThan(0);
    expect(at(300).run.ball.vx).toBeGreaterThan(200);
  });

  it('el gol suma, saca el otro, y después del cuarto se termina', () => {
    const run = new MetegolRun(6);
    const score = () => {
      Object.assign(run.ball, { x: MESA.x1 - PELOTA.r - 1, y: MESA.mid, vx: 380, vy: 0 });
      return run.step(DT, MESA.mid, false);
    };
    expect(has(score(), 'goal')).toBe(true);
    expect([run.goals.me, run.phase, run.coins]).toEqual([1, 'rest', 1]);
    for (let t = 0; t < JUEGO.rest + DT; t += DT) run.step(DT, MESA.mid, false);
    expect(run.phase).toBe('play');
    // La pelota va para el que lo recibió, que la saca.
    expect(run.ball.vx).toBeGreaterThan(0);
    run.goals.me = JUEGO.goles - 1;
    expect(has(score(), 'win')).toBe(true);
    expect([run.phase, run.stars]).toEqual(['won', 3]);
  });

  it('el sorete embarra la pelota y la deja lenta; la moneda se junta sólo si la tocaste vos', () => {
    const run = new MetegolRun(7);
    run.soretes = [{ x: 200, y: 100 }];
    Object.assign(run.ball, { x: 199, y: 100, vx: 300, vy: 0 });
    expect(has(run.step(DT, MESA.mid, false), 'splat')).toBe(true);
    expect(run.soretes).toHaveLength(0);
    expect(run.dirty).toBeGreaterThan(2);
    expect(Math.hypot(run.ball.vx, run.ball.vy)).toBeLessThan(100);
    run.loose = [{ x: run.ball.x, y: run.ball.y }];
    run.touched = 'rival';
    run.step(DT, MESA.mid, false);
    expect(run.coins).toBe(0);
    run.touched = 'me';
    expect(has(run.step(DT, MESA.mid, false), 'coin')).toBe(true);
  });

  it('la pelota nunca se queda quieta ni se escapa de la mesa', () => {
    for (const seed of seeds(6)) {
      const run = new MetegolRun(seed);
      while (run.phase !== 'lost' && run.phase !== 'won' && run.time < 120) {
        run.step(DT, MESA.mid, false);
        const { x, y, vx, vy } = run.ball;
        expect(x > MESA.x0 - 8 && x < MESA.x1 + 8 && y >= MESA.y0 && y <= MESA.y1).toBe(true);
        expect(Math.hypot(vx, vy)).toBeGreaterThan(JUEGO.sorete.speed * 0.9);
      }
    }
  });

  it('sin tocar nada, se pierde', () => {
    const lost = seeds(10).filter((seed) => {
      const run = new MetegolRun(seed);
      while (run.phase !== 'lost' && run.phase !== 'won' && run.time < 600) run.step(DT, MESA.mid, false);
      return run.phase === 'lost';
    });
    expect(lost.length).toBeGreaterThanOrEqual(8);
  });

  it('quien juega bien gana casi siempre, y muchas con tres estrellas', () => {
    const all = seeds(16).map((s) => play(s, 0.12, 6, 9).run);
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThanOrEqual(15);
    expect(all.filter((r) => r.stars === 3).length).toBeGreaterThan(8);
    for (const run of all) {
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expectInLimits('metegol', run);
      expect(run.time).toBeLessThan(200);
    }
  });

  it('quien recién empieza gana más de la mitad, pero le cuesta la tercera estrella', () => {
    const all = seeds(16).map((s) => play(s, 0.28, 15, 4).run);
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThan(8);
    expect(all.filter((r) => r.stars === 3).length).toBeLessThan(9);
  });
});
