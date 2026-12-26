// Las casas de Palermo: casas viejas recicladas con puertas de madera y cactus, murales, balcones
// llenos de plantas, cafecitos, bicis y negocios para perros; y, para el lado del Botánico,
// palacetes y edificios. Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas,
// ni murales de nadie.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { lamparitas, pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, blocks, brickWall, bush, chip, darker, door, foliage, glass, H, houseNumber, intercom, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, shimmer, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
/** Altura del piso de arriba. */
const ALTOS = 98;

// ================================================================== materiales

/** Listones de madera parados, bien juntos. */
export const listones = (x0, u0, x1, u1, color, seed = 1, { step = 4.4, ...more } = {}) => ({
  d: rect(x0, u0, x1, u1, 0.6),
  color: (x, y) => {
    const i = Math.floor((x - x0) / step);
    return mixColor(wood(color, seed)(x, y), hash(i, 1, seed) > 0.5 ? [1, 0.9, 0.7] : [0.2, 0.1, 0.05], 0.16 * hash(i, 2, seed));
  },
  h: (x) => 1.2 - 1.5 * smooth(0.75, 0.15, Math.min(((x - x0) % step + step) % step, step - (((x - x0) % step) + step) % step)),
  skin: 0.4,
  shine: 0.12,
  cast: 2.4,
  ...more,
});

/** Hormigón a la vista: los paños del encofrado y sus agujeritos. */
export const hormigon = (x0, x1, u0, u1, seed = 1, color = '#b4b1aa', [pw, ph] = [48, 34]) => ({
  d: rect(x0, u0, x1, u1, 0.4),
  color: (x, y) => mixColor(rgb(color), fbm(x, y, 14, 3, seed) > 0 ? [1, 1, 1] : [0.3, 0.3, 0.34], 0.3 * Math.abs(fbm(x, y, 14, 3, seed)) + 0.1 * smooth(0.25, 0.5, fbm(x * 3, y * 0.3, 9, 2, seed + 3))),
  h: (x, y) => {
    const px = (((x - x0) % pw) + pw) % pw;
    const py = (((H - y - u0) % ph) + ph) % ph;
    const seam = Math.min(px, pw - px, py, ph - py);
    const hole = Math.hypot(Math.abs(px - pw / 2) - pw * 0.3, Math.abs(py - ph / 2) - ph * 0.27);
    return -0.8 * smooth(0.7, 0.1, seam) - 1.2 * smooth(1.4, 0.7, hole) + 0.2 * noise(x / 3, y / 3, seed);
  },
  skin: 0.7,
  shine: 0.05,
  flat: true,
  soft: true,
});

/** Baranda de vidrio, con las plantas del vecino que asoman. */
const balconVidrio = (x0, x1, u, seed, { flowers = [], n = Math.round((x1 - x0) / 20) } = {}) => [
  ...Array.from({ length: n }, (_, i) => bush(lerp(x0 + 9, x1 - 9, n > 1 ? i / (n - 1) : 0.5), u + 18 + 4 * hash(i, 1, seed), 9 + 3 * hash(i, 2, seed), 7, seed + i, { leaves: 26, size: 3.2, flowers: i % 2 ? flowers : [], drop: 8 })).flat(),
  { d: rect(x0 - 1, u + 16.4, x1 + 1, u + 18.4, 0.7), color: hex('#c9ced4'), tall: 1.7, bevel: 0.9, skin: 0.1, shine: 0.7, cast: 2 },
  ...[0, 1, 2, 3, 4].map((i) => ({ d: rect(lerp(x0 + 1, x1 - 1, i / 4) - 0.7, u, lerp(x0 + 1, x1 - 1, i / 4) + 0.7, u + 17, 0.3), color: hex('#aab0b8'), tall: 1.4, bevel: 0.6, skin: 0.1, shine: 0.7, cast: 1.6 })),
  { ...glass(rect(x0, u + 1, x1, u + 16.6, 0.4), { color: '#a9ccd2', seed }), h: () => 0.6 },
  { d: rect(x0 - 2, u - 5, x1 + 2, u + 1, 0.8), color: painted('#d3cfc6', seed + 9, { damp: 0.1 }), tall: 3, bevel: 1.4, skin: 0.5, cast: 8, shine: 0.05 },
];

// ================================================================== plantas y bicis

/** Un cactus en su maceta. */
export function cactus(x, seed, { s = 1, color = '#e8e2d4', arms = true } = {}) {
  const base = 12 * s;
  const body = join(0.8, rod(x, base, x, base + 24 * s, 3.8 * s), ...(arms ? [rod(x + 3 * s, base + 9 * s, x + 8 * s, base + 10 * s, 2 * s), rod(x + 8 * s, base + 10 * s, x + 8 * s, base + 17 * s, 2.2 * s), rod(x - 3 * s, base + 13 * s, x - 7.4 * s, base + 14 * s, 1.8 * s), rod(x - 7.4 * s, base + 14 * s, x - 7.4 * s, base + 20 * s, 2 * s)] : []));
  return [
    ...[0, 1, 2, 3].map((i) => ({ d: blob(x + Math.cos(i * 1.6) * 1.5 * s, base + 28 * s + Math.sin(i * 1.6) * 1.2 * s, 1.3 * s), color: hex('#f0669a'), tall: 1.4, bevel: 1.2, skin: 0.2, cast: 1 })),
    { d: body, color: (px, py) => mixColor(hex('#4f9a5c'), hex('#2f6b45'), 0.5 + 0.5 * Math.sin(px * 2.6 / s)), tall: 2.6, bevel: 3 * s, h: undefined, skin: 0.4, cast: 2.4 },
    { d: rect(x - 6.4 * s, 0, x + 6.4 * s, base, 1.6), color: painted(color, seed, { damp: 0.2 }), tall: 2.6, bevel: 2.4, skin: 0.5, cast: 2.6, shine: 0.1 },
  ].map(({ h, ...p }) => (h ? { ...p, h } : p));
}

/** Una bici apoyada, de costado. `x` es el medio y `u`, dónde apoya. */
export function bici(x, u, { color = '#e8567a', s = 1, basket = true, seed = 1 } = {}) {
  const [R, back, front] = [9.6 * s, x - 13.4 * s, x + 13.4 * s];
  const P = (dx, dy) => [x + dx * s, u + dy * s];
  const tube = (a, b, r = 1.05) => rod(...a, ...b, r * s);
  const [pedal, seat, head, axle] = [P(-1.6, 9.4), P(-5, 22), P(8.6, 23), P(13.4, 9.6)];
  const metal = { color: hex('#c3c8d0'), tall: 1.2, bevel: 0.5, skin: 0.1, shine: 0.7 };
  const wheel = (cx) => [
    { d: ring(blob(cx, u + R, R), blob(cx, u + R, R - 1.5 * s)), color: hex('#2f2b33'), tall: 1.8, bevel: 0.9, skin: 0.3, shine: 0.1, cast: 2 },
    { d: blob(cx, u + R, 1.4 * s), ...metal },
    { d: both(join(0, ...Array.from({ length: 5 }, (_, i) => { const a = (i * Math.PI) / 5 + 0.2; return rod(cx - Math.cos(a) * R, u + R - Math.sin(a) * R, cx + Math.cos(a) * R, u + R + Math.sin(a) * R, 0.24 * s); })), blob(cx, u + R, R - 1)), ...metal, tall: 0.7, cast: 1 },
  ];
  return [
    ...(basket ? [
      ...bush(...P(15, 29), 5 * s, 3.4 * s, seed, { leaves: 14, size: 2.1, flowers: ['#f4c93a', '#ffffff', '#f0799a'], blooms: 6 }),
      { d: rect(x + 10 * s, u + 19 * s, x + 20 * s, u + 27 * s, 1.4), color: (px, py) => mixColor(hex('#d9a660'), hex('#9a6a34'), 0.5 + 0.5 * Math.sin(px * 2.6) * Math.sin(py * 2.6)), tall: 2, bevel: 1.4, skin: 0.5, cast: 2 },
    ] : []),
    { d: join(0.5, blob(...P(-6, 24.4), 4.2 * s, 1.5 * s)), color: hex('#7a4a2c'), tall: 1.8, bevel: 1.4, skin: 0.4, shine: 0.3, cast: 2 },
    { d: join(0, tube(P(7.6, 27), P(5, 28.6), 0.9)), color: hex('#7a4a2c'), tall: 1.8, bevel: 0.9, skin: 0.3 },
    { d: join(0, tube(pedal, P(-3, 5), 0.6), ring(blob(...pedal, 2.6 * s), blob(...pedal, 1.4 * s))), ...metal },
    { d: join(0.2, tube(seat, P(-6, 24)), tube(seat, pedal), tube(seat, P(8, 20.6)), tube(pedal, P(8.6, 18.6)), tube(pedal, P(-13.4, 9.6), 0.8), tube(seat, P(-13.4, 9.6), 0.8), tube(head, axle, 0.95), tube(head, P(7.6, 27), 0.9)), color: rgb(color), tall: 1.8, bevel: 1, skin: 0.3, shine: 0.45, cast: 2.4 },
    ...wheel(back),
    ...wheel(front),
  ];
}

