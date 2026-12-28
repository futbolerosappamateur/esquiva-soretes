// Las casas de Boedo: el taller de murga, el radioteatro, la casa del libro abierto, el patio de las
// esculturas, los billares, la biblioteca, la casa de las serpentinas y la fábrica de bombos; los
// negocios, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { both, join, within } from '../plastilina/formas.mjs';
import { hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { escalera } from './nicolas.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, CREMA, NEGRO] = ['#e0ad45', '#f7ecd2', '#2b2730'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
export const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
export const adentro = (...parts) => c.indoors(parts.flat(9));
export const firme = (p) => ({ ...p, soft: false });
export const cielo = (W, seed) => wall(0, W, FULL, '#a8d8ec', { seed, damp: 0 });
/** El fondo de un ambiente: más claro arriba. */
export const fondo = (d, a, b, u0 = 6, u1 = 66) => ({ d, color: (x, y) => mixColor(hex(a), hex(b), smooth(u0, u1, H - y)), h: () => -2, flat: true, skin: 0.2 });
export const liso = (d, color, tall, seed, more = {}) => ({ d, color: painted(color, seed, { damp: 0 }), tall, bevel: 1.6, skin: 0.3, cast: 2, ...more });
/** Un color parejo, sin luces de pintura. */
export const pieza = (d, color, tall, more = {}) => ({ d, color: hex(color), tall, bevel: 0.9, skin: 0.1, ...more });
/** El marco de una vidriera grande. */
export const marco = (x0, u0, x1, u1, color, seed, b = 5) => ({ d: ring(rect(x0 - b, u0 - b, x1 + b, u1 + b, 1.6), rect(x0, u0, x1, u1, 0.6)), color: painted(color, seed, { damp: 0 }), tall: 5, bevel: 1.5, skin: 0.4, cast: 4 });

// ================================================================== lo que se repite

/** El bombo de murga, de frente, con su platillo arriba. */
const bombo = (x, u, r, color, i, platillo = true) => [
  platillo ? [pieza(blob(x, u + r + r * 0.34, r * 0.13), NEGRO, 12, { bevel: 0.7 }), { d: blob(x, u + r + r * 0.24, r * 0.52, r * 0.15), color: hex('#ffd65a'), tall: 10, bevel: 1.2, skin: 0, shine: 1, cast: 2 }] : [],
  pieza(f.star(x, u, r * 0.42), color, 9, { bevel: 0.8 }), { d: blob(x, u, r * 0.8), color: painted('#fff8e8', 20010 + i, { damp: 0 }), tall: 7, bevel: 1.4, skin: 0.2 },
  ...Array.from({ length: 8 }, (_, k) => pieza(blob(x + r * 0.9 * Math.cos((k * TAU) / 8 + 0.4), u + r * 0.9 * Math.sin((k * TAU) / 8 + 0.4), r * 0.07 + 0.4), '#ffe9a8', 11, { shine: 0.7 })), liso(blob(x, u, r), color, 6, 20020 + i, { shine: 0.5, cast: 4, bevel: 2 }),
];
/** Una galera con brillos. */
const galera = (x, u, s, color, i) => [
  pieza(f.star(x, u + 9 * s, 2.6 * s), '#ffe14d', 11, { bevel: 0.6 }), pieza(rect(x - 6.4 * s, u + 2 * s, x + 6.4 * s, u + 4.8 * s, 0.4), '#ffe14d', 9), liso(rect(x - 6.2 * s, u + 1 * s, x + 6.2 * s, u + 14 * s, 1), color, 7, 20040 + i, { shine: 0.5 }), liso(blob(x, u + 1.4 * s, 11 * s, 2.2 * s), color, 8, 20050 + i),
];
/** Una levita con lentejuelas, colgada de su percha. */
const levita = (x, u, s, color, vivo, i) => [
  { d: join(0, ...Array.from({ length: 16 }, (_, k) => blob(x + (k % 2 ? 1 : -1) * (4 + (k % 3) * 2.2) * s, u + (3 + k * 2) * s, 0.85 * s))), color: (px, y) => hex(['#ffe14d', '#ffffff', '#8af0e0'][Math.floor(hash(Math.floor(px), Math.floor(y), 3) * 3)]), tall: 11, bevel: 0.5, skin: 0, shine: 0.9 },
  pieza(pts([x - 3.4 * s, u + 38 * s], [x + 3.4 * s, u + 38 * s], [x, u + 20 * s]), '#ffffff', 9), pieza(join(0, rod(x, u + 2 * s, x, u + 20 * s, 0.6 * s)), vivo, 10, { bevel: 0.4 }),
  // Las mangas, con flecos.
  ...[1, -1].map((d) => pieza(join(0, ...[0, 1, 2, 3].map((k) => rod(x + d * (12.4 + k * 1.1) * s, u + (15 + k * 1.2) * s, x + d * (12 + k * 1.2) * s, u + (10 + k * 1.2) * s, 0.5 * s))), vivo, 8, { bevel: 0.4 })),
  liso(join(0.8 * s, pts([x - 7 * s, u + 38 * s], [x + 7 * s, u + 38 * s], [x + 10.4 * s, u], [x + 1 * s, u + 5 * s], [x - 1 * s, u + 5 * s], [x - 10.4 * s, u]), rod(x - 6 * s, u + 35 * s, x - 14 * s, u + 17 * s, 3 * s), rod(x + 6 * s, u + 35 * s, x + 14 * s, u + 17 * s, 3 * s)), color, 7, 20060 + i, { bevel: 2, shine: 0.4, cast: 3 }), pieza(rod(x, u + 38 * s, x, u + 45 * s, 0.6), '#8a5a34', 5),
];
/** Banderines en una soga que cae entre dos puntos. */
export const banderines = (x0, u0, x1, u1, n, i, sag = 9, k = 1) => {
  const p = (t) => [lerp(x0, x1, t), lerp(u0, u1, t) - sag * 4 * t * (1 - t)];
  return [
    ...Array.from({ length: n }, (_, j) => { const [x, u] = p((j + 0.5) / n); return pieza(pts([x - 4 * k, u], [x + 4 * k, u], [x, u - 8.6 * k]), VIVOS[(j * 3 + i) % 8], 8, { cast: 2, bevel: 0.8 }); }),
    pieza(join(0, ...Array.from({ length: 8 }, (_, j) => rod(...p(j / 8), ...p((j + 1) / 8), 0.5))), '#ffffff', 7, { bevel: 0.4 }),
  ];
};
/** Un libro parado, visto por el lomo. */
const lomo = (x, u, w, h, color, i, tall = 6) => [
  pieza(join(0, rect(x - w * 0.36, u + h * 0.72, x + w * 0.36, u + h * 0.86, 0.3), rect(x - w * 0.36, u + h * 0.14, x + w * 0.36, u + h * 0.18, 0.3)), '#ffe0a0', tall + 3, { bevel: 0.4, shine: 0.5 }), liso(rect(x - w / 2, u, x + w / 2, u + h, Math.min(1.6, w * 0.2)), color, tall, 20080 + i, { bevel: Math.min(2.4, w * 0.3), shine: 0.3 }),
];
/** Una máquina de escribir, con su hoja. */
const maquina = (x, u, s, color, i) => [
  { d: join(0, ...Array.from({ length: 21 }, (_, k) => blob(x + ((k % 7) - 3) * 3.5 * s, u + (3 + Math.floor(k / 7) * 3) * s, 1.25 * s))), color: hex('#fff8ea'), tall: 12, bevel: 0.7, skin: 0 },
  pieza(join(0, rod(x - 15 * s, u + 19 * s, x + 15 * s, u + 19 * s, 1.8 * s)), NEGRO, 10, { shine: 0.7 }), pieza(join(0, blob(x - 16.4 * s, u + 19 * s, 2.4 * s), blob(x + 16.4 * s, u + 19 * s, 2.4 * s)), '#c8ccd8', 11, { shine: 0.8 }),
  liso(pts([x - 14 * s, u], [x + 14 * s, u], [x + 12 * s, u + 11 * s], [x + 12 * s, u + 18 * s], [x - 12 * s, u + 18 * s], [x - 12 * s, u + 11 * s]), color, 8, 20100 + i, { bevel: 2.2, shine: 0.7, cast: 3 }),
  pieza(join(0, ...[0, 1, 2].map((k) => rect(x - 6 * s, u + (24 + k * 3.4) * s, x + (6 - k * 2.4) * s, u + (25 + k * 3.4) * s, 0.2))), '#8a8aa0', 7, { bevel: 0.3 }), pieza(rect(x - 8.4 * s, u + 17 * s, x + 8.4 * s, u + 36 * s, 0.4), '#ffffff', 5, { cast: 2 }),
];

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** El taller de murga: levitas a medio coser, galeras y el bombo con platillo. */
function tallerMurga() {
  const W = 296;
  return casa(W, '#e8703a', 124, [
    f.sign(18, 190, 93, 109, 'TALLER DE MURGA', { bg: '#5a2a7a', fg: '#ffe14d', edge: '#ffffff', cap: 10.4, seed: 20121, out: 6, lit: '#fff0a0' }),
    adentro(
      bombo(150, 25, 19, '#d8342f', 0), pieza(join(0, rod(134, 4, 146, 12, 1.2), rod(166, 4, 154, 12, 1.2)), '#8a5a34', 6),
      levita(48, 28, 1.02, '#8a3fb0', '#ffe14d', 0), levita(88, 28, 1.02, '#2f8ac0', '#ff7ab0', 1), pieza(rod(28, 75, 112, 75, 1), '#c8ccd8', 6, { shine: 0.8 }),
      // La mesa de coser, con las galeras.
      galera(40, 19, 0.86, '#d8342f', 0), galera(66, 19, 0.86, '#2f8a62', 1), galera(94, 19, 0.86, '#2b2f6a', 2), liso(rect(26, 15, 112, 19, 0.8), '#c98d4e', 8, 20125), pieza(join(0, rect(31, 0, 35, 16, 0.4), rect(103, 0, 107, 16, 0.4)), '#8a5a34', 6),
      fondo(rect(22, -3, 184, 82, 1), '#c86a8a', '#ffe8c0', 6, 74),
    ),
    { d: ring(rect(15, -4, 191, 89, 1.6), rect(22, -3, 184, 82, 1)), color: painted('#5a2a7a', 20127, { damp: 0 }), tall: 6, bevel: 1.8, skin: 0.4, cast: 5 },
    // A la derecha queda pared; arriba, los banderines.
    banderines(196, 112, 294, 110, 9, 1, 7), wallLamp(210, 66, 1),
    molding(0, W, [[120, 126, 3.4]], '#ffe9c0', { seed: 20129, cast: 4 }), plinth(0, W, 9, '#a84a24', { seed: 20131 }), wall(0, W, 123, '#f08a50', { seed: 20133, damp: 0.2 }), cielo(W, 20135),
  ], { lamps: [{ x: 103, up: 46, r: 88, k: 0.8 }, { x: 210, up: 68, r: 24, k: 0.9 }] });
}

/** El radioteatro: la radio gigante, el micrófono y las ondas que salen por la terraza. */
function radioteatro() {
  const W = 284;
  const m = 92;
  return casa(W, '#3f7a8a', 122, [
    // La antena, con sus ondas.
    [7, 12, 17].map((r, i) => ({ d: both(ring(blob(252, 98, r), blob(252, 98, r - 1.8)), rect(252, 98 - r * 0.8, 276, 98 + r * 0.8, 0)), color: hex(['#ffe14d', '#ffb04a', '#ff7a5a'][i]), tall: 5, bevel: 0.7, skin: 0 })), pieza(blob(252, 98, 3), '#e8372f', 9, { shine: 0.8 }), pieza(join(0, rod(242, 82, 252, 98, 0.9), rod(262, 82, 252, 98, 0.9), rod(246, 88, 258, 88, 0.7)), '#4a4a5c', 6),
    f.sign(14, 170, 100, 116, 'RADIOTEATRO', { bg: '#7a2430', fg: '#ffe9a8', edge: ORO, cap: 11, seed: 20141, out: 6, curls: true, lit: '#fff0c0' }),
    // La radio: el parlante es la ventana del estudio.
    adentro(
      { d: join(0, ...[-3, 0, 3].map((k) => rod(m - 6, 60 + k, m + 6, 60 + k, 0.5))), color: hex('#4a4a5c'), tall: 11, bevel: 0.4, skin: 0 }, { d: blob(m, 58, 7, 9), color: hex('#dfe5ee'), tall: 9, bevel: 2.4, skin: 0, shine: 0.9, cast: 3 }, pieza(rod(m, 24, m, 52, 1.4), '#4a4a5c', 7),
      // Los cocos para el galope y la puerta de los ruidos.
      { d: join(0, blob(m - 24, 34, 5, 4.4), blob(m - 13.6, 31, 5, 4.4)), color: painted('#8a5a34', 20143, { damp: 0 }), tall: 8, bevel: 2, skin: 1 }, liso(rect(m - 32, 24, m + 32, 28, 1), '#c98d4e', 9, 20145), pieza(blob(m + 23, 40, 1.2), '#ffd84f', 11), liso(rect(m + 14, 28, m + 27, 52, 0.6), '#3fa8a0', 7, 20147),
      fondo(arch(m - 36, 20, m + 36, 54, 30), '#d8904a', '#fff0c0', 22, 78),
    ),
    { d: ring(arch(m - 41, 15, m + 41, 55, 34), arch(m - 36, 20, m + 36, 54, 30)), color: painted('#ffe0a0', 20149, { damp: 0 }), tall: 8, bevel: 1.8, skin: 0.3, cast: 4 },
    [m - 54, m + 54].map((x, i) => [pieza(rod(x, 32, x + (i ? 4 : -4), 38, 0.9), '#5a2f1a', 12), { d: blob(x, 32, 8), color: hex('#ffe9c0'), tall: 9, bevel: 2, skin: 0, shine: 0.7, cast: 3 }, { d: join(0, ...[0, 1, 2, 3, 4].map((k) => rect(x - 7, 50 + k * 6, x + 7, 52.6 + k * 6, 0.8))), color: hex('#5a2f1a'), tall: 5, bevel: 0.6, skin: 0 }]),
    { d: arch(m - 72, 5, m + 72, 82, 14), color: wood('#a8623a', 20151, { across: true }), tall: 5, bevel: 3, skin: 0.4, shine: 0.4, cast: 6, soft: false }, liso(rect(m - 78, -3, m + 78, 7, 1.4), '#7a4426', 6, 20153),
    door(206, 32, 58, '#e8a02e', { transom: 9, trim: '#ffe9c0', seed: 20155 }), wallLamp(230, 50, 1),
    molding(0, W, [[118, 124, 3.2]], '#ffe9c0', { seed: 20157, cast: 4 }), plinth(0, W, 9, '#2a5a68', { seed: 20159 }), wall(0, W, 121, '#4f92a4', { seed: 20161, damp: 0.2 }), cielo(W, 20163),
  ], { lamps: [{ x: m, up: 52, r: 44, k: 0.9 }, { x: 230, up: 52, r: 24, k: 0.9 }] });
}

/** La casa de quien escribe: el techo es un libro abierto, y el gato duerme al lado de la máquina. */
function libroAbierto() {
  const W = 268;
  const m = 112;
  const renglon = (d) => ({ d: join(0, ...Array.from({ length: 3 }, (_, k) => rod(m + d * (16 + k * 4), 126 - k * 5.6, m + d * (82 - k * 3), 111.4 - k * 5.6, 0.6))), color: hex('#a89ab0'), tall: 11, bevel: 0.4, skin: 0 });
  return casa(W, '#f0c8b0', FULL, [
    // El libro.
    { d: join(0, pts([m - 3, 136], [m + 3, 136], [m + 5, 108], [m - 5, 108])), color: hex('#e8372f'), tall: 12, bevel: 1, skin: 0.1 }, renglon(1), renglon(-1),
    ...[1, -1].map((d, i) => liso(pts([m, 135], [m, 111], [m + d * 94, 92], [m + d * 92, 115]), '#fffaee', 8, 20171 + i, { bevel: 2.4, cast: 5 })), ...[1, -1].map((d, i) => liso(pts([m, 137], [m, 106], [m + d * 102, 86], [m + d * 99, 117]), '#3a5aa0', 5, 20173 + i, { cast: 5 })),
    adentro(
      f.cat(m - 30, 40, { color: '#e89a4a', dir: 1, s: 0.8 }), maquina(m + 6, 40, 0.92, '#3fa87a', 0), c.tableLamp(m + 36, 40, 25, '#ffcf4a'),
      { d: rect(m - 48, 36, m + 48, 40, 0.8), color: wood('#b87840', 20175, { across: true }), tall: 9, bevel: 1.2, skin: 0.3 }, fondo(rect(m - 50, 22, m + 50, 78, 0.8), '#8a6ab0', '#ffe0c0', 26, 74),
    ),
    marco(m - 50, 22, m + 50, 78, '#ffffff', 20177), pieza(rect(m - 0.9, 58, m + 0.9, 78, 0.1), '#ffffff', 10),
    flowerBox(m, 11, 74, 20179, { flowers: ['#ffd84f', '#ffffff', '#8ab0f0'] }),
    door(30, 30, 62, '#3a5aa0', { rise: 11, trim: '#ffffff', seed: 20181 }), wallLamp(188, 60, 1), windowAt(236, 66, 26, 34, { trim: '#ffffff', frame: '#3a5aa0', shutter: '#3a5aa0', seed: 20183 }), pot(252, 20185, { flowers: ['#e8567a'] }),
    plinth(0, W, 9, '#c89478', { seed: 20187 }), wall(0, W, 112, '#f8d8c0', { seed: 20189, damp: 0.2 }), cielo(W, 20191),
  ], { lamps: [{ x: m, up: 50, r: 54, k: 0.8 }, { x: 188, up: 62, r: 24, k: 0.9 }] });
}

/** El patio de las esculturas: un perro, una mano y una cabeza que todavía está saliendo de la piedra. */
function esculturas() {
  const W = 288;
  const pedestal = (x, w, h, i) => [liso(rect(x - w - 2, h - 3, x + w + 2, h, 0.6), '#e8e0d4', 8, 20201 + i), liso(rect(x - w, 0, x + w, h - 2, 0.6), '#d0c6b8', 7, 20205 + i)];
  const marmol = (d, tall, i) => ({ d, color: painted('#fbf8f2', 20211 + i, { damp: 0 }), tall, bevel: 2.6, skin: 0.5, shine: 0.3, cast: 3 });
  return casa(W, '#b8a0c8', FULL, [
    f.sign(48, 184, 90, 105, 'ESCULTURAS', { bg: '#4a3a6a', fg: '#ffffff', edge: '#e8d8f0', cap: 10, seed: 20217, out: 7, lit: '#ffffff' }),
    adentro(
      // El perro sentado.
      pieza(join(0, blob(65, 44.6, 0.9), blob(71.4, 41, 1.7)), NEGRO, 13), marmol(join(1.4, blob(62, 42, 6.4), rod(64, 40, 70, 39.4, 2.8), rod(56, 44, 54.6, 37, 2.2)), 10, 0), marmol(join(2, pts([54, 38], [64, 38], [64, 18], [48, 18]), blob(53, 22, 7.4, 5), rod(64, 34, 65, 18, 2.4), rod(45, 20, 40, 27, 1.6)), 8, 1), pedestal(56, 15, 18, 0),
      // La mano, que saluda.
      marmol(join(1.2, rect(107, 30, 123, 46, 4), rod(109.4, 44, 107.6, 57, 2.1), rod(113.6, 45, 113, 61, 2.2), rod(118, 45, 118.4, 60, 2.2), rod(122, 43, 123.4, 54, 2), rod(108, 35, 100.4, 43, 2.3), rect(110, 22, 120, 34, 2)), 8, 2), pedestal(115, 12, 24, 1),
      // La cabeza, a medio sacar del bloque.
      pieza(join(0, blob(170, 48, 1), blob(178, 48, 1), rod(170.6, 39.6, 174, 38, 0.7), rod(174, 38, 177.4, 39.6, 0.7)), '#8a7f92', 13, { bevel: 0.4 }), marmol(blob(174, 44, 2.2, 2.8), 13, 3), marmol(join(0.8, ...[0, 1, 2, 3, 4, 5, 6].map((k) => blob(174 + 10 * Math.cos((k * Math.PI) / 6), 50 + 8.6 * Math.sin((k * Math.PI) / 6), 3.8))), 12, 5), marmol(blob(174, 46, 9.4, 11), 10, 6), marmol(pts([156, 16], [192, 16], [191, 38], [184, 43], [180, 36], [168, 36], [160, 46], [157, 40]), 8, 4), pedestal(174, 17, 16, 2),
      f.hangingPots([84, 146], 80, 20219), fondo(arch(28, -3, 202, 84, 38), '#7ab08a', '#e8f8d8', 4, 74),
    ),
    { d: ring(arch(21, -4, 209, 91, 43), arch(28, -3, 202, 84, 38)), color: painted('#fff6ea', 20221, { damp: 0.1 }), tall: 6, bevel: 1.8, skin: 0.4, cast: 5 },
    [44, 188].map((x, i) => pieza(f.star(x, 118, 4.6), '#fff6ea', 6, { cast: 2 })), wallLamp(222, 64, 1),
    f.cornice(0, W, 127, '#fff6ea', { seed: 20223 }), plinth(0, W, 9, '#8a749a', { seed: 20225 }), wall(0, W, FULL, '#c8b0d8', { seed: 20227, damp: 0.25 }),
  ], { lamps: [{ x: 115, up: 44, r: 88, k: 0.75 }, { x: 222, up: 66, r: 24, k: 0.9 }] });
}

/** Los billares: la mesa verde, los tacos en la pared y las tres pantallas. */
function billares() {
  const W = 286;
  const [x0, x1] = [70, 216];
  const m = (x0 + x1) / 2;
  return casa(W, '#4a8a6a', FULL, [
    f.sign(x0 - 4, x1 + 4, 92, 109, 'BILLARES', { bg: '#1f3a30', fg: '#ffe14d', edge: ORO, cap: 11.6, seed: 20231, out: 6, lit: '#fff0a0' }),
    adentro(
      [m - 42, m, m + 42].map((x) => c.hangingLamp(x, 60, 80, '#2f8a5a')),
      // La mesa: el paño, las bolas y las patas torneadas.
      [[-40, '#ffffff'], [-20, '#e8372f'], [-6, '#ffd23f'], [14, '#3f6fc8'], [34, '#8a3fb0'], [46, '#ff8a3a']].map(([d, col], i) => ({ d: blob(m + d, 34 + (i % 2) * 3.4, 3.4), color: hex(col), tall: 12, bevel: 2, skin: 0, shine: 1, cast: 2 })), pieza(pts([m - 58, 30], [m + 58, 30], [m + 48, 42], [m - 48, 42]), '#3fae6a', 8, { skin: 0.4 }),
      { d: rect(m - 64, 21, m + 64, 30, 2), color: wood('#8a4a26', 20233, { across: true }), tall: 10, bevel: 2, skin: 0.3, shine: 0.5, cast: 3 }, [m - 52, m + 52].map((x, i) => liso(pts([x - 5, 22], [x + 5, 22], [x + 2.6, 10], [x - 2.6, 10]), '#6a3418', 7, 20235 + i)),
      // Los tacos, en su lugar.
      [m - 66, m - 60, m + 60, m + 66].map((x, i) => [pieza(rod(x, 40, x, 58, 1.1), ['#2b2730', '#7a2f24'][i % 2], 7), pieza(rod(x, 56, x, 74, 0.8), '#f0c890', 6)]),
      fondo(rect(x0, 10, x1, 80, 0.8), '#7a4a34', '#ffe0a0', 12, 76),
    ),
    marco(x0, 10, x1, 80, '#ffe9c0', 20237), door(32, 34, 62, '#7a2f24', { leaves: 2, transom: 10, trim: '#ffe9c0', seed: 20239 }), wallLamp(56, 88, -1),
    // Dos bolas enormes en la punta del frente.
    [[28, '#e8372f', '3'], [258, '#ffd23f', '1']].map(([x, col], i) => [{ d: blob(x, 112, 4.4), color: hex('#ffffff'), tall: 13, bevel: 0.8, skin: 0 }, { d: blob(x, 112, 11), color: painted(col, 20241 + i, { damp: 0 }), tall: 8, bevel: 6, skin: 0, shine: 1, cast: 4 }]),
    f.cornice(0, W, 126, '#ffe9c0', { seed: 20243 }), plinth(0, W, 9, '#2f6a4c', { seed: 20245 }), wall(0, W, FULL, '#5fa382', { seed: 20247, damp: 0.2 }),
  ], { lamps: [{ x: m, up: 46, r: 74, k: 0.85 }, { x: 56, up: 90, r: 22, k: 0.9 }] });
}

/** La biblioteca: los libros gigantes son las columnas, y la puerta queda entre dos. */
function biblioteca() {
  const W = 290;
  const m = W / 2;
  const chicos = (x0, x1, u, i) => { const out = []; let x = x0; for (let k = 0; x < x1 - 4; k++) { const w = 4 + 3 * hash(k, i, 20251); out.push(lomo(x + w / 2, u, w - 0.5, 11 + 6 * hash(k, i, 20252), VIVOS[Math.floor(hash(k, i, 20253) * 8)], k, 5)); x += w; } return out; };
  return casa(W, '#e8d8b0', FULL, [
    f.sign(m - 76, m + 76, 95, 111, 'BIBLIOTECA', { bg: '#fffaf0', fg: '#7a2f4a', edge: '#7a2f4a', cap: 12, seed: 20255, out: 9, lit: '#ffffff' }),
    [[14, '#d8432f'], [m - 40, '#2f7a8a'], [m + 40, '#8a5fc0'], [W - 14, '#e8a02e']].map(([x, col], i) => lomo(x, 6, 22, 86, col, i + 40, 8)),
    escalera(m - 28, m + 28, 2, 4, '#e8dcc4', 20257), door(m, 42, 62, '#7a2f4a', { leaves: 2, rise: 16, trim: '#fff8e8', seed: 20259 }),
    [60, W - 60].map((x, i) => [
      adentro([14, 34.6, 55.2].map((u, k) => [chicos(x - 29, x + 29, u, i * 3 + k), pieza(rect(x - 31, u - 2.4, x + 31, u, 0.3), '#a8703a', 9)]), fondo(rect(x - 31, 11, x + 31, 78, 0.6), '#a86a3a', '#ffe9c0', 12, 74)), marco(x - 31, 11, x + 31, 78, '#fff8e8', 20261 + i, 4),
    ]),
    pieza(f.star(m, 124, 6), ORO, 8, { shine: 0.8 }), { d: pts([m - 86, 113], [m + 86, 113], [m, 138]), color: painted('#fff8e8', 20265, { damp: 0 }), tall: 5, bevel: 2, skin: 0.4, cast: 5 },
    molding(0, W, [[111, 115, 3]], '#fff8e8', { seed: 20267, cast: 4 }), plinth(0, W, 9, '#c8b080', { seed: 20269 }), wall(0, W, 113, '#f4e4bc', { seed: 20271, damp: 0.15 }), cielo(W, 20273),
  ], { lamps: [{ x: 60, up: 44, r: 36, k: 0.7 }, { x: W - 60, up: 44, r: 36, k: 0.7 }] });
}

/** La casa de las serpentinas: el balcón del corso, con antifaces y papelitos por todos lados. */
function serpentinas() {
  const W = 270;
  const m = 92;
  const tira = (x, u0, u1, color, i) => ({ d: join(0, ...Array.from({ length: 14 }, (_, k) => { const g = (j) => [x + 3.2 * Math.sin(j * 1.15 + i), lerp(u0, u1, j / 14)]; return rod(...g(k), ...g(k + 1), 1); })), color: hex(color), tall: 13, bevel: 0.8, skin: 0, cast: 2 });
  const antifaz = (x, u, s, color, i) => [
    pieza(join(0, blob(x - 5 * s, u, 2.6 * s, 1.9 * s), blob(x + 5 * s, u, 2.6 * s, 1.9 * s)), NEGRO, 10, { bevel: 0.5 }), liso(join(1.2 * s, blob(x - 5.4 * s, u, 6 * s, 4.6 * s), blob(x + 5.4 * s, u, 6 * s, 4.6 * s)), color, 8, 20281 + i, { shine: 0.6 }),
    ...[-1, 0, 1].map((d, k) => pieza(rod(x + d * 3 * s, u + 4 * s, x + d * 7 * s, u + 12 * s, 1.5 * s), VIVOS[(i * 3 + k * 2) % 8], 6)),
  ];
  return casa(W, '#f0a8c0', FULL, [
    tira(m - 44, 84, 50, '#ffe14d', 0), tira(m - 26, 84, 42, '#3fa8a0', 2), tira(m + 8, 84, 48, '#8a5fc0', 1), tira(m + 30, 84, 38, '#ff7a3a', 3), tira(m + 48, 84, 54, '#ffffff', 4),
    f.balustrade(m - 56, m + 56, 82, '#ffffff', { seed: 20291, h: 12, posts: 3 }), f.slab(m - 59, m + 59, 77, '#ffffff', { seed: 20292 }), [m - 28, m + 28].map((x, i) => windowAt(x, 84, 26, 32, { trim: '#ffffff', frame: '#7a3a8a', shutter: '#7a3a8a', seed: 20293 + i })),
    banderines(0, 128, 135, 128, 12, 2, 6), banderines(135, 128, W, 128, 12, 5, 6),
    door(m, 34, 62, '#7a3a8a', { leaves: 2, transom: 10, trim: '#ffffff', seed: 20295 }), [m - 38, m + 38].map((x, i) => windowAt(x, 24, 22, 38, { trim: '#ffffff', frame: '#7a3a8a', bars: { step: 5 }, seed: 20297 + i })),
    // A la derecha, abajo, pared libre.
    antifaz(216, 104, 1.5, '#3fa8a0', 1), wallLamp(164, 58, 1),
    ...Array.from({ length: 26 }, (_, i) => pieza(blob(150 + hash(i, 1, 20299) * 112, 82 + hash(i, 2, 20299) * 36, 1.5), VIVOS[i % 8], 5, { bevel: 0.7 })),
    f.cornice(0, W, 129, '#ffffff', { seed: 20301 }), plinth(0, W, 9, '#c87a94', { seed: 20303 }), wall(0, W, FULL, '#f8bcd0', { seed: 20305, damp: 0.2 }),
  ], { lamps: [{ x: 164, up: 60, r: 24, k: 0.9 }] });
}

/** La fábrica de bombos: dos bombos enormes hacen de ventana, y por la cinta salen los chiquitos. */
function fabricaBombos() {
  const W = 292;
  return casa(W, '#5a78b8', 124, [
    f.sign(52, 240, 101, 117, 'FÁBRICA DE BOMBOS', { bg: '#ffcf2e', fg: '#24386a', edge: '#ffffff', cap: 9.8, seed: 20311, out: 7, lit: '#fff6b0' }),
    [[50, '#d8342f'], [242, '#2f9a5a']].map(([x, col], i) => [bombo(x, 52, 34, col, 10 + i, true), [-1, 1].map((d) => liso(rect(x + d * 24 - 4, -2, x + d * 24 + 4, 24, 1), '#3a4a7a', 5, 20313 + i * 2 + (d + 1) / 2))]),
    adentro(
      [108, 130, 152, 174].map((x, i) => bombo(x + 5, 31.6, 7.6, VIVOS[(i * 3 + 2) % 8], 14 + i, true)), liso(rect(100, 18, 192, 23, 2), '#3a3f54', 9, 20317), [106, 126, 146, 166, 186].map((x) => pieza(blob(x, 20.4, 1.6), '#c8ccd8', 12, { shine: 0.8 })), [112, 180].map((x) => pieza(rect(x - 2, 6, x + 2, 19, 0.4), '#5a6078', 6)),
      c.hangingLamp(128, 66, 84, '#e8372f'), c.hangingLamp(164, 66, 84, '#e8372f'), fondo(rect(100, 6, 192, 84, 0.8), '#c88a4a', '#fff0c0', 10, 78),
    ),
    marco(100, 6, 192, 84, '#ffffff', 20319),
    f.chimney(20, 124, 14), molding(0, W, [[120, 126, 3.2], [94, 96, 2]], '#ffffff', { seed: 20321, cast: 4 }), plinth(0, W, 9, '#3f5a94', { seed: 20323 }), wall(0, W, 123, '#7090cc', { seed: 20325, damp: 0.2 }), cielo(W, 20327),
  ], { lamps: [{ x: 146, up: 46, r: 50, k: 0.8 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: ['#5a2a7a', '#ffffff'], front: '#5a2a7a', panes: 1 };

/** Máquinas de escribir, de todos los colores. */
const maquinas = () => local({
  ...BASE, w: 208, wall: '#8ac8c0', seed: 20340, name: 'MÁQUINAS', board: { bg: '#24303a', fg: '#ffffff', edge: '#ff7a5a', cap: 11.4, lit: '#ffffff' }, stripes: ['#ff7a5a', '#ffffff'], front: '#2f5a6a', back: '#fff4e4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); return adentro(
    [0.21, 0.76].map((k, i) => maquina(X(k), u0 + 33, 0.76, ['#ff7a5a', '#ffcf3a'][i], i + 1)), c.board(x0, x1, u0 + 33, '#8a5a34'), [0.2, 0.75].map((k, i) => maquina(X(k), u0, 0.8, ['#5a8ad8', '#e87ab0'][i], i + 3)),
  ); },
});
/** Lentejuelas: rollos de tela que brilla, flecos y una galera. */
const lentejuelas = () => local({
  ...BASE, w: 204, wall: '#c0a0e8', seed: 20360, name: 'LENTEJUELAS', board: { bg: '#e8308a', fg: '#ffffff', edge: '#ffe14d', cap: 10.6, lit: '#ffffff' }, stripes: ['#e8308a', '#ffe14d'], front: '#6a2a8a', back: '#fff0fa', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const tela = (x, w, a, b, i) => ({ d: rect(x - w, u0, x + w, u0 + 60, 1), color: (px, y) => { const [p, q] = [((px % 3.2) + 3.2) % 3.2 - 1.6, (((y + (Math.floor(px / 3.2) % 2) * 1.6) % 3.2) + 3.2) % 3.2 - 1.6]; const r = hash(Math.floor(px / 3.2), Math.floor(y / 3.2), i); return Math.hypot(p, q) < 1.3 ? mixColor(hex(a), hex('#ffffff'), r > 0.8 ? 0.8 : r * 0.3) : hex(b); }, tall: 5, bevel: 1.4, skin: 0.4, shine: 0.7, cast: 3 });
    return adentro(
      galera(X(0.5), u0 + 20, 1.3, '#2b2f6a', 6), liso(rect(X(0.5) - 11, u0, X(0.5) + 11, u0 + 20, 1), '#ffffff', 7, 20361),
      [[0.12, '#e8372f', '#a81f2a'], [0.28, '#ffcf2e', '#d89a1e'], [0.73, '#3fb8c8', '#24808a'], [0.89, '#8a4fd8', '#5a2a9a']].map(([k, a, b], i) => tela(X(k), 7.4, a, b, i)), pieza(rod(x0, u0 + 61, x1, u0 + 61, 1.2), '#c8ccd8', 8, { shine: 0.8 }),
    ); },
});
/** Todo para el corso: espuma, papelitos, serpentinas y pomos. */
const carnaval = () => local({
  ...BASE, w: 202, wall: '#ffd070', seed: 20380, name: 'CARNAVAL', board: { bg: '#2f62b8', fg: '#ffe14d', edge: '#ffffff', cap: 12, lit: '#fff0a0' }, stripes: ['#2f62b8', '#ffe14d'], front: '#24488a', back: '#fffbe8',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const espuma = (x, u, color, i) => [pieza(f.star(x, u + 9, 3.2), '#ffffff', 10), { d: blob(x + 1, u + 27, 4.6, 3.4), color: hex('#ffffff'), tall: 9, bevel: 2, skin: 0.6 }, pieza(rect(x - 2.4, u + 19, x + 2.4, u + 24, 0.8), '#ffffff', 8), liso(rect(x - 5, u, x + 5, u + 20, 2), color, 6, 20381 + i, { bevel: 2.4, shine: 0.8 })];
    const rollo = (x, u, r, color) => ({ d: blob(x, u, r), color: (px, y) => (Math.sin(Math.hypot(px - x, H - y - u) * 2.6) > 0 ? hex(color) : hex('#ffffff')), tall: 7, bevel: 1.4, skin: 0.2, cast: 2 });
    return adentro(
      [0.1, 0.27, 0.44, 0.61, 0.78, 0.93].map((k, i) => espuma(X(k), u0 + 32, VIVOS[(i * 3) % 8], i)), c.board(x0, x1, u0 + 32, '#3f8fc0'),
      [0.1, 0.25, 0.175].map((k, i) => rollo(X(k), u0 + 6 + (i === 2 ? 10.4 : 0), 6, VIVOS[i * 2])),
      // La bolsa de papelitos.
      ...Array.from({ length: 22 }, (_, i) => pieza(blob(X(0.56) - 12 + hash(i, 1, 20391) * 24, u0 + 15 + hash(i, 2, 20391) * 7, 1.5), VIVOS[i % 8], 9, { bevel: 0.6 })), liso(pts([X(0.56) - 15, u0], [X(0.56) + 15, u0], [X(0.56) + 13, u0 + 17], [X(0.56) - 13, u0 + 17]), '#ff7ab0', 7, 20393), galera(X(0.87), u0 + 1, 1.05, '#d8342f', 8),
    ); },
});
/** La casa de fotos: la cámara de fuelle y los retratos. */
const fotografia = () => local({
  ...BASE, w: 200, wall: '#e8a088', seed: 20400, name: 'FOTOS', board: { bg: '#2b2730', fg: '#ffffff', edge: '#ffcf4a', cap: 12.6, lit: '#ffffff' }, stripes: ['#2b2730', '#ffffff'], front: '#3a3444', back: '#fdf4e8', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.5);
    const cara = (x, u, pelo, piel, ropa, i) => [pieza(join(0, blob(x - 1.9, u + 0.6, 0.7), blob(x + 1.9, u + 0.6, 0.7)), NEGRO, 12, { bevel: 0.3 }), pieza(blob(x, u, 4.6, 5), piel, 10, { bevel: 1.6 }), pieza(blob(x, u + 2.6, 6, 5), pelo, 9, { skin: 0.6 }), pieza(blob(x, u - 9, 8, 5), ropa, 9), fondo(rect(x - 10, u - 10, x + 10, u + 12, 0.4), '#a8c8d8', '#f4f8f8', u - 10, u + 12), liso(rect(x - 12.4, u - 12.4, x + 12.4, u + 14.4, 0.8), ['#c98d4e', '#7a4426', '#e0ad45', '#5a6a8a'][i], 7, 20401 + i, { cast: 3 })];
    return adentro(
      cara(X(0.13), u0 + 46, '#5a2f22', '#f0b48a', '#e8372f', 0), cara(X(0.87), u0 + 46, '#e8e4ea', '#c98a62', '#3f8fc0', 1), cara(X(0.13), u0 + 14, '#24181c', '#8a5638', '#ffcf2e', 2), cara(X(0.87), u0 + 14, '#c8702a', '#f0c4a4', '#4fae6a', 3),
      // La cámara, en su trípode.
      { d: blob(m, u0 + 44, 5), color: (x, y) => (Math.hypot(x - m + 1.6, H - y - u0 - 45.6) < 1.4 ? hex('#ffffff') : hex('#4a7ab0')), tall: 13, bevel: 2, skin: 0, shine: 1 }, { d: blob(m, u0 + 44, 7.4), color: hex(ORO), tall: 11, bevel: 1.6, skin: 0, shine: 0.8 }, { d: rect(m - 12, u0 + 34, m + 12, u0 + 55, 1.4), color: wood('#a8623a', 20407), tall: 9, bevel: 1.6, skin: 0.3, cast: 3 }, { d: rect(m - 15, u0 + 31, m + 15, u0 + 58, 1), color: (x) => (Math.sin(x * 2.2) > 0 ? hex('#3a2f40') : hex('#5a4a60')), tall: 6, bevel: 1.2, skin: 0.2 },
      pieza(join(0, rod(m, u0 + 32, m - 13, u0, 1.4), rod(m, u0 + 32, m + 13, u0, 1.4), rod(m, u0 + 32, m, u0 + 2, 1.4)), '#8a5a34', 5),
    ); },
});
/** Los marcos: cuadros torcidos, uno de un perro muy serio. */
const marcos = () => local({
  ...BASE, w: 206, wall: '#a8c890', seed: 20420, name: 'MARCOS', board: { bg: '#a8623a', fg: '#fff4d8', edge: ORO, cap: 12, lit: '#fff0c0' }, stripes: ['#c86a4a', '#fff4d8'], front: '#7a4426', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); return adentro(
    c.painting(X(0.02), u0 + 32, X(0.3), u0 + 60, c.landscape('#8ad0f0', '#4fae6a')), c.painting(X(0.37), u0 + 26, X(0.65), u0 + 61, c.dogPortrait, '#e0ad45'), c.painting(X(0.72), u0 + 34, X(0.98), u0 + 60, c.landscape('#ffb08a', '#8a5fc0', '#ffffff'), '#7a4426'),
    // Los marcos vacíos, apilados.
    [0.14, 0.82].map((k, i) => [0, 1, 2].map((j) => { const [x, w, h] = [X(k) + j * 3, 14 - j * 1.6, 25 - j * 3]; return { d: ring(rect(x - w, u0, x + w, u0 + h, 0.8), rect(x - w + 3.4, u0 + 3.4, x + w - 3.4, u0 + h - 3.4, 0.4)), color: painted([ORO, '#c84a3a', '#3f8fc0', '#7a4426', '#ffffff', '#4fae6a'][i * 3 + j], 20421 + i * 3 + j, { damp: 0 }), tall: 9 - j * 2, bevel: 1.2, skin: 0.2, shine: 0.5, cast: 2 }; })),
  ); },
});
/** Cactus de todas las formas, con flores en la cabeza. */
const cactus = () => local({
  ...BASE, w: 198, wall: '#f4b890', seed: 20440, name: 'CACTUS', board: { bg: '#2f7a4a', fg: '#ffffff', edge: '#ffb0c8', cap: 12.4, lit: '#e8ffe0' }, stripes: ['#3f9a5a', '#ffe9c8'], front: '#2f6a44', back: '#fff8e8', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const maceta = (x, u, s, i) => liso(pts([x - 6 * s, u + 9 * s], [x + 6 * s, u + 9 * s], [x + 4.4 * s, u], [x - 4.4 * s, u]), ['#d8703a', '#3f8fc0', '#e8567a', '#ffcf3a', '#8a5fc0'][i % 5], 8, 20441 + i, { bevel: 1.6 });
    const verde = (d, i) => ({ d, color: (x, y) => mixColor(hex(['#4f9a4a', '#3f8a5a', '#6aae4a'][i % 3]), hex('#c8f0a0'), Math.sin(x * 2) > 0.7 ? 0.5 : 0), tall: 6, bevel: 2.4, skin: 0.4, cast: 2 });
    const flor = (x, u, color) => [pieza(blob(x, u, 1.4), '#ffe14d', 12), pieza(join(0, ...[0, 1, 2, 3, 4].map((k) => blob(x + 2.4 * Math.cos((k * TAU) / 5), u + 2.4 * Math.sin((k * TAU) / 5), 1.8))), color, 10)];
    const alto = (x, u, s, i) => [flor(x, u + 32 * s, ['#ff6a9a', '#ffffff'][i % 2]), maceta(x, u, s, i), verde(join(1.2 * s, rod(x, u + 8 * s, x, u + 28 * s, 4 * s), rod(x - 4 * s, u + 15 * s, x - 9 * s, u + 16 * s, 2 * s), rod(x - 9 * s, u + 16 * s, x - 9 * s, u + 23 * s, 2 * s), rod(x + 4 * s, u + 18 * s, x + 9 * s, u + 19 * s, 2 * s), rod(x + 9 * s, u + 19 * s, x + 9 * s, u + 26 * s, 2 * s)), i)];
    const redondo = (x, u, s, i) => [flor(x, u + 20 * s, ['#ff8a3a', '#e85ab0', '#ffe9f4'][i % 3]), maceta(x, u, s, i + 1), verde(blob(x, u + 13.4 * s, 7 * s, 6.4 * s), i)];
    return adentro(alto(X(0.5), u0, 1.7, 0), alto(X(0.12), u0 + 33, 0.76, 1), redondo(X(0.3), u0 + 33, 1, 0), redondo(X(0.72), u0 + 33, 1, 1), alto(X(0.9), u0 + 33, 0.76, 2), c.board(X(0.01), X(0.34), u0 + 33, '#a8703a'), c.board(X(0.66), X(0.99), u0 + 33, '#a8703a'), redondo(X(0.12), u0, 1.15, 2), redondo(X(0.88), u0, 1.15, 4));
  },
});
/** Los yuyos: cajoncitos, frascos y ramitos colgados. */
const yuyos = () => local({
  ...BASE, w: 200, wall: '#d8c888', seed: 20460, name: 'YUYOS', board: { bg: '#4a6a2a', fg: '#fff4c0', edge: '#e0b86a', cap: 12.4, lit: '#f4ffc0' }, stripes: ['#6a8a3a', '#fff8e0'], front: '#5a4424', back: '#fffae4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); return adentro(
    [0.09, 0.26, 0.43, 0.6, 0.77, 0.93].map((k, i) => { const x = X(k); return [pieza(rect(x - 2, u0 + 54, x + 2, u0 + 56.4, 0.4), '#e8372f', 10), { d: join(0.4, ...[-2, -1, 0, 1, 2].map((d) => rod(x, u0 + 55, x + d * 2.6, u0 + 43, 1.3)), ...[-2, 0, 2].map((d) => blob(x + d * 2, u0 + 43.4, 2.4))), color: hex(['#5a9a3a', '#8a6ac0', '#a8b83a', '#4a8a5a', '#e8a03a', '#7ab04a'][i]), tall: 7, bevel: 1.2, skin: 0.8, cast: 2 }, pieza(rod(x, u0 + 56, x, u0 + 62, 0.4), '#c98d4e', 5)]; }),
    c.row(x0, x1, u0 + 24, [c.jar(['#7a9a3a', '#4f7a2a'], '#8a5a34'), c.jar(['#c88a3a', '#e8b86a'], '#8a5a34'), c.jar(['#8a5fc0', '#b89ae0'], '#8a5a34'), c.jar(['#d85a4a', '#f0a090'], '#8a5a34')], 20461), c.board(x0, x1, u0 + 24, '#8a5a34'),
    [0, 1].map((r) => Array.from({ length: 6 }, (_, i) => { const w = (x1 - x0) / 6; const x = x0 + (i + 0.5) * w; return [pieza(blob(x, u0 + 5 + r * 10.4, 1.3), ORO, 11, { shine: 0.8 }), { d: rect(x - w / 2 + 0.6, u0 + 0.4 + r * 10.4, x + w / 2 - 0.6, u0 + 10 + r * 10.4, 0.8), color: wood(['#c98d4e', '#b87a40'][(i + r) % 2], 20463 + i + r * 6, { across: true }), tall: 7, bevel: 1.4, skin: 0.3, cast: 2 }]; })),
  ); },
});

