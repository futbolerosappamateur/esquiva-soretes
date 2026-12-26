import { describe, expect, it } from 'vitest';
import { CaminitoRun, type CaminitoEvent, type CaminitoInput, type Cell } from '../src/caminito/CaminitoRun';
import { CAMINITO, MAX_COINS, NEED, colX } from '../src/caminito/caminitoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const { floors, roller } = CAMINITO;

/** Cuánto hay que andar hasta un lugar: a ojo, para elegir el más cerca. */
const far = (run: CaminitoRun, x: number, floor: number): number => Math.abs(run.x - x) + 110 * Math.abs(run.floor - floor);
const nearest = <T>(list: T[], cost: (t: T) => number): T | undefined => [...list].sort((a, b) => cost(a) - cost(b))[0];

/** Adónde conviene ir: una chapa del color que lleva, o el tacho del color que más falta. */
function goal(run: CaminitoRun): { x: number; floor: number } {
  const todo = run.front.cells.filter((c) => c.paint < 1);
  const mine = nearest(todo.filter((c) => c.color === run.brush?.color), (c) => far(run, c.x, c.floor));
  if (mine) return mine;
  const count = (color: string) => todo.filter((c) => c.color === color).length;
  const can = nearest(run.front.cans.filter((c) => count(c.color)), (c) => far(run, c.x, 0) - 60 * Math.min(roller.coats, count(c.color)))!;
  return { x: can.x, floor: 0 };
}

function drive(run: CaminitoRun, to: { x: number; floor: number }, look: number, lastY = 0, near = 4): CaminitoInput {
  let { x } = to;
  let y = 0;
  if (to.floor < run.floor && Math.abs(to.x - run.x) < 12) y = lastY > 0 ? 0 : 1;
  else if (to.floor > run.floor) {
    x = nearest(run.front.up[run.floor], (v) => Math.abs(v - run.x) + Math.abs(v - to.x) * 0.5)!;
    if (Math.abs(x - run.x) < near + 2) y = -1;
  }
  const gap = x - run.x;
  // Si le cae algo de una paloma, se corre.
  const drop = run.drops.find((d) => Math.abs(d.x - run.x) < 14 && d.y < run.y - 30);
  // Una pelota: se la espera quieto y se la salta.
  const ball = run.floor === 0 ? run.balls.find((b) => b.warn <= 0 && (run.x - b.x) * b.dir > 0 && Math.abs(b.x - run.x) < 44) : undefined;
  if (ball) return { x: 0, y: 0, jump: Math.abs(ball.x - run.x) < 27 };
  const dir = drop ? (run.x >= drop.x ? 1 : -1) : Math.abs(gap) < near ? 0 : Math.sign(gap);
  const ahead = (v: number, reach: number): boolean => dir !== 0 && (v - run.x) * dir > 0 && Math.abs(v - run.x) < reach;
  const jump =
    run.front.soretes.some((s) => !s.done && s.floor === run.floor && ahead(s.x, look)) ||
    run.front.gaps.some((g) => g.floor === run.floor && ahead(g.x, look + 2));
  return { x: y ? 0 : dir, y, jump };
}

/** El robot. `every`: cada cuánto decide; `lazy`: qué parte del tiempo se queda mirando; `look`: a qué distancia salta. */
function play(seed: number, { every = 0.05, lazy = 0, look = 20 } = {}): { run: CaminitoRun; events: CaminitoEvent[] } {
  const run = new CaminitoRun(seed);
  const events: CaminitoEvent[] = [];
  let input: CaminitoInput = { x: 0, y: 0, jump: false };
  for (let i = 0; run.phase !== 'won' && run.phase !== 'lost' && i < 60 * 300; i++) {
    if (run.phase === 'paint' && i % Math.round(every / DT) === 0) {
      const idle = Math.abs(Math.sin(Math.floor(i / 50) * 12.9898 + seed) * 43758.5) % 1 < lazy;
      input = idle ? { x: 0, y: 0, jump: false } : drive(run, goal(run), look, input.y, 2 + every * 40);
    }
    events.push(...run.step(DT, input));
  }
  if (run.phase === 'won') expectInLimits('caminito', run);
  return { run, events };
}
const many = (n: number, how = {}) => Array.from({ length: n }, (_, i) => play(700 + i, how).run);
const share = (runs: CaminitoRun[], ok: (r: CaminitoRun) => boolean): number => runs.filter(ok).length / runs.length;

