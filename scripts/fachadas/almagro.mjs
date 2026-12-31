// Las casas de Almagro: el frontón de paleta, el tambo con la vaca asomada, la casa del abanico, la del damero, el
// teatrito de la estrella, la escuela de circo, la de las mariposas y la de los balcones en onda; los negocios, los
// murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, cielo, firme, fondo, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, molding, painted, plinth, pot, rect, ring, rod, wall, wallLamp, windowAt } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const copa = (x, u, rx, ry, seed, more = {}) => bush(x, u, rx, ry, seed, { leaves: Math.round(rx * ry * 0.16) + 40, size: 5, ...more });
const polar = (x, u, r, a) => [x + r * Math.cos(a), u + r * Math.sin(a)];

// ================================================================== lo que se repite

/** Una vaca de frente, asomada: `u` es el mentón. */
export const vaca = (x, u, s = 1) => [
  ...[-5.4, 5.4].flatMap((d) => [pieza(blob(x + (d + 0.8) * s, u + 24.6 * s, 0.7 * s), BLANCO, 18, { bevel: 0.2 }), pieza(blob(x + d * s, u + 23.6 * s, 2 * s, 2.6 * s), NEGRO, 17, { shine: 0.9 })]),
  ...[-3.6, 3.6].map((d) => pieza(blob(x + d * s, u + 9 * s, 1.5 * s, 2 * s), '#a84a6a', 18)), pieza(rod(x - 4 * s, u + 4 * s, x + 4 * s, u + 4 * s, 0.7 * s), '#a84a6a', 18),
  liso(blob(x, u + 7 * s, 11 * s, 7.4 * s), '#ffb0bc', 14, 25101, { bevel: 4, shine: 0.3 }), pieza(blob(x - 7 * s, u + 24 * s, 5.4 * s, 7 * s), '#4a3a44', 13, { bevel: 1.6 }), liso(join(3 * s, blob(x, u + 24 * s, 11 * s, 11 * s), blob(x, u + 11 * s, 9 * s, 9 * s)), '#fffaf2', 11, 25103, { bevel: 5, cast: 4 }),
  ...[-1, 1].flatMap((d) => [pieza(blob(x + d * 15 * s, u + 27 * s, 4.4 * s, 2.2 * s), '#ffb0bc', 11), pieza(blob(x + d * 15 * s, u + 27 * s, 6.6 * s, 3.8 * s), d < 0 ? '#4a3a44' : '#fffaf2', 9, { bevel: 2 }), pieza(rod(x + d * 6 * s, u + 33 * s, x + d * 9 * s, u + 40 * s, 2 * s), '#e8d0a0', 9)]),
];
/** El tarro de leche. */
const tarro = (x, u, s, i) => [
  pieza(rect(x - 5.6 * s, u + 23 * s, x + 5.6 * s, u + 26 * s, 1), '#eef2f8', 13, { shine: 0.9 }), ...[8, 15].map((k) => pieza(rect(x - 8.4 * s, u + k * s, x + 8.4 * s, u + (k + 1.2) * s, 0.4), '#9aa8bc', 13)),
  liso(join(2, rect(x - 8.4 * s, u, x + 8.4 * s, u + 18 * s, 2), rect(x - 4.6 * s, u + 16 * s, x + 4.6 * s, u + 25 * s, 1)), '#c4d0de', 11, 25111 + i, { bevel: 4, shine: 0.9, cast: 3 }), ...[-1, 1].map((d) => pieza(ring(blob(x + d * 8 * s, u + 17 * s, 3 * s, 4 * s), blob(x + d * 8 * s, u + 17 * s, 1.8 * s, 2.8 * s)), '#9aa8bc', 9)),
];
/** Una mariposa de alas abiertas. */
const mariposa = (x, u, s, a, b, i, P = null) => {
  const q = P ?? ((d, color, k) => liso(d, color, 7 + (k % 10 === 0 ? 4 : k % 10 === 1 ? 2 : 0), 25131 + k, { bevel: 1.8, cast: 3 }));
  return [
    q(join(0, rod(x, u - 7 * s, x, u + 6 * s, 1.5 * s), rod(x, u + 6 * s, x - 4 * s, u + 12 * s, 0.6 * s), rod(x, u + 6 * s, x + 4 * s, u + 12 * s, 0.6 * s)), NEGRO, i * 10),
    q(join(0, ...[-1, 1].flatMap((d) => [blob(x + d * 9 * s, u + 5 * s, 3.4 * s), blob(x + d * 7 * s, u - 6 * s, 2.4 * s)])), b, i * 10 + 1),
    q(join(1, ...[-1, 1].flatMap((d) => [blob(x + d * 9 * s, u + 5 * s, 8 * s, 7 * s), blob(x + d * 7 * s, u - 6 * s, 5.6 * s, 6 * s)])), a, i * 10 + 2),
  ];
};
/** La paleta de madera, girada. */
const paleta = (x, u, s, a, color, P) => { const [mx, mu] = polar(x, u, -26 * s, a); const [nx, nu] = polar(x, u, -11 * s, a); return [P(rod(mx, mu, nx, nu, 3 * s), '#4a3a44', 1), P(join(2, blob(x, u, 13 * s, 14 * s), rod(nx, nu, x, u, 4 * s)), color, 2)]; };

// ================================================================== casas

/** El frontón: la pared verde con sus rayas, la paleta y la pelotita que pica. */
function fronton() {
  const W = 304;
  const [m, top] = [152, 104];
  const Q = (d, color, i) => liso(d, color, i === 1 ? 7 : 8, 25151 + i, { bevel: 2, cast: 4 });
  return casa(W, '#4a9a78', top, [
    f.sign(m - 54, m + 54, 104, 121, 'FRONTÓN', { bg: '#c8402f', fg: CREMA, edge: ORO, cap: 12, seed: 25161, out: 9, lit: '#fff0b0' }),
    // Las paletas cruzadas, y la pelota con los piques.
    paleta(70, 62, 1, 1.05, '#d8944a', Q), paleta(52, 62, 1, 2.1, '#e8b060', Q), liso(blob(222, 66, 8), '#ffffff', 9, 25163, { bevel: 4, cast: 4 }),
    ...[[204, 56, 3], [190, 46, 2.6], [178, 37, 2.2], [168, 30, 1.8]].map(([x, u, r]) => pieza(blob(x, u, r), '#fff6d0', 4)),
    // Las rayas de la cancha.
    liso(rect(12, 26, W - 12, 30, 0.4), '#d8432f', 3, 25165), ...[0, 1, 2, 3, 4].map((k) => pieza(rect(34 + k * 58, 6, 37 + k * 58, 22, 0.4), BLANCO, 3)), pieza(ring(rect(9, 86, W - 9, 89, 0.4), rect(9, 80, 10, 81, 0)), BLANCO, 3),
    // Los reflectores y las gradas de los costados.
    ...[22, W - 22].flatMap((x) => [pieza(join(0, blob(x - 5, 117, 3.6), blob(x + 5, 117, 3.6)), '#fff6c0', 12, { lit: true, shine: 0.8 }), liso(rect(x - 11, 112, x + 11, 122, 2), '#4a5464', 9, 25167), pieza(rod(x, 100, x, 113, 1.6), '#4a5464', 6)]),
    molding(0, W, [[100, 106, 4]], CREMA, { seed: 25169, cast: 5 }), wall(0, W, 101, '#58b48c', { seed: 25171, damp: 0.1 }), copa(66, 110, 50, 18, 25173), copa(244, 110, 50, 18, 25175), cielo(W, 25177),
  ], { lamps: [{ x: 22, up: 104, r: 60, k: 0.9 }, { x: W - 22, up: 104, r: 60, k: 0.9 }, { x: m, up: 90, r: 60, k: 0.5 }] });
}

