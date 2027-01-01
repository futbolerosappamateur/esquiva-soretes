import { describe, expect, it } from 'vitest';
import { CanteroRun, SORETE, type CanteroEvent, type Lado, type Planta } from '../src/cantero/CanteroRun';
import { CANTERO, CANTEROS, MAX_COINS, MAX_POINTS, MIN_TIME, PLANTAS } from '../src/cantero/canteroTuning';
import { jugar } from './canteroBot';
import { expectInLimits } from './especialLimits';

const tipos = (es: CanteroEvent[]) => es.map((e) => e.type);
/** Un cantero con lo que dice el dibujo: números (plantas), S (sorete) y puntos. */
function armado(filas: string[], cantero = 0): CanteroRun {
  const run = new CanteroRun(1);
  const plantas: Planta[] = [...filas.join('')].flatMap((q, c) => (q === '.' ? [] : [{ id: 100 + c, k: q === 'S' ? SORETE : Number(q), c }]));
  Object.assign(run, { cantero, plantas, agua: CANTEROS[cantero].agua });
  return run;
}
const foto = (run: CanteroRun) => {
  const { ancho, alto } = run.nivel;
  return Array.from({ length: alto }, (_, y) => Array.from({ length: ancho }, (_, x) => { const p = run.plantas.find((q) => q.c === y * ancho + x); return !p ? '.' : p.k === SORETE ? 'S' : String(p.k); }).join(''));
};
/** Lo que queda sin contar la planta que nace. */
const mover = (run: CanteroRun, lado: Lado) => {
  const es = run.mover(lado);
  const nace = es.find((e) => e.type === 'nace');
  if (nace?.type === 'nace') run.plantas = run.plantas.filter((p) => p.id !== nace.planta.id);
  return es;
};

describe('el cantero mágico', () => {
  it('todo se desliza y dos iguales se juntan, para los cuatro lados', () => {
    const filas = ['0..0', '.1..', '1..2', '....'];
    for (const [lado, queda] of [[3, ['1...', '1...', '12..', '....']], [1, ['...1', '...1', '..12', '....']], [0, ['01.0', '1..2', '....', '....']], [2, ['....', '....', '0..0', '11.2']]] as [Lado, string[]][]) {
      const run = armado(filas);
      mover(run, lado);
      expect(foto(run)).toEqual(queda);
    }
  });

  it('cada planta crece una sola vez por movimiento, empezando por la pared', () => {
    const run = armado(['0000', '001.', '000.', '....']);
    mover(run, 3);
    expect(foto(run)).toEqual(['11..', '11..', '10..', '....']);
  });

  it('un movimiento que no mueve nada no gasta agua ni hace nacer nada', () => {
    const run = armado(['01..', '....', '....', '....']);
    const antes = run.agua;
    expect(tipos(run.mover(3))).toEqual(['nada']);
    expect([run.agua, run.plantas.length]).toEqual([antes, 2]);
  });

  it('mientras todo se desliza no se puede mover otra vez', () => {
    const run = new CanteroRun(3);
    const lado = ([0, 1, 2, 3] as Lado[]).find((l) => run.simular(l))!;
    expect(run.mover(lado).length).toBeGreaterThan(1);
    expect(run.mover(lado)).toEqual([]);
    run.step(CANTERO.mueve);
    expect(run.lista).toBe(true);
  });

  it('dos soretes no se juntan, pero lo que crece al lado los usa de abono y da una moneda', () => {
    const run = armado(['SS..', '....', '....', '....'], 1);
    mover(run, 1);
    expect(foto(run)[0]).toBe('..SS');
    const otro = armado(['00S.', '....', 'S...', '....'], 1);
    const es = mover(otro, 3);
    expect(tipos(es).filter((t) => t === 'abona').length).toBe(1);
    expect(foto(otro).slice(0, 3)).toEqual(['1...', '....', 'S...']);
    expect(otro.coins).toBe(1);
  });

  it('al llegar a la flor pedida se termina el cantero y se abre el que sigue, vacío', () => {
    const m = String(CANTEROS[0].meta - 1);
    const run = armado([`${m}${m}..`, '....', '....', '....']);
    expect(tipos(run.mover(3))).toEqual(['mueve', 'crece', 'done']);
    expect([run.phase, run.ganados]).toEqual(['fin', 1]);
    let es: CanteroEvent[] = [];
    for (let t = 0; t < CANTERO.fin + 0.1 && !es.length; t += 1 / 30) es = run.step(1 / 30);
    expect(tipos(es)).toEqual(['start']);
    expect([run.cantero, run.plantas.length, run.agua]).toEqual([1, 2, CANTEROS[1].agua]);
  });

  it('sin agua se gasta una regadera y se arranca la mitad más chica', () => {
    const run = armado(['S34.', '0...', '....', '....'], 1);
    run.agua = 1;
    const es = run.mover(1);
    expect(tipos(es).slice(-1)).toEqual(['poda']);
    expect([run.vidas, run.agua]).toEqual([2, CANTEROS[1].agua]);
    expect(run.plantas.some((p) => p.k === SORETE)).toBe(false);
    expect(run.plantas.some((p) => p.k === 4)).toBe(true);
  });

  it('si se traba también, y nunca queda trabado del todo', () => {
    const run = armado(['0123', '1234', '0123', '123.'], 1);
    const es = run.mover(1);
    expect(['poda', 'nace']).toContain(es[es.length - 1].type);
    for (let seed = 1; seed <= 40; seed++) {
      const r = new CanteroRun(seed);
      for (let k = 0; k < 400 && r.phase !== 'lost' && r.phase !== 'won'; k++) {
        r.step(CANTERO.mueve);
        if (!r.lista) continue;
        const van = ([2, 3, 1, 0] as Lado[]).filter((l) => r.simular(l));
        expect(van.length, `semilla ${seed}`).toBeGreaterThan(0);
        r.mover(van[k % van.length]);
        expect(new Set(r.plantas.map((p) => p.c)).size).toBe(r.plantas.length);
      }
    }
  });

  it('con la última regadera vacía se pierde', () => {
    const run = armado(['01..', '....', '....', '....']);
    Object.assign(run, { vidas: 1, agua: 1 });
    expect(run.mover(1).slice(-1)[0]).toEqual({ type: 'lose', por: 'agua' });
    expect([run.phase, run.stars]).toEqual(['lost', 0]);
  });

  it('hay una planta para cada escalón, y la última es la del último cantero', () => {
    expect(Math.max(...CANTEROS.map((c) => c.meta))).toBe(PLANTAS.length - 1);
  });

  it('pensando un poco casi siempre se gana; moviendo sin mirar, casi nunca', () => {
    const gana = (e: 'azar' | 'piensa') => Array.from({ length: 60 }, (_, i) => jugar(i + 1, e)).filter((r) => r.phase === 'won').length / 60;
    expect(gana('piensa')).toBeGreaterThan(0.7);
    expect(gana('azar')).toBeLessThan(0.25);
  });

  it('las vueltas entran en los límites del servidor', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const run = jugar(seed, 'piensa', 0.1);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
      if (run.phase !== 'won') continue;
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('cantero', run);
    }
  });
});
