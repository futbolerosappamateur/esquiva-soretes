import { describe, expect, it } from 'vitest';
import { AtascoRun, parse, solve, type AtascoEvent } from '../src/atasco/AtascoRun';
import { ATASCO, BOARDS, EXIT, MAX_COINS, MIN_TIME, SIZE } from '../src/atasco/atascoTuning';
import { RNG } from '../src/core/rng';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const STILL = { x: 0, y: 0, act: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Lleva la mano hasta un auto, lo agarra, lo corre hasta `to` y lo suelta. */
function slide(run: AtascoRun, id: number, to: number, wait: (s: number) => void, events: AtascoEvent[]): void {
  const board = run.board;
  const here = () => run.phase === 'play' && run.board === board;
  const tap = (x: number, y: number, act = false) => {
    events.push(...run.step(DT, { x, y, act }));
    if (here()) wait(0.09);
  };
  const car = run.cars[id];
  const [col, row] = car.across ? [car.at, car.lane] : [car.lane, car.at];
  while (here() && run.cursor.col !== col) tap(Math.sign(col - run.cursor.col), 0);
  while (here() && run.cursor.row !== row) tap(0, Math.sign(row - run.cursor.row));
  while (here() && run.held === null) tap(0, 0, true);
  while (here() && car.at !== to) tap(car.across ? Math.sign(to - car.at) : 0, car.across ? 0 : Math.sign(to - car.at));
  if (here()) tap(0, 0, true);
}
/** La primera corrida de la mejor solución (la misma posición se resuelve una sola vez). */
const known = new Map<string, { car: number; to: number }>();
function best(run: AtascoRun): { car: number; to: number } {
  const key = `${run.board}:${run.cars.map((c) => c.at).join('')}`;
  const go = known.get(key) ?? solve(run.cars)!.first!;
  known.set(key, go);
  return go;
}
/** Alguien que juega: `sharp`, cuántas veces ve la jugada buena; `think`, lo que tarda en decidir (s). */
function play(seed: number, { sharp = 1, think = 0.1 } = {}) {
  const run = new AtascoRun(seed);
  const rng = new RNG(seed + 77);
  const events: AtascoEvent[] = [];
  const wait = (s: number) => {
    for (let t = 0; t < s; t += DT) events.push(...run.step(DT, STILL));
  };
  while (run.phase !== 'won' && run.phase !== 'lost') {
    wait(think * (0.6 + 0.8 * rng.next()));
    if (run.phase !== 'play') continue;
    let go: { car: number; to: number };
    if (run.hint !== null || rng.next() <= sharp) go = best(run);
    else {
      const all = run.cars.flatMap((c) => [-1, 1].map((d) => ({ car: c.id, to: c.at + d, nose: d < 0 ? c.at - 1 : c.at + c.long, c }))).filter(({ nose, c }) => nose >= 0 && nose < SIZE && !(c.across ? run.carAt(nose, c.lane) : run.carAt(c.lane, nose)));
      go = rng.pick(all);
    }
    slide(run, go.car, go.to, wait, events);
  }
  return { run, events };
}

describe('el atasco de Warnes', () => {
  it('los tres atascos están bien dibujados, tienen salida y la solución más corta es la anotada', () => {
    for (const { rows, par } of BOARDS) {
      expect(rows).toHaveLength(SIZE);
      rows.forEach((r) => expect(r).toHaveLength(SIZE));
      const cars = parse(rows);
      expect(cars.map((c) => c.id)).toEqual(cars.map((_, i) => i));
      expect(cars[0]).toMatchObject({ across: true, lane: EXIT.row, long: 2 });
      cars.forEach((c) => expect([2, 3]).toContain(c.long));
      expect(cars.reduce((a, c) => a + c.long, 0)).toBe(rows.join('').replace(/\./g, '').length);
      expect(solve(cars)!.moves).toBe(par);
    }
  });

  it('un auto sólo va por su carril; contra otro, toca bocina y no se mueve', () => {
    const run = new AtascoRun(1);
    // La grúa arranca con un auto adelante.
    expect(run.step(DT, { ...STILL, act: true })).toEqual([{ type: 'grab', car: 0 }]);
    expect(run.step(DT, { x: 0, y: 1, act: false })).toEqual([]);
    expect(run.step(DT, { x: 1, y: 0, act: false })).toEqual([{ type: 'honk', car: 0 }]);
    for (let i = 0; i < 90; i++) expect(run.step(DT, { x: 1, y: 0, act: false })).toEqual([]);
    expect(run.cars[0].at).toBe(0);
    expect(run.step(DT, { ...STILL, act: true })).toEqual([{ type: 'drop', car: 0 }]);
    expect(run.moves).toBe(0);
  });

  it('correr un auto varios lugares es una sola corrida', () => {
    const run = new AtascoRun(1);
    const d = run.cars[3];
    const wait = (s: number) => {
      for (let t = 0; t < s; t += DT) run.step(DT, STILL);
    };
    slide(run, 3, d.at - 2, wait, []);
    expect(run.moves).toBe(1);
  });

  it('con el dedo se agarra, se arrastra y se suelta: cuenta igual que con el teclado', () => {
    const run = new AtascoRun(1);
    const d = run.cars[3];
    expect(run.touch(d.lane, d.at)).toEqual([{ type: 'grab', car: 3 }]);
    expect(run.pull(-1, false)).toEqual([{ type: 'slide', car: 3 }]);
    expect(run.pull(-1, true)).toEqual([{ type: 'slide', car: 3 }]);
    expect(run.pull(-1, true)).toEqual([]);
    expect(run.pull(-1, false)).toEqual([{ type: 'honk', car: 3 }]);
    expect(run.letGo()).toEqual([{ type: 'drop', car: 3 }]);
    expect(run.moves).toBe(1);
    expect(run.touch(-1, 9)).toEqual([]);
  });

  it('la paloma avisa, y al que le toca no se lo puede agarrar un rato; nunca a la grúa', () => {
    const run = new AtascoRun(3);
    const events: AtascoEvent[] = [];
    while (!events.some((e) => e.type === 'plop')) events.push(...run.step(DT, STILL));
    const plop = events.find((e) => e.type === 'plop') as { car: number };
    expect(events.find((e) => e.type === 'aim')).toEqual({ type: 'aim', car: plop.car });
    const car = run.cars[plop.car];
    expect(car.id).not.toBe(0);
    run.cursor = car.across ? { col: car.at, row: car.lane } : { col: car.lane, row: car.at };
    expect(run.step(DT, { ...STILL, act: true })).toContainEqual({ type: 'busy', car: car.id });
    for (let t = 0; t < ATASCO.pigeon.stuck; t += DT) run.step(DT, STILL);
    expect(run.step(DT, { ...STILL, act: true })).toContainEqual({ type: 'grab', car: car.id });
  });

  it('si no se avanza, muestra qué auto conviene correr; sin hacer nada, se acaba el turno', () => {
    const run = new AtascoRun(1);
    const first = solve(run.cars)!.first!.car;
    for (let t = 0; t < ATASCO.hint + 0.1; t += DT) run.step(DT, STILL);
    expect(run.hint).toBe(first);
    while (run.phase === 'play') run.step(DT, STILL);
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });

  it('jugando perfecto son tres estrellas, todas las monedas y dentro de los límites del servidor', () => {
    for (const seed of seeds(12)) {
      const { run } = play(seed);
      expect(run.phase).toBe('won');
      expect(run.extra).toBe(0);
      expect(run.stars).toBe(3);
      expect(run.coins).toBe(MAX_COINS);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('atasco', run);
    }
  });

  it('una persona que prueba y se equivoca gana la mayoría, y las estrellas la distinguen de quien juega perfecto', () => {
    const human = seeds(20).map((s) => play(s, { sharp: 0.62, think: 2.4 }).run);
    const wins = human.filter((r) => r.phase === 'won');
    expect(wins.length).toBeGreaterThanOrEqual(14);
    expect(wins.some((r) => r.stars < 3)).toBe(true);
    human.forEach((r) => expect(r.coins).toBeLessThanOrEqual(MAX_COINS));
  });
});
