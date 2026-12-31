import { describe, expect, it } from 'vitest';
import { ArreoRun, type ArreoEvent } from '../src/arreo/ArreoRun';
import { JUEGO, MANGA, MAX_COINS, POTRERO, TOTAL, TRANQUERA, VACAS } from '../src/arreo/arreoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const has = (list: ArreoEvent[], type: ArreoEvent['type']) => list.some((e) => e.type === type);

/**
 * Alguien que da la vuelta y empuja a la que está más lejos de la tranquera. `lag`: cada cuánto piensa;
 * `err`: lo que le erra al lugar; `mira`: de qué distancia esquiva los soretes; `ladra`: ganas de ladrar por segundo.
 */
function play(seed: number, lag: number, err: number, mira: number, ladra: number) {
  const run = new ArreoRun(seed);
  let s = seed * 7919 + 13;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let next = 0;
  let to = { x: run.perra.x, y: run.perra.y };
  let lado = 1;
  while (run.phase !== 'won' && run.phase !== 'lost') {
    const d = run.perra;
    if (run.time >= next) {
      next = run.time + lag;
      const free = run.vacas.filter((v) => !v.dentro);
      const far = (v: { x: number; y: number }) => Math.hypot(TRANQUERA.x - v.x, TRANQUERA.mid - v.y);
      const v = free.sort((a, b) => far(b) - far(a))[0];
      if (v) {
        const l = far(v) || 1;
        const back = VACAS[v.tipo].miedo * 0.6;
        const [ux, uy] = [(v.x - TRANQUERA.x) / l, (v.y - TRANQUERA.mid) / l];
        to = { x: v.x + ux * back + (rand() * 2 - 1) * err, y: v.y + uy * back + (rand() * 2 - 1) * err };
        // Si está del lado de la tranquera, primero la rodea.
        const side = (d.x - v.x) * ux + (d.y - v.y) * uy;
        if (side < 0) {
          const around = d.y > v.y ? 1 : -1;
          to = { x: v.x + ux * 20, y: v.y + around * VACAS[v.tipo].miedo * 1.05 };
          // Si por ese lado no hay lugar, va por el otro.
          if (to.y < POTRERO.y0 - 10 || to.y > POTRERO.y1 + 10) to.y = v.y - around * VACAS[v.tipo].miedo * 1.05;
        }
        to = { x: Math.max(POTRERO.x0, to.x), y: Math.max(POTRERO.y0, Math.min(POTRERO.y1, to.y)) };
      }
    }
    let [mx, my] = [to.x - d.x, to.y - d.y];
    const l = Math.hypot(mx, my);
    [mx, my] = l > 5 ? [mx / l, my / l] : [0, 0];
    // Rodea los soretes que ve: de los rumbos libres, el que menos lo desvía (y, si puede, sin cambiar de lado).
    const clear = (x: number, y: number) =>
      run.soretes.every((p) => {
        const [px, py] = [p.x - d.x, p.y - d.y];
        const ahead = px * x + py * y;
        return Math.hypot(px, py) > mira || ahead < 0 || Math.abs(px * y - py * x) > 12;
      });
    if (l > 5 && !clear(mx, my)) {
      const base = Math.atan2(my, mx);
      const turn = [1, 2, 3, 4, 5, 6].flatMap((k) => [k * lado * 0.35, -k * lado * 0.35]).find((g) => clear(Math.cos(base + g), Math.sin(base + g)));
      if (turn !== undefined) {
        lado = Math.sign(turn);
        [mx, my] = [Math.cos(base + turn), Math.sin(base + turn)];
      }
    }
    run.step(DT, mx, my, rand() < ladra * DT && l < 40);
  }
  return run;
}

