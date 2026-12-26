import { describe, expect, it } from 'vitest';
import { MotoRun, type MotoInput } from '../src/moto/MotoRun';
import { buildCourse, cruiseAt, PICKUPS } from '../src/moto/motoCourse';
import { MOTO_LEVEL, motoLevel } from '../src/moto/motoLevel';
import { MOTO } from '../src/moto/motoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const VIEW = 480 - MOTO.screenX;
const still: MotoInput = { x: 0, y: 0, jump: false };

/** Una copia para probar qué pasaría, sólo con lo que ya se ve en la pantalla. */
function peek(run: MotoRun): MotoRun {
  const copy = Object.assign(Object.create(MotoRun.prototype) as MotoRun, run);
  Object.assign(copy, { hazards: run.hazards.filter((h) => !h.done && h.x < run.x + VIEW + h.rx && h.x > run.x - 90).map((h) => ({ ...h })) });
  return copy;
}

/** Va hacia un carril y salta (o no) dentro de un rato. */
const drive = (run: MotoRun, plan: { y: number; jump: number; gas: number }, t: number): MotoInput => ({
  x: plan.gas,
  y: Math.max(-1, Math.min(1, (plan.y - run.y) / 6)),
  jump: plan.jump >= 0 && Math.abs(t - plan.jump) < DT / 2,
});

const PLANS = [0, -1].flatMap((gas) => MOTO.lanes.flatMap((y) => [-1, 0, 0.12, 0.24, 0.4, 0.6].map((jump) => ({ y, jump, gas }))));

/** Prueba cada plan un segundo y medio y se queda con el mejor. */
function choose(run: MotoRun): (typeof PLANS)[number] {
  let best = PLANS[0];
  let top = -Infinity;
  for (const plan of PLANS) {
    if (run.airborne && plan.jump >= 0) continue;
    const sim = peek(run);
    let score = -(plan.jump >= 0 ? 0.3 : 0) + plan.gas * 0.6 - Math.abs(plan.y - run.y) * 0.002;
    for (let i = 0; i < 90; i++) {
      const events = sim.step(DT, drive(sim, plan, i * DT));
      if (events.some((e) => e.type === 'crash')) {
        score -= 100 - i;
        break;
      }
      for (const e of events) if (e.type === 'slip' || e.type === 'bump') score -= 3;
    }
    if (score > top) [top, best] = [score, plan];
  }
  return best;
}

function play(seed: number): MotoRun {
  const run = new MotoRun(motoLevel(seed).course);
  let plan = choose(run);
  let since = 0;
  for (let i = 0; i < 60 * 120 && run.phase !== 'won' && run.phase !== 'lost'; i++) {
    // Decide diez veces por segundo; si ya se decidió a saltar, cumple.
    if (since > 0.1 && !(plan.jump >= 0 && since < plan.jump + DT)) {
      plan = choose(run);
      since = 0;
    }
    run.step(DT, drive(run, plan, since));
    since += DT;
  }
  if (seed === MOTO_LEVEL.seed) expectInLimits('moto', run);
  return run;
}

describe('el nivel de la moto', () => {
  it('es siempre el mismo recorrido', () => {
    expect(motoLevel()).toEqual(motoLevel());
    expect(buildCourse(9000, [], 1)).not.toEqual(buildCourse(9000, [], 2));
  });

  it('se puede hacer entero sin caerse, viendo sólo lo que entra en la pantalla', () => {
    for (const seed of [MOTO_LEVEL.seed, 1, 2]) {
      const run = play(seed);
      expect(run.phase, `semilla ${seed}`).toBe('won');
      expect(run.falls, `semilla ${seed}`).toBeLessThanOrEqual(seed === MOTO_LEVEL.seed ? 0 : 1);
      if (seed === MOTO_LEVEL.seed) {
        expect(run.stars).toBe(3);
        // Que el apuro se sienta: ni sobra media vida ni hay que ser perfecto.
        expect(run.heat).toBeGreaterThan(MOTO.stars.spare + 3);
        expect(run.heat).toBeLessThan(35);
      }
    }
  }, 60_000);

  it('sin tocar nada se pierde: hay que manejar', () => {
    const run = new MotoRun(motoLevel().course);
    for (let i = 0; i < 60 * 130; i++) run.step(DT, still);
    expect(run.falls).toBeGreaterThan(6);
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });

  it('en las esquinas sólo cruzan autos', () => {
    const { course, corners } = motoLevel();
    for (const h of course.hazards) if (h.kind !== 'cruce' && !PICKUPS.includes(h.kind)) for (const c of corners) expect(h.x + Math.min(h.rx, 40) < c.x0 || h.x - Math.min(h.rx, 40) > c.x1, `${h.kind} en ${Math.round(h.x)}`).toBe(true);
    expect(course.hazards.some((h) => h.kind === 'cruce')).toBe(true);
  });

  it('va cada vez más rápido, y se acelera, se frena y se salta', () => {
    expect(cruiseAt(1)).toBeGreaterThan(cruiseAt(0) * 1.5);
    const go = (input: MotoInput, seconds = 2) => {
      const run = new MotoRun({ length: 9000, hazards: [] });
      for (let i = 0; i < seconds * 60; i++) run.step(DT, input);
      return run;
    };
    expect(go({ ...still, x: 1 }).x).toBeGreaterThan(go(still).x + 40);
    expect(go({ ...still, x: -1 }).x).toBeLessThan(go(still).x - 40);
    expect(go({ ...still, y: -1 }).y).toBe(MOTO.road.minY);
    expect(go({ ...still, y: 1 }).y).toBe(MOTO.road.maxY);
    const run = new MotoRun({ length: 9000, hazards: [] });
    expect(run.step(DT, { ...still, jump: true })).toEqual([{ type: 'jump' }]);
    let top = 0;
    for (let i = 0; i < 60 && run.airborne; i++) {
      run.step(DT, still);
      top = Math.max(top, run.z);
    }
    expect(top).toBeGreaterThan(28);
    expect(run.z).toBe(0);
  });
});
