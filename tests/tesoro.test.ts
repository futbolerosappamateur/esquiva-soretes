import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { deducir, vecinas } from '../src/tesoro/deducir';
import { TesoroRun, type TesoroEvent } from '../src/tesoro/TesoroRun';
import { JUEGO, MAX_COINS } from '../src/tesoro/tesoroTuning';
import { expectInLimits } from './especialLimits';

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const over = (run: TesoroRun) => run.phase === 'won' || run.phase === 'lost';
const has = (list: TesoroEvent[], type: TesoroEvent['type']) => list.some((e) => e.type === type);
const wait = (run: TesoroRun, t: number) => {
  for (let k = 0; k < t * 20 && !over(run); k++) run.step(1 / 20);
};

/** Alguien que piensa `lag` segundos por palada; `falla`: cuántas veces se confunde y cava en cualquier lado. */
function play(seed: number, lag: number, falla: number) {
  const run = new TesoroRun(seed);
  const rng = new RNG(seed * 77 + 5);
  while (!over(run)) {
    wait(run, lag * (0.6 + rng.next() * 0.8));
    if (run.phase !== 'play') continue;
    const tapadas = run.casillas.flatMap((c, i) => (c.abierta ? [] : [i]));
    const [sabe] = run.pistas().limpias;
    run.cavar(sabe === undefined || rng.next() < falla ? rng.pick(tapadas) : sabe);
  }
  return run;
}

describe('el tesoro del baldío', () => {
  it('las vecinas de una esquina, de un borde y del medio', () => {
    expect(vecinas(0, 8, 6)).toEqual([1, 8, 9]);
    expect(vecinas(3, 8, 6)).toHaveLength(5);
    expect(vecinas(19, 8, 6)).toHaveLength(8);
  });

  it('cada número cuenta los soretes de alrededor, y están todos', () => {
    for (const seed of seeds(10)) {
      const run = new TesoroRun(seed);
      expect(run.casillas.filter((c) => c.sorete)).toHaveLength(JUEGO.terrenos[0].soretes);
      expect(run.casillas.filter((c) => c.moneda)).toHaveLength(JUEGO.coins);
      expect(run.casillas.some((c) => c.moneda && (c.sorete || c.abierta))).toBe(false);
      run.casillas.forEach((c, i) => expect(c.n).toBe(vecinas(i, run.cols, run.rows).filter((v) => run.casillas[v].sorete).length));
    }
  });

  it('lo que se deduce siempre es cierto', () => {
    for (const seed of seeds(20)) {
      const run = new TesoroRun(seed);
      const { limpias, sucias } = deducir(run.cols, run.rows, (i) => (run.casillas[i].abierta ? run.casillas[i].n : null), () => false);
      expect(limpias.size).toBeGreaterThan(0);
      for (const i of limpias) expect(run.casillas[i].sorete).toBe(false);
      for (const i of sucias) expect(run.casillas[i].sorete).toBe(true);
    }
  });

  it('los tres terrenos salen siempre pensando, sin adivinar ni una vez', () => {
    for (const seed of seeds(30)) {
      const run = play(seed, 0.2, 0);
      expect(run.phase).toBe('won');
      expect(run.pisados).toBe(0);
      expect(run.stars).toBe(3);
      expect(run.coins).toBe(MAX_COINS);
      expectInLimits('tesoro', run);
    }
  });

  it('la banderita protege la casilla, y se puede sacar', () => {
    const run = new TesoroRun(4);
    const i = run.casillas.findIndex((c) => c.sorete);
    run.marcar(i);
    expect(run.cavar(i)).toEqual([]);
    expect(run.pisados).toBe(0);
    run.marcar(i);
    expect(has(run.cavar(i), 'poop')).toBe(true);
    expect(run.pisados).toBe(1);
  });

  it('el loro sopla una sola vez por terreno, y nunca miente', () => {
    for (const seed of seeds(10)) {
      const run = new TesoroRun(seed);
      const [e] = run.soplar();
      expect(e.type === 'parrot' && !run.casillas[e.i].sorete && !run.casillas[e.i].abierta).toBe(true);
      expect(run.soplar()).toEqual([]);
    }
  });

  it('al cuarto sorete se pierde, y también si se acaba el tiempo', () => {
    const run = new TesoroRun(6);
    const malas = run.casillas.flatMap((c, i) => (c.sorete ? [i] : []));
    for (let k = 0; k < JUEGO.aguante; k++) {
      expect(over(run)).toBe(false);
      run.cavar(malas[k]);
      wait(run, 0.2);
    }
    expect(run.phase).toBe('lost');
    const lento = new TesoroRun(7);
    wait(lento, JUEGO.terrenos[0].time + 1);
    expect(lento.phase).toBe('lost');
    expect(lento.stars).toBe(0);
  });

  it('quien juega bien gana casi siempre, y quien recién empieza, más de la mitad', () => {
    const bien = seeds(30).map((s) => play(s, 1.6, 0.01));
    expect(bien.filter((r) => r.phase === 'won').length).toBeGreaterThanOrEqual(28);
    const nuevo = seeds(40).map((s) => play(s, 2.4, 0.06));
    const gana = nuevo.filter((r) => r.phase === 'won').length;
    console.log('tesoro', bien.filter((r) => r.stars === 3).length, gana, nuevo.filter((r) => r.stars === 3).length);
    expect(gana).toBeGreaterThan(20);
    expect(nuevo.filter((r) => r.stars === 3).length).toBeLessThan(28);
  });
});
