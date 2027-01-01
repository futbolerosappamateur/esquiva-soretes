import { describe, expect, it } from 'vitest';
import { lugarAt, TazasRun, type Taza, type TazasEvent } from '../src/tazas/TazasRun';
import { MAX_COINS, MAX_POINTS, MIN_TIME, RONDAS, TAZAS } from '../src/tazas/tazasTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const over = (run: TazasRun) => run.phase === 'won' || run.phase === 'lost';
/** Hasta que haya que elegir. */
const espera = (run: TazasRun) => {
  const out: TazasEvent[] = [];
  for (let k = 0; k < 5000 && !over(run) && !run.eligiendo; k++) out.push(...run.step(DT));
  return out;
};
const con = (run: TazasRun, adentro: Taza['adentro']) => run.tazas.find((z) => z.adentro === adentro && !z.abierta);
/** Juega sin perder de vista a nadie. */
function play(seed: number, moneda = true) {
  const run = new TazasRun(seed);
  while (!over(run)) {
    espera(run);
    if (run.phase === 'elige') run.pick(con(run, 'chico')!.id);
    else if (run.phase === 'yapa') run.pick((moneda ? con(run, 'moneda') : run.tazas.find((z) => !z.abierta && z.adentro !== 'moneda') ?? con(run, 'moneda'))!.id);
  }
  return run;
}

describe('las tazas locas', () => {
  it('cada ronda sube a quienes dice, y siempre hay una moneda', () => {
    for (const r of RONDAS) expect(r.chicos + r.soretes + 1).toBeLessThanOrEqual(r.tazas);
    const run = new TazasRun(1);
    expect(run.tazas.map((z) => z.adentro).sort()).toEqual(['chico', 'moneda', 'nada']);
    expect(run.tazas.every((z) => z.abierta)).toBe(true);
  });

  it('la mezcla cambia los lugares pero nadie se cambia de taza, y ninguna queda encima de otra', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const run = new TazasRun(seed);
      const antes = run.tazas.map((z) => z.adentro);
      espera(run);
      expect(run.phase).toBe('elige');
      expect(run.pases).toBe(RONDAS[0].pases);
      expect(run.tazas.map((z) => z.adentro)).toEqual(antes);
      expect(new Set(run.tazas.map((z) => z.lugar)).size).toBe(run.tazas.length);
      expect(run.tazas.every((z) => !z.abierta)).toBe(true);
      for (const z of run.tazas) expect(lugarAt(z.lugar, run.tazas.length)).toEqual({ x: z.x, y: z.y });
    }
  });

  it('las tazas nunca saltan: se pueden seguir con la vista en todas las rondas', () => {
    const run = new TazasRun(9);
    let antes = new Map<number, [number, number]>();
    let ronda = 0;
    while (!over(run)) {
      run.step(DT);
      if (run.ronda !== ronda) {
        ronda = run.ronda;
        antes = new Map();
      }
      for (const z of run.tazas) {
        const o = antes.get(z.id);
        if (o) expect(Math.hypot(z.x - o[0], z.y - o[1])).toBeLessThan(26);
        antes.set(z.id, [z.x, z.y]);
        // Ni se salen de la pantalla.
        expect(z.x).toBeGreaterThan(30);
        expect(z.x).toBeLessThan(450);
        expect(z.y).toBeGreaterThan(70);
        expect(z.y).toBeLessThan(262);
      }
      if (run.phase === 'elige') run.pick(con(run, 'chico')!.id);
      else if (run.phase === 'yapa') run.pick(con(run, 'moneda')!.id);
    }
    expect(run.phase).toBe('won');
  });

  it('antes de que terminen de mezclar no se puede destapar nada', () => {
    const run = new TazasRun(2);
    expect(run.pick(0)).toEqual([]);
    while (run.phase !== 'mezcla') run.step(DT);
    expect(run.pick(0)).toEqual([]);
    expect(run.vidas).toBe(TAZAS.vidas);
  });

  it('encontrando a los chicos viene la yapa: una taza gratis, con la moneda o sin ella', () => {
    const run = new TazasRun(3);
    espera(run);
    expect(run.pick(con(run, 'chico')!.id).map((e) => e.type)).toEqual(['chico', 'yapa']);
    expect(run.pick(con(run, 'nada')!.id).map((e) => e.type)).toEqual(['nada', 'done']);
    expect([run.vidas, run.coins]).toEqual([TAZAS.vidas, 0]);
    espera(run);
    expect(run.ronda).toBe(1);
  });

  it('la moneda encontrada antes de tiempo también vale, y no cuesta una vida', () => {
    const run = new TazasRun(3);
    espera(run);
    run.pick(con(run, 'moneda')!.id);
    expect([run.vidas, run.coins, run.phase]).toEqual([TAZAS.vidas, 1, 'elige']);
    expect(run.pick(con(run, 'chico')!.id).map((e) => e.type)).toEqual(['chico', 'done']);
  });

  it('errar cuesta una vida; a la tercera se termina el paseo', () => {
    const run = new TazasRun(5);
    espera(run);
    run.pick(con(run, 'nada')!.id);
    expect(run.vidas).toBe(2);
    run.pick(con(run, 'chico')!.id);
    run.pick(con(run, 'moneda')!.id);
    espera(run);
    expect(run.pick(con(run, 'sorete')!.id)[0].type).toBe('sorete');
    run.pick(con(run, 'chico')!.id);
    run.pick(con(run, 'moneda')!.id);
    espera(run);
    expect(run.pick(con(run, 'nada')!.id).map((e) => e.type)).toEqual(['nada', 'lose']);
    expect([run.phase, run.stars]).toEqual(['lost', 0]);
  });

  it('adivinando casi nunca se gana', () => {
    let ganadas = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const run = new TazasRun(seed);
      while (!over(run)) {
        espera(run);
        const tapadas = run.tazas.filter((z) => !z.abierta);
        if (run.eligiendo) run.pick(tapadas[(seed * 7 + run.ronda * 3) % tapadas.length].id);
      }
      ganadas += Number(run.phase === 'won');
    }
    expect(ganadas).toBeLessThan(3);
  });

  it('sin errar son tres estrellas, y la vuelta entra en los límites del servidor', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const run = play(seed);
      expect([run.phase, run.stars, run.coins, run.score]).toEqual(['won', 3, MAX_COINS, MAX_POINTS]);
      expect(run.time).toBeGreaterThan(MIN_TIME - 0.1);
      expectInLimits('tazas', run);
    }
    expect(play(7, false).coins).toBeLessThan(MAX_COINS);
  });
});
