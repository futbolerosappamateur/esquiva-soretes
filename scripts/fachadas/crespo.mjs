// Las casas de Villa Crespo: el taller con el auto en el elevador, la de la campera gigante, la de los claveles y el
// piano, la de la nube, la de los girasoles, la del cohete en la terraza, la del elefante y la de las persianas de
// colores; los negocios, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, fondo, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, molding, painted, plinth, pot, rect, ring, rod, wall, wallLamp, windowAt } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de'];
const VIVOS = ['#e8432f', '#3f8fc0', '#ffcf3a', '#4fae6a', '#8a5fc0', '#ff8a3a', '#e8567a', '#3fa8a0'];
const copa = (x, u, rx, ry, seed, more = {}) => bush(x, u, rx, ry, seed, { leaves: Math.round(rx * ry * 0.16) + 40, size: 5, ...more });
const polar = (x, u, r, a) => [x + r * Math.cos(a), u + r * Math.sin(a)];
const curva = (puntos, r) => join(0, ...puntos.slice(1).map((p, i) => rod(...puntos[i], ...p, r)));

// ================================================================== lo que se repite

/** Un autito de costado, con las ruedas en `u`. `P(d, color, i)` pone cada parte. */
const autito = (x, u, s, color, P) => [
  ...[-15, 15].flatMap((d) => [P(blob(x + d * s, u + 5 * s, 2.2 * s), PLATA, 0), P(blob(x + d * s, u + 5 * s, 5.4 * s), '#3a3444', 1)]),
  P(blob(x + 25 * s, u + 11 * s, 2 * s, 2.4 * s), '#fff2a0', 2), P(join(0, rect(x - 12 * s, u + 17 * s, x - 1 * s, u + 24 * s, 2 * s), rect(x + 1.6 * s, u + 17 * s, x + 11 * s, u + 24 * s, 2 * s)), '#bfe4f8', 3),
  P(join(2 * s, rect(x - 26 * s, u + 5 * s, x + 26 * s, u + 16 * s, 5 * s), rect(x - 16 * s, u + 12 * s, x + 14 * s, u + 27 * s, 7 * s)), color, 4),
];
const relieve = (tall, seed) => (d, color, i) => liso(d, color, tall + [3, 2, 3, 2, 0][i % 5], seed + i, { bevel: [1, 2, 1, 0.8, 4][i % 5], cast: i % 5 === 4 ? 4 : 1, shine: 0.5 });
/** Un clavel rojo: pétalos en ronda y el tallo. */
const clavel = (x, u, r, P, color = '#e8322f') => [
  P(blob(x, u, r * 0.3), '#ff8a7a', 0), ...Array.from({ length: 6 }, (_, k) => P(blob(...polar(x, u, r * 0.42, (k * TAU) / 6 + 0.3), r * 0.3), '#f04a40', 1)),
  P(join(0.4, ...Array.from({ length: 11 }, (_, k) => blob(...polar(x, u, r * 0.76, (k * TAU) / 11), r * 0.3)), blob(x, u, r * 0.8)), color, 2),
];
/** Una campera abierta, en su percha. `u` es el ruedo. */
const campera = (x, u, s, color, forro, i, claro = PLATA) => [
  ...[0, 1, 2, 3, 4].map((k) => pieza(blob(x + (k % 2 ? 0.8 : -0.8) * s, u + (5 + k * 6) * s, 0.9 * s), claro, 16, { shine: 0.9 })), ...[-1, 1].map((d) => liso(pts([x + d * 1.4 * s, u + 40 * s], [x + d * 9 * s, u + 39 * s], [x + d * 7 * s, u + 27 * s], [x + d * 1 * s, u + 20 * s]), forro, 14, 25801 + i, { bevel: 1.4, cast: 2 })),
  ...[-1, 1].map((d) => pieza(rod(x + d * 6 * s, u + 11 * s, x + d * 12 * s, u + 14 * s, 0.7 * s), claro, 14)), pieza(rect(x - 16 * s, u, x + 16 * s, u + 3.4 * s, 1), forro, 13),
  ...[-1, 1].flatMap((d) => [pieza(rod(x + d * 23 * s, u + 5 * s, x + d * 25.4 * s, u + 4 * s, 3.6 * s), forro, 11), liso(rod(x + d * 15 * s, u + 35 * s, x + d * 23.4 * s, u + 8 * s, 5 * s), color, 9, 25803 + i, { bevel: 4, cast: 4, shine: 0.6 })]),
  liso(join(2, rect(x - 16 * s, u, x + 16 * s, u + 34 * s, 3), pts([x - 17 * s, u + 32 * s], [x + 17 * s, u + 32 * s], [x + 7 * s, u + 42 * s], [x - 7 * s, u + 42 * s])), color, 10, 25805 + i, { bevel: 5, cast: 5, shine: 0.6 }),
  pieza(curva([[x, u + 41 * s], [x, u + 46 * s], [x + 2.4 * s, u + 48 * s], [x, u + 50.4 * s], [x - 2 * s, u + 49 * s]], 0.7 * s), ORO, 7),
];

// ================================================================== casas

