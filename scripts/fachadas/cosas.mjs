// La mercadería de los negocios: cosas chiquitas de plastilina para poner en un estante, una mesa o
// la vereda. Cada función devuelve sus partes, de adelante hacia atrás; las alturas (`u`) se
// cuentan desde la vereda, como en piezas.mjs. Nada de marcas: todo es inventado.
import { ball, both, box, cut, join, within } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, range, roundEdge, smooth } from '../plastilina/plastilina.mjs';
import { blob, bush, darker, H, lighter, painted, rect, rgb, ring, rod, wood, Y } from './piezas.mjs';

const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
/** Abombado de cilindro parado. */
const round = (cx, r, k = 1) => (x) => k * Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2));

/** Todo lo que está adentro de un negocio: de noche se ve como de día. */
export const indoors = (parts) => parts.map((p) => (p.veil ? p : { lit: true, ...p, cast: Math.min(p.cast ?? 1, 1.4) }));

/** Una tabla: estante o mostrador. */
export const board = (x0, x1, u, color = '#8a5a34', thick = 1.8) => ({ d: rect(x0, u - thick, x1, u, 0.5), color: wood(color, x0 | 0, { across: true }), tall: 0.9, bevel: 0.7, skin: 0.3, cast: 1.8 });

// ------------------------------------------------------------------ de a una

export const bottle = (color, cap = '#d9b04a') => (x, u, r) => {
  const w = range(r(11), 3.9, 4.9);
  const h = range(r(12), 11.5, 15);
  const cx = x + w / 2;
  const c = rgb(color);
  const barrel = round(cx, w / 2 + 0.2, 1.7);
  return {
    w,
    parts: [
      { d: rect(cx - w / 2 + 0.3, u + h * 0.18, cx + w / 2 - 0.3, u + h * 0.42, 0.3), color: hex('#f5ecd4'), h: (px) => barrel(px) + 0.25, skin: 0.1 },
      { d: rect(cx - 0.95, u + h - 1.6, cx + 0.95, u + h, 0.4), color: rgb(cap), tall: 0.8, bevel: 0.6, skin: 0, shine: 0.4 },
      { d: join(1.4, rect(cx - w / 2, u, cx + w / 2, u + h * 0.62, 1.2), rect(cx - 0.8, u + h * 0.5, cx + 0.8, u + h - 1, 0.4)), color: (px) => mixColor(c, lighter(c, 0.5), 0.6 * smooth(0.5, 0.1, Math.abs(px - cx + w * 0.22))), h: (px) => barrel(px), skin: 0.2, shine: 0.6 },
    ],
  };
};

export const can = (color, band = '#f5ecd4') => (x, u, r) => {
  const w = 4.8;
  const h = range(r(12), 5.8, 7);
  const cx = x + w / 2;
  const barrel = round(cx, w / 2 + 0.2, 1.7);
  return {
    w,
    parts: [
      { d: blob(cx, u + h * 0.5, 1.15), color: rgb(band), h: (px) => barrel(px) + 0.2, skin: 0 },
      { d: rect(cx - w / 2 + 0.05, u + 0.8, cx + w / 2 - 0.05, u + h - 0.9, 0.2), color: rgb(color), h: (px) => barrel(px), skin: 0.2, shine: 0.25 },
      { d: rect(cx - w / 2, u, cx + w / 2, u + h, 0.8), color: hex('#c3c7cf'), h: (px) => barrel(px) + 0.2, skin: 0.1, shine: 0.6 },
    ],
  };
};

export const packet = (color, mark = '#fff3d0') => (x, u, r) => {
  const w = range(r(11), 5, 8.4);
  const h = range(r(12), 6, 10);
  const shape = r(13) < 0.5 ? blob(x + w / 2, u + h * 0.55, w * 0.25) : rect(x + 1.2, u + h * 0.4, x + w - 1.2, u + h * 0.68, 0.4);
  return {
    w,
    parts: [
      { d: shape, color: rgb(mark), h: () => 1.2, skin: 0.1 },
      { d: rect(x, u, x + w, u + h, 0.6), color: rgb(color), tall: 1.1, bevel: 0.7, skin: 0.4, shine: 0.16 },
    ],
  };
};

/** Frasco de vidrio lleno de bolitas de colores. */
export const jar = (colors, lid = '#c9483c') => (x, u, r) => {
  const w = range(r(11), 7.4, 8.8);
  const h = 9.5;
  const cx = x + w / 2;
  const glassy = round(cx, w / 2 + 0.2, 1.9);
  const list = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) list.push([cx + (i - 1.5) * 1.75 + (j % 2) * 0.8 - 0.4, u + 1.4 + j * 1.75, i + j * 4]);
  const near = (px, py) => list.reduce((m, b) => (Math.hypot(px - b[0], py - Y(b[1])) < Math.hypot(px - m[0], py - Y(m[1])) ? b : m));
  return {
    w,
    parts: [
      { d: rect(cx - w / 2 + 0.7, u + h - 1.9, cx + w / 2 - 0.7, u + h, 0.6), color: rgb(lid), h: (px) => glassy(px) + 0.4, skin: 0.2, shine: 0.3 },
      { d: rect(cx - w / 2 + 0.9, u + 1.6, cx - w / 2 + 1.7, u + h - 3, 0.3), color: hex('#ffffff'), h: (px) => glassy(px), skin: 0, a: 1, veil: () => 0.65 },
      { d: both(join(0, ...list.map((b) => blob(b[0], b[1], 1.05))), rect(cx - w / 2 + 0.4, u, cx + w / 2 - 0.4, u + h - 2, 1)), color: (px, py) => rgb(pick(colors, hash(near(px, py)[2], 3, x | 0))), tall: 0.9, bevel: 0.9, skin: 0.1, shine: 0.35, flat: true },
      { d: rect(cx - w / 2, u, cx + w / 2, u + h - 1.6, 1.5), color: hex('#b9d4d6'), h: (px) => glassy(px) * 0.6, skin: 0.1, shine: 0.7 },
    ],
  };
};

export const book = (color, line = '#f2d58a') => (x, u, r) => {
  const w = range(r(11), 2.2, 3.8);
  const h = range(r(12), 9.5, 13);
  return {
    w,
    parts: [
      { d: join(0, rect(x + 0.35, u + h * 0.76, x + w - 0.35, u + h * 0.81, 0.2), rect(x + 0.35, u + h * 0.2, x + w - 0.35, u + h * 0.25, 0.2)), color: rgb(line), h: () => 1.1, skin: 0 },
      { d: rect(x, u, x + w, u + h, 0.7), color: rgb(color), tall: 1.1, bevel: 0.9, skin: 0.35, shine: 0.12 },
    ],
  };
};