/** El tambo: la vaca que se asoma por la media puerta y los tarros de leche. */
function tambo() {
  const W = 300;
  const m = 206;
  return casa(W, '#f4e4c4', 104, [
    f.sign(18, 122, 88, 104, 'LECHE FRESCA', { bg: '#3f7ab0', fg: BLANCO, edge: CREMA, cap: 8.4, seed: 25181, out: 8, lit: BLANCO }),
    // La media puerta y la vaca.
    ...[-16, 0, 16].map((d) => pieza(rect(m + d - 0.6, -2, m + d + 0.6, 28, 0), '#7a2f24', 23)), liso(rect(m - 30, 24, m + 30, 30, 1), '#e86a4a', 24, 25183, { cast: 4 }), liso(rect(m - 30, -3, m + 30, 26, 1), '#c8483a', 20, 25185, { cast: 5 }), vaca(m, 31, 0.98),
    adentro(c.hangingLamp(m + 18, 66, 76, ORO), fondo(arch(m - 32, -4, m + 32, 72, 14), '#8a5a34', '#ffd890', 10, 80)), { d: ring(arch(m - 38, -4, m + 38, 75, 18), arch(m - 32, -5, m + 32, 72, 14)), color: painted('#a86a3a', 25187, { damp: 0 }), tall: 8, bevel: 1.8, skin: 0.6, cast: 5 },
    tarro(140, 0, 1.06, 0), tarro(118, 0, 0.9, 1), tarro(272, 0, 1, 2),
    [40, 84].map((x, i) => [windowAt(x, 30, 26, 34, { trim: '#a86a3a', frame: '#c8483a', seed: 25189 + i }), flowerBox(x, 20, 32, 25191 + i, { flowers: ['#ffffff', '#ffd23f'] })]), wallLamp(150, 58, -1), wallLamp(258, 58, 1),
    // El techo a dos aguas del establo, con su gallito.
    pieza(join(0, blob(m, 132, 4, 3), blob(m + 4, 135, 2), pts([m - 3, 132], [m - 9, 137], [m - 7, 130])), '#e8432f', 13), { d: pts([m - 58, 88], [m + 58, 88], [m + 34, 122], [m, 131], [m - 34, 122]), color: painted('#d8684a', 25195, { damp: 0 }), tall: 5, bevel: 2.4, skin: 0.7, cast: 6 }, windowAt(m, 98, 18, 16, { trim: CREMA, frame: '#a86a3a', seed: 25197 }),
    molding(0, W, [[84, 88, 3]], '#e8c890', { seed: 25199, cast: 4 }), plinth(0, W, 9, '#c8a070', { seed: 25201 }), wall(0, W, 106, '#fff2d4', { seed: 25203, damp: 0.2 }), copa(46, 112, 50, 20, 25205), cielo(W, 25207),
  ], { lamps: [{ x: m, up: 52, r: 56, k: 0.9 }, { x: 150, up: 60, r: 24, k: 0.8 }] });
}

/** La casa del abanico: el ventanal de colores que se abre como una cola de pavo real. */
function abanico() {
  const W = 288;
  const m = 144;
  const gajo = (k, r0, r1, n = 9) => { const [a, b] = [Math.PI * (1 - k / n) - 0.03, Math.PI * (1 - (k + 1) / n) + 0.03]; return pts(polar(m, 62, r0, a), polar(m, 62, r1, a), polar(m, 62, r1 + 2, (a + b) / 2), polar(m, 62, r1, b), polar(m, 62, r0, b)); };
  return casa(W, '#d8c0e8', 122, [
    ...Array.from({ length: 9 }, (_, k) => [pieza(gajo(k, 14, 30), k % 2 ? '#ffe08a' : '#ff9ab8', 9, { shine: 0.9, lit: true }), pieza(gajo(k, 33, 50), ['#5ab8d8', '#8ad0a0', '#c89af0'][k % 3], 9, { shine: 0.9, lit: true })]), pieza(blob(m, 63, 9), ORO, 10, { shine: 0.8 }), liso(arch(m - 58, 60, m + 58, 64, 57), '#fff8ec', 6, 25211, { bevel: 3, cast: 6 }),
    door(m, 40, 56, '#5a3f8a', { leaves: 2, trim: '#fff8ec', seed: 25213 }), wallLamp(m - 36, 44, -1), wallLamp(m + 36, 44, 1),
    [44, W - 44].map((x, i) => [windowAt(x, 72, 32, 34, { trim: '#fff8ec', frame: '#5a3f8a', arch: 14, seed: 25215 + i }), pieza(join(0, rod(x - 22, 81, x + 22, 81, 1.2), ...Array.from({ length: 7 }, (_, k) => rod(x - 21 + k * 7, 68, x - 21 + k * 7, 81, 0.7))), '#5a3f8a', 14), liso(rect(x - 25, 63, x + 25, 68, 1.4), '#fff8ec', 13, 25217 + i, { cast: 5 }), windowAt(x, 18, 36, 36, { trim: '#fff8ec', frame: '#5a3f8a', arch: 8, seed: 25219 + i, lace: true })]),
    molding(0, W, [[116, 122, 4], [113, 115.6, 2]], '#fff8ec', { seed: 25221, cast: 5 }), plinth(0, W, 10, '#a88ac0', { seed: 25223 }), wall(0, W, 118, '#e8d2f6', { seed: 25225, damp: 0.2 }), cielo(W, 25227),
  ], { lamps: [{ x: m, up: 80, r: 60, k: 0.8 }, { x: m - 36, up: 46, r: 22, k: 0.8 }, { x: m + 36, up: 46, r: 22, k: 0.8 }] });
}

