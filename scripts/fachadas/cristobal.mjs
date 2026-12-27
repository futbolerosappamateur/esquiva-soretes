// Las casas de San Cristóbal: el salón de la milonga, la sodería, la tornería, la imprenta, el cuartel
// de bomberos, el cine del barrio, la casa del zaguán y la plaza de las hamacas; los negocios, los
// murales y las dos esquinas. Se arman igual que las demás (ver casas.mjs).
// Todo inventado: ni marcas, ni escudos, ni edificios copiados.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { lamparas } from './nicolas.mjs';
import { arch, blob, brickWall, bush, darker, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const [ORO, CREMA, BORDO, AZUL, VERDE, ROJO] = ['#e0ad45', '#f7ecd2', '#7a2438', '#2f5f96', '#2f7a62', '#d8432f'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));

// ================================================================== lo que se repite

/** Un sifón de soda, con su cabeza de plomo y las burbujas. */
const sifon = (x, u, s, color = '#8fd8e8', tall = 5) => [
  { d: join(0, ...[[-1.6, 5], [1.4, 8], [-0.4, 11], [1.9, 3.4]].map(([a, b]) => blob(x + a * s, u + b * s, 0.7 * s))), color: hex('#ffffff'), tall: tall + 1.4, bevel: 0.4, skin: 0, shine: 0.6 },
  { d: blob(x - 2.6 * s, u + 7 * s, 0.7 * s, 4.4 * s), color: lighter(color, 0.75), tall: tall + 1, bevel: 0.5, skin: 0 },
  { d: join(0.4 * s, rect(x - 2.2 * s, u + 17 * s, x + 2.2 * s, u + 21.4 * s, 0.8 * s), rod(x + 1 * s, u + 20.4 * s, x + 6.4 * s, u + 20 * s, 1 * s), rod(x + 6.4 * s, u + 20 * s, x + 6.8 * s, u + 16.8 * s, 0.9 * s), rod(x - 1 * s, u + 22 * s, x - 6 * s, u + 19.4 * s, 0.9 * s)), color: hex('#d9dee6'), tall: tall + 0.6, bevel: 0.9 * s, skin: 0, shine: 0.8, cast: 2 },
  { d: join(1.4 * s, rect(x - 4.4 * s, u, x + 4.4 * s, u + 12 * s, 1.6 * s), rect(x - 1.8 * s, u + 11 * s, x + 1.8 * s, u + 18 * s, 0.6 * s)), color: (px, y) => mixColor(rgb(color), lighter(color, 0.45), smooth(3 * s, -3 * s, px - x)), tall, bevel: 2 * s, skin: 0.1, shine: 0.8, cast: 2 },
];
/** Un cajón de madera con sus sifones asomados. */
const cajonSifones = (x, u, colores, i = 0) => [
  { d: join(0, rect(x, u, x + 34, u + 4.4, 0.5), rect(x, u + 6, x + 34, u + 10, 0.5), rect(x, u, x + 2.4, u + 11, 0.5), rect(x + 31.6, u, x + 34, u + 11, 0.5)), color: wood('#c98d4e', 13900 + i, { across: true }), tall: 9, bevel: 1, skin: 0.5, cast: 3 },
  { d: rect(x + 1, u, x + 33, u + 10, 0.4), color: hex('#6a4528'), tall: 2, bevel: 0.5, skin: 0.3 },
  ...colores.map((color, k) => sifon(x + 6.4 + k * 10.6, u + 4, 1, color, 4)),
];
/** Un engranaje: `n` dientes y el agujero del medio. */
const dientes = (x, u, r, n, turn = 0) => within((px, y) => {
  const [a, b] = [px - x, H - y - u];
  return r * (0.9 + 0.1 * clamp(2.6 * Math.cos((Math.atan2(b, a) + turn) * n), -1, 1)) - Math.hypot(a, b);
}, [x - r, Y(u + r), x + r, Y(u - r)]);
const engranaje = (x, u, r, n, color, { turn = 0, tall = 5, seed = 1 } = {}) => [
  { d: blob(x, u, r * 0.17), color: hex('#3a3440'), tall: tall + 1.4, bevel: 0.6, skin: 0 },
  { d: ring(blob(x, u, r * 0.36), blob(x, u, r * 0.18)), color: lighter(color, 0.25), tall: tall + 1.6, bevel: 1, skin: 0.2, shine: 0.6 },
  { d: join(0, ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + turn; return blob(x + r * 0.58 * Math.cos(a), u + r * 0.58 * Math.sin(a), r * 0.13); })), color: darker(color, 0.5), tall: tall + 0.4, bevel: 0.3, skin: 0 },
  { d: dientes(x, u, r, n, turn), color: painted(color, seed, { damp: 0 }), tall, bevel: 1.6, skin: 0.3, shine: 0.5, cast: 3 },
];
/** Un bandoneón de frente, con el fuelle abierto en arco. */
const bandoneon = (x, u, s, abierto = 10, tall = 5, color = '#3a2430') => {
  const caja = (k) => [
    { d: join(0, ...[0, 1, 2].flatMap((i) => [0, 1].map((j) => blob(x + k * (abierto + 3 + j * 3) * s, u + (3 + i * 4) * s, 0.95 * s)))), color: hex('#fff6e4'), tall: tall + 2.2, bevel: 0.4, skin: 0, shine: 0.6 },
    { d: rect(x + k * abierto * s - (k < 0 ? 9 * s : 0), u, x + k * abierto * s + (k > 0 ? 9 * s : 0), u + 14 * s, 1.2 * s), color: wood(color, 13880 + k, { across: true }), tall: tall + 1, bevel: 1.2, skin: 0.2, shine: 0.6, cast: 3 },
  ];
  const n = Math.max(6, Math.round(abierto * 0.9));
  return [
    ...caja(-1), ...caja(1),
    ...Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n) * 2 - 1; const px = x + t * abierto * s; const up = u + 2.4 * s * (1 - t * t); return { d: rect(px - (abierto / n) * s * 0.96, up, px + (abierto / n) * s * 0.96, up + 13.4 * s, 0.6), color: hex(i % 2 ? '#e8483a' : '#ffe6c0'), tall: tall + (i % 2 ? 0.8 : -0.4), bevel: 0.7, skin: 0.3, cast: 1.6 }; }),
  ];
};
/** Una pareja que baila abrazada, vista de afuera: él de traje, ella con la pierna en el aire. */
const pareja = (x, u, s, vestido, dir = 1, { traje = '#2b2838', piel = '#e2a67c', pelo = '#3a2422', tall = 4 } = {}) => {
  const P = (a, b) => [x + dir * a * s, u + b * s];
  const r = (a, b, a1, b1, w) => rod(...P(a, b), ...P(a1, b1), w * s);
  const o = (a, b, w, h = w) => blob(...P(a, b), w * s, h * s);
  return [
    { d: join(0, o(-3.4, 37.6, 3.4, 2.2), r(-6.4, 36.4, -0.6, 36, 0.8)), color: rgb(traje), tall: tall + 2.4, bevel: 0.8, skin: 0.2 },
    { d: join(0, o(4.2, 34.6, 3.3, 3), o(7.2, 34.6, 1.8)), color: rgb(pelo), tall: tall + 1, bevel: 1.4, skin: 0.4 },
    { d: join(0, o(-3, 33.6, 3, 3.4), o(2.6, 32.2, 2.7, 3.1)), color: rgb(piel), tall: tall + 1.6, bevel: 1.6, skin: 0.4 },
    { d: join(0.4, r(-3, 26, 5.6, 23.4, 1.5)), color: rgb(traje), tall: tall + 2.4, bevel: 1, skin: 0.3 },
    { d: join(0, r(3, 26.6, -4, 28.6, 1.1), r(1, 25, -10, 29, 1.2), r(6, 12, 13, 13.4, 1.4), r(4, 11, 3, 2, 1.3)), color: rgb(piel), tall: tall + 0.8, bevel: 0.9, skin: 0.3 },
    { d: join(0, r(13, 13.4, 14.4, 16.4, 1.1), r(1.6, 1, 4.4, 1, 1)), color: rgb('#e8b23a'), tall: tall + 1, bevel: 0.6, skin: 0.1, shine: 0.6 },
    { d: join(1.2 * s, r(3.6, 28, 4, 20, 3.1), within(both(pts(P(1, 20), P(7, 20), P(10.6, 9), P(-1.4, 7)), pts(P(-4, 22), P(12, 22), P(12, 5), P(-4, 5))), pts(P(1, 20), P(7, 20), P(10.6, 9), P(-1.4, 7)).in)), color: rgb(vestido), tall, bevel: 2, skin: 0.4, shine: 0.2, cast: 2 },
    { d: join(0.8 * s, r(-3.4, 28, -3.4, 17, 4), r(-4.4, 17, -8.6, 2, 2), r(-2.4, 17, -0.6, 2, 2), r(-8.8, 1, -5.8, 1, 1.1), r(-0.8, 1, 2, 1, 1.1)), color: rgb(traje), tall: tall - 0.6, bevel: 1.8, skin: 0.4, cast: 2 },
  ];
};
/** El mismo dibujo, `du` más arriba. */
const subir = (d, du) => { const g = (x, y) => d(x, y + du); return d.in ? within(g, [d.in[0], d.in[1] - du, d.in[2], d.in[3] - du], d.far) : g; };

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** El salón de la milonga: por los tres ventanales se ve bailar. */
function salon() {
  const W = 272;
  const vent = [[44, 25], [136, 31], [228, 25]];
  const hueco = (x, r, k = 0) => arch(x - r - k, 66 - k, x + r + k, 99 + k, (r + k) * 0.8);
  return casa(W, '#a8485a', FULL, [
    f.sign(62, 210, 44, 59, 'SALÓN DOS POR CUATRO', { bg: '#2b1d2c', fg: '#ffd86a', edge: ORO, cap: 7.6, seed: 13001, out: 7, lit: '#ffe58a' }),
    lamparas(66, 206, 41.4, 17, 1.4),
    vent.flatMap(([x, r], i) => [
      { d: ring(hueco(x, r, 4.4), hueco(x, r)), color: painted('#f7e6c4', 13011 + i, { damp: 0.1 }), tall: 5, bevel: 1.8, skin: 0.5, cast: 4 },
      adentro(
        pareja(x + (i === 1 ? -11 : 0), 68, i === 1 ? 0.92 : 0.98, ['#e8483a', '#f2b62e', '#3fa8a0'][i], i === 2 ? -1 : 1),
        i === 1 ? pareja(x + 14, 68, 0.88, '#8a5fc0', -1, { traje: '#5a4a3a', pelo: '#d8a04a' }) : [],
        { d: rect(x - r, 65, x + r, 69, 0.3), color: wood('#b0703a', 13021 + i, { across: true }), tall: 2, bevel: 0.6, skin: 0.4 },
        { d: hueco(x, r), color: (px, y) => mixColor(hex('#ffd890'), hex('#d87a4a'), smooth(66, 118, H - y)), h: () => -1.6, flat: true, skin: 0.2 },
      ),
      baranda(x - r - 4, x + r + 4, 62, 13031 + i),
    ]),
    door(136, 40, 34, BORDO, { leaves: 2, trim: '#f7e6c4', seed: 13041 }),
    [32, 82, 190, 240].map((x, i) => windowAt(x, 18, 24, 27, { trim: '#f7e6c4', frame: '#4a2030', lace: true, seed: 13043 + i })),
    wallLamp(107, 28, 1), wallLamp(165, 28, -1),
    f.cornice(0, W, 124, '#f7e6c4', { seed: 13051 }),
    plinth(0, W, 13, '#5a2a3a', { seed: 13053 }),
    wall(0, W, FULL, '#b04e60', { seed: 13055, damp: 0.15 }),
  ], { lamps: [{ x: 107, up: 30, r: 26, k: 0.9 }, { x: 165, up: 30, r: 26, k: 0.9 }] });
}
/** Baranda de fierro con su piso. */
function baranda(x0, x1, u, seed) {
  const n = Math.round((x1 - x0) / 4.6);
  return [
    { d: join(0, rod(x0, u + 13, x1, u + 13, 0.9), ...Array.from({ length: n + 1 }, (_, k) => rod(lerp(x0, x1, k / n), u, lerp(x0, x1, k / n), u + 13, 0.45))), color: hex('#2e2230'), tall: 9, bevel: 0.7, skin: 0.1, cast: 3 },
    { d: rect(x0 - 2, u - 2, x1 + 2, u + 2.4, 0.8), color: painted('#f7e6c4', seed, { damp: 0 }), tall: 8, bevel: 1.4, skin: 0.4, cast: 5 },
  ];
}

