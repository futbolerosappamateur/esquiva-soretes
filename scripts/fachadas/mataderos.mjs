// Las casas de Mataderos: la recova del viejo mercado, la feria criolla de los domingos, el
// escenario de la chacarera, el corral con sus caballos, el museo criollo y el club; la
// talabartería, la parrilla y los negocios de campo adentro de la ciudad; la pulpería y la peña.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni escudos, ni
// monumentos, ni obras de verdad.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { lamparas } from './nicolas.mjs';
import { listones } from './palermo.mjs';
import { arch, blob, blocks, brickWall, bush, chip, darker, door, flowerBox, H, houseNumber, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const [ORO, CREMA, CUERO] = ['#e0ad45', '#f7ecd2', '#b8683a'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));
const metal = (d, more = {}) => ({ d, color: hex('#d5dbe4'), tall: 3, bevel: 1, skin: 0.1, shine: 0.8, cast: 1.8, ...more });

// ================================================================== lo que se repite

/** Banderines de colores en una soga que cuelga. */
const banderines = (x0, x1, u, seed, colores = ['#7fc4ea', '#ffffff', '#f2c23a']) => {
  const at = (t) => u - 5 * Math.sin(Math.PI * t);
  const n = Math.round((x1 - x0) / 11);
  return [
    ...Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n;
      const [x, v] = [lerp(x0, x1, t), at(t)];
      return { d: pts([x - 3.8, v], [x + 3.8, v], [x, v - 9]), color: hex(colores[(i + seed) % colores.length]), tall: 4.6, bevel: 0.8, skin: 0.3, cast: 2 };
    }),
    { d: join(0, ...Array.from({ length: 10 }, (_, i) => rod(lerp(x0, x1, i / 10), at(i / 10), lerp(x0, x1, (i + 1) / 10), at((i + 1) / 10), 0.5))), color: hex('#5a4638'), tall: 4, bevel: 0.4, skin: 0 },
  ];
};

/** Un caballo que se asoma, de tres cuartos: cabeza, cogote y crin. `dir`: para dónde mira. */
const caballo = (x, u, s, color, crin, dir, { lucero = true } = {}) => {
  const X = (d) => x + d * s * dir;
  const U = (d) => u + d * s;
  return [
    { d: blob(X(15.4), U(39.4), 1.4 * s, 1.6 * s), color: hex('#241c22'), tall: 7, bevel: 1, skin: 0, shine: 0.9, cast: 0.6 },
    { d: blob(X(26), U(28.4), 0.9 * s, 1.2 * s), color: darker(color, 0.6), tall: 6.6, bevel: 0.5, skin: 0 },
    // La cabezada.
    { d: join(0, rod(X(18.6), U(41), X(17), U(28.4), 0.8 * s), rod(X(8), U(37), X(18), U(33), 0.7 * s)), color: hex('#c22f2f'), tall: 6.4, bevel: 0.7, skin: 0.1, shine: 0.3 },
    ...(lucero ? [{ d: join(0, blob(X(20.6), U(39.4), 1.7 * s, 2.4 * s), rod(X(21.6), U(38), X(26), U(32), 0.9 * s)), color: hex('#fff6e6'), tall: 6.2, bevel: 0.8, skin: 0.2 }] : []),
    { d: join(1.4 * s, blob(X(26), U(28), 4.6 * s, 4.2 * s)), color: darker(color, 0.28), tall: 6, bevel: 2.6 * s, skin: 0.4 },
    // Las orejas, el flequillo y la crin.
    { d: join(0, pts([X(8), U(44)], [X(12), U(45)], [X(9.6), U(52.4)]), pts([X(13), U(45)], [X(16.6), U(43.6)], [X(15.6), U(51.6)])), color: rgb(color), tall: 5.4, bevel: 1.2, skin: 0.4, cast: 1.6 },
    { d: join(0.6 * s, blob(X(14), U(45), 3.4 * s, 2.8 * s), ...[[6, 43], [2.4, 38], [-0.6, 32], [-3, 25.6], [-5, 19], [-6.6, 12]].map(([a, b]) => blob(X(a), U(b), 3.7 * s, 4.6 * s))), color: rgb(crin), tall: 5.6, bevel: 2.4 * s, skin: 1.2, cast: 2 },
    { d: join(3 * s, blob(X(13), U(38.4), 7.4 * s, 7 * s), rod(X(15), U(37), X(25), U(29), 4.7 * s)), color: rgb(color), tall: 5, bevel: 3.6 * s, skin: 0.5, cast: 3 },
    {
      d: join(3 * s, rod(X(9.4), U(35), X(1), U(10), 7.4 * s), blob(X(-1), U(3), 12 * s, 11 * s), blob(X(-17), U(1.6), 17 * s, 9.4 * s), blob(X(-30), U(3), 10 * s, 10.4 * s), ...[4, -3, -28, -34].map((k) => rod(X(k), U(-4), X(k + (k % 2)), -1, 2.9 * s))),
      color: (px, py) => mixColor(rgb(color), darker(color, 0.24), clamp((U(16) - (H - py)) / (30 * s))), tall: 3.6, bevel: 4 * s, skin: 0.6, cast: 4,
    },
    { d: join(2 * s, rod(X(-38), U(8), X(-43), U(-2), 2.6 * s), rod(X(-43), U(-2), X(-41), U(-16), 2.2 * s)), color: rgb(crin), tall: 3, bevel: 2 * s, skin: 1, cast: 2 },
  ];
};

/** Rueda de carro, con sus rayos. */
const rueda = (x, u, r, color, seed) => [
  { d: join(0, blob(x, u, r * 0.2), ...Array.from({ length: 10 }, (_, i) => rod(x, u, x + r * 0.9 * Math.cos((i * Math.PI) / 5), u + r * 0.9 * Math.sin((i * Math.PI) / 5), r * 0.055))), color: painted(color, seed, { damp: 0 }), tall: 3.6, bevel: 1, skin: 0.5, cast: 3 },
  { d: ring(blob(x, u, r), blob(x, u, r * 0.83)), color: painted(darker(color, 0.14), seed + 1, { damp: 0 }), tall: 4, bevel: 1.4, skin: 0.6, cast: 3 },
];

/** El bombo legüero: caja de madera, parche y las cuerdas en zigzag. */
const bombo = (x, u, s) => [
  { d: join(0, ...Array.from({ length: 8 }, (_, i) => rod(x + (-9 + i * 2.25) * s, u + (i % 2 ? 3 : 18) * s, x + (-9 + (i + 1) * 2.25) * s, u + (i % 2 ? 18 : 3) * s, 0.5 * s))), color: hex('#fff1d0'), tall: 5, bevel: 0.4, skin: 0.1 },
  { d: join(0, rect(x - 10.4 * s, u, x + 10.4 * s, u + 3.4 * s, 1), rect(x - 10.4 * s, u + 17.6 * s, x + 10.4 * s, u + 21 * s, 1)), color: hex('#d98a3a'), tall: 4.4, bevel: 1.2, skin: 0.4, cast: 2 },
  { d: blob(x, u + 21 * s, 9.8 * s, 2.4 * s), color: hex('#f4e4c4'), tall: 3.6, bevel: 1, skin: 0.6 },
  { d: rect(x - 9.4 * s, u, x + 9.4 * s, u + 21 * s, 1), color: wood('#9a4a2c', x | 0), h: (px) => 2.4 + 1.8 * Math.sqrt(Math.max(0, 1 - ((px - x) / (9.6 * s)) ** 2)), skin: 0.4, cast: 3 },
];
/** Guitarra criolla parada. */
const guitarra = (x, u, s, color) => [
  { d: blob(x, u + 11 * s, 2.4 * s), color: hex('#2a1a18'), tall: 4.6, bevel: 0.4, skin: 0, flat: true },
  { d: join(0, rod(x, u + 16 * s, x, u + 37 * s, 1.2 * s), rect(x - 2 * s, u + 36 * s, x + 2 * s, u + 41 * s, 0.6)), color: hex('#4a2a20'), tall: 4, bevel: 1, skin: 0.1, shine: 0.3 },
  { d: join(1.4 * s, blob(x, u + 6.4 * s, 8.4 * s, 6.6 * s), blob(x, u + 16 * s, 6 * s, 5.4 * s)), color: (px, py) => mixColor(lighter(color, 0.2), darker(color, 0.25), clamp(Math.hypot(px - x, H - py - u - 10 * s) / (14 * s))), tall: 3.4, bevel: 1.8, skin: 0.3, shine: 0.6, cast: 2 },
];