/** La casa del damero: un tablero de ajedrez en el frente y las piezas en la cornisa. */
function damero() {
  const W = 282;
  const base = (x, u, color, i) => liso(join(1, rect(x - 7, u, x + 7, u + 4, 1), pts([x - 5, u + 4], [x + 5, u + 4], [x + 3, u + 11], [x - 3, u + 11])), color, 8, 25231 + i, { bevel: 2, cast: 3 });
  const torre = (x, u, color, i) => [liso(join(0, rect(x - 5.6, u + 10, x + 5.6, u + 15, 0.4), ...[-4.2, 0, 4.2].map((d) => rect(x + d - 1.3, u + 14, x + d + 1.3, u + 18, 0.2))), color, 9, 25235 + i, { bevel: 1.4, cast: 2 }), base(x, u, color, i)];
  const peon = (x, u, color, i) => [liso(blob(x, u + 13, 4.6), color, 9, 25241 + i, { bevel: 3, cast: 2 }), base(x, u, color, i)];
  const u = 113;
  return casa(W, '#f4f0e4', 112, [
    torre(24, u, '#3a3444', 0), peon(70, u, '#fffaf0', 1), torre(141, u, '#d8432f', 2), peon(212, u, '#3a3444', 3), torre(258, u, '#fffaf0', 4),
    door(141, 38, 58, '#d8432f', { rise: 9, trim: '#3a3444', seed: 25251 }), wallLamp(110, 50, -1), wallLamp(172, 50, 1),
    [48, 234].map((x, i) => [windowAt(x, 24, 38, 38, { trim: '#fffaf0', frame: '#d8432f', seed: 25253 + i }), flowerBox(x, 14, 46, 25255 + i, { flowers: ['#e8432f', '#ffffff'] })]), [48, 141, 234].map((x, i) => windowAt(x, 78, 30, 24, { trim: '#fffaf0', frame: '#d8432f', seed: 25257 + i })),
    molding(0, W, [[107, 113, 4]], '#d8432f', { seed: 25261, cast: 5 }), plinth(0, W, 9, '#3a3444', { seed: 25263 }), { d: rect(0, -3, W, 109, 0.6), color: (x, y) => mixColor(hex((Math.floor(x / 17.6) + Math.floor((H - y) / 17.6)) % 2 ? '#fff8ea' : '#a8b4c8'), hex(BLANCO), 0.1), tall: 1, bevel: 0.6, skin: 0.9, cast: 1, flat: true }, cielo(W, 25265),
  ], { lamps: [{ x: 110, up: 52, r: 24, k: 0.9 }, { x: 172, up: 52, r: 24, k: 0.9 }, { x: 48, up: 90, r: 26, k: 0.6 }, { x: 234, up: 90, r: 26, k: 0.6 }] });
}

/** El teatrito independiente: el galpón con la estrella, la luna de cartón y los reflectores. */
function teatro() {
  const W = 298;
  const m = 150;
  return casa(W, '#4a4a8a', 116, [
    // La estrella de lamparitas.
    ...[0, 1, 2, 3, 4].map((k) => pieza(blob(...polar(m, 112, 13, 1.571 + (k * TAU) / 5), 1.8), '#fff6c0', 15, { lit: true, shine: 0.9 })), liso(f.star(m, 112, 18), '#ffcf3a', 11, 25271, { bevel: 3, cast: 5, shine: 0.4 }),
    f.sign(m - 66, m + 66, 74, 91, 'LA ESTRELLA', { bg: '#2b2750', fg: '#ffe14d', edge: '#ff8ab4', cap: 11, seed: 25273, out: 10, lit: '#fff0b0' }), ...Array.from({ length: 13 }, (_, k) => pieza(blob(m - 66 + k * 11, 71.6, 1.7), k % 2 ? '#fff6c0' : '#ffb0a0', 13, { lit: true })),
    // El telón corrido y el escenario chiquito, que se ve desde la vereda.
    ...[-1, 1].map((d) => ({ d: pts([m + d * 44, 68], [m + d * 14, 68], [m + d * 24, 40], [m + d * 34, 20], [m + d * 36, -3], [m + d * 44, -3]), color: (x) => mixColor(hex('#d8323f'), hex('#8a1a30'), 0.5 + 0.5 * Math.sin(x * 1.1)), tall: 9, bevel: 2, skin: 0.4, cast: 4 })),
    adentro(liso(join(0, blob(m, 42, 11), blob(m, 42, 11)), '#fff0a8', 6, 25275, { bevel: 3 }), pieza(blob(m - 4, 44, 1.4), NEGRO, 9), pieza(blob(m + 4, 44, 1.4), NEGRO, 9), pieza(rod(m - 3, 38, m + 3, 38, 0.8), '#e8703a', 9), pieza(rod(m, 52, m, 68, 0.5), BLANCO, 5), ...[-22, 20].map((d, i) => pieza(f.star(m + d, 54 - i * 6, 4), '#ffffff', 5)), liso(rect(m - 40, -3, m + 40, 10, 0.4), '#c98d4e', 7, 25277), fondo(rect(m - 45, -4, m + 45, 70, 0), '#5a4aa0', '#a88af0', 0, 70)),
    { d: ring(rect(m - 51, -4, m + 51, 74, 2), rect(m - 45, -6, m + 45, 68, 1)), color: painted('#ff8ab4', 25279, { damp: 0 }), tall: 7, bevel: 2, skin: 0.4, cast: 5 },
    [40, W - 38].map((x, i) => [pieza(join(0, rod(x - 9, 30, x + 9, 30, 1), rod(x - 6, 26, x + 6, 26, 1)), '#4a4a8a', 9), i ? [pieza(join(0, blob(x - 3.4, 51, 1.4), blob(x + 3.4, 51, 1.4), rod(x - 3, 44, x + 3, 44, 1)), NEGRO, 12), pieza(blob(x, 48, 9.6), '#ffffff', 9)] : pieza(f.star(x, 48, 11), '#ffffff', 9), liso(rect(x - 16, 21, x + 16, 65, 1), i ? '#e8567a' : '#5ab8e0', 6, 25281 + i, { cast: 3 }), wallLamp(x, 78, i ? 1 : -1)]),
    molding(0, W, [[96, 101, 3.4]], '#ff8ab4', { seed: 25285, cast: 4 }), plinth(0, W, 9, '#3a3870', { seed: 25289 }), { ...wall(0, W, 100, '#6a62b8', { seed: 25291, damp: 0.2 }), tall: 5 }, { d: f.crest(m - 90, m + 90, 100, 32), color: painted('#6a62b8', 25287, { damp: 0 }), tall: 4, bevel: 2, skin: 0.6, cast: 5 }, cielo(W, 25293),
  ], { lamps: [{ x: m, up: 42, r: 62, k: 0.9 }, { x: m, up: 112, r: 34, k: 0.7 }, { x: 40, up: 78, r: 26, k: 0.7 }, { x: W - 38, up: 78, r: 26, k: 0.7 }] });
}

