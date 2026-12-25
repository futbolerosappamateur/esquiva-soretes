// Muñecos de plastilina en tres dimensiones, hechos con cuentas: bolas, choricitos y bloques
// que se pegan alisando la unión, iluminados con la misma luz que el resto de los dibujos
// (cálida, de arriba a la izquierda). Sirve para lo que se mueve: con un esqueleto, cada
// cuadro es el mismo muñeco en otra pose (ver scripts/gente).
//
// Las medidas son unidades del juego: x hacia la derecha (para adonde mira el muñeco), y hacia
// arriba y z hacia quien mira. El punto (0, 0, 0) es el piso, entre los pies.
import { clayOf } from './exportar.mjs';
import { clamp, hash, hex, lerp, smooth } from './plastilina.mjs';

// ---------------------------------------------------------------------------
// Puntos y marcos (un punto con sus tres ejes: adelante, arriba y al costado)
// ---------------------------------------------------------------------------

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => {
  const n = len(a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** El marco del piso: adelante, arriba y al costado son los ejes de la pantalla. `s` es la escala de lo que va adentro. */
export const FLOOR = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], s: 1 };

/** Un punto dado en las medidas de un marco, en las del dibujo. */
export const at = ({ o, x: X, y: Y, z: Z, s }, x, y, z) => [o[0] + (X[0] * x + Y[0] * y + Z[0] * z) * s, o[1] + (X[1] * x + Y[1] * y + Z[1] * z) * s, o[2] + (X[2] * x + Y[2] * y + Z[2] * z) * s];
/** Un punto del dibujo, en las medidas de un marco. */
export const into = ({ o, x: X, y: Y, z: Z, s }, [x, y, z]) => {
  const p = [(x - o[0]) / s, (y - o[1]) / s, (z - o[2]) / s];
  return [dot(p, X), dot(p, Y), dot(p, Z)];
};
/** Una dirección de un marco, en la del dibujo. */
const along = (f, v) => [f.x[0] * v[0] + f.y[0] * v[1] + f.z[0] * v[2], f.x[1] * v[0] + f.y[1] * v[1] + f.z[1] * v[2], f.x[2] * v[0] + f.y[2] * v[1] + f.z[2] * v[2]];

/**
 * Un marco adentro de otro, en (x, y, z). Los giros van en radianes:
 *   yaw   gira hacia quien mira
 *   lean  se inclina hacia adelante
 *   roll  se inclina de costado (hacia quien mira)
 * y `scale` agranda lo que va adentro.
 */
export function joint(f, [x, y, z], { yaw = 0, lean = 0, roll = 0, scale = 1 } = {}) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  // Primero se inclina de costado, después hacia adelante y al final gira.
  const spin = ([a, b, c]) => {
    const [b1, c1] = [b * cr - c * sr, b * sr + c * cr];
    const [a2, b2] = [a * cl + b1 * sl, -a * sl + b1 * cl];
    return [a2 * cy - c1 * sy, b2, a2 * sy + c1 * cy];
  };
  return { o: at(f, x, y, z), x: along(f, spin([1, 0, 0])), y: along(f, spin([0, 1, 0])), z: along(f, spin([0, 0, 1])), s: f.s * scale };
}

/** Marco apoyado en `a` con el eje de arriba hacia `b`; `front` dice para dónde queda adelante y `s`, su escala. */
export function boneFrame(a, b, front = [1, 0, 0], s = 1) {
  const y = unit(sub(b, a));
  let z = cross(front, y);
  if (len(z) < 1e-4) z = [0, 0, 1];
  z = unit(z);
  return { o: a, x: cross(y, z), y, z, s };
}

/**
 * Codo o rodilla: dónde se dobla un miembro que va de `a` a `c` con dos huesos de largo
 * `l1` y `l2`. `pole` es para qué lado apunta el codo. Si no llega, se estira hasta donde puede.
 */
