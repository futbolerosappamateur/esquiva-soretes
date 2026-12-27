// Las casas de Constitución: la estación de los trenes que van al mar, la bailanta, la pensión, la
// terminal de los colectivos, el mercado de fierro y vidrio, el vagón que ahora es un bar, la casa de
// los mosaicos y el pasaje de las macetas; los negocios de paso, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { lamparitas, pintado, pts, soga, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { columna, lamparas } from './nicolas.mjs';
import { arch, blob, brickWall, bush, darker, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, CREMA, AZUL, VERDE, ROJO] = ['#e0ad45', '#f7ecd2', '#2f5f96', '#2f7a62', '#d8432f'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));
const firme = (p) => ({ ...p, soft: false });
const vidrio = (a = '#7ab8d0', b = '#e8f8fc', paso = 30) => (x, y) => mixColor(hex(a), hex(b), smooth(0.2, 0.05, Math.abs((((x + H - y) / paso) % 1) - 0.5)));

// ================================================================== lo que se repite

/** Las siete hojas de una palmera, arqueadas para abajo. */
const hojas = (x, u, s) => join(0, ...[-1.05, -0.62, -0.2, 0.2, 0.62, 1.05, 0].flatMap((k, j) => {
  const P = (t) => [x + Math.sin(k * 1.25) * 24 * s * t, u + (Math.cos(k * 1.25) * 15 * t - 17 * t * t * (0.35 + Math.abs(k))) * s + (j === 6 ? 2 * s * t : 0)];
  return [0, 1, 2, 3, 4].map((i) => rod(...P(i / 5), ...P((i + 1) / 5), (2.7 - i * 0.42) * s));
}));
const tronco = (x, u, x1, u1, s) => { const P = (t) => [lerp(x, x1, t) + 3 * s * Math.sin(t * Math.PI), lerp(u, u1, t)]; return join(0, ...[0, 1, 2, 3, 4, 5].map((i) => rod(...P(i / 6), ...P((i + 1) / 6), (2.9 - i * 0.22) * s))); };
/** Una palmera: tronco con anillos, cocos y hojas. */
const palmera = (x, u, alto, s, { hoja = '#4fae5a', madera = '#b0804a', tall = 4, dx = 5 } = {}) => [
  { d: join(0, blob(x + dx - 2.6 * s, u + alto - 2.4 * s, 2 * s), blob(x + dx + 2.4 * s, u + alto - 3 * s, 2 * s)), color: hex('#7a4a28'), tall: tall + 2.4, bevel: 1.4, skin: 0.3, shine: 0.4 },
  { d: hojas(x + dx, u + alto, s), color: (px, y) => mixColor(rgb(hoja), lighter(hoja, 0.35), 0.5 + 0.5 * Math.sin((px * 0.9 + y * 1.3) / s)), tall: tall + 1.4, bevel: 1.6 * s, skin: 0.4, cast: 3 },
  { d: tronco(x, u, x + dx, u + alto, s), color: (px, y) => mixColor(rgb(madera), darker(madera, 0.35), smooth(0.4, 0.9, Math.sin((H - y) * 1.5 / s))), tall, bevel: 1.8, skin: 0.5, cast: 3 },
];
/** Un colectivo de trompa: parabrisas, faros, filetes y el número de la línea. */
const colectivo = (m, s, color, linea, i, techo = '#ffffff') => {
  const R = (a, b, a1, b1, r = 1) => rect(m + a * s, b * s, m + a1 * s, b1 * s, r);
  const ojo = (k, r) => blob(m + k * 21 * s, 18 * s, r * s);
  return [
    f.sign(m - 15 * s, m + 15 * s, 60 * s, 69 * s, linea, { bg: '#24202c', fg: '#ffd84f', cap: 6 * s, seed: 15000 + i, out: 11, lit: '#ffe58a' }),
    [-1, 1].map((k) => [{ d: ojo(k, 3.6), color: hex('#fff6c8'), tall: 12, bevel: 1.6, skin: 0, shine: 0.8, glow: 0.35 }, { d: ojo(k, 5), color: hex('#d9dee6'), tall: 11, bevel: 1, skin: 0, shine: 0.8 }]),
    { d: join(0, ...[0, 1, 2].map((j) => R(-12, 13 + j * 3.4, 12, 15 + j * 3.4, 0.5))), color: hex('#e8ecf2'), tall: 11, bevel: 0.6, skin: 0, shine: 0.7 },
    [-1, 1].map((k) => ({ d: k < 0 ? R(-25, 31, -1, 56, 2) : R(1, 31, 25, 56, 2), color: vidrio(), tall: 9.4, bevel: 1, skin: 0, shine: 0.8 })),
    { d: R(-30, 4, 30, 10, 1.4), color: hex('#e8ecf2'), tall: 12, bevel: 1.6, skin: 0.1, shine: 0.7, cast: 3 },
    // El filete.
    { d: join(0, ...[-1, 1].flatMap((k) => [0, 1, 2, 3].map((j) => ring(blob(m + k * (5 + j * 6) * s, 27 * s, 2.4 * s, 1.8 * s), blob(m + k * (5 + j * 6) * s, 27.4 * s, 1.5 * s, 1 * s))))), color: hex('#ffd84f'), tall: 9.6, bevel: 0.6, skin: 0 },
    { d: both(R(-28, 5, 28, 73, 5 * s), R(-40, 58, 40, 90, 0)), color: hex(techo), tall: 8.8, bevel: 2, skin: 0.3, shine: 0.5 },
    { d: R(-28, 5, 28, 73, 5 * s), color: painted(color, 15010 + i, { damp: 0 }), tall: 8.4, bevel: 2.4, skin: 0.3, shine: 0.6, cast: 4 },
    [-1, 1].map((k) => ({ d: join(0, rod(m + k * 28 * s, 50 * s, m + k * 33 * s, 50 * s, 0.8), rect(m + k * 33 * s - 2.4 * s, 42 * s, m + k * 33 * s + 2.4 * s, 52 * s, 1)), color: hex('#2b2730'), tall: 9, bevel: 0.8, skin: 0.1 })),
    [-1, 1].map((k) => ({ d: rect(m + k * 21 * s - 5 * s, 0, m + k * 21 * s + 5 * s, 9 * s, 1.6), color: hex('#2b2730'), tall: 6, bevel: 1.4, skin: 0.4 })),
  ];
};
/** Un parlante, con sus dos conos. */
const parlante = (x, u, s, color, i, tall = 6) => [
  ...[[9, 7], [23, 4.4]].flatMap(([b, r]) => [
    { d: blob(x, u + b * s, r * 0.34 * s), color: hex('#ffd84f'), tall: tall + 2.4, bevel: 1.4, skin: 0, shine: 0.6 },
    { d: blob(x, u + b * s, r * 0.86 * s), color: (px, y) => (Math.sin(Math.hypot(px - x, H - y - u - b * s) * 2.6 / s) > 0 ? hex('#3a3444') : hex('#5a5468')), tall: tall + 0.8, bevel: 1.2, skin: 0 },
    { d: blob(x, u + b * s, r * s), color: hex('#e8ecf2'), tall: tall + 1.4, bevel: 0.8, skin: 0, shine: 0.6 },
  ]),
  { d: rect(x - 10 * s, u, x + 10 * s, u + 30 * s, 1.4), color: painted(color, 15030 + i, { damp: 0 }), tall, bevel: 1.8, skin: 0.4, cast: 4 },
];
/** Una tortilla tostada a la parrilla. */
const tortilla = (x, u, r, i, tall = 6) => [
  { d: both(join(0, ...[-0.5, 0, 0.5].map((k) => rod(x + k * r - r * 0.4, u - r, x + k * r + r * 0.4, u + r, r * 0.07))), blob(x, u, r * 0.86, r * 0.8)), color: hex('#8a4a20'), tall: tall + 0.7, bevel: 0.4, skin: 0.2 },
  { d: blob(x, u, r, r * 0.94), color: (px, y) => mixColor(hex('#f4cc80'), hex('#c07a34'), clamp(0.5 * hash(Math.floor(px / 2), Math.floor(y / 2), 15050 + i) + 0.7 * smooth(r * 0.7, r, Math.hypot(px - x, H - y - u)))), tall, bevel: 1.6, skin: 1, cast: 2 },
];
/** Un pingüino. */
const pinguino = (x, u, s, tall = 6) => [
  { d: join(0, blob(x - 2.6 * s, u + 25 * s, 0.9 * s), blob(x + 2.6 * s, u + 25 * s, 0.9 * s)), color: hex('#24202c'), tall: tall + 3, bevel: 0.6, skin: 0, shine: 0.8 },
  { d: pts([x - 2.4 * s, u + 23 * s], [x + 2.4 * s, u + 23 * s], [x, u + 19.6 * s]), color: hex('#ff9a2e'), tall: tall + 3.4, bevel: 0.8, skin: 0.1 },
  { d: join(0, rod(x - 5 * s, u + 17.6 * s, x + 5 * s, u + 17.6 * s, 1.6 * s), rod(x + 4 * s, u + 17 * s, x + 6 * s, u + 11 * s, 1.5 * s)), color: hex(ROJO), tall: tall + 2.6, bevel: 1.2, skin: 0.4 },
  { d: join(0.6, blob(x, u + 9.6 * s, 5.8 * s, 7.6 * s), blob(x - 2.6 * s, u + 24.6 * s, 2.8 * s, 3 * s), blob(x + 2.6 * s, u + 24.6 * s, 2.8 * s, 3 * s)), color: hex('#ffffff'), tall: tall + 1.4, bevel: 1.6, skin: 0.3 },
  { d: join(0, blob(x - 3.6 * s, u + 1 * s, 3.4 * s, 1.6 * s), blob(x + 3.6 * s, u + 1 * s, 3.4 * s, 1.6 * s)), color: hex('#ff9a2e'), tall: tall + 1, bevel: 1, skin: 0.2 },
  { d: join(1.4 * s, blob(x, u + 11 * s, 8.6 * s, 10.6 * s), blob(x, u + 23.6 * s, 6.6 * s, 6.4 * s), rod(x - 7.6 * s, u + 16 * s, x - 11 * s, u + 7 * s, 1.8 * s), rod(x + 7.6 * s, u + 16 * s, x + 11 * s, u + 7 * s, 1.8 * s)), color: hex('#2f3a58'), tall, bevel: 2.6, skin: 0.3, shine: 0.4, cast: 3 },
];
/** Un pez de costado. */
const pez = (x, u, s, color, raya, dir = 1, tall = 4) => [
  { d: blob(x + dir * 5 * s, u + 1.4 * s, 1 * s), color: hex('#24202c'), tall: tall + 2, bevel: 0.5, skin: 0, shine: 0.7 }, { d: blob(x + dir * 5 * s, u + 1.4 * s, 1.9 * s), color: hex('#ffffff'), tall: tall + 1.4, bevel: 0.6, skin: 0 },
  { d: join(0.6, blob(x, u, 8 * s, 5 * s), pts([x - dir * 6 * s, u], [x - dir * 13 * s, u + 5 * s], [x - dir * 13 * s, u - 5 * s]), pts([x - 3 * s, u + 4 * s], [x + 3 * s, u + 4 * s], [x - dir * 3 * s, u + 8 * s])), color: (px) => (Math.sin(((px - x) * 1.3) / s) > 0.35 ? rgb(raya) : rgb(color)), tall, bevel: 1.8, skin: 0.2, shine: 0.6 },
];

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** La estación de los trenes al mar: el arco de vidrio, el reloj y el tren esperando. */
function estacion() {
  const W = 284;
  const m = W / 2;
  const boca = arch(m - 52, -3, m + 52, 112, 44);
  return casa(W, '#e6c08a', FULL, [
    // El reloj, colgado del arco.
    { d: join(0, rod(m, 88, m, 95, 0.9), rod(m, 88, m + 5, 85.6, 0.9)), color: hex('#24202c'), tall: 13, bevel: 0.5, skin: 0 },
    { d: blob(m, 88, 10.4), color: hex('#fffdf2'), tall: 11, bevel: 1, skin: 0.1, lit: hex('#fff2c0') }, { d: blob(m, 88, 13), color: hex(ORO), tall: 11, bevel: 1.8, skin: 0.2, shine: 0.7, cast: 5 },
    f.sign(m - 49, m + 49, 58, 69, 'TRENES AL MAR', { bg: '#24608a', fg: '#ffffff', edge: '#ffffff', cap: 7.6, seed: 15101, out: 9, lit: '#e8fbff' }),
    adentro(
      // El tren, de trompa, con las luces prendidas.
      [-1, 1].map((k) => [{ d: blob(m + k * 15, 15, 3.6), color: hex('#fff6c8'), tall: 8, bevel: 1.4, skin: 0, glow: 0.5 }, { d: rect(m + k * 11 - 8.4, 27, m + k * 11 + 8.4, 44, 2), color: vidrio(), tall: 6.4, bevel: 1, skin: 0, shine: 0.8 }]),
      { d: pts([m - 22, 9], [m + 22, 9], [m + 14, 1], [m - 14, 1]), color: hex('#3a3444'), tall: 7, bevel: 1.4, skin: 0.3 },
      { d: rect(m - 23, 19, m + 23, 23.6, 0.6), color: hex('#ffd84f'), tall: 6.2, bevel: 0.8, skin: 0.2 },
      { d: join(2, rect(m - 24, 6, m + 24, 40, 3), blob(m, 40, 24, 13)), color: painted('#3f8fc8', 15103, { damp: 0 }), tall: 5, bevel: 2.6, skin: 0.3, shine: 0.5, cast: 3 },
      // El andén de cada lado, con sus valijas.
      [-1, 1].map((k) => { const x = m + k * 39; return [{ d: join(0, ring(rect(x - 3, 20, x + 3, 24, 1), rect(x - 1.8, 19, x + 1.8, 22.8, 0.5))), color: hex('#5a3420'), tall: 7, bevel: 0.6, skin: 0 }, { d: rect(x - 7, 9, x + 7, 20.6, 1.6), color: (px) => (Math.abs(Math.abs(px - x) - 4) < 0.8 ? hex('#ffe9b8') : rgb(k < 0 ? '#d8543a' : '#4fae6a')), tall: 6, bevel: 1.6, skin: 0.4, cast: 2 }, { d: rect(x - 14, -2, x + 14, 9, 0.6), color: painted('#d9cbb0', 15105 + k), tall: 3, bevel: 1.2, skin: 0.4 }]; }),
      // El abanico de vidrio: del otro lado se ve el mar.
      { d: both(boca, join(0, ...[-0.9, -0.45, 0, 0.45, 0.9].map((a) => rod(m, 70, m + Math.sin(a) * 70, 70 + Math.cos(a) * 60, 0.9)), rect(m - 60, 69, m + 60, 71, 0), ring(blob(m, 70, 27), blob(m, 70, 25.4)))), color: hex('#3a5a6a'), tall: 2, bevel: 0.6, skin: 0 },
      { d: both(boca, rect(m - 60, 70, m + 60, 120, 0)), color: (x, y) => mixColor(hex('#fff0c0'), hex('#8fd4ec'), smooth(74, 108, H - y)), h: () => -1, flat: true, skin: 0.1, shine: 0.6 },
      { d: boca, color: (x, y) => mixColor(hex('#7a6a78'), hex('#d8b898'), smooth(0, 70, H - y)), h: () => -2, flat: true, skin: 0.2 },
    ),
    { d: ring(arch(m - 60, -3, m + 60, 120, 50), boca), color: painted('#fff4dc', 15107, { damp: 0.1 }), tall: 5, bevel: 2, skin: 0.5, cast: 5 },
    [34, W - 34].map((x, i) => [door(x, 28, 50, '#24608a', { leaves: 2, transom: 8, rise: 8, trim: '#fff4dc', seed: 15109 + i }), windowAt(x, 82, 26, 32, { trim: '#fff4dc', frame: '#24608a', arch: 9, seed: 15111 + i })]),
    [66, W - 66].map((x, i) => wallLamp(x, 40, i ? -1 : 1)),
    f.cornice(0, W, 125, '#fff4dc', { seed: 15115 }),
    plinth(0, W, 12, '#a87a50', { seed: 15117 }),
    wall(0, W, FULL, '#ecc890', { seed: 15119, damp: 0.15 }),
  ], { lamps: [{ x: m, up: 60, r: 60, k: 0.8 }] });
}