/** La escuela de circo: la carpa en la terraza y el trapecio detrás del ventanal. */
function circo() {
  const W = 306;
  const m = 153;
  const carpa = (x, y) => mixColor(hex(Math.floor((Math.atan2(H - y - 150, x - m) + 9) * 9) % 2 ? '#e8432f' : '#fff6e4'), hex(BLANCO), 0.06);
  return casa(W, '#f8c85a', FULL, [
    { d: pts([m, 134], [m, 127], [m + 15, 130.6]), color: hex('#3f8fc0'), tall: 12, bevel: 0.8, skin: 0 }, pieza(rod(m, 116, m, 134, 1), NEGRO, 9), { d: pts([m - 78, 92], [m + 78, 92], [m + 30, 108], [m, 126], [m - 30, 108]), color: carpa, tall: 6, bevel: 3, skin: 0.5, cast: 7 }, ...Array.from({ length: 13 }, (_, k) => pieza(blob(m - 72 + k * 12, 91, 6.4, 5), k % 2 ? '#fff6e4' : '#3f8fc0', 10, { bevel: 1.6, cast: 3 })),
    // Quien se hamaca, cabeza abajo, y el que espera con las clavas.
    adentro(
      pieza(join(0, blob(m - 14, 36, 1), blob(m - 10, 36, 1)), NEGRO, 17), liso(blob(m - 12, 36, 5.4), '#e2a67c', 14, 25301, { bevel: 3 }), pieza(blob(m - 12, 32.4, 5.8, 3.4), '#7a3a24', 13), pieza(join(0, rod(m - 15, 44, m - 23, 33, 1.8), rod(m - 9, 44, m - 1, 33, 1.8)), '#e2a67c', 12), liso(rect(m - 17, 41, m - 7, 54, 3), '#8a5fc0', 13, 25303, { bevel: 3 }), pieza(join(0, rod(m - 14, 53, m - 15, 63, 2.2), rod(m - 10, 53, m - 9, 63, 2.2)), '#ffcf3a', 11), pieza(rod(m - 26, 62, m + 2, 62, 1.4), '#c98d4e', 14), ...[-24, 0].map((d) => pieza(rod(m + d, 62, m - 12 + (d + 12) * 0.6, 84, 0.6), '#f4e4c0', 9)),
      ...[[34, 38, 0.4], [46, 46, 1.6], [56, 36, 2.6]].map(([d, u, a], i) => pieza(join(1, rod(m + d, u, ...polar(m + d, u, 8, a), 2.2), rod(m + d, u, ...polar(m + d, u, -5, a), 0.9)), ['#e8432f', '#3f8fc0', '#4fae6a'][i], 12)), liso(blob(m - 52, 13, 11), '#e8567a', 9, 25305, { bevel: 6, shine: 0.4 }), pieza(f.star(m - 52, 14, 6), '#ffe14d', 15), liso(pts([m + 32, 0], [m + 62, 0], [m + 57, 12], [m + 37, 12]), '#3f8fc0', 9, 25307), ...[0, 1, 2].map((k) => pieza(f.star(m + 39 + k * 8, 6, 2.6), '#ffe14d', 12)),
      fondo(rect(m - 73, -2, m + 73, 82, 0), '#e8a050', '#fff0b8', 0, 80),
    ),
    ...[-25, 25].map((d) => liso(rect(m + d - 1.6, -3, m + d + 1.6, 83, 0.4), '#b8452f', 18, 25309, { cast: 2 })), { d: ring(rect(m - 80, -4, m + 80, 89, 3), rect(m - 73, -6, m + 73, 82, 1.4)), color: painted('#d8583a', 25311, { damp: 0 }), tall: 9, bevel: 2, skin: 0.5, cast: 5 },
    [34, W - 34].map((x, i) => [i ? door(x, 34, 56, '#3f8fc0', { rise: 9, trim: CREMA, seed: 25313 }) : windowAt(x, 24, 34, 38, { trim: CREMA, frame: '#3f8fc0', arch: 9, seed: 25315 }), i ? [] : flowerBox(x, 14, 40, 25317, { flowers: ['#ffffff', '#e8432f'] })]), banderines(0, 72, 84, 78, 5, 1, 5), banderines(234, 78, W, 84, 5, 2, 5),
    molding(0, W, [[90, 95, 3.4]], CREMA, { seed: 25319, cast: 4 }), plinth(0, W, 9, '#d89a3a', { seed: 25321 }), wall(0, W, 92, '#ffd878', { seed: 25323, damp: 0.2 }), copa(26, 98, 40, 18, 25325), copa(280, 98, 40, 18, 25327), cielo(W, 25329),
  ], { lamps: [{ x: m, up: 48, r: 78, k: 0.9 }, { x: 34, up: 44, r: 28, k: 0.7 }] });
}

/** La casa de las mariposas: se fueron posando en todo el frente. */
function mariposas() {
  const W = 284;
  return casa(W, '#a0dcb8', 112, [
    mariposa(100, 84, 1.15, '#ff9a3a', '#fff0b0', 0), mariposa(190, 92, 0.9, '#5ab0e8', '#ffffff', 1), mariposa(244, 72, 0.8, '#e8567a', '#ffd0e0', 2), mariposa(20, 66, 0.75, '#8a5fc0', '#ffe14d', 3), mariposa(196, 34, 0.7, '#ffcf3a', '#e8703a', 4),
    door(142, 38, 58, '#2f8a6a', { rise: 12, trim: BLANCO, seed: 25341 }), wallLamp(112, 48, -1), wallLamp(172, 50, 1), [52, 234].map((x, i) => [windowAt(x, 24, 40, 36, { trim: BLANCO, frame: '#2f8a6a', arch: 9, seed: 25343 + i }), flowerBox(x, 14, 48, 25345 + i, { flowers: ['#ff8ab4', '#ffe14d', '#ffffff'] })]), windowAt(48, 76, 32, 24, { trim: BLANCO, frame: '#2f8a6a', seed: 25347 }), windowAt(146, 78, 34, 24, { trim: BLANCO, frame: '#2f8a6a', seed: 25348 }), pot(196, 25349, { flowers: ['#ff8ab4'] }), pot(92, 25350, { flowers: ['#ffe14d'] }),
    f.cornice(0, W, 100, BLANCO, { seed: 25351 }), bush(60, 116, 32, 9, 25353, { leaves: 70, size: 4, flowers: ['#ff8ab4', '#ffffff'], blooms: 9 }), bush(224, 116, 34, 9, 25355, { leaves: 70, size: 4, flowers: ['#ffe14d', '#ffffff'], blooms: 9 }), plinth(0, W, 9, '#6ab08a', { seed: 25357 }), wall(0, W, 104, '#b4ecca', { seed: 25359, damp: 0.2 }), cielo(W, 25361),
  ], { lamps: [{ x: 112, up: 50, r: 24, k: 0.9 }, { x: 172, up: 52, r: 24, k: 0.9 }, { x: 52, up: 44, r: 30, k: 0.6 }, { x: 234, up: 44, r: 30, k: 0.6 }] });
}