/** La sodería: el sifón gigante en el techo y los cajones listos para el reparto. */
function soderia() {
  const W = 256;
  return casa(W, '#7fc4d0', 104, [
    sifon(206, 73, 2.5, '#5fc0dc', 7),
    { d: rect(184, 68, 228, 74, 1), color: painted('#f4f0e4', 13101, { damp: 0 }), tall: 9, bevel: 1.6, skin: 0.4, cast: 5 },
    f.sign(18, 160, 76, 92, 'SODERÍA', { bg: '#24608a', fg: '#ffffff', edge: '#ffffff', cap: 11, seed: 13103, out: 5, lit: '#e8fbff' }),
    // El portón abierto: cajones apilados y las burbujas pintadas al fondo.
    adentro(
      cajonSifones(26, 1, ['#8fd8e8', '#b8e8b0', '#8fd8e8'], 1), cajonSifones(63, 1, ['#f0c8d8', '#8fd8e8', '#f7e6a0'], 2), cajonSifones(100, 1, ['#b8e8b0', '#8fd8e8', '#f0c8d8'], 3),
      cajonSifones(44, 28, ['#f7e6a0', '#8fd8e8', '#b8e8b0'], 4), cajonSifones(82, 28, ['#8fd8e8', '#f0c8d8', '#8fd8e8'], 5),
      { d: rect(20, 0, 142, 62, 0.4), color: (x, y) => { const k = [Math.floor(x / 13), Math.floor((H - y) / 13)]; const d = Math.hypot((x % 13) - 6.5, ((H - y) % 13) - 6.5); return d < 1.6 + 2.6 * hash(...k, 13105) ? hex('#6fb0cc') : hex('#4a8fb4'); }, h: () => -1.6, flat: true, skin: 0.2 },
    ),
    f.frameAround(20, 142, 62, '#f4f0e4', { seed: 13107, border: 5 }),
    door(176, 22, 46, '#24608a', { trim: '#f4f0e4', seed: 13109 }),
    windowAt(217, 22, 34, 30, { trim: '#f4f0e4', frame: '#24608a', seed: 13111 }),
    // La guarda de ondas.
    pintado(within((x, y) => 3 - Math.abs(H - y - 68 - 2 * Math.sin(x / 5)), [0, Y(74), W, Y(62)]), '#ffffff', 13113),
    molding(0, W, [[98, 104, 3]], '#f4f0e4', { seed: 13115, cast: 4 }),
    plinth(0, W, 11, '#3f7f9a', { seed: 13117 }),
    wall(0, W, 104, '#86cad6', { seed: 13119 }),
  ]);
}

