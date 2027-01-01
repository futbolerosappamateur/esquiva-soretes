// Las casas de Floresta, el barrio de las olimpíadas: la medalla, la antorcha, el silbato, el guante, la raqueta, el
// cronómetro, la pesa y la pileta; los negocios de deportes, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado.
import { both, cut, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, molding, plinth, rect, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, ORO] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a'];
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 66000 + i }), flowerBox(x, 18, 38, 66002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 66050 + i, ...more });
const fiesta = (x0, x1, u, i) => blando(banderines(x0, u, x1, u, Math.round((x1 - x0) / 15), i, 5));
const puerta = (x, w, h, col, i, tall, trim = CREMA) => alto(door(x, w, h, col, { rise: Math.round(w * 0.35), trim, seed: 66080 + i }), tall);
const redondas = (m, d, u, i, tall, r = 8.4, trim = CREMA) => [-1, 1].map((k, j) => alto(ojoDeBuey(m + k * d, u, r, trim, 66090 + i * 2 + j), tall));
/** Un aro de radio r y grosor w. */
const aro = (x, u, r, w) => cut(blob(x, u, r + w / 2), blob(x, u, r - w / 2));
const mezcla = (a, b, fn) => (x, y) => mixColor(hex(a), hex(b), 0.5 + 0.5 * fn(x, y));
const rayo = (x, u, x1, u1, r, col, tall, i) => liso(rod(x, u, x1, u1, r), col, tall, 66110 + i, { bevel: r * 0.6, cast: 3 });
/** Una pelotita suelta, para el pasto de adelante. */
const pelota = (x, r, col, i) => blando([pieza(curva([[x - r * 0.8, r * 0.7], [x, r * 1.2], [x + r * 0.8, r * 0.7]], 1), BLANCO, 30), liso(blob(x, r - 2, r), col, 20, 66700 + i, { bevel: r * 0.6, cast: 5 })]);

// ================================================================== casas

/** La medalla: se la ganó el que llegó primero a la inmobiliaria. */
function medalla() {
  const W = 392;
  const m = 152;
  return casa(W, '#d4ecfc', 131, [
    puerta(m, 32, 40, '#e8432f', 0, 62), redondas(m, 31, 36, 0, 56, 7.6), ojos(m, 80, 14, 8.6, 60, 0), sonrisa(m, 65, 11, '#8a4a0a', 58), cachetes(m, 68, 28, '#ff9a5a', 56, 0),
    grande(blob(m, 50, 44, 50), '#ffd84a', 50, 0, { bevel: 8, shine: 0.9 }), grande(blob(m, 48, 56, 58), mezcla('#f0a81e', '#ffc83a', (x, y) => Math.sin((x + y) * 0.08)), 40, 1, { bevel: 9, shine: 0.9 }),
    ...Array.from({ length: 18 }, (_, k) => pieza(blob(...polar(m, 48, 51, (k * TAU) / 18), 2), '#fff0a0', 52)),
    [-1, 1].map((d, i) => [grande(pts([m + d * 8, 96], [m + d * 34, 88], [m + d * 74, 131], [m + d * 38, 131]), i ? '#3f7ae0' : '#e8432f', 32, 2 + i, { bevel: 5, shine: 0.3 }), rayo(m + d * 22, 94, m + d * 55, 130, 3, BLANCO, 38, i)]),
    pelota(258, 11, '#ff8a3a', 0), ventana(354, '#2f6ab0', ['#ff5a8a', ORO], 0), fiesta(244, 328, 112, 0), fiesta(4, 74, 112, 2), cierre(W, 82, '#3a6a98', '#a4cff0', 0),
  ], luces([[m - 31, 36], [m + 31, 36]], 354));
}

/** La antorcha: el fuego no se apaga porque nadie sabe dónde está la llave. */
function antorcha() {
  const W = 386;
  const m = 150;
  return casa(W, '#dcd8fc', 131, [
    puerta(m, 30, 38, '#4f9af0', 1, 62), ojos(m, 74, 15, 8.4, 64, 3), sonrisa(m, 60, 10, '#6a3a0a', 62), cachetes(m, 63, 30, '#ff9a6a', 60, 3),
    grande(rect(m - 62, 80, m + 62, 92, 5), '#fff0b0', 54, 10, { bevel: 5, shine: 0.9 }), [[-34, 30], [34, 30]].map(([d, u], i) => liso(f.star(m + d, u, 7), BLANCO, 56, 66150 + i, { bevel: 2 })),
    grande(pts([m - 56, 84], [m + 56, 84], [m + 34, 44], [m + 44, -4], [m - 44, -4], [m - 34, 44]), mezcla('#e89a1e', '#ffc84a', (x) => Math.cos((x - m) * 0.09)), 46, 11, { bevel: 9, shine: 0.9 }),
    grande(join(5, blob(m, 92, 18, 14), pts([m - 14, 96], [m + 14, 96], [m + 3, 122])), '#fff0a0', 42, 12, { bevel: 7, shine: 0.6, cast: 3 }), grande(join(6, blob(m, 92, 34, 18), pts([m - 32, 96], [m - 8, 100], [m - 20, 122]), pts([m + 32, 96], [m + 8, 100], [m + 22, 120]), pts([m - 12, 100], [m + 12, 100], [m + 1, 128])), '#ffb01e', 36, 13, { bevel: 8, shine: 0.6, cast: 4 }),
    grande(join(6, blob(m, 90, 50, 20), pts([m - 50, 94], [m - 20, 100], [m - 42, 128]), pts([m + 50, 94], [m + 20, 100], [m + 44, 126]), pts([m - 16, 100], [m + 16, 100], [m - 4, 131])), '#f0502a', 28, 14, { bevel: 8, shine: 0.5 }),
    ventana(348, '#5a4ab0', ['#ff8a3a', BLANCO], 4), fiesta(226, 322, 112, 1), fiesta(4, 76, 112, 3), cierre(W, 82, '#5a50a8', '#bcb2f4', 4),
  ], luces([[m, 106, 40]], 348));
}

