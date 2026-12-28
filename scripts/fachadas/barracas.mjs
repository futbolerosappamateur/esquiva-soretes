// Las casas de Barracas: la fábrica de galletitas, el viaducto de ladrillo con su tren, la iglesia de
// las dos agujas, la casa de los leones, el pasaje pintado, el mercado de flores, la casa de los
// tambores y los talleres de vidrio repartido; los negocios, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { lamparitas, pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { columna, escalera } from './nicolas.mjs';
import { arch, blob, brickWall, bush, darker, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, CREMA, AZUL, VERDE, ROJO, NEGRO] = ['#e0ad45', '#f7ecd2', '#2f5f96', '#2f7a62', '#d8432f', '#2b2730'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));
const firme = (p) => ({ ...p, soft: false });
const vidrio = (a = '#7ab8d0', b = '#e8f8fc', paso = 30) => (x, y) => mixColor(hex(a), hex(b), smooth(0.2, 0.05, Math.abs((((x + H - y) / paso) % 1) - 0.5)));
const cielo = (W, seed) => wall(0, W, FULL, '#a8d8ec', { seed, damp: 0 });

// ================================================================== lo que se repite

/** Una galletita: redonda con chips, anillo con azúcar, rellena o cuadrada con agujeritos. */
const galletita = (x, u, r, tipo, i, tall = 5) => {
  const masa = (a, b) => (px, y) => mixColor(hex(a), hex(b), clamp(0.4 * hash(Math.floor(px), Math.floor(y), 17000 + i) + 0.7 * smooth(r * 0.55, r, Math.hypot(px - x, H - y - u))));
  if (tipo === 'chips') return [
    { d: join(0, ...[[-0.4, 0.3], [0.35, 0.45], [0.05, -0.1], [-0.35, -0.45], [0.5, -0.3]].map(([a, b]) => blob(x + a * r, u + b * r, r * 0.17))), color: hex('#4a2818'), tall: tall + 2, bevel: 0.8, skin: 0.1 },
    { d: blob(x, u, r), color: masa('#eab870', '#b87434'), tall, bevel: 2, skin: 0.8, cast: 2 }];
  if (tipo === 'anillo') return [
    { d: join(0, ...Array.from({ length: 9 }, (_, k) => blob(x + r * 0.68 * Math.cos(k * TAU / 9), u + r * 0.68 * Math.sin(k * TAU / 9), r * 0.09))), color: hex('#ffffff'), tall: tall + 1.8, bevel: 0.5, skin: 0 },
    { d: ring(blob(x, u, r), blob(x, u, r * 0.34)), color: hex(['#ff9ac0', '#ffe07a', '#a8e0c0'][i % 3]), tall, bevel: 2, skin: 0.4, shine: 0.4, cast: 2 }];
  if (tipo === 'rellena') return [
    { d: join(0, ...Array.from({ length: 8 }, (_, k) => blob(x + r * 0.62 * Math.cos(k * TAU / 8), u + r * 0.62 * Math.sin(k * TAU / 8), r * 0.12)), blob(x, u, r * 0.26)), color: hex('#7a4a2c'), tall: tall + 1.4, bevel: 0.6, skin: 0.1 },
    { d: blob(x, u, r * 0.9), color: hex('#5a3420'), tall: tall + 0.4, bevel: 1.6, skin: 0.4 }, { d: blob(x, u, r), color: hex('#fff3dc'), tall: tall - 0.6, bevel: 1.4, skin: 0.3, cast: 2 }];
  return [
    { d: join(0, ...[-0.4, 0, 0.4].flatMap((a) => [-0.4, 0, 0.4].map((b) => blob(x + a * r, u + b * r, r * 0.08)))), color: hex('#a86a30'), tall: tall + 1.2, bevel: 0.3, skin: 0 },
    { d: rect(x - r * 0.88, u - r * 0.88, x + r * 0.88, u + r * 0.88, r * 0.24), color: masa('#f6d48c', '#d09a4c'), tall, bevel: 1.6, skin: 0.5, cast: 2 }];
};
const TIPOS = ['chips', 'anillo', 'rellena', 'agua'];
/** Un tambor de candombe, parado: duelas de colores, aros y parche. */
const tambor = (x, u, s, a, b, tall = 6) => [
  { d: blob(x, u + 34 * s, 8 * s, 2.4 * s), color: hex('#fff0d0'), tall: tall + 2, bevel: 1, skin: 0.3 },
  { d: join(0, rect(x - 8.6 * s, u + 29 * s, x + 8.6 * s, u + 32 * s, 0.8), rect(x - 6.4 * s, u + 1 * s, x + 6.4 * s, u + 3.4 * s, 0.6)), color: hex(ORO), tall: tall + 1.6, bevel: 0.8, skin: 0, shine: 0.7 },
  { d: within((px, y) => { const t = clamp((H - y - u) / (34 * s)); return Math.min((5.6 + 4.2 * Math.sin(0.35 + t * 2.2)) * s - Math.abs(px - x), H - y - u, u + 34 * s - (H - y)); }, [x - 12 * s, Y(u + 34 * s), x + 12 * s, Y(u)]), color: (px) => (Math.floor((px - x + 60 * s) / (3.4 * s)) % 2 ? rgb(a) : rgb(b)), tall, bevel: 3 * s, skin: 0.3, shine: 0.5, cast: 3 },
];
/** Un león echado, de piedra. */
const leon = (x, u, s, dir = 1, tall = 8) => {
  const [B, R] = [(a, b, r, q) => blob(x + dir * a * s, u + b * s, r * s, (q ?? r) * s), (a, b, a1, b1, r) => rod(x + dir * a * s, u + b * s, x + dir * a1 * s, u + b1 * s, r * s)];
  return [
    { d: join(0, B(10.6, 19.6, 0.8), B(14.4, 19.6, 0.8), B(12.8, 17.2, 1.4, 1)), color: hex('#5a5048'), tall: tall + 5, bevel: 0.5, skin: 0 },
    { d: join(0.6, B(12.6, 18.4, 4.4, 4.6), B(12.8, 16.2, 2.8, 2.2)), color: painted('#f4ead4', 17050, { damp: 0 }), tall: tall + 3, bevel: 2, skin: 0.4 },
    { d: join(0.8, ...Array.from({ length: 11 }, (_, i) => B(11.6 + 6 * Math.cos(i * TAU / 11), 18.4 + 6.4 * Math.sin(i * TAU / 11), 2.8))), color: painted('#d8c49c', 17051, { damp: 0 }), tall: tall + 1.4, bevel: 2, skin: 0.6, cast: 3 },
    { d: join(1.4, B(2, 8, 11, 6.4), B(-7, 7, 5.4, 6.4), R(4, 4, 16, 2.4, 2.4), R(-8, 2.4, -1, 2, 2.2), B(9, 11, 5.4, 6)), color: painted('#e8dcc0', 17052, { damp: 0.1 }), tall, bevel: 3, skin: 0.6, cast: 4 },
    { d: join(0, R(-11, 5, -16, 8, 1), R(-16, 8, -15, 14, 1), B(-14.6, 15.4, 2)), color: painted('#d8c49c', 17053, { damp: 0 }), tall: tall - 1, bevel: 1, skin: 0.4 },
  ];
};
/** Un ventanal de fábrica, de vidrio repartido. */
const ventanal = (x0, x1, u0, u1, cols, rows, i, { rise = 0, marco = '#3a4a50' } = {}) => {
  const boca = rise ? arch(x0, u0, x1, u1, rise) : rect(x0, u0, x1, u1, 0.6);
  return [
    { d: both(boca, join(0, ...Array.from({ length: cols - 1 }, (_, k) => { const x = lerp(x0, x1, (k + 1) / cols); return rect(x - 0.6, u0, x + 0.6, u1, 0.1); }), ...Array.from({ length: rows - 1 }, (_, k) => { const u = lerp(u0, u1, (k + 1) / rows); return rect(x0, u - 0.6, x1, u + 0.6, 0.1); }))), color: hex(marco), tall: 3, bevel: 0.5, skin: 0 },
    { d: boca, color: (x, y) => { const k = hash(Math.floor(((x - x0) / (x1 - x0)) * cols), Math.floor(((H - y - u0) / (u1 - u0)) * rows), 17060 + i); return mixColor(hex(k > 0.86 ? '#ffd98a' : '#6fa6b8'), hex('#e4f4f6'), 0.15 + 0.6 * k * smooth(0, 20, (x + H - y) % 40)); }, tall: 1, bevel: 0.4, skin: 0, shine: 0.8, lit: hex('#ffdc94') },
    { d: rise ? ring(arch(x0 - 3.4, u0 - 2, x1 + 3.4, u1 + 3.4, rise + 3), boca) : ring(rect(x0 - 3, u0 - 3, x1 + 3, u1 + 3, 0.8), boca), color: painted(CREMA, 17070 + i, { damp: 0.1 }), tall: 3.4, bevel: 1.2, skin: 0.4, cast: 3 },
  ];
};
/** Un tren visto de costado, chiquito. */
const trencito = (x0, x1, u, color, i) => [
  Array.from({ length: Math.floor((x1 - x0 - 6) / 13) }, (_, k) => ({ d: rect(x0 + 6 + k * 13, u + 8, x0 + 15 + k * 13, u + 15, 1.2), color: vidrio('#ffd890', '#fff6d4', 18), tall: 7, bevel: 0.7, skin: 0, shine: 0.6, lit: hex('#ffe6a0') })),
  { d: rect(x0 + 1, u + 4, x1 - 1, u + 5.8, 0.4), color: hex('#ffd84f'), tall: 7, bevel: 0.5, skin: 0 },
  { d: rect(x0, u + 1, x1, u + 19, 3), color: painted(color, 17080 + i, { damp: 0 }), tall: 5.4, bevel: 2, skin: 0.3, shine: 0.5, cast: 3 },
  { d: join(0, ...[0.14, 0.26, 0.74, 0.86].map((t) => blob(lerp(x0, x1, t), u + 0.8, 2.4))), color: hex(NEGRO), tall: 4, bevel: 1, skin: 0.2 },
];

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** La fábrica de galletitas: techo de serrucho, dos chimeneas y la cinta andando en la vidriera. */
function fabrica() {
  const W = 292;
  const dientes = Array.from({ length: 5 }, (_, i) => 34 + i * 46);
  return casa(W, '#d8784a', FULL, [
    f.sign(74, 218, 80, 96, 'GALLETITAS', { bg: '#24476e', fg: '#ffe9b0', edge: ORO, cap: 11.4, seed: 17101, out: 8, lit: '#fff0c0' }),
    galletita(56, 88, 11, 'chips', 1, 8), galletita(236, 88, 11, 'rellena', 2, 8),
    adentro(
      // La cinta: galletitas arriba, rodillos abajo.
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => galletita(62 + i * 24, 36.6, 7.4, TIPOS[i % 4], i, 6)),
      { d: rect(46, 25, 246, 29, 1.6), color: hex('#4a4456'), tall: 7, bevel: 1.2, skin: 0.2, cast: 2 },
      { d: join(0, ...Array.from({ length: 13 }, (_, i) => blob(52 + i * 15.8, 21.6, 3.2))), color: hex('#c8d0da'), tall: 6, bevel: 1.2, skin: 0, shine: 0.7 },
      // El horno, con la boca prendida, y los caños.
      { d: arch(126, 46, 166, 62, 12), color: (x, y) => mixColor(hex('#ffe070'), hex('#ff7a2a'), smooth(0, 20, Math.hypot(x - 146, H - y - 48))), tall: 4, bevel: 1, skin: 0.2, glow: 0.5 },
      { d: rect(114, 42, 178, 70, 3), color: painted('#8fa8b0', 17103, { damp: 0 }), tall: 3, bevel: 1.6, skin: 0.2, shine: 0.6 },
      { d: join(0, rod(46, 62, 114, 62, 2), rod(178, 62, 246, 62, 2), rod(72, 62, 72, 72, 2), rod(220, 62, 220, 72, 2)), color: hex(ORO), tall: 3, bevel: 1.2, skin: 0, shine: 0.7 },
      { d: rect(46, 14, 246, 72, 0.4), color: (x, y) => mixColor(hex('#c88a58'), hex('#ffe4ae'), smooth(14, 68, H - y)), h: () => -1.6, flat: true, skin: 0.1 },
    ),
    { d: join(0, rect(110.8, 14, 112.6, 72, 0.2), rect(179.4, 14, 181.2, 72, 0.2)), color: hex('#3a4a50'), tall: 9, bevel: 0.6, skin: 0 },
    { d: ring(rect(42, 10, 250, 76, 1.6), rect(46, 14, 246, 72, 0.6)), color: painted(CREMA, 17105, { damp: 0.1 }), tall: 5, bevel: 1.6, skin: 0.4, cast: 4 },
    door(22, 25, 54, '#24476e', { leaves: 2, transom: 8, trim: CREMA, seed: 17107 }), door(W - 22, 25, 54, '#24476e', { leaves: 2, transom: 8, trim: CREMA, seed: 17109 }),
    // El serrucho del techo, con sus vidrios.
    dientes.map((x) => [{ d: pts([x + 3, 104], [x + 40, 104], [x + 3, 121]), color: vidrio('#8fc4d4', '#eefafc', 26), tall: 4, bevel: 0.8, skin: 0, shine: 0.8, lit: hex('#ffdc94') }, { d: pts([x, 100], [x + 46, 100], [x, 125]), color: painted('#4a6a74', 17111, { damp: 0 }), tall: 3, bevel: 1.2, skin: 0.4, cast: 3 }]),
    [18, 274].map((x, i) => [
      { d: join(0, rect(x - 7, 128, x + 7, 132, 1), rect(x - 6.6, 108, x + 6.6, 111, 0.6)), color: hex(CREMA), tall: 5, bevel: 1.2, skin: 0.3 },
      { d: pts([x - 7.4, 98], [x + 7.4, 98], [x + 5.4, 131], [x - 5.4, 131]), color: painted('#b8583a', 17113 + i), tall: 3, bevel: 2, skin: 0.7, cast: 3 },
    ]),
    { d: join(2, blob(36, 133, 6, 4.4), blob(45, 137, 7, 5), blob(258, 134, 6, 4.4), blob(249, 138, 7, 5)), color: hex('#fff6e8'), tall: 3, bevel: 3, skin: 0.6 },
    molding(0, W, [[97, 101, 3.4]], CREMA, { seed: 17117, cast: 5 }),
    plinth(0, W, 9, '#8a4a30', { seed: 17119 }),
    brickWall(0, W, 100, { seed: 17121, colors: ['#c8643c', '#da7a4a', '#b45632'] }),
    cielo(W, 17123),
  ], { lamps: [{ x: 146, up: 46, r: 90, k: 0.8 }] });
}