// ================================================================== murales

/** La murga: cuatro que saltan con las patadas al aire, y el bombo. */
function paredonMurga() {
  const W = 256;
  const top = 96;
  const salta = (x, u, s, traje, vivo, piel, d, i) => {
    const p = (a, b) => [x + d * a * s, u + b * s];
    const r = (a, b, a1, b1, w) => rod(...p(a, b), ...p(a1, b1), w * s);
    return [
      firme(pintado(join(0, blob(...p(1.4, 31), 0.8 * s), blob(...p(4.6, 31), 0.8 * s)), NEGRO, 20471 + i)), firme(pintado(join(0, rect(x + (d > 0 ? -2.4 : -7.6) * s, u + 35 * s, x + (d > 0 ? 7.6 : 2.4) * s, u + 44 * s, 0.6), rod(...p(-5, 35.6), ...p(10, 35.6), 1 * s)), vivo, 20481 + i)), firme(pintado(blob(...p(2.6, 31), 5 * s), piel, 20491 + i)),
      firme(pintado(join(0, r(1, 24, 1, 14, 0.8), blob(...p(-15, 33.6), 1.9 * s), blob(...p(14, 34), 1.9 * s)), '#ffffff', 20501 + i)), firme(pintado(join(0.6 * s, pts(p(-4, 26), p(5, 26), p(7, 10), p(-9, 8)), r(-3, 24, -13, 31, 2.2), r(4, 24, 12, 31.6, 2.2)), traje, 20511 + i)),
      firme(pintado(join(0.4 * s, r(-3, 11, -9, 1, 2.3), r(4, 12, 17, 13, 2.3)), lighter(traje, 0.35), 20521 + i)), firme(pintado(join(0, blob(...p(-11, -0.6), 3.4 * s, 1.9 * s), blob(...p(20, 14.6), 2 * s, 3.4 * s)), '#ffffff', 20531 + i)),
    ];
  };
  return casa(W, '#f4a03a', top, [
    ...salta(34, 24, 1.1, '#8a3fb0', '#ffe14d', '#c98a62', 1, 0), ...salta(92, 34, 1.14, '#2f8ac0', '#ff5a8a', '#f0b48a', -1, 1), ...salta(160, 26, 1.1, '#2f9a5a', '#ffe14d', '#8a5638', 1, 2),
    ...bombo(222, 32, 21, '#d8342f', 20).flat(9).map((p, i) => firme({ ...pintado(p.d, '#ffffff', 20541 + i), color: p.color })),
    ...Array.from({ length: 30 }, (_, i) => pintado(blob(6 + hash(i, 1, 20561) * 244, 10 + hash(i, 2, 20561) * 82, 1.4), ['#ffffff', '#d8342f', '#3f6fc8', '#fff0a0'][i % 4], 20562 + i)),
    pintado(rect(0, -3, W, 8, 0), '#7a2f6a', 20593), tabla(-1, top - 1, W + 1, top + 4, '#ffffff', 20595, { cast: 4 }), wall(0, W, top, '#ffb84a', { seed: 20597, rough: 0.8 }),
  ]);
}
/** Los libros que vuelan: salen como pájaros de una valija. */
function paredonLibros() {
  const W = 250;
  const top = 95;
  const vuela = (x, u, s, color, i) => [
    ...[1, -1].map((d, k) => firme(pintado(join(0, ...[0, 1, 2].map((j) => rod(x + d * (3 + j) * s, u + (4 - j * 3) * s, x + d * (13 - j) * s, u + (8.6 - j * 3) * s, 0.5 * s))), '#a89ab0', 20601 + i * 2 + k))), ...[1, -1].map((d, k) => firme(pintado(pts([x, u + 5 * s], [x, u - 7 * s], [x + d * 15 * s, u - 1 * s], [x + d * 15 * s, u + 12 * s]), '#fffaee', 20621 + i * 2 + k))), ...[1, -1].map((d, k) => firme(pintado(pts([x, u + 4 * s], [x, u - 10 * s], [x + d * 17 * s, u - 3.6 * s], [x + d * 17 * s, u + 11 * s]), color, 20641 + i * 2 + k))),
  ];
  return casa(W, '#6ab0d8', top, [
    ...[[88, 30, 0.8], [118, 54, 1], [92, 76, 0.8], [160, 34, 1.1], [168, 74, 1.1], [216, 52, 1.3]].flatMap(([x, u, s], i) => vuela(x, u, s, VIVOS[(i * 3) % 8], i)),
    pintado(join(0, rect(22, 8, 25, 32, 0.4), rect(53, 8, 56, 32, 0.4)), '#ffe0a0', 20661), pintado(rect(12, 6, 66, 32, 3), '#a8522f', 20663), firme(pintado(pts([12, 34], [66, 34], [54, 62], [2, 58]), '#8a3f24', 20665)), firme(pintado(pts([17, 36], [60, 36], [50, 57], [8, 54]), '#ffd890', 20667)),
    pintado(join(3, blob(196, 86, 16, 5), blob(210, 88, 12, 6)), '#ffffff', 20669), pintado(join(3, blob(44, 82, 14, 4.6), blob(56, 84, 10, 5)), '#ffffff', 20671),
    pintado(rect(0, -3, W, 7, 0), '#4f9a6a', 20673), tabla(-1, top - 1, W + 1, top + 4, '#e8372f', 20675, { cast: 4 }), wall(0, W, top, '#8accee', { seed: 20677, rough: 0.8 }),
  ]);
}
/** El paredón del ensayo: ladrillo pintado, con banderines. Con lugar para una cartelera. */
function paredonEnsayo() {
  const W = 206;
  return casa(W, '#d8a05a', 100, [
    molding(0, W, [[95, 101, 3]], '#fff0d0', { seed: 20681, cast: 4 }), bombo(20, 14, 12, '#8a3fb0', 24), bush(W - 16, 6, 16, 9, 20683, { leaves: 40, size: 3, flowers: ['#ff7ab0'], blooms: 5 }),
    { ...plinth(0, W, 8, '#a86a34', { seed: 20685 }), soft: true }, brickWall(0, W, 100, { seed: 20687, colors: ['#e0a864', '#e8b678', '#d09852'], mortar: '#f4dcb0' }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El café de las letras: mesitas, y en cada una un libro y un cortado. */
const esquinaLetras = () => esquina({
  side: 'left', wall: '#e0b088', trim: '#fff6e4', front: '#5a2a24', name: 'CAFÉ Y LETRAS', board: { bg: '#5a2a24', fg: '#ffe9b0', edge: ORO, cap: 9.4, lit: '#fff0b0' }, stripes: ['#a8342f', '#fff6e4'], back: '#ffe8c0', lit: '#ffc878', seed: 20700,
  above: f.cornice(0, 196, 121, '#fff6e4', { seed: 20701 }),
  goods: (x0, x1, u0) => adentro(
    [0.27, 0.73].map((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 46, u0 + 62, '#2f7a62')),
    [0.27, 0.73].map((k, i) => { const x = lerp(x0, x1, k); return [liso(rect(x + 3, u0 + 21, x + 8, u0 + 26, 1), '#ffffff', 10, 20703 + i, { shine: 0.6 }), liso(pts([x - 9, u0 + 21], [x - 1, u0 + 21], [x, u0 + 25], [x - 4.6, u0 + 23.6], [x - 10, u0 + 25]), VIVOS[i * 3], 10, 20705 + i), liso(rect(x - 12, u0 + 18.6, x + 12, u0 + 21, 0.8), '#f4e6cc', 8, 20707 + i), pieza(join(0, rod(x, u0, x, u0 + 19, 1.3), rect(x - 6, u0, x + 6, u0 + 2, 0.8)), NEGRO, 6)]; }), [0.06, 0.5, 0.94].map((k) => c.chair(lerp(x0, x1, k), u0 + 1, 0.86, '#a8623a')),
  ),
});
/** Tinta y papel: un tintero enorme con su pluma, lápices y cuadernos. */
const esquinaTinta = () => esquina({
  side: 'right', wall: '#90a8e0', trim: '#ffffff', front: '#2a3a7a', name: 'TINTA Y PAPEL', board: { bg: '#2a3a7a', fg: '#ffffff', edge: '#ffcf4a', cap: 9.6, lit: '#ffffff' }, stripes: ['#3f5ac0', '#ffffff'], back: '#fffaf0', lit: '#ffe8b0', seed: 20720,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 20721, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const m = lerp(x0, x1, 0.5); return adentro(
    // La pluma y el tintero.
    { d: pts([m + 2, u0 + 24], [m + 12, u0 + 38], [m + 25, u0 + 61], [m + 8, u0 + 50], [m - 1, u0 + 34]), color: (x, y) => (Math.abs((x - m - 2) * 1.62 - (H - y - u0 - 24)) < 1.2 ? hex('#ffffff') : mixColor(hex('#e8372f'), hex('#ff9a6a'), Math.sin((x + y) * 1.6) > 0.4 ? 0.5 : 0)), tall: 9, bevel: 1.6, skin: 0.3, cast: 2 },
    pieza(rect(m - 9, u0 + 7, m + 9, u0 + 14, 0.6), '#ffffff', 12), liso(rect(m - 6.4, u0 + 19, m + 6.4, u0 + 26, 1), '#3a4a8a', 7, 20723, { shine: 0.9 }), { d: rect(m - 14, u0, m + 14, u0 + 20, 4), color: hex('#2a3a7a'), tall: 9, bevel: 4, skin: 0, shine: 1, cast: 3 },
    [0.13, 0.87].map((k, j) => { const x = lerp(x0, x1, k); return [Array.from({ length: 5 }, (_, i) => pieza(rod(x - 6 + i * 3, u0 + 42, x - 9 + i * 4.5, u0 + 57, 1.2), VIVOS[(i + j * 3) % 8], 7)), liso(rect(x - 8, u0 + 34, x + 8, u0 + 46, 1), ['#ffcf4a', '#ff8aa8'][j], 9, 20725 + j), c.board(x - 13, x + 13, u0 + 33.6, '#8a5a34'), Array.from({ length: 4 }, (_, i) => liso(rect(x - 12 + (i % 2), u0 + i * 6.4, x + 12 - (i % 2) * 2, u0 + 5.8 + i * 6.4, 0.8), VIVOS[(i * 3 + j) % 8], 7, 20729 + i + j * 4))]; }),
  ); },
});

export const BOEDO = {
  'taller-murga': tallerMurga,
  radioteatro,
  'casa-libro': libroAbierto,
  'patio-esculturas': esculturas,
  billares,
  biblioteca,
  'casa-serpentinas': serpentinas,
  'fabrica-bombos': fabricaBombos,
  'maquinas-escribir': maquinas,
  lentejuelas,
  carnaval,
  fotografia,
  marcos,
  cactus,
  yuyos,
  'paredon-murga': paredonMurga,
  'paredon-libros': paredonLibros,
  'paredon-ensayo': paredonEnsayo,
  'esquina-letras': esquinaLetras,
  'esquina-tinta': esquinaTinta,
};
