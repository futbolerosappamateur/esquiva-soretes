// Las casas de Retiro: la estación grande con su reloj, el andén con la locomotora, la cabina de
// señales, la terminal de micros, la barranca con su ombú, el rascacielos escalonado, el hotel y la
// galería; los negocios de los que viajan, los murales de trenes y las dos esquinas. Se arman igual
// que las demás (ver casas.mjs). Todo inventado: ni marcas, ni escudos, ni monumentos de verdad.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { columna, escalera, lamparas, vidrios } from './nicolas.mjs';
import { arch, blob, brickWall, bush, darker, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const [ORO, CREMA, VERDE, ROJO, AZUL] = ['#e0ad45', '#f7ecd2', '#2f6a52', '#d8432f', '#2f5f96'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));

// ================================================================== lo que se repite

/** Reloj redondo de estación; `hora` y `minuto` en vueltas. */
const reloj = (x, u, r, { hora = 0.86, minuto = 0.13, aro = ORO, tall = 5 } = {}) => {
  const aguja = (t, l, g) => rod(x, u, x + Math.sin(t * 2 * Math.PI) * l * r, u + Math.cos(t * 2 * Math.PI) * l * r, g * r);
  return [
    { d: blob(x, u, r * 0.1), color: hex(ROJO), tall: tall + 1.6, bevel: 0.6, skin: 0 },
    { d: join(0, aguja(hora, 0.46, 0.07), aguja(minuto, 0.66, 0.05)), color: hex('#2a2430'), tall: tall + 1.2, bevel: 0.5, skin: 0 },
    { d: join(0, ...Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return rod(x + Math.sin(a) * r * 0.72, u + Math.cos(a) * r * 0.72, x + Math.sin(a) * r * 0.8, u + Math.cos(a) * r * 0.8, (i % 3 ? 0.03 : 0.055) * r); })), color: hex('#2a2430'), tall: tall + 0.6, bevel: 0.3, skin: 0 },
    { d: blob(x, u, r * 0.88), color: hex('#fffaf0'), tall, bevel: 0.5, skin: 0.1, shine: 0.3, lit: hex('#fff0c0') },
    { d: blob(x, u, r * 1.08), color: rgb(aro), tall: tall - 0.4, bevel: r * 0.12, skin: 0.2, shine: 0.6, cast: 3 },
  ];
};