/** La tornería: techo de dientes de sierra, el torno a la vista y los engranajes de muestra. */
function torneria() {
  const W = 262;
  const sierra = [0, 1, 2].map((i) => [i * (W / 3), (i + 1) * (W / 3)]);
  return casa(W, '#c98a4e', 104, [
    engranaje(46, 82, 17, 12, '#e8a83a', { seed: 13201 }), engranaje(75, 93, 12, 9, '#4f8fb0', { turn: 0.2, seed: 13202 }), engranaje(219, 84, 15, 11, '#d8543a', { turn: 0.1, seed: 13203 }),
    f.sign(90, 200, 75, 90, 'TORNERÍA', { bg: '#2f3a4a', fg: '#ffd86a', edge: '#ffd86a', cap: 10, seed: 13205, out: 5, lit: '#ffe58a' }),
    adentro(
      // El torno, con su rueda y las virutas que saltan.
      { d: join(0, ...[[116, 46], [121, 50], [126, 45], [130, 51], [135, 47], [124, 55]].map(([x, u]) => f.star(x, u, 2.1))), color: hex('#fff2a0'), tall: 10, bevel: 0.4, skin: 0, glow: 0.7 },
      engranaje(92, 40, 9, 9, '#c8d0da', { tall: 7, seed: 13207 }),
      { d: join(0, rod(100, 40, 146, 40, 3), rect(140, 30, 150, 47, 1)), color: hex('#dfe5ee'), tall: 6, bevel: 1.6, skin: 0.1, shine: 0.8 },
      { d: join(0.6, rect(74, 26, 170, 33, 1), rect(78, 28, 92, 52, 1.4), rect(80, 1, 98, 28, 1), rect(148, 1, 164, 28, 1)), color: painted('#3f8a6a', 13209, { damp: 0 }), tall: 5, bevel: 1.6, skin: 0.4, shine: 0.4, cast: 3 },
      c.tools(176, 36), c.tools(38, 40),
      { d: rect(34, 32, 214, 35, 0.4), color: hex('#8a5a34'), tall: 1, bevel: 0.5, skin: 0.3 },
      c.crate(38, 1, 28, 'manzana', 13211, { h: 11, rows: 0 }).slice(0, 5), engranaje(188, 12, 11, 10, '#9aa6b4', { tall: 5, seed: 13213 }), engranaje(206, 8, 7, 8, '#e8a83a', { tall: 6, seed: 13215 }),
      { d: rect(30, 0, 218, 66, 0.4), color: (x, y) => mixColor(hex('#6a5a54'), hex('#d8a878'), smooth(4, 62, H - y)), h: () => -1.6, flat: true, skin: 0.2 },
    ),
    f.frameAround(30, 218, 66, '#5a4a48', { seed: 13217, border: 5 }),
    door(243, 21, 46, '#2f5f7a', { trim: '#f0dcb8', seed: 13219 }),
    sierra.map(([a, b], i) => [
      { d: pts([a + 9, 107], [b - 26, 107], [b - 26, 117], [a + 9, 124]), color: (x, y) => mixColor(hex('#9fd4e0'), hex('#eefbfc'), smooth(0.2, 0.05, Math.abs((((x + H - y) / 24) % 1) - 0.5))), tall: 5, bevel: 0.8, skin: 0, shine: 0.8, lit: hex('#ffdc94') },
      { d: pts([a, 102], [b, 102], [b, 106], [a, 130]), color: painted(['#b8543a', '#c4623f', '#b04e36'][i], 13221 + i, { damp: 0 }), tall: 3.4, bevel: 1.4, skin: 0.6, cast: 4 },
    ]),
    molding(0, W, [[98, 104, 3]], '#f0dcb8', { seed: 13225, cast: 4 }),
    brickWall(0, W, 104, { seed: 13227, colors: ['#c9784a', '#d8885a', '#b8683e'] }),
  ]);
}

/** La imprenta: la máquina a todo trapo y las hojas secándose en la soga. */
function imprenta() {
  const W = 250;
  const hoja = (x, u, i) => [
    i % 3 === 0 ? pintado(f.star(x, u + 1, 4), VIVOS[i % 8], 13301 + i) : i % 3 === 1 ? pintado(join(0, ...[3.4, 0.6, -2.2].map((d) => rect(x - 4, u + d, x + 4 - (d < 0 ? 3 : 0), u + d + 1.2, 0.2))), '#4a4456', 13301 + i) : pintado(join(0, blob(x, u + 2, 3.2), rect(x - 3.4, u - 4, x + 3.4, u - 2.6, 0.2)), VIVOS[(i * 3) % 8], 13301 + i),
    { d: rect(x - 6, u - 7, x + 6, u + 8, 0.4), color: hex('#fffdf4'), tall: 3, bevel: 0.5, skin: 0.2, cast: 2 },
  ];
  return casa(W, '#e8c25a', FULL, [
    f.sign(30, 220, 77, 93, 'IMPRENTA LA LETRA', { bg: '#24202c', fg: '#ffffff', edge: '#ffffff', cap: 9.6, seed: 13321, out: 6, lit: '#ffffff' }),
    adentro(
      [38, 58, 78, 98, 118, 138, 158].map((x, i) => hoja(x, 56 - (i % 2), i)),
      { d: rod(28, 65, 172, 65, 0.5), color: hex('#7a5a3a'), tall: 3.4, bevel: 0.3, skin: 0 },
      // La máquina: el rodillo, la rueda grande y la pila de papel.
      engranaje(56, 21, 15, 14, '#d8432f', { tall: 8, seed: 13323 }),
      { d: join(0, rod(84, 30, 128, 30, 5)), color: (x, y) => mixColor(hex('#5a6a80'), hex('#c8d4e0'), smooth(-4, 3, H - y - 30)), tall: 7, bevel: 3, skin: 0.1, shine: 0.7 },
      { d: pts([126, 30], [160, 18], [160, 20], [126, 34]), color: hex('#ffffff'), tall: 7.4, bevel: 0.4, skin: 0.1 },
      { d: join(0, ...Array.from({ length: 6 }, (_, i) => rect(146, 4 + i * 2.6, 170 - (i % 2), 6 + i * 2.6, 0.3))), color: hex('#fffaf0'), tall: 6, bevel: 0.5, skin: 0.1, cast: 1.6 },
      { d: join(0.8, rect(48, 1, 136, 14, 1.4), rect(78, 10, 134, 25, 1.4)), color: painted('#2f6a7a', 13325, { damp: 0 }), tall: 5, bevel: 1.8, skin: 0.4, shine: 0.4, cast: 3 },
      { d: rect(26, 0, 174, 70, 0.4), color: (x, y) => mixColor(hex('#c88a5a'), hex('#f7e0b0'), smooth(0, 62, H - y)), h: () => -1.6, flat: true, skin: 0.2 },
    ),
    f.frameAround(26, 174, 70, '#6a3a2a', { seed: 13327, border: 5 }),
    door(205, 27, 54, '#a8342a', { leaves: 2, transom: 8, trim: '#fff4d8', seed: 13329 }),
    [36, 83, 167, 214].map((x, i) => windowAt(x, 99, 26, 26, { trim: '#fff4d8', frame: '#a8342a', seed: 13331 + i })),
    // Las letras de plomo del friso.
    [...'ABC'].map((_, i) => ({ d: rect(116 + i * 7, 104, 122 + i * 7, 116, 0.8), color: rgb(VIVOS[i * 2]), tall: 4, bevel: 1, skin: 0.2, shine: 0.4, cast: 2 })),
    molding(0, W, [[132, 138, 3]], '#fff4d8', { seed: 13341, cast: 4 }),
    plinth(0, W, 12, '#8a5a34', { seed: 13343 }),
    wall(0, W, FULL, '#ecc65e', { seed: 13345 }),
  ]);
}