/** Un pan casero, tostado arriba y con sus cortes. */
export const loaf = (w = 10, h = 5.4) => (x, u) => {
  const cx = x + w / 2;
  const body = join(1, blob(cx, u + h * 0.52, w / 2, h * 0.55), rect(x + 0.6, u, x + w - 0.6, u + h * 0.5, 1.4));
  const cuts = join(0, ...[-0.26, 0, 0.26].map((k) => rod(cx + k * w - 0.7, u + h * 0.5, cx + k * w + 0.9, u + h * 0.92, 0.34)));
  return {
    w,
    parts: [
      { d: cuts, color: hex('#f7dfae'), h: () => 1.4, skin: 0, flat: true },
      { d: body, color: (px, py) => mixColor(hex('#e8b566'), hex('#b8722c'), clamp((H - py - u) / h) * 0.9 + 0.2 * fbm(px, py, 2, 2, x | 0)), tall: 2, bevel: h * 0.5, skin: 0.5, shine: 0.14 },
    ],
  };
};

/** Medialuna. */
export const medialuna = () => (x, u) => {
  const w = 7.6;
  const cx = x + w / 2;
  const pieces = [-2, -1, 0, 1, 2].map((k) => blob(cx + k * 1.45, u + 2.6 - Math.abs(k) * 0.72, 1.35, 2.15 - Math.abs(k) * 0.42));
  return { w, parts: [{ d: join(0.4, ...pieces), color: (px, py) => mixColor(hex('#efb45c'), hex('#b96f26'), 0.55 * clamp(0.5 + fbm(px, py, 1.7, 2, 4))), tall: 1.4, bevel: 1.5, skin: 0.3, shine: 0.45 }] };
};

/** Torta de dos pisos con cerezas. */
export const cake = (cream = '#fbe9ef', filling = '#d9738f') => (x, u) => {
  const w = 12;
  const cx = x + w / 2;
  const barrel = round(cx, w / 2 + 0.4, 2.2);
  const drops = join(0.6, ...Array.from({ length: 7 }, (_, i) => rect(x + 0.4 + i * 1.65, u + 5.4 - 1.6 * hash(i, 5, x | 0), x + 1.7 + i * 1.65, u + 8.2, 0.6)));
  return {
    w,
    parts: [
      { d: join(0, ...[-3.4, 0, 3.4].map((k) => blob(cx + k, u + 9.2, 1.1))), color: hex('#d6283c'), tall: 1.1, bevel: 1.1, skin: 0, shine: 0.6 },
      { d: drops, color: rgb(cream), h: (px, py, d) => barrel(px) + 0.7 * roundEdge(d, 0.8), skin: 0.4 },
      { d: rect(x + 0.5, u, x + w - 0.5, u + 7.4, 0.7), color: (px, py) => ((H - py - u) % 3.4 < 1 ? rgb(filling) : hex('#f0cf94')), h: (px) => barrel(px), skin: 0.4 },
      { d: rect(x - 0.6, u - 0.6, x + w + 0.6, u + 0.5, 0.5), color: hex('#f4f1ea'), tall: 0.8, bevel: 0.5, skin: 0.1, shine: 0.4 },
    ],
  };
};

export const cheese = () => (x, u) => {
  const w = 10;
  const barrel = round(x + w / 2, w / 2 + 0.3, 2);
  return {
    w,
    parts: [
      { d: join(0, blob(x + 3, u + 2.5, 0.8), blob(x + 6.3, u + 3.7, 0.6), blob(x + 7.4, u + 1.8, 0.7)), color: hex('#d99a2a'), h: (px) => barrel(px) - 0.5, skin: 0, sunk: 0.6 },
      { d: rect(x, u, x + w, u + 5.6, 1), color: hex('#f4c34a'), h: (px, py, d) => barrel(px) + 0.6 * roundEdge(d, 0.8), skin: 0.4, shine: 0.2 },
    ],
  };
};

/** Una fila de cosas sobre un estante, elegidas al azar entre las que se piden y repartidas a lo ancho. */
export function row(x0, x1, u, makers, seed, gap = 0.7) {
  const items = [];
  let used = 0;
  for (let k = 0; k < 80; k++) {
    const r = (n) => hash(k, n, seed);
    const make = pick(makers, r(1));
    const { w } = make(0, u, r);
    if (used + w > x1 - x0) break;
    items.push([make, w, r]);
    used += w + gap;
  }
  const spare = items.length > 1 ? (x1 - x0 - used + gap) / (items.length - 1) : 0;
  let x = x0;
  return items.flatMap(([make, w, r]) => {
    const parts = make(x, u, r).parts;
    x += w + gap + spare;
    return parts;
  });
}

// ------------------------------------------------------------------ colgado y apoyado

/** Salames y chorizos colgados de una vara. */
export function salamis(x0, x1, u, seed) {
  const n = Math.round((x1 - x0) / 5);
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = (k) => hash(i, k, seed);
    const x = lerp(x0 + 2, x1 - 2, n > 1 ? i / (n - 1) : 0.5);
    const len = range(r(1), 8, 13);
    const top = u - 2.6;
    out.push(
      { d: join(0, ...[0.25, 0.5, 0.75].map((t) => rod(x - 1.6, top - len * t, x + 1.6, top - len * t + 0.8, 0.2))), color: hex('#f1e2c2'), h: () => 1.6, skin: 0, flat: true },
      { d: rod(x, top - 1.4, x, top - len + 1.4, range(r(2), 1.35, 1.75)), color: (px, py) => mixColor(hex(r(3) < 0.5 ? '#9c3226' : '#7d2a22'), hex('#e6b7a0'), 0.35 * smooth(0.1, 0.5, fbm(px, py, 1.1, 2, seed + i))), tall: 1.5, bevel: 1.5, skin: 0.4, shine: 0.25 },
      { d: rod(x, u, x, top, 0.25), color: hex('#e9dcc0'), tall: 0.3, bevel: 0.2, skin: 0 },
    );
  }
  out.push({ d: rod(x0, u, x1, u, 0.7), color: hex('#5a3a22'), tall: 0.8, bevel: 0.7, skin: 0.2 });
  return out;
}

const FRUIT = {
  manzana: { colors: ['#d9322c', '#e2503a', '#b8262a'], r: 2.1 },
  naranja: { colors: ['#f08a24', '#f49a35', '#e27a18'], r: 2.2 },
  limon: { colors: ['#f4d63c', '#f8e05e', '#e6c52a'], r: 1.9 },
  tomate: { colors: ['#e04a32', '#ea6243', '#cf3a28'], r: 2 },
  palta: { colors: ['#4f7a34', '#5f8c3e', '#43692c'], r: 2 },
  ciruela: { colors: ['#6b2f72', '#7d3f86', '#592660'], r: 1.8 },
  durazno: { colors: ['#f5a45c', '#f28a62', '#f7bd74'], r: 2.1 },
};

