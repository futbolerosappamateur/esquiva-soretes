// Formas para armar objetos de plastilina de frente. Cada forma es una función (x, y) que
// dice a qué distancia está el borde: positiva adentro, negativa afuera.
import { clayOf } from './exportar.mjs';
import { clamp, hex, insideBox, knead, lerp, mixColor, roundEdge, smooth, thumb } from './plastilina.mjs';

const FLOOR_SHADOW = hex('#0e0a16');

/**
 * Anota dónde está una forma, así `model` no la calcula en el resto del dibujo.
 * `far`: cuánto se estira la distancia de un óvalo hacia su lado largo.
 */
export const within = (d, [x0, y0, x1, y1], far = 1) => Object.assign(d, { in: [x0, y0, x1, y1], far });

/** Rectángulo de esquinas redondeadas: centro, medio ancho, medio alto, radio y giro (radianes). */
export const box = (cx, cy, hw, hh, r = 0.6, turn = 0) => {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const ex = Math.abs(hw * c) + Math.abs(hh * s);
  const ey = Math.abs(hw * s) + Math.abs(hh * c);
  return within((x, y) => insideBox((x - cx) * c + (y - cy) * s, -(x - cx) * s + (y - cy) * c, hw, hh, Math.min(r, hw, hh)), [cx - ex, cy - ey, cx + ex, cy + ey]);
};
/** Bola u óvalo. */
export const ball = (cx, cy, rx, ry = rx) =>
  within((x, y) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry), [cx - rx, cy - ry, cx + rx, cy + ry], Math.max(rx, ry) / Math.min(rx, ry));
/** Choricito de un punto a otro. */
export const stick = (ax, ay, bx, by, r) =>
  within(
    (x, y) => {
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1));
      return r - Math.hypot(x - lerp(ax, bx, t), y - lerp(ay, by, t));
    },
    [Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r],
  );
/**
 * Figura de lados rectos, con las puntas redondeadas: los puntos [x, y] son su esqueleto y `r`,
 * cuánto engorda alrededor (con r = 1, un triángulo queda 1 u más grande y con las puntas romas).
 */