/** El cuartel de bomberos: el camión listo, la campana y la torre de las mangueras. */
function cuartel() {
  const W = 264;
  const m = 96;
  return casa(W, '#c8402f', FULL, [
    f.sign(26, 166, 90, 105, 'BOMBEROS', { bg: '#fff4dc', fg: '#b8281f', edge: ORO, cap: 10.4, seed: 13401, out: 5, lit: '#ffffff' }),
    adentro(
      // El camión, de trompa.
      [-1, 1].map((k) => [{ d: blob(m + k * 27, 27, 5), color: hex('#fff6c8'), tall: 12, bevel: 1.6, skin: 0, shine: 0.8, glow: 0.4 }, { d: blob(m + k * 27, 27, 6.6), color: hex('#d9dee6'), tall: 11, bevel: 1, skin: 0, shine: 0.8 }]),
      { d: join(0, blob(m - 13, 77, 4.6, 3.6), blob(m + 13, 77, 4.6, 3.6)), color: hex('#4fb8ff'), tall: 9, bevel: 2, skin: 0, shine: 0.8, glow: 0.5 },
      { d: join(0, ...[0, 1, 2, 3, 4].map((i) => rect(m - 15, 19 + i * 3.4, m + 15, 21 + i * 3.4, 0.5))), color: hex('#e8ecf2'), tall: 11, bevel: 0.6, skin: 0, shine: 0.7 },
      [-1, 1].map((k) => ({ d: rect(m + (k < 0 ? -33 : 1.4), 43, m + (k < 0 ? -1.4 : 33), 66, 2), color: (x, y) => mixColor(hex('#7ab8d0'), hex('#e8f8fc'), smooth(0.2, 0.05, Math.abs((((x + H - y) / 30) % 1) - 0.5))), tall: 9.4, bevel: 1, skin: 0, shine: 0.8 })),
      { d: rect(m - 41, 8, m + 41, 16, 1.4), color: hex('#e8ecf2'), tall: 12, bevel: 1.6, skin: 0.1, shine: 0.7, cast: 3 },
      { d: rect(m - 38, 35, m + 38, 40, 0.6), color: hex('#ffe14d'), tall: 9.6, bevel: 0.8, skin: 0.1 },
      { d: rect(m - 38, 9, m + 38, 74, 4), color: painted('#e03a2a', 13403, { damp: 0 }), tall: 8.4, bevel: 2.4, skin: 0.3, shine: 0.6, cast: 4 },
      [-1, 1].map((k) => ({ d: rect(m + k * 29 - 7, 0, m + k * 29 + 7, 14, 2), color: hex('#2b2730'), tall: 6, bevel: 1.4, skin: 0.4 })),
      { d: rect(44, 0, 148, 82, 0.4), color: (x, y) => mixColor(hex('#5a4a54'), hex('#a8908a'), smooth(0, 82, H - y)), h: () => -2, flat: true, skin: 0.2 },
    ),
    f.frameAround(44, 148, 82, '#fff4dc', { seed: 13405, border: 6 }),
    // La campana.
    { d: join(0.6, blob(190, 84, 6, 6.6), rect(182, 76, 198, 79.6, 1.4), blob(190, 74.6, 1.9)), color: hex(ORO), tall: 9, bevel: 2, skin: 0.1, shine: 0.8, cast: 3 },
    { d: join(0, rod(176, 94, 194, 94, 1.1), rod(190, 94, 190, 88, 0.8), rod(177, 84, 186, 94, 0.8)), color: hex('#2b2730'), tall: 7, bevel: 0.8, skin: 0.1, cast: 3 },
    door(184, 24, 50, '#fff4dc', { trim: '#fff4dc', transom: 8, seed: 13407 }),
    // La torre, con las mangueras a secar.
    [222, 235, 248].map((x, i) => [{ d: blob(x, 63, 1.9, 2.6), color: hex(ORO), tall: 9, bevel: 1, skin: 0, shine: 0.7 }, { d: rod(x, 65, x, 112 - i * 2, 1.7), color: hex(['#f7ecd2', '#ffd84f', '#f7ecd2'][i]), tall: 8, bevel: 1.2, skin: 0.4, cast: 3 }]),
    { d: rect(214, 112, 256, 116, 0.8), color: hex('#2b2730'), tall: 9, bevel: 1, skin: 0.1, cast: 3 },
    [235].map((x) => windowAt(x, 18, 26, 32, { trim: '#fff4dc', frame: '#7a1f1a', seed: 13411 })),
    { d: rect(208, 0, 211, FULL, 0.6), color: painted('#fff4dc', 13413, { damp: 0.1 }), tall: 4, bevel: 1.2, skin: 0.4, cast: 4 },
    [30, 74, 118, 162].map((x, i) => windowAt(x, 111, 20, 17, { trim: '#fff4dc', frame: '#7a1f1a', seed: 13415 + i, sill: false })),
    molding(0, W, [[132, 138, 3]], '#fff4dc', { seed: 13421, cast: 4 }),
    plinth(0, W, 11, '#6a2a26', { seed: 13423 }),
    wall(0, W, FULL, '#d0483a', { seed: 13425, damp: 0.1 }),
  ]);
}

/** El cine del barrio: la marquesina con foquitos y los afiches de hoy. */
function cine() {
  const W = 248;
  const m = W / 2;
  return casa(W, '#4f8a9a', FULL, [
    // El cartel parado, con sus foquitos.
    [...'CINE'].map((l, i) => f.sign(m - 10, m + 10, 117 - i * 12, 127.6 - i * 12, l, { bg: '#e8372f', fg: '#fff6c8', cap: 7.8, seed: 13501 + i, out: 10, lit: '#fff6c8' })),
    [-1, 1].map((k) => ({ d: join(0, ...Array.from({ length: 8 }, (_, i) => blob(m + k * 13.6, 82 + i * 6.4, 1.5))), color: hex('#ffefc0'), tall: 13, bevel: 1.2, skin: 0, shine: 0.6, glow: 0.4, lit: hex('#fff6c8') })),
    { d: rect(m - 16, 78, m + 16, 131, 2), color: hex('#ffd23f'), tall: 9, bevel: 1.6, skin: 0.3, cast: 5 },
    lamparas(24, W - 24, 57.6, 23, 1.6),
    f.sign(20, W - 20, 60, 75, 'HOY: AVENTURA EN LA VEREDA', { bg: '#fff6e0', fg: '#24202c', edge: '#e8372f', cap: 7.4, seed: 13511, out: 13, lit: '#ffffff' }),
    // Las puertas de vidrio y la boletería.
    [98, 150].map((x, i) => door(x, 32, 50, '#a8242f', { leaves: 2, trim: '#ffd23f', seed: 13513 + i })),
    // Los afiches: un cohete, un pulpo y un perro detective.
    [[36, '#ffd23f', 0], [212, '#8fd0e4', 1]].map(([x, bg, k]) => [
      k ? [pintado(join(0, blob(x - 3, 37, 1.3), blob(x + 3, 37, 1.3)), '#24202c', 13521), pintado(join(1, blob(x, 36, 8.4, 8), ...[-2, -1, 0, 1, 2].map((q) => rod(x + q * 3, 30, x + q * 5, 18 + Math.abs(q) * 2, 1.7))), '#e8567a', 13523)]
        : [pintado(blob(x, 38, 2.6), '#8fd0e4', 13525), pintado(join(0, pts([x - 9, 22], [x - 4, 32], [x - 4, 22]), pts([x + 9, 22], [x + 4, 32], [x + 4, 22])), '#24476e', 13527), pintado(pts([x - 3, 21], [x + 3, 21], [x, 12]), '#ff8a3a', 13528), pintado(join(1, blob(x, 36, 5.4, 13), rect(x - 4, 22, x + 4, 32, 1)), '#e8372f', 13529)],
      { d: rect(x - 15, 9, x + 15, 53, 0.6), color: hex(bg), tall: 2, bevel: 0.6, skin: 0.3, lit: true }, { d: rect(x - 18, 6, x + 18, 56, 1), color: hex(ORO), tall: 3, bevel: 1.2, skin: 0.2, shine: 0.6, cast: 3 },
    ]),
    [38, 78, W - 78, W - 38].map((x, i) => windowAt(x, 88, 25, 32, { trim: '#f4ead0', frame: '#24506a', arch: 7, seed: 13531 + i })),
    f.cornice(0, W, 126, '#f4ead0', { seed: 13541 }),
    plinth(0, W, 8, '#2a4a5a', { seed: 13543 }),
    wall(0, W, FULL, '#5a96a6', { seed: 13545 }),
  ], { lamps: [{ x: m, up: 44, r: 80, k: 0.7 }] });
}

/** La casa del zaguán: la puerta abierta, el piso en damero y, al fondo, el patio con la parra. */
function zaguan() {
  const W = 232;
  const m = 116;
  const [z0, z1, top] = [m - 23, m + 23, 72];
  const vano = arch(z0, -2, z1, top, 17);
  return casa(W, '#efb79a', 112, [
    // El gato que cuida la puerta.
    f.cat(m + 13, 3, { color: '#e8963a', s: 0.9 }),
    adentro(
      { d: join(0, ...[-1, 0, 1].map((k) => blob(m + k * 5, 47 - Math.abs(k) * 2, 2.6, 3.4))), color: hex('#8a5fc0'), tall: 4, bevel: 1.4, skin: 0.3, shine: 0.6 },
      bush(m, 55, 14, 7, 13601, { leaves: 46, size: 2.8 }),
      pot(m - 6, 13603, { size: 0.62, flowers: ['#e8567a'] }).map((p) => ({ ...p, d: subir(p.d, 19) })),
      { d: both(rect(m - 12, 19, m + 12, 56, 0.4), vano), color: (x, y) => mixColor(hex('#fff2c0'), hex('#8fd0e4'), smooth(26, 54, H - y)), tall: 0.4, bevel: 0.4, skin: 0.2 },
      // El damero, que se va achicando.
      { d: both(pts([z0, -2], [z1, -2], [m + 12, 19], [m - 12, 19]), vano), color: (x, y) => { const t = clamp((H - y) / 19); const w = lerp(23, 12, t); return (Math.floor(((x - m) / w + 1) * 3) + Math.floor(1.9 * t * (1 + t) * 1.6)) % 2 ? hex('#fff8ea') : hex('#3a3440'); }, h: () => 0, flat: true, skin: 0.1, shine: 0.4 },
      { d: vano, color: (x) => mixColor(hex('#c86a4a'), hex('#f0a878'), clamp(0.5 + (x - m) / 50)), h: () => -1.4, flat: true, skin: 0.3 },
    ),
    { d: ring(arch(z0 - 6, -2, z1 + 6, top + 6, 21), vano), color: painted('#fff2dc', 13605, { damp: 0.1 }), tall: 4, bevel: 1.8, skin: 0.5, cast: 4 },
    // Las dos hojas, abiertas contra la pared.
    [-1, 1].map((k) => { const x = m + k * 39; return [c.board(x - 7, x + 7, 34, '#3a6a4a'), { d: join(0, rect(x - 6, 6, x + 6, 28, 0.6), rect(x - 6, 38, x + 6, 60, 0.6)), color: wood('#4f8f62', 13607 + k), tall: 4, bevel: 1.2, skin: 0.4 }, { d: rect(x - 9, 0, x + 9, 66, 0.8), color: wood('#3a7a50', 13611 + k), tall: 3, bevel: 1.2, skin: 0.4, cast: 3 }]; }),
    [33, W - 33].map((x, i) => [windowAt(x, 21, 29, 50, { trim: '#fff2dc', frame: '#3a7a50', arch: 8, lace: true, bars: { step: 5 }, seed: 13615 + i }), flowerBox(x, 18, 32, 13619 + i)]),
    { d: blob(m, 90, 5.4, 6), color: hex('#fff2dc'), tall: 6, bevel: 2.4, skin: 0.4, cast: 3 },
    f.balustrade(0, W, 101, '#fff2dc', { seed: 13623, h: 13, posts: 5 }),
    molding(0, W, [[96, 102, 3.2], [82, 84.4, 1.8]], '#fff2dc', { seed: 13625, cast: 4 }),
    plinth(0, W, 14, '#c07a5a', { seed: 13627 }),
    wall(0, W, 103, '#f2bc9e', { seed: 13629, damp: 0.2 }),
  ]);
}