/** Una pila de frutas detrás del borde de un cajón. */
function pile(x0, x1, u, kind, seed, rows = 2) {
  const { colors, r } = FRUIT[kind];
  const out = [];
  for (let j = 0; j < rows; j++) {
    const n = Math.max(1, Math.floor((x1 - x0 - r * 0.8 - j * r) / (r * 1.86)));
    const start = (x0 + x1) / 2 - ((n - 1) * r * 1.86) / 2;
    const spots = Array.from({ length: n }, (_, i) => [start + i * r * 1.86 + 0.3 * (hash(i, j, seed) - 0.5), u + j * r * 1.45 + 0.3 * hash(i, j, seed + 1), i]);
    const near = (px) => spots.reduce((m, s) => (Math.abs(px - s[0]) < Math.abs(px - m[0]) ? s : m));
    out.push({
      d: join(0, ...spots.map((s) => blob(s[0], s[1], r))),
      color: (px, py) => {
        const s = near(px);
        const c = rgb(pick(colors, hash(s[2], j, seed + 2)));
        return Math.hypot(px - s[0], (py - Y(s[1] + r * 0.62)) * 1.6) < 0.42 ? hex('#4a5a24') : c;
      },
      tall: r,
      bevel: r,
      skin: 0.3,
      shine: 0.45,
      cast: 1.2,
    });
  }
  return out;
}

/** Cajón de madera con fruta o verdura. `kind`: una de FRUIT, 'lechuga', 'banana' o 'zanahoria'. */
export function crate(x, u, w, kind, seed, { h = 8.5, rows = 2, color = '#c98d4e' } = {}) {
  const plank = wood(color, seed, { across: true, wear: 0.5 });
  const board2 = (a, b) => ({ d: rect(x, a, x + w, b, 0.5), color: plank, tall: 0.9, bevel: 0.7, skin: 0.4, cast: 1.4 });
  const post = (a) => ({ d: rect(a, u, a + 2, u + h + 0.7, 0.5), color: plank, tall: 1.5, bevel: 0.7, skin: 0.4 });
  let content;
  if (kind === 'lechuga') content = bush(x + w / 2, u + h + 1.6, w / 2 - 1.4, 3.4, seed, { leaves: 26, size: 3.1, greens: ['#9ccf55', '#b5dd6e', '#7fb845'] });
  else if (kind === 'zanahoria') {
    content = [
      ...Array.from({ length: Math.floor(w / 2.6) }, (_, i) => ({ d: rod(x + 2.2 + i * 2.5, u + h + 3.6, x + 2 + i * 2.5, u + h - 1, 1.15), color: hex(i % 2 ? '#ee7d25' : '#f59140'), tall: 1.2, bevel: 1.1, skin: 0.4 })),
      ...bush(x + w / 2, u + h + 6, w / 2 - 2, 2.4, seed, { leaves: 20, size: 2, greens: ['#5da33f', '#78b84c'] }),
    ];
  } else if (kind === 'banana') {
    content = Array.from({ length: Math.floor(w / 3.1) }, (_, i) => {
      const cx = x + 2.4 + i * 2.95;
      const c = Y(u + h + 1.4);
      const d = within((px, py) => 1.35 - Math.abs(Math.hypot(px - cx - 4.4, py - c) - 4.6) - 0.35 * Math.max(0, Math.abs(py - c) - 3), [cx - 1.8, c - 6, cx + 3.2, c + 4]);
      return { d, color: (px, py) => mixColor(hex('#f7d33c'), hex('#6b4a1e'), 0.8 * smooth(4, 5.4, c - py)), tall: 1.3, bevel: 1.2, skin: 0.3, shine: 0.3 };
    });
  } else content = pile(x + 1, x + w - 1, u + h + 0.4, kind, seed, rows);
  return [
    post(x + 0.5),
    post(x + w - 2.5),
    board2(u + 0.3, u + h * 0.44),
    board2(u + h * 0.54, u + h),
    { d: rect(x + 0.6, u, x + w - 0.6, u + h * 0.98, 0.4), color: hex('#4a2e1a'), h: () => -0.8, skin: 0 },
    ...content,
  ];
}

/** Cartelito de precio, en un pinche. */
export const priceTag = (x, u, text, color = '#2d3a35') => [
  { d: letters(text, 2.4, x, Y(u) - 1.2), color: hex('#fdf6e0'), h: () => 0.8, skin: 0 },
  { d: rect(x - 3.4, u - 2.1, x + 3.4, u + 2.1, 0.6), color: rgb(color), tall: 0.7, bevel: 0.5, skin: 0.2, cast: 1.2 },
  { d: rod(x, u - 5, x, u, 0.3), color: hex('#d9c9a4'), tall: 0.3, bevel: 0.3, skin: 0 },
];

/** Balde con flores. */
export function bucket(x, seed, flowers, { size = 1, color = '#8fa3ad' } = {}) {
  const w = 5.6 * size;
  const top = 10 * size;
  const sides = within((px, py) => {
    const up = H - py;
    return Math.min(lerp(w * 0.76, w, clamp(up / top)) - Math.abs(px - x), up + 0.4, top - up);
  }, [x - w, Y(top), x + w, Y(0)]);
  const barrel = round(x, w + 0.5, 2.2);
  return [
    ...bush(x, top + 6.5 * size, 6.6 * size, 6.4 * size, seed, { leaves: 20, size: 2.4, flowers, blooms: 11 }),
    { d: rect(x - w - 0.5, top - 1.4, x + w + 0.5, top, 0.6), color: lighter(color, 0.15), h: (px, py, d) => barrel(px) + 0.8 * roundEdge(d, 0.6), skin: 0.2, shine: 0.5 },
    { d: sides, color: rgb(color), h: (px, py) => barrel(px) + 0.2 * Math.sin(py * 1.6), skin: 0.3, shine: 0.45, cast: 2.2 },
  ];
}