/** La bailanta: parlantes hasta el techo, palmeras de neón y la bola de espejos. */
function bailanta() {
  const W = 266;
  const m = W / 2;
  const neon = (d, color) => ({ d, color: hex(color), tall: 6, bevel: 1.1, skin: 0, shine: 0.6, glow: 0.45, lit: lighter(color, 0.3), cast: 3 });
  const palmaNeon = (x, dir) => [neon(hojas(x, 113, 0.86), '#7af0a0'), neon(join(0, rod(x - dir * 5, 77, x - dir * 3, 95, 1.5), rod(x - dir * 3, 95, x, 113, 1.4)), '#ffb84a')];
  return casa(W, '#5a3a8a', FULL, [
    f.sign(m - 58, m + 58, 94, 116, 'BAILANTA', { bg: '#2a1a4a', fg: '#ff6ab0', edge: '#ffe14d', cap: 14.5, seed: 15201, out: 7, lit: '#ff9ad0' }),
    lamparas(m - 60, m + 60, 118.4, 17, 1.6), lamparas(m - 60, m + 60, 91.8, 17, 1.6),
    palmaNeon(32, 1), palmaNeon(W - 32, -1),
    // Las notas.
    neon(join(0, blob(m - 34, 125, 2.6, 2), rod(m - 31.8, 125, m - 31.8, 134, 0.8), blob(m + 26, 124, 2.6, 2), rod(m + 28.2, 124, m + 28.2, 133, 0.8), rod(m + 28.2, 133, m + 32, 130, 0.9)), '#7ad8ff'),
    // La entrada, con la bola de espejos y las luces de la pista.
    adentro(
      { d: blob(m, 58, 9), color: (x, y) => { const k = hash(Math.floor((x - m) / 2.4), Math.floor((H - y) / 2.4), 15203); return mixColor(hex('#8a9ab8'), hex(k > 0.7 ? '#ff9ad0' : k > 0.4 ? '#a0f0ff' : '#ffffff'), 0.4 + 0.6 * k); }, tall: 8, bevel: 6, skin: 0, shine: 0.9, glow: 0.2 },
      { d: rod(m, 66, m, 76, 0.6), color: hex('#c8d0da'), tall: 4, bevel: 0.4, skin: 0 },
      // Los que bailan, de espaldas.
      [[-19, '#ff7a2a', '#24181c', 1], [0, '#2fb0b8', '#5a3420', 0.92], [19, '#ffe14d', '#24181c', 1]].map(([dx, ropa, pelo, k], i) => [
        { d: blob(m + dx, 32 * k, 5, 5.4), color: rgb(pelo), tall: 6, bevel: 2, skin: 0.6 },
        { d: join(0, rod(m + dx - 6, 23 * k, m + dx - 10, 38, 1.7), rod(m + dx + 6, 23 * k, m + dx + 9, 36 + i * 2, 1.7)), color: hex('#c98a62'), tall: 5, bevel: 1.2, skin: 0.3 },
        { d: join(1, blob(m + dx, 19 * k, 7, 8.6), pts([m + dx - 6, 14], [m + dx + 6, 14], [m + dx + 9, 3], [m + dx - 9, 3])), color: rgb(ropa), tall: 5, bevel: 2, skin: 0.5, cast: 2 },
      ]),
      { d: rect(m - 34, -2, m + 34, 76, 0.4), color: (x, y) => { const a = Math.atan2(x - m, H - y - 58 + 0.01); const rayo = smooth(0.1, 0.7, Math.sin(a * 11)); return mixColor(mixColor(hex('#3a1a5a'), hex('#8a3a8a'), smooth(70, 0, H - y)), hex(Math.sin(a * 5.5) > 0 ? '#ff8ac0' : '#7ad8ff'), 0.5 * rayo); }, h: () => -1.8, flat: true, skin: 0.1 },
    ),
    f.frameAround(m - 34, m + 34, 76, '#ffe14d', { seed: 15205, border: 5 }),
    [0, 1].map((i) => [parlante(m - 58 - i * 27, 0, 1.24, i ? '#e8407a' : '#2fa0a8', i), parlante(m + 58 + i * 27, 0, 1.24, i ? '#e8407a' : '#2fa0a8', 4 + i), parlante(m - 58 - i * 27, 37.6, 0.94, i ? '#2fa0a8' : '#ff8a2a', 8 + i), parlante(m + 58 + i * 27, 37.6, 0.94, i ? '#2fa0a8' : '#ff8a2a', 12 + i)]),
    plinth(0, W, 8, '#3a2460', { seed: 15207 }),
    wall(0, W, FULL, '#6a4698', { seed: 15209, damp: 0.1 }),
  ], { lamps: [{ x: m, up: 50, r: 90, k: 0.9 }] });
}