/** Las vías: piedritas, durmientes y el riel. */
const vias = (W, seed) => [
  { d: join(0, rect(-2, 6, W + 2, 8.6, 0.6)), color: hex('#b9c2cc'), tall: 6, bevel: 1, skin: 0.1, shine: 0.7, cast: 2 },
  { d: join(0, ...Array.from({ length: Math.ceil(W / 15) }, (_, i) => rect(i * 15 + 1, 1, i * 15 + 9, 6.4, 0.8))), color: wood('#8a5a3a', seed, { across: true }), tall: 5, bevel: 1.2, skin: 0.7, cast: 2 },
  { d: rect(-2, -3, W + 2, 5, 0.4), color: (x, y) => mixColor(hex('#8f8a88'), hex('#c9c2ba'), clamp(0.5 + 1.5 * fbm(x, y, 2.4, 2, seed + 1))), h: (x, y) => 2.4 + 1.4 * fbm(x, y, 2.6, 2, seed + 2), skin: 0.8 },
];
const rueda = (x, u, r, color = '#c9382f', tall = 8) => [
  { d: join(0, blob(x, u, r * 0.22), ...Array.from({ length: 6 }, (_, i) => rod(x, u, x + r * 0.76 * Math.cos(i * 1.047), u + r * 0.76 * Math.sin(i * 1.047), r * 0.09))), color: rgb(color), tall: tall + 0.6, bevel: 0.8, skin: 0.2 },
  { d: ring(blob(x, u, r), blob(x, u, r * 0.72)), color: hex('#3a3c48'), tall, bevel: 1, skin: 0.2, shine: 0.5, cast: 2 },
  { d: blob(x, u, r * 0.8), color: hex('#5a2a2c'), tall: tall - 2.4, bevel: 0.6, skin: 0.2 },
];
/** Una locomotora a vapor de costado, con la trompa para la derecha: mide 96 de largo. */
const locomotora = (x, u, s, color, seed, { humo = true } = {}) => {
  const P = (a, b) => [x + a * s, u + b * s];
  const R = (a, b, a1, b1, r = 1) => rect(...P(a, b), ...P(a1, b1), r * s);
  const [ax, au] = P(0, 0);
  return [
    rueda(ax + 38 * s, au + 9 * s, 9 * s), rueda(ax + 59 * s, au + 9 * s, 9 * s), rueda(ax + 14 * s, au + 6 * s, 6 * s), rueda(ax + 80 * s, au + 5.4 * s, 5.4 * s),
    { d: join(0, rod(...P(38, 6), ...P(72, 8), 1.2 * s), R(68, 5, 78, 12, 1.6)), color: hex('#d9dee6'), tall: 11, bevel: 1, skin: 0.1, shine: 0.8, cast: 2 },
    // El farol, la campana y la chimenea.
    { d: blob(...P(92.6, 35), 3.4 * s), color: hex('#fff3b8'), tall: 8, bevel: 2, skin: 0, shine: 0.8, lit: hex('#fff0a8') },
    { d: join(0, R(84, 31, 92, 39, 1.4)), color: hex(ORO), tall: 7, bevel: 1.4, skin: 0.1, shine: 0.6 },
    { d: join(0.6, blob(...P(55, 44), 5 * s, 5 * s), R(49, 38, 61, 42, 1)), color: hex(ORO), tall: 6, bevel: 2, skin: 0.2, shine: 0.7, cast: 2 },
    { d: join(0.6, R(72, 38, 80, 53, 1), pts(P(69, 60), P(83, 60), P(80, 50), P(72, 50))), color: hex('#343846'), tall: 6.4, bevel: 2, skin: 0.3, shine: 0.4, cast: 3 },
    // La cabina, con su ventana.
    { d: R(8, 33, 21, 47, 1.4), color: (px, y) => mixColor(hex('#6fa8bc'), hex('#e2f4f6'), smooth(0.2, 0.05, Math.abs((((px + H - y) / (20 * s)) % 1) - 0.5))), tall: 9, bevel: 0.6, skin: 0, shine: 0.7, lit: hex('#ffdc94') },
    { d: join(1, R(0, 52, 31, 57, 2)), color: hex('#343846'), tall: 10, bevel: 1.8, skin: 0.3, cast: 4 },
    { d: R(2, 15, 28, 54, 1.4), color: painted(color, seed, { damp: 0 }), tall: 8, bevel: 1.8, skin: 0.4, shine: 0.35, cast: 4 },
    // La caldera, con sus aros dorados.
    { d: join(0, ...[36, 48, 64].map((a) => R(a, 18, a + 1.8, 41, 0.4))), color: hex(ORO), tall: 9.4, bevel: 0.6, skin: 0.1, shine: 0.7 },
    { d: R(84, 17, 90, 41, 2.4), color: hex('#343846'), tall: 7, bevel: 2, skin: 0.3, shine: 0.4 },
    { d: R(26, 18, 86, 40, 3), color: painted(color, seed + 1, { damp: 0 }), h: (px, y) => 3 + 6 * Math.sqrt(Math.max(0, 1 - ((H - y - u - 29 * s) / (12 * s)) ** 2)), skin: 0.4, shine: 0.4, cast: 4 },
    { d: join(0, R(-1, 12, 90, 17, 1), pts(P(86, 15), P(100, 2), P(84, 2))), color: hex('#c9382f'), tall: 7, bevel: 1.4, skin: 0.3, cast: 3 },
    ...(humo ? [{ d: join(2, blob(...P(74, 66), 6 * s), blob(...P(66, 74), 8 * s), blob(...P(54, 81), 9 * s), blob(...P(40, 86), 7 * s)), color: painted('#f4f2ee', seed + 2, { damp: 0 }), tall: 3, bevel: 4, skin: 0.8, cast: 1.4, soft: false }] : []),
  ];
};
/** Vagón de pasajeros, de costado: mide `l` de largo. */
const vagon = (x, u, l, s, color, franja, seed) => {
  const n = Math.max(2, Math.floor(l / 15));
  const paso = (l - 8) / n;
  return [
    ...[0.16, 0.3, 0.72, 0.86].flatMap((k) => rueda(x + l * k * s, u + 5.4 * s, 5.4 * s)),
    { d: join(0, ...Array.from({ length: n }, (_, i) => rect(x + (6 + i * paso) * s, u + 27 * s, x + (2 + (i + 1) * paso) * s, u + 41 * s, 1.4))), color: (px, y) => mixColor(hex('#6fa8bc'), hex('#e2f4f6'), smooth(0.2, 0.05, Math.abs((((px + H - y) / 24) % 1) - 0.5))), tall: 9, bevel: 0.6, skin: 0, shine: 0.7, lit: hex('#ffdc94') },
    { d: rect(x, u + 20 * s, x + l * s, u + 23.4 * s, 0.6), color: rgb(franja), tall: 8.6, bevel: 0.8, skin: 0.2 },
    { d: rect(x - 1, u + 45 * s, x + l * s + 1, u + 51 * s, 2.4), color: hex('#d9dee6'), tall: 9, bevel: 2, skin: 0.3, cast: 3 },
    { d: rect(x, u + 11 * s, x + l * s, u + 47 * s, 2), color: painted(color, seed, { damp: 0 }), tall: 8, bevel: 2, skin: 0.4, shine: 0.3, cast: 4 },
  ];
};
/** Semáforo de tren: el poste con su brazo. `alto`: el brazo caído o levantado. */
const semaforo = (x, u, h, libre, dir = 1) => [
  { d: join(0, blob(x - 3.4 * dir, u + h - 6, 2.3)), color: hex(libre ? '#5fe07a' : '#ff5a4a'), tall: 8, bevel: 1.4, skin: 0, shine: 0.6, glow: 0.3, lit: hex(libre ? '#8fffa0' : '#ff7a6a') },
  { d: libre ? rod(x, u + h - 6, x + 19 * dir, u + h + 5, 2.4) : rod(x, u + h - 6, x + 22 * dir, u + h - 6, 2.4), color: (px) => (Math.abs(Math.abs(px - x) - 15) < 1.8 ? hex('#ffffff') : hex(ROJO)), tall: 7.4, bevel: 1.2, skin: 0.3, cast: 3 },
  { d: join(0, rod(x, u, x, u + h, 1.6), blob(x, u + h + 2, 2.4), rect(x - 4, u - 1, x + 4, u + 4, 1)), color: hex('#f4f0e6'), tall: 6, bevel: 1.4, skin: 0.3, cast: 3 },
];
const valija = (x, u, w, h, color, tall = 5) => [
  { d: join(0, rect(x + w * 0.2, u - 0.2, x + w * 0.28, u + h, 0.3), rect(x + w * 0.72, u - 0.2, x + w * 0.8, u + h, 0.3)), color: darker(color, 0.4), tall: tall + 0.8, bevel: 0.5, skin: 0.2 },
  { d: ring(rect(x + w * 0.36, u + h - 1, x + w * 0.64, u + h + 4, 1.6), rect(x + w * 0.42, u + h - 1, x + w * 0.58, u + h + 2.4, 0.8)), color: darker(color, 0.4), tall: tall - 1, bevel: 0.7, skin: 0.2 },
  { d: rect(x, u, x + w, u + h, 1.8), color: painted(color, (x * 7) | 0, { damp: 0 }), tall, bevel: 1.8, skin: 0.5, shine: 0.3, cast: 2.4 },
];

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** La estación grande: el arco de vidrio, las columnas y el reloj arriba de todo. */
function estacion() {
  const W = 268;
  const m = W / 2;
  const abanico = arch(m - 42, 46, m + 42, 108, 36);
  return casa(W, '#e6d3ac', FULL, [
    reloj(m, 121, 11, { tall: 7 }),
    { d: join(1, blob(m, 119, 17), rect(m - 24, 108, m + 24, 114, 1)), color: painted('#f4e6c6', 9001, { damp: 0 }), tall: 5, bevel: 2, skin: 0.5, cast: 5 },
    f.sign(m - 44, m + 44, 50, 62, 'ESTACIÓN RETIRO', { bg: '#2f4a5e', fg: '#ffe9b0', edge: ORO, cap: 7, seed: 9003, out: 6, lit: '#ffe9b0' }),
    [m - 47, m + 47].map((x, i) => columna(x, 10, 104, 5, '#f7ecd2', 9005 + i * 3)),
    // Las tres puertas y el abanico de vidrio.
    [m - 27, m, m + 27].map((x, i) => door(x, 21, 43, VERDE, { leaves: 2, transom: 6, trim: '#f4e6c6', border: 2.4, seed: 9011 + i })),
    { d: both(join(0, ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i / 8); return rod(m, 62, m + 60 * Math.cos(a), 62 + 60 * Math.sin(a), 0.9); }), ring(blob(m, 62, 26), blob(m, 62, 24)), rect(m - 42, 61, m + 42, 64, 0.4)), abanico), color: hex(VERDE), tall: 4, bevel: 0.7, skin: 0.1, cast: 1.6 },
    { d: abanico, color: (x, y) => mixColor(hex('#7fb8c4'), hex('#f2fbfa'), smooth(0.18, 0.05, Math.abs((((x + (H - y) * 0.7) / 46) % 1) - 0.5))), tall: 0.6, bevel: 0.5, skin: 0, shine: 0.7, lit: hex('#ffdf9a') },
    { d: arch(m - 47, 0, m + 47, 114, 40), color: painted('#f4e6c6', 9017, { damp: 0.1 }), tall: 2.4, bevel: 1.6, skin: 0.5, cast: 3 },
    [44, W - 44].map((x, i) => [
      windowAt(x, 72, 30, 34, { trim: '#f7ecd2', frame: VERDE, arch: 8, seed: 9021 + i }),
      windowAt(x, 21, 34, 32, { trim: '#f7ecd2', frame: VERDE, arch: 0, seed: 9023 + i }),
      wallLamp(x + (i ? 27 : -27), 56, i ? 1 : -1),
    ]),
    escalera(m - 58, m + 58, 2, 4, '#d9d0bc', 9027),
    f.cornice(0, W, 122, '#f7ecd2', { seed: 9031 }),
    molding(0, W, [[62, 65.4, 2.4]], '#f7ecd2', { seed: 9033, cast: 3 }),
    plinth(0, W, 15, '#b8aa8e', { seed: 9035 }),
    wall(0, W, FULL, '#dfc898', { seed: 9037 }),
  ], { lamps: [{ x: 17, up: 53, r: 36, k: 1 }, { x: W - 17, up: 53, r: 36, k: 1 }] });
}

/** El andén: la locomotora verde con su vagón, y el techo de chapa calada. */
function anden() {
  const W = 262;
  return casa(W, '#a8d0dc', FULL, [
    vias(W, 9101),
    // El techo, con su puntilla de madera.
    { d: join(0, ...Array.from({ length: 27 }, (_, i) => pts([i * 10 - 1, 121], [i * 10 + 9, 121], [i * 10 + 4, 112]))), color: painted('#fff6e0', 9103, { damp: 0 }), tall: 10, bevel: 1.2, skin: 0.4, cast: 3 },
    { d: rect(-2, 119, W + 2, 132, 1), color: (x, y) => mixColor(painted(VERDE, 9105, { damp: 0 })(x, y), hex('#1f4a3a'), 0.4 + 0.4 * Math.sin(x * 1.1)), tall: 9, bevel: 2, skin: 0.4, cast: 8 },
    [14, 176, 250].map((x, i) => [
      { d: join(0, rod(x, 94, x - 13, 118, 1.3), rod(x, 94, x + 13, 118, 1.3), ring(blob(x - 7, 111, 3), blob(x - 7, 111, 1.9)), ring(blob(x + 7, 111, 3), blob(x + 7, 111, 1.9))), color: hex('#2f6a52'), tall: 4, bevel: 1, skin: 0.2 },
      { d: join(0, rod(x, 9, x, 120, 2.2), rect(x - 4, 8, x + 4, 16, 1), rect(x - 3.4, 90, x + 3.4, 95, 1)), color: painted('#3a7a60', 9107 + i, { damp: 0 }), tall: 3.6, bevel: 1.6, skin: 0.3, cast: 3 },
    ]),
    // El cartel con el reloj, colgando.
    reloj(212, 98, 9, { hora: 0.3, minuto: 0.5, aro: '#2f6a52', tall: 4 }),
    { d: rod(212, 107, 212, 120, 0.8), color: hex('#3a4152'), tall: 3, bevel: 0.6, skin: 0 },
    locomotora(148, 8, 1.06, '#2f7a5a', 9111, { humo: false }),
    vagon(4, 8, 138, 1.06, '#c9483a', '#ffe0a0', 9121),
    { d: join(2.4, blob(222, 77, 8), blob(210, 84, 10), blob(192, 88, 9), blob(174, 92, 7)), color: painted('#f6f4ef', 9125, { damp: 0 }), tall: 2.4, bevel: 4, skin: 0.8 },
    // El andén de enfrente, con su ligustro.
    tabla(-1, 14, W + 1, 19, '#d9d4c8', 9127, { cast: 3 }),
    bush(W * 0.25, 22, W * 0.27, 12, 9129, { leaves: 150, size: 4 }), bush(W * 0.75, 22, W * 0.27, 13, 9131, { leaves: 150, size: 4 }),
  ]);
}