/** Mesita de bar con dos sillas, contra la pared. */
export function bistro(x, { table = '#efe9dc', chair = '#7a2f26' } = {}) {
  const iron = { color: hex('#2f2b33'), tall: 0.8, bevel: 0.7, skin: 0.2, shine: 0.3, cast: 1.8 };
  const seat = (sx, dir) => {
    const c = { color: wood(chair, sx | 0), tall: 1, bevel: 0.8, skin: 0.3, shine: 0.16, cast: 2 };
    return [
      { ...c, d: rect(sx - 5.2, 14.4, sx + 5.2, 16.6, 0.9) },
      { ...c, d: join(0, rod(sx - 4.4, 0.4, sx - 4.2, 15, 0.8), rod(sx + 4.4, 0.4, sx + 4.2, 15, 0.8)) },
      { ...c, d: join(0.5, rod(sx - dir * 4.6, 15, sx - dir * 5.6, 30, 0.8), rod(sx - dir * 2, 16, sx - dir * 2.6, 28.6, 0.55), ring(blob(sx - dir * 4, 29, 3.4, 2.6), blob(sx - dir * 4, 29, 2.3, 1.5))) },
    ];
  };
  return [
    // La taza y el vaso de agua.
    { d: join(0.3, rect(x - 3.4, 24, x - 0.4, 26.2, 0.8), ring(blob(x + 0.1, 25.2, 1.1), blob(x + 0.1, 25.2, 0.55))), color: hex('#fdfbf4'), tall: 0.9, bevel: 0.8, skin: 0, shine: 0.5 },
    { d: rect(x + 2.6, 24, x + 4.4, 27, 0.5), color: hex('#cfe6ee'), tall: 0.8, bevel: 0.8, skin: 0, shine: 0.7 },
    { d: rect(x - 9, 22, x + 9, 24.2, 1), color: rgb(table), tall: 1.4, bevel: 1, skin: 0.4, shine: 0.3, cast: 2.6 },
    { ...iron, d: join(0.8, rod(x, 3, x, 22, 0.95), rod(x, 3.4, x - 5.4, 0.6, 0.8), rod(x, 3.4, x + 5.4, 0.6, 0.8)) },
    ...seat(x - 14.5, 1),
    ...seat(x + 14.5, -1),
  ];
}

/** Pizarra de vereda, en caballete. */
export function chalkboard(x, lines, { w = 21, h = 33, frame = '#a5672f' } = {}) {
  const top = h;
  const caps = lines.map((l, i) => ({ d: letters(l.text ?? l, l.cap ?? 3.1, x, Y(top - 6.5 - i * 5.4) - 1.5), color: rgb(l.color ?? '#f6f1e2'), h: () => 0.75, skin: 0, flat: true }));
  return [
    ...caps,
    { d: rect(x - w / 2 + 2.2, 7.4, x + w / 2 - 2.2, top - 2.2, 0.6), color: painted('#2c3532', 5, { damp: 0, sun: 0.4 }), tall: 0.2, bevel: 0.4, skin: 0.3, flat: true },
    { d: join(0, rect(x - w / 2, 4.6, x + w / 2, top, 0.8), rect(x - w / 2, 0, x - w / 2 + 2.4, 8, 0.5), rect(x + w / 2 - 2.4, 0, x + w / 2, 8, 0.5)), color: wood(frame, x | 0), tall: 1.4, bevel: 1, skin: 0.4, cast: 4 },
  ];
}

// ------------------------------------------------------------------ piezas grandes de vidriera

/** Una pizza parada, vista de frente. */
export function pizza(cx, u, r, seed) {
  const olives = Array.from({ length: 7 }, (_, i) => {
    const a = i * 0.9 + hash(i, 1, seed) * 0.5;
    const m = r * (0.28 + 0.4 * hash(i, 2, seed));
    return [cx + Math.cos(a) * m, u + Math.sin(a) * m];
  });
  const cheesy = (x, y) => fbm(x, y, 3.4, 3, seed);
  return [
    { d: join(0, ...olives.map(([x, y]) => cut(blob(x, y, 0.95), blob(x, y, 0.36)))), color: hex('#5a6b2a'), tall: 0.9, bevel: 0.5, skin: 0, shine: 0.4 },
    { d: blob(cx, u, r * 0.82), color: (x, y) => mixColor(hex('#f9d56b'), hex('#d6532a'), smooth(0.02, 0.4, cheesy(x, y))), h: (x, y) => 0.7 + 0.8 * cheesy(x, y), skin: 0.3, shine: 0.3, flat: true },
    { d: blob(cx, u, r), color: (x, y) => mixColor(hex('#e6ad5a'), hex('#a9662a'), clamp(0.4 + fbm(x, y, 2.4, 2, seed + 2))), tall: 1.7, bevel: 1.6, skin: 0.6 },
  ];
}

/** Gramófono. */
export function gramophone(x, u, s = 1) {
  const brass = hex('#d9a43a');
  const bell = blob(x + 9 * s, u + 19 * s, 6.6 * s, 6 * s);
  return [
    { d: blob(x + 9.6 * s, u + 18.6 * s, 2.7 * s, 2.4 * s), color: hex('#5e3f12'), h: () => -0.4, skin: 0, sunk: 1.4 },
    { d: bell, color: (px, py) => mixColor(brass, hex('#f6dc8a'), 0.35 + 0.35 * Math.sin(Math.atan2(py - Y(u + 19 * s), px - x - 9 * s) * 8)), h: (px, py, d) => 2.2 * smooth(6 * s, 0, d) + 0.25 * Math.sin(Math.atan2(py - Y(u + 19 * s), px - x - 9 * s) * 8), skin: 0.2, shine: 0.7, cast: 1.6 },
    { d: join(1.2, rod(x + 4 * s, u + 14.5 * s, x + 1.6 * s, u + 9 * s, 1.2 * s), rod(x + 1.6 * s, u + 9 * s, x + 4 * s, u + 7.4 * s, 0.9 * s)), color: brass, tall: 1.1, bevel: 1, skin: 0.1, shine: 0.7 },
    { d: rect(x - 1 * s, u + 6.4 * s, x + 12 * s, u + 7.9 * s, 0.7), color: hex('#26222a'), tall: 0.9, bevel: 0.7, skin: 0, shine: 0.6 },
    { d: rect(x - 2 * s, u, x + 13 * s, u + 6.4 * s, 0.8), color: wood('#8a4b26', 4, { across: true }), tall: 1.4, bevel: 1, skin: 0.4, shine: 0.3 },
  ];
}

/** Velador con pantalla y su luz. */
export function tableLamp(cx, u, h, shade = '#e8c25a') {
  const c = rgb(shade);
  const cone = within((x, y) => {
    const up = H - y - u;
    return Math.min(lerp(5.6, 3, clamp((up - h * 0.6) / (h * 0.4))) - Math.abs(x - cx), up - h * 0.58, h - up);
  }, [cx - 6, Y(u + h), cx + 6, Y(u + h * 0.58)]);
  return [
    { d: cone, color: (x, y) => mixColor(lighter(c, 0.35), c, clamp(Math.abs(x - cx) / 5)), h: (x) => round(cx, 6, 2)(x), skin: 0.2, glow: 0.25, lit: hex('#ffe9a8') },
    { d: join(0.6, rod(cx, u + 1.5, cx, u + h * 0.6, 0.6), blob(cx, u + h * 0.3, 1.7, 2.2), blob(cx, u + 0.7, 3, 0.9)), color: hex('#c08a3a'), tall: 1.2, bevel: 1.2, skin: 0.2, shine: 0.55 },
  ];
}

