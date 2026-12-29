// Las casas de Caballito: la cochera del tranvía, la casa de vigas a la vista, la de la veleta, el mercado, el
// puente del tren, los puestos de libros del parque, la casa de los gatos y la del torreón; los negocios, los
// murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, cielo, firme, fondo, liso, marco, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, ring, rod, wall, wallLamp, windowAt, wood } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const copa = (x, u, rx, ry, seed, more = {}) => bush(x, u, rx, ry, seed, { leaves: Math.round(rx * ry * 0.16) + 40, size: 5, ...more });

// ================================================================== lo que se repite

/** La trompa del tranvía, de frente: `x` es el medio y `u` el riel. */
const trompa = (x, u, i) => [
  pieza(blob(x, u + 24, 5), '#fff4c0', 14, { shine: 0.9, bevel: 2, lit: true }), { d: ring(blob(x, u + 24, 7), blob(x, u + 24, 5)), color: hex(ORO), tall: 14, bevel: 1, skin: 0, shine: 0.9 },
  ...[-17, 17].map((d) => pieza(blob(x + d, u + 17, 2.4), '#ff6a4a', 13, { shine: 0.8 })), pieza(rect(x - 25, u + 33, x + 25, u + 35.6, 0.4), ORO, 12, { shine: 0.7 }),
  ...[-15.6, 0, 15.6].map((d) => pieza(rect(x + d - 6.4, u + 39, x + d + 6.4, u + 60, 1), '#cfeaf4', 10, { shine: 0.9, bevel: 0.6 })), liso(rect(x - 14, u + 65, x + 14, u + 72, 1), NEGRO, 13, 24001 + i), ...[-9, -3, 3, 9].map((d) => pieza(rect(x + d - 1.6, u + 67, x + d + 1.6, u + 70.4, 0.3), '#ffe14d', 14, { bevel: 0.3 })),
  liso(rect(x - 26, u + 36, x + 26, u + 64, 3), CREMA, 9, 24003 + i, { bevel: 2.4 }), liso(rect(x - 26, u + 8, x + 26, u + 38, 3), '#c8402f', 9, 24005 + i, { bevel: 3, shine: 0.6, cast: 4 }), liso(join(1, rect(x - 28, u + 62, x + 28, u + 67, 2), arch(x - 24, u + 64, x + 24, u + 68, 7)), '#7a4a2a', 10, 24007 + i, { cast: 4 }),
  liso(rect(x - 22, u + 3, x + 22, u + 9, 1.4), '#4a4654', 8, 24009 + i), ...[-15, 15].map((d) => pieza(rect(x + d - 3, u - 3, x + d + 3, u + 5, 0.6), '#7a7888', 7)),
];
/** El tranvía de perfil, `w` de largo. */
const perfil = (x, u, w, P, i) => [
  ...[0.12, 0.31, 0.5, 0.69, 0.88].map((k, j) => P(rect(x + w * k - w * 0.07, u + 28, x + w * k + w * 0.07, u + 48, 1), j % 2 ? '#bfe6f4' : '#d8f2fa', i + j)), P(rect(x + 3, u + 21, x + w - 3, u + 23.6, 0.4), '#ffcf4a', i + 5),
  P(rect(x, u + 24, x + w, u + 52, 3), CREMA, i + 6), P(rect(x, u + 6, x + w, u + 27, 4), '#c8402f', i + 7), P(join(1, rect(x - 3, u + 51, x + w + 3, u + 56, 2), rect(x + w * 0.2, u + 54, x + w * 0.8, u + 61, 3)), '#7a4a2a', i + 8),
  ...[0.18, 0.3, 0.7, 0.82].flatMap((k, j) => [P(blob(x + w * k, u + 4, 2.4), '#c8c4cc', i + 9 + j), P(blob(x + w * k, u + 4, 6), '#3a3644', i + 13 + j)]), P(join(0, rod(x + w * 0.5, u + 60, x + w * 0.36, u + 78, 1), blob(x + w * 0.36, u + 78, 2)), '#3a3644', i + 17),
];
/** Un pino recortado en maceta. */
const topiario = (x, seed) => [bush(x, 38, 9, 9, seed, { leaves: 34, size: 3 }), bush(x, 22, 12, 9, seed + 1, { leaves: 40, size: 3 }), pieza(rod(x, 6, x, 40, 1.2), '#8a5a34', 5), liso(pts([x - 9, 13], [x + 9, 13], [x + 6.6, -2], [x - 6.6, -2]), '#d8703a', 9, seed + 2, { cast: 3 })];

// ================================================================== casas

/** La cochera: el tranvía asomado por el portón, los rieles y el reloj de la hora de salida. */
function cochera() {
  const W = 300;
  const m = 150;
  return casa(W, '#c87a4a', 112, [
    f.sign(m - 54, m + 54, 101, 118, 'TRANVÍA', { bg: '#24503f', fg: CREMA, edge: ORO, cap: 12, seed: 24101, out: 9, lit: '#fff0b0' }),
    trompa(m, 1, 0), { d: ring(arch(m - 46, -4, m + 46, 66, 24), arch(m - 40, -5, m + 40, 64, 20)), color: painted(CREMA, 24103, { damp: 0 }), tall: 7, bevel: 1.8, skin: 0.4, cast: 5 },
    adentro(...[-32, 32].map((d) => c.hangingLamp(m + d, 60, 72, '#4fae6a')), fondo(arch(m - 40, -5, m + 40, 64, 20), '#6a4a3a', '#ffcf80', 0, 76)),
    // Un ventanal de cada lado, y las banderas de señales.
    [48, W - 48].map((x, i) => [windowAt(x, 32, 40, 44, { trim: CREMA, frame: '#24503f', arch: 10, seed: 24105 + i }), flowerBox(x, 22, 46, 24107 + i, { flowers: ['#ffd23f', '#ffffff'] })]), wallLamp(90, 70, -1), wallLamp(W - 90, 70, 1),
    pieza(join(0, rod(m - 13, -3, m - 15, 3, 1), rod(m + 13, -3, m + 15, 3, 1)), '#c8c4cc', 12), f.cornice(0, W, 100, CREMA, { seed: 24111 }), { d: pts([m - 72, 111], [m + 72, 111], [m, 136]), color: painted('#d88a5a', 24113, { damp: 0 }), tall: 4, bevel: 2, skin: 0.5, cast: 4 },
    plinth(0, W, 9, '#8a5a44', { seed: 24115 }), brickWall(0, W, 110, { seed: 24117, colors: ['#d07848', '#dc8a58', '#bc6438'], mortar: '#f0d4b4' }), cielo(W, 24119),
  ], { lamps: [{ x: m, up: 34, r: 76, k: 0.85 }, { x: 48, up: 52, r: 34, k: 0.7 }, { x: W - 48, up: 52, r: 34, k: 0.7 }] });
}

