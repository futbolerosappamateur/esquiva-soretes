// Las piezas con las que se arman las casas (scripts/fachadas/casas.mjs): revoque, ladrillos,
// puertas, ventanas, rejas, plantas... Cada función devuelve sus partes, de adelante hacia atrás.
//
// Todo está a escala real: un metro son 31 unidades (una puerta de 2,2 m, 68 u). Las alturas se
// cuentan desde la vereda para arriba; el juego muestra las primeras 128 u y el dibujo tiene
// 4 u más, por si la pantalla tiembla.
import { ball, both, box, cut, join, stick, within } from '../plastilina/formas.mjs';
import { letters, textWidth } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, insideBox, lerp, mixColor, noise, range, roundEdge, smooth } from '../plastilina/plastilina.mjs';

/** Alto del dibujo (u). */
export const H = 132;
/** De una altura sobre la vereda a la y del dibujo. */
export const Y = (up) => H - up;

export const rgb = (c) => (typeof c === 'string' ? hex(c) : c);
const WHITE = [1, 1, 1];
const BLACK = [0.05, 0.04, 0.06];
export const lighter = (c, t) => mixColor(rgb(c), WHITE, t);
export const darker = (c, t) => mixColor(rgb(c), BLACK, t);

/** Rectángulo entre dos anchos y dos alturas sobre la vereda. */
export const rect = (x0, u0, x1, u1, r = 0.8, turn = 0) => box((x0 + x1) / 2, Y((u0 + u1) / 2), (x1 - x0) / 2, (u1 - u0) / 2, r, turn);
/** Una bola a esa altura. */
export const blob = (x, u, rx, ry = rx) => ball(x, Y(u), rx, ry);
/** Un choricito entre dos puntos, con alturas. */
export const rod = (x0, u0, x1, u1, r) => stick(x0, Y(u0), x1, Y(u1), r);
/** Un hueco con arco arriba: ancho, alto hasta donde empieza el arco y cuánto sube. */
export const arch = (x0, u0, x1, u1, rise) => {
  const cx = (x0 + x1) / 2;
  const hw = (x1 - x0) / 2;
  if (rise <= 0) return rect(x0, u0, x1, u1);
  // Arco de círculo que pasa por las dos puntas y por el medio.
  const radius = (hw * hw + rise * rise) / (2 * rise);
  const cy = Y(u1 + rise - radius);
  const cap = (x, y) => radius - Math.hypot(x - cx, y - cy);
  const body = rect(x0, u0, x1, u1 + rise, 0.4);
  return within((x, y) => (y < Y(u1) ? Math.min(body(x, y), cap(x, y)) : body(x, y)), body.in);
};
/** Un marco: la forma de afuera sin la de adentro. */
export const ring = (outer, inner) => cut(outer, inner);
/** Agranda (o achica) una forma. */
export const grow = (d, k) => (d.in ? within((x, y) => d(x, y) + k, [d.in[0] - k, d.in[1] - k, d.in[2] + k, d.in[3] + k], d.far) : (x, y) => d(x, y) + k);

// ================================================================== materiales

/** Crestas de la llana: donde termina cada pasada queda un filito. */
export function trowel(seed, k = 1) {
  return (x, y) => {
    const wx = x + 5 * noise(x / 26, y / 22, seed + 1);
    const wy = y + 5 * noise(x / 24, y / 26, seed + 2);
    const a = noise(wx / 17, wy / 8.5, seed + 3);
    const b = noise(wx / 9 + 9, wy / 15, seed + 4);
    return k * (0.62 * smooth(0.13, 0, Math.abs(a)) * smooth(-0.35, 0.5, b) + 0.55 * a + 0.13 * fbm(x, y, 2.6, 2, seed + 5));
  };
}

/** Pintura de una pared: manchones apenas más claros o más oscuros y humedad cerca de la vereda. */
export function painted(base, seed, { damp = 0.3, sun = 0.16 } = {}) {
  const c = rgb(base);
  const light = lighter(c, 0.4);
  const dark = darker(c, 0.42);
  const wet = mixColor(darker(c, 0.5), hex('#6d6a52'), 0.35);
  return (x, y) => {
    const n = fbm(x, y, 38, 3, seed);
    let out = mixColor(c, n > 0 ? light : dark, clamp(Math.abs(n) * 1.5) * sun);
    const up = H - y + 11 * fbm(x, y, 15, 3, seed + 3);
    out = mixColor(out, wet, damp * smooth(24, 1, up));
    return out;
  };
}

/** Una pared de revoque de x0 a x1 y de la vereda hasta `top`. */
export function wall(x0, x1, top, color, { seed = 1, rough = 1, from = -3, damp, sun, edge = 1.2 } = {}) {
  const t = trowel(seed, rough);
  return { d: rect(x0, from, x1, top, 0.5), color: painted(color, seed, { damp, sun }), h: (x, y, d) => 0.9 * roundEdge(d, edge) + t(x, y), skin: 0.35, shine: 0.05, flat: true, soft: true };
}