export function bend(a, c, l1, l2, pole) {
  let v = sub(c, a);
  let d = len(v);
  const most = (l1 + l2) * 0.998;
  if (d > most) {
    v = [(v[0] * most) / d, (v[1] * most) / d, (v[2] * most) / d];
    d = most;
  }
  const u = unit(v);
  const t = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - t * t));
  const side = unit(add(pole, u, -dot(pole, u)));
  return { mid: add(add(a, u, t), side, h), end: add(a, v) };
}

// ---------------------------------------------------------------------------
// Piezas
// ---------------------------------------------------------------------------

const rgb = (c) => (typeof c === 'string' ? hex(c) : c);

/**
 * Una pieza cualquiera: `d(x, y, z)` es la distancia al borde (negativa adentro) en las medidas
 * del marco, y `reach`, el radio de la bola que la contiene, con centro en `mid`. Opciones:
 *   color   '#rrggbb', [r, g, b] o una función (x, y, z) en las medidas del marco
 *   g       grupo: las piezas del mismo grupo se pegan alisando la unión
 *   k       cuánto se alisa (u)
 *   cut     lo que se le saca: una función (x, y, z) → distancia, negativa en lo que se va
 *   bump    relieve a mano: (x, y, z) → cuánto sobresale
 *   warp    dobla la pieza: recibe una función de (x, y, z) y devuelve la misma en las medidas dobladas
 *   skin    cuánto se nota el amasado; `shine`, el brillo; `warm`, cuánta luz deja pasar (la piel)
 *   glow    luz propia
 */
export function piece(f, d, reach, { mid = [0, 0, 0], color = '#cccccc', g = null, k = 0, cut = null, bump = null, warp = null, skin = 1, shine = 0.14, warm = 0, glow = 0 } = {}) {
  const { o, s } = f;
  const [X, Y, Z] = [f.x, f.y, f.z].map((v) => v.map((n) => n / s));
  const tint = typeof color === 'function' ? color : rgb(color);
  const inside = (inner) => {
    const fn = warp ? warp(inner) : inner;
    return (x, y, z) => {
      const px = x - o[0];
      const py = y - o[1];
      const pz = z - o[2];
      return fn(px * X[0] + py * X[1] + pz * X[2], px * Y[0] + py * Y[1] + pz * Y[2], px * Z[0] + py * Z[1] + pz * Z[2]);
    };
  };
  let shape = d;
  if (cut) shape = (x, y, z) => Math.max(d(x, y, z), -cut(x, y, z));
  if (bump) {
    const base = shape;
    // Lejos de la superficie el relieve no se calcula: se descuenta el máximo posible. El paso de
    // una cuenta a la otra es gradual, porque un salto ahí deja una grieta donde se pegan dos piezas.
    shape = (x, y, z) => {
      const e = base(x, y, z);
      if (e > 1.5) return e - 0.45;
      const t = clamp((e - 0.6) / 0.9);
      return e - lerp(bump(x, y, z), 0.45, t * t * (3 - 2 * t));
    };
  }
  const far = s === 1 ? inside(shape) : inside((x, y, z) => shape(x, y, z) * s);
  return { f: far, c: at(f, ...mid), R: (reach + (bump ? 0.8 : 0) + (warp ? 1.5 : 0)) * s, paint: typeof tint === 'function' ? inside(tint) : () => tint, local: inside((x, y, z) => [x * s, y * s, z * s]), g, k: k * s, skin, shine, warm, glow };
}

/** Bola u óvalo con centro en `c` y radios `r` (adelante, arriba, costado). */
export function ball(f, c, r, opts = {}) {
  const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
  const [cx, cy, cz] = c;
  const d =
    rx === ry && ry === rz
      ? (x, y, z) => Math.hypot(x - cx, y - cy, z - cz) - rx
      : (x, y, z) => {
          const ax = (x - cx) / rx;
          const ay = (y - cy) / ry;
          const az = (z - cz) / rz;
          const k0 = Math.hypot(ax, ay, az);
          if (k0 < 1e-3) return -Math.min(rx, ry, rz);
          return (k0 * (k0 - 1)) / Math.hypot(ax / rx, ay / ry, az / rz);
        };
  return piece(f, d, Math.max(rx, ry, rz), { ...opts, mid: c });
}