/** El viaducto: tres arcos de ladrillo con lo que hay adentro de cada uno, y el tren que pasa por arriba. */
function viaducto() {
  const W = 286;
  const xs = [50, 143, 236];
  const boca = (x) => arch(x - 34, -3, x + 34, 78, 32);
  return casa(W, '#b8644a', 126, [
    trencito(24, 138, 106, '#3f8fc8', 1), trencito(142, 256, 106, '#3f8fc8', 2),
    { d: join(0, rect(0, 103.4, W, 105.6, 0.4), ...Array.from({ length: 10 }, (_, i) => rect(6 + i * 30, 105, 7.4 + i * 30, 112, 0.2))), color: hex('#5a6472'), tall: 6, bevel: 0.6, skin: 0, shine: 0.5 },
    f.sign(xs[0] - 28, xs[0] + 28, 56, 67, 'BICIS', { bg: '#2f7a62', fg: '#ffffff', cap: 7, seed: 17201, out: 4, lit: '#ffffff' }),
    f.sign(xs[2] - 28, xs[2] + 28, 56, 67, 'PLANTAS', { bg: '#c8305a', fg: '#ffffff', cap: 7, seed: 17203, out: 4, lit: '#ffffff' }),
    adentro(
      // Las bicis colgadas.
      [-13, 13].map((dx, i) => { const x = xs[0] + dx; const color = ['#e8567a', '#f2b62e'][i]; return [{ d: join(0, rod(x - 6, 14, x, 22, 1), rod(x, 22, x + 6, 14, 1), rod(x - 2, 14, x, 22, 1), rod(x - 6, 14, x - 2, 14, 1), rod(x + 5, 24, x + 8, 25, 1), rod(x + 5, 24, x + 6, 14, 0.9)), color: hex(color), tall: 7, bevel: 0.8, skin: 0, shine: 0.6 }, { d: join(0, ...[-6, 6].map((d) => ring(blob(x + d, 14, 6.4), blob(x + d, 14, 5)))), color: hex(NEGRO), tall: 6, bevel: 0.7, skin: 0.1 }]; }),
      c.tire(xs[0] - 15, 40, 7), c.tire(xs[0] + 15, 40, 7),
      // El vivero.
      [-20, -4, 13].map((dx, i) => [bush(xs[2] + dx + 3, 14 + (i % 2) * 4, 8, 7, 17211 + i, { leaves: 30, size: 2.8, flowers: [VIVOS[i * 2], '#ffffff'], blooms: 5 }), { d: pts([xs[2] + dx - 2, 8], [xs[2] + dx + 8, 8], [xs[2] + dx + 6.4, 0], [xs[2] + dx - 0.4, 0]), color: hex('#c8643a'), tall: 5, bevel: 1.2, skin: 0.4 }]),
      [-17, 0, 17].map((dx, i) => [bush(xs[2] + dx, 41, 6, 5, 17221 + i, { leaves: 18, size: 2.4, flowers: [VIVOS[(i * 3 + 1) % 8]], blooms: 4 }), { d: rod(xs[2] + dx, 44, xs[2] + dx, 56, 0.4), color: hex('#5a4a3a'), tall: 3, bevel: 0.3, skin: 0 }]),
      [0, 2].map((i) => ({ d: boca(xs[i]), color: (px, y) => mixColor(hex(['#c89a6a', '#5a4448', '#9ab87a'][i]), hex(['#ffe6b4', '#8a6a60', '#f0f4c8'][i]), smooth(6, 60, H - y)), h: () => -2, flat: true, skin: 0.2 })),
    ),
    // El túnel del medio: se ve la otra calle.
    { d: both(boca(xs[1]), pts([xs[1] - 36, -3], [xs[1] + 36, -3], [xs[1] + 16, 20], [xs[1] - 16, 20])), color: (x, y) => ((Math.floor((x - xs[1]) / lerp(7, 3, clamp((H - y) / 20)) + 40) + Math.floor((H - y) / 4)) % 2 ? hex('#a8988a') : hex('#8a7a70')), h: () => 0, flat: true, skin: 0.5 },
    bush(xs[1] - 6, 27, 9, 6, 17205, { leaves: 30, size: 2.6 }),
    { d: arch(xs[1] - 18, 18, xs[1] + 18, 58, 17), color: (x, y) => mixColor(hex('#fff0c0'), hex('#8fd4ec'), smooth(26, 54, H - y)), h: () => -1, flat: true, skin: 0 },
    { d: boca(xs[1]), color: (px, y) => mixColor(hex('#5a4448'), hex('#8a6a60'), smooth(6, 60, H - y)), h: () => -2, flat: true, skin: 0.2 },
    xs.map((x, i) => ({ d: ring(arch(x - 39, -3, x + 39, 83, 37), boca(x)), color: (px, y) => (Math.sin(Math.atan2(H - y - 44, px - x) * 34) > 0.75 ? hex('#e4cda8') : painted('#d8825a', 17231 + i, { damp: 0 })(px, y)), tall: 4, bevel: 1.4, skin: 0.5, cast: 4 })),
    [4, 96.5, 189.5, W - 4].map((x) => [{ d: join(0, rect(x - 5, 60, x + 5, 64, 0.8), rect(x - 6, -3, x + 6, 8, 0.8)), color: painted(CREMA, 17235, { damp: 0.2 }), tall: 5, bevel: 1.2, skin: 0.5, cast: 3 }]),
    molding(0, W, [[96, 102, 4], [90, 92.4, 2]], CREMA, { seed: 17237, cast: 5 }),
    brickWall(0, W, 100, { seed: 17239 }),
    cielo(W, 17241),
  ], { lamps: [{ x: 50, up: 44, r: 44, k: 0.8 }, { x: 236, up: 44, r: 44, k: 0.8 }] });
}

