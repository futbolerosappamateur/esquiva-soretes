import { describe, expect, it } from 'vitest';
import { PelotasRun, type Hung, type PelotasEvent } from '../src/pelotas/PelotasRun';
import { cellsIn, KINDS, MAX_COINS, PELOTAS, POOP, TREES } from '../src/pelotas/pelotasTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL = { aim: 0, turn: 0, fire: false, swap: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** Deja en la copa sólo lo que se le pide: fila, columna y clase. */
function only(run: PelotasRun, list: [number, number, number][]): void {
  const hung = (run as unknown as { hung: Map<number, Hung> }).hung;
  hung.clear();
  list.forEach(([row, col, kind], i) => hung.set(row * 100 + col, { id: 900 + i, kind, row, col, coin: false }));
}
/** Tira y espera a que la pelota llegue. */
function shoot(run: PelotasRun, aim: number): PelotasEvent[] {
  const out = run.step(DT, { ...STILL, aim, fire: true });
  while (run.ball) out.push(...run.step(DT, { ...STILL, aim }));
  return out;
}

/** Alguien que piensa `think` s, le erra por `err` y a veces (`1 - smart`) tira a cualquier lado. */
function play(seed: number, { think = 0.8, err = 0, smart = 1 } = {}) {
  const run = new PelotasRun(seed);
  const events: PelotasEvent[] = [];
  let s = seed * 7919 + 13;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let wait = think;
  let aim = 0;
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 600) {
    let fire = false;
    if (run.phase === 'play' && !run.ball && (wait -= DT) <= 0) {
      [wait, fire] = [think, true];
      const all = rand() < smart;
      let best = -Infinity;
      for (let i = 0; i <= (all ? 60 : 3); i++) {
        const a = all ? -1.3 + (2.6 * i) / 60 : (rand() - 0.5) * 2.2;
        const { spot } = run.trace(a);
        if (!spot) continue;
        const g = run.group(spot, run.now).length;
        const v = (g >= 2 ? 10 + g : g * 2) - spot.row * 0.5 - Math.abs(a) * 0.1;
        if (v > best) [best, aim] = [v, a];
      }
      aim += (rand() - 0.5) * 2 * err;
    }
    events.push(...run.step(DT, { ...STILL, aim, fire }));
  }
  return { run, events };
}

describe('el árbol de las pelotas', () => {
  it('cada árbol arranca lleno, con sus soretes (nunca arriba de todo) y sus monedas', () => {
    for (const seed of seeds(20)) {
      const run = new PelotasRun(seed);
      const [tree] = TREES;
      expect(run.cells).toHaveLength(cellsIn(tree.rows));
      const poops = run.cells.filter((b) => b.kind === POOP);
      expect(poops).toHaveLength(tree.poops);
      expect(poops.every((b) => b.row > 0)).toBe(true);
      expect(run.cells.filter((b) => b.coin)).toHaveLength(PELOTAS.coins);
      expect(new Set(run.cells.map((b) => b.kind).filter((k) => k !== POOP)).size).toBeLessThanOrEqual(tree.kinds);
    }
  });

  it('con tres iguales caen, junto con lo que colgaba y los soretes pegados', () => {
    const run = new PelotasRun(1);
    // Arriba, dos iguales; de ellas cuelga otra; a un costado, un sorete que tiene de dónde agarrarse.
    only(run, [[0, 5, 0], [0, 6, 0], [1, 4, 3], [0, 7, POOP], [0, 0, 1], [0, 1, 2], [0, 11, 1], [0, 12, 2]]);
    run.now = 0;
    const pop = shoot(run, 0).find((e) => e.type === 'pop');
    expect(pop).toBeDefined();
    if (pop?.type !== 'pop') return;
    expect(pop.same).toHaveLength(3);
    expect(pop.hanging.map((b) => b.kind).sort()).toEqual([POOP, 3].sort());
    expect(run.left).toBe(4);
  });

  it('con dos iguales no pasa nada, y donde dice la guía es donde queda', () => {
    for (const aim of [-1.2, -0.7, -0.2, 0.1, 0.5, 1, 1.3]) {
      const run = new PelotasRun(5);
      only(run, Array.from({ length: PELOTAS.cols }, (_, col) => [0, col, col % 2] as [number, number, number]));
      run.now = 4;
      const { spot } = run.trace(aim);
      const hang = shoot(run, aim).find((e) => e.type === 'hang');
      expect(hang?.type === 'hang' && { row: hang.ball.row, col: hang.ball.col }).toEqual(spot);
      expect(run.left).toBe(PELOTAS.cols + 1);
    }
  });

  it('cada cosa que cae levanta la rama, y nunca más arriba que al principio', () => {
    const run = new PelotasRun(2);
    only(run, [[0, 5, 0], [0, 6, 0], [0, 0, 1], [0, 1, 2], [0, 11, 1], [0, 12, 2]]);
    run.now = 0;
    run.sag = 40;
    shoot(run, 0);
    expect(run.sag).toBeLessThan(38);
    expect(run.sag).toBeGreaterThan(36);
  });

  it('la paloma se lleva la pelota que la toca', () => {
    const run = new PelotasRun(3);
    run.pigeon = { x: 240, dir: 1 };
    const before = run.cells.length;
    expect(shoot(run, 0).some((e) => e.type === 'pigeon')).toBe(true);
    expect(run.cells).toHaveLength(before);
  });

  it('cambiar la pelota las da vuelta, y siempre toca una clase que queda', () => {
    const run = new PelotasRun(4);
    [run.now, run.next] = [1, 2];
    run.step(DT, { ...STILL, swap: true });
    expect([run.now, run.next]).toEqual([2, 1]);
    only(run, [[0, 0, 3], [0, 1, 3], [0, 3, 3], [0, 4, 3], [0, 12, 3], [0, 11, 3]]);
    shoot(run, 0);
    expect(KINDS[run.next]).toBe('playa');
  });

  it('sin hacer nada se pierde', () => {
    for (const seed of seeds(12)) {
      const run = new PelotasRun(seed);
      while (run.phase === 'play' && run.time < 300) run.step(DT, STILL);
      expect(run.phase, `semilla ${seed}`).toBe('lost');
    }
  });

  it('quien juega bien junta tres estrellas', () => {
    const sharp = seeds(16).map((s) => play(s).run);
    expect(sharp.every((r) => r.stars === 3)).toBe(true);
  });

  it('quien se distrae casi siempre gana, pero pocas veces con tres estrellas', () => {
    const people = seeds(24).map((s) => play(s, { think: 2.1, err: 0.06, smart: 0.8 }).run);
    expect(people.filter((r) => r.phase === 'won').length).toBeGreaterThan(19);
    expect(people.filter((r) => r.stars === 3).length).toBeLessThan(6);
  });

  it('son tres árboles, nunca hay dos en el mismo lugar y entra en los topes del servidor', () => {
    for (const seed of seeds(16)) {
      const { run, events } = play(seed, { think: 1.4, err: 0.03, smart: 0.92 });
      expect(run.time).toBeLessThan(600);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expect(events.filter((e) => e.type === 'clear')).toHaveLength(TREES.length);
      expectInLimits('pelotas', run);
    }
  });
});
