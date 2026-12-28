// Las casas de Parque Chacabuco: la autopista con la canchita abajo, la pileta, la fuente del parque, la casa
// de quien cuida las plantas, el pasaje en diagonal, los chalets mellizos, el palomar y la casa del árbol; los
// negocios, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hash, hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, cielo, firme, fondo, liso, marco, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, ring, rod, wall, wallLamp, windowAt, wood } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO] = ['#e0ad45', '#2b2730', '#ffffff'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];

// ================================================================== lo que se repite

/** Un autito de perfil. */
const auto = (x, u, s, color, i) => [
  ...[-9, 9].map((d) => pieza(blob(x + d * s, u + 3 * s, 1.5 * s), '#dfe5ee', 13, { shine: 0.8 })), ...[-9, 9].map((d) => pieza(blob(x + d * s, u + 3 * s, 3.6 * s), NEGRO, 11)), pieza(join(0, rect(x - 7 * s, u + 11 * s, x - 0.8 * s, u + 16 * s, 0.6), rect(x + 0.8 * s, u + 11 * s, x + 6.4 * s, u + 16 * s, 0.6)), '#cfefff', 11, { shine: 0.9 }),
  liso(join(1, rect(x - 17 * s, u + 3 * s, x + 17 * s, u + 10.6 * s, 2.4 * s), pts([x - 11 * s, u + 9 * s], [x + 12 * s, u + 9 * s], [x + 7.6 * s, u + 18 * s], [x - 8.4 * s, u + 18 * s])), color, 8, 22001 + i, { bevel: 2.4, shine: 0.7 }),
];
/** Una paloma de perfil. */
const paloma = (x, u, s, d, color = '#8a94a8') => [
  pieza(blob(x + d * 5.4 * s, u + 10.8 * s, 0.7 * s), NEGRO, 14, { bevel: 0.3 }), pieza(pts([x + d * 7 * s, u + 11 * s], [x + d * 10 * s, u + 9.6 * s], [x + d * 7 * s, u + 9 * s]), '#f2b62e', 12), pieza(blob(x + d * 5 * s, u + 10 * s, 2.9 * s), color, 12, { bevel: 1.4 }), pieza(blob(x + d * 3.4 * s, u + 6.6 * s, 2.6 * s, 1.6 * s), '#5fae8a', 12, { shine: 0.6 }),
  pieza(blob(x - d * 2 * s, u + 5 * s, 4.8 * s, 2.5 * s), '#6a7488', 12, { bevel: 1 }), pieza(join(1, blob(x, u + 4.6 * s, 6 * s, 4 * s), pts([x - d * 4 * s, u + 5 * s], [x - d * 12 * s, u + 5.4 * s], [x - d * 11 * s, u + 2 * s], [x - d * 3 * s, u + 2 * s])), color, 10, { bevel: 2 }),
];
/** Una regadera. */
const regadera = (x, u, s, color, i) => [
  pieza(blob(x + 20.4 * s, u + 19 * s, 2 * s, 4 * s), ORO, 11, { shine: 0.8 }), liso(rod(x + 8 * s, u + 5 * s, x + 19 * s, u + 18 * s, 1.7 * s), color, 8, 22020 + i), { d: ring(blob(x - 9 * s, u + 11 * s, 7 * s, 8 * s), blob(x - 9 * s, u + 11 * s, 4.6 * s, 5.4 * s)), color: hex(ORO), tall: 6, bevel: 1, skin: 0, shine: 0.6 },
  pieza(rect(x - 10 * s, u + 5 * s, x + 10 * s, u + 7.4 * s, 0.4), BLANCO, 11), liso(rect(x - 10 * s, u, x + 10 * s, u + 18 * s, 2 * s), color, 9, 22030 + i, { bevel: 3 * s, shine: 0.5, cast: 3 }),
];
/** Una flor grande, con su tallo. */
const flor = (x, u, h, r, color) => [pieza(blob(x, u + h, r * 0.42), '#ffd23f', 12, { bevel: 1 }), pieza(join(0, ...[0, 1, 2, 3, 4, 5].map((k) => blob(x + r * 0.66 * Math.cos((k * TAU) / 6), u + h + r * 0.66 * Math.sin((k * TAU) / 6), r * 0.44))), color, 10, { bevel: 1.2, cast: 2 }), pieza(join(0.4, rod(x, u, x, u + h, 0.8), blob(x + 2.4, u + h * 0.42, 2.6, 1.2)), '#4a9a4a', 7)];
const copa = (x, u, rx, ry, seed, more = {}) => bush(x, u, rx, ry, seed, { leaves: Math.round(rx * ry * 0.16) + 40, size: 5, ...more });

// ================================================================== casas

/** La autopista, que pasa por arriba del parque: los pilares pintados y la canchita de básquet. */
function autopista() {
  const W = 300;
  const pilar = (x, a, b, i) => [
    ...[0, 1, 2, 3].map((k) => pieza(rect(x - 9.4, 8 + k * 16, x + 9.4, 14 + k * 16, 0.4), b, 9)), liso(pts([x - 24, 86], [x + 24, 86], [x + 10, 68], [x - 10, 68]), '#c8c4cc', 7, 22101 + i), liso(rect(x - 9.4, -3, x + 9.4, 72, 1), a, 7, 22105 + i, { cast: 6 }),
  ];
  return casa(W, '#a8d8ec', FULL, [
    auto(56, 105, 0.94, '#e8432f', 0), auto(128, 105, 0.94, '#ffcf3a', 1), auto(236, 105, 0.94, '#4fae6a', 2),
    pieza(join(0, rod(-2, 111, W + 2, 111, 0.9), ...Array.from({ length: 13 }, (_, k) => rod(8 + k * 24, 104, 8 + k * 24, 111, 0.8))), '#dfe5ee', 14, { shine: 0.6 }), liso(rect(-2, 86, W + 2, 100, 1), '#b8b2bc', 9, 22111, { cast: 9 }), liso(rect(-2, 98, W + 2, 105, 1), '#d8d2d8', 11, 22113),
    pilar(40, '#3f8fc0', '#ffe14d', 0), pilar(150, '#e8567a', BLANCO, 1), pilar(260, '#4fae6a', '#ffe14d', 2),
    // El aro, la pelota y la pared pintada del fondo.
    { d: blob(112, 7, 6), color: (x, y) => (Math.abs(x - 112) < 0.6 || Math.abs(H - y - 7) < 0.6 ? hex(NEGRO) : hex('#f0803a')), tall: 8, bevel: 3, skin: 0.2, cast: 3 },
    pieza(join(0, ...[-5, -1.7, 1.7, 5].map((d) => rod(95 + d, 50, 95 + d * 0.6, 40, 0.4)), rod(91, 45, 99, 45, 0.4)), BLANCO, 9, { bevel: 0.3 }), pieza(rod(88.6, 50, 101.4, 50, 1), '#e8432f', 11), pieza(ring(rect(88, 52, 102, 62, 0.4), rect(89.4, 53.4, 100.6, 60.6, 0.2)), '#e8432f', 8, { bevel: 0.4 }), liso(rect(80, 46, 110, 70, 0.8), BLANCO, 5, 22117), pieza(rod(95, 0, 95, 48, 1.4), '#6a7080', 4),
    copa(206, 34, 34, 24, 22119, { flowers: ['#ffffff'], blooms: 6 }), pieza(rod(206, 0, 206, 26, 2.6), '#8a5a34', 3), bush(180, 7, 16, 9, 22121, { leaves: 40, size: 3.4 }), bush(232, 7, 16, 9, 22123, { leaves: 40, size: 3.4, flowers: ['#ff8ab0'], blooms: 5 }),
    pieza(rect(-2, -3, W + 2, 4, 0), '#c87a4a', 2), f.hedge(-4, W + 4, 0, 34, { seed: 22125 }), cielo(W, 22127),
  ], { lamps: [{ x: 95, up: 78, r: 40, k: 0.7 }, { x: 206, up: 78, r: 40, k: 0.7 }] });
}