/** La iglesia de las dos agujas: el rosetón de colores y las tres puertas. */
function iglesia() {
  const W = 236;
  const m = W / 2;
  const piedra = (seed) => painted('#e8d8c0', seed, { damp: 0.15 });
  const ojiva = (x, w, u0, u1) => both(blob(x - w * 0.5, u0, w * 1.5, u1 - u0), both(blob(x + w * 0.5, u0, w * 1.5, u1 - u0), rect(x - w, u0, x + w, u1, 0)));
  const vitral = (d, i) => ({ d, color: (x, y) => mixColor(rgb(VIVOS[Math.floor(hash(Math.floor(x / 3.4), Math.floor((H - y) / 5), 17300 + i) * 8)]), hex('#ffffff'), 0.2), tall: 1, bevel: 0.4, skin: 0, shine: 0.8, lit: (x, y) => mixColor(rgb(VIVOS[Math.floor(hash(Math.floor(x / 3.4), Math.floor((H - y) / 5), 17300 + i) * 8)]), hex('#ffe9a0'), 0.45) });
  return casa(W, '#dccab0', FULL, [
    // El rosetón.
    { d: join(0, blob(m, 82, 3.4), ...Array.from({ length: 10 }, (_, i) => rod(m, 82, m + 15 * Math.cos(i * TAU / 10), 82 + 15 * Math.sin(i * TAU / 10), 0.8))), color: piedra(17303), tall: 6, bevel: 0.8, skin: 0.2 },
    { ...vitral(blob(m, 82, 15), 1), color: (x, y) => rgb(VIVOS[(Math.floor((Math.atan2(H - y - 82, x - m) / TAU + 1) * 10) + (Math.hypot(x - m, H - y - 82) > 8 ? 3 : 0)) % 8]), lit: (x, y) => mixColor(rgb(VIVOS[(Math.floor((Math.atan2(H - y - 82, x - m) / TAU + 1) * 10) + (Math.hypot(x - m, H - y - 82) > 8 ? 3 : 0)) % 8]), hex('#fff0a0'), 0.4) },
    { d: ring(blob(m, 82, 19.4), blob(m, 82, 15)), color: piedra(17305), tall: 5, bevel: 1.8, skin: 0.4, cast: 4 },
    // Las puertas en punta.
    [[m, 15, 58], [38, 11, 46], [W - 38, 11, 46]].map(([x, w, h], i) => [
      { d: join(0, rod(x, 2, x, h - 4, 0.6), blob(x - 2.4, 20, 1), blob(x + 2.4, 20, 1)), color: hex(ORO), tall: 5, bevel: 0.5, skin: 0, shine: 0.6 },
      { d: ojiva(x, w, 0, h), color: wood('#8a4a30', 17307 + i), tall: 1.4, bevel: 1, skin: 0.4 },
      { d: cut(ojiva(x, w + 6, 0, h + 8), ojiva(x, w, 0, h)), color: piedra(17311 + i), tall: 5, bevel: 1.8, skin: 0.4, cast: 4 },
    ]),
    [38, W - 38].map((x, i) => [vitral(ojiva(x, 7, 61, 87), 3 + i), { d: cut(ojiva(x, 10.4, 58, 91), ojiva(x, 7, 61, 87)), color: piedra(17321 + i), tall: 4, bevel: 1.2, skin: 0.3, cast: 3 }]),
    // Las agujas.
    [38, W - 38].map((x, i) => [
      { d: join(0, rod(x, 124, x, 131, 0.8), rod(x - 2.6, 128, x + 2.6, 128, 0.8)), color: hex(ORO), tall: 5, bevel: 0.5, skin: 0, shine: 0.7 },
      { d: pts([x - 21, 98], [x + 21, 98], [x, 126]), color: (px, y) => (Math.floor((H - y) / 5) % 2 ? hex('#6a8a90') : hex('#557680')), tall: 4, bevel: 2, skin: 0.6, cast: 3 },
      { d: join(0, rect(x - 24, 94, x + 24, 99, 1), rect(x - 22, 53, x + 22, 56, 0.8)), color: piedra(17325 + i), tall: 5, bevel: 1.4, skin: 0.4, cast: 4 },
      { d: rect(x - 21, 0, x + 21, 95, 0.8), color: piedra(17327 + i), tall: 3, bevel: 1.4, skin: 0.5, cast: 4, soft: false },
    ]),
    { d: join(0, rod(m, 120, m, 130, 0.8), rod(m - 3.4, 126, m + 3.4, 126, 0.8)), color: hex(ORO), tall: 5, bevel: 0.5, skin: 0, shine: 0.7 },
    { d: join(0, rod(m - 58, 90, m, 119, 2.4), rod(m + 58, 90, m, 119, 2.4)), color: piedra(17331), tall: 5, bevel: 1.6, skin: 0.4, cast: 3 },
    // Los nichos ciegos y los faroles, entre las puertas.
    [m - 38, m + 38].map((x, i) => [{ d: ojiva(x, 6, 24, 52), color: painted('#cdb896', 17351 + i), tall: 0.6, bevel: 0.6, skin: 0.5 }, { d: cut(ojiva(x, 9, 21.6, 56), ojiva(x, 6, 24, 52)), color: piedra(17353 + i), tall: 3, bevel: 1.2, skin: 0.3, cast: 3 }]),
    [m - 25, m + 25].map((x, i) => wallLamp(x, 40, i ? -1 : 1)),
    [12, 70, W - 70, W - 12].map((x, i) => bush(x, 8, 10, 7, 17355 + i, { leaves: 34, size: 2.8, flowers: ['#ffffff', '#e8567a'], blooms: 5 })),
    plinth(0, W, 9, '#b8a488', { seed: 17335 }),
    { ...wall(0, W, 91, '#ead8bc', { seed: 17337 }) }, { ...wall(0, W, 98, '#ead8bc', { seed: 17339 }), d: pts([m - 58, 89], [m + 58, 89], [m, 118]) },
    bush(10, 100, 24, 12, 17341, { leaves: 60, size: 4 }), bush(W - 10, 100, 24, 12, 17343, { leaves: 60, size: 4 }),
    cielo(W, 17345),
  ], { lamps: [{ x: m, up: 40, r: 40, k: 0.6 }] });
}

