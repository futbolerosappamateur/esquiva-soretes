import { describe, expect, it } from 'vitest';
import { GatoRun, type GatoEvent, type GatoInput, type Spot } from '../src/gato/GatoRun';
import { GATO } from '../src/gato/gatoTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const { jump, run: RUN, half } = GATO;

/** El robot: del apoyo donde está, salta al que sigue. `every`: cada cuánto decide; `sloppy`: cuánto le erra al lugar (u). */
function play(seed: number, { every = 0.1, sloppy = 4, pots = true } = {}): { run: GatoRun; events: GatoEvent[] } {
  const run = new GatoRun(seed);
  const events: GatoEvent[] = [];
  let input: GatoInput = { x: 0, jump: false };
  let miss = 0;
  let target: Spot | null = run.path[0];
  for (let i = 0; run.phase === 'climb' && i < 60 * 200; i++) {
    if (i % Math.round(every / DT) === 0) {
      if (run.on) target = run.path.find((s) => s.h > run.h + 2) ?? null;
      const goal = target ? target.x + (target.kind === 'andamio' ? 12 * Math.cos(run.time * GATO.swing.speed + target.id) : 0) : run.x;
      const wide = target ? half[target.kind] : 40;
      const dx = goal + miss - run.x;
      input = { x: Math.abs(dx) < 4 ? 0 : clamp(dx / 14), jump: false };
      const danger = pots && run.pots.find((p) => Math.abs(p.x - run.x) < 24 && p.h > run.h && (p.warn < 0.5));
      if (run.on) {
        const from = run.on === 'patio' ? { x: run.x, half: 200 } : { x: run.on.x, half: half[run.on.kind] };
        const edge = Math.max(0, Math.abs(goal - run.x) - wide);
        // Al borde del apoyo, si todavía no llega.
        const room = Math.sign(dx) * (from.x - run.x) + from.half - 3;
        input.jump = edge < 40 || room < 4;
        if (danger && !input.jump) input.x = danger.x > run.x ? -1 : 1;
        if (input.jump) miss = Math.sin(i * 12.9898 + seed) * sloppy;
      }
    }
    const fresh = run.step(DT, input);
    events.push(...fresh);
    // La soga ya lo mandó para arriba: apunta al que sigue.
    if (fresh.some((e) => e.type === 'bounce')) target = run.path.find((p) => p.h > run.h + 2) ?? null;
    input = { ...input, jump: false };
  }
  if (run.phase === 'won') expectInLimits('gato', run);
  return { run, events };
}
const clamp = (v: number): number => Math.max(-1, Math.min(1, v));
const many = (n: number, how = {}) => Array.from({ length: n }, (_, i) => play(300 + i, how).run);
const share = (runs: GatoRun[], ok: (r: GatoRun) => boolean): number => runs.filter(ok).length / runs.length;