/** El silbato: la hora de comer se anuncia sola. */
function silbato() {
  const W = 404;
  const m = 140;
  return casa(W, '#d8f0d0', 131, [
    puerta(m, 32, 40, '#ffcf3a', 2, 60), redondas(m, 32, 36, 2, 54, 7.8), ojos(m, 84, 15, 8.8, 60, 6), sonrisa(m, 69, 11, '#5a0e0a', 58), cachetes(m, 72, 30, '#ff9a8a', 56, 6),
    // La bolita de adentro, que asoma por la ranura.
    liso(blob(m + 76, 98, 9), '#fff0c0', 50, 66200, { bevel: 5 }), pieza(rect(m + 60, 90, m + 96, 108, 4), '#5a100c', 47),
    grande(join(8, blob(m, 56, 56, 60), rect(m, 72, m + 128, 114, 6)), mezcla('#d82a20', '#f0503a', (x, y) => Math.sin(y * 0.07)), 42, 20, { bevel: 12, shine: 0.8 }), liso(rect(m + 118, 76, m + 130, 110, 3), '#ffcf3a', 48, 66201, { bevel: 3, shine: 0.8 }),
    grande(aro(m - 62, 92, 15, 5), ORO, 34, 21, { bevel: 4, shine: 0.9 }), rayo(m - 76, 92, m - 128, 112, 3, '#4f9af0', 30, 4), rayo(m - 128, 112, m - 142, 104, 3, '#4f9af0', 30, 5),
    // Lo que suena.
    blando([[286, 104], [300, 92], [286, 80]].map(([x, u], i) => liso(rod(x, u, x + 16, u + (1 - i) * 7, 2.4), ORO, 22, 66204 + i, { bevel: 1.6 }))),
    ventana(366, '#5a8a3a', ['#e8432f', BLANCO], 8), fiesta(310, 340, 112, 2), pelota(250, 10, '#4f9af0', 1), cierre(W, 82, '#5a8a4a', '#bce0a0', 8),
  ], luces([[m - 32, 36], [m + 32, 36]], 366));
}

/** El guante: acá el timbre se toca despacito. */
function guante() {
  const W = 390;
  const m = 152;
  return casa(W, '#fcf0c0', 131, [
    puerta(m, 32, 34, '#3fa87a', 3, 62), ojos(m, 92, 15, 9, 60, 9), sonrisa(m, 77, 11, '#5a0a1a', 58), cachetes(m, 80, 30, '#ff9ab4', 56, 9),
    // El puño de la manga, con sus cordones.
    grande(rect(m - 50, -4, m + 50, 40, 6), CREMA, 48, 30, { bevel: 6, shine: 0.3 }), [-1, 1].map((d) => [0, 1, 2].map((k) => rayo(m + d * 26, 8 + k * 10, m + d * 42, 12 + k * 10, 1.8, '#e8432f', 54, 6 + k + (d > 0 ? 3 : 0)))),
    grande(join(9, blob(m, 84, 58, 46), rect(m - 48, 30, m + 48, 80, 14)), mezcla('#c8203a', '#ee4458', (x, y) => Math.sin((x - m) * 0.05 + 1)), 40, 31, { bevel: 14, shine: 0.9 }), grande(join(6, blob(m + 64, 70, 19, 24), rod(m + 60, 54, m + 42, 40, 13)), '#d8304a', 46, 32, { bevel: 10, shine: 0.9 }),
    blando([[40, 116, 8], [64, 124, 5], [30, 96, 5]].map(([x, u, r], i) => liso(f.star(x, u, r), ORO, 20, 66230 + i, { bevel: 2 }))), pelota(262, 12, '#a870f0', 2),
    ventana(352, '#b0862a', ['#ff5a8a', BLANCO], 12), fiesta(246, 326, 112, 3), cierre(W, 82, '#a8883a', '#f4d88a', 12),
  ], luces([[m - 40, 20], [m + 40, 20]], 352));
}

