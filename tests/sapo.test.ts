import { describe, expect, it } from 'vitest';
import { SapoRun, type SapoEvent } from '../src/sapo/SapoRun';
import { SAPO, THROWS, type Hole } from '../src/sapo/sapoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const hole = (id: string): Hole => SAPO.holes.find((h) => h.id === id)!;
const over = (r: SapoRun): boolean => r.phase === 'won' || r.phase === 'lost';

const dice = (seed: number): (() => number) => {
  let n = seed;
  return () => ((Math.sin((n += 1.37) * 12.9898) * 43758.5453) % 1);
};

/** El robot le tira a `want`. `hand`: cuánto le erra de costado; `late`: a la fuerza (s). */
function play(seed: number, want: (r: SapoRun) => Hole, { hand = 0, late = 0 } = {}): { run: SapoRun; events: SapoEvent[] } {
  const run = new SapoRun(seed);
  const events: SapoEvent[] = [];
  const err = dice(seed);
  let [offX, offT] = [err() * hand, err() * late];
  for (let i = 0; !over(run) && i < 120 * 600; i++) {
    let [x, press] = [0, false];
    const h = want(run);
    if (run.phase === 'aim') {
      const gap = h.x + offX - run.aim;
      if (Math.abs(gap) < 0.01) press = true;
      else x = Math.sign(gap);
    } else if (run.phase === 'power') {
      // Lo que falta para que el aro pase por el agujero, a la ida o a la vuelta.
      const speed = (SAPO.power.to - SAPO.power.from) / SAPO.power.secs[run.round];
      press = Math.abs(run.mark.d - h.d - offT * speed) < speed * DT && Math.abs(run.mark.x - h.x) < h.r * 0.9 + Math.abs(offX);
    }
    const seen = run.step(DT, { x, press });
    if (seen.some((e) => e.type === 'throw')) [offX, offT] = [err() * hand, err() * late];
    events.push(...seen);
  }
  if (run.phase === 'won') expectInLimits('sapo', run);
  return { run, events };
}
const many = (n: number, want: (r: SapoRun) => Hole, how = {}) => Array.from({ length: n }, (_, i) => play(700 + i, want, how).run);
const share = (runs: SapoRun[], ok: (r: SapoRun) => boolean): number => runs.filter(ok).length / runs.length;
const table = (runs: SapoRun[]) => runs.map((r) => `${r.points.yo}-${r.points.ella}/${Math.round(r.time)}`).join(' ');

const alSapo = () => hole('sapo');
/** A lo seguro: los de veinte, salvo el del sorete. */
const facil = (r: SapoRun) => (r.sorete.hole.id === 'b1' && !r.sorete.done ? hole('b2') : hole('b1'));

/** Al molinete, esperando que el aspa lo deje pasar, y al sapo cuando se va perdiendo. */
const medio = (r: SapoRun) => hole(r.points.yo < r.points.ella ? 'sapo' : 'molinete');

describe('el sapo', () => {
  it('con pulso de campeón se gana siempre y con tres estrellas', () => {
    const runs = many(40, alSapo);
    expect(share(runs, (r) => r.stars === 3), table(runs)).toBeGreaterThanOrEqual(0.9);
  });

  it('con pulso de persona es un partido, y las tres estrellas cuestan', () => {
    for (const [want, least] of [[alSapo, 0.5], [medio, 0.4]] as const) {
      const runs = many(150, want, { hand: 0.09, late: 0.12 });
      expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeGreaterThanOrEqual(least);
      expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeLessThanOrEqual(0.9);
      expect(share(runs, (r) => r.stars === 3), table(runs)).toBeLessThanOrEqual(0.35);
    }
  });

  it('a lo seguro no alcanza: hay que animarse', () => {
    const [seguro, sapo] = [facil, alSapo].map((want) => share(many(150, want, { hand: 0.09, late: 0.12 }), (r) => r.phase === 'won'));
    expect(seguro).toBeLessThan(sapo);
    expect(seguro).toBeGreaterThan(0.05);
  });

  it('tirando a cualquier lado se pierde casi siempre', () => {
    const runs = many(80, alSapo, { hand: 0.9, late: 0.8 });
    expect(share(runs, (r) => r.phase === 'won'), table(runs)).toBeLessThanOrEqual(0.2);
  });

  it('sin tocar nada tira sola, y el partido termina con todos los tejos', () => {
    const run = new SapoRun(3);
    let thrown = 0;
    for (let i = 0; !over(run) && i < 120 * 900; i++) thrown += run.step(DT, { x: 0, press: false }).filter((e) => e.type === 'throw').length;
    expect(over(run)).toBe(true);
    expect(thrown).toBe(THROWS * 2);
  });

  /** Hace caer un tejo mío justo ahí. */
  const drop = (run: SapoRun, x: number, d: number): SapoEvent[] => {
    Object.assign(run, { phase: 'swing', turn: 'yo', wait: 0, target: { x, d } });
    const seen: SapoEvent[] = [];
    for (let i = 0; i < 240 && run.phase !== 'rest'; i++) seen.push(...run.step(DT, { x: 0, press: false }));
    return seen;
  };

  const last = (events: SapoEvent[]): SapoEvent | undefined => events[events.length - 1];

  it('cada agujero paga lo suyo, y el sapo es el que más', () => {
    for (const h of SAPO.holes) {
      const run = new SapoRun(1);
      if (run.sorete.hole === h) run.sorete.done = true;
      if (h.kind === 'molinete') run.time = SAPO.molinete.secs[0] * 4 - SAPO.fly;
      expect(last(drop(run, h.x, h.d)), h.id).toMatchObject({ type: 'hole', points: h.points });
      expect(run.points.yo).toBe(h.points);
    }
    expect(Math.max(...SAPO.holes.map((h) => h.points))).toBe(hole('sapo').points);
  });

  it('el aspa cerrada y la boca cerrada lo rebotan', () => {
    const a = new SapoRun(1);
    a.time = SAPO.molinete.secs[0] * 4.8 - SAPO.fly;
    expect(last(drop(a, 0, hole('molinete').d))?.type).toBe('vane');
    const b = new SapoRun(1);
    b.round = 2;
    b.time = SAPO.mouth.open + 0.4 - SAPO.fly;
    expect(last(drop(b, 0, hole('sapo').d))?.type).toBe('shut');
    expect(a.points.yo + b.points.yo).toBe(0);
  });

  it('el sorete resta una vez y después el agujero queda libre; el total nunca baja de cero', () => {
    const run = new SapoRun(1);
    const h = run.sorete.hole;
    expect(last(drop(run, h.x, h.d))?.type).toBe('sorete');
    expect(run.points.yo).toBe(0);
    expect(last(drop(run, h.x, h.d))?.type).toBe('hole');
    expect(run.points.yo).toBe(h.points);
  });

  it('el gato manotea el tejo que le cae encima, y resbalando se puede embocar de suerte', () => {
    const run = new SapoRun(1);
    run.cat = { x: 0.1, dir: 1, sit: 9 };
    expect(last(drop(run, 0.1, SAPO.cat.d))?.type).toBe('cat');
    const h = SAPO.holes.find((o) => o.kind === 'hoyo' && o !== run.sorete.hole)!;
    run.cat = null;
    expect(drop(run, h.x, h.d - h.rd - 0.02).map((e) => e.type)).toEqual(['throw', 'land', 'hole']);
  });
});