/** La cabina de señales: de madera, arriba de todo, con las palancas y los semáforos. */
function cabina() {
  const W = 248;
  const palanca = (x, i) => [
    { d: blob(x + (i % 3 ? 2 : -3), 87, 1.7), color: hex(['#d8432f', '#3f8fc0', '#f2b62e'][i % 3]), tall: 6, bevel: 1, skin: 0.1, shine: 0.5, lit: true },
    { d: rod(x, 72, x + (i % 3 ? 2 : -3), 86, 0.8), color: hex('#d9dee6'), tall: 5, bevel: 0.6, skin: 0, shine: 0.7, lit: true },
  ];
  return casa(W, '#9fd0dc', 124, [
    vias(W, 9201),
    semaforo(28, 6, 92, true, 1), semaforo(216, 6, 80, false, -1),
    // El techo a dos aguas y la chimenea.
    { d: pts([72, 104], [178, 104], [166, 122], [84, 122]), color: (x, y) => mixColor(painted('#c9543a', 9203, { damp: 0 })(x, y), hex('#8f3426'), 0.35 + 0.35 * Math.sin((H - y) * 2)), tall: 10, bevel: 2, skin: 0.6, cast: 7 },
    f.sign(88, 162, 56, 66, 'CABINA 9', { bg: '#24476e', fg: '#ffffff', edge: '#ffffff', cap: 6, seed: 9205, out: 8 }),
    { d: join(0, rect(82, 98, 168, 102, 0.6), rect(82, 69, 168, 72.6, 0.6), ...[82, 103, 124, 145, 165].map((x) => rect(x, 69, x + 3, 102, 0.5))), color: painted('#fff6e4', 9207, { damp: 0 }), tall: 8, bevel: 1, skin: 0.4, cast: 3 },
    [89, 97, 110, 118, 131, 139, 152, 160].map(palanca),
    { d: rect(84, 71, 167, 100, 0.6), color: (x, y) => mixColor(hex('#8fc0cc'), hex('#f0fafa'), smooth(0.2, 0.05, Math.abs((((x + H - y) / 40) % 1) - 0.5))), tall: 3, bevel: 0.5, skin: 0, shine: 0.6, lit: hex('#ffdc94') },
    // La escalera de afuera y la baranda.
    { d: join(0, rod(168, 78, 206, 26, 0.8), ...[0, 1, 2, 3, 4, 5].map((i) => rod(170 + i * 6.8, 62 - i * 9.4, 170 + i * 6.8, 75 - i * 9.4, 0.7))), color: hex('#fff6e4'), tall: 7, bevel: 0.7, skin: 0.2 },
    Array.from({ length: 8 }, (_, i) => tabla(168 + i * 5, 57 - i * 6.6, 178 + i * 5, 60 - i * 6.6, '#c98d4e', 9211 + i, { tall: 6, cast: 2 })),
    { d: rect(76, 64, 174, 69, 1), color: painted('#d9dccf', 9221, { damp: 0 }), tall: 8, bevel: 1.4, skin: 0.4, cast: 5 },
    windowAt(100, 22, 18, 24, { trim: '#fff3dc', frame: '#24476e', seed: 9223 }), door(138, 20, 42, '#24476e', { trim: '#fff3dc', seed: 9225 }),
    { ...brickWall(82, 168, 66, { seed: 9227, colors: ['#c9704c', '#d8825c', '#b45c3c'] }), tall: 5, bevel: 1.4, flat: false, soft: true, cast: 5 },
    bush(56, 12, 15, 11, 9229, { leaves: 34, size: 4, flowers: ['#f2c23a', '#ffffff'] }), bush(200, 11, 13, 9, 9231, { leaves: 30, size: 4 }),
    { d: within((x, y) => 17 + 3 * Math.sin(x / 19) - (H - y), [0, Y(21), W, Y(-3)]), color: painted('#86b552', 9233, { damp: 0 }), tall: 2, bevel: 2, skin: 1.4 },
  ]);
}

/** La terminal: dos micros en sus plataformas, y el tablero con los destinos. */
function terminal() {
  const W = 266;
  const micro = (x, color, franja, seed) => [
    // De trompa: el parabrisas, los faros y el cartelito.
    { d: rect(x - 27, 58, x + 27, 65, 1.6), color: hex('#24242e'), tall: 9, bevel: 0.8, skin: 0.1, lit: hex('#2a2a3a') },
    { d: join(0, ...Array.from({ length: 9 }, (_, i) => blob(x - 20 + i * 5, 61.4, 1.3))), color: hex('#ffb52e'), tall: 9.6, bevel: 0.6, skin: 0, glow: 0.3, lit: hex('#ffcf5a') },
    { d: rect(x - 27, 32, x + 27, 56, 3), color: (px, y) => mixColor(hex('#4f7a94'), hex('#e2f4f8'), smooth(0.2, 0.06, Math.abs((((px + (H - y)) / 50) % 1) - 0.4))), tall: 9, bevel: 1, skin: 0, shine: 0.8, lit: hex('#cfe6f0') },
    { d: join(0, ...[-1, 1].map((k) => blob(x + k * 22, 17, 4.6))), color: hex('#fff6cc'), tall: 10, bevel: 1.8, skin: 0, shine: 0.8, lit: hex('#fff0a8') },
    { d: join(0, ...[-1, 1].flatMap((k) => [rod(x + k * 31, 58, x + k * 37, 54, 1), rect(x + k * 37 - 2.6, 42, x + k * 37 + 2.6, 55, 1.6)])), color: hex('#2b2f3c'), tall: 10, bevel: 1.2, skin: 0.2, shine: 0.4 },
    { d: rect(x - 32, 21, x + 32, 26, 1), color: rgb(franja), tall: 9.4, bevel: 1, skin: 0.2 },
    { d: rect(x - 32, 7, x + 32, 13, 2), color: hex('#3a4152'), tall: 10, bevel: 1.6, skin: 0.3, cast: 3 },
    { d: join(0, ...[-1, 1].map((k) => rect(x + k * 22 - 6, 1, x + k * 22 + 6, 12, 3))), color: hex('#24242e'), tall: 7, bevel: 2, skin: 0.4 },
    { d: rect(x - 32, 8, x + 32, 70, 6), color: painted(color, seed, { damp: 0 }), tall: 7.6, bevel: 3.4, skin: 0.4, shine: 0.4, cast: 6 },
  ];
  const destinos = [['CÓRDOBA', '8:10'], ['SALTA', '8:30'], ['MAR DEL PLATA', '9:05']];
  return casa(W, '#d9d2c4', FULL, [
    micro(52, '#e8703a', '#ffffff', 9301), micro(214, '#3f8fc0', '#ffd84f', 9311),
    f.sign(66, 200, 115.4, 128.4, 'TERMINAL DE MICROS', { bg: '#2f4a5e', fg: '#ffffff', cap: 8, seed: 9321, out: 9, lit: '#ffffff' }),
    { d: rect(-2, 104, W + 2, 114, 1.2), color: painted('#f2b62e', 9323, { damp: 0 }), tall: 10, bevel: 2, skin: 0.4, cast: 9 },
    [100, 166].map((x, i) => ({ d: rect(x - 4, 0, x + 4, 105, 1), color: painted('#e6e0d2', 9325 + i, { damp: 0.1 }), tall: 6, bevel: 2, skin: 0.5, cast: 4 })),
    // El tablero.
    destinos.map(([a, b], i) => f.sign(107, 159, 80 - i * 11, 90 - i * 11, a, { bg: '#24242e', fg: '#ffd23f', cap: a.length > 9 ? 4.4 : 5.4, seed: 9331 + i, out: 3.4, lit: '#ffe27a' })),
    f.sign(110, 156, 91, 100, 'SALIDAS', { bg: '#24242e', fg: '#ffffff', cap: 5, seed: 9337, out: 3.4, lit: '#ffffff' }),
    { d: rect(104, 54, 162, 102, 1.4), color: hex('#3a4152'), tall: 2.8, bevel: 1.4, skin: 0.3, cast: 3 },
    // El banco con las valijas de los que esperan.
    valija(114, 17.6, 15, 11, '#c9483a', 8), valija(133, 17.6, 18, 15, '#3f8a7a', 8),
    { d: join(0, rect(108, 14, 158, 17.6, 1), rect(112, 0, 115, 15, 0.5), rect(151, 0, 154, 15, 0.5)), color: painted('#f2b62e', 9341, { damp: 0 }), tall: 6, bevel: 1.2, skin: 0.4, cast: 3 },
    vidrios(8, W - 8, 80, 103, 8, 1, '#8fc0cc', 9343).map((p) => ({ ...p, soft: true })),
    { d: rect(-2, -3, W + 2, 8, 0.4), color: painted('#a8a49c', 9345, { damp: 0.1 }), tall: 3, bevel: 1, skin: 0.6 },
    wall(0, W, FULL, '#cfc8b8', { seed: 9347 }),
  ]);
}