/** La casa de las vigas: blanca, con la madera a la vista y dos techos en punta. */
function vigas() {
  const W = 302;
  const viga = (x0, u0, x1, u1, i, r = 2.4) => ({ d: rod(x0, u0, x1, u1, r), color: wood('#7a4a2a', 24130 + i), tall: 5, bevel: 1.2, skin: 0.5, cast: 2 });
  const punta = (m, r, top, i) => [
    ...[-1, 1].map((s) => ({ d: pts([m + s * (r + 9), 68], [m + s * r, 68], [m - s * 2, top - 6], [m, top]), color: painted('#a8482f', 24140 + i, { damp: 0 }), tall: 8, bevel: 2, skin: 0.6, cast: 6 })),
    windowAt(m, 76, 22, 22, { trim: '#7a4a2a', frame: '#7a4a2a', seed: 24142 + i, lace: true }), viga(m - 13, 70, m - 13, 100, i), viga(m + 13, 70, m + 13, 100, i + 1), viga(m - r + 12, 72, m - 15, 90, i + 2), viga(m + r - 12, 72, m + 15, 90, i + 3), viga(m - r, 69, m + r, 69, i + 4, 3), viga(m, 102, m, top - 8, i + 5),
    { d: pts([m - r, 66], [m + r, 66], [m, top - 3]), color: painted('#fff6e4', 24146 + i, { damp: 0 }), tall: 2.4, bevel: 1, skin: 0.6 },
  ];
  return casa(W, '#f8e8c8', FULL, [
    punta(82, 74, 134, 0), punta(224, 66, 126, 10),
    door(82, 34, 54, '#2f6a5a', { rise: 9, trim: '#7a4a2a', seed: 24150 }), wallLamp(112, 46, 1), windowAt(40, 22, 34, 32, { trim: '#7a4a2a', frame: '#fff6e4', seed: 24151 }), flowerBox(40, 13, 40, 24152, { flowers: ['#e8567a', '#ffffff'] }), windowAt(224, 20, 58, 36, { trim: '#7a4a2a', frame: '#fff6e4', seed: 24153, lace: true }), flowerBox(224, 11, 62, 24154, { flowers: ['#ffd23f', '#e8567a'] }),
    [8, 132, 158, 176, 272, 294].map((x, i) => viga(x, 8, x, 68, 20 + i)), viga(134, 12, 156, 40, 27), viga(156, 40, 134, 64, 28),
    topiario(144, 24156), plinth(0, W, 10, '#a89078', { seed: 24160 }), wall(0, W, 68, '#fff6e4', { seed: 24161, damp: 0.2 }), f.chimney(158, 78, 34), copa(154, 78, 40, 24, 24163), cielo(W, 24165),
  ], { lamps: [{ x: 112, up: 48, r: 24, k: 0.9 }, { x: 224, up: 38, r: 40, k: 0.7 }, { x: 40, up: 38, r: 26, k: 0.7 }] });
}

/** La casa de la veleta: arriba de todo, un caballito que mira para dónde sopla. */
function veleta() {
  const W = 288;
  const m = 150;
  const u = 98;
  return casa(W, '#7ab8c8', 98, [
    // El caballito, la flecha y el mástil.
    { d: join(1.2, blob(m, u + 14, 12, 5.4), pts([m + 7, u + 14], [m + 13, u + 27], [m + 17, u + 25], [m + 13, u + 11]), blob(m + 17, u + 25, 5.6, 2.8), pts([m + 13, u + 27], [m + 15, u + 32], [m + 17, u + 27]), rod(m + 9, u + 12, m + 18, u + 7, 1.6), rod(m + 18, u + 7, m + 16, u + 3, 1.4), rod(m + 6, u + 10, m + 9, u + 1, 1.6), rod(m - 9, u + 12, m - 15, u + 4, 1.7), rod(m - 8, u + 11, m - 6, u + 1, 1.6), rod(m - 11, u + 16, m - 20, u + 12, 2), rod(m - 20, u + 12, m - 22, u + 6, 1.6)), color: hex('#e0a83a'), tall: 12, bevel: 2.4, skin: 0.2, shine: 0.8, cast: 4 },
    pieza(join(0, rod(m, 88, m, u + 12, 1.3), rod(m - 28, u - 3, m + 26, u - 3, 1.2), pts([m + 24, u + 1], [m + 24, u - 7], [m + 33, u - 3]), pts([m - 28, u - 3], [m - 35, u + 1], [m - 35, u - 7])), '#4a4654', 9, { shine: 0.5 }), pieza(blob(m, u - 3, 3), ORO, 11, { shine: 0.9 }),
    { d: arch(m - 58, 78, m + 58, 85, 9), color: painted(CREMA, 24201, { damp: 0 }), tall: 5, bevel: 2, skin: 0.4, cast: 4 },
    door(m, 40, 62, '#a8342f', { leaves: 2, transom: 9, trim: CREMA, seed: 24203 }), wallLamp(m - 34, 56, -1), wallLamp(m + 34, 56, 1), [54, W - 42].map((x, i) => [windowAt(x, 26, 36, 44, { trim: CREMA, frame: '#a8342f', shutter: '#a8342f', seed: 24205 + i }), flowerBox(x, 16, 44, 24207 + i, { flowers: ['#ffffff', '#ffd23f'] })]),
    f.cornice(0, W, 86, CREMA, { seed: 24211 }), plinth(0, W, 9, '#4a8a9a', { seed: 24213 }), wall(0, W, 90, '#94d0dc', { seed: 24215, damp: 0.2 }), copa(26, 92, 38, 20, 24217), copa(268, 92, 36, 20, 24219), cielo(W, 24221),
  ], { lamps: [{ x: m - 34, up: 58, r: 24, k: 0.9 }, { x: m + 34, up: 58, r: 24, k: 0.9 }] });
}

/** El mercado: tres arcos con cajones de fruta, quesos y ristras de ajo. */
function mercado() {
  const W = 306;
  const arcos = [56, 153, 250];
  const cosas = [
    (x) => [c.crate(x - 33, 4, 30, 'naranja', 24251), c.crate(x + 3, 4, 30, 'manzana', 24253), c.crate(x - 16, 23, 32, 'limon', 24255)],
    (x) => [...[-22, 0, 22].map((d, i) => [pieza(pts([x + d - 1, 42], [x + d + 9, 38], [x + d - 1, 33]), '#fff0a8', 12), liso(blob(x + d, 36, 10, 9), ['#ffcf3a', '#e8a03a', '#ffe08a'][i], 9, 24261 + i, { bevel: 4, shine: 0.4 })]), c.board(x - 36, x + 36, 26, '#8a5a34', 3), ...[-20, 0, 20].map((d, i) => liso(rect(x + d - 9, 2, x + d + 9, 20, 5), ['#e8a03a', '#ffcf3a', '#c8602f'][i], 8, 24265 + i, { bevel: 4 }))],
    (x) => [...[-24, -8, 8, 24].map((d, i) => [0, 1, 2, 3].map((k) => pieza(blob(x + d + (k % 2 ? 2 : -2), 58 - k * 6, 4, 3.6), i % 2 ? '#e8543a' : '#f4ead8', 10, { bevel: 1.6, shine: 0.4 }))), c.crate(x - 33, 4, 30, 'tomate', 24271), c.crate(x + 3, 4, 30, 'lechuga', 24273)],
  ];
  return casa(W, '#e8c86a', 104, [
    f.sign(153 - 58, 153 + 58, 101, 119, 'MERCADO', { bg: '#c8402f', fg: CREMA, edge: ORO, cap: 12.6, seed: 24231, out: 9, lit: '#fff0b0' }),
    arcos.map((x, i) => [
      f.awning(x - 40, x + 40, 62, 78, [['#4fae6a', '#e8703a', '#3f8fc0'][i], BLANCO], { seed: 24233 + i }), adentro(cosas[i](x), c.hangingLamp(x, 60, 70, ORO), fondo(arch(x - 38, -3, x + 38, 64, 18), '#a86a3a', '#ffe0a0', 0, 80)),
      { d: ring(arch(x - 44, -4, x + 44, 66, 22), arch(x - 38, -5, x + 38, 64, 18)), color: painted(CREMA, 24237 + i, { damp: 0 }), tall: 5, bevel: 1.8, skin: 0.4, cast: 4 },
    ]),
    f.cornice(0, W, 92, CREMA, { seed: 24241 }), { d: f.crest(153 - 76, 153 + 76, 101, 28), color: painted('#f4d88a', 24243, { damp: 0 }), tall: 4, bevel: 2, skin: 0.5, cast: 4 },
    plinth(0, W, 8, '#c89a3a', { seed: 24245 }), wall(0, W, 102, '#ffdc82', { seed: 24247, damp: 0.2 }), cielo(W, 24249),
  ], { lamps: arcos.map((x) => ({ x, up: 40, r: 52, k: 0.85 })) });
}