/** La raqueta: las visitas entran con saque. */
function raqueta() {
  const W = 394;
  const m = 152;
  const dentro = blob(m, 84, 50, 40);
  return casa(W, '#d0f4e4', 131, [
    puerta(m, 30, 38, '#ff8a3a', 4, 62), ojos(m, 92, 16, 9, 60, 12), sonrisa(m, 77, 12, '#1a4a6a', 58), cachetes(m, 80, 33, '#ff9ab4', 56, 12),
    ...Array.from({ length: 9 }, (_, k) => pieza(both(rect(m - 52 + k * 13 - 0.9, 40, m - 52 + k * 13 + 0.9, 128, 0), dentro), '#9ac8dc', 46)), ...Array.from({ length: 7 }, (_, k) => pieza(both(rect(m - 52, 48 + k * 12, m + 52, 49.8 + k * 12, 0), dentro), '#9ac8dc', 47)),
    pieza(dentro, '#f4fcff', 42), grande(cut(blob(m, 84, 62, 47), blob(m, 84, 50, 37)), mezcla('#2f6ad0', '#5a9af4', (x) => Math.sin((x - m) * 0.05)), 48, 40, { bevel: 6, shine: 0.8 }),
    grande(join(5, rect(m - 32, -4, m + 32, 34, 5), pts([m - 32, 30], [m + 32, 30], [m + 46, 52], [m - 46, 52])), '#2f6ad0', 44, 41, { bevel: 7, shine: 0.6 }), [0, 1, 2].map((k) => [-1, 1].map((d) => rayo(m + d * 20, 4 + k * 10, m + d * 31, 9 + k * 10, 1.8, BLANCO, 52, 12 + k + (d > 0 ? 3 : 0)))),
    blando([pieza(curva([[258, 78], [268, 84], [270, 96]], 1.2), BLANCO, 30), liso(blob(264, 88, 12), '#d4f04a', 22, 66260, { bevel: 7, cast: 6 }), ...[0, 1, 2].map((k) => liso(rod(228 - k * 3, 78 + k * 8, 244, 80 + k * 7, 1.4), BLANCO, 20, 66261 + k, { bevel: 1 }))]),
    ventana(356, '#2a7a5a', ['#ff8a3a', BLANCO], 16), fiesta(290, 330, 112, 4), fiesta(4, 74, 112, 0), cierre(W, 82, '#3a8a68', '#a0e0c0', 16),
  ], luces([[m - 50, 20], [m + 50, 20]], 356));
}

/** El cronómetro: del dormitorio a la cocina, cuatro segundos y dos décimas. */
function cronometro() {
  const W = 388;
  const m = 150;
  return casa(W, '#fce0c4', 131, [
    puerta(m, 32, 38, '#a870f0', 5, 62), redondas(m, 30, 34, 5, 56, 7.2), ojos(m, 76, 14, 8.6, 60, 15), sonrisa(m, 62, 10, '#2a3a6a', 58), cachetes(m, 65, 27, '#ff9a8a', 56, 15),
    rayo(m, 90, m + 20, 97, 2, '#e8432f', 57, 20), liso(blob(m, 90, 4), '#e8432f', 60, 66290, { bevel: 2 }), ...Array.from({ length: 12 }, (_, k) => pieza(rod(...polar(m, 54, 43, (k * TAU) / 12), ...polar(m, 54, k % 3 ? 40 : 37, (k * TAU) / 12), k % 3 ? 1 : 1.7), '#3a4a7a', 54)),
    grande(blob(m, 54, 48, 50), '#fffaf0', 48, 50, { bevel: 5, shine: 0.6 }), grande(blob(m, 54, 58, 60), mezcla('#8a9ab4', '#c4d0e0', (x, y) => Math.sin((x - y) * 0.06)), 40, 51, { bevel: 10, shine: 1 }),
    grande(rect(m - 13, 116, m + 13, 131, 4), '#e8432f', 36, 52, { bevel: 5, shine: 0.7 }), grande(rect(m - 8, 106, m + 8, 120, 2), '#9aa8bc', 32, 53, { bevel: 3, shine: 1 }), [-1, 1].map((d, i) => grande(join(2, rod(m + d * 40, 96, m + d * 54, 110, 5), rod(m + d * 48, 116, m + d * 60, 104, 5)), i ? '#4f9af0' : ORO, 30, 54 + i, { bevel: 4, shine: 0.7 })),
    pelota(258, 11, '#3fa87a', 3), ventana(350, '#b0602a', ['#4f9af0', BLANCO], 20), fiesta(240, 324, 112, 5), fiesta(4, 74, 112, 1), cierre(W, 82, '#b8703a', '#ffc89a', 20),
  ], luces([[m - 30, 34], [m + 30, 34]], 350));
}

/** La pesa: la mudanza la hizo una sola persona. */
function pesa() {
  const W = 392;
  const m = 154;
  return casa(W, '#fcd4dc', 131, [
    puerta(m, 32, 40, '#ffcf3a', 6, 62), redondas(m, 34, 36, 6, 56, 8), ojos(m, 76, 16, 9, 60, 18), sonrisa(m, 61, 12, BLANCO, 58), cachetes(m, 64, 32, '#ff8ab4', 56, 18),
    grande(join(6, blob(m, 46, 64, 50), rect(m - 48, -4, m + 48, 30, 10)), mezcla('#4a4a8a', '#7272c0', (x) => Math.cos((x - m) * 0.06)), 44, 60, { bevel: 14, shine: 0.9 }),
    grande(cut(join(10, blob(m, 100, 44, 31), rect(m - 44, 70, m + 44, 96, 12)), blob(m, 101, 26, 16)), '#5a5aa4', 34, 61, { bevel: 8, shine: 0.9 }), [-1, 1].map((d, i) => rayo(m + d * 52, 30, m + d * 58, 48, 2.6, '#a4a4e8', 52, 22 + i)),
    // Las mancuernas de la vereda.
    blando([liso(rod(262, 12, 290, 12, 3), '#c4ccd8', 20, 66330, { bevel: 2, shine: 1 }), ...[258, 294].map((x, i) => liso(rect(x - 7, 0, x + 7, 24, 4), i ? '#e8432f' : '#3fa87a', 26, 66331 + i, { bevel: 4, cast: 5 }))]),
    ventana(354, '#b04a5a', ['#4f9af0', BLANCO], 24), fiesta(240, 328, 112, 0), fiesta(4, 76, 112, 4), cierre(W, 82, '#a84a62', '#fcacba', 24),
  ], luces([[m - 34, 36], [m + 34, 36]], 354));
}

