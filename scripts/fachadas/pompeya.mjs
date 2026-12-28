// Las casas de Nueva Pompeya: el puente de las torres, el campanario, el corralón del carro, la fábrica
// de lápices, la casa que espera la creciente, el patio del aljibe, el conservatorio y la casa de los
// pájaros; los negocios, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { both, join, within } from '../plastilina/formas.mjs';
import { hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { escalera, vidrios } from './nicolas.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, CREMA, VERDE, ROJO, NEGRO] = ['#e0ad45', '#f7ecd2', '#2f7a62', '#d8432f', '#2b2730'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));
const firme = (p) => ({ ...p, soft: false });
const cielo = (W, seed) => wall(0, W, FULL, '#a8d8ec', { seed, damp: 0 });
/** El fondo de un ambiente: más claro arriba. */
const fondo = (d, a, b, u0 = 6, u1 = 66) => ({ d, color: (x, y) => mixColor(hex(a), hex(b), smooth(u0, u1, H - y)), h: () => -2, flat: true, skin: 0.2 });
const liso = (d, color, tall, seed, more = {}) => ({ d, color: painted(color, seed, { damp: 0 }), tall, bevel: 1.6, skin: 0.3, cast: 2, ...more });

// ================================================================== lo que se repite

/** Un pajarito de perfil. `plano`: pintado en una pared. */
const pajaro = (x, u, s, color, i, { dir = 1, plano = false, tall = 7 } = {}) => {
  const p = (a, b) => [x + dir * a * s, u + b * s];
  const partes = [
    { d: blob(...p(4.6, 5), 0.8 * s), color: hex(NEGRO), tall: tall + 4, bevel: 0.4, skin: 0 },
    { d: pts(p(6.6, 5.4), p(10, 4), p(6.6, 2.8)), color: hex('#ff9a2e'), tall: tall + 1, bevel: 0.6, skin: 0 },
    { d: blob(...p(-1.6, 0.6), 4 * s, 2.6 * s), color: rgb(lighter(color, 0.35)), tall: tall + 2, bevel: 1.2, skin: 0.2, cast: 1 },
    { d: join(0.8 * s, blob(...p(0, 0), 6 * s, 4.6 * s), blob(...p(4, 4), 3.6 * s), pts(p(-4, 2), p(-12, 3.4), p(-11, -0.6), p(-4, -2))), color: rgb(color), tall, bevel: 2 * Math.min(1, s), skin: 0.3, cast: 2 },
  ];
  return plano ? partes.map((q, k) => firme({ ...pintado(q.d, '#ffffff', 19300 + i * 4 + k), color: typeof q.color === 'function' ? q.color : () => q.color })) : partes;
};
/** Una casita para pájaros, con su agujero y su techito. */
const casita = (x, u, s, color, techo, i) => [
  { d: rod(x, u + 2.4 * s, x, u + 2.4 * s, 0.9 * s), color: hex('#c98d4e'), tall: 11, bevel: 0.5, skin: 0 }, { d: blob(x, u + 7 * s, 2.5 * s), color: hex('#3a2a2a'), tall: 9, bevel: 0.4, skin: 0 },
  { d: pts([x - 9 * s, u + 11 * s], [x + 9 * s, u + 11 * s], [x, u + 19 * s]), color: painted(techo, 19340 + i, { damp: 0 }), tall: 9, bevel: 1.6, skin: 0.3, cast: 3 },
  { d: rect(x - 6 * s, u, x + 6 * s, u + 13 * s, 1), color: painted(color, 19350 + i, { damp: 0 }), tall: 7, bevel: 1.6, skin: 0.4, cast: 3 },
];
/** El caballo del carro, blanco, de perfil. Mira para `dir`. */
const caballo = (x, u, s, i, dir = 1) => {
  const p = (a, b) => [x + dir * a * s, u + b * s];
  const r = (a, b, a1, b1, w) => rod(...p(a, b), ...p(a1, b1), w * s);
  return [
    { d: join(0, blob(...p(27.6, 41), 1 * s), blob(...p(34, 34), 0.8 * s)), color: hex(NEGRO), tall: 11, bevel: 0.5, skin: 0 },
    { d: join(0, r(24, 32, 33, 37, 0.9), r(20, 33, 14, 20, 1.1), r(14, 14, 14, 30, 1.2)), color: hex('#a8342a'), tall: 10, bevel: 0.7, skin: 0.1 },
    { d: join(1.2 * s, r(24, 44, 15, 32, 2.4), r(27, 45, 28, 41, 1.6), r(-16, 24, -21, 10, 2.2)), color: painted('#c8b8a8', 19361 + i, { damp: 0 }), tall: 9, bevel: 1.6, skin: 0.7 },
    { d: join(2 * s, blob(...p(-1, 22), 16 * s, 8.6 * s), r(11, 26, 23, 39, 5), r(25, 40, 33, 34.6, 3.6), pts(p(21, 44), p(25, 44), p(23.4, 49))), color: painted('#fbf6ea', 19363 + i, { damp: 0 }), tall: 7, bevel: 3 * Math.min(1, s), skin: 0.4, cast: 3 },
    { d: join(0, r(10, 16, 13, 8, 2.4), r(13, 8, 12, 1, 1.9), r(-12, 16, -14, 8, 2.6), r(-14, 8, -12, 1, 1.9)), color: painted('#efe6d4', 19365 + i, { damp: 0 }), tall: 6, bevel: 1.6, skin: 0.3 },
    { d: join(0, r(5, 16, 3, 8, 2.2), r(3, 8, 5, 1, 1.7), r(-7, 16, -7, 8, 2.2), r(-7, 8, -5, 1, 1.7)), color: painted('#d8ccb8', 19367 + i, { damp: 0 }), tall: 5, bevel: 1.4, skin: 0.3 },
  ];
};
/** Una rueda de carro, con los rayos pintados. */
const rueda = (x, u, r, color, i) => [
  { d: blob(x, u, r * 0.2), color: hex(ORO), tall: 11, bevel: 1.4, skin: 0, shine: 0.7 }, { d: join(0, ...Array.from({ length: 10 }, (_, k) => rod(x, u, x + r * 0.9 * Math.cos((k * TAU) / 10), u + r * 0.9 * Math.sin((k * TAU) / 10), r * 0.055))), color: hex('#ffe9a8'), tall: 9, bevel: 0.7, skin: 0.1 },
  { d: ring(blob(x, u, r), blob(x, u, r * 0.84)), color: painted(color, 19370 + i, { damp: 0 }), tall: 10, bevel: 1.2, skin: 0.2, shine: 0.4, cast: 3 },
];

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** El puente: dos torres blancas con tejas, el arco y, atrás, el río con un botecito. */
function puente() {
  const W = 300;
  const m = W / 2;
  const T = [46, W - 46];
  return casa(W, '#f4ead6', FULL, [
    f.sign(m - 50, m + 50, 72, 87, 'EL PUENTE', { bg: '#7a2f24', fg: '#ffe9b0', edge: ORO, cap: 9.6, seed: 19401, out: 6, lit: '#fff0c0' }),
    T.map((x, i) => [
      f.roofTiles(x - 38, x + 38, 118, 130, { seed: 19403 + i }), { d: pts([x - 26, 130], [x + 26, 130], [x + 10, 141], [x - 10, 141]), color: painted('#b5532f', 19405 + i, { damp: 0 }), tall: 4, bevel: 1.6, skin: 0.6 },
      [-15, 0, 15].map((d, k) => [{ d: arch(x + d - 5, 94, x + d + 5, 112, 5), color: hex('#5a4a5a'), lit: hex('#ffd890'), tall: 5.4, bevel: 0.4, skin: 0.1 }, { d: ring(arch(x + d - 7, 92, x + d + 7, 114.4, 7), arch(x + d - 5, 94, x + d + 5, 112, 5)), color: painted('#e8d4ac', 19407 + i * 3 + k, { damp: 0 }), tall: 6, bevel: 1, skin: 0.3 }]),
      windowAt(x, 58, 22, 24, { trim: '#e8d4ac', frame: '#6a3a24', bars: { step: 5 }, seed: 19413 + i }), door(x, 30, 44, '#7a4a2a', { leaves: 2, rise: 13, trim: '#e8d4ac', seed: 19415 + i }), wallLamp(x - 25, 40, 1), wallLamp(x + 25, 40, -1),
      molding(x - 35, x + 35, [[87, 90, 2.6], [52, 54, 2]], '#e8d4ac', { seed: 19417 + i, cast: 3 }), { d: rect(x - 34, -3, x + 34, 121, 1), color: painted('#fbf3e2', 19419 + i, { damp: 0.15 }), tall: 4, bevel: 1.8, skin: 0.6, cast: 5, soft: false },
    ]),
    // El arco y la baranda; por abajo se ve el agua.
    f.balustrade(82, W - 82, 88, '#fbf3e2', { seed: 19423, h: 12, posts: 3 }),
    { d: join(0, pts([m - 26, 19], [m + 26, 19], [m + 20, 11], [m - 20, 11]), rod(m - 4, 19, m - 4, 40, 0.8)), color: wood('#d8703a', 19425, { across: true }), tall: 5, bevel: 1.4, skin: 0.4, cast: 2 }, { d: pts([m - 2.4, 40], [m - 2.4, 22], [m + 14, 23]), color: hex('#fff6e0'), tall: 4, bevel: 1, skin: 0.3 },
    { d: both(within((x, y) => 14 + 1.2 * Math.sin(x / 5) - (H - y), [80, Y(18), W - 80, Y(-3)]), rect(80, -3, W - 80, 17, 0)), color: (x, y) => mixColor(hex('#3f8fb0'), hex('#a8e0e8'), smooth(0.7, 1, Math.sin(x * 0.28 + y * 1.1))), tall: 6, bevel: 1, skin: 0.4, shine: 0.7 },
    fondo(arch(88, -3, W - 88, 66, 46), '#bfe4ec', '#fff0cc', 10, 60),
    { d: ring(arch(81, -3, W - 81, 73, 52), arch(88, -3, W - 88, 66, 46)), color: painted('#e8d4ac', 19427, { damp: 0.1 }), tall: 4, bevel: 1.8, skin: 0.5, cast: 5 },
    wall(0, W, 90, '#f4e6c8', { seed: 19429, damp: 0.25 }), cielo(W, 19431),
  ], { lamps: [21, 71, W - 71, W - 21].map((x) => ({ x, up: 42, r: 24, k: 0.9 })) });
}

/** El campanario: ladrillo a la vista, el rosetón de colores y la campana que se hamaca. */
function campanario() {
  const W = 262;
  const m = 104;
  const roseton = (px, y) => { const [a, b] = [px - m, H - y - 84]; const r = Math.hypot(a, b); return r < 3 ? hex('#fff0b0') : hex([...VIVOS][Math.floor((Math.atan2(b, a) / TAU + 1) * 12 + (r > 9 ? 0.5 : 0)) % 8]); };
  return casa(W, '#c86a48', FULL, [
    { d: join(0, ...Array.from({ length: 12 }, (_, i) => rod(m, 84, m + 15 * Math.cos((i * TAU) / 12), 84 + 15 * Math.sin((i * TAU) / 12), 0.6)), ring(blob(m, 84, 9.6), blob(m, 84, 8.4))), color: hex(CREMA), tall: 7, bevel: 0.5, skin: 0 }, { d: blob(m, 84, 15), color: roseton, lit: roseton, tall: 5, bevel: 0.6, skin: 0, shine: 0.6 }, { d: ring(blob(m, 84, 19), blob(m, 84, 15)), color: painted(CREMA, 19441, { damp: 0 }), tall: 6, bevel: 1.6, skin: 0.4, cast: 4 },
    escalera(m - 32, m + 32, 2, 4, CREMA, 19443), door(m, 38, 54, '#5a3424', { leaves: 2, rise: 17, trim: CREMA, seed: 19445 }), [m - 32, m + 32].map((x, i) => wallLamp(x, 42, i ? -1 : 1)),
    [m - 56, m + 56].map((x, i) => windowAt(x, 26, 17, 44, { arch: 8, trim: CREMA, frame: '#5a3424', seed: 19449 + i })),
    { d: pts([m - 74, 104], [m + 74, 104], [m, 131]), color: painted('#c86a48', 19452, { damp: 0 }), tall: 5, bevel: 1, skin: 0.5 }, { d: pts([m - 82, 104], [m + 82, 104], [m + 82, 107], [m, 137], [m - 82, 107]), color: painted(CREMA, 19451, { damp: 0 }), tall: 3.4, bevel: 1.8, skin: 0.4, cast: 5 },
    // La torre, a la derecha, con la campana.
    { d: join(0.4, blob(222, 90, 1.8), pts([215, 94], [229, 94], [226, 106], [218, 106]), blob(222, 105, 4)), color: hex(ORO), tall: 8, bevel: 1.8, skin: 0, shine: 0.9, cast: 3 }, { d: rod(210, 110, 234, 110, 1.2), color: hex('#6a4028'), tall: 6, bevel: 0.9, skin: 0.2 },
    fondo(arch(207, 84, 237, 116, 15), '#8ac0d8', '#e8f4ec', 86, 112), { d: ring(arch(203, 80, 241, 120, 19), arch(207, 84, 237, 116, 15)), color: painted(CREMA, 19453, { damp: 0 }), tall: 6, bevel: 1.4, skin: 0.4, cast: 4 },
    molding(188, W - 2, [[126, 130, 3], [72, 75, 2.6]], CREMA, { seed: 19455, cast: 4 }), { ...brickWall(192, W - 6, 132, { seed: 19457, colors: ['#c8684a', '#d87a58', '#b45a3e'] }), tall: 3, bevel: 1.4, cast: 5 },
    plinth(0, W, 9, '#8a4a38', { seed: 19459 }), brickWall(0, W, 106, { seed: 19461, colors: ['#d07a58', '#dc8c68', '#bc684a'] }), cielo(W, 19463),
  ], { lamps: [{ x: m - 32, up: 44, r: 24, k: 0.9 }, { x: m + 32, up: 44, r: 24, k: 0.9 }] });
}

/** El corralón: el carro fileteado y el caballo blanco, esperando en el portón. */
function corralon() {
  const W = 296;
  const flor = (x, u, i) => ({ d: join(0, ...Array.from({ length: 5 }, (_, k) => blob(x + 2.2 * Math.cos((k * TAU) / 5), u + 2.2 * Math.sin((k * TAU) / 5), 1.5))), color: hex(['#ff6a8a', '#ffd84f', '#ffffff'][i % 3]), tall: 11, bevel: 0.8, skin: 0.1 });
  return casa(W, '#d8b088', 122, [
    f.sign(18, 178, 92, 108, 'CORRALÓN', { bg: '#24506a', fg: '#ffe9a8', edge: ORO, cap: 11, seed: 19471, out: 6, curls: true, lit: '#fff0c0' }),
    adentro(
      rueda(52, 16, 14, '#d8342f', 0), rueda(84, 14, 12, '#d8342f', 1),
      [40, 56, 72, 88].map((x, i) => flor(x, 39, i)), { d: join(0, rod(34, 45, 94, 45, 0.8), rod(34, 33, 94, 33, 0.8)), color: hex('#ffe14d'), tall: 11, bevel: 0.6, skin: 0 }, { d: pts([30, 30], [96, 30], [100, 50], [28, 50]), color: painted('#2f8a62', 19473, { damp: 0 }), tall: 8, bevel: 1.8, skin: 0.2, shine: 0.4, cast: 3 }, { d: join(0, rod(96, 32, 142, 25, 1.3)), color: hex('#d8342f'), tall: 11, bevel: 0.9, skin: 0 },
      caballo(130, 2, 1.02, 0), [36, 52, 68, 84].map((x, i) => liso(blob(x, 54, 8.6, 6), ['#e8c878', '#d8b464', '#f0d490', '#dcb868'][i], 6, 19475 + i, { skin: 1 })),
      fondo(rect(20, -3, 176, 82, 1), '#8a5a3a', '#f4d49a', 6, 74),
    ),
    { d: ring(rect(13, -4, 183, 89, 1.6), rect(20, -3, 176, 82, 1)), color: wood('#7a4426', 19479), tall: 6, bevel: 1.8, skin: 0.6, cast: 5 },
    // Las hojas abiertas del portón son una sola: a la derecha queda pared.
    { d: rect(188, -3, 212, 80, 0.8), color: (x, y) => (Math.abs(((x - 188) % 6) - 3) > 2.5 ? hex('#5a2f1a') : wood('#a8623a', 19481)(x, y)), tall: 5, bevel: 1.2, skin: 0.4, cast: 4 }, { d: join(0, rect(188, 18, 212, 21, 0.4), rect(188, 60, 212, 63, 0.4)), color: hex(NEGRO), tall: 8, bevel: 0.7, skin: 0.1 },
    wallLamp(222, 72, 1), rueda(272, 106, 11, '#3f8fc0', 2),
    molding(0, W, [[118, 124, 3.4]], CREMA, { seed: 19483, cast: 4 }), plinth(0, W, 9, '#a87850', { seed: 19485 }), wall(0, W, 121, '#e4c09a', { seed: 19487, damp: 0.3 }), cielo(W, 19489),
  ], { lamps: [{ x: 98, up: 46, r: 84, k: 0.8 }, { x: 222, up: 74, r: 24, k: 0.9 }] });
}

/** La fábrica de lápices: los lápices gigantes son las columnas. */
function lapices() {
  const W = 288;
  const lapiz = (x, r, top, color, i) => [
    { d: pts([x - r * 0.34, top + r * 1.5], [x + r * 0.34, top + r * 1.5], [x, top + r * 2.3]), color: hex(color), tall: 9, bevel: 0.8, skin: 0 }, { d: pts([x - r, top], [x + r, top], [x + r * 0.2, top + r * 2], [x - r * 0.2, top + r * 2]), color: wood('#f0c890', 19491 + i), tall: 6, bevel: 2, skin: 0.4, cast: 3 },
    { d: rect(x - r, 9, x + r, 14, 0.6), color: hex('#ff9ab0'), tall: 8, bevel: 1.4, skin: 0.2 }, { d: rect(x - r, 14, x + r, 20, 0.6), color: (_, y) => (Math.sin(y * 3) > 0 ? hex('#dfe5ee') : hex('#a8b2c0')), tall: 8, bevel: 1.2, skin: 0, shine: 0.8 },
    { d: rect(x - r, 14, x + r, top + 1, 0.6), color: (px) => { const k = (px - x) / r; return k < -0.36 ? rgb(lighter(color, 0.3)) : k > 0.36 ? mixColor(rgb(color), hex('#000000'), 0.18) : rgb(color); }, tall: 6, bevel: 1.8, skin: 0.1, shine: 0.6, cast: 4, soft: false },
  ];
  return casa(W, '#f4dc9a', FULL, [
    f.sign(44, 244, 84, 100, 'FÁBRICA DE LÁPICES', { bg: '#ffffff', fg: '#2f4a86', edge: '#e8372f', cap: 10, seed: 19499, out: 7, lit: '#ffffff' }),
    [[14, '#e8372f'], [94, '#3f8fc0'], [194, '#4fae6a'], [274, '#8a5fc0']].map(([x, col], i) => lapiz(x, 9, 112, col, i)),
    // Por las ventanas: las cintas con lápices recién pintados.
    [54, 234].map((x, i) => [
      adentro(
        Array.from({ length: 7 }, (_, k) => [{ d: rod(x - 21 + k * 7, 28, x - 21 + k * 7, 51, 2), color: hex(VIVOS[(k + i * 3) % 8]), tall: 6, bevel: 1.2, skin: 0, shine: 0.6 }, { d: pts([x - 23 + k * 7, 52], [x - 19 + k * 7, 52], [x - 21 + k * 7, 58]), color: hex('#f0c890'), tall: 6, bevel: 0.8, skin: 0 }]),
        { d: rect(x - 26, 22, x + 26, 28, 1.6), color: hex('#3a3f54'), tall: 8, bevel: 1.2, skin: 0.1, cast: 2 }, fondo(rect(x - 26, 14, x + 26, 70, 1), '#c89a5a', '#fff2cc', 18, 66),
      ),
      { d: ring(rect(x - 30, 10, x + 30, 74, 1.6), rect(x - 26, 14, x + 26, 70, 1)), color: painted('#ffffff', 19501 + i, { damp: 0 }), tall: 5, bevel: 1.5, skin: 0.4, cast: 4 },
    ]),
    door(144, 40, 62, '#2f4a86', { leaves: 2, transom: 10, trim: '#ffffff', seed: 19503 }), [115, 173].map((x, i) => wallLamp(x, 50, i ? -1 : 1)),
    vidrios(110, 178, 106, 122, 6, 2, '#8ad0e0', 19505),
    molding(0, W, [[104, 107, 2.6], [78, 80, 2]], '#ffffff', { seed: 19507, cast: 3 }), plinth(0, W, 9, '#c8a04a', { seed: 19509 }), wall(0, W, 126, '#fae4a8', { seed: 19511, damp: 0.15 }), cielo(W, 19513),
  ], { lamps: [{ x: 54, up: 42, r: 34, k: 0.7 }, { x: 234, up: 42, r: 34, k: 0.7 }] });
}

/** La casa que espera la creciente: alta, sobre pilotes, con el bote atado y las marcas del agua. */
function pilotes() {
  const W = 276;
  const m = 122;
  return casa(W, '#7ab8c0', FULL, [
    // La escalera, al costado, y la baranda.
    Array.from({ length: 9 }, (_, i) => ({ d: rect(214 - i * 5.4, i * 4.8 - 2, 226 - i * 5.4, i * 4.8 + 1.4, 0.4), color: wood('#c98d4e', 19521 + i, { across: true }), tall: 8, bevel: 0.9, skin: 0.3, cast: 2 })), { d: join(0, rod(226, 14, 182, 54, 1), rod(224, 0, 224, 14, 1), rod(203, 18, 203, 35, 0.9)), color: hex('#fff6e0'), tall: 10, bevel: 0.8, skin: 0.1 },
    { d: join(0, rod(16, 56, 206, 56, 1.1), ...Array.from({ length: 16 }, (_, i) => rod(18 + i * 11, 43, 18 + i * 11, 56, 0.7))), color: hex('#fff6e0'), tall: 10, bevel: 0.8, skin: 0.1, cast: 3 },
    { d: rect(10, 38, 214, 44, 1), color: wood('#a8683a', 19531, { across: true }), tall: 9, bevel: 1.4, skin: 0.5, cast: 6 },
    // El bote, colgado abajo.
    { d: join(0, rod(66, 26, 66, 38, 0.6), rod(136, 26, 136, 38, 0.6)), color: hex('#f0dcb0'), tall: 5, bevel: 0.4, skin: 0 }, { d: rect(56, 22, 146, 25.4, 0.8), color: hex('#ffe9b0'), tall: 7, bevel: 0.9, skin: 0.2 }, { d: pts([54, 26], [150, 26], [138, 8], [66, 8]), color: painted('#e8503a', 19533, { damp: 0 }), tall: 5, bevel: 3, skin: 0.4, shine: 0.4, cast: 4 },
    [24, 100, 176, 204].map((x, i) => ({ d: rod(x, -3, x, 40, 3), color: wood('#8a5530', 19535 + i), tall: 4, bevel: 2, skin: 0.6, cast: 4 })),
    // Las marcas de hasta dónde llegó, con la regla.
    Array.from({ length: 5 }, (_, i) => ({ d: rect(248, 8 + i * 14, i % 2 ? 254 : 258, 10 + i * 14, 0.2), color: hex(ROJO), tall: 6, bevel: 0.4, skin: 0 })), { d: rect(246, 2, 262, 74, 1), color: painted('#ffffff', 19539, { damp: 0 }), tall: 4, bevel: 1, skin: 0.2, cast: 2 },
    fondo(rect(12, -3, 212, 38, 0.4), '#3a5a6a', '#6a9098', 0, 36),
    door(m, 28, 46, '#e8703a', { trim: '#fff6e0', transom: 0, seed: 19541 }).map((p) => ({ ...p, d: within((x, y) => p.d(x, y + 43), p.d.in ? [p.d.in[0], p.d.in[1] - 43, p.d.in[2], p.d.in[3] - 43] : [m - 30, 0, m + 30, H]), color: typeof p.color === 'function' ? (x, y) => p.color(x, y + 43) : p.color })),
    [54, 186].map((x, i) => [flowerBox(x, 60, 34, 19543 + i, { flowers: ['#ffd84f', '#ff6a8a'] }), windowAt(x, 62, 28, 30, { trim: '#fff6e0', frame: '#3a6a7a', shutter: '#3f8fa0', seed: 19545 + i })]),
    f.roofTiles(2, 226, 108, 124, { seed: 19547, colors: ['#d86a4a', '#e47c5a', '#c45a3c'] }), f.chimney(196, 122, 14),
    { ...wall(10, 214, 112, '#8ad0d0', { seed: 19549, damp: 0.1, from: 40 }), tall: 2, cast: 3 }, wall(214, W, 92, '#d8c8a0', { seed: 19551, damp: 0.4 }), molding(214, W, [[90, 95, 3]], '#fff6e0', { seed: 19553, cast: 3 }), cielo(W, 19555),
  ]);
}

/** El patio del aljibe: por la reja abierta se ven las plantas, el aljibe y la parra. */
function aljibe() {
  const W = 270;
  const m = 150;
  return casa(W, '#f0b8a0', 126, [
    [
      { d: join(0, rod(m - 11, 24, m - 11, 46, 1), rod(m + 11, 24, m + 11, 46, 1), both(ring(blob(m, 46, 12), blob(m, 46, 10)), rect(m - 13, 46, m + 13, 60, 0))), color: hex(NEGRO), tall: 7, bevel: 0.7, skin: 0 }, { d: join(0, rod(m, 57, m, 40, 0.5)), color: hex('#d8b880'), tall: 6, bevel: 0.3, skin: 0 }, { d: pts([m - 4, 40], [m + 4, 40], [m + 3, 32], [m - 3, 32]), color: hex('#8a94a4'), tall: 8, bevel: 1, skin: 0, shine: 0.7 },
      { d: rect(m - 17, 22, m + 17, 27, 1.4), color: painted('#ffffff', 19561, { damp: 0 }), tall: 9, bevel: 1.4, skin: 0.2, cast: 2 }, { d: rect(m - 14.6, 2, m + 14.6, 24, 1), color: (x, y) => { const [a, b] = [((x - m + 40) % 7.3) - 3.65, ((H - y) % 7.3) - 3.65]; return Math.abs(a) + Math.abs(b) < 2.6 ? hex('#2f62b8') : Math.hypot(a, b) > 4.4 ? hex('#ffb84a') : hex('#fff8ea'); }, tall: 7, bevel: 2, skin: 0.1, shine: 0.6, cast: 3 },
      [m - 27, m + 27].map((x, i) => pot(x, 19563 + i, { size: 0.8, flowers: ['#ff5a7a', '#ffffff'] })),
      Array.from({ length: 7 }, (_, i) => ({ d: join(0.3, ...[[0, 0], [2.4, 0.4], [1.2, -2.2]].map(([a, b]) => blob(m - 30 + i * 10 + a, 63 + 2 * hash(i, 1, 19565) + b, 1.6))), color: hex('#7a3a8a'), tall: 7, bevel: 1, skin: 0.1, shine: 0.5 })), bush(m, 72, 38, 9, 19567, { leaves: 80, size: 3.4 }),
      fondo(arch(m - 37, -3, m + 37, 78, 30), '#d89a6a', '#fff4d0', 4, 60),
    ],
    { d: ring(arch(m - 43, -3, m + 43, 84, 35), arch(m - 37, -3, m + 37, 78, 30)), color: painted('#fff6e6', 19569, { damp: 0.1 }), tall: 5, bevel: 1.8, skin: 0.4, cast: 5 },
    [m - 50, m + 50].map((x, i) => wallLamp(x, 60, i ? 1 : -1)),
    // A los costados: una ventana, y pared libre.
    windowAt(28, 20, 27, 54, { trim: '#fff6e6', frame: '#3f7a5a', bars: { step: 6 }, lace: true, seed: 19573 }), windowAt(244, 20, 27, 54, { trim: '#fff6e6', frame: '#3f7a5a', bars: { step: 6 }, lace: true, seed: 19575 }),
    f.balustrade(0, W, 110, '#fff6e6', { seed: 19577, h: 14, posts: 5 }), molding(0, W, [[103, 110, 3.4], [92, 94, 2]], '#fff6e6', { seed: 19579, cast: 4 }), plinth(0, W, 10, '#c88a74', { seed: 19581 }), wall(0, W, 110, '#f4c4ac', { seed: 19583, damp: 0.3 }), cielo(W, 19585),
  ], { lamps: [{ x: m - 50, up: 62, r: 24, k: 0.9 }, { x: m + 50, up: 62, r: 24, k: 0.9 }] });
}

/** El conservatorio: el piano de cola en la ventana, y un teclado que cruza todo el frente. */
function conservatorio() {
  const W = 278;
  const teclas = (x0, x1, u0, u1, seed) => {
    const n = Math.round((x1 - x0) / 7);
    const p = (x1 - x0) / n;
    return [
      { d: join(0, ...Array.from({ length: n - 1 }, (_, i) => (i % 7 === 2 || i % 7 === 6 ? null : rect(x0 + (i + 1) * p - 1.7, u0 + (u1 - u0) * 0.4, x0 + (i + 1) * p + 1.7, u1, 0.4))).filter(Boolean)), color: hex(NEGRO), tall: 8, bevel: 0.8, skin: 0, shine: 0.7, cast: 1.6 },
      { d: rect(x0, u0, x1, u1, 0.6), color: (x) => (Math.abs((((x - x0) % p) + p) % p - p / 2) > p / 2 - 0.35 ? hex('#a89a8a') : hex('#fffdf6')), tall: 5, bevel: 0.9, skin: 0, shine: 0.6, cast: 4, soft: false },
    ];
  };
  const x = 86;
  return casa(W, '#7a86c8', FULL, [
    f.sign(24, 196, 104, 119, 'CONSERVATORIO', { bg: '#2a2c54', fg: '#ffe9a8', edge: ORO, cap: 10, seed: 19591, out: 6, lit: '#fff6d0' }),
    teclas(0, W, 80, 98, 19593),
    adentro(
      // El piano, con la tapa levantada, y la banqueta.
      { d: join(0, rod(x - 20, 24, x - 20, 9, 1.6), rod(x + 28, 24, x + 28, 9, 1.6), rod(x + 18, 36, x + 24, 56, 0.7)), color: hex('#1c1a2a'), tall: 5, bevel: 1, skin: 0 }, { d: rect(x - 36, 30, x - 20, 33, 0.6), color: hex('#fffdf6'), tall: 10, bevel: 0.7, skin: 0 },
      { d: rect(x - 36, 23, x + 34, 37, 3), color: hex('#24223a'), tall: 8, bevel: 2.4, skin: 0, shine: 0.9, cast: 3 }, { d: pts([x - 20, 37], [x + 34, 37], [x + 40, 64], [x + 8, 60]), color: hex('#34305a'), tall: 5, bevel: 2, skin: 0, shine: 0.9, cast: 3 },
      { d: join(0, rod(x - 46, 8, x - 46, 19, 1.4)), color: hex('#8a5a34'), tall: 6, bevel: 1, skin: 0 }, { d: rect(x - 54, 18, x - 38, 23, 2), color: hex('#d8344a'), tall: 7, bevel: 1.8, skin: 0.2 },
      fondo(rect(20, 8, 152, 72, 0.6), '#c88a5a', '#fff0c8', 12, 68),
    ),
    { d: join(0, rect(63, 8, 64.6, 72, 0.1), rect(108, 8, 109.6, 72, 0.1)), color: hex('#ffffff'), tall: 11, bevel: 0.5, skin: 0 }, { d: ring(rect(15, 3, 157, 77, 1.6), rect(20, 8, 152, 72, 0.6)), color: painted('#ffffff', 19595, { damp: 0 }), tall: 5, bevel: 1.5, skin: 0.4, cast: 4 },
    door(190, 34, 62, '#d8344a', { leaves: 2, transom: 10, trim: '#ffffff', seed: 19597 }), wallLamp(216, 52, 1),
    [[226, 112], [250, 107], [266, 116]].map(([a, u], i) => ({ d: join(0, blob(a - 3, u - 6, 3.4, 2.6), rod(a, u - 6, a, u + 6, 0.9), rod(a, u + 6, a + 5, u + 3, 1.2)), color: hex(['#ffd84f', '#ffffff', '#ff8aa0'][i]), tall: 6, bevel: 1, skin: 0.1, cast: 2 })),
    f.cornice(0, W, 126, '#ffffff', { seed: 19599 }), plinth(0, W, 9, '#5a64a0', { seed: 19601 }), wall(0, W, FULL, '#8a96d4', { seed: 19603, damp: 0.15 }),
  ], { lamps: [{ x: 86, up: 42, r: 66, k: 0.8 }, { x: 216, up: 54, r: 24, k: 0.9 }] });
}

/** La casa de los pájaros: sin jaulas; casitas de todos los colores y las puertas siempre abiertas. */
function pajaros() {
  const W = 264;
  return casa(W, '#a8d078', FULL, [
    // El árbol de casitas, en el medio.
    [[70, 58, 1.1, '#ff8a5a', '#d8342f'], [110, 72, 1, '#ffd84f', '#3f8fc0'], [78, 88, 1, '#6fc0f0', '#ffffff'], [128, 42, 1.1, '#e88ac0', '#8a5fc0'], [122, 98, 0.9, '#ffffff', '#4fae6a']].map(([x, u, s, a, b], i) => casita(x, u, s, a, b, i)),
    pajaro(98, 57, 0.9, '#3f9ad8', 1), pajaro(94, 106, 0.8, '#ffb02e', 2, { dir: -1 }), pajaro(143, 77, 0.8, '#e8483a', 3), pajaro(56, 80, 0.8, '#ffe14d', 4, { dir: -1 }),
    { d: join(1, rod(100, -3, 100, 100, 3.6), rod(100, 34, 128, 42, 2), rod(100, 50, 70, 58, 2), rod(100, 66, 112, 72, 1.8), rod(100, 78, 78, 88, 1.8), rod(100, 90, 122, 98, 1.6)), color: wood('#9a6238', 19611), tall: 5, bevel: 2, skin: 0.8, cast: 4 },
    door(32, 29, 62, '#3f8fc0', { transom: 9, rise: 10, trim: '#ffffff', seed: 19613 }), [190, 236].map((x, i) => [windowAt(x, 80, 26, 28, { trim: '#ffffff', frame: '#3f8fc0', shutter: '#ffcf4a', seed: 19615 + i })]),
    // Abajo a la derecha, pared libre.
    pajaro(190, 122, 0.9, '#ff7a5a', 5), pajaro(214, 121, 0.8, '#5ac0a0', 6, { dir: -1 }), wallLamp(158, 58, 1),
    f.cornice(0, W, 114, '#ffffff', { seed: 19617 }), molding(0, W, [[72, 74, 1.8]], '#ffffff', { seed: 19619, cast: 2 }), plinth(0, W, 9, '#7aa04e', { seed: 19621 }), wall(0, W, 117, '#b8dc8a', { seed: 19623, damp: 0.2 }), cielo(W, 19625),
  ], { lamps: [{ x: 158, up: 60, r: 24, k: 0.9 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [VERDE, '#ffffff'], front: VERDE, panes: 1 };

/** Caramelos: los frascos, los chupetines gigantes y los envueltos. */
const caramelos = () => local({
  ...BASE, w: 200, wall: '#ffb0c8', seed: 19640, name: 'CARAMELOS', board: { bg: '#c8307a', fg: '#ffffff', edge: '#ffe14d', cap: 11, lit: '#ffffff' }, stripes: ['#ff6aa8', '#ffffff'], front: '#a8286a', back: '#fff6fa',
  goods: (x0, x1, u0) => {
    const X = (k) => lerp(x0, x1, k);
    const chupetin = (x, u, r, a, b, i) => [{ d: blob(x, u, r), color: (px, y) => (Math.sin(Math.atan2(H - y - u, px - x) * 2 + Math.hypot(px - x, H - y - u) * 0.9) > 0 ? hex(a) : hex(b)), tall: 7, bevel: 2, skin: 0, shine: 0.8, cast: 3 }, { d: rod(x, u - r, x, u0, 1.1), color: hex('#ffffff'), tall: 5, bevel: 0.8, skin: 0 }];
    const envuelto = (x, u, color) => [{ d: blob(x, u, 4, 3.4), color: hex(color), tall: 7, bevel: 1.8, skin: 0, shine: 0.8 }, { d: join(0, pts([x - 3, u], [x - 8, u + 3.4], [x - 8, u - 3.4]), pts([x + 3, u], [x + 8, u + 3.4], [x + 8, u - 3.4])), color: rgb(lighter(color, 0.35)), tall: 5, bevel: 0.9, skin: 0.2 }];
    return adentro(
      chupetin(X(0.5), u0 + 43, 14, '#e8372f', '#ffffff', 0), chupetin(X(0.35), u0 + 22, 9, '#8a5fc0', '#ffe14d', 1), chupetin(X(0.65), u0 + 22, 9, '#3fa8a0', '#ffffff', 2),
      [0.14, 0.86].map((k, j) => [c.row(X(k) - 15, X(k) + 15, u0 + 33, [c.jar([VIVOS[j * 2], '#ffe14d', '#ffffff'], '#e8567a'), c.jar([VIVOS[j * 2 + 1], '#ff9ac0'], '#3f8fc0')], 19641 + j), c.board(X(k) - 16, X(k) + 16, u0 + 33, '#d8709a'), envuelto(X(k) - 7, u0 + 5, VIVOS[j * 3]), envuelto(X(k) + 8, u0 + 6, VIVOS[j * 3 + 2]), envuelto(X(k), u0 + 14, VIVOS[j + 4])]),
    );
  },
});
/** La mimbrería: canastos, un sillón y sombreros. */
const mimbre = (color, seed) => (x, y) => mixColor(hex(color), hex('#7a4a22'), (Math.sin(x * 1.5) * Math.sin(y * 1.9 + (Math.floor(x / 2.1) % 2) * Math.PI) > 0.1 ? 0.08 : 0.42) + 0.1 * hash(Math.floor(x), Math.floor(y), seed));
const canasto = (x, u, w, h, i, color = '#e0b06a') => [{ d: join(0, rect(x - w - 1, u + h - 2.4, x + w + 1, u + h + 1, 1.2)), color: mimbre('#c89048', 19660 + i), tall: 8, bevel: 1.2, skin: 0.5 }, { d: pts([x - w, u + h], [x + w, u + h], [x + w * 0.76, u], [x - w * 0.76, u]), color: mimbre(color, 19661 + i), tall: 6, bevel: 2.2, skin: 0.6, cast: 3 }, { d: ring(blob(x, u + h, w * 0.8, h * 0.9), blob(x, u + h, w * 0.8 - 2, h * 0.9 - 2)), color: mimbre('#c89048', 19662 + i), tall: 4, bevel: 0.9, skin: 0.5 }];
const mimbreria = () => local({
  ...BASE, w: 204, wall: '#c8d8a0', seed: 19660, name: 'MIMBRERÍA', board: { bg: '#6a4020', fg: '#ffe9b0', edge: '#e0b06a', cap: 11, lit: '#fff0c0' }, stripes: ['#e0b06a', '#fff8e4'], front: '#7a4a26', back: '#fff4dc', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); return adentro(
    canasto(X(0.14), u0 + 34, 11, 12, 0), canasto(X(0.38), u0 + 34, 9, 10, 1, '#f0cc8a'), c.board(x0, X(0.5), u0 + 33, '#8a5a34'), canasto(X(0.13), u0, 12, 15, 2, '#d09a54'), canasto(X(0.38), u0, 10, 12, 3),
    // El sillón, con su almohadón.
    { d: rect(X(0.76) - 13, u0 + 14, X(0.76) + 13, u0 + 20, 2.4), color: hex('#e8567a'), tall: 9, bevel: 2, skin: 0.4 }, { d: join(1, rect(X(0.76) - 20, u0, X(0.76) - 14, u0 + 24, 2.6), rect(X(0.76) + 14, u0, X(0.76) + 20, u0 + 24, 2.6), rect(X(0.76) - 16, u0, X(0.76) + 16, u0 + 13, 1.6)), color: mimbre('#d8a45a', 19671), tall: 7, bevel: 2, skin: 0.6, cast: 3 }, { d: blob(X(0.76), u0 + 29, 18, 21), color: mimbre('#e8bc74', 19673), tall: 5, bevel: 2.4, skin: 0.6, cast: 3 },
  ); },
});
/** La artística: pomos, pinceles y un atril con un cuadro a medio pintar. */
const artistica = () => local({
  ...BASE, w: 206, wall: '#f4c26a', seed: 19680, name: 'ARTÍSTICA', board: { bg: '#24303a', fg: '#ffffff', edge: '#ff7a3c', cap: 11, lit: '#ffffff' }, stripes: ['#3fa8a0', '#ffffff'], front: '#2f6a78', back: '#ffffff',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.5); return adentro(
    { d: rect(m - 19, u0 + 18, m + 19, u0 + 48, 0.4), color: (x, y) => { const [a, b] = [(x - m) / 19, (H - y - u0 - 33) / 15]; return Math.hypot((a - 0.4) * 1.2, b - 0.4) < 0.28 ? hex('#ffd23f') : b < -0.3 + 0.2 * Math.sin(a * 5) ? hex('#4fae6a') : a < 0.62 - 0.4 * b ? hex('#8ad0f0') : hex('#ffffff'); }, tall: 8, bevel: 0.9, skin: 0.5, cast: 3 },
    { d: join(0, rod(m - 13, u0, m - 2, u0 + 58, 1.3), rod(m + 13, u0, m + 2, u0 + 58, 1.3), rect(m - 21, u0 + 14, m + 21, u0 + 17.4, 0.6)), color: wood('#c98d4e', 19681), tall: 6, bevel: 1, skin: 0.3, cast: 2 },
    // Los pinceles, en sus latas; los pomos, abajo.
    [0.13, 0.87].map((k, j) => [Array.from({ length: 5 }, (_, i) => { const a = (i - 2) * 0.17; const x = X(k); return [{ d: rod(x + 2 * i - 4, u0 + 40, x + 2 * i - 4 + 17 * Math.sin(a), u0 + 40 + 17 * Math.cos(a), 0.9), color: hex(['#c98d4e', '#e8372f', '#2f62b8', '#c98d4e', '#4fae6a'][i]), tall: 4, bevel: 0.7, skin: 0 }, { d: blob(x + 2 * i - 4 + 19 * Math.sin(a), u0 + 40 + 19 * Math.cos(a), 1.7, 3), color: hex(VIVOS[(i + j * 3) % 8]), tall: 5, bevel: 1, skin: 0.3 }]; }), { d: rect(X(k) - 7, u0 + 33, X(k) + 7, u0 + 46, 1), color: hex(['#e8567a', '#3fa8a0'][j]), tall: 7, bevel: 1.6, skin: 0.1, shine: 0.6, cast: 2 }, c.board(X(k) - 14, X(k) + 14, u0 + 32.6, '#8a5a34'),
      [0, 1, 2].map((i) => { const x = X(k) - 10 + i * 10; return [{ d: rect(x - 1.8, u0, x + 1.8, u0 + 4, 0.6), color: hex(NEGRO), tall: 7, bevel: 0.8, skin: 0 }, { d: pts([x - 3, u0 + 4], [x + 3, u0 + 4], [x + 4.4, u0 + 22], [x - 4.4, u0 + 22]), color: (_, y) => (H - y < u0 + 15 ? hex(VIVOS[(i * 2 + j) % 8]) : hex('#f4f0e8')), tall: 6, bevel: 1.6, skin: 0.1, shine: 0.6, cast: 2 }]; })]),
  ); },
});
/** Botas de lluvia, de todos los colores, por las dudas. */
const bota = (color, puntos, i) => (x, u) => ({ w: 19, parts: [
  { d: join(0, ...[[6, 22], [10, 16], [5, 11], [11, 24]].map(([a, b]) => blob(x + a, u + b, 1.2))), color: hex(puntos), tall: 9, bevel: 0.6, skin: 0 }, { d: join(0.6, rect(x + 2, u, x + 18, u + 2.4, 0.8), rect(x + 2.4, u + 25, x + 13.6, u + 28.6, 1)), color: rgb(lighter(color, 0.4)), tall: 8, bevel: 1, skin: 0 },
  { d: join(1.4, rect(x + 3, u + 1, x + 13, u + 28, 1.6), rect(x + 3, u + 1, x + 17.6, u + 9, 3.4)), color: painted(color, 19700 + i, { damp: 0 }), tall: 6, bevel: 2.4, skin: 0.1, shine: 0.9, cast: 3 }] });
const botas = () => local({
  ...BASE, w: 200, wall: '#8ab8e0', seed: 19700, name: 'BOTAS DE LLUVIA', board: { bg: '#ffcf2e', fg: '#24406a', edge: '#ffffff', cap: 8.8, lit: '#fff6b0' }, stripes: ['#ffcf2e', '#ffffff'], front: '#24507a', back: '#eef8ff', side: 'left',
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 1, x1 - 1, u0 + 33, [bota('#e8372f', '#ffffff', 0), bota('#ffcf2e', '#3f8fc0', 1), bota('#4fae6a', '#ffe14d', 2), bota('#8a5fc0', '#ffffff', 3)], 19701, 2), c.board(x0, x1, u0 + 33, '#5a7a9a'), c.row(x0 + 1, x1 - 1, u0, [bota('#3f8fc0', '#ffffff', 4), bota('#ff7ab0', '#ffe14d', 5), bota('#ff8a3a', '#ffffff', 6), bota('#2f3a5a', '#ffcf2e', 7)], 19703, 2),
  ),
});
/** La quesería: hormas enteras y una partida, con sus agujeros. */
const queseria = () => local({
  ...BASE, w: 198, wall: '#a8d4c8', seed: 19720, name: 'QUESERÍA', board: { bg: '#e8a02e', fg: '#4a2a14', edge: '#fff0c0', cap: 11.4, lit: '#ffe9a0' }, stripes: ['#ffcf4a', '#ffffff'], front: '#8a5a24', back: '#fffaea',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.5);
    const horma = (x, u, r, h, color, i) => [{ d: rect(x - r * 0.3, u + h * 0.3, x + r * 0.3, u + h * 0.72, 0.6), color: hex('#ffffff'), tall: 8, bevel: 0.5, skin: 0.1 }, { d: rect(x - r, u, x + r, u + h, h * 0.36), color: painted(color, 19721 + i, { damp: 0 }), tall: 7, bevel: h * 0.3, skin: 0.4, shine: 0.4, cast: 3 }];
    return adentro(
      // La horma partida, con un ratoncito que mira.
      { d: join(0, blob(m + 13, u0 + 45, 0.8), blob(m + 17.6, u0 + 43, 1)), color: hex(NEGRO), tall: 11, bevel: 0.4, skin: 0 }, { d: join(0.6, blob(m + 11, u0 + 44, 5, 4.4), blob(m + 7, u0 + 48.6, 2.8), blob(m + 13, u0 + 49.4, 2.8), blob(m + 16.6, u0 + 42.6, 2)), color: painted('#a8a4b4', 19727, { damp: 0 }), tall: 8, bevel: 1.8, skin: 0.4 },
      { d: join(0, blob(m - 14, u0 + 12, 4), blob(m - 2, u0 + 22, 3), blob(m + 9, u0 + 10, 3.6), blob(m + 15, u0 + 26, 2.6), blob(m - 9, u0 + 27, 2)), color: hex('#d89a2e'), tall: 9, bevel: 0.6, skin: 0 }, { d: pts([m - 25, u0], [m + 25, u0], [m + 25, u0 + 39], [m - 25, u0 + 25]), color: painted('#ffd24a', 19729, { damp: 0 }), tall: 7, bevel: 2.4, skin: 0.4, cast: 4 },
      [0.12, 0.88].map((k, j) => [horma(X(k), u0 + 33, 12, 12, ['#e8372f', '#f0c060'][j], j), horma(X(k), u0 + 45, 10, 10, ['#f4d890', '#7a3a2a'][j], j + 2), c.board(X(k) - 14, X(k) + 14, u0 + 33, '#8a5a34'), horma(X(k), u0, 13, 13, ['#f0b84a', '#e8703a'][j], j + 4), horma(X(k), u0 + 13, 11, 11, ['#fff0c8', '#f4d060'][j], j + 5)]),
    ); },
});
/** Alfombras: colgadas, con guardas, y enrolladas en el piso. */
const alfombras = () => local({
  ...BASE, w: 208, wall: '#d89ac0', seed: 19740, name: 'ALFOMBRAS', board: { bg: '#5a2a6a', fg: '#ffe9b0', edge: ORO, cap: 11, lit: '#fff0c0' }, stripes: ['#8a5fc0', '#ffe9b0'], front: '#4a2458', back: '#fff2e4', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); return adentro(
    [[0.2, '#c8304a', '#ffd84f', '#24508a'], [0.52, '#2f7a8a', '#fff0d0', '#e8703a'], [0.84, '#e8a02e', '#7a2a4a', '#ffffff']].map(([k, a, b, d], i) => { const x = X(k); const [w, lo, hi] = [15.6, u0 + 17, u0 + 60]; return [
      { d: join(0, ...Array.from({ length: 9 }, (_, j) => rod(x - w + 2 + j * 3.5, lo, x - w + 2 + j * 3.5, lo - 3.4, 0.6))), color: hex(b), tall: 4, bevel: 0.5, skin: 0.2 },
      { d: rect(x - w, lo, x + w, hi, 0.6), color: (px, y) => { const [p, q] = [Math.abs(px - x), H - y - (lo + hi) / 2]; const borde = Math.max(p / w, Math.abs(q) / ((hi - lo) / 2)); if (borde > 0.84) return hex(d); if (borde > 0.74) return hex(b); const r = p / 9 + Math.abs(((q + 40) % 13.4) - 6.7) / 6; return r < 0.4 ? hex(d) : r < 0.8 ? hex(b) : hex(a); }, tall: 5, bevel: 1.2, skin: 0.9, cast: 3 }]; }),
    [0.1, 0.27, 0.44, 0.61, 0.78, 0.93].map((k, i) => { const x = X(k); return [{ d: blob(x, u0 + 5.6, 2), color: hex('#3a2430'), tall: 9, bevel: 0.5, skin: 0 }, { d: blob(x, u0 + 5.6, 5.8), color: (px, y) => (Math.sin(Math.hypot(px - x, H - y - u0 - 5.6) * 3.2) > 0 ? hex(VIVOS[(i * 3) % 8]) : hex('#fff0d0')), tall: 7, bevel: 1.4, skin: 0.6, cast: 2 }]; }),
  ); },
});
/** Títeres: el teatrito, con el telón abierto, y los que cuelgan de los hilos. */
const titeres = () => local({
  ...BASE, w: 202, wall: '#8a7ad0', seed: 19760, name: 'TÍTERES', board: { bg: '#d8342f', fg: '#ffe14d', edge: '#ffffff', cap: 12, lit: '#fff0a0' }, stripes: ['#d8342f', '#ffe14d'], front: '#8a1f2a', back: '#fff0e0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.5);
    const titere = (x, u, s, ropa, pelo, piel, i, hilos) => [
      { d: join(0, blob(x - 1.8 * s, u + 19.6 * s, 0.8 * s), blob(x + 1.8 * s, u + 19.6 * s, 0.8 * s)), color: hex(NEGRO), tall: 11, bevel: 0.4, skin: 0 }, { d: blob(x, u + 17.6 * s, 1.2 * s), color: hex('#e8483a'), tall: 12, bevel: 0.7, skin: 0 },
      { d: join(0.4, blob(x, u + 23.4 * s, 5.4 * s, 3 * s), blob(x - 4.8 * s, u + 20.6 * s, 2 * s), blob(x + 4.8 * s, u + 20.6 * s, 2 * s)), color: hex(pelo), tall: 9, bevel: 1.2, skin: 0.6 }, { d: blob(x, u + 18.8 * s, 5 * s), color: hex(piel), tall: 8, bevel: 2, skin: 0.2, cast: 2 },
      { d: join(0, blob(x - 9 * s, u + 11 * s, 1.8 * s), blob(x + 9 * s, u + 11 * s, 1.8 * s)), color: hex(piel), tall: 8, bevel: 1, skin: 0.2 }, { d: join(0.6, pts([x - 3 * s, u + 14 * s], [x + 3 * s, u + 14 * s], [x + 7 * s, u], [x - 7 * s, u]), rod(x - 2 * s, u + 12 * s, x - 8 * s, u + 10.6 * s, 1.7 * s), rod(x + 2 * s, u + 12 * s, x + 8 * s, u + 10.6 * s, 1.7 * s)), color: painted(ropa, 19761 + i, { damp: 0 }), tall: 7, bevel: 1.8, skin: 0.4, cast: 2 },
      hilos ? [{ d: join(0, rod(x - 9 * s, u + 11 * s, x - 5 * s, u0 + 60, 0.3), rod(x + 9 * s, u + 11 * s, x + 5 * s, u0 + 60, 0.3)), color: hex('#ffffff'), tall: 5, bevel: 0.3, skin: 0 }, { d: rect(x - 8, u0 + 59, x + 8, u0 + 61.4, 0.5), color: hex('#8a5a34'), tall: 6, bevel: 0.8, skin: 0.2 }] : [],
    ];
    const telon = (a, b) => ({ d: rect(a, u0 + 14, b, u0 + 50, 1), color: (x) => mixColor(hex('#e8372f'), hex('#8a1a24'), 0.5 + 0.5 * Math.sin(x * 1.7)), tall: 9, bevel: 1.4, skin: 0.4, cast: 3 });
    return adentro(
      telon(m - 26, m - 16), telon(m + 16, m + 26), { d: join(0, ...Array.from({ length: 6 }, (_, i) => blob(m - 21.6 + i * 8.7, u0 + 49, 4.8, 4))), color: hex('#ffcf2e'), tall: 11, bevel: 1.6, skin: 0.2, cast: 2 }, { d: rect(m - 29, u0, m + 29, u0 + 15, 1), color: (x) => hex(Math.floor((x - m + 60) / 7.25) % 2 ? '#3f8fc0' : '#ffffff'), tall: 10, bevel: 1.6, skin: 0.2, cast: 3 },
      titere(m - 7, u0 + 14, 0.86, '#ffcf2e', '#5a2f22', '#f0b48a', 0), titere(m + 8, u0 + 13, 0.86, '#4fae6a', '#ff8a3a', '#c98a62', 1), { d: rect(m - 20, u0 + 14, m + 20, u0 + 50, 0.4), color: hex('#6a4a9a'), tall: 1, bevel: 0.5, skin: 0.2 },
      titere(X(0.13), u0 + 18, 1.05, '#e8567a', '#ffd84f', '#f0b48a', 2, true), titere(X(0.87), u0 + 18, 1.05, '#3f8fc0', '#24181c', '#a86a48', 3, true),
    ); },
});

