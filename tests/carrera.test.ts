import { describe, expect, it } from 'vitest';
import { CarreraRun, type CarreraEvent, type CarreraInput } from '../src/carrera/CarreraRun';
import { CARRERA } from '../src/carrera/carreraTuning';
import { buildPista, curveAt, heightAt } from '../src/carrera/pista';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: CarreraInput = { x: 0, y: 0, turbo: false };

/** El robot: elige un carril mirando lo que viene, y usa la succión y el turbo. `every`: cada cuánto decide. */
function race(seed: number, every: number, turbo = true, lag = 0): { run: CarreraRun; events: CarreraEvent[] } {
  const run = new CarreraRun(seed);
  const events: CarreraEvent[] = [];
  let goal = run.x;
  // El torpe ve dónde está el auto un ratito tarde, y dobla todo o nada.
  const seen: number[] = [];
  let boost = false;
  for (let i = 0; run.phase === 'race' && i < 60 * 200; i++) {
    if (i % Math.round(every / DT) === 0) {
      const lanes = [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8];
      let best = Infinity;
      for (const x of lanes) {
        let cost = Math.abs(x - run.x) * 6 + Math.abs(x) * 2;
        for (const t of run.pista.things) {
          const d = run.ahead(t.z);
          const at = run.thingX(t);
          if (at === null || d < 0 || d > 1100) continue;
          const there = t.kind === 'perro' ? at + t.vx * (d / Math.max(300, run.speed)) : at;
          if (Math.abs(there - x) < 0.32) cost += t.kind === 'moneda' ? -2 : 40 * (1.2 - d / 1100);
        }
        for (const r of run.rivals) {
          const d = r.z - run.z;
          if (d < -40 || d > 420 || Math.abs(r.x - x) > 0.38) continue;
          // Atrás de otro conviene un ratito: carga el turbo.
          cost += turbo && d > 170 && run.charge < 0.9 && run.boosting === 0 ? -8 : 34;
        }
        if (cost < best) [best, goal] = [cost, x];
      }
      boost = turbo && run.charge > 0.9;
    }
    const lead = curveAt(run.pista, run.z + 60) * 0.12;
    seen.push(run.x);
    const off = goal + (lag ? 0 : lead) - (seen[seen.length - 1 - Math.round(lag / DT)] ?? run.x);
    const x = lag ? (Math.abs(off) < 0.12 ? 0 : Math.sign(off)) : Math.max(-1, Math.min(1, off * 9));
    events.push(...run.step(DT, { x, y: 0, turbo: boost }));
    boost = false;
  }
  if (run.phase === 'done') expectInLimits('carrera', run);
  return { run, events };
}

describe('el nivel de la carrera', () => {
  it('la pista cierra: termina a la misma altura y derecha, y todo cae adentro', () => {
    const p = buildPista(3);
    expect(p).toEqual(buildPista(3));
    expect(p.length).toBe(p.curve.length * CARRERA.segment);
    expect(Math.abs(heightAt(p, p.length - 1) - heightAt(p, 0))).toBeLessThan(5);
    expect(Math.abs(curveAt(p, p.length - 1))).toBeLessThan(0.05);
    for (const t of p.things) {
      expect(t.z).toBeGreaterThan(1500);
      expect(t.z).toBeLessThan(p.length);
      if (t.kind !== 'perro') expect(Math.abs(t.x)).toBeLessThan(1);
    }
    for (const d of p.decor) if (d.kind !== 'arco') expect(Math.abs(d.x)).toBeGreaterThan(1.3);
  });

  it('corriendo bien se gana, y dura lo justo', () => {
    for (let i = 0; i < 6; i++) {
      const { run, events } = race(10 + i, 0.1);
      expect(run.place).toBe(1);
      expect(run.won).toBe(true);
      expect(run.stars).toBe(3);
      expect(run.time).toBeGreaterThan(55);
      expect(run.time).toBeLessThan(75);
      expect(events.filter((e) => e.type === 'lap')).toHaveLength(CARRERA.laps - 1);
      expect(events.filter((e) => e.type === 'finish')).toHaveLength(1);
      expect(events.filter((e) => e.type === 'turbo').length).toBeGreaterThanOrEqual(3);
    }
  });

  it('con volantazos y reflejos de persona se puede llegar al podio, pero no siempre', () => {
    const places = Array.from({ length: 12 }, (_, i) => race(30 + i, 0.6, true, 0.22).run.place);
    expect(places.filter((p) => p <= 3).length).toBeGreaterThanOrEqual(3);
    expect(places.filter((p) => p > 3).length).toBeGreaterThanOrEqual(2);
  });

  it('el turbo hace la diferencia', () => {
    const mean = (turbo: boolean) => Array.from({ length: 8 }, (_, i) => race(30 + i, 0.6, turbo, 0.22).run.time).reduce((a, b) => a + b) / 8;
    expect(mean(false)).toBeGreaterThan(mean(true) + 1.5);
  });

  it('la succión carga el turbo, y sin carga no arranca', () => {
    const run = new CarreraRun(2);
    run.speed = 1000;
    expect(run.step(DT, { ...STILL, turbo: true }).map((e) => e.type)).toContain('empty');
    const [rival] = run.rivals;
    for (let i = 0; i < 180 && run.charge < 1; i++) {
      Object.assign(run, { z: 3000, x: 0, speed: 1000, safe: 1 });
      Object.assign(rival, { z: 3200, x: 0 });
      run.step(DT, STILL);
    }
    expect(run.charge).toBe(1);
    run.step(DT, { ...STILL, turbo: true });
    expect(run.boosting).toBeGreaterThan(0);
  });

  it('el pasto frena, y la curva tira para afuera', () => {
    const run = new CarreraRun(2);
    const at = run.pista.curve.findIndex((c) => c > 0.95) * CARRERA.segment;
    Object.assign(run, { z: at, x: 0, speed: CARRERA.speed, safe: 9 });
    for (let i = 0; i < 30; i++) run.step(DT, STILL);
    expect(run.x).toBeLessThan(-0.3);
    for (let i = 0; i < 120; i++) run.step(DT, STILL);
    expect(run.onGrass).toBe(true);
    expect(run.speed).toBeLessThan(CARRERA.speed * 0.5);
  });

  it('sin tocar el volante no hay podio', () => {
    const run = new CarreraRun(4);
    for (let i = 0; run.phase === 'race' && i < 60 * 300; i++) run.step(DT, STILL);
    expect(run.phase).toBe('done');
    expect(run.place).toBeGreaterThan(3);
    expect(run.stars).toBe(0);
  });
});
