// Las casas de Vélez Sarsfield, el barrio de la banda: la guitarra, la batería, la trompeta, el micrófono, el casete, las
// corcheas, el rockero y el xilofón; los negocios de música, los murales y las dos esquinas.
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
const [NEGRO, BLANCO, CREMA, ORO, PLATA] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a', '#c8d0dc'];
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 67000 + i }), flowerBox(x, 18, 38, 67002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 67050 + i, ...more });
const fiesta = (x0, x1, u, i) => blando(banderines(x0, u, x1, u, Math.round((x1 - x0) / 15), i, 5));
const puerta = (x, w, h, col, i, tall, trim = CREMA) => alto(door(x, w, h, col, { rise: Math.round(w * 0.35), trim, seed: 67080 + i }), tall);
const redondas = (m, d, u, i, tall, r = 8.4, trim = CREMA) => [-1, 1].map((k, j) => alto(ojoDeBuey(m + k * d, u, r, trim, 67090 + i * 2 + j), tall));
/** Un aro de radio r y grosor w. */
const aro = (x, u, r, w) => cut(blob(x, u, r + w / 2), blob(x, u, r - w / 2));
const mezcla = (a, b, fn) => (x, y) => mixColor(hex(a), hex(b), 0.5 + 0.5 * fn(x, y));
const rayo = (x, u, x1, u1, r, col, tall, i) => liso(rod(x, u, x1, u1, r), col, tall, 67110 + i, { bevel: r * 0.6, cast: 3 });
/** Una corchea que sale volando por la pared. */
const nota = (x, u, s, col, i) => blando([liso(blob(x, u, 4.6 * s, 3.6 * s), col, 20, 67140 + i * 3, { bevel: 2 * s }), liso(rod(x + 3.8 * s, u, x + 3.8 * s, u + 15 * s, 1.1 * s), col, 20, 67141 + i * 3, { bevel: 0.8 }), liso(pts([x + 3 * s, u + 16 * s], [x + 11 * s, u + 11 * s], [x + 9 * s, u + 6.6 * s], [x + 3.6 * s, u + 10.6 * s]), col, 20, 67142 + i * 3, { bevel: 1 })]);

// ================================================================== casas

/** La guitarra: se afina los domingos, con la ventana abierta. */
function guitarra() {
  const W = 398;
  const m = 158;
  return casa(W, '#d4ecfc', 131, [
    puerta(m, 30, 28, '#ffcf3a', 0, 62), redondas(m, 40, 30, 0, 58, 8), ojos(m, 69, 16, 8.6, 62, 0), sonrisa(m, 54, 11, '#6a100a', 60), cachetes(m, 57, 31, '#ff9a8a', 58, 0),
    // Las cuerdas, el mástil con sus trastes y los botones.
    [-5.4, -1.8, 1.8, 5.4].map((d, i) => pieza(rod(m + d, 80, m + d, 131, 0.5), '#fff8e0', 54 + (i % 2))), [92, 102, 112, 122].map((u) => pieza(rect(m - 10, u - 0.9, m + 10, u + 0.9, 0), PLATA, 52)),
    grande(rect(m - 11, 78, m + 11, 131, 1), mezcla('#8a4b26', '#a8642e', (x, y) => Math.sin(y * 0.3)), 46, 1, { bevel: 3 }),
    [[-60, 20], [60, 20], [-54, 36]].map(([d, u], i) => liso(blob(m + d, u, 5.4), i === 2 ? ORO : BLANCO, 52, 67160 + i, { bevel: 2.4, shine: 0.8 })),
    grande(join(10, blob(m, 30, 82, 46), blob(m, 74, 52, 26), pts([m - 50, 62], [m - 20, 66], [m - 58, 104]), pts([m + 50, 62], [m + 20, 66], [m + 52, 96])), mezcla('#d8281f', '#f4503a', (x, y) => Math.sin((x + y) * 0.05)), 38, 2, { bevel: 12, shine: 0.9 }),
    nota(264, 74, 1, '#a870f0', 0), nota(286, 92, 0.8, '#3fa87a', 1), ventana(360, '#2f6ab0', ['#ff5a8a', ORO], 0), fiesta(310, 334, 112, 0), fiesta(4, 84, 112, 2), cierre(W, 82, '#3a6a98', '#a4cff0', 0),
  ], luces([[m - 40, 30], [m + 40, 30]], 360));
}