/** Banco de madera en la vereda. */
const banco = (x0, x1, seed, color = '#c98d4e') => [
  tabla(x0, 11.6, x1, 15, color, seed, { cast: 4, tall: 2.2 }),
  ...[x0 + 4, x1 - 7].map((x, i) => tabla(x, -1, x + 3, 12, darker(color, 0.2), seed + 1 + i)),
];

/** Luz de neón con forma: brilla también de día. */
export const neon = (d, color) => ({ d, color: lighter(color, 0.08), tall: 1.8, bevel: 0.8, skin: 0, shine: 0.6, glow: 0.35, lit: lighter(color, 0.55), cast: 1.6 });
const corazon = (x, u, s) => {
  const p = Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return [x + 0.95 * s * Math.sin(t) ** 3 * 8, u + s * 0.5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
  return join(0, ...p.slice(1).map((q, i) => rod(...p[i], ...q, 0.8)));
};

// ================================================================== casas

/** Casa vieja reciclada: toda gris oscura, con la puerta de madera y los cactus. */
function casaReciclada() {
  const W = 200;
  return {
    w: W,
    wall: '#4a4d57',
    top: 110,
    parts: [
      ...cactus(134, 2101, { s: 1.05 }),
      ...cactus(62, 2103, { s: 0.85, color: '#e0b04a', arms: false }),
      ...houseNumber(124, 72, '4785'),
      ...wallLamp(74, 82, -1),
      ...door(98, 38, 76, '#d08a44', { trim: '#3a3c45', border: 4, rows: [[0.04, 0.96, 5]], seed: 2105, step: 4 }),
      ...windowAt(34, 32, 32, 54, { trim: '#5d606b', frame: '#d08a44', curtain: '#f1ece0', seed: 2107 }),
      ...windowAt(168, 32, 32, 54, { trim: '#5d606b', frame: '#d08a44', curtain: '#f1ece0', seed: 2109 }),
      ...f.cornice(0, W, 102, '#5d606b', { seed: 2111 }),
      plinth(0, W, 14, '#3a3c45', { seed: 2113 }),
      wall(0, W, 110, '#4d505b', { seed: 2115, rough: 0.7 }),
      ...foliage(join(4, blob(40, 116, 18, 9), blob(70, 113, 14, 7), blob(150, 115, 20, 9)), 2117, { size: 3.4 }),
    ],
    lamps: [{ x: 65, up: 79, r: 46, k: 1 }],
  };
}

/** Edificio nuevo: hormigón, listones de madera y balcones de vidrio llenos de plantas. */
function edificioVidrio() {
  const W = 220;
  const pane = rect(88, 2, 160, 84, 0.6);
  return {
    w: W,
    wall: '#b4b1aa',
    top: FULL,
    parts: [
      ...balconVidrio(8, 212, 101, 2121, { flowers: ['#f0799a', '#ffffff'], n: 9 }),
      ...[[12, 64], [170, 214]].flatMap(([a, b]) => f.hedge(a, b, 8, 24, { seed: 2129 + a, bumps: 5 })),
      ...intercom(79, 48, 5),
      { d: rect(126.6, 24, 128.4, 60, 0.7), color: hex('#e8e4da'), tall: 1.6, bevel: 0.8, skin: 0, shine: 0.7, cast: 3 },
      { d: cut(pane, join(0, rect(90, 4, 122.6, 82, 0.5), rect(125, 4, 158, 82, 0.5))), color: hex('#2f3138'), tall: 1.3, bevel: 0.9, skin: 0.2, shine: 0.5, cast: 3 },
      shimmer(pane, { k: 0.36 }),
      ...c.indoors([
        ...c.hangingLamp(106, 60, 84, '#e0a83a'),
        ...c.hangingLamp(142, 54, 84, '#e0a83a'),
        ...pot(143, 2123, { kind: 'arbolito', size: 0.9, color: '#f0ece2' }),
        // El sillón de la entrada.
        { d: join(1, rect(94, 6, 118, 15, 3), rect(94, 13, 118, 24, 4), rect(92, 6, 97, 19, 2.4), rect(115, 6, 120, 19, 2.4)), color: hex('#3f9a94'), tall: 2.4, bevel: 2.6, skin: 0.6 },
      ]),
      { d: pane, color: (x, y) => (H - y < 8 ? hex('#8d8a84') : hex('#e3d3b4')), h: () => -3, skin: 0.2, flat: true, lit: hex('#ffd792') },
      listones(6, 10, 72, 94, '#c98444', 2125),
      listones(170, 10, 214, 94, '#c98444', 2127),
      { d: join(0, rect(10, -2, 66, 11, 1), rect(168, -2, 216, 11, 1)), color: painted('#8f8c86', 2131), tall: 2.6, bevel: 1.6, skin: 0.6, cast: 3 },
      { d: rect(84, 86, 164, 91, 0.8), color: painted('#d3cfc6', 2133), tall: 3, bevel: 1.4, skin: 0.4, cast: 8 },
      { d: rect(20, 104, 200, 140, 0.4), color: hex('#5f8796'), h: () => -1.5, skin: 0, shine: 0.6, flat: true, lit: hex('#f6c67a') },
      hormigon(0, W, -3, FULL, 2135),
    ],
    lamps: [],
  };
}

/** Jardín vertical: la pared es una selva, y en el medio hay una puerta amarilla. */
function jardinVertical() {
  const W = 188;
  const shape = cut(rect(4, 14, W - 4, 118, 5), join(0, rect(68, -4, 120, 92, 3), rect(134, 32, 174, 86, 3)));
  const wavy = within((x, y) => shape(x, y) + 2.6 * noise(x / 7, y / 7, 2141) - 1.6, [2, Y(120), W - 2, Y(12)]);
  return {
    w: W,
    wall: '#5f9a4c',
    top: 122,
    parts: [
      ...houseNumber(94, 85.5, '5120'),
      ...door(94, 34, 74, '#f2bf3a', { trim: '#f4efe2', rows: [[0.05, 0.62, 1], [0.68, 0.95, 1]], seed: 2143, step: 4 }),
      ...windowAt(154, 40, 26, 38, { trim: '#f4efe2', frame: '#3a3c45', curtain: '#f4efe2', seed: 2145 }),
      // Manchones de helechos y de flores entre el verde.
      ...[[20, 96, '#f0669a'], [36, 52, '#f4c93a'], [52, 104, '#ffffff'], [104, 108, '#f0669a'], [166, 104, '#f4c93a'], [18, 30, '#ffffff']].flatMap(([x, u, k], i) => bush(x, u, 10, 8, 2147 + i, { leaves: 20, size: 3.6, greens: ['#9ccf5a', '#b5dc72', '#7fba4a'], flowers: [k], blooms: 6, drop: 6 })),
      ...foliage(wavy, 2157, { size: 4, step: 3.5, greens: ['#3f7f3a', '#5a9c46', '#7ab457', '#2f6b3a', '#8cc063'], flowers: ['#ffffff', '#f7a8c4'], rate: 0.03 }),
      plinth(0, W, 13, '#a5a29a', { seed: 2159 }),
      wall(0, W, 122, '#e9e5da', { seed: 2161, rough: 0.7 }),
    ],
    lamps: [],
  };
}

/** Casa chicle, con un corazón de neón, para sacarse la foto. */
function casaChicle() {
  const W = 176;
  return {
    w: W,
    wall: '#f08fb0',
    top: 106,
    parts: [
      neon(corazon(88, 97, 1), '#d81f62'),
      ...houseNumber(116, 70, '1877'),
      ...door(88, 38, 74, '#35b0a6', { leaves: 2, trim: '#fff4ee', rows: [[0.05, 0.36, 1], [0.42, 0.95, 1]], seed: 2171, step: 5 }),
      ...windowAt(32, 36, 28, 44, { arch: 8, trim: '#fff4ee', frame: '#35b0a6', lace: true, seed: 2173 }),
      ...windowAt(144, 36, 28, 44, { arch: 8, trim: '#fff4ee', frame: '#35b0a6', lace: true, seed: 2175 }),
      ...cactus(168, 2177, { s: 0.75, color: '#f2c53a', arms: false }),
      ...pot(56, 2179, { size: 0.85, color: '#ffffff', flowers: ['#f4c93a', '#ffffff'] }),
      molding(0, W, [[106, 110, 3], [103, 106, 1.8]], '#fff4ee', { seed: 2181, cast: 5 }),
      plinth(0, W, 13, '#e07a9e', { seed: 2183 }),
      wall(0, W, 108, '#f294b4', { seed: 2185 }),
    ].flat(),
    lamps: [],
  };
}

/** Casa celeste con la bici en la puerta y un paño liso, donde entra un afiche. */
function casaBici() {
  const W = 214;
  return {
    w: W,
    wall: '#a9d3dc',
    top: FULL,
    parts: [
      ...bici(118, 0, { color: '#e8453a', seed: 2191 }),
      ...houseNumber(83, 70, '1644'),
      ...door(56, 36, 74, '#f0744a', { trim: '#ffffff', rows: [[0.05, 0.4, 1], [0.46, 0.95, 2]], seed: 2193, step: 5, slot: true }),
      ...windowAt(118, 40, 34, 40, { trim: '#ffffff', frame: '#2f6f82', shutter: '#f4efe2', lace: true, seed: 2195 }),
      ...pot(20, 2197, { kind: 'arbolito', size: 1.05, color: '#f0744a', flowers: ['#ffffff'] }),
      ...f.balcony(76, 160, 121, { color: '#ffffff', seed: 2201, plants: { dx: 0, flowers: ['#f0744a', '#f4c93a'] } }),
      molding(0, W, [[99, 103, 2.6], [97, 99.4, 1.3]], '#ffffff', { seed: 2203, cast: 4 }),
      plinth(0, W, 14, '#8fb4bd', { seed: 2205 }),
      wall(0, W, FULL, '#acd6df', { seed: 2207 }),
    ].flat(),
    lamps: [],
  };
}

/** Viejo taller hecho departamento: ladrillo y un ventanal de hierro de punta a punta. */
function loft() {
  const W = 232;
  const [x0, x1, u0, u1] = [72, 220, 24, 92];
  const pane = rect(x0, u0, x1, u1, 0.6);
  const grid = join(0, ...Array.from({ length: 8 }, (_, i) => rect(lerp(x0, x1, i / 7) - 1, u0, lerp(x0, x1, i / 7) + 1, u1, 0.3)), ...[0, 0.36, 0.68, 1].map((k) => rect(x0 - 1, lerp(u0, u1, k) - 1, x1 + 1, lerp(u0, u1, k) + 1, 0.3)));
  return {
    w: W,
    wall: '#a8553a',
    top: FULL,
    parts: [
      ...bici(182, 0, { color: '#f2bf3a', basket: false, seed: 2211 }),
      ...houseNumber(56, 72, '5340'),
      ...door(34, 34, 76, '#2f3a42', { trim: '#2f3138', rows: [[0.05, 0.3, 1], [0.35, 0.62, 1], [0.67, 0.95, 1]], seed: 2213, step: 4 }),
      { d: grid, color: hex('#2f3a42'), tall: 1.6, bevel: 0.8, skin: 0.2, shine: 0.4, cast: 2.6 },
      shimmer(pane, { k: 0.3 }),
      ...c.indoors([
        ...c.hangingLamp(104, 66, 92, '#e8453a'),
        ...c.hangingLamp(190, 66, 92, '#e8453a'),
        ...c.painting(128, 52, 166, 80, (u, v) => (Math.hypot(u - 0.3, v - 0.6) < 0.2 ? hex('#e8453a') : v < 0.3 + 0.2 * u ? hex('#2f7f9f') : u > 0.7 ? hex('#f2bf3a') : hex('#f4efe2'))),
        ...pot(86, 2215, { kind: 'lengua', size: 0.9, color: '#ffffff' }).map((p) => ({ ...p, d: both(within((x, y) => p.d(x, y + 25), [p.d.in[0], p.d.in[1] - 25, p.d.in[2], p.d.in[3] - 25], p.d.far), pane) })),
        // La biblioteca.
        ...c.row(174, 216, 27, [c.book('#c9402f'), c.book('#37608f'), c.book('#3f7a4f'), c.book('#e0a02c')], 2217),
        c.board(172, 218, 27, '#8a5a34'),
      ]),
      { d: pane, color: hex('#e9cfa0'), h: () => -3, skin: 0.2, flat: true, lit: hex('#ffd08a') },
      { d: rect(x0 - 5, u1, x1 + 5, u1 + 7, 0.8), color: painted('#2f3a42', 2219), tall: 2, bevel: 1.2, skin: 0.4, shine: 0.3, cast: 4 },
      plinth(0, W, 14, '#8a857c', { seed: 2221 }),
      brickWall(0, W, FULL, { seed: 2223, colors: ['#a34e33', '#b8623f', '#8f4029'] }),
    ],
    lamps: [],
  };
}

/** Palacete del lado del Botánico: piedra clara, puerta de hierro y ventanas altas. */
function palacete() {
  const W = 236;
  return {
    w: W,
    wall: '#ddd6c6',
    top: FULL,
    parts: [
      ...pot(80, 2231, { kind: 'arbolito', size: 1.15, color: '#6f7f78' }),
      ...pot(156, 2233, { kind: 'arbolito', size: 1.15, color: '#6f7f78' }),
      ...wallLamp(84, 88, -1),
      ...wallLamp(152, 88, 1),
      ...f.ironDoor(118, 44, 82, { rise: 14, color: '#26352f', trim: '#eee8da', border: 6, seed: 2235, keystone: true }),
      ...[36, 200].flatMap((x, i) => windowAt(x, 32, 34, 66, { arch: 6, trim: '#eee8da', frame: '#4a4d57', curtain: '#f7f0e0', keystone: true, seed: 2237 + i * 4 })),
      ...f.balustrade(0, W, 118, '#eee8da', { seed: 2245 }),
      molding(0, W, [[112, 118, 4], [108, 112, 2.4]], '#eee8da', { seed: 2247, cast: 6 }),
      { d: rect(0, -3, W, 24, 0.4), ...blocks({ seed: 2249, size: [30, 12], color: '#c4bcab' }), tall: 1.4, cast: 2 },
      { d: rect(0, -3, W, FULL, 0.4), ...blocks({ seed: 2251, size: [38, 17], color: '#ddd6c6', depth: 0.7 }), flat: true, soft: true },
    ].flat(),
    lamps: [{ x: 75, up: 85, r: 44, k: 1 }, { x: 161, up: 85, r: 44, k: 1 }],
  };
}

/** Edificio de los setenta, con balcones que son una selva y la entrada de mármol verde. */
function edificioSelva() {
  const W = 204;
  const hall = rect(20, 2, 84, 84, 0.6);
  return {
    w: W,
    wall: '#d9b48a',
    top: FULL,
    parts: [
      ...foliage(join(4, blob(112, 104, 16, 9), blob(144, 107, 20, 11), blob(178, 103, 18, 10)), 2261, { size: 3.8, flowers: ['#e8433a'], rate: 0.04 }),
      { d: rect(96, 92, 200, 104, 1.4), color: painted('#efe4cf', 2263), tall: 3.2, bevel: 1.8, skin: 0.5, cast: 9 },
      ...f.sign(28, 76, 90, 102, 'EL ROSEDAL', { bg: '#2f6b55', fg: '#f6e3a8', cap: 5.4, seed: 2265, out: 1 }),
      ...intercom(12, 48, 6),
      { d: cut(hall, join(0, rect(22, 4, 50.6, 82, 0.5), rect(53.4, 4, 82, 82, 0.5))), color: hex('#c9973c'), tall: 1.4, bevel: 1, skin: 0.2, shine: 0.6, cast: 3 },
      { d: rect(55, 26, 56.8, 58, 0.7), color: hex('#d9a441'), tall: 1.8, bevel: 0.8, skin: 0, shine: 0.7, cast: 2 },
      shimmer(hall, { k: 0.34 }),
      ...c.indoors([...pot(35, 2267, { kind: 'arbolito', size: 0.9, color: '#c9973c' }), ...c.mirror(68, 44, 8, 12)]),
      { d: hall, color: (x, y) => (H - y < 9 ? hex('#6f5a48') : hex('#a9c4b0')), h: () => -3, skin: 0.2, flat: true, lit: hex('#f6d290') },
      { d: rect(4, -3, 94, 104, 0.6), color: (x, y) => mixColor(hex('#2f6b55'), hex('#8fc0a4'), 0.8 * smooth(0.12, 0.02, Math.abs(fbm(x, y, 22, 3, 2269)))), tall: 1.4, bevel: 1, skin: 0.1, shine: 0.6, cast: 2.4 },
      ...f.rollShutter(110, 188, 0, 72, '#efe4cf', { seed: 2271 }),
      f.frameAround(110, 188, 72, '#a87c52', { seed: 2273, border: 4 }),
      ...windowAt(148, 120, 60, 40, { trim: '#efe4cf', frame: '#6b4a34', seed: 2275, panes: 3 }),
      plinth(0, W, 10, '#a87c52', { seed: 2277 }),
      brickWall(0, W, FULL, { seed: 2279, size: [15, 3.6], colors: ['#d9b48a', '#cfa67a', '#e2c19a'], mortar: '#b8946c' }),
    ],
    lamps: [],
  };
}

/** Casa blanca con la Santa Rita que tapa medio frente. */
function casaSantaRita() {
  const W = 192;
  return {
    w: W,
    wall: '#f3eee2',
    top: 112,
    parts: [
      ...f.cat(26, 113, { color: '#f4efe6', stripes: false, dir: 1, s: 0.95 }),
      ...f.ivy([[W - 14, 96, 18, 18], [W - 40, 106, 20, 11], [W - 8, 62, 9, 26], [W - 74, 108, 18, 7]], 2281, { flowers: ['#d9368a', '#e8569e', '#c42a78'], rate: 0.42, size: 3.6 }),
      ...houseNumber(110, 72, '3920'),
      ...door(82, 36, 74, '#2f7f9f', { trim: '#d9cdb2', rows: [[0.05, 0.4, 1], [0.46, 0.95, 1]], seed: 2283, step: 5 }),
      ...windowAt(34, 36, 30, 46, { trim: '#d9cdb2', frame: '#2f7f9f', bars: { step: 5.6 }, lace: true, seed: 2285 }),
      ...windowAt(144, 36, 30, 46, { trim: '#d9cdb2', frame: '#2f7f9f', shutter: '#2f7f9f', curtain: '#fbe9ef', seed: 2287 }),
      f.roofTiles(-2, W + 2, 101, 113, { seed: 2289 }),
      ...chip(60, 88, 7, 8, 2291),
      plinth(0, W, 13, '#b9a890', { seed: 2293 }),
      wall(0, W, 112, '#f5f0e4', { seed: 2295 }),
    ],
    lamps: [],
  };
}

// ================================================================== negocios

/** Una hoja grande de planta tropical (monstera) sale de una maceta. */
const palmita = (x, seed, size = 1, color = '#ffffff') => pot(x, seed, { kind: 'mata', size, color });

/** El cafecito: máquina cromada, tortas y un banco en la puerta. */
const cafecito = () =>
  local({
    w: 184,
    wall: '#e8d9c4',
    trim: '#ffffff',
    seed: 2300,
    name: 'CAFECITO',
    board: { bg: '#2f4f4a', fg: '#ffe9c4', cap: 9.6, lit: '#ffe9c4' },
    stripes: ['#e8a08a', '#fff6ea'],
    front: '#2f4f4a',
    back: '#f0dfc4',
    panes: 2,
    outside: [...banco(24, 66, 2301), ...palmita(132, 2302, 0.8)],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.hangingLamp(lerp(x0, x1, 0.22), u0 + 47, u0 + 66, '#e0a83a'),
        ...c.hangingLamp(lerp(x0, x1, 0.74), u0 + 47, u0 + 66, '#e0a83a'),
        // La máquina de café.
        { d: join(0, ...[0, 1, 2].map((i) => blob(x0 + 14 + i * 8, u0 + 37.4, 2.4, 1.8))), color: hex('#f7f3ea'), tall: 1.4, bevel: 1.2, skin: 0.1, shine: 0.4 },
        { d: join(0, rect(x0 + 13, u0 + 22, x0 + 16, u0 + 26, 0.6), rect(x0 + 27, u0 + 22, x0 + 30, u0 + 26, 0.6)), color: hex('#3a3238'), tall: 1.6, bevel: 0.8, skin: 0.1 },
        { d: join(0.6, rect(x0 + 6, u0 + 26, x0 + 38, u0 + 36, 2.4), rect(x0 + 8, u0 + 17, x0 + 36, u0 + 20, 0.8), rect(x0 + 8, u0 + 18, x0 + 11, u0 + 30, 0.6), rect(x0 + 33, u0 + 18, x0 + 36, u0 + 30, 0.6)), color: (x, y) => mixColor(hex('#d64f3a'), hex('#f0806a'), smooth(0.3, 0.9, Math.sin(y * 0.7))), tall: 2.2, bevel: 1.8, skin: 0.1, shine: 0.7 },
        ...c.cake('#fbe9ef', '#d9738f')(x0 + 48, u0 + 17.4).parts,
        ...c.cake('#f7e6b0', '#7a4326')(x0 + 68, u0 + 17.4).parts,
        ...c.row(x0 + 88, x1 - 3, u0 + 17.4, [c.medialuna()], 2303),
        c.board(x0, x1, u0 + 17.4, '#c98d4e'),
        listones(x0, u0 - 2, x1, u0 + 15.6, '#e0b57a', 2305, { step: 5.6, cast: 0 }),
        ...c.row(x0 + 50, x1 - 6, u0 + 41, [c.packet('#7a4326', '#ffe9c4'), c.jar(['#7a4326', '#5a3320'], '#c98d4e'), c.can('#2f4f4a')], 2307),
        c.board(x0 + 48, x1 - 3, u0 + 41, '#c98d4e'),
      ]),
  });

