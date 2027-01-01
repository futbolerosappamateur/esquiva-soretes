// Las casas de Flores, el barrio donde todo florece: el girasol, la rosa, el tulipán, la margarita, la maceta, el cactus,
// el ramo y la campanilla; los negocios de flores, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado.
import { both, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, ORO] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a'];
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 64000 + i }), flowerBox(x, 18, 38, 64002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 64050 + i, ...more });
const fiesta = (x0, x1, u, i) => blando(banderines(x0, u, x1, u, Math.round((x1 - x0) / 15), i, 5));
const puerta = (x, w, h, col, i, tall, trim = CREMA) => alto(door(x, w, h, col, { rise: Math.round(w * 0.35), trim, seed: 64080 + i }), tall);
const redondas = (m, d, u, i, tall, r = 8.4, trim = CREMA) => [-1, 1].map((k, j) => alto(ojoDeBuey(m + k * d, u, r, trim, 64090 + i * 2 + j), tall));
const [VERDE, HOJA, BARRO] = ['#3f9a3a', '#5ab84a', '#d8703a'];
/** Pétalos alrededor de un centro. */
const petalos = (m, u, n, r0, r1, w, col, tall, i, giro = 0) => Array.from({ length: n }, (_, k) => { const a = giro + (k * TAU) / n; return liso(rod(...polar(m, u, r0, a), ...polar(m, u, r1, a), w), typeof col === 'string' ? col : col[k % col.length], tall, 64110 + i * 30 + k, { bevel: w * 0.6, skin: 0.5, cast: 4 }); });
const hoja = (x, u, x1, u1, w, col, tall, i) => liso(join(w * 0.5, rod(x, u, x1, u1, w * 0.3), blob((x + x1 * 2) / 3, (u + u1 * 2) / 3, w * 1.5, w)), col, tall, 64090 + i, { bevel: w * 0.5, cast: 5 });
/** Una florcita suelta, para el pasto de adelante. */
const florcita = (x, u, r, col, i) => blando([pieza(blob(x, u, r * 0.45), ORO, 26), ...Array.from({ length: 6 }, (_, k) => pieza(blob(...polar(x, u, r * 0.75, (k * TAU) / 6), r * 0.42), col, 22)), liso(rod(x, -2, x, u, 1.3), VERDE, 16, 64700 + i, { bevel: 1 })]);

// ================================================================== casas

/** El girasol: las ventanas dan siempre al sol, aunque haya que girar la casa. */
function girasol() {
  const W = 396;
  const m = 154;
  return casa(W, '#d4ecfc', 131, [
    puerta(m, 32, 40, '#e8532f', 0, 60), redondas(m, 30, 38, 0, 54, 7.4), ojos(m, 84, 14, 8.6, 58, 0), sonrisa(m, 69, 11, '#fff0c0', 56), cachetes(m, 72, 27, '#ff9a6a', 54, 0),
    grande(blob(m, 64, 42, 40), '#8a4e26', 44, 0, { bevel: 9 }), ...Array.from({ length: 16 }, (_, k) => pieza(blob(...polar(m, 64, 36, (k * TAU) / 16), 2.2), '#b87840', 50)),
    petalos(m, 62, 14, 42, 57, 9, '#ffd23f', 36, 0), petalos(m, 61, 14, 44, 62, 8, '#ff9f1e', 28, 1, TAU / 28),
    liso(rect(m - 52, -4, m + 52, 8, 3), '#5ab84a', 50, 64240, { bevel: 4, cast: 5 }),
    florcita(262, 22, 8, '#ff6a8a', 0), florcita(286, 34, 9, BLANCO, 1), ventana(358, '#2f6ab0', ['#ff5a8a', ORO], 0), fiesta(244, 330, 112, 0), fiesta(4, 74, 112, 2), cierre(W, 82, '#3a6a98', '#a4cff0', 0),
  ], luces([[m - 30, 38], [m + 30, 38]], 358));
}

/** La rosa: se entra sin tocar las espinas. */
function rosa() {
  const W = 392;
  const m = 152;
  return casa(W, '#d8f0d0', 131, [
    puerta(m, 32, 40, '#5ab84a', 1, 66), redondas(m, 31, 34, 1, 62, 7.6), ojos(m, 84, 14, 8.6, 66, 3), sonrisa(m, 69, 10, '#8a1034', 64), cachetes(m, 72, 27, '#ff9ab4', 62, 3),
    grande(blob(m, 72, 38, 34), '#ff9ac0', 54, 10, { bevel: 9 }), petalos(m, 66, 5, 34, 40, 22, '#ff6a9c', 44, 2, 0.3), petalos(m, 60, 7, 48, 51, 19, '#e8387a', 32, 3, 0.1),
    hoja(m + 50, 8, m + 104, 22, 14, HOJA, 30, 0), hoja(m - 50, 8, m - 104, 22, 14, HOJA, 30, 1), liso(rect(m - 60, -4, m + 60, 10, 4), VERDE, 46, 64270, { bevel: 4, cast: 5 }),
    ventana(354, '#5a8a3a', ['#e8432f', BLANCO], 4), fiesta(250, 326, 112, 1), fiesta(4, 66, 112, 3), cierre(W, 82, '#5a8a4a', '#bce0a0', 4),
  ], luces([[m - 31, 34], [m + 31, 34]], 354));
}

