import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { FrontonRun, type FrontonEvent } from '../src/fronton/FrontonRun';
import { FRONTON, MAX_COINS, MIN_TIME, PIECES, WALLS } from '../src/fronton/frontonTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const STILL = { x: 0, press: false };

/** Alguien que va a buscar la pelota. `eye`: cuánto le erra a dónde cae (u); `react`: lo que tarda en ver (s); `hits`: cada cuánto se acuerda del paletazo. */
function play(seed: number, { eye = 0, react = 0.02, hits = 1 } = {}) {
  const run = new FrontonRun(seed);
  const rng = new RNG(seed + 901);
  const events: FrontonEvent[] = [];
  let [wait, target, off, up, smashes] = [0, 240, 0, true, false];
  while (run.phase !== 'won' && run.phase !== 'lost') {
    wait -= DT;
    if (run.vy < 0) up = true;
    const land = run.landing;
    if (land !== null && up) {
      up = false;
      wait = react;
      off = (rng.next() + rng.next() - 1) * eye;
      smashes = rng.next() < hits;
    }
    // Le pega con la parte de la paleta que la manda a lo que quede sucio más cerca.
    if (land !== null && wait <= 0) target = land + off - spot(run, land);
    const d = target - run.x;
    const press = run.phase === 'serve' ? run.wait < 1.6 : smashes && run.vy > 0 && (FRONTON.court.paddle - run.by) / run.vy < 0.16;
    events.push(...run.step(DT, { x: Math.abs(d) < 3 ? 0 : Math.sign(d), press }));
  }
  return { run, events };
}
/** Con qué parte de la paleta pegarle para que vaya al sorete más a mano. */
function spot(run: FrontonRun, land: number): number {
  const angle = run.pieces.map((p) => Math.atan2(p.x - land, FRONTON.court.paddle - p.y)).sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0;
  return Math.max(-0.8, Math.min(0.8, angle / FRONTON.me.angle)) * FRONTON.me.half;
}
/** La pone en el aire, sin nada más alrededor. */
function toss(run: FrontonRun, o: Partial<FrontonRun>): void {
  Object.assign(run, { phase: 'play', pressed: 9 }, o);
}

describe('el frontón', () => {
  it('las tres paredes entran en la cancha y suman lo que dicen las reglas', () => {
    let n = 0;
    for (const rows of WALLS) {
      rows.forEach((row) => expect(row).toHaveLength(FRONTON.grid.cols));
      expect(FRONTON.grid.y + rows.length * FRONTON.grid.h).toBeLessThan(FRONTON.pigeon.y - 8);
      n += rows.join('').replace(/\./g, '').length;
    }
    expect(n).toBe(PIECES);
  });

  it('la pelota sale para donde pega en la paleta', () => {
    const hit = (d: number) => {
      const run = new FrontonRun(1);
      toss(run, { x: 240, bx: 240 + d, by: 200, vx: 0, vy: 170 });
      for (let i = 0; i < 30; i++) run.step(DT, STILL);
      expect(run.vy).toBeLessThan(0);
      return run.vx;
    };
    expect(hit(-20)).toBeLessThan(-60);
    expect(Math.abs(hit(0))).toBeLessThan(1);
    expect(hit(20)).toBeGreaterThan(60);
  });

  it('un sorete común sale con un pelotazo y uno seco, con dos; con paletazo, de una y sin rebotar', () => {
    const shoot = (hard: boolean, fire: boolean) => {
      const run = new FrontonRun(1);
      const p = { id: 99, x: 240, y: 100, hits: hard ? 2 : 1, hard };
      run.pieces = [p, { id: 100, x: 440, y: 60, hits: 1, hard: false }];
      toss(run, { bx: 240, by: 130, vx: 0, vy: -170, fire });
      const events: FrontonEvent[] = [];
      for (let i = 0; i < 20; i++) events.push(...run.step(DT, STILL));
      return { events: events.map((e) => e.type), up: run.vy < 0 };
    };
    expect(shoot(false, false)).toEqual({ events: ['clean'], up: false });
    expect(shoot(true, false)).toEqual({ events: ['crack'], up: false });
    expect(shoot(true, true)).toEqual({ events: ['clean'], up: true });
  });

  it('el paletazo es apretar justo antes de pegarle; antes de tiempo no vale', () => {
    const hit = (early: number) => {
      const run = new FrontonRun(1);
      toss(run, { x: 240, bx: 240, by: 100, vx: 0, vy: 170 });
      const at = (FRONTON.court.paddle - FRONTON.ball.r - 100) / 170 - early;
      let smash: boolean | null = null;
      for (let t = 0, done = false; smash === null && t < 2; t += DT) {
        const press: boolean = !done && t >= at;
        done ||= press;
        for (const e of run.step(DT, { x: 0, press })) if (e.type === 'paddle') smash = e.smash;
      }
      return smash;
    };
    expect(hit(0.15)).toBe(true);
    expect(hit(0.5)).toBe(false);
  });

  it('si se escapa la pelota se pierde una vida y se vuelve a sacar; con la última, se terminó', () => {
    const run = new FrontonRun(1);
    for (let n = 1; n <= FRONTON.lives; n++) {
      toss(run, { x: 60, bx: 400, by: 230, vx: 0, vy: 170 });
      for (let i = 0; i < 40 && run.phase === 'play'; i++) run.step(DT, STILL);
      expect(run.lives).toBe(FRONTON.lives - n);
      expect(run.phase).toBe(n < FRONTON.lives ? 'serve' : 'lost');
    }
    expect(run.why).toBe('lives');
    expect(run.stars).toBe(0);
  });

  it('la paloma larga lo suyo: si te cae encima, patinás; espantarla da moneda, hasta tres por pared', () => {
    const run = new FrontonRun(1);
    run.drops = [{ x: 240, y: 200 }];
    const types: string[] = [];
    for (let i = 0; i < 40; i++) types.push(...run.step(DT, STILL).map((e) => e.type));
    expect(types).toContain('slip');
    const at = run.x;
    run.step(DT, { x: 1, press: false });
    expect(run.x).toBe(at);
    for (let n = 1; n <= 5; n++) {
      run.pigeon = { x: 240, dir: 1, dropAt: null, gone: false };
      toss(run, { bx: 240, by: FRONTON.pigeon.y, vx: 0, vy: -170 });
      run.step(DT, STILL);
      expect(run.coins).toBe(Math.min(n, FRONTON.pigeon.paid));
    }
  });

  it('jugando bien se gana siempre, con tres estrellas y dentro de los límites del servidor', () => {
    for (const seed of seeds(30)) {
      const { run } = play(seed);
      expect(run.phase).toBe('won');
      expect(run.stars).toBe(3);
      expect(run.cleaned).toBe(PIECES);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('fronton', run);
    }
  });

  it('una persona con sus errores gana la mayoría, y quedarse quieto pierde', () => {
    const human = seeds(100).map((s) => play(s, { eye: 46, react: 0.24, hits: 0.4 }).run);
    const wins = human.filter((r) => r.phase === 'won');
    expect(wins.length).toBeGreaterThanOrEqual(50);
    expect(wins.length).toBeLessThanOrEqual(92);
    for (const seed of seeds(10)) {
      const run = new FrontonRun(seed);
      while (run.phase !== 'won' && run.phase !== 'lost') run.step(DT, STILL);
      expect(run.phase).toBe('lost');
    }
  });
});