/** El taller: el auto arriba del elevador y quien lo mira de abajo. */
function elevador() {
  const W = 306;
  const m = 132;
  return casa(W, '#f0a04a', 112, [
    f.sign(m - 62, m + 62, 84, 101, 'EL ELEVADOR', { bg: '#2f5a9a', fg: '#ffe14d', edge: BLANCO, cap: 11, seed: 25811, out: 9, lit: '#fff0b0' }),
    adentro(
      autito(m, 39, 1.24, '#e8432f', relieve(10, 25813)), liso(rect(m - 40, 34, m + 40, 39, 1), '#ffcf3a', 13, 25819, { cast: 4 }), liso(rect(m - 4.6, -3, m + 4.6, 35, 1), PLATA, 8, 25821, { shine: 0.9 }), pieza(rect(m - 9, -3, m + 9, 5, 1), '#4a5464', 10),
      // Quien arregla, con la llave en la mano.
      pieza(join(0, blob(m + 27.6, 22, 0.9), blob(m + 31.4, 22, 0.9)), NEGRO, 17), pieza(blob(m + 29.6, 25.4, 6, 3), '#3f8fc0', 16), liso(blob(m + 29.6, 21.6, 5.6), '#d89a70', 14, 25823, { bevel: 3 }), liso(rect(m + 23.6, -3, m + 35.6, 16, 4), '#3f6ab0', 12, 25825, { bevel: 4 }), pieza(join(0, rod(m + 24, 12, m + 17, 21, 1.8)), '#d89a70', 13), pieza(join(0, rod(m + 17, 21, m + 14, 28, 1.1), ring(blob(m + 13, 30, 2.8), blob(m + 13, 31, 1.3))), PLATA, 15, { shine: 0.9 }),
      ...[0, 1, 2].map((k) => pieza(ring(blob(m - 46, 5 + k * 9.4, 9, 4.6), blob(m - 46, 5 + k * 9.4, 4, 1.6)), '#3a3444', 11, { cast: 3 })), fondo(rect(m - 61, -4, m + 61, 82, 0), '#8a94a8', '#fff0c8', 0, 80),
    ),
    { d: ring(rect(m - 68, -4, m + 68, 83, 2), rect(m - 61, -6, m + 61, 76, 1)), color: painted('#2f5a9a', 25827, { damp: 0 }), tall: 8, bevel: 2, skin: 0.5, cast: 5 }, liso(rect(m - 61, 70, m + 61, 77, 1), '#a8b4c4', 10, 25828, { cast: 4 }),
    door(236, 32, 54, '#2f5a9a', { trim: CREMA, seed: 25829 }), wallLamp(212, 58, -1), windowAt(276, 22, 32, 34, { trim: CREMA, frame: '#2f5a9a', seed: 25831 }), windowAt(236, 74, 34, 20, { trim: CREMA, frame: '#2f5a9a', seed: 25833 }), windowAt(280, 74, 26, 20, { trim: CREMA, frame: '#2f5a9a', seed: 25834 }),
    // Una pila de gomas en la vereda, y las tuercas de adorno en la pared.
    ...[[30, 60, 12], [30, 28, 9]].map(([x, u, r], i) => liso(ring(pts(...Array.from({ length: 6 }, (_, k) => polar(x, u, r, (k * TAU) / 6))), blob(x, u, r * 0.46)), i ? PLATA : '#ffe14d', 6, 25835 + i, { bevel: 2.4, shine: 0.8, cast: 4 })),
    molding(0, W, [[106, 112, 4]], CREMA, { seed: 25839, cast: 5 }), plinth(0, W, 9, '#a8602a', { seed: 25841 }), wall(0, W, 108, '#ffb860', { seed: 25843, damp: 0.2 }), copa(40, 114, 40, 14, 25845), cielo(W, 25847),
  ], { lamps: [{ x: m, up: 46, r: 72, k: 0.9 }, { x: 212, up: 60, r: 24, k: 0.8 }] });
}

/** La casa de la campera: la más grande del barrio, colgada en el frente. */
function casaCampera() {
  const W = 288;
  const m = 144;
  return casa(W, '#c8e0d0', 122, [
    campera(m, 60, 1.16, '#b8542a', '#7a2f1a', 0, '#ffe08a'),
    door(m, 38, 48, '#7a3a24', { leaves: 2, trim: '#fff6e4', seed: 25851 }), wallLamp(m - 34, 40, -1), wallLamp(m + 34, 40, 1),
    [48, W - 48].map((x, i) => [windowAt(x, 74, 36, 34, { trim: '#fff6e4', frame: '#7a3a24', arch: 8, seed: 25853 + i }), windowAt(x, 20, 42, 36, { trim: '#fff6e4', frame: '#7a3a24', seed: 25855 + i, lace: true }), flowerBox(x, 64, 42, 25857 + i, { flowers: ['#ff8a3a', '#ffe14d'] })]),
    pot(94, 25859, { flowers: ['#ff8a3a'] }), pot(194, 25861, { flowers: ['#ffe14d'] }),
    f.cornice(0, W, 117, '#fff6e4', { seed: 25863 }), plinth(0, W, 9, '#8aa898', { seed: 25865 }), wall(0, W, 120, '#d4eee0', { seed: 25867, damp: 0.2 }), cielo(W, 25869),
  ], { lamps: [{ x: m, up: 86, r: 46, k: 0.7 }, { x: m - 34, up: 42, r: 22, k: 0.8 }, { x: m + 34, up: 42, r: 22, k: 0.8 }, { x: 48, up: 90, r: 28, k: 0.5 }, { x: W - 48, up: 90, r: 28, k: 0.5 }] });
}

/** La casa de los claveles: un piano en la cornisa y flores rojas en cada ventana. */
function claveles() {
  const W = 294;
  const m = 147;
  const P = (d, color, i) => liso(d, color, 13 + (2 - i) * 2, 25871 + i, { bevel: 1.8, cast: 2 });
  const teclas = Math.floor(W / 14);
  return casa(W, '#f4f0e8', 124, [
    // El teclado, de punta a punta.
    ...Array.from({ length: teclas }, (_, k) => ([2, 6].includes(k % 7) ? [] : liso(rect(k * 14 + 9.4, 104, k * 14 + 18.6, 119, 0.6), '#2b2730', 13, 25880, { bevel: 1.4, cast: 3, shine: 0.7 }))), ...Array.from({ length: teclas }, (_, k) => liso(rect(k * 14 + 0.5, 97, k * 14 + 13.5, 119, 0.8), '#fffdf6', 9, 25881 + (k % 3), { bevel: 1.4, cast: 3, shine: 0.6 })), liso(rect(-2, 118, W + 2, 125, 1), '#3a2f38', 12, 25885, { cast: 5, shine: 0.6 }),
    clavel(m, 76, 14, P), pieza(join(0, ...[-1, 1].map((d) => blob(m + d * 16, 66, 8, 3))), '#3f8a4a', 10), liso(blob(m, 73, 23, 19), '#fffaf0', 6, 25887, { bevel: 3, cast: 4 }),
    door(m, 42, 50, '#2b2730', { leaves: 2, trim: '#c8322f', seed: 25889 }), wallLamp(m - 36, 42, -1), wallLamp(m + 36, 42, 1),
    [36, 92, W - 92, W - 36].map((x, i) => [i % 3 ? [] : flowerBox(x, 15, 42, 25891 + i, { flowers: ['#e8322f', '#ff5a4a'] }), windowAt(x, i % 3 ? 58 : 25, i % 3 ? 30 : 38, i % 3 ? 28 : 54, { trim: '#fffaf0', frame: '#c8322f', arch: i % 3 ? 0 : 12, seed: 25895 + i }), i % 3 ? flowerBox(x, 48, 34, 25899 + i, { flowers: ['#e8322f', '#ff5a4a'] }) : []]),
    pot(96, 25903, { flowers: ['#e8322f'] }), pot(W - 96, 25904, { flowers: ['#e8322f'] }),
    plinth(0, W, 10, '#8a2430', { seed: 25905 }), wall(0, W, 120, '#f0a8a0', { seed: 25907, damp: 0.2 }), cielo(W, 25909),
  ], { lamps: [{ x: m - 36, up: 44, r: 24, k: 0.9 }, { x: m + 36, up: 44, r: 24, k: 0.9 }, { x: m, up: 108, r: 60, k: 0.4 }] });
}

