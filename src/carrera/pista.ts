import { RNG } from '../core/rng';
import { CARRERA } from './carreraTuning';

/** Un tramo de la pista: cuántos tramitos ocupa, cuánto dobla (-1 a 1, la derecha positiva) y cuánto sube. */
interface Stretch {
  n: number;
  curve?: number;
  hill?: number;
}

/** Una vuelta. Las subidas y bajadas se compensan: termina a la altura en que empezó. */
const LAP: readonly Stretch[] = [
  { n: 70 },
  { n: 60, curve: 0.55 },
  { n: 30, hill: 160 },
  { n: 66, curve: -0.8 },
  { n: 40, hill: -220 },
  { n: 34, curve: 0.45, hill: 120 },
  { n: 34, curve: -0.45, hill: -120 },
  { n: 34, curve: 0.45 },
  { n: 50, hill: 260 },
  { n: 40, hill: -200 },
  { n: 84, curve: 1 },
  { n: 36 },
  { n: 50, curve: -0.6, hill: 60 },
  { n: 40, curve: -0.35, hill: -60 },
];

export type ThingKind = 'moneda' | 'sorete' | 'aceite' | 'cono' | 'perro';

export interface Thing {
  id: number;
  kind: ThingKind;
  z: number;
  x: number;
  /** Los perros cruzan: para qué lado. */
  vx: number;
}

/** Lo que adorna los costados: no se toca. `x` pasa de 1 (afuera de la pista). */
export interface Decor {
  kind: 'arbol' | 'tribuna' | 'cartel' | 'curva' | 'gomas' | 'bandera' | 'arco';
  z: number;
  x: number;
  look: number;
}

export interface Pista {
  length: number;
  /** Cuánto dobla y a qué altura está cada tramito. */
  curve: number[];
  height: number[];
  things: Thing[];
  decor: Decor[];
}

const ease = (t: number): number => (1 - Math.cos(Math.PI * t)) / 2;

/** La pista de esa semilla: el trazado es siempre el mismo; cambia lo que hay tirado. */
export function buildPista(seed: number): Pista {
  const curve: number[] = [];
  const height: number[] = [];
  let base = 0;
  for (const { n, curve: c = 0, hill = 0 } of LAP) {
    for (let i = 0; i < n; i++) {
      // La curva entra de a poco y sale de a poco.
      const t = i / n;
      curve.push(c * Math.min(1, ease(Math.min(1, t * 3.4)), ease(Math.min(1, (1 - t) * 3.4))));
      height.push(base + hill * ease(t));
    }
    base += hill;
  }
  const count = curve.length;
  const length = count * CARRERA.segment;
  const rng = new RNG(seed);
  const things: Thing[] = [];
  const put = (kind: ThingKind, z: number, x: number, vx = 0) => things.push({ id: things.length, kind, z, x, vx });
  const segmentAt = (z: number) => Math.floor(z / CARRERA.segment) % count;

  // Cada tanto, algo: el lado libre siempre alcanza para pasar.
  const KINDS: readonly ThingKind[] = ['sorete', 'cono', 'aceite', 'sorete', 'perro', 'sorete', 'cono'];
  let i = 0;
  for (let z = 2600; z < length - 900; z += rng.range(900, 1350), i++) {
    const side = rng.chance(0.5) ? 1 : -1;
    const kind = KINDS[i % KINDS.length];
    if (kind === 'sorete') [0, 1, 2].slice(0, rng.int(2, 3)).forEach((k) => put(kind, z + k * 70, side * (0.18 + k * 0.27)));
    else if (kind === 'cono') [0, 1, 2].forEach((k) => put(kind, z + k * 46, side * (0.86 - k * 0.24)));
    else if (kind === 'aceite') put(kind, z, side * rng.range(0.25, 0.6));
    else put(kind, z, -side * 1.25, side * 0.42);
    // Las monedas marcan por dónde conviene ir.
    if (i % 2 === 0) for (let k = 0; k < 3; k++) put('moneda', z + 330 + k * 85, -side * (0.62 - k * 0.1));
  }

  const decor: Decor[] = [{ kind: 'arco', z: 60, x: 0, look: 0 }];
  const add = (kind: Decor['kind'], z: number, x: number) => decor.push({ kind, z, x, look: rng.int(0, 1000) });
  for (const z of [260, 760, 1260]) add('tribuna', z, 2.1);
  add('tribuna', 520, -2.1);
  add('tribuna', 1020, -2.1);
  for (const s of [-1, 1]) add('bandera', 70, s * 1.5);
  for (let z = 1700; z < length - 400; z += 230) {
    const c = curve[segmentAt(z)];
    if (Math.abs(c) > 0.42) {
      // Del lado de afuera de la curva, los carteles con flechas y las gomas.
      add(Math.round(z / 230) % 2 ? 'curva' : 'gomas', z, -Math.sign(c) * 1.5);
      add('arbol', z + 60, Math.sign(c) * rng.range(1.7, 2.8));
    } else if (rng.chance(0.24)) add('cartel', z, rng.pick([-1, 1]) * 1.65);
    else for (const s of [-1, 1]) if (rng.chance(0.75)) add('arbol', z + rng.range(0, 90), s * rng.range(1.6, 3.2));
  }
  decor.sort((a, b) => a.z - b.z);
  return { length, curve, height, things, decor };
}

const wrap = (v: number, n: number): number => ((v % n) + n) % n;

export const curveAt = (p: Pista, z: number): number => p.curve[Math.floor(wrap(z, p.length) / CARRERA.segment)];
/** La altura del piso en ese lugar, pareja entre un tramito y otro. */
export function heightAt(p: Pista, z: number): number {
  const s = wrap(z, p.length) / CARRERA.segment;
  const i = Math.floor(s);
  const next = p.height[(i + 1) % p.height.length];
  return p.height[i] + (next - p.height[i]) * (s - i);
}