/** Pared de ladrillos trabados. `size` = largo y alto de cada uno. */
export function bricks({ seed = 1, size = [11, 4.7], joint = 0.75, colors = ['#b9512f', '#cf6a3f', '#a34427'], mortar = '#c9b299', rough = 1 } = {}) {
  const [w, h] = size;
  const [mid, light, dark] = colors.map(rgb);
  const grout = rgb(mortar);
  const at = (x, y) => {
    const row = Math.floor(y / h);
    const sx = x + (row & 1 ? w / 2 : 0);
    const col = Math.floor(sx / w);
    const r = (n) => hash(col, row, seed + n);
    const turn = range(r(6), -0.02, 0.02);
    const lx = sx - (col + 0.5) * w - range(r(1), -0.25, 0.25);
    const ly = y - (row + 0.5) * h - range(r(2), -0.16, 0.16) + lx * turn;
    return { d: insideBox(lx, ly, (w - joint) / 2 - 0.25 * r(3), (h - joint) / 2 - 0.2 * r(4), 0.95), tone: r(5), id: col * 31 + row * 17 };
  };
  return {
    color: (x, y) => {
      const b = at(x, y);
      if (b.d <= 0) return grout;
      const c = b.tone < 0.5 ? mixColor(dark, mid, b.tone * 2) : mixColor(mid, light, b.tone * 2 - 1);
      return mixColor(c, dark, 0.22 * clamp(0.5 + fbm(x, y, 5, 2, seed + b.id)));
    },
    h: (x, y) => {
      const b = at(x, y);
      return b.d <= 0 ? 0.1 * fbm(x, y, 1.6, 2, seed + 9) : 1.15 * roundEdge(b.d, 1.15) + rough * (0.24 * fbm(x, y, 3.2, 2, seed + b.id) + 0.4 * (b.tone - 0.5));
    },
    skin: 0.35,
    shine: 0.05,
  };
}
export const brickWall = (x0, x1, top, opts = {}) => ({ d: rect(x0, opts.from ?? -3, x1, top, 0.5), ...bricks(opts), flat: true, soft: true });

/** Un pedazo de revoque saltado, con los ladrillos a la vista y el revoque grueso alrededor. */
export function chip(cx, u, rx, ry, seed, opts = {}) {
  const base = blob(cx, u, rx, ry);
  const edge = (x, y) => base(x, y) + 3.4 * fbm(x, y, 9, 3, seed) + 0.5 * noise(x / 1.6, y / 1.6, seed + 8);
  const bounds = [cx - rx - 5, Y(u) - ry - 5, cx + rx + 5, Y(u) + ry + 5];
  const hole = within((x, y) => edge(x, y) - 1.5, bounds, Math.max(rx, ry) / Math.min(rx, ry));
  const rim = within(edge, bounds, Math.max(rx, ry) / Math.min(rx, ry));
  return [
    { d: hole, ...bricks({ seed, ...opts }), sunk: 1.8, flat: true, soft: true },
    { d: rim, color: rgb(opts.plaster ?? '#cdbb9f'), h: (x, y) => 0.35 * fbm(x, y, 2.2, 2, seed + 4), skin: 0.4, sunk: 1.1, flat: true, soft: true, shine: 0.03 },
  ];
}

/** Una grieta finita: puntos con sus alturas. */
export function crack(points, r = 0.34) {
  const line = points.slice(1).map(([x, u], i) => rod(points[i][0], points[i][1], x, u, r * (1 - 0.5 * (i / points.length))));
  return { d: join(0, ...line), color: hex('#3a2f2c'), h: () => -0.4, skin: 0, flat: true, soft: true, shine: 0 };
}

/** Piedras encajadas (un zócalo): cada una con su color. */
export function stones({ seed = 1, size = 13, colors = ['#a08a72', '#b7a188', '#87735f'], mortar = '#6a5d50' } = {}) {
  const [mid, light, dark] = colors.map(rgb);
  const grout = rgb(mortar);
  const at = (x, y) => {
    const cx = Math.floor(x / size);
    const cy = Math.floor((y * 1.45) / size);
    let best = 1e9;
    let second = 1e9;
    let id = 0;
    for (let j = cy - 1; j <= cy + 1; j++) {
      for (let i = cx - 1; i <= cx + 1; i++) {
        const px = (i + range(hash(i, j, seed), 0.12, 0.88)) * size;
        const py = ((j + range(hash(i, j, seed + 1), 0.12, 0.88)) * size) / 1.45;
        const d = Math.hypot(x - px, (y - py) * 1.3);
        if (d < best) {
          second = best;
          best = d;
          id = hash(i, j, seed + 2);
        } else if (d < second) second = d;
      }
    }
    return { d: (second - best) / 2 - 0.45, id };
  };
  return {
    color: (x, y) => {
      const s = at(x, y);
      if (s.d <= 0) return grout;
      const c = s.id < 0.5 ? mixColor(dark, mid, s.id * 2) : mixColor(mid, light, s.id * 2 - 1);
      return mixColor(c, dark, 0.25 * clamp(0.5 + fbm(x, y, 6, 2, seed)));
    },
    h: (x, y) => {
      const s = at(x, y);
      return s.d <= 0 ? 0 : 1.7 * roundEdge(s.d, 2.4) + 0.35 * fbm(x, y, 4, 3, seed + 7);
    },
    skin: 0.4,
    shine: 0.06,
  };
}

/** Bloques de piedra (o revoque marcado) en hiladas: `size` = largo y alto. */
export function blocks({ seed = 1, size = [34, 15], joint = 0.8, color = '#d9cbb0', depth = 1 } = {}) {
  const [w, h] = size;
  const paint = painted(color, seed, { damp: 0.35 });
  const at = (x, y) => {
    const row = Math.floor((H - y) / h);
    const sx = x + (row & 1 ? w / 2 : 0);
    const col = Math.floor(sx / w);
    return { d: insideBox(sx - (col + 0.5) * w, H - y - (row + 0.5) * h, (w - joint) / 2, (h - joint) / 2, 0.9), id: hash(col, row, seed) };
  };
  return {
    color: (x, y) => {
      const b = at(x, y);
      const c = paint(x, y);
      return b.d <= 0 ? darker(c, 0.45) : mixColor(c, b.id > 0.5 ? WHITE : BLACK, 0.09 * Math.abs(b.id - 0.5) * 2);
    },
    h: (x, y) => depth * 1.1 * roundEdge(at(x, y).d, 1.3) + 0.4 * fbm(x, y, 8, 3, seed + 3),
    skin: 0.35,
    shine: 0.05,
  };
}