/** La pileta: planta baja con pileta arriba, y una abuela que todavía no salió. */
function pileta() {
  const W = 402;
  const m = 158;
  return casa(W, '#f4ecc8', 131, [
    puerta(m, 34, 42, '#e85a8a', 7, 58), redondas(m, 46, 34, 7, 52, 9), ojos(m, 78, 16, 9, 58, 21), sonrisa(m, 63, 12, '#0e3a5a', 56), cachetes(m, 66, 33, '#ff9ab4', 54, 21),
    grande(rect(m - 88, 88, m + 88, 98, 4), BLANCO, 50, 70, { bevel: 4, shine: 0.6 }), ...Array.from({ length: 9 }, (_, k) => pieza(rect(m - 84 + k * 20, 90.6, m - 74 + k * 20, 95.4, 1), '#3fa8e0', 56)),
    grande(rect(m - 82, -4, m + 82, 92, 8), mezcla('#3aa4dc', '#6ac8f4', (x, y) => Math.sin(y * 0.12 + Math.sin(x * 0.06))), 42, 71, { bevel: 8, shine: 0.8 }),
    grande(join(3, ...Array.from({ length: 8 }, (_, k) => blob(m - 70 + k * 20, 100, 14, 8))), '#7ad8ff', 36, 72, { bevel: 5, shine: 1 }),
    // Las piernas de la abuela, que se tiró de cabeza.
    [-1, 1].map((d, i) => [liso(blob(m - 34 + d * 9 + d * 3, 127, 7, 3.4), ORO, 34, 66360 + i, { bevel: 2 }), liso(rod(m - 34 + d * 5, 100, m - 34 + d * 9, 124, 4.4), '#f4c8a0', 30, 66362 + i, { bevel: 3 })]),
    // El patito y la escalerita.
    pieza(blob(m + 26, 119, 1.2), NEGRO, 44), liso(pts([m + 29, 117], [m + 37, 115], [m + 29, 113]), '#ff8a3a', 40, 66364, { bevel: 1 }), liso(join(2, blob(m + 24, 117, 7), blob(m + 14, 107, 13, 8)), '#ffe04a', 38, 66365, { bevel: 5, shine: 0.8 }),
    [68, 80].map((d, i) => liso(join(1, rod(m + d, 84, m + d, 112, 2), rod(m + d, 112, m + d + 14, 112, 2)), '#dce4ee', 60 + i, 66366 + i, { bevel: 1.4, shine: 1 })),
    ventana(364, '#8a7a2a', ['#ff5a8a', ORO], 28), fiesta(266, 338, 112, 1), fiesta(4, 60, 112, 3), cierre(W, 82, '#8a7a3a', '#e4d89a', 28),
  ], luces([[m - 46, 34], [m + 46, 34]], 364));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Dos ojitos y una sonrisa para las cosas chicas. */
const carita = (x, u, s, tall, col = NEGRO) => [[-1, 1].map((d) => pieza(blob(x + d * 3 * s, u, 1.1 * s, 1.5 * s), col, tall)), sonrisa(x, u - 3.4 * s, 2.4 * s, col, tall, 0.6 * s)];
const chapa = (bg, cap, edge = '#ffe08a') => ({ bg, fg: '#ffffff', edge, cap, lit: BLANCO });
/** Cuatro arriba, tres abajo. */
const filas = (x0, x1, u0, una, arriba, abajo) => { const X = X_(x0, x1); return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => una(X(k), u0 + 35.4, arriba, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, abajo, i + 4)), estantes(x0, x1, u0)); };
const mancuerna = (x, u, s, col, tall, i) => [carita(x, u + 6.6 * s, 0.7 * s, tall + 8, BLANCO), liso(rect(x - 5 * s, u + 2.4 * s, x + 5 * s, u + 8.6 * s, 2 * s), '#6a7488', tall + 2, 66400 + i, { bevel: 1.6, shine: 0.8 }), [-1, 1].map((d, k) => liso(rect(x + d * 7 * s - 3 * s, u, x + d * 7 * s + 3 * s, u + 11 * s, 1.6 * s), col, tall + 4, 66410 + i * 2 + k, { bevel: 2, shine: 0.6, cast: 4 }))];