/** La casa de la nube: el techo de algodón y un arcoíris por portal. */
function nube() {
  const W = 290;
  const m = 145;
  const arco = ['#e8567a', '#ff9a3a', '#ffd84a', '#6ac07a', '#4a9ad8', '#8a6ad0'];
  const gota = (x, u, i) => liso(join(1, blob(x, u, 3.4), pts([x - 2.6, u + 1.6], [x + 2.6, u + 1.6], [x, u + 8])), '#5ab0e8', 6, 25911 + i, { bevel: 2.4, shine: 0.9, cast: 3 });
  return casa(W, '#d8ecfa', 116, [
    door(m, 34, 48, '#ffcf3a', { rise: 16, trim: BLANCO, border: 3, seed: 25929 }), ...arco.map((color, k) => liso(arch(m - 47 + k * 4.2, -4, m + 47 - k * 4.2, 78 - k * 4.2, 46 - k * 4), color, 4 + k * 0.6, 25921 + k, { bevel: 2, cast: 2 })).reverse(),
    ...[[84, 88], [206, 90], [74, 66], [216, 64], [14, 60], [278, 58]].map(([x, u], i) => gota(x, u, i)),
    [44, W - 44].map((x, i) => [windowAt(x, 66, 32, 26, { trim: BLANCO, frame: '#4a8ac8', arch: 12, seed: 25931 + i }), windowAt(x, 18, 38, 34, { trim: BLANCO, frame: '#4a8ac8', arch: 14, seed: 25933 + i }), flowerBox(x, 9, 44, 25935 + i, { flowers: ['#ffffff', '#ffcf3a', '#e8567a'] })]),
    // El techo de nubes.
    liso(join(4, ...[-4, 26, 60, 96, 134, 172, 208, 242, 270, 296].map((x, k) => blob(x, 108 + (k % 3) * 4, 24, 13 + (k % 2) * 4))), '#ffffff', 10, 25941, { bevel: 9, cast: 7 }),
    plinth(0, W, 8, '#7aa8d0', { seed: 25943 }), wall(0, W, 112, '#a8d4f4', { seed: 25945, damp: 0.1 }), cielo(W, 25947),
  ], { lamps: [{ x: m, up: 40, r: 50, k: 0.7 }, { x: 44, up: 80, r: 30, k: 0.6 }, { x: W - 44, up: 80, r: 30, k: 0.6 }] });
}

/** La casa de los girasoles, más altos que la puerta. */
function girasoles() {
  const W = 280;
  const sol = (x, u, r, i) => [
    ...[-1, 1].map((d) => pieza(blob(x + d * r * 0.2, u + r * 0.1, 1.1, 1.4), NEGRO, 19)), pieza(curva([[x - 3, u - r * 0.16], [x, u - r * 0.26], [x + 3, u - r * 0.16]], 0.7), NEGRO, 19), liso(blob(x, u, r * 0.5), '#8a5230', 15, 25951 + i, { bevel: 4, cast: 2 }), ...Array.from({ length: 13 }, (_, k) => liso(join(1, rod(...polar(x, u, r * 0.5, (k * TAU) / 13), ...polar(x, u, r * 0.92, (k * TAU) / 13), r * 0.15)), k % 2 ? '#ffcf2a' : '#ffba1a', 11, 25955 + k, { bevel: 2, cast: 2 })),
    ...[[-1, 0.34], [1, 0.52]].map(([d, k]) => liso(blob(x + d * 9, u * k, 9, 4.4), '#4fa04a', 10, 25969 + i, { bevel: 2.4, cast: 3 })), pieza(rod(x, -3, x, u, 2.2), '#3f8a3a', 8, { cast: 3 }),
  ];
  return casa(W, '#f8e8b8', 106, [
    sol(24, 70, 19, 0), sol(100, 84, 21, 1), sol(182, 76, 19, 2), sol(256, 86, 20, 3),
    door(141, 38, 56, '#3f8a4a', { rise: 12, trim: BLANCO, seed: 25981 }), wallLamp(141, 76, 1), [62, 220].map((x, i) => [windowAt(x, 24, 40, 40, { trim: BLANCO, frame: '#3f8a4a', seed: 25983 + i, shutter: '#5ab06a' })]),
    f.roofTiles(-4, W + 4, 92, 116, { seed: 25985, colors: ['#d8683a', '#e88048', '#c0542c'] }), plinth(0, W, 9, '#c8a85a', { seed: 25987 }), wall(0, W, 100, '#fff0c4', { seed: 25989, damp: 0.2 }), copa(220, 116, 46, 14, 25991), cielo(W, 25993),
  ], { lamps: [{ x: 141, up: 74, r: 34, k: 0.9 }, { x: 62, up: 46, r: 30, k: 0.6 }, { x: 220, up: 46, r: 30, k: 0.6 }] });
}