/** La plaza de las hamacas: el tobogán, el sube y baja y el gomero de atrás. */
function hamacas() {
  const W = 260;
  const fierro = (d, color, tall = 7) => ({ d, color: hex(color), tall, bevel: 1.2, skin: 0.2, shine: 0.4, cast: 3 });
  const hamaca = (x, giro) => { const [a, b] = [x + giro * 15, 24 + Math.abs(giro) * 5]; return [{ d: rect(a - 8, b - 2, a + 8, b + 1.6, 1), color: hex(giro ? '#ffd84f' : '#e8567a'), tall: 9, bevel: 1.2, skin: 0.3, cast: 3 }, fierro(join(0, rod(x - 6, 78, a - 7, b, 0.55), rod(x + 6, 78, a + 7, b, 0.55)), '#dfe5ee', 7)]; };
  return casa(W, '#9fd4e6', FULL, [
    hamaca(40, 0), hamaca(72, 0.9),
    fierro(join(0, rod(14, 80, 100, 80, 2)), '#e8483a', 9), fierro(join(0, rod(16, 80, 6, 4, 1.8), rod(16, 80, 25, 4, 1.8), rod(98, 80, 89, 4, 1.8), rod(98, 80, 108, 4, 1.8)), '#3f8fc0'),
    // El tobogán.
    { d: join(1.4, rod(154, 58, 196, 16, 3.4), rod(196, 16, 210, 13, 3.4)), color: hex('#ffd23f'), tall: 9, bevel: 2, skin: 0.2, shine: 0.6, cast: 4 },
    fierro(join(0, rod(136, 72, 136, 4, 1.4), rod(150, 72, 150, 4, 1.4), rod(136, 72, 150, 72, 1.4), ...[12, 22, 32, 42, 52].map((u) => rod(136, u, 150, u, 1.1))), '#e8483a'),
    // El sube y baja.
    { d: rod(214, 15, 252, 27, 2), color: wood('#4fae6a', 13701, { across: true }), tall: 11, bevel: 1.4, skin: 0.4, cast: 3 }, fierro(join(0, rod(219, 17, 219, 24, 0.9), rod(247, 26, 247, 33, 0.9)), '#e8483a', 11), fierro(pts([228, 5], [238, 5], [233, 21]), '#3f8fc0', 9),
    // El tronco y la copa.
    { d: join(4, rod(178, 8, 176, 86, 5), rod(176, 70, 152, 98, 3.4), rod(176, 74, 204, 100, 3.4), rod(178, 12, 166, 6, 3), rod(178, 12, 191, 6, 3)), color: wood('#8a6a4a', 13703), tall: 4, bevel: 2.6, skin: 1, cast: 3 },
    bush(176, 112, 74, 27, 13705, { leaves: 330, size: 4.8 }), bush(44, 112, 58, 24, 13707, { leaves: 240, size: 4.6 }),
    bush(118, 22, 26, 13, 13709, { leaves: 90, size: 4.2, flowers: ['#ffffff', '#ffd84f'], blooms: 8 }), bush(236, 44, 34, 20, 13711, { leaves: 130, size: 4.4 }), bush(14, 40, 22, 20, 13713, { leaves: 90, size: 4.4, flowers: ['#e8567a'], blooms: 7 }),
    { d: within((x, y) => 20 + 2 * Math.sin(x / 19) - (H - y), [0, Y(24), W, Y(-3)]), color: painted('#e8c888', 13715, { damp: 0 }), tall: 1.4, bevel: 2, skin: 1.4 },
    { d: within((x, y) => 52 + 4 * Math.sin(x / 31) - (H - y), [0, Y(58), W, Y(-3)]), color: painted('#8fbf5a', 13717, { damp: 0 }), tall: 0.8, bevel: 2, skin: 1.4 },
  ], { lamps: [{ x: 118, up: 60, r: 60, k: 0.5 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [VERDE, '#ffffff'], front: VERDE };
/** Un zapato de baile, de taco o de charol. */
const zapato = (color, taco) => (x, u) => ({ w: 20, parts: taco ? [
  { d: join(0, rod(x + 4, u + 9.4, x + 8, u + 12.4, 0.8), blob(x + 9, u + 11.6, 1.2)), color: hex(ORO), tall: 6, bevel: 0.6, skin: 0, shine: 0.8 },
  { d: join(1, rod(x + 3, u + 9, x + 12, u + 2.6, 1.9), rod(x + 12, u + 2, x + 17, u + 1.8, 1.8), rod(x + 2.8, u + 9, x + 3.6, u + 0.8, 0.9), blob(x + 3, u + 10.4, 2, 2.6)), color: rgb(color), tall: 5, bevel: 1.4, skin: 0.1, shine: 0.8, cast: 2 }] : [
  { d: join(0, ...[0, 1, 2].map((i) => rod(x + 8 + i * 1.8, u + 8 - i * 1.2, x + 9.6 + i * 1.8, u + 9 - i * 1.2, 0.4))), color: hex('#ffffff'), tall: 6.4, bevel: 0.3, skin: 0 },
  { d: blob(x + 15, u + 3.6, 3, 1.7), color: hex('#ffffff'), tall: 6, bevel: 1, skin: 0, shine: 0.7 },
  { d: join(1.4, rod(x + 3.4, u + 3.4, x + 15.4, u + 3, 2.8), blob(x + 5, u + 6.6, 3.4, 4)), color: rgb(color), tall: 5, bevel: 1.8, skin: 0.1, shine: 0.9, cast: 2 }, { d: rect(x + 0.6, u - 0.2, x + 18, u + 1.4, 0.5), color: hex('#3a2418'), tall: 5.6, bevel: 0.5, skin: 0.1 }] });
/** Zapatos para bailar: de taco, de charol y de dos colores. */
const zapatos = () => local({
  ...BASE, w: 200, wall: '#d88a9a', seed: 13800, name: 'ZAPATOS DE BAILE', board: { bg: '#2b1d2c', fg: '#ffd86a', edge: ORO, cap: 8.8, lit: '#ffe58a' }, stripes: ['#7a2438', '#f7e6c4'], front: BORDO, back: '#fff0dc', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 1, u0 + 38, [zapato('#e8372f', 1), zapato('#2b2838', 0), zapato('#8a5fc0', 1)], 13801, 3), c.board(x0, x1, u0 + 38, '#ffffff'),
    c.row(x0 + 3, x1 - 1, u0 + 20, [zapato('#a8342a', 0), zapato('#e8b23a', 1), zapato('#3fa8a0', 1)], 13803, 3), c.board(x0, x1, u0 + 20, '#ffffff'),
    c.row(x0 + 3, x1 - 1, u0 + 2, [zapato('#e8567a', 1), zapato('#4a6a9a', 0), zapato('#2b2838', 1)], 13805, 3),
  ),
});

/** La mueblería: el ropero, la mecedora y las sillas apiladas. */
const muebles = () => local({
  ...BASE, w: 210, wall: '#8fae7a', seed: 13820, name: 'MUEBLES', board: { bg: '#5a3420', fg: '#ffe9b8', edge: ORO, cap: 10.8 }, stripes: ['#5a3420', '#ffe9b8'], front: '#5a3420', back: '#f7e4c0', panes: 1, side: 'left',
  goods: (x0, x1, u0) => {
    const at = (k) => lerp(x0, x1, k);
    const r = at(0.17);
    return adentro(
      // El ropero, con su espejo.
      { d: rect(r - 6, u0 + 14, r + 6, u0 + 50, 2), color: (x, y) => mixColor(hex('#9fd0dc'), hex('#ffffff'), smooth(0.2, 0.05, Math.abs((((x + H - y) / 20) % 1) - 0.5))), tall: 7, bevel: 0.6, skin: 0, shine: 0.9 },
      { d: join(0, blob(r + 9, u0 + 32, 1), blob(r - 9, u0 + 32, 1)), color: hex(ORO), tall: 8, bevel: 0.5, skin: 0, shine: 0.7 },
      { d: join(1, rect(r - 15, u0 + 2, r + 15, u0 + 56, 1.4), blob(r, u0 + 56, 12, 5)), color: wood('#a8693a', 13821), tall: 5, bevel: 1.8, skin: 0.4, shine: 0.3, cast: 3 },
      // El sillón y el velador.
      { d: join(0, rect(at(0.44) - 17, u0 + 5, at(0.44) - 11, u0 + 20, 2.6), rect(at(0.44) + 11, u0 + 5, at(0.44) + 17, u0 + 20, 2.6), rect(at(0.44) - 13, u0 + 5, at(0.44) + 13, u0 + 13, 2)), color: rgb('#d8543a'), tall: 7, bevel: 2.4, skin: 0.6 },
      { d: rect(at(0.44) - 14, u0 + 8, at(0.44) + 14, u0 + 32, 5), color: rgb('#e8704a'), tall: 5, bevel: 3, skin: 0.6, cast: 3 },
      c.tableLamp(at(0.63), u0 + 17, 26, '#3fa8a0'), { d: join(0, rect(at(0.63) - 8, u0 + 14, at(0.63) + 8, u0 + 17, 0.6), rod(at(0.63) - 6, u0 + 14, at(0.63) - 7, u0, 0.9), rod(at(0.63) + 6, u0 + 14, at(0.63) + 7, u0, 0.9)), color: wood('#8a5030', 13823, { across: true }), tall: 5, bevel: 0.9, skin: 0.3, cast: 2 },
      c.chair(at(0.86), u0 + 1, 1, '#c9783a'), c.chair(at(0.86), u0 + 28, 0.94, '#7a4a8a'), c.wallClock(at(0.44), u0 + 34, 1.1),
    );
  },
});

/** La tintorería: los trajes colgados y la plancha que larga vapor. */
const traje = (color, tipo) => (x, u) => ({ w: 23, parts: [
  { d: join(0, rod(x + 11, u + 31, x + 11, u + 34, 0.5), rod(x + 11, u + 34, x + 13, u + 35, 0.5)), color: hex('#8a94a4'), tall: 3, bevel: 0.4, skin: 0, shine: 0.7 },
  ...(tipo ? [{ d: pts([x + 9, u + 29], [x + 13, u + 29], [x + 11, u + 13]), color: hex(tipo), tall: 6.4, bevel: 0.6, skin: 0.2 }, { d: pts([x + 6.6, u + 30], [x + 15.4, u + 30], [x + 11, u + 14]), color: hex('#ffffff'), tall: 5.6, bevel: 0.5, skin: 0.2 }] : [{ d: join(0, ...[0, 1, 2].map((i) => blob(x + 11, u + 22 - i * 5, 0.9))), color: hex('#ffffff'), tall: 6, bevel: 0.4, skin: 0 }]),
  { d: join(1, rect(x + 3.6, u + (tipo ? 5 : 0), x + 18.4, u + 29, 1.6), rod(x + 5, u + 28, x + 2, u + 12, 2.4), rod(x + 17, u + 28, x + 20, u + 12, 2.4), rod(x + 5, u + 28.6, x + 17, u + 28.6, 2)), color: rgb(color), tall: 5, bevel: 1.8, skin: 0.5, cast: 2 }] });
const tintoreria = () => local({
  ...BASE, w: 194, wall: '#b8d8c8', seed: 13840, name: 'TINTORERÍA', board: { bg: '#2f7f8a', fg: '#ffffff', edge: '#ffffff', cap: 10 }, stripes: ['#2f7f8a', '#ffffff'], front: '#2f6a74', back: '#e8f4f0', panes: 1,
  goods: (x0, x1, u0) => adentro(
    { d: rod(x0, u0 + 55, x1, u0 + 55, 0.9), color: hex('#8a94a4'), tall: 4, bevel: 0.7, skin: 0, shine: 0.7 },
    c.row(x0 + 2, x1 - 2, u0 + 21, [traje('#2b3a5a', '#e8372f'), traje('#e8567a'), traje('#5a4a3a', '#f2b62e'), traje('#4fae6a'), traje('#6a6a7a', '#3f8fc0')], 13841, 0.6),
    // La plancha, la tabla y el vapor.
    { d: ring(blob(x0 + 26, u0 + 14, 6, 4), blob(x0 + 26, u0 + 14, 4, 2.2)), color: hex('#24202c'), tall: 9, bevel: 0.8, skin: 0.1 },
    { d: pts([x0 + 16, u0 + 8], [x0 + 38, u0 + 8], [x0 + 32, u0 + 14], [x0 + 17, u0 + 14]), color: hex('#d8543a'), tall: 8, bevel: 1.2, skin: 0.1, shine: 0.7, cast: 2 },
    { d: join(1, blob(x0 + 44, u0 + 11, 3.4, 2.2), blob(x0 + 50, u0 + 13, 4, 2.6), blob(x0 + 57, u0 + 15, 3, 2)), color: hex('#ffffff'), tall: 8, bevel: 2, skin: 0.2 },
    { d: rect(x0 + 4, u0 + 5, x1 - 40, u0 + 8, 1.4), color: hex('#ffd84f'), tall: 7, bevel: 1.2, skin: 0.4, cast: 2 }, { d: join(0, rod(x0 + 18, u0 + 5, x0 + 48, u0, 1), rod(x0 + 48, u0 + 5, x0 + 18, u0, 1)), color: hex('#8a94a4'), tall: 6, bevel: 0.8, skin: 0, shine: 0.6 },
    [0, 1, 2, 3].map((i) => ({ d: rect(x1 - 34, u0 + 1 + i * 4.6, x1 - 4, u0 + 5.2 + i * 4.6, 1.4), color: rgb(['#8fd0e4', '#ffffff', '#ffd84f', '#f0a8bc'][i]), tall: 5, bevel: 1.4, skin: 0.4, cast: 1.6 })),
  ),
});

/** Pastas frescas: planchas de ravioles, nidos de tallarines y los ñoquis del 29. */
const pastas = () => local({
  ...BASE, w: 200, wall: '#f0d28a', seed: 13860, name: 'PASTAS FRESCAS', board: { bg: '#c23a2a', fg: '#fff3dc', edge: '#fff3dc', cap: 9.4 }, stripes: ['#c23a2a', '#fff3dc'], front: '#2f6a4a', back: '#fff0d8', panes: 1,
  outside: c.chalkboard(16, [{ text: 'ÑOQUIS', color: '#f7d65a', cap: 3.6 }, 'DEL 29'], { w: 28, h: 30 }),
  goods: (x0, x1, u0) => {
    const nido = (color) => (x, u) => ({ w: 17, parts: [{ d: blob(x + 8, u + 5, 7.6, 5), color: (px, y) => mixColor(rgb(color), darker(color, 0.3), 0.5 + 0.5 * Math.sin(Math.hypot(px - x - 8, (H - y - u - 5) * 1.5) * 2.6 + Math.atan2(H - y - u - 5, px - x - 8) * 2)), tall: 5, bevel: 4, skin: 0.4, cast: 2 }] });
    const plancha = (a, b, u, relleno) => ({ d: rect(a, u, b, u + 17, 0.8), color: (x, y) => { const [i, j] = [((x - a) % 5.7) - 2.85, ((H - y - u) % 5.7) - 2.85]; return Math.max(Math.abs(i), Math.abs(j)) > 2.4 ? hex('#d8a858') : mixColor(hex('#ffe9b0'), hex(relleno), 0.35 * smooth(2, 0, Math.hypot(i, j))); }, h: (x, y) => { const [i, j] = [((x - a) % 5.7) - 2.85, ((H - y - u) % 5.7) - 2.85]; return 3 + 1.6 * smooth(2.4, 0.4, Math.hypot(i, j)); }, skin: 0.2, cast: 2 });
    return adentro(
      // Los tallarines colgados del palo.
      { d: join(0, rod(x0 + 2, u0 + 64, x1 - 2, u0 + 64, 1.1)), color: wood('#a8693a', 13861, { across: true }), tall: 6, bevel: 1, skin: 0.3 },
      { d: join(0, ...Array.from({ length: 30 }, (_, i) => { const x = lerp(x0 + 5, x1 - 5, i / 29); return rod(x, u0 + 64, x + Math.sin(i) * 0.6, u0 + 46 + 3 * Math.sin(i * 1.7), 1.3); })), color: hex('#ffe08a'), tall: 4, bevel: 0.9, skin: 0.2, cast: 2 },
      plancha(x0 + 4, x0 + 38.2, u0 + 23, '#4fae6a'), plancha(x0 + 43, x0 + 77.2, u0 + 23, '#d8432f'), plancha(x0 + 82, x0 + 116.2, u0 + 23, '#e8703a'), c.board(x0, x1, u0 + 22, '#a8693a'),
      c.row(x0 + 3, x1 - 2, u0 + 1.4, [nido('#ffe08a'), nido('#a8c85a'), nido('#ffb07a')], 13863, 1.6),
    );
  },
});

/** Radios: las de madera, el tocadiscos y los parlantes. */
const radio = (color, tela) => (x, u) => ({ w: 28, parts: [
  { d: join(0, blob(x + 19, u + 5, 2), blob(x + 24, u + 5, 1.3)), color: hex(ORO), tall: 7, bevel: 0.8, skin: 0, shine: 0.8 },
  { d: rect(x + 16, u + 9, x + 25, u + 14, 0.6), color: (px) => (Math.abs(px - x - 21) < 0.5 ? hex('#e8372f') : hex('#fff2b8')), tall: 6.4, bevel: 0.4, skin: 0, glow: 0.3 },
  { d: blob(x + 8.6, u + 9, 5.6), color: (px, y) => (Math.sin((H - y) * 2.4) > 0 ? rgb(tela) : darker(tela, 0.3)), tall: 6, bevel: 0.8, skin: 0.4 },
  { d: join(0, rect(x, u + 0.6, x + 27, u + 14, 2), both(blob(x + 13.5, u + 12, 13.5, 8), rect(x, u + 8, x + 27, u + 22, 0))), color: wood(color, 13880, { across: true }), tall: 5, bevel: 1.8, skin: 0.3, shine: 0.5, cast: 2 }] });
const radios = () => local({
  ...BASE, w: 196, wall: '#e8925a', seed: 13880, name: 'SE ARREGLAN RADIOS', board: { bg: '#24476e', fg: '#ffe9b8', edge: ORO, cap: 7.8 }, stripes: ['#24476e', '#ffe9b8'], front: '#24476e', back: '#cfe4e8', panes: 1, side: 'left',
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 2, u0 + 35, [radio('#a8693a', '#f0d8a0'), radio('#c8503a', '#ffe9c0'), radio('#4f9a8a', '#fff3dc'), radio('#7a4a8a', '#f7d0dc')], 13883, 4), c.board(x0, x1, u0 + 35, '#8a5a34'),
    c.gramophone(x0 + 8, u0, 1.2), radio('#e8b23a', '#fff3dc')(x0 + 45, u0 + 1).parts, c.gramophone(x0 + 88, u0, 1.2),
  ),
});