/** Mallas: se prueban en seco. */
const mallas = () => local({
  ...BASE, w: 218, wall: '#c8ecfc', seed: 66430, name: 'MALLAS', board: chapa('#1f8ac0', 13), stripes: ['#6ac4ee', '#fffbf4'], front: '#0a304a', back: '#f4fcff',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 9.6 * s, 0.84 * s, 32, i % 3 === 2 ? NEGRO : BLANCO), pieza(rect(x - 7 * s, u + 14 * s, x + 7 * s, u + 16 * s, 0.6 * s), BLANCO, 31), liso(join(1 * s, rect(x - 7.4 * s, u + 8 * s, x + 7.4 * s, u + 16.4 * s, 1.4 * s), pts([x - 7.4 * s, u + 11 * s], [x - 0.6 * s, u + 11 * s], [x - 1.6 * s, u], [x - 8.4 * s, u]), pts([x + 7.4 * s, u + 11 * s], [x + 0.6 * s, u + 11 * s], [x + 1.6 * s, u], [x + 8.4 * s, u])), COLORES[i % 6], 26, 66431 + i, { bevel: 2.2, cast: 4 })], 0.98, 1.24),
});
/** Bicicletas: con timbre, sin frenos. */
const bicicletas = () => local({
  ...BASE, w: 244, wall: '#d4f4d0', seed: 66450, name: 'BICICLETAS', board: chapa('#2f8a3a', 10.4), stripes: ['#6ac87a', '#fffbf4'], front: '#0e3c14', back: '#f4fff4', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => { const col = COLORES[(i + 1) % 6]; return [carita(x - 7.4 * s, u + 6.4 * s, 0.6 * s, 32), liso(blob(x - 7.4 * s, u + 6 * s, 3.6 * s), '#fff0c0', 27, 66451 + i, { bevel: 1.4 }), [-1, 1].map((d, k) => liso(aro(x + d * 7.4 * s, u + 6 * s, 5.2 * s, 1.1 * s), NEGRO, 24, 66461 + i * 2 + k, { bevel: 1 })), liso(join(0.4 * s, rod(x - 7.4 * s, u + 6 * s, x - 2.6 * s, u + 13.6 * s, 1 * s), rod(x - 2.6 * s, u + 13.6 * s, x + 5 * s, u + 13.6 * s, 1 * s), rod(x + 7.4 * s, u + 6 * s, x + 4.6 * s, u + 17 * s, 1 * s), rod(x, u + 6 * s, x + 5 * s, u + 13.6 * s, 1 * s), rod(x, u + 6 * s, x - 3 * s, u + 15.6 * s, 1 * s)), col, 29, 66476 + i, { bevel: 0.8, shine: 0.7 }), pieza(rod(x - 5.6 * s, u + 16.4 * s, x - 1 * s, u + 16.4 * s, 1.3 * s), '#5a3a2a', 30), pieza(rod(x + 2.6 * s, u + 18 * s, x + 6.6 * s, u + 17 * s, 1 * s), '#5a3a2a', 30)]; }, 0.94, 1.14),
});
/** Botines: el izquierdo juega mejor. */
const botines = () => local({
  ...BASE, w: 214, wall: '#fce0c4', seed: 66490, name: 'BOTINES', board: chapa('#c85a1a', 12.4), stripes: ['#f09a5a', '#fffbf4'], front: '#4a200a', back: '#fffaf4',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x + 3.4 * s, u + 6.4 * s, 0.7 * s, 32, i % 6 === 2 ? NEGRO : BLANCO), [0, 1, 2].map((k) => pieza(rod(x - 3.4 * s + k * 1.6 * s, u + 11.4 * s - k * 1.4 * s, x - 0.4 * s + k * 1.6 * s, u + 12.6 * s - k * 1.4 * s, 0.6 * s), BLANCO, 32)), pieza(rect(x - 8.6 * s, u + 1.6 * s, x + 9.6 * s, u + 3.2 * s, 0.6 * s), BLANCO, 31), liso(join(2 * s, rect(x - 8.4 * s, u + 2 * s, x - 1 * s, u + 15 * s, 2 * s), blob(x + 2 * s, u + 5.4 * s, 7.8 * s, 4.2 * s)), COLORES[i % 6], 26, 66491 + i, { bevel: 2.4, shine: 0.7, cast: 4 }), [-6.4, -2, 3, 7].map((d) => pieza(rect(x + d * s - 1 * s, u - 0.2 * s, x + d * s + 1 * s, u + 2 * s, 0), NEGRO, 24))], 0.98, 1.22),
});
/** Pesas: de medio kilo, para empezar mañana. */
const pesas = () => local({
  ...BASE, w: 208, wall: '#e0d8fc', seed: 66510, name: 'PESAS', board: chapa('#5a3ab0', 14), stripes: ['#a08af0', '#fffbf4'], front: '#20104a', back: '#faf8ff', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => (i % 2 ? [carita(x, u + 6.6 * s, 0.9 * s, 33, BLANCO), liso(blob(x, u + 6.4 * s, 7.8 * s, 6.6 * s), COLORES[i % 6], 27, 66511 + i, { bevel: 3, shine: 0.9, cast: 4 }), liso(aro(x, u + 14 * s, 4.4 * s, 1.5 * s), '#6a7488', 24, 66521 + i, { bevel: 1.2, shine: 0.8 })] : mancuerna(x, u, s, COLORES[i % 6], 25, i)), 0.96, 1.22),
});
/** Remeras: con número, para que no se pierda nadie. */
const remeras = () => local({
  ...BASE, w: 222, wall: '#fcd4dc', seed: 66530, name: 'REMERAS', board: chapa('#c82a4a', 12), stripes: ['#f07a90', '#fffbf4'], front: '#500c1c', back: '#fff6f8',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 8.6 * s, 0.84 * s, 32, i % 6 === 2 ? NEGRO : BLANCO), pieza(blob(x, u + 17.4 * s, 3 * s, 1.8 * s), '#fff6f8', 31), i % 2 ? [-1, 1].map((d) => pieza(rect(x + d * 4.6 * s - 0.9 * s, u + 0.4 * s, x + d * 4.6 * s + 0.9 * s, u + 15.6 * s, 0), BLANCO, 30)) : pieza(rect(x - 6 * s, u + 1.6 * s, x + 6 * s, u + 3.6 * s, 0), BLANCO, 30), liso(join(0.8 * s, rect(x - 6.2 * s, u, x + 6.2 * s, u + 17 * s, 1.4 * s), ...[-1, 1].map((d) => pts([x + d * 5 * s, u + 17 * s], [x + d * 11 * s, u + 12.4 * s], [x + d * 8.6 * s, u + 8.6 * s], [x + d * 5 * s, u + 11 * s]))), COLORES[(i + 3) % 6], 26, 66531 + i, { bevel: 2, cast: 4 })], 0.94, 1.16),
});
/** Arcos: las flechas vienen con ventosa, por las dudas. */
const arcos = () => local({
  ...BASE, w: 206, wall: '#fcf0b8', seed: 66550, name: 'ARCOS', board: chapa('#b88a0a', 13.6, '#fff0b0'), stripes: ['#f0cc4a', '#fffbf4'], front: '#4a3804', back: '#fffdf2', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => (i % 2 ? [carita(x, u + 9.6 * s, 0.9 * s, 34), liso(blob(x, u + 9 * s, 4.6 * s), '#ffe04a', 30, 66551 + i, { bevel: 1.4 }), liso(blob(x, u + 9 * s, 7 * s), '#e8432f', 27, 66561 + i, { bevel: 1.4 }), liso(blob(x, u + 9 * s, 9 * s), BLANCO, 24, 66571 + i, { bevel: 2, cast: 4 })] : [pieza(rod(x - 7 * s, u + 9 * s, x + 7 * s, u + 9 * s, 0.7 * s), '#8a5a34', 28), pieza(pts([x + 6 * s, u + 11.4 * s], [x + 10 * s, u + 9 * s], [x + 6 * s, u + 6.6 * s]), '#e8432f', 29), pieza(rod(x - 3 * s, u + 1 * s, x - 3 * s, u + 17 * s, 0.4 * s), '#6a5a4a', 24), carita(x + 2.4 * s, u + 13.6 * s, 0.44 * s, 32, BLANCO), liso(curva([[x - 3 * s, u + 0.6 * s], [x + 3 * s, u + 4 * s], [x + 4.4 * s, u + 9 * s], [x + 3 * s, u + 14 * s], [x - 3 * s, u + 17.4 * s]], 1.5 * s), COLORES[i % 6], 26, 66581 + i, { bevel: 1.2, shine: 0.6, cast: 4 })]), 0.96, 1.22),
});
/** Colchonetas: para caer bien en todos lados. */
const colchonetas = () => local({
  ...BASE, w: 250, wall: '#d0f4ec', seed: 66600, name: 'COLCHONETAS', board: chapa('#1f8a7a', 9.6), stripes: ['#5ac8b4', '#fffbf4'], front: '#083c34', back: '#f4fffc',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => { const col = COLORES[(i + 2) % 6]; return i % 2 ? [carita(x, u + 8 * s, 0.9 * s, 33), pieza(aro(x, u + 8 * s, 6 * s, 0.7 * s), BLANCO, 31), liso(blob(x, u + 8 * s, 8.4 * s), col, 27, 66601 + i, { bevel: 2.4, cast: 4 })] : [carita(x, u + 8 * s, 0.84 * s, 33, i % 6 === 0 ? NEGRO : BLANCO), ...[0, 1, 2].map((k) => liso(rect(x - 10 * s, u + k * 5.4 * s, x + 10 * s, u + 5 * s + k * 5.4 * s, 1.8 * s), k === 1 ? col : COLORES[(i + k + 3) % 6], 26, 66611 + i * 3 + k, { bevel: 1.8, cast: 3 }))]; }, 0.94, 1.16),
});