/** La pileta: por el ventanal se ve el trampolín, los andariveles y los que nadan. */
function pileta() {
  const W = 290;
  const m = 112;
  const cabeza = (x, u, gorra, piel) => [pieza(join(0, blob(x - 1.6, u + 0.4, 0.7), blob(x + 1.6, u + 0.4, 0.7)), NEGRO, 13, { bevel: 0.3 }), pieza(blob(x, u + 2.6, 5, 3.4), gorra, 12, { shine: 0.6 }), pieza(blob(x, u, 4.8), piel, 10, { bevel: 2 })];
  return casa(W, '#58b8d0', 124, [
    f.sign(m - 44, m + 44, 98, 115, 'PILETA', { bg: '#1f5a9a', fg: '#ffffff', edge: '#ffe14d', cap: 12.4, seed: 22201, out: 8, lit: '#dff4ff' }),
    adentro(
      cabeza(66, 30, '#e8432f', '#f0b48a'), cabeza(100, 21, '#ffcf3a', '#8a5638'),
      // El salvavidas con patito.
      pieza(blob(148.6, 35, 0.8), NEGRO, 15), pieza(pts([151, 34], [156, 32.6], [151, 31]), '#ff8a3a', 14), pieza(join(1, blob(148, 34, 3.6), blob(140, 25, 9, 4.4)), '#ffd23f', 12, { bevel: 2, shine: 0.6 }), cabeza(138, 34, '#8a5fc0', '#e2a67c'),
      // El que se tira de bomba.
      cabeza(158, 62, '#4fae6a', '#c98a62'), pieza(blob(162.4, 52.4, 4.8, 3.8), '#e8567a', 11), pieza(join(1, blob(160, 54, 5.4, 4.6), rod(156, 52, 153, 57, 1.8)), '#c98a62', 9, { bevel: 2 }),
      liso(rect(162, 42, 188, 45, 0.8), '#f4e0b0', 9, 22203), pieza(join(0, rod(184, 12, 184, 44, 1.2), rod(176, 12, 176, 44, 1.2), ...[18, 25, 32, 39].map((u) => rod(176, u, 184, u, 0.8))), '#dfe5ee', 7, { shine: 0.8 }),
      ...[17, 26].map((u, r) => pieza(join(0, ...Array.from({ length: 20 }, (_, k) => blob(42 + k * 7.6, u + 0.7 * Math.sin(k + r), 1.7))), r ? '#e8432f' : '#ffe14d', 8)),
      { d: rect(36, 8, 190, 34, 0.6), color: (x, y) => mixColor(hex('#2f9ad8'), hex('#b8f0ff'), Math.sin(x * 0.5 + 2 * Math.sin(y * 0.7)) > 0.72 ? 0.7 : 0.1), tall: 5, bevel: 1, skin: 0.3, shine: 0.6 },
      ...[60, 112, 164].map((x) => c.hangingLamp(x, 72, 88, '#ffffff')), fondo(arch(36, 8, 188, 62, 28), '#8ad8e8', '#f4ffff', 30, 88),
    ),
    { d: ring(arch(30, 3, 194, 62, 33), arch(36, 8, 188, 62, 28)), color: painted(BLANCO, 22205, { damp: 0 }), tall: 7, bevel: 1.8, skin: 0.3, cast: 5 },
    door(218, 30, 60, '#1f5a9a', { transom: 9, trim: BLANCO, seed: 22207 }), wallLamp(244, 52, 1),
    molding(0, W, [[119, 126, 3.4]], BLANCO, { seed: 22209, cast: 4 }), plinth(0, W, 9, '#2f7a94', { seed: 22211 }), wall(0, W, 122, '#74c8dc', { seed: 22213, damp: 0.2 }), cielo(W, 22215),
  ], { lamps: [{ x: m, up: 46, r: 84, k: 0.85 }, { x: 244, up: 54, r: 24, k: 0.9 }] });
}

/** La fuente del parque, con sus chorros, el pato arriba y los arcos de rosas. */
function fuente() {
  const W = 296;
  const m = W / 2;
  const chorro = (d, r, top) => pieza(join(0, ...Array.from({ length: 10 }, (_, k) => { const p = (t) => [m + d * r * t, 58 + top * 4 * t * (1 - t) - 44 * t * t]; return rod(...p(k / 10), ...p((k + 1) / 10), 1.3 + k * 0.08); })), k(d), 10, { shine: 0.9, bevel: 1 });
  function k(d) { return d > 0 ? '#d8f6ff' : '#c0ecff'; }
  const arco = (x, i) => [
    ...Array.from({ length: 15 }, (_, j) => { const a = (j / 14) * Math.PI; return j % 2 ? [] : flor(x + 25 * Math.cos(a), 46 + 30 * Math.sin(a) - 0.1, 0.1, 5, ['#ff6a9a', '#ffffff', '#ff9a5a'][(j / 2 + i) % 3]).slice(0, 2); }),
    ...Array.from({ length: 22 }, (_, j) => { const a = (j / 21) * Math.PI; return pieza(blob(x + (25 + (j % 2 ? 3 : -2)) * Math.cos(a), 46 + (30 + (j % 2 ? 3 : -2)) * Math.sin(a), 4.4, 3.4), j % 3 ? '#4f9a4a' : '#6ab85a', 6, { bevel: 1.4 }); }),
    pieza(join(0, rod(x - 25, -2, x - 25, 48, 1.8), rod(x + 25, -2, x + 25, 48, 1.8), rod(x - 25, 22, x - 21, 40, 0.8), rod(x + 25, 22, x + 21, 40, 0.8)), '#ffffff', 5, { cast: 3 }),
  ];
  return casa(W, '#a8d8ec', FULL, [
    // El pato de bronce.
    pieza(blob(m + 6.6, 83, 0.9), NEGRO, 14), pieza(pts([m + 9, 83], [m + 15, 81], [m + 9, 79.4]), '#ff9a3a', 13), { d: join(1.4, blob(m + 6, 82, 4.4), blob(m - 1, 73, 9, 5.4), pts([m - 7, 75], [m - 14, 80], [m - 8, 70])), color: hex(ORO), tall: 11, bevel: 3, skin: 0.2, shine: 0.9, cast: 3 },
    chorro(1, 46, 26), chorro(-1, 46, 26), chorro(1, 26, 18), chorro(-1, 26, 18),
    { d: blob(m, 63, 13, 3), color: hex('#8adcf4'), tall: 9, bevel: 1, skin: 0, shine: 0.9 }, liso(pts([m - 17, 64], [m + 17, 64], [m + 7, 52], [m - 7, 52]), '#f4ead8', 8, 22301, { cast: 4 }), liso(rect(m - 5, 18, m + 5, 54, 1.4), '#e4d8c4', 7, 22303),
    { d: blob(m, 22, 54, 4), color: (x, y) => mixColor(hex('#5cc0e8'), hex('#ffffff'), Math.sin(x * 0.8 + y) > 0.75 ? 0.7 : 0.1), tall: 8, bevel: 1, skin: 0.2, shine: 0.8 }, liso(rect(m - 62, 16, m + 62, 21, 2), '#fff6e4', 10, 22305, { cast: 4 }), liso(pts([m - 58, 17], [m + 58, 17], [m + 48, -3], [m - 48, -3]), '#e8dcc8', 7, 22307, { cast: 5 }),
    arco(44, 0), arco(W - 44, 1), [44, W - 44].map((x, i) => [bush(x, 8, 17, 11, 22309 + i, { leaves: 50, size: 3.6, flowers: ['#ffd23f', '#ffffff'], blooms: 9 })]),
    copa(20, 92, 46, 30, 22313), copa(100, 100, 44, 24, 22315), copa(196, 100, 44, 24, 22317), copa(276, 92, 46, 30, 22319), f.hedge(-4, W + 4, 0, 62, { seed: 22321 }), cielo(W, 22323),
  ], { lamps: [{ x: m, up: 40, r: 78, k: 0.7 }] });
}