/** La batería: los vecinos de abajo se fueron; los de arriba, también. */
function bateria() {
  const W = 410;
  const m = 168;
  const plato = (x, u, i) => [grande(blob(x, u, 30, 6), '#f4b838', 44 + i, 10 + i, { bevel: 3, shine: 1 }), liso(blob(x, u + 3, 7, 4), '#ffe08a', 50, 67170 + i, { bevel: 2, shine: 1 }), rayo(x, -2, x, u, 2, PLATA, 24, i)];
  return casa(W, '#fce4c8', 131, [
    puerta(m, 30, 36, '#3fa87a', 1, 62), ojos(m, 74, 15, 8.8, 60, 3), sonrisa(m, 59, 11, '#3a2a5a', 58), cachetes(m, 62, 30, '#ff9ab4', 56, 3),
    grande(blob(m, 50, 50, 50), '#fff8ea', 46, 14, { bevel: 5, shine: 0.5 }), ...Array.from({ length: 10 }, (_, k) => liso(rect(...polar(m, 50, 55, 0.3 + (k * TAU) / 10).flatMap((v) => [v - 3.4]), ...polar(m, 50, 55, 0.3 + (k * TAU) / 10).map((v) => v + 3.4), 1), PLATA, 50, 67180 + k, { bevel: 1.4, shine: 1 })),
    grande(blob(m, 50, 60, 60), mezcla('#5a3ac0', '#8a6af0', (x, y) => Math.sin((x - y) * 0.06)), 38, 15, { bevel: 8, shine: 0.8 }),
    // Los tambores de arriba y el de pie.
    [-1, 1].map((d, i) => [grande(blob(m + d * 34, 122, 25, 6), '#fff8ea', 34, 16 + i, { bevel: 3 }), grande(rect(m + d * 34 - 26, 98, m + d * 34 + 26, 122, 5), i ? '#e8432f' : '#4f9af0', 30, 18 + i, { bevel: 5, shine: 0.8 })]),
    plato(56, 104, 0), plato(276, 110, 1), grande(blob(262, 48, 25, 6), '#fff8ea', 36, 20, { bevel: 3 }), grande(rect(236, 8, 288, 48, 5), '#ffb02e', 32, 21, { bevel: 5, shine: 0.8 }), blando([-16, 16].map((d, i) => rayo(262 + d, -2, 262 + d, 14, 2, PLATA, 24, 4 + i))),
    ventana(372, '#b0602a', ['#4f9af0', BLANCO], 4), fiesta(316, 342, 112, 1), cierre(W, 82, '#b8703a', '#ffcc9c', 4),
  ], luces([[m - 30, 20], [m + 30, 20]], 372));
}

/** La trompeta: la hora de la siesta, con sordina. */
function trompeta() {
  const W = 412;
  const m = 138;
  const o = (d, t, i, more = {}) => grande(d, mezcla('#f0a81e', '#ffd84a', (x, y) => Math.sin(y * 0.12 + x * 0.02)), t, 30 + i, { shine: 1, ...more });
  return casa(W, '#d8f0d0', 131, [
    puerta(m, 34, 40, '#e8432f', 2, 62), redondas(m, 34, 42, 2, 56, 7.6), ojos(m, 84, 16, 9, 60, 6), sonrisa(m, 68, 12, '#8a4a0a', 58), cachetes(m, 72, 32, '#ff9a5a', 56, 6),
    // La campana, que mira a la vereda, y los caños que se van para la derecha.
    grande(blob(m, 58, 52, 52), '#ffe89a', 48, 29, { bevel: 4, shine: 0.9 }), o(blob(m, 58, 64, 66), 40, 0, { bevel: 9 }),
    o(join(6, rod(m + 50, 74, 306, 74, 8), rod(306, 74, 306, 40, 8), rod(306, 40, m + 50, 40, 8)), 26, 1, { bevel: 6 }), [226, 250, 274].map((x, i) => [liso(rect(x - 6, 98, x + 6, 104, 2), BLANCO, 38, 67190 + i, { bevel: 2, shine: 0.8 }), rayo(x, 84, x, 98, 3, PLATA, 34, 6 + i), o(rect(x - 8.6, 32, x + 8.6, 86, 3), 32, 2 + i, { bevel: 4 })]),
    nota(40, 92, 0.8, '#4f9af0', 2), nota(232, 110, 0.6, '#e8432f', 3), ventana(364, '#5a8a3a', ['#e8432f', BLANCO], 8), fiesta(300, 340, 114, 2), cierre(W, 82, '#5a8a4a', '#bce0a0', 8),
  ], luces([[m - 34, 42], [m + 34, 42]], 364));
}