/** Choricito de `a` a `b` (medidas del marco), más gordo en una punta que en la otra. `flat` lo aplasta de costado. */
export function roll(f, a, b, ra, rb = ra, opts = {}) {
  const [ax, ay, az] = a;
  const v = sub(b, a);
  const l2 = dot(v, v) || 1e-6;
  const d = (x, y, z) => {
    const px = x - ax;
    const py = y - ay;
    const pz = z - az;
    const t = clamp((px * v[0] + py * v[1] + pz * v[2]) / l2);
    return Math.hypot(px - v[0] * t, py - v[1] * t, pz - v[2] * t) - (ra + (rb - ra) * t);
  };
  return piece(f, d, Math.sqrt(l2) / 2 + Math.max(ra, rb), { ...opts, mid: mix3(a, b, 0.5) });
}

/** Bloque de cantos redondeados: centro, medias medidas y radio del canto. */
export function block(f, c, half, r = 0.5, opts = {}) {
  const [cx, cy, cz] = c;
  const [hx, hy, hz] = half;
  const d = (x, y, z) => {
    const qx = Math.abs(x - cx) - hx + r;
    const qy = Math.abs(y - cy) - hy + r;
    const qz = Math.abs(z - cz) - hz + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
  return piece(f, d, Math.hypot(hx, hy, hz), { ...opts, mid: c });
}

/** Rosca: un choricito en redondo alrededor del eje de arriba, ovalada si `R` trae dos radios (adelante, costado). */
export function ring(f, c, R, r, opts = {}) {
  const [Rx, Rz] = Array.isArray(R) ? R : [R, R];
  const [cx, cy, cz] = c;
  const big = Math.max(Rx, Rz);
  const d = (x, y, z) => {
    const px = x - cx;
    const pz = z - cz;
    const k = Math.hypot(px / Rx, pz / Rz) || 1e-4;
    // Distancia al óvalo, aproximada.
    const e = (k * (k - 1)) / Math.hypot(px / (Rx * Rx), pz / (Rz * Rz) || 1e-6);
    return Math.hypot(e, y - cy) - r;
  };
  return piece(f, d, big + r, { ...opts, mid: c });
}

/** Tambor alrededor del eje de arriba: radio (adelante, costado), medio alto y canto. */
export function drum(f, c, R, half, r = 0.4, opts = {}) {
  const [Rx, Rz] = Array.isArray(R) ? R : [R, R];
  const [cx, cy, cz] = c;
  const d = (x, y, z) => {
    const px = x - cx;
    const pz = z - cz;
    const k = Math.hypot(px / Rx, pz / Rz);
    const e = (k - 1) * Math.min(Rx, Rz) + r;
    const v = Math.abs(y - cy) - half + r;
    return Math.min(Math.max(e, v), 0) + Math.hypot(Math.max(e, 0), Math.max(v, 0)) - r;
  };
  return piece(f, d, Math.hypot(Math.max(Rx, Rz), half), { ...opts, mid: c });
}

/**
 * Perfil torneado alrededor del eje de arriba: `rings` son [alto, radio adelante, radio al
 * costado, corrimiento hacia adelante], de abajo hacia arriba, unidos con una curva suave.
 * Devuelve la función que da [radio adelante, radio al costado, corrimiento] a cada altura.
 */
export function profile(rings) {
  const y0 = rings[0][0];
  const y1 = rings[rings.length - 1][0];
  const spot = (y) => {
    const v = clamp(y, y0, y1);
    let i = 0;
    while (i < rings.length - 2 && v > rings[i + 1][0]) i++;
    const a = rings[i];
    const b = rings[i + 1];
    const t = (v - a[0]) / (b[0] - a[0] || 1);
    const p = rings[Math.max(0, i - 1)];
    const q = rings[Math.min(rings.length - 1, i + 2)];
    const curve = (n) => {
      const m0 = ((b[n] ?? 0) - (p[n] ?? 0)) / (b[0] - p[0] || 1);
      const m1 = ((q[n] ?? 0) - (a[n] ?? 0)) / (q[0] - a[0] || 1);
      const s = b[0] - a[0];
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * (a[n] ?? 0) + (t3 - 2 * t2 + t) * s * m0 + (-2 * t3 + 3 * t2) * (b[n] ?? 0) + (t3 - t2) * s * m1;
    };
    return [curve(1), curve(2), curve(3)];
  };
  // Se calcula una sola vez, en una tablita.
  const N = 200;
  const table = Array.from({ length: N + 1 }, (_, i) => spot(lerp(y0, y1, i / N)));
  const out = [0, 0, 0];
  return (y) => {
    const v = clamp((y - y0) / (y1 - y0)) * N;
    const i = Math.min(N - 1, v | 0);
    const t = v - i;
    const a = table[i];
    const b = table[i + 1];
    for (let n = 0; n < 3; n++) out[n] = a[n] + (b[n] - a[n]) * t;
    return out;
  };
}

/** Cuerpo torneado (un tronco, una pollera, la copa de un sombrero) con las puntas redondeadas (`r`). Ver `profile`. */
export function lathe(f, rings, r = 0.8, opts = {}) {
  const y0 = rings[0][0];
  const y1 = rings[rings.length - 1][0];
  const at = profile(rings);
  const wide = Math.max(...rings.map((q) => Math.max(q[1], q[2]) + Math.abs(q[3] ?? 0)));
  const d = (x, y, z) => {
    const [rx, rz, shift] = at(y);
    const px = x - shift;
    const k = Math.hypot(px / rx, z / rz);
    const e = k < 1e-3 ? -Math.min(rx, rz) + r : (k * (k - 1)) / Math.hypot(px / (rx * rx), z / (rz * rz)) + r;
    const v = Math.max(y0 - y, y - y1) + r;
    return (Math.min(Math.max(e, v), 0) + Math.hypot(Math.max(e, 0), Math.max(v, 0)) - r) * 0.92;
  };
  return piece(f, d, Math.hypot(wide, (y1 - y0) / 2) + 0.4, { ...opts, mid: [0, (y0 + y1) / 2, 0] });
}

// ---------------------------------------------------------------------------
// Textura de la plastilina: ruido en el volumen
// ---------------------------------------------------------------------------

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Ruido suave en tres dimensiones, de -1 a 1. */
export function noise3(x, y, z, seed = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const u = fade(x - x0);
  const v = fade(y - y0);
  const w = fade(z - z0);
  const c = (i, j, k) => hash(x0 + i + (z0 + k) * 157, y0 + j, seed);
  const a = lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v);
  const b = lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v);
  return lerp(a, b, w) * 2 - 1;
}