/** La del cohete: el invento de la terraza, listo para salir. */
function cohete() {
  const W = 292;
  const x = 206;
  return casa(W, '#c0b0e8', 88, [
    // El cohete.
    pieza(ring(blob(x, 111, 6.4), blob(x, 111, 4.6)), ORO, 17, { shine: 0.8 }), pieza(blob(x, 111, 5), '#8ad8ff', 15, { shine: 0.9, lit: true }), liso(pts([x - 11, 119], [x + 11, 119], [x + 6, 128], [x, 134], [x - 6, 128]), '#e8432f', 13, 26001, { bevel: 4, cast: 2 }), liso(join(3, blob(x, 109, 13, 20), rect(x - 10, 92, x + 10, 110, 3)), '#fffaf4', 11, 26003, { bevel: 7, cast: 5, shine: 0.5 }),
    ...[-1, 1].map((d) => liso(pts([x + d * 9, 106], [x + d * 22, 92], [x + d * 22, 86], [x + d * 9, 92]), '#e8432f', 9, 26005, { bevel: 2, cast: 3 })), pieza(rect(x - 7, 87, x + 7, 93, 1), '#4a5464', 10), liso(rect(x - 30, 83, x + 30, 88, 1), '#8a94a8', 8, 26007, { cast: 4 }),
    // La antena, las estrellas y la escalerita.
    pieza(join(0, rod(62, 88, 62, 110, 1.2), ring(blob(62, 116, 12, 9), blob(62, 118, 12, 9)), rod(62, 112, 66, 120, 0.7)), '#8a94a8', 8), pieza(blob(66.6, 121, 2), '#e8432f', 9), ...[[24, 60], [92, 72], [268, 66], [142, 73]].map(([sx, u], i) => pieza(f.star(sx, u, 6), i % 2 ? '#ffe14d' : BLANCO, 5, { cast: 3 })),
    ...Array.from({ length: 8 }, (_, k) => pieza(rod(250, 12 + k * 10, 262, 12 + k * 10, 0.9), '#ffcf3a', 6)), pieza(join(0, rod(250, 0, 250, 90, 1.2), rod(262, 0, 262, 90, 1.2)), '#ffcf3a', 7, { cast: 3 }),
    door(118, 36, 56, '#e8432f', { rise: 16, trim: BLANCO, seed: 26011 }), wallLamp(88, 50, -1), wallLamp(148, 50, 1),
    // Las ventanas, redondas como las de una nave.
    ...[[46, 40, 17], [196, 44, 20]].flatMap(([wx, u, r], i) => [...[0, 1, 2, 3, 4, 5].map((k) => pieza(blob(...polar(wx, u, r + 3.6, (k * TAU) / 6), 1.4), PLATA, 11, { shine: 0.9 })), liso(ring(blob(wx, u, r + 6), blob(wx, u, r)), '#fffaf4', 7, 26013 + i, { bevel: 2.4, cast: 4 }), pieza(join(0, rod(wx - r, u, wx + r, u, 1), rod(wx, u - r, wx, u + r, 1)), '#fffaf4', 5), { d: blob(wx, u, r + 1), color: (px, y) => mixColor(hex('#4a6ab0'), hex('#a8d8f8'), Math.min(1, Math.max(0, (H - y - u + r) / (2 * r)))), tall: 2, bevel: 0.6, skin: 0, shine: 0.8, lit: true }]),
    molding(0, W, [[80, 86, 4]], BLANCO, { seed: 26017, cast: 5 }), plinth(0, W, 9, '#6a5aa0', { seed: 26019 }), wall(0, W, 83, '#b0a0e8', { seed: 26021, damp: 0.2 }), copa(130, 92, 40, 16, 26023), cielo(W, 26025),
  ], { lamps: [{ x, up: 110, r: 32, k: 0.7 }, { x: 88, up: 52, r: 24, k: 0.9 }, { x: 148, up: 52, r: 24, k: 0.9 }, { x: 196, up: 44, r: 30, k: 0.6 }, { x: 46, up: 40, r: 28, k: 0.6 }] });
}

/** La del elefante: la cabeza en el frente, con un farol en la trompa. */
function elefante() {
  const W = 300;
  const m = 150;
  const G = '#8aa0b8';
  return casa(W, '#ffd0b0', FULL, [
    // El farol que lleva en la trompa.
    pieza(blob(m + 42, 93, 4), '#fff2a0', 28, { lit: true, shine: 0.9 }), pieza(rect(m + 36, 99, m + 48, 101.6, 0.8), '#a82f22', 28), liso(rect(m + 36.6, 86, m + 47.4, 100, 2), '#d8432f', 26, 26041, { shine: 0.5, cast: 4 }),
    ...[-1, 1].flatMap((d) => [pieza(blob(m + d * 9.4 + 0.8, 92, 0.9), BLANCO, 22), pieza(blob(m + d * 9, 91, 2.6, 3.2), NEGRO, 21, { shine: 0.9 }), pieza(blob(m + d * 16, 82, 4, 2.4), '#ffa0a8', 20), liso(curva([[m + d * 9, 74], [m + d * 14, 68], [m + d * 19, 69]], 2.4), '#fffaf0', 21, 26031, { bevel: 2, cast: 3 })]),
    // La trompa, que se enrosca para arriba.
    ...[0, 1, 2, 3].map((k) => pieza(rod(m + 3 + k * 10 - 3, 71 - k * 3 + (k > 2 ? 2 : 0), m + 3 + k * 10 + 1, 64 - k * 2 + (k > 2 ? 2 : 0), 0.5), '#6a8098', 21)), liso(curva([[m, 82], [m + 3, 72], [m + 14, 64], [m + 30, 62], [m + 42, 68], [m + 46, 78], [m + 42, 86]], 6), G, 18, 26033, { bevel: 5, cast: 5 }), pieza(rod(m + 42, 86, m + 42, 78, 0.5), NEGRO, 24),
    liso(join(3, blob(m, 90, 22, 21), blob(m, 102, 18, 14)), G, 15, 26035, { bevel: 9, cast: 5 }), ...[-1, 1].flatMap((d) => [liso(blob(m + d * 32, 94, 14, 17), '#ffb0b8', 13, 26037, { bevel: 4 }), liso(blob(m + d * 31, 94, 21, 24), G, 10, 26039, { bevel: 6, cast: 5 })]),
    door(m, 40, 48, '#d8432f', { leaves: 2, trim: BLANCO, seed: 26043 }), [50, W - 50].map((x, i) => [windowAt(x, 20, 46, 36, { trim: BLANCO, frame: '#3f7a9a', arch: 10, seed: 26045 + i, lace: true }), windowAt(x + (i ? 12 : -12), 80, 34, 30, { trim: BLANCO, frame: '#3f7a9a', arch: 8, seed: 26047 + i }), flowerBox(x, 10, 52, 26049 + i, { flowers: ['#e8432f', '#ffe14d'] })]), wallLamp(m - 32, 42, -1), wallLamp(m + 32, 42, 1),
    molding(0, W, [[119, 124, 3.4], [116.6, 119.4, 1.6]], BLANCO, { seed: 26053, cast: 4 }), plinth(0, W, 10, '#d88a6a', { seed: 26055 }), wall(0, W, FULL, '#ffc4a0', { seed: 26057, damp: 0.2 }),
  ], { lamps: [{ x: m + 42, up: 92, r: 44, k: 1 }, { x: m - 32, up: 44, r: 22, k: 0.8 }, { x: m + 32, up: 44, r: 22, k: 0.8 }, { x: 50, up: 40, r: 30, k: 0.5 }, { x: W - 50, up: 40, r: 30, k: 0.5 }] });
}

