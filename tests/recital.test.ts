import { describe, expect, it } from 'vitest';
import { RecitalRun, type RecitalEvent, type Regalo } from '../src/recital/RecitalRun';
import { CAJAS, COLUMNAS, MAX_COINS, MAX_POINTS, MIN_TIME, PILAS, RECITAL as C } from '../src/recital/recitalTuning';
import { expectInLimits } from './especialLimits';
import { jugar } from './recitalBot';

const DT = 1 / 120;
const nada = { move: 0, target: null, saca: false };
const saque = { ...nada, saca: true };
/** Una vuelta con la púa puesta donde haga falta y las cajas que se pidan. */
function con(pua: object, over: object = {}): RecitalRun {
  const run = new RecitalRun(1);
  run.step(DT, saque);
  Object.assign(run.puas[0], pua);
  return Object.assign(run, over);
}
const pasar = (run: RecitalRun, s: number, input: object = nada) => {
  const out: RecitalEvent[] = [];
  for (let t = 0; t < s; t += DT) out.push(...run.step(DT, { ...nada, ...input }));
  return out;
};
const cosa = (clase: Regalo) => [{ id: 999, x: 240, y: C.guitarra - 20, clase }];

describe('la prueba de sonido', () => {
  it('las pilas entran en la cancha y dejan lugar para jugar', () => {
    for (const p of PILAS) {
      for (const f of p) expect(f).toHaveLength(COLUMNAS);
      expect(C.arriba + p.length * C.alto).toBeLessThan(C.guitarra - 100);
    }
    expect(COLUMNAS * C.ancho).toBe(C.derecha - C.izquierda);
  });

  it('la púa espera pegada a la guitarra y, si nadie la lanza, sale sola', () => {
    const run = new RecitalRun(3);
    pasar(run, 0.5, { target: 300 });
    expect(run.puas[0].x).toBeCloseTo(300);
    expect(run.phase).toBe('pegada');
    expect(pasar(run, C.espera)).toContainEqual({ type: 'saca' });
  });

  it('según dónde pega en la guitarra, sale para ese lado', () => {
    for (const [d, signo] of [[-25, -1], [25, 1]]) {
      const run = con({ x: 240 + d, y: C.guitarra - 30, vx: 0, vy: 200 }, { cajas: [new RecitalRun(1).cajas[0]] });
      expect(pasar(run, 0.3).some((e) => e.type === 'guitarra')).toBe(true);
      expect(Math.sign(run.puas[0].vx)).toBe(signo);
      expect(run.puas[0].vy).toBeLessThan(0);
    }
  });

  it('el cartón se rompe de un golpe, el baúl de dos y el bombo nunca', () => {
    const caja = (clase: 'carton' | 'baul' | 'bombo', golpes: number) => ({ id: 1, x: 240, y: 100, golpes, clase, regalo: null });
    const otra = { id: 2, x: 100, y: 60, golpes: 1, clase: 'carton' as const, regalo: null };
    const golpes = (c: ReturnType<typeof caja>) => pasar(con({ x: 240, y: 130, vx: 0, vy: -200 }, { cajas: [c, otra] }), 0.2).map((e) => e.type);
    expect(golpes(caja('carton', 1))).toEqual(['rompe']);
    expect(golpes(caja('baul', 2))).toEqual(['raja']);
    expect(golpes(caja('baul', 1))).toEqual(['rompe']);
    expect(golpes(caja('bombo', 1))).toEqual(['bombo']);
  });

  it('la moneda suma, el sorete achica la guitarra un rato y el parlante hace eco', () => {
    const lejos = { x: 100, y: 200, vx: 0, vy: -50 };
    const m = con(lejos, { cosas: cosa('moneda'), x: 240 });
    pasar(m, 0.3);
    expect(m.coins).toBe(1);
    const s = con(lejos, { cosas: cosa('sorete'), x: 240 });
    pasar(s, 0.3);
    expect(s.media).toBeLessThan(C.media);
    s.resbala = 0.01;
    pasar(s, 0.1);
    expect(s.media).toBe(C.media);
    const e = con(lejos, { cosas: cosa('eco'), x: 240 });
    pasar(e, 0.3);
    expect(e.puas).toHaveLength(C.puas);
  });

  it('con varias púas, que se caiga una no cuesta nada; la última, sí', () => {
    const run = con({ x: 300, y: C.fondo - 2, vx: 0, vy: 200 });
    run.puas.push({ id: 500, x: 150, y: 200, vx: 0, vy: -100 });
    pasar(run, 0.1);
    expect([run.puas.length, run.vidas]).toEqual([1, C.vidas]);
    Object.assign(run.puas[0], { y: C.fondo - 1, vy: 200 });
    pasar(run, 0.1);
    expect([run.phase, run.vidas]).toEqual(['pegada', C.vidas - 1]);
  });

  it('sin púas se pierde', () => {
    const run = con({ x: 300, y: C.fondo - 1, vx: 0, vy: 200 }, { vidas: 1 });
    expect(pasar(run, 0.1).slice(-1)[0]).toEqual({ type: 'lose' });
    expect([run.phase, run.stars]).toEqual(['lost', 0]);
  });

  it('si pasa un rato sin romper nada, el público ayuda', () => {
    const run = con({ x: 300, y: 200, vx: 0, vy: 0 });
    const antes = run.quedan;
    expect(pasar(run, C.aburre + 0.1).some((e) => e.type === 'rompe' && e.solo)).toBe(true);
    expect(run.quedan).toBe(antes - 1);
  });

  it('las monedas que caían al romper la última caja no se pierden', () => {
    const run = con({ x: 300, y: 200, vx: 0, vy: 0 }, { cajas: [], cosas: [{ id: 9, x: 100, y: 90, clase: 'moneda' }] });
    expect(pasar(run, 0.02).map((e) => e.type)).toEqual(['agarra', 'pila']);
    expect(run.coins).toBe(1);
    expect(pasar(run, C.descanso + 0.1)).toContainEqual({ type: 'start' });
    expect(run.pila).toBe(1);
  });

  it('cada pila esconde siempre lo mismo, en cajas distintas', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = new RecitalRun(seed).cajas.map((c) => c.regalo);
      expect([r.filter((x) => x === 'moneda').length, r.filter((x) => x === 'sorete').length, r.filter((x) => x === 'eco').length]).toEqual([C.monedas, C.soretes[0], C.ecos]);
    }
  });

  it('siguiendo la púa se gana casi siempre; paseando la guitarra, nunca', () => {
    const gana = (como: 'sigue' | 'azar') => Array.from({ length: 30 }, (_, i) => jugar(i + 1, como, 9, 300)).filter((r) => r.phase === 'won').length / 30;
    expect(gana('sigue')).toBeGreaterThan(0.75);
    expect(gana('azar')).toBeLessThan(0.05);
  });

  it('las vueltas entran en los límites del servidor', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const run = jugar(seed, 'sigue', 4, 600);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
      if (run.phase !== 'won') continue;
      expect(run.rotas).toBe(CAJAS);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('recital', run);
    }
  });
});