/** Un poncho colgado, abierto: franjas con guardas y flecos. */
const poncho = (x, u, w, h, [fondo, a, b], seed = 1) => [
  { d: join(0, rod(x - w / 2 - 1.6, u + h, x + w / 2 + 1.6, u + h, 0.8)), color: hex('#7a4a2c'), tall: 4, bevel: 0.7, skin: 0.2 },
  { d: pts([x - 2, u + h], [x + 2, u + h], [x, u + h - 5]), color: darker(fondo, 0.5), tall: 3.6, bevel: 0.5, skin: 0.1, flat: true },
  {
    d: rect(x - w / 2, u + 2.4, x + w / 2, u + h, 0.6),
    color: (px, py) => {
      const lado = Math.abs(px - x) / (w / 2);
      const k = H - py - u;
      const guarda = Math.abs(lado - 0.62) < 0.2;
      if (guarda) return Math.abs(((k + seed) % 6) - 3) > 3 - 3 * (1 - Math.abs(lado - 0.62) / 0.2) ? rgb(a) : rgb(b);
      return Math.abs(lado - 0.35) < 0.035 || Math.abs(lado - 0.9) < 0.035 ? rgb(b) : rgb(fondo);
    },
    h: (px) => 2.6 + 0.5 * Math.sin(px * 0.9 + seed), skin: 0.7, cast: 2,
  },
  { d: join(0, ...Array.from({ length: Math.floor(w / 2) }, (_, i) => rod(x - w / 2 + 1 + i * 2, u + 3, x - w / 2 + 1 + i * 2, u - 0.4, 0.5))), color: rgb(a), tall: 2.6, bevel: 0.4, skin: 0.2 },
];

const mate = (color, virola = '#e4e7ee') => (x, u) => ({
  w: 12,
  parts: [
    { d: rod(x + 6, u + 7, x + 9.4, u + 15, 0.65), color: hex('#d9dce4'), tall: 5, bevel: 0.5, skin: 0, shine: 0.9 },
    { d: rect(x + 1.6, u + 7.4, x + 8.8, u + 9.4, 0.6), color: rgb(virola), tall: 5, bevel: 0.6, skin: 0, shine: 0.9 },
    { d: blob(x + 5.2, u + 4.6, 5, 5), color: rgb(color), tall: 4.4, bevel: 3, skin: 0.4, shine: 0.4 },
  ],
});
const bota = (color) => (x, u) => ({
  w: 17,
  parts: [
    { d: join(0, rect(x + 1.6, u + 18.4, x + 9.4, u + 20.6, 0.5), rod(x + 2.4, u + 12, x + 8.6, u + 12, 0.5)), color: lighter(color, 0.35), tall: 4, bevel: 0.6, skin: 0.1 },
    { d: join(2, rect(x + 2, u + 1.4, x + 9, u + 20, 1.2), blob(x + 10, u + 3.6, 5, 3)), color: rgb(color), tall: 3, bevel: 2, skin: 0.3, shine: 0.5, cast: 2 },
    { d: join(0, rect(x + 1.6, u - 0.4, x + 15, u + 1.6, 0.4), rect(x + 1.6, u - 0.4, x + 5, u + 2.6, 0.3)), color: darker(color, 0.55), tall: 3, bevel: 0.6, skin: 0.1 },
  ],
});
const alpargata = (color, seed = 1) => (x, u) => ({
  w: 18,
  parts: [
    { d: blob(x + 5.4, u + 6, 3.6, 1.6), color: darker(color, 0.5), tall: 4, bevel: 0.6, skin: 0, flat: true },
    { d: both(join(1.4, blob(x + 11, u + 3.4, 5.6, 3.4), blob(x + 5, u + 4, 4.6, 3.6)), rect(x, u + 1.6, x + 18, u + 10, 0.3)), color: (px) => (seed === 2 && Math.floor(px / 1.8) % 2 ? lighter(color, 0.75) : rgb(color)), tall: 3.4, bevel: 2, skin: 0.6 },
    { d: rect(x + 0.4, u - 0.2, x + 16.4, u + 2.2, 0.9), color: (px) => (Math.floor(px * 1.1) % 2 ? hex('#e8cf9a') : hex('#d2b274')), tall: 3.6, bevel: 0.9, skin: 0.4, cast: 1.8 },
  ],
});
const empanada = (x, u) => ({
  w: 15,
  parts: [
    { d: join(0, ...Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.06 + 0.88 * (i / 6)); return blob(x + 7 - 6.4 * Math.cos(a), u + 0.8 + 6.8 * Math.sin(a), 1.5); })), color: hex('#d98f3c'), tall: 3.4, bevel: 1.1, skin: 0.4 },
    { d: both(blob(x + 7, u + 0.4, 6.8, 7.2), rect(x, u, x + 14, u + 9, 0.4)), color: (px, py) => mixColor(hex('#f2bd62'), hex('#c9742e'), smooth(0.1, 0.5, fbm(px, py, 2.4, 2, 77))), tall: 3, bevel: 2.4, skin: 0.4, shine: 0.3, cast: 1.8 },
  ],
});
const pastelito = (dulce) => (x, u) => ({
  w: 14,
  parts: [
    { d: blob(x + 6, u + 5.4, 2.1), color: rgb(dulce), tall: 4.6, bevel: 1.2, skin: 0, shine: 0.8 },
    { d: join(0, ...[0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return pts([x + 6, u + 5.4], [x + 6 + 7 * Math.cos(a - 0.6), u + 5.4 + 6 * Math.sin(a - 0.6)], [x + 6 + 7 * Math.cos(a + 0.6), u + 5.4 + 6 * Math.sin(a + 0.6)]); }), blob(x + 6, u + 5.4, 3.8)), color: (px, py) => mixColor(hex('#ffd98a'), hex('#d9933f'), 0.5 + 0.5 * Math.sin(Math.hypot(px - x - 6, H - py - u - 5.4) * 2.4)), tall: 3.2, bevel: 1.6, skin: 0.4, shine: 0.3, cast: 1.6 },
  ],
});
/** Un cuchillo criollo de vitrina, acostado en su soporte. */
const cuchillo = (x, u, s, mango) => [
  { d: rect(x, u, x + 10 * s, u + 3 * s, 1.2), color: rgb(mango), tall: 4, bevel: 1.2, skin: 0.2, shine: 0.5 },
  metal(rect(x + 9.4 * s, u - 0.6 * s, x + 11.4 * s, u + 3.6 * s, 0.4), { color: hex(ORO), tall: 4.4 }),
  metal(pts([x + 11 * s, u], [x + 28 * s, u + 1], [x + 31 * s, u + 3 * s], [x + 11 * s, u + 3 * s])),
];

