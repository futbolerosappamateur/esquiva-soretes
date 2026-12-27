import { describe, expect, it } from 'vitest';
import { MozoRun, type MozoEvent, type MozoInput } from '../src/mozo/MozoRun';
import { ALL_ITEMS, MOZO } from '../src/mozo/mozoTuning';
import { RNG } from '../src/core/rng';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: MozoInput = { x: 0, y: 0, jump: false };

/** Lo que haría alguien: espera el semáforo, esquiva y camina para donde se inclina la torre. */
function decide(run: MozoRun, calm: number, late: number): MozoInput {
  const goal = run.load.length ? run.door : { x: MOZO.bar.x, y: MOZO.walk.maxY };
  const up = run.load.length > 0;
  const speed = MOZO.walker.vy * (up ? 1 : MOZO.walker.empty);
  const atCurb = up ? run.y > MOZO.street.bottom + 1 : run.y < MOZO.street.top - 1;
  const need = 128 / speed;
  const time = run.light === 'cruzar' ? run.lightLeft + MOZO.light.apurate : 0;
  let y = Math.sign(goal.y - run.y);
  if (atCurb && time < need + 0.3 + late && Math.abs(run.y - (up ? 292 : 164)) < 4 + speed * late * 1.2) y = 0;
  let x = Math.abs(goal.x - run.x) > 8 ? Math.sign(goal.x - run.x) * 0.7 : 0;
  const near = [...run.people.filter((p) => !p.cross), ...run.poops.filter((p) => p !== null)].find((p) => Math.abs(p.x - run.x) < 15 && (p.y - run.y) * y > -4 && Math.abs(p.y - run.y) < 26);
  if (near && y) x = near.x > run.x ? -1 : 1;
  const lean = Math.abs(run.tilt);
  if (up && lean > calm) x = Math.sign(run.tilt);
  return { x, y, jump: lean > 0.33 };
}

/** `late`: reflejos; `calm`: desde qué inclinación reacciona; `slip`: cada cuánto se distrae. */
function play(seed: number, { late = 0, calm = 0.08, slip = 0 } = {}): { run: MozoRun; events: MozoEvent[] } {
  const run = new MozoRun(seed);
  const rng = new RNG(seed + 9);
  const events: MozoEvent[] = [];
  const seen: MozoInput[] = [];
  let away = 0;
  while (run.phase === 'serve') {
    if (rng.chance(slip * DT)) away = rng.range(0.4, 1);
    away -= DT;
    seen.push(decide(run, calm, late));
    const act = seen.length > late / DT ? seen.shift()! : STILL;
    events.push(...run.step(DT, away > 0 ? { x: 0, y: act.y, jump: false } : act));
  }
  if (run.phase === 'won') expectInLimits('mozo', run);
  return { run, events };
}
const seeds = (n: number, from = 1) => Array.from({ length: n }, (_, i) => from + i);
const quiet = (seed: number): MozoRun => {
  const run = new MozoRun(seed);
  run.step(DT, STILL);
  Object.assign(run, { people: [], cars: [], poops: [], coinSpots: [] });
  return run;
};