/** La barranca de la plaza: el ombú, la escalinata y el banco para mirar los trenes. */
function barranca() {
  const W = 256;
  const pasto = (a, b, amp) => (x) => a + (b - a) * smooth(0, W, x) + amp * Math.sin(x / 21);
  const loma = pasto(30, 66, 3);
  const gajo = (x0, u0, x1, u1, r) => rod(x0, u0, x1, u1, r);
  return casa(W, '#9fd4e6', FULL, [
    // La escalinata, con sus pilares.
    [96, 150].map((x, i) => [{ d: blob(x, 33, 5.4), color: painted('#efe6d2', 9401 + i, { damp: 0 }), tall: 10, bevel: 3, skin: 0.5, cast: 3 }, { d: join(0, rect(x - 6, 0, x + 6, 26, 1), rect(x - 7.4, 24, x + 7.4, 28, 1)), color: painted('#e6dcc4', 9403 + i, { damp: 0.1 }), tall: 9, bevel: 1.6, skin: 0.5, cast: 5 }]),
    Array.from({ length: 9 }, (_, i) => ({ d: rect(100 + i * 0.6, i * 5.4 - 2, 146 + i * 1.4, (i + 1) * 5.4, 0.8), color: painted(i % 2 ? '#e2d8c2' : '#d6cab0', 9405 + i, { damp: 0 }), tall: 8 - i * 0.6, bevel: 1.1, skin: 0.5, cast: 2 })),
    // El farol y el banco.
    { d: blob(30, 78, 5), color: hex('#fff4c8'), tall: 9, bevel: 3, skin: 0.1, lit: hex('#ffe6a0') },
    { d: join(0, rod(30, 6, 30, 73, 1.4), rect(26, 71, 34, 74, 0.8), rect(25, 0, 35, 8, 1.4)), color: hex('#2f4a42'), tall: 8, bevel: 1.2, skin: 0.2, cast: 3 },
    { d: join(0, ...[0, 1, 2].map((i) => rect(46, 22 + i * 4.4, 86, 25 + i * 4.4, 0.8)), rect(45, 13.6, 87, 17, 0.8)), color: wood('#c98d4e', 9421, { across: true }), tall: 8, bevel: 1.2, skin: 0.5, cast: 3 },
    { d: join(0, ...[50, 82].map((x) => rod(x, 0, x, 35, 1.3))), color: hex('#2f4a42'), tall: 7, bevel: 1, skin: 0.2 },
    bush(236, 12, 17, 12, 9423, { leaves: 44, size: 4, flowers: ['#e8527a', '#ffffff'], blooms: 9 }), bush(8, 8, 13, 9, 9425, { leaves: 30, size: 4, flowers: ['#f2c23a'], blooms: 6 }),
    // El ombú: el tronco gordo, los gajos y la copa ancha.
    [[150, 118, 17, 13], [174, 128, 20, 13], [202, 126, 21, 14], [228, 117, 18, 13], [188, 112, 17, 11], [213, 108, 16, 10], [164, 108, 13, 9]].map(([x, u, rx, ry], i) => bush(x, u, rx, ry, 9431 + i, { leaves: 52, size: 4.4 })),
    { d: join(5, gajo(196, 46, 194, 82, 10), gajo(194, 78, 164, 112, 5), gajo(194, 80, 192, 116, 5.4), gajo(195, 78, 222, 112, 5), gajo(186, 45, 168, 38, 5), gajo(206, 47, 226, 41, 5), blob(196, 48, 20, 9)), color: wood('#a8805a', 9441), tall: 6, bevel: 5, skin: 1.2, cast: 6 },
    // El pasto.
    { d: within((x, y) => loma(x) - (H - y), [0, Y(76), W, Y(-3)]), color: (x, y) => mixColor(painted('#7fb24c', 9443, { damp: 0 })(x, y), hex('#a8cc62'), 0.5 * clamp(fbm(x, y, 12, 2, 9445) + 0.4)), tall: 3, bevel: 3, skin: 1.4, cast: 3 },
  ], { lamps: [{ x: 30, up: 78, r: 38, k: 1 }] });
}

/** El rascacielos escalonado: gris, de líneas rectas y con jardines en las terrazas. */
function rascacielos() {
  const W = 236;
  const m = W / 2;
  const cuerpo = (x0, x1, u1, tall, seed) => ({ d: rect(x0, -2, x1, u1, 1), color: painted('#cdc8c0', seed, { damp: 0.15 }), tall, bevel: 2, skin: 0.5, cast: 5, soft: true });
  const fila = (x, us, seed) => us.map((u, i) => windowAt(x, u, 14, 15, { trim: '#e6e2da', frame: '#5a6470', seed: seed + i, sill: false }));
  return casa(W, '#c4beb6', FULL, [
    f.sign(m - 27, m + 27, 60, 70, 'LA PROA', { bg: '#3a4652', fg: '#f4f0e6', cap: 6.4, seed: 9501, out: 10, lit: '#fff0c8' }),
    { d: rect(m - 30, 54, m + 30, 59, 1), color: painted('#e6e2da', 9503, { damp: 0 }), tall: 11, bevel: 1.6, skin: 0.4, cast: 8 },
    door(m, 34, 48, '#3a4652', { leaves: 2, transom: 9, trim: '#e6e2da', seed: 9505 }),
    pot(m - 27, 9507, { kind: 'lengua', size: 1, color: '#5a6470' }), pot(m + 27, 9509, { kind: 'lengua', size: 1, color: '#5a6470' }),
    // Las rayas que suben, y las ventanas.
    { d: join(0, ...[-20, -7, 7, 20].map((d) => rect(m + d - 1.6, 72, m + d + 1.6, 138, 0.6))), color: painted('#e6e2da', 9511, { damp: 0 }), tall: 9.4, bevel: 1, skin: 0.3, cast: 3 },
    fila(m - 13.6, [78, 100, 122], 9513).flat().map((p) => ({ ...p, tall: (p.tall ?? 0) + 6 })), fila(m, [78, 100, 122], 9517).flat().map((p) => ({ ...p, tall: (p.tall ?? 0) + 6 })), fila(m + 13.6, [78, 100, 122], 9521).flat().map((p) => ({ ...p, tall: (p.tall ?? 0) + 6 })),
    cuerpo(m - 34, m + 34, 142, 7, 9525),
    [[58, 1], [W - 58, -1]].map(([x], i) => [bush(x, 116, 22, 6, 9527 + i, { leaves: 40, size: 3.4, flowers: ['#e8527a'], blooms: 5 }), fila(x, [22, 50, 78], 9531 + i * 4), cuerpo(x - 26, x + 26, 111, 4, 9541 + i)]),
    [[17, 0], [W - 17, 1]].map(([x, i]) => [bush(x, 82, 17, 5.6, 9545 + i, { leaves: 34, size: 3.4 }), fila(x, [22, 50], 9549 + i * 3), cuerpo(x - 20, x + 20, 78, 2, 9555 + i)]),
    plinth(0, W, 13, '#8f8a86', { seed: 9561 }),
  ]);
}