/** Un puesto de la feria: techito a rayas, mesa con mantel y lo que vende. */
const puesto = (x0, x1, [a, b], mantel, cosas, seed) => [
  f.awning(x0, x1, 62, 78, [a, b], { stripe: 8, seed }),
  cosas,
  { d: rect(x0 + 1, 1, x1 - 1, 27, 1), color: (x, y) => ((H - y) > 6 && (H - y) < 12 && Math.abs(((x - x0) % 10) - 5) < 4 - Math.abs(H - y - 9) ? lighter(mantel, 0.7) : mixColor(rgb(mantel), darker(mantel, 0.22), 0.5 + 0.5 * Math.sin(x * 0.7 + seed))), h: (x) => 3.4 + 0.5 * Math.sin(x * 0.7 + seed), skin: 0.4, cast: 4 },
  { d: rect(x0 - 1, 25.4, x1 + 1, 28.6, 0.8), color: painted(lighter(mantel, 0.25), seed + 1, { damp: 0 }), tall: 4.4, bevel: 1, skin: 0.4, cast: 2 },
  { d: join(0, rod(x0 + 1.4, 0, x0 + 1.4, 74, 1.2), rod(x1 - 1.4, 0, x1 - 1.4, 74, 1.2)), color: hex('#a8754a'), tall: 2.4, bevel: 1, skin: 0.3, cast: 2 },
  { d: rect(x0 + 1, 27, x1 - 1, 70, 0.6), color: (x, y) => mixColor(lighter(mantel, 0.66), lighter(mantel, 0.42), clamp((H - y - 30) / 40)), tall: 0.6, bevel: 0.6, skin: 0.5, lit: hex('#ffd592') },
];

/** Las lomas de fondo (el cielo es el del juego). */
const campo = (W, pasto, seed) => [
  { d: within((x, y) => 34 + 7 * Math.sin(x / 41 + seed) - (H - y), [0, Y(42), W, Y(-3)]), color: painted(pasto, seed + 1, { damp: 0 }), tall: 1, bevel: 1.4, skin: 0.8, cast: 1.4 },
  { d: within((x, y) => 45 + 6 * Math.sin(x / 57 + seed * 2) - (H - y), [0, Y(52), W, Y(-3)]), color: painted(lighter(pasto, 0.26), seed + 2, { damp: 0 }), tall: 0.6, bevel: 1, skin: 0.6 },
];

// ================================================================== casas

// En cuatro de estas queda pared libre a propósito: ahí van las carteleras.
/** La recova del viejo mercado: arcos rosados, la torrecita y su reloj. */
function recova() {
  const W = 258;
  const x = 129;
  const arcos = [30, 129, 228];
  return casa(W, '#e8a08c', FULL, [
    // El reloj de la torre.
    { d: join(0, rod(x, 118, x, 124.6, 0.9), rod(x, 118, x + 4.4, 116, 0.9)), color: hex('#3a2a2c'), tall: 6, bevel: 0.6, skin: 0 },
    { d: blob(x, 118, 9.4), color: (px, y) => { const a = Math.atan2(H - y - 118, px - x); const r = Math.hypot(H - y - 118, px - x); return r > 6.6 && r < 8.6 && Math.abs(((a / Math.PI) * 6 + 12.5) % 1 - 0.5) < 0.14 ? hex('#3a2a2c') : hex('#fffaf0'); }, tall: 4.6, bevel: 0.8, skin: 0.1, shine: 0.3, lit: hex('#fff0bc') },
    { d: blob(x, 118, 12), color: painted(CREMA, 6001, { damp: 0 }), tall: 4, bevel: 1.8, skin: 0.4, cast: 3 },
    f.sign(86, 172, 88, 101, 'MERCADO VIEJO', { bg: '#8a3a34', fg: '#ffe9c0', edge: ORO, cap: 7.2, seed: 6003, out: 3, lit: '#ffe9c0' }),
    // La galería: tres arcos y, atrás, las puertas verdes.
    arcos.map((k, i) => [
      { d: ring(arch(k - 26, 0, k + 26, 54, 24), arch(k - 21, -4, k + 21, 54, 19)), color: painted(CREMA, 6005 + i, { damp: 0.2 }), tall: 4.4, bevel: 2, skin: 0.5, cast: 7 },
      c.hangingLamp(k, 63, 73, '#2f6a52').map((p) => ({ ...p, tall: (p.tall ?? 0) + 1 })),
      i === 1
        ? door(k, 30, 46, '#2f7a5a', { leaves: 2, transom: 8, trim: null, seed: 6011 })
        : [windowAt(k, 24, 24, 34, { trim: null, frame: '#2f7a5a', bars: { step: 5, color: '#2e2b33' }, seed: 6013 + i, sill: false })],
      { d: arch(k - 21, -3, k + 21, 54, 19), color: painted('#c9745f', 6017 + i, { damp: 0.4 }), h: () => -1.6, skin: 0.4, flat: true },
    ]),
    molding(0, W, [[80, 84, 3.4]], CREMA, { seed: 6021, cast: 4 }),
    f.balustrade(0, 98, 104, CREMA, { seed: 6023, h: 14 }), f.balustrade(160, W, 104, CREMA, { seed: 6025, h: 14 }),
    { d: rect(100, 84, 158, FULL, 0.8), color: painted('#eeae9a', 6027, { damp: 0 }), tall: 2.4, bevel: 1.4, skin: 0.5, cast: 5 },
    plinth(0, W, 12, '#b0806e', { seed: 6029 }),
    wall(0, W, 106, '#e8a08c', { seed: 6031 }),
    wall(0, W, FULL, '#e39a86', { seed: 6032 }),
  ]);
}

/** La feria criolla: ponchos, mates y pastelitos, con los banderines celestes y blancos. */
function feriaCriolla() {
  const W = 256;
  return casa(W, '#a8cfe4', 104, [
    banderines(4, 86.5, 98, 0), banderines(86.5, 169.5, 98, 1), banderines(169.5, W - 4, 98, 2),
    { d: join(0, ...[4, 86.5, 169.5, W - 4].flatMap((x) => [rod(x, 0, x, 98, 1.5), blob(x, 99.6, 2.4)])), color: wood('#a8754a', 6099), tall: 2, bevel: 1.2, skin: 0.4, cast: 2 },
    puesto(8, 82, ['#c9402f', '#fff3dc'], '#7a2f3a', [poncho(26, 30, 26, 30, ['#a83234', '#f2c23a', '#2b2430'], 1), poncho(60, 30, 26, 30, ['#4a6f9a', '#ffffff', '#c9402f'], 3)], 6101),
    puesto(91, 165, ['#2f7a5a', '#fff3dc'], '#d98a3a', [
      c.row(95, 162, 28.6, [mate('#c9563a'), mate('#5a3426'), mate('#2f8a7a'), mate('#e0ad45')], 6103, 2),
      { d: join(0, rod(94, 56, 162, 56, 0.6)), color: hex('#7a4a2c'), tall: 3, bevel: 0.5, skin: 0.1 },
      [104, 120, 136, 152].map((x, i) => [metal(join(0, ring(blob(x, 50, 4), blob(x, 50, 2.6)), rod(x, 54, x, 56, 0.4)), { color: hex(i % 2 ? ORO : '#d5dbe4') })]),
    ], 6105),
    puesto(174, 248, ['#5fa8d8', '#ffffff'], '#3f6fa0', [
      c.row(178, 245, 28.6, [pastelito('#b5304a'), empanada, pastelito('#7a4a1e'), empanada], 6107, 2),
      c.board(178, 244, 45, '#a8754a'),
      c.row(178, 245, 45, [c.loaf(12, 5.4), empanada, c.loaf(10, 6)], 6109, 2),
    ], 6111),
    campo(W, '#7fb85a', 2),
  ]);
}