/** El que hace bandoneones: colgados, abiertos y a medio armar. */
const bandoneones = () => local({
  ...BASE, w: 206, wall: '#6a7ab0', seed: 13900, name: 'BANDONEONES', board: { bg: '#fff3dc', fg: '#7a2438', edge: '#7a2438', cap: 9.8 }, stripes: ['#7a2438', '#fff3dc'], front: '#3a2430', back: '#f7dcb0', panes: 1,
  goods: (x0, x1, u0) => {
    const at = (k) => lerp(x0, x1, k);
    return adentro(
      bandoneon(at(0.27), u0 + 38, 1, 9), bandoneon(at(0.75), u0 + 38, 1, 9, 5, '#5a2a3a'), c.board(x0, x1, u0 + 37.4, '#a8693a'),
      bandoneon(at(0.5), u0 + 15, 1.3, 23, 6, '#4a2430'), c.board(x0, x1, u0 + 14.6, '#a8693a'),
      c.row(x0 + 3, x1 - 2, u0 + 1, [c.packet('#e8b23a'), c.jar(['#d8432f', '#ffd84f'], '#c98d4e'), c.packet('#3fa8a0'), c.jar(['#fff6e4', '#d9dee6'], '#c98d4e')], 13901, 3),
    );
  },
});

/** La pinturería: las latas chorreadas y el arcoíris de muestras. */
const lata = (color) => (x, u) => ({ w: 17, parts: [
  { d: join(0.6, rect(x + 1, u + 11.4, x + 15, u + 14, 1), rod(x + 4, u + 12, x + 4, u + 6, 1.3), rod(x + 9, u + 12, x + 9, u + 8.4, 1.2), rod(x + 13, u + 12, x + 13, u + 5, 1.1)), color: rgb(color), tall: 6.4, bevel: 1, skin: 0, shine: 0.8 },
  { d: ring(blob(x + 8, u + 13, 7.4, 7), blob(x + 8, u + 13, 6.6, 6.2)), color: hex('#9aa4b4'), tall: 3, bevel: 0.4, skin: 0 },
  { d: rect(x + 1, u, x + 15, u + 13, 0.8), color: (px) => mixColor(hex('#b8c2d0'), hex('#f4f7fa'), 0.5 + 0.5 * Math.sin((px - x) * 0.5)), tall: 5, bevel: 1.4, skin: 0, shine: 0.7, cast: 2 }] });
