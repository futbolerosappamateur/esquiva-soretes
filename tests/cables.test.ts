import { describe, expect, it } from 'vitest';
import { CablesRun, leer, vecinos, type CablesEvent } from '../src/cables/CablesRun';
import { CABLES, MAX_COINS, MAX_POINTS, MIN_TIME, TABLEROS } from '../src/cables/cablesTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const over = (run: CablesRun) => run.phase === 'won' || run.phase === 'lost';
const tipos = (es: CablesEvent[]) => es.map((e) => e.type);
/** Tiende un cable como va. */
const tender = (run: CablesRun, i: number) => {
  const { solucion } = run.pares[i];
  expect(run.tomar(solucion[0])).toBe(true);
  return solucion.slice(1).flatMap((c) => run.mover(c));
};
const pasar = (run: CablesRun, s: number) => {
  const out: CablesEvent[] = [];
  for (let k = 0; k < s / DT; k++) out.push(...run.step(DT));
  return out;
};
/** Juega sabiendo la solución: un lugar cada `paso` segundos. */
function play(seed: number, paso = 0.16) {
  const run = new CablesRun(seed);
  while (!over(run)) {
    if (run.phase === 'juega') {
      const i = run.pares.findIndex((_, k) => !run.conectado(k));
      run.tomar(run.pares[i].solucion[0]);
      for (const c of run.pares[i].solucion.slice(1)) {
        pasar(run, paso);
        run.mover(c);
      }
    } else run.step(DT);
  }
  return run;
}

/** Cuántas soluciones tiene un tablero, sin cables que se toquen a sí mismos (corta en dos). */
function soluciones(n: number, soretes: number[], pares: [number, number][]): number {
  const g: number[] = Array(n * n).fill(-1);
  for (const s of soretes) g[s] = 99;
  pares.forEach(([a, b], i) => (g[a] = g[b] = i));
  const V = g.map((_, c) => vecinos(n, c));
  let hay = 0;
  const ir = (i: number, aca: number): void => {
    if (hay >= 2) return;
    if (i === pares.length) {
      hay += Number(!g.includes(-1));
      return;
    }
    const fin = pares[i][1];
    for (const v of V[aca]) {
      if (v === fin) ir(i + 1, pares[i + 1]?.[0] ?? -1);
      else if (g[v] === -1 && !V[v].some((w) => w !== aca && w !== fin && g[w] === i)) {
        g[v] = i;
        // Un lugar vacío con una sola salida ya no se puede llenar.
        const encerrado = V[v].concat(V[aca]).some((c) => g[c] === -1 && V[c].filter((w) => g[w] === -1 || w === v || (g[w] >= i && pares.some((p) => p.includes(w)))).length < 2);
        if (!encerrado) ir(i, v);
        g[v] = -1;
      }
    }
  };
  ir(0, pares[0][0]);
  return hay;
}

