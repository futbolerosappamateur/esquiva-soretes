import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { lightAt, TranviaRun, untilGreen, type TramEvent, type TramInput } from '../src/tranvia/TranviaRun';
import { MAX_COINS, MIN_TIME, TRAM } from '../src/tranvia/tranviaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const GO: TramInput = { x: 1, bell: false };

/** Lo pone en un punto del recorrido, con las paradas de atrás ya hechas. */
function put(run: TranviaRun, x: number, v = 0): void {
  for (const s of run.stops) if (s.x < x + 5) s.state = 'ok';
  Object.assign(run, { x, v });
}

/** Alguien que mira adelante y frena a tiempo. `eye`: cuánto le erra a las distancias (u); `react`: lo que tarda (s). */
function play(seed: number, { eye = 0, react = 0.05 } = {}) {
  const run = new TranviaRun(seed);
  const rng = new RNG(seed + 77);
  let [wait, x, off] = [0, 1, 0];
  let target = -1;
  const events: TramEvent[] = [];
  while (run.phase !== 'won' && run.phase !== 'lost') {
    wait -= DT;
    let bell = false;
    if (wait <= 0) {
      wait = react;
      const spots: number[] = [];
      if (run.next) spots.push(run.next.x);
      const light = run.lights.find((l) => !l.passed && l.x > run.x);
      if (light && light.x - run.x < 260) {
        const eta = run.time + (light.x - run.x) / Math.max(40, run.v);
        if (lightAt(light, eta) === 'red' || (lightAt(light, run.time) === 'red' && untilGreen(light, run.time) > eta - run.time - 0.3)) spots.push(light.x - 16);
      }
      const spot = Math.min(...spots);
      if (Math.abs(spot - target) > 1) {
        target = spot;
        off = (rng.next() + rng.next() - 1) * eye;
      }
      // Con soretes antes de la marca, cuenta con frenar menos.
      const mud = run.slip > 0 || run.soretes.some((s) => !s.crushed && s.x > run.x && s.x < spot);
      const power = TRAM.brake * (mud ? TRAM.slip.brake : 1) * 0.92;
      const gap = spot + off - run.x - 2;
      const safe = Math.sqrt(2 * power * Math.max(0, gap));
      x = gap <= 0 ? -1 : run.v > safe ? -1 : run.v < Math.min(TRAM.speed, safe) - 7 ? 1 : 0;
      bell = run.animals.some((a) => !a.gone && a.x - run.x > 20 && a.x - run.x < 200);
    }
    events.push(...run.step(DT, { x, bell }));
  }
  return { run, events };
}