/** La casa de los leones: la escalinata y los dos guardianes, uno de cada lado. */
function leones() {
  const W = 262;
  const m = W / 2;
  return casa(W, '#c8d4a8', FULL, [
    [46, W - 46].map((x, i) => [leon(x - (i ? -2 : 2), 18, 1.16, i ? -1 : 1), { d: join(0, rect(x - 24, -3, x + 24, 16, 0.8), rect(x - 26, 15, x + 26, 19, 1)), color: painted('#f0e4c8', 17401 + i, { damp: 0.2 }), tall: 6, bevel: 1.8, skin: 0.5, cast: 5 }]),
    escalera(m - 32, m + 32, 3, 4.4, '#f0e4c8', 17403),
    [m - 23, m + 23].map((x, i) => columna(x, 12, 66, 3.6, '#fff8e8', 17405 + i * 2)),
    { d: pts([m - 32, 71], [m + 32, 71], [m, 84]), color: painted('#fff8e8', 17409, { damp: 0 }), tall: 7, bevel: 2, skin: 0.4, cast: 5 }, { d: rect(m - 32, 65.6, m + 32, 71.4, 0.8), color: painted('#fff8e8', 17411, { damp: 0 }), tall: 7, bevel: 1.4, skin: 0.4, cast: 5 },
    door(m, 29, 62, '#7a2438', { leaves: 2, transom: 9, rise: 10, trim: '#fff8e8', seed: 17413 }),
    [46, W - 46].map((x, i) => windowAt(x, 46, 27, 34, { trim: '#fff8e8', frame: '#5a3a2a', arch: 9, lace: true, seed: 17415 + i })),
    [46, m, W - 46].map((x, i) => [windowAt(x, 94, 25, 26, { trim: '#fff8e8', frame: '#5a3a2a', shutter: '#4f7a5a', seed: 17417 + i }), i === 1 ? [] : flowerBox(x, 90, 30, 17421 + i, { flowers: ['#e8567a', '#ffffff'] })]),
    [m - 43, m + 43].map((x, i) => wallLamp(x, 46, i ? -1 : 1)),
    f.cornice(0, W, 126, '#fff8e8', { seed: 17425 }),
    molding(0, W, [[86, 88.6, 2]], '#fff8e8', { seed: 17427, cast: 3 }),
    plinth(0, W, 12, '#98a47c', { seed: 17429 }),
    wall(0, W, FULL, '#d4deb4', { seed: 17431, damp: 0.2 }),
  ], { lamps: [{ x: m - 43, up: 48, r: 26, k: 0.9 }, { x: m + 43, up: 48, r: 26, k: 0.9 }] });
}

/** El pasaje pintado: tres casas angostas con franjas y ondas de cerámica partida. */
function pasaje() {
  const W = 252;
  const w = W / 3;
  const partida = (seed, dibujo) => (x, y) => { const [i, j] = [Math.floor((x + 1.4 * Math.sin(y / 3)) / 4), Math.floor((y + 1.4 * Math.sin(x / 3)) / 4)]; const junta = Math.min((((x + 1.4 * Math.sin(y / 3)) % 4) + 4) % 4, (((y + 1.4 * Math.sin(x / 3)) % 4) + 4) % 4) < 0.55; return junta ? hex('#f4ecdc') : mixColor(rgb(dibujo(x, H - y)), hex('#ffffff'), 0.25 * hash(i, j, seed)); };
  const DIBUJOS = [
    (x, u) => ['#2f7ac0', '#ffffff', '#f2b62e', '#ffffff', '#e8567a'][((Math.floor((u + 9 * Math.sin(x / 13)) / 9) % 5) + 5) % 5],
    (x, u) => ['#e8703a', '#ffe9b0', '#3fa8a0', '#24476e'][Math.floor(Math.hypot(x - 126, u - 74) / 9) % 4],
    (x, u) => ['#8a5fc0', '#ffd84f', '#4fae6a', '#ffffff'][((Math.floor((x + u) / 11) % 4) + 4) % 4],
  ];
  const TOPES = [122, 132, 126];
  return casa(W, '#3f8fc0', 122, [
    [0, 1, 2].map((i) => {
      const [x0, x] = [i * w, (i + 0.5) * w];
      return [
        door(x - 18, 25, 52, ['#d8432f', '#ffd84f', '#2f7a62'][i], { transom: 8, trim: '#fffdf4', seed: 17501 + i }),
        windowAt(x + 18, 24, 26, 32, { trim: '#fffdf4', frame: '#3a4a5a', bars: { step: 5 }, seed: 17505 + i }), flowerBox(x + 18, 20.6, 28, 17509 + i, { flowers: [VIVOS[i * 2 + 1], '#ffffff'] }),
        windowAt(x - 18, 76, 25, 28, { trim: '#fffdf4', frame: '#3a4a5a', seed: 17513 + i }), windowAt(x + 18, 76, 25, 28, { trim: '#fffdf4', frame: '#3a4a5a', shutter: null, seed: 17517 + i }),
        { d: rect(x0 - 0.4, TOPES[i] - 5, x0 + w + 0.4, TOPES[i], 1), color: painted('#fffdf4', 17521 + i, { damp: 0 }), tall: 4, bevel: 1.4, skin: 0.4, cast: 4 },
        { d: join(0, rect(x0 - 1.2, -3, x0 + 1.2, TOPES[i], 0.4)), color: hex('#fffdf4'), tall: 3, bevel: 0.8, skin: 0.3, cast: 2 },
        { ...wall(x0, x0 + w, TOPES[i], '#ffffff', { seed: 17525 + i }), color: partida(17529 + i, DIBUJOS[i]), shine: 0.5, soft: false },
      ];
    }),
    cielo(W, 17533),
  ]);
}