const pintureria = () => local({
  ...BASE, w: 192, wall: '#f4f0e6', seed: 13920, name: 'PINTURERÍA', board: { bg: '#e8567a', fg: '#ffffff', edge: '#ffd84f', cap: 10 }, stripes: ['#3f8fc0', '#ffd84f'], front: '#3a4a7a', back: '#ffffff', panes: 1, side: 'left',
  above: [VIVOS.map((color, i) => pintado(join(0, rect(18 + i * 20, 125, 34 + i * 20, 136, 1), rod(22 + i * 20, 126, 22 + i * 20, 121 - (i % 3) * 1.4, 1.6), rod(29 + i * 20, 126, 29 + i * 20, 122.4 - (i % 2), 1.4)), color, 13921 + i)), molding(0, 192, [[117.6, 119.8, 1.6]], '#3a4a7a', { seed: 13931, cast: 3 })].flat(9),
  goods: (x0, x1, u0) => {
    const m = (x0 + x1) / 2;
    return adentro(
      // El arcoíris.
      ['#e8372f', '#ff9a3a', '#ffd84f', '#4fae6a', '#3f8fc0', '#8a5fc0'].map((color, i) => ({ d: both(ring(blob(m, u0 + 40, 52 - i * 5.4, 27 - i * 3), blob(m, u0 + 40, 47 - i * 5.4, 24.2 - i * 3)), rect(x0, u0 + 40, x1, u0 + 70, 0)), color: hex(color), tall: 3, bevel: 0.8, skin: 0.3 })),
      c.row(x0 + 3, x1 - 2, u0 + 21, VIVOS.map(lata), 13933, 1), c.board(x0, x1, u0 + 21, '#8a94a4'),
      c.row(x0 + 3, x1 - 2, u0 + 1, VIVOS.map(lata), 13935, 1),
    );
  },
});

// ================================================================== murales