describe('el enredo de cables', () => {
  it('los tableros están bien armados: cada cable llega, no se toca a sí mismo y entre todos llenan el lugar', () => {
    for (const t of TABLEROS) {
      const { n, pares, soretes } = leer(t);
      expect(t.filas.every((f) => f.length === n)).toBe(true);
      const usados = pares.flatMap((p) => p.solucion);
      expect(new Set(usados).size).toBe(usados.length);
      expect(usados.length + soretes.length).toBe(n * n);
      for (const { solucion: s } of pares) {
        expect(s.length).toBeGreaterThan(2);
        for (let i = 0; i < s.length; i++) for (let j = i + 2; j < s.length; j++) expect(vecinos(n, s[i])).not.toContain(s[j]);
      }
    }
    expect(Math.max(...TABLEROS.map((t) => leer(t).pares.length))).toBeLessThanOrEqual(7);
  });

  it('cada tablero tiene una sola solución', () => {
    for (const t of TABLEROS) {
      const { n, pares, soretes } = leer(t);
      expect(soluciones(n, soretes, pares.map((p) => [p.aparato, p.enchufe]))).toBe(1);
    }
  });

  it('un cable se tiende de a un lugar, se recoge volviendo y se engancha solo al llegar', () => {
    const run = new CablesRun(1);
    const { solucion: s } = run.pares[0];
    expect(run.tomar(s[0])).toBe(true);
    expect(tipos(run.mover(s[1]))).toEqual(['paso']);
    expect(run.mover(s[s.length - 1] === s[2] ? -1 : s[s.length - 1]).length).toBe(0);
    run.mover(s[0]);
    expect(run.cables[0]).toEqual([s[0]]);
    expect(tipos(tender(run, 0)).slice(-1)).toEqual(['conecta']);
    expect([run.conectado(0), run.activo]).toEqual([true, -1]);
    // Agarrado del medio, sigue desde ahí.
    run.tomar(s[1]);
    expect(run.cables[0]).toEqual(s.slice(0, 2));
  });

  it('pasar por arriba de otro cable lo corta, y por un sorete o una punta ajena no se pasa', () => {
    const run = new CablesRun(4);
    while (run.tablero < 2) {
      for (let i = 0; i < run.pares.length; i++) if (run.phase === 'juega') tender(run, i);
      pasar(run, CABLES.fin + 0.1);
    }
    const [sorete] = [...run.soretes];
    const { n } = run;
    // Un cable que pase al lado del sorete no puede meterse.
    const i = run.pares.findIndex((p) => p.solucion.slice(0, -1).some((c) => vecinos(n, c).includes(sorete)));
    const s = run.pares[i].solucion;
    const hasta = s.findIndex((c) => vecinos(n, c).includes(sorete));
    run.tomar(s[0]);
    for (const c of s.slice(1, hasta + 1)) run.mover(c);
    expect(tipos(run.mover(sorete))).toEqual(['tope']);
    run.soltar();
    // Y otro que cruce por arriba de uno tendido, lo corta.
    let corto = false;
    for (let a = 0; a < run.pares.length && !corto; a++) {
      tender(run, a);
      for (let b = 0; b < run.pares.length && !corto; b++) {
        const p = run.pares[b].solucion;
        const cruza = vecinos(n, p[0]).find((c) => run.cables[a].includes(c) && run.puntaDe(c) < 0);
        if (b === a || cruza === undefined) continue;
        run.tomar(p[0]);
        expect(tipos(run.mover(cruza))).toEqual(['corta', 'paso']);
        expect(run.conectado(a)).toBe(false);
        corto = true;
      }
    }
    expect(corto).toBe(true);
  });

  it('arrastrando rápido el cable va paso a paso hasta el dedo, sin saltearse nada', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = new CablesRun(seed);
      for (let k = 0; k < 60 && run.tablero === 0 && run.phase === 'juega'; k++) {
        run.tomar(run.pares[k % run.pares.length].aparato);
        run.hacia((k * 7) % (run.n * run.n));
        for (const c of run.cables) for (let j = 1; j < c.length; j++) expect(vecinos(run.n, c[j - 1])).toContain(c[j]);
        const todos = run.cables.flat();
        expect(new Set(todos).size).toBe(todos.length);
      }
    }
  });

  it('si se acaba el tiempo salta un fusible, y a cambio queda un cable tendido', () => {
    const run = new CablesRun(2);
    const out = pasar(run, run.total + 0.1);
    expect(tipos(out)).toEqual(['salta', 'ayuda']);
    expect([run.vidas, run.fijos.size, run.faltan]).toEqual([2, 1, run.pares.length - 1]);
    const [f] = [...run.fijos];
    expect(run.tomar(run.pares[f].aparato)).toBe(false);
    // Con ayuda se gana igual, pero sin moneda.
    for (let i = 0; i < run.pares.length; i++) if (!run.conectado(i)) tender(run, i);
    expect([run.phase, run.coins]).toEqual(['fin', 0]);
  });

  it('sin tocar nada se queman los tres fusibles y se pierde', () => {
    const run = new CablesRun(3);
    let fin: CablesEvent[] = [];
    while (!over(run)) fin = run.step(DT);
    expect(tipos(fin)).toEqual(['salta', 'lose']);
    expect([run.vidas, run.stars, run.score]).toEqual([0, 0, 0]);
  });

  it('cada vuelta viene girada y con otros colores', () => {
    const fotos = new Set(Array.from({ length: 12 }, (_, s) => JSON.stringify([new CablesRun(s + 1).pares.map((p) => p.aparato), new CablesRun(s + 1).colores])));
    expect(fotos.size).toBeGreaterThan(8);
    expect(new CablesRun(5).colores).toEqual(new CablesRun(5).colores);
  });

  it('sin trabarse son tres estrellas, y la vuelta entra en los límites del servidor', () => {
    for (const seed of [1, 2, 3, 4]) {
      const run = play(seed);
      expect([run.phase, run.stars, run.coins, run.score]).toEqual(['won', 3, MAX_COINS, MAX_POINTS]);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('cables', run);
    }
    // Pensándolo el triple también se llega, aunque sin todas las monedas.
    const lento = play(5, 1.7);
    expect(lento.phase).toBe('won');
    expect(lento.coins).toBeLessThan(MAX_COINS);
  });
});