/** El mercado de flores: los baldes a la calle, por cientos. */
function flores() {
  const W = 270;
  const m = W / 2;
  const F = [['#e8372f', '#ff7a6a'], ['#ffffff', '#ffe9b0'], ['#ffd23f', '#ff9a2e'], ['#8a5fc0', '#c8a0f0'], ['#ff6ab0', '#ffb0d4'], ['#ff8a3a', '#ffd23f']];
  return casa(W, '#6ab09a', FULL, [
    [22, 58, 94, 130, 166, 202, 238].map((x, i) => c.bucket(x + 4, 17601 + i, F[i % 6], { size: 1.25, color: i % 2 ? '#8fa3ad' : '#3f8fc0' })),
    f.sign(m - 78, m + 78, 84, 102, 'MERCADO DE FLORES', { bg: '#b82a54', fg: '#ffffff', edge: '#ffe07a', cap: 10.4, seed: 17611, out: 7, lit: '#ffffff' }),
    f.awning(8, W - 8, 60, 78, ['#e8567a', '#ffffff'], { stripe: 11.5, seed: 17613, out: 11 }),
    adentro(
      // La estantería del fondo, toda florecida.
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => bush(30 + i * 30, 48, 14, 8, 17621 + i, { leaves: 34, size: 3, flowers: F[(i + 2) % 6], blooms: 12 })),
      { d: rect(14, 36, W - 14, 39, 0.5), color: wood('#c98d4e', 17631, { across: true }), tall: 3, bevel: 1, skin: 0.3 },
      { d: rect(14, -2, W - 14, 70, 0.4), color: (x, y) => mixColor(hex('#5a8a70'), hex('#e8f4cc'), smooth(6, 64, H - y)), h: () => -2, flat: true, skin: 0.2 },
    ),
    f.frameAround(14, W - 14, 70, '#fff4dc', { seed: 17633, border: 5 }),
    // La flor grande, arriba.
    { d: blob(m, 117, 5.4), color: hex('#ffd23f'), tall: 8, bevel: 3, skin: 0.6 }, { d: join(0.4, ...Array.from({ length: 8 }, (_, i) => blob(m + 9 * Math.cos(i * TAU / 8), 117 + 9 * Math.sin(i * TAU / 8), 4.4))), color: hex('#ff6ab0'), tall: 6, bevel: 2, skin: 0.4, cast: 3 },
    f.cornice(0, W, 126, '#fff4dc', { seed: 17643 }), plinth(0, W, 9, '#3f7a62', { seed: 17645 }),
    wall(0, W, FULL, '#74baa4', { seed: 17647 }),
  ], { lamps: [{ x: 80, up: 50, r: 60, k: 0.6 }, { x: 190, up: 50, r: 60, k: 0.6 }] });
}

/** La casa de los tambores: los que ensayan los domingos los dejan en la vereda, al sol. */
function tambores() {
  const W = 248;
  const m = W / 2;
  return casa(W, '#e8a83a', 122, [
    f.sign(m - 62, m + 62, 84, 99, 'CASA DEL CANDOMBE', { bg: '#7a2438', fg: '#ffe07a', edge: ORO, cap: 8.4, seed: 17701, out: 6, lit: '#fff0b0' }),
    lamparitas(4, W - 4, 116, 17703),
    [[78, 0.86, '#d8432f', '#ffe07a'], [172, 0.86, '#2f6ab8', '#ffffff'], [98, 1.02, '#4fae6a', '#ffffff'], [152, 1.02, '#8a5fc0', '#ffe07a']].map(([x, s, a, b]) => tambor(x, 0, s, a, b, 8)),
    door(m, 30, 66, '#7a2438', { leaves: 2, transom: 10, rise: 12, trim: '#fff4dc', seed: 17705 }),
    [40, W - 40].map((x, i) => [
      windowAt(x, 26, 34, 42, { trim: '#fff4dc', frame: '#5a2a2a', arch: 12, bars: { step: 5.4, hoops: true }, seed: 17707 + i }),
      // El sol pintado arriba de cada ventana.
      firme(pintado(join(0, both(blob(x, 79, 8), rect(x - 12, 79, x + 12, 93, 0)), ...[0.3, 0.9, 1.57, 2.24, 2.84].map((a) => rod(x + 10.6 * Math.cos(a), 79 + 10.6 * Math.sin(a), x + 15 * Math.cos(a), 79 + 15 * Math.sin(a), 1.4))), '#d8432f', 17711 + i)),
    ]),
    f.balustrade(0, W, 109, '#fff4dc', { seed: 17713, h: 12, posts: 5 }), molding(0, W, [[104.6, 110, 3]], '#fff4dc', { seed: 17715, cast: 4 }),
    plinth(0, W, 11, '#b87a24', { seed: 17717 }),
    wall(0, W, 110, '#f0b448', { seed: 17719, damp: 0.25 }),
  ]);
}