/** El vivero: plantas adentro, plantas afuera. */
const vivero = () =>
  local({
    w: 196,
    wall: '#7fae7a',
    trim: '#f4efe2',
    seed: 2310,
    name: 'VIVERO',
    board: { bg: '#f4efe2', fg: '#2f6b45', edge: '#7fae7a', cap: 10 },
    front: '#e8e2d0',
    back: '#cfe3c8',
    panes: 3,
    awn: {},
    above: [...foliage(join(4, blob(30, 118, 26, 8), blob(84, 121, 30, 9), blob(150, 119, 34, 9)), 2311, { size: 3.6, flowers: ['#ffffff', '#f7a8c4'], rate: 0.05 }), tabla(-1, 112, 197, 117, '#c98d4e', 2312, { cast: 5 })],
    outside: [...pot(20, 2313, { kind: 'arbolito', size: 1.2, color: '#e07a4a', flowers: ['#f4a03a'] }), ...c.bucket(46, 2314, ['#e8433a', '#f0799a']), ...c.bucket(61, 2315, ['#f4c93a', '#ffffff']), ...cactus(84, 2316, { s: 0.8 }), ...pot(106, 2317, { kind: 'lengua', size: 0.95, color: '#ffffff' }), ...pot(128, 2318, { size: 0.9, color: '#3f8fa4', flowers: ['#b06ad0', '#ffffff'] })],
    goods: (x0, x1, u0) =>
      c.indoors([
        // Colgantes y estantes.
        ...f.hangingPots([x0 + 16, x0 + 46, x0 + 78, x0 + 108], u0 + 52, 2319),
        ...[0.1, 0.3, 0.5, 0.7, 0.9].flatMap((k, i) => {
          const x = lerp(x0, x1, k);
          return [
            ...bush(x, u0 + 37, 7.5, 6.5, 2321 + i, { leaves: 20, size: 3, flowers: i % 2 ? ['#f0799a', '#ffffff'] : [], blooms: 4 }),
            { d: rect(x - 4, u0 + 25, x + 4, u0 + 32.4, 1), color: hex(['#e07a4a', '#ffffff', '#3f8fa4', '#f2bf3a', '#e07a4a'][i]), tall: 1.8, bevel: 1.8, skin: 0.4 },
          ];
        }),
        c.board(x0, x1, u0 + 25, '#c98d4e'),
      ]),
  });