/** La casa de quien cuida el parque: el techo de pasto, la regadera gigante y las herramientas. */
function jardinero() {
  const W = 286;
  const m = 104;
  return casa(W, '#e8c078', 112, [
    // El techo, con pasto y flores.
    ...[24, 52, 84, 120, 152, 186].flatMap((x, i) => flor(x, 108 + (i % 2) * 3, 11 + (i % 3) * 3, 5.4, ['#ff6a9a', '#ffffff', '#ff8a3a', '#a87ae8'][i % 4])), { d: join(2, ...Array.from({ length: 13 }, (_, k) => blob(4 + k * 17.4, 106 + 3 * Math.sin(k * 1.7), 11, 7))), color: painted('#6ab84a', 22401, { damp: 0 }), tall: 9, bevel: 3, skin: 1.2, cast: 7 }, liso(rect(-2, 95, 218, 103, 1), '#a8623a', 6, 22403, { cast: 5 }),
    windowAt(48, 32, 40, 40, { trim: BLANCO, frame: '#3f8a5a', shutter: '#3f8a5a', seed: 22405 }), flowerBox(48, 22, 46, 22407, { flowers: ['#ff6a9a', '#ffd23f'] }), door(m + 14, 32, 64, '#3f8a5a', { rise: 12, trim: BLANCO, seed: 22409 }), wallLamp(m + 46, 58, 1),
    // Las herramientas, colgadas; y la carretilla.
    pieza(join(0, rod(176, 34, 176, 82, 1.2), ...[-6, -3, 0, 3, 6].map((d) => rod(176 + d, 34, 176 + d, 27, 0.7)), rod(169, 34, 183, 34, 1)), '#8a5a34', 7, { cast: 3 }), pieza(rod(192, 44, 192, 82, 1.2), '#c98d4e', 7), liso(rect(187, 26, 197, 45, 2.4), '#a8b2c0', 8, 22411, { shine: 0.6 }), pieza(rod(168, 80, 200, 80, 1), '#7a4426', 5),
    regadera(245, 74, 1.42, '#3f8fc0', 0), liso(rect(214, 68, 264, 73, 1), '#8a5a34', 7, 22413), [222, 256].map((x) => pieza(pts([x - 2, 69], [x + 2, 69], [x, 58]), '#8a5a34', 5)), ...[0, 1, 2, 3].map((i) => pieza(blob(276 + (i % 2) * 5, 96 - i * 9, 1.4, 2.4), '#8adcf4', 8, { shine: 0.9 })),
    [0, 1, 2].map((i) => flor(222 + i * 12, 16, 11 + (i % 2) * 4, 5, ['#ff6a9a', '#ffd9ec', '#a87ae8'][i])), pieza(blob(216, 5, 5.4), NEGRO, 10), liso(pts([208, 19], [258, 19], [248, 7], [218, 7]), '#e8432f', 8, 22415, { shine: 0.5, cast: 4 }), pieza(join(0, rod(250, 14, 270, 19, 1.3), rod(244, 8, 247, -1, 1.3)), '#8a5a34', 6),
    plinth(0, W, 9, '#b88a4a', { seed: 22417 }), wall(0, 214, 104, '#f4d08a', { seed: 22419, damp: 0.2 }), brickWall(0, W, 100, { seed: 22421, colors: ['#e0925a', '#e8a46c', '#d0824a'], mortar: '#f4dcb8' }), copa(262, 108, 40, 20, 22423), cielo(W, 22425),
  ], { lamps: [{ x: 48, up: 52, r: 34, k: 0.75 }, { x: m + 46, up: 60, r: 24, k: 0.9 }] });
}

/** El pasaje en diagonal: dos casitas en punta y, en el medio, la callecita que se va. */
function pasaje() {
  const W = 300;
  const casita = (x0, x1, color, borde, puerta, i) => { const x = (x0 + x1) / 2; const d = i ? 1 : -1; return [
    door(x + d * 20, 27, 56, puerta, { transom: 8, trim: BLANCO, seed: 22501 + i }), windowAt(x - d * 20, 24, 26, 36, { trim: BLANCO, frame: puerta, shutter: puerta, seed: 22503 + i }), wallLamp(x + d * 1, 66, d), f.cornice(x0, x1, 96, borde, { seed: 22505 + i }), f.balustrade(x0 + 4, x1 - 4, 105, borde, { seed: 22507 + i, h: 13, posts: 3 }), plinth(x0, x1, 9, borde, { seed: 22509 + i }), wall(x0, x1, 104, color, { seed: 22511 + i, damp: 0.2 }),
  ]; };
  return casa(W, '#a8d8ec', FULL, [
    // El farol, en la punta.
    { d: blob(150, 72, 5.4, 6.4), color: hex('#fff4c0'), tall: 14, bevel: 2, skin: 0, shine: 0.6, lit: true }, pieza(join(0, pts([143, 78], [157, 78], [150, 86]), rect(145, 64, 155, 66.4, 0.4), rod(150, 0, 150, 65, 1.5), rect(145, -2, 155, 6, 1)), '#24503f', 12, { cast: 4 }),
    casita(0, 106, '#f49a7a', '#fff6e4', '#3a5aa0', 0), casita(194, W, '#8ac8a0', '#fff6e4', '#a8342f', 1), pot(98, 22521, { flowers: ['#ffd23f'] }), pot(202, 22523, { flowers: ['#ff6a9a'] }),
    // Las paredes que se van, con sus ventanitas, y la callecita de adoquines.
    ...[[1, 114, 20, 78], [1, 126, 26, 66], [-1, 186, 20, 78], [-1, 174, 26, 66]].map(([, x, a, b], i) => pieza(rect(x - 2.6, a + 14, x + 2.6, b - 8, 0.4), ['#7a4a8a', '#2f6a8a'][i % 2], 4)), liso(pts([104, 100], [134, 74], [134, 22], [104, -3]), '#e8c05a', 3, 22513), liso(pts([196, 100], [166, 74], [166, 22], [196, -3]), '#c090d0', 3, 22515),
    { d: pts([104, -3], [196, -3], [166, 24], [134, 24]), color: (x, y) => mixColor(hex('#a8a0a8'), hex('#7a7280'), (Math.floor((H - y) / 4) + Math.floor((x - 150) / (4 + (24 - (H - y)) * 0.18))) % 2 ? 0.7 : 0.1), tall: 1, bevel: 0.6, skin: 0.6 },
    liso(rect(140, 22, 160, 52, 0.6), '#f0803a', 1.6, 22517), copa(150, 62, 22, 18, 22519), cielo(W, 22525),
  ], { lamps: [{ x: 150, up: 72, r: 46, k: 1 }, { x: 52, up: 68, r: 20, k: 0.8 }, { x: 248, up: 68, r: 20, k: 0.8 }] });
}