/** Los talleres: una fábrica vieja que ahora son estudios, con el tanque en el techo. */
function talleres() {
  const W = 276;
  return casa(W, '#a85a44', FULL, [
    f.sign(98, 178, 60, 71, 'TALLERES', { bg: '#f2b62e', fg: '#3a2a2a', edge: '#3a2a2a', cap: 7.4, seed: 17801, out: 7, lit: '#fff0c0' }),
    [48, W - 48].map((x, i) => [ventanal(x - 33, x + 33, 18, 60, 6, 4, i, { rise: 10 }), pot(x - 40 + i * 80, 17803 + i, { size: 0.9, flowers: ['#ffd84f'] })]),
    ventanal(110, 166, 80, 112, 6, 3, 5), [48, W - 48].map((x, i) => ventanal(x - 33, x + 33, 80, 112, 6, 3, 7 + i)),
    f.garageDoor(112, 164, 54, '#3f7a8a', { seed: 17805 }),
    [92, 184].map((x, i) => wallLamp(x, 44, i ? 1 : -1)),
    [2.4, 90, 186, W - 2.4].map((x, i) => ({ d: rect(x - 4, 0, x + 4, 122, 0.6), color: painted('#8a4a3a', 17807 + i), tall: 3, bevel: 1, skin: 0.6, cast: 3 })),
    molding(0, W, [[120, 126, 4], [70.6, 73, 2]], CREMA, { seed: 17811, cast: 4 }),
    f.tank(222, 124), f.antenna(60, 125, 13),
    plinth(0, W, 10, '#5a3a3a', { seed: 17813 }),
    brickWall(0, W, 122, { seed: 17815, colors: ['#b0604a', '#c47058', '#9a4e3c'] }),
    cielo(W, 17817),
  ], { lamps: [{ x: 90, up: 46, r: 26, k: 0.9 }, { x: 186, up: 46, r: 26, k: 0.9 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [VERDE, '#ffffff'], front: VERDE };

/** Galletitas sueltas: las latas con ojo de vidrio, como antes. */
const lata = (color, tipo, i) => (x, u) => ({ w: 24, parts: [
  galletita(x + 11, u + 10.4, 4, tipo, i, 6), { d: blob(x + 11, u + 10.4, 7.2), color: hex('#ffe9c0'), tall: 5.4, bevel: 0.6, skin: 0, shine: 0.7 }, { d: blob(x + 11, u + 10.4, 8.6), color: hex(ORO), tall: 6, bevel: 1, skin: 0, shine: 0.7 },
  { d: rect(x + 0.6, u + 20.4, x + 21.4, u + 24, 1.2), color: hex('#d9dee6'), tall: 6, bevel: 1, skin: 0, shine: 0.8 }, { d: rect(x, u, x + 22, u + 22, 1.6), color: painted(color, 17900 + i, { damp: 0 }), tall: 4.6, bevel: 1.4, skin: 0.2, shine: 0.5, cast: 2 }].flat(9) });
const sueltas = () => local({
  ...BASE, w: 208, wall: '#f0c87a', seed: 17920, name: 'GALLETITAS SUELTAS', board: { bg: '#a8342a', fg: '#fff0cc', edge: ORO, cap: 8, lit: '#fff0c0' }, stripes: ['#a8342a', '#fff0cc'], front: '#7a2a22', back: '#fff0d0', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 2, x1 - 1, u0 + 29, [lata('#d8432f', 'chips', 1), lata('#3f8fc0', 'anillo', 2), lata('#4fae6a', 'agua', 3), lata('#f2b62e', 'rellena', 4)], 17921, 2), c.board(x0, x1, u0 + 29, '#8a5a34'),
    c.row(x0 + 2, x1 - 1, u0 + 1, [lata('#8a5fc0', 'agua', 5), lata('#e8703a', 'rellena', 6), lata('#e8567a', 'chips', 7), lata('#3fa8a0', 'anillo', 8)], 17923, 2),
  ),
});

/** Vitrales: un pájaro, una flor y un sol de vidrio, a contraluz. */
const pano = (x0, x1, u0, u1, i, dibujo) => [
  dibujo,
  { d: join(0, rod(x0, lerp(u0, u1, 0.3), x1, lerp(u0, u1, 0.6), 0.6), rod(lerp(x0, x1, 0.3), u0, lerp(x0, x1, 0.6), u1, 0.6), rod(x0, u1, x1, u0, 0.5)), color: hex(NEGRO), tall: 3, bevel: 0.4, skin: 0 },
  { d: rect(x0, u0, x1, u1, 1), color: (x, y) => { const [a, b] = [(x - x0) / (x1 - x0), (H - y - u0) / (u1 - u0)]; const k = (b > 0.3 + 0.3 * a ? 1 : 0) + (a > 0.3 + 0.3 * b ? 2 : 0) + (a + b > 1 ? 4 : 0); return mixColor(rgb(VIVOS[(k + i * 3) % 8]), hex('#ffffff'), 0.42); }, tall: 2, bevel: 0.8, skin: 0, shine: 0.9, glow: 0.12 },
  { d: rect(x0 - 2, u0 - 2, x1 + 2, u1 + 2, 1.4), color: hex('#5a3a2a'), tall: 3.4, bevel: 1, skin: 0.2, cast: 2 },
];
const vitrales = () => local({
  ...BASE, w: 200, wall: '#8a6ab0', seed: 17940, name: 'VITRALES', board: { bg: '#2a2444', fg: '#ffe07a', edge: '#7ad8d0', cap: 11, lit: '#fff0b0' }, stripes: ['#2a2444', '#7ad8d0'], front: '#2a2444', back: '#fff6dc', panes: 1, side: 'left',
  goods: (x0, x1, u0) => {
    const w = (x1 - x0) / 3; const u = u0 + 32; const X = (i) => x0 + (i + 0.5) * w;
    return adentro(
      pano(X(0) - w * 0.38, X(0) + w * 0.38, u0 + 6, u0 + 58, 0, [{ d: join(0.4, blob(X(0), u + 2, 7, 5), blob(X(0) + 6, u + 8, 3.6), pts([X(0) - 5, u + 2], [X(0) - 15, u - 4], [X(0) - 13, u + 5]), pts([X(0) + 9, u + 9], [X(0) + 14, u + 7.4], [X(0) + 9, u + 6])), color: hex('#ffffff'), tall: 5, bevel: 1, skin: 0, shine: 0.7 }]),
      pano(X(1) - w * 0.38, X(1) + w * 0.38, u0 + 6, u0 + 58, 1, [{ d: blob(X(1), u + 4, 4), color: hex('#ffd23f'), tall: 6, bevel: 1, skin: 0, shine: 0.7 }, { d: join(0, ...Array.from({ length: 6 }, (_, i) => blob(X(1) + 7 * Math.cos(i * TAU / 6), u + 4 + 7 * Math.sin(i * TAU / 6), 4))), color: hex('#ff5a7a'), tall: 5, bevel: 1, skin: 0, shine: 0.7 }, { d: rod(X(1), u0 + 8, X(1), u, 1.2), color: hex('#3f9a5a'), tall: 4.6, bevel: 0.8, skin: 0 }]),
      pano(X(2) - w * 0.38, X(2) + w * 0.38, u0 + 6, u0 + 58, 2, [{ d: blob(X(2), u, 7), color: hex('#ffb02e'), tall: 6, bevel: 1.4, skin: 0, shine: 0.7 }, { d: join(0, ...Array.from({ length: 10 }, (_, i) => rod(X(2) + 9 * Math.cos(i * TAU / 10), u + 9 * Math.sin(i * TAU / 10), X(2) + 13 * Math.cos(i * TAU / 10), u + 13 * Math.sin(i * TAU / 10), 1.1))), color: hex('#ffe07a'), tall: 5, bevel: 0.8, skin: 0 }]),
    );
  },
});

/** La bulonera: tuercas y tornillos de todos los tamaños. */
const tuerca = (x, u, r, color, tall = 5) => ({ d: ring(pts(...Array.from({ length: 6 }, (_, i) => [x + r * Math.cos(i * TAU / 6 + 0.3), u + r * Math.sin(i * TAU / 6 + 0.3)])), blob(x, u, r * 0.48)), color: hex(color), tall, bevel: 1.4, skin: 0, shine: 0.8, cast: 2 });
const tornillo = (x, u, s, color) => [{ d: rect(x - 6 * s, u + 23 * s, x + 6 * s, u + 29 * s, 1.2), color: hex(color), tall: 6, bevel: 1.4, skin: 0, shine: 0.8, cast: 2 }, { d: join(0, rect(x - 2.8 * s, u + 2 * s, x + 2.8 * s, u + 24 * s, 0.6), pts([x - 2.8 * s, u + 3 * s], [x + 2.8 * s, u + 3 * s], [x, u])), color: (px, y) => (Math.sin((H - y) * 2.4 / s + (px - x) * 0.6) > 0.2 ? darker(color, 0.35) : lighter(color, 0.2)), tall: 5, bevel: 1.4, skin: 0, shine: 0.7, cast: 2 }];
const bulonera = () => local({
  ...BASE, w: 196, wall: '#7a94a8', seed: 17960, name: 'BULONERA', board: { bg: '#f2b62e', fg: '#2b2730', edge: '#2b2730', cap: 11, lit: '#fff0c0' }, stripes: ['#2f4a6a', '#f2b62e'], front: '#2f4a6a', back: '#f0ead8', panes: 1,
  goods: (x0, x1, u0) => adentro(
    [0.12, 0.36, 0.62, 0.88].map((k, i) => (i % 2 ? tuerca(lerp(x0, x1, k), u0 + 48, 11, ['#c8d0da', '#e0ad45'][i >> 1]) : tornillo(lerp(x0, x1, k), u0 + 33, 1, ['#e0ad45', '#c8d0da'][i >> 1]))),
    // Los cajoncitos.
    Array.from({ length: 12 }, (_, i) => { const [x, u] = [lerp(x0 + 2, x1 - 2, ((i % 6) + 0.5) / 6), u0 + 8 + Math.floor(i / 6) * 13]; const h = (x1 - x0) / 12 - 1.2; return [i % 2 ? tuerca(x, u, 3.4, '#8a94a4', 7) : { d: rect(x - 1, u - 3.6, x + 1, u + 3.6, 0.4), color: hex('#8a94a4'), tall: 7, bevel: 0.6, skin: 0, shine: 0.7 }, { d: rect(x - h, u - 5.4, x + h, u + 5.4, 1), color: hex(VIVOS[(i * 3) % 8]), tall: 4, bevel: 1, skin: 0.2, cast: 1.4 }]; }),
  ),
});

/** Trofeos y medallas. */
const copa = (color, s) => (x, u) => ({ w: 24 * s, parts: [
  { d: f.star(x + 11 * s, u + 21 * s, 3.4 * s), color: hex(ROJO), tall: 7, bevel: 0.6, skin: 0 },
  { d: join(0, ring(blob(x + 3.6 * s, u + 22 * s, 4 * s, 5 * s), blob(x + 3.6 * s, u + 22 * s, 2.4 * s, 3.4 * s)), ring(blob(x + 18.4 * s, u + 22 * s, 4 * s, 5 * s), blob(x + 18.4 * s, u + 22 * s, 2.4 * s, 3.4 * s))), color: rgb(color), tall: 4, bevel: 0.8, skin: 0, shine: 0.8 },
  { d: join(0.6, both(blob(x + 11 * s, u + 28 * s, 8 * s, 16 * s), rect(x, u + 10 * s, x + 22 * s, u + 28 * s, 0)), rod(x + 11 * s, u + 6 * s, x + 11 * s, u + 13 * s, 1.6 * s)), color: rgb(color), tall: 5, bevel: 2.4, skin: 0, shine: 0.9, cast: 2 },
  { d: rect(x + 4 * s, u, x + 18 * s, u + 6.6 * s, 0.8), color: hex('#3a2a34'), tall: 5, bevel: 1.2, skin: 0.1, shine: 0.4 }] });
const trofeos = () => local({
  ...BASE, w: 204, wall: '#4f9a72', seed: 17980, name: 'TROFEOS', board: { bg: '#24303a', fg: '#ffd84f', edge: ORO, cap: 11.4, lit: '#fff0a0' }, stripes: ['#ffd84f', '#24303a'], front: '#24303a', back: '#e8f0dc', panes: 1, side: 'left',
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 2, x1 - 1, u0 + 34, [copa('#c8d0da', 0.9), copa('#f2c23a', 1), copa('#d08a4a', 0.9), copa('#f2c23a', 0.8)], 17981, 2), c.board(x0, x1, u0 + 34, '#5a3a2a'),
    [0, 1, 2, 3, 4, 5].map((i) => { const x = lerp(x0 + 10, x1 - 10, i / 5); return [{ d: f.star(x, u0 + 10, 3), color: hex('#ffffff'), tall: 7, bevel: 0.5, skin: 0 }, { d: blob(x, u0 + 10, 6), color: hex(['#f2c23a', '#c8d0da', '#d08a4a'][i % 3]), tall: 5, bevel: 1.2, skin: 0, shine: 0.9, cast: 2 }, { d: pts([x - 5, u0 + 30], [x + 5, u0 + 30], [x + 2, u0 + 13], [x - 2, u0 + 13]), color: (px) => (Math.abs(px - x) < 1.4 ? hex('#ffffff') : rgb(VIVOS[i])), tall: 3, bevel: 0.7, skin: 0.2 }]; }),
  ),
});