/** La casa de ropa de diseño: tres maniquíes y un perchero. */
const boutique = () =>
  local({
    w: 172,
    wall: '#f1e9e4',
    trim: '#d9b8c4',
    seed: 2330,
    name: 'TRAPITOS',
    board: { bg: '#f1e9e4', fg: '#8a3f6a', cap: 9.4 },
    stripes: ['#d98aa8', '#fff4f2'],
    front: '#8a3f6a',
    back: '#fbe6dc',
    panes: 2,
    side: 'left',
    outside: pot(160, 2331, { size: 0.8, color: '#8a3f6a', flowers: ['#ffffff'] }),
    goods: (x0, x1, u0) => {
      const vestido = (x, color, dots, long = 1) => [
        ...(dots ? [{ d: join(0, ...Array.from({ length: 9 }, (_, i) => blob(x - 5 + (i % 3) * 5 + (Math.floor(i / 3) % 2) * 1.6, u0 + 20 + Math.floor(i / 3) * 6, 1))), color: rgb(dots), h: () => 2.2, skin: 0, flat: true }] : []),
        { d: join(0.8, pts([x - 4, u0 + 36], [x + 4, u0 + 36], [x + 9.4, u0 + 34 - 20 * long], [x - 9.4, u0 + 34 - 20 * long]), rect(x - 5, u0 + 35, x + 5, u0 + 47, 2)), color: rgb(color), tall: 2, bevel: 2.4, skin: 0.6 },
        { d: join(0.4, blob(x, u0 + 50, 2.2, 1.6), rod(x, u0 + 46, x, u0 + 53, 1.1), rod(x - 5, u0 + 46, x + 5, u0 + 46, 1.6)), color: hex('#d9a878'), tall: 1.4, bevel: 1.2, skin: 0.2 },
        { d: join(0, rod(x, u0 + 1, x, u0 + 20, 0.7), rect(x - 5, u0, x + 5, u0 + 1.6, 0.6)), color: hex('#5a4a44'), tall: 1, bevel: 0.7, skin: 0.1 },
      ];
      return c.indoors([
        neon(corazon(lerp(x0, x1, 0.5), u0 + 58, 0.5), '#ff5f9a'),
        ...vestido(lerp(x0, x1, 0.17), '#3f9a94', '#fff1cf'),
        ...vestido(lerp(x0, x1, 0.5), '#e8b03a', null, 1.25),
        ...vestido(lerp(x0, x1, 0.83), '#d9486a', '#ffffff', 0.8),
      ]);
    },
  });

