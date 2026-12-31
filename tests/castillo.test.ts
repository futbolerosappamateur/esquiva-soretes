import { describe, expect, it } from 'vitest';
import { CastilloRun, cae, vuela, type CastilloEvent, type Quien } from '../src/castillo/CastilloRun';
import { JUEGO, MAX_COINS } from '../src/castillo/castilloTuning';
import { RNG } from '../src/core/rng';
import { expectInLimits } from './especialLimits';

const DT = 1 / 40;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const over = (run: CastilloRun) => run.phase === 'won' || run.phase === 'lost';
const has = (list: CastilloEvent[], type: CastilloEvent['type']) => list.some((e) => e.type === type);

/** La carga justa para pegarle, contando lo que camina mientras se carga y vuela (null: no llega). */
export function apunta(q: Quien): number | null {
  const { cerca, lejos, carga, vuelo, piso } = JUEGO;
  if (!q.alto) {
    const k = (q.x - q.v * vuelo - cerca) / (lejos - cerca + q.v * carga);
    return k > -0.02 && k <= 1 ? Math.max(0, k) : null;
  }
  let best = { k: 0, d: Infinity };
  for (let k = 0; k <= 1; k += 0.02) {
    for (let f = 0.2; f < 1; f += 0.05) {
      const p = vuela(cae(k), f);
      const d = Math.hypot(q.x - q.v * (k * carga + f * vuelo) - p.x, piso - q.alto - p.y);
      if (d < best.d) best = { k, d };
    }
  }
  return best.d < 12 ? best.k : null;
}

/** Alguien que tarda `lag` en decidir y suelta con un error de hasta `falla` segundos; `cuida`: mira que no haya vecinas. */
function play(seed: number, lag: number, falla: number, cuida = true) {
  const run = new CastilloRun(seed);
  const rng = new RNG(seed * 31 + 7);
  let wait = 0;
  let suelta = -1;
  // A quién ya le va una pompa en camino, y hasta cuándo.
  const enCamino = new Map<number, number>();
  while (!over(run)) {
    if (suelta >= 0) {
      suelta -= DT;
      run.step(DT, suelta > 0);
      if (suelta <= 0) {
        suelta = -1;
        wait = JUEGO.recarga + lag * (0.6 + rng.next() * 0.8);
      }
      continue;
    }
    run.step(DT, false);
    wait -= DT;
    if (wait > 0 || run.phase !== 'play') continue;
    const malos = run.quienes.filter((q) => q.tipo !== 'vecina' && q.x < 410).sort((a, b) => a.x / a.v - b.x / b.v);
    if (run.dragona && malos.filter((q) => q.x < 190).length >= 2) run.soplar();
    for (const q of malos) {
      if ((enCamino.get(q.id) ?? 0) > run.time) continue;
      const k = apunta(q);
      if (k === null) continue;
      const t = k * JUEGO.carga + JUEGO.vuelo;
      if (cuida && !q.alto && run.quienes.some((v) => v.tipo === 'vecina' && Math.abs(v.x - v.v * t - cae(k)) < JUEGO.espuma + 6)) continue;
      // Dos pasitos más: el primero apenas arranca la carga, y en el último ya suelta.
      suelta = Math.max(DT, k * JUEGO.carga + 2 * DT + (rng.next() - 0.5) * 2 * falla);
      enCamino.set(q.id, run.time + t + 0.05);
      break;
    }
    if (suelta < 0) wait = 0.1;
  }
  return run;
}

