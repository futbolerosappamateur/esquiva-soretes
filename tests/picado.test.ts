import { describe, expect, it } from 'vitest';
import { PicadoRun, type PicadoEvent, type PicadoInput } from '../src/picado/PicadoRun';
import { PICADO } from '../src/picado/picadoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: PicadoInput = { x: 0, y: 0, jump: false };
const { goal, street } = PICADO;

/**
 * El robot: lleva la pelota esquivando y patea a la punta más lejos del arquero.
 * `dodge`: si gambetea; `curl`: si sabe darle con comba; `cars`: si se corre cuando viene un auto.
 */
function play(seed: number, { dodge = true, curl = true, cars = true } = {}): { run: PicadoRun; events: PicadoEvent[] } {
  const run = new PicadoRun(seed);
  const events: PicadoEvent[] = [];
  let input = STILL;
  for (let i = 0; run.phase !== 'won' && run.phase !== 'lost'; i++) {
    if (i % 6 === 0) {
      const { ball, car } = run;
      const mine = ball.state === 'mine';
      if (car && cars) {
        const to = run.y < goal.y ? street.top - 12 : street.bottom + 8;
        input = { x: 0, y: Math.abs(to - run.y) < 4 ? 0 : Math.sign(to - run.y), jump: false };
      } else if (mine && run.x > 505 && ball.x < 600) {
        const side = curl ? (run.keeper.y > goal.y ? -1 : 1) : 0;
        input = { x: 1, y: side, jump: true };
      } else {
        const to = mine ? { x: 530, y: goal.y } : ball.state === 'gone' ? run : { x: ball.x + ball.vx * 0.3, y: ball.y + ball.vy * 0.3 };
        let best = Infinity;
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const [x, y] = [Math.cos(a), Math.sin(a)];
          let cost = 0;
          for (let t = 0.1; t < 0.75; t += 0.1) {
            const at = { x: run.x + x * PICADO.run.ball * t, y: run.y + y * PICADO.run.ball * PICADO.run.depth * t };
            const near = (p: { x: number; y: number }, r: number) => Math.max(0, 1 - Math.hypot(p.x - at.x, (p.y - at.y) / PICADO.run.depth) / r);
            for (const p of run.poops) cost += 90 * near(p, 20);
            if (mine && dodge) for (const r of run.rivals) if (r.state !== 'down') cost += 60 * near({ x: r.x + r.vx * t * 0.6, y: r.y + r.vy * t * 0.6 }, 42);
            if (t > 0.6) cost += Math.hypot(to.x - at.x, to.y - at.y);
          }
          if (cost < best) [best, input] = [cost, { x, y, jump: false }];
        }
      }
    }
    events.push(...run.step(DT, input));
    input = { ...input, jump: false };
  }
  if (run.phase === 'won') expectInLimits('picado', run);
  return { run, events };
}
const many = (n: number, how = {}) => Array.from({ length: n }, (_, i) => play(100 + i, how));

/** Solo en la calle, para probar una cosa por vez. */
function alone(seed = 1): PicadoRun {
  const run = new PicadoRun(seed);
  run.rivals.length = run.poops.length = 0;
  return run;
}
const until = (run: PicadoRun, input: PicadoInput, type: PicadoEvent['type'], secs = 4): boolean => {
  for (let i = 0; i < secs / DT; i++) if (run.step(DT, { ...input, jump: input.jump && i === 0 }).some((e) => e.type === type)) return true;
  return false;
};