/** Balconcito con baranda de fierro. */
const baranda = (x0, x1, u, seed) => [
  { d: join(0, rod(x0, u + 14, x1, u + 14, 0.9), ...Array.from({ length: 10 }, (_, k) => rod(lerp(x0, x1, k / 9), u, lerp(x0, x1, k / 9), u + 14, 0.5))), color: hex('#3a2a33'), tall: 6, bevel: 0.7, skin: 0.1, cast: 3 },
  { d: rect(x0 - 2, u - 1, x1 + 2, u + 3, 0.8), color: painted('#fff3dc', seed, { damp: 0 }), tall: 7, bevel: 1.4, skin: 0.4, cast: 5 },
];
/** El hotel de los que llegan en tren: amarillo, con balcones y el cartel vertical. */
function hotelViajero() {
  const W = 232;
  return casa(W, '#f0c264', FULL, [
    // El cartel que sale para afuera, letra por letra.
    [...'HOTEL'].map((l, i) => f.sign(203, 219, 108 - i * 13, 120 - i * 13, l, { bg: '#c23a4a', fg: '#fff6e0', cap: 8, seed: 9601 + i, out: 6, lit: '#ffe0a0' })),
    { d: rect(201, 53, 221, 123, 2), color: hex('#8f2a38'), tall: 5, bevel: 1.6, skin: 0.3, cast: 5 },
    f.sign(24, 122, 60, 72, 'EL ÚLTIMO TREN', { bg: '#c23a4a', fg: '#fff6e0', edge: '#fff6e0', cap: 7, seed: 9611, out: 3, lit: '#ffe9b0' }),
    door(73, 36, 50, '#7a2a33', { leaves: 2, transom: 8, rise: 6, trim: '#fff3dc', seed: 9613 }),
    [22, 124, 172].map((x, i) => [windowAt(x, 22, 26, 32, { trim: '#fff3dc', frame: '#7a2a33', lace: true, seed: 9615 + i }), flowerBox(x, 20, 27, 9619 + i)]),
    [34, 92, 150].map((x, i) => [baranda(x - 18, x + 18, 80, 9623 + i), windowAt(x, 83, 21, 34, { trim: '#fff3dc', frame: '#7a2a33', arch: 5, seed: 9627 + i, sill: false })]),
    valija(102, 0, 14, 11, '#3f7a9a', 6),
    f.cornice(0, W, 124, '#fff3dc', { seed: 9631 }),
    molding(0, W, [[74, 77, 2.4]], '#fff3dc', { seed: 9633, cast: 3 }),
    plinth(0, W, 13, '#b89468', { seed: 9635 }),
    wall(0, W, FULL, '#f0c264', { seed: 9637 }),
  ]);
}

/** La galería: el arco altísimo con techo de vidrio y los localcitos de adentro. */
function galeriaVidrio() {
  const W = 240;
  const m = W / 2;
  const hueco = arch(m - 48, 0, m + 48, 104, 44);
  const puestito = (x, color, u) => [
    { d: rect(x - 11, u + 17, x + 11, u + 22, 1), color: rgb(color), tall: 3, bevel: 1, skin: 0.3, cast: 2, lit: true },
    { d: rect(x - 9, u + 2, x + 9, u + 17, 0.8), color: hex('#ffe6a8'), tall: 1.4, bevel: 0.6, skin: 0.1, lit: hex('#ffe0a0') },
  ];
  return casa(W, '#d6aeb4', FULL, [
    f.sign(m - 46, m + 46, 113, 125, 'GALERÍA DEL SOL', { bg: '#5a3a5e', fg: '#ffe6b0', edge: ORO, cap: 7, seed: 9701, out: 4, lit: '#ffe6b0' }),
    // Los que se ven por el arco: el techo de vidrio en gajos, los faroles y los puestos.
    { d: both(join(0, ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (i / 10); return rod(m + 13 * Math.cos(a), 52 + 13 * Math.sin(a), m + 62 * Math.cos(a), 56 + 62 * Math.sin(a), 0.9); }), ...[22, 34, 46].map((r) => ring(blob(m, 54, r), blob(m, 54, r - 1.6)))), both(hueco, rect(0, 54, W, 140, 0))), color: hex('#5a3a5e'), tall: 3, bevel: 0.6, skin: 0.1, lit: hex('#6a4a5e') },
    c.hangingLamp(m - 22, 44, 78, '#e8703a'), c.hangingLamp(m + 22, 44, 78, '#e8703a'),
    puestito(m - 34, '#3f8a7a', 10), puestito(m + 34, '#e8566a', 10), puestito(m - 11, '#f2b62e', 22), puestito(m + 12, '#3f8fc0', 22),
    { d: both(blob(m, 0, 40, 22), rect(0, -3, W, 40, 0)), color: (x, y) => ((Math.floor((x - m) / 8 + 40) + Math.floor((H - y) / 5)) % 2 ? hex('#f4e6cc') : hex('#8f5a68')), tall: 0.8, bevel: 0.6, skin: 0.2, lit: true },
    { d: hueco, color: (x, y) => mixColor(hex('#f4d8a4'), hex('#cfeaf2'), smooth(46, 66, H - y)), h: () => -2, skin: 0.1, flat: true, lit: hex('#ffe2a4') },
    { d: arch(m - 55, 0, m + 55, 112, 50), color: painted('#f7ecd8', 9711, { damp: 0.1 }), tall: 3, bevel: 2, skin: 0.5, cast: 4 },
    [30, W - 30].map((x, i) => [windowAt(x, 80, 26, 32, { trim: '#f7ecd8', frame: '#5a3a5e', arch: 7, seed: 9713 + i }), windowAt(x, 20, 30, 36, { trim: '#f7ecd8', frame: '#5a3a5e', seed: 9715 + i })]),
    f.cornice(0, W, 126, '#f7ecd8', { seed: 9721 }),
    plinth(0, W, 14, '#a88a8c', { seed: 9723 }),
    wall(0, W, FULL, '#d6aeb4', { seed: 9725 }),
  ]);
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [VERDE, '#ffffff'], front: VERDE };

/** Trencitos: la maqueta con su túnel, y los vagones en los estantes. */
const trencitos = () => local({
  ...BASE, w: 208, wall: '#5fa8b0', seed: 9800, name: 'TRENCITOS', board: { bg: '#d8432f', fg: '#fff3c4', edge: ORO, cap: 10.4 }, stripes: ['#d8432f', '#fff3dc'], front: '#7a2a24', back: '#cfe8ee', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.train(x0 + 8, u0 + 39, 1.24), c.train(x0 + 72, u0 + 39, 1.24), c.board(x0, x1, u0 + 39, '#a8693a'),
    // La maqueta: la locomotora sale del túnel.
    locomotora(x0 + 64, u0 + 12, 0.42, '#2f7a5a', 9801, { humo: false }), vagon(x0 + 34, u0 + 12, 68, 0.42, '#c9483a', '#ffe0a0', 9803),
    { d: join(0, rect(x0, u0 + 10, x1, u0 + 12, 0.4)), color: hex('#b9c2cc'), tall: 3, bevel: 0.5, skin: 0, shine: 0.6 },
    { d: both(blob(x0 + 24, u0 + 10, 11, 21), rect(x0, u0 + 10, x1, u0 + 40, 0)), color: hex('#3a3040'), tall: 1.6, bevel: 0.8, skin: 0.2 },
    { d: both(blob(x0 + 22, u0 + 8, 32, 32), rect(x0, u0 + 8, x1, u0 + 44, 0)), color: painted('#7fb24c', 9805, { damp: 0 }), tall: 1.2, bevel: 3, skin: 1.2 },
    [x1 - 12, x1 - 24].map((x, i) => bush(x, u0 + 20 - i * 3, 7, 8, 9807 + i, { leaves: 16, size: 3 })),
    { d: rect(x0, u0, x1, u0 + 10, 0.6), color: painted('#8fc05a', 9811, { damp: 0 }), tall: 2, bevel: 1.4, skin: 1 },
  ),
});

