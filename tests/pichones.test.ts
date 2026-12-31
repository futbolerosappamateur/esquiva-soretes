import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { esPichon, PichonesRun, programa, proximo, toques, type PichonesEvent, type PichonesInput } from '../src/pichones/PichonesRun';
import { cuantos, MAX_COINS, MAX_POINTS, MIN_TIME, PICHONES, PICHONES_EN_TOTAL, TANDAS } from '../src/pichones/pichonesTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const SEEDS = Array.from({ length: 12 }, (_, i) => i * 37 + 1);

/** Juega la vuelta con quien decide adónde ir. */
function play(seed: number, juega: (run: PichonesRun) => PichonesInput) {
  const run = new PichonesRun(seed);
  const events: PichonesEvent[] = [];
  for (let k = 0; k < 400 / DT && run.phase !== 'won' && run.phase !== 'lost'; k++) events.push(...run.step(DT, juega(run)));
  return { run, events };
}
/** Va adonde toca, con las teclas, y ve lo que viene recién `tarda` segundos antes. */
const conTeclas = (tarda = 9, tiembla = 0) => (run: PichonesRun): PichonesInput => {
  const q = proximo(run);
  if (!q || q.t - run.reloj > tarda) return {};
  const d = q.x + tiembla * Math.sin(run.time * 3) - run.x;
  return Math.abs(d) < 4 ? {} : { move: Math.sign(d) };
};

describe('los pichones saltarines', () => {
  it('en cada tanda salen los que tienen que salir, y siempre se llega de uno al otro con el teclado', () => {
    for (const seed of SEEDS) {
      for (const t of TANDAS) {
        const p = programa(t, new RNG(seed));
        expect(p.filter((v) => esPichon(v.clase))).toHaveLength(cuantos(t));
        expect(p.filter((v) => v.clase === 'moneda')).toHaveLength(t.monedas);
        expect(p.filter((v) => v.clase === 'sorete')).toHaveLength(t.soretes);
        const hay = p.filter((v) => esPichon(v.clase)).flatMap(toques).sort((a, b) => a.t - b.t);
        hay.forEach((q, i) => {
          for (const h of hay.slice(i + 1)) if (h.x !== q.x) expect(h.t - q.t, `${t.name} ${seed}`).toBeGreaterThanOrEqual(Math.abs(h.x - q.x) / PICHONES.corre + t.sobra - 1e-9);
        });
        for (const v of p) expect(v.sale, `${t.name} ${seed}`).toBeGreaterThan(0);
      }
    }
  });

  it('atajados los tres rebotes, el pichón llega al nido; si no, cae y cuesta una vida', () => {
    const run = new PichonesRun(3);
    const [uno] = run.voladores;
    const vistos: PichonesEvent[] = [];
    while (run.voladores.includes(uno)) vistos.push(...run.step(DT, { target: toques(uno)[Math.min(uno.salto, 2)].x }).filter((e) => 'id' in e && e.id === uno.id));
    expect(vistos.map((e) => e.type)).toEqual(['jump', 'bounce', 'bounce', 'bounce', 'saved']);
    expect(run.salvados).toBe(1);
    const otro = new PichonesRun(3);
    while (otro.vidas === PICHONES.vidas) otro.step(DT, { target: PICHONES.hasta });
    expect(otro.salvados).toBe(0);
    expect(otro.tropiezos).toBe(1);
  });

  it('los vuelos no pegan saltos: cada tramo empieza donde terminó el otro', () => {
    const run = new PichonesRun(8);
    const [uno] = run.voladores;
    let antes: { x: number; y: number } | null = null;
    while (run.voladores.includes(uno)) {
      run.step(DT, { target: toques(uno)[Math.min(uno.salto, 2)].x });
      if (!run.voladores.includes(uno) || uno.sale > run.reloj) continue;
      const p = run.where(uno);
      if (antes) expect(Math.hypot(p.x - antes.x, p.y - antes.y)).toBeLessThan(8);
      antes = p;
    }
  });

  it('atajar un sorete también cuesta una vida, y dejarlo pasar no', () => {
    const { events } = play(5, conTeclas());
    const cuenta = (t: string) => events.filter((e) => e.type === t).length;
    expect(cuenta('miss') + cuenta('splat')).toBe(TANDAS.reduce((n, t) => n + t.soretes, 0));
    const run = new PichonesRun(5);
    run.voladores = [{ id: 0, clase: 'sorete', sale: 0, lugar: 1, salto: 0 }];
    const out: PichonesEvent[] = [];
    while (run.phase === 'play') out.push(...run.step(DT, { target: PICHONES.lugares[1] }));
    expect(out.map((e) => e.type)).toEqual(['splat', 'clear']);
    expect(run.tropiezos).toBe(1);
  });

  it('jugando bien con el teclado se salvan todos, y la vuelta entra en los límites del servidor', () => {
    for (const seed of SEEDS) {
      const { run } = play(seed, conTeclas());
      expect(run.phase, String(seed)).toBe('won');
      expect(run.salvados, String(seed)).toBe(PICHONES_EN_TOTAL);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
      expectInLimits('pichones', run);
    }
  });

  it('distraído cuesta estrellas, y quedarse quieto pierde', () => {
    const lentos = SEEDS.map((s) => play(s, conTeclas(0.24, 14)).run);
    expect(lentos.filter((r) => r.stars === 3).length).toBeLessThan(SEEDS.length / 2);
    const { run } = play(2, () => ({}));
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });
});