describe('el picado', () => {
  it('jugando bien casi siempre se gana, pero las tres estrellas cuestan', () => {
    const runs = many(40);
    const won = runs.filter(({ run }) => run.phase === 'won').length;
    const perfect = runs.filter(({ run }) => run.stars === 3).length;
    expect(won).toBeGreaterThanOrEqual(28);
    expect(perfect).toBeGreaterThanOrEqual(12);
    expect(perfect).toBeLessThanOrEqual(32);
    for (const { run, events } of runs) expect(events.filter((e) => e.type === 'goal')).toHaveLength(run.goals);
  });

  it('la gambeta sirve: yendo derecho al arco la sacan mucho más', () => {
    const steals = (dodge: boolean) => many(20, { dodge }).reduce((n, { run }) => n + run.steals / run.time, 0);
    const [dodging, charging] = [steals(true), steals(false)];
    expect(charging, `${charging} contra ${dodging}`).toBeGreaterThan(dodging * 1.3);
  });

  it('la comba sirve: pateando siempre derecho entran muchos menos', () => {
    const rate = (curl: boolean) => {
      const all = many(8, { curl }).flatMap((r) => r.events);
      return all.filter((e) => e.type === 'goal').length / all.filter((e) => e.type === 'shoot').length;
    };
    const [curved, straight] = [rate(true), rate(false)];
    expect(curved).toBeGreaterThan(straight * 1.6);
  });

  it('el que no se corre de los autos se lleva los sustos, y pierde estrellas', () => {
    const runs = many(6, { cars: false }).map((r) => r.run);
    expect(runs.reduce((n, r) => n + r.scares, 0)).toBeGreaterThan(3);
    for (const r of runs) if (r.scares) expect(r.stars).toBeLessThan(3);
  });

  it('sin jugar, llaman a comer', () => {
    const run = new PicadoRun(3);
    for (let i = 0; run.phase !== 'lost' && i < 60 * 200; i++) run.step(DT, STILL);
    expect(run.phase).toBe('lost');
    expect(run.time).toBeCloseTo(PICADO.time, 0);
    expect(run.stars).toBe(0);
  });

  it('el tiro con comba sale abierto y se cierra en el palo elegido', () => {
    for (const y of [-1, 1]) {
      const run = alone();
      run.keeper.y = -500;
      Object.assign(run, { x: 480, y: goal.y });
      Object.assign(run.ball, { x: 491, y: goal.y });
      run.step(DT, { x: 0, y, jump: true });
      let bulge = 0;
      while (run.phase === 'play' && run.ball.x < goal.x) {
        run.keeper.y = -500;
        run.step(DT, STILL);
        bulge = Math.min(bulge, (run.ball.y - goal.y) * y);
      }
      expect(run.goals).toBe(1);
      expect((run.ball.y - goal.y) * y).toBeGreaterThan(12);
      expect(bulge).toBeLessThanOrEqual(0);
    }
  });

  it('si el rival se tira y se cambia de rumbo, pasa de largo', () => {
    const run = alone();
    const [r] = new PicadoRun(1).rivals;
    run.rivals.push(Object.assign(r, { x: 330, y: goal.y, home: { x: 330, y: goal.y } }));
    Object.assign(run, { x: 280, y: goal.y });
    Object.assign(run.ball, { x: 291, y: goal.y });
    let told = false;
    const seen: string[] = [];
    for (let i = 0; i < 90; i++) {
      told ||= r.state === 'tell' || r.state === 'lunge';
      seen.push(...run.step(DT, told ? { x: 0.3, y: 1, jump: false } : { x: 1, y: 0, jump: false }).map((e) => e.type));
      if (r.state === 'down') break;
    }
    expect(seen).toContain('dodge');
    expect(run.ball.state).toBe('mine');
  });

  it('un sorete embarra la pelota, y anda más lenta un rato', () => {
    const run = alone();
    run.poops.push({ x: run.ball.x + 30, y: run.ball.y + 6, look: 0 });
    expect(until(run, { x: 1, y: 0, jump: false }, 'mud', 1)).toBe(true);
    for (let i = 0; i < 60; i++) run.step(DT, { x: 1, y: 0, jump: false });
    expect(run.vx).toBeLessThan(PICADO.run.ball * 0.8);
    for (let i = 0; i < 60 * PICADO.mud.time; i++) run.step(DT, STILL);
    expect(run.ball.mud).toBe(0);
  });

  it('con un auto en la calle el gol no vale, y en la vereda no pasa nada', () => {
    const run = alone();
    const car = { x: 5000, y: PICADO.car.y, dir: -1 as const, wait: 99, look: 0 };
    Object.assign(run, { x: 500, y: goal.y, car });
    Object.assign(run.ball, { x: 511, y: goal.y });
    expect(until(run, { x: 0, y: 1, jump: true }, 'void')).toBe(true);
    expect(run.goals).toBe(0);
    const safe = alone();
    Object.assign(safe, { x: 300, y: street.top - 8, car: { ...car, x: 330, wait: 0 } });
    expect(until(safe, STILL, 'hurt', 2)).toBe(false);
    const caught = alone();
    Object.assign(caught, { x: 300, y: goal.y, car: { ...car, x: 380, wait: 0 } });
    expect(until(caught, STILL, 'hurt', 2)).toBe(true);
    expect(caught.ball.state).toBe('gone');
    expect(until(caught, STILL, 'back', 8)).toBe(true);
  });

  it('avisan con tiempo: desde el medio de la calle se llega a la vereda con la pelota embarrada', () => {
    const { run, mud, car } = PICADO;
    const toSafe = goal.y - street.top;
    expect(toSafe / (run.ball * mud.speed * run.depth)).toBeLessThan(car.warn);
  });
});