/** La pensión: tres pisos de ventanas, cada una distinta, y la ropa de todos al sol. */
function pension() {
  const W = 240;
  return casa(W, '#7ab09a', FULL, [
    [...'PENSIÓN'].map((l, i) => f.sign(4, 23, 113 - i * 14, 126.4 - i * 14, l, { bg: '#fff4dc', fg: '#a8342a', cap: 10, seed: 15301 + i, out: 6, lit: '#ffffff' })),
    soga(30, 126, 88, [['camiseta', '#e8567a'], ['toalla', '#ffffff', '#3f8fc0'], ['pantalon', '#3a5a8a'], ['medias', '#f2b62e'], ['camiseta', '#ffffff', '#4fae6a'], ['toalla', '#ffd84f']], 15311, 1),
    soga(136, 232, 88, [['medias', '#ffffff'], ['camiseta', '#ff8a3a'], ['toalla', '#8a5fc0', '#ffffff'], ['camiseta', '#3fa8a0'], ['pantalon', '#7a4a2a']], 15313, 1),
    [46, 94, 142, 190].map((x, i) => [windowAt(x + 8, 96, 27, 30, { trim: '#fff4dc', frame: '#5a3a2a', shutter: ['#a8342a', null, '#a8342a', null][i], seed: 15321 + i }), i % 2 ? flowerBox(x + 8, 93, 28, 15325 + i) : []]),
    f.cat(174, 2, { color: '#f4f0e8', s: 0.9, stripes: false }),
    door(62, 30, 56, '#a8342a', { leaves: 2, transom: 9, trim: '#fff4dc', seed: 15331 }),
    f.poster(98, 26, 22, 28, '#fff8e0', [['HAY', 5, '#a8342a'], ['PIEZAS', 5, '#24476e'], ['CON SOL', 4.4, '#a8342a']], [], { seed: 15333 }),
    windowAt(134, 22, 30, 38, { trim: '#fff4dc', frame: '#5a3a2a', bars: { step: 5 }, lace: true, seed: 15335 }),
    wallLamp(41, 46, 1),
    molding(0, W, [[132, 138, 3], [65, 67.6, 1.8]], '#fff4dc', { seed: 15337, cast: 4 }),
    plinth(0, W, 13, '#4f7f6e', { seed: 15339 }),
    wall(0, W, FULL, '#86bca6', { seed: 15341, damp: 0.3 }),
  ], { lamps: [{ x: 42, up: 48, r: 26, k: 0.9 }] });
}

/** La terminal: tres colectivos con la trompa asomada, listos para salir. */
function parada() {
  const W = 280;
  return casa(W, '#e8a03a', 118, [
    f.sign(24, W - 24, 90, 106, 'COLECTIVOS A TODOS LADOS', { bg: '#24476e', fg: '#ffffff', edge: '#ffd84f', cap: 9, seed: 15401, out: 6, lit: '#ffffff' }),
    [97, 183].map((x, i) => columna(x, 0, 81, 3.4, '#fff4dc', 15403 + i * 2)),
    adentro(
      colectivo(54, 1, '#d8432f', '15 S', 1), colectivo(140, 1, '#3a8f5a', '61 N', 2, '#ffe9b8'), colectivo(226, 1, '#2f6ab8', '39 O', 3),
      { d: rect(14, -2, W - 14, 80, 0.4), color: (x, y) => mixColor(hex('#5a4a54'), hex('#b89a80'), smooth(0, 80, H - y)), h: () => -2, flat: true, skin: 0.2 },
    ),
    f.frameAround(14, W - 14, 80, '#fff4dc', { seed: 15409, border: 6 }),
    f.balustrade(0, W, 111, '#fff4dc', { seed: 15411, h: 12, posts: 6 }),
    molding(0, W, [[107, 112, 3]], '#fff4dc', { seed: 15413, cast: 4 }),
    plinth(0, W, 10, '#a86a28', { seed: 15415 }),
    wall(0, W, 112, '#f0ac48', { seed: 15417 }),
  ], { lamps: [{ x: 140, up: 74, r: 90, k: 0.5 }] });
}

/** El mercado: techo a dos aguas de fierro y vidrio, y los puestos con sus toldos. */
function mercado() {
  const W = 272;
  const m = W / 2;
  const techo = pts([4, 84], [W - 4, 84], [m, 136]);
  const puesto = (x0, color, i, cosas) => [
    f.awning(x0, x0 + 66, 44, 58, [color, '#ffffff'], { stripe: 8.4, seed: 15501 + i, out: 9 }),
    cosas(x0),
    { d: rect(x0 + 1, 0, x0 + 65, 16, 0.8), color: wood('#c98d4e', 15505 + i, { across: true }), tall: 4, bevel: 1.2, skin: 0.5, cast: 3 },
  ];
  return casa(W, '#4f8f7a', FULL, [
    f.sign(m - 56, m + 56, 72, 86, 'MERCADO DEL SUR', { bg: '#fff4dc', fg: '#2f6a54', edge: ORO, cap: 8.4, seed: 15511, out: 9, lit: '#ffffff' }),
    { d: join(0, blob(m, 107, 9), ), color: (x, y) => mixColor(hex('#ffd84f'), hex('#ff9a3a'), smooth(4, 9, Math.hypot(x - m, H - y - 107))), tall: 7, bevel: 3, skin: 0.3, cast: 3 },
    { d: join(0, ...Array.from({ length: 12 }, (_, i) => rod(m + 11 * Math.cos(i * TAU / 12), 107 + 11 * Math.sin(i * TAU / 12), m + 14.6 * Math.cos(i * TAU / 12), 107 + 14.6 * Math.sin(i * TAU / 12), 1.2))), color: hex('#ffb83a'), tall: 6, bevel: 1, skin: 0.2 },
    { d: both(techo, join(0, ...Array.from({ length: 13 }, (_, i) => rod(m + (i - 6) * 21, 82, m + (i - 6) * 8, 138, 0.9)), rect(0, 99, W, 100.8, 0))), color: hex('#2f6a54'), tall: 4, bevel: 0.7, skin: 0.1 },
    { d: join(0, rod(3, 85, m, 137, 3), rod(W - 3, 85, m, 137, 3), rod(0, 85, W, 85, 2.6)), color: painted('#2f6a54', 15513, { damp: 0 }), tall: 7, bevel: 2, skin: 0.4, shine: 0.3, cast: 5 },
    { d: techo, color: vidrio('#8fd0dc', '#eefbfc', 40), tall: 2, bevel: 0.6, skin: 0, shine: 0.8, lit: hex('#ffdc94') },
    adentro(
      puesto(14, ROJO, 0, (x) => [c.crate(x + 4, 16, 28, 'manzana', 15521, { h: 11 }), c.crate(x + 34, 16, 28, 'naranja', 15523, { h: 11 })]),
      puesto(m - 33, AZUL, 1, (x) => c.row(x + 4, x + 63, 16, [c.cheese(), c.jar(['#d8432f', '#ffd84f']), c.loaf(12, 6), c.jar(['#4fae6a', '#f2b62e'])], 15525, 2)),
      puesto(W - 80, VERDE, 2, (x) => [c.crate(x + 4, 16, 28, 'lechuga', 15527, { h: 11 }), c.crate(x + 34, 16, 28, 'limon', 15529, { h: 11 })]),
      c.hangingLamp(47, 60, 70, '#a8342a'), c.hangingLamp(m, 60, 70, '#a8342a'), c.hangingLamp(W - 47, 60, 70, '#a8342a'),
      { d: rect(9, -2, W - 9, 70, 0.4), color: (x, y) => mixColor(hex('#b87a4a'), hex('#ffe6b0'), smooth(6, 62, H - y)), h: () => -2, flat: true, skin: 0.2 },
    ),
    [9, 91, W - 91, W - 9].map((x, i) => columna(x, 0, 80, 3.2, '#2f6a54', 15531 + i * 2)),
    // El cielo, a los costados del techo.
    { d: rect(0, 0, W, 86, 0.4), color: painted('#4f8f7a', 15541), tall: 1, bevel: 1, skin: 0.4 },
    wall(0, W, FULL, '#a8d8ec', { seed: 15543, damp: 0 }),
  ], { lamps: [{ x: 47, up: 50, r: 50, k: 0.8 }, { x: m, up: 50, r: 50, k: 0.8 }, { x: W - 47, up: 50, r: 50, k: 0.8 }] });
}