/** El amasado: ondas grandes, abolladuras chicas y granito fino. */
const kneaded = (x, y, z, seed) => 0.13 * noise3(x / 3.4, y / 3.4, z / 3.4, seed) + 0.05 * noise3(x / 1.1, y / 1.1, z / 1.1, seed + 5) + 0.03 * noise3(x / 0.4, y / 0.4, z / 0.4, seed + 9);

// ---------------------------------------------------------------------------
// Luz y dibujo
// ---------------------------------------------------------------------------

const toLinear = (c) => Math.pow(clamp(c), 2.2);
const SUN = [1.06, 0.98, 0.84];
const SKY = [0.44, 0.47, 0.52];
/** Lo que la piel deja pasar de luz. */
const WARM = [0.16, 0.05, 0.03];
const LIGHT = unit([-0.5, 0.5, 0.72]);
const HALF = unit([LIGHT[0], LIGHT[1] + 0.5, LIGHT[2] + 0.86]);
/** Hasta dónde se fija cada pieza a su alrededor (u): más lejos, el rayo avanza de a esto. */
const MARGIN = 2.6;
const CELL = 2.6;

/**
 * Dibuja un muñeco en un cuadro de w × h unidades, con el piso a `ground` del borde de arriba
 * y los pies centrados en `cx`. `tilt` lo mira apenas desde arriba. `retoque` parte de otro dibujo
 * igual y rehace sólo unos recuadros: { base, cajas: [[x0, y0, x1, y1], ...] }, en unidades del cuadro.
 */