/** Madera pintada: la veta va para arriba (o de costado, con `flat`). */
export function wood(color, seed = 1, { across = false, wear = 0.35 } = {}) {
  const c = rgb(color);
  const dark = darker(c, 0.4);
  const light = lighter(c, 0.28);
  return (x, y) => {
    const g = across ? fbm(x * 0.22, y * 2.1, 2.4, 3, seed) : fbm(x * 2.1, y * 0.22, 2.4, 3, seed);
    return mixColor(c, g > 0 ? light : dark, clamp(Math.abs(g) * 1.6) * wear);
  };
}
/** El relieve de la veta. */
export const grain = (seed, across = false) => (x, y) => 0.16 * (across ? fbm(x * 0.2, y * 2.4, 2.2, 2, seed) : fbm(x * 2.4, y * 0.2, 2.2, 2, seed));

// ================================================================== aberturas

/** Tablero de una puerta: canaleta alrededor y el centro levantado. */
const panel = (d, lift = 0.8) => (d <= 0 ? 0 : d < 1.1 ? -0.95 * Math.sin((d / 1.1) * Math.PI) : lift * smooth(1.1, 2.6, d));

/**
 * Una hoja de puerta de madera con tableros. `rows`: cada fila de tableros, con sus alturas
 * relativas (0 a 1), y cuántos tableros tiene.
 */
export function leaf(x0, u0, x1, u1, color, { rows = [[0.06, 0.36, 1], [0.42, 0.94, 1]], seed = 1, margin = 3 } = {}) {
  const w = x1 - x0;
  const h = u1 - u0;
  const shapes = rows.flatMap(([a, b, n]) =>
    Array.from({ length: n }, (_, i) => {
      const each = (w - margin * (n + 1)) / n;
      const px = x0 + margin + i * (each + margin);
      return rect(px, u0 + a * h, px + each, u0 + b * h, 0.6);
    }),
  );
  const paint = wood(color, seed);
  const g = grain(seed + 2);
  const depth = (x, y) => shapes.reduce((m, f) => Math.max(m, f(x, y)), -9);
  return {
    d: rect(x0, u0, x1, u1, 0.7),
    color: (x, y) => {
      const d = depth(x, y);
      return d > 0 && d < 1 ? darker(paint(x, y), 0.32 * Math.sin(d * Math.PI)) : paint(x, y);
    },
    h: (x, y, d) => 0.9 * roundEdge(d, 0.9) + panel(depth(x, y)) + g(x, y),
    skin: 0.45,
    shine: 0.14,
  };
}

/** El hueco oscuro detrás de una abertura. */
export const hollow = (d, color = '#2a2330', lit = null) => ({ d, color: rgb(color), h: () => -2.5, skin: 0, shine: 0, flat: true, ...(lit ? { lit: rgb(lit) } : {}) });

/** Vidrio con su reflejo en diagonal. */
export function glass(d, { color = '#4b6a80', lit = null, seed = 1, a = 1 } = {}) {
  const c = rgb(color);
  const [x0, y0, x1, y1] = d.in;
  const span = x1 - x0 + (y1 - y0) * 0.5;
  return {
    d,
    color: (x, y) => {
      const t = (x - x0 + (y - y0) * 0.5) / span + 0.03 * noise(x / 9, y / 9, seed);
      const band = Math.max(smooth(0.05, 0.02, Math.abs(t - 0.32) - 0.07), 0.6 * smooth(0.03, 0.01, Math.abs(t - 0.49) - 0.02));
      return mixColor(mixColor(c, BLACK, 0.25 * clamp((y - y0) / (y1 - y0))), hex('#dcebf2'), 0.34 * band);
    },
    h: () => -1.8,
    skin: 0,
    shine: 0.25,
    flat: true,
    a,
    ...(lit ? { lit: rgb(lit) } : {}),
  };
}

/** Reflejo sobre lo que está detrás de un vidrio (una vidriera). */
export function shimmer(d, { k = 0.3, tint = '#e3f0f6' } = {}) {
  const [x0, y0, x1, y1] = d.in;
  const span = x1 - x0 + (y1 - y0) * 0.6;
  return {
    d,
    color: rgb(tint),
    veil: (x, y) => {
      const t = (x - x0 + (y1 - y) * 0.6) / span + 0.02 * noise(x / 12, y / 12, 5);
      const band = (at, half) => smooth(half, half * 0.6, Math.abs(t - at));
      return k * Math.max(band(0.2, 0.07), 0.6 * band(0.31, 0.025), 0.8 * band(0.7, 0.05), 0.2);
    },
  };
}

/** Cortina con pliegues, de x0 a x1; `scallop` = ondas del borde de abajo. */
export function curtain(x0, u0, x1, u1, color = '#f1e6d0', { folds = 3.4, seed = 1, lit = '#ffd98c', scallop = 0 } = {}) {
  const c = rgb(color);
  const body = rect(x0, u0, x1, u1, 0.5);
  const fold = (x, y) => Math.sin(((x + 0.7 * noise(x / 6, y / 16, seed)) / folds) * Math.PI * 2);
  const hem = (x) => (scallop ? scallop * Math.abs(Math.sin((x / (scallop * 2.6)) * Math.PI)) : 0);
  return {
    d: scallop ? within((x, y) => Math.min(body(x, y), Y(u0) - scallop + hem(x) - y), body.in) : body,
    color: (x, y) => mixColor(c, darker(c, 0.35), 0.4 * clamp(0.5 - 0.5 * fold(x, y))),
    h: (x, y) => -1.4 + 0.55 * fold(x, y),
    skin: 0.25,
    shine: 0.03,
    flat: true,
    ...(lit ? { lit: (x, y) => mixColor(rgb(lit), hex('#f08a30'), 0.35 * clamp(0.5 - 0.5 * fold(x, y))) } : {}),
  };
}

