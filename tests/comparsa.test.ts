import { describe, expect, it } from 'vitest';
import { trackFor } from '../src/audio/catalog';
import { buildBars, ComparsaRun, type ComparsaEvent, type Press } from '../src/comparsa/ComparsaRun';
import { BAR_SECS, BARS, COMPARSA, SONG_SECS, STEP_SECS } from '../src/comparsa/comparsaTuning';
import { RNG } from '../src/core/rng';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const PRESS: Record<string, Press> = { mano: 'mano', palo: 'palo', sorete: 'salto' };

/** Ruido parejo de campana, siempre el mismo para la misma semilla. */
function bell(rng: RNG): number {
  return Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next());
}

interface Player {
  /** Cuánto se adelanta o se atrasa (desvío, en segundos). */
  sloppy?: number;
  /** Cuántos se le pasan y cuántos toca con la otra mano. */
  forget?: number;
  swap?: number;
}
function play(seed: number, { sloppy = 0, forget = 0, swap = 0 }: Player = {}): { run: ComparsaRun; events: ComparsaEvent[] } {
  const run = new ComparsaRun(seed);
  const rng = new RNG(seed + 77);
  const plan = run.notes
    .filter((n) => !n.jefe)
    .flatMap((n) => {
      if (rng.chance(forget)) return [];
      const wrong = rng.chance(swap);
      return [{ t: n.t + bell(rng) * sloppy, press: wrong ? (n.kind === 'mano' ? 'palo' : 'mano') : PRESS[n.kind] } as { t: number; press: Press }];
    })
    .sort((a, b) => a.t - b.t);
  const events: ComparsaEvent[] = [];
  while (run.phase === 'play') {
    const now: Press[] = [];
    while (plan.length && plan[0].t <= run.time + DT) now.push(plan.shift()!.press);
    events.push(...run.step(DT, now));
  }
  if (run.phase === 'won') expectInLimits('comparsa', run);
  return { run, events };
}
const many = (n: number, how: Player = {}) => Array.from({ length: n }, (_, i) => play(300 + i, how).run);
const share = (runs: ComparsaRun[], ok: (r: ComparsaRun) => boolean): number => runs.filter(ok).length / runs.length;

