import { describe, expect, it } from 'vitest';
import { BarredoraRun, lugar, type BarredoraEvent } from '../src/barredora/BarredoraRun';
import { CALLES, ESQUINAS, JUEGO, MAX_COINS } from '../src/barredora/barredoraTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const TAU = Math.PI * 2;
const mod = (v: number) => ((v % TAU) + TAU) % TAU;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const has = (list: BarredoraEvent[], type: BarredoraEvent['type']) => list.some((e) => e.type === type);
const over = (run: BarredoraRun) => run.phase === 'won' || run.phase === 'lost';

/** En cuánto chocaría si dobla (o no) en la próxima esquina y sigue derecho, mirando hasta `ve` segundos. */
function choca(run: BarredoraRun, dobla: -1 | 0 | 1, ve: number): number {
  const copia: BarredoraRun = Object.assign(Object.create(BarredoraRun.prototype), run, { yo: { ...run.yo, quiere: dobla }, taxis: run.taxis.map((t) => ({ ...t })), perro: null, rand: () => 0.999 });
  for (let t = 0; t < ve; t += 1 / 30) if (has(copia.step(1 / 30, 0, false), 'crash')) return t;
  return ve;
}
/** Alguien que mira las tres opciones de la próxima esquina. `lag`: cada cuánto piensa; `ve`: cuántos segundos se adelanta; `falla`: cuántas veces ni mira los taxis. */
function play(seed: number, lag: number, ve: number, falla: number, turbo: boolean) {
  const run = new BarredoraRun(seed);
  let s = seed * 7919 + 13;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let next = 0;
  while (!over(run)) {
    let pide: -1 | 0 | 1 | 'derecho' = 0;
    let fum = false;
    if (run.time >= next && run.phase === 'play' && !run.yo.dobla) {
      next = run.time + lag;
      const { yo } = run;
      const ciego = rand() < falla;
      const e = run.esquina(yo);
      const vale = (d: -1 | 0 | 1) => {
        const calle = yo.calle + d;
        if (calle < 0 || calle >= CALLES.length) return -1e9;
        const suyos = run.soretes.filter((c) => c.calle === calle);
        const sucio = suyos.filter((c) => mod(c.a - e) < TAU / ESQUINAS.n + 0.1).length;
        return sucio * 4 + (suyos.length ? 3 : 0) + (d ? 0 : 1) - (ciego || run.gracia > ve ? 0 : (ve - choca(run, d, ve)) * 60);
      };
      const best = ([0, -1, 1] as const).reduce((a, b) => (vale(b) > vale(a) ? b : a));
      pide = best === 0 ? 'derecho' : best;
      fum = turbo && !run.taxis.some((t) => mod(t.a - yo.a) < 1.8);
    }
    run.step(DT, pide, fum);
  }
  return run;
}

describe('la barredora redonda', () => {
  it('dobla en la esquina que viene, no antes, y no se sale del barrio', () => {
    const run = new BarredoraRun(1);
    run.taxis = [];
    const e = run.esquina(run.yo);
    run.step(DT, 1, false);
    expect(run.yo.dobla).toBe(0);
    let t = 0;
    while (!run.yo.dobla && t++ < 2000) run.step(DT, 0, false);
    expect(run.yo.a).toBeCloseTo(e, 5);
    while (run.yo.dobla) run.step(DT, 0, false);
    expect(run.yo.calle).toBe(2);
    // Más afuera no hay calle.
    run.step(DT, 1, false);
    expect(run.yo.quiere).toBe(0);
  });

  it('gira para el lado de las agujas y los taxis, al revés', () => {
    const run = new BarredoraRun(2);
    const [a, b] = [run.yo.a, run.taxis[0].a];
    for (let i = 0; i < 10; i++) run.step(DT, 0, false);
    expect(mod(run.yo.a - a)).toBeLessThan(1);
    expect(mod(b - run.taxis[0].a)).toBeLessThan(1);
  });

  it('el choque la hace girar como un trompo, y después hay un rato de gracia', () => {
    const run = new BarredoraRun(3);
    const put = () => (run.taxis = [{ ...run.yo, a: run.yo.a + 0.05, giro: -1, dobla: 0, quiere: 0 }]);
    put();
    expect(has(run.step(DT, 0, false), 'crash')).toBe(true);
    const { a } = run.yo;
    for (let i = 0; i < 60; i++) run.step(DT, 0, true);
    expect(run.yo.a).toBe(a);
    put();
    run.step(DT, 0, false);
    expect(run.choques).toBe(1);
  });

  it('todos andan siempre por las calles, y el perro nunca deja de más', () => {
    for (const seed of seeds(4)) {
      const run = new BarredoraRun(seed);
      for (let v = 1; v < JUEGO.vueltas.length; v++) {
        run.soretes = [];
        while (run.phase !== 'play' || run.vuelta < v) run.step(DT, 0, false);
        const total = JUEGO.vueltas[v].soretes.reduce((n, k) => n + k, 0);
        let plops = 0;
        for (let t = 0; t < 40 && !over(run); t += DT) {
          run.gracia = 1;
          plops += run.step(DT, ([-1, 0, 1] as const)[Math.floor(t * 3) % 3], true).filter((e) => e.type === 'plop').length;
          for (const o of [run.yo, ...run.taxis, run.perro!]) expect(o.calle >= 0 && o.calle <= 2 && (o.dobla !== 0 || Number.isInteger(o.calle))).toBe(true);
          if (run.phase !== 'play') break;
        }
        expect(plops).toBeLessThanOrEqual(JUEGO.perro.tope);
        expect(run.soretes.length).toBeLessThanOrEqual(total + JUEGO.perro.tope);
      }
    }
  });

  it('un taxi nunca se cruza justo adelante', () => {
    for (const seed of seeds(6)) {
      const run = new BarredoraRun(seed);
      for (let t = 0; t < 50 && !over(run); t += DT) {
        const before = run.taxis.map((x) => x.dobla);
        run.gracia = 1;
        run.step(DT, 0, false);
        run.taxis.forEach((x, i) => {
          if (before[i] || !x.dobla || Math.abs(run.yo.calle - (x.calle + x.dobla)) > 0.5) return;
          const [p, q] = [lugar(run.yo.calle, run.yo.a), lugar(x.calle, x.a)];
          expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(28);
        });
      }
    }
  });

  it('sin hacer nada, se pierde', () => {
    for (const seed of seeds(8)) {
      const run = new BarredoraRun(seed);
      while (!over(run)) run.step(DT, 0, false);
      expect(run.phase).toBe('lost');
    }
  });

  it('quien juega bien gana casi siempre, y muchas con tres estrellas', () => {
    const all = seeds(20).map((s) => play(s, 0.15, 2.4, 0, true));
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThanOrEqual(19);
    expect(all.filter((r) => r.stars === 3).length).toBeGreaterThan(8);
    for (const run of all.filter((r) => r.phase === 'won')) {
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expectInLimits('barredora', run);
    }
  }, 60000); // Juega 20 partidas pensando cada esquina: sola ya tarda unos 14 s.

  it('quien recién empieza gana más de la mitad, pero le cuesta la tercera estrella', () => {
    const all = seeds(20).map((s) => play(s, 0.4, 1.2, 0.25, false));
    expect(all.filter((r) => r.phase === 'won').length).toBeGreaterThan(10);
    expect(all.filter((r) => r.stars === 3).length).toBeLessThan(12);
  });
});