/** El micrófono: se escucha todo. */
function microfono() {
  const W = 388;
  const m = 150;
  const bola = blob(m, 92, 56, 42);
  return casa(W, '#fcd8e4', 131, [
    puerta(m, 30, 38, '#4f9af0', 3, 62), ojos(m, 96, 17, 10, 64, 9), sonrisa(m, 78, 13, '#2a3050', 62), cachetes(m, 82, 35, '#ff9ab4', 60, 9),
    // La rejilla.
    ...Array.from({ length: 13 }, (_, k) => [pieza(both(rod(m - 90 + k * 15, 40, m - 30 + k * 15, 140, 0.7), bola), '#8a96b0', 50), pieza(both(rod(m + 90 - k * 15, 40, m + 30 - k * 15, 140, 0.7), bola), '#8a96b0', 51)]).flat(),
    grande(bola, mezcla('#b4c0d4', '#dce4f0', (x, y) => Math.sin((x - y) * 0.05)), 44, 40, { bevel: 14, shine: 0.9 }), grande(rect(m - 48, 46, m + 48, 58, 5), ORO, 48, 41, { bevel: 4, shine: 1 }),
    grande(pts([m - 42, 50], [m + 42, 50], [m + 32, -4], [m - 32, -4]), mezcla('#3a3458', '#5a5284', (x) => Math.cos((x - m) * 0.07)), 40, 42, { bevel: 8, shine: 0.8 }), [-1, 1].map((d, i) => liso(blob(m + d * 27, 24, 4), i ? '#e8432f' : '#5ae06a', 46, 67210 + i, { bevel: 2, shine: 0.9 })),
    // El cable, que da una vuelta por la vereda.
    rayo(m + 34, 6, 232, 6, 3, NEGRO, 26, 12), blando([liso(curva([[232, 6], [250, 6], ...Array.from({ length: 13 }, (_, k) => [256 + 14 * Math.sin(k * 0.52), 20 - 14 * Math.cos(k * 0.52)]), [262, 6], [300, 5]], 3), NEGRO, 26, 67214, { bevel: 2 })]), nota(262, 84, 1, '#e8432f', 4), nota(50, 84, 0.9, '#a870f0', 5),
    ventana(350, '#b04a7a', ['#4f9af0', BLANCO], 12), fiesta(292, 324, 112, 3), fiesta(4, 80, 114, 0), cierre(W, 82, '#a84a78', '#fcb0cc', 12),
  ], luces([[m - 27, 24, 12], [m + 27, 24, 12]], 350));
}

/** El casete: para volver a entrar hay que darlo vuelta con una birome. */
function casete() {
  const W = 404;
  const m = 160;
  const rueda = (x, i) => [pieza(blob(x + 2, 66, 5, 6), NEGRO, 66), pieza(blob(x - 1, 70, 1.8), BLANCO, 68), liso(blob(x, 68, 11), BLANCO, 60, 67230 + i, { bevel: 3, shine: 0.7 }), ...Array.from({ length: 6 }, (_, k) => pieza(rod(...polar(x, 68, 12, (k * TAU) / 6), ...polar(x, 68, 15, (k * TAU) / 6), 1.8), BLANCO, 56)), liso(blob(x, 68, 17), '#3a3458', 52, 67232 + i, { bevel: 2 })];
  return casa(W, '#fcf0c0', 131, [
    puerta(m, 32, 27, '#ffcf3a', 4, 62), rueda(m - 36, 0), rueda(m + 36, 1), sonrisa(m, 56, 11, BLANCO, 58), cachetes(m, 54, 62, '#ff9ab4', 54, 12),
    grande(rect(m - 58, 48, m + 58, 88, 18), '#5a5284', 46, 50, { bevel: 4, shine: 0.7 }), ...[108, 101].map((u, i) => pieza(rod(m - 70, u, m + 50 - i * 30, u, 1), '#6a7ab0', 48)), liso(rect(m + 60, 98, m + 74, 112, 2), '#e8432f', 48, 67240, { bevel: 2 }),
    grande(rect(m - 82, 40, m + 82, 118, 6), mezcla('#ffe9c0', '#fffaf0', (x, y) => Math.sin(y * 0.3)), 42, 51, { bevel: 4 }), pieza(rect(m - 82, 90, m + 82, 94, 0), '#ff8a3a', 44),
    grande(rect(m - 98, 0, m + 98, 128, 9), mezcla('#2a9a8a', '#4ac4b0', (x, y) => Math.sin((x + y) * 0.04)), 34, 52, { bevel: 9, shine: 0.7 }), grande(pts([m - 66, 36], [m + 66, 36], [m + 76, -4], [m - 76, -4]), '#238a7a', 40, 53, { bevel: 5 }), [[-88, 118], [88, 118], [-88, 12], [88, 12]].map(([d, u], i) => liso(blob(m + d, u, 3), PLATA, 40, 67242 + i, { bevel: 1.4, shine: 1 })),
    // La cinta, que se salió.
    blando([liso(curva(Array.from({ length: 22 }, (_, k) => [258 + k * 2.4 + 9 * Math.sin(k * 0.9), 30 + 16 * Math.cos(k * 0.62)]), 1.8), '#7a4a2a', 24, 67250, { bevel: 1.2, shine: 0.8 })]), ventana(366, '#b0862a', ['#ff5a8a', BLANCO], 16), fiesta(266, 336, 112, 4), cierre(W, 82, '#a8883a', '#f4d88a', 16),
  ], luces([[m - 36, 68, 20], [m + 36, 68, 20]], 366));
}

