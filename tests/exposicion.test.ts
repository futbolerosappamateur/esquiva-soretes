import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import houses from '../src/data/houses.json';
import { ExposicionRun, MAX_COINS, POSES, type ExpoEvent, type ExpoInput, type Thing } from '../src/exposicion/ExposicionRun';
import { EXPO, EXPO_HOUSES } from '../src/exposicion/exposicionTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const STILL: ExpoInput = { x: 0, y: 0, jump: false };
const KEYS: Record<string, ExpoInput> = { dospatas: { x: 0, y: -1, jump: false }, echado: { x: 0, y: 1, jump: false }, panza: { x: -1, y: 0, jump: false }, pata: { x: 1, y: 0, jump: false } };

/** Lo que haría alguien: mira lo que viene, se acomoda y salta con un poco de error. */
function decide(run: ExposicionRun, off: number, late: number): ExpoInput {
  if (run.phase === 'repeat') return run.clock > 0.35 ? KEYS[run.sequence[run.index]] : STILL;
  if (run.phase !== 'run') return STILL;
  const v = EXPO.speed[run.lap];
  // Lo próximo que importa: el sorete lo pisa quien presenta, que viene atrás.
  const gone = (t: Thing) => t.done || t.x + 12 < (t.kind === 'sorete' ? run.x : run.dogX);
  const next = run.things.find((t) => !gone(t) && t.x - run.dogX < EXPO.gap * 0.95);
  const coin = run.coinSpots.find((c) => !c.taken && c.x > run.dogX && c.x - run.dogX < 90);
  let goal: number = coin && (!next || next.x > coin.x) ? coin.y : EXPO.lane.spots[1];
  let jump = false;
  if (next && !(coin && coin.x < next.x)) {
    if (next.kind === 'gato') goal = next.y < 199 ? EXPO.lane.max : EXPO.lane.min;
    else if (next.kind !== 'valla') goal = next.y;
    if (next.kind === 'valla' || next.kind === 'aro') jump = next.x - run.dogX <= v * (EXPO.jump.time / 2 + off + late);
  }
  return { x: 0, y: Math.abs(goal - run.hand) < 3 ? 0 : Math.sign(goal - run.hand), jump };
}

/** `late`: reflejos; `off`: cuánto le erra al momento del salto; `slip`: cada cuánto se distrae; `forget`: olvida una pose. */
function play(seed: number, { late = 0, off = 0, slip = 0, forget = 0 } = {}): { run: ExposicionRun; events: ExpoEvent[] } {
  const run = new ExposicionRun(seed);
  const rng = new RNG(seed + 9);
  const events: ExpoEvent[] = [];
  const seen: ExpoInput[] = [];
  let [away, error] = [0, 0];
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 200) {
    if (rng.chance(slip * DT)) away = rng.range(0.4, 1);
    away -= DT;
    if (run.air !== null || rng.chance(0.02)) error = rng.range(-off, off);
    let act = decide(run, error, late);
    if (run.phase === 'repeat' && act !== STILL && rng.chance(forget)) act = KEYS[POSES[rng.int(0, 3)]];
    seen.push(act);
    const now = seen.length > late / DT ? seen.shift()! : STILL;
    events.push(...run.step(DT, away > 0 ? STILL : now));
  }
  if (run.phase === 'won') expectInLimits('exposicion', run);
  return { run, events };
}
const seeds = (n: number, from = 1) => Array.from({ length: n }, (_, i) => from + i);
/** Con una sola cosa adelante. */
const only = (thing: Partial<Thing> & Pick<Thing, 'kind'>): ExposicionRun => {
  const run = new ExposicionRun(1);
  run.things.splice(0, run.things.length, { id: 0, x: 400, y: 199, at: [], done: false, ...thing });
  run.coinSpots.splice(0);
  return run;
};
const roll = (run: ExposicionRun, time: number, act: (run: ExposicionRun) => ExpoInput = () => STILL): ExpoEvent[] => {
  const out: ExpoEvent[] = [];
  for (let t = 0; t < time; t += DT) out.push(...run.step(DT, act(run)));
  return out;
};
const types = (events: ExpoEvent[]) => events.map((e) => e.type);

describe('la exposición canina, jugada', () => {
  it('jugando perfecto se llega a las tres notas de diez y a todas las monedas posibles', () => {
    for (const seed of seeds(40)) {
      const { run } = play(seed);
      expect(run.phase, `semilla ${seed}`).toBe('won');
      expect(run.note, `semilla ${seed}: ${run.notes}`).toBe(30);
      expect(run.stars).toBe(3);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
    }
  });

  it('con reflejos de persona se gana casi siempre, y las tres estrellas cuestan', () => {
    const runs = seeds(60).map((s) => play(s, { late: 0.18, off: 0.16, slip: 0.12, forget: 0.06 }).run);
    const won = runs.filter((r) => r.phase === 'won').length;
    const three = runs.filter((r) => r.stars === 3).length;
    expect(won).toBeGreaterThan(50);
    expect(three).toBeLessThan(45);
  });

  it('sin tocar nada no se aprueba, y dura lo que tiene que durar', () => {
    for (const seed of seeds(20)) {
      const run = new ExposicionRun(seed);
      roll(run, 120);
      expect(run.phase).toBe('lost');
      expect(run.stars).toBe(0);
    }
    const { run } = play(3);
    expect(run.time).toBeGreaterThan(60);
    expect(run.time).toBeLessThan(110);
  });

  it('apretar saltar todo el tiempo no alcanza para dos estrellas', () => {
    for (const seed of seeds(20)) {
      const run = new ExposicionRun(seed);
      roll(run, 120, () => ({ x: 0, y: 0, jump: true }));
      expect(run.stars, `semilla ${seed}`).toBeLessThan(2);
    }
  });
});