// ================================================================== murales

/** La bandada: pájaros de todos los colores que salen volando de un árbol. */
function paredonPajaros() {
  const W = 252;
  const top = 95;
  const vuela = (x, u, s, color, i) => [
    firme(pintado(join(0, blob(x + 5 * s, u + 1.6 * s, 0.9 * s)), NEGRO, 19781 + i)), firme(pintado(join(0, pts([x - 2 * s, u + 1 * s], [x + 3 * s, u + 1 * s], [x - 5 * s, u + 12 * s]), pts([x - 1 * s, u], [x + 3 * s, u], [x - 7 * s, u - 8 * s])), lighter(color, 0.35), 19791 + i)),
    firme(pintado(join(0.6 * s, blob(x, u, 6 * s, 3 * s), blob(x + 5 * s, u + 1.2 * s, 2.8 * s), pts([x - 4 * s, u], [x - 11 * s, u + 3 * s], [x - 11 * s, u - 3 * s])), color, 19801 + i)), firme(pintado(pts([x + 7 * s, u + 2.4 * s], [x + 11 * s, u + 0.8 * s], [x + 7 * s, u - 0.4 * s]), '#ff9a2e', 19811 + i)),
  ];
  return casa(W, '#ffe0a0', top, [
    ...[[104, 34, 1.3], [128, 62, 1.6], [156, 30, 1.2], [168, 74, 1.2], [188, 48, 1.8], [222, 72, 1.4], [228, 28, 1.3]].flatMap(([x, u, s], i) => vuela(x, u, s, VIVOS[(i * 3) % 8], i)),
    pintado(join(1.4, ...Array.from({ length: 16 }, (_, i) => blob(44 + 34 * (hash(i, 1, 19821) - 0.5) * 1.7, 62 + 28 * (hash(i, 2, 19821) - 0.5) * 1.4, 9))), '#3f9a6a', 19823), pintado(join(1.4, rod(44, -2, 44, 56, 4), rod(44, 34, 26, 54, 2.4), rod(44, 38, 64, 56, 2.4)), '#8a5230', 19825),
    pintado(within((x, y) => 10 + 3 * Math.sin(x / 21) - (H - y), [0, Y(16), W, Y(-3)]), '#7ac06a', 19827), tabla(-1, top - 1, W + 1, top + 4, '#ffffff', 19829, { cast: 4 }), wall(0, W, top, '#ffd890', { seed: 19831, rough: 0.8 }),
  ]);
}
/** La esquina del tango: la luna, el farol y el carro con el caballo blanco, de noche. */
function paredonFarol() {
  const W = 248;
  const top = 96;
  const plano = (p, i) => firme({ ...pintado(p.d, '#ffffff', 19841 + i), color: p.color });
  return casa(W, '#2f3a78', top, [
    ...caballo(168, 6, 1.02, 4).flat(9).map(plano), ...[...rueda(96, 20, 15, '#e8372f', 5)].map(plano),
    pintado(pts([74, 34], [132, 34], [138, 54], [70, 54]), '#3fa88a', 19861), pintado(rod(130, 36, 172, 32, 1.4), '#e8372f', 19862), ...[84, 100, 116].map((x, i) => pintado(join(0, ...Array.from({ length: 5 }, (_, k) => blob(x + 2.6 * Math.cos((k * TAU) / 5), 44 + 2.6 * Math.sin((k * TAU) / 5), 1.8))), ['#ffd84f', '#ff8aa0', '#ffffff'][i], 19863 + i)),
    pintado(pts([26, 62], [38, 62], [41, 78], [23, 78]), '#fff0a0', 19871), pintado(join(0, rod(32, 4, 32, 62, 1.6), pts([20, 78], [44, 78], [32, 86]), rect(26, 4, 38, 9, 1)), '#141a3c', 19873), pintado(pts([26, 62], [38, 62], [66, 6], [4, 6]), '#5a68a8', 19875),
    pintado(blob(224, 74, 12), '#fff4cc', 19877), ...Array.from({ length: 14 }, (_, i) => pintado(blob(56 + hash(i, 1, 19879) * 150, 66 + hash(i, 2, 19879) * 24, 1), '#fff4cc', 19880 + i)),
    pintado(rect(0, -3, W, 7, 0), '#1c2450', 19897), tabla(-1, top - 1, W + 1, top + 4, '#ffcf4a', 19899, { cast: 4 }), wall(0, W, top, '#3a4688', { seed: 19901, rough: 0.8 }),
  ]);
}
/** La medianera del corralón, de ladrillo viejo. Con lugar para una cartelera. */
function paredonCorralon() {
  const W = 206;
  return casa(W, '#c88a68', 100, [
    molding(0, W, [[95, 101, 3]], '#e8d4b0', { seed: 19911, cast: 4 }), rueda(20, 14, 13, '#8a5a34', 9), bush(W - 16, 6, 16, 9, 19913, { leaves: 40, size: 3, flowers: ['#ffd84f'], blooms: 5 }),
    { ...plinth(0, W, 8, '#9a6248', { seed: 19917 }), soft: true }, brickWall(0, W, 100, { seed: 19919, colors: ['#cc8a68', '#d89a78', '#bc7a5a'], mortar: '#e8d4bc' }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El bar del lado del puente: las mesas y el farol. */
const esquinaPuente = () => esquina({
  side: 'left', wall: '#8ab0b8', trim: '#fff4dc', front: '#24404a', name: 'BAR EL SUR', board: { bg: '#24404a', fg: '#ffe9b0', edge: ORO, cap: 10, lit: '#fff0b0' }, stripes: ['#2f7a8a', '#fff4dc'], back: '#ffe4b0', lit: '#ffc878', seed: 19930,
  above: f.cornice(0, 196, 121, '#fff4dc', { seed: 19931 }),
  goods: (x0, x1, u0) => adentro(
    c.hangingLamp(lerp(x0, x1, 0.27), u0 + 46, u0 + 62, '#d8432f'), c.hangingLamp(lerp(x0, x1, 0.73), u0 + 46, u0 + 62, '#d8432f'),
    [0.27, 0.73].map((k, i) => { const x = lerp(x0, x1, k); return [liso(join(0.6, rect(x - 3.4, u0 + 21, x + 3.4, u0 + 26, 1)), '#ffffff', 9, 19933 + i, { shine: 0.6 }), liso(rect(x - 11, u0 + 18.6, x + 11, u0 + 21, 0.8), '#f4e6cc', 8, 19935 + i), { d: join(0, rod(x, u0, x, u0 + 19, 1.3), rect(x - 6, u0, x + 6, u0 + 2, 0.8)), color: hex(NEGRO), tall: 6, bevel: 0.9, skin: 0 }]; }), [0.08, 0.5, 0.92].map((k) => c.chair(lerp(x0, x1, k), u0 + 1, 0.86, '#8a4b26')),
  ),
});
/** La casa de la miel: frascos, panales y una colmena. */
const esquinaMiel = () => esquina({
  side: 'right', wall: '#f8d47a', trim: '#ffffff', front: '#6a3f1a', name: 'MIEL', board: { bg: '#6a3f1a', fg: '#ffd84f', edge: '#ffffff', cap: 12, lit: '#fff0a0' }, stripes: ['#ffb02e', '#fff8e0'], back: '#fff6da', lit: '#ffe090', seed: 19950,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 19951, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const m = lerp(x0, x1, 0.5);
    const frasco = (x, u, s, color, i) => [{ d: rect(x - 3.4 * s, u + 3 * s, x + 3.4 * s, u + 8 * s, 0.6), color: hex('#ffffff'), tall: 9, bevel: 0.6, skin: 0.1 }, { d: rect(x - 5 * s, u + 11.6 * s, x + 5 * s, u + 15 * s, 0.8), color: hex(['#e8372f', '#4fae6a', '#3f8fc0'][i % 3]), tall: 8, bevel: 1, skin: 0.1 }, { d: rect(x - 5.6 * s, u, x + 5.6 * s, u + 12 * s, 2), color: hex(color), tall: 6, bevel: 2, skin: 0, shine: 0.9, cast: 2 }];
    const abeja = (x, u, d) => [{ d: join(0, blob(x - 1, u + 3, 2.2, 1.7), blob(x + 1.6, u + 3, 2, 1.6)), color: hex('#e8f8ff'), tall: 11, bevel: 0.7, skin: 0 }, { d: blob(x, u, 3.6, 2.5), color: (px) => (Math.sin((px - x) * 2.2 * d) > 0.1 ? hex(NEGRO) : hex('#ffd23f')), tall: 9, bevel: 1.2, skin: 0 }];
    return adentro(
      abeja(m - 20, u0 + 52, 1), abeja(m + 21, u0 + 44, -1), { d: blob(m, u0 + 11, 4.4, 4.8), color: hex('#5a3414'), tall: 11, bevel: 0.6, skin: 0 },
      { d: join(0.4, ...Array.from({ length: 6 }, (_, i) => rect(m - [15, 17.4, 17, 14.6, 10.6, 5.6][i], u0 + i * 7.4, m + [15, 17.4, 17, 14.6, 10.6, 5.6][i], u0 + i * 7.4 + 8, 3.8))), color: painted('#f0b43a', 19953, { damp: 0 }), tall: 7, bevel: 2.4, skin: 0.6, cast: 4 },
      [0.12, 0.86].map((k, j) => [[-8, 8].map((d, i) => frasco(lerp(x0, x1, k) + d, u0 + 34, 1, ['#ffb02e', '#e88a1e', '#ffd04a'][(i + j) % 3], i + j)), c.board(lerp(x0, x1, k) - 15, lerp(x0, x1, k) + 15, u0 + 33.4, '#8a5a34'), [-8, 8].map((d, i) => frasco(lerp(x0, x1, k) + d, u0, 1.3, ['#e88a1e', '#ffc83a', '#ffb02e'][(i + j) % 3], i + j + 1))]),
    ); },
});

export const POMPEYA = {
  'puente-torres': puente,
  campanario,
  'corralon-carro': corralon,
  'fabrica-lapices': lapices,
  'casa-pilotes': pilotes,
  'patio-aljibe': aljibe,
  conservatorio,
  'casa-pajaros': pajaros,
  caramelos,
  mimbreria,
  artistica,
  'botas-lluvia': botas,
  queseria,
  alfombras,
  titeres,
  'paredon-pajaros': paredonPajaros,
  'paredon-farol': paredonFarol,
  'paredon-corralon': paredonCorralon,
  'esquina-puente': esquinaPuente,
  'esquina-miel': esquinaMiel,
};