/** Las corcheas: viven juntas y siempre van a tiempo. */
function corcheas() {
  const W = 396;
  const [a, b] = [96, 212];
  const cabeza = (x, col, otro, i, pu) => [puerta(x - 6, 26, 24, pu, 5 + i, 62), ojos(x - 6, 62, 14, 8.4, 60, 15 + i * 3), sonrisa(x - 6, 48.6, 10, BLANCO, 58), cachetes(x - 6, 51, 27, '#ff9ab4', 56, 15 + i * 3), grande(blob(x - 6, 36, 52, 42), mezcla(col, otro, (p, q) => Math.sin((p + q) * 0.06)), 42, 60 + i, { bevel: 13, shine: 0.9 })];
  return casa(W, '#d0f4ec', 131, [
    cabeza(a, '#5a3ac0', '#8a6af0', 0, '#ffcf3a'), cabeza(b, '#c8307a', '#f060a0', 1, '#5ae0b0'),
    grande(rod(a + 38, 44, a + 38, 120, 7), '#6a4ad0', 36, 62, { bevel: 5, shine: 0.8 }), grande(rod(b + 38, 44, b + 38, 124, 7), '#d8408a', 36, 63, { bevel: 5, shine: 0.8 }),
    grande(pts([a + 31, 131], [b + 45, 131], [b + 45, 110], [a + 31, 104]), mezcla('#6a4ad0', '#d8408a', (x) => Math.sin((x - 192) * 0.02)), 40, 64, { bevel: 6, shine: 0.8 }), [0, 1, 2, 3].map((k) => liso(f.star(a + 52 + k * 25, 119 + k, 5), ORO, 48, 67260 + k, { bevel: 2 })),
    nota(286, 66, 0.9, '#ff8a3a', 6), ventana(358, '#2a7a6a', ['#ff8a3a', BLANCO], 20), fiesta(274, 332, 112, 5), fiesta(4, 76, 114, 1), cierre(W, 82, '#3a8a78', '#9ce0d0', 20),
  ], luces([[a - 6, 20], [b - 6, 20]], 358));
}

/** El rockero: el peinado le lleva toda la mañana. */
function rockero() {
  const W = 390;
  const m = 152;
  return casa(W, '#dcd8fc', 131, [
    // La boca es la puerta.
    puerta(m, 40, 34, '#c8203a', 7, 62, '#ff9ab0'), cachetes(m, 42, 42, '#ff9a8a', 56, 21),
    // Los anteojos oscuros.
    [-1, 1].map((d, i) => [pieza(rod(m + d * 24 - 8, 70, m + d * 24 - 2, 76, 1.6), BLANCO, 66), grande(pts([m + d * 6, 78], [m + d * 46, 80], [m + d * 42, 56], [m + d * 24, 50], [m + d * 10, 58]), NEGRO, 58, 70 + i, { bevel: 4, shine: 1 })]), rayo(m - 10, 75, m + 10, 75, 2.4, NEGRO, 60, 20), liso(blob(m, 52, 8, 7), '#e8a878', 60, 67270, { bevel: 5 }),
    [-1, 1].map((d, i) => [grande(blob(m + d * 58, 56, 9, 13), '#f0b88a', 36, 72 + i, { bevel: 5 }), liso(aro(m + d * 62, 40, 5, 2), ORO, 44, 67272 + i, { bevel: 1, shine: 1 })]),
    grande(join(10, rect(m - 52, -4, m + 52, 80, 18), blob(m, 76, 54, 26)), mezcla('#f4c49a', '#f8d0a8', (x, y) => Math.sin((x - y) * 0.05)), 44, 74, { bevel: 12 }),
    // La cresta.
    ...[-40, -20, 0, 20, 40].map((d, k) => grande(pts([m + d - 16, 86], [m + d + 16, 86], [m + d * 1.5, 131 - Math.abs(d) * 0.34]), ['#e8308a', '#f0602e', '#ffcf3a', '#3fc07a', '#3f8af0'][k], 34 - Math.abs(k - 2), 76 + k, { bevel: 6, shine: 0.6 })),
    // La muñequera con tachas que dejó colgada.
    blando([0, 1, 2, 3].map((k) => liso(pts([250 + k * 13, 36], [260 + k * 13, 36], [255 + k * 13, 46]), PLATA, 28, 67280 + k, { bevel: 2, shine: 1 })).concat([liso(rect(244, 22, 306, 38, 4), NEGRO, 24, 67285, { bevel: 3 })])), nota(266, 78, 0.9, '#e8432f', 7), ventana(352, '#5a4ab0', ['#ff8a3a', BLANCO], 24), fiesta(240, 326, 112, 1), fiesta(4, 76, 112, 3), cierre(W, 82, '#5a50a8', '#bcb2f4', 24),
  ], luces([[m, 24, 30]], 352));
}