/** La de los balcones en onda, como si el frente respirara. */
function ondas() {
  const W = 292;
  const onda = (u, color, i) => liso(join(5, ...[44, 146, 248].map((x) => blob(x, u, 42, 7)), rect(0, u - 3, W, u + 2, 2)), color, 12, 25371 + i, { bevel: 4, cast: 6 });
  const reja = (u) => [44, 146, 248].flatMap((x) => [pieza(join(0, rod(x - 34, u + 17, x + 34, u + 17, 1.1), ...Array.from({ length: 9 }, (_, k) => rod(x - 32 + k * 8, u + 4, x - 32 + k * 8, u + 17, 0.6))), '#2f5a7a', 13)]);
  return casa(W, '#ff9a8a', FULL, [
    reja(72), onda(72, '#fff2e0', 0), [44, 146, 248].map((x, i) => [bush(x + (i - 1) * 14, 82, 10, 6, 25375 + i, { leaves: 26, size: 3, flowers: ['#ffe14d'], blooms: 4 }), windowAt(x, 78, 40, 36, { trim: '#fff2e0', frame: '#2f7a9a', arch: 12, seed: 25379 + i })]),
    onda(125, '#fff2e0', 4), door(146, 42, 54, '#2f7a9a', { rise: 14, trim: '#fff2e0', seed: 25385 }), [44, 248].map((x, i) => [windowAt(x, 18, 50, 36, { trim: '#fff2e0', frame: '#2f7a9a', arch: 12, seed: 25387 + i, lace: true })]), wallLamp(98, 44, -1), wallLamp(194, 44, 1),
    plinth(0, W, 10, '#d8705a', { seed: 25391 }), wall(0, W, 126, '#ffb0a0', { seed: 25393, damp: 0.2 }), cielo(W, 25395),
  ], { lamps: [{ x: 98, up: 46, r: 24, k: 0.9 }, { x: 194, up: 46, r: 24, k: 0.9 }, ...[44, 146, 248].map((x) => ({ x, up: 96, r: 32, k: 0.6 }))] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };

/** Trompos de todos los colores, girando. */
const trompos = () => local({
  ...BASE, w: 204, wall: '#ffd07a', seed: 25400, name: 'TROMPOS', board: { bg: '#c8402f', fg: '#ffffff', edge: '#ffe14d', cap: 12, lit: BLANCO }, stripes: ['#e8543a', '#ffe9a0'], front: '#8a2f24', back: '#fff8e4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const trompo = (x, u, s, a, b, i) => [pieza(rod(x, u + 28 * s, x, u + 37 * s, 1.8 * s), '#c98d4e', 10), pieza(pts([x - 2 * s, u + 5 * s], [x + 2 * s, u + 5 * s], [x, u - 2 * s]), '#c4d0de', 11, { shine: 0.9 }), { d: join(2, blob(x, u + 21 * s, 15 * s, 8 * s), pts([x - 13 * s, u + 19 * s], [x + 13 * s, u + 19 * s], [x, u + 2 * s])), color: (px, y) => (Math.floor((H - y - u) / (4.4 * s)) % 2 ? hex(a) : hex(b)), tall: 10, bevel: 5, skin: 0.2, shine: 0.7, cast: 4 }, ...[1, -1].map((d) => pieza(rod(x + d * 18 * s, u + 25 * s, x + d * 20 * s, u + 18 * s, 0.8 * s), a, 5))];
    return adentro(trompo(X(0.5), u0 + 3, 1.42, '#e8432f', '#ffcf3a', 0), trompo(X(0.15), u0 + 33, 0.72, '#3f8fc0', '#ffffff', 1), trompo(X(0.85), u0 + 33, 0.72, '#4fae6a', '#ffe14d', 2), c.board(X(0), X(0.3), u0 + 31, '#8a5a34'), c.board(X(0.7), X(1), u0 + 31, '#8a5a34'), trompo(X(0.15), u0 + 1, 0.7, '#8a5fc0', '#ffb0d0', 3), trompo(X(0.85), u0 + 1, 0.7, '#ff8a3a', '#fff4dc', 4)); },
});
/** Burbujas: el frasco gigante, los aros y las pompas. */
const burbujas = () => local({
  ...BASE, w: 210, wall: '#a8e0f4', seed: 25420, name: 'BURBUJAS', board: { bg: '#2f7ab8', fg: '#ffffff', edge: '#ffb0d8', cap: 11.4, lit: BLANCO }, stripes: ['#5ab8e8', '#ffffff'], front: '#2f5a8a', back: '#eefaff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const pompa = (x, u, r, i) => [pieza(blob(x - r * 0.35, u + r * 0.4, r * 0.24, r * 0.16), BLANCO, 15, { bevel: 0.3 }), { d: blob(x, u, r), color: (px, y) => mixColor(hex(['#ffc0e8', '#b0f0e0', '#c8d0ff', '#fff0b0'][i % 4]), hex('#8ad8ff'), Math.min(1, Math.hypot(px - x, H - y - u) / r)), tall: 8, bevel: r * 0.7, skin: 0, shine: 1, cast: 2 }];
    const frasco = (x, u, s, color, i) => [pieza(rect(x - 6 * s, u + 6 * s, x + 6 * s, u + 15 * s, 1), BLANCO, 12), pieza(blob(x, u + 10.4 * s, 3 * s), '#5ab8e8', 14), liso(rect(x - 5 * s, u + 22 * s, x + 5 * s, u + 29 * s, 1), '#ffcf3a', 11, 25421 + i), liso(join(2, rect(x - 9 * s, u, x + 9 * s, u + 20 * s, 3), rect(x - 4 * s, u + 18 * s, x + 4 * s, u + 23 * s, 1)), color, 9, 25425 + i, { bevel: 4, shine: 0.9, cast: 3 })];
    const aro = (x, u, color) => [{ d: join(0, ring(blob(x, u + 22, 8), blob(x, u + 22, 6)), rod(x, u, x, u + 14, 1.2)), color: hex(color), tall: 9, bevel: 0.9, skin: 0, shine: 0.6 }];
    return adentro(frasco(X(0.3), u0, 1.55, '#e8567a', 0), frasco(X(0.08), u0, 0.9, '#4fae6a', 1), aro(X(0.55), u0, '#ff8a3a'), aro(X(0.68), u0 + 4, '#8a5fc0'), pompa(X(0.82), u0 + 38, 13, 0), pompa(X(0.6), u0 + 47, 7.4, 1), pompa(X(0.94), u0 + 16, 8, 2), pompa(X(0.08), u0 + 46, 7, 3), pompa(X(0.82), u0 + 14, 4.6, 1), pompa(X(0.48), u0 + 55, 4, 0)); },
});
/** Almohadones: la torre que se bambolea. */
const almohadones = () => local({
  ...BASE, w: 220, wall: '#e8b0d0', seed: 25440, name: 'ALMOHADONES', board: { bg: '#8a3a7a', fg: '#ffffff', edge: '#ffcf4a', cap: 9.6, lit: BLANCO }, stripes: ['#a84a94', '#ffe0f0'], front: '#6a2f5a', back: '#fff6fa',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const cojin = (x, u, w, h, a, i, dibujo = 0) => [dibujo ? pieza(dibujo === 1 ? f.star(x, u + h / 2, h * 0.34) : blob(x, u + h / 2, h * 0.24), BLANCO, 14) : [], ...[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([d, e]) => pieza(blob(x + d * (w / 2 + 0.6), u + e * h, 1.8), '#ffcf3a', 11)), { d: join(3, rect(x - w / 2 + 2, u + 1, x + w / 2 - 2, u + h - 1, 5), ...[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([d, e]) => blob(x + d * (w / 2 - 2), u + e * (h - 3) + 1.5, 2.4))), color: i % 3 === 1 ? (px) => (Math.floor(px / 4) % 2 ? hex(a) : hex('#fff4e4')) : painted(a, 25441 + i, { damp: 0 }), tall: 8, bevel: 5, skin: 0.6, cast: 3 }].flat();
    return adentro([0, 1, 2, 3].map((k) => cojin(X(0.5) + [0, 3, -2.4, 2][k], u0 + k * 13.4, 46 - k * 4, 14.4, VIVOS[[4, 2, 7, 6][k]], k)), cojin(X(0.14), u0, 32, 27, '#3f8fc0', 6, 1), cojin(X(0.15), u0 + 32, 28, 24, '#ff8a3a', 9, 2), cojin(X(0.86), u0, 32, 27, '#4fae6a', 12, 2), cojin(X(0.86), u0 + 32, 28, 24, '#e8432f', 15, 1), c.board(X(0), X(0.29), u0 + 31.6, '#8a5a34'), c.board(X(0.71), X(1), u0 + 31.6, '#8a5a34')); },
});
/** Tazas: ninguna es igual a otra. */
const tazas = () => local({
  ...BASE, w: 200, wall: '#c0e0a8', seed: 25460, name: 'TAZAS', board: { bg: '#3a6a3a', fg: '#fff4dc', edge: '#ffb06a', cap: 13, lit: '#fff0d0' }, stripes: ['#5a9a4a', '#fff4dc'], front: '#3a5a34', back: '#fbfff0', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const taza = (x, u, s, a, cara, i) => [cara ? [pieza(join(0, blob(x - 3 * s, u + 9 * s, 1 * s), blob(x + 3 * s, u + 9 * s, 1 * s)), NEGRO, 13), pieza(rod(x - 1.8 * s, u + 5.4 * s, x + 1.8 * s, u + 5.4 * s, 0.6 * s), '#d8432f', 13)] : pieza(rect(x - 8 * s, u + 6 * s, x + 8 * s, u + 9 * s, 0.4), BLANCO, 12), pieza(blob(x, u + 14.6 * s, 7.6 * s, 1.6 * s), '#6a3a24', 12, { bevel: 0.6 }), liso(join(1.4, rect(x - 9 * s, u + 5 * s, x + 9 * s, u + 15.6 * s, 1.4), blob(x, u + 6 * s, 8 * s, 6 * s)), a, 9, 25461 + i, { bevel: 4, shine: 0.8, cast: 3 }), { d: ring(blob(x + 10.6 * s, u + 9 * s, 5 * s), blob(x + 10.6 * s, u + 9 * s, 2.8 * s)), color: hex(a), tall: 7, bevel: 1.2, skin: 0.1, shine: 0.8 }].flat();
    return adentro(taza(X(0.48), u0 + 1, 1.9, '#e8567a', true, 0), [0.4, 0.5, 0.6].map((k, i) => pieza(join(1, blob(X(k) - 3, u0 + 38 + (i % 2) * 3, 1.4, 4), blob(X(k) - 1, u0 + 45 + (i % 2) * 3, 1.4, 4)), '#e8eef4', 5)), ...[0.1, 0.86].flatMap((k, i) => [taza(X(k), u0 + 1, 0.82, ['#3f8fc0', '#ffcf3a'][i], !i, 1 + i), taza(X(k), u0 + 22, 0.82, ['#ff8a3a', '#8a5fc0'][i], !!i, 3 + i), taza(X(k), u0 + 43, 0.82, ['#4fae6a', '#e8432f'][i], !i, 5 + i)]), ...[21, 42].flatMap((u) => [c.board(X(0), X(0.24), u0 + u, '#8a5a34'), c.board(X(0.75), X(1), u0 + u, '#8a5a34')])); },
});
/** Abanicos abiertos como soles. */
const abanicos = () => local({
  ...BASE, w: 212, wall: '#f8a890', seed: 25480, name: 'ABANICOS', board: { bg: '#7a2440', fg: '#ffe9b0', edge: '#ffcf4a', cap: 11.4, lit: '#fff0b0' }, stripes: ['#a83454', '#ffe9c0'], front: '#5a1f34', back: '#fff8f0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const ab = (x, u, r, a, b, i) => [pieza(blob(x, u, 1.8), ORO, 14, { shine: 0.9 }), ...Array.from({ length: 8 }, (_, k) => pieza(rod(x, u, ...polar(x, u, r * 0.96, 0.24 + (k * (Math.PI - 0.48)) / 7), 0.6), '#7a3a24', 12, { bevel: 0.3 })), { d: pts([x, u], ...Array.from({ length: 13 }, (_, k) => polar(x, u, r * (k % 2 ? 1.03 : 0.97), 0.18 + (k * (Math.PI - 0.36)) / 12))), color: (px, y) => { const q = Math.hypot(px - x, H - y - u) / r; return q > 0.86 || (q > 0.42 && q < 0.5) ? hex(b) : hex(a); }, tall: 8, bevel: 1.4, skin: 0.3, cast: 4 }];
    return adentro(ab(X(0.5), u0 + 6, 40, '#e8432f', '#ffcf3a', 0), ab(X(0.17), u0 + 36, 21, '#3fa8a0', '#fff0d0', 1), ab(X(0.83), u0 + 36, 21, '#8a5fc0', '#ffb0d8', 2), ab(X(0.12), u0 + 5, 18, '#ffcf3a', '#e8703a', 3), ab(X(0.88), u0 + 5, 18, '#3f8fc0', '#ffffff', 4)); },
});
/** Imanes: las herraduras rojas con sus clavitos pegados. */
const imanes = () => local({
  ...BASE, w: 198, wall: '#c8ccd8', seed: 25500, name: 'IMANES', board: { bg: '#2f3448', fg: '#ff7a5a', edge: '#ffffff', cap: 13, lit: '#ffd0c0' }, stripes: ['#e8432f', '#f4f6fa'], front: '#2f3448', back: '#f4f6fc', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const iman = (x, u, s, color, i) => [...[-1, 1].map((d) => pieza(rect(x + (d * 11 - 4.8) * s, u, x + (d * 11 + 4.8) * s, u + 8 * s, 0.4), '#c4ccda', 12, { shine: 0.9 })), liso(join(0, ...[-1, 1].map((d) => rod(x + d * 11 * s, u + 5 * s, x + d * 11 * s, u + 18 * s, 4.7 * s)), ...Array.from({ length: 10 }, (_, k) => rod(...polar(x, u + 18 * s, 11 * s, (k * Math.PI) / 10), ...polar(x, u + 18 * s, 11 * s, ((k + 1) * Math.PI) / 10), 4.7 * s))), color, 9, 25501 + i, { bevel: 3, shine: 0.7, cast: 4 })];
    const clavo = (x, u, a) => pieza(join(0, rod(x, u, ...polar(x, u, 9, a), 0.8), blob(x, u, 1.6)), '#8a96aa', 12, { shine: 0.8 });
    const bicho = (x, u, color, i) => [pieza(join(0, blob(x - 2.4, u + 2, 1), blob(x + 2.4, u + 2, 1)), NEGRO, 13), liso(i % 2 ? f.star(x, u, 8.6) : blob(x, u, 7), color, 9, 25511 + i, { bevel: 2.6, cast: 2 })];
    return adentro(...[[-20, 5, 4.4], [-12, 2, 4.9], [12, 3, 4.5], [20, 5, 5], [16, 0, 4.7]].map(([d, k, a]) => clavo(X(0.5) + d, u0 + 13 + k, a)), iman(X(0.5), u0 + 16, 1.24, '#e8432f', 0), bicho(X(0.1), u0 + 48, '#ffcf3a', 1), bicho(X(0.9), u0 + 48, '#4fae6a', 0), bicho(X(0.1), u0 + 27, '#8a5fc0', 2), bicho(X(0.9), u0 + 27, '#ff8a3a', 3), bicho(X(0.1), u0 + 8, '#3f8fc0', 5), bicho(X(0.9), u0 + 8, '#e8567a', 4)); },
});
/** Turrones y garrapiñadas, en torres. */
const turrones = () => local({
  ...BASE, w: 214, wall: '#f4d8b0', seed: 25520, name: 'TURRONES', board: { bg: '#7a4a2a', fg: '#ffffff', edge: '#ffcf4a', cap: 11.4, lit: '#fff0d0' }, stripes: ['#a8683a', '#fff0d4'], front: '#6a3f24', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const turron = (x, u, w, i) => [...Array.from({ length: Math.floor(w / 7) }, (_, k) => pieza(blob(x - w / 2 + 4.6 + k * 7, u + 5 + (k % 2) * 3, 2.2, 1.6), ['#c8803a', '#8ab04a', '#a8602a'][(k + i) % 3], 11)), liso(rect(x - w / 2, u, x + w / 2, u + 12, 1.6), '#fff4dc', 9, 25521 + i, { bevel: 2.4, cast: 3 })];
    const cono = (x, u, i) => [...[[-4, 24], [0, 26], [4, 24], [-2, 28.6], [2, 28.6], [0, 31]].map(([d, k]) => pieza(blob(x + d, u + k, 2.8), '#a84a2a', 11, { shine: 0.8, bevel: 2 })), { d: pts([x - 7.4, u + 24], [x + 7.4, u + 24], [x, u]), color: (px) => (Math.floor((px - x + 40) / 3) % 2 ? hex('#e8432f') : hex('#fff4e4')), tall: 9, bevel: 2, skin: 0.2, cast: 3 }];
    return adentro([0, 1, 2, 3].map((k) => turron(X(0.5), u0 + 1 + k * 12.6, 54 - k * 9, k)), ...[0.08, 0.2, 0.8, 0.92].map((k, i) => cono(X(k), u0 + 1, i)), ...[0.14, 0.86].map((k, i) => turron(X(k), u0 + 38, 34, 5 + i)), c.board(X(0), X(0.29), u0 + 37.6, '#8a5a34'), c.board(X(0.71), X(1), u0 + 37.6, '#8a5a34')); },
});