describe('el tranvía del barrio', () => {
  it('arma ocho paradas en orden, con lo suyo entre medio y lugar para frenar', () => {
    for (const seed of seeds(60)) {
      const run = new TranviaRun(seed);
      expect(run.stops).toHaveLength(TRAM.stops.count);
      const things = [...run.animals.map((a) => a.x), ...run.lights.map((l) => l.x), ...run.soretes.map((s) => s.x)];
      run.stops.forEach((s, i) => i && expect(s.x - run.stops[i - 1].x).toBeGreaterThanOrEqual(TRAM.stops.gap[0]));
      for (const x of things) for (const s of run.stops) expect(Math.abs(x - s.x)).toBeGreaterThan(TRAM.stops.ok + 20);
      // Un bicho y un semáforo nunca se pisan.
      for (const a of run.animals) for (const l of run.lights) expect(Math.abs(a.x - l.x)).toBeGreaterThan(110);
      expect([run.animals.length, run.lights.length, run.soretes.length]).toEqual([4, 4, 4]);
    }
  });

  it('frenar justo en la marca paga más que quedar cerca, y pasarse cuesta una vida', () => {
    const stopAt = (off: number) => {
      const run = new TranviaRun(1);
      run.x = run.stops[0].x + off - 1;
      run.v = 1;
      const events: TramEvent[] = [];
      for (let i = 0; i < 300 && run.phase === 'run'; i++) events.push(...run.step(DT, { x: -1, bell: false }));
      return { run, events };
    };
    expect(stopAt(0).run).toMatchObject({ fine: 1, okay: 0, coins: TRAM.coins.fine });
    expect(stopAt(20).run).toMatchObject({ fine: 0, okay: 1, coins: TRAM.coins.ok });
    const run = new TranviaRun(1);
    while (run.lives === TRAM.lives) run.step(DT, GO);
    expect(run.stops[0].state).toBe('missed');
  });

  it('la campana corre a los bichos; sin campana, frena de golpe', () => {
    const run = new TranviaRun(3);
    const [cat] = run.animals;
    put(run, cat.x - 120);
    expect(run.step(DT, { x: 0, bell: true }).map((e) => e.type)).toEqual(['bell', 'away']);
    const dog = run.animals.find((a) => a.kind === 'dormilon')!;
    put(run, dog.x - 120);
    for (let i = 0; i < 60; i++) run.step(DT, { x: 0, bell: false });
    expect(run.step(DT, { x: 0, bell: true }).map((e) => e.type)).toEqual(['bell', 'stir']);
    for (let i = 0; i < 60; i++) run.step(DT, { x: 0, bell: false });
    expect(run.step(DT, { x: 0, bell: true }).map((e) => e.type)).toEqual(['bell', 'away']);
    const other = new TranviaRun(3);
    put(other, other.animals[0].x - 40, 60);
    for (let i = 0; i < 120; i++) other.step(DT, GO);
    expect(other.lives).toBe(TRAM.lives - 1);
    expect(other.animals[0].gone).toBe(true);
  });

  it('el semáforo en rojo se respeta, y siempre se puede frenar con el amarillo', () => {
    const { light, speed, brake } = TRAM;
    expect((speed * speed) / (2 * brake)).toBeLessThan(speed * light.amber);
    const run = new TranviaRun(5);
    const l = run.lights[0];
    while (lightAt(l, run.time) !== 'red') run.time += 0.1;
    put(run, l.x - 5, 80);
    const events = Array.from({ length: 12 }, () => run.step(DT, GO)).flat();
    expect(events.map((e) => e.type)).toContain('red');
    expect(run.lives).toBe(TRAM.lives - 1);
  });

  it('los soretes embarran el freno, salvo que se pase despacito', () => {
    const over = (v: number) => {
      const run = new TranviaRun(7);
      put(run, run.soretes[0].x - 1, v);
      for (let i = 0; i < 24; i++) run.step(DT, { x: 0, bell: false });
      return run;
    };
    expect(over(100).slip).toBeGreaterThan(0);
    expect(over(100).braking).toBeLessThan(TRAM.brake / 2);
    expect(over(20).slip).toBe(0);
  });

  it('mirando bien se gana con todas las estrellas; a ojo, cuesta', () => {
    const good = seeds(60).map((s) => play(s).run);
    expect(good.filter((r) => r.stars === 3).length).toBeGreaterThanOrEqual(56);
    const human = seeds(100).map((s) => play(s, { eye: 40, react: 0.3 }).run);
    const won = human.filter((r) => r.phase === 'won');
    expect(won.length).toBeGreaterThanOrEqual(50);
    expect(won.length).toBeLessThanOrEqual(90);
    for (const r of [...good, ...human].filter((r) => r.phase === 'won')) expectInLimits('tranvia', r);
  });

  it('a fondo todo el tiempo se pierde, y quieto se acaba el horario', () => {
    for (const seed of seeds(20)) {
      const run = new TranviaRun(seed);
      while (run.phase !== 'won' && run.phase !== 'lost') run.step(DT, GO);
      expect(run).toMatchObject({ phase: 'lost', why: 'lives', stars: 0, score: 0 });
    }
    const still = new TranviaRun(1);
    while (still.phase !== 'lost') still.step(DT, { x: 0, bell: false });
    expect(still.why).toBe('late');
    expect(MIN_TIME).toBeGreaterThan(20);
    expect(MAX_COINS).toBe(24);
  });
});
