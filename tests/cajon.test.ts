import { describe, expect, it } from 'vitest';
import { CajonRun, CELLS, moves, near, runs, type CajonEvent } from '../src/cajon/CajonRun';
import { CAJON, MAX_COINS, MAX_POINTS, MIN_TIME, PEDIDOS, SORETE } from '../src/cajon/cajonTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const N = CAJON.lado;
const over = (run: CajonRun) => run.phase === 'won' || run.phase === 'lost';
/** Hasta que se pueda volver a jugar. */
const espera = (run: CajonRun) => {
  const out: CajonEvent[] = [];
  for (let k = 0; k < 2000 && !over(run) && !run.ready; k++) out.push(...run.step(DT));
  return out;
};
const valor = (run: CajonRun, [a, b]: [number, number]) => {
  const k = run.kinds;
  [k[a], k[b]] = [k[b], k[a]];
  let v = 0;
  for (const l of runs(k)) for (const c of l) v += Number(run.falta.some(([q, n]) => q === k[c] && n > 0)) + [c - 1, c + 1, c - N, c + N].filter((o) => k[o] === SORETE).length * 0.7;
  return v;
};
const mejor = (run: CajonRun) => moves(run.kinds).reduce((a, b) => (valor(run, b) > valor(run, a) ? b : a));
function play(seed: number, elige: (run: CajonRun) => [number, number]) {
  const run = new CajonRun(seed);
  while (!over(run)) run.step(DT, run.ready ? { swap: elige(run) } : {});
  return run;
}
/** Un tablero sin nada alineado, para poner encima lo que haga falta. */
const liso = () => Array.from({ length: CELLS }, (_, i) => ((i % N) + 2 * Math.floor(i / N)) % 5);
/** Le cambia las piezas al cajón. */
const arma = (run: CajonRun, kinds: number[]) => run.grid.forEach((p, i) => p && Object.assign(p, { kind: kinds[i], coin: false, taladro: false }));

describe('el cajón de la ferretera', () => {
  it('encuentra lo que está alineado, a lo ancho y a lo alto, y no cuenta los soretes', () => {
    const k = liso();
    expect(runs(k)).toEqual([]);
    for (const c of [0, 1, 2, 3]) k[c] = 9;
    for (const c of [20, 27, 34]) k[c] = 8;
    for (const c of [42, 43, 44]) k[c] = SORETE;
    expect(runs(k)).toEqual([[0, 1, 2, 3], [20, 27, 34]]);
  });

  it('cada pedido arranca sin nada alineado, con algo para hacer y sus dos monedas', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = new CajonRun(seed);
      expect(runs(run.kinds)).toEqual([]);
      expect(moves(run.kinds).length).toBeGreaterThan(3);
      expect(run.grid.filter((p) => p?.coin)).toHaveLength(CAJON.coins);
    }
  });

  it('un cambio que no alinea nada vuelve solo y no gasta', () => {
    const run = new CajonRun(3);
    const sirven = moves(run.kinds).map(String);
    const antes = run.kinds;
    const par = Array.from({ length: CELLS - 1 }, (_, a): [number, number] => [a, a + 1]).find((p) => near(...p) && !sirven.includes(String(p)) && antes[p[0]] !== antes[p[1]])!;
    expect(run.step(DT, { swap: par })[0].type).toBe('bad');
    espera(run);
    expect(run.kinds).toEqual(antes);
    expect(run.movimientos).toBe(PEDIDOS[0].movimientos);
  });

  it('no se pueden cambiar dos que no se tocan', () => {
    const run = new CajonRun(3);
    expect(run.step(DT, { swap: [0, 2] })).toEqual([]);
    expect(run.step(DT, { swap: [6, 7] })).toEqual([]);
    expect(run.ready).toBe(true);
  });

  it('un cambio que sirve gasta un movimiento, junta lo que pide y el cajón se vuelve a llenar', () => {
    const run = new CajonRun(5);
    const falta = () => run.falta.reduce((n, [, q]) => n + q, 0);
    const antes = falta();
    run.step(DT, { swap: mejor(run) });
    espera(run);
    expect(run.movimientos).toBe(PEDIDOS[0].movimientos - 1);
    expect(falta()).toBeLessThan(antes);
    expect(run.grid.every((p, i) => p && p.x === i % N && p.y === Math.floor(i / N))).toBe(true);
    expect(runs(run.kinds)).toEqual([]);
  });

  it('de a cuatro sale un taladro, y el taladro se lleva su fila y su columna', () => {
    const run = new CajonRun(5);
    const k = liso();
    // 7 7 _ 7 con el que falta abajo.
    for (const c of [21, 22, 24, 30]) k[c] = 7;
    arma(run, k);
    run.step(DT, { swap: [23, 30] });
    const out: CajonEvent[] = [];
    while (run.mode === 'cambio') out.push(...run.step(DT));
    expect(out.find((e) => e.type === 'made')).toEqual({ type: 'made', cell: 23 });
    expect(run.grid[23]?.taladro).toBe(true);
    const otra = new CajonRun(5);
    const fila = liso();
    for (const c of [21, 22, 23]) fila[c] = 7;
    arma(otra, fila);
    otra.grid[23]!.taladro = true;
    Object.assign(otra, { mode: 'cambio', t: 1 });
    const fuera = otra.step(DT).find((e) => e.type === 'clear');
    expect(fuera?.type === 'clear' && fuera.piezas.length).toBe(N * 2 - 1);
  });

  it('los soretes no se mueven a mano y se van con lo que se alinea al lado', () => {
    const run = new CajonRun(5);
    const k = liso();
    for (const c of [21, 22, 30]) k[c] = 7;
    k[14] = SORETE;
    arma(run, k);
    run.falta.push([SORETE, 1]);
    expect(run.step(DT, { swap: [14, 15] })).toEqual([]);
    run.step(DT, { swap: [23, 30] });
    while (run.mode === 'cambio') run.step(DT);
    expect(run.falta.find(([q]) => q === SORETE)).toEqual([SORETE, 0]);
  });

  it('si no se juega, muestra un cambio que sirve', () => {
    const run = new CajonRun(8);
    for (let t = 0; t < CAJON.pista + 0.1; t += DT) run.step(DT);
    expect(moves(run.kinds)).toContainEqual(run.hint);
  });

  it('sin movimientos se pierde una vida y el pedido vuelve a empezar; a la tercera se termina', () => {
    const run = new CajonRun(4);
    run.movimientos = 1;
    run.step(DT, { swap: mejor(run) });
    espera(run);
    expect(run.vidas).toBe(CAJON.vidas - 1);
    expect([run.board, run.movimientos]).toEqual([0, PEDIDOS[0].movimientos]);
    for (let k = 0; k < 2; k++) {
      run.movimientos = 1;
      run.step(DT, { swap: mejor(run) });
      espera(run);
    }
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });

  it('mirando bien casi siempre se gana, y la vuelta entra en los límites del servidor', () => {
    const vueltas = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => play(s, mejor));
    const ganadas = vueltas.filter((r) => r.phase === 'won');
    expect(ganadas.length).toBeGreaterThanOrEqual(6);
    for (const run of ganadas) {
      expect(run.stars).toBeGreaterThan(0);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
      expectInLimits('cajon', run);
    }
  });
});