/** El vagón que ahora es un bar: en su pedacito de vía, con las mesas afuera. */
function vagon() {
  const W = 272;
  const [x0, x1] = [20, W - 20];
  const rueda = (x) => [{ d: blob(x, 13, 2.6), color: hex(ORO), tall: 9, bevel: 1, skin: 0, shine: 0.7 }, { d: join(0, ...[0, 1, 2].map((k) => rod(x - 6 * Math.cos(k * 1.05), 13 - 6 * Math.sin(k * 1.05), x + 6 * Math.cos(k * 1.05), 13 + 6 * Math.sin(k * 1.05), 0.8)), ring(blob(x, 13, 8.6), blob(x, 13, 6))), color: hex('#3a3444'), tall: 7.4, bevel: 1.2, skin: 0.2, cast: 3 }];
  return casa(W, '#9fd4e6', FULL, [
    lamparitas(4, W - 4, 113, 2),
    c.bistro(66, { table: '#fff4dc', chair: '#d8432f' }), c.bistro(206, { table: '#fff4dc', chair: '#d8432f' }),
    f.sign(70, W - 70, 76.4, 87, 'EL VAGÓN DEL SUR', { bg: '#7a2438', fg: '#ffd86a', edge: ORO, cap: 7.4, seed: 15601, out: 9, lit: '#ffe58a' }),
    // La puerta del medio, con su escalerita.
    { d: join(0, ...[0, 1, 2].map((i) => rect(124 - i * 1.6, 4 + i * 6, 148 + i * 1.6, 8 + i * 6, 0.6).in ? rect(124 + i, 4 + i * 6, 148 - i, 7.4 + i * 6, 0.6) : rect(0, 0, 0, 0))), color: wood('#c98d4e', 15603, { across: true }), tall: 11, bevel: 1, skin: 0.4, cast: 3 },
    { d: rect(130, 46, 142, 66, 1.4), color: vidrio('#ffd890', '#fff4cc', 20), tall: 9, bevel: 0.8, skin: 0, shine: 0.8, lit: hex('#ffe6a0') }, { d: blob(143.6, 42, 1.4), color: hex(ORO), tall: 10, bevel: 1, skin: 0, shine: 0.8 },
    { d: rect(125, 24, 147, 72, 1.4), color: wood('#c8843a', 15605), tall: 8, bevel: 1.4, skin: 0.4, cast: 3 },
    [44, 76, 107, 165, 196, 228].map((x, i) => [
      adentro(
        i % 2 ? { d: join(0, blob(x, 55, 3.6, 4), blob(x, 46, 6, 5)), color: hex(['#5a3a2a', '#2b2838', '#8a5030'][i >> 1]), tall: 3, bevel: 2, skin: 0.3 } : c.tableLamp(x, 44, 13, '#d8432f'),
        { d: rect(x - 11, 44, x + 11, 67, 3), color: (px, y) => mixColor(hex('#ffb86a'), hex('#fff0c0'), smooth(44, 66, H - y)), h: () => -1, flat: true, skin: 0.1, lit: hex('#ffd890') },
      ),
      { d: ring(rect(x - 13, 42, x + 13, 69, 4), rect(x - 11, 44, x + 11, 67, 3)), color: hex(ORO), tall: 8, bevel: 1, skin: 0.1, shine: 0.7, cast: 2 },
    ]),
    { d: join(0, rect(x0 + 2, 37, x1 - 2, 38.4, 0.4), rect(x0 + 2, 28, x1 - 2, 29.4, 0.4)), color: hex(ORO), tall: 7.6, bevel: 0.6, skin: 0, shine: 0.6 },
    { d: join(0, rect(x0 - 5, 73, x1 + 5, 78, 2), both(blob(136, 74, 126, 15), rect(x0 - 5, 74, x1 + 5, 100, 0))), color: painted('#d9cbb0', 15607, { damp: 0 }), tall: 8, bevel: 2.4, skin: 0.4, cast: 6 },
    { d: rect(x0, 21, x1, 75, 2), color: (x, y) => (H - y > 38 ? rgb(VERDE) : mixColor(rgb('#256450'), rgb(VERDE), 0.4)), tall: 6, bevel: 2.4, skin: 0.4, shine: 0.4, cast: 5 },
    [46, 66, 206, 226].map(rueda),
    { d: join(0, rect(x0 + 4, 15, x1 - 4, 21, 1), rod(x0 - 8, 18, x0 + 4, 18, 2), rod(x1 - 4, 18, x1 + 8, 18, 2)), color: hex('#3a3444'), tall: 4, bevel: 1.2, skin: 0.2 },
    { d: rect(0, 2.4, W, 5, 0.6), color: hex('#9aa4b4'), tall: 5, bevel: 0.8, skin: 0.1, shine: 0.6, cast: 2 },
    { d: join(0, ...Array.from({ length: 13 }, (_, i) => rect(4 + i * 21, -2, 16 + i * 21, 3, 0.6))), color: wood('#7a5234', 15609, { across: true }), tall: 3.4, bevel: 1, skin: 0.5 },
    palmera(18, 6, 96, 1.2, { dx: -3, tall: 3 }), palmera(250, 6, 102, 1.2, { dx: 5, tall: 3 }),
    bush(80, 92, 44, 20, 15611, { leaves: 150, size: 4.4 }), bush(188, 96, 48, 22, 15613, { leaves: 170, size: 4.4 }), bush(136, 86, 40, 20, 15615, { leaves: 120, size: 4.4, flowers: ['#e8567a'], blooms: 8 }),
    { d: within((x, y) => 16 + 1.6 * Math.sin(x / 13) - (H - y), [0, Y(20), W, Y(-3)]), color: painted('#d8c8a0', 15617, { damp: 0 }), tall: 1.4, bevel: 2, skin: 1.8 },
    { d: within((x, y) => 60 + 3 * Math.sin(x / 27) - (H - y), [0, Y(66), W, Y(-3)]), color: painted('#8fbf5a', 15619, { damp: 0 }), tall: 0.8, bevel: 2, skin: 1.4 },
    wall(0, W, FULL, '#a8d8ec', { seed: 15621, damp: 0 }),
  ], { lamps: [{ x: 90, up: 56, r: 70, k: 0.7 }, { x: 182, up: 56, r: 70, k: 0.7 }] });
}