/** Zapatillas: estantes llenos, limpitas. Las del que esquiva. */
const zapatillas = () => {
  const zapa = (color, sole = '#ffffff') => (x, u) => ({
    w: 15,
    parts: [
      { d: join(0, ...[0, 1, 2].map((i) => rod(x + 6.4 + i * 1.6, u + 6.4 - i * 0.9, x + 7.6 + i * 1.6, u + 7.2 - i * 0.9, 0.36))), color: rgb(sole), h: () => 3, skin: 0, flat: true },
      { d: rect(x + 0.6, u, x + 14.4, u + 2.2, 1), color: rgb(sole), tall: 2, bevel: 0.9, skin: 0.2 },
      { d: join(1.4, rect(x + 0.8, u + 1.6, x + 7, u + 8, 1.6), blob(x + 10.4, u + 3.4, 3.8, 2.6)), color: rgb(color), tall: 2, bevel: 1.8, skin: 0.4, shine: 0.2 },
    ],
  });
  const all = ['#e8453a', '#2f7fbf', '#f2bf3a', '#3f9a6a', '#8a4fa8', '#f08fb0'].map((k) => zapa(k));
  return local({
    w: 168,
    wall: '#f2c53a',
    trim: '#2f3138',
    seed: 2340,
    name: 'ZAPATILLAS',
    board: { bg: '#2f3138', fg: '#f7d84a', edge: '#ffffff', cap: 8.8, lit: '#f7d84a' },
    stripes: ['#2f3138', '#f7f3ea'],
    front: '#2f3138',
    back: '#f7f3ea',
    lit: '#fff0c8',
    panes: 1,
    goods: (x0, x1, u0) => c.indoors([1, 21, 41].flatMap((dy, i) => [...c.row(x0 + 3, x1 - 3, u0 + dy, i % 2 ? [...all].reverse() : all, 2341 + i, 2.4), c.board(x0, x1, u0 + dy, '#e0b57a')])),
  });
};