/** La fiambrería: salames colgados, quesos y la pata de jamón. */
const fiambreria = () => local({
  ...BASE, w: 204, wall: '#e88a72', seed: 18000, name: 'FIAMBRERÍA', board: { bg: '#fff4dc', fg: '#a8342a', edge: '#a8342a', cap: 10.4, lit: '#ffffff' }, stripes: ['#a8342a', '#ffffff'], front: '#7a2a2a', back: '#fff0d4', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.salamis(x0 + 2, lerp(x0, x1, 0.6), u0 + 62, 18001),
    // El jamón.
    { d: blob(x1 - 20, u0 + 46, 5, 6), color: hex('#ffd0c0'), tall: 7, bevel: 1.4, skin: 0.3 }, { d: join(2, blob(x1 - 19, u0 + 45, 10, 11), rod(x1 - 16, u0 + 52, x1 - 12, u0 + 60, 3)), color: painted('#c8604a', 18003, { damp: 0 }), tall: 5, bevel: 3, skin: 0.5, shine: 0.4, cast: 3 },
    c.row(x0 + 3, x1 - 2, u0 + 19, [c.cheese(), c.jar(['#7a9a3a', '#c8d86a']), c.cheese(), c.loaf(13, 6), c.jar(['#a8342a', '#e87a5a']), c.cheese()], 18005, 2),
    { d: rect(x0, u0, x1, u0 + 18, 1), color: (x, y) => ((Math.floor(x / 6) + Math.floor((H - y) / 6)) % 2 ? hex('#ffffff') : hex('#e87a6a')), tall: 6, bevel: 1.2, skin: 0.2, shine: 0.3, cast: 2 },
  ),
});

/** Los barriletes, colgados en toda la vidriera. */
const barriletes = () => local({
  ...BASE, w: 196, wall: '#6fc0d8', seed: 18020, name: 'BARRILETES', board: { bg: '#ffffff', fg: '#d8432f', edge: '#3f8fc0', cap: 10.2, lit: '#ffffff' }, stripes: ['#ffd23f', '#e8567a'], front: '#2f6a9a', back: '#e8f8ff', panes: 1, side: 'left',
  goods: (x0, x1, u0) => adentro(
    [[0.17, 47, 1.5], [0.5, 46, 1.7], [0.83, 47, 1.5]].map(([k, u, s]) => c.kite(lerp(x0, x1, k), u0 + u, s)),
    c.beachBall(x0 + 11, u0 + 9, 8.4, ['#e8372f', '#ffffff', '#3f8fc0', '#ffe14d']),
    [0.34, 0.52, 0.68, 0.88].map((k, i) => { const x = lerp(x0, x1, k); return [{ d: join(0, rect(x - 6, u0 + 1, x + 6, u0 + 3.4, 0.6), rect(x - 6, u0 + 12, x + 6, u0 + 14.4, 0.6)), color: hex('#c98d4e'), tall: 6, bevel: 0.8, skin: 0.2 }, { d: rect(x - 4.6, u0 + 2, x + 4.6, u0 + 13, 1), color: (px, y) => (Math.sin((H - y) * 3) > 0 ? rgb(VIVOS[i * 2]) : lighter(VIVOS[i * 2], 0.4)), tall: 5, bevel: 1.4, skin: 0.1, cast: 2 }]; }),
  ),
});

/** Sanitarios: bañaderas con espuma, canillas y el patito. */
const banaderas = () => local({
  ...BASE, w: 206, wall: '#a8dcd0', seed: 18040, name: 'BAÑADERAS', board: { bg: '#2f7a8a', fg: '#ffffff', edge: '#ffffff', cap: 10.4, lit: '#ffffff' }, stripes: ['#2f7a8a', '#ffffff'], front: '#2f6a7a', back: '#f0fbfa', panes: 1,
  goods: (x0, x1, u0) => {
    const m = (x0 + x1) / 2;
    return adentro(
      // El pato, la espuma y la bañadera con patas.
      { d: blob(m + 18, u0 + 41, 0.9), color: hex(NEGRO), tall: 9, bevel: 0.5, skin: 0 }, { d: pts([m + 21, u0 + 41], [m + 27, u0 + 39.4], [m + 21, u0 + 37.4]), color: hex('#ff8a2a'), tall: 8, bevel: 0.8, skin: 0 }, { d: join(0.8, blob(m + 17, u0 + 40, 5), blob(m + 12, u0 + 32.6, 8.6, 5.4), pts([m + 6, u0 + 34], [m, u0 + 39], [m + 5, u0 + 30])), color: hex('#ffd23f'), tall: 6, bevel: 2.4, skin: 0.1, shine: 0.7, cast: 2 },
      { d: join(1, ...Array.from({ length: 13 }, (_, i) => blob(m - 34 + i * 5.6, u0 + 28 + 3 * hash(i, 1, 18041), 3.6 + 2 * hash(i, 2, 18041)))), color: hex('#ffffff'), tall: 5, bevel: 2.4, skin: 0.4, shine: 0.4 },
      { d: rect(m - 43, u0 + 23, m + 43, u0 + 27, 2), color: hex('#ffffff'), tall: 8, bevel: 1.6, skin: 0, shine: 0.7, cast: 2 }, { d: both(blob(m, u0 + 26, 40, 21), rect(m - 42, u0 + 4, m + 42, u0 + 26, 0)), color: painted('#ff9ab4', 18043, { damp: 0 }), tall: 6, bevel: 3, skin: 0.1, shine: 0.7, cast: 3 },
      { d: join(0, blob(m - 25, u0 + 4, 4.4), blob(m + 25, u0 + 4, 4.4)), color: hex(ORO), tall: 5, bevel: 1.4, skin: 0, shine: 0.8 },
      // La ducha.
      { d: join(0, rod(m - 38, u0 + 27, m - 38, u0 + 60, 1.2), rod(m - 38, u0 + 60, m - 24, u0 + 60, 1.2), rod(m - 24, u0 + 60, m - 24, u0 + 57, 1.2), rect(m - 30, u0 + 54, m - 18, u0 + 57, 1)), color: hex(ORO), tall: 4, bevel: 1, skin: 0, shine: 0.8 },
      { d: join(0, ...Array.from({ length: 12 }, (_, i) => blob(m - 29 + (i % 4) * 3.4, u0 + 50 - Math.floor(i / 4) * 5, 0.8, 1.5))), color: hex('#6ac0e8'), tall: 3, bevel: 0.6, skin: 0, shine: 0.7 },
    );
  },
});

// ================================================================== murales