describe('la exposición canina, por partes', () => {
  it('cada vuelta tiene diez pruebas, arranca con una valla y nunca trae dos gatos seguidos', () => {
    for (const seed of seeds(60)) {
      const { things, coinSpots } = new ExposicionRun(seed);
      expect(things).toHaveLength(30);
      expect(coinSpots).toHaveLength(MAX_COINS);
      expect(things[0].kind).toBe('valla');
      things.forEach((t, i) => {
        if (i % 10) expect(t.x - things[i - 1].x).toBeGreaterThan(140);
        if (i % 10 && t.kind === 'gato') expect(things[i - 1].kind).not.toBe('gato');
        expect(t.x % EXPO.lap).toBeLessThan(EXPO.stop);
      });
    }
  });

  it('las casas de la escena miden justo una vuelta', () => {
    const w = houses as unknown as Record<string, { w: number }>;
    expect(EXPO_HOUSES.reduce((n, id) => n + w[id].w, 0)).toBe(EXPO.lap);
  });

  it('la valla: en el medio del salto vale doble, tarde vale uno, y sin saltar la tira', () => {
    const at = (before: number) => (run: ExposicionRun) => ({ ...STILL, jump: run.things[0].x - run.dogX <= before });
    const v = EXPO.speed[0];
    const perfect = only({ kind: 'valla' });
    expect(roll(perfect, 4, at(v * 0.31))).toContainEqual({ type: 'clear', id: 0, perfect: true });
    expect(perfect.jumpPoints).toBe(2);
    const late = only({ kind: 'valla' });
    expect(roll(late, 4, at(v * 0.12))).toContainEqual({ type: 'clear', id: 0, perfect: false });
    expect(late.jumpPoints).toBe(1);
    expect(types(roll(only({ kind: 'valla' }), 4))).toContain('knock');
  });

  it('el aro sólo cuenta si pasa por adentro', () => {
    const jump = (run: ExposicionRun) => ({ ...STILL, jump: run.things[0].x - run.dogX <= 32 });
    expect(types(roll(only({ kind: 'aro' }), 4, jump))).toContain('clear');
    expect(types(roll(only({ kind: 'aro', y: 178 }), 4, jump))).toContain('miss');
  });

  it('el charco lo ensucia si lo pisa, no si lo salta o pasa por el carril libre', () => {
    const wet = { kind: 'charco' as const, y: 178, at: [199, 220] };
    const run = only(wet);
    expect(types(roll(run, 4))).toContain('dirty');
    expect(run.notes[1]).toBe(9);
    expect(types(roll(only(wet), 4, (r) => ({ ...STILL, jump: r.things[0].x - r.dogX <= 32 })))).not.toContain('dirty');
    expect(types(roll(only(wet), 4, (r) => ({ ...STILL, y: r.hand > 178 ? -1 : 0 })))).not.toContain('dirty');
  });

  it('el sorete lo pisa quien presenta, aunque el caniche salte', () => {
    const run = only({ kind: 'sorete', y: 178, at: [199, 220] });
    expect(types(roll(run, 4, () => ({ ...STILL, jump: true })))).toContain('slip');
    expect(run.notes[1]).toBe(8);
  });

  it('el gato se lo lleva si nadie tira de la correa para el otro lado', () => {
    for (const [y, away] of [[156, 1], [252, -1]]) {
      const lost = only({ kind: 'gato', y });
      expect(types(roll(lost, 5))).toEqual(expect.arrayContaining(['tempt', 'chase']));
      const held = only({ kind: 'gato', y });
      const events = types(roll(held, 5, (r) => ({ ...STILL, y: r.cat ? away : 0 })));
      expect(events).toContain('resist');
      expect(events).not.toContain('chase');
    }
  });

  it('las poses: hay que soltar entre una y otra, y al primer error se termina la pasada', () => {
    const ready = () => {
      const run = new ExposicionRun(5);
      run.things.splice(0);
      while (run.phase !== 'repeat') run.step(DT, STILL);
      run.step(DT, STILL);
      return run;
    };
    const held = ready();
    held.step(DT, KEYS[held.sequence[0]]);
    roll(held, 0.5, (r) => KEYS[r.sequence[0]]);
    expect(held.hits).toBe(1);
    const wrong = ready();
    wrong.step(DT, KEYS[POSES.find((p) => p !== wrong.sequence[0])!]);
    expect(wrong.phase).toBe('bow');
    const slow = ready();
    roll(slow, EXPO.answer + 0.1);
    expect(slow.phase).toBe('bow');
    expect(slow.hits).toBe(0);
  });
});