/** El xilofón: subir a la terraza es una escala. */
function xilofon() {
  const W = 406;
  const m = 160;
  const col = ['#e8432f', '#ff8a3a', '#ffcf3a', '#5ac04a', '#3fb0c8', '#4f7af0', '#a870f0'];
  return casa(W, '#f4ecc8', 131, [
    puerta(m, 30, 40, BLANCO, 8, 62, '#ffcf3a'), ojos(m, 80, 15, 9, 62, 24), sonrisa(m, 65, 11, '#2a5a1a', 60), cachetes(m, 68, 30, '#ff9a5a', 58, 24),
    ...col.map((k, i) => { const x = m - 84 + i * 28; const h = 62 - i * 5; return [[1, -1].map((d, j) => liso(blob(x, 62 + d * (h - 10), 3), PLATA, 54, 67300 + i * 2 + j, { bevel: 1.6, shine: 1 })), grande(rect(x - 12.6, 62 - h, x + 12.6, 62 + h, 6), k, 44, 90 + i, { bevel: 6, shine: 0.8 })]; }),
    [34, 94].map((u, i) => grande(pts([m - 104, u + (i ? 12 : -12)], [m + 100, u + (i ? -6 : 6)], [m + 100, u + (i ? -16 : 16)], [m - 104, u + (i ? 0 : 0)]), '#a8642e', 32, 98 + i, { bevel: 3 })),
    // Los palillos.
    [[256, 12, 296, 70, '#e8432f'], [304, 12, 268, 78, '#3f8af0']].map(([x, u, x1, u1, k], i) => blando([liso(blob(x1, u1, 9), k, 34, 67320 + i, { bevel: 5, shine: 0.9, cast: 5 }), liso(rod(x, u, x1, u1, 2.4), '#c8904a', 28 + i, 67322 + i, { bevel: 1.6 })])),
    ventana(368, '#8a7a2a', ['#ff5a8a', ORO], 28), fiesta(266, 340, 112, 2), fiesta(4, 60, 124, 4), cierre(W, 82, '#8a7a3a', '#e4d89a', 28),
  ], luces([[m, 30, 30]], 368));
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
const guitarrita = (x, u, s, col, i) => [carita(x, u + 5 * s, 0.8 * s, 33, BLANCO), pieza(rod(x, u + 9 * s, x, u + 18 * s, 1 * s), '#8a4b26', 29), pieza(rect(x - 1.8 * s, u + 17 * s, x + 1.8 * s, u + 20 * s, 0.6 * s), NEGRO, 30), liso(join(1.6 * s, blob(x, u + 4.6 * s, 6.6 * s, 4.8 * s), blob(x, u + 10.6 * s, 4.8 * s, 3.6 * s)), col, 26, 67340 + i, { bevel: 2.4, shine: 0.8, cast: 4 })];
const trompetita = (x, u, s, i) => [carita(x - 6 * s, u + 8 * s, 0.7 * s, 34), liso(blob(x - 6 * s, u + 7.6 * s, 6 * s, 6.6 * s), '#ffd84a', 28, 67350 + i, { bevel: 2, shine: 1, cast: 4 }), liso(join(0, rod(x - 4 * s, u + 9 * s, x + 11 * s, u + 9 * s, 1.1 * s), rod(x, u + 5 * s, x + 8 * s, u + 5 * s, 1.1 * s), rod(x + 8 * s, u + 5 * s, x + 8 * s, u + 9 * s, 1.1 * s)), '#f0a81e', 25, 67360 + i, { bevel: 1, shine: 1 }), [1, 4, 7].map((d, k) => liso(rod(x + d * s, u + 9 * s, x + d * s, u + 14 * s, 1.1 * s), COLORES[(i + k) % 6], 27, 67370 + k, { bevel: 0.8 }))];
const casetito = (x, u, s, col, i) => [[-1, 1].map((d) => [pieza(blob(x + d * 4 * s, u + 7.6 * s, 1.1 * s), NEGRO, 36), pieza(blob(x + d * 4 * s, u + 7.6 * s, 2.5 * s), BLANCO, 34)]), sonrisa(x, u + 4.2 * s, 2 * s, NEGRO, 34, 0.6 * s), liso(rect(x - 8 * s, u + 3 * s, x + 8 * s, u + 11.6 * s, 1 * s), '#fff4dc', 29, 67380 + i, { bevel: 1 }), liso(rect(x - 10 * s, u, x + 10 * s, u + 13.6 * s, 1.6 * s), col, 26, 67390 + i, { bevel: 2, shine: 0.7, cast: 4 })];

/** Guitarras: la primera canción viene de regalo. */
const guitarras = () => local({ ...BASE, w: 224, wall: '#fce0c4', seed: 67430, name: 'GUITARRAS', board: chapa('#c84a1a', 10.6), stripes: ['#f09a5a', '#fffbf4'], front: '#4a1c0a', back: '#fffaf4', goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => guitarrita(x, u, s, COLORES[i % 6], i), 0.92, 1.18) });
/** Trompetas: se prueban en la esquina. */
const trompetas = () => local({ ...BASE, w: 230, wall: '#c8ecfc', seed: 67450, name: 'TROMPETAS', board: chapa('#1f7ac0', 10.4), stripes: ['#6ac4ee', '#fffbf4'], front: '#0a304a', back: '#f4fcff', side: 'left', goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => trompetita(x - 1, u, s, i), 0.94, 1.14) });
/** Casetes: del lado A y del lado B. */
const casetes = () => local({ ...BASE, w: 214, wall: '#d4f4d0', seed: 67470, name: 'CASETES', board: chapa('#2f8a3a', 12.4), stripes: ['#6ac87a', '#fffbf4'], front: '#0e3c14', back: '#f4fff4', goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => casetito(x, u, s, COLORES[(i + 1) % 6], i), 0.94, 1.2) });
/** Púas: siempre falta una. */
const puas = () => local({
  ...BASE, w: 200, wall: '#e0d8fc', seed: 67490, name: 'PÚAS', board: chapa('#5a3ab0', 14), stripes: ['#a08af0', '#fffbf4'], front: '#20104a', back: '#faf8ff', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 11 * s, 1 * s, 32, i % 6 === 2 ? NEGRO : BLANCO), liso(join(3 * s, pts([x - 7 * s, u + 14.6 * s], [x + 7 * s, u + 14.6 * s], [x, u + 2.4 * s])), COLORES[i % 6], 26, 67491 + i, { bevel: 3, shine: 1, cast: 4 })], 0.96, 1.26),
});
/** Platillos: los voladores, en la otra cuadra. */
const platillos = () => local({
  ...BASE, w: 218, wall: '#fcf0b8', seed: 67510, name: 'PLATILLOS', board: chapa('#b88a0a', 10.6, '#fff0b0'), stripes: ['#f0cc4a', '#fffbf4'], front: '#4a3804', back: '#fffdf2',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 8.6 * s, 0.9 * s, 34), liso(blob(x, u + 8 * s, 3.4 * s + 3, 3.4 * s + 3), '#ffe89a', 30, 67511 + i, { bevel: 2, shine: 1 }), pieza(aro(x, u + 8 * s, 6.8 * s, 0.5), '#c8820a', 29), liso(blob(x, u + 8 * s, 8.8 * s), i % 2 ? '#f4b030' : '#ffc84a', 26, 67521 + i, { bevel: 2, shine: 1, cast: 4 })], 0.98, 1.22),
});
/** Megáfonos: para hablar con la abuela. */
const megafonos = () => local({
  ...BASE, w: 230, wall: '#fcd4dc', seed: 67530, name: 'MEGÁFONOS', board: chapa('#c82a4a', 10), stripes: ['#f07a90', '#fffbf4'], front: '#500c1c', back: '#fff6f8', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x + 1 * s, u + 9.4 * s, 0.84 * s, 33, i % 6 === 2 ? NEGRO : BLANCO), liso(blob(x - 7 * s, u + 9 * s, 2.6 * s, 7.6 * s), '#fff4dc', 30, 67531 + i, { bevel: 1.4 }), liso(pts([x - 7 * s, u + 16.4 * s], [x - 7 * s, u + 1.6 * s], [x + 7 * s, u + 5.6 * s], [x + 7 * s, u + 12.4 * s]), COLORES[i % 6], 27, 67541 + i, { bevel: 2, shine: 0.7, cast: 4 }), liso(rect(x + 6 * s, u + 5 * s, x + 9.4 * s, u + 13 * s, 1 * s), '#6a7488', 25, 67551 + i, { bevel: 1 }), pieza(rod(x + 4 * s, u + 5 * s, x + 4 * s, u + 0.6 * s, 1.3 * s), '#6a7488', 24)], 0.94, 1.2),
});
/** Entradas: la popular, el campo y la medianera. */
const entradas = () => local({
  ...BASE, w: 214, wall: '#d0f4ec', seed: 67560, name: 'ENTRADAS', board: chapa('#1f8a7a', 11.6), stripes: ['#5ac8b4', '#fffbf4'], front: '#083c34', back: '#f4fffc',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x + 2.4 * s, u + 8.4 * s, 0.84 * s, 32, BLANCO), pieza(f.star(x - 5.6 * s, u + 7.4 * s, 2.6 * s), '#fff0a0', 32), [3, 7.4, 11.8].map((d) => pieza(rect(x - 2.4 * s, u + d * s, x - 1.7 * s, u + (d + 2) * s, 0), BLANCO, 31)), liso(cut(cut(rect(x - 10 * s, u + 1 * s, x + 10 * s, u + 14 * s, 1 * s), blob(x - 10 * s, u + 7.4 * s, 2 * s)), blob(x + 10 * s, u + 7.4 * s, 2 * s)), COLORES[(i + 4) % 6], 26, 67561 + i, { bevel: 1.8, cast: 4 })], 0.94, 1.18),
});