/** Revistas y diarios: las tapas de colores, colgadas con broches. */
const tapa = (color, tinta, forma) => (x, u) => ({ w: 19, parts: [
  { d: forma === 0 ? blob(x + 8, u + 8, 4.4) : forma === 1 ? f.star(x + 8, u + 8, 5) : pts([x + 3, u + 4], [x + 13, u + 4], [x + 8, u + 13]), color: hex(tinta), tall: 3.6, bevel: 1, skin: 0.2 },
  { d: rect(x + 2, u + 15, x + 14, u + 17.6, 0.4), color: hex('#ffffff'), tall: 3.2, bevel: 0.5, skin: 0 },
  { d: rect(x, u, x + 16, u + 20, 0.8), color: hex(color), tall: 2.4, bevel: 0.8, skin: 0.2, shine: 0.3, cast: 1.6 }] });
const revistas = () => local({
  ...BASE, w: 188, wall: '#f2a65a', seed: 9820, name: 'DIARIOS Y REVISTAS', board: { bg: '#24476e', fg: '#ffffff', edge: '#ffd84f', cap: 7.4 }, stripes: ['#24476e', '#ffd84f'], front: '#24476e', back: '#fff0d4', panes: 2, side: 'left',
  goods: (x0, x1, u0) => adentro(
    [46, 23.6, 1.2].map((d, i) => [c.row(x0 + 3, x1 - 2, u0 + d, [tapa(['#e8566a', '#5fb0c8', '#8a6fd0'][i], '#ffd84f', i), tapa(['#ffd84f', '#8fc75a', '#ff9a5a'][i], '#24476e', (i + 1) % 3), tapa(['#4fae8a', '#e8703a', '#3f8fc0'][i], '#ffffff', (i + 2) % 3)], 9821 + i, 3), c.board(x0, x1, u0 + d, '#ffffff')]),
  ),
});

/** Alfajores: gigantes, con el dulce que asoma. */
const alfajor = (tapaColor, baño) => (x, u) => ({ w: 27, parts: [
  ...(baño ? [{ d: join(0, ...[0, 1, 2, 3].map((i) => rod(x + 5 + i * 4.4, u + 12, x + 7.4 + i * 4.4, u + 14.6, 0.6))), color: hex(baño), tall: 6, bevel: 0.5, skin: 0 }] : []),
  { d: rect(x + 1, u + 5.6, x + 23, u + 9.4, 1.8), color: hex('#c47a34'), tall: 5, bevel: 1.6, skin: 0.2, shine: 0.6 },
  { d: join(0, rect(x, u, x + 24, u + 6.4, 3), rect(x, u + 8.6, x + 24, u + 15, 3)), color: hex(tapaColor), tall: 4.4, bevel: 2.6, skin: 0.7, shine: 0.2, cast: 2 }] });
const alfajores = () => local({
  ...BASE, w: 194, wall: '#d9869a', seed: 9840, name: 'ALFAJORES', board: { bg: '#fff3dc', fg: '#9a4a2a', edge: '#9a4a2a', cap: 10 }, stripes: ['#9a4a2a', '#fff3dc'], front: '#7a3a24', back: '#ffe8cc', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 3, u0 + 42, [alfajor('#f7e6c4'), alfajor('#ffffff', '#e8a0b4')], 9841, 5), c.board(x0, x1, u0 + 42, '#ffffff'),
    c.row(x0 + 4, x1 - 3, u0 + 21.6, [alfajor('#ffd3dc', '#ffffff'), alfajor('#f0c890')], 9843, 5), c.board(x0, x1, u0 + 21.6, '#ffffff'),
    c.row(x0 + 4, x1 - 3, u0 + 1.2, [alfajor('#ffffff', '#f2b62e'), alfajor('#f7e6c4')], 9845, 5),
  ),
});

/** El relojero: relojes por todos lados, y ninguno marca la misma hora. */
const relojeria = () => local({
  ...BASE, w: 186, wall: '#8a9ac8', seed: 9860, name: 'EL RELOJERO', board: { bg: '#3a2f5a', fg: '#ffe0a0', edge: ORO, cap: 9.4, lit: '#ffe0a0' }, stripes: ['#3a2f5a', '#e6e0f4'], front: '#3a2f5a', back: '#f0dcc0', panes: 1, side: 'left',
  above: f.cornice(0, 186, 122, '#fff3dc', { seed: 9861 }),
  goods: (x0, x1, u0) => {
    const at = (k) => lerp(x0, x1, k);
    return adentro(
      [[0.13, 50, 9, ORO], [0.38, 54, 7, '#d8432f'], [0.62, 50, 9, '#3f8a7a'], [0.87, 53, 7.6, '#c98d4e'], [0.25, 34, 6.4, '#5fa8d0'], [0.75, 34, 6.4, '#e8566a']].map(([k, u, r, aro], i) => reloj(at(k), u0 + u, r, { hora: 0.17 * i + 0.1, minuto: 0.29 * i, aro, tall: 3 })),
      c.wallClock(at(0.5), u0 + 24, 1.15),
      // Los despertadores, con sus campanitas.
      [0.12, 0.37, 0.63, 0.88].map((k, i) => { const x = at(k); return [reloj(x, u0 + 9.4, 6.4, { hora: 0.23 * i, minuto: 0.4 * i + 0.1, aro: ['#8fc75a', '#ffd84f', '#e8566a', '#5fa8d0'][i], tall: 4 }), { d: join(0, blob(x - 4.4, u0 + 17, 2.8), blob(x + 4.4, u0 + 17, 2.8), rod(x - 4, u0 + 4, x - 6, u0 + 1.2, 0.9), rod(x + 4, u0 + 4, x + 6, u0 + 1.2, 0.9)), color: hex(ORO), tall: 3, bevel: 1.4, skin: 0.1, shine: 0.7 }]; }),
      c.board(x0, x1, u0 + 1.2, '#7a4a2a'),
    );
  },
});

/** Paraguas: abiertos, colgados del techo como flores. */
const paraguas = () => local({
  ...BASE, w: 196, wall: '#7fc0a4', seed: 9880, name: 'PARAGUAS', board: { bg: '#ffffff', fg: '#2f5f96', edge: '#2f5f96', cap: 10.4 }, stripes: ['#2f5f96', '#ffffff'], front: '#2f5f96', back: '#f4f0e2', panes: 1,
  above: molding(0, 196, [[119.5, 124, 2.4]], '#ffffff', { seed: 9881, cast: 4 }),
  goods: (x0, x1, u0) => {
    const abierto = (x, u, r, a, b, seed, mango = true) => [
      { d: join(0, rod(x, u + r + 1, x, u + r + 3, 0.7)), color: hex('#5a3a2a'), tall: 5, bevel: 0.5, skin: 0 },
      { d: cut(both(blob(x, u, r), rect(x - r - 1, u, x + r + 1, u + r + 2, 0)), join(0, ...[-0.75, -0.25, 0.25, 0.75].map((k) => blob(x + k * r, u - 0.6, r * 0.25, r * 0.17)))), color: (px, y) => (Math.floor((Math.atan2(H - y - u + 2, px - x) / Math.PI) * 6) % 2 ? painted(a, seed, { damp: 0 })(px, y) : rgb(b)), tall: 4, bevel: 3, skin: 0.4, shine: 0.3, cast: 3 },
      ...(mango ? [{ d: join(0, rod(x, u - r * 0.9, x, u + 2, 0.7), rod(x, u - r * 0.9, x + 3, u - r * 1.02, 0.7), rod(x + 3, u - r * 1.02, x + 4, u - r * 0.8, 0.7)), color: hex('#8a5632'), tall: 2.4, bevel: 0.6, skin: 0 }] : []),
    ];
    const cerrado = (x, u, color) => [{ d: pts([x - 3, u + 24], [x + 3, u + 24], [x, u + 1]), color: hex(color), tall: 4, bevel: 1.4, skin: 0.4, cast: 2 }, { d: join(0, rod(x, u + 23, x, u + 32, 0.8), rod(x, u + 32, x + 3.4, u + 33, 0.8), rod(x + 3.4, u + 33, x + 4, u + 30, 0.8)), color: hex('#8a5632'), tall: 3.6, bevel: 0.7, skin: 0.1 }];
    const w = x1 - x0;
    return adentro(
      abierto(x0 + w * 0.2, u0 + 43, 15, '#e8566a', '#ffffff', 9883, false), abierto(x0 + w * 0.54, u0 + 44, 14, '#ffd23f', '#e8703a', 9885, false), abierto(x0 + w * 0.84, u0 + 42, 14, '#5fb0e0', '#2f5f96', 9887, false),
      [0.44, 0.56, 0.68, 0.8, 0.92].map((k, i) => cerrado(x0 + w * k, u0 + 3, ['#d8432f', '#3f8a7a', '#8a6fd0', '#f2b62e', '#2f5f96'][i])),
      { d: join(0, rect(x0 + w * 0.38, u0, x0 + w * 0.98, u0 + 10, 1.4)), color: painted('#c98d4e', 9889, { damp: 0 }), tall: 5, bevel: 1.6, skin: 0.4, cast: 2 },
      abierto(x0 + w * 0.18, u0 + 14, 15, '#8fc75a', '#ffffff', 9891),
    );
  },
});

