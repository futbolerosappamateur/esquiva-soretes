import { describe, expect, it } from 'vitest';
import { ClavadosRun, type ClavadosEvent, type Entrada } from '../src/clavados/ClavadosRun';
import { CLAVADOS as C, MAX_COINS, MAX_POINTS, MIN_TIME, SALTOS, vuelo } from '../src/clavados/clavadosTuning';
import { jugar } from './clavadosBot';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
/** Un salto apretando lo que diga `apreta` (el tiempo en el aire), hasta que entra al agua. */
function saltar(run: ClavadosRun, apreta: (t: number, run: ClavadosRun) => boolean): ClavadosEvent[] {
  const out = run.step(DT, true);
  for (let i = 0; i < 1200 && run.phase === 'aire'; i++) out.push(...run.step(DT, apreta(run.t, run)));
  return out;
}
const entrada = (es: ClavadosEvent[]): Entrada | undefined => es.flatMap((e) => (e.type === 'entra' ? [e.como] : []))[0];
const justo = (_: number, r: ClavadosRun) => r.final < r.nivel.vueltas + 0.5;
const en = (salto: number, over: object = {}) => Object.assign(new ClavadosRun(1), { salto, ...over });

describe('los clavados de la abuela', () => {
  it('sin apretar cae estirada y de panza', () => {
    const run = new ClavadosRun(1);
    const es = saltar(run, () => false);
    expect(entrada(es)).toBe('panza');
    expect([run.vidas, run.salto, run.coins]).toEqual([C.vidas - 1, 0, 0]);
  });

  it('hecha bolita gira mucho más rápido que estirada', () => {
    const [a, b] = [new ClavadosRun(1), new ClavadosRun(1)];
    saltar(a, () => false);
    saltar(b, () => true);
    expect(b.giro).toBeGreaterThan(a.giro * 5);
  });

  it('lo que anuncia «final» es lo que pasa si se estira en ese momento', () => {
    const run = en(4);
    run.step(DT, true);
    while (run.t < 1) run.step(DT, true);
    const dice = run.final;
    while (run.phase === 'aire') run.step(DT, false);
    expect(run.giro).toBeCloseTo(dice, 1);
  });

  it('todos los saltos se pueden hacer perfectos, y sobra un rato', () => {
    SALTOS.forEach((s, i) => {
      const run = en(i, { soretes: () => [] });
      expect(entrada(saltar(run, justo)), `salto ${i + 1}`).toBe('perfecta');
      // Aunque se empiece a girar medio segundo... un rato después de saltar.
      const tarde = en(i, { soretes: () => [] });
      expect(entrada(saltar(tarde, (t, r) => t > 0.35 && justo(t, r))), `salto ${i + 1}, tarde`).toBe('perfecta');
      expect(s.vueltas + 0.5).toBeLessThan(C.rapido * vuelo(s.alto));
    });
  });

  it('una perfecta da una moneda; una buena pasa pero no paga; con menos vueltas no vale', () => {
    const perfecta = new ClavadosRun(1);
    saltar(perfecta, justo);
    expect([perfecta.coins, perfecta.vidas]).toEqual([1, C.vidas]);
    const buena = new ClavadosRun(1);
    expect(entrada(saltar(buena, (_, r) => r.final < 0.5 + (C.perfecta + C.buena) / 2))).toBe('buena');
    expect([buena.coins, buena.vidas]).toEqual([0, C.vidas]);
    const corta = en(4);
    expect(entrada(saltar(corta, (_, r) => r.final < 1.5))).toBe('corta');
    expect(corta.vidas).toBe(C.vidas - 1);
  });

  it('una vuelta de más suma puntos', () => {
    const run = new ClavadosRun(1);
    const es = saltar(run, (_, r) => r.final < 1.5);
    expect(es).toContainEqual({ type: 'entra', como: 'perfecta', vueltas: 1, yapa: true });
    expect(run.yapas).toBe(1);
  });

  it('si cae arriba de un sorete no importa lo lindo del salto', () => {
    const run = en(2, { soretes: () => [C.caida + 10] });
    expect(entrada(saltar(run, justo))).toBe('sorete');
    expect(run.vidas).toBe(C.vidas - 1);
  });

  it('avisa bien si va a haber un sorete al caer', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const run = Object.assign(new ClavadosRun(seed), { salto: 7 });
      for (let i = 0; i < seed * 9; i++) run.step(DT, false);
      const dice = run.libre();
      expect(entrada(saltar(run, justo)) !== 'sorete', `semilla ${seed}`).toBe(dice);
    }
  });

  it('siempre aparece un hueco antes del silbato, y el silbato hace saltar igual', () => {
    SALTOS.forEach((_, salto) => {
      for (let seed = 1; seed <= 30; seed++) {
        const run = Object.assign(new ClavadosRun(seed), { salto });
        while (run.t < C.espera - 1 && !run.libre(8)) run.step(DT, false);
        expect(run.libre(8), `salto ${salto + 1}, semilla ${seed}`).toBe(true);
      }
    });
    const run = new ClavadosRun(1);
    const es: ClavadosEvent[] = [];
    while (run.phase === 'tabla') es.push(...run.step(DT, false));
    expect(es).toEqual([{ type: 'salta', silbato: true }]);
  });

  it('después de un salto bueno sube al que sigue; después de uno malo, repite', () => {
    const run = new ClavadosRun(1);
    const sigue = () => { while (run.phase === 'agua') run.step(DT, false); };
    saltar(run, () => false);
    sigue();
    expect([run.salto, run.phase]).toEqual([0, 'tabla']);
    saltar(run, justo);
    sigue();
    expect([run.salto, run.phase]).toEqual([1, 'tabla']);
  });

  it('dejar apretado al subir no hace saltar de nuevo', () => {
    const run = new ClavadosRun(1);
    saltar(run, () => true);
    for (let i = 0; i < 400; i++) run.step(DT, true);
    expect(run.phase).toBe('tabla');
  });

  it('a la tercera mala se pierde', () => {
    const run = en(0, { vidas: 1 });
    expect(saltar(run, () => false).slice(-1)[0]).toEqual({ type: 'lose' });
    expect([run.phase, run.stars]).toEqual(['lost', 0]);
  });

  it('mirando casi siempre se gana; a los ponchazos, nunca', () => {
    const gana = (e: 'mira' | 'azar', pulso?: number) => Array.from({ length: 60 }, (_, i) => jugar(i + 1, e, pulso)).filter((r) => r.phase === 'won').length / 60;
    expect(gana('mira')).toBeGreaterThan(0.8);
    expect(gana('azar')).toBeLessThan(0.05);
  });

  it('las vueltas entran en los límites del servidor', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const run = jugar(seed, 'mira', 0.01);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
      if (run.phase !== 'won') continue;
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('clavados', run);
    }
  });
});