/** La de las persianas: cada una de un color distinto. */
function persianas() {
  const W = 296;
  const xs = [36, 92, 204, 260];
  return casa(W, '#fffaf0', FULL, [
    ...[...xs, 148].map((x, i) => [windowAt(x, 80, 24, 32, { trim: '#e8e0d0', frame: '#ffffff', shutter: VIVOS[i], seed: 26061 + i }), i === 4 ? [] : windowAt(x, 24, 24, 36, { trim: '#e8e0d0', frame: '#ffffff', shutter: VIVOS[(i + 4) % 8], seed: 26067 + i })]),
    xs.map((x, i) => flowerBox(x, 70, 30, 26073 + i, { flowers: [VIVOS[(i + 2) % 8], BLANCO] })), door(148, 40, 56, '#3f8fc0', { rise: 8, trim: '#ffcf3a', seed: 26079 }), wallLamp(120, 60, -1), wallLamp(176, 60, 1), pot(118, 26081, { flowers: ['#e8567a'] }), pot(178, 26083, { flowers: ['#ffcf3a'] }),
    molding(0, W, [[119, 124, 3.4]], '#ffcf3a', { seed: 26085, cast: 4 }), molding(0, W, [[64, 67, 2]], '#ffcf3a', { seed: 26087, cast: 3 }), plinth(0, W, 10, '#3f8fc0', { seed: 26089 }), wall(0, W, FULL, '#fff6e6', { seed: 26091, damp: 0.2 }),
  ], { lamps: [{ x: 120, up: 62, r: 26, k: 0.9 }, { x: 176, up: 62, r: 26, k: 0.9 }, ...xs.map((x) => ({ x, up: 96, r: 24, k: 0.5 }))] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };

/** Los repuestos: volantes, faros y bujías. */
const repuestos = () => local({
  ...BASE, w: 214, wall: '#b8c8d8', seed: 26100, name: 'REPUESTOS', board: { bg: '#1f3f6a', fg: '#ffe14d', edge: BLANCO, cap: 11, lit: '#fff0b0' }, stripes: ['#ffcf3a', '#2f3a54'], front: '#2f3a54', back: '#f4f8fc',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const volante = (x, u, r) => [pieza(blob(x, u, r * 0.26), '#ffcf3a', 13, { shine: 0.7 }), pieza(join(0, ...[0.52, 2.62, 4.71].map((a) => rod(x, u, ...polar(x, u, r * 0.86, a), r * 0.09))), PLATA, 11, { shine: 0.9 }), liso(ring(blob(x, u, r), blob(x, u, r * 0.78)), '#c8342a', 12, 26101, { bevel: 2, cast: 4, shine: 0.6 })];
    const faro = (x, u, r, i) => [pieza(blob(x - r * 0.3, u + r * 0.34, r * 0.2), BLANCO, 16), pieza(blob(x, u, r * 0.78), '#fff2b0', 13, { shine: 1, bevel: r * 0.5 }), liso(blob(x, u, r), PLATA, 10, 26103 + i, { shine: 0.9, cast: 3 })];
    const bujia = (x, u) => [pieza(rect(x - 1.6, u + 15, x + 1.6, u + 20, 0.6), PLATA, 10, { shine: 0.9 }), pieza(rect(x - 2.4, u + 7, x + 2.4, u + 16, 1), '#ffffff', 10, { shine: 0.8 }), pieza(rect(x - 3.6, u + 4.6, x + 3.6, u + 8, 0.6), '#8a96aa', 11), pieza(rect(x - 1.8, u, x + 1.8, u + 5, 0.4), '#c8a050', 10)];
    return adentro(volante(X(0.5), u0 + 36, 21), c.tire(X(0.12), u0 + 10, 10), c.tire(X(0.88), u0 + 10, 10), faro(X(0.12), u0 + 45, 9, 0), faro(X(0.88), u0 + 45, 9, 1), [0.3, 0.38, 0.62, 0.7].map((k) => bujia(X(k), u0 + 1)), c.board(X(0), X(0.26), u0 + 34, '#5a6a80'), c.board(X(0.74), X(1), u0 + 34, '#5a6a80')); },
});
/** Camperas de cuero de todos los colores. */
const camperas = () => local({
  ...BASE, w: 220, wall: '#e8c49a', seed: 26120, name: 'CAMPERAS', board: { bg: '#5a2f1f', fg: '#ffe0a8', edge: ORO, cap: 11.4, lit: '#fff0d0' }, stripes: ['#8a4a2a', '#ffe9c8'], front: '#4a2a1f', back: '#fff6ea', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    return adentro(campera(X(0.5), u0 + 8, 0.98, '#3a3444', '#5a5468', 1), campera(X(0.15), u0 + 10, 0.82, '#c8582a', '#8a3418', 2, '#ffe08a'), campera(X(0.85), u0 + 10, 0.82, '#3f8a9a', '#24586a', 3), pieza(rod(X(0), u0 + 60, X(1), u0 + 60, 1.1), ORO, 6, { shine: 0.8 }), c.board(X(0.02), X(0.98), u0 + 4, '#8a5a34')); },
});
/** Guantes que saludan. */
const guantes = () => local({
  ...BASE, w: 200, wall: '#f0b8c8', seed: 26140, name: 'GUANTES', board: { bg: '#a82f4a', fg: '#ffffff', edge: '#ffe0a0', cap: 12, lit: BLANCO }, stripes: ['#d84a6a', '#fff0f4'], front: '#7a2438', back: '#fff8fa',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const guante = (x, u, s, color, puno, d, i) => [pieza(join(0, rect(x - 6 * s, u + 1 * s, x + 6 * s, u + 6 * s, 1.6)), puno, 13, { cast: 2 }), liso(join(1.6, blob(x, u + 14 * s, 8 * s, 9 * s), ...[-5.4, -1.8, 1.8, 5.4].map((k, q) => rod(x + k * s, u + 18 * s, x + k * 1.5 * s, u + [27, 31, 31, 27][q] * s, 2.2 * s)), rod(x + d * 6 * s, u + 12 * s, x + d * 13 * s, u + 19 * s, 2.4 * s)), color, 9, 26141 + i, { bevel: 3.4, cast: 4 })];
    return adentro(guante(X(0.36), u0 + 2, 1.6, '#e8432f', BLANCO, -1, 0), guante(X(0.64), u0 + 2, 1.6, '#e8432f', BLANCO, 1, 1), guante(X(0.1), u0 + 1, 0.8, '#3f8fc0', '#ffcf3a', -1, 2), guante(X(0.9), u0 + 1, 0.8, '#4fae6a', BLANCO, 1, 3), guante(X(0.1), u0 + 33, 0.8, '#ffcf3a', '#e8703a', -1, 4), guante(X(0.9), u0 + 33, 0.8, '#8a5fc0', '#ffb0d8', 1, 5), c.board(X(0), X(0.2), u0 + 32, '#8a5a34'), c.board(X(0.8), X(1), u0 + 32, '#8a5a34')); },
});
/** Pepinos en frascos, y uno con cara de contento. */
const pepinos = () => local({
  ...BASE, w: 206, wall: '#d8e8a0', seed: 26160, name: 'PEPINOS', board: { bg: '#2f6a3a', fg: '#fffbe0', edge: '#ffe14d', cap: 12, lit: '#fff6d0' }, stripes: ['#4f9a4a', '#f8ffe0'], front: '#2f5a34', back: '#fcffee', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const pepino = (x, u, s, i, a = 0) => [...[[-2, 6], [2.4, 12], [-2.6, 18], [1.6, 23]].map(([d, k]) => pieza(blob(x + d * s + a * k * s, u + k * s, 0.9 * s), '#a8d86a', 12)), liso(rod(x + a * 5 * s, u + 5 * s, x + a * 24 * s, u + 24 * s, 5 * s), i % 2 ? '#5aa03a' : '#4a9034', 9, 26161 + i, { bevel: 4, shine: 0.6, cast: 3 })];
    const frasco = (x, u, s, tapa, i) => [pieza(rect(x - 11 * s, u + 32 * s, x + 11 * s, u + 38 * s, 1.4), tapa, 15, { shine: 0.6, cast: 2 }), pieza(rect(x - 8 * s, u + 10 * s, x + 8 * s, u + 20 * s, 1), '#fffbe8', 14), pieza(rod(x - 4 * s, u + 15 * s, x + 4 * s, u + 15 * s, 1.8 * s), '#4a9034', 15), ...[-7, 0, 7].map((d, k) => pieza(rod(x + d * s, u + 7 * s, x + d * s, u + 26 * s, 3.2 * s), k % 2 ? '#6ab04a' : '#4f9a3a', 11, { bevel: 2.4 })), liso(rect(x - 12.6 * s, u, x + 12.6 * s, u + 33 * s, 4), '#cfeec0', 8, 26165 + i, { bevel: 3, shine: 0.9, cast: 4 })];
    return adentro(...[-1, 1].map((d) => pieza(blob(X(0.5) + d * 3, u0 + 38, 1.3, 1.7), NEGRO, 14)), pieza(curva([[X(0.5) - 3.4, u0 + 33], [X(0.5), u0 + 31], [X(0.5) + 3.4, u0 + 33]], 0.8), NEGRO, 14), pieza(join(0, rod(X(0.5) - 8, u0 + 26, X(0.5) - 17, u0 + 34, 1.4), rod(X(0.5) + 8, u0 + 26, X(0.5) + 17, u0 + 34, 1.4)), '#4a9034', 8), pepino(X(0.5), u0 + 1, 1.8, 0), frasco(X(0.15), u0, 0.94, '#e8432f', 0), frasco(X(0.85), u0, 0.94, '#ffcf3a', 1), pepino(X(0.06), u0 + 42, 0.6, 1, 0.5), pepino(X(0.8), u0 + 42, 0.6, 2, 0.5), c.board(X(0), X(0.27), u0 + 42, '#8a5a34'), c.board(X(0.73), X(1), u0 + 42, '#8a5a34')); },
});
/** Naipes: el abanico de cartas y un castillo que se sostiene de milagro. */
const naipes = () => local({
  ...BASE, w: 208, wall: '#a8d0b8', seed: 26180, name: 'NAIPES', board: { bg: '#1f5a4a', fg: '#ffffff', edge: '#e8432f', cap: 13, lit: BLANCO }, stripes: ['#2f8a6a', '#f4fff8'], front: '#1f4a3a', back: '#f6fffa',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const carta = (x, u, a, s, k, tall) => { const [dx, du] = [Math.cos(a), Math.sin(a)]; const [w, h] = [8 * s, 13 * s]; const [cx, cu] = [x + du * h * -1, u + dx * h]; const p = (i, j) => [cx + dx * w * i - du * h * j, cu + du * w * i + dx * h * j];
      const q = k ? p(-0.45, 0.5) : [cx, cu];
      const marca = [() => blob(...q, 3 * s), () => f.star(...q, 3.8 * s), () => rod(...p(-0.45, 0.25), ...p(-0.45, 0.75), 1.5 * s), () => join(1, blob(...p(-0.66, 0.6), 1.8 * s), blob(...p(-0.24, 0.6), 1.8 * s), rod(...p(-0.45, 0.55), ...p(-0.45, 0.3), 1.1 * s))][k % 4]();
      return [pieza(marca, ['#ffba1a', '#3f8fc0', '#4fae6a', '#e8432f'][k % 4], tall + 2, { shine: 0.4 }), liso(pts(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)), '#fffdf4', tall, 26181 + k, { bevel: 1, cast: 3 })]; };
    const palo = (x, u, d, i) => liso(pts([x, u], [x + 2.2, u], [x + d * 7 + 1.1, u + 15], [x + d * 7 - 1.1, u + 15]), i % 2 ? '#e8432f' : '#3f8fc0', 9, 26190 + i, { bevel: 0.8, cast: 2 });
    const castillo = (x, u) => [0, 1, 2].flatMap((n) => [...Array.from({ length: 3 - n }, (_, k) => { const cx = x + (k - (2 - n) / 2) * 15; return [palo(cx - 7, u + n * 16.6, 1, k), palo(cx + 6, u + n * 16.6, -1, k)]; }), n < 2 ? pieza(rect(x - (2 - n) * 8.6, u + n * 16.6 + 14.6, x + (2 - n) * 8.6, u + n * 16.6 + 16.6, 0.3), '#fffdf4', 10) : []]);
    return adentro([4, 3, 2, 1, 0].map((k) => carta(X(0.27), u0 + 12, 0.84 - k * 0.42, 1.36, k, 8 + (4 - k))), castillo(X(0.76), u0 + 4), c.board(X(0.54), X(0.98), u0 + 4, '#8a5a34')); },
});
/** Las jarras pingüino, en bandada. */
const pinguinos = () => local({
  ...BASE, w: 210, wall: '#a8c8f0', seed: 26200, name: 'PINGÜINOS', board: { bg: '#2f3a5a', fg: '#ffffff', edge: '#ffb03a', cap: 10.6, lit: BLANCO }, stripes: ['#3f5a9a', '#f0f6ff'], front: '#2f3a5a', back: '#f2f8ff',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const jarra = (x, u, s, color, i) => [...[-1, 1].flatMap((d) => [pieza(blob(x + d * 3.4 * s, u + 31 * s, 1.3 * s, 1.6 * s), NEGRO, 15), pieza(blob(x + d * 4.6 * s, u + 0.8 * s, 3.4 * s, 1.6 * s), '#ffa52a', 13)]), liso(pts([x - 3 * s, u + 28.6 * s], [x + 3 * s, u + 28.6 * s], [x, u + 23 * s]), '#ffa52a', 16, 26201 + i, { cast: 2 }), liso(join(2 * s, blob(x, u + 12 * s, 7.4 * s, 10 * s), blob(x, u + 30 * s, 6 * s, 4.4 * s)), '#ffffff', 11, 26207 + i, { bevel: 3 }), pieza(rod(x - 5 * s, u + 38 * s, x + 5 * s, u + 38 * s, 1.4 * s), ORO, 12), ...[-1, 1].map((d) => liso(blob(x + d * 10 * s, u + 14 * s, 2.8 * s, 8 * s), color, 8, 26213 + i, { bevel: 2, cast: 2 })), liso(join(3 * s, blob(x, u + 12 * s, 10.4 * s, 12.6 * s), blob(x, u + 30 * s, 8 * s, 8 * s)), color, 9, 26219 + i, { bevel: 5, shine: 0.9, cast: 4 })];
    return adentro(jarra(X(0.5), u0, 1.46, '#2f3a5a', 0), jarra(X(0.24), u0, 0.8, '#3fa8a0', 1), jarra(X(0.76), u0, 0.8, '#e8567a', 2), jarra(X(0.07), u0 + 1, 0.56, '#ffcf3a', 3), jarra(X(0.93), u0 + 1, 0.56, '#8a5fc0', 4), jarra(X(0.12), u0 + 39, 0.5, '#e8432f', 5), jarra(X(0.88), u0 + 39, 0.5, '#4fae6a', 6), c.board(X(0), X(0.24), u0 + 38.6, '#8a5a34'), c.board(X(0.76), X(1), u0 + 38.6, '#8a5a34')); },
});
/** Yoyós que suben y bajan. */
const yoyos = () => local({
  ...BASE, w: 196, wall: '#ffc0a0', seed: 26240, name: 'YOYÓS', board: { bg: '#e8432f', fg: '#ffffff', edge: '#ffe14d', cap: 13, lit: BLANCO }, stripes: ['#ff8a3a', '#fff4e0'], front: '#8a2f24', back: '#fffaf2', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const yoyo = (x, u, r, a, b, i) => [pieza(blob(x, u, r * 0.2), ORO, 14, { shine: 0.9 }), i % 2 ? pieza(f.star(x, u, r * 0.66), b, 12) : pieza(ring(blob(x, u, r * 0.74), blob(x, u, r * 0.46)), b, 12), liso(blob(x, u, r), a, 9, 26241 + i, { bevel: r * 0.4, shine: 0.8, cast: 4 }), pieza(rod(x, u + r, x, u0 + 76, 0.6), '#fffdf4', 5)];
    return adentro(yoyo(X(0.5), u0 + 24, 20, '#e8432f', '#ffe14d', 1), yoyo(X(0.14), u0 + 44, 10, '#3f8fc0', '#ffffff', 0), yoyo(X(0.26), u0 + 14, 9, '#4fae6a', '#ffe14d', 3), yoyo(X(0.86), u0 + 40, 10, '#8a5fc0', '#ffb0d8', 5), yoyo(X(0.75), u0 + 13, 9, '#ffcf3a', '#e8703a', 2), yoyo(X(0.06), u0 + 15, 7, '#e8567a', '#ffffff', 4), yoyo(X(0.95), u0 + 14, 7, '#3fa8a0', '#fff0b0', 6)); },
});