/** El puente de hierro, con la locomotora que pasa por arriba y la vereda por abajo. */
function puente() {
  const W = 300;
  const u = 88;
  const rueda = (x, r) => [pieza(blob(x, u + r, r * 0.34), ORO, 14, { shine: 0.9 }), { d: ring(blob(x, u + r, r), blob(x, u + r, r * 0.72)), color: hex('#d8432f'), tall: 13, bevel: 0.8, skin: 0 }, pieza(blob(x, u + r, r), NEGRO, 12)];
  const vagon = (x, color, i) => [rueda(x - 20, 5.4), rueda(x + 20, 5.4), ...[-20, 0, 20].map((d) => pieza(rect(x + d - 6.6, u + 21, x + d + 6.6, u + 33, 1), '#fff0b0', 11, { shine: 0.8, lit: true })), liso(rect(x - 32, u + 7, x + 32, u + 37, 3), color, 8, 24301 + i, { bevel: 3, shine: 0.4, cast: 4 }), liso(rect(x - 35, u + 36, x + 35, u + 41, 2), '#4a4654', 9, 24305 + i), pieza(rect(x + 32, u + 9, x + 42, u + 12, 0.4), NEGRO, 7)];
  return casa(W, '#a8d8ec', FULL, [
    // La máquina, con su humo de algodón.
    pieza(join(3, blob(262, 135, 8, 5), blob(250, 137, 10, 6)), BLANCO, 12, { bevel: 3 }), rueda(210, 7), rueda(228, 7), rueda(246, 5), rueda(260, 5), pieza(blob(272, u + 20, 3.4), '#fff4c0', 13, { shine: 1, lit: true }), liso(join(0.6, rect(258, u + 26, 265, u + 40, 1), pts([255, u + 40], [268, u + 40], [271, u + 46], [252, u + 46])), NEGRO, 10, 24311), pieza(blob(242, u + 30, 5, 4.6), ORO, 11, { shine: 0.9 }),
    pieza(rect(204, u + 25, 218, u + 36, 1), '#cfeaf4', 12, { shine: 0.9 }), liso(rect(200, u + 8, 222, u + 40, 1.6), '#2f7a5a', 10, 24313, { bevel: 2, shine: 0.5, cast: 4 }), liso(rect(197, u + 39, 226, u + 44, 2), '#d8432f', 11, 24315), liso(rect(218, u + 10, 271, u + 30, 8), '#3a9a6a', 9, 24317, { bevel: 6, shine: 0.7, cast: 4 }), vagon(148, '#e8703a', 0), vagon(66, '#3f8fc0', 1), vagon(-14, '#ffcf3a', 2),
    // El puente: la viga y las crucetas.
    { d: join(0, ...Array.from({ length: 10 }, (_, k) => rod(k * 32 - 4, 66, k * 32 + 28, 84, 1.8)), ...Array.from({ length: 10 }, (_, k) => rod(k * 32 + 28, 66, k * 32 - 4, 84, 1.8))), color: hex('#7a98a8'), tall: 9, bevel: 1.2, skin: 0.3, cast: 3 }, liso(rect(-2, 83, W + 2, 89, 1), '#5a7a8a', 11, 24321, { cast: 5 }), liso(rect(-2, 61, W + 2, 67, 1), '#5a7a8a', 11, 24323, { cast: 5 }), fondo(rect(-2, 64, W + 2, 86, 0), '#a8d0dc', '#cfeaf0', 60, 90),
    [42, W - 42].map((x, i) => [...[8, 24, 40, 54].map((k) => pieza(rect(x - 21, k, x + 21, k + 1.4, 0.2), '#8a4a30', 7)), { ...brickWall(x - 20, x + 20, 62, { seed: 24325 + i, colors: ['#c8704a', '#d8825a', '#b45e3a'], mortar: '#ecd0b4' }), tall: 5, cast: 5, flat: false }]),
    // Por abajo se ve la otra calle.
    f.chimney(128, 44, 10), windowAt(128, 14, 18, 18, { trim: BLANCO, frame: '#3f8fc0', seed: 24331 }), door(166, 20, 34, '#c84a3a', { trim: BLANCO, seed: 24333 }), liso(pts([104, 40], [190, 40], [180, 54], [114, 54]), '#c8603f', 3, 24335, { cast: 3 }), wall(108, 186, 42, '#ffe0a0', { seed: 24337 }), bush(90, 10, 22, 12, 24339, { leaves: 50, size: 4, flowers: ['#ff8ab0'], blooms: 6 }), bush(212, 10, 24, 12, 24341, { leaves: 50, size: 4, flowers: ['#ffffff'], blooms: 6 }), copa(222, 42, 30, 20, 24343), copa(82, 42, 24, 18, 24345),
    pieza(rect(-2, -3, W + 2, 4, 0), '#8ac86a', 2), cielo(W, 24347),
  ], { lamps: [{ x: 148, up: 28, r: 54, k: 0.6 }, { x: 107, up: 114, r: 60, k: 0.6 }] });
}

/** Los puestos del parque: los cajones verdes de libros y estampillas, bajo los árboles. */
function puestos() {
  const W = 304;
  const libros = (x0, x1, u, h, seed) => { const n = Math.floor((x1 - x0) / 5); return Array.from({ length: n }, (_, k) => liso(rect(x0 + k * 5 + 0.3, u, x0 + k * 5 + 4.7, u + h * (0.76 + 0.24 * Math.abs(Math.sin(k * 2.7 + seed))), 0.8), VIVOS[(k * 3 + seed) % 8], 8, 24400 + seed * 20 + k, { bevel: 1.2 })); };
  const puesto = (x, i, muestra) => [
    liso(pts([x - 46, 78], [x + 46, 78], [x + 40, 90], [x - 40, 90]), '#3f8a5a', 13, 24361 + i, { cast: 7, bevel: 2.4 }), liso(rect(x - 46, 74, x + 46, 79, 1), '#2f6a48', 14, 24363 + i, { cast: 4 }),
    adentro(muestra, libros(x - 37, x + 37, 27, 14, i + 1), c.board(x - 38, x + 38, 27, '#8a5a34'), fondo(rect(x - 39, 24, x + 39, 75, 0), '#e8b86a', '#fff0c0', 22, 76)), [-1, 1].map((d) => liso(rect(x + d * 41 - 2.6, 0, x + d * 41 + 2.6, 76, 0.8), '#3f8a5a', 9, 24367 + i, { cast: 3 })), liso(rect(x - 44, 2, x + 44, 25, 1), '#4a9a68', 8, 24371 + i, { cast: 4 }), ...[-22, 0, 22].map((d) => pieza(ring(rect(x + d - 9, 6, x + d + 9, 21, 0.6), rect(x + d - 7.6, 7.4, x + d + 7.6, 19.6, 0.4)), '#2f6a48', 9)),
  ];
  const sellos = (x) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const [sx, su] = [x - 28 + (k % 4) * 18.6, 63 - Math.floor(k / 4) * 13]; return [pieza(k % 3 === 0 ? f.star(sx, su, 3) : k % 3 === 1 ? blob(sx, su, 2.8) : pts([sx - 3, su - 3], [sx + 3, su - 3], [sx, su + 3.4]), BLANCO, 11, { bevel: 0.4 }), pieza(rect(sx - 5, su - 4.4, sx + 5, su + 4.4, 0.2), VIVOS[k], 9), pieza(rect(sx - 6.4, su - 5.6, sx + 6.4, su + 5.6, 0.8), BLANCO, 7)]; });
  const tapas = (x) => [0, 1, 2, 3].map((k) => { const sx = x - 28 + k * 18.6; return [pieza(k % 2 ? blob(sx, 59, 4) : f.star(sx, 59, 5), '#ffe14d', 11), pieza(rect(sx - 5.6, 48.6, sx + 5.6, 50.4, 0.2), BLANCO, 10), liso(rect(sx - 7.6, 45, sx + 7.6, 70, 0.8), VIVOS[(k * 2 + 1) % 8], 8, 24381 + k, { cast: 2 })]; });
  return casa(W, '#a8d8ec', FULL, [
    // El banco del medio, con un libro olvidado.
    puesto(56, 0, sellos(56)), puesto(248, 1, tapas(248)), { d: join(0, pts([146, 22], [153, 20.4], [153, 23.4], [146, 26]), pts([160, 22], [153, 20.4], [153, 23.4], [160, 26])), color: hex('#ffffff'), tall: 12, bevel: 0.6, skin: 0 },
    ...[18, 27, 32].map((k, i) => liso(rect(122, k, 184, k + 3.6, 1), '#d89a4a', i ? 7 : 10, 24391 + i, { cast: 3 })), pieza(join(0, rod(128, -2, 128, 34, 1.6), rod(178, -2, 178, 34, 1.6)), '#2f3a3a', 6),
    banderines(100, 84, 204, 84, 8, 1, 7), pieza(rod(153, 0, 153, 78, 4.4), '#8a5a34', 3), copa(153, 104, 66, 32, 24395, { flowers: ['#c08af0'], blooms: 14 }), copa(30, 114, 50, 24, 24397), copa(276, 114, 50, 24, 24399),
    pieza(rect(-2, -3, W + 2, 4, 0), '#e0b070', 2), f.hedge(-4, W + 4, 0, 40, { seed: 24403 }), cielo(W, 24405),
  ], { lamps: [{ x: 56, up: 52, r: 52, k: 0.9 }, { x: 248, up: 52, r: 52, k: 0.9 }] });
}