/** La casa de los mosaicos: cada azulejo, de un color distinto. */
function mosaicos() {
  const W = 232;
  const m = W / 2;
  const azulejo = (x, y) => {
    const [i, j] = [Math.floor(x / 8), Math.floor((H - y) / 8)];
    const [a, b] = [(x % 8) - 4, ((((H - y) % 8) + 8) % 8) - 4];
    if (Math.max(Math.abs(a), Math.abs(b)) > 3.6) return hex('#fff4e0');
    const base = rgb(['#3f9ac0', '#f2b62e', '#e8703a', '#3fa8a0', '#fff0d0', '#e8567a', '#5a7ac8'][Math.floor(hash(i, j, 15701) * 7)]);
    const k = hash(i, j, 15702);
    const dibujo = k < 0.3 ? Math.hypot(a, b) < 2 : k < 0.6 ? Math.abs(a) + Math.abs(b) < 2.6 : k < 0.8 ? a > b : false;
    return dibujo ? mixColor(base, hex('#ffffff'), 0.6) : base;
  };
  return casa(W, '#5fa8b0', 118, [
    { d: join(0, ...Array.from({ length: 8 }, (_, i) => rod(m, 92, m + 11 * Math.cos(i * TAU / 8), 92 + 11 * Math.sin(i * TAU / 8), 1.6))), color: hex('#f2b62e'), tall: 6, bevel: 1.2, skin: 0.2 }, { d: blob(m, 92, 6), color: hex('#ff8a3a'), tall: 8, bevel: 3, skin: 0.3, cast: 2 },
    { d: both(f.crest(m - 34, m + 34, 107, 15), rect(m - 40, 81, m + 40, 130, 0)), color: painted('#fff4e0', 15703, { damp: 0 }), tall: 4, bevel: 2, skin: 0.5, cast: 4 },
    door(m, 32, 62, '#2f5f96', { leaves: 2, transom: 10, rise: 12, trim: '#fff4e0', keystone: true, seed: 15705 }),
    [46, W - 46].map((x, i) => [windowAt(x, 26, 38, 48, { trim: '#fff4e0', frame: '#2f5f96', arch: 12, bars: { step: 5.4, hoops: true }, lace: true, seed: 15707 + i }), flowerBox(x, 22, 42, 15711 + i, { flowers: ['#ffffff', '#ffd84f', '#e8567a'] })]),
    [80, W - 80].map((x, i) => wallLamp(x, 44, i ? -1 : 1)),
    f.balustrade(0, W, 105, '#fff4e0', { seed: 15713, h: 12, posts: 4 }),
    molding(0, W, [[101, 106, 3], [81, 83.4, 1.6]], '#fff4e0', { seed: 15715, cast: 4 }),
    plinth(0, W, 11, '#3f7f8a', { seed: 15717 }),
    { ...wall(0, W, 106, '#5fa8b0', { seed: 15719 }), color: azulejo, h: (x, y) => (Math.max(Math.abs((x % 8) - 4), Math.abs(((((H - y) % 8) + 8) % 8) - 4)) > 3.5 ? 0 : 0.7), shine: 0.5 },
  ], { lamps: [{ x: 80, up: 46, r: 26, k: 0.9 }, { x: W - 80, up: 46, r: 26, k: 0.9 }] });
}