/** Todo para el perro: huesos, camitas, pelotas y el retrato del dueño. */
const perruneria = () => {
  const hueso = (x, u, s = 1, color = '#fbf3e0') => ({ d: join(0.6, rect(x - 5 * s, u - 1.3 * s, x + 5 * s, u + 1.3 * s, 0.8), ...[-1, 1].flatMap((k) => [blob(x + k * 5.6 * s, u + 1.7 * s, 2.1 * s), blob(x + k * 5.6 * s, u - 1.7 * s, 2.1 * s)])), color: rgb(color), tall: 1.8, bevel: 1.6, skin: 0.4, shine: 0.2, cast: 2 });
  const pelota = (color) => (x, u) => ({ w: 7, parts: [{ d: blob(x + 3.5, u + 3.4, 3.4), color: (px) => (Math.abs(px - x - 3.5) < 0.7 ? hex('#ffffff') : rgb(color)), tall: 2, bevel: 2.6, skin: 0.3, shine: 0.4 }] });
  return local({
    w: 190,
    wall: '#5fb0b8',
    trim: '#f4efe2',
    seed: 2350,
    name: 'EL FIRULETE',
    board: { bg: '#e8653f', fg: '#fff6e0', edge: '#ffd66b', cap: 9, lit: '#fff6e0' },
    stripes: ['#e8653f', '#fff6e0'],
    front: '#2f5f78',
    back: '#fbe2b0',
    panes: 2,
    above: [hueso(95, 127, 1.7), ...molding(0, 190, [[117.6, 121, 2]], '#f4efe2', { seed: 2351, cast: 3 })],
    // El tarro de agua para los que pasan.
    outside: [
      { d: blob(26, 7.6, 7.6, 1.7), color: hex('#8fd0e8'), tall: 1, bevel: 0.8, skin: 0, shine: 0.8 },
      { d: pts([16, 8], [36, 8], [39, -1], [13, -1]), color: hex('#e8453a'), tall: 2.6, bevel: 2, skin: 0.4, shine: 0.4, cast: 2.4 },
      ...c.chalkboard(146, [{ text: 'BAÑO', color: '#f7d65a', cap: 4 }, 'Y CORTE'], { w: 20, h: 30 }),
    ],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.painting(x0 + 6, u0 + 34, x0 + 30, u0 + 62, c.dogPortrait),
        hueso(x0 + 46, u0 + 56, 1.1), hueso(x0 + 46, u0 + 46, 1.1, '#e8b98a'), hueso(x0 + 68, u0 + 56, 1.1, '#e8b98a'), hueso(x0 + 68, u0 + 46, 1.1),
        ...c.row(x0 + 82, x1 - 3, u0 + 41, [pelota('#e8453a'), pelota('#3f9a6a'), pelota('#8a4fa8')], 2353, 2),
        c.board(x0 + 80, x1, u0 + 41, '#c98d4e'),
        // Las bolsas de comida y la camita con un perro dormido.
        ...[0, 1, 2].flatMap((i) => [
          hueso(x0 + 92 + i * 14, u0 + 12, 0.62),
          { d: rect(x0 + 86.4 + i * 14, u0, x0 + 97.6 + i * 14, u0 + 21, 1.4), color: hex(['#d9486a', '#2f7f9f', '#e0a83a'][i]), tall: 2, bevel: 2, skin: 0.6 },
        ]),
        { d: join(0, blob(x0 + 51.6, u0 + 9.6, 0.7), rod(x0 + 47, u0 + 11, x0 + 48.6, u0 + 11, 0.3)), color: hex('#2b2025'), h: () => 4, skin: 0, flat: true },
        { d: blob(x0 + 43.4, u0 + 10.4, 1.8, 3), color: hex('#8a5434'), tall: 2.8, bevel: 1.6, skin: 0.4 },
        { d: join(1.4, blob(x0 + 47, u0 + 10.4, 4.6, 3.8), blob(x0 + 33, u0 + 9.4, 12, 5.4)), color: hex('#d9a066'), tall: 2.6, bevel: 3.4, skin: 0.6 },
        { d: rect(x0 + 12, u0, x0 + 62, u0 + 7.6, 3.4), color: (x) => (Math.sin(x * 0.9) > 0 ? hex('#3f9a94') : hex('#f4efe2')), tall: 2.6, bevel: 3, skin: 0.6 },
      ]),
  });
};

/** Bicicletería. */
const bicicleteria = () =>
  local({
    w: 206,
    wall: '#e07a4a',
    trim: '#f4efe2',
    seed: 2360,
    name: 'BICIS',
    board: { bg: '#2f5f78', fg: '#ffffff', edge: '#f2bf3a', cap: 10.4 },
    front: '#2f5f78',
    back: '#f4e2c4',
    panes: 1,
    outside: [],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...bici(x0 + 30, u0 + 0.4, { color: '#3f9a94', seed: 2361, s: 0.98 }),
        ...bici(x1 - 30, u0 + 0.4, { color: '#e8567a', seed: 2362, s: 0.98 }),
        // Ruedas y cascos colgados.
        ...[0.16, 0.38].flatMap((k) => c.tire(lerp(x0, x1, k), u0 + 41, 8.4)),
        ...[['#e8453a', 0.58], ['#f2bf3a', 0.74], ['#2f7fbf', 0.9]].map(([k, t]) => ({ d: both(blob(lerp(x0, x1, t), u0 + 46, 7.6, 7), rect(x0, u0 + 46, x1, u0 + 58, 0.6)), color: (x) => (Math.sin(x * 1.7) > 0.72 ? hex('#2b2830') : rgb(k)), tall: 2.4, bevel: 3, skin: 0.2, shine: 0.6 })),
        c.board(lerp(x0, x1, 0.5), x1 - 2, u0 + 46, '#c98d4e'),
      ]),
  });