/** Reloj de pared con péndulo. */
export function wallClock(cx, u, s = 1) {
  return [
    { d: join(0, rod(cx, u + 13 * s, cx, u + 15.4 * s, 0.32), rod(cx, u + 13 * s, cx + 1.7 * s, u + 12.2 * s, 0.32)), color: hex('#2a2430'), h: () => 1, skin: 0 },
    { d: blob(cx, u + 13 * s, 3.5 * s), color: hex('#fbf4e0'), tall: 0.6, bevel: 0.8, skin: 0.1, shine: 0.4 },
    { d: join(0, rod(cx, u + 8 * s, cx + 0.8, u + 3.8 * s, 0.3), blob(cx + 0.9, u + 3.4 * s, 1.35 * s)), color: hex('#e0ad45'), tall: 0.9, bevel: 0.9, skin: 0, shine: 0.7 },
    { d: rect(cx - 2.6 * s, u + 1.2 * s, cx + 2.6 * s, u + 8.4 * s, 0.6), color: hex('#3a2418'), h: () => 0.2, skin: 0, sunk: 1 },
    { d: join(1, rect(cx - 4.3 * s, u, cx + 4.3 * s, u + 17 * s, 1), blob(cx, u + 17 * s, 4.3 * s, 3 * s)), color: wood('#7a4322', 9), tall: 1.6, bevel: 1.1, skin: 0.4, shine: 0.25 },
  ];
}

/** Cuadro con marco dorado; `scene` pinta adentro (de 0 a 1 a lo ancho y a lo alto). */
export function painting(x0, u0, x1, u1, scene, gold = '#d9a43a') {
  const inner = rect(x0 + 1.7, u0 + 1.7, x1 - 1.7, u1 - 1.7, 0.3);
  return [
    { d: inner, color: (x, y) => scene((x - x0) / (x1 - x0), (H - y - u0) / (u1 - u0)), h: () => 0.2, skin: 0.5, sunk: 0.8 },
    { d: rect(x0, u0, x1, u1, 0.6), color: rgb(gold), h: (x, y, d) => 1.5 * Math.sin(clamp(d / 1.8) * Math.PI) + 0.3, skin: 0.3, shine: 0.5, cast: 1.3 },
  ];
}
/** Un paisaje sencillo: cielo, sol y lomas. */
export const landscape = (sky, hills, sun = '#ffd964') => (u, v) => (Math.hypot((u - 0.68) * 1.2, v - 0.7) < 0.12 ? rgb(sun) : v > 0.42 + 0.1 * Math.sin(u * 7) ? mixColor(rgb(sky), [1, 1, 1], 0.3 * (1 - v)) : darker(hills, 0.25 * (1 - v)));

/** El retrato de un perro muy señor, con gola blanca. */
export function dogPortrait(u, v) {
  const inside = (cx, cy, rx, ry) => Math.hypot((u - cx) / rx, (v - cy) / ry) < 1;
  if (inside(0.42, 0.67, 0.03, 0.03) || inside(0.58, 0.67, 0.03, 0.03) || inside(0.5, 0.57, 0.055, 0.035)) return hex('#1f1a1e');
  if (inside(0.5, 0.52, 0.13, 0.085)) return hex('#f0dcb8');
  if (inside(0.28, 0.62, 0.075, 0.16) || inside(0.72, 0.62, 0.075, 0.16)) return hex('#6b4024');
  if (inside(0.5, 0.63, 0.21, 0.19)) return hex('#b9793e');
  if (inside(0.5, 0.38, 0.27, 0.075)) return hex('#f4efe2');
  if (inside(0.5, 0.06, 0.42, 0.32)) return hex('#8a2f3a');
  return hex('#3f5a4c');
}

/** Osito de peluche sentado. */
export function teddy(cx, u, s = 1, color = '#b97a42') {
  const c = rgb(color);
  const light = lighter(c, 0.45);
  const fur = (x, y) => mixColor(c, darker(c, 0.4), 0.35 * clamp(0.5 + fbm(x, y, 1.4, 2, 3)));
  return [
    { d: join(0, blob(cx - 1.5 * s, u + 12.8 * s, 0.5 * s), blob(cx + 1.5 * s, u + 12.8 * s, 0.5 * s), blob(cx, u + 11.4 * s, 0.75 * s, 0.55 * s)), color: hex('#231c20'), tall: 0.6, bevel: 0.5, skin: 0, shine: 0.6 },
    { d: blob(cx, u + 11 * s, 1.9 * s, 1.5 * s), color: light, tall: 1, bevel: 1.3, skin: 0.3 },
    { d: join(0.4, blob(cx, u + 12.2 * s, 4 * s, 3.6 * s), blob(cx - 3.1 * s, u + 15.2 * s, 1.5 * s), blob(cx + 3.1 * s, u + 15.2 * s, 1.5 * s)), color: fur, tall: 2, bevel: 2.4, skin: 0.5 },
    { d: join(0, blob(cx - 4 * s, u + 1.9 * s, 2.1 * s), blob(cx + 4 * s, u + 1.9 * s, 2.1 * s)), color: light, tall: 1.6, bevel: 1.8, skin: 0.4 },
    { d: blob(cx, u + 5.2 * s, 2.6 * s, 3 * s), color: light, tall: 1.4, bevel: 2, skin: 0.4 },
    { d: join(0.8, blob(cx, u + 5.2 * s, 4.1 * s, 4.6 * s), rod(cx - 3.4 * s, u + 7.4 * s, cx - 5.4 * s, u + 4.4 * s, 1.4 * s), rod(cx + 3.4 * s, u + 7.4 * s, cx + 5.4 * s, u + 4.4 * s, 1.4 * s), blob(cx - 4 * s, u + 1.9 * s, 2.5 * s), blob(cx + 4 * s, u + 1.9 * s, 2.5 * s)), color: fur, tall: 2, bevel: 2.4, skin: 0.5 },
  ];
}

/** Pelota a gajos de colores. */
export const beachBall = (cx, u, r, colors) => ({
  d: blob(cx, u, r),
  color: (x, y) => rgb(colors[Math.floor((((Math.atan2(y - Y(u) + r * 0.5, x - cx) / Math.PI + 1) * 3.5) % colors.length) + colors.length) % colors.length]),
  tall: r * 0.8,
  bevel: r,
  skin: 0.2,
  shine: 0.5,
  cast: 1.4,
});