// ================================================================== paredones

const perro = (P, x, u, s, col, or) => [[-1, 1].map((d) => P(blob(x + d * 4 * s, u + 30 * s, 1.5 * s, 1.9 * s), NEGRO, 0)), P(blob(x, u + 25 * s, 2.6 * s, 2 * s), NEGRO, 0), P(blob(x, u + 23 * s, 6 * s, 5 * s), '#fff0dc', 1), P(blob(x, u + 28 * s, 11 * s, 10 * s), col, 2), [-1, 1].map((d) => P(blob(x + d * 11 * s, u + 28 * s, 3.6 * s, 8 * s), or, 1)), P(join(4 * s, blob(x, u + 10 * s, 9 * s, 11 * s), rect(x - 8 * s, u - 1, x + 8 * s, u + 8 * s, 2)), col, 4)];
/** La banda de la cuadra: tres perros y una gata que desafina. */
function paredonBanda() {
  const W = 290;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 67601 + i));
  return casa(W, '#dcd0fc', top, [
    // El de la guitarra, el de la batería y el del micrófono.
    P(rod(46, 20, 82, 36, 1.8), '#8a4b26', 0), P(join(2, blob(42, 18, 11, 8), blob(54, 23, 7, 6)), '#e8432f', 0), P(blob(44, 19, 3), NEGRO, 0), perro(P, 48, 12, 1.3, '#e8b878', '#b87840'),
    [-1, 1].map((d) => [P(blob(146 + d * 34, 58, 14, 2.6), ORO, 0), P(rod(146 + d * 34, 10, 146 + d * 34, 58, 1), '#d0d8e4', 1)]), P(f.star(146, 27, 10), '#e8432f', 0), P(blob(146, 27, 17), '#fff8ea', 0), P(blob(146, 27, 21), '#3f7ae0', 1), perro(P, 146, 32, 1.3, '#f4f0ec', '#8a8490'),
    P(blob(232, 52, 4), '#d0d8e4', 0), P(rod(232, 10, 232, 50, 1.3), NEGRO, 1), perro(P, 248, 12, 1.3, '#8a5a3a', '#5a3a24'), P(pts([238, 64], [244, 72], [248, 62]), '#8a5a3a', 1),
    ...[[88, 74, '#ffcf3a'], [104, 82, '#ff8ac0'], [200, 78, '#8af0c0'], [20, 80, '#8ad8ff'], [274, 84, '#ffcf3a']].map(([x, u, k]) => P(join(0, blob(x, u, 3.6, 2.8), rod(x + 3, u, x + 3, u + 10, 0.9), rod(x + 3, u + 10, x + 8, u + 7, 1.2)), k, 1)),
    P(rect(-2, 0, W + 2, 12, 0), '#e8a04a', 5), ...[[60, '#8a5ae0'], [146, '#7a4ad0'], [232, '#8a5ae0']].map(([x, k]) => P(pts([x - 12, 96], [x + 12, 96], [x + 46, 12], [x - 46, 12]), k, 6)),
    tabla(-1, top - 1, W + 1, top + 4, '#ffcf3a', 67641, { cast: 4 }), wall(0, W, top, '#5a34a8', { seed: 67643, rough: 0.6 }),
  ]);
}
/** El público: todos conocen la letra, ninguno la misma. */
function paredonPublico() {
  const W = 286;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 67651 + i));
  const pieles = ['#f4c8a0', '#b87850', '#8a5234', '#f8d0b0', '#e0a878'];
  const pelos = ['#3a1f14', '#e8b84a', '#181010', '#f04a8a', '#4ac0a0'];
  const uno = (x, u, s, i, t) => [[-1, 1].map((d) => P(blob(x + d * 4 * s, u + 2 * s, 1.3 * s, 1.7 * s), NEGRO, t)), i % 2 ? P(blob(x, u - 4 * s, 2.4 * s, 3 * s), '#a02a2a', t) : P(curva([[x - 3.4 * s, u - 3 * s], [x, u - 5 * s], [x + 3.4 * s, u - 3 * s]], 1 * s), '#a02a2a', t), P(both(blob(x, u + 2 * s, 10.4 * s, 11 * s), rect(x - 12 * s, u + 5 * s, x + 12 * s, u + 16 * s, 0)), pelos[(i * 2) % 5], t + 1), P(blob(x, u, 9.6 * s, 10 * s), pieles[(i * 3) % 5], t + 2), i % 3 !== 1 ? [-1, 1].map((d) => [P(blob(x + d * 15 * s, u + 17 * s, 3.2 * s), pieles[(i * 3) % 5], t + 2), P(rod(x + d * 11 * s, u - 12 * s, x + d * 15 * s, u + 14 * s, 3 * s), COLORES[i % 6], t + 3)]) : [], P(join(4 * s, blob(x, u - 16 * s, 13 * s, 9 * s), rect(x - 13 * s, u - 40 * s, x + 13 * s, u - 16 * s, 2)), COLORES[i % 6], t + 3)];
  return casa(W, '#d4f0fc', top, [
    ...[24, 72, 120, 168, 216, 264].map((x, i) => uno(x, 28, 1.05, i, 0)), ...[48, 96, 144, 192, 240].map((x, i) => uno(x, 58, 0.9, i + 2, 4)),
    ...[[30, 84, 9], [122, 88, 7], [206, 86, 8]].map(([x, u, r]) => P(f.star(x, u, r), '#fff0a0', 9)),
    tabla(-1, top - 1, W + 1, top + 4, '#e8432f', 67661, { cast: 4 }), wall(0, W, top, '#2f4a9a', { seed: 67663, rough: 0.6 }),
  ]);
}
/** El paredón de las prímulas, con lugar para una cartelera. */
function paredonPrimulas() {
  const W = 216;
  const flores = ['#ffcf3a', '#ff8a5a', '#fff0a0'];
  return casa(W, '#ece4f4', 100, [
    ...[[13, 67671], [203, 67673]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 28 })), ...[[60, 67675], [158, 67677]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 20 })), molding(0, W, [[94, 100, 3]], '#dcd4e4', { seed: 67679, cast: 4 }),
    { ...plinth(0, W, 8, '#4a5a7a', { seed: 67681 }), soft: true }, brickWall(0, W, 100, { seed: 67683, colors: ['#b0c0e0', '#c0d0ec', '#a0b0d4'], mortar: '#f0f4fc' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Los camarines: hay agua, fruta y nervios. */
const esquinaCamarines = () => esquina({
  side: 'left', wall: '#fcd8e8', trim: '#ffffff', front: '#4a0a2a', name: 'CAMARINES', board: { bg: '#c02a6a', fg: '#ffffff', edge: '#ffe08a', cap: 10.6, lit: BLANCO }, stripes: ['#ffcf3a', '#fffdfa'], back: '#fff6fa', lit: '#ffe8f2', seed: 67720,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 67721 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, k, i) => (k === 0 ? [carita(x, u + 8 * s, 1 * s, 33), ...Array.from({ length: 6 }, (_, q) => liso(blob(...polar(x, u + 8.6 * s, 8.4 * s, q * 1.047), 1.6 * s), '#ffe14d', 31, 67723 + q, { bevel: 1, shine: 0.9 })), liso(blob(x, u + 8.6 * s, 7.4 * s), '#c8ecfc', 27, 67733 + i, { bevel: 1.6, shine: 0.9 }), pieza(blob(x, u + 8.6 * s, 9.6 * s), '#c83a6a', 24)]
      : k === 1 ? [carita(x, u + 8 * s, 0.9 * s, 33, BLANCO), pieza(f.star(x, u + 14.6 * s, 3 * s), '#ffe14d', 32), liso(join(2 * s, rect(x - 7 * s, u, x + 7 * s, u + 11 * s, 2 * s), blob(x, u + 12 * s, 7 * s, 6 * s)), '#a870f0', 26, 67743 + i, { bevel: 2.4, shine: 0.8, cast: 4 })]
        : guitarrita(x, u, s * 0.94, COLORES[i % 6], i + 10));
    return adentro([0.14, 0.39, 0.64, 0.88].map((k, i) => una(X(k), u0 + 35.4, 0.92, i % 3, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.16, (i + 1) % 3, i + 4)), c.board(x0, x1, u0 + 34, '#a86a8a'), c.board(x0, x1, u0 + 4, '#a86a8a', 2.6)); },
});
/** Los vinilos: giran hasta cuando no suena nada. */
const esquinaVinilos = () => esquina({
  side: 'right', wall: '#d0e4fc', trim: '#ffffff', front: '#0c1e4a', name: 'VINILOS', board: { bg: '#2a4ac0', fg: '#ffffff', edge: '#fff0b0', cap: 13, lit: BLANCO }, stripes: ['#6a9af4', '#ffffff'], back: '#f6faff', lit: '#e4f0ff', seed: 67760,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 67761, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const disco = (x, u, s, i) => [carita(x, u + 8.6 * s, 0.56 * s, 34, i % 6 === 2 ? NEGRO : BLANCO), liso(blob(x, u + 8.4 * s, 4.2 * s), COLORES[i % 6], 31, 67763 + i, { bevel: 1.2 }), ...[5.6, 7.2].map((r) => pieza(aro(x, u + 8.4 * s, r * s, 0.4), '#5a5468', 29)), liso(blob(x, u + 8.4 * s, 8.8 * s), '#262230', 26, 67773 + i, { bevel: 2, shine: 1, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => (i % 2 ? casetito(X(k), u0 + 35.4, 0.9, COLORES[i], i + 12) : disco(X(k), u0 + 35.4, 0.96, i))), [0.18, 0.5, 0.82].map((k, i) => (i === 1 ? trompetita(X(k), u0 + 5.4, 1.08, i + 8) : disco(X(k), u0 + 5.4, 1.24, i + 3))), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const VELEZ = {
  'casa-guitarra': guitarra,
  'casa-bateria': bateria,
  'casa-trompeta': trompeta,
  'casa-microfono': microfono,
  'casa-casete': casete,
  'casa-corcheas': corcheas,
  'casa-rockero': rockero,
  'casa-xilofon': xilofon,
  guitarras,
  trompetas,
  casetes,
  puas,
  platillos,
  megafonos,
  entradas,
  'paredon-banda': paredonBanda,
  'paredon-publico': paredonPublico,
  'paredon-primulas': paredonPrimulas,
  'esquina-camarines': esquinaCamarines,
  'esquina-vinilos': esquinaVinilos,
};