/** Celosía: tablillas de costado, en una hoja con marco. */
export function slats(x0, u0, x1, u1, color, { step = 2.5, seed = 1, frame = 1.8 } = {}) {
  const outer = rect(x0, u0, x1, u1, 0.6);
  const inner = rect(x0 + frame, u0 + frame, x1 - frame, u1 - frame, 0.3);
  const paint = wood(color, seed, { across: true });
  return {
    d: outer,
    color: (x, y) => {
      if (inner(x, y) <= 0) return paint(x, y);
      const t = ((H - y) / step) % 1;
      return darker(paint(x, y), 0.45 * smooth(0.3, 0, t));
    },
    h: (x, y, d) => {
      if (inner(x, y) <= 0) return 1.1 * roundEdge(d, 0.8);
      const t = ((H - y) / step) % 1;
      return 0.1 + 0.85 * t * smooth(1, 0.86, t);
    },
    skin: 0.35,
    shine: 0.1,
  };
}

/** Persiana de enrollar bajada: tablitas horizontales. */
export function blind(x0, u0, x1, u1, color, { step = 3, seed = 1 } = {}) {
  const c = rgb(color);
  return {
    d: rect(x0, u0, x1, u1, 0.3),
    color: (x, y) => {
      const t = ((H - y - u0) / step) % 1;
      return mixColor(mixColor(c, darker(c, 0.5), 0.5 * smooth(0.18, 0, t)), lighter(c, 0.3), 0.18 * clamp(fbm(x, y, 14, 2, seed)));
    },
    h: (x, y) => {
      const t = (((H - y - u0) / step) % 1) - 0.5;
      return -1.1 + 0.9 * Math.sqrt(Math.max(0, 1 - (t / 0.52) ** 2));
    },
    skin: 0.35,
    shine: 0.12,
  };
}

/** Rejas: barrotes parados con sus travesaños. `u` = alturas de los travesaños. */
export function bars(x0, u0, x1, u1, { step = 5.4, r = 0.72, rails = null, color = '#2e2b33', tips = false, hoops = false, cast = 2.4 } = {}) {
  const n = Math.max(2, Math.round((x1 - x0) / step));
  const xs = Array.from({ length: n + 1 }, (_, i) => lerp(x0, x1, i / n));
  const ups = rails ?? [u0 + 4, u1 - 4];
  const iron = { color: rgb(color), tall: 0.95, bevel: 0.9, skin: 0.35, shine: 0.28, cast };
  const out = [];
  if (hoops) {
    // Anillitos entre barrote y barrote.
    const rings = xs.slice(1).map((x, i) => cut(blob((x + xs[i]) / 2, ups.at(-1) - 3.1, 2.2), blob((x + xs[i]) / 2, ups.at(-1) - 3.1, 1.15)));
    out.push({ ...iron, d: join(0, ...rings) });
  }
  out.push({ ...iron, d: join(0, ...ups.map((u) => rect(x0 - 1, u - 0.75, x1 + 1, u + 0.75, 0.6))), tall: 1.15 });
  const poles = xs.map((x) => rod(x, u0, x, u1, r));
  if (tips) for (const x of xs) poles.push(blob(x, u1 + 1.4, 1.25, 1.9));
  out.push({ ...iron, d: join(0, ...poles) });
  return out;
}

/**
 * Una ventana: x del centro, altura del antepecho, ancho y alto del hueco.
 *   trim    color del marco de revoque (null: sin marco)
 *   frame   color de la madera
 *   arch    cuánto sube el arco
 *   shutter color de los postigos abiertos a los costados
 *   blind   [color, cuánto está bajada (0 a 1)]
 *   curtain color de la cortina, y `lace`, que sea corta y con ondas
 *   bars    opciones de la reja (true: la común)
 *   lit     de noche hay luz adentro
 */