describe('pintar Caminito', () => {
  it('todos los frentes se pueden terminar, con tiempo de sobra para las tres estrellas', () => {
    const runs = many(120);
    expect(share(runs, (r) => r.phase === 'won')).toBe(1);
    expect(share(runs, (r) => r.stars === 3)).toBeGreaterThanOrEqual(0.9);
  });

  it('con reflejos de persona se llega casi siempre, y las tres estrellas cuestan', () => {
    const calm = many(80, { every: 0.1, lazy: 0.25, look: 24 });
    const slow = many(80, { every: 0.13, lazy: 0.4, look: 28 });
    expect(share(calm, (r) => r.phase === 'won')).toBeGreaterThanOrEqual(0.9);
    expect(share(calm, (r) => r.stars === 3)).toBeLessThanOrEqual(0.6);
    expect(share(slow, (r) => r.phase === 'won')).toBeGreaterThanOrEqual(0.5);
  });

  it('sin tocar nada llegan los turistas y está todo gris', () => {
    const run = new CaminitoRun(3);
    const seen: string[] = [];
    while (run.phase === 'paint') seen.push(...run.step(DT, { x: 0, y: 0, jump: false }).map((e) => e.type));
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
    expect(seen.filter((t) => t === 'late')).toHaveLength(1);
  });

  it('cada frente pide lo suyo, y tiene un tacho de cada color que pide', () => {
    for (let seed = 0; seed < 60; seed++) {
      const run = new CaminitoRun(seed);
      expect(run.fronts.reduce((n, f) => n + f.cells.filter((c) => c.asked).length, 0)).toBe(NEED);
      run.fronts.forEach((f, i) => {
        const def = CAMINITO.fronts[i];
        expect(f.soretes).toHaveLength(def.soretes);
        expect(f.coins).toHaveLength(def.coins);
        for (const c of f.cells.filter((c) => c.asked)) expect(f.cans.map((k) => k.color)).toContain(c.color);
      });
    }
    expect(MAX_COINS).toBeGreaterThan(CAMINITO.fronts.reduce((n, f) => n + f.coins, 0));
  });

  /** Un frente sin nada que moleste. */
  const calm = (): CaminitoRun => {
    const run = new CaminitoRun(1);
    Object.assign(run, { nextPigeon: 999, nextBall: 999 });
    run.front.soretes.length = 0;
    run.front.coins.length = 0;
    return run;
  };
  const wait = (run: CaminitoRun, secs: number, input: Partial<CaminitoInput> = {}): string[] => {
    const seen: string[] = [];
    for (let i = 0; i < Math.round(secs / DT); i++) seen.push(...run.step(DT, { x: 0, y: 0, jump: false, ...input }).map((e) => e.type));
    return seen;
  };
  const asked = (run: CaminitoRun): Cell => run.front.cells.find((c) => c.asked)!;
  const load = (run: CaminitoRun, c: Cell): void => {
    Object.assign(run, { x: c.x, floor: c.floor, y: floors[c.floor], brush: { color: c.color, coats: roller.coats, dry: roller.dry } });
  };

  it('quieto delante de un tacho moja el rodillo, y de pasada no', () => {
    const run = calm();
    const [can] = run.front.cans;
    Object.assign(run, { x: can.x - 30 });
    expect(wait(run, 0.6, { x: 1 })).not.toContain('dip');
    Object.assign(run, { x: can.x });
    expect(wait(run, 0.3)).toEqual(['dip']);
    expect(run.brush).toMatchObject({ color: can.color, coats: roller.coats });
  });

  it('sólo se pinta con el color que pide la chapa, y gasta una mano', () => {
    const run = calm();
    const c = asked(run);
    load(run, c);
    run.brush!.color = run.front.cans.find((k) => k.color !== c.color)!.color;
    expect(wait(run, 1)).toEqual([]);
    expect(c.paint).toBe(0);
    load(run, c);
    expect(wait(run, roller.secs + 0.1)).toEqual(['painted']);
    expect(run.brush!.coats).toBe(roller.coats - 1);
  });

  it('el rodillo se seca', () => {
    const run = calm();
    run.brush = { color: 'rojo', coats: 3, dry: 0.5 };
    expect(wait(run, 0.6)).toEqual(['dry']);
    expect(run.brush).toBeNull();
  });

  it('la paloma arruina lo recién pintado, y lo seco no', () => {
    for (const fresh of [3, 0]) {
      const run = calm();
      const c = asked(run);
      Object.assign(c, { paint: 1, fresh });
      Object.assign(run, { x: colX((c.col + 4) % 8) });
      run.drops.push({ id: 900, col: c.col, x: c.x, y: 60 });
      const seen = wait(run, 1.2);
      expect(seen.includes('spoiled')).toBe(fresh > 0);
      expect(c.paint).toBe(fresh > 0 ? 0 : 1);
    }
  });

  it('saltando debajo de la paloma se la espanta', () => {
    const run = calm();
    Object.assign(run, { x: colX(3), floor: 2, y: floors[2], nextPigeon: 0 });
    wait(run, 0.2);
    expect(run.pigeons).toHaveLength(1);
    expect(wait(run, 0.1, { jump: true })).toContain('scared');
    expect(run.coins).toBe(1);
    expect(wait(run, 2.5)).not.toContain('hit');
  });

  it('pisar un sorete tira la pintura; saltándolo, no pasa nada', () => {
    for (const jump of [false, true]) {
      const run = calm();
      run.brush = { color: 'rojo', coats: 3, dry: 9 };
      run.front.soretes.push({ floor: 0, x: run.x + 22, look: 0, done: false });
      const seen = [...wait(run, DT, { x: 1, jump }), ...wait(run, 0.45, { x: 1 })];
      expect(seen.includes('hit')).toBe(!jump);
      expect(run.brush === null).toBe(!jump);
    }
  });

  it('por el hueco del andamio se cae un piso, sin golpe', () => {
    const run = calm();
    run.front.gaps.push({ floor: 2, x: colX(4) });
    Object.assign(run, { x: colX(4), floor: 2, y: floors[2] });
    expect(wait(run, 1)).toEqual(['land']);
    expect(run.floor).toBe(1);
    expect(run.hits).toBe(0);
  });
});