/** Robot de lata. */
export function robot(cx, u, s = 1, color = '#6fa9c9') {
  const c = rgb(color);
  return [
    { d: join(0, blob(cx - 1.6 * s, u + 15.2 * s, 0.95 * s), blob(cx + 1.6 * s, u + 15.2 * s, 0.95 * s)), color: hex('#ffd54a'), tall: 0.8, bevel: 0.8, skin: 0, glow: 0.3 },
    { d: join(0, rod(cx, u + 18 * s, cx, u + 20 * s, 0.4), blob(cx, u + 20.6 * s, 0.9 * s)), color: hex('#d9382f'), tall: 0.7, bevel: 0.7, skin: 0 },
    { d: rect(cx - 3.6 * s, u + 12.4 * s, cx + 3.6 * s, u + 18 * s, 0.9), color: c, tall: 1.4, bevel: 1, skin: 0.2, shine: 0.5 },
    { d: join(0, ...[-1.8, 0, 1.8].map((k) => blob(cx + k * s, u + 8.4 * s, 0.62 * s))), color: hex('#d9382f'), tall: 0.6, bevel: 0.5, skin: 0 },
    { d: rect(cx - 4.4 * s, u + 4 * s, cx + 4.4 * s, u + 11.8 * s, 0.9), color: darker(c, 0.16), tall: 1.5, bevel: 1, skin: 0.2, shine: 0.5 },
    { d: join(0, rod(cx - 5.4 * s, u + 10.6 * s, cx - 6.4 * s, u + 5.6 * s, 0.95 * s), rod(cx + 5.4 * s, u + 10.6 * s, cx + 6.4 * s, u + 5.6 * s, 0.95 * s), rect(cx - 3.6 * s, u, cx - 0.8 * s, u + 4.4 * s, 0.5), rect(cx + 0.8 * s, u, cx + 3.6 * s, u + 4.4 * s, 0.5)), color: hex('#aeb6c0'), tall: 1, bevel: 0.9, skin: 0.1, shine: 0.6 },
  ];
}

/** Un helado de cucurucho gigante. */
export function iceCream(cx, u, s = 1, scoops = ['#f6b8cb', '#fbe6b0', '#8a5434']) {
  const cone = within((x, y) => {
    const up = H - y - u;
    return Math.min(lerp(0.6, 5.4 * s, clamp(up / (17 * s))) - Math.abs(x - cx), up, 17 * s - up);
  }, [cx - 5.4 * s, Y(u + 17 * s), cx + 5.4 * s, Y(u)]);
  const spot = [[cx - 3.1 * s, u + 19.5 * s], [cx + 3.1 * s, u + 19.5 * s], [cx, u + 25 * s]];
  return [
    ...spot.map(([x, y], i) => ({ d: join(1, blob(x, y, 4.6 * s), blob(x - 3 * s, y - 3.2 * s, 1.5 * s), blob(x + 2.6 * s, y - 3.4 * s, 1.6 * s)), color: rgb(scoops[i]), tall: 3, bevel: 3.6 * s, skin: 0.8, shine: 0.25, cast: 1.6 })),
    { d: cone, color: (x, y) => mixColor(hex('#e6a653'), hex('#b3702a'), Math.max(smooth(0.8, 1, Math.sin((x + y) * 1.5)), smooth(0.8, 1, Math.sin((x - y) * 1.5)))), h: (x) => round(cx, 5.6 * s, 2.4)(x), skin: 0.4, cast: 1.6 },
  ];
}

/** Un neumático de frente. */
export const tire = (cx, u, r = 9) => [
  { d: ring(blob(cx, u, r), blob(cx, u, r * 0.52)), color: hex('#35323a'), h: (x, y, d) => 2.4 * roundEdge(d, r * 0.24) + 0.25 * Math.sin(Math.atan2(y - Y(u), x - cx) * 34) * smooth(1.6, 0.4, Math.min(d, r - Math.hypot(x - cx, y - Y(u)))), skin: 0.3, shine: 0.2, cast: 2 },
];

/** Herramientas colgadas de un tablero: martillo, serrucho, llave y pinza. */
export function tools(x, u) {
  const steel = { color: hex('#b9c0ca'), tall: 1, bevel: 0.9, skin: 0.1, shine: 0.6, cast: 1.8 };
  const grip = (c) => ({ color: rgb(c), tall: 1.1, bevel: 1, skin: 0.3, cast: 1.8 });
  return [
    // Martillo
    { ...steel, d: join(0.6, rect(x - 3.4, u + 13, x + 3.6, u + 16.4, 1), box(x - 4.4, Y(u + 14.7), 1.8, 0.9, 0.6, 0.3)) },
    { ...grip('#c98a42'), d: rod(x, u + 1.4, x, u + 14, 1.05) },
    // Serrucho
    { ...grip('#c9402f'), d: ring(rect(x + 9.4, u + 10.6, x + 15.4, u + 16.6, 2), rect(x + 11.3, u + 12.4, x + 13.6, u + 14.8, 1)) },
    { ...steel, d: within((px, py) => Math.min(lerp(1.1, 2.9, clamp((H - py - u) / 12)) - Math.abs(px - x - 12.4), H - py - u, u + 12 - (H - py)) - 0.2 * Math.abs(Math.sin(py * 2.4)), [x + 9, Y(u + 12), x + 16, Y(u)]) },
    // Llave francesa
    { ...steel, d: cut(join(1, rod(x + 22, u + 1.6, x + 22, u + 12, 1.25), blob(x + 22, u + 14, 3)), rect(x + 21, u + 13.6, x + 23, u + 18, 0.3)) },
    // Pinza
    { ...grip('#2f6fb0'), d: join(0.4, rod(x + 29.6, u + 8.4, x + 27.8, u + 1.2, 1), rod(x + 31.4, u + 8.4, x + 33.2, u + 1.2, 1)) },
    { ...steel, d: join(0.8, blob(x + 30.5, u + 9.6, 1.9), rod(x + 30.5, u + 10, x + 29.6, u + 15.6, 1), rod(x + 30.5, u + 10, x + 31.5, u + 15.6, 1)) },
  ];
}

/** Lámpara colgada del techo, con su pantalla. */
export const hangingLamp = (cx, u, top, color = '#3f6f52') => [
  { d: blob(cx, u - 0.6, 1.8), color: hex('#ffeeb8'), tall: 1.2, bevel: 1.4, skin: 0, glow: 0.6, lit: hex('#fff2c4') },
  { d: within((x, y) => Math.min(lerp(5.6, 1.3, clamp((H - y - u) / 5)) - Math.abs(x - cx), H - y - u, u + 5 - (H - y)), [cx - 5.6, Y(u + 5), cx + 5.6, Y(u)]), color: rgb(color), h: (x) => round(cx, 6, 2)(x), skin: 0.2, shine: 0.4 },
  { d: rod(cx, u + 4, cx, top, 0.3), color: hex('#2b2530'), tall: 0.3, bevel: 0.3, skin: 0, flat: true },
];