export function windowAt(cx, u0, w, h, { trim = '#f3ead6', frame = '#6a4327', arch: rise = 0, shutter = null, blind: roll = null, curtain: cloth = '#f1e6d0', lace = false, bars: grid = null, lit = true, sill = true, seed = 1, panes = 2, inside = '#3a2d33', keystone = false, border = 4 } = {}) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const u1 = u0 + h - rise;
  const hole = arch(x0, u0, x1, u1, rise);
  const out = [];
  if (grid) {
    const g = grid === true ? {} : grid;
    const over = g.over ?? 1.5;
    out.push(...bars(x0 - over, u0 - 1, x1 + over, u0 + h - rise + (g.top ?? 1), { rails: [u0 + 5, u0 + (h - rise) * 0.52, u0 + h - rise - 5], ...g }));
  }
  if (sill) out.push({ d: rect(x0 - 5, u0 - 4.2, x1 + 5, u0 - 0.2, 1.1), color: painted(trim ?? '#e6dcc6', seed + 40, { damp: 0 }), tall: 1.7, bevel: 1.4, skin: 0.7, cast: 2.8, shine: 0.05 });
  if (shutter) {
    const sw = Math.min(w * 0.46, 17);
    const gap = trim ? border - 1 : 0.6;
    for (const [a, b] of [[x0 - gap - sw, x0 - gap], [x1 + gap, x1 + gap + sw]]) {
      out.push({ ...slats(a, u0 + 0.5, b, u1, shutter, { seed: seed + a }), cast: 2.2 });
    }
  }
  if (trim) {
    const outer = arch(x0 - border, u0 - 0.5, x1 + border, u1 + (rise ? 0 : border), rise ? rise + border * 0.9 : 0);
    if (keystone) out.push({ d: box(cx, Y(u0 + h + border * 0.6), border * 0.95, border * 1.05, 0.7), color: painted(trim, seed + 41, { damp: 0 }), tall: 1.7, bevel: 1.2, skin: 0.6, cast: 1.6, shine: 0.05 });
    out.push({ d: ring(outer, hole), color: painted(trim, seed + 42, { damp: 0.1 }), tall: 1.35, bevel: 1.3, skin: 0.7, cast: 3, shine: 0.05 });
  }
  if (roll) {
    const [color, down] = roll;
    if (down > 0) {
      const slab = blind(x0, u0 + h * (1 - down), x1, u0 + h, color, { seed });
      out.push({ ...slab, d: both(slab.d, hole), cast: 2.2 });
    }
  }
  if (!roll || roll[1] < 1) {
    // Las hojas: bastidores de madera, un vidrio en cada paño.
    const f = 1.9;
    const each = w / panes;
    const cross = Math.min(u1 - 4, u0 + h * 0.64);
    const holes = Array.from({ length: panes }, (_, i) => [x0 + i * each + f, x0 + (i + 1) * each - f]).flatMap(([a, b]) => [
      rect(a, u0 + f, b, cross - f * 0.5, 0.5),
      both(rect(a, cross + f * 0.5, b, u0 + h, 0.5), grow(hole, -f)),
    ]);
    const wide = grow(hole, 0);
    const openings = join(0, ...holes);
    out.push({ d: cut(wide, openings), color: wood(frame, seed + 3), tall: 0.9, bevel: 0.8, skin: 0.3, cast: 1.8, shine: 0.12 });
    out.push(shimmer(hole, { k: 0.2 }));
    if (cloth) {
      const inHole = (p) => ({ ...p, d: both(p.d, hole) });
      if (lace) out.push(inHole(curtain(x0, u0 + h * 0.3, x1, u0 + h, cloth, { seed, scallop: 2, lit: lit ? '#ffdf9c' : null })));
      else {
        out.push(inHole(curtain(x0, u0, x0 + w * 0.34, u0 + h, cloth, { seed, lit: lit ? '#ffd98c' : null })));
        out.push(inHole(curtain(x1 - w * 0.34, u0, x1, u0 + h, cloth, { seed: seed + 5, lit: lit ? '#ffd98c' : null })));
      }
    }
    out.push(hollow(hole, inside, lit ? '#f2a94a' : null));
  }
  return out;
}

/** Picaporte y bocallave de bronce. */
export const knob = (x, u, r = 1.3) => ({ d: blob(x, u, r), color: hex('#d9a441'), tall: 1.4, bevel: r, shine: 0.7, skin: 0.2, cast: 1.2 });
/** Buzón de bronce en la puerta. */
export const mailSlot = (cx, u) => [
  { d: rect(cx - 2.6, u - 0.35, cx + 2.6, u + 0.35, 0.3), color: hex('#4a3417'), h: () => 0.2, skin: 0 },
  { d: rect(cx - 3.8, u - 1.4, cx + 3.8, u + 1.4, 0.7), color: hex('#cf9b3c'), tall: 0.9, bevel: 0.7, shine: 0.6, skin: 0.25 },
];

/**
 * Una puerta de calle: x del centro, ancho y alto. `leaves` = 1 o 2 hojas; `transom` = alto de la
 * banderola de vidrio de arriba (con `rise`, en arco); `trim` = marco de revoque.
 */
export function door(cx, w, h, color, { leaves = 1, transom = 0, rise = 0, trim = '#f3ead6', border = 4.4, step = 3.2, seed = 1, rows, lit = true, slot = false, keystone = false, frame = null } = {}) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const base = step;
  const u1 = base + h;
  const total = u1 + transom;
  const hole = arch(x0, base, x1, total, rise);
  const out = [];
  if (step) out.push({ d: rect(x0 - 5, -2, x1 + 5, step, 0.9), color: painted('#d9d3c6', seed + 60, { damp: 0.15 }), tall: 1.7, bevel: 1.2, skin: 0.5, cast: 1.5, shine: 0.16 });
  if (trim) {
    const outer = arch(x0 - border, -2, x1 + border, total + (rise ? 0 : border), rise ? rise + border * 0.9 : 0);
    if (keystone) out.push({ d: box(cx, Y(total + rise + border * 0.55), border * 0.9, border * 1.05, 0.7), color: painted(trim, seed + 61, { damp: 0 }), tall: 1.8, bevel: 1.2, skin: 0.6, cast: 1.6, shine: 0.05 });
    out.push({ d: ring(outer, hole), color: painted(trim, seed + 62, { damp: 0.28 }), tall: 1.4, bevel: 1.3, skin: 0.7, cast: 3.4, shine: 0.05 });
  }
  const wide = w / leaves;
  if (leaves === 2) out.push(knob(cx - 2.6, base + h * 0.46), knob(cx + 2.6, base + h * 0.46));
  else out.push(knob(x0 + 4, base + h * 0.46));
  if (slot) out.push(...mailSlot(leaves === 2 ? cx - wide / 2 : cx, base + h * 0.4));
  for (let i = 0; i < leaves; i++) out.push({ ...leaf(x0 + i * wide + 0.15, base, x0 + (i + 1) * wide - 0.15, u1, color, { rows, seed: seed + i * 5 }), cast: 1 });
  if (transom + rise > 0) {
    const wood2 = wood(frame ?? color, seed + 8);
    const pane = both(grow(hole, -1.6), rect(x0, u1 + 1.8, x1, total + rise + 2, 0.5));
    // Los rayos de la banderola.
    const cy = u1 + 1.6;
    const far = transom + rise + 6;
    const n = Math.max(1, Math.round(w / 11) - 1);
    const spokes =
      rise > 0
        ? [-0.62, 0, 0.62].map((a) => rod(cx, cy, cx + Math.sin(a) * far, cy + Math.cos(a) * far, 0.6))
        : Array.from({ length: n }, (_, i) => lerp(x0, x1, (i + 1) / (n + 1))).map((x) => rod(x, u1, x, total, 0.6));
    out.push({ d: both(join(0, ...spokes), hole), color: wood2, tall: 0.7, bevel: 0.6, skin: 0.2, cast: 1 });
    out.push({ d: cut(both(hole, rect(x0 - 1, u1 - 0.4, x1 + 1, total + rise + 2, 0.2)), pane), color: wood2, tall: 0.9, bevel: 0.8, skin: 0.3, cast: 1.6 });
    out.push(glass(hole, { color: '#55707f', lit: lit ? '#ffcf78' : null, seed }));
  }
  out.push(hollow(hole, '#241c22'));
  return out;
}