/** El tulipán: de noche se cierra con la familia adentro. */
function tulipan() {
  const W = 384;
  const m = 148;
  return casa(W, '#fcf0c0', 131, [
    puerta(m, 32, 42, '#3f8ac8', 2, 58), redondas(m, 34, 40, 2, 52, 8), ojos(m, 84, 16, 9, 58, 6), sonrisa(m, 68, 12, '#6a0e14', 56), cachetes(m, 71, 32, '#ff9a7a', 54, 6),
    grande(join(8, pts([m - 22, 20], [m + 22, 20], [m + 26, 100], [m, 130], [m - 26, 100]), blob(m, 56, 36, 44)), (x, y) => mixColor(hex('#e8302a'), hex('#ff6a4a'), 0.5 + 0.5 * Math.sin((x - m) * 0.06 + 1.5)), 46, 20, { bevel: 12, shine: 0.6 }),
    [-1, 1].map((d, i) => grande(join(8, pts([m + d * 10, 14], [m + d * 60, 126], [m + d * 66, 60]), blob(m + d * 34, 48, 34, 42)), '#d8201f', 34, 21 + i, { bevel: 12, shine: 0.6 })),
    [-1, 1].map((d, i) => grande(pts([m + d * 20, -4], [m + d * 66, 30], [m + d * 104, 66], [m + d * 92, 18], [m + d * 74, -4]), i ? '#5ab84a' : '#4aa83e', 42, 23 + i, { bevel: 7, shine: 0.3 })),
    ventana(346, '#b0862a', ['#ff5a8a', BLANCO], 8), fiesta(252, 320, 112, 2), fiesta(4, 60, 112, 4), cierre(W, 82, '#a8883a', '#f4d88a', 8),
  ], luces([[m - 34, 40], [m + 34, 40]], 346));
}

/** La margarita: me quiere, no me quiere, me abre, no me abre. */
function margarita() {
  const W = 394;
  const m = 154;
  return casa(W, '#dcd4fc', 131, [
    puerta(m, 32, 38, '#e85a8a', 3, 62), redondas(m, 29, 36, 3, 56, 7.2), ojos(m, 84, 13, 8.4, 60, 9), sonrisa(m, 70, 10, '#8a4a0a', 58), cachetes(m, 73, 25, '#ff9a5a', 56, 9),
    grande(blob(m, 66, 38, 36), '#ffc82a', 46, 30, { bevel: 11 }), petalos(m, 62, 11, 42, 54, 14, ['#ffffff', '#f4f0fa'], 34, 4, 0.14),
    // Un pétalo que se cayó, y otro que va volando.
    blando([[m + 104, 6, 14, 6], [m + 112, 92, 9, 5]].map(([x, u, a, b], i) => liso(blob(x, u, a, b), BLANCO, 20, 64330 + i, { bevel: 3, cast: 5 }))), liso(rect(m - 56, -4, m + 56, 8, 3), '#5ab84a', 50, 64332, { bevel: 4, cast: 5 }),
    ventana(356, '#5a4ab0', [ORO, '#ff5a8a'], 12), fiesta(276, 330, 112, 3), fiesta(4, 70, 112, 5), cierre(W, 82, '#5a50a8', '#bcb2f4', 12),
  ], luces([[m - 29, 36], [m + 29, 36]], 356));
}

/** La maceta: planta baja con jardín arriba. */
function maceta() {
  const W = 400;
  const m = 158;
  return casa(W, '#d0f4e4', 131, [
    puerta(m, 34, 44, '#3fa87a', 4, 58), redondas(m, 44, 34, 4, 52, 9), ojos(m, 79, 16, 8.6, 62, 12), sonrisa(m, 65, 10, '#6a2410', 60), cachetes(m, 68, 31, '#ffb08a', 60, 12),
    [[-62, 56, '#ffcf3a'], [62, 56, BLANCO]].map(([d, u, col], i) => liso(f.star(m + d, u, 8), col, 52, 64350 + i, { bevel: 2 })),
    liso(rect(m - 92, 72, m + 92, 90, 5), '#e88a52', 50, 64352, { bevel: 6, skin: 0.8, cast: 7 }), grande(pts([m - 84, 76], [m + 84, 76], [m + 66, -4], [m - 66, -4]), (x, y) => mixColor(hex('#c85a28'), hex(BARRO), 0.5 + 0.5 * Math.sin(y * 0.09 + Math.sin(x * 0.04))), 40, 40, { bevel: 9, skin: 0.8, shine: 0.2 }),
    copa(m, 102, 84, 26, 64360, { size: 6, flowers: ['#ff5a8a', '#ffcf3a', '#a870f0'], blooms: 34 }),
    ventana(364, '#2a7a5a', ['#ff8a3a', BLANCO], 16), fiesta(266, 338, 112, 4), fiesta(4, 60, 112, 0), cierre(W, 82, '#3a8a68', '#a0e0c0', 16),
  ], luces([[m - 44, 34], [m + 44, 34]], 364));
}

