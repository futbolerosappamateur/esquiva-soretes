// Formas para armar objetos de plastilina de frente. Cada forma es una función (x, y) que
// dice a qué distancia está el borde: positiva adentro, negativa afuera.
import { clayOf } from './exportar.mjs';
import { clamp, hex, insideBox, knead, lerp, roundEdge, smooth, thumb } from './plastilina.mjs';

const FLOOR_SHADOW = hex('#0e0a16');

/** Rectángulo de esquinas redondeadas: centro, medio ancho, medio alto, radio y giro (radianes). */
export const box = (cx, cy, hw, hh, r = 0.6, turn = 0) => {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return (x, y) => insideBox((x - cx) * c + (y - cy) * s, -(x - cx) * s + (y - cy) * c, hw, hh, Math.min(r, hw, hh));
};
/** Bola u óvalo. */
export const ball = (cx, cy, rx, ry = rx) => (x, y) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry);
/** Choricito de un punto a otro. */
export const stick = (ax, ay, bx, by, r) => (x, y) => {
  const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1));
  return r - Math.hypot(x - lerp(ax, bx, t), y - lerp(ay, by, t));
};
/** Varias formas pegadas: la unión se alisa con el dedo (`k`, cuánto). */
export const join = (k, ...shapes) => (x, y) => {
  let out = -99;
  for (const f of shapes) {
    const d = f(x, y);
    if (k <= 0) out = Math.max(out, d);
    else {
      const t = Math.max(0, k - Math.abs(out - d)) / k;
      out = Math.max(out, d) + t * t * k * 0.25;
    }
  }
  return out;
};
/** Una forma sin el pedazo que tapa la otra. */
export const cut = (a, b) => (x, y) => Math.min(a(x, y), -b(x, y));
/** Sólo lo que comparten las dos. */
export const both = (a, b) => (x, y) => Math.min(a(x, y), b(x, y));

/** Las partes de una pieza, corridas y agrandadas, para ponerla adentro de otro dibujo. */
export const place = ({ w, h, parts }, x, y, s = 1) =>
  parts.map((p) => {
    const inside = (px, py) => px > x - 2 && px < x + w * s + 2 && py > y - 2 && py < y + h * s + 2;
    return {
      ...p,
      d: (px, py) => (inside(px, py) ? p.d((px - x) / s, (py - y) / s) * s : -9),
      ...(p.h ? { h: (px, py, d) => p.h((px - x) / s, (py - y) / s, d / s) * s } : { tall: (p.tall ?? 1) * s, bevel: (p.bevel ?? 1) * s }),
      ...(typeof p.color === 'function' ? { color: (px, py, d) => p.color((px - x) / s, (py - y) / s, d / s) } : {}),
    };
  });

/**
 * Arma un objeto con partes, de adelante hacia atrás. Cada parte:
 *   d       la forma
 *   color   [r, g, b] o una función (x, y, d)
 *   tall    cuánto sobresale, y `bevel`, qué tan ancho es el canto redondeado
 *   h       el relieve a mano, (x, y, d), en vez de tall y bevel
 *   skin    cuánto se nota el amasado
 *   shine, glow, a   brillo, luz propia y opacidad
 *   flat    no le hace sombra a lo que tiene atrás
 * `floor` es la sombra que hace en el piso: la forma (d), hasta dónde se difumina (soft) y cuánto oscurece (dark).
 */
export function model(w, h, parts, { zoom = 1, seed = 1, shadow = 0.42, floor = null } = {}) {
  return clayOf(w, h, { front: true, zoom }).render((x, y) => {
    let dark = 0;
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      const d = p.d(x, y);
      if (d > 0) {
        const relief = p.h ? p.h(x, y, d) : (p.tall ?? 1) * roundEdge(d, p.bevel ?? 1);
        const skin = (p.skin ?? 1) * (0.32 * knead(x * 1.7, y * 1.7, seed + k * 7) + 0.3 * thumb(x * 1.5, y * 1.5, seed + k * 7 + 3, 9, 0.45));
        return {
          h: relief + skin * smooth(0, 0.7, d),
          color: typeof p.color === 'function' ? p.color(x, y, d) : p.color,
          a: p.a ?? 1,
          shade: lerp(1, 1 - shadow, dark) * lerp(0.82, 1, smooth(0, 0.3, d)),
          shine: p.shine ?? 0.12,
          glow: p.glow ?? 0,
        };
      }
      // La sombra que hace sobre lo de atrás, corrida hacia abajo a la derecha.
      if (!p.flat) dark = Math.max(dark, smooth(-0.9, 0.15, p.d(x - 0.4, y - 0.5)));
    }
    if (floor) {
      const a = floor.dark * smooth(-floor.soft, floor.soft * 0.4, floor.d(x, y));
      if (a > 0.004) return { h: 0, color: FLOOR_SHADOW, a, shine: 0 };
    }
    return null;
  });
}