/** La casa de los gatos: en cada ventana, uno. */
function gatos() {
  const W = 284;
  const pelos = ['#e89a4a', '#4a4452', '#f4ead8', '#a8a0a8', '#d8a878'];
  const ventana = (x, u, i, d) => [f.cat(x, u + 1, { color: pelos[i % 5], dir: d, s: 0.86, stripes: i % 2 === 0 }), windowAt(x, u, 32, 30, { trim: BLANCO, frame: '#6a4aa0', seed: 24411 + i }), liso(rect(x - 21, u - 4, x + 21, u - 0.4, 1), BLANCO, 8, 24417 + i, { cast: 3 })];
  return casa(W, '#c8a0d8', 116, [
    ventana(44, 74, 0, 1), ventana(110, 74, 1, -1), ventana(176, 74, 2, 1), ventana(242, 74, 3, -1), ventana(44, 22, 4, 1), ventana(242, 22, 0, -1),
    // La puerta, con una puertita para ellos.
    pieza(join(0, blob(143, 9, 2.6, 2), ...[-3, -1, 1, 3].map((d) => blob(143 + d, 12.6 - Math.abs(d) * 0.4, 0.9))), BLANCO, 12), liso(arch(136, 0, 150, 10, 6), '#4a2f7a', 9, 24421), door(143, 36, 54, '#8a5fc0', { rise: 10, trim: BLANCO, seed: 24423 }), wallLamp(112, 46, -1), wallLamp(174, 46, 1),
    { d: join(0, pts([62, 119], [67, 131], [75, 122]), pts([88, 119], [83, 131], [75, 122]), blob(75, 117, 13, 10)), color: painted('#8a5fc0', 24425, { damp: 0 }), tall: 6, bevel: 3, skin: 0.4, cast: 4 }, { d: join(0, pts([196, 119], [201, 131], [209, 122]), pts([222, 119], [217, 131], [209, 122]), blob(209, 117, 13, 10)), color: painted('#8a5fc0', 24427, { damp: 0 }), tall: 6, bevel: 3, skin: 0.4, cast: 4 }, ...[75, 209].flatMap((x) => [-4.6, 4.6].map((d) => pieza(blob(x + d, 121, 1.6, 2.2), '#ffe14d', 10, { lit: true }))),
    molding(0, W, [[108, 114, 3.4], [62, 65, 2]], BLANCO, { seed: 24429, cast: 4 }), plinth(0, W, 9, '#8a6aa8', { seed: 24431 }), wall(0, W, 111, '#dcb8ea', { seed: 24433, damp: 0.2 }), cielo(W, 24435),
  ], { lamps: [{ x: 112, up: 48, r: 24, k: 0.9 }, { x: 174, up: 48, r: 24, k: 0.9 }, { x: 44, up: 88, r: 26, k: 0.6 }, { x: 242, up: 88, r: 26, k: 0.6 }] });
}