/** El pasaje de las macetas: un arco entre dos casitas y, adentro, una callecita llena de plantas. */
function pasaje() {
  const W = 246;
  const m = W / 2;
  const boca = arch(m - 32, -2, m + 32, 86, 28);
  const colgada = (x, u, i) => { const flores = [VIVOS[i % 8], '#ffffff']; return [bush(x, u + 7, 6.4, 4.6, 15801 + i, { leaves: 16, size: 2.2, flowers: flores, blooms: 4 }), { d: pts([x - 4.4, u + 4], [x + 4.4, u + 4], [x + 3, u - 4], [x - 3, u - 4]), color: painted(['#c8643a', '#3f8fc0', '#f2b62e', '#8a5fc0'][i % 4], 15841 + i, { damp: 0 }), tall: 5, bevel: 1.2, skin: 0.4, cast: 3 }]; };
  return casa(W, '#f2a08a', 126, [
    f.sign(m - 40, m + 40, 91, 102, 'PASAJE DE LAS FLORES', { bg: '#2f6a54', fg: '#ffffff', edge: '#ffffff', cap: 5.6, seed: 15861, out: 5 }),
    f.cat(m + 8, 2, { color: '#5a5468', s: 0.86, dir: -1 }),
    adentro(
      // La callecita se va achicando hasta un pedazo de cielo.
      [-1, 1].map((k) => [0, 1, 2].map((i) => { const t = i / 3; const x = m + k * lerp(26, 11, t); return [bush(x, 14 + i * 7, 6 - i * 1.4, 4.4 - i, 15871 + i * 2 + k, { leaves: 16, size: 2.4 - i * 0.4, flowers: [VIVOS[(i * 2 + k + 1) % 8]], blooms: 3 }), { d: rect(x - 3.6 + i * 0.8, 4 + i * 7, x + 3.6 - i * 0.8, 10.6 + i * 7, 0.8), color: hex('#c8643a'), tall: 3, bevel: 1, skin: 0.3 }]; })),
      [-1, 1].map((k) => [0, 1].map((i) => ({ d: pts([m + k * lerp(28, 18, i), 34 + i * 3], [m + k * lerp(22, 15, i), 35 + i * 3], [m + k * lerp(22, 15, i), 54 - i * 2], [m + k * lerp(28, 18, i), 57 - i * 2]), color: hex(i ? '#ffe6a0' : '#ffd890'), tall: 1, bevel: 0.5, skin: 0, lit: hex('#ffe6a0') }))),
      { d: join(0, ...[0, 1, 2, 3].map((i) => rod(m - 26 + i * 5, 68 - i * 4.4, m + 26 - i * 5, 68 - i * 4.4, 0.4))), color: hex('#fff4dc'), tall: 2, bevel: 0.3, skin: 0 },
      { d: both(boca, pts([m - 34, -2], [m + 34, -2], [m + 8, 28], [m - 8, 28])), color: (x, y) => { const t = clamp((H - y) / 28); return (Math.floor((x - m) / lerp(8, 2.4, t) + 40) + Math.floor(t * (1 + t) * 5)) % 2 ? hex('#d8b890') : hex('#c09a72'); }, h: () => 0, flat: true, skin: 0.4 },
      { d: both(boca, rect(m - 8, 27, m + 8, 90, 0)), color: (x, y) => mixColor(hex('#fff0c0'), hex('#8fd0e8'), smooth(30, 76, H - y)), h: () => -1, flat: true, skin: 0 },
      { d: boca, color: (x, y) => mixColor(rgb(x < m ? '#e8b04a' : '#5fb0b8'), hex('#fff0d0'), 0.45 * smooth(30, 8, Math.abs(x - m)) + 0.1 * smooth(20, 80, H - y)), h: () => -1.4, flat: true, skin: 0.4 },
    ),
    { d: ring(arch(m - 38, -2, m + 38, 92, 32), boca), color: painted('#fff4dc', 15863, { damp: 0.1 }), tall: 4, bevel: 2, skin: 0.5, cast: 4 },
    // Las macetas, por toda la pared.
    [[16, 78], [36, 88], [58, 80], [70, 98], [20, 104], [46, 108]].flatMap(([x, u], i) => [colgada(x, u, i), colgada(W - x, u, i + 6)]),
    [40, W - 40].map((x, i) => [windowAt(x, 26, 34, 40, { trim: '#fff4dc', frame: '#2f6a54', shutter: '#3f8a6a', lace: true, seed: 15865 + i }), pot(x, 15867 + i, { size: 0.9, flowers: ['#ffd84f', '#e8567a'] })]),
    f.roofTiles(0, W, 117, 127, { seed: 15869, cast: 6 }),
    plinth(0, W, 12, '#b8604a', { seed: 15883 }),
    wall(0, W, 120, '#f6aa92', { seed: 15885, damp: 0.2 }),
  ], { lamps: [{ x: m, up: 40, r: 50, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [VERDE, '#ffffff'], front: VERDE };

/** Tortillas a la parrilla: la parrilla prendida en la vidriera y las pilas recién hechas. */
const tortilleria = () => local({
  ...BASE, w: 204, wall: '#c8543a', seed: 15900, name: 'TORTILLAS', board: { bg: '#fff0cc', fg: '#8a2a1a', edge: '#8a2a1a', cap: 10.8, lit: '#ffffff' }, stripes: ['#f2b62e', '#ffffff'], front: '#5a3420', back: '#f7d8a0', panes: 1,
  outside: c.chalkboard(18, [{ text: 'CON', color: '#f7d65a', cap: 4 }, 'QUESO'], { w: 26, h: 30 }),
  goods: (x0, x1, u0) => {
    const xs = [0.14, 0.38, 0.62, 0.86].map((k) => lerp(x0, x1, k));
    return adentro(
      xs.map((x, i) => tortilla(x, u0 + 47, 10, i, 5)),
      { d: join(0, ...xs.map((x) => rod(x, u0 + 57, x, u0 + 63, 0.5)), rod(x0, u0 + 62, x1, u0 + 62, 0.9)), color: hex('#3a3444'), tall: 4, bevel: 0.5, skin: 0 },
      // Las que se están haciendo, de canto, y las brasas.
      xs.map((x, i) => ({ d: rect(x - 11, u0 + 27, x + 11, u0 + 30.6, 1.7), color: hex(['#f4cc80', '#e0a050', '#f4cc80', '#d08a3a'][i]), tall: 8, bevel: 1.4, skin: 0.8, cast: 2 })),
      { d: join(0, rod(x0 + 2, u0 + 26, x1 - 2, u0 + 26, 1), ...Array.from({ length: 21 }, (_, i) => blob(lerp(x0 + 4, x1 - 4, i / 20), u0 + 25.6, 1.4))), color: hex('#4a4456'), tall: 7, bevel: 0.8, skin: 0.1, shine: 0.6 },
      { d: join(0, ...Array.from({ length: 24 }, (_, i) => blob(lerp(x0 + 7, x1 - 7, i / 23), u0 + 15 + 2.4 * hash(i, 1, 15901), 3 + hash(i, 2, 15901)))), color: (x, y) => mixColor(hex('#ff5a1e'), hex('#ffd84f'), hash(Math.floor(x / 3), Math.floor(y / 3), 15903)), tall: 5, bevel: 2, skin: 0.8, glow: 0.6 },
      { d: rect(x0 + 2, u0, x1 - 2, u0 + 15, 1), color: brickWall(0, 10, 10, { seed: 15905 }).color, h: brickWall(0, 10, 10, { seed: 15905 }).h, flat: true, skin: 0.4 },
      { d: rect(x0 + 3, u0 + 12, x1 - 3, u0 + 25, 0.6), color: hex('#4a2018'), tall: 1, bevel: 0.5, skin: 0.2 },
    );
  },
});

/** Todo para la playa: sombrillas, baldecitos y flotadores, a la vuelta del tren. */
const sombrilla = (x, u, r, a, b, tall = 5) => [
  { d: blob(x, u + r * 0.82, 1.4), color: hex(ORO), tall: tall + 3, bevel: 1, skin: 0 },
  { d: cut(both(blob(x, u, r, r * 0.8), rect(x - r, u, x + r, u + r, 0)), join(0, ...[-0.75, -0.25, 0.25, 0.75].map((k) => blob(x + k * r, u - 0.6, r * 0.25, 2)))), color: (px, y) => (Math.floor((Math.atan2(px - x, H - y - u + r * 0.3) / 0.42) + 20) % 2 ? rgb(a) : rgb(b)), tall, bevel: 2.4, skin: 0.3, shine: 0.3, cast: 3 },
  { d: rod(x, u - r * 1.1, x, u + r * 0.4, 0.8), color: hex('#fff4dc'), tall: tall - 1, bevel: 0.6, skin: 0 },
];
const balde = (color) => (x, u) => ({ w: 18, parts: [
  { d: join(0, rod(x + 14, u + 4, x + 17, u + 19, 0.9), blob(x + 13.8, u + 4, 2.2, 3.4)), color: hex('#ffe14d'), tall: 7, bevel: 0.9, skin: 0, shine: 0.6 }, { d: f.star(x + 7, u + 6, 2.8), color: hex('#ffffff'), tall: 6.4, bevel: 0.5, skin: 0 },
  { d: ring(blob(x + 7, u + 12, 6.8, 6), blob(x + 7, u + 12, 6, 5.2)), color: hex('#ffffff'), tall: 3, bevel: 0.4, skin: 0 }, { d: join(0, pts([x, u + 12], [x + 14, u + 12], [x + 12, u], [x + 2, u]), rect(x - 0.6, u + 10.6, x + 14.6, u + 13, 0.8)), color: rgb(color), tall: 5, bevel: 1.6, skin: 0.1, shine: 0.7, cast: 2 }] });
const playa = () => local({
  ...BASE, w: 212, wall: '#ffd86a', seed: 15920, name: 'TODO PLAYA', board: { bg: '#2f9ac8', fg: '#ffffff', edge: '#ffffff', cap: 10.4, lit: '#ffffff' }, stripes: ['#2f9ac8', '#ffffff'], front: '#2f7aa8', back: '#fff2cc', panes: 1, side: 'left',
  goods: (x0, x1, u0) => adentro(
    sombrilla(lerp(x0, x1, 0.2), u0 + 43, 18, '#e8372f', '#ffffff'), sombrilla(lerp(x0, x1, 0.8), u0 + 43, 18, '#3fa8a0', '#ffe14d'),
    [[0.5, '#ff8a3a']].map(([k, col]) => ({ d: ring(blob(lerp(x0, x1, k), u0 + 48, 11), blob(lerp(x0, x1, k), u0 + 48, 5.6)), color: (x, y) => (Math.cos(Math.atan2(H - y - u0 - 48, x - lerp(x0, x1, k)) * 4) > 0.2 ? rgb(col) : hex('#ffffff')), tall: 5, bevel: 3.6, skin: 0, shine: 0.7, cast: 2 })),
    c.board(x0, x1, u0 + 23, '#ffffff'), c.row(x0 + 3, x1 - 2, u0 + 23, ['#e8372f', '#3f8fc0', '#4fae6a', '#e8567a', '#ff8a3a', '#8a5fc0'].map(balde), 15921, 1.4),
    c.beachBall(x0 + 12, u0 + 9.6, 9, ['#e8372f', '#ffffff', '#3f8fc0', '#ffe14d']),
    [0, 1, 2].map((i) => ({ d: join(0.6, blob(x0 + 34 + i * 13, u0 + 9, 5, 8), blob(x0 + 34 + i * 13, u0 + 4.6, 4)), color: rgb(['#ff6ab0', '#3fc0b0', '#ffb82e'][i]), tall: 4, bevel: 1.2, skin: 0.2, cast: 2 })),
    [0, 1, 2].map((i) => ({ d: join(0, rod(x0 + 34 + i * 13, u0 + 13.4, x0 + 31 + i * 13, u0 + 8.4, 0.8), rod(x0 + 34 + i * 13, u0 + 13.4, x0 + 37 + i * 13, u0 + 8.4, 0.8)), color: hex('#ffffff'), tall: 6, bevel: 0.6, skin: 0 })).map((p) => ({ ...p, tall: 6.4 })).reverse(),
    c.beachBall(x1 - 12, u0 + 9.6, 9, ['#ff8a3a', '#ffffff', '#4fae6a', '#ff6ab0']),
  ),
});

/** Percusión: tumbadoras, timbales, güiros y maracas. */
const tumbadora = (color) => (x, u) => ({ w: 21, parts: [
  { d: blob(x + 9, u + 34, 8.4, 2.4), color: hex('#fff0d0'), tall: 7, bevel: 1, skin: 0.3 }, { d: join(0, rect(x + 0.4, u + 28, x + 17.6, u + 31, 0.8), ...[1.6, 6.6, 11.6, 16.4].map((k) => rod(x + k, u + 24, x + k, u + 33, 0.6))), color: hex('#d9dee6'), tall: 7, bevel: 0.7, skin: 0, shine: 0.8 },
  { d: within((px, y) => { const t = clamp((H - y - u) / 34); return Math.min(5.4 + 4.6 * Math.sin(0.35 + t * 2.1) - Math.abs(px - x - 9), H - y - u, u + 34 - (H - y)); }, [x - 2, Y(u + 34), x + 20, Y(u)]), color: (px) => (Math.sin((px - x) * 1.5) > 0.8 ? darker(color, 0.2) : rgb(color)), tall: 5, bevel: 3, skin: 0.3, shine: 0.6, cast: 3 }] });
const maraca = (color) => (x, u) => ({ w: 13, parts: [
  { d: join(0, rect(x + 1, u + 12, x + 11, u + 13.6, 0.4)), color: hex('#ffe14d'), tall: 7, bevel: 0.4, skin: 0 }, { d: blob(x + 6, u + 13, 5.4, 6.4), color: rgb(color), tall: 5, bevel: 4, skin: 0.1, shine: 0.7, cast: 2 }, { d: rod(x + 6, u, x + 6, u + 8, 1.3), color: hex('#c98d4e'), tall: 4, bevel: 1, skin: 0.3 }] });
const percusion = () => local({
  ...BASE, w: 204, wall: '#3fa090', seed: 15940, name: 'PERCUSIÓN', board: { bg: '#e8407a', fg: '#ffffff', edge: '#ffe14d', cap: 10.6, lit: '#ffffff' }, stripes: ['#ff8a2a', '#ffe14d'], front: '#5a2a6a', back: '#ffe9b8', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 2, u0 + 37, ['#e8372f', '#4fae6a', '#ff8a3a', '#3f8fc0', '#e8567a', '#f2b62e', '#8a5fc0', '#3fa8a0'].map(maraca), 15941, 1), c.board(x0, x1, u0 + 37, '#8a5030'),
    c.row(x0 + 4, x1 - 2, u0 + 1, ['#d8432f', '#f2a02e', '#3f8fc0', '#d8432f', '#4fae6a'].map(tumbadora), 15943, 3),
  ),
});

/** Licuados: vasos altos de fruta, con sorbete y sombrillita. */
const licuado = (color) => (x, u) => ({ w: 19, parts: [
  { d: join(0, pts([x + 1, u + 20], [x + 11, u + 20], [x + 6, u + 26]), rod(x + 6, u + 14, x + 6, u + 25, 0.4)), color: hex('#ff6ab0'), tall: 7, bevel: 0.6, skin: 0 }, { d: rod(x + 10, u + 12, x + 14, u + 27, 0.9), color: hex('#ffffff'), tall: 6.4, bevel: 0.7, skin: 0 },
  { d: blob(x + 13.6, u + 17, 3.4), color: (px, y) => (Math.hypot(px - x - 13.6, H - y - u - 17) > 2.5 ? hex('#ff9a2e') : hex('#ffe08a')), tall: 7.4, bevel: 0.6, skin: 0 },
  { d: pts([x + 0.6, u + 17], [x + 14.6, u + 17], [x + 12, u], [x + 3.2, u]), color: (px, y) => (H - y - u > 14.6 ? lighter(color, 0.7) : px - x < 4.6 ? lighter(color, 0.5) : rgb(color)), tall: 5, bevel: 1.8, skin: 0, shine: 0.8, cast: 2 }] });
const licuados = () => local({
  ...BASE, w: 192, wall: '#b8dc7a', seed: 15960, name: 'LICUADOS', board: { bg: '#ff7a3a', fg: '#ffffff', edge: '#ffffff', cap: 11, lit: '#ffffff' }, stripes: ['#e8407a', '#ffffff'], front: '#3f8a4a', back: '#fff6d8', panes: 1, side: 'left',
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 2, u0 + 27, ['#ff5a7a', '#ffb82e', '#8acb4a', '#ff8a3a', '#a85ac0'].map(licuado), 15961, 3), c.board(x0, x1, u0 + 27, '#ffffff'),
    c.crate(x0 + 2, u0 + 1, 32, 'naranja', 15963, { h: 12 }), c.crate(x0 + 38, u0 + 1, 32, 'manzana', 15965, { h: 12 }), c.crate(x0 + 74, u0 + 1, 32, 'limon', 15967, { h: 12 }),
  ),
});