// ================================================================== murales

/** La vaca que salta la luna. */
function paredonVaca() {
  const W = 256;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 25601 + i));
  const x = 116;
  return casa(W, '#3a3a7a', top, [
    P(join(0, blob(x + 47, 73, 1.6), blob(x + 58, 64, 1)), NEGRO, 0), P(blob(x + 57, 64, 7, 5), '#ffb0bc', 1), P(join(0, rod(x + 38, 82, x + 35, 89, 1.8), rod(x + 45, 83, x + 46, 90, 1.8)), '#e8d0a0', 2), P(join(0, blob(x - 12, 62, 10, 8), blob(x + 14, 54, 8, 6), blob(x + 40, 76, 5, 6)), '#4a3a54', 3),
    P(blob(x - 4, 42, 7, 5), '#ffb0bc', 4), P(join(3, blob(x, 57, 32, 15), blob(x + 46, 70, 13, 11), rod(x + 24, 62, x + 44, 70, 8), rod(x + 22, 50, x + 40, 38, 4), rod(x + 14, 48, x + 28, 32, 4), rod(x - 22, 50, x - 40, 40, 4), rod(x - 16, 48, x - 32, 32, 4)), '#fffaf4', 5), P(join(0, rod(x - 30, 62, x - 46, 74, 1.4), blob(x - 47, 76, 4)), '#fffaf4', 6),
    P(join(0, blob(x + 10, 20, 3), blob(x - 16, 14, 4), blob(x + 24, 9, 2.4)), '#f0c860', 7), P(blob(x + 2, 8, 42, 26), '#ffe89a', 8), ...[[22, 78], [48, 88], [206, 84], [234, 62], [24, 40], [214, 30], [240, 88]].map(([sx, u], i) => P(f.star(sx, u, 4), '#ffffff', 10 + i)),
    pintado(rect(0, -3, W, 5, 0), '#5a5aa0', 25631), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 25633, { cast: 4 }), wall(0, W, top, '#4a4aa0', { seed: 25635, rough: 0.8 }),
  ]);
}
/** El partido de paleta: la pelota que viene y las dos paletas. */
function paredonPaleta() {
  const W = 250;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 25641 + i));
  return casa(W, '#ffb84a', top, [
    paleta(64, 58, 1.35, 0.9, '#c8683a', (d, color, i) => P(d, color, i)), paleta(196, 44, 1.2, 2.4, '#3f8fc0', (d, color, i) => P(d, color, 4 + i)), P(blob(132, 70, 11), '#ffffff', 8), ...[[112, 60, 6], [98, 52, 0], [150, 62, 5], [164, 54, 4]].filter((q) => q[2]).map(([x, u, r], i) => P(blob(x, u, r), '#fff0c0', 9 + i)),
    ...Array.from({ length: 10 }, (_, k) => P(pts(polar(132, 70, 17, (k * TAU) / 10 - 0.08), polar(132, 70, 26, (k * TAU) / 10), polar(132, 70, 17, (k * TAU) / 10 + 0.08)), '#e8432f', 14 + k)), P(rect(0, 18, W, 21, 0), '#ffffff', 26),
    pintado(rect(0, -3, W, 18, 0), '#4fae8a', 25671), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 25673, { cast: 4 }), wall(0, W, top, '#ffc85a', { seed: 25675, rough: 0.8 }),
  ]);
}
/** El paredón del jazmín, con lugar para una cartelera. */
function paredonJazmin() {
  const W = 206;
  return casa(W, '#c8d0c0', 100, [
    bush(22, 98, 26, 9, 25681, { leaves: 60, size: 3.4, flowers: [BLANCO], blooms: 12 }), bush(102, 101, 36, 7, 25683, { leaves: 60, size: 3.4, flowers: [BLANCO], blooms: 14 }), bush(184, 98, 26, 9, 25685, { leaves: 60, size: 3.4, flowers: [BLANCO], blooms: 12 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 25687, cast: 4 }), bush(16, 5, 15, 8, 25689, { leaves: 40, size: 3, flowers: [BLANCO], blooms: 5 }),
    { ...plinth(0, W, 8, '#8a9a88', { seed: 25691 }), soft: true }, brickWall(0, W, 100, { seed: 25693, colors: ['#c4d2bc', '#d2decb', '#b4c4ac'], mortar: '#f0f4e8' }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** Los flanes: temblorosos, con dulce de leche y crema. */
const esquinaFlanes = () => esquina({
  side: 'left', wall: '#ffe0a0', trim: '#fff6e4', front: '#7a4a24', name: 'FLANES', board: { bg: '#a85a24', fg: '#fff4dc', edge: BLANCO, cap: 12.4, lit: '#fff0b0' }, stripes: ['#e8a03a', '#fff6e4'], back: '#fff6e0', lit: '#ffd890', seed: 25700,
  above: [f.cornice(0, 196, 121, '#fff6e4', { seed: 25701 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const flan = (x, u, s, i) => [pieza(blob(x, u + 27 * s, 2 * s), '#e8432f', 15, { shine: 0.8 }), pieza(join(1, blob(x - 3 * s, u + 23 * s, 4 * s, 3 * s), blob(x + 3 * s, u + 23 * s, 4 * s, 3 * s)), BLANCO, 14, { bevel: 2 }), liso(join(1.6, rect(x - 11 * s, u + 16 * s, x + 11 * s, u + 21 * s, 2), rod(x - 8 * s, u + 17 * s, x - 9 * s, u + 9 * s, 1.8 * s), rod(x + 3 * s, u + 17 * s, x + 3 * s, u + 11 * s, 1.8 * s), rod(x + 9 * s, u + 17 * s, x + 11 * s, u + 7 * s, 1.6 * s)), '#a8521f', 12, 25703 + i, { shine: 0.9 }), liso(pts([x - 15 * s, u + 3 * s], [x + 15 * s, u + 3 * s], [x + 11 * s, u + 20 * s], [x - 11 * s, u + 20 * s]), '#ffc84a', 9, 25707 + i, { bevel: 4, shine: 0.8, cast: 3 }), liso(rect(x - 20 * s, u, x + 20 * s, u + 3.4 * s, 1.4), BLANCO, 10, 25711 + i, { shine: 0.7 })];
    return adentro(flan(X(0.27), u0 + 16, 1.06, 0), flan(X(0.75), u0 + 16, 0.9, 1), [0.5].map((k) => c.hangingLamp(X(k), u0 + 48, u0 + 62, '#e8903a')), c.board(x0, x1, u0 + 16, '#c98d4e', 2.6), [0.2, 0.5, 0.8].map((k) => pieza(rect(X(k) - 2, u0, X(k) + 2, u0 + 13, 0.4), '#8a5a34', 6))); },
});
/** La cremona: la corona de hojaldre más grande del barrio. */
const esquinaCremona = () => esquina({
  side: 'right', wall: '#a0d0c0', trim: '#fff6e4', front: '#2f5a4a', name: 'CREMONA', board: { bg: '#2f6a54', fg: '#ffffff', edge: '#ffcf6a', cap: 11.4, lit: '#fff0d0' }, stripes: ['#3f8a6a', '#fff6e4'], back: '#fffaf0', lit: '#ffdca0', seed: 25720,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fff6e4', { seed: 25721, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const cremona = (x, u, r, i) => [...Array.from({ length: 11 }, (_, k) => { const a = (k * TAU) / 11; return liso(join(1, blob(...polar(x, u, r * 0.82, a), r * 0.26), rod(...polar(x, u, r * 0.56, a), ...polar(x, u, r * 0.98, a), r * 0.13)), k % 2 ? '#e8a850' : '#dc9440', 11, 25723 + i * 12 + k, { bevel: 2.6, shine: 0.5, cast: 2 }); }), liso(ring(blob(x, u, r * 0.84), blob(x, u, r * 0.42)), '#f0bc68', 9, 25749 + i, { bevel: 3 })];
    return adentro(cremona(X(0.28), u0 + 37, 19, 0), cremona(X(0.78), u0 + 32, 14, 1), c.pastries(X(0.5), X(0.66), u0 + 14, 25753), c.board(x0, x1, u0 + 14, '#8a5a34', 2.6), [0.14, 0.5, 0.86].map((k) => pieza(rect(X(k) - 2, u0, X(k) + 2, u0 + 12, 0.4), '#8a5a34', 6))); },
});

export const ALMAGRO = {
  'fronton-paleta': fronton,
  'tambo-vaca': tambo,
  'casa-abanico': abanico,
  'casa-damero': damero,
  'teatro-estrella': teatro,
  'escuela-circo': circo,
  'casa-mariposas': mariposas,
  'casa-ondas': ondas,
  trompos,
  burbujas,
  almohadones,
  tazas,
  abanicos,
  imanes,
  turrones,
  'paredon-vaca': paredonVaca,
  'paredon-paleta': paredonPaleta,
  'paredon-jazmin': paredonJazmin,
  'esquina-flanes': esquinaFlanes,
  'esquina-cremona': esquinaCremona,
};