/** El cactus: los abrazos, con guantes. */
function cactus() {
  const W = 390;
  const m = 152;
  const pincho = (x, u) => [[-1, 0, 1].map((d) => pieza(rod(x, u, x + d * 2.6, u + 4, 0.7), '#fff8d0', 52))];
  return casa(W, '#fce0c4', 131, [
    puerta(m, 34, 42, '#ff8a3a', 5, 56), redondas(m, 31, 40, 5, 52, 7), ojos(m, 88, 15, 9, 58, 15), sonrisa(m, 73, 11, '#14502a', 56), cachetes(m, 76, 30, '#ff9ab4', 54, 15),
    [[-38, 64], [36, 62], [-34, 100], [32, 104], [-86, 74], [-90, 54], [82, 86], [86, 66]].map(([d, u]) => pincho(m + d, u)),
    petalos(m, 117, 6, 5, 9, 5, '#ff5a8a', 50, 5), liso(blob(m, 117, 5), ORO, 58, 64380, { bevel: 2 }), petalos(m + 84, 104, 5, 4, 7, 4, '#ffcf3a', 46, 6), liso(blob(m + 84, 104, 4), '#ff8a3a', 54, 64381, { bevel: 1.6 }),
    grande(join(6, blob(m, 70, 50, 50), rect(m - 48, -4, m + 48, 76, 14)), (x, y) => mixColor(hex('#2f9a5a'), hex('#5ac878'), 0.5 + 0.5 * Math.cos((x - m) * 0.32)), 40, 50, { bevel: 14 }),
    liso(join(5, rod(m - 50, 42, m - 86, 42, 12), rod(m - 86, 42, m - 86, 80, 12)), '#46b068', 32, 64382, { bevel: 8, cast: 7 }), liso(join(5, rod(m + 50, 54, m + 84, 54, 12), rod(m + 84, 54, m + 84, 92, 12)), '#46b068', 32, 64383, { bevel: 8, cast: 7 }),
    liso(rect(m - 76, -4, m + 76, 10, 4), '#e8c88a', 50, 64384, { bevel: 4, skin: 0.8, cast: 5 }),
    ventana(352, '#b0602a', ['#4f9af0', BLANCO], 20), fiesta(262, 326, 112, 5), fiesta(4, 54, 112, 1), cierre(W, 82, '#b8703a', '#ffc89a', 20),
  ], luces([[m - 31, 40], [m + 31, 40]], 352));
}

/** El ramo: llegó tarde al aniversario y se quedó a vivir. */
function ramo() {
  const W = 402;
  const m = 160;
  const una = (d, u, r, col, centro, i) => [pieza(blob(m + d, u, r * 0.36), centro, 54), ...Array.from({ length: 6 }, (_, k) => liso(blob(...polar(m + d, u, r * 0.66, (k * TAU) / 6 + i), r * 0.42), col, 42 + (i % 3) * 2, 64400 + i * 8 + k, { bevel: 2.6, skin: 0.5, cast: 3 }))];
  return casa(W, '#fcd4dc', 131, [
    puerta(m, 30, 40, '#a870f0', 6, 62), ojos(m, 76, 14, 8.4, 60, 18), sonrisa(m, 62, 10, '#8a3a5a', 58), cachetes(m, 65, 27, '#ff8aa0', 56, 18), redondas(m, 31, 32, 6, 58, 7.2),
    // El moño.
    liso(blob(m, 48, 6), '#c8203a', 56, 64450, { bevel: 3 }), [-1, 1].map((d, i) => liso(pts([m + d * 4, 48], [m + d * 56, 60], [m + d * 56, 36]), '#e8324a', 54, 64451 + i, { bevel: 4, cast: 5 })),
    grande(pts([m - 74, 88], [m - 40, 82], [m, 90], [m + 40, 82], [m + 74, 88], [m + 42, -4], [m - 42, -4]), (x, y) => mixColor(hex('#fff4e4'), hex('#ffe0ec'), 0.5 + 0.5 * Math.sin((x - m) * 0.22)), 46, 60, { bevel: 6, shine: 0.3 }),
    una(-58, 98, 17, '#ff5a7a', ORO, 0), una(-22, 104, 19, '#ffcf3a', '#8a4a1a', 1), una(20, 106, 18, '#8a7af8', ORO, 2), una(58, 98, 17, '#ff8a3a', '#fff0a0', 3), una(-42, 119, 12, BLANCO, ORO, 4), una(0, 122, 11, '#ff8ab4', ORO, 5), una(40, 120, 12, '#e8324a', ORO, 6),
    [[-84, 98], [84, 98], [-66, 116], [66, 116]].map(([d, u], i) => hoja(m + d * 0.7, u - 8, m + d, u, 9, i % 2 ? HOJA : VERDE, 28, 4 + i)),
    ventana(364, '#b04a5a', ['#4f9af0', BLANCO], 24), fiesta(266, 340, 112, 0), fiesta(4, 60, 112, 4), cierre(W, 82, '#a84a62', '#fcacba', 24),
  ], luces([[m - 31, 32], [m + 31, 32]], 364));
}