export function sculpt(w, h, pieces, { ground = h - 2, cx = w / 2, zoom = 1, tilt = 0.1, seed = 1, retoque = null } = {}) {
  const clay = clayOf(w, h, { zoom, front: true });
  const { pw, ph, s } = clay;
  const parts = [...pieces.flat(9).filter(Boolean)];
  // Las piezas de un mismo grupo van seguidas; las sueltas son su propio grupo.
  const groups = new Map();
  parts.forEach((p, i) => {
    const key = p.g ?? `solo-${i}`;
    if (!groups.has(key)) groups.set(key, groups.size);
    p.gid = groups.get(key);
    p.seed = seed + i * 13;
  });
  parts.sort((a, b) => a.gid - b.gid);

  // Una grilla en el volumen: cada celda sabe qué piezas tiene cerca.
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) {
    for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], p.c[a] - p.R - MARGIN);
      hi[a] = Math.max(hi[a], p.c[a] + p.R + MARGIN);
    }
  }
  const n = [0, 1, 2].map((a) => Math.max(1, Math.ceil((hi[a] - lo[a]) / CELL)));
  const cells = Array.from({ length: n[0] * n[1] * n[2] }, () => null);
  const half = (CELL * Math.sqrt(3)) / 2;
  for (const p of parts) {
    const reach = p.R + half + MARGIN;
    const a0 = [0, 1, 2].map((a) => clamp(Math.floor((p.c[a] - reach - lo[a]) / CELL), 0, n[a] - 1));
    const a1 = [0, 1, 2].map((a) => clamp(Math.floor((p.c[a] + reach - lo[a]) / CELL), 0, n[a] - 1));
    for (let k = a0[2]; k <= a1[2]; k++) {
      for (let j = a0[1]; j <= a1[1]; j++) {
        for (let i = a0[0]; i <= a1[0]; i++) {
          const x = lo[0] + (i + 0.5) * CELL;
          const y = lo[1] + (j + 0.5) * CELL;
          const z = lo[2] + (k + 0.5) * CELL;
          // La distancia de verdad al centro de la celda descarta mucho más que la bola que la contiene.
          if (Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) > reach || p.f(x, y, z) > (half + MARGIN) * 1.35) continue;
          const id = (k * n[1] + j) * n[0] + i;
          (cells[id] ??= []).push(p);
        }
      }
    }
  }
  const cellAt = (x, y, z) => {
    const i = Math.floor((x - lo[0]) / CELL);
    const j = Math.floor((y - lo[1]) / CELL);
    const k = Math.floor((z - lo[2]) / CELL);
    return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? null : cells[(k * n[1] + j) * n[0] + i];
  };
  /** Distancia a lo más cercano. */
  const dist = (x, y, z) => {
    const list = cellAt(x, y, z);
    if (!list) return MARGIN;
    let best = MARGIN;
    let now = -1;
    let acc = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const d = p.f(x, y, z);
      if (p.gid !== now) {
        if (now >= 0 && acc < best) best = acc;
        now = p.gid;
        acc = d;
      } else if (p.k > 0) {
        const t = Math.max(0, p.k - Math.abs(acc - d)) / p.k;
        acc = Math.min(acc, d) - t * t * p.k * 0.25;
      } else if (d < acc) acc = d;
    }
    return now >= 0 && acc < best ? acc : best;
  };
  /** Qué pieza es la de un punto de la superficie. */
  const pick = (x, y, z) => {
    const list = cellAt(x, y, z) ?? parts;
    let best = null;
    let near = Infinity;
    for (const p of list) {
      const d = p.f(x, y, z);
      if (d < near) {
        near = d;
        best = p;
      }
    }
    return best;
  };

  const out = retoque ? Float32Array.from(retoque.base.data) : new Float32Array(pw * ph * 4);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // La cámara mira desde un poquito más arriba: el dibujo no se aplasta, se inclina.
  const ray = [0, -st, -ct];
  const up = [0, ct, -st];
  // La pantalla en cuadraditos: entre qué profundidades hay algo en cada uno (los vacíos se saltean).
  const TILE = 2;
  const tw = Math.ceil(w / TILE);
  const near = new Float32Array(tw * Math.ceil(h / TILE)).fill(Infinity);
  const far = new Float32Array(near.length).fill(-Infinity);
  for (const p of parts) {
    const u = p.c[0] + cx;
    const v = ground - (p.c[1] * up[1] + p.c[2] * up[2]);
    const t = p.c[1] * ray[1] + p.c[2] * ray[2];
    for (let j = Math.max(0, Math.floor((v - p.R) / TILE)); j * TILE < Math.min(h, v + p.R); j++) {
      for (let i = Math.max(0, Math.floor((u - p.R) / TILE)); i * TILE < Math.min(w, u + p.R); i++) {
        near[j * tw + i] = Math.min(near[j * tw + i], t - p.R);
        far[j * tw + i] = Math.max(far[j * tw + i], t + p.R);
      }
    }
  }
  const E = 0.045;
  /** El rayo de un punto de la pantalla (en unidades): dónde pega, o null. */
  const trace = (sx, sy) => {
    const tile = Math.floor(sy / TILE) * tw + Math.floor(sx / TILE);
    const end = far[tile];
    let t = near[tile];
    const v = ground - sy;
    const x = sx - cx;
    let y = up[1] * v + ray[1] * t;
    let z = up[2] * v + ray[2] * t;
    while (t < end) {
      const d = dist(x, y, z);
      if (d < 0.012) return [x, y, z, t];
      const step = Math.max(0.02, d * 0.86);
      t += step;
      y += ray[1] * step;
      z += ray[2] * step;
    }
    return null;
  };
  /** El color de un punto de la superficie: [r, g, b] con luz y, después, el color de la pieza. */
  const shade = (p, [x, y, z]) => {
    // Inclinación de la superficie, con el amasado.
    const q = p.local(x, y, z);
    const f = (dx, dy, dz) => dist(x + dx, y + dy, z + dz) - (p.skin ? p.skin * kneaded(q[0] + dx, q[1] + dy, q[2] + dz, p.seed) : 0);
    const e1 = f(E, -E, -E);
    const e2 = f(-E, -E, E);
    const e3 = f(-E, E, -E);
    const e4 = f(E, E, E);
    const [nx, ny, nz] = unit([e1 - e2 - e3 + e4, -e1 - e2 + e3 + e4, -e1 + e2 - e3 + e4]);
    // Rincones: cuánto lugar hay alrededor.
    let occ = 0;
    let weight = 1;
    for (const r of [0.35, 0.9, 1.7, 2.6]) {
      occ += Math.max(0, r - dist(x + nx * r, y + ny * r, z + nz * r)) * weight;
      weight *= 0.62;
    }
    const ao = clamp(1 - occ * 0.42, 0.25, 1);
    // Sombra: un rayo hacia la luz.
    const facing = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
    let sun = 1;
    if (facing > 0) {
      for (let r = 0.25; r < 20; ) {
        const d = dist(x + nx * 0.12 + LIGHT[0] * r, y + ny * 0.12 + LIGHT[1] * r, z + nz * 0.12 + LIGHT[2] * r);
        sun = Math.min(sun, (5.5 * d) / r + 0.12);
        if (sun < 0.13) break;
        r += clamp(d, 0.2, 2.4);
      }
      sun = smooth(0.1, 1, sun);
    }
    const view = -(nx * ray[0] + ny * ray[1] + nz * ray[2]);
    const direct = Math.max(0, facing) * 0.9 * sun + 0.1 * (0.5 + 0.5 * facing);
    const sky = (0.52 + 0.3 * ny + 0.18 * nz) * ao;
    const spec = p.shine * sun * Math.pow(Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), 26);
    const color = p.paint(x, y, z);
    // Granito del color: la plastilina no es pareja.
    const grain = 1 + (p.skin ? 0.05 * noise3(q[0] * 3.1, q[1] * 3.1, q[2] * 3.1, p.seed + 21) + 0.04 * noise3(q[0] * 0.5, q[1] * 0.5, q[2] * 0.5, p.seed + 23) : 0);
    const rim = lerp(0.74, 1, smooth(0, 0.42, view));
    const c = [0, 1, 2].map((n) => {
      const base = toLinear(color[n] * grain);
      // La piel deja pasar luz: en la sombra se pone rojiza en vez de gris.
      const through = p.warm * (1 - direct) * WARM[n];
      const lit = base * (SUN[n] * direct * 1.06 + SKY[n] * sky * 1.16 + through) + spec * SUN[n] * 0.5;
      return lerp(lit * rim, base, p.glow);
    });
    return [c, color];
  };

  // Primero, un rayo cada 2 × 2 muestras. Donde el dibujo es parejo alcanza con ese; en los
  // bordes (de la figura, de una pieza o de un color) se calculan las cuatro.
  const step = s >= 8 ? 2 : 1;
  const cw = Math.ceil(pw / step);
  const ch = Math.ceil(ph / step);
  const cells2 = new Array(cw * ch).fill(null);
  const spot = (sx, sy) => {
    const hit = trace(sx, sy);
    if (!hit) return null;
    const p = pick(hit[0], hit[1], hit[2]);
    const [lit, color] = shade(p, hit);
    return { p, t: hit[3], lit, color };
  };
  // Lo que hay que dibujar: todo, o los recuadros del retoque.
  const wanted = (i, j) => {
    if (!retoque) return true;
    const x = ((i + 0.5) * step) / s;
    const y = ((j + 0.5) * step) / s;
    return retoque.cajas.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);
  };
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (wanted(i, j)) cells2[j * cw + i] = spot(((i + 0.5) * step) / s, ((j + 0.5) * step) / s);
  const paint = (px, py, c) => {
    const o = (py * pw + px) * 4;
    out[o] = c.lit[0];
    out[o + 1] = c.lit[1];
    out[o + 2] = c.lit[2];
    out[o + 3] = 1;
  };
  const same = (a, b) => (!a && !b) || (a && b && a.p === b.p && Math.abs(a.t - b.t) < 0.4 && Math.abs(a.color[0] - b.color[0]) + Math.abs(a.color[1] - b.color[1]) + Math.abs(a.color[2] - b.color[2]) < 0.09);
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      if (!wanted(i, j)) continue;
      const c = cells2[j * cw + i];
      let even = step > 1;
      for (let b = -1; even && b <= 1; b++) {
        for (let a = -1; even && a <= 1; a++) {
          const [x, y] = [i + a, j + b];
          if (x >= 0 && y >= 0 && x < cw && y < ch && !same(c, cells2[y * cw + x])) even = false;
        }
      }
      if (even && !c && !retoque) continue;
      for (let b = 0; b < step; b++) {
        for (let a = 0; a < step; a++) {
          const px = i * step + a;
          const py = j * step + b;
          if (px >= pw || py >= ph) continue;
          const q = even || step === 1 ? c : spot((px + 0.5) / s, (py + 0.5) / s);
          if (q) paint(px, py, q);
          else if (retoque) out.fill(0, (py * pw + px) * 4, (py * pw + px) * 4 + 4);
        }
      }
    }
  }
  clay.data = out;
  return clay;
}
