// Los dibujos del flipper de la estación, de plastilina → public/assets/flipper (npm run flipper).
//
//   npm run flipper                 todo
//   npm run flipper -- cosas        sólo ese atlas (cosas, yo) o esa pieza (mesa, tren)
//   npm run flipper -- --rapido     una pasada de prueba, con menos detalle
//
// Las medidas de la mesa salen de src/flipper/flipperTuning.ts: si cambian, hay que volver a dibujarla.
import { CAMPANAS, FLIPPER, MESA, PAREDES } from '../../src/flipper/flipperTuning.ts';
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { YO } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.5, cast: 3, ...more });
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO, PLATA] = ['#2b2730', '#ffffff', '#ffcf3a', '#c8d2e0'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);
const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);

// ---------------------------------------------------------------- lo que se mueve

const cosas = {
  bolita: () => model(14, 14, [pieza(ball(5, 4.6, 1.5, 1.2), BLANCO, 12, { shine: 1 }), gordo(ball(7, 7, 6), (x, y) => mixColor(hex('#f4f8ff'), hex('#7a869a'), clamp((x + y - 4) / 18)), 6, { bevel: 5, skin: 0, shine: 1, cast: 1 })], { seed: 30900 }),
  // Gira en (8, 9); mira para la derecha.
  flipper: () => model(58, 18, [pieza(ball(8, 9, 2), ORO, 16, { shine: 0.8 }), pieza(stick(14, 9, 46, 9, 1), BLANCO, 13), gordo(join(1, stick(8, 9, 8 + FLIPPER.length, 9, 4.2), ball(8, 9, 6.4)), '#e8432f', 8, { bevel: 3, cast: 2 })], { seed: 30901 }),
  campana0: () => campana('#ffca4a', '#e8432f'),
  campana1: () => campana('#fff4b0', '#ff7a5a'),
  tabla: () => model(10, 30, [pieza(R(3.4, 4, 6.6, 26, 1), BLANCO, 10), gordo(R(1.6, 1.6, 8.4, 28.4, 2.4), '#3f8fe0', 6, { bevel: 2, cast: 2 })], { seed: 30904 }),
  barrera: () => model(64, 12, [...[0, 1, 2, 3, 4].map((k) => pieza(poly([[8 + k * 12, 2.4], [14 + k * 12, 2.4], [11 + k * 12, 9.6], [5 + k * 12, 9.6]], 0.2), '#e8432f', 11, { bevel: 0.6 })), gordo(R(1, 1.6, 63, 10.4, 3), BLANCO, 7, { bevel: 2, cast: 3 })], { seed: 30905 }),
  puertita: () => model(24, 24, [gordo(stick(3, 21, 20, 3, 2), PLATA, 8, { bevel: 1.6, shine: 1 })], { seed: 30906 }),
  resorte: () => model(16, 30, [gordo(R(2, 1, 14, 6, 2), '#e8432f', 10, { bevel: 2 }), ...Array.from({ length: 5 }, (_, k) => pieza(stick(3, 9 + k * 4, 13, 7 + k * 4 + 2, 1.1), PLATA, 8, { shine: 1 })), pieza(R(6.6, 6, 9.4, 29, 0.6), '#7a869a', 4)], { seed: 30907 }),
  sorete: () => model(24, 24, [[-1, 1].flatMap((d) => [pieza(ball(12 + d * 3.2, 13, 1, 1.3), NEGRO, 20), pieza(ball(12 + d * 3.4, 12.6, 2.3, 2.6), BLANCO, 17)]), pieza(linea(0.7, [9.6, 17], [12, 18.2], [14.4, 17]), '#4a2a18', 18), { d: join(1.6, ball(12, 3.4, 2), ball(11.6, 7, 4.8, 3.2), ball(12, 12.6, 8, 4.2), ball(12, 18.8, 10.6, 4.4)), color: MARRON(30909), tall: 11, bevel: 4.4, shine: 0.5, skin: 0.5, cast: 2 }], { seed: 30908 }),
  mancha: () => model(36, 34, [{ d: join(1.6, ball(18, 17, 11, 8.6), ball(5, 10, 2.8, 2.4), ball(31, 9, 2.6, 2.2), ball(7, 28, 3, 2.4), ball(29, 27, 3.4, 2.8), ball(19, 4, 2.2)), color: MARRON(30911), tall: 4, bevel: 2.2, shine: 0.6, skin: 0.4, cast: 2 }], { seed: 30910 }),
  humo: () => model(22, 18, [gordo(join(3, ball(8, 11, 6.4, 5.4), ball(14, 9, 6.4, 6), ball(11, 6, 5, 4.4)), BLANCO, 6, { bevel: 4, cast: 1 })], { seed: 30912 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
function campana(a, b) {
  return model(30, 30, [pieza(ball(11, 10, 2.6, 1.8), BLANCO, 20, { shine: 1 }), gordo(ball(15, 15, 5), a, 15, { bevel: 3, shine: 0.9 }), pieza(cut(ball(15, 15, 9), ball(15, 15, 7.4)), BLANCO, 13), gordo(ball(15, 15, 12.6), b, 8, { bevel: 4, cast: 3 })], { seed: 30902 });
}
// Los faroles de T, R, E y N: apagado y prendido.
[...'TREN'].forEach((l, n) => [0, 1].forEach((on) => (cosas[`luz${n}${on}`] = () => model(22, 22, [pieza(letters(l, 9.4, 11, 6.3), on ? '#8a3a10' : '#8a86a0', 12, { bevel: 0.6 }), { ...gordo(ball(11, 11, 8), on ? '#ffe04a' : '#4a4660', 8, { bevel: 2, shine: 0.8 }), lit: !!on }, gordo(ball(11, 11, 10), on ? '#ff8a2a' : '#2f2c40', 5, { bevel: 2, cast: 2 })], { seed: 30914 + n }))));

// ---------------------------------------------------------------- la mesa y el tren

const flor = (x, y, r, c) => [pieza(ball(x, y, r * 0.44), '#ffe14d', 6), pieza(join(0.4, ...Array.from({ length: 5 }, (_, k) => ball(...polar(x, y, r * 0.8, (k * TAU) / 5), r * 0.55))), c, 4.6, { bevel: 0.8 })];
const mesa = () => model(480, 270, [
  // Las barandas: por donde rebota la bolita, siempre del lado de afuera.
  ...PAREDES.slice(0, 1).map((p) => gordo(linea(3, ...p.map(([x, y]) => { const [dx, dy] = [x - 240, Math.min(0, y - 90)]; const d = Math.hypot(dx, dy) || 1; return [x + (dx / d) * 3, y + (dy / d) * 3]; })), PLATA, 18, { bevel: 2.4, shine: 1, skin: 0.05, cast: 5 })),
  gordo(R(MESA.lane, 84, MESA.lane + 3, 262, 1.4), PLATA, 17, { bevel: 1.4, shine: 1, cast: 4 }),
  // Las rampas, con sus canteros.
  ...[[[[MESA.left, 188], [178, 229], [178, 280], [MESA.left - 4, 280]], 0], [[[MESA.lane, 188], [286, 229], [286, 280], [MESA.lane + 1, 280]], 1]].flatMap(([p, k]) => [gordo(stick(...[p[0][0], p[0][1] + 1], ...[p[1][0], p[1][1] + 1], 2.6), ORO, 18, { bevel: 2, shine: 0.8, cast: 5 }), ...[0, 1, 2, 3].map((i) => flor(k ? 340 - i * 17 : 124 + i * 17, 224 + ((i * 7) % 5) + i * 7, 5, ['#ffffff', '#ff9ac0', '#ffe9a0', '#ff8a6a'][i]).map((q) => ({ ...q, tall: q.tall + 11 }))), gordo(poly(p, 2), tono('#4fae5a', '#3f8f4a', 30930 + k, 10), 12, { bevel: 4, skin: 1.2, cast: 5 })]),
  // El túnel: piedra, pasto arriba y la boca oscura.
  gordo(join(2, linea(4, [206, 36], [232, 27], [258, 36])), '#5ab84e', 21, { bevel: 3, skin: 1, cast: 4 }), pieza(join(1, ball(232, 46, 17, 13), R(215, 46, 249, 58, 0)), '#1f1828', 15, { bevel: 0.4 }), gordo(poly([[203, 57], [209, 33], [232, 26], [255, 33], [261, 57]], 1), (x, y) => mixColor(hex('#a89a8a'), hex('#c8baa8'), (Math.floor(x / 7 + (Math.floor(y / 6) % 2) * 0.5) + Math.floor(y / 6)) % 2 ? 0.2 : 0.9), 13, { bevel: 2, skin: 0.6, cast: 6 }),
  // Las vías pintadas, que bajan del túnel haciendo una curva.
  ...[-1, 1].map((d) => pieza(linea(1, [232 + d * 7, 62], [232 + d * 8, 120], [232 + d * 10, 176], [232 + d * 13, 226]), '#8a7a9a', 4, { bevel: 0.5 })), ...Array.from({ length: 13 }, (_, k) => pieza(R(232 - 12 - k * 0.5, 66 + k * 12.4, 232 + 12 + k * 0.5, 69.6 + k * 12.4, 0.8), '#c88a5a', 3, { bevel: 0.6 })),
  // Dos redondeles debajo de las campanas y el jardín.
  ...CAMPANAS.map(({ x, y }) => pieza(cut(ball(x, y, 21), ball(x, y, 18)), '#ffe9a0', 2.6, { bevel: 0.6 })), ...[[128, 62], [336, 62], [196, 134], [270, 134], [134, 172], [330, 172], [204, 196], [260, 196]].flatMap(([x, y], i) => flor(x, y, 4.4, ['#ffffff', '#ffb0d0', '#ffe9a0', '#c8b0ff'][i % 4])),
  // El tapete.
  pieza(R(MESA.lane + 2, 60, MESA.right + 1, 280, 1), '#3a4a7a', 1.6, { bevel: 0.6 }), ...[0, 1, 2, 3].map((k) => pieza(poly([[363, 190 - k * 26], [368, 182 - k * 26], [373, 190 - k * 26]], 0.4), ORO, 3, { bevel: 0.5 })),
  pieza(join(1, R(MESA.left - 2, 62, MESA.right + 2, 280, 0), R(158, 6, 322, 90, 0), ball(160, 64, 58), ball(320, 64, 58)), tono('#6ac4a8', '#4aa890', 30940, 26), 1, { bevel: 0.6, skin: 0.7 }),
  // El mueble, de madera, y la pared del bar.
  gordo(R(90, -10, 390, 290, 6), tono('#a85a3a', '#8a4428', 30941, 12), 8, { bevel: 4, skin: 0.6, cast: 8 }),
  ...[[22, 110, 0], [420, 116, 1]].flatMap(([x, y, k]) => [pieza(k ? poly([[x + 6, y + 29], [x + 18, y + 11], [x + 30, y + 29]], 0.4) : ball(x + 18, y + 18, 7), k ? '#4fae6a' : '#e8567a', 10), pieza(R(x + 4, y + 4, x + 32, y + 30, 0.4), k ? '#a8e0f8' : '#ffe9c0', 8), gordo(R(x, y, x + 36, y + 34, 1.6), ORO, 5, { bevel: 2, cast: 4 })]),
  gordo(R(-6, 196, 486, 203, 1), '#8a5230', 5, { bevel: 2, cast: 4 }), pieza(R(-6, 200, 486, 280, 0), (x, y) => mixColor(hex('#8a5a3a'), hex('#a8704a'), (((x / 13) % 1) + 1) % 1 < 0.1 ? 0 : 0.7), 3, { bevel: 0.4, skin: 0.6 }),
  { d: R(-4, -4, 484, 274, 0), color: (x, y) => mixColor(hex('#f0dcb0'), hex('#e8c890'), Math.floor(x / 11) % 2 ? 0.2 : 0.8), tall: 0.6, bevel: 0.2, skin: 0.8 },
], { seed: 30920 });

/** El tren que sale del túnel: la locomotora y dos vagones, llenos. */
const tren = () => model(210, 56, [
  ...[[14, '#3f8fe0'], [72, '#ffca3a']].flatMap(([x, c], i) => [...[12, 34].flatMap((k, q) => [...[-2, 2.4].map((d) => pieza(ball(x + k + d, 26, 0.9), NEGRO, 14)), pieza(ball(x + k, 22, 5.4, 3), ['#3a2420', '#e8a83a', '#8a4a2a', '#24202c'][i * 2 + q], 13), pieza(ball(x + k, 27, 5, 5.6), ['#f8c8a0', '#a86a46', '#e0a070', '#7a4a34'][(i * 2 + q * 3) % 4], 12), pieza(R(x + k - 8, 18, x + k + 8, 34, 1.6), '#dff4ff', 10)]), gordo(R(x - 3, 11, x + 49, 16, 2), '#8a3a24', 11, { bevel: 2 }), gordo(R(x, 13, x + 46, 44, 3), c, 7, { bevel: 3, cast: 3 }), pieza(R(x + 44, 38, x + 60, 41, 0.6), NEGRO, 4), ...[10, 36].flatMap((k) => [pieza(ball(x + k, 46, 2), ORO, 14), gordo(ball(x + k, 46, 6), NEGRO, 10, { bevel: 2 })])]),
  pieza(R(136, 16, 152, 28, 1.4), '#dff4ff', 12), gordo(R(129, 6, 160, 12, 2), '#24563b', 12, { bevel: 2 }), gordo(R(132, 9, 157, 44, 2), '#e8432f', 8, { bevel: 3, cast: 3 }), ...[168, 184].map((x) => pieza(R(x, 20, x + 3, 42, 0.6), ORO, 13)), gordo(poly([[174, 22], [172, 8], [186, 8], [184, 22]], 1), NEGRO, 9, { bevel: 2 }), pieza(ball(202, 30, 3.4), '#fff6c0', 14, { lit: true }), gordo(R(154, 20, 200, 42, 7), '#e8432f', 7, { bevel: 6, cast: 3 }), gordo(poly([[194, 40], [202, 40], [209, 53], [194, 53]], 1), ORO, 8, { bevel: 2 }), ...[142, 164, 185].flatMap((x) => [pieza(ball(x, 46, 2), ORO, 14), gordo(ball(x, 46, 6.6), NEGRO, 11, { bevel: 2 })]),
], { seed: 30950 });

await generar({ script: import.meta.url, carpeta: 'flipper', pieces: { mesa, tren }, atlases: { cosas, yo: Object.fromEntries(Object.entries(YO).map(([n, make]) => [n, () => sculpt(66, 80, make(), { ground: 76, cx: 30 })])) } });