/** La campanilla: el timbre es toda la casa. */
function campanilla() {
  const W = 386;
  const m = 150;
  return casa(W, '#e4f0c4', 131, [
    puerta(m, 32, 40, '#ffcf3a', 7, 60), redondas(m, 36, 34, 7, 54, 8), ojos(m, 88, 15, 9, 58, 21), sonrisa(m, 73, 11, BLANCO, 56), cachetes(m, 76, 30, '#ff8ac0', 54, 21),
    [-54, -18, 18, 54].map((d, i) => liso(blob(m + d, 12, 19, 16), i % 2 ? '#a88cf8' : '#9a7cf4', 48, 64480 + i, { bevel: 6, shine: 0.5, cast: 5 })),
    grande(join(6, blob(m, 88, 44, 36), pts([m - 42, 92], [m + 42, 92], [m + 72, 8], [m - 72, 8])), (x, y) => mixColor(hex('#6a4ae0'), hex('#9a80fa'), 0.5 + 0.5 * Math.cos((x - m) * 0.13)), 40, 70, { bevel: 12, shine: 0.6 }),
    liso(join(3, rod(m, 116, m + 20, 124, 4), rod(m + 20, 124, m + 96, 118, 3.4)), VERDE, 30, 64486, { bevel: 3, cast: 5 }), [-1, 0, 1].map((d, i) => liso(pts([m + d * 14 - 8, 120], [m + d * 14 + 8, 120], [m + d * 24, 104]), HOJA, 50, 64487 + i, { bevel: 3 })), hoja(m + 84, 118, m + 112, 100, 9, HOJA, 30, 9),
    ventana(348, '#5a8a3a', ['#ff5a8a', ORO], 28), fiesta(276, 322, 112, 1), fiesta(4, 76, 112, 3), cierre(W, 82, '#7a8a3a', '#d4e49a', 28),
  ], luces([[m - 36, 34], [m + 36, 34]], 348));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Dos ojitos y una sonrisa para las cosas chicas. */
const carita = (x, u, s, tall, col = NEGRO) => [[-1, 1].map((d) => pieza(blob(x + d * 3 * s, u, 1.1 * s, 1.5 * s), col, tall)), sonrisa(x, u - 3.4 * s, 2.4 * s, col, tall, 0.6 * s)];
const chapa = (bg, cap, edge = '#ffe08a') => ({ bg, fg: '#ffffff', edge, cap, lit: BLANCO });
/** Cuatro arriba, tres abajo. */
const filas = (x0, x1, u0, una, arriba, abajo, n = 4) => { const X = X_(x0, x1); const K = n === 4 ? [0.12, 0.37, 0.63, 0.88] : [0.17, 0.5, 0.83]; return adentro(K.map((k, i) => una(X(k), u0 + 35.4, arriba, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, abajo, i + n)), estantes(x0, x1, u0)); };

/** Una flor de vidriera: n pétalos y su carita. */
const abierta = (x, u, r, col, centro, n, tall, i) => [carita(x, u + r * 0.08, r * 0.13, tall + 9, centro === '#7a4420' ? '#fff0c0' : NEGRO), liso(blob(x, u, r * 0.46), centro, tall + 5, 64500 + i, { bevel: 1.6 }), ...Array.from({ length: n }, (_, k) => pieza(rod(...polar(x, u, r * 0.5, (k * TAU) / n), ...polar(x, u, r * 0.82, (k * TAU) / n), r * (n > 8 ? 0.17 : 0.26)), col, tall, { bevel: 1, cast: 2 }))];
const tallo = (x, u0, u1, i) => [liso(rod(x, u0, x, u1, 1), VERDE, 20, 64520 + i, { bevel: 0.8 }), [-1, 1].map((d) => pieza(blob(x + d * 3.6, u0 + (u1 - u0) * 0.4 + d, 3, 1.5), HOJA, 21))];
const tiesto = (x, u, s, col, tall, i) => [liso(rect(x - 7 * s, u + 7 * s, x + 7 * s, u + 10 * s, 1 * s), col, tall + 3, 64540 + i, { bevel: 1.2, skin: 0.6 }), liso(pts([x - 6 * s, u + 8 * s], [x + 6 * s, u + 8 * s], [x + 4.4 * s, u], [x - 4.4 * s, u]), col, tall, 64560 + i, { bevel: 1.8, skin: 0.6, cast: 4 })];

/** Macetas: vienen con ganas de tener algo adentro. */
const macetas = () => local({
  ...BASE, w: 226, wall: '#fce0c4', seed: 64580, name: 'MACETAS', board: chapa('#c85a1a', 12), stripes: ['#f09a5a', '#fffbf4'], front: '#4a200a', back: '#fffaf4',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 5.4 * s, 0.8 * s, 32, BLANCO), tiesto(x, u, s * 1.1, [BARRO, '#4f9af0', '#a870f0', '#e8432f', '#3fa87a', BARRO, '#ff8a3a'][i], 24, i), [[-4, 13], [0, 17], [4, 13]].map(([d, q]) => pieza(blob(x + d * s, u + q * s, 2.6 * s, 4.4 * s), i % 2 ? HOJA : VERDE, 20)), i % 3 ? pieza(blob(x, u + 20 * s, 2.6 * s), ['', '#ff5a8a', '#ffcf3a'][i % 3], 22) : []], 0.96, 1.2),
});
/** Ramos: de disculpas, grandes; de saludo, chicos. */
const ramos = () => local({
  ...BASE, w: 206, wall: '#fcd4e4', seed: 64600, name: 'RAMOS', board: chapa('#c82a6a', 13.4), stripes: ['#f07aa8', '#fffbf4'], front: '#500c2a', back: '#fff6fa', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 9 * s, 0.84 * s, 32), liso(rect(x - 3.6 * s, u + 2.6 * s, x + 3.6 * s, u + 4.6 * s, 0.8 * s), COLORES[(i + 2) % 6], 31, 64601 + i, { bevel: 0.8 }), liso(pts([x - 8 * s, u + 14 * s], [x + 8 * s, u + 14 * s], [x + 3 * s, u], [x - 3 * s, u]), i % 2 ? '#e4f4ff' : '#fff0d8', 26, 64611 + i, { bevel: 1.6, cast: 4 }), [[-6, 16], [0, 18.6], [6, 16]].map(([d, q], k) => [pieza(blob(x + d * s, u + q * s, 1.3 * s), k === 1 ? '#8a4a1a' : ORO, 26), liso(blob(x + d * s, u + q * s, 4 * s), ['#ff5a7a', '#ffcf3a', '#a870f0', '#ff8a3a', '#ffffff', '#4f9af0'][(i + k * 2) % 6], 21 + k, 64621 + i * 3 + k, { bevel: 1.8, skin: 0.6 })])], 0.96, 1.18),
});
/** Floreros: uno por cada visita de la tía. */
const floreros = () => local({
  ...BASE, w: 232, wall: '#d4e4fc', seed: 64640, name: 'FLOREROS', board: chapa('#2f5ac0', 11.6), stripes: ['#7aa4f0', '#fffbf4'], front: '#101f50', back: '#f6faff',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 7 * s, 0.84 * s, 32, i % 7 === 4 ? NEGRO : BLANCO), liso(join(2 * s, blob(x, u + 6 * s, 6.4 * s, 6 * s), rect(x - 3 * s, u + 9 * s, x + 3 * s, u + 15 * s, 1 * s), blob(x, u + 15 * s, 4.4 * s, 1.4 * s)), ['#e8432f', '#4f7ae0', '#3fa87a', '#a870f0', '#ffd88a', '#ff8a3a', '#3a8ab0'][i], 26, 64641 + i, { bevel: 2.6, shine: 0.9, cast: 4 }), [-1, 1].map((d) => [pieza(blob(x + d * 3.4 * s, u + 21 * s, 2.6 * s), d > 0 ? '#ffcf3a' : '#ff6a9a', 22), pieza(rod(x, u + 14 * s, x + d * 3.4 * s, u + 20 * s, 0.6 * s), VERDE, 20)])], 0.94, 1.14),
});
/** Rosas: las espinas van de regalo. */
const rosas = () => local({
  ...BASE, w: 200, wall: '#fcd0cc', seed: 64660, name: 'ROSAS', board: chapa('#c8281f', 13.6), stripes: ['#f0786a', '#fffbf4'], front: '#500a08', back: '#fff7f5', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => { const col = [['#ff8aa0', '#e8324a'], ['#fff6fa', '#ffc0d4'], ['#ffe48a', '#ffb82a']][i % 3]; const y = u + 15.4 * s; return [carita(x, y + 0.6 * s, 0.76 * s, 34), liso(blob(x, y, 4.6 * s), col[0], 29, 64661 + i, { bevel: 1.8 }), ...[0, 1, 2, 3, 4].map((k) => liso(blob(...polar(x, y, 4.2 * s, k * 1.2566 + 0.3), 4.2 * s), col[1], 24, 64671 + i * 5 + k, { bevel: 1.8, skin: 0.5 })), tallo(x, u, y, i)]; }, 0.96, 1.18),
});
/** Tulipanes: directo de Holanda, que queda a la vuelta. */
const tulipanes = () => local({
  ...BASE, w: 232, wall: '#fcf0b8', seed: 64720, name: 'TULIPANES', board: chapa('#b88a0a', 11, '#fff0b0'), stripes: ['#f0cc4a', '#fffbf4'], front: '#4a3804', back: '#fffdf2',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => { const y = u + 11 * s; return [carita(x, y + 4.6 * s, 0.84 * s, 32, i === 2 ? NEGRO : BLANCO), liso(pts([x - 6 * s, y + 12 * s], [x - 3 * s, y + 8 * s], [x, y + 13 * s], [x + 3 * s, y + 8 * s], [x + 6 * s, y + 12 * s], [x + 5.4 * s, y + 3 * s], [x + 2 * s, y], [x - 2 * s, y], [x - 5.4 * s, y + 3 * s]), ['#e8432f', '#a870f0', '#ffcf3a', '#ff6a9a', '#ff8a3a', '#e8432f', '#7a5af0'][i], 26, 64721 + i, { bevel: 2.4, shine: 0.6, cast: 4 }), tallo(x, u, y + 1, i + 8)]; }, 0.94, 1.14),
});
/** Girasoles: se dan vuelta cuando entra alguien. */
const girasoles = () => local({
  ...BASE, w: 236, wall: '#d4f0fc', seed: 64740, name: 'GIRASOLES', board: chapa('#1f7ab8', 11), stripes: ['#6ab8ec', '#fffbf4'], front: '#0a2c48', back: '#f4fbff', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [abierta(x, u + 14 * s, 10 * s, i % 2 ? '#ffb01e' : '#ffd23f', '#7a4420', 12, 24, i), tallo(x, u, u + 10 * s, i)], 0.94, 1.16),
});
/** Abonos: la única cuadra que agradece los soretes. */
const abonos = () => local({
  ...BASE, w: 210, wall: '#ccf0d4', seed: 64760, name: 'ABONOS', board: chapa('#2f8a3a', 12.4), stripes: ['#6ac87a', '#fffbf4'], front: '#0e3c14', back: '#f4fff4',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [i % 2 ? carita(x, u + 6.6 * s, 0.9 * s, 33, BLANCO) : carita(x, u + 4.6 * s, 0.7 * s, 33, '#3a1a10'), i % 2 ? [liso(blob(x, u + 15.6 * s, 3 * s, 2.6 * s), '#8a5630', 29, 64761 + i, { bevel: 1.4, shine: 0.6 }), liso(blob(x, u + 11.4 * s, 5.4 * s, 3.4 * s), '#7e4a28', 28, 64771 + i, { bevel: 1.8, shine: 0.6 }), liso(blob(x, u + 5 * s, 8.4 * s, 5 * s), '#724020', 27, 64781 + i, { bevel: 2.4, shine: 0.6, cast: 4 })] : [pieza(blob(x - 2.6 * s, u + 12.6 * s, 3 * s, 1.7 * s), BLANCO, 32), pieza(blob(x + 2.6 * s, u + 12.6 * s, 3 * s, 1.7 * s), BLANCO, 32), liso(rect(x - 6 * s, u + 17 * s, x + 6 * s, u + 20 * s, 1 * s), '#fff4dc', 24, 64791 + i, { bevel: 1 }), liso(rect(x - 7.4 * s, u, x + 7.4 * s, u + 18 * s, 2.4 * s), ['#5ab84a', 0, '#ffcf3a', 0, '#ff8a5a', 0, '#8ad0f0'][i], 26, 64801 + i, { bevel: 2.4, cast: 4 })]], 0.96, 1.16),
});