/** Camisas de fiesta: volados, flores y lentejuelas. */
const camisa = (color, dibujo, k) => (x, u) => ({ w: 27, parts: [
  { d: join(0, rod(x + 12.5, u + 28, x + 12.5, u + 32, 0.5), rod(x + 12.5, u + 32, x + 14.6, u + 33, 0.5)), color: hex('#8a94a4'), tall: 3, bevel: 0.4, skin: 0, shine: 0.7 },
  { d: join(0, pts([x + 8, u + 28], [x + 12.5, u + 28], [x + 12, u + 22]), pts([x + 17, u + 28], [x + 12.5, u + 28], [x + 13, u + 22])), color: hex('#ffffff'), tall: 7, bevel: 0.6, skin: 0.1 },
  { d: k ? join(0, ...[0, 1, 2, 3].map((i) => blob(x + 12.5, u + 19 - i * 5, 3.4, 2.4))) : join(0, ...[0, 1, 2, 3].map((i) => blob(x + 12.5, u + 19 - i * 5, 0.9))), color: k ? rgb(dibujo) : hex('#ffffff'), tall: 6.6, bevel: 1.2, skin: 0.2 },
  { d: join(1, rect(x + 4.6, u, x + 20.4, u + 28, 1.6), rod(x + 6, u + 26, x + 0.8, u + 14, 3), rod(x + 19, u + 26, x + 24.2, u + 14, 3)), color: (px, y) => { const [a, b] = [Math.sin(px * 1.1 + 2 * Math.sin(y * 0.4)), Math.sin(y * 1.2 + 1.4 * Math.sin(px * 0.5))]; return !k && a * b > 0.32 ? rgb(dibujo) : rgb(color); }, tall: 5, bevel: 1.8, skin: 0.4, shine: k ? 0.6 : 0.2, cast: 2 }] });
const camisas = () => local({
  ...BASE, w: 206, wall: '#e88ab0', seed: 15980, name: 'PILCHAS DE FIESTA', board: { bg: '#5a2a8a', fg: '#ffe14d', edge: '#ffe14d', cap: 8.6, lit: '#fff0a0' }, stripes: ['#5a2a8a', '#ff9ad0'], front: '#5a2a8a', back: '#ffe9f4', panes: 1,
  goods: (x0, x1, u0) => adentro(
    { d: join(0, rod(x0, u0 + 64, x1, u0 + 64, 0.9), rod(x0, u0 + 32, x1, u0 + 32, 0.9)), color: hex('#8a94a4'), tall: 4, bevel: 0.7, skin: 0, shine: 0.7 },
    c.row(x0 + 2, x1 - 1, u0 + 34, [camisa('#e8372f', '#ffe14d'), camisa('#2fb0b8', '#ffffff', 1), camisa('#ffd23f', '#e8407a'), camisa('#8a5fc0', '#7af0e0')], 15981, 2),
    c.row(x0 + 2, x1 - 1, u0 + 1, [camisa('#ffffff', '#3f8fc0', 1), camisa('#ff8a2a', '#ffffff'), camisa('#24202c', '#ffe14d', 1), camisa('#4fae6a', '#ffe14d')], 15983, 2),
  ),
});

/** La colchonería: la torre de colchones y el gato que ya eligió. */
const colchones = () => local({
  ...BASE, w: 208, wall: '#8aa8d8', seed: 16000, name: 'COLCHONES', board: { bg: '#ffffff', fg: '#3a5a9a', edge: '#3a5a9a', cap: 10.6, lit: '#ffffff' }, stripes: ['#3a5a9a', '#ffffff'], front: '#3a4a7a', back: '#e8eefc', panes: 1, side: 'left',
  goods: (x0, x1, u0) => {
    const w = x1 - x0;
    return adentro(
      f.cat(x0 + w * 0.3, u0 + 36.6, { color: '#e8963a', s: 0.95 }),
      [0, 1, 2, 3].map((i) => ({ d: rect(x0 + 4 + (i % 2) * 2.4, u0 + 1 + i * 9, x0 + w * 0.58 + (i % 3), u0 + 9.8 + i * 9, 3), color: (x, y) => (Math.sin((x + (i % 2 ? H - y : 0)) * 1.1) > 0.3 ? rgb(['#e8567a', '#3f8fc0', '#4fae6a', '#f2b62e', '#8a5fc0'][i]) : hex('#ffffff')), tall: 6, bevel: 2.6, skin: 0.5, cast: 3 })),
      // Las almohadas y la luna.
      [0, 1, 2].map((i) => ({ d: join(2, rect(x0 + w * 0.66, u0 + 2 + i * 10, x1 - 4, u0 + 10 + i * 10, 3.4)), color: rgb(['#ffffff', '#bfe0f4', '#ffd0dc'][i]), tall: 6, bevel: 3.4, skin: 0.6, cast: 2 })),
      { d: cut(blob(x1 - 18, u0 + 50, 9), blob(x1 - 13.6, u0 + 52, 7.8)), color: hex('#ffd84f'), tall: 4, bevel: 1.4, skin: 0.2, glow: 0.3 },
      { d: join(0, f.star(x1 - 11, u0 + 53, 2.6), f.star(x1 - 34, u0 + 56, 2), f.star(x0 + 12, u0 + 57, 2.2)), color: hex('#ffd84f'), tall: 4, bevel: 0.5, skin: 0, glow: 0.3 },
    );
  },
});

/** El acuario: tres peceras y muchos peces. */
const acuario = () => local({
  ...BASE, w: 200, wall: '#4f7ab8', seed: 16020, name: 'ACUARIO', board: { bg: '#24305a', fg: '#7af0f0', edge: '#7af0f0', cap: 11, lit: '#b0ffff' }, stripes: ['#ff8a3a', '#ffffff'], front: '#24305a', back: '#c8e8f4', panes: 1,
  goods: (x0, x1, u0) => adentro(
    pez(lerp(x0, x1, 0.22), u0 + 34, 1.3, '#ff8a2a', '#ffffff', 1), pez(lerp(x0, x1, 0.7), u0 + 44, 1.4, '#ffe14d', '#3a5ac0', -1), pez(lerp(x0, x1, 0.45), u0 + 22, 1, '#ff6ab0', '#ffe14d', 1), pez(lerp(x0, x1, 0.84), u0 + 23, 0.9, '#7af0a0', '#2f8a8a', -1), pez(lerp(x0, x1, 0.4), u0 + 51, 0.8, '#e8372f', '#ff9a8a', -1),
    { d: join(0, ...Array.from({ length: 16 }, (_, i) => { const x = lerp(x0 + 5, x1 - 5, hash(i, 1, 16021)); const u = u0 + 14 + 44 * hash(i, 2, 16021); return ring(blob(x, u, 1.7), blob(x, u, 1)); })), color: hex('#ffffff'), tall: 3, bevel: 0.4, skin: 0 },
    [0.08, 0.32, 0.6, 0.93].map((k, i) => ({ d: join(0, ...[0, 1, 2, 3, 4, 5].map((j) => rod(lerp(x0, x1, k) + 2.4 * Math.sin(j * 1.3 + i), u0 + 6 + j * 4, lerp(x0, x1, k) + 2.4 * Math.sin((j + 1) * 1.3 + i), u0 + 10 + j * 4, 1.6))), color: rgb(i % 2 ? '#5ac06a' : '#2f9a6a'), tall: 3, bevel: 1.2, skin: 0.4 })),
    { d: join(0, ...Array.from({ length: 34 }, (_, i) => blob(lerp(x0 + 2, x1 - 2, i / 33), u0 + 5 + 2 * hash(i, 3, 16021), 2.6))), color: (x) => rgb(['#ffd84f', '#ff9ac0', '#ffffff', '#f0b070'][Math.floor(hash(Math.floor(x / 3.4), 1, 16023) * 4)]), tall: 4, bevel: 1.8, skin: 0.4 },
    { d: join(0, rect(x0, u0 + 61, x1, u0 + 65, 0.8), rect(x0, u0, x1, u0 + 4, 0.8)), color: hex('#24305a'), tall: 5, bevel: 1, skin: 0.1, shine: 0.4 },
    { d: rect(x0, u0, x1, u0 + 64, 0.6), color: (x, y) => mixColor(mixColor(hex('#1f7ab8'), hex('#8ae8f4'), smooth(4, 62, H - y - u0)), hex('#ffffff'), 0.2 * smooth(0.6, 1, Math.sin(x * 0.22 + (H - y) * 0.12))), tall: 1.4, bevel: 0.6, skin: 0, shine: 0.7 },
  ),
});

// ================================================================== murales