/** La hamburguesería, con su hamburguesa de neón. */
const hamburguesas = () =>
  local({
    w: 180,
    wall: '#3a3c45',
    trim: '#e8453a',
    seed: 2370,
    name: 'LA GIGANTE',
    board: { bg: '#e8453a', fg: '#fff3c4', cap: 9.4, lit: '#fff3c4' },
    front: '#2b2830',
    back: '#f2b04a',
    lit: '#ffc060',
    panes: 2,
    side: 'left',
    tiles: f.tiles('#ffffff', { size: 5, second: '#e8453a', seed: 2371 }),
    outside: lamparitas(4, 176, 92, 1),
    goods: (x0, x1, u0) => {
      const m = lerp(x0, x1, 0.5);
      return c.indoors([
        // Una enorme en el medio: pan, lechuga, queso, carne y pan.
        { d: join(0, ...Array.from({ length: 11 }, (_, i) => blob(m - 17 + ((i * 7.3) % 34), u0 + 45 + 6 * Math.sin((((i * 7.3) % 34) / 34) * Math.PI) + (i % 3) * 1.6, 1.1, 0.7))), color: hex('#fff3d0'), h: () => 5, skin: 0, flat: true },
        { d: both(blob(m, u0 + 38, 25, 21), rect(m - 30, u0 + 38, m + 30, u0 + 62, 1)), color: (x, y) => mixColor(hex('#e8a24a'), hex('#c4742a'), smooth(u0 + 42, u0 + 58, H - y)), tall: 4, bevel: 8, skin: 0.5, shine: 0.35 },
        { d: join(0.6, ...Array.from({ length: 9 }, (_, i) => blob(m - 24 + i * 6, u0 + 36.4 + (i % 2), 4.4, 2.2))), color: hex('#7fc04a'), tall: 2.4, bevel: 1.6, skin: 0.5 },
        { d: join(0, rect(m - 24, u0 + 31, m + 24, u0 + 34.6, 0.8), pts([m - 14, u0 + 32], [m - 2, u0 + 32], [m - 8, u0 + 25])), color: hex('#ffd23f'), tall: 2.8, bevel: 1, skin: 0.2, shine: 0.3 },
        { d: rect(m - 25, u0 + 23, m + 25, u0 + 32, 3.4), color: (x, y) => mixColor(hex('#6b3a24'), hex('#8f5434'), clamp(0.5 + fbm(x, y, 4, 2, 2373))), tall: 3, bevel: 3, skin: 1 },
        { d: rect(m - 24, u0 + 14, m + 24, u0 + 23.4, 4), color: hex('#dd9540'), tall: 3, bevel: 3.4, skin: 0.5, shine: 0.3 },
        { d: rect(m - 34, u0 + 11, m + 34, u0 + 14, 1.2), color: hex('#8a5a34'), tall: 2.2, bevel: 1.2, skin: 0.3 },
        ...[x0 + 10, x1 - 10].flatMap((x, i) => [
          { d: join(0, ...Array.from({ length: 6 }, (_, k) => rect(x - 6 + k * 2.1, u0 + 10, x - 4.4 + k * 2.1, u0 + 19 + 4 * hash(k, i, 2375), 0.4))), color: hex('#ffd45a'), tall: 1.4, bevel: 0.7, skin: 0.2 },
          { d: pts([x - 7, u0 + 13], [x + 7, u0 + 13], [x + 5, u0], [x - 5, u0]), color: (px) => (Math.sin(px * 1.6) > 0 ? hex('#e8453a') : hex('#ffffff')), tall: 2, bevel: 1.4, skin: 0.3 },
        ]),
      ]);
    },
  });

/** Jugos: pilas de fruta y vasos de todos colores. */
const jugos = () => {
  const vaso = (color) => (x, u) => ({
    w: 9,
    parts: [
      { d: rod(x + 5, u + 9, x + 7.4, u + 16, 0.5), color: hex('#ffffff'), tall: 1, bevel: 0.5, skin: 0 },
      { d: pts([x + 0.6, u + 11], [x + 8.4, u + 11], [x + 7.2, u], [x + 1.8, u]), color: (px, py) => mixColor(rgb(color), [1, 1, 1], H - py > u + 9 ? 0.6 : 0.12), tall: 1.8, bevel: 1.4, skin: 0.1, shine: 0.6 },
    ],
  });
  return local({
    w: 156,
    wall: '#8fcf8a',
    trim: '#ffffff',
    seed: 2380,
    name: 'JUGOS',
    board: { bg: '#f08a2c', fg: '#ffffff', edge: '#fff0a8', cap: 10.4 },
    stripes: ['#f08a2c', '#fff6e0'],
    front: '#3f8f5a',
    back: '#fff0c8',
    outside: palmita(16, 2381, 0.8, '#f08a2c'),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.row(x0 + 3, x1 - 3, u0 + 38, ['#f0483a', '#f79a2a', '#8fc94a', '#b04f9a', '#f7d23a'].map(vaso), 2383, 3),
        c.board(x0, x1, u0 + 38, '#c98d4e'),
        ...c.crate(x0 + 3, u0 + 1, (x1 - x0) / 2 - 5, 'naranja', 2385),
        ...c.crate((x0 + x1) / 2 + 2, u0 + 1, (x1 - x0) / 2 - 5, 'manzana', 2387),
      ]),
  });
};

// ================================================================== murales

/** El mural del salchicha: tan largo que no entra. */
function paredonSalchicha() {
  const W = 224;
  const top = 92;
  const brown = '#b8683a';
  const spot = (d, k, s) => pintado(d, k, s);
  return {
    w: W,
    wall: '#f2c14a',
    top,
    parts: [
      // Hocico, ojo, oreja y collar.
      spot(blob(210, 50, 3.4, 2.8), '#2b2025', 2401),
      spot(join(0, blob(190, 60, 3), rod(195, 43, 204, 44, 0.7)), '#2b2025', 2402),
      spot(blob(191, 61, 1), '#ffffff', 2403),
      spot(join(2, blob(172, 53, 7.6, 14), blob(172, 44, 8.4, 8)), '#7a3f24', 2404),
      spot(rect(160, 36, 167, 62, 2, 0.1), '#e8453a', 2405),
      spot(blob(163, 34, 3.4), '#ffe08a', 2406),
      spot(join(5, blob(184, 56, 15, 13), blob(200, 49, 12, 6.6)), brown, 2407),
      // El cuerpo larguísimo, las patas y la cola.
      spot(join(6, rect(28, 28, 166, 52, 11), blob(160, 45, 12, 12)), brown, 2408),
      spot(join(2, ...[38, 54, 138, 153].map((x) => join(1, rect(x - 4, 16, x + 4, 34, 3), blob(x + 2.6, 17.4, 6, 3)))), '#a0562e', 2409),
      spot(join(1, rod(32, 46, 18, 58, 2.6), rod(18, 58, 14, 72, 1.8)), brown, 2410),
      // Flores y nubes que lo acompañan.
      ...[[60, 72, '#ffffff'], [104, 76, '#e8567a'], [140, 70, '#ffffff'], [84, 64, '#2f8f9f'], [122, 62, '#e8567a']].flatMap(([x, u, k], i) => [spot(blob(x, u, 1.8), '#ffe08a', 2411 + i), spot(join(0.4, ...[0, 1, 2, 3, 4].map((j) => blob(x + 3.6 * Math.cos(j * 1.257), u + 3.6 * Math.sin(j * 1.257), 2.6))), k, 2417 + i)]),
      spot(within((x, y) => 20 + 3 * Math.sin(x / 11) - (H - y), [0, Y(24), W, Y(8)]), '#3f9a6a', 2425),
      tabla(-1, top - 1, W + 1, top + 4, '#2f8f9f', 2427, { cast: 4 }),
      plinth(0, W, 10, '#8d8a84', { seed: 2429 }),
      wall(0, W, top, '#f4c552', { seed: 2431, rough: 0.8 }),
      ...f.hedge(120, 212, top - 6, top + 24, { seed: 2433, bumps: 12 }),
    ],
    lamps: [],
  };
}