export const poly = (pts, r = 0) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return within(
    (x, y) => {
      let near = Infinity;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j];
        const [bx, by] = pts[i];
        const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1));
        near = Math.min(near, Math.hypot(x - lerp(ax, bx, t), y - lerp(ay, by, t)));
        if (by > y !== ay > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx) inside = !inside;
      }
      return r + (inside ? near : -near);
    },
    [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r],
  );
};
/** La misma forma, `r` más grande (o más chica, si es negativo): para ponerle un borde atrás. */
export const grown = (d, r) => {
  const g = (x, y) => d(x, y) + r;
  return d.in ? within(g, [d.in[0] - r, d.in[1] - r, d.in[2] + r, d.in[3] + r], d.far) : g;
};
/** Varias formas pegadas: la unión se alisa con el dedo (`k`, cuánto). */
export const join = (k, ...shapes) => {
  const d = (x, y) => {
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
  if (!shapes.every((f) => f.in)) return d;
  const grow = Math.max(0, k) * 0.25;
  const edge = (i, pick) => pick(...shapes.map((f) => f.in[i]));
  return within(d, [edge(0, Math.min) - grow, edge(1, Math.min) - grow, edge(2, Math.max) + grow, edge(3, Math.max) + grow], Math.max(...shapes.map((f) => f.far)));
};
/** Una forma sin el pedazo que tapa la otra. */
export const cut = (a, b) => {
  const d = (x, y) => Math.min(a(x, y), -b(x, y));
  return a.in ? within(d, a.in, a.far) : d;
};
/** Sólo lo que comparten las dos. */
export const both = (a, b) => {
  const d = (x, y) => Math.min(a(x, y), b(x, y));
  if (!a.in || !b.in) return a.in || b.in ? within(d, (a.in ? a : b).in, (a.in ? a : b).far) : d;
  return within(d, [Math.max(a.in[0], b.in[0]), Math.max(a.in[1], b.in[1]), Math.min(a.in[2], b.in[2]), Math.min(a.in[3], b.in[3])], Math.max(a.far, b.far));
};

/** Las partes de una pieza, corridas y agrandadas, para ponerla adentro de otro dibujo. */
export const place = ({ w, h, parts }, x, y, s = 1) =>
  parts.map((p) => {
    const inside = (px, py) => px > x - 2 && px < x + w * s + 2 && py > y - 2 && py < y + h * s + 2;
    const d = (px, py) => (inside(px, py) ? p.d((px - x) / s, (py - y) / s) * s : -9);
    return {
      ...p,
      d: p.d.in ? within(d, [x + p.d.in[0] * s, y + p.d.in[1] * s, x + p.d.in[2] * s, y + p.d.in[3] * s], p.d.far) : d,
      ...(p.h ? { h: (px, py, d) => p.h((px - x) / s, (py - y) / s, d / s) * s } : { tall: (p.tall ?? 1) * s, bevel: (p.bevel ?? 1) * s }),
      ...(typeof p.color === 'function' ? { color: (px, py, d) => p.color((px - x) / s, (py - y) / s, d / s) } : {}),
    };
  });

/** El dibujo se reparte en cuadraditos de este lado (u): cada uno sabe qué partes tiene cerca. */
const CELL = 8;

/**
 * Arma un objeto con partes, de adelante hacia atrás. Cada parte:
 *   d       la forma
 *   color   [r, g, b] o una función (x, y, d)
 *   tall    cuánto sobresale, y `bevel`, qué tan ancho es el canto redondeado
 *   h       el relieve a mano, (x, y, d), en vez de tall y bevel
 *   skin    cuánto se nota el amasado
 *   shine, glow, a   brillo, luz propia y opacidad
 *   flat    no le hace sombra a lo que tiene atrás
 *   cast    qué tan lejos cae su sombra (1: lo que está apoyado)
 *   sunk    qué tan hundida está (un revoque saltado): el borde de lo que la rodea le hace sombra
 *   veil    en vez de tapar, tiñe lo de atrás: (x, y, d) → cuánto (un reflejo en el vidrio)
 *   lit     de noche tiene luz: con qué color (true: el suyo). Ver `lights`
 * `floor` es la sombra que hace en el piso: la forma (d), hasta dónde se difumina (soft) y cuánto oscurece (dark).
 * `warp` tuerce apenas todo el dibujo, como hecho a mano: (x, y) → [dx, dy], a lo sumo 1 u.
 * Con `lights` sale sólo lo que se prende de noche, recortado por lo que tiene adelante.
 */
export function model(w, h, parts, { zoom = 1, seed = 1, shadow = 0.42, floor = null, warp = null, lights = false } = {}) {
  const cols = Math.ceil(w / CELL);
  const near = Array.from({ length: cols * Math.ceil(h / CELL) }, () => []);
  parts.forEach((p, k) => {
    const m = 1.4 * Math.max(1, p.cast ?? 1) * (p.d.far ?? 1) + (warp ? 1 : 0);
    const [x0, y0, x1, y1] = p.d.in ? [p.d.in[0] - m, p.d.in[1] - m, p.d.in[2] + m, p.d.in[3] + m] : [0, 0, w, h];
    for (let j = Math.max(0, Math.floor(y0 / CELL)); j * CELL < Math.min(h, y1); j++) {
      for (let i = Math.max(0, Math.floor(x0 / CELL)); i * CELL < Math.min(w, x1); i++) near[j * cols + i].push(k);
    }
  });
  return clayOf(w, h, { front: true, zoom }).render((px, py) => {
    const here = near[Math.floor(py / CELL) * cols + Math.floor(px / CELL)];
    let x = px;
    let y = py;
    if (warp) {
      const [dx, dy] = warp(px, py);
      x += dx;
      y += dy;
    }
    let dark = 0;
    let veil = 0;
    let tone = null;
    for (const k of here) {
      const p = parts[k];
      const d = p.d(x, y);
      if (p.veil) {
        if (d > 0 && !lights) {
          veil = p.veil(x, y, d);
          tone = p.color;
        }
        continue;
      }
      if (d > 0) {
        if (lights && !p.lit) return null;
        const relief = p.h ? p.h(x, y, d) : (p.tall ?? 1) * roundEdge(d, p.bevel ?? 1);
        const skin = (p.skin ?? 1) * (0.32 * knead(x * 1.7, y * 1.7, seed + k * 7) + 0.3 * thumb(x * 1.5, y * 1.5, seed + k * 7 + 3, 9, 0.45));
        const paint = lights && p.lit !== true ? p.lit : p.color;
        let color = typeof paint === 'function' ? paint(x, y, d) : paint;
        if (veil > 0) color = mixColor(color, tone, veil);
        const under = p.sunk ? 1 - 0.5 * smooth(0.5 * p.sunk, -0.3 * p.sunk, p.d(x - 0.4 * p.sunk, y - 0.5 * p.sunk)) : 1;
        return {
          h: relief + skin * smooth(0, 0.7, d),
          color,
          a: p.a ?? 1,
          shade: lerp(1, 1 - shadow, dark) * lerp(0.82, 1, smooth(0, 0.3, d)) * under,
          shine: p.shine ?? 0.12,
          glow: lights ? Math.max(0.55, p.glow ?? 0) : (p.glow ?? 0),
        };
      }
      // La sombra que hace sobre lo de atrás, corrida hacia abajo a la derecha.
      const cast = p.cast ?? 1;
      if (!p.flat) dark = Math.max(dark, smooth(-0.9 * cast, 0.15, p.d(x - 0.4 * cast, y - 0.5 * cast)));
    }
    if (floor && !lights) {
      const a = floor.dark * smooth(-floor.soft, floor.soft * 0.4, floor.d(x, y));
      if (a > 0.004) return { h: 0, color: FLOOR_SHADOW, a, shine: 0 };
    }
    return null;
  });
}
