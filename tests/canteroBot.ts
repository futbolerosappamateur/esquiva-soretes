import { CanteroRun, SORETE, type Lado, type Planta } from '../src/cantero/CanteroRun';

export type Estilo = 'azar' | 'rincon' | 'piensa';
/** Qué tan bien quedó: lugar libre, las grandes contra un rincón y las iguales pegadas. */
function nota(run: CanteroRun, ps: Planta[]): number {
  const { ancho: w, alto: h } = run.nivel;
  const g = new Map(ps.map((p) => [p.c, p.k]));
  let n = (w * h - ps.length) * 2.7;
  for (const [c, k] of g) {
    if (k === SORETE) { n -= 2; continue; }
    const [x, y] = [c % w, Math.floor(c / w)];
    n -= 0.35 * k * (x + (h - 1 - y));
    for (const v of [x < w - 1 ? c + 1 : -1, y < h - 1 ? c + w : -1]) { const o = g.get(v); if (o !== undefined && o !== SORETE) n -= Math.abs(o - k) * 0.5; }
  }
  return n;
}
function decidir(run: CanteroRun, estilo: Estilo, azar: () => number): Lado {
  const van = ([2, 3, 1, 0] as Lado[]).filter((l) => run.simular(l));
  if (estilo === 'azar') return van[Math.floor(azar() * van.length)];
  if (estilo === 'rincon') return van[0];
  let [mejor, cual] = [-Infinity, van[0]];
  for (const l of van) {
    const { viajes, juntas } = run.simular(l)!;
    const ps = run.plantas.map((p) => ({ ...p, c: viajes.find((v) => v.id === p.id)?.a ?? p.c, k: juntas.find((j) => j.id === p.id)?.k ?? p.k })).filter((p) => !juntas.some((j) => j.otra === p.id));
    const q = nota(run, ps);
    if (q > mejor) [mejor, cual] = [q, l];
  }
  return cual;
}
/** Juega una vuelta entera: un movimiento cada `piensa` segundos. */
export function jugar(seed: number, estilo: Estilo, piensa = 0.7): CanteroRun {
  const run = new CanteroRun(seed);
  let s = seed * 7919 + 1;
  const azar = () => (s = (s * 48271) % 2147483647) / 2147483647;
  while (run.phase === 'juega' || run.phase === 'fin') {
    for (let t = 0; t < piensa; t += 1 / 30) run.step(1 / 30);
    if (run.lista) run.mover(decidir(run, estilo, azar));
  }
  return run;
}
