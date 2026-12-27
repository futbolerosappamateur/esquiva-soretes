import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { stationAt, SubteRun, trackAt, type SubteEvent, type SubteInput } from '../src/subte/SubteRun';
import { GOAL, MAX_COINS, PITCH, SUBTE } from '../src/subte/subteTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: SubteInput = { x: 0, y: 0, jump: false };
const RUN: SubteInput = { x: 1, y: 0, jump: false };
const JUMP: SubteInput = { x: 1, y: 0, jump: true };

const robot = { still: false };
/** Lo que haría alguien: mira lo que viene de frente y lo que tiene adelante en el techo. */
function decide(run: SubteRun, late: number): SubteInput {
  const v = run.speed + SUBTE.run;
  const x = run.x + SUBTE.run * late;
  const u = x % PITCH;
  const edge = SUBTE.cars.length - u;
  const next = (kinds: string[]) => run.hazards.filter((h) => kinds.includes(h.kind) && run.hazardX(h) + SUBTE.hazards[h.kind].length > run.x - 8).map((h) => (run.hazardX(h) - run.x) / v - late)[0] ?? 9;
  const hanging = next(['viga', 'techo']);
  const barrier = next(['valla']);
  const curve = run.curves.map((t) => t - run.time - late).find((t) => t > -SUBTE.curves.time) ?? 9;
  if (run.z > 0) return { x: robot.still ? 0 : 1, y: 0, jump: false };
  if (hanging < 0.13 || curve < 0.08) return DUCK_AT(edge > 12);
  const poop = run.poops.map((p) => p.x - x).find((d) => d > -4) ?? 999;
  const clear = hanging > 0.8 && curve > 0.7;
  const wants = barrier < 0.3 || edge < 9 || (poop < 24 && poop > 0);
  if (!wants) return RUN;
  // Con algo colgando encima no se salta: se espera un poquito.
  if (!clear && barrier > 0.3) return STILL;
  robot.still = barrier < 0.3 && edge > 9 && edge < 54 && edge > 22;
  return robot.still ? { ...STILL, jump: true } : JUMP;
}
const DUCK_AT = (go: boolean): SubteInput => ({ x: go ? 1 : 0, y: 1, jump: false });

/** `late`: reflejos; `slip`: cada cuánto se distrae y sigue de largo. */
function play(seed: number, { late = 0, slip = 0 } = {}): { run: SubteRun; events: SubteEvent[] } {
  const run = new SubteRun(seed);
  const rng = new RNG(seed + 9);
  const events: SubteEvent[] = [];
  const queue: SubteInput[] = Array<SubteInput>(Math.round(late / DT)).fill(STILL);
  let act = STILL;
  let away = 0;
  for (let i = 0; run.phase === 'run'; i++) {
    if (rng.chance(slip * DT)) away = rng.range(0.3, 0.9);
    away -= DT;
    if (away > 0) act = RUN;
    else act = decide(run, late);
    queue.push(act);
    events.push(...run.step(DT, queue.shift()!));
  }
  if (run.phase === 'won') expectInLimits('subte', run);
  return { run, events };
}
const seeds = (n: number, from = 1) => Array.from({ length: n }, (_, i) => from + i);
const types = (events: SubteEvent[]) => events.map((e) => e.type);
/** Un tren sin nada que moleste, salvo lo que se le ponga. */
const only = (over: Partial<Pick<SubteRun, 'hazards' | 'poops' | 'coinSpots' | 'curves' | 'x'>> = {}): SubteRun => Object.assign(new SubteRun(1), { hazards: [], poops: [], coinSpots: [], curves: [], x: 100, ...over });
const roll = (run: SubteRun, time: number, act: (run: SubteRun) => SubteInput): SubteEvent[] => {
  const out: SubteEvent[] = [];
  for (let t = 0; t < time; t += DT) out.push(...run.step(DT, act(run)));
  return out;
};