// ================================================================== detalles de la pared

/** Chapa con el número de la casa, azul y blanca como las de Buenos Aires. */
export function houseNumber(x, u, text) {
  const w = textWidth(text, 3.6) + 4.4;
  return [
    { d: letters(text, 3.6, x, Y(u) - 1.8), color: hex('#f7f4ea'), tall: 0.5, bevel: 0.4, skin: 0.1, shine: 0.3, flat: true },
    { d: cut(rect(x - w / 2 + 0.7, u - 3, x + w / 2 - 0.7, u + 3, 0.7), rect(x - w / 2 + 1.25, u - 2.45, x + w / 2 - 1.25, u + 2.45, 0.4)), color: hex('#f7f4ea'), tall: 0.35, bevel: 0.3, skin: 0, flat: true },
    { d: rect(x - w / 2, u - 3.7, x + w / 2, u + 3.7, 1.1), color: hex('#24509a'), tall: 0.9, bevel: 0.8, skin: 0.3, shine: 0.45, cast: 1.3 },
  ];
}

/** Farol de pared: brazo de hierro y pantalla. Devuelve también dónde está la luz. */
export function wallLamp(x, u, dir = 1) {
  const iron = { color: hex('#2c2a31'), tall: 1.1, bevel: 0.9, shine: 0.35, skin: 0.3, cast: 3 };
  const lx = x + dir * 9;
  return [
    { ...iron, d: join(0.8, rect(lx - 1.3, u + 1.2, lx + 1.3, u + 3.6, 0.8), box(lx, Y(u + 0.4), 5.4, 1.1, 1)) },
    { d: blob(lx, u - 2.2, 2.3, 2.6), color: hex('#ffeec2'), tall: 1.8, bevel: 2, shine: 0.6, skin: 0.1, lit: hex('#fff0c0'), cast: 1.5 },
    { ...iron, d: join(1, rod(x, u, x + dir * 2.5, u + 6.4, 0.75), rod(x + dir * 2.5, u + 6.4, lx - dir * 1.5, u + 6.6, 0.75), rod(lx - dir * 1.5, u + 6.6, lx, u + 3, 0.7)) },
    { ...iron, d: blob(x, u, 2.1), tall: 1.2, bevel: 1.6 },
  ];
}

/** Portero eléctrico. */
export const intercom = (x, u, n = 3) => [
  ...Array.from({ length: n }, (_, i) => ({ d: blob(x + 1, u + 2.2 - i * 2.1, 0.62), color: hex('#2f2c35'), tall: 0.5, bevel: 0.5, skin: 0, flat: true })),
  { d: rect(x - 2.6, u - 4.6, x + 2.6, u + 5.6, 0.7), color: hex('#b9bdc4'), tall: 0.8, bevel: 0.7, shine: 0.5, skin: 0.2 },
];

/** Gabinete del medidor de gas, a la altura de las rodillas. */
export function meter(x, u, w = 13, h = 16, color = '#b9b6ae') {
  const c = painted(color, x | 0, { damp: 0.3 });
  const vents = [0, 1, 2].map((i) => rect(x - w / 2 + 3, u + h - 5 - i * 1.9, x + w / 2 - 3, u + h - 4.2 - i * 1.9, 0.35));
  const box2 = [
    { d: join(0, ...vents), color: hex('#4a4744'), h: () => 0.1, skin: 0, flat: true },
    { d: blob(x + w / 2 - 2.6, u + h / 2, 0.8), color: hex('#5a5650'), tall: 0.7, bevel: 0.6, skin: 0, shine: 0.4 },
    { d: rect(x - w / 2 + 1.2, u + 1.2, x + w / 2 - 1.2, u + h - 1.2, 0.5), color: c, tall: 0.6, bevel: 0.6, skin: 0.4, shine: 0.18 },
    { d: rect(x - w / 2, u, x + w / 2, u + h, 0.7), color: (px, py) => darker(c(px, py), 0.14), tall: 0.7, bevel: 0.8, skin: 0.4, shine: 0.1 },
  ];
  return box2.map((p) => ({ ...p, soft: true }));
}

/** Caño de bajada, con sus abrazaderas. */
export function downpipe(x, top, { color = '#a9a49a', r = 1.7, from = 0 } = {}) {
  const c = painted(color, 7, { damp: 0.4 });
  const round = (px) => 1.8 * Math.sqrt(Math.max(0, 1 - ((px - x) / r) ** 2));
  const straps = [];
  for (let u = from + 18; u < top - 6; u += 38) straps.push(rect(x - r - 1, u, x + r + 1, u + 2, 0.5));
  return [
    { d: join(0, ...straps), color: (px, py) => darker(c(px, py), 0.2), h: (px, y, d) => round(px) + 0.7 * roundEdge(d, 0.5), skin: 0.2, shine: 0.2 },
    { d: rect(x - r, from, x + r, top, 0.4), color: c, h: (px) => round(px), skin: 0.3, shine: 0.15, cast: 2 },
  ];
}

