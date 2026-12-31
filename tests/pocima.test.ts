import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { PocimaRun, type PocimaEvent } from '../src/pocima/PocimaRun';
import { APESTOSA, JUEGO, MAX_COINS, MAX_POINTS } from '../src/pocima/pocimaTuning';
import { listo, movidas, pasan, receta, volcar } from '../src/pocima/receta';
import { expectInLimits } from './especialLimits';

const { alto } = JUEGO;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const over = (run: PocimaRun) => run.phase === 'won' || run.phase === 'lost';
const has = (list: PocimaEvent[], type: PocimaEvent['type']) => list.some((e) => e.type === type);
const wait = (run: PocimaRun, t: number) => {
  for (let k = 0; k < t * 20 && !over(run); k++) run.step(1 / 20);
};

/** Alguien que tarda `lag` segundos por volcada y, a veces (`falla`), vuelca lo primero que ve. */
function play(seed: number, lag: number, falla: number) {
  const run = new PocimaRun(seed);
  const rng = new RNG(seed * 77 + 5);
  while (!over(run)) {
    wait(run, lag * (0.6 + rng.next() * 0.8));
    if (run.phase !== 'play') continue;
    const sabe = receta(run.frascos, alto);
    if (!sabe) {
      run.deshacer();
      continue;
    }
    const m = rng.next() < falla ? rng.pick(movidas(run.frascos, alto)) : sabe[0];
    run.tocar(m.from);
    run.tocar(m.to);
  }
  return run;
}

