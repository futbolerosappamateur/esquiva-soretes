import { describe, expect, it } from 'vitest';
import { CELLS, EspejosRun, nearest, solutions, trace, type EspejosEvent } from '../src/espejos/EspejosRun';
import { ESPEJOS, MAX_COINS, MAX_POINTS, MIN_TIME, SALAS } from '../src/espejos/espejosTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const over = (run: EspejosRun) => run.phase === 'won' || run.phase === 'lost';
const pasa = (run: EspejosRun, t: number) => {
  const out: EspejosEvent[] = [];
  for (let k = 0; k < t / DT; k++) out.push(...run.step(DT));
  return out;
};
/** Juega la vuelta; `piensa` segundos antes de cada giro. */
function play(seed: number, elige: (run: EspejosRun) => number, piensa = 0) {
  const run = new EspejosRun(seed);
  while (!over(run)) {
    if (run.phase === 'rest') run.step(DT);
    else {
      pasa(run, piensa);
      if (!over(run)) run.step(DT, { turn: elige(run) });
    }
  }
  return run;
}
const sabe = (run: EspejosRun) => {
  const d = nearest(run.sala.todas, run.mask) ^ run.mask;
  return run.sala.espejos[Math.log2(d & -d)];
};
const { cols: W } = ESPEJOS;
const base = { row: 3, vidrios: 0, soretes: [] as number[] };

describe('el rayo rebotador', () => {
  it('sin espejos cruza derecho; cada espejo lo dobla para su lado', () => {
    expect(trace({ ...base, espejos: [] }, 0).tramos).toEqual([{ x0: -1, y0: 3, x1: W, y1: 3 }]);
    const uno = { ...base, espejos: [3 * W + 4] };
    expect(trace(uno, 0).tramos.slice(-1)[0]).toEqual({ x0: 4, y0: 3, x1: 4, y1: -1 });
    expect(trace(uno, 1).tramos.slice(-1)[0]).toEqual({ x0: 4, y0: 3, x1: 4, y1: ESPEJOS.rows });
  });

  it('el de vidrio lo deja pasar y además lo dobla', () => {
    const r = trace({ ...base, espejos: [3 * W + 4], vidrios: 1 }, 0);
    expect(r.luz[3 * W + 9]).toBe(1);
    expect(r.luz[4]).toBe(1);
    expect(r.luz[5 * W + 4]).toBe(0);
  });

  it('un sorete le corta el paso', () => {
    const r = trace({ ...base, espejos: [], soretes: [3 * W + 5] }, 0);
    expect(r.tapado).toEqual([3 * W + 5]);
    expect(r.luz[3 * W + 6]).toBe(0);
  });

  it('dando vueltas entre espejos, termina igual', () => {
    // Un cuadrado de espejos con un vidrio en la entrada.
    const r = trace({ row: 1, vidrios: 1, soretes: [], espejos: [W + 2, W + 5, 4 * W + 5, 4 * W + 2] }, 0b0101);
    expect(r.tramos.length).toBeLessThan(CELLS * 4);
  });

  it('las salas al azar piden justo los giros que dicen, y arrancan con todo apagado', () => {
    for (const seed of [1, 2, 3]) {
      const run = new EspejosRun(seed);
      for (let n = 0; n < SALAS.length; n++) {
        const s = run.sala;
        expect(s.espejos).toHaveLength(SALAS[n].espejos);
        expect(new Set([...s.espejos, ...s.soretes, ...s.lamparas, ...s.coins]).size).toBe(SALAS[n].espejos + SALAS[n].soretes + SALAS[n].lamparas + ESPEJOS.coins);
        expect(solutions(s)).toEqual(s.todas);
        expect(s.lamparas.some((l) => run.lit(l))).toBe(false);
        let k = 0;
        while (run.phase === 'play') {
          run.step(DT, { turn: sabe(run) });
          k++;
        }
        expect(k).toBe(SALAS[n].giros);
        pasa(run, ESPEJOS.rest + 0.1);
      }
      expect(run.phase).toBe('won');
      expect(run.demas).toBe(0);
    }
  });

  it('tocar donde no hay espejo no gasta giros', () => {
    const run = new EspejosRun(4);
    const antes = run.giros;
    expect(run.step(DT, { turn: run.sala.soretes[0] })).toEqual([{ type: 'bad', cell: run.sala.soretes[0] }]);
    expect(run.giros).toBe(antes);
  });

  it('sin giros se pierde una vida y la sala vuelve a empezar igual; a la tercera se termina', () => {
    const run = new EspejosRun(4);
    const { sala } = run;
    const sin = () => {
      // Ida y vuelta con el mismo espejo: nunca prende todo.
      while (run.phase === 'play') run.step(DT, { turn: sala.espejos[0] });
    };
    sin();
    expect(run.vidas).toBe(ESPEJOS.vidas - 1);
    pasa(run, ESPEJOS.rest + 0.1);
    expect([run.sala, run.mask, run.giros]).toEqual([sala, sala.mask, sala.justo + ESPEJOS.sobra]);
    sin();
    pasa(run, ESPEJOS.rest + 0.1);
    sin();
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });

  it('la ayuda marca un espejo que acerca, y se gastan', () => {
    const run = new EspejosRun(7);
    pasa(run, 0.1);
    for (let k = 0; k < ESPEJOS.ayudas; k++) {
      while (run.phase === 'rest') run.step(DT);
      const [e] = run.step(DT, { hint: true });
      expect(e.type).toBe('hint');
      expect(run.step(DT, { hint: true })[0].type).toBe('noHint');
      run.step(DT, { turn: run.hint });
    }
    expect(run.demas).toBe(0);
    while (run.phase === 'rest') run.step(DT);
    expect(run.step(DT, { hint: true })[0].type).toBe('noHint');
  });

  it('se gana con calma y entra en los límites del servidor; al tanteo no llega a las tres estrellas', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const run = play(seed, sabe, 6);
      expect(run.phase, String(seed)).toBe('won');
      expect(run.stars).toBe(3);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS + ESPEJOS.time);
      expectInLimits('espejos', run);
    }
    let k = 0;
    const tanteo = [1, 2, 3, 4, 5, 6].map((s) => play(s, (r) => r.sala.espejos[(k = (k * 7 + 3) % 101) % r.sala.espejos.length]));
    expect(tanteo.filter((r) => r.stars === 3)).toHaveLength(0);
  });

  it('sin jugar, se pone el sol', () => {
    const run = new EspejosRun(1);
    pasa(run, ESPEJOS.time + 1);
    expect(run.phase).toBe('lost');
    expect(run.vidas).toBe(ESPEJOS.vidas);
  });
});