/** Cartel redondo o cuadrado que sale de la pared, en un brazo de hierro. */
export function hangingSign(x, u, r, draw, { dir = 1, color = '#24563b' } = {}) {
  const cx = x + dir * (r + 5);
  const iron = { color: hex('#2b2930'), tall: 0.9, bevel: 0.8, skin: 0.2, shine: 0.3, cast: 4 };
  return [
    ...draw(cx, u),
    { d: cut(ball(cx, Y(u), r - 0.9), ball(cx, Y(u), r - 1.6)), color: hex('#f0cf7a'), h: () => 1.6, skin: 0, flat: true },
    { d: ball(cx, Y(u), r), color: rgb(color), tall: 1.4, bevel: 1.2, skin: 0.5, cast: 5 },
    { ...iron, d: join(0.5, rod(x, u + r + 3, cx + dir * 3, u + r + 3, 0.75), rod(cx - 3, u + r + 3, cx - 3, u + r - 1.5, 0.45), rod(cx + 3, u + r + 3, cx + 3, u + r - 1.5, 0.45)) },
  ];
}

/** Silla de madera, de frente. */
export const chair = (cx, u, s = 1, color = '#8a4b26') => [
  { d: rect(cx - 6 * s, u + 11 * s, cx + 6 * s, u + 13.4 * s, 0.9), color: hex('#b8483a'), tall: 1.5, bevel: 1, skin: 0.4 },
  { d: join(0, rod(cx - 5.2 * s, u, cx - 5 * s, u + 11 * s, 0.9 * s), rod(cx + 5.2 * s, u, cx + 5 * s, u + 11 * s, 0.9 * s), rod(cx - 5 * s, u + 5 * s, cx + 5 * s, u + 5 * s, 0.6 * s)), color: wood(color, 3), tall: 1.1, bevel: 0.9, skin: 0.3 },
  { d: join(0.6, ring(rect(cx - 5.4 * s, u + 12 * s, cx + 5.4 * s, u + 27 * s, 3), rect(cx - 3.6 * s, u + 11 * s, cx + 3.6 * s, u + 25 * s, 2.2)), rod(cx - 1.5 * s, u + 13 * s, cx - 1.5 * s, u + 26 * s, 0.6 * s), rod(cx + 1.5 * s, u + 13 * s, cx + 1.5 * s, u + 26 * s, 0.6 * s)), color: wood(color, 5), tall: 1.1, bevel: 0.9, skin: 0.3 },
];

/** El caramelo de las peluquerías: un cilindro con rayas rojas, blancas y azules. */
export function barberPole(cx, u, h = 30) {
  const barrel = round(cx, 3.2, 2.2);
  const colors = ['#f7f3e8', '#d03a34', '#f7f3e8', '#2f62a8'].map(hex);
  const metal = { color: hex('#c3c7cf'), skin: 0.1, shine: 0.7, cast: 3 };
  return [
    { ...metal, d: join(0.6, rect(cx - 3.8, u + h - 3, cx + 3.8, u + h, 1), blob(cx, u + h + 1.6, 2.6, 2.4)), h: (x, y, d) => barrel(x) + 0.8 * roundEdge(d, 0.9) },
    { ...metal, d: join(0.6, rect(cx - 3.8, u, cx + 3.8, u + 3, 1), blob(cx, u - 1.4, 2.6, 2.2)), h: (x, y, d) => barrel(x) + 0.8 * roundEdge(d, 0.9) },
    { d: rect(cx - 2.9, u + 2, cx + 2.9, u + h - 2, 0.6), color: (x, y) => colors[((Math.floor((y + (x - cx) * 1.2) / 3.1) % 4) + 4) % 4], h: (x) => barrel(x), skin: 0.1, shine: 0.6, cast: 3, lit: (x, y) => colors[((Math.floor((y + (x - cx) * 1.2) / 3.1) % 4) + 4) % 4] },
  ];
}

/** Sillón de peluquería con su espejo. */
export function barberSeat(cx, u) {
  const steel = { color: hex('#b4bac6'), tall: 1.2, bevel: 1, skin: 0.1, shine: 0.7 };
  const red = { color: hex('#a8322e'), tall: 2, bevel: 1.8, skin: 0.5, shine: 0.35 };
  return [
    { ...red, d: join(0.6, rect(cx - 8.4, u + 13, cx - 5.6, u + 19, 1.2), rect(cx + 5.6, u + 13, cx + 8.4, u + 19, 1.2)) },
    { ...red, d: rect(cx - 6, u + 9, cx + 6, u + 14, 1.8) },
    { ...red, d: join(1, rect(cx - 5.6, u + 13, cx + 5.6, u + 29, 2.2), rect(cx - 3, u + 29, cx + 3, u + 34, 1.4)) },
    { ...steel, d: join(0.8, rect(cx - 1.6, u + 2, cx + 1.6, u + 10, 0.6), blob(cx, u + 1.4, 7, 1.7)) },
  ];
}

/** Espejo ovalado con marco. */
export const mirror = (cx, u, rx, ry, gold = '#cf9b3c') => [
  { d: blob(cx, u, rx - 1.7, ry - 1.7), color: (x, y) => mixColor(hex('#a9c6d2'), hex('#eef6f8'), smooth(-0.3, 0.4, Math.sin((x - y * 0.6) * 0.35))), h: () => 0.2, skin: 0, shine: 0.5, sunk: 0.8 },
  { d: blob(cx, u, rx, ry), color: rgb(gold), tall: 1.3, bevel: 1, skin: 0.4, shine: 0.5, cast: 1.4 },
];

/** Una llave (`s` la agranda: también sirve para el cartel de la cerrajería). */
export const keyShape = (cx, u, s = 1) => join(0, ring(blob(cx, u + 7 * s, 2.7 * s), blob(cx, u + 7 * s, 1.35 * s)), rect(cx - 0.75 * s, u - 1.4 * s, cx + 0.75 * s, u + 4.8 * s, 0.3), rect(cx, u - 1.2 * s, cx + 2.4 * s, u - 0.1 * s, 0.2), rect(cx, u + 0.9 * s, cx + 2 * s, u + 1.9 * s, 0.2));

/** Cubos de madera con letras. */
export function blocksToy(x, u, letters3 = ['A', 'B', 'C'], s = 6) {
  const colors = ['#d9382f', '#3f7ab0', '#f0b92c'];
  return letters3.flatMap((t, i) => {
    const bx = x + (i === 2 ? s * 0.55 : i * (s + 0.6));
    const bu = u + (i === 2 ? s : 0);
    return [
      { d: letters(t, s * 0.56, bx + s / 2, Y(bu + s / 2) - s * 0.28), color: hex(colors[i]), h: () => 1.5, skin: 0, flat: true },
      { d: rect(bx, bu, bx + s, bu + s, 0.8), color: hex('#f0d9a8'), tall: 1.3, bevel: 0.9, skin: 0.3 },
      ];
  });
}