/** La casa del torreón: el cono de tejas en la punta, y la hamaca del porche. */
function torreon() {
  const W = 296;
  const m = 226;
  return casa(W, '#f0a878', FULL, [
    // El torreón.
    pieza(join(0, rod(m, 126, m, 139, 0.9), pts([m, 139], [m, 132], [m + 13, 135.6])), '#e8432f', 12), { d: pts([m - 48, 94], [m + 48, 94], [m, 131]), color: (x, y) => mixColor(hex('#3f8a7a'), hex('#8ad8c0'), Math.sin((H - y) * 1.3) * Math.cos((x - m) * 0.5) > 0.2 ? 0.35 : 0), tall: 10, bevel: 3, skin: 0.6, cast: 8 },
    [-24, 0, 24].map((d, i) => windowAt(m + d, 62, 15, 24, { trim: BLANCO, frame: '#3f8a7a', arch: 6, seed: 24451 + i })), windowAt(m, 20, 50, 30, { trim: BLANCO, frame: '#3f8a7a', seed: 24455, lace: true }), flowerBox(m, 11, 54, 24457, { flowers: ['#e8567a', '#ffffff'] }), molding(m - 42, m + 42, [[54, 58, 3], [90, 95, 3]], BLANCO, { seed: 24459, cast: 3 }), { ...wall(m - 40, m + 40, 95, '#fff0d8', { seed: 24461, damp: 0.2 }), tall: 7, bevel: 8, cast: 7, flat: false },
    // El porche, con la hamaca.
    ...[60, 74, 88].map((x, i) => liso(blob(x, 26, 6.6), ['#e8567a', '#ffcf3a', '#3f8fc0'][i], 11, 24473 + i, { bevel: 3 })), ...[14, 172].map((x, i) => liso(rect(x - 4, 0, x + 4, 66, 1.4), BLANCO, 11, 24465 + i, { cast: 4 })), liso(pts([-2, 64], [184, 64], [174, 84], [-2, 84]), '#3f8a7a', 12, 24467, { cast: 8 }), liso(rect(50, 16, 98, 20, 1), '#d89a4a', 10, 24469, { cast: 4 }), liso(rect(50, 24, 98, 38, 2), '#e8b060', 8, 24471), ...[54, 94].map((x) => pieza(rod(x, 18, x, 64, 0.8), '#e8d0a0', 9)),
    door(136, 32, 56, '#c84a3a', { trim: BLANCO, seed: 24477 }), windowAt(80, 90, 26, 20, { trim: BLANCO, frame: '#3f8a7a', seed: 24480 }), pot(26, 24481, { flowers: ['#ffd23f'] }), wallLamp(112, 46, -1),
    { d: pts([-2, 84], [182, 84], [150, 122], [20, 122]), color: painted('#4a9a88', 24483, { damp: 0 }), tall: 3, bevel: 2, skin: 0.7, cast: 5 }, f.chimney(34, 118, 16),
    plinth(0, W, 9, '#c07a50', { seed: 24485 }), wall(0, W, 86, '#f8bc8c', { seed: 24487, damp: 0.2 }), copa(180, 100, 32, 24, 24489), cielo(W, 24491),
  ], { lamps: [{ x: 112, up: 48, r: 26, k: 0.9 }, { x: m, up: 74, r: 34, k: 0.7 }, { x: m, up: 34, r: 32, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };

/** Estampillas: gigantes, con sus dientes, y la lupa. */
const estampillas = () => local({
  ...BASE, w: 214, wall: '#a8c8f0', seed: 24600, name: 'ESTAMPILLAS', board: { bg: '#2f4a8a', fg: '#ffffff', edge: '#ffcf4a', cap: 10.2, lit: BLANCO }, stripes: ['#2f4a8a', '#ffcf4a'], front: '#2f3a6a', back: '#fdf8ee',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const sello = (x, u, s, bg, dibujo, i) => [dibujo(x, u + 13 * s, s), pieza(rect(x - 10 * s, u + 2.6 * s, x + 10 * s, u + 23.4 * s, 0.3), bg, 8), liso(join(0, rect(x - 12.4 * s, u, x + 12.4 * s, u + 26 * s, 0.3), ...Array.from({ length: 6 }, (_, k) => [blob(x - 10.4 * s + k * 4.16 * s, u, 1.5 * s), blob(x - 10.4 * s + k * 4.16 * s, u + 26 * s, 1.5 * s)]).flat(), ...Array.from({ length: 6 }, (_, k) => [blob(x - 12.4 * s, u + 2.6 * s + k * 4.16 * s, 1.5 * s), blob(x + 12.4 * s, u + 2.6 * s + k * 4.16 * s, 1.5 * s)]).flat()), BLANCO, 5, 24601 + i, { cast: 3 })];
    const barco = (x, u, s) => [pieza(pts([x, u + 8 * s], [x, u - 1 * s], [x + 7 * s, u - 1 * s]), BLANCO, 11), pieza(pts([x - 1 * s, u + 6 * s], [x - 1 * s, u - 1 * s], [x - 6 * s, u - 1 * s]), '#ffe14d', 11), pieza(pts([x - 8 * s, u - 2 * s], [x + 8 * s, u - 2 * s], [x + 5 * s, u - 6 * s], [x - 5 * s, u - 6 * s]), '#c8402f', 11)];
    const pajaro = (x, u, s) => [pieza(blob(x + 4.4 * s, u + 4 * s, 0.7 * s), NEGRO, 13), pieza(join(1, blob(x + 3.6 * s, u + 3 * s, 3 * s), blob(x - 1 * s, u - 1 * s, 5.4 * s, 3.8 * s), pts([x - 4 * s, u], [x - 9 * s, u + 3 * s], [x - 7 * s, u - 2 * s])), '#e8432f', 11), pieza(pts([x + 6 * s, u + 4 * s], [x + 9 * s, u + 2.6 * s], [x + 6 * s, u + 2 * s]), '#ffcf3a', 12)];
    const flor = (x, u, s) => [pieza(blob(x, u, 2.4 * s), '#ffe14d', 12), pieza(join(0, ...[0, 1, 2, 3, 4].map((k) => blob(x + 4.4 * s * Math.cos((k * TAU) / 5 + 1.57), u + 4.4 * s * Math.sin((k * TAU) / 5 + 1.57), 3 * s))), '#e8567a', 11)];
    const estrella = (x, u, s) => pieza(f.star(x, u, 7.6 * s), '#ffe14d', 11);
    return adentro(
      sello(X(0.42), u0 + 4, 2, '#5ab8e0', barco, 0), sello(X(0.11), u0 + 33, 0.98, '#8ad0a0', pajaro, 1), sello(X(0.11), u0 + 2, 0.98, '#f8d890', flor, 2), sello(X(0.72), u0 + 33, 0.98, '#8a5fc0', estrella, 3), sello(X(0.92), u0 + 33, 0.98, '#ffb0a0', barco, 4),
      { d: ring(blob(X(0.8), u0 + 18, 11), blob(X(0.8), u0 + 18, 8.8)), color: hex(ORO), tall: 11, bevel: 1, skin: 0, shine: 0.9 }, pieza(blob(X(0.8), u0 + 18, 9), '#d8f0f8', 6, { shine: 1 }), pieza(rod(X(0.8) + 8, u0 + 11, X(0.8) + 17, u0 + 3, 2), '#7a3a24', 10),
    ); },
});
/** Monedas: un chancho alcancía y las pilas. */
const monedas = () => local({
  ...BASE, w: 200, wall: '#f0c0a0', seed: 24620, name: 'MONEDAS', board: { bg: '#6a3a24', fg: '#ffe08a', edge: '#ffcf4a', cap: 12, lit: '#fff0b0' }, stripes: ['#8a4a2a', '#ffe08a'], front: '#6a3a24', back: '#fff4dc', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.5);
    const pila = (x, u, n, color) => Array.from({ length: n }, (_, k) => liso(rect(x - 7 + (k % 2), u + k * 3.4, x + 7 + (k % 2), u + 3.2 + k * 3.4, 1.4), color, 9, 24621 + k, { shine: 0.8, bevel: 1 }));
    const grande = (x, u, r, color, dibujo) => [dibujo, { d: ring(blob(x, u, r), blob(x, u, r * 0.8)), color: hex(color), tall: 10, bevel: 1.4, skin: 0, shine: 0.9 }, pieza(blob(x, u, r), color, 7, { shine: 0.8, cast: 3 })];
    return adentro(
      // El chancho.
      ...[4, 13].map((d) => pieza(blob(m + d, u0 + 31, 1.4), NEGRO, 14)), pieza(join(0, blob(m + 18, u0 + 25, 1.1, 1.6), blob(m + 23, u0 + 25, 1.1, 1.6)), '#c84a7a', 15), pieza(blob(m + 20, u0 + 25, 6, 5), '#ff9ac0', 13, { bevel: 2, shine: 0.7 }), pieza(join(0, pts([m - 2, u0 + 38], [m + 2, u0 + 48], [m + 8, u0 + 40]), pts([m + 10, u0 + 40], [m + 17, u0 + 47], [m + 18, u0 + 36])), '#ff8ab4', 12), pieza(rect(m - 13, u0 + 41, m - 3, u0 + 43, 0.4), '#a83a64', 13), liso(join(2, blob(m - 4, u0 + 25, 24, 18), blob(m + 10, u0 + 28, 14, 13), ...[-18, -6, 6, 14].map((d) => rect(m + d - 4, u0, m + d + 4, u0 + 12, 2))), '#ffa8c8', 9, 24629, { bevel: 7, shine: 0.8, cast: 4 }), pieza(rect(m - 9.4, u0 + 41, m - 6.6, u0 + 54, 1), '#ffcf3a', 11, { shine: 0.9 }),
      pila(X(0.08), u0, 5, '#ffcf3a'), pila(X(0.2), u0, 3, '#dfe5ee'), pila(X(0.92), u0, 6, '#e8a05a'), pila(X(0.8), u0, 2, '#ffcf3a'), c.board(X(0), X(0.24), u0 + 32, '#8a5a34'), c.board(X(0.76), X(1), u0 + 32, '#8a5a34'),
      grande(X(0.12), u0 + 45, 12, '#ffcf3a', pieza(f.star(X(0.12), u0 + 45, 6), '#e89a2a', 12)), grande(X(0.88), u0 + 45, 12, '#dfe5ee', pieza(blob(X(0.88), u0 + 45, 5, 6), '#9aa4b8', 12)),
    ); },
});
/** Relojes cucú: las casitas, los pajaritos y las piñas que cuelgan. */
const cucues = () => local({
  ...BASE, w: 206, wall: '#c8d8a0', seed: 24640, name: 'CUCÚES', board: { bg: '#5a3a24', fg: '#ffffff', edge: '#8ad06a', cap: 12.4, lit: '#fff4c0' }, stripes: ['#7a4a2a', '#c8e8a0'], front: '#5a3a24', back: '#fbf6e4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const cucu = (x, u, s, color, techo, i, hora) => [
      pieza(blob(x + 2.2 * s, u + 25 * s, 0.6 * s), NEGRO, 16, { bevel: 0.2 }), pieza(pts([x + 4 * s, u + 25 * s], [x + 7.4 * s, u + 24 * s], [x + 4 * s, u + 23 * s]), '#ff8a3a', 15), pieza(blob(x + 0.8 * s, u + 24 * s, 3.4 * s, 3 * s), '#ffe14d', 14, { bevel: 1.2 }), pieza(arch(x - 4.4 * s, u + 20 * s, x + 4.4 * s, u + 25 * s, 4 * s), NEGRO, 10),
      pieza(join(0, rod(x, u + 11 * s, x + 4 * s * Math.cos(hora), u + (11 + 4 * Math.sin(hora)) * s, 0.6 * s), rod(x, u + 11 * s, x, u + 16.4 * s, 0.5 * s)), NEGRO, 13, { bevel: 0.2 }), pieza(blob(x, u + 11 * s, 6.6 * s), '#fffaf0', 11), pieza(blob(x, u + 11 * s, 8 * s), ORO, 10, { shine: 0.8 }),
      { d: join(0, rod(x - 15 * s, u + 22 * s, x, u + 37 * s, 2 * s), rod(x + 15 * s, u + 22 * s, x, u + 37 * s, 2 * s)), color: hex(techo), tall: 12, bevel: 1.4, skin: 0.4, cast: 3 }, { d: pts([x - 12 * s, u], [x + 12 * s, u], [x + 12 * s, u + 23 * s], [x, u + 35 * s], [x - 12 * s, u + 23 * s]), color: wood(color, 24641 + i), tall: 7, bevel: 1.6, skin: 0.4, cast: 3 },
      ...[-5, 5].map((d, k) => [pieza(blob(x + d * s, u - (8 + k * 5) * s, 1.8 * s, 3.4 * s), '#7a4a2a', 9), pieza(rod(x + d * s, u - (6 + k * 5) * s, x + d * s, u, 0.4 * s), ORO, 7, { bevel: 0.2 })]),
    ];
    return adentro(cucu(X(0.5), u0 + 20, 1.1, '#c8803a', '#4fae6a', 0, 0.4), cucu(X(0.15), u0 + 27, 0.88, '#d8603a', '#7a4a2a', 1, 2.6), cucu(X(0.85), u0 + 27, 0.88, '#8a5fc0', '#ffcf3a', 2, 5), ); },
});
/** Mermeladas: frascos de todos los colores con su sombrerito de tela. */
const mermeladas = () => local({
  ...BASE, w: 212, wall: '#ffb8c8', seed: 24660, name: 'MERMELADAS', board: { bg: '#b8324a', fg: '#fff4dc', edge: '#ffe08a', cap: 10.2, lit: '#fff0d0' }, stripes: ['#d8485a', '#fff4dc'], front: '#8a2a3a', back: '#fff8ec', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const frasco = (x, u, s, color, tela, i) => [pieza(blob(x, u + 9 * s, 3 * s, 2.6 * s), color, 13, { bevel: 0.6 }), pieza(rect(x - 6 * s, u + 5 * s, x + 6 * s, u + 13 * s, 0.6), BLANCO, 11), { d: join(1, rect(x - 7 * s, u + 20 * s, x + 7 * s, u + 25 * s, 1.6), pts([x - 7 * s, u + 21 * s], [x + 7 * s, u + 21 * s], [x + 10 * s, u + 17 * s], [x - 10 * s, u + 17 * s])), color: (px, y) => ((Math.floor(px / (2.6 * s)) + Math.floor(y / (2.6 * s))) % 2 ? hex(tela) : hex(BLANCO)), tall: 11, bevel: 1.4, skin: 0.3, cast: 2 }, liso(rect(x - 9 * s, u, x + 9 * s, u + 20 * s, 3), color, 8, 24661 + i, { bevel: 3, shine: 1, cast: 3 })];
    const T = [['#d8283a', '#d8485a'], ['#ff9a2a', '#3f8fc0'], ['#6a2a7a', '#4fae6a'], ['#ffc83a', '#e8703a'], ['#a8283a', '#3f8fc0'], ['#5a9a3a', '#d8485a'], ['#3a3a8a', '#ffcf3a']];
    return adentro(...[0.1, 0.3, 0.7, 0.9].map((k, i) => frasco(X(k), u0 + 33, 0.98, ...T[i], i)), frasco(X(0.5), u0 + 4, 2.1, ...T[4], 4), ...[0.1, 0.27, 0.73, 0.9].map((k, i) => frasco(X(k), u0, 1, ...T[(i + 3) % 7], 5 + i)), c.board(X(0), X(0.4), u0 + 33, '#8a5a34'), c.board(X(0.6), X(1), u0 + 33, '#8a5a34'), liso(rect(X(0.5) - 24, u0, X(0.5) + 24, u0 + 4, 1), '#c98d4e', 7, 24675)); },
});
/** Bufandas larguísimas, gorros y mitones. */
const bufandas = () => local({
  ...BASE, w: 204, wall: '#a0dcd0', seed: 24680, name: 'BUFANDAS', board: { bg: '#1f7a7a', fg: '#ffffff', edge: '#ff9a6a', cap: 11.8, lit: BLANCO }, stripes: ['#1f8a8a', '#ffb08a'], front: '#1f5a5a', back: '#f4fffa',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const bufanda = (x, u, h, a, b, i) => [...[-4.6, -1.6, 1.6, 4.6].map((d) => pieza(rod(x + d, u - 5, x + d, u + 1, 0.8), i % 2 ? a : b, 8, { bevel: 0.4 })), { d: rect(x - 6.6, u, x + 6.6, u + h, 1.6), color: (px, y) => (Math.floor((H - y) / 6) % 2 ? hex(a) : hex(b)), tall: 9, bevel: 2.4, skin: 0.8, cast: 3 }];
    const gorro = (x, u, a, b, i) => [pieza(blob(x, u + 20, 4.6), b, 11, { skin: 1.4, bevel: 2 }), liso(rect(x - 12, u, x + 12, u + 6, 2.4), b, 11, 24681 + i, { bevel: 2, skin: 0.8 }), { d: arch(x - 10.6, u + 3, x + 10.6, u + 8, 10), color: (px) => (Math.floor(px / 3) % 2 ? hex(a) : mixColor(hex(a), hex(BLANCO), 0.25)), tall: 9, bevel: 4, skin: 0.6, cast: 3 }];
    const miton = (x, u, color, d, i) => [pieza(rect(x - 5.4, u, x + 5.4, u + 5, 1), BLANCO, 11, { skin: 0.7 }), liso(join(1.6, rect(x - 5, u + 3, x + 5, u + 18, 4.6), rod(x + d * 4, u + 8, x + d * 9, u + 13, 2.6)), color, 9, 24687 + i, { bevel: 3, skin: 0.8, cast: 2 })];
    return adentro([0.07, 0.19, 0.31].map((k, i) => bufanda(X(k), u0 + [8, 14, 5][i], [49, 43, 52][i], ['#e8432f', '#8a5fc0', '#ffcf3a'][i], ['#fff4dc', '#ffb0d0', '#3f8fc0'][i], i)), pieza(rod(X(0), u0 + 57, X(0.4), u0 + 57, 1.4), '#8a5a34', 13), gorro(X(0.58), u0 + 34, '#3f8fc0', '#ffffff', 0), gorro(X(0.84), u0 + 34, '#e8567a', '#ffe14d', 1), c.board(X(0.45), X(1), u0 + 33.6, '#8a5a34'), miton(X(0.53), u0 + 3, '#4fae6a', 1, 0), miton(X(0.68), u0 + 3, '#4fae6a', -1, 1), miton(X(0.82), u0 + 3, '#ff8a3a', 1, 2), miton(X(0.96), u0 + 3, '#ff8a3a', -1, 3)); },
});
/** Pianos: uno de cola, con la tapa abierta, y las notas. */
const pianos = () => local({
  ...BASE, w: 218, wall: '#e0d0f4', seed: 24700, name: 'PIANOS', board: { bg: '#2b2730', fg: '#ffffff', edge: '#ffcf4a', cap: 13, lit: BLANCO }, stripes: ['#3a3444', BLANCO], front: '#3a2f44', back: '#fdf4ff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.44);
    const nota = (x, u, s, color) => pieza(join(0, blob(x, u, 3.4 * s, 2.6 * s), rod(x + 2.8 * s, u, x + 2.8 * s, u + 12 * s, 0.7 * s), pts([x + 2.6 * s, u + 12 * s], [x + 9 * s, u + 7 * s], [x + 2.6 * s, u + 8 * s])), color, 10, { shine: 0.5 });
    return adentro(
      ...Array.from({ length: 12 }, (_, k) => (k % 7 === 2 || k % 7 === 6 ? [] : pieza(rect(m - 34 + k * 5.4 + 3.6, u0 + 24.6, m - 34 + k * 5.4 + 6.8, u0 + 29, 0.2), NEGRO, 15, { bevel: 0.3 }))).flat(), ...Array.from({ length: 13 }, (_, k) => pieza(rect(m - 35 + k * 5.4, u0 + 21, m - 35 + k * 5.4 + 5, u0 + 29, 0.3), '#fffdf6', 13, { bevel: 0.4 })),
      liso(rect(m - 41, u0 + 17, m + 41, u0 + 23, 1), '#3a3040', 11, 24701, { shine: 0.8 }), liso(rect(m - 41, u0 + 28, m + 41, u0 + 36, 1), '#3a3040', 10, 24702, { shine: 0.9, cast: 3 }), liso(pts([m - 38, u0 + 36], [m + 40, u0 + 36], [m + 26, u0 + 62], [m - 6, u0 + 58], [m - 30, u0 + 50]), '#4a3a54', 5, 24703, { shine: 0.9 }), pieza(rod(m + 30, u0 + 36, m + 20, u0 + 54, 0.9), ORO, 8), ...[-34, 34].map((d) => liso(rect(m + d - 3, u0, m + d + 3, u0 + 18, 1), '#3a3040', 8, 24704)), liso(rect(m - 14, u0 + 11, m + 14, u0 + 15, 1.6), '#c8402f', 12, 24706), ...[-11, 11].map((d) => pieza(rod(m + d, u0, m + d, u0 + 12, 1), ORO, 10)),
      nota(X(0.84), u0 + 40, 1.2, '#8a5fc0'), nota(X(0.93), u0 + 24, 1, '#e8567a'), nota(X(0.8), u0 + 16, 1, '#3f8fc0'), nota(X(0.06), u0 + 46, 1, '#4fae6a'),
    ); },
});
/** Linternas y faroles, todos prendidos. */
const linternas = () => local({
  ...BASE, w: 208, wall: '#8aa0d0', seed: 24720, name: 'LINTERNAS', board: { bg: '#24305a', fg: '#ffe14d', edge: '#ffffff', cap: 11.2, lit: '#fff6b0' }, stripes: ['#2f3f7a', '#ffe14d'], front: '#24305a', back: '#4a5a8a',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const linterna = (x, u, d, color, i) => [{ d: pts([x + d * 15, u + 9], [x + d * 15, u - 1], [x + d * 44, u - 7], [x + d * 44, u + 15]), color: (px) => mixColor(hex('#fff8b0'), hex('#5a6a9a'), Math.min(1, Math.abs(px - x - d * 15) / 32)), tall: 2, bevel: 0.4, skin: 0, lit: true }, pieza(rect(x + d * 12 - 2, u - 2, x + d * 12 + 2, u + 10, 0.8), '#dfe5ee', 11, { shine: 0.9 }), liso(join(1, rect(x - 13, u, x + 8, u + 8, 2), pts([x + d * 5, u + 8], [x + d * 5, u], [x + d * 12, u - 2.6], [x + d * 12, u + 10.6])), color, 9, 24721 + i, { bevel: 3, shine: 0.6, cast: 3 }), pieza(blob(x - d * 3, u + 6, 2), '#ffe14d', 13)];
    const farol = (x, u, s, color, i) => [pieza(blob(x, u + 13 * s, 4 * s, 6 * s), '#fff0a0', 12, { lit: true, bevel: 2 }), pieza(join(0, rod(x - 8 * s, u + 6 * s, x - 8 * s, u + 22 * s, 0.8), rod(x + 8 * s, u + 6 * s, x + 8 * s, u + 22 * s, 0.8)), color, 13), pieza(rect(x - 7.4 * s, u + 5 * s, x + 7.4 * s, u + 23 * s, 1), '#ffd86a', 6, { shine: 0.8, lit: true }), liso(join(1, rect(x - 10 * s, u, x + 10 * s, u + 6 * s, 1.6), pts([x - 10 * s, u + 22 * s], [x + 10 * s, u + 22 * s], [x + 4 * s, u + 30 * s], [x - 4 * s, u + 30 * s])), color, 10, 24731 + i, { shine: 0.5, cast: 3 }), { d: ring(blob(x, u + 30 * s, 6.4 * s, 7 * s), blob(x, u + 30 * s, 5 * s, 5.6 * s)), color: hex(ORO), tall: 7, bevel: 0.6, skin: 0 }];
    return adentro(linterna(X(0.13), u0 + 45, 1, '#e8432f', 0), linterna(X(0.87), u0 + 45, -1, '#4fae6a', 1), c.board(x0, x1, u0 + 38, '#8a5a34'), farol(X(0.5), u0 + 1, 0.92, '#c8402f', 0), farol(X(0.24), u0 + 1, 0.78, '#3f8fc0', 1), farol(X(0.76), u0 + 1, 0.78, '#ff8a3a', 2), linterna(X(0.5) - 2, u0 + 47, 1, '#ffcf3a', 2).slice(1)); },
});

