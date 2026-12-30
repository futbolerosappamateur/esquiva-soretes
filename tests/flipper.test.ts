import { describe, expect, it } from 'vitest';
import { FlipperRun, type FlipperEvent } from '../src/flipper/FlipperRun';
import { BOCA, FLIPPER, JUEGO, LETRAS, MAX_COINS, MESA, R, TRENES } from '../src/flipper/flipperTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const STILL = { left: false, right: false, fire: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** La bolita en juego, en ese lugar y con esa velocidad, sin nada en el camino. */
function put(run: FlipperRun, x: number, y: number, vx: number, vy: number): void {
  Object.assign(run, { phase: 'play', inLane: false, soretes: [], money: [], ball: { x, y, vx, vy } });
}
function go(run: FlipperRun, time: number, input = STILL): FlipperEvent[] {
  const out: FlipperEvent[] = [];
  for (let t = 0; t < time; t += DT) out.push(...run.step(DT, input));
  return out;
}
const has = (list: FlipperEvent[], type: FlipperEvent['type']) => list.some((e) => e.type === type);

/** Alguien que le pega cuando la bolita llega: tarda hasta `lag` s y a veces (`miss`) no llega. */
function play(seed: number, lag: number, miss: number) {
  const run = new FlipperRun(seed);
  const events: FlipperEvent[] = [];
  let s = seed * 7919 + 13;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const [hold, plan, seen] = [[0, 0], [0, 0], [false, false]];
  let away = 0;
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 500) {
    const { ball: b } = run;
    for (const i of [0, 1]) {
      const along = i ? FLIPPER.pivots[1][0] - b.x : b.x - FLIPPER.pivots[0][0];
      const near = !run.inLane && b.vy > -20 && b.y > 214 - Math.max(0, b.vy) * 0.04 && b.y < 262 && along > 8 && along < 52;
      if (near && !seen[i] && rand() > miss) plan[i] = 0.001 + lag * rand();
      seen[i] = near;
      if (plan[i] > 0 && (plan[i] -= DT) <= 0) hold[i] = 0.22;
      hold[i] -= DT;
    }
    events.push(...run.step(DT, { left: hold[0] > 0, right: hold[1] > 0, fire: true }));
    if (b.x < MESA.left || b.x > MESA.right || b.y < MESA.top) away += 1;
  }
  return { run, events, away };
}

describe('el flipper de la estación', () => {
  it('la bolita espera en el resorte, sale con un toque y la puertita no la deja volver', () => {
    const run = new FlipperRun(1);
    go(run, 1);
    expect(run.phase).toBe('ready');
    expect(has(run.step(DT, { ...STILL, fire: true }), 'launch')).toBe(true);
    go(run, 1.5);
    expect(run.inLane).toBe(false);
    put(run, 340, 50, 160, 60);
    for (let t = 0; t < 3 && run.phase === 'play'; t += DT) {
      run.step(DT, STILL);
      expect(run.ball.x < MESA.lane || run.ball.y < 84).toBe(true);
    }
  });

  it('nadie la tira: a los cinco segundos sale sola', () => {
    expect(has(go(new FlipperRun(2), JUEGO.resorte.wait + 0.1), 'launch')).toBe(true);
  });

  it('el flipper le pega para arriba, y quieto y levantado la sostiene', () => {
    const run = new FlipperRun(3);
    put(run, 206, 224, 0, 20);
    go(run, 0.12, { ...STILL, left: true });
    expect(run.ball.vy).toBeLessThan(-150);
    const held = new FlipperRun(3);
    go(held, 0.2, { ...STILL, left: true });
    put(held, 196, 205, 0, 0);
    go(held, 1.5, { ...STILL, left: true });
    expect(held.phase).toBe('play');
    expect(held.ball.y).toBeLessThan(230);
  });

  it('una letra se prende con un golpe, y con las cuatro se levanta la barrera', () => {
    const run = new FlipperRun(4);
    expect(run.letters.filter(Boolean)).toHaveLength(TRENES[0].lit.length);
    expect(run.open).toBe(false);
    put(run, 130, LETRAS[0].y, -200, 0);
    expect(go(run, 0.3).filter((e) => e.type === 'letter')).toEqual([{ type: 'letter', n: 0 }]);
    put(run, 334, LETRAS[3].y, 200, 0);
    expect(has(go(run, 0.3), 'open')).toBe(true);
    expect(run.open).toBe(true);
  });

  it('con la barrera baja rebota; con la barrera alta sale el tren y vienen otras letras', () => {
    const run = new FlipperRun(5);
    put(run, MESA.mid, 110, 0, -300);
    expect(has(go(run, 0.4), 'train')).toBe(false);
    run.letters = [true, true, true, true];
    put(run, MESA.mid, 110, 0, -300);
    expect(has(go(run, 0.4), 'train')).toBe(true);
    expect(run.phase).toBe('rest');
    expect(has(go(run, JUEGO.rest), 'next')).toBe(true);
    expect([run.trainN, run.phase, run.open]).toEqual([1, 'ready', false]);
    expect(run.soretes).toHaveLength(TRENES[1].soretes);
  });

  it('el sorete la frena y se va', () => {
    const run = new FlipperRun(6);
    put(run, 232, 200, 0, -300);
    run.soretes = [{ n: 0, x: 232, y: 172 }];
    expect(has(go(run, 0.1), 'sorete')).toBe(true);
    expect(run.soretes).toHaveLength(0);
    expect(Math.hypot(run.ball.vx, run.ball.vy)).toBeLessThan(120);
  });

  it('si se va enseguida vuelve una vez; después, se pierde', () => {
    const run = new FlipperRun(7);
    put(run, MESA.mid, 262, 0, 100);
    expect(has(go(run, 0.3), 'saved')).toBe(true);
    expect(run.balls).toBe(JUEGO.bolitas);
    put(run, MESA.mid, 262, 0, 100);
    expect(has(go(run, 0.3), 'drain')).toBe(true);
    expect(run.balls).toBe(JUEGO.bolitas - 1);
  });

  it('entre los flippers pasa la bolita, y la boca del túnel es más ancha que ella', () => {
    const run = new FlipperRun(8);
    expect(run.tip(1)[0] - run.tip(0)[0] - 2 * FLIPPER.r).toBeGreaterThan(2 * R);
    expect(BOCA.x1 - BOCA.x0).toBeGreaterThan(3 * R);
  });

  it('sin tocar nada se pierde', () => {
    for (const seed of seeds(6)) {
      const run = new FlipperRun(seed);
      while (run.phase !== 'lost' && run.time < 400) run.step(DT, STILL);
      expect(run.phase, `semilla ${seed}`).toBe('lost');
      expect(run.trainN).toBe(0);
    }
  });

  it('quien juega bien gana casi siempre con tres estrellas, y nunca se escapa de la mesa', () => {
    const all = seeds(10).map((s) => play(s, 0.03, 0.02));
    expect(all.filter(({ run }) => run.stars === 3).length).toBeGreaterThan(6);
    for (const { run, away, events } of all) {
      expect(away).toBe(0);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expect(events.filter((e) => e.type === 'train')).toHaveLength(TRENES.length);
      expectInLimits('flipper', run);
    }
  });

  it('quien se distrae gana la mayoría, pero casi nunca con tres estrellas', () => {
    const all = seeds(10).map((s) => play(s, 0.14, 0.3).run);
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThan(5);
    expect(all.filter((r) => r.stars === 3).length).toBeLessThan(4);
    for (const run of all) expectInLimits('flipper', run);
  });
});