describe('el gato de la azotea', () => {
  it('todos los edificios se pueden subir: cada apoyo se alcanza desde el anterior', () => {
    for (let seed = 0; seed < 200; seed++) {
      const { path } = new GatoRun(seed);
      expect(path.length).toBeGreaterThan(18);
      path.forEach((s, i) => {
        const prev = i ? path[i - 1] : { kind: 'balcon' as const, home: 120, h: 0 };
        const v = prev.kind === 'soga' ? GATO.bounce : jump.speed;
        const up = s.h - prev.h;
        expect(up, `${seed}/${i}`).toBeLessThan((v * v) / (2 * jump.gravity) - 6);
        // Lo que da el salto de costado hasta volver a esa altura.
        const air = (v + Math.sqrt(v * v - 2 * jump.gravity * up)) / jump.gravity;
        if (i) expect(Math.abs(s.home - prev.home) - half[s.kind] - half[prev.kind], `${seed}/${i}`).toBeLessThan(RUN.speed * air * 0.7);
      });
      // Y del último, a la azotea.
      const last = path[path.length - 1];
      expect(GATO.top - last.h).toBeLessThan(((last.kind === 'soga' ? GATO.bounce : jump.speed) ** 2) / (2 * jump.gravity) - 2);
    }
  });

  it('con reflejos de persona se rescata casi siempre, y las tres estrellas cuestan', () => {
    const runs = many(40, { every: 0.2, sloppy: 14 });
    const won = share(runs, (r) => r.phase === 'won');
    expect(won).toBeGreaterThanOrEqual(0.7);
    const perfect = share(runs, (r) => r.stars === 3);
    expect(perfect).toBeGreaterThanOrEqual(0.15);
    expect(perfect).toBeLessThanOrEqual(0.85);
  });

  it('quedándose quieto se larga la tormenta', () => {
    const run = new GatoRun(4);
    const seen: string[] = [];
    for (let i = 0; i < 60 * (GATO.time + 2); i++) seen.push(...run.step(DT, { x: 0, jump: false }).map((e) => e.type));
    expect(run.phase).toBe('lost');
    expect(seen.filter((t) => t === 'late')).toHaveLength(1);
    expect(run.stars).toBe(0);
  });

  /** Un edificio vacío, con lo que se le ponga. */
  const empty = (kind: Spot['kind']): { run: GatoRun; spot: Spot } => {
    const run = new GatoRun(1);
    const spot: Spot = { id: 900, kind, x: 200, home: 200, h: 100, worn: 0, gone: 0 };
    run.spots.length = run.coinSpots.length = 0;
    run.spots.push(spot);
    Object.assign(run, { x: 200, h: 112, on: null, nextPot: 999 });
    return { run, spot };
  };
  const wait = (run: GatoRun, secs: number, input: GatoInput = { x: 0, jump: false }): string[] => {
    const seen: string[] = [];
    for (let i = 0; i < secs / DT; i++) seen.push(...run.step(DT, { ...input, jump: input.jump && i === 0 }).map((e) => e.type));
    return seen;
  };

  it('un balcón se pisa desde arriba y se atraviesa saltando desde abajo', () => {
    const { run } = empty('balcon');
    wait(run, 0.5);
    expect(run.h).toBe(100);
    Object.assign(run, { h: 60, vh: jump.speed, on: null });
    expect(wait(run, 0.9)).toContain('land');
    expect(run.h).toBe(100);
  });

  it('la soga de la ropa rebota sola, y la cornisa floja se cae y vuelve', () => {
    const soga = empty('soga').run;
    expect(wait(soga, 0.6)).toContain('bounce');
    expect(soga.best).toBeGreaterThan(100 + (jump.speed ** 2) / (2 * jump.gravity));
    const { run, spot } = empty('cornisa');
    expect(wait(run, 1.2)).toContain('crumble');
    expect(run.h).toBeLessThan(100);
    expect(spot.gone).toBeGreaterThan(0);
    wait(run, GATO.loose.back);
    expect(spot.gone).toBe(0);
  });

  it('el andamio lleva a quien está encima', () => {
    const { run, spot } = empty('andamio');
    run.step(DT, { x: 0, jump: false });
    run.x = spot.x;
    wait(run, 2);
    expect(run.on).toBe(spot);
    expect(Math.abs(run.x - spot.x)).toBeLessThan(GATO.half.andamio);
  });

  it('el macetazo atonta una sola vez, y se perdona saltar apenas tarde', () => {
    const { run } = empty('balcon');
    wait(run, 0.3);
    run.pots.push(...[0, 1].map((i) => ({ id: 800 + i, look: 0, x: 200, h: 190, warn: i * 0.2, v: 0 })));
    expect(wait(run, 1.2).filter((t) => t === 'hurt')).toHaveLength(1);
    expect(run.hits).toBe(1);
    wait(run, 1);
    run.x = 200 + GATO.half.balcon + 6;
    wait(run, 0.05);
    expect(run.on).toBeNull();
    expect(wait(run, 0.05, { x: 0, jump: true })).toContain('jump');
  });
});