const plana = (p, i) => firme({ ...pintado(p.d, '#ffffff', 16100 + i), color: p.color });
/** Palmeras, luna y parlantes: el mural de la cumbia. */
function paredonPalmeras() {
  const W = 244;
  const top = 94;
  return casa(W, '#ff9a5a', top, [
    palmera(34, 6, 62, 1.35, { dx: 9 }).map(plana), palmera(212, 6, 58, 1.3, { dx: -9 }).map(plana),
    [...parlante(96, 5, 1.1, '#e8407a', 21), ...parlante(150, 5, 1.1, '#2fa0a8', 22)].map(plana),
    // Las maracas cruzadas.
    [...maraca('#e8372f')(117, 9).parts, ...maraca('#4fae6a')(117, 36).parts].map(plana),
    [[70, 72, '#7a2a8a'], [176, 74, '#7a2a8a'], [100, 84, '#e8407a']].map(([x, u, col], i) => pintado(join(0, blob(x, u, 4, 3), rod(x + 3.4, u, x + 3.4, u + 13, 1), rod(x + 3.4, u + 13, x + 9, u + 9, 1.4)), col, 16121 + i)),
    firme(pintado(blob(123, 48, 38), '#ffe14d', 16131)), [44, 51].map((r, i) => pintado(ring(blob(123, 48, r), blob(123, 48, r - 2)), ['#ffd06a', '#ff7a6a'][i], 16133 + i)),
    pintado(within((x, y) => 8 + 1.6 * Math.sin(x / 9) - (H - y), [0, Y(12), W, Y(-3)]), '#7a2a8a', 16137),
    tabla(-1, top - 1, W + 1, top + 4, '#7a2a8a', 16141, { cast: 4 }),
    { ...wall(0, W, top, '#ff9a5a', { seed: 16143, rough: 0.8 }), color: (px, y) => mixColor(hex('#ff6a7a'), hex('#ffc46a'), smooth(8, 86, H - y)) },
  ]);
}
/** El tren que llega al mar: ventanillas con caras, olas y gaviotas. */
function paredonOlas() {
  const W = 252;
  const top = 94;
  const ola = (u, a, l, f0) => within((x, y) => u + a * Math.sin(x / l + f0) + a * 0.4 * Math.sin(x / l * 2 + f0) - (H - y), [0, Y(u + a * 1.5), W, Y(-3)]);
  return casa(W, '#8fdcec', top, [
    pintado(ola(10.4, 3, 8, 0), '#2f8ac8', 16203), pintado(ola(13, 3, 8, 0), '#ffffff', 16201),
    [44, 78, 112, 146].map((x, i) => [
      pintado(join(0, blob(x - 3, 53, 1.1), blob(x + 3, 53, 1.1)), '#24202c', 16211 + i), pintado(both(blob(x, 50, 3.6, 3), rect(x - 6, 40, x + 6, 50, 0)), '#a82a2a', 16215 + i),
      pintado(blob(x, 51, 7.4, 7.6), ['#f0b48a', '#c98a62', '#8a5638', '#f4c8a4'][i], 16219 + i), pintado(blob(x, 54, 8.6, 8), ['#5a3420', '#e8b23a', '#24181c', '#c8543a'][i], 16223 + i),
      firme(pintado(rect(x - 12, 40, x + 12, 64, 4), '#fff4cc', 16227 + i)),
    ]),
    pintado(join(0, blob(206, 34, 3.4), blob(196, 22, 0)), '#fff6c8', 16231), firme(pintado(pts([176, 62], [194, 62], [206, 44], [176, 44]), '#dff6fc', 16233)),
    pintado(rect(18, 30, 214, 34, 0.4), '#ffd84f', 16235),
    ...[36, 60, 100, 124, 164, 190].map((x, i) => [pintado(blob(x, 18, 3), '#d9dee6', 16241 + i), pintado(blob(x, 18, 7), '#24202c', 16251 + i)]),
    firme(pintado(join(2, rect(18, 20, 184, 70, 5), pts([180, 70], [198, 68], [220, 40], [224, 20], [180, 20])), '#e8483a', 16261)),
    [[226, 74, 1], [206, 82, 0.8], [18, 82, 0.8]].map(([x, u, s], i) => pintado(join(0, rod(x, u, x - 6 * s, u + 4 * s, 1), rod(x - 6 * s, u + 4 * s, x - 11 * s, u + 2 * s, 0.8), rod(x, u, x + 6 * s, u + 4 * s, 1), rod(x + 6 * s, u + 4 * s, x + 11 * s, u + 2 * s, 0.8)), '#ffffff', 16271 + i)),
    pintado(blob(238, 56, 10), '#ffe14d', 16281),
    pintado(ola(28, 3.4, 13, 1), '#5fb8dc', 16283),
    tabla(-1, top - 1, W + 1, top + 4, '#24608a', 16291, { cast: 4 }),
    wall(0, W, top, '#a4e4f0', { seed: 16293, rough: 0.8 }),
  ]);
}
/** La medianera de los azulejos blancos y verdes del ferrocarril. Con lugar para una cartelera. */
function paredonAzulejos() {
  const W = 206;
  return casa(W, '#dfe8d8', 100, [
    molding(0, W, [[95, 101, 3]], '#3f7a5a', { seed: 16301, cast: 4 }),
    [4, W - 4].map((x, i) => ({ d: rect(x - 5, 0, x + 5, 97, 0.8), color: painted('#3f7a5a', 16303 + i, { damp: 0.2 }), tall: 3, bevel: 1.4, skin: 0.6, cast: 3, soft: true })),
    { ...plinth(0, W, 10, '#2f5a46', { seed: 16307 }), soft: true },
    { ...wall(0, W, 100, '#e8eee0', { seed: 16309 }), color: (x, y) => { const [i, j] = [Math.floor(x / 9 + (Math.floor((H - y) / 5) % 2) / 2), Math.floor((H - y) / 5)]; const junta = ((x / 9 + (j % 2) / 2) % 1) * 9 < 0.7 || (H - y) % 5 < 0.6; return junta ? hex('#b8c0b0') : j === 16 || j === 14 || j === 3 ? hex('#4f9a72') : mixColor(hex('#f6f8ee'), hex('#d4dfcc'), hash(i, j, 16311)); }, shine: 0.4 },
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El bar de la estación: el trencito que da la vuelta por el estante. */
const esquinaTrocha = () => esquina({
  side: 'left', wall: '#a8584a', trim: '#f7e6c4', front: '#3a2a2a', name: 'BAR LA TROCHA', board: { bg: '#24405a', fg: '#ffd86a', edge: ORO, cap: 8.8, lit: '#ffe08a' }, stripes: ['#24405a', '#f7e6c4'], back: '#f4cc90', lit: '#ffc878', seed: 16400,
  above: f.cornice(0, 196, 121, '#f7e6c4', { seed: 16401 }),
  goods: (x0, x1, u0) => adentro(
    c.train(lerp(x0, x1, 0.5) - 25, u0 + 40.4, 1.1), { d: rect(x0, u0 + 39, x1, u0 + 40.6, 0.4), color: hex('#8a94a4'), tall: 3, bevel: 0.5, skin: 0, shine: 0.6 }, c.board(x0, x1, u0 + 39, '#8a5a34'),
    c.row(x0 + 3, x1 - 3, u0 + 23, [c.bottle('#4f8a4a'), c.bottle('#d8a040'), c.bottle('#8a3a2a'), c.bottle('#5a8ab0')], 16403, 2.4), c.board(x0, x1, u0 + 23, '#8a5a34'),
    [0.18, 0.5, 0.82].map((k) => c.chair(lerp(x0, x1, k), u0 + 1, 0.86, '#c8643a')),
  ),
});
/** La heladería de la esquina: el pingüino y los cucuruchos. */
const esquinaPolo = () => esquina({
  side: 'right', wall: '#8ad0e8', trim: '#ffffff', front: '#2f7ab0', name: 'HELADOS EL POLO', board: { bg: '#e8567a', fg: '#ffffff', edge: '#ffffff', cap: 8, lit: '#ffffff' }, stripes: ['#e8567a', '#ffffff'], back: '#e8f8ff', lit: '#fff0d8', seed: 16420,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 16421, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => {
    const at = (k) => lerp(x0, x1, k);
    return adentro(
      pinguino(at(0.5), u0 + 16, 1.28),
      c.iceCream(at(0.16), u0 + 18, 1.24), c.iceCream(at(0.84), u0 + 18, 1.24, ['#a8e0c0', '#fff0c8', '#f08a5a']),
      // Los baldes de gustos.
      ['#f6a8c0', '#fff0c0', '#8a5434', '#a8e0b8', '#ffb04a', '#b89ae0'].map((color, i) => ({ d: blob(lerp(x0 + 8, x1 - 8, i / 5), u0 + 13, (x1 - x0) / 13, 4.4), color: rgb(color), tall: 6, bevel: 2.4, skin: 0.8, shine: 0.3 })),
      { d: rect(x0, u0, x1, u0 + 13, 1), color: (x) => (Math.floor(x / 6) % 2 ? hex('#ffffff') : hex('#8ad0e8')), tall: 8, bevel: 1.4, skin: 0.2, cast: 2 },
    );
  },
});

export const CONSTITUCION = {
  'estacion-sur': estacion,
  bailanta,
  pension,
  'parada-colectivos': parada,
  'mercado-sur': mercado,
  'vagon-bar': vagon,
  'casa-mosaicos': mosaicos,
  'pasaje-macetas': pasaje,
  tortilleria,
  'todo-playa': playa,
  percusion,
  licuados,
  'camisas-fiesta': camisas,
  colchoneria: colchones,
  acuario,
  'paredon-palmeras': paredonPalmeras,
  'paredon-olas': paredonOlas,
  'paredon-azulejos': paredonAzulejos,
  'esquina-trocha': esquinaTrocha,
  'esquina-polo': esquinaPolo,
};