describe('la comparsa', () => {
  it('va al tempo de la música de Monserrat', () => {
    for (const key of ['barrio:monserrat', 'comparsa'] as const) {
      const track = trackFor(key);
      expect(track.bpm).toBe(COMPARSA.bpm);
      expect(track.stepsPerBeat).toBe(COMPARSA.stepsPerBeat);
      expect(track.length % COMPARSA.stepsPerBar).toBe(0);
    }
    // El repique es el del jugador: la música le deja el lugar.
    expect(trackFor('comparsa').channels.some((c) => c.inst === 'repique')).toBe(false);
    expect(trackFor('barrio:monserrat').channels.some((c) => c.inst === 'repique')).toBe(true);
  });

  it('todos los recorridos se pueden tocar: hay tiempo entre un toque y otro', () => {
    for (let seed = 0; seed < 300; seed++) {
      const { notes } = new ComparsaRun(seed);
      expect(buildBars(new RNG(seed))).toHaveLength(BARS);
      for (let i = 1; i < notes.length; i++) {
        const [a, b] = [notes[i - 1], notes[i]];
        expect(b.step - a.step, `${seed}: ${a.step}`).toBeGreaterThanOrEqual(a.kind === 'sorete' || b.kind === 'sorete' ? 4 : 2);
      }
      expect(notes.filter((n) => n.coin)).toHaveLength(COMPARSA.coins);
      expect(notes.some((n) => n.coin && n.jefe)).toBe(false);
      expect(notes.filter((n) => n.kind === 'sorete').length).toBeGreaterThanOrEqual(5);
    }
  });

  it('en las llamadas se contesta lo mismo que tocó el jefe', () => {
    for (let seed = 0; seed < 50; seed++) {
      const bars = buildBars(new RNG(seed));
      const calls = bars.flatMap((b, i) => (b.jefe ? [i] : []));
      expect(calls).toHaveLength(8);
      for (const i of calls) {
        expect(bars[i + 1].jefe).toBe(false);
        expect(bars[i + 1].pattern).toBe(bars[i].pattern);
      }
    }
  });

  it('tocando justo se llega con todo: tres estrellas, todas las monedas y la comparsa llena', () => {
    for (const run of many(40)) {
      expect(run.phase).toBe('won');
      expect(run.misses).toBe(0);
      expect(run.accuracy).toBe(1);
      expect(run.stars).toBe(3);
      expect(run.coins).toBe(COMPARSA.coins);
      expect(run.crew).toBe(COMPARSA.crew.max);
      expect(run.best).toBe(run.mine);
      expect(run.time).toBeCloseTo(SONG_SECS, 1);
    }
  });

  it('una persona llega casi siempre, y las tres estrellas cuestan', () => {
    const person = many(80, { sloppy: 0.05, forget: 0.05, swap: 0.03 });
    expect(share(person, (r) => r.phase === 'won')).toBeGreaterThanOrEqual(0.95);
    const beginner = many(80, { sloppy: 0.075, forget: 0.1, swap: 0.06 });
    expect(share(beginner, (r) => r.phase === 'won')).toBeGreaterThanOrEqual(0.7);
    const three = share(person, (r) => r.stars === 3);
    expect(three).toBeGreaterThanOrEqual(0.15);
    expect(three).toBeLessThanOrEqual(0.8);
    expect(share(beginner, (r) => r.stars === 3)).toBeLessThanOrEqual(0.1);
  });

  /** Toca siempre lo mismo, cada tantos segundos, sin mirar. */
  const blind = (seed: number, every: number, what: (i: number) => Press[]): ComparsaRun => {
    const run = new ComparsaRun(seed);
    for (let i = 0, k = 0; run.phase === 'play'; i++) run.step(DT, i % Math.round(every / DT) === 0 ? what(k++) : []);
    return run;
  };

  it('sin tocar, o golpeando cualquier cosa, no se llega', () => {
    for (let seed = 0; seed < 25; seed++) {
      const none = new ComparsaRun(seed);
      const seen: string[] = [];
      while (none.phase === 'play') seen.push(...none.step(DT).map((e) => e.type));
      expect(none.phase).toBe('lost');
      expect(none.time).toBeGreaterThan(10);
      expect(seen.filter((t) => t === 'lost')).toHaveLength(1);
      expect(none.stars).toBe(0);
      expect(blind(seed, 0.1, () => ['mano', 'palo']).phase).toBe('lost');
      expect(blind(seed, 0.12, (i) => [i % 2 ? 'mano' : 'palo']).phase).toBe('lost');
      expect(blind(seed, 0.1, () => ['salto']).phase).toBe('lost');
      expect(blind(seed, STEP_SECS * 4, () => ['mano']).phase).toBe('lost');
    }
  });

  /** Un tema con un solo toque, al segundo uno. */
  const single = (kind: 'mano' | 'palo' | 'sorete'): ComparsaRun => {
    const run = new ComparsaRun(1);
    run.notes.length = 0;
    run.notes.push({ id: 0, kind, step: 7, t: 1, jefe: false, coin: true, state: 'viene' });
    return run;
  };
  const at = (run: ComparsaRun, plan: [number, Press][], until = 2): string[] => {
    const seen: string[] = [];
    const left = [...plan];
    while (run.time < until) {
      const now: Press[] = [];
      while (left.length && left[0][0] <= run.time + DT) now.push(left.shift()![1]);
      seen.push(...run.step(DT, now).flatMap((e) => (e.type === 'miss' ? [e.why] : e.type === 'hit' ? [e.note.state] : e.type === 'aire' ? ['aire'] : [])));
    }
    return seen;
  };

  it('vale el golpe que corresponde, cerca del momento justo', () => {
    expect(at(single('mano'), [[1.03, 'mano']])).toEqual(['justo']);
    expect(at(single('mano'), [[0.9, 'mano']])).toEqual(['bien']);
    expect(at(single('mano'), [[1, 'palo']])).toEqual(['cambiado']);
    expect(at(single('mano'), [[0.6, 'mano']])).toEqual(['aire', 'tarde']);
    expect(at(single('palo'), [])).toEqual(['tarde']);
    const run = single('palo');
    at(run, [[1, 'palo']]);
    expect(run.coins).toBe(1);
  });

  it('el sorete se salta con los dos golpes juntos o con la barra; con uno solo se pisa', () => {
    expect(at(single('sorete'), [[1, 'salto']])).toEqual(['justo']);
    expect(at(single('sorete'), [[0.98, 'mano'], [1.06, 'palo']])).toEqual(['justo']);
    expect(at(single('sorete'), [[1.14, 'palo'], [1.22, 'mano']])).toEqual(['bien']);
    expect(at(single('sorete'), [[1, 'mano']])).toEqual(['pisado']);
    expect(at(single('sorete'), [[1, 'mano'], [1.05, 'mano']])).toEqual(['pisado']);
    expect(at(single('sorete'), [])).toEqual(['pisado']);
  });

  it('al volver de una pausa se perdona lo que venía encima', () => {
    const run = single('mano');
    while (run.time < 0.8) run.step(DT);
    run.forgive();
    expect(at(run, [])).toEqual([]);
    expect(run.misses).toBe(0);
    expect(run.accuracy).toBeLessThan(1);
  });

  it('los vecinos se suman con la alegría y se van si se cae', () => {
    const { events } = play(5);
    const crews = events.flatMap((e) => (e.type === 'crew' ? [e] : []));
    expect(crews.every((e) => e.joined)).toBe(true);
    expect(crews[crews.length - 1].crew).toBe(COMPARSA.crew.max);
    const run = new ComparsaRun(5);
    const gone: boolean[] = [];
    while (run.phase === 'play') for (const e of run.step(DT)) if (e.type === 'crew') gone.push(e.joined);
    expect(gone).toContain(false);
  });

  it('dura poco más de un minuto', () => {
    expect(SONG_SECS).toBeCloseTo(BARS * BAR_SECS, 5);
    expect(SONG_SECS).toBeGreaterThan(60);
    expect(SONG_SECS).toBeLessThan(80);
  });
});