/** El escenario de la plaza: tablones, bombos, guitarras y las lamparitas prendidas. */
function escenario() {
  const W = 248;
  const x = 124;
  return casa(W, '#3f5a8a', 126, [
    lamparas(16, W - 16, 98, 17, 1.8),
    f.sign(44, 204, 104, 119, 'VIVA LA CHACARERA', { bg: '#c9402f', fg: '#fff1cf', edge: ORO, cap: 8, seed: 6121, out: 4, lit: '#fff1cf' }),
    // El techo de dos aguas.
    { d: pts([2, 97], [W - 2, 97], [W - 18, 106], [18, 106]), color: wood('#8a5230', 6123, { across: true }), tall: 4.6, bevel: 1.4, skin: 0.5, cast: 9 },
    { d: join(0, rect(8, 26, 15, 98, 1), rect(W - 15, 26, W - 8, 98, 1)), color: wood('#a8693a', 6125), tall: 4.4, bevel: 1.4, skin: 0.5, cast: 4 },
    // Los músicos se fueron a comer un choripán: quedaron los instrumentos.
    adentro(bombo(52, 28, 1.25), guitarra(92, 28, 1.05, '#d98a3a'), c.chair(124, 28, 1.05, '#c9402f'), guitarra(156, 28, 1.05, '#8a3a24'), bombo(196, 28, 1.25)),
    [74, 174].map((k) => ({ d: join(0, rod(k, 28, k, 66, 0.8), blob(k, 68, 2.6), rod(k - 6, 28, k, 33, 0.7), rod(k + 6, 28, k, 33, 0.7)), color: hex('#3a3642'), tall: 5, bevel: 0.7, skin: 0.1, shine: 0.4, cast: 2 })),
    // El telón, con el sol.
    { d: join(0, blob(x, 74, 9), ...Array.from({ length: 16 }, (_, i) => rod(x, 74, x + 15 * Math.cos((i * Math.PI) / 8), 74 + 15 * Math.sin((i * Math.PI) / 8), i % 2 ? 1 : 1.6))), color: hex('#ffd45a'), lit: true, tall: 2, bevel: 1, skin: 0.3 },
    { d: rect(14, 26, W - 14, 98, 0.4), color: (px, y) => mixColor(hex((H - y) > 78 || (H - y) < 46 ? '#6fb4e0' : '#ffffff'), hex('#3f6f9a'), 0.22 * (0.5 + 0.5 * Math.sin(px * 0.5))), h: (px) => 0.5 + 0.7 * Math.sin(px * 0.5), skin: 0.4, lit: true },
    // La tarima.
    listones(4, 0, W - 4, 25, '#9a5a34', 6127, { step: 12 }),
    tabla(0, 23, W, 29, '#c98d4e', 6129, { tall: 5, cast: 5 }),
    wall(0, W, 126, '#3f5a8a', { seed: 6131 }),
  ]);
}

/** El corral: tres caballos que se asoman sobre los palos, y el campo atrás. */
function corral() {
  const W = 250;
  const palo = (u, seed) => ({ d: rod(-2, u, W + 2, u + 0.8, 3.1), color: wood('#a06a40', seed, { across: true }), tall: 8, bevel: 2.4, skin: 0.8, cast: 5 });
  return casa(W, '#a8cfe4', 106, [
    [22, 98, 160, 232].map((x, i) => ({ d: join(0, rod(x, -2, x, 48, 4.2), blob(x, 48, 4.4, 2)), color: wood('#8a5632', 6141 + i), tall: 9, bevel: 3, skin: 0.9, cast: 5 })),
    // El lazo y el cartel.
    { d: join(0, ring(blob(232, 34, 8.4, 11), blob(232, 34, 6.6, 9.2)), ring(blob(234, 33, 8, 11.4), blob(234, 33, 6.4, 9.8))), color: hex('#d9a868'), tall: 11, bevel: 0.9, skin: 0.5, cast: 2 },
    palo(38, 6147), palo(23, 6149), palo(9, 6151),
    caballo(56, 34, 1.06, '#b8622f', '#3a241e', 1), caballo(118, 32, 1.12, '#e6d3b0', '#fff6e2', -1, { lucero: false }), caballo(214, 34, 1.02, '#5a3a30', '#241a1c', 1),
    // El ombú, a lo lejos.
    f.ivy([[20, 84, 24, 15], [4, 76, 14, 10]], 6153, { size: 4.4 }),
    { d: rod(16, 40, 18, 76, 4), color: painted('#8a7464', 6155), tall: 1.4, bevel: 2, skin: 0.8 },
    campo(W, '#8abf5c', 4),
  ]);
}

/** El museo criollo: cal, tejas, rejas y la rueda del carro. */
function museo() {
  const W = 252;
  return casa(W, '#f6f0e2', 124, [
    f.roofTiles(-3, W + 3, 98, 124, { seed: 6161, slope: 9 }),
    f.slab(0, W, 94, '#8a5230', { seed: 6163 }),
    f.sign(92, 184, 74, 87, 'MUSEO CRIOLLO', { bg: '#7a4a2c', fg: '#fff1cf', cap: 7.4, seed: 6165, out: 2 }),
    door(138, 32, 50, '#2f6f8a', { leaves: 2, rise: 8, trim: '#e6d6b4', seed: 6167 }),
    wallLamp(111, 58, -1), wallLamp(165, 58, 1),
    windowAt(30, 26, 28, 42, { trim: '#e6d6b4', frame: '#2f6f8a', bars: { step: 5, color: '#2e2b33' }, seed: 6169 }),
    rueda(214, 21, 20, '#b5442f', 6171),
    pot(180, 6173, { kind: 'lengua', size: 1 }),
    plinth(0, W, 11, '#b8674a', { seed: 6175 }),
    chip(78, 84, 7, 4.4, 6177),
    wall(0, W, 100, '#faf5ea', { seed: 6179, rough: 1.4 }),
  ], { lamps: [{ x: 102, up: 55, r: 40, k: 1 }, { x: 174, up: 55, r: 40, k: 1 }] });
}

/** El club: verde y crema, con la cancha pintada en el frente y el buffet. */
function club() {
  const W = 246;
  return casa(W, '#7fb08a', FULL, [
    f.sign(60, 186, 90, 106, 'CLUB LA TRANQUERA', { bg: '#fff3dc', fg: '#2f5f4a', edge: '#2f5f4a', cap: 7.8, seed: 6191, out: 3 }),
    f.flag(214, 98, ['#fff3dc', '#e8903a', '#fff3dc'], { seed: 6193 }),
    // El juego de sapo y la copa, en la ventana del buffet.
    f.display(150, 226, 24, 70, adentro(
      [168, 188, 208].map((x, i) => [metal(join(0.6, both(blob(x, 48, 6, 9), rect(x - 7, 36, x + 7, 48, 0.4)), rect(x - 1.2, 30, x + 1.2, 40, 0.4), rect(x - 4.6, 28, x + 4.6, 31, 0.5), ring(blob(x, 44, 8.6, 3.6), blob(x, 44, 7, 2.2))), { color: hex(i === 1 ? ORO : '#d5dbe4'), tall: 4 })]),
      c.board(152, 224, 28, '#8a5230'),
    ), { frame: '#2f5f4a', back: '#f4dcb0', panes: 3, seed: 6195 }),
    f.awning(146, 230, 70, 84, ['#2f7a5a', '#fff3dc'], { seed: 6197 }),
    door(112, 38, 58, '#2f5f4a', { leaves: 2, transom: 10, trim: '#fff3dc', seed: 6199 }),
    f.airCon(212, 116),
    molding(0, W, [[118, 122, 2.6]], '#fff3dc', { seed: 6201, cast: 3 }),
    { d: rect(0, -3, W, 22, 0.4), color: painted('#2f6a50', 6203, { damp: 0.3 }), tall: 1.2, bevel: 1, skin: 0.6, cast: 1.4, soft: true },
    wall(0, W, FULL, '#8abb94', { seed: 6205 }),
  ]);
}