// ================================================================== murales

/** El tranvía que cruza un barrio de noche, con la luna. */
function paredonTranvia() {
  const W = 256;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 24801 + i));
  return casa(W, '#3a5a9a', top, [
    perfil(58, 9, 140, P, 0), P(rect(0, 5, W, 8, 0), '#c8c4cc', 20), P(rod(0, 88, W, 86, 0.8), '#2b2f4a', 21),
    P(blob(222, 74, 10), '#fff4b0', 22), ...[[20, 78], [44, 66], [150, 80], [186, 82], [240, 52], [12, 54]].map(([x, u], i) => P(f.star(x, u, 3.4), '#ffffff', 23 + i)),
    ...[[2, 34, 46], [34, 60, 34], [196, 224, 40], [222, 254, 50]].map(([a, b, h], i) => [...[0.3, 0.7].flatMap((k) => [0.4, 0.7].map((v, j) => P(rect(lerp(a, b, k) - 3, h * v, lerp(a, b, k) + 3, h * v + 6, 0.3), (i + j) % 2 ? '#ffe14d' : '#ffb84a', 30 + i * 4 + j))), P(rect(a, 6, b, h, 0.6), ['#8a5fc0', '#e8567a', '#3fa8a0', '#e8703a'][i], 50 + i)]),
    pintado(rect(0, -3, W, 6, 0), '#5a5a78', 24861), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 24863, { cast: 4 }), wall(0, W, top, '#4a78c0', { seed: 24865, rough: 0.8 }),
  ]);
}
/** El caballito de calesita. */
function paredonCalesita() {
  const W = 250;
  const top = 96;
  const m = 122;
  const P = (d, color, i) => firme(pintado(d, color, 24871 + i));
  return casa(W, '#ffb0c8', top, [
    P(blob(m + 40, 71, 1.8), NEGRO, 0), P(join(0, rod(m + 30, 78, m + 42, 58, 1.2), rod(m + 42, 58, m + 53, 62, 1.2), rod(m + 42, 58, m + 20, 54, 1.2)), '#e8432f', 1), P(join(2, ...[[30, 82], [23, 76], [18, 68], [15, 60]].map(([x, u]) => blob(m + x, u, 6, 6))), '#ffcf3a', 2),
    P(rect(m - 14, 40, m + 10, 60, 5), '#8a5fc0', 3), P(rect(m - 18, 38, m + 14, 44, 2), '#ffcf3a', 4), P(rod(m - 2, -2, m - 2, 95, 2.6), '#ffcf3a', 5),
    P(join(2, blob(m, 46, 34, 15), pts([m + 18, 46], [m + 30, 82], [m + 46, 78], [m + 34, 42]), blob(m + 46, 68, 12, 7), pts([m + 32, 80], [m + 35, 91], [m + 41, 80])), '#ffffff', 6), P(join(1, rod(m + 24, 40, m + 44, 30, 4), rod(m + 44, 30, m + 38, 18, 3.4), rod(m + 18, 36, m + 28, 16, 4), rod(m + 28, 16, m + 40, 14, 3.4), rod(m - 24, 40, m - 40, 26, 4.4), rod(m - 40, 26, m - 52, 20, 3.4), rod(m - 18, 36, m - 24, 16, 4)), '#f4f0fa', 7),
    P(join(2, blob(m - 38, 52, 8, 7), blob(m - 48, 44, 8, 9), blob(m - 54, 33, 6, 9)), '#ffcf3a', 8), ...[[22, 76, '#ffffff'], [212, 80, '#ffe14d'], [232, 50, '#ffffff'], [26, 30, '#ffe14d'], [206, 24, '#ffffff']].map(([x, u, color], i) => P(f.star(x, u, 6), color, 10 + i)),
    pintado(rect(0, -3, W, 8, 0), '#3fa8a0', 24891), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 24893, { cast: 4 }), wall(0, W, top, '#ff9abc', { seed: 24895, rough: 0.8 }),
  ]);
}
/** El paredón de ladrillo con enredadera arriba, con lugar para una cartelera. */
function paredonYedra() {
  const W = 206;
  return casa(W, '#e0b088', 100, [
    f.ivy([[14, 96, 26, 10], [54, 100, 28, 8], [100, 101, 30, 7], [150, 100, 28, 8], [192, 95, 24, 11]], 24901), molding(0, W, [[95, 101, 3]], CREMA, { seed: 24903, cast: 4 }), bush(16, 5, 15, 8, 24905, { leaves: 40, size: 3, flowers: ['#ffd23f'], blooms: 5 }), bush(W - 16, 5, 15, 8, 24907, { leaves: 40, size: 3 }),
    { ...plinth(0, W, 8, '#a87a5a', { seed: 24909 }), soft: true }, brickWall(0, W, 100, { seed: 24911, colors: ['#e0a078', '#eab08a', '#d08e64'], mortar: '#f8e4cc' }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** Los tostados: torres de sánguches con el queso que chorrea. */
const esquinaTostados = () => esquina({
  side: 'left', wall: '#f8d088', trim: '#fff6e4', front: '#8a4a24', name: 'TOSTADOS', board: { bg: '#8a4a24', fg: '#ffe9b0', edge: BLANCO, cap: 11, lit: '#fff0b0' }, stripes: ['#e8903a', '#fff6e4'], back: '#fff0d0', lit: '#ffc878', seed: 25000,
  above: [f.cornice(0, 196, 121, '#fff6e4', { seed: 25001 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const tostado = (x, u, i) => [{ d: join(1, rect(x - 13, u + 4, x + 13, u + 6.4, 0.8), rod(x - 7, u + 5, x - 7, u, 1.8), rod(x + 5, u + 5, x + 5, u + 1, 1.6)), color: hex('#ffd23f'), tall: 11, bevel: 1, skin: 0, shine: 0.7 }, ...[0, 6.4].map((k, j) => liso(rect(x - 12, u + k, x + 12, u + k + 4.6, 1.8), '#e0a050', 9, 25003 + i * 2 + j, { bevel: 1.6 })), pieza(rect(x - 12.4, u + 5.6, x + 12.4, u + 7, 0.4), '#f08a8a', 10)];
    return adentro([0.27, 0.73].map((k) => c.hangingLamp(X(k), u0 + 48, u0 + 62, '#e8903a')), [0, 1, 2].map((k) => tostado(X(0.28), u0 + 17 + k * 11.4, k)), [0, 1].map((k) => tostado(X(0.72), u0 + 17 + k * 11.4, k + 3)), pieza(blob(X(0.28), u0 + 53, 2.6, 2.2), '#7a9a3a', 12), pieza(rod(X(0.28), u0 + 46, X(0.28), u0 + 53, 0.5), '#c98d4e', 11), c.board(x0, x1, u0 + 16, '#c98d4e', 2.6), [0.2, 0.5, 0.8].map((k) => pieza(rect(X(k) - 2, u0, X(k) + 2, u0 + 13, 0.4), '#8a5a34', 6))); },
});
/** El submarino: un vaso enorme de leche con la barrita de chocolate que se hunde. */
const esquinaSubmarino = () => esquina({
  side: 'right', wall: '#90b8d8', trim: '#fff6e4', front: '#4a2f24', name: 'SUBMARINO', board: { bg: '#4a2f24', fg: '#ffffff', edge: '#8ad0e8', cap: 10.2, lit: '#fff0d0' }, stripes: ['#5a3a2a', '#c8e8f4'], back: '#fff8ee', lit: '#ffdca0', seed: 25020,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fff6e4', { seed: 25021, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const vaso = (x, i) => [
      // El submarinito, con su periscopio y su ventanita.
      pieza(blob(x + 3, u0 + 32, 1.6), '#ffe08a', 14), pieza(join(0.8, blob(x, u0 + 32, 8.4, 4), rect(x - 3, u0 + 34, x + 2, u0 + 39, 0.8), rod(x - 1, u0 + 38, x - 1, u0 + 43, 0.8), rod(x - 1, u0 + 43, x + 3, u0 + 43, 0.8)), '#6a3a24', 12, { shine: 0.6 }), { d: pts([x - 11, u0 + 41], [x + 11, u0 + 41], [x + 8.6, u0 + 19], [x - 8.6, u0 + 19]), color: hex('#fffaf0'), tall: 8, bevel: 2, skin: 0, shine: 0.7 }, { d: pts([x - 13, u0 + 47], [x + 13, u0 + 47], [x + 10, u0 + 16], [x - 10, u0 + 16]), color: hex('#bfe2f0'), tall: 6, bevel: 1.4, skin: 0, shine: 0.9, cast: 3 }, { d: ring(blob(x + 14, u0 + 32, 6, 8), blob(x + 14, u0 + 32, 3.8, 5.6)), color: hex('#c8c4cc'), tall: 7, bevel: 0.8, skin: 0, shine: 0.9 }, liso(rect(x - 15, u0 + 14, x + 15, u0 + 17, 1.4), BLANCO, 9, 25023 + i)];
    return adentro([0.22, 0.78].map((k, i) => vaso(X(k) - 2, i)), c.pastries(X(0.4), X(0.6), u0 + 14, 25027), c.board(x0, x1, u0 + 14, '#8a5a34', 2.6), [0.14, 0.5, 0.86].map((k) => pieza(rect(X(k) - 2, u0, X(k) + 2, u0 + 12, 0.4), '#8a5a34', 6)), [0.5].map((k) => c.hangingLamp(X(k), u0 + 46, u0 + 62, '#3f8fc0'))); },
});

export const CABALLITO = {
  'cochera-tranvia': cochera,
  'casa-vigas': vigas,
  'casa-veleta': veleta,
  'mercado-frutas': mercado,
  'puente-trencito': puente,
  'puestos-parque': puestos,
  'casa-gatos': gatos,
  'casa-torreon': torreon,
  estampillas,
  monedas,
  cucues,
  mermeladas,
  bufandas,
  pianos,
  linternas,
  'paredon-tranvia': paredonTranvia,
  'paredon-calesita': paredonCalesita,
  'paredon-yedra': paredonYedra,
  'esquina-tostados': esquinaTostados,
  'esquina-submarino': esquinaSubmarino,
};