// ================================================================== murales

/** El embotellamiento, visto desde el cordón. */
function paredonAutos() {
  const W = 262;
  const top = 96;
  const P = (n) => (d, color, i) => firme(pintado(d, color, 26261 + n * 5 + i));
  return casa(W, '#ffd84a', top, [
    ...[[44, 14, 1.36, '#3f8fc0'], [130, 14, 1.36, '#e8567a'], [216, 14, 1.36, '#4fae6a'], [86, 56, 1, '#ff8a3a'], [172, 56, 1, '#8a5fc0']].map(([x, u, s, color], n) => autito(x, u, s, color, P(n))),
    ...[[18, 64], [238, 66]].map(([x, u], i) => [P(6)(rod(x - 3, u, x - 8, u + 6, 1.2), '#e8432f', i), P(6)(rod(x, u + 2, x, u + 10, 1.2), '#e8432f', i), P(6)(rod(x + 3, u, x + 8, u + 6, 1.2), '#e8432f', i)]),
    ...Array.from({ length: 7 }, (_, k) => pintado(rect(8 + k * 38, 49, 28 + k * 38, 52, 0), BLANCO, 26291)), pintado(rect(0, 0, W, 56, 0), '#6a7488', 26293), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 26295, { cast: 4 }), wall(0, W, top, '#ffe06a', { seed: 26297, rough: 0.8 }),
  ]);
}
/** El clavel sobre el piano. */
function paredonClavel() {
  const W = 252;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 26301 + i));
  return casa(W, '#3a4a7a', top, [
    clavel(150, 66, 22, (d, color, i) => P(d, color, i)), P(blob(118, 46, 13, 5), '#5aae5a', 4), P(rod(138, 50, 84, 34, 2.4), '#4a9a4a', 5),
    ...Array.from({ length: 18 }, (_, k) => ([2, 6].includes(k % 7) ? [] : P(rect(k * 14 + 9.6, 14, k * 14 + 18.4, 30, 0), '#24202c', 6))), ...Array.from({ length: 18 }, (_, k) => P(rect(k * 14 + 0.7, -3, k * 14 + 13.3, 30, 0), '#fffdf4', 7)), P(rect(0, -3, W, 34, 0), '#2a2430', 8),
    ...[[30, 74], [222, 72], [206, 46], [58, 58]].map(([x, u], i) => P(join(0, blob(x, u, 4.4, 3.4), rod(x + 3.6, u, x + 3.6, u + 15, 1), rod(x + 3.6, u + 15, x + 9, u + 11, 1.4)), i % 2 ? '#ffe14d' : BLANCO, 10 + i)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 26323, { cast: 4 }), wall(0, W, top, '#4a62a8', { seed: 26325, rough: 0.8 }),
  ]);
}
/** El paredón de la glicina, con lugar para una cartelera. */
function paredonGlicina() {
  const W = 206;
  const flores = ['#a88ae8', '#c8b0ff', '#8a6ad0'];
  return casa(W, '#e8d0b8', 100, [
    bush(26, 98, 30, 10, 26331, { leaves: 60, size: 3.4, flowers: flores, blooms: 18 }), bush(104, 101, 40, 7, 26333, { leaves: 60, size: 3.4, flowers: flores, blooms: 20 }), bush(182, 98, 28, 10, 26335, { leaves: 60, size: 3.4, flowers: flores, blooms: 18 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 26337, cast: 4 }), bush(190, 5, 15, 8, 26339, { leaves: 40, size: 3, flowers: flores, blooms: 6 }),
    { ...plinth(0, W, 8, '#b08a6a', { seed: 26341 }), soft: true }, brickWall(0, W, 100, { seed: 26343, colors: ['#ecd0b0', '#f6dcc0', '#dcbc9a'], mortar: '#fff6e8' }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El strudel, recién salido del horno. */
const esquinaStrudel = () => esquina({
  side: 'left', wall: '#f4c8a0', trim: '#fff6e4', front: '#5a3420', name: 'STRUDEL', board: { bg: '#8a2f3a', fg: '#fff4dc', edge: ORO, cap: 11.4, lit: '#fff0b0' }, stripes: ['#b8424a', '#fff6e4'], back: '#fff8ea', lit: '#ffd890', seed: 26360,
  above: [f.cornice(0, 196, 121, '#fff6e4', { seed: 26361 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const strudel = (x, u, s, i) => [...[-14, -5, 4].map((d) => pieza(rod(x + d * s, u + 13 * s, x + (d + 5) * s, u + 17 * s, 0.9 * s), '#a8622a', 13)), ...[-10, -2, 6].map((d) => pieza(blob(x + d * s, u + 18 * s, 1.4 * s), BLANCO, 14)), pieza(join(0, blob(x + 20 * s, u + 11 * s, 3 * s, 2 * s), blob(x + 21 * s, u + 7 * s, 2.4 * s, 1.8 * s)), '#8a3a2a', 14), liso(blob(x + 20 * s, u + 9.6 * s, 5.4 * s, 7.4 * s), '#ffe0a0', 12, 26363 + i, { bevel: 2 }), liso(rod(x - 15 * s, u + 10 * s, x + 18 * s, u + 10 * s, 8 * s), '#e0a050', 9, 26367 + i, { bevel: 6, shine: 0.6, cast: 4 }), liso(rect(x - 27 * s, u, x + 28 * s, u + 3 * s, 1.2), BLANCO, 10, 26371 + i, { shine: 0.7 })];
    const manzana = (x, u, i) => [pieza(rod(x, u + 9, x + 1.4, u + 13, 0.7), '#6a4a2a', 10), pieza(blob(x + 3.4, u + 12, 2.4, 1.2), '#4fae6a', 10), liso(blob(x, u + 5, 5.4), i % 2 ? '#8ac04a' : '#e8432f', 9, 26375 + i, { bevel: 4, shine: 0.8 })];
    return adentro(strudel(X(0.32), u0 + 16, 1, 0), strudel(X(0.76), u0 + 16, 0.76, 1), [0.5, 0.56].map((k, i) => manzana(X(k), u0 + 16, i)), c.hangingLamp(X(0.5), u0 + 48, u0 + 62, '#d8584a'), c.board(x0, x1, u0 + 16, '#c98d4e', 2.6), [0.2, 0.5, 0.8].map((k) => pieza(rect(X(k) - 2, u0, X(k) + 2, u0 + 13, 0.4), '#8a5a34', 6))); },
});
/** Las malteadas, con su cereza. */
const esquinaMalteadas = () => esquina({
  side: 'right', wall: '#a8e0e0', trim: '#fff6fa', front: '#a83a6a', name: 'MALTEADAS', board: { bg: '#e8568a', fg: '#ffffff', edge: '#ffffff', cap: 9.4, lit: '#fff0f8' }, stripes: ['#ff8ab4', '#ffffff'], back: '#fffaff', lit: '#ffe0ec', seed: 26390,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fff6fa', { seed: 26391, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const vaso = (x, u, s, color, i) => [pieza(blob(x, u + 42 * s, 2.6 * s), '#e8322f', 15, { shine: 0.9 }), pieza(rod(x + 4 * s, u + 30 * s, x + 9 * s, u + 48 * s, 1.1 * s), '#e8432f', 8), liso(join(1, blob(x - 4 * s, u + 33 * s, 5 * s, 4 * s), blob(x + 4 * s, u + 33 * s, 5 * s, 4 * s), blob(x, u + 37 * s, 4.6 * s, 4 * s)), '#fffdf6', 12, 26393 + i, { bevel: 3 }), pieza(rod(x - 5 * s, u + 12 * s, x - 6 * s, u + 26 * s, 0.9 * s), BLANCO, 13), liso(pts([x - 9 * s, u + 31 * s], [x + 9 * s, u + 31 * s], [x + 5.6 * s, u + 7 * s], [x - 5.6 * s, u + 7 * s]), color, 10, 26397 + i, { bevel: 3.4, shine: 0.9, cast: 3 }), pieza(join(0, rect(x - 6 * s, u, x + 6 * s, u + 2.4 * s, 0.8), rect(x - 1.6 * s, u + 1 * s, x + 1.6 * s, u + 8 * s, 0.6)), '#dcecf4', 9, { shine: 0.9 })];
    return adentro(vaso(X(0.16), u0 + 14, 0.96, '#ffb0c8', 0), vaso(X(0.5), u0 + 14, 0.96, '#a86a42', 1), vaso(X(0.84), u0 + 14, 0.96, '#ffe9a0', 2), c.board(x0, x1, u0 + 14, '#d8dce8', 2.6), [0.14, 0.5, 0.86].map((k) => [pieza(blob(X(k), u0 + 9, 6, 1.6), '#e8568a', 8), pieza(rect(X(k) - 1.2, u0, X(k) + 1.2, u0 + 9, 0.4), PLATA, 6)])); },
});

export const CRESPO = {
  'elevador-autos': elevador,
  'casa-campera': casaCampera,
  'casa-claveles': claveles,
  'casa-nube': nube,
  'casa-girasoles': girasoles,
  'casa-cohete': cohete,
  'casa-elefante': elefante,
  'casa-persianas': persianas,
  repuestos,
  camperas,
  guantes,
  pepinos,
  naipes,
  pinguinos,
  yoyos,
  'paredon-autos': paredonAutos,
  'paredon-clavel': paredonClavel,
  'paredon-glicina': paredonGlicina,
  'esquina-strudel': esquinaStrudel,
  'esquina-malteadas': esquinaMalteadas,
};