/** Casa de barrio con zaguán, parra y malvones. */
function casaParra() {
  const W = 238;
  return casa(W, '#f0c46a', 122, [
    f.ivy([[164, 92, 30, 9], [206, 90, 34, 11], [226, 70, 8, 20]], 6211, { size: 4.6, flowers: ['#7a3f8a', '#8f55a0'], rate: 0.16 }),
    { d: join(0, rod(134, 84, W, 84, 1.8), ...[140, 160, 180, 200, 220].map((x) => rod(x, 78, x + 3, 90, 1.2))), color: wood('#8a5632', 6213, { across: true }), tall: 5, bevel: 1.2, skin: 0.5, cast: 6 },
    // El banco y el mate de la tarde.
    { d: join(0, rect(182, 13, 226, 16.4, 0.8), rod(186, 0, 187, 14, 1.4), rod(222, 0, 221, 14, 1.4)), color: wood('#b5442f', 6215, { across: true }), tall: 5, bevel: 1, skin: 0.4, cast: 3 },
    mate('#5a3426')(206, 16.4).parts, 
    { d: join(0.6, rect(192, 16.4, 200, 25, 1), rod(199, 21, 204, 25.6, 1)), color: hex('#5f9ac0'), tall: 6, bevel: 1.6, skin: 0.1, shine: 0.6 },
    windowAt(164, 26, 28, 44, { trim: '#fff6e2', frame: '#2f7a5a', shutter: '#2f7a5a', lace: true, seed: 6217 }),
    flowerBox(164, 24, 32, 6219),
    door(104, 28, 60, '#8a3a2c', { leaves: 2, transom: 9, trim: '#fff6e2', seed: 6221 }),
    houseNumber(74, 58, '2874'),
    f.cornice(0, W, 104, '#fff6e2', { seed: 6223 }),
    f.balustrade(0, W, 110, '#fff6e2', { seed: 6225, h: 12, posts: 3 }),
    plinth(0, W, 14, '#b98a52', { seed: 6227 }),
    wall(0, W, 110, '#f4ca72', { seed: 6229 }),
  ]);
}

/** El galpón de lanas y cueros: ladrillo, dientes de sierra y portón con cruz. */
function galpon() {
  const W = 244;
  const diente = (x0, x1, seed) => ({ d: pts([x0, 98], [x1, 98], [x1, 124], [x0, 106]), color: painted('#c96f4c', seed), tall: 2.4, bevel: 1.4, skin: 0.6, cast: 4 });
  return casa(W, '#b5593c', 122, [
    f.sign(56, 188, 80, 94, 'LANAS Y CUEROS', { bg: '#f4e4bf', fg: '#7a2f24', cap: 8.6, seed: 6231, out: 1.6 }),
    // El portón corredizo, con su cruz.
    { d: join(0, rod(99, 6, 121, 66, 1.8), rod(121, 6, 99, 66, 1.8), rod(127, 6, 149, 66, 1.8), rod(149, 6, 127, 66, 1.8), rect(96, 2, 100, 70, 0.4), rect(120, 2, 128, 70, 0.4), rect(148, 2, 152, 70, 0.4), rect(96, 66, 152, 71, 0.4), rect(96, 1, 152, 6, 0.4)), color: wood('#f0dcb0', 6233), tall: 4, bevel: 1, skin: 0.4, cast: 2 },
    listones(96, 0, 152, 71, '#2f7a7a', 6235, { step: 5 }),
    { d: rect(88, 71, 160, 74.6, 0.6), color: hex('#4a4650'), tall: 5, bevel: 1, skin: 0.2, shine: 0.4, cast: 4 },
    // Los fardos de lana.
    [[172, 0], [198, 0], [185, 17]].map(([x, u], i) => [
      { d: join(0, rect(x + 6, u, x + 8, u + 17, 0.3), rect(x + 16, u, x + 18, u + 17, 0.3)), color: hex('#8a5632'), tall: 6.4, bevel: 0.5, skin: 0.1 },
      { d: rect(x, u, x + 24, u + 17, 3), color: painted('#fbf3e0', 6237 + i, { damp: 0 }), tall: 5, bevel: 3, skin: 1.8, cast: 4 },
    ]),
    [0, 1, 2, 3].map((i) => diente(i * 61, (i + 1) * 61, 6241 + i)),
    molding(0, W, [[96, 99.6, 2.6]], '#f4e4bf', { seed: 6245, cast: 3 }),
    { d: rect(0, -3, W, 10, 0.4), ...blocks({ seed: 6247, size: [24, 7], color: '#b8a68c' }), tall: 1.4, cast: 2 },
    brickWall(0, W, 100, { seed: 6249, colors: ['#b5563a', '#c76a49', '#a14a30'] }),
  ]);
}

// ================================================================== negocios

const BASE = { trim: '#fff3dc', stripes: ['#7a3a2a', '#fff3dc'], front: '#5a3426' };

/** Una montura criolla en su caballete. */
const montura = (x, u, s, color) => [
  { d: join(0.6 * s, blob(x, u + 24 * s, 13 * s, 4 * s), blob(x - 11 * s, u + 27 * s, 3 * s, 4 * s), blob(x + 11 * s, u + 27 * s, 3 * s, 4 * s)), color: rgb(color), tall: 5, bevel: 2.6, skin: 0.4, shine: 0.5, cast: 3 },
  { d: rect(x - 9 * s, u + 9 * s, x + 9 * s, u + 24 * s, 3), color: darker(color, 0.22), tall: 4, bevel: 2, skin: 0.4, shine: 0.4 },
  { d: rect(x - 14 * s, u + 12 * s, x + 14 * s, u + 22 * s, 2), color: (px) => (Math.floor(px / 2.6) % 3 ? hex('#c9402f') : hex('#f2c23a')), tall: 3, bevel: 1.4, skin: 0.8, cast: 2 },
  metal(join(0, ring(blob(x, u + 5 * s, 3.4 * s), blob(x, u + 5 * s, 2.2 * s)), rod(x, u + 8 * s, x, u + 12 * s, 0.7 * s)), { tall: 5 }),
  { d: join(0, rod(x - 4 * s, u + 12 * s, x - 11 * s, u, 1.1), rod(x + 4 * s, u + 12 * s, x + 11 * s, u, 1.1)), color: hex('#a8754a'), tall: 2, bevel: 0.9, skin: 0.3 },
];

const talabarteria = () => local({
  ...BASE, w: 200, wall: '#d9a066', seed: 6300, name: 'TALABARTERÍA', board: { bg: '#5a3426', fg: '#ffe0a0', edge: ORO, cap: 9.4, lit: '#ffe0a0' }, back: '#f2d6a4', panes: 1,
  above: f.cornice(0, 200, 122, '#fff3dc', { seed: 6301 }),
  goods: (x0, x1, u0) => adentro(
    montura(x0 + 24, u0 + 1, 1.35, CUERO), 
    c.row(x0 + 50, x1 - 3, u0 + 1, [bota('#8a4526'), bota('#3a2a2c'), bota('#c98a4a')], 6303, 3),
    // Cintos y rebenques colgados.
    [0.5, 0.6, 0.7, 0.8, 0.9].map((t, i) => { const x = lerp(x0, x1, t); return [metal(rect(x - 2.2, u0 + 30, x + 2.2, u0 + 34, 0.6), { color: hex(ORO), tall: 4 }), { d: rect(x - 1.5, u0 + 33, x + 1.5, u0 + 58, 0.5), color: rgb(['#8a4526', '#3a2a2c', '#c9402f', '#5a3426', '#c98a4a'][i]), tall: 3, bevel: 0.9, skin: 0.3, shine: 0.4 }]; }),
    { d: rod(lerp(x0, x1, 0.44), u0 + 58, x1 - 4, u0 + 58, 0.9), color: hex('#7a4a2c'), tall: 3.4, bevel: 0.7, skin: 0.2 },
  ),
});