/** Los chalets mellizos: iguales, pero uno al revés del otro. */
function mellizos() {
  const W = 304;
  const uno = (m, d, color, techo, puerta, i) => [
    pieza(f.star(m, 104, 5), BLANCO, 8), windowAt(m, 72, 22, 22, { trim: BLANCO, frame: puerta, seed: 22601 + i }), liso(join(0, rod(m - 66, 66, m, 131, 3.4), rod(m + 66, 66, m, 131, 3.4)), BLANCO, 8, 22603 + i, { cast: 6 }), f.chimney(m + d * 40, 96, 26),
    { d: join(0, pts([m - 70, 62], [m - 62, 62], [m + 2, 130], [m, 137]), pts([m + 70, 62], [m + 62, 62], [m - 2, 130], [m, 137])), color: painted(techo, 22605 + i, { damp: 0 }), tall: 6, bevel: 2, skin: 0.6, cast: 6 },
    door(m + d * 32, 30, 54, puerta, { rise: 10, trim: BLANCO, seed: 22607 + i }), windowAt(m - d * 24, 20, 44, 34, { trim: BLANCO, frame: puerta, shutter: puerta, seed: 22609 + i }), flowerBox(m - d * 24, 11, 48, 22611 + i, { flowers: i ? ['#ff6a9a', '#ffffff'] : ['#ffd23f', '#ffffff'] }), wallLamp(m + d * 54, 44, d),
    { d: pts([m - 62, 62], [m + 62, 62], [m, 131]), color: wood(lighter(color, 0.2), 22613 + i, { across: true }), tall: 2.6, bevel: 1, skin: 0.4 }, wall(m - 62, m + 62, 64, color, { seed: 22615 + i, damp: 0.2 }), plinth(m - 62, m + 62, 8, techo, { seed: 22617 + i }),
  ];
  return casa(W, '#a8d8ec', FULL, [
    // El gato, justo en el medio.
    f.cat(152, 28, { color: '#4a4452', dir: 1, s: 0.8, stripes: false }), f.fence(138, 166, { low: 16, top: 27, color: '#d8a06a', seed: 22619 }),
    uno(74, -1, '#f8d078', '#c84a3a', '#3f7a5a', 0), uno(230, 1, '#8ab8e8', '#3a5a9a', '#c84a3a', 1), copa(152, 74, 26, 34, 22621), bush(152, 20, 18, 26, 22623, { leaves: 50, size: 4 }), cielo(W, 22625),
  ], { lamps: [{ x: 98, up: 38, r: 30, k: 0.7 }, { x: 206, up: 38, r: 30, k: 0.7 }] });
}

/** El palomar: una torre llena de agujeros, y en cada uno una paloma que mira. */
function palomar() {
  const W = 280;
  const m = 206;
  const asoma = (x, u, d, i) => [pieza(blob(x + d * 1.2, u + 0.8, 0.8), NEGRO, 13, { bevel: 0.3 }), pieza(pts([x + d * 3, u + 1], [x + d * 6, u - 0.4], [x + d * 3, u - 1.4]), '#f2b62e', 13), pieza(blob(x, u, 3.6), ['#8a94a8', '#e8e4ea', '#a87a5a'][i % 3], 11, { bevel: 1.6 }), pieza(blob(x - d * 0.6, u - 4.4, 4.6, 3), ['#7a849a', '#d8d4dc', '#8a624a'][i % 3], 10)];
  return casa(W, '#d86a5a', 100, [
    { d: pts([m - 46, 108], [m + 46, 108], [m, 134]), color: (x, y) => mixColor(hex('#3f7a9a'), hex('#8ac8e0'), Math.sin((H - y) * 1.5) > 0.4 ? 0.4 : 0), tall: 9, bevel: 2, skin: 0.5, cast: 7 },
    [64, 82, 98].flatMap((u, r) => [-24, -8, 8, 24].map((dx, k) => { const i = r * 4 + k; const x = m + dx; return [hash(i, 1, 22701) > 0.25 ? asoma(x, u, k < 2 ? 1 : -1, i) : [], pieza(blob(x, u, 6), '#3a2a3a', 7, { bevel: 0.6 }), pieza(blob(x, u, 7.6), BLANCO, 6, { bevel: 1.2 }), pieza(rect(x - 6, u - 8.8, x + 6, u - 7, 0.4), '#a8623a', 9)]; })),
    liso(rect(m - 40, 52, m + 40, 110, 1), '#ffe0a0', 5, 22703, { cast: 5 }), door(m, 34, 48, '#3f7a9a', { leaves: 2, trim: BLANCO, seed: 22705 }),
    // La casa; a la izquierda queda pared.
    windowAt(120, 24, 34, 42, { trim: BLANCO, frame: '#3f7a9a', shutter: '#3f7a9a', seed: 22707 }), wallLamp(82, 62, 1), paloma(40, 103, 0.9, 1, '#e8e4ea'), paloma(68, 103, 0.9, -1), paloma(118, 103, 0.8, 1, '#a87a5a'),
    molding(0, W, [[96, 103, 3.4]], BLANCO, { seed: 22709, cast: 4 }), plinth(0, W, 9, '#a84a40', { seed: 22711 }), wall(0, W, 99, '#f08a78', { seed: 22713, damp: 0.2 }), cielo(W, 22715),
  ], { lamps: [{ x: m, up: 82, r: 52, k: 0.7 }, { x: 82, up: 64, r: 24, k: 0.9 }] });
}