/** Sánguches de milanesa para el viaje. */
const sanguche = (verde, rojo) => (x, u) => ({ w: 34, parts: [
  { d: join(0, ...[0, 1, 2].map((i) => blob(x + 8 + i * 6.6, u + 13.4 + (i % 2), 0.8, 0.5))), color: hex('#fff0c8'), tall: 6, bevel: 0.4, skin: 0 },
  { d: join(0, ...Array.from({ length: 7 }, (_, i) => blob(x + 3 + i * 4.2, u + 7.4, 2.8, 1.7))), color: hex(verde), tall: 5.4, bevel: 1.2, skin: 0.4 },
  { d: join(0, ...[0, 1, 2].map((i) => rect(x + 4 + i * 8.4, u + 7.4, x + 11 + i * 8.4, u + 9.6, 0.8))), color: hex(rojo), tall: 5, bevel: 0.8, skin: 0.1, shine: 0.5 },
  { d: rect(x + 0.6, u + 4, x + 30, u + 7, 1.4), color: painted('#c9822e', 9903, { damp: 0.2 }), tall: 5, bevel: 1.2, skin: 1.2 },
  { d: join(0, rect(x + 1, u, x + 29, u + 5, 2.2), cut(blob(x + 15, u + 8.6, 14.6, 7.4), rect(x - 2, u, x + 32, u + 8.6, 0))), color: hex('#e8b060'), tall: 4.6, bevel: 2.4, skin: 0.6, shine: 0.2, cast: 2 }] });
const sanguches = () => local({
  ...BASE, w: 204, wall: '#e86a4a', seed: 9900, name: 'SÁNGUCHES DE MILANESA', board: { bg: '#ffd84f', fg: '#8a2a1f', edge: '#8a2a1f', cap: 6.8 }, stripes: ['#ffd84f', '#8a2a1f'], front: '#8a2a1f', back: '#fff0c8', panes: 1, side: 'left',
  outside: c.chalkboard(185, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'CON TODO'], { w: 29, h: 30 }),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 2, u0 + 43, [sanguche('#8fc75a', '#e8483a')], 9905, 4), c.board(x0, x1, u0 + 43, '#a8693a'),
    c.row(x0 + 3, x1 - 2, u0 + 22, [sanguche('#6fae4a', '#ff6a4a')], 9907, 4), c.board(x0, x1, u0 + 22, '#a8693a'),
    c.row(x0 + 3, x1 - 2, u0 + 1.2, [c.bottle('#d8432f'), c.bottle('#f2a22e'), c.bottle('#5fae4a'), c.can('#3f8fc0'), c.can('#e8566a')], 9909, 3),
  ),
});

/** Mochilas y bolsos para salir de viaje. */
const mochilon = (color, tapaC) => (x, u) => ({ w: 25, parts: [
  { d: join(0, rect(x + 5, u + 3, x + 16, u + 10, 1.6)), color: hex(tapaC), tall: 6, bevel: 1.4, skin: 0.4 },
  { d: join(0, rect(x + 6, u + 11, x + 7.6, u + 17, 0.3), rect(x + 13.4, u + 11, x + 15, u + 17, 0.3)), color: hex('#f4ecd8'), tall: 6.4, bevel: 0.4, skin: 0 },
  { d: rect(x + 0.6, u + 15, x + 20.4, u + 23, 3.4), color: hex(tapaC), tall: 5.4, bevel: 2, skin: 0.4, cast: 1.6 },
  { d: rect(x + 1.6, u + 23, x + 19.4, u + 28, 2.4), color: hex('#8fb0c8'), tall: 4.6, bevel: 2, skin: 0.6 },
  { d: rect(x + 1, u, x + 20, u + 22, 3.4), color: hex(color), tall: 4.4, bevel: 2.6, skin: 0.5, cast: 2.4 }] });
const mochilas = () => local({
  ...BASE, w: 192, wall: '#a8c25a', seed: 9920, name: 'DE VIAJE', board: { bg: '#2f5f4a', fg: '#ffffff', edge: '#ffd84f', cap: 10.4 }, stripes: ['#f2a23a', '#ffffff'], front: '#2f5f4a', back: '#f0ead2', panes: 2,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 2, u0 + 32, [mochilon('#e8703a', '#ffd84f'), mochilon('#3f8fc0', '#24476e'), mochilon('#e8566a', '#8a2a4a'), mochilon('#8a6fd0', '#ffd84f')], 9926, 4), c.board(x0, x1, u0 + 32, '#ffffff'),
    valija(x0 + 5, u0 + 1, 30, 21, '#d8432f'), valija(x0 + 41, u0 + 1, 24, 27, '#3f8a7a'), valija(x1 - 38, u0 + 1, 32, 19, '#f2b62e'),
  ),
});

// ================================================================== murales