/** La parrilla: el asado a la vista, los chorizos colgados y el humito. */
const parrilla = () => local({
  ...BASE, w: 214, wall: '#c9563a', seed: 6320, name: 'PARRILLA EL FOGÓN', board: { bg: '#2f2a2c', fg: '#ffcf6a', edge: '#e8703a', cap: 8.8, lit: '#ffcf6a' }, stripes: ['#c22f2f', '#fff3dc'], front: '#3a2a26', back: '#e8b88a', lit: '#ffc070', panes: 1, side: 'left',
  above: molding(0, 214, [[119.5, 124, 2.4]], '#fff3dc', { seed: 6321, cast: 4 }),
  outside: c.chalkboard(186, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'CHORI'], { w: 23, h: 30 }),
  goods: (x0, x1, u0) => {
    const m = (x0 + x1) / 2;
    const tira = (x, w, s) => [
      { d: join(0, ...Array.from({ length: Math.floor(w / 6) }, (_, i) => blob(x + 3.4 + i * 6, u0 + 24.4, 1.6, 1.3))), color: hex('#fff1dc'), tall: 7, bevel: 1, skin: 0.1 },
      { d: rect(x, u0 + 20.6, x + w, u0 + 28, 2.4), color: (px, py) => mixColor(hex('#a8482e'), hex('#d98a5a'), smooth(-0.1, 0.4, fbm(px, py, 3, 2, s))), tall: 5.4, bevel: 2, skin: 0.6, shine: 0.4, cast: 2 },
    ];
    const chori = (x) => ({ d: join(0, rod(x, u0 + 22.4, x + 8.4, u0 + 22.4, 2.3)), color: (px) => mixColor(hex('#c24a2c'), hex('#7a2a1e'), smooth(0.3, 0.8, Math.sin(px * 2.2))), tall: 5.4, bevel: 2, skin: 0.3, shine: 0.6, cast: 2 });
    return adentro(
      c.salamis(x0 + 6, x1 - 6, u0 + 62, 6323),
      tira(m - 44, 27, 6325), chori(m - 12), chori(m + 1), tira(m + 16, 27, 6327),
      // La parrilla y las brasas.
      { d: join(0, rect(m - 50, u0 + 17.6, m + 50, u0 + 19.8, 0.5), ...[-50, 48].map((d) => rect(m + d, u0, m + d + 2, u0 + 20, 0.3))), color: hex('#4a4650'), tall: 5, bevel: 0.8, skin: 0.2, shine: 0.4, cast: 2 },
      { d: join(0, ...Array.from({ length: 13 }, (_, i) => f.flame(m - 42 + i * 7, u0 + 7, 2.6, 8 + 3 * hash(i, 1, 6329)))), color: (px, py) => mixColor(hex('#ff7a2a'), hex('#ffe07a'), clamp((H - py - u0 - 6) / 9)), tall: 4, bevel: 1, skin: 0.1, glow: 0.4 },
      { d: join(0, ...Array.from({ length: 16 }, (_, i) => blob(m - 45 + i * 6, u0 + 4 + 2 * hash(i, 2, 6331), 4, 3.4))), color: (px, py) => mixColor(hex('#3a2a2c'), hex('#ff6a2a'), smooth(0, 0.4, fbm(px, py, 2.4, 2, 6333))), tall: 3, bevel: 2, skin: 0.6, glow: 0.2 },
    );
  },
});

const empanadas = () => local({
  ...BASE, w: 186, wall: '#f2b84a', seed: 6340, name: 'EMPANADAS', board: { bg: '#c22f2f', fg: '#fff3dc', edge: '#ffd76a', cap: 10.2 }, stripes: ['#c22f2f', '#fff3dc'], front: '#8a2f24', back: '#fbe6bc', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 42, [empanada], 6341, 2), c.board(x0, x1, u0 + 42, '#a8693a'),
    c.row(x0 + 4, x1 - 4, u0 + 22, [pastelito('#b5304a'), pastelito('#7a4a1e')], 6343, 3), c.board(x0, x1, u0 + 22, '#a8693a'),
    c.row(x0 + 4, x1 - 4, u0 + 1, [empanada, c.loaf(13, 7)], 6345, 2),
  ),
});

const tejidos = () => local({
  ...BASE, w: 208, wall: '#8a6fae', seed: 6360, name: 'PONCHOS Y TEJIDOS', board: { bg: '#fff3dc', fg: '#7a2f5a', edge: '#c9402f', cap: 8.4 }, stripes: ['#7a2f5a', '#fff3dc'], front: '#5a2f4a', back: '#f6e6ce', panes: 1, side: 'left',
  above: f.cornice(0, 208, 122, '#fff3dc', { seed: 6361 }),
  goods: (x0, x1, u0) => adentro(
    poncho(lerp(x0, x1, 0.18), u0 + 18, 32, 41, ['#a83234', '#ffd76a', '#2b2430'], 1), poncho(lerp(x0, x1, 0.5), u0 + 18, 32, 41, ['#d9b48a', '#7a4a2c', '#fff3dc'], 2), poncho(lerp(x0, x1, 0.82), u0 + 18, 32, 41, ['#2f7a7a', '#ffb84a', '#fff3dc'], 4),
    // Los ovillos.
    Array.from({ length: 9 }, (_, i) => { const x = lerp(x0 + 9, x1 - 9, i / 8); const col = ['#e8567a', '#f2c23a', '#5fa8d8', '#6fbf5a', '#c9402f', '#b58ae0'][i % 6]; return { d: blob(x, u0 + 7, 6.2), color: (px, py) => mixColor(rgb(col), lighter(col, 0.5), 0.5 + 0.5 * Math.sin(((px - x) * (i % 2 ? 1 : -1) + (H - py)) * 1.7)), tall: 4, bevel: 4, skin: 0.6, cast: 2 }; }),
  ),
});

const plateria = () => local({
  ...BASE, w: 178, wall: '#5f7f9a', seed: 6380, name: 'PLATERÍA', board: { bg: '#2b3446', fg: '#e8edf4', edge: '#c9d2de', cap: 10.4, lit: '#f4f8ff' }, stripes: ['#2b3446', '#dfe6ee'], front: '#2b3446', back: '#8a2f3a', lit: '#fff0d0', panes: 1,
  above: f.cornice(0, 178, 122, '#e8edf4', { seed: 6381 }),
  goods: (x0, x1, u0) => adentro(
    cuchillo(x0 + 8, u0 + 50, 1, '#8a5632'), cuchillo(x0 + 50, u0 + 50, 1, '#f4ecd8'),
    c.row(x0 + 6, x1 - 6, u0 + 24, [mate('#d5dbe4', ORO), mate('#5a3426'), mate('#e8edf4', ORO), mate('#3a2a2c')], 6383, 5), c.board(x0, x1, u0 + 24, '#e8d6b4'),
    // Espuelas, hebillas y una pava.
    [0.14, 0.38].map((t) => { const x = lerp(x0, x1, t); return metal(join(0, ring(blob(x, u0 + 10, 6.4), blob(x, u0 + 10, 4.6)), rod(x, u0 + 4, x, u0 + 1.6, 1), f.star(x, u0 + 10, 3.4)), { tall: 4 }); }),
    metal(join(1, blob(lerp(x0, x1, 0.74), u0 + 7.4, 10, 7.4), rod(lerp(x0, x1, 0.74) + 8, u0 + 8, lerp(x0, x1, 0.74) + 16, u0 + 14, 1.5)), { bevel: 4 }),
    metal(ring(blob(lerp(x0, x1, 0.74), u0 + 15, 7, 7), blob(lerp(x0, x1, 0.74), u0 + 15, 5.4, 5.6)), { color: hex('#3a2a2c'), tall: 2 }),
    c.board(x0, x1, u0 + 1, '#e8d6b4'),
  ),
});

const alpargateria = () => local({
  ...BASE, w: 190, wall: '#8fc7a8', seed: 6400, name: 'ALPARGATAS', board: { bg: '#2f5f7a', fg: '#ffffff', edge: '#ffd76a', cap: 9.8 }, stripes: ['#2f6f9a', '#ffffff'], front: '#2f5f7a', back: '#f7ecd2', panes: 2, side: 'left',
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 3, u0 + 46, [alpargata('#c9402f'), alpargata('#2f5f9a', 2), alpargata('#2b2830')], 6401, 3), c.board(x0, x1, u0 + 46, '#c98d4e'),
    c.row(x0 + 3, x1 - 3, u0 + 30, [alpargata('#f2c23a'), alpargata('#3f8a5a'), alpargata('#e8567a', 2)], 6403, 3), c.board(x0, x1, u0 + 30, '#c98d4e'),
    c.row(x0 + 3, x1 - 3, u0 + 14, [alpargata('#ffffff'), alpargata('#7a4fa0', 2), alpargata('#e8803a')], 6405, 3), c.board(x0, x1, u0 + 14, '#c98d4e'),
    c.row(x0 + 3, x1 - 3, u0 + 0.6, [alpargata('#5fa8d8'), alpargata('#c9402f', 2)], 6407, 3),
  ),
});

