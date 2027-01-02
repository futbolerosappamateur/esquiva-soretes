import { describe, expect, it } from 'vitest';
import { SupervecinaRun, type Malo, type SupervecinaEvent } from '../src/supervecina/SupervecinaRun';
import { duracion, MALOS, MAX_COINS, MAX_POINTS, MIN_TIME, SUPERVECINA as C, TANDAS, type Clase } from '../src/supervecina/supervecinaTuning';
import { expectInLimits } from './especialLimits';
import { jugar } from './supervecinaBot';

const DT = 1 / 120;
const nada = { mx: 0, my: 0, target: null, estornuda: false };
const pasar = (run: SupervecinaRun, s: number, input: object = nada) => {
  const out: SupervecinaEvent[] = [];
  for (let t = 0; t < s; t += DT) out.push(...run.step(DT, { ...nada, ...input }));
  return out;
};
const malo = (clase: Clase, x: number, y: number, over: Partial<Malo> = {}): Malo => ({ id: 900, clase, x, y, y0: y, t: 0, aguanta: C.malos[clase].aguanta, delJefe: false, tiros: 0, ...over });
/** Una vuelta en la primera tanda, sin nadie más que los que se pidan. */
function con(over: object = {}): SupervecinaRun {
  const run = new SupervecinaRun(1);
  pasar(run, C.descanso + 0.05);
  return Object.assign(run, { malos: [], pompas: [], cola: [] }, over);
}

describe('la supervecina', () => {
  it('todos los que entran caben en la pantalla', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = new SupervecinaRun(seed);
      const altos: number[] = [];
      for (let n = 0; n < TANDAS.length; n++) {
        Object.assign(run, { phase: 'descanso', t: C.descanso, tanda: n, titila: 9 });
        run.step(DT, nada);
        altos.push(...(run as unknown as { cola: { y: number }[] }).cola.map((q) => q.y));
      }
      expect(Math.min(...altos)).toBeGreaterThanOrEqual(50);
      expect(Math.max(...altos)).toBeLessThanOrEqual(240);
    }
    TANDAS.forEach((_, n) => expect(duracion(n)).toBeGreaterThan(10));
  });

  it('vuela con las teclas o siguiendo al mouse, sin salirse', () => {
    const run = con();
    pasar(run, 0.3, { mx: 1 });
    expect(run.x).toBeCloseTo(90 + 0.3 * C.tecla, -1);
    pasar(run, 2, { mx: -1, my: -1 });
    expect([run.x, run.y]).toEqual([C.campo.x0, C.campo.y0]);
    pasar(run, 2, { target: { x: 200, y: 180 } });
    expect([run.x, run.y]).toEqual([200, 180]);
  });

  it('las pompas salen solas: el sorete cae de una y el del casco, de varias', () => {
    const uno = con({ malos: [malo('volador', 220, 140)] });
    expect(pasar(uno, 0.6).some((e) => e.type === 'pum')).toBe(true);
    expect(uno.limpios).toBe(1);
    const duro = con({ malos: [malo('casco', 260, 140)] });
    const e = pasar(duro, 1.4);
    expect(e.filter((v) => v.type === 'toca')).toHaveLength(C.malos.casco.aguanta);
  });

  it('el cohete avisa antes de salir', () => {
    const run = con({ malos: [malo('cohete', 470, 60)], x: 90, y: 200 });
    pasar(run, C.apunta - 0.1);
    expect(run.malos[0].x).toBeGreaterThan(440);
    // Hasta que sale la sigue con la mira; después va derecho, aunque ella se mueva.
    pasar(run, 0.12);
    const { y } = run.malos[0];
    pasar(run, 0.5, { target: { x: 90, y: 50 } });
    expect(run.malos[0].x).toBeLessThan(400);
    expect(run.malos[0].y).toBe(y);
  });

  it('un golpe cuesta un corazón y después titila un rato', () => {
    const run = con({ malos: [malo('casco', 96, 140), malo('casco', 100, 142, { id: 901 })] });
    expect(pasar(run, 0.3).filter((e) => e.type === 'golpe')).toHaveLength(1);
    expect(run.vidas).toBe(C.vidas - 1);
    const fin = con({ malos: [malo('casco', 96, 140)], vidas: 1 });
    expect(pasar(fin, 0.1).slice(-1)[0]).toEqual({ type: 'lose' });
    expect(fin.stars).toBe(0);
  });

  it('el superestornudo limpia la pantalla, pero hay dos', () => {
    const run = con({ malos: [malo('casco', 300, 80), malo('paloma', 400, 200, { id: 901 })], balas: [{ id: 5, x: 200, y: 60, vx: -50, vy: 0 }] });
    run.step(DT, { ...nada, estornuda: true });
    expect([run.malos.length, run.balas.length, run.limpios, run.supers]).toEqual([0, 0, 2, C.supers - 1]);
    for (let k = 0; k < 5; k++) run.step(DT, { ...nada, estornuda: true });
    expect(run.supers).toBe(0);
  });

  it('rescata a los gatos que toca', () => {
    const run = con({ gatos: [{ id: 7, x: 130, y: 140, vx: -C.gato, vy: 0 }] });
    expect(pasar(run, 0.6).some((e) => e.type === 'gato')).toBe(true);
    expect(run.coins).toBe(1);
  });

  it('al Doctor Puaj se le gana con pompas, y los que tira él no suman', () => {
    const run = con({ phase: 'jefe', jefe: { x: 398, y: 142, aguanta: 1, t: 0 }, malos: [malo('volador', 200, 140, { delJefe: true })], titila: 99 });
    const e = pasar(run, 6, { target: { x: 90, y: 142 } });
    expect(e.some((v) => v.type === 'win')).toBe(true);
    expect([run.phase, run.limpios, run.stars]).toEqual(['won', 0, 3]);
  });

  it('mirando se gana; quedándose quieta o paseando sin mirar, no', () => {
    const gana = (como: 'mira' | 'quieta' | 'azar', n: number) => Array.from({ length: n }, (_, i) => jugar(i + 1, como, 0.4, 200)).filter((r) => r.phase === 'won').length / n;
    expect(gana('mira', 8)).toBeGreaterThan(0.8);
    expect(gana('quieta', 12)).toBe(0);
    expect(gana('azar', 12)).toBeLessThan(0.2);
  });

  it('las vueltas entran en los límites del servidor', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const run = jugar(seed, 'mira');
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.limpios).toBeLessThanOrEqual(MALOS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
      if (run.phase !== 'won') continue;
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('supervecina', run);
    }
  });
});