/** El mural de las hojas y el colibrí. */
function paredonColibri() {
  const W = 186;
  const top = 96;
  const hoja = (x, u, a, l, w, k, s) => {
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const d = within((px, py) => {
      const [qx, qy] = [px - x, H - py - u];
      const t = (qx * dx + qy * dy) / l;
      return t < 0 || t > 1 ? -1 : (w * Math.sin(Math.PI * t ** 0.8) - Math.abs(-qx * dy + qy * dx)) * 0.8;
    }, [x - l, Y(u + l), x + l, Y(u - l)]);
    return [pintado(both(rod(x, u, x + dx * l * 0.94, u + dy * l * 0.94, 0.7), d), lighter(k, 0.45), s), pintado(d, k, s + 1)];
  };
  const wing = (s) => pts([94, 58], [70, 90 - s], [84, 91 - s], [106, 62]);
  return {
    w: W,
    wall: '#24485a',
    top,
    parts: [
      pintado(blob(126, 66.6, 1.4), '#ffffff', 2441),
      pintado(blob(126, 66, 2.6), '#1f2430', 2442),
      pintado(rod(133, 65, 156, 71, 0.9), '#1f2430', 2443),
      pintado(wing(8), '#f2bf3a', 2444),
      pintado(wing(0), '#3fc0b0', 2445),
      pintado(join(3, blob(118, 57, 7, 6)), '#e8457a', 2446),
      pintado(join(4, blob(124, 65, 9, 8), blob(106, 54, 17, 9)), '#2fa08a', 2447),
      pintado(join(0, pts([94, 52], [66, 34], [74, 32], [98, 46]), pts([92, 50], [58, 44], [62, 38], [96, 46])), '#1f7f8f', 2448),
      // La flor que va a buscar.
      pintado(blob(164, 72, 3.6), '#ffe08a', 2449),
      pintado(join(0.6, ...[0, 1, 2, 3, 4, 5].map((i) => blob(166 + 8 * Math.cos(i * 1.047), 72 + 8 * Math.sin(i * 1.047), 5.4))), '#f0669a', 2450),
      ...hoja(20, 10, 1.9, 50, 10, '#3f9a6a', 2451),
      ...hoja(24, 10, 1.15, 62, 12, '#6fbf5a', 2453),
      ...hoja(30, 8, 0.55, 56, 9, '#2f7f6a', 2455),
      ...hoja(150, 8, 2.4, 54, 10, '#6fbf5a', 2457),
      ...hoja(160, 8, 1.75, 52, 11, '#3f9a6a', 2459),
      ...hoja(166, 8, 1, 40, 9, '#8fcf6a', 2461),
      tabla(-1, top - 1, W + 1, top + 4, '#e8e2d4', 2463, { cast: 4 }),
      plinth(0, W, 9, '#8d8a84', { seed: 2465 }),
      wall(0, W, top, '#2a5468', { seed: 2467, rough: 0.8 }),
      ...f.hedge(8, 80, top - 6, top + 22, { seed: 2469, bumps: 11 }),
    ],
    lamps: [],
  };
}

/** Paredón de hormigón con hiedra: lugar para una cartelera. */
function paredonHormigon() {
  const W = 170;
  const top = 88;
  return {
    w: W,
    wall: '#b4b1aa',
    top,
    panel: 86,
    parts: [
      ...f.ivy([[8, 74, 12, 16], [26, 86, 18, 8], [6, 46, 7, 16]], 2471),
      ...f.graffiti(W - 25, 60, 'GUAU', 10, '#f2bf3a', '#2f3138', { seed: 2473, max: 42, shade: '#e8653f' }),
      { d: rect(-1, top - 1, W + 1, top + 4, 0.8), color: painted('#d3cfc6', 2475), tall: 2.4, bevel: 1.2, skin: 0.5, cast: 4 },
      plinth(0, W, 9, '#8d8a84', { seed: 2477 }),
      hormigon(0, W, -3, top, 2479, '#bab7b0', [42, 30]),
      ...f.hedge(70, W - 4, top - 6, top + 26, { seed: 2481, bumps: 12 }),
    ],
    lamps: [],
  };
}

// ================================================================== esquinas

/** El resto de la placita: mesas afuera y guirnaldas. */
const esquinaPlacita = () =>
  esquina({
    side: 'left',
    wall: '#d9604a',
    trim: '#f4e6cc',
    front: '#2f5f58',
    name: 'LA PLACITA',
    board: { bg: '#2f5f58', fg: '#ffe9b0', edge: '#f2bf3a', cap: 9.4, lit: '#ffe9b0' },
    stripes: ['#f2bf3a', '#fff6e0'],
    back: '#e8b878',
    lit: '#ffc878',
    seed: 2490,
    above: [...foliage(join(4, blob(70, 124, 28, 9), blob(130, 122, 30, 8), blob(178, 125, 18, 9)), 2491, { size: 3.6, flowers: ['#d9368a', '#e8569e'], rate: 0.2 }), ...molding(0, 196, [[115.6, 119, 2]], '#f4e6cc', { seed: 2492 })],
    outside: [...lamparitas(40, 194, 92, 2), ...c.bistro(88, { table: '#ffffff', chair: '#f2bf3a' }), ...c.bistro(146, { table: '#ffffff', chair: '#3f9a94' })],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...[0.2, 0.5, 0.8].flatMap((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 45, u0 + 62, '#2f5f58')),
        ...f.hangingPots([lerp(x0, x1, 0.35), lerp(x0, x1, 0.65)], u0 + 50, 2493),
        ...c.row(x0 + 6, x1 - 6, u0 + 25, [c.bottle('#3d6b38'), c.bottle('#e8a03a', '#ffffff'), c.jar(['#e8453a', '#f2bf3a'], '#ffffff'), c.bottle('#c9402f')], 2495),
        c.board(x0 + 2, x1 - 2, u0 + 25, '#8a5a34'),
      ]),
  });

/** La florería de la esquina. */
const esquinaFlores = () =>
  esquina({
    side: 'right',
    wall: '#f4e3d0',
    trim: '#e8a0b4',
    front: '#4f8f6a',
    name: 'FLORES',
    board: { bg: '#ffffff', fg: '#d9366a', edge: '#4f8f6a', cap: 10.4 },
    stripes: ['#e8709a', '#ffffff'],
    back: '#dcecd0',
    seed: 2500,
    above: f.balcony(20, 140, 121, { color: '#ffffff', seed: 2501, plants: { dx: 10, flowers: ['#e8433a', '#f0799a'] } }),
    outside: [[20, ['#e8433a', '#c42a3a']], [36, ['#f4c93a', '#ffffff']], [52, ['#f0799a', '#ffd9e2']], [104, ['#b06ad0', '#e0b0f0']], [120, ['#f08a2c', '#f4c93a']], [136, ['#ffffff', '#f7a8c4']]].flatMap(([x, k], i) => c.bucket(x, 2503 + i, k, { size: i % 2 ? 1.15 : 1 })),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...f.hangingPots([lerp(x0, x1, 0.16), lerp(x0, x1, 0.5), lerp(x0, x1, 0.84)], u0 + 50, 2511),
        ...[0.12, 0.31, 0.5, 0.69, 0.88].flatMap((k, i) => {
          const x = lerp(x0, x1, k);
          return [
            ...bush(x, u0 + 30, 8.4, 7.4, 2513 + i, { leaves: 16, size: 2.6, flowers: [['#e8433a', '#ffffff'], ['#f4c93a'], ['#f0669a', '#ffffff'], ['#b06ad0'], ['#f08a2c', '#f4c93a']][i], blooms: 11 }),
            { d: pts([x - 4.6, u0 + 25], [x + 4.6, u0 + 25], [x + 3, u0 + 14], [x - 3, u0 + 14]), color: hex(['#3f8fa4', '#ffffff', '#4f8f6a', '#f2bf3a', '#ffffff'][i]), tall: 2, bevel: 1.8, skin: 0.3, shine: 0.4 },
          ];
        }),
        c.board(x0, x1, u0 + 14, '#c98d4e'),
      ]),
  });

export const PALERMO = {
  'casa-reciclada': casaReciclada,
  'edificio-vidrio': edificioVidrio,
  'jardin-vertical': jardinVertical,
  'casa-chicle': casaChicle,
  'casa-bici': casaBici,
  loft,
  palacete,
  'edificio-selva': edificioSelva,
  'casa-santa-rita': casaSantaRita,
  cafecito,
  vivero,
  boutique,
  zapatillas,
  perruneria,
  bicicleteria,
  hamburguesas,
  jugos,
  'paredon-salchicha': paredonSalchicha,
  'paredon-colibri': paredonColibri,
  'paredon-hormigon': paredonHormigon,
  'esquina-placita': esquinaPlacita,
  'esquina-flores': esquinaFlores,
};