const dulces = () => local({
  ...BASE, w: 184, wall: '#e88a9a', seed: 6420, name: 'DULCES DE CAMPO', board: { bg: '#fff3dc', fg: '#a8324a', edge: '#a8324a', cap: 8.2 }, stripes: ['#a8324a', '#fff3dc'], front: '#7a2f3a', back: '#fdeccb', panes: 2,
  goods: (x0, x1, u0) => {
    const frasco = (color, tapa) => (x, u) => ({
      w: 13,
      parts: [
        { d: join(0, rect(x + 0.8, u + 11, x + 11.2, u + 14.6, 1), pts([x, u + 9.4], [x + 12, u + 9.4], [x + 10.6, u + 13], [x + 1.4, u + 13])), color: (px, py) => ((Math.floor(px / 1.7) + Math.floor(py / 1.7)) % 2 ? rgb(tapa) : hex('#ffffff')), tall: 4.4, bevel: 1, skin: 0.4 },
        { d: rect(x + 2.6, u + 2.6, x + 9.4, u + 7, 0.5), color: hex('#fff8e8'), tall: 4, bevel: 0.4, skin: 0.1 },
        { d: rect(x + 0.6, u, x + 11.4, u + 11.4, 2), color: rgb(color), tall: 3.2, bevel: 2, skin: 0.1, shine: 0.8, cast: 1.8 },
      ],
    });
    return adentro(
      c.row(x0 + 3, x1 - 3, u0 + 44, [frasco('#d9822a', '#c22f2f'), frasco('#a8324a', '#2f7a5a'), frasco('#a86a34', '#3f6fa0')], 6421, 3), c.board(x0, x1, u0 + 44, '#a8693a'),
      c.row(x0 + 3, x1 - 3, u0 + 22, [frasco('#f2b03a', '#c22f2f'), c.cheese(), frasco('#6a2f5a', '#e8703a')], 6423, 3), c.board(x0, x1, u0 + 22, '#a8693a'),
      c.row(x0 + 3, x1 - 3, u0 + 1, [frasco('#a86a34', '#c22f2f'), pastelito('#b5304a'), frasco('#d94a3a', '#2f7a5a')], 6425, 3),
    );
  },
});

// ================================================================== murales

/** Un caballo al galope, pintado de un solo color. */
const galope = (x, u, s, color, crin, dir, seed) => {
  const X = (d) => x + d * s * dir;
  const U = (d) => u + d * s;
  const pata = (a, b, c2, d, e, g) => [rod(X(a), U(b), X(c2), U(d), 1.7 * s), rod(X(c2), U(d), X(e), U(g), 1.1 * s)];
  return [
    pintado(blob(X(22.6), U(31.4), 0.7 * s), '#fff6e2', seed),
    { ...pintado(join(0.5 * s, ...[[17, 34], [14, 32], [11, 29.4], [8.4, 26.4]].map(([a, b]) => blob(X(a), U(b), 3 * s, 2.1 * s)), rod(X(-15), U(20), X(-22), U(23), 1.9 * s), rod(X(-22), U(23), X(-29), U(19.6), 1.5 * s)), crin, seed + 1), soft: false },
    { ...pintado(join(1.6 * s, blob(X(0), U(18.6), 15 * s, 6.6 * s), blob(X(10), U(19.6), 7 * s, 7 * s), blob(X(-10), U(19.4), 7.4 * s, 7 * s), rod(X(12), U(22), X(19), U(31), 3.7 * s), blob(X(21), U(31), 3.6 * s, 3.2 * s), rod(X(22), U(30.4), X(28), U(26.4), 2.1 * s), pts([X(18), U(33)], [X(20.6), U(33.4)], [X(18.4), U(38)]), ...pata(12, 15, 21, 11.4, 27, 5.4), ...pata(9, 14, 16.4, 7, 21, 1.6), ...pata(-12, 15, -19, 9, -27, 5), ...pata(-9, 14, -13, 6, -20, 1)), color, seed + 2), soft: false },
  ];
};
/** Los caballos al galope, con el sol que se esconde en la pampa. */
function paredonGalope() {
  const W = 248;
  const top = 94;
  return casa(W, '#f2935a', top, [
    galope(46, 20, 1.24, '#5a2f34', '#2a1a28', 1, 6441), galope(128, 24, 1.3, '#fff1d8', '#f2c27a', 1, 6445), galope(208, 20, 1.2, '#a8432f', '#3a1f28', 1, 6449),
    pintado(join(0, ...Array.from({ length: 22 }, (_, i) => pts([i * 11.6, 18], [i * 11.6 + 3.4, 18], [i * 11.6 + 5 * (hash(i, 1, 6453) - 0.3), 27 + 5 * hash(i, 2, 6453)]))), '#5f7a3a', 6453),
    pintado(within((x, y) => 21 + 3 * Math.sin(x / 26) - (H - y), [0, Y(25), W, Y(8)]), '#7f9a44', 6455),
    pintado(both(blob(170, 44, 27), rect(130, 22, 210, 80, 0.4)), '#ffe08a', 6457),
    pintado(join(0, rect(-2, 60, 70, 64, 2), rect(30, 68, 110, 71, 1.5), rect(196, 72, W + 2, 75.6, 1.6), rect(220, 62, W + 2, 65, 1.4)), '#ffc58a', 6459),
    pintado(join(0, ...[[84, 82], [94, 79], [76, 78]].flatMap(([x, u]) => [rod(x, u, x - 4, u + 2.4, 0.6), rod(x, u, x + 4, u + 2.4, 0.6)])), '#7a2f3a', 6461),
    tabla(-1, top - 1, W + 1, top + 4, '#7a3a2a', 6463, { cast: 4 }),
    plinth(0, W, 9, '#8d8a84', { seed: 6465 }),
    { ...wall(0, W, top, '#f08a52', { seed: 6467, rough: 0.8 }), color: (x, y) => mixColor(hex('#f7a45e'), hex('#c9566a'), smooth(30, 96, H - y)) },
  ]);
}