describe('la pócima de la bruja', () => {
  it('sólo se vuelca arriba de la misma pócima o en un frasco vacío, y hasta llenar', () => {
    expect(pasan([1, 2, 2], [3, 2], alto)).toBe(2);
    expect(pasan([1, 2, 2], [3, 3, 2], alto)).toBe(1);
    expect(pasan([1, 2, 2], [], alto)).toBe(2);
    expect(pasan([1, 2, 2], [3], alto)).toBe(0);
    expect(pasan([], [3], alto)).toBe(0);
    expect(pasan([2, 2, 2, 2], [], alto)).toBe(0);
    expect(volcar([[1, 2, 2], [3, 3, 2]], { from: 0, to: 1 }, alto)).toEqual([[1, 2], [3, 3, 2, 2]]);
  });

  it('cada mesada tiene cuatro capas de cada pócima, sin nada resuelto de antes', () => {
    for (const seed of seeds(20)) {
      const run = new PocimaRun(seed);
      const { colores, vacios } = JUEGO.mesadas[0];
      expect(run.frascos).toHaveLength(colores + vacios);
      for (let c = 0; c < colores; c++) expect(run.frascos.flat().filter((x) => x === c)).toHaveLength(alto);
      expect(run.frascos.flat()).toContain(APESTOSA);
      expect(run.listos).toBe(0);
    }
  });

  it('las tres mesadas salen siempre, y siguiendo la receta son tres estrellas', () => {
    for (const seed of seeds(40)) {
      const run = play(seed, 0.8, 0);
      expect(run.phase).toBe('won');
      expect(run.stars).toBe(3);
      expect(run.coins).toBe(MAX_COINS);
      expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
      expectInLimits('pocima', run);
    }
  });

  it('armar una mesada no traba el juego', () => {
    const t = performance.now();
    for (const seed of seeds(20)) play(seed, 0.4, 0);
    const cada = (performance.now() - t) / 20;
    console.log('ms por partida entera', cada.toFixed(1), 'recetas', seeds(8).map((s) => play(s, 0.4, 0).receta).join(' '));
    expect(cada).toBeLessThan(1500);
  });

  it('volcar cualquier cosa cuesta estrellas, y quedarse pensando, el juego', () => {
    const bien = seeds(16).map((s) => play(s, 1.6, 0.1));
    const mal = seeds(16).map((s) => play(s, 2.2, 0.5));
    console.log('bien', bien.map((r) => `${r.stars}/${(r.hechas / r.receta).toFixed(2)}`).join(' '), '| mal', mal.map((r) => `${r.stars}/${(r.hechas / r.receta).toFixed(2)}`).join(' '));
    const media = (l: PocimaRun[]) => l.reduce((n, r) => n + r.stars, 0) / l.length;
    expect(media(bien)).toBeGreaterThan(media(mal));
    for (const r of [...bien, ...mal]) expectInLimits('pocima', r);
    const lento = play(3, 14, 0);
    expect(lento.phase).toBe('lost');
    expect(lento.stars).toBe(0);
    expectInLimits('pocima', lento);
  });

  it('tocar levanta, volver a tocar baja, y tocar otro que no va cambia de frasco', () => {
    const run = new PocimaRun(2);
    expect(run.tocar(0)).toEqual([{ type: 'lift', i: 0 }]);
    expect(run.tocar(0)).toEqual([{ type: 'drop', i: 0 }]);
    expect(run.mano).toBe(-1);
    expect(has(run.tocar(run.frascos.length - 1), 'no')).toBe(true);
    const otro = run.frascos.findIndex((f, i) => i > 0 && f.length && !pasan(run.frascos[0], f, alto));
    run.tocar(0);
    expect(run.tocar(otro)).toEqual([{ type: 'drop', i: 0 }, { type: 'lift', i: otro }]);
    expect(run.hechas).toBe(0);
  });

  it('se puede deshacer hasta el principio, pero las volcadas cuentan', () => {
    const run = new PocimaRun(5);
    const antes = run.frascos;
    expect(run.deshacer()).toEqual([]);
    for (let k = 0; k < 5; k++) {
      const [m] = movidas(run.frascos, alto);
      run.tocar(m.from);
      run.tocar(m.to);
      wait(run, 0.5);
    }
    expect(run.hechas).toBe(5);
    while (run.puedeDeshacer) run.deshacer();
    expect(run.frascos).toEqual(antes);
    expect(run.hechas).toBe(5);
  });

  it('el gato trae un solo frasco por mesada, y deshacer no se lo lleva', () => {
    const run = new PocimaRun(6);
    const n = run.frascos.length;
    const [m] = movidas(run.frascos, alto);
    run.tocar(m.from);
    run.tocar(m.to);
    expect(has(run.gato(), 'cat')).toBe(true);
    expect(run.gato()).toEqual([]);
    run.deshacer();
    expect(run.frascos).toHaveLength(n + 1);
  });

  it('avisa cuando ya no hay salida, y deshaciendo se sale', () => {
    const trabadas = [0, 0, 0];
    for (const seed of seeds(40)) {
      const run = new PocimaRun(seed);
      const rng = new RNG(seed);
      for (let k = 0; k < 200 && !over(run); k++) {
        if (run.phase === 'rest') wait(run, JUEGO.rest + 0.1);
        const m = rng.pick(movidas(run.frascos, alto));
        run.tocar(m.from);
        const e = run.tocar(m.to);
        wait(run, 0.4);
        if (!has(e, 'stuck')) continue;
        trabadas[run.mesada] += 1;
        expect(receta(run.frascos, alto)).toBeNull();
        while (run.puedeDeshacer) run.deshacer();
        expect(receta(run.frascos, alto)).not.toBeNull();
        break;
      }
    }
    // La primera mesada enseña: ahí no hay manera de trabarse. En la última hay que pensar.
    expect(trabadas[0]).toBe(0);
    expect(trabadas[2]).toBeGreaterThan(trabadas[1]);
  });

  it('la receta termina con cada pócima en su frasco', () => {
    let frascos = new PocimaRun(9).frascos;
    for (const m of receta(frascos, alto)!) {
      expect(pasan(frascos[m.from], frascos[m.to], alto)).toBeGreaterThan(0);
      frascos = volcar(frascos, m, alto);
    }
    expect(frascos.every((f) => !f.length || listo(f, alto))).toBe(true);
  });
});