/** La casa del árbol: la cabaña entre las ramas, la escalera y la cubierta que se hamaca. */
function casaArbol() {
  const W = 292;
  const m = 146;
  return casa(W, '#a8d8ec', FULL, [
    // La bandera y la cabaña.
    pieza(pts([m + 25, 137], [m + 25, 126], [m + 44, 131]), '#e8432f', 12), pieza(rod(m + 24, 112, m + 24, 138, 0.9), '#ffffff', 10), { d: pts([m - 48, 104], [m + 48, 104], [m + 36, 124], [m - 36, 124]), color: wood('#d8603a', 22801, { across: true }), tall: 13, bevel: 2, skin: 0.5, cast: 6 },
    adentro(f.cat(m - 20, 72, { color: '#e89a4a', dir: 1, s: 0.7 }), fondo(rect(m - 31, 71, m - 9, 95, 0.6), '#ffb84a', '#fff0b0', 70, 95)), { d: ring(rect(m - 34, 68, m - 6, 98, 1), rect(m - 31, 71, m - 9, 95, 0.6)), color: hex('#ffffff'), tall: 13, bevel: 1, skin: 0.3 }, door(m + 16, 22, 34, '#3f8fc0', { trim: BLANCO, seed: 22803 }).flat(9).map((p) => ({ ...p, d: sube(p.d, 60), ...(typeof p.color === 'function' ? { color: (x, y, d) => p.color(x, y + 60, d) } : {}), ...(p.h ? { h: (x, y, d) => p.h(x, y + 60, d) } : {}) })),
    { d: rect(m - 42, 60, m + 42, 106, 1), color: wood('#d8a05a', 22805, { across: true }), tall: 9, bevel: 1.6, skin: 0.6, cast: 5 }, liso(rect(m - 54, 54, m + 54, 60, 1), '#8a5a34', 12, 22807, { cast: 6 }), pieza(join(0, ...[-50, -44, 44, 50].map((d) => rod(m + d, 60, m + d, 74, 1)), rod(m - 54, 74, m - 42, 74, 1.1), rod(m + 42, 74, m + 54, 74, 1.1)), '#a8703a', 11),
    // La escalera y la cubierta colgada.
    pieza(join(0, rod(m - 36, -2, m - 32, 55, 1.3), rod(m - 22, -2, m - 20, 55, 1.3), ...[6, 15, 24, 33, 42].map((u) => rod(m - 36, u, m - 21, u, 1.1))), '#c98d4e', 12, { cast: 3 }), c.tire(m + 78, 22, 10), pieza(rod(m + 78, 32, m + 78, 84, 0.8), '#e8d0a0', 9),
    // El tronco y la copa.
    { d: join(5, pts([m - 14, -3], [m + 16, -3], [m + 9, 70], [m - 8, 70]), rod(m, 50, m - 60, 92, 5), rod(m + 2, 52, m + 80, 88, 5), blob(m - 18, 0, 10, 5), blob(m + 20, 0, 11, 5)), color: painted('#9a6236', 22809, { damp: 0 }), tall: 6, bevel: 4, skin: 1.2, cast: 5 },
    copa(m - 76, 100, 44, 28, 22811, { flowers: ['#ffd23f'], blooms: 6 }), copa(m + 78, 100, 44, 28, 22813, { flowers: ['#ffd23f'], blooms: 6 }), copa(m, 118, 60, 22, 22815),
    f.fence(0, W, { low: 15, top: 36, color: '#e8b070', seed: 22817, posts: 4 }), f.hedge(-4, W + 4, 0, 46, { seed: 22819 }), cielo(W, 22821),
  ], { lamps: [{ x: m - 20, up: 82, r: 40, k: 0.9 }] });
}
/** La misma forma, `k` más arriba. */
function sube(d, k) {
  const out = (x, y) => d(x, y + k);
  return d.in ? Object.assign(out, { in: [d.in[0], d.in[1] - k, d.in[2], d.in[3] - k], far: d.far }) : out;
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };

/** Semillas: los sobres con su flor, las regaderas y los plantines. */
const semillas = () => local({
  ...BASE, w: 206, wall: '#b8d890', seed: 22840, name: 'SEMILLAS', board: { bg: '#3f7a3a', fg: '#fff4c0', edge: '#ffd23f', cap: 11.6, lit: '#f4ffc0' }, stripes: ['#5a9a4a', BLANCO], front: '#7a4a2a', back: '#fffbe8',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); return adentro(
    [0.09, 0.26, 0.43, 0.6, 0.77, 0.93].map((k, i) => { const x = X(k); return [flor(x, u0 + 37, 9, 4.6, ['#ff6a9a', '#ff8a3a', '#a87ae8', '#ffffff', '#e8432f', '#5aa8e8'][i]), liso(rect(x - 7.4, u0 + 33, x + 7.4, u0 + 55, 0.8), ['#ffe9a8', '#c8e8f8', '#ffd8e8', '#7ac08a', '#fff4d8', '#ffe0b0'][i], 5, 22841 + i, { cast: 2 })]; }), c.board(x0, x1, u0 + 33, '#8a5a34'),
    regadera(X(0.16), u0, 1.1, '#e8432f', 1), regadera(X(0.78), u0, 1.1, '#ffcf3a', 2), [0.42, 0.53].map((k, i) => [flor(X(k), u0 + 8, 13 - i * 3, 5, i ? '#ff8a3a' : '#ff6a9a'), liso(pts([X(k) - 6, u0 + 9], [X(k) + 6, u0 + 9], [X(k) + 4.4, u0], [X(k) - 4.4, u0]), '#d8703a', 8, 22851 + i)]),
  ); },
});
/** Bolitas de vidrio: frascos llenos y una enorme. */
const bolitas = () => local({
  ...BASE, w: 200, wall: '#c8a8e8', seed: 22860, name: 'BOLITAS', board: { bg: '#5a3a9a', fg: '#ffffff', edge: '#8af0e0', cap: 12.4, lit: BLANCO }, stripes: ['#5a3a9a', '#8af0e0'], front: '#4a2f7a', back: '#f4f0ff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.5);
    const bolita = (x, u, r, a, b, i) => ({ d: blob(x, u, r), color: (px, y) => { const [dx, dy] = [(px - x) / r, (H - y - u) / r]; if (Math.hypot(dx + 0.36, dy - 0.4) < 0.2) return hex(BLANCO); return Math.abs(Math.sin(dx * 2.4 + 1.6 * Math.sin(dy * 2.6 + i))) < 0.42 ? hex(b) : hex(a); }, tall: 9, bevel: r * 0.6, skin: 0, shine: 1, cast: 2 });
    const frasco = (x, i) => [liso(rect(x - 8, u0 + 55, x + 8, u0 + 60, 1), VIVOS[i * 2], 10, 22861 + i), ...Array.from({ length: 12 }, (_, k) => bolita(x - 6 + (k % 4) * 4 + (Math.floor(k / 4) % 2) * 0.6, u0 + 37.4 + Math.floor(k / 4) * 5, 2.5, VIVOS[(k * 3 + i) % 8], BLANCO, k)), { d: rect(x - 9.6, u0 + 34, x + 9.6, u0 + 56, 2.4), color: hex('#d8f0f8'), tall: 4, bevel: 1.6, skin: 0, shine: 0.8 }];
    return adentro(bolita(m, u0 + 26, 22, '#3fa8d8', '#ffe14d', 1), liso(rect(m - 14, u0, m + 14, u0 + 5, 1), '#8a5a34', 8, 22869), frasco(X(0.1), 0), frasco(X(0.9), 1), c.board(X(0), X(0.21), u0 + 34, '#8a5a34'), c.board(X(0.79), X(1), u0 + 34, '#8a5a34'), bolita(X(0.08), u0 + 8, 8, '#e8432f', '#ffcf3a', 2), bolita(X(0.21), u0 + 6, 6, '#4fae6a', BLANCO, 3), bolita(X(0.92), u0 + 8, 8, '#8a5fc0', '#ff9ad0', 4), bolita(X(0.8), u0 + 6, 6, '#ff8a3a', '#5a2a1a', 5)); },
});
/** Paletas y raquetas. */
const paletas = () => local({
  ...BASE, w: 202, wall: '#f4c06a', seed: 22880, name: 'PALETAS', board: { bg: '#1f6a5a', fg: '#ffffff', edge: '#d8f04a', cap: 12.4, lit: '#f0ffb0' }, stripes: ['#1f8a6a', BLANCO], front: '#1f5a4a', back: '#f4fff0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const pelota = (x, u, r) => ({ d: blob(x, u, r), color: (px, y) => (Math.abs(Math.hypot(px - x - r * 1.1, H - y - u) - r) < 0.5 || Math.abs(Math.hypot(px - x + r * 1.1, H - y - u) - r) < 0.5 ? hex(BLANCO) : hex('#d8f04a')), tall: 9, bevel: r * 0.5, skin: 0.4, cast: 2 });
    const raqueta = (x, u, color) => [{ d: ring(blob(x, u + 43, 12, 15), blob(x, u + 43, 9.6, 12.6)), color: hex(color), tall: 9, bevel: 1.2, skin: 0, shine: 0.7, cast: 3 }, { d: blob(x, u + 43, 10, 13), color: (px, y) => (Math.min(Math.abs(Math.sin(px * 1.1)), Math.abs(Math.sin(y * 1.1))) < 0.24 ? hex('#8a8aa0') : hex('#ffffff')), tall: 4, bevel: 0.4, skin: 0 }, pieza(rect(x - 1.8, u, x + 1.8, u + 18, 0.8), NEGRO, 9), pieza(join(0, rod(x, u + 16, x - 6, u + 32, 1.1), rod(x, u + 16, x + 6, u + 32, 1.1)), color, 8)];
    const pala = (x, u, color, i) => [liso(rect(x - 2, u, x + 2, u + 10, 0.8), '#c98d4e', 8, 22881 + i), liso(blob(x, u + 18, 9, 10), color, 9, 22885 + i, { shine: 0.4, cast: 3 })];
    return adentro(raqueta(X(0.12), u0 + 1, '#e8432f'), raqueta(X(0.33), u0 + 1, '#3f8fc0'), pala(X(0.56), u0 + 30, '#e8432f', 0), pala(X(0.74), u0 + 30, '#3f6fc8', 1), pala(X(0.92), u0 + 30, '#4fae6a', 2), c.board(X(0.46), X(1), u0 + 30, '#8a5a34'), ...[0.53, 0.65, 0.77, 0.89].map((k) => pelota(X(k), u0 + 6, 5.6)), ...[0.59, 0.71, 0.83].map((k) => pelota(X(k), u0 + 16, 5.6))); },
});
/** Inflables para la pileta: el flamenco, el salvavidas y la colchoneta. */
const inflables = () => local({
  ...BASE, w: 208, wall: '#8ad8f0', seed: 22900, name: 'INFLABLES', board: { bg: '#ff6a9a', fg: '#ffffff', edge: '#ffe14d', cap: 11.4, lit: BLANCO }, stripes: ['#ff6a9a', '#ffffff'], front: '#2f7ab8', back: '#f0fbff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.5);
    const aro = (x, u, r, a, b) => ({ d: ring(blob(x, u, r), blob(x, u, r * 0.5)), color: (px, y) => (Math.sin(Math.atan2(H - y - u, px - x) * 4) > 0 ? hex(a) : hex(b)), tall: 9, bevel: r * 0.24, skin: 0, shine: 0.9, cast: 3 });
    return adentro(
      // El flamenco.
      pieza(blob(m + 7, u0 + 51, 1), NEGRO, 14), pieza(pts([m + 11, u0 + 53], [m + 19, u0 + 46], [m + 11, u0 + 47]), NEGRO, 12), { d: join(1.6, blob(m + 8, u0 + 50, 5.4), rod(m + 6, u0 + 50, m - 2, u0 + 42, 3), rod(m - 2, u0 + 42, m + 6, u0 + 28, 3.2), rod(m + 6, u0 + 28, m + 8, u0 + 14, 3.6)), color: hex('#ff8ab8'), tall: 11, bevel: 3, skin: 0, shine: 0.9, cast: 3 }, { d: join(2, blob(m, u0 + 9, 26, 9), pts([m - 18, u0 + 12], [m - 32, u0 + 24], [m - 26, u0 + 6])), color: hex('#ff9ac4'), tall: 8, bevel: 5, skin: 0, shine: 0.9, cast: 3 },
      aro(X(0.12), u0 + 46, 13, '#e8432f', BLANCO), aro(X(0.88), u0 + 46, 13, '#3f8fc0', '#ffe14d'), c.beachBall(X(0.12), u0 + 13, 13, ['#e8432f', '#ffe14d', '#3f8fc0', '#ffffff']),
      { d: join(0, ...[0, 1, 2, 3].map((k) => rect(X(0.88) - 14 + k * 7, u0, X(0.88) - 7.6 + k * 7, u0 + 28, 3))), color: (x) => (Math.floor((x - X(0.88) + 14) / 7) % 2 ? hex('#ffe14d') : hex('#4fc0a0')), tall: 8, bevel: 3, skin: 0, shine: 0.9, cast: 2 },
    ); },
});
/** Historietas: tapas con héroes inventados (un perro con capa) y globitos. */
const historietas = () => local({
  ...BASE, w: 210, wall: '#ffb0a0', seed: 22920, name: 'HISTORIETAS', board: { bg: '#ffe14d', fg: '#d8342f', edge: '#24202c', cap: 10.6, lit: '#fff8c0' }, stripes: ['#d8342f', '#ffe14d'], front: '#2f3a8a', back: '#fffdf0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const tapa = (x, u, s, bg, capa, pelo) => [pieza(join(0, blob(x - 2 * s, u + 18.6 * s, 0.8 * s), blob(x + 2 * s, u + 18.6 * s, 0.8 * s), blob(x, u + 16 * s, 1.3 * s)), NEGRO, 14, { bevel: 0.3 }), pieza(join(0, blob(x - 5.2 * s, u + 19 * s, 2 * s, 4 * s), blob(x + 5.2 * s, u + 19 * s, 2 * s, 4 * s)), pelo, 12), pieza(blob(x, u + 18 * s, 5.2 * s), pelo, 11, { bevel: 1.6 }), pieza(pts([x - 4 * s, u + 13 * s], [x + 4 * s, u + 13 * s], [x + 11 * s, u + 3 * s], [x - 11 * s, u + 3 * s]), capa, 9), { d: rect(x - 12 * s, u, x + 12 * s, u + 33 * s, 0.8), color: (px, y) => (Math.sin(Math.atan2(H - y - u - 14 * s, px - x) * 12) > 0 ? hex(bg) : mixColor(hex(bg), hex(BLANCO), 0.45)), tall: 6, bevel: 1, skin: 0, cast: 2 }, pieza(rect(x - 9 * s, u + 26 * s, x + 9 * s, u + 30 * s, 0.4), BLANCO, 8)];
    return adentro(tapa(X(0.5), u0 + 3, 1.6, '#3f8fc0', '#e8432f', '#c98d4e'), [0.12, 0.88].map((k, i) => tapa(X(k), u0 + 34, 0.78, ['#4fae6a', '#e8567a'][i], ['#8a5fc0', '#ffcf3a'][i], ['#f4ead8', '#6a4a3a'][i])), c.board(X(0), X(0.24), u0 + 33.6, '#2f3a8a'), c.board(X(0.76), X(1), u0 + 33.6, '#2f3a8a'), [0.12, 0.88].map((k, i) => tapa(X(k), u0 + 1, 0.86, ['#ff8a3a', '#8a5fc0'][i], ['#3f8fc0', '#4fae6a'][i], ['#5a5460', '#e8b060'][i]))); },
});
/** Panqueques: la pila con dulce de leche y uno que vuela. */
const panqueques = () => local({
  ...BASE, w: 210, wall: '#ffd8a0', seed: 22940, name: 'PANQUEQUES', board: { bg: '#8a3a24', fg: '#ffe9b0', edge: '#ffffff', cap: 10.6, lit: '#fff0b0' }, stripes: ['#c8602f', '#fff4d8'], front: '#7a3a24', back: '#fff6e0', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); const m = X(0.36);
    const p = X(0.8);
    return adentro(
      ...[-8, 0, 8].map((d, i) => pieza(blob(m + d, u0 + 45 + (i === 1 ? 2 : 0), 3.4), '#e8324a', 13, { shine: 0.8 })), { d: join(1.4, blob(m, u0 + 40, 20, 4), rod(m - 14, u0 + 39, m - 15, u0 + 26, 2.4), rod(m + 4, u0 + 38, m + 5, u0 + 20, 2.6), rod(m + 16, u0 + 39, m + 16.6, u0 + 30, 2.2)), color: hex('#b8682a'), tall: 12, bevel: 2, skin: 0, shine: 1 },
      ...[0, 1, 2, 3, 4, 5].map((k) => liso(rect(m - 24 + (k % 2), u0 + 6 + k * 5.4, m + 24 - ((k + 1) % 2), u0 + 11.8 + k * 5.4, 2.6), k % 2 ? '#e8a850' : '#f4c878', 8, 22941 + k, { bevel: 2.4 })), liso(rect(m - 31, u0 + 2, m + 31, u0 + 6, 2), BLANCO, 9, 22949, { shine: 0.7 }),
      // La sartén, con el panqueque en el aire.
      liso(rect(p - 14, u0 + 44, p + 14, u0 + 48, 2), '#f4c878', 10, 22951, { bevel: 1.8 }), ...[-9, 9].map((d) => pieza(join(0, rod(p + d, u0 + 32, p + d, u0 + 39, 0.6)), '#c8602f', 5)), pieza(rod(p + 14, u0 + 25, p + 27, u0 + 29, 1.8), '#8a3a24', 9), liso(pts([p - 16, u0 + 28], [p + 16, u0 + 28], [p + 13, u0 + 21], [p - 13, u0 + 21]), '#4a4654', 9, 22953, { shine: 0.6 }), c.board(X(0.64), X(1), u0 + 20, '#8a5a34'), c.row(X(0.64), X(1), u0, [c.jar(['#b8682a', '#c87a3a'], '#ffffff'), c.jar(['#e8324a', '#c8203a'], '#ffffff')], 22955),
    ); },
});
/** Gorras y viseras para el sol. */
const gorras = () => local({
  ...BASE, w: 200, wall: '#90c8e8', seed: 22960, name: 'GORRAS', board: { bg: '#24386a', fg: '#ffe14d', edge: '#ff7a3a', cap: 12.6, lit: '#fff0a0' }, stripes: ['#24386a', '#ff7a3a'], front: '#24386a', back: '#fbf8f0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const gorra = (x, u, s, a, b, i) => [pieza(f.star(x - 1 * s, u + 7 * s, 2.6 * s), b, 12, { bevel: 0.6 }), pieza(blob(x - 1 * s, u + 13.6 * s, 1.4 * s), b, 11), liso(join(0.6, rect(x + 3 * s, u, x + 17 * s, u + 3 * s, 1.4 * s)), b, 10, 22961 + i, { shine: 0.3 }), liso(arch(x - 11 * s, u, x + 9 * s, u + 3 * s, 10.6 * s), a, 8, 22971 + i, { bevel: 3 * s, cast: 2 })];
    return adentro(...[[0.12, 45], [0.42, 45], [0.72, 45], [0.12, 23], [0.42, 23], [0.72, 23], [0.12, 1], [0.42, 1], [0.72, 1]].map(([k, u], i) => gorra(X(k) + 3, u0 + u, 1.04, VIVOS[(i * 3) % 8], [BLANCO, '#ffe14d', '#24386a'][(i + Math.floor(i / 3)) % 3], i)), c.board(x0, x1, u0 + 44.6, '#c98d4e'), c.board(x0, x1, u0 + 22.6, '#c98d4e')); },
});