describe('el mozo de Corrientes', () => {
  it('esperando el semáforo y cuidando la torre se sirve todo, con tres estrellas', () => {
    for (const seed of seeds(40)) {
      const { run } = play(seed);
      expect([run.phase, run.served, run.hits], `semilla ${seed}`).toEqual(['won', ALL_ITEMS, 0]);
      expect(run.stars).toBe(3);
    }
  });

  it('con reflejos de persona se llega, y distraerse cuesta estrellas', () => {
    const good = seeds(50, 100).map((s) => play(s, { late: 0.25, calm: 0.13, slip: 0.25 }).run);
    const clumsy = seeds(50, 100).map((s) => play(s, { late: 0.38, calm: 0.2, slip: 0.5 }).run);
    const three = (list: MozoRun[]) => list.filter((r) => r.stars === 3).length;
    expect(good.filter((r) => r.phase === 'won').length).toBeGreaterThan(45);
    expect(clumsy.filter((r) => r.phase === 'won').length).toBeGreaterThan(35);
    expect(three(good)).toBeGreaterThan(15);
    expect(three(clumsy)).toBeLessThan(three(good));
  });

  it('sin tocar nada se levanta el telón, y nadie tomó café', () => {
    for (const seed of seeds(15)) {
      const run = new MozoRun(seed);
      while (run.phase === 'serve') run.step(DT, STILL);
      expect([run.phase, run.served, run.stars]).toEqual(['lost', 0, 0]);
      expect(run.score).toBeGreaterThanOrEqual(100);
    }
  });

  it('caminar para donde se inclina la endereza; para el otro lado, la termina de tumbar', () => {
    const lean = (x: number) => {
      const run = quiet(2);
      run.tilt = 0.25;
      for (let i = 0; i < 12; i++) run.step(DT, { x, y: 0, jump: false });
      return run.tilt;
    };
    expect(lean(1)).toBeLessThan(0.12);
    expect(lean(-1)).toBeGreaterThan(0.25);
  });

  it('con las dos manos se endereza, pero no se camina, y no se puede enseguida de nuevo', () => {
    const run = quiet(3);
    run.tilt = 0.35;
    const x = run.x;
    expect(run.step(DT, { x: 1, y: 0, jump: true }).map((e) => e.type)).toContain('steady');
    for (let i = 0; i < 30; i++) run.step(DT, { x: 1, y: 0, jump: false });
    expect(run.tilt).toBeLessThan(0.05);
    expect(run.x).toBe(x);
    for (let i = 0; i < 30; i++) run.step(DT, STILL);
    expect(run.step(DT, { x: 0, y: 0, jump: true }).map((e) => e.type)).not.toContain('steady');
  });

  it('muy inclinada se cae de a una cosa, la de arriba primero', () => {
    const run = quiet(4);
    const [n, top] = [run.load.length, run.load[run.load.length - 1]];
    run.tilt = 0.6;
    const drops: MozoEvent[] = [];
    for (let i = 0; i < 30; i++) drops.push(...run.step(DT, STILL).filter((e) => e.type === 'drop'));
    expect(drops).toEqual([{ type: 'drop', kind: top, side: 1 }]);
    expect(run.load).toHaveLength(n - 1);
  });

  it('un auto hace volar todo: hay que volver a buscar el mismo pedido', () => {
    const run = quiet(5);
    run.y = 250;
    run.cars.push({ id: 900, model: 'taxi-negro', lane: 2, x: run.x - 60, length: 70, speed: 140, accel: 0, odometer: 0, stopped: 0 });
    const events: MozoEvent[] = [];
    for (let i = 0; i < 150; i++) events.push(...run.step(DT, STILL));
    expect(events.filter((e) => e.type === 'crash')).toHaveLength(1);
    expect([run.order, run.hits]).toEqual([0, 1]);
    // Cayó del lado del bar y ahí le dan otra.
    expect(run.y).toBeGreaterThan(MOZO.street.bottom);
    for (let i = 0; i < 60; i++) run.step(DT, { x: 0, y: 1, jump: false });
    expect(run.load).toHaveLength(MOZO.orders[0]);
  });

  it('con el rojo los autos frenan antes de la senda, y nadie los hace chocar entre ellos', () => {
    for (const seed of seeds(10)) {
      const run = new MozoRun(seed);
      for (let i = 0; i < 60 / DT; i++) {
        run.step(DT, STILL);
        const walking = run.light === 'apurate' || (run.light === 'cruzar' && run.lightLeft < MOZO.light.cruzar - 1.2);
        for (const c of run.cars) {
          const front = c.x + c.length / 2;
          if (walking) expect(front <= MOZO.cars.stop + 1 || c.x - c.length / 2 > MOZO.walk.minX, `semilla ${seed}`).toBe(true);
          for (const o of run.cars) if (o !== c && o.lane === c.lane) expect(Math.abs(o.x - c.x)).toBeGreaterThan((o.length + c.length) / 2);
        }
        for (const p of run.people) if (p.state === 'cruza') expect(run.cars.some((c) => c.speed > 25 && Math.abs(c.x - p.x) < c.length / 2 && Math.abs(MOZO.cars.base[c.lane] - 5 - p.y) < 8)).toBe(false);
      }
    }
  });
});