/** Moldura de costado a costado. `steps`: [altura desde, hasta, cuánto sale, color]. */
export function molding(x0, x1, steps, color, { seed = 1, cast = 3 } = {}) {
  return steps.map(([a, b, out = 1.4, c = color], i) => ({ d: rect(x0, a, x1, b, Math.min(1.2, (b - a) / 2)), color: painted(c, seed + i * 3, { damp: 0 }), tall: out, bevel: Math.min(1.6, (b - a) / 2), skin: 0.6, shine: 0.05, cast, soft: true }));
}

/** Zócalo de la pared, de la vereda hasta `top`. */
export function plinth(x0, x1, top, color, { seed = 1, material = null } = {}) {
  const t = trowel(seed + 9, 0.6);
  return {
    d: rect(x0, -3, x1, top, 0.9),
    ...(material ?? { color: painted(color, seed + 10, { damp: 0.4 }), h: (x, y, d) => 1.7 * roundEdge(d, 1.4) + t(x, y), skin: 0.5, shine: 0.05 }),
    ...(material ? { h: (x, y, d) => 1.1 * roundEdge(d, 1.2) + material.h(x, y, d) } : {}),
    cast: 1.4,
    soft: true,
  };
}

// ================================================================== plantas

const LEAF = ['#4f8f35', '#6cab42', '#3b7a35', '#86bd4f'];

/** Una hoja: dos óvalos que se cruzan, con la nervadura marcada. `turn`: para dónde apunta. */
export function leafAt(x, y, turn, s, tone, { wide = 0.95, cast = 1.3 } = {}) {
  const c = Math.cos(turn);
  const n = Math.sin(turn);
  const along = (px, py) => (px - x) * c + (py - y) * n;
  const side = (px, py) => -(px - x) * n + (py - y) * c;
  const lobe = (px, py, dir) => 1 - Math.hypot(along(px, py) / s, (side(px, py) - dir * s * 0.35) / (s * wide));
  const color = rgb(tone);
  const vein = lighter(color, 0.45);
  return {
    d: within((px, py) => Math.min(lobe(px, py, 1), lobe(px, py, -1)) * s * 0.8, [x - s, y - s, x + s, y + s]),
    color: (px, py) => mixColor(color, vein, 0.55 * smooth(0.28, 0, Math.abs(side(px, py)))),
    h: (px, py, e) => 1.1 * roundEdge(e, s * 0.5) - 0.3 * smooth(0.35, 0, Math.abs(side(px, py))),
    skin: 0.35,
    shine: 0.16,
    cast,
  };
}

/** Follaje: hoja por hoja hasta llenar una forma (un ligustro, una enredadera, la copa de un árbol de atrás). */
export function foliage(shape, seed, { size = 3.2, step = 2.7, greens = LEAF, flowers = null, rate = 0.07, fill = '#2f5a2a', hang = 0.5 } = {}) {
  const [x0, y0, x1, y1] = shape.in;
  const leaves = [];
  for (let j = 0; y0 + j * step <= y1; j++) {
    for (let i = 0; x0 + i * step <= x1; i++) {
      const r = (n) => hash(i, j, seed + n);
      const x = x0 + (i + range(r(1), -0.6, 0.6)) * step;
      const y = y0 + (j + range(r(2), -0.6, 0.6)) * step;
      const d = shape(x, y);
      if (d < -0.3) continue;
      const z = r(3) + 0.25 * (1 - clamp(d / 5));
      const turn = Math.PI * hang + range(r(4), -1.35, 1.35);
      if (flowers && r(5) < rate) {
        const c = rgb(flowers[Math.floor(r(6) * flowers.length)]);
        const s = size * 0.52;
        leaves.push([z + 0.6, { d: join(0.3, ...[0, 1, 2, 3, 4].map((k) => ball(x + Math.cos(k * 1.257) * s * 0.62, y + Math.sin(k * 1.257) * s * 0.62, s * 0.5))), color: (px, py) => mixColor(hex('#fff0a8'), c, smooth(0, s * 0.6, Math.hypot(px - x, py - y))), tall: 1, bevel: s * 0.5, skin: 0.3, cast: 1.2 }]);
        continue;
      }
      const tone = rgb(greens[Math.floor(r(7) * greens.length)]);
      leaves.push([z, leafAt(x, y, turn, size * range(r(8), 0.75, 1.2), darker(tone, 0.32 * clamp(1 - z)))]);
    }
  }
  leaves.sort((a, b) => b[0] - a[0]);
  return [...leaves.map((l) => l[1]), { d: grow(shape, -1), color: rgb(fill), tall: 1, bevel: 2.5, skin: 1, shine: 0.02, cast: 2.4 }];
}