describe('la defensa del castillo', () => {
  it('la pompa sale de la catapulta y cae donde dice la carga', () => {
    expect(vuela(300, 0)).toEqual(JUEGO.boca);
    expect(vuela(300, 1)).toEqual({ x: 300, y: JUEGO.piso });
    expect(vuela(300, 0.5).y).toBeLessThan(JUEGO.boca.y);
    expect(cae(0)).toBe(JUEGO.cerca);
    expect(cae(1)).toBe(JUEGO.lejos);
  });

  it('la carga sube, baja y vuelve a subir mientras se mantiene, y tira al soltar', () => {
    const run = new CastilloRun(1);
    expect(run.carga).toBeNull();
    run.step(DT, true);
    let top = 0;
    for (let t = 0; t < JUEGO.carga; t += DT) {
      run.step(DT, true);
      top = Math.max(top, run.carga!);
    }
    expect(top).toBeGreaterThan(0.97);
    for (let t = 0; t < JUEGO.carga * 0.5; t += DT) run.step(DT, true);
    expect(run.carga!).toBeLessThan(0.6);
    expect(has(run.step(DT, false), 'shot')).toBe(true);
    expect(run.pompas).toHaveLength(1);
    expect(run.carga).toBeNull();
  });

  it('cada oleada trae a todos, empieza con un soldado y termina con quien toca', () => {
    for (const seed of seeds(20)) {
      const run = new CastilloRun(seed);
      const vistos: Quien[] = [];
      while (run.phase === 'play' && vistos.length < 11) {
        run.puerta = JUEGO.aguante;
        run.step(DT, false);
        for (const q of run.quienes) if (!vistos.includes(q)) vistos.push(q);
      }
      expect(vistos).toHaveLength(11);
      expect(vistos[0].tipo).toBe('soldado');
      expect(vistos.filter((q) => q.moneda)).toHaveLength(JUEGO.coins);
      expect(vistos.some((q) => q.tipo === 'vecina' && q.moneda)).toBe(false);
    }
  });

  const con = (tipo: Quien['tipo'], x: number, more: Partial<Quien> = {}) => {
    const run = new CastilloRun(3);
    const t = JUEGO.tipos[tipo];
    const q: Quien = { id: 900, tipo, x, alto: t.alto, hp: t.hp, v: 0, moneda: false, mojada: false, ...more };
    run.quienes = [q];
    return { run, q };
  };
  const cayendo = (run: CastilloRun, a: number) => {
    const out: CastilloEvent[] = [];
    run.pompas = [{ id: 901, a, t: 0 }];
    for (let t = 0; t < JUEGO.vuelo + 0.1; t += DT) out.push(...run.step(DT, false));
    return out;
  };

  it('el del paraguas aguanta uno, y retrocede', () => {
    const { run, q } = con('paraguas', 300);
    expect(has(cayendo(run, 300), 'hurt')).toBe(true);
    expect(q.x).toBeCloseTo(300 + JUEGO.empuje);
    expect(has(cayendo(run, q.x), 'gone')).toBe(true);
    expect(run.quienes).not.toContain(q);
  });

  it('a los globos se les pega en el aire, y la espuma del piso no los toca', () => {
    const { run } = con('globo', 300);
    expect(has(cayendo(run, 300), 'gone')).toBe(false);
    const { run: otro, q } = con('globo', 300);
    otro.pompas = [];
    const k = apunta({ ...q, v: 0 })!;
    expect(has(cayendo(otro, cae(k)), 'gone')).toBe(true);
  });

  it('mojar a una vecina es una falla, y sólo una vez; igual llega a casa', () => {
    const { run, q } = con('vecina', 200, { v: 5 });
    expect(has(cayendo(run, 198), 'wet')).toBe(true);
    expect(has(cayendo(run, 192), 'wet')).toBe(false);
    expect([run.mojadas, run.fallas, q.mojada]).toEqual([1, 1, true]);
    expect(run.puerta).toBe(JUEGO.aguante);
  });

  it('la dragona sopla una vez por oleada y nunca moja a las vecinas', () => {
    const { run, q } = con('vecina', 200);
    run.quienes.push({ ...q, id: 902, tipo: 'soldado' }, { ...q, id: 903, tipo: 'soldado', x: 420 });
    const out = run.soplar();
    expect(out.filter((e) => e.type === 'gone')).toHaveLength(1);
    expect(q.mojada).toBe(false);
    expect(run.quienes).toHaveLength(2);
    expect(run.soplar()).toEqual([]);
  });

  it('sin hacer nada, la puerta se rompe', () => {
    const run = new CastilloRun(5);
    while (!over(run)) run.step(DT, false);
    expect(run.phase).toBe('lost');
    expect([run.puerta, run.stars, run.limpios]).toEqual([0, 0, 0]);
  });

  it('una vuelta perfecta entra en los topes del servidor', () => {
    const vueltas = seeds(30).map((s) => play(s, 0.15, 0));
    expect(vueltas.filter((r) => r.stars === 3).length).toBeGreaterThan(20);
    expect(vueltas.some((r) => r.coins === MAX_COINS)).toBe(true);
    for (const run of vueltas) if (run.phase === 'won') expectInLimits('castillo', run);
  });

  it('quien juega bien gana casi siempre, y quien recién empieza, más de la mitad', () => {
    const cuenta = (l: CastilloRun[]) => [3, 2, 1, 0].map((n) => l.filter((r) => r.stars === n).length);
    const bien = cuenta(seeds(40).map((s) => play(s, 0.35, 0.05)));
    const nuevo = cuenta(seeds(40).map((s) => play(s, 0.9, 0.13, false)));
    console.log('castillo', bien, nuevo);
    expect(bien[3]).toBeLessThanOrEqual(3);
    expect(nuevo[3]).toBeLessThan(20);
    expect(nuevo[0]).toBeLessThan(15);
  });
});