// ================================================================== paredones

/** La final de natación: gana el perro, otra vez. */
function paredonPileta() {
  const W = 292;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 66631 + i));
  const nada = (x, u, piel, gorra, d) => [[-1, 1].map((k) => P(blob(x + k * 3.4, u + 1, 1.2, 1.6), '#2b2730', 0)), P(curva([[x - 3, u - 4], [x, u - 5.6], [x + 3, u - 4]], 0.9), '#8a2a2a', 0), P(both(blob(x, u + 1, 9.4, 10), rect(x - 12, u + 4, x + 12, u + 14, 0)), gorra, 1), P(blob(x, u, 9, 9.4), piel, 2), P(curva([[x + d * 8, u - 6], [x + d * 20, u + 9], [x + d * 31, u - 3]], 3.4), piel, 3), P(join(0, blob(x - d * 14, u - 8, 13, 3), blob(x + d * 30, u - 7, 8, 3)), BLANCO, 3)];
  const hueso = '#c8874a';
  return casa(W, '#c8ecfc', top, [
    nada(48, 74, '#f4c8a0', '#e8432f', 1), nada(190, 74, '#8a5234', ORO, 1),
    // El perro.
    [-1, 1].map((k) => P(blob(150 + k * 4, 41, 1.4, 1.8), '#2b2730', 0)), P(blob(150, 36, 2.6, 2), '#2b2730', 0), P(rod(150, 32, 150, 28, 2), '#ff7a8a', 0), P(blob(150, 34.6, 6, 5), '#f4dcc0', 1), P(blob(150, 39, 11, 10.4), hueso, 2), [-1, 1].map((k) => P(blob(150 + k * 11, 42, 4, 8), '#8a5228', 1)), P(curva([[160, 32], [172, 44], [184, 33]], 3.6), hueso, 3), P(join(0, blob(134, 30, 13, 3), blob(184, 29, 8, 3)), BLANCO, 3),
    nada(66, 20, '#e0a878', '#a870f0', 1),
    // Los andariveles.
    ...[55, 91, 14].flatMap((u, j) => Array.from({ length: 22 }, (_, k) => P(rect(k * 14 - 4, u - 2, k * 14 + 6, u + 2, 2), (k + j) % 2 ? BLANCO : '#e8432f', 4))), [[240, 40], [262, 22], [104, 66], [250, 72], [20, 42], [226, 18]].map(([x, u]) => P(curva([[x - 9, u], [x - 3, u + 2.4], [x + 3, u], [x + 9, u + 2.4]], 1), '#a8e4ff', 5)),
    tabla(-1, top - 1, W + 1, top + 4, '#ff8a3a', 66641, { cast: 4 }), wall(0, W, top, '#3fa8e0', { seed: 66643, rough: 0.6 }),
  ]);
}
/** La posta del hueso: cuatro perros y un solo testigo. */
function paredonRelevos() {
  const W = 288;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 66651 + i));
  const perro = (x, u, s, col, or, n) => [P(blob(x + 17 * s, u + 20 * s, 1.5 * s, 1.9 * s), '#2b2730', 0), P(blob(x + 25.6 * s, u + 16.6 * s, 2.4 * s, 2 * s), '#2b2730', 0), P(blob(x + 9 * s, u + 20 * s, 3.4 * s, 7 * s), or, 1), P(join(2 * s, blob(x + 15 * s, u + 18 * s, 8 * s, 7.6 * s), blob(x + 21 * s, u + 15.4 * s, 5 * s, 4 * s)), col, 2), P(rect(x - 5 * s, u + 1 * s, x + 4 * s, u + 12 * s, 2 * s), n, 1), P(blob(x - 1 * s, u + 6 * s, 15 * s, 7.6 * s), col, 3), ...[[10, 22, -6], [7, 2, -8], [-10, -20, -7], [-8, -24, -2]].map(([a, b, v]) => P(rod(x + a * s, u + 2 * s, x + b * s, u + v * s, 2.4 * s), or, 4)), P(curva([[x - 14 * s, u + 9 * s], [x - 22 * s, u + 15 * s], [x - 21 * s, u + 21 * s]], 1.8 * s), or, 4)];
  const hueso = (x, u) => [P(rod(x - 7, u, x + 7, u, 2.4), BLANCO, 0), [[-8, 2.4], [-8, -2.4], [8, 2.4], [8, -2.4]].map(([a, b]) => P(blob(x + a, u + b, 3), BLANCO, 0))];
  return casa(W, '#d4f0fc', top, [
    perro(44, 34, 1.15, '#e8c088', '#b87840', '#e8432f'), hueso(86, 50), perro(132, 34, 1.15, '#f4f0ec', '#8a8490', '#3f7ae0'), perro(222, 34, 1.15, '#8a5a3a', '#5a3a24', '#ffcf3a'),
    P(rod(274, 14, 274, 82, 2), BLANCO, 1), ...[0, 1, 2, 3, 4, 5].map((k) => P(rect(276 + (k % 2) * 6, 76 - Math.floor(k / 2) * 6, 282 + (k % 2) * 6, 82 - Math.floor(k / 2) * 6, 0), (k + Math.floor(k / 2)) % 2 ? '#2b2730' : BLANCO, 1)),
    ...[8, 17].map((u) => P(rect(-2, u - 0.8, W + 2, u + 0.8, 0), '#ffe4d0', 4)), P(rect(-2, 0, W + 2, 24, 0), '#e8783a', 5), P(rect(-2, 24, W + 2, 32, 0), '#6ac06a', 5),
    ...[[70, 84], [168, 82], [240, 86]].map(([x, u]) => P(join(0, blob(x, u, 11, 4), blob(x + 8, u - 1, 8, 3.4)), BLANCO, 5)),
    tabla(-1, top - 1, W + 1, top + 4, '#3f7ae0', 66661, { cast: 4 }), wall(0, W, top, '#9adcf8', { seed: 66663, rough: 0.6 }),
  ]);
}
/** El paredón de las lavandas, con lugar para una cartelera. */
function paredonLavandas() {
  const W = 216;
  const flores = ['#8a5ae0', '#b08af4', '#d0b4ff'];
  return casa(W, '#ece4f4', 100, [
    ...[[13, 66671], [203, 66673]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 28 })), ...[[60, 66675], [158, 66677]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 20 })), molding(0, W, [[94, 100, 3]], '#dcd4e4', { seed: 66679, cast: 4 }),
    { ...plinth(0, W, 8, '#5a4a6a', { seed: 66681 }), soft: true }, brickWall(0, W, 100, { seed: 66683, colors: ['#e0b090', '#ecc0a0', '#d4a484'], mortar: '#f8ece4' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Natación: los martes, sincronizada con los vecinos de arriba. */
const esquinaNatacion = () => esquina({
  side: 'left', wall: '#c8ecfc', trim: '#ffffff', front: '#0a304a', name: 'NATACIÓN', board: { bg: '#1f7ac0', fg: '#ffffff', edge: '#ffe08a', cap: 12, lit: BLANCO }, stripes: ['#ffcf3a', '#fffdfa'], back: '#f4fcff', lit: '#dcf4ff', seed: 66720,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 66721 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, k, i) => (k === 0 ? [carita(x, u + 9 * s, 0.9 * s, 33), pieza(rect(x - 7 * s, u + 2.4 * s, x + 7 * s, u + 4.4 * s, 0), BLANCO, 31), liso(join(2 * s, rect(x - 7 * s, u, x + 7 * s, u + 10 * s, 2 * s), blob(x, u + 12 * s, 7 * s, 6 * s)), COLORES[i % 6], 26, 66723 + i, { bevel: 2, cast: 4 })]
      : k === 1 ? [carita(x + 3.4 * s, u + 11 * s, 0.44 * s, 34), pieza(pts([x + 7.4 * s, u + 10.6 * s], [x + 11 * s, u + 9.4 * s], [x + 7.4 * s, u + 8.6 * s]), '#ff8a3a', 32), liso(blob(x + 3.4 * s, u + 11 * s, 4.6 * s), '#ffe04a', 31, 66733 + i, { bevel: 2, shine: 0.8 }), liso(blob(x, u + 4.4 * s, 9 * s, 4.6 * s), '#ffd02e', 27, 66743 + i, { bevel: 2.6, shine: 0.8, cast: 4 })]
        : [carita(x, u + 7.6 * s, 0.8 * s, 33), pieza(aro(x, u + 8 * s, 6.6 * s, 2.6 * s), COLORES[(i + 1) % 6], 27, { bevel: 2, shine: 0.8, cast: 4 }), ...[0, 1, 2, 3].map((q) => pieza(blob(...polar(x, u + 8 * s, 6.6 * s, q * 1.5708 + 0.785), 2.5 * s), BLANCO, 30, { bevel: 1.4 })), pieza(blob(x, u + 8 * s, 4.4 * s), '#e4f8ff', 22)]);
    return adentro([0.14, 0.39, 0.64, 0.88].map((k, i) => una(X(k), u0 + 35.4, 0.96, i % 3, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.2, (i + 1) % 3, i + 4)), c.board(x0, x1, u0 + 34, '#8a94a8'), c.board(x0, x1, u0 + 4, '#8a94a8', 2.6)); },
});
/** El gimnasio: la cuota se paga en flexiones. */
const esquinaGimnasio = () => esquina({
  side: 'right', wall: '#fcdcc4', trim: '#ffffff', front: '#4a1408', name: 'GIMNASIO', board: { bg: '#c83a1a', fg: '#ffffff', edge: '#fff0b0', cap: 11.6, lit: BLANCO }, stripes: ['#f4946a', '#ffffff'], back: '#fffaf6', lit: '#fff0e0', seed: 66760,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 66761, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, k, i) => (k === 0 ? mancuerna(x, u, s, COLORES[i % 6], 25, i + 12)
      : k === 1 ? [carita(x, u + 8 * s, 1 * s, 33), pieza(both(blob(x, u + 8 * s, 8.4 * s, 8 * s), rect(x - 1.4 * s, u - 1, x + 1.4 * s, u + 2.6 * s, 0)), BLANCO, 31), pieza(both(blob(x, u + 8 * s, 8.4 * s, 8 * s), rect(x - 1.4 * s, u + 12.6 * s, x + 1.4 * s, u + 17 * s, 0)), BLANCO, 31), liso(blob(x, u + 8 * s, 8.4 * s, 8 * s), COLORES[(i + 2) % 6], 27, 66763 + i, { bevel: 3.4, shine: 0.7, cast: 4 })]
        : [carita(x, u + 10.4 * s, 0.8 * s, 33), liso(rect(x - 4.6 * s, u + 15.4 * s, x + 4.6 * s, u + 18 * s, 1 * s), '#3a4a7a', 29, 66773 + i, { bevel: 1 }), pieza(rect(x - 5.4 * s, u + 2.4 * s, x + 5.4 * s, u + 5 * s, 0), BLANCO, 31), liso(rect(x - 5.6 * s, u, x + 5.6 * s, u + 15.6 * s, 2.2 * s), ['#6ad0f0', '#a8e88a', '#ffb0c8'][i % 3], 26, 66783 + i, { bevel: 2.2, shine: 0.9, cast: 4 })]);
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => una(X(k), u0 + 35.4, 0.94, (i + 1) % 3, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.2, i, i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const FLORESTA = {
  'casa-medalla': medalla,
  'casa-antorcha': antorcha,
  'casa-silbato': silbato,
  'casa-guante': guante,
  'casa-raqueta': raqueta,
  'casa-cronometro': cronometro,
  'casa-pesa': pesa,
  'casa-pileta': pileta,
  mallas,
  bicicletas,
  botines,
  pesas,
  remeras,
  arcos,
  colchonetas,
  'paredon-pileta': paredonPileta,
  'paredon-relevos': paredonRelevos,
  'paredon-lavandas': paredonLavandas,
  'esquina-natacion': esquinaNatacion,
  'esquina-gimnasio': esquinaGimnasio,
};