/** Un manojo de hojas alrededor de un punto. `flowers`: colores de las flores. */
export function bush(cx, u, rx, ry, seed, { leaves = 26, size = 2.6, greens = LEAF, flowers = [], blooms = 5, drop = 0 } = {}) {
  const out = [];
  for (let k = 0; k < (flowers.length ? blooms : 0); k++) {
    const r = (n) => hash(k, n, seed + 50);
    const a = range(r(1), 0, Math.PI * 2);
    const m = Math.sqrt(r(2)) * 0.8;
    const fx = cx + Math.cos(a) * m * rx;
    const fu = u + Math.abs(Math.sin(a)) * m * ry * 0.95 + ry * 0.12;
    const s = range(r(3), 0.85, 1.2) * size * 0.95;
    const c = rgb(flowers[Math.floor(r(4) * flowers.length)]);
    const spin = r(5) * 2;
    const petals = Array.from({ length: 6 }, (_, i) => blob(fx + Math.cos(spin + (i * Math.PI) / 3) * s * 0.55, fu + Math.sin(spin + (i * Math.PI) / 3) * s * 0.55, s * 0.42));
    out.push({ d: blob(fx, fu, s * 0.28), color: mixColor(c, hex('#ffd54a'), 0.65), tall: 0.8, bevel: s * 0.28, skin: 0 });
    out.push({ d: join(0.35, ...petals), color: c, tall: 1.3, bevel: s * 0.4, skin: 0.4, cast: 1.2 });
  }
  const all = Array.from({ length: leaves }, (_, k) => {
    const r = (n) => hash(k, n, seed);
    const a = range(r(1), 0, Math.PI * 2);
    const m = Math.sqrt(r(2));
    const x = cx + Math.cos(a) * m * rx;
    const hang = drop && r(6) < 0.4 ? range(r(7), 0, drop) : 0;
    const up = u + Math.sin(a) * m * ry - hang;
    const turn = Math.atan2(-(up - u), x - cx) + range(r(3), -0.7, 0.7);
    const s = range(r(4), 0.75, 1.25) * size;
    const tone = greens[Math.floor(r(5) * greens.length)];
    return { z: r(8) + (1 - m) * 0.6, part: leafAt(x, Y(up), turn, s, tone) };
  });
  all.sort((a, b) => b.z - a.z);
  out.push(...all.map((l) => l.part));
  // El relleno oscuro de adentro.
  out.push({ d: blob(cx, u, rx * 0.86, ry * 0.8), color: hex('#2f5a2a'), tall: 0.8, bevel: 3, skin: 1, shine: 0.02, cast: 1.6 });
  return out;
}

/** Jardinera de barro colgada debajo de una ventana, con malvones. */
export function flowerBox(cx, u, w, seed, { flowers = ['#e8527a', '#f0799a', '#e23f5e'], color = '#bb5a36', leaves } = {}) {
  return [
    ...bush(cx, u + 9, w / 2 - 0.5, 4.6, seed, { flowers, blooms: Math.round(w / 5), leaves: leaves ?? Math.round(w * 1.15), drop: 9 }),
    { d: rect(cx - w / 2 - 1, u + 4.4, cx + w / 2 + 1, u + 7, 0.9), color: painted(color, seed, { damp: 0 }), tall: 1.6, bevel: 1.1, skin: 0.7, cast: 1.6, shine: 0.05 },
    { d: rect(cx - w / 2, u - 1, cx + w / 2, u + 5.4, 1), color: painted(color, seed + 1, { damp: 0 }), tall: 1.3, bevel: 1.4, skin: 0.8, cast: 3, shine: 0.05 },
  ];
}

/** Maceta apoyada en la vereda, con una planta. `kind`: 'mata', 'lengua' (de suegra) o 'arbolito'. */
export function pot(cx, seed, { kind = 'mata', size = 1, color = '#bb5a36', flowers = [] } = {}) {
  const w = 7.5 * size;
  const top = 15 * size;
  const sides = within((x, y) => {
    const up = H - y;
    const hw = lerp(w * 0.74, w, clamp(up / top));
    return Math.min(hw - Math.abs(x - cx), up + 0.4, top - up) * 0.97;
  }, [cx - w, Y(top), cx + w, Y(0)]);
  const clay = painted(color, seed, { damp: 0.35 });
  const round = (x) => 2.4 * Math.sqrt(Math.max(0, 1 - ((x - cx) / (w + 0.6)) ** 2));
  const out = [];
  if (kind === 'lengua') {
    for (let k = 0; k < 9; k++) {
      const r = (n) => hash(k, n, seed);
      const lean = range(r(1), -0.32, 0.32) + (k - 4) * 0.055;
      const len = range(r(2), 16, 27) * size;
      const bx = cx + (k - 4) * 1.15 * size;
      const hw = range(r(3), 1.5, 2.1) * size;
      const tall = within((x, y) => {
        const up = H - y - top + 2;
        const t = clamp(up / len);
        const mid = bx + Math.sin(lean) * up + 0.5 * Math.sin(up / 4 + k);
        return Math.min((hw * Math.sin(Math.PI * Math.min(1, 0.26 + 0.74 * t)) + 0.1 - Math.abs(x - mid)) * 0.95, up + 1, len - up);
      }, [bx - 12 * size, Y(top + len), bx + 12 * size, Y(top - 3)]);
      out.push({ d: tall, color: (x, y) => mixColor(hex(k % 2 ? '#4e8a3a' : '#3f7a38'), hex('#d9d66a'), 0.8 * smooth(0.75, 0.2, tall(x, y)) + 0.12 * (Math.sin(y * 1.3 + k) > 0.3 ? 1 : 0)), tall: 1, bevel: 1.2, skin: 0.4, cast: 1.4 });
    }
  } else if (kind === 'arbolito') {
    out.push(...bush(cx, top + 27 * size, 9.5 * size, 9.5 * size, seed, { leaves: 60, size: 2.7, flowers, blooms: flowers.length ? 6 : 0 }));
    out.push({ d: rod(cx, top - 1, cx + 0.6, top + 19 * size, 1.05), color: hex('#7a5233'), tall: 1.1, bevel: 1, skin: 0.6, cast: 1.5 });
  } else out.push(...bush(cx, top + 5.5 * size, 9 * size, 7 * size, seed, { leaves: 38, size: 3, flowers, blooms: flowers.length ? 6 : 0, drop: 4 }));
  return [
    ...out,
    { d: rect(cx - w - 0.9, top - 3.6 * size, cx + w + 0.9, top, 0.9), color: clay, h: (x, y, d) => round(x) + 1.1 * roundEdge(d, 0.9), skin: 0.6, cast: 1.6, shine: 0.06 },
    { d: sides, color: clay, h: (x, y, d) => round(x) + 0.6 * roundEdge(d, 0.8), skin: 0.7, cast: 2.6, shine: 0.06 },
  ];
}