/** La zamba: dos que bailan con los pañuelos al viento, y las notas. */
function paredonZamba() {
  const W = 236;
  const top = 94;
  const panuelo = (x, u, dir, seed) => ({ ...pintado(join(1, blob(x, u, 4), rod(x, u, x + 9 * dir, u + 5, 3), rod(x + 8 * dir, u + 5, x + 17 * dir, u + 1, 2.4)), '#ffffff', seed), soft: false });
  const nota = (x, u, s, color, seed) => pintado(join(0, blob(x, u, 3 * s, 2.3 * s), rod(x + 2.4 * s, u, x + 2.4 * s, u + 11 * s, 0.7 * s), rod(x + 2.4 * s, u + 11 * s, x + 7 * s, u + 8 * s, 0.9 * s)), color, seed);
  const guarda = (u, seed) => pintado(join(0, ...Array.from({ length: 12 }, (_, i) => { const x = 10 + i * 19.6; return pts([x - 8, u], [x, u + 5], [x + 8, u], [x, u - 5]); })), '#ffd76a', seed);
  const cara = (x, u, seed) => [pintado(join(0, blob(x - 2.2, u + 0.6, 0.8, 1.1), blob(x + 2.2, u + 0.6, 0.8, 1.1)), '#2a1c24', seed), pintado(join(0, ...[-1.8, -0.9, 0, 0.9, 1.8].map((d) => blob(x + d, u - 2.7 + 0.24 * d * d, 0.55))), '#a8324a', seed + 1), { ...pintado(blob(x, u, 6.2, 6.6), '#e8b088', seed + 2), soft: false }];
  return casa(W, '#2f7a86', top, [
    // Ella.
    cara(84, 68, 6471),
    { ...pintado(join(1, blob(84, 71.6, 7.6, 6), rod(77.4, 70, 74, 52, 2), rod(90.6, 70, 94, 52, 2)), '#3a2028', 6475), soft: false },
    pintado(join(0, blob(74, 51, 2.2), blob(94, 51, 2.2)), '#ffd76a', 6476),
    { ...pintado(join(1, rod(90, 57, 104, 66, 2.1), rod(78, 57, 62, 62, 2.1), blob(104, 66, 2.6)), '#e8b088', 6477), soft: false },
    panuelo(106, 70, 1, 6479),
    pintado(join(0, ...[0, 1, 2, 3, 4, 5].map((i) => blob(59 + i * 10, 21, 3.4, 2.4))), '#ffffff', 6481),
    { ...pintado(join(1.4, rect(78, 46, 90, 61, 3), pts([80, 50], [88, 50], [114, 20], [54, 20])), '#e8436a', 6483), soft: false },
    // Él.
    cara(154, 68, 6485),
    { ...pintado(join(0, blob(154, 76, 7.4, 4.4), rect(141, 73, 167, 75.8, 1.2)), '#3a2a2c', 6489), soft: false },
    pintado(join(0, pts([148, 60], [160, 60], [154, 53])), '#c22f2f', 6491),
    { ...pintado(join(1, rod(148, 57, 134, 66, 2.3), rod(161, 56, 168, 44, 2.3), blob(134, 66, 2.6)), '#fff1d8', 6493), soft: false },
    panuelo(131, 70, -1, 6495),
    pintado(rect(146, 41, 162, 45, 1), '#c22f2f', 6497),
    { ...pintado(join(1, rect(146, 42, 162, 60, 3)), '#fff1d8', 6499), soft: false },
    { ...pintado(join(1, rod(150, 40, 145, 25, 4.6), rod(158, 40, 166, 26, 4.6), rod(145, 22, 145, 17, 2.4), rod(166, 23, 169, 17, 2.4)), '#3a4a6a', 6501), soft: false },
    [[20, 56, 1.3, '#ffd76a'], [38, 74, 1, '#ffffff'], [204, 70, 1.3, '#ffd76a'], [186, 48, 1, '#ffffff'], [218, 44, 1, '#ff9a8a'], [30, 38, 1, '#ff9a8a']].map(([x, u, s, col], i) => nota(x, u, s, col, 6503 + i)),
    guarda(84, 6511),
    pintado(rect(-2, 8, W + 2, 17, 0.6), '#d98a4a', 6513),
    tabla(-1, top - 1, W + 1, top + 4, '#8a3a2c', 6515, { cast: 4 }),
    plinth(0, W, 8, '#8d8a84', { seed: 6517 }),
    wall(0, W, top, '#328492', { seed: 6519, rough: 0.8 }),
  ]);
}

/** La tapia de cal, con su sombrerito de tejas y la santa rita. Con lugar para una cartelera. */
function paredonCal() {
  const W = 188;
  return casa(W, '#f4ead2', 98, [
    f.ivy([[8, 82, 15, 11], [180, 84, 15, 9]], 6521, { flowers: ['#d93a8a', '#f06ab0'], rate: 0.3 }),
    f.roofTiles(-2, W + 2, 82, 97, { seed: 6523, cast: 5 }),
    plinth(0, W, 11, '#b8674a', { seed: 6525 }),
    wall(0, W, 86, '#f8efd9', { seed: 6527, rough: 1.5 }),
  ], { panel: 94 });
}

// ================================================================== esquinas

/** La pulpería: la reja, las botellas y el palenque en la puerta. */
const esquinaPulperia = () => esquina({
  side: 'left', wall: '#e89a78', trim: '#fff3dc', front: '#2f5f5a', name: 'PULPERÍA', board: { bg: '#2f5f5a', fg: '#ffe7a8', edge: ORO, cap: 10, lit: '#ffe7a8' }, stripes: null, back: '#d9a468', lit: '#ffc878', seed: 6600,
  above: [f.roofTiles(-3, 199, 124, 141, { seed: 6601 }), f.slab(0, 196, 119.6, '#8a5230', { seed: 6602 })].flat(9),
  outside: [
    { d: join(0, rod(66, 0, 66, 23, 2.2), rod(124, 0, 124, 23, 2.2), rod(60, 21, 130, 21, 2)), color: wood('#8a5632', 6603, { across: true }), tall: 6, bevel: 1.8, skin: 0.7, cast: 4 },
  ],
  goods: (x0, x1, u0) => adentro(
    { d: join(0, ...Array.from({ length: 15 }, (_, i) => rod(lerp(x0 + 2, x1 - 2, i / 14), u0 - 2, lerp(x0 + 2, x1 - 2, i / 14), u0 + 70, 0.55))), color: hex('#3a3236'), tall: 7, bevel: 0.5, skin: 0.1 },
    c.row(x0 + 4, x1 - 4, u0 + 42, [c.bottle('#3f7a4a'), c.bottle('#8a2f2a'), c.can('#c9402f'), c.bottle('#d9a03a'), c.packet('#5fa8d8')], 6605, 2), c.board(x0, x1, u0 + 42, '#8a5230'),
    c.row(x0 + 4, x1 - 4, u0 + 20, [c.jar(['#e8567a', '#ffd23f'], ORO), mate('#5a3426'), c.bottle('#5f8fb0'), c.packet('#3f8a4a')], 6607, 2), c.board(x0, x1, u0 + 20, '#8a5230'),
    guitarra(x0 + 18, u0, 0.46, '#d98a3a'), c.row(x0 + 32, x1 - 4, u0 + 1, [c.loaf(14, 8), c.cheese(), empanada], 6609, 3),
  ),
});

/** La peña: bombos, guitarras y las mesas para después de bailar. */
const esquinaPena = () => esquina({
  side: 'right', wall: '#7a3f5a', trim: '#ffe0b0', front: '#4a2438', name: 'PEÑA LA ZAMBA', board: { bg: '#4a2438', fg: '#ffd76a', edge: ORO, cap: 9, lit: '#ffd76a' }, stripes: ['#c9402f', '#ffe0b0'], back: '#e8a868', lit: '#ffb860', seed: 6620,
  above: f.cornice(0, 196, 121, '#ffe0b0', { seed: 6621 }),
  goods: (x0, x1, u0) => adentro(
    banderines(x0 + 1, x1 - 1, u0 + 64, 2),
    bombo(lerp(x0, x1, 0.14), u0 + 1, 0.95), guitarra(lerp(x0, x1, 0.32), u0 + 1, 0.98, '#d98a3a'), c.chair(lerp(x0, x1, 0.5), u0, 1, '#8a4b26'), guitarra(lerp(x0, x1, 0.68), u0 + 1, 0.98, '#a8432f'), bombo(lerp(x0, x1, 0.86), u0 + 1, 0.95),
  ),
});

export const MATADEROS = {
  'recova-mercado': recova,
  'feria-criolla': feriaCriolla,
  'escenario-chacarera': escenario,
  'corral-caballos': corral,
  'museo-criollo': museo,
  'club-tranquera': club,
  'casa-parra': casaParra,
  'galpon-lanas': galpon,
  talabarteria,
  'parrilla-fogon': parrilla,
  'empanadas-criollas': empanadas,
  tejidos,
  plateria,
  alpargateria,
  'dulces-campo': dulces,
  'paredon-galope': paredonGalope,
  'paredon-zamba': paredonZamba,
  'paredon-cal': paredonCal,
  'esquina-pulperia': esquinaPulperia,
  'esquina-pena': esquinaPena,
};
