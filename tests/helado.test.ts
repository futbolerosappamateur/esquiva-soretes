import { describe, expect, it } from 'vitest';
import { HeladoRun, type HeladoEvent } from '../src/helado/HeladoRun';
import { BOCHA, CONO, CUCHARA, JUEGO, MAX_COINS, PEDIDOS } from '../src/helado/heladoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const has = (list: HeladoEvent[], type: HeladoEvent['type']) => list.some((e) => e.type === type);
function go(run: HeladoRun, time: number): HeladoEvent[] {
  const out: HeladoEvent[] = [];
  for (let t = 0; t < time; t += DT) out.push(...run.step(DT, false));
  return out;
}
/** Suelta lo que haya en la cuchara, corrido `dx` de la punta de la torre. */
function drop(run: HeladoRun, dx: number, load: HeladoRun['load'] = 0): HeladoEvent[] {
  while (run.phase === 'wait') run.step(DT, false);
  Object.assign(run, { load, phase: 'fall', ball: { x: run.target.x + dx, y: run.target.y - 2, vy: 400 } });
  return go(run, 0.2);
}

/** Alguien que suelta cuando la cuchara pasa por arriba, con hasta `lag` s de error, que a veces no ve el sorete y que corrige hasta `fix` u de lo torcido. */
function play(seed: number, lag: number, blind: number, fix = 0) {
  const run = new HeladoRun(seed);
  const events: HeladoEvent[] = [];
  let s = seed * 7919 + 13;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let [side, plan, fooled] = [0, -1, false];
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 500) {
    let press = false;
    if (run.phase === 'swing') {
      const aim = run.target.x - Math.max(-fix, Math.min(fix, run.tower[run.tower.length - 1]?.off ?? 0));
      const now = Math.sign(run.spoonX - aim);
      if (plan < 0 && side && now !== side) {
        fooled = run.load !== 'sorete' || rand() < blind;
        if (fooled) plan = lag * rand();
      }
      side = now;
      if (plan >= 0 && (plan -= DT) < 0) press = true;
    } else [side, plan] = [0, -1];
    events.push(...run.step(DT, press));
  }
  return { run, events };
}

describe('la torre de helado', () => {
  it('la cuchara va y viene, y sin tocar nada se derrite todo', () => {
    const run = new HeladoRun(1);
    const xs: number[] = [];
    while (run.phase !== 'lost' && run.time < 400) {
      run.step(DT, false);
      xs.push(run.spoonX);
    }
    expect(run.phase).toBe('lost');
    expect(Math.min(...xs)).toBeLessThan(CONO.x - CUCHARA.side + 1);
    expect(Math.max(...xs)).toBeGreaterThan(CONO.x + CUCHARA.side - 1);
    expect(run.stars).toBe(0);
  });

  it('la perfecta queda derechita y da una moneda; la corrida tuerce la torre', () => {
    const run = new HeladoRun(2);
    expect(drop(run, 2)).toContainEqual({ type: 'land', perfect: true, coin: true });
    expect([run.tower[0].off, run.coins]).toEqual([0, 1]);
    expect(drop(run, 9)).toContainEqual({ type: 'land', perfect: false, coin: false });
    expect(run.tower[1].off).toBeCloseTo(9, 0);
    expect(run.coins).toBe(1);
  });

  it('la que no llega a apoyarse se cae al piso y cuesta una vida', () => {
    const run = new HeladoRun(3);
    expect(has(drop(run, JUEGO.agarra + 3), 'miss')).toBe(true);
    expect([run.lives, run.tower.length]).toEqual([JUEGO.vidas - 1, 0]);
  });

  it('muy torcida, se viene abajo la punta; rehacerla no vuelve a pagar', () => {
    const run = new HeladoRun(4);
    drop(run, 0);
    drop(run, 15);
    drop(run, 14);
    const before = run.score;
    expect(has(drop(run, 15), 'topple')).toBe(true);
    expect([run.tower.length, run.lives]).toEqual([2, JUEGO.vidas - 1]);
    const after = run.score;
    expect(after).toBeGreaterThan(before);
    drop(run, 8);
    expect(run.score).toBe(after);
  });

  it('compensar para el otro lado la endereza', () => {
    const run = new HeladoRun(5);
    drop(run, 12);
    drop(run, -12);
    expect(Math.abs(run.tower[1].off)).toBeLessThan(2);
  });

  it('el sorete en la torre cuesta una vida; al costado o esperando, se esquiva', () => {
    const run = new HeladoRun(6);
    drop(run, 0);
    expect(has(drop(run, 0, 'sorete'), 'yuck')).toBe(true);
    expect([run.lives, run.tower.length]).toEqual([JUEGO.vidas - 1, 1]);
    expect(has(drop(run, 60, 'sorete'), 'dodge')).toBe(true);
    while (run.phase === 'wait') run.step(DT, false);
    run.load = 'sorete';
    expect(has(go(run, JUEGO.sorete + 0.1), 'dodge')).toBe(true);
    expect([run.lives, run.dodged]).toEqual([JUEGO.vidas - 1, 2]);
  });

  it('con la cereza se entrega, y viene otro pedido con el cucurucho vacío', () => {
    const run = new HeladoRun(7);
    for (let i = 0; i < PEDIDOS[0].bochas; i++) drop(run, 0);
    expect(run.tower).toHaveLength(PEDIDOS[0].bochas);
    expect(has(drop(run, 0, 'cereza'), 'served')).toBe(true);
    expect(run.phase).toBe('rest');
    expect(has(go(run, JUEGO.rest + 0.1), 'next')).toBe(true);
    expect([run.pedidoN, run.tower.length, run.cherry]).toEqual([1, 0, null]);
    // La cuchara arranca en una punta, sin un cuadro en el lugar viejo.
    const x = run.spoonX;
    run.step(DT, false);
    expect(Math.abs(run.spoonX - x)).toBeLessThan(2);
  });

  it('la torre más alta entra debajo de la cuchara', () => {
    const top = CONO.y - 8 - Math.max(...PEDIDOS.map((p) => p.bochas)) * BOCHA.step;
    expect(top - CUCHARA.y).toBeGreaterThan(BOCHA.step);
  });

  it('nunca viene un sorete antes de la primera bocha, y vienen los que dice cada pedido', () => {
    for (const seed of seeds(20)) {
      const { events, run } = play(seed, 0, 0);
      expect(new HeladoRun(seed).load).not.toBe('sorete');
      expect(run.phase).toBe('won');
      expect(events.filter((e) => e.type === 'dodge')).toHaveLength(PEDIDOS.reduce((a, p) => a + p.soretes, 0));
    }
  });

  it('quien juega bien gana siempre, casi siempre con tres estrellas', () => {
    const all = seeds(30).map((s) => play(s, 0.07, 0.03, 4).run);
    expect(all.filter((r) => r.phase === 'won')).toHaveLength(30);
    expect(all.filter((r) => r.stars === 3).length).toBeGreaterThan(20);
    for (const run of all) {
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expectInLimits('helado', run);
    }
  });

  it('ni jugando perfecto se pasa de los topes del servidor', () => {
    for (const seed of seeds(10)) {
      const { run } = play(seed, 0, 0);
      expect(run.coins).toBe(MAX_COINS);
      expectInLimits('helado', run);
    }
  });

  it('quien se distrae gana la mayoría, pero casi nunca con tres estrellas', () => {
    const all = seeds(30).map((s) => play(s, 0.13, 0.2).run);
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThan(15);
    expect(all.filter((r) => r.stars === 3).length).toBeLessThan(10);
  });
});