// ================================================================== murales

/** El hornero y su casita de barro. */
function paredonHornero() {
  const W = 252;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 23001 + i));
  return casa(W, '#f4c04a', top, [
    P(blob(151, 60, 1.6), NEGRO, 0), P(pts([157, 60], [168, 56], [157, 55]), '#5a3a2a', 1), P(blob(150, 58, 9), '#c87a3a', 2), P(blob(149, 46, 7, 5), '#fff0d8', 3), P(blob(136, 42, 13, 7), '#a85a2a', 4), P(join(2, blob(142, 43, 17, 11), pts([128, 42], [104, 34], [108, 46])), '#c87a3a', 5), P(join(0, rod(142, 34, 140, 25, 1.1), rod(150, 34, 150, 25, 1.1)), '#5a3a2a', 6),
    P(join(1, blob(72, 42, 9, 13), blob(80, 38, 7, 10)), '#4a2a1a', 7), P(join(3, blob(66, 46, 30, 25), blob(66, 30, 32, 12)), '#a8683a', 8), P(join(0, ...Array.from({ length: 9 }, (_, k) => rod(42 + k * 6, 62 - Math.abs(k - 4) * 3, 46 + k * 6, 60 - Math.abs(k - 4) * 3, 0.8))), '#d89a5a', 9),
    P(join(1, rod(6, 20, 200, 24, 3.4), rod(180, 24, 236, 50, 2.6), rod(196, 24, 240, 16, 2)), '#7a4a2a', 10), ...[[206, 48], [226, 58], [240, 44], [222, 26], [240, 24], [186, 38], [16, 32], [24, 12]].map(([x, u], i) => P(blob(x, u, 9, 5), i % 2 ? '#4fae5a' : '#7ac84a', 11 + i)),
    P(blob(212, 78, 11), '#fff4b0', 20), pintado(rect(0, -3, W, 7, 0), '#4f9a5a', 23025), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 23027, { cast: 4 }), wall(0, W, top, '#ffd06a', { seed: 23029, rough: 0.8 }),
  ]);
}
/** El picnic: el mantel a cuadros, la canasta y las hormigas que se llevan la torta. */
function paredonPicnic() {
  const W = 254;
  const top = 95;
  const P = (d, color, i) => firme(pintado(d, color, 23041 + i));
  const hormiga = (x, u, i) => [P(join(0, blob(x, u, 3.4, 2.6), blob(x + 5, u + 0.6, 2.4), blob(x - 5.4, u + 0.4, 4, 3)), '#6a2a2a', 20 + i), P(join(0, ...[-3, 0, 3].flatMap((d) => [rod(x + d, u, x + d * 1.7 - 1, u - 5.4, 0.5)]), rod(x + 6, u + 2, x + 9, u + 6, 0.5)), '#6a2a2a', 30 + i)];
  return casa(W, '#7ac8a0', top, [
    P(blob(200, 65, 3.2), '#e8324a', 0), P(join(1, blob(188, 57, 4, 5), blob(200, 59, 5, 4), blob(212, 57, 4, 5)), '#fff6ea', 1), P(pts([178, 57], [222, 57], [218, 36], [182, 36]), '#f4a0b8', 2), P(rect(180, 44, 220, 48, 0.4), '#fff6ea', 3), ...[180, 200, 220].flatMap((x, i) => hormiga(x, 30, i)),
    { ...P(pts([24, 30], [150, 30], [166, 6], [8, 6]), '#ffffff', 4), color: (x, y) => ((Math.floor(x / 10) + Math.floor((H - y) / 6)) % 2 ? hex('#e8483a') : hex('#fff4ec')) },
    P(ring(blob(66, 50, 20, 24), blob(66, 50, 16.4, 20)), '#8a5a2a', 5), P(rect(42, 46, 90, 51, 1.4), '#a8703a', 6), firme({ ...pintado(pts([42, 48], [90, 48], [84, 24], [48, 24]), '#d8a05a', 23048), color: (x, y) => mixColor(hex('#d8a05a'), hex('#8a5a2a'), (Math.floor(x / 5) + Math.floor(y / 4)) % 2 ? 0.45 : 0) }),
    P(join(0, rod(116, 44, 116, 52, 2)), '#ffffff', 7), P(join(1, rect(108, 22, 124, 40, 3), rect(112, 38, 120, 46, 1)), '#ff9a3a', 8), P(blob(140, 26, 7), '#e8324a', 9), P(rod(140, 32, 142, 38, 0.9), '#4a8a3a', 10),
    P(join(3, blob(40, 82, 15, 5), blob(54, 84, 11, 6)), '#ffffff', 11), P(join(3, blob(140, 78, 14, 5), blob(152, 81, 10, 5)), '#ffffff', 12), P(blob(232, 80, 10), '#fff0a0', 13),
    pintado(rect(0, -3, W, 22, 0), '#5ab05a', 23063), tabla(-1, top - 1, W + 1, top + 4, '#ffffff', 23065, { cast: 4 }), wall(0, W, top, '#8ad8e8', { seed: 23067, rough: 0.8 }),
  ]);
}
/** El paredón del vivero, con lugar para una cartelera. */
function paredonVivero() {
  const W = 206;
  return casa(W, '#c8d8a0', 100, [
    molding(0, W, [[95, 101, 3]], BLANCO, { seed: 23081, cast: 4 }), flor(12, 0, 26, 6, '#ff6a9a'), flor(22, 0, 18, 5.4, '#ffd23f'), bush(18, 5, 16, 8, 23083, { leaves: 40, size: 3 }), bush(W - 16, 6, 16, 9, 23085, { leaves: 40, size: 3, flowers: ['#ffffff'], blooms: 5 }),
    { ...plinth(0, W, 8, '#7a9a5a', { seed: 23087 }), soft: true }, brickWall(0, W, 100, { seed: 23089, colors: ['#c8dca0', '#d4e4b0', '#bcd090'], mortar: '#f0f4d8' }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El merendero: tazones de chocolate, medialunas y banderines. */
const esquinaMerendero = () => esquina({
  side: 'left', wall: '#f4a8a0', trim: '#fff6e4', front: '#8a2f3a', name: 'MERENDERO', board: { bg: '#8a2f3a', fg: '#ffe9b0', edge: BLANCO, cap: 10.4, lit: '#fff0b0' }, stripes: ['#e8566a', '#fff6e4'], back: '#ffecc8', lit: '#ffc878', seed: 23100,
  above: [f.cornice(0, 196, 121, '#fff6e4', { seed: 23101 })].flat(9),
  goods: (x0, x1, u0) => adentro(
    [0.27, 0.73].map((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 46, u0 + 62, '#e8566a')),
    [0.22, 0.78].map((k, i) => { const x = lerp(x0, x1, k); return [{ d: join(1.4, blob(x - 3, u0 + 33, 3.4), blob(x + 2.6, u0 + 34, 4)), color: hex(BLANCO), tall: 10, bevel: 2, skin: 0.3 }, liso(pts([x - 9, u0 + 32], [x + 9, u0 + 32], [x + 6, u0 + 20], [x - 6, u0 + 20]), VIVOS[i * 3 + 1], 9, 23103 + i, { shine: 0.7 }), { d: ring(blob(x + 9, u0 + 26, 4.6), blob(x + 9, u0 + 26, 2.6)), color: hex(VIVOS[i * 3 + 1]), tall: 8, bevel: 0.8, skin: 0 }]; }),
    c.pastries(lerp(x0, x1, 0.38), lerp(x0, x1, 0.62), u0 + 20, 23107), c.board(x0, x1, u0 + 20, '#c98d4e'), [0.2, 0.5, 0.8].map((k) => c.chair(lerp(x0, x1, k), u0 - 1, 0.62, '#a8623a')),
  ),
});
/** El copetín del parque: sifón, aceitunas, quesitos y maníes. */
const esquinaCopetin = () => esquina({
  side: 'right', wall: '#a8d0a0', trim: '#fff6e4', front: '#2f5a4a', name: 'COPETÍN', board: { bg: '#2f5a4a', fg: '#ffffff', edge: '#ffcf4a', cap: 10.4, lit: BLANCO }, stripes: ['#3f8a6a', BLANCO], back: '#fffaf0', lit: '#ffe8b0', seed: 23120,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fff6e4', { seed: 23121, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k); return adentro(
    // El sifón.
    pieza(join(0.6, rod(X(0.2), u0 + 47, X(0.2), u0 + 52, 2.6), rod(X(0.2), u0 + 51, X(0.2) + 9, u0 + 49, 1.4), rod(X(0.2), u0 + 53, X(0.2) - 8, u0 + 50, 1)), '#dfe5ee', 11, { shine: 0.9 }), { d: join(3, rect(X(0.2) - 9, u0 + 14, X(0.2) + 9, u0 + 38, 4), rect(X(0.2) - 3.6, u0 + 36, X(0.2) + 3.6, u0 + 47, 1)), color: hex('#5ab8d8'), tall: 9, bevel: 4, skin: 0, shine: 1, cast: 3 },
    // La tabla: aceitunas pinchadas, quesitos y maníes.
    ...[0, 1, 2].map((i) => { const x = X(0.46) + i * 9; return [pieza(blob(x, u0 + 33, 1.2), '#e8432f', 12), pieza(blob(x, u0 + 33, 3.6, 3), '#7a9a3a', 10, { shine: 0.7 }), liso(rect(x - 3.8, u0 + 21, x + 3.8, u0 + 29, 0.8), '#ffd25a', 9, 23123 + i), pieza(rod(x, u0 + 20, x, u0 + 40, 0.5), '#c98d4e', 8)]; }), ...Array.from({ length: 9 }, (_, i) => pieza(blob(X(0.86) - 7 + (i % 5) * 3.6, u0 + 27 + Math.floor(i / 5) * 3, 2.2, 1.7), '#d8984a', 10)), liso(pts([X(0.86) - 11, u0 + 27], [X(0.86) + 11, u0 + 27], [X(0.86) + 6, u0 + 19], [X(0.86) - 6, u0 + 19]), '#e8566a', 9, 23127),
    c.board(x0, x1, u0 + 14, '#8a5a34', 2.6), [0.14, 0.5, 0.86].map((k) => pieza(rect(X(k) - 2, u0, X(k) + 2, u0 + 12, 0.4), '#8a5a34', 6)),
    banderines(x0, u0 + 60, x1, u0 + 60, 9, 2, 4, 0.7),
  ); },
});

export const CHACABUCO = {
  'autopista-canchita': autopista,
  natatorio: pileta,
  'fuente-pato': fuente,
  'casa-regadera': jardinero,
  'pasaje-diagonal': pasaje,
  'chalet-mellizos': mellizos,
  palomar,
  'casa-arbol': casaArbol,
  semillas,
  bolitas,
  paletas,
  inflables,
  historietas,
  panqueques,
  gorras,
  'paredon-hornero': paredonHornero,
  'paredon-picnic': paredonPicnic,
  'paredon-vivero': paredonVivero,
  'esquina-merendero': esquinaMerendero,
  'esquina-copetin': esquinaCopetin,
};