const plana = (p, i) => firme({ ...pintado(p.d, '#ffffff', 18100 + i), color: p.color });
/** La cuerda de tambores, con las manos en el aire. */
function paredonTambores() {
  const W = 250;
  const top = 94;
  const PIEL = ['#8a5638', '#c98a62', '#7d4f38', '#b87850'];
  return casa(W, '#f2705a', top, [
    [38, 92, 146, 200].map((x, i) => [
      // La cara, con una sonrisa apenas dibujada.
      pintado(join(0, blob(x - 3.4, 70, 1.2), blob(x + 3.4, 70, 1.2)), '#24202c', 18121 + i), pintado(both(ring(blob(x, 67.4, 4.6, 4.4), blob(x, 68.2, 3.9, 3.7)), rect(x - 6, 60, x + 6, 67, 0)), '#3a1a20', 18125 + i), pintado(blob(x, 69, 8.4, 9), PIEL[i], 18129 + i), pintado(join(0, rect(x - 9, 73, x + 9, 77, 1), blob(x, 77, 8, 6)), ['#ffe14d', '#ffffff', '#3fc0b0', '#ffe14d'][i], 18133 + i),
      pintado(join(0, blob(x - 13, 50 + (i % 2) * 9, 3.4), blob(x + 13, 59 - (i % 2) * 9, 3.4), rod(x - 13, 50 + (i % 2) * 9, x - 9, 54, 2.2), rod(x + 13, 59 - (i % 2) * 9, x + 9, 54, 2.2)), PIEL[i], 18137 + i),
      tambor(x, 8, 1.06, ['#2f6ab8', '#ffe14d', '#8a3a8a', '#2f8a6a'][i], '#ffffff', 1).map(plana),
      pintado(rect(x - 11, 26, x + 11, 60, 6), ['#ffe14d', '#3f8fc0', '#ffffff', '#ff9ac0'][i], 18141 + i),
    ]),
    [[65, 80], [119, 84], [173, 80], [226, 82], [16, 84]].map(([x, u], i) => pintado(join(0, blob(x, u - 6, 3.4, 2.6), rod(x + 3, u - 6, x + 3, u + 5, 1), rod(x + 3, u + 5, x + 8, u + 2, 1.3)), '#7a2438', 18151 + i)),
    firme(pintado(within((x, y) => 30 + 8 * Math.sin(x / 20) - (H - y), [0, Y(40), W, Y(-3)]), '#ffb84a', 18161)),
    pintado(within((x, y) => 8 + 1.4 * Math.sin(x / 9) - (H - y), [0, Y(11), W, Y(-3)]), '#7a2438', 18163),
    tabla(-1, top - 1, W + 1, top + 4, '#7a2438', 18165, { cast: 4 }), wall(0, W, top, '#f2705a', { seed: 18167, rough: 0.8 }),
  ]);
}
/** Lluvia de galletitas adentro de una taza. */
function paredonGalletitas() {
  const W = 240;
  const top = 94;
  const m = W / 2;
  return casa(W, '#7ad0c8', top, [
    ...[[30, 62, 13, 'chips'], [66, 74, 10, 'anillo'], [178, 76, 11, 'rellena'], [212, 58, 13, 'agua'], [24, 26, 12, 'rellena'], [218, 24, 12, 'chips'], [58, 38, 9, 'agua'], [186, 38, 9, 'anillo'], [106, 80, 9, 'agua'], [140, 78, 9, 'chips']].flatMap(([x, u, r, t], i) => galletita(x, u, r, t, i, 1).map(plana)),
    firme(pintado(ring(blob(m + 38, 32, 13, 12), blob(m + 38, 32, 8, 7)), '#ffffff', 18201)),
    ...galletita(m - 6, 60, 12, 'rellena', 11, 1).map(plana),
    firme(pintado(blob(m, 52, 32, 5), '#8a5434', 18203)), firme(pintado(blob(m, 52, 36, 7.4), '#ffffff', 18205)),
    ...[-20, 0, 20].map((dx, i) => pintado(blob(m + dx, 32, 5), ['#e8567a', '#f2b62e', '#3f8fc0'][i], 18207 + i)),
    firme(pintado(both(blob(m, 52, 36, 42), rect(m - 40, 10, m + 40, 52, 0)), '#ffffff', 18211)), pintado(blob(m, 11, 46, 4.4), '#fff0cc', 18213),
    tabla(-1, top - 1, W + 1, top + 4, '#2f7a8a', 18215, { cast: 4 }), wall(0, W, top, '#7ad0c8', { seed: 18217, rough: 0.8 }),
  ]);
}
/** La medianera del depósito, de ladrillo. Con lugar para una cartelera. */
function paredonDeposito() {
  const W = 206;
  return casa(W, '#a8604a', 100, [
    molding(0, W, [[95, 101, 3]], CREMA, { seed: 18301, cast: 4 }),
    [4, W - 4].map((x, i) => ({ d: rect(x - 5, 0, x + 5, 97, 0.8), color: painted('#c8b08a', 18303 + i, { damp: 0.2 }), tall: 3, bevel: 1.4, skin: 0.6, cast: 3, soft: true })),
    { ...plinth(0, W, 10, '#7a5a4a', { seed: 18307 }), soft: true },
    brickWall(0, W, 100, { seed: 18309, colors: ['#b8684e', '#c87a5c', '#a45a42'] }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El bar de los que vuelven de tocar: los tambores arriba del estante. */
const esquinaTambor = () => esquina({
  side: 'left', wall: '#d8604a', trim: '#fff0d4', front: '#4a2434', name: 'BAR EL REPIQUE', board: { bg: '#2a4a6a', fg: '#ffe07a', edge: ORO, cap: 8.4, lit: '#fff0b0' }, stripes: ['#f2b62e', '#fff0d4'], back: '#f8d8a0', lit: '#ffc878', seed: 18400,
  above: f.cornice(0, 196, 121, '#fff0d4', { seed: 18401 }),
  goods: (x0, x1, u0) => adentro(
    [0.17, 0.5, 0.83].map((k, i) => tambor(lerp(x0, x1, k), u0 + 32, 0.72, ['#3f8fc0', '#4fae6a', '#8a5fc0'][i], '#ffffff', 5)), c.board(x0, x1, u0 + 32, '#8a5a34'),
    [0.18, 0.5, 0.82].map((k) => c.chair(lerp(x0, x1, k), u0 + 1, 0.94, '#3f8a6a')),
  ),
});
/** La pizzería de la otra punta. */
const esquinaMolino = () => esquina({
  side: 'right', wall: '#e8d08a', trim: '#ffffff', front: '#2f6a4a', name: 'PIZZA EL MOLINO', board: { bg: '#2f7a4a', fg: '#ffffff', edge: '#e8372f', cap: 8, lit: '#ffffff' }, stripes: ['#e8372f', '#ffffff'], back: '#fff0cc', lit: '#ffd890', seed: 18420,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 18421, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => adentro(
    [0.17, 0.5, 0.83].map((k, i) => c.pizza(lerp(x0, x1, k), u0 + 46, 13, 18423 + i)), c.board(x0, x1, u0 + 28, '#8a5a34'),
    // El horno de barro.
    [0.5].map((k) => { const x = lerp(x0, x1, k); return [{ d: arch(x - 12, u0 + 3, x + 12, u0 + 19, 10), color: (px, y) => mixColor(hex('#ffe070'), hex('#e84a1e'), smooth(0, 14, Math.hypot(px - x, H - y - u0 - 4))), tall: 3, bevel: 0.8, skin: 0.2, glow: 0.5 }, { d: arch(x - 26, u0, x + 26, u0 + 26, 22), color: painted('#d8825a', 18427, { damp: 0 }), tall: 4, bevel: 2.4, skin: 0.8, cast: 2 }]; }),
    c.bottle('#4f8a4a')(x0 + 4, u0 + 1, () => 0.5).parts, c.bottle('#8a3a2a')(x1 - 10, u0 + 1, () => 0.5).parts,
  ),
});

export const BARRACAS = {
  'fabrica-galletitas': fabrica,
  viaducto,
  'iglesia-agujas': iglesia,
  'casa-leones': leones,
  'pasaje-pintado': pasaje,
  'mercado-flores': flores,
  'casa-tambores': tambores,
  'talleres-vidrio': talleres,
  'galletitas-sueltas': sueltas,
  vitrales,
  bulonera,
  trofeos,
  fiambreria,
  barriletes,
  banaderas,
  'paredon-tambores': paredonTambores,
  'paredon-galletitas': paredonGalletitas,
  'paredon-deposito': paredonDeposito,
  'esquina-repique': esquinaTambor,
  'esquina-molino': esquinaMolino,
};