describe('el último subte, jugado', () => {
  it('jugando muy bien se llega siempre, y casi siempre con tres estrellas', () => {
    const runs = seeds(40).map((s) => play(s).run);
    expect(runs.every((r) => r.phase === 'won' && r.stars >= 2)).toBe(true);
    expect(runs.filter((r) => r.stars === 3).length).toBeGreaterThan(26);
    expect(Math.max(...runs.map((r) => r.coins))).toBeLessThanOrEqual(MAX_COINS);
  });

  it('con reflejos de persona se llega casi siempre, pero las tres estrellas cuestan', () => {
    const runs = seeds(60).map((s) => play(s, { late: 0.12, slip: 0.35 }).run);
    expect(runs.filter((r) => r.phase === 'won').length).toBeGreaterThan(54);
    expect(runs.filter((r) => r.stars === 3).length).toBeLessThan(25);
  });

  it('correr sin mirar, o saltando siempre, no alcanza para tres estrellas', () => {
    for (const act of [RUN, JUMP]) for (const seed of seeds(20)) {
      const run = new SubteRun(seed);
      roll(run, SUBTE.time + 1, () => act);
      expect(run.stars, `semilla ${seed}`).toBeLessThan(3);
    }
  });
});

describe('el último subte, por partes', () => {
  it('nada cuelga en las estaciones, y lo de los techos se puede saltar', () => {
    for (const seed of seeds(60)) {
      const run = new SubteRun(seed);
      for (const h of run.hazards) for (let i = 0; i < SUBTE.stations.count; i++) {
        const s = stationAt(i);
        expect(h.at + SUBTE.hazards[h.kind].length < s || h.at > s + SUBTE.stations.length).toBe(true);
      }
      expect(run.hazards.length).toBeGreaterThan(16);
      expect(run.coinSpots).toHaveLength(MAX_COINS);
      for (const p of run.poops) {
        const u = p.x % PITCH;
        expect(u).toBeGreaterThan(55);
        expect(u).toBeLessThan(SUBTE.cars.length - 55);
      }
    }
  });

  it('todas las estaciones pasan antes de la terminal', () => {
    expect(stationAt(SUBTE.stations.count - 1) + SUBTE.stations.length).toBeLessThan(trackAt(SUBTE.time) + 200);
  });

  it('lo que cuelga se pasa agachado, y lo bajo, saltando', () => {
    const ahead = (kind: 'viga' | 'techo' | 'valla') => only({ hazards: [{ id: 0, kind, at: 300 }] });
    for (const kind of ['viga', 'techo'] as const) {
      expect(types(roll(ahead(kind), 3, () => STILL))).toContain('hit');
      expect(types(roll(ahead(kind), 3, () => ({ ...STILL, y: 1 })))).not.toContain('hit');
    }
    const jump = (run: SubteRun) => ({ ...STILL, jump: run.hazardX(run.hazards[0]) - run.x < 40 });
    expect(types(roll(ahead('valla'), 3, () => ({ ...STILL, y: 1 })))).toContain('hit');
    expect(types(roll(ahead('valla'), 2, jump))).not.toContain('hit');
    expect(types(roll(ahead('viga'), 2, jump))).toContain('hit');
  });

  it('entre dos vagones hay que saltar: si no, queda colgando y vuelve al de atrás', () => {
    const run = only({ x: 200 });
    expect(types(roll(run, 1, () => RUN))).toContain('fall');
    expect(run.car).toBe(0);
    expect(types(roll(run, 1.5, () => STILL))).toContain('climb');
    const over = only({ x: 200 });
    expect(types(roll(over, 1.6, (r) => ({ ...RUN, jump: r.x > 240 })))).not.toContain('fall');
    expect(over.car).toBe(1);
  });

  it('la curva avisa y tira para atrás, menos a quien va agachado', () => {
    const push = only({ x: 200, curves: [2] });
    const events = types(roll(push, 3.5, () => STILL));
    expect(events.indexOf('warn')).toBeLessThan(events.indexOf('curve'));
    expect(push.x).toBeLessThan(80);
    const held = only({ x: 200, curves: [2] });
    roll(held, 3.5, () => ({ ...STILL, y: 1 }));
    expect(held.x).toBe(200);
  });

  it('el sorete frena, y no se pisa dos veces', () => {
    const run = only({ poops: [{ id: 0, x: 130, z: 0 }] });
    expect(types(roll(run, 1.5, () => RUN)).filter((t) => t === 'slip')).toHaveLength(1);
  });

  it('se gana al llegar a la tapa de la cabina, y se pierde en la terminal', () => {
    const run = only({ x: GOAL - 20 });
    expect(types(roll(run, 1, () => RUN))).toContain('win');
    const late = only();
    expect(types(roll(late, SUBTE.time + 0.5, () => STILL))).toContain('late');
    expect(late.stars).toBe(0);
  });
});