const firme = (p) => ({ ...p, soft: false });
/** La locomotora que sale volando entre las estrellas. */
function paredonTren() {
  const W = 246;
  const top = 94;
  const x = 118;
  const P = (a, b) => [x + a * 0.92 + b * 0.16, 26 + b * 0.92 + a * 0.12];
  const cuerpo = (list, color, seed) => firme(pintado(pts(...list.map(([a, b]) => P(a, b))), color, seed));
  const rued = (a, b, r, seed) => [pintado(blob(...P(a, b), r * 0.4), '#ffd84f', seed), firme(pintado(blob(...P(a, b), r), '#24304a', seed + 1))];
  return casa(W, '#3a4a8a', top, [
    rued(20, 2, 8, 10001), rued(44, 2, 8, 10003), rued(68, 0, 6, 10005), rued(-26, 0, 6, 10007), rued(-52, 0, 6, 10009),
    cuerpo([[6, 24], [18, 24], [18, 36], [6, 36]], '#ffe9a8', 10011), pintado(blob(...P(80, 24), 4.4), '#fff3b8', 10013),
    cuerpo([[0, 38], [25, 38], [25, 43], [0, 43]], '#ffd84f', 10015), cuerpo([[2, 6], [24, 6], [24, 40], [2, 40]], '#d8432f', 10017),
    cuerpo([[56, 26], [65, 26], [68, 46], [53, 46]], '#24304a', 10019), cuerpo([[34, 28], [44, 28], [42, 36], [36, 36]], '#ffd84f', 10021),
    cuerpo([[24, 10], [76, 10], [79, 20], [76, 30], [24, 30]], '#e8566a', 10023), cuerpo([[0, 4], [80, 4], [90, -4], [80, 10], [0, 10]], '#ffd84f', 10025),
    [-20, -34, -48, -62].map((a, i) => cuerpo([[a, 18], [a + 9, 18], [a + 9, 28], [a, 28]], '#ffe9a8', 10027 + i)),
    cuerpo([[-66, 6], [-6, 6], [-6, 34], [-66, 34]], '#3f9ab0', 10033), cuerpo([[-8, 8], [2, 8], [2, 12], [-8, 12]], '#24304a', 10035),
    // El humo se vuelve nubes y las vías, un arcoíris.
    pintado(join(2, blob(178, 84, 7), blob(164, 88, 9), blob(146, 87, 8), blob(128, 90, 7)), '#f4f0ff', 10037),
    ['#e8566a', '#ffd84f', '#6fd0a0', '#6fb8f0'].map((col, i) => pintado(join(0, ...Array.from({ length: 14 }, (_, k) => { const g = (q) => [q * W / 14 - 2, 26 - i * 3.4 + 0.13 * (q * W / 14 - x) - 8 * Math.sin((q / 14) * Math.PI)]; return rod(...g(k), ...g(k + 1), 1.8); })), col, 10041 + i)),
    [[16, 78], [40, 86], [66, 80], [92, 90], [212, 78], [232, 88], [30, 58], [14, 40], [222, 60], [98, 74], [204, 90]].map(([a, u], i) => pintado(f.star(a, u, 2.2), '#fff2b8', 10051 + i)),
    tabla(-1, top - 1, W + 1, top + 4, '#24305a', 10065, { cast: 4 }), plinth(0, W, 8, '#8d8a84', { seed: 10067 }),
    { ...wall(0, W, top, '#4a5aa0', { seed: 10069, rough: 0.8 }), color: (px, y) => mixColor(hex('#8a6fc0'), hex('#34408a'), smooth(10, 70, H - y)) },
  ]);
}
/** Las valijas que se abren, y de cada una sale un paisaje. */
function paredonValijas() {
  const W = 236;
  const top = 94;
  const abierta = (x, w, color, seed, paisaje) => [
    paisaje(x),
    pintado(join(0, rect(x - w * 0.12, 32, x + w * 0.12, 35, 1)), '#fff3dc', seed),
    firme(pintado(rect(x - w / 2, 12, x + w / 2, 38, 4), color, seed + 1)),
    pintado(join(0, rect(x - w / 2 + 3, 38, x + w / 2 - 3, 41, 1)), '#fff3dc', seed + 2),
  ];
  return casa(W, '#f2d08a', top, [
    abierta(44, 60, '#d8432f', 10101, (x) => [pintado(pts([x - 12, 66], [x - 3, 66], [x - 7.4, 74]), '#ffffff', 10104), pintado(pts([x + 6, 62], [x + 14, 62], [x + 10, 69]), '#ffffff', 10105), firme(pintado(join(0, pts([x - 27, 40], [x + 13, 40], [x - 7.4, 74]), pts([x - 4, 40], [x + 27, 40], [x + 10, 69])), '#6f8fc0', 10106))]),
    abierta(118, 64, '#3f8a7a', 10111, (x) => [
      firme(pintado(join(0, ...[-2.4, -1.4, -0.5, 0.5, 1.4, 2.4].map((k) => rod(x, 72, x + 17 * Math.sin(k), 74 + 12 * Math.cos(k), 2.4))), '#4fa05a', 10114)), pintado(rod(x - 4, 40, x, 72, 2.4), '#a8693a', 10115),
      pintado(blob(x + 20, 60, 7), '#ff9a4a', 10116), pintado(rect(x - 28, 40, x + 28, 46, 2), '#5fb8d8', 10117)]),
    abierta(192, 58, '#e8a02e', 10121, (x) => [[[-16, 58, 6], [0, 66, 7.4], [15, 57, 6.4]].map(([d, u, r], i) => [pintado(blob(x + d, u, r * 0.4), '#5a3a2a', 10124 + i), firme(pintado(join(0.6, ...Array.from({ length: 8 }, (_, k) => blob(x + d + r * 0.8 * Math.cos(k * 0.785), u + r * 0.8 * Math.sin(k * 0.785), r * 0.42))), '#ffd23f', 10127 + i)), pintado(rod(x + d, 40, x + d, u, 1), '#4f8a4a', 10130 + i)])]),
    tabla(-1, top - 1, W + 1, top + 4, '#a8693a', 10141, { cast: 4 }), plinth(0, W, 8, '#8d8a84', { seed: 10143 }),
    wall(0, W, top, '#f6dca0', { seed: 10145, rough: 0.8 }),
  ]);
}
/** El paredón de durmientes viejos. Con lugar para una cartelera. */
function paredonDurmientes() {
  const W = 190;
  const n = 7;
  return casa(W, '#9a6a48', 98, [
    { d: join(0, ...[14, W - 14].flatMap((x) => Array.from({ length: n }, (_, i) => blob(x, 7 + i * 14, 1.6)))), color: hex('#5a5f6c'), tall: 3.4, bevel: 1, skin: 0.1, shine: 0.6 },
    Array.from({ length: n }, (_, i) => ({ ...tabla(-1, i * 14 - 0.4, W + 1, i * 14 + 13, ['#a8764e', '#946040', '#b4845a'][i % 3], 10201 + i, { tall: 2, cast: 2 }), soft: true })),
    wall(0, W, 98, '#5a3a2a', { seed: 10211 }),
  ], { panel: 94 });
}

// ================================================================== esquinas

const mesas = (x0, x1, u0, color) => [0.16, 0.5, 0.84].flatMap((k) => {
  const x = lerp(x0, x1, k);
  return [c.hangingLamp(x, u0 + 44, u0 + 66, color), { d: join(0, rect(x - 11, u0 + 15.4, x + 11, u0 + 17.8, 0.9), rect(x - 1.2, u0, x + 1.2, u0 + 16, 0.4), rect(x - 6, u0, x + 6, u0 + 1.6, 0.5)), color: hex('#c98d4e'), tall: 3, bevel: 0.9, skin: 0.3 }, { d: join(0, rect(x - 3, u0 + 17.6, x + 2, u0 + 22, 1), ring(blob(x + 2.6, u0 + 20, 1.8), blob(x + 2.6, u0 + 20, 0.9))), color: hex('#ffffff'), tall: 4, bevel: 0.9, skin: 0.1, shine: 0.4 }];
});
/** El bar del andén: verde inglés, con el reloj que siempre atrasa. */
const esquinaAnden = () => esquina({
  side: 'left', wall: '#4f8a6e', trim: '#f7ecd2', front: '#24523f', name: 'ANDÉN BAR', board: { bg: '#24523f', fg: '#ffe6a8', edge: ORO, cap: 9.4, lit: '#ffe6a8' }, stripes: ['#24523f', '#f7ecd2'], back: '#f0cf98', lit: '#ffcf84', seed: 10300,
  above: f.cornice(0, 196, 121, '#f7ecd2', { seed: 10301 }),
  goods: (x0, x1, u0) => adentro(mesas(x0, x1, u0, '#24523f'), reloj(lerp(x0, x1, 0.33), u0 + 40, 7.4, { hora: 0.4, minuto: 0.8, tall: 3 }), c.painting(lerp(x0, x1, 0.6), u0 + 33, lerp(x0, x1, 0.76), u0 + 47, c.landscape('#f2b87a', '#5f8a5a'))),
});
/** La boletería que ahora es café, con los boletos gigantes en la vidriera. */
const esquinaBoleteria = () => esquina({
  side: 'right', wall: '#c9584a', trim: '#fff0d4', front: '#7a2a33', name: 'BOLETERÍA CAFÉ', board: { bg: '#fff0d4', fg: '#7a2a33', edge: '#7a2a33', cap: 8, lit: '#ffffff' }, stripes: ['#7a2a33', '#fff0d4'], back: '#f7dca8', lit: '#ffd08a', seed: 10320,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fff0d4', { seed: 10321, cast: 4 }), lamparas(12, 184, 117, 16, 1.7)].flat(9),
  goods: (x0, x1, u0) => {
    const boleto = (x, u, color) => [
      { d: join(0, rect(x - 9, u + 1.6, x + 6, u + 3.4, 0.3), rect(x - 9, u - 1.4, x + 2, u + 0.2, 0.3), rect(x - 9, u - 4.4, x + 6, u - 2.8, 0.3)), color: hex('#7a2a33'), tall: 5, bevel: 0.4, skin: 0 },
      { d: cut(rect(x - 14, u - 8, x + 14, u + 8, 1.4), join(0, blob(x - 14, u, 2.6), blob(x + 14, u, 2.6))), color: hex(color), tall: 4, bevel: 1, skin: 0.3, cast: 2 }];
    return adentro(boleto(lerp(x0, x1, 0.33), u0 + 38, '#ffd23f'), boleto(lerp(x0, x1, 0.67), u0 + 38, '#8fd0c0'), mesas(x0, x1, u0, '#7a2a33'));
  },
});

export const RETIRO = {
  'estacion-retiro': estacion,
  'anden-locomotora': anden,
  'cabina-senales': cabina,
  'terminal-micros': terminal,
  'barranca-ombu': barranca,
  rascacielos,
  'hotel-viajero': hotelViajero,
  'galeria-vidrio': galeriaVidrio,
  trencitos,
  revistas,
  alfajores,
  relojeria,
  paraguas,
  sanguches,
  mochilas,
  'paredon-tren': paredonTren,
  'paredon-valijas': paredonValijas,
  'paredon-durmientes': paredonDurmientes,
  'esquina-anden': esquinaAnden,
  'esquina-boleteria': esquinaBoleteria,
};