describe('el arreo de la facultad', () => {
  it('la vaca escapa para el lado contrario, y de lejos ni se entera', () => {
    const at = (dx: number) => {
      const run = new ArreoRun(1);
      run.vacas.splice(1);
      const v = run.vacas[0];
      Object.assign(v, { x: 200, y: 172, vx: 0, vy: 0 });
      Object.assign(run.perra, { x: 200 + dx, y: 172 });
      for (let t = 0; t < 0.5; t += DT) run.step(DT, 0, 0, false);
      return v;
    };
    expect(at(-30).x).toBeGreaterThan(212);
    expect(at(30).x).toBeLessThan(188);
    expect(at(-120).susto).toBe(false);
  });

  it('el ladrido llega más lejos, y hay que esperar para el otro', () => {
    const run = new ArreoRun(2);
    run.vacas.splice(1);
    Object.assign(run.vacas[0], { x: 200, y: 172, vx: 0, vy: 0 });
    Object.assign(run.perra, { x: 110, y: 172 });
    let barks = 0;
    for (let t = 0; t < 1.4; t += DT) barks += run.step(DT, 0, 0, true).filter((e) => e.type === 'bark').length;
    expect(barks).toBe(1);
    expect(run.vacas[0].x).toBeGreaterThan(225);
  });

  it('la manga las lleva a la tranquera, vengan por donde vengan', () => {
    for (const y of [POTRERO.y0 + 8, TRANQUERA.mid, POTRERO.y1 - 8]) {
      const run = new ArreoRun(3);
      run.vacas.splice(1);
      const v = run.vacas[0];
      Object.assign(v, { x: MANGA - 10, y, vx: 40, vy: 0 });
      const events: ArreoEvent[] = [];
      for (let t = 0; t < 4 && !v.dentro; t += DT) {
        Object.assign(run.perra, { x: v.x - 24, y: v.y });
        events.push(...run.step(DT, 0, 0, false));
      }
      expect(has(events, 'in')).toBe(true);
    }
  });

  it('la perra que pisa un sorete patina, y después tiene un ratito de gracia', () => {
    const run = new ArreoRun(4);
    const put = () => (run.soretes = [{ x: run.perra.x, y: run.perra.y }]);
    put();
    expect(has(run.step(DT, 1, 0, false), 'slip')).toBe(true);
    expect([run.pisados, run.soretes.length]).toEqual([1, 0]);
    const x = run.perra.x;
    for (let t = 0; t < 0.4; t += DT) run.step(DT, -1, 0, false);
    expect(run.perra.x).toBeGreaterThan(x - 2);
    put();
    run.step(DT, 0, 0, false);
    expect(run.pisados).toBe(1);
  });

  it('nadie se sale del potrero y nunca hay demasiados soretes', () => {
    for (const seed of seeds(6)) {
      const run = new ArreoRun(seed);
      for (let t = 0; t < 40; t += DT) {
        run.step(DT, Math.sin(t * 1.7), Math.cos(t * 2.3), true);
        for (const v of run.vacas) expect(v.dentro !== null || (v.x >= POTRERO.x0 && v.x <= TRANQUERA.x + 4 && v.y >= POTRERO.y0 && v.y <= POTRERO.y1)).toBe(true);
        expect(run.soretes.length).toBeLessThanOrEqual(JUEGO.sorete.tope);
      }
    }
  });

  it('sin hacer nada, se pierde', () => {
    for (const seed of seeds(8)) {
      const run = new ArreoRun(seed);
      while (run.phase !== 'won' && run.phase !== 'lost') run.step(DT, 0, 0, false);
      expect(run.phase).toBe('lost');
    }
  });

  it('quien juega bien gana casi siempre, y muchas con tres estrellas', () => {
    const all = seeds(16).map((s) => play(s, 0.12, 4, 24, 0.6));
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThanOrEqual(15);
    expect(all.filter((r) => r.stars === 3).length).toBeGreaterThan(8);
    for (const run of all.filter((r) => r.phase === 'won')) {
      expect([run.guardadas, run.coins]).toEqual([TOTAL, MAX_COINS]);
      expectInLimits('arreo', run);
    }
  });

  it('quien recién empieza gana más de la mitad, pero le cuesta la tercera estrella', () => {
    const all = seeds(16).map((s) => play(s, 0.4, 16, 11, 0.3));
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThan(8);
    expect(all.filter((r) => r.stars === 3).length).toBeLessThan(10);
  });
});