// ================================================================== paredones

/** Los girasoles que se cansaron del sol y se pusieron anteojos. */
function paredonGirasoles() {
  const W = 292;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 64821 + i));
  const sol = (x, u, r, i) => [[-1, 1].map((d) => P(rect(x + d * r * 0.3 - r * 0.22, u - r * 0.02, x + d * r * 0.3 + r * 0.22, u + r * 0.26, r * 0.08), '#2f2a3a', 0)), P(rod(x - r * 0.3, u + r * 0.2, x + r * 0.3, u + r * 0.2, 1), '#2f2a3a', 0), P(curva([[x - r * 0.22, u - r * 0.18], [x, u - r * 0.28], [x + r * 0.22, u - r * 0.18]], 1.1), '#fff0c0', 0), P(blob(x, u, r * 0.6), '#8a4e26', 1), ...Array.from({ length: 12 }, (_, k) => P(rod(...polar(x, u, r * 0.6, (k * TAU) / 12 + i), ...polar(x, u, r * 0.94, (k * TAU) / 12 + i), r * 0.15), k % 2 ? '#ffcf3a' : '#ffb01e', 2)), P(rod(x, 8, x, u - r * 0.6, 2.4), '#3f9a3a', 4), [-1, 1].map((d) => P(blob(x + d * 9, 8 + (u - r) * 0.5 + d * 3, 9, 4), '#5ab84a', 3))];
  return casa(W, '#c8ecfc', top, [
    sol(42, 56, 25, 0), sol(104, 48, 22, 1), sol(222, 50, 23, 2),
    // El sol, que se quedó solo, y una abeja.
    [-1, 1].map((d) => P(blob(164 + d * 6, 76, 1.8, 2.2), '#8a4a0a', 0)), P(curva([[158, 66], [164, 69], [170, 66]], 1.3), '#8a4a0a', 0), P(blob(164, 73, 15), '#ffe06a', 2), ...Array.from({ length: 10 }, (_, k) => P(rod(...polar(164, 73, 18, (k * TAU) / 10), ...polar(164, 73, 21, (k * TAU) / 10), 1.6), '#ffe06a', 3)),
    P(blob(272, 77, 1.1, 1.4), '#2f2a3a', 0), ...[260, 265].map((x) => P(rect(x - 1.4, 69, x + 1.4, 81, 0), '#2f2a3a', 1)), P(blob(265, 75, 10, 7), '#ffcf3a', 2), [-1, 1].map((d) => P(blob(263 + d * 4, 84, 4, 5), BLANCO, 3)), P(curva([[250, 74], [240, 68], [232, 76], [224, 82]], 0.8), BLANCO, 4),
    ...[[74, 86], [196, 88]].map(([x, u]) => P(join(0, blob(x, u, 10, 4), blob(x + 8, u - 1, 7, 3.4)), BLANCO, 5)), P(rect(-2, 0, W + 2, 12, 0), '#6ab06a', 5),
    tabla(-1, top - 1, W + 1, top + 4, '#e8532f', 64841, { cast: 4 }), wall(0, W, top, '#8ad0f4', { seed: 64843, rough: 0.6 }),
  ]);
}
/** Las mariposas que llegaron para el desayuno. */
function paredonMariposas() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 64851 + i));
  const mari = (x, u, s, a, b) => [[-1, 1].map((d) => P(blob(x + d * 1.8 * s, u + 8 * s, 0.9 * s, 1.2 * s), '#2f2a3a', 0)), P(blob(x, u + 7.4 * s, 4.4 * s, 4 * s), '#ffd8b0', 1), P(rod(x, u - 8 * s, x, u + 5 * s, 2 * s), '#6a4a3a', 2), [-1, 1].map((d) => [P(curva([[x + d * 1.4 * s, u + 11 * s], [x + d * 5 * s, u + 16 * s]], 0.7 * s), '#6a4a3a', 2), P(blob(x + d * 12 * s, u + 5 * s, 4.6 * s), b, 2), P(blob(x + d * 10 * s, u - 7 * s, 3 * s), BLANCO, 2), P(blob(x + d * 11 * s, u + 5 * s, 9.4 * s, 8.6 * s), a, 3), P(blob(x + d * 9 * s, u - 7 * s, 6.6 * s), b, 4)])];
  const flor = (x, u, r, col) => [P(blob(x, u, r * 0.42), '#ffcf3a', 1), ...Array.from({ length: 6 }, (_, k) => P(blob(...polar(x, u, r * 0.7, (k * TAU) / 6), r * 0.42), col, 2)), P(rod(x, 6, x, u, 1.6), '#3f9a3a', 4)];
  return casa(W, '#fce8d4', top, [
    mari(50, 58, 1.5, '#ff8a3a', '#ffcf3a'), mari(150, 66, 1.1, '#4f9af0', '#a8e0ff'), mari(232, 54, 1.4, '#e85a9a', '#ffb0d4'),
    flor(98, 34, 11, '#ffffff'), flor(122, 24, 8, '#ff6a6a'), flor(182, 32, 11, '#a870f0'), flor(20, 24, 8, '#a870f0'), flor(268, 26, 8, '#ffffff'),
    P(rect(-2, 0, W + 2, 10, 0), '#6ab06a', 5), ...[10, 34, 70, 110, 144, 164, 204, 244].map((x) => P(blob(x, 9, 9, 5), '#5aa05a', 5)),
    tabla(-1, top - 1, W + 1, top + 4, '#3fa87a', 64871, { cast: 4 }), wall(0, W, top, '#ffdf9a', { seed: 64873, rough: 0.6 }),
  ]);
}
/** El paredón de los geranios, con lugar para una cartelera. */
function paredonGeranios() {
  const W = 216;
  const flores = ['#e8243a', '#ff5a6a', '#ff8ab0'];
  return casa(W, '#f4e8d4', 100, [
    ...[[13, 64881], [203, 64883]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 26 })), ...[[60, 64885], [158, 64887]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 18 })), molding(0, W, [[94, 100, 3]], '#e4dcd0', { seed: 64889, cast: 4 }),
    { ...plinth(0, W, 8, '#6a5a4a', { seed: 64891 }), soft: true }, brickWall(0, W, 100, { seed: 64893, colors: ['#d8b88a', '#e4c89c', '#ccaa7a'], mortar: '#f8f0e0' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** El vivero: se entra por una maceta y se sale con doce. */
const esquinaVivero = () => esquina({
  side: 'left', wall: '#d8f0d0', trim: '#ffffff', front: '#143c1a', name: 'VIVERO', board: { bg: '#2f8a3a', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#ff8ab4', '#fffdfa'], back: '#f6fff4', lit: '#e4ffe0', seed: 64900,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 64901 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, k, i) => [carita(x, u + 4.8 * s, 0.76 * s, 34, BLANCO), tiesto(x, u, s, [BARRO, '#4f9af0', '#a870f0'][i % 3], 26, i + 8), k === 0 ? [[[-3, 15], [4, 14]].map(([d, q]) => pieza(blob(x + d * s, u + q * s, 1.2 * s), ORO, 29)), liso(join(1, blob(x, u + 15 * s, 7 * s, 6 * s)), HOJA, 21, 64903 + i, { bevel: 2.4, skin: 0.9 })] : k === 1 ? [pieza(blob(x, u + 21 * s, 2 * s), '#ff5a8a', 25), liso(join(1, blob(x, u + 14 * s, 4.4 * s, 7 * s), rod(x + 3 * s, u + 13 * s, x + 7 * s, u + 16 * s, 1.6 * s)), '#3fa86a', 21, 64913 + i, { bevel: 2 })] : abierta(x, u + 17 * s, 7 * s, BLANCO, ORO, 8, 22, i + 8)];
    return adentro([0.14, 0.39, 0.64, 0.88].map((k, i) => una(X(k), u0 + 35.4, 0.92, i % 3, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.16, (i + 1) % 3, i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Perfumes: se huelen desde la otra cuadra. */
const esquinaPerfumes = () => esquina({
  side: 'right', wall: '#e8dcfc', trim: '#ffffff', front: '#30145a', name: 'PERFUMES', board: { bg: '#6a3ac0', fg: '#ffffff', edge: '#fff0b0', cap: 11, lit: BLANCO }, stripes: ['#b894f4', '#ffffff'], back: '#fcf8ff', lit: '#f0e4ff', seed: 64950,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 64951, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [carita(x, u + 7.4 * s, 0.9 * s, 33), liso(i % 2 ? f.star(x, u + 18 * s, 4.6 * s) : blob(x, u + 18 * s, 3.4 * s), ORO, 27, 64953 + i, { bevel: 1.6, shine: 1 }), liso(rect(x - 2.4 * s, u + 11 * s, x + 2.4 * s, u + 15 * s, 0.6 * s), ORO, 24, 64963 + i, { bevel: 1, shine: 1 }), liso(i % 3 === 0 ? rect(x - 7 * s, u, x + 7 * s, u + 12 * s, 3 * s) : i % 3 === 1 ? blob(x, u + 6.4 * s, 7.6 * s, 6.4 * s) : pts([x - 8 * s, u], [x + 8 * s, u], [x + 4 * s, u + 13 * s], [x - 4 * s, u + 13 * s]), col, 26, 64973 + i, { bevel: 2.6, shine: 1, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 35.4, 0.92, ['#ff9ac0', '#8ad8f8', '#ffd07a', '#a8ecb0'][i], i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5.4, 1.18, ['#c8a4ff', '#ff8a8a', '#8ae4d4'][i], i + 4)), c.board(x0, x1, u0 + 34, '#8a94a8'), c.board(x0, x1, u0 + 4, '#8a94a8', 2.6)); },
});

export const FLORES = {
  'casa-girasol': girasol,
  'casa-rosa': rosa,
  'casa-tulipan': tulipan,
  'casa-margarita': margarita,
  'casa-maceta': maceta,
  'casa-cactus': cactus,
  'casa-ramo': ramo,
  'casa-campanilla': campanilla,
  macetas,
  ramos,
  floreros,
  rosas,
  tulipanes,
  girasoles,
  abonos,
  'paredon-girasoles': paredonGirasoles,
  'paredon-mariposas': paredonMariposas,
  'paredon-geranios': paredonGeranios,
  'esquina-vivero': esquinaVivero,
  'esquina-perfumes': esquinaPerfumes,
};