const firme = (p) => ({ ...p, soft: false });
/** El abrazo: una pareja gigante baila adentro de un disco. */
function paredonAbrazo() {
  const W = 246;
  const top = 94;
  const plano = (p, i) => firme({ ...pintado(p.d, '#ffffff', 14001 + i), color: p.color });
  return casa(W, '#3a3560', top, [
    pareja(120, 8, 2.16, '#e8372f', 1, { traje: '#1f1c30', piel: '#f0b48a', pelo: '#5a2a1a' }).map(plano),
    pintado(ring(blob(123, 47, 41), blob(123, 47, 39.4)), '#ffe9a8', 14021), firme(pintado(blob(123, 47, 43), '#ffb84a', 14023)),
    [50, 57, 64].map((r, i) => pintado(both(ring(blob(123, 47, r), blob(123, 47, r - 1.6)), rect(0, 0, W, top - 2, 0)), ['#e8567a', '#8a5fc0', '#5a6ac0'][i], 14025 + i)),
    [[24, 62, '#ffd84f'], [44, 30, '#8fe0c0'], [206, 70, '#ff8a9a'], [226, 36, '#ffd84f']].map(([x, u, col], i) => pintado(join(0, blob(x, u, 4, 3), rod(x + 3.4, u, x + 3.4, u + 14, 1), rod(x + 3.4, u + 14, x + 9, u + 10, 1.4)), col, 14031 + i)),
    [[14, 84], [60, 82], [190, 86], [234, 80], [196, 20], [10, 22]].map(([x, u], i) => pintado(f.star(x, u, 2.8), '#fff6c8', 14041 + i)),
    tabla(-1, top - 1, W + 1, top + 4, '#7a2438', 14051, { cast: 4 }),
    { ...wall(0, W, top, '#3a3560', { seed: 14053, rough: 0.8 }), color: (px, y) => mixColor(hex('#6a4a90'), hex('#2c2c5a'), smooth(8, 90, H - y)) },
  ]);
}
/** Los engranajes que mueven el barrio: en el medio de cada uno, algo de acá. */
function paredonEngranajes() {
  const W = 240;
  const top = 94;
  const g = (x, u, r, n, color, i, turn = 0) => [firme(pintado(ring(blob(x, u, r * 0.66), blob(x, u, r * 0.6)), '#fff3dc', 14101 + i)), firme(pintado(dientes(x, u, r, n, turn), color, 14103 + i))];
  return casa(W, '#8fd0c4', top, [
    // Un sifón, un corazón y una hamaca de nota.
    sifon(52, 36, 1.3, '#8fd8e8', 1).map((p, i) => ({ ...firme(pintado(p.d, '#ffffff', 14121 + i)), color: p.color })),
    pintado(join(0.6, blob(116, 40, 5.4), blob(125, 40, 5.4), pts([111, 38], [130, 38], [120.5, 26])), '#e8372f', 14131),
    pintado(join(0, blob(184, 44, 6, 4.4), blob(200, 48, 6, 4.4), rod(189, 44, 189, 66, 1.4), rod(205, 48, 205, 70, 1.4), rod(189, 66, 205, 70, 2.4)), '#24202c', 14133),
    g(52, 50, 38, 16, '#f2a23a', 1), g(120, 35, 27, 12, '#e8567a', 11, 0.16), g(193, 54, 36, 15, '#4f8fd0', 21, 0.1),
    g(92, 82, 11, 9, '#ffd84f', 31), g(152, 78, 12, 9, '#7ac05a', 41, 0.2), g(146, 10, 10, 8, '#8a5fc0', 51), g(228, 14, 13, 9, '#e8703a', 61), g(10, 8, 12, 9, '#3f7ac0', 71),
    tabla(-1, top - 1, W + 1, top + 4, '#5a4a48', 14181, { cast: 4 }),
    wall(0, W, top, '#a4dccf', { seed: 14183, rough: 0.8 }),
  ]);
}
/** La medianera de la fábrica: ladrillo, pilares y nada más. Con lugar para una cartelera. */
function paredonFabrica() {
  const W = 204;
  return casa(W, '#b8684a', 100, [
    molding(0, W, [[95, 101, 3]], '#d9c4a4', { seed: 14201, cast: 4 }),
    [4, W - 4].map((x, i) => ({ d: rect(x - 5, 0, x + 5, 97, 0.8), color: painted('#a85a40', 14203 + i, { damp: 0.2 }), tall: 3, bevel: 1.4, skin: 0.6, cast: 3, soft: true })),
    { ...plinth(0, W, 10, '#7a5a50', { seed: 14207 }), soft: true },
    brickWall(0, W, 100, { seed: 14209, colors: ['#b8603e', '#c8704a', '#a45238'] }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El bar del fuelle: el bandoneón arriba de las botellas y las mesitas. */
const esquinaFuelle = () => esquina({
  side: 'left', wall: '#4a7a6a', trim: '#f7e6c4', front: '#2a3a34', name: 'FUELLE BAR', board: { bg: '#2a1f2a', fg: '#ffd86a', edge: ORO, cap: 9.8, lit: '#ffe08a' }, stripes: ['#a8342a', '#f7e6c4'], back: '#f0c88a', lit: '#ffc878', seed: 14300,
  above: f.cornice(0, 196, 121, '#f7e6c4', { seed: 14301 }),
  goods: (x0, x1, u0) => adentro(
    bandoneon(lerp(x0, x1, 0.5), u0 + 41, 0.84, 16),
    c.board(x0, x1, u0 + 40.4, '#8a5a34'),
    c.row(x0 + 3, x1 - 3, u0 + 23, [c.bottle('#4f8a4a'), c.bottle('#8a3a2a'), c.bottle('#d8a040'), c.bottle('#5a8ab0')], 14303, 2.4), c.board(x0, x1, u0 + 23, '#8a5a34'),
    [0.18, 0.5, 0.82].flatMap((k) => { const x = lerp(x0, x1, k); return [{ d: join(0, rect(x - 2.6, u0 + 15.6, x + 2.2, u0 + 20, 1), ring(blob(x + 2.8, u0 + 18, 1.8), blob(x + 2.8, u0 + 18, 0.9))), color: hex('#ffffff'), tall: 6, bevel: 0.9, skin: 0.1, shine: 0.4 }, { d: join(0, rect(x - 11, u0 + 13.4, x + 11, u0 + 15.8, 0.9), rect(x - 1.2, u0, x + 1.2, u0 + 14, 0.4), rect(x - 6, u0, x + 6, u0 + 1.6, 0.5)), color: hex('#7a4a2a'), tall: 5, bevel: 0.9, skin: 0.3 }]; }),
  ),
});
/** El bodegón de la soda: milanesas, sifones de colores y el mantel a cuadros. */
const esquinaSoda = () => esquina({
  side: 'right', wall: '#e8a04f', trim: '#fff6e0', front: '#24506a', name: 'SIFÓN Y PAN', board: { bg: '#24608a', fg: '#ffffff', edge: '#ffffff', cap: 9, lit: '#e8fbff' }, stripes: ['#24608a', '#ffffff'], back: '#fff0cc', lit: '#ffd08a', seed: 14320,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fff6e0', { seed: 14321, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => {
    const at = (k) => lerp(x0, x1, k);
    return adentro(
      ['#8fd8e8', '#f0b8cc', '#b8e8b0', '#f7e6a0', '#8fd8e8', '#c8b8f0', '#f0b8cc'].map((color, i) => sifon(x0 + 9 + i * ((x1 - x0 - 18) / 6), u0 + 36, 0.8, color)), c.board(x0, x1, u0 + 36, '#8a5a34'),
      // Las milanesas a caballo.
      [0.2, 0.5, 0.8].map((k) => { const x = at(k); return [{ d: blob(x + 3, u0 + 25.4, 2, 1.6), color: hex('#ffb52e'), tall: 9, bevel: 1.4, skin: 0, shine: 0.7 }, { d: blob(x + 3, u0 + 25, 5.4, 3.2), color: hex('#ffffff'), tall: 8, bevel: 1, skin: 0.2 }, { d: join(1, blob(x - 1, u0 + 24, 11, 4.4), blob(x + 5, u0 + 25, 8, 3.8)), color: painted('#d89040', 14331, { damp: 0 }), tall: 7, bevel: 1.8, skin: 1.2 }, { d: blob(x, u0 + 22.6, 15.4, 4.6), color: hex('#ffffff'), tall: 5, bevel: 1.4, skin: 0.1, shine: 0.5, cast: 2 }]; }),
      { d: rect(x0, u0, x1, u0 + 19, 0.6), color: (x, y) => { const k = (Math.floor(x / 5) % 2) + (Math.floor((H - y) / 5) % 2); return k === 2 ? hex('#d8432f') : k ? hex('#f0a090') : hex('#fffaf0'); }, h: (x) => 4 + 0.6 * Math.sin(x * 0.7), skin: 0.3, cast: 2 },
    );
  },
});

export const CRISTOBAL = {
  'salon-milonga': salon,
  soderia,
  torneria,
  imprenta,
  'cuartel-bomberos': cuartel,
  'cine-barrio': cine,
  'casa-zaguan': zaguan,
  'plaza-hamacas': hamacas,
  'zapatos-baile': zapatos,
  muebleria: muebles,
  tintoreria,
  pastas,
  radios,
  bandoneones,
  pintureria,
  'paredon-abrazo': paredonAbrazo,
  'paredon-engranajes': paredonEngranajes,
  'paredon-fabrica': paredonFabrica,
  'esquina-fuelle': esquinaFuelle,
  'esquina-soda': esquinaSoda,
};
