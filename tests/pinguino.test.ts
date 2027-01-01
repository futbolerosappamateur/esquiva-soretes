import { describe, expect, it } from 'vitest';
import { CELLS, CENTER_CELL, EDGE, flee, NEAR, PinguinoRun, plan, type PinguinoEvent } from '../src/pinguino/PinguinoRun';
import { MAX_COINS, MIN_TIME, PINGUINO, PISTAS } from '../src/pinguino/pinguinoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const over = (run: PinguinoRun) => run.phase === 'won' || run.phase === 'lost';
const pasa = (run: PinguinoRun, t: number) => {
  const out: PinguinoEvent[] = [];
  for (let k = 0; k < t / DT; k++) out.push(...run.step(DT));
  return out;
};
/** Juega la vuelta; `piensa` segundos antes de cada montón. `elige` devuelve dónde va. */
function play(seed: number, elige: (run: PinguinoRun) => number, piensa = 0) {
  const run = new PinguinoRun(seed);
  while (!over(run)) {
    if (run.phase === 'rest' || run.move) run.step(DT);
    else {
      pasa(run, piensa);
      if (!over(run)) run.step(DT, { put: elige(run) });
    }
  }
  return run;
}
const sabe = (run: PinguinoRun) => plan(run.blocked, run.at)![0];
/** Tapa siempre el paso que sigue. */
const apurado = (run: PinguinoRun) => flee(run.blocked, run.at)!;
const enUnaPunta = (run: PinguinoRun) => run.blocked.findIndex((b, i) => !b && i !== run.at);

describe('el pingüino escapista', () => {
  it('cada lugar de adentro tiene seis vecinos, y son vecinos entre sí', () => {
    for (let i = 0; i < CELLS; i++) {
      expect(NEAR[i].length === 6, String(i)).toBe(!EDGE[i]);
      for (const n of NEAR[i]) expect(NEAR[n]).toContain(i);
    }
    expect(EDGE.filter((e) => !e)).toHaveLength((PINGUINO.cols - 2) * (PINGUINO.rows - 2));
  });

  it('da un paso por cada montón, hacia el borde, y nunca pisa soretes ni nieve', () => {
    const run = new PinguinoRun(5);
    expect(run.at).toBe(CENTER_CELL);
    expect(run.soretes.filter(Boolean)).toHaveLength(PISTAS[0].soretes);
    pasa(run, 3);
    expect(run.at).toBe(CENTER_CELL);
    while (run.phase === 'play') {
      if (!run.move) run.step(DT, { put: enUnaPunta(run) });
      if (run.move) expect(run.blocked[run.move.to]).toBe(false);
      run.step(DT);
    }
    expect(run.escapes).toBe(1);
    expect(EDGE[run.at]).toBe(true);
  });

  it('no deja poner nieve sobre un sorete, sobre nieve ni sobre el pingüino, y eso no le regala un paso', () => {
    const run = new PinguinoRun(5);
    for (const put of [run.soretes.indexOf(true), CENTER_CELL]) expect(run.step(DT, { put })).toEqual([{ type: 'bad', cell: put }]);
    expect(run.mounds).toBe(0);
    expect(run.move).toBeNull();
  });

  it('lo que se toca mientras camina vale para cuando llega', () => {
    const run = new PinguinoRun(5);
    const free = run.blocked.flatMap((b, i) => (b || !EDGE[i] ? [] : [i]));
    run.step(DT, { put: free[0] });
    run.step(DT, { put: free[1] });
    expect(run.mounds).toBe(1);
    pasa(run, PINGUINO.paso + 0.05);
    expect(run.mounds).toBe(2);
  });

  it('las monedas se juntan con la nieve y no vuelven si se escapa', () => {
    const run = new PinguinoRun(9);
    const [coin] = run.left;
    expect(run.step(DT, { put: coin }).map((e) => e.type)).toContain('coin');
    expect(run.coins).toBe(1);
    const { soretes } = run;
    while (run.phase === 'play') run.step(DT, run.move ? {} : { put: enUnaPunta(run) });
    pasa(run, PINGUINO.rest + 0.1);
    expect(run.phase).toBe('play');
    expect(run.soretes).toBe(soretes);
    expect(run.left).toHaveLength(PINGUINO.coins - 1);
  });

  it('la ayuda muestra un lugar que sirve, y se gastan', () => {
    const run = new PinguinoRun(12);
    for (let k = 0; k < PINGUINO.ayudas; k++) {
      const [e] = run.step(DT, { hint: true });
      expect(e.type).toBe('hint');
      expect(run.step(DT, { hint: true })[0].type).toBe('noHint');
      run.step(DT, { put: run.hint });
      pasa(run, PINGUINO.paso + 0.05);
    }
    expect(run.ayudas).toBe(0);
    expect(run.step(DT, { hint: true })[0].type).toBe('noHint');
  });

  it('las pistas al azar siempre se pueden ganar, y la vuelta entra en los límites del servidor', () => {
    for (const seed of [1, 2, 3, 4]) {
      const run = play(seed, sabe);
      expect(run.phase, String(seed)).toBe('won');
      expect(run.stars).toBe(3);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expectInLimits('pinguino', run);
    }
  }, 60_000);

  it('pensando con calma alcanza el tiempo; tapar siempre el paso que sigue no alcanza para las tres estrellas', () => {
    expect(play(6, sabe, 5).phase).toBe('won');
    const runs = [1, 2, 3, 4, 5, 6].map((s) => play(s, apurado));
    expect(runs.filter((r) => r.stars === 3).length).toBeLessThan(3);
  });

  it('a la tercera que se escapa se pierde, y sin jugar se hace de noche', () => {
    const run = play(3, enUnaPunta);
    expect(run.phase).toBe('lost');
    expect(run.escapes).toBe(PINGUINO.escapes);
    expect(run.stars).toBe(0);
    const quieto = new PinguinoRun(1);
    pasa(quieto, PINGUINO.time + 1);
    expect(quieto.phase).toBe('lost');
    expect(quieto.escapes).toBe(0);
  });
});
