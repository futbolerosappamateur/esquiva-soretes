import { describe, expect, it } from 'vitest';
import { ColadosRun, type ColadosEvent } from '../src/colados/ColadosRun';
import { JUEGO, MAX_COINS, MAX_POINTS, MIN_TIME, type Quien } from '../src/colados/coladosTuning';
import { RNG } from '../src/core/rng';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const over = (run: ColadosRun) => run.phase === 'won' || run.phase === 'lost';

/** Alguien que tarda `lag` en ver a cada uno y llegar, y que a veces (`torpe`) no mira bien a quién le pega. */
function play(seed: number, lag: number, torpe: number) {
  const run = new ColadosRun(seed);
  const rng = new RNG(seed * 91 + 3);
  let next = 0;
  let mira: { caja: number; va: boolean } | null = null;
  while (!over(run)) {
    const golpes: number[] = [];
    if (run.time >= next) {
      if (mira) {
        if (mira.va) golpes.push(mira.caja);
        mira = null;
        next = run.time + 0.05;
      } else {
        // El que hace más que asomó, primero.
        const vistos = run.cajas.flatMap((v, i) => (v && v.pum < 0 && v.t > 0.05 && v.t < v.queda ? [{ v, i }] : [])).filter(({ v }) => (v.quien !== 'nena' && v.quien !== 'gato') || rng.next() < torpe * 0.02);
        const goal = vistos.sort((a, b) => b.v.t / b.v.queda - a.v.t / a.v.queda)[0];
        if (goal) {
          mira = { caja: rng.next() < torpe * 0.3 ? rng.int(0, 8) : goal.i, va: true };
          next = run.time + lag * (0.7 + rng.next() * 0.6);
        }
      }
    }
    run.step(DT, golpes);
  }
  return run;
}

/** Una vuelta con uno solo, recién asomado en la caja 4. */
function solo(quien: Quien) {
  const run = new ColadosRun(1);
  run.faltan = [];
  run.cajas[4] = { quien, t: 0.2, queda: 2, gorro: quien === 'bonete', pum: -1 };
  return run;
}
const pasa = (run: ColadosRun, t: number) => {
  const out: ColadosEvent[] = [];
  for (let k = 0; k < t / DT; k++) out.push(...run.step(DT));
  return out;
};

describe('los colados del cumple', () => {
  it('un martillazo saca al colado, y el dorado deja una moneda', () => {
    const run = solo('sorete');
    expect(run.step(DT, [4])[0]).toEqual({ type: 'hit', caja: 4, quien: 'sorete', rapido: true });
    expect(pasa(run, 0.5).some((e) => e.type === 'bite')).toBe(false);
    expect(run.porciones).toBe(JUEGO.porciones);
    const oro = solo('oro');
    oro.step(DT, [4]);
    expect(oro.coins).toBe(1);
  });

  it('al del bonete hay que darle dos veces', () => {
    const run = solo('bonete');
    expect(run.step(DT, [4])[0]).toEqual({ type: 'hat', caja: 4 });
    expect(run.step(DT, [4])).toEqual([]);
    pasa(run, JUEGO.martillo);
    expect(run.step(DT, [4])[0]).toMatchObject({ type: 'hit', quien: 'bonete' });
  });

  it('el que nadie saca se come una porción; el dorado y los invitados se van sin comer', () => {
    const run = solo('sorete');
    expect(pasa(run, 2.2).filter((e) => e.type === 'bite')).toHaveLength(1);
    expect(run.porciones).toBe(JUEGO.porciones - 1);
    for (const quien of ['oro', 'nena', 'gato'] as const) {
      const r = solo(quien);
      expect(pasa(r, 2.2).filter((e) => e.type === 'gone')).toHaveLength(1);
      expect(r.porciones).toBe(JUEGO.porciones);
    }
  });

  it('pegarle a un invitado cuesta una porción, y errarle a la caja frena el martillo', () => {
    const run = solo('gato');
    expect(run.step(DT, [4])[0]).toEqual({ type: 'friend', caja: 4, quien: 'gato' });
    expect(run.porciones).toBe(JUEGO.porciones - 1);
    const aire = solo('sorete');
    expect(aire.step(DT, [0])[0]).toEqual({ type: 'miss', caja: 0 });
    expect(aire.step(DT, [4])).toEqual([]);
    pasa(aire, JUEGO.alAire);
    expect(aire.step(DT, [4])[0]).toMatchObject({ type: 'hit' });
  });

  it('con buenos reflejos sale redondo, y sin pasarse de los topes', () => {
    const runs = seeds(24).map((s) => play(s, 0.3, 0));
    console.log('bien', runs.map((r) => `${r.stars}/${r.perdidas}/${r.coins}/${Math.round(r.time)}/${r.score}`).join(' '));
    expect(runs.filter((r) => r.stars === 3).length).toBeGreaterThan(20);
    expect(runs.some((r) => r.coins === MAX_COINS)).toBe(true);
    for (const r of runs) {
      expect(r.score).toBeLessThanOrEqual(MAX_POINTS);
      expect(r.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('colados', r);
    }
  });

  it('distraerse se paga, y pegar a lo loco no sirve', () => {
    const nota = (l: ColadosRun[]) => l.reduce((n, r) => n + r.stars, 0) / l.length;
    const medio = seeds(24).map((s) => play(s, 0.48, 0.3));
    const mal = seeds(24).map((s) => play(s, 0.75, 1));
    const loco = seeds(24).map((s) => {
      const run = new ColadosRun(s);
      for (let k = 0; !over(run); k++) run.step(DT, [Math.floor(k / 9) % 9]);
      return run;
    });
    for (const [n, l] of [['medio', medio], ['mal', mal], ['loco', loco]] as const) console.log(n, l.map((r) => `${r.phase === 'won' ? r.stars : 'x' + r.ronda}/${r.perdidas}`).join(' '));
    expect(nota(medio)).toBeGreaterThan(1.3);
    expect(nota(medio)).toBeGreaterThan(nota(mal) + 0.5);
    expect(nota(loco)).toBeLessThan(0.3);
    // Las perdidas terminan antes, y no van al ranking.
    for (const r of [...medio, ...mal, ...loco]) if (r.phase === 'won') expectInLimits('colados', r);
  });

  it('entre rondas traen más torta, pero lo perdido queda anotado', () => {
    const run = new ColadosRun(3);
    Object.assign(run, { faltan: [], porciones: 5, perdidas: 3 });
    pasa(run, JUEGO.rest + 0.1);
    expect([run.ronda, run.porciones, run.perdidas]).toEqual([1, 7, 3]);
  });

  it('sin hacer nada, se comen toda la torta', () => {
    const run = new ColadosRun(5);
    pasa(run, 60);
    expect(run.phase).toBe('lost');
    expect(run.porciones).toBe(0);
    expect(run.stars).toBe(0);
  });
});