/** Barrilete con cola de moños. */
export function kite(cx, u, s = 1) {
  const body = within((x, y) => {
    const dx = Math.abs(x - cx) / (6.4 * s);
    const dy = (H - y - u) / ((H - y > u ? 6.4 : 9.4) * s);
    return (1 - dx - Math.abs(dy)) * 4.6 * s;
  }, [cx - 6.4 * s, Y(u + 6.4 * s), cx + 6.4 * s, Y(u - 9.4 * s)]);
  const tail = [[0, -11], [1.6, -14], [-0.4, -17], [1.4, -20]];
  return [
    ...tail.map(([dx, du], i) => ({ d: join(0, blob(cx + dx * s - 1.3 * s, u + du * s, 1.2 * s, 0.75 * s), blob(cx + dx * s + 1.3 * s, u + du * s, 1.2 * s, 0.75 * s)), color: hex(['#f0b92c', '#58b0c8', '#e87ab0', '#7cc04f'][i]), tall: 0.8, bevel: 0.7, skin: 0.1 })),
    { d: join(0, ...tail.slice(1).map(([dx, du], i) => rod(cx + tail[i][0] * s, u + tail[i][1] * s, cx + dx * s, u + du * s, 0.25))), color: hex('#5a4a3a'), tall: 0.3, bevel: 0.2, skin: 0 },
    { d: body, color: (x, y) => hex((x < cx) === (H - y > u) ? '#e8433a' : '#f7d65a'), h: (x, y, d) => 0.9 * roundEdge(d, 0.8) + 0.5 * smooth(0.8, 0, Math.min(Math.abs(x - cx), Math.abs(H - y - u))), skin: 0.4, cast: 1.4 },
  ];
}

/** Trencito de madera: locomotora y vagones. */
export function train(x, u, s = 1) {
  const wheel = (wx, r = 1.8) => [
    { d: blob(wx, u + r * s, 0.6 * s), color: hex('#f0d9a8'), tall: 0.6, bevel: 0.5, skin: 0, flat: true },
    { d: blob(wx, u + r * s, r * s), color: hex('#3a3238'), tall: 1.1, bevel: 0.9, skin: 0.2 },
  ];
  const wagon = (wx, color) => [...wheel(wx + 2.4 * s), ...wheel(wx + 8.6 * s), { d: rect(wx, u + 2.4 * s, wx + 11 * s, u + 8.4 * s, 0.9), color: hex(color), tall: 1.4, bevel: 1, skin: 0.3, shine: 0.2 }];
  return [
    ...wheel(x + 3 * s, 2.3),
    ...wheel(x + 10.6 * s, 1.8),
    { d: rect(x + 1.6 * s, u + 8.4 * s, x + 4.8 * s, u + 11.4 * s, 0.5), color: hex('#cfe6ee'), h: () => 0.7, skin: 0, sunk: 0.8 },
    { d: join(0, rect(x, u + 2.6 * s, x + 6.2 * s, u + 13.2 * s, 0.9), rect(x - 0.8 * s, u + 12.6 * s, x + 7 * s, u + 14.4 * s, 0.6)), color: hex('#3f7ab0'), tall: 1.5, bevel: 1, skin: 0.3, shine: 0.2 },
    { d: join(0, rect(x + 10 * s, u + 8 * s, x + 12.4 * s, u + 12.8 * s, 0.6), rect(x + 9.2 * s, u + 12 * s, x + 13.2 * s, u + 13.8 * s, 0.6)), color: hex('#f0b92c'), tall: 1.2, bevel: 0.9, skin: 0.1 },
    { d: rect(x + 5.6 * s, u + 2.8 * s, x + 14.4 * s, u + 9 * s, 2.4), color: hex('#d9382f'), tall: 1.6, bevel: 1.6, skin: 0.3, shine: 0.25 },
    ...wagon(x + 16.4 * s, '#7cc04f'),
    ...wagon(x + 29 * s, '#f0b92c'),
    { d: rod(x + 14 * s, u + 3.6 * s, x + 30 * s, u + 3.6 * s, 0.5), color: hex('#5a4a3a'), tall: 0.4, bevel: 0.4, skin: 0 },
  ];
}

/** Cacerola, sartén o pava, para el bazar. */
export const pan = (color = '#c9402f') => (x, u, r) => {
  const w = 11.5;
  const h = range(r(12), 6, 8.4);
  const barrel = round(x + w / 2, w / 2, 2);
  return {
    w,
    parts: [
      { d: blob(x + w / 2, u + h + 2.2, 0.95), color: hex('#2b2530'), tall: 0.8, bevel: 0.8, skin: 0 },
      { d: both(blob(x + w / 2, u + h, 4.8, 1.9), rect(x, u + h - 0.2, x + w, u + h + 3)), color: lighter(color, 0.12), h: (px) => barrel(px), skin: 0.2, shine: 0.5 },
      { d: join(0, rect(x, u + h * 0.6, x + 1.6, u + h * 0.8, 0.5), rect(x + w - 1.6, u + h * 0.6, x + w, u + h * 0.8, 0.5)), color: hex('#2b2530'), tall: 0.8, bevel: 0.6, skin: 0 },
      { d: rect(x + 1, u, x + w - 1, u + h, 1), color: rgb(color), h: (px, py, d) => barrel(px) + 0.5 * roundEdge(d, 0.6), skin: 0.3, shine: 0.5 },
    ],
  };
};

/** Bandeja con medialunas y facturas. */
export function pastries(x0, x1, u, seed) {
  const n = Math.floor((x1 - x0) / 7.6);
  const out = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i < n - k; i++) out.push(...medialuna()(x0 + i * 7.6 + k * 3.8 + 0.4 * hash(i, k, seed), u + 0.8 + k * 3).parts);
  out.push({ d: rect(x0 - 1, u - 0.8, x1 + 1, u + 1, 0.6), color: hex('#d9dde4'), tall: 1, bevel: 0.6, skin: 0.1, shine: 0.6 });
  return out;
}

/** Panes flauta parados en un canasto. */
export function baguettes(x, u, seed) {
  const out = [];
  for (let i = 0; i < 6; i++) {
    const r = (n) => hash(i, n, seed);
    const bx = x + 2.6 + i * 2.3;
    const lean = range(r(1), -1.8, 1.8);
    const top = u + range(r(2), 20, 27);
    out.push({ d: rod(bx, u + 6, bx + lean, top, 1.5), color: (px, py) => mixColor(hex('#e9b364'), hex('#a9662a'), 0.35 + 0.65 * smooth(0.6, 0.9, Math.sin((py + px * 0.8) * 1.7))), tall: 1.6, bevel: 1.5, skin: 0.4 });
  }
  const weave = (px, py) => Math.sin(px * 2.2 + (Math.floor((H - py) / 1.7) % 2) * Math.PI);
  return [{ d: rect(x, u, x + 17, u + 11, 1.6), color: (px, py) => mixColor(hex('#c98d4e'), hex('#8a5a2a'), 0.5 - 0.4 * weave(px, py)), h: (px, py, d) => 1.3 * roundEdge(d, 1.6) + 0.45 * weave(px, py), skin: 0.3 }, ...out];
}
