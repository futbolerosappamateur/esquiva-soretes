// Los dibujos del árbol de las pelotas, de plastilina → public/assets/pelotas (npm run pelotas).
//
//   npm run pelotas                 todo
//   npm run pelotas -- cosas        sólo ese atlas (cosas, yo) o esa pieza (parque, copa)
//   npm run pelotas -- --rapido     una pasada de prueba, con menos detalle
//
// Los nombres de las pelotas son los de src/pelotas/pelotasTuning.ts.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';
import { YO } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.5, cast: 3, ...more });
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO] = ['#2b2730', '#ffffff'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];

// ---------------------------------------------------------------- las pelotas (26 × 26, de radio 12)

const C = 13;
const redonda = (color) => gordo(ball(C, C, 12), color, 9, { bevel: 6, cast: 2, shine: 0.6 });
const gajo = (x, y, s, g) => poly(Array.from({ length: 5 }, (_, k) => polar(x, y, s, g + (k * TAU) / 5)), 0.3);
const dentro = (d) => cut(d, cut(ball(C, C, 40), ball(C, C, 11.4)));
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);
const PELOTAS = {
  futbol: () => [pieza(gajo(C, C, 4.4, -1.3), NEGRO, 15), ...Array.from({ length: 5 }, (_, k) => { const g = -1.3 + (k * TAU) / 5; return [pieza(dentro(gajo(...polar(C, C, 10.6, g), 3.6, g + Math.PI)), NEGRO, 14, { bevel: 0.4 }), pieza(stick(...polar(C, C, 4, g), ...polar(C, C, 8, g), 0.4), '#8a8894', 14)]; }), redonda('#fffdf6')],
  basquet: () => [pieza(dentro(join(0, stick(1, C, 25, C, 0.7), stick(C, 1, C, 25, 0.7), linea(0.7, [4, 3.4], [7.6, 8], [8.4, C], [7.6, 18], [4, 22.6]), linea(0.7, [22, 3.4], [18.4, 8], [17.6, C], [18.4, 18], [22, 22.6]))), NEGRO, 14, { bevel: 0.4 }), redonda('#f0802a')],
  tenis: () => [pieza(dentro(join(0, linea(1, [3, 5], [8.4, 9], [9, 16], [5, 23]), linea(1, [23, 21], [17.6, 17], [17, 10], [21, 3]))), BLANCO, 14, { bevel: 0.5 }), { ...redonda('#c4e82a'), skin: 1.2 }],
  playa: () => [pieza(ball(C, C, 2.8), BLANCO, 15, { shine: 0.8 }), { ...redonda('#ffffff'), color: (x, y) => hex(['#e8432f', '#ffffff', '#3f8fe0', '#ffffff', '#ffcf3a', '#ffffff'][Math.floor((((Math.atan2(y - C, x - C) + 0.3 * Math.hypot(x - C, y - C) * 0.1) / TAU + 2) % 1) * 6)]) }],
  goma: () => [...[[13, 13, 3], [6, 9, 2.2], [13, 4.6, 2], [20, 9, 2.2], [18.6, 18.6, 2.3], [7.4, 18.6, 2.3], [13, 22.4, 1.5]].map(([x, y, r]) => pieza(ball(x, y, r), BLANCO, 14, { bevel: 0.6 })), redonda('#e8322f')],
  estrella: () => [pieza(estrella5(C, C + 0.4, 7.6), '#ffe02a', 14, { bevel: 1.2 }), redonda('#7a4ac0')],
};
const cosas = {};
Object.entries(PELOTAS).forEach(([id, partes], i) => (cosas[id] = () => model(26, 26, partes(), { seed: 29800 + i })));

// ---------------------------------------------------------------- los del árbol

const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);
cosas.sorete = () => model(26, 26, [[-1, 1].flatMap((d) => [pieza(ball(C + d * 3.4, 14, 1.1, 1.4), NEGRO, 20), pieza(ball(C + d * 3.6, 13.6, 2.5, 2.8), BLANCO, 17)]), pieza(linea(0.7, [10.4, 18.6], [C, 19.8], [15.6, 18.6]), '#4a2a18', 18), { d: join(1.6, ball(C, 3.6, 2.2), ball(12.6, 7.6, 5.2, 3.4), ball(C, 13.6, 8.8, 4.6), ball(C, 20.4, 11.6, 4.8)), color: MARRON(29811), tall: 11, bevel: 4.6, shine: 0.5, skin: 0.5, cast: 2 }], { seed: 29810 });
const paloma = (k) => () => model(38, 30, [
  pieza(ball(30.4, 9.4, 1.3), NEGRO, 20), pieza(ball(30.2, 9.4, 2.6), '#ff9a3a', 18), pieza(poly([[33, 9.4], [38, 11.4], [33, 13]], 0.4), '#f0b04a', 16), gordo(k ? poly([[12, 16], [26, 15], [16, 29]], 2) : poly([[12, 15], [26, 14], [13, 1]], 2), '#8a94b0', 18, { bevel: 2 }),
  pieza(ball(26, 14.6, 4, 2.6), '#6ac0a0', 13), gordo(join(3, ball(18, 16, 11.4, 7), ball(28.6, 10.6, 5.6)), '#a8b0c8', 10, { bevel: 4 }), gordo(poly([[9, 14], [1, 11], [1, 20], [9, 19]], 1), '#7a84a0', 8, { bevel: 1.6 }),
], { seed: 29820 });
Object.assign(cosas, {
  paloma0: paloma(0), paloma1: paloma(1),
  hoja: () => model(14, 12, [pieza(stick(2, 10, 12, 2.4, 0.5), '#3f8a3a', 8), gordo(join(2, ball(7, 6, 5.4, 3.2), poly([[9, 3], [13.4, 1], [11, 6]], 0.6)), '#6ac04a', 5, { bevel: 1.8, cast: 1 })], { seed: 29822 }),
  mancha: () => model(36, 34, [{ d: join(1.6, ball(18, 17, 11, 8.6), ball(5, 10, 2.8, 2.4), ball(31, 9, 2.6, 2.2), ball(7, 28, 3, 2.4), ball(29, 27, 3.4, 2.8), ball(19, 4, 2.2)), color: MARRON(29825), tall: 4, bevel: 2.2, shine: 0.6, skin: 0.4, cast: 2 }], { seed: 29824 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
  canasto: () => model(40, 26, [...Array.from({ length: 6 }, (_, k) => pieza(stick(6 + k * 5.6, 10, 8 + k * 4.8, 23, 0.8), '#8a5a2a', 14)), ...[13, 18].map((y) => pieza(stick(5, y, 35, y, 0.8), '#a8743a', 14)), gordo(R(2, 6, 38, 11, 2.4), '#d89a54', 15, { bevel: 2 }), gordo(poly([[4, 8], [36, 8], [32, 25], [8, 25]], 2), '#c88a48', 9, { bevel: 3 })], { seed: 29826 }),
});

// ---------------------------------------------------------------- el parque y la copa

const mata = (x, y, rx, ry, s, a = '#6ab84e', b = '#4a9a44') => [...Array.from({ length: Math.round(rx * 0.5) }, (_, k) => pieza(ball(x + rx * 0.86 * (2 * hash(k, 1, s) - 1), y + ry * 0.7 * (2 * hash(k, 2, s) - 1), 4.4, 2.8), k % 2 ? '#7acc5a' : '#5aae4a', 9, { bevel: 1.6, cast: 1 })), gordo(join(4, ball(x, y, rx, ry), ball(x - rx * 0.6, y + ry * 0.3, rx * 0.6, ry * 0.7), ball(x + rx * 0.6, y + ry * 0.3, rx * 0.6, ry * 0.7)), tono(a, b, s, 9), 6, { bevel: 8, skin: 1.2 })];
const parque = () => model(480, 270, [
  // El pasto, con sus florcitas, y el camino.
  ...Array.from({ length: 26 }, (_, k) => { const [x, y] = [480 * hash(k, 1, 29840), 226 + 40 * hash(k, 2, 29840)]; return pieza(ball(x, y, 2, 1.6), ['#ffffff', '#ffe14d', '#ff9ac0'][k % 3], 12); }), ...Array.from({ length: 60 }, (_, k) => { const [x, y] = [480 * hash(k, 1, 29841), 220 + 48 * hash(k, 2, 29841)]; return pieza(poly([[x - 2, y], [x + 2, y], [x + 1, y - 5]], 0.3), k % 2 ? '#5aae44' : '#8ad45a', 11); }),
  { d: join(6, R(-6, 220, 486, 276, 0), ...Array.from({ length: 8 }, (_, k) => ball(k * 68, 222, 44, 8))), color: tono('#7ac84e', '#5cae44', 29842, 20), tall: 8, bevel: 4, skin: 1.2, cast: 4 },
  // El tronco del gigante, a la izquierda, y las hamacas a la derecha.
  { d: join(8, R(18, -10, 58, 236, 14), ball(12, 236, 24, 12), ball(66, 236, 22, 12), stick(50, 60, 100, 6, 11), stick(26, 80, -10, 40, 9)), color: (x, y) => mixColor(hex('#8a5430'), hex('#c08850'), 0.5 + 0.5 * Math.sin(x * 0.5 + 2.2 * Math.sin(y * 0.05))), tall: 10, bevel: 12, skin: 0.8, cast: 8 },
  pieza(ball(38, 120, 7, 10), '#4a2a1c', 24, { bevel: 2 }), ...[-1, 1].flatMap((d) => [pieza(ball(38 + d * 2.6, 119, 0.9), NEGRO, 28), pieza(ball(38 + d * 2.6, 119, 2.2), '#ffe14d', 26)]),
  gordo(linea(2.4, [414, 226], [424, 158], [472, 158], [482, 226]), '#e8432f', 7, { bevel: 2 }), pieza(join(0, stick(438, 159, 438, 204, 0.6), stick(456, 159, 456, 204, 0.6)), '#5a5a68', 6), gordo(R(434, 203, 460, 207, 1), '#ffcf3a', 8),
  // Los árboles del fondo, las casitas y el cielo.
  mata(120, 206, 34, 22, 29851), mata(196, 210, 30, 18, 29852, '#7ac45a', '#58a84a'), mata(286, 208, 38, 20, 29853), mata(368, 206, 36, 24, 29854, '#7ac45a', '#58a84a'), mata(448, 210, 40, 20, 29855),
  ...[[92, 168, 40], [152, 156, 34], [226, 172, 44], [306, 160, 36], [350, 170, 40]].flatMap(([x, y, w], k) => [gordo(poly([[x - 4, y], [x + w / 2, y - 18], [x + w + 4, y]], 1), ['#e8704a', '#c85a5a', '#e88a4a'][k % 3], 4.6, { bevel: 2 }), pieza(R(x + 6, y + 10, x + 14, y + 20, 0.6), '#dff4ff', 4), pieza(R(x + w - 14, y + 10, x + w - 6, y + 20, 0.6), '#ffe9a0', 4), gordo(R(x, y, x + w, 216, 1), ['#f8e0c0', '#dfe8f8', '#f8d0c8'][k % 3], 2.6, { bevel: 2 })]),
  ...[[180, 40, 1], [330, 70, 0.8], [440, 34, 1]].map(([x, y, s]) => gordo(join(4, ball(x, y, 26 * s, 11 * s), ball(x - 20 * s, y + 4 * s, 16 * s, 8 * s), ball(x + 22 * s, y + 4 * s, 18 * s, 8 * s), ball(x + 4 * s, y - 7 * s, 15 * s, 10 * s)), BLANCO, 2.6, { bevel: 7, cast: 2 })),
  { d: R(-4, -4, 484, 274, 0), color: (x, y) => mixColor(hex('#8accf0'), hex('#dcf4fa'), clamp(y / 200)), tall: 0.6, bevel: 0.2, skin: 1 },
], { seed: 29850 });

/** La copa que baja: hojas y la rama gruesa. El borde de abajo de la rama es y = 146. */
const copa = () => model(388, 160, [
  ...Array.from({ length: 40 }, (_, k) => { const [x, y] = [10 + 368 * hash(k, 1, 29860), 6 + 124 * hash(k, 2, 29860)]; return pieza(ball(x, y, 6.4, 4), ['#8ad85a', '#6ac04a', '#7acc5a'][k % 3], 16, { bevel: 2, cast: 2 }); }),
  { d: join(6, stick(4, 138, 384, 138, 7), stick(120, 138, 150, 112, 5), stick(270, 138, 240, 112, 5)), color: (x, y) => mixColor(hex('#8a5430'), hex('#b87c48'), 0.5 + 0.5 * Math.sin(y * 0.9 + 1.6 * Math.sin(x * 0.06))), tall: 13, bevel: 6, skin: 0.7, cast: 6 },
  ...[0, 1, 2].flatMap((r) => Array.from({ length: 9 }, (_, k) => gordo(join(3, ball(8 + k * 46 + (r % 2) * 22, 118 - r * 40, 30, 22), ball(26 + k * 46 + (r % 2) * 22, 126 - r * 40, 20, 14)), tono(['#5cb04a', '#4a9e44', '#3f8e40'][r], ['#3f8e3c', '#358038', '#2c7034'][r], 29870 + r * 9 + k, 8), 9 - r * 2, { bevel: 9, skin: 1.4, cast: 5 }))),
  { d: R(8, -10, 380, 128, 8), color: hex('#2c6c34'), tall: 2, bevel: 2, skin: 1 },
], { seed: 29861 });

await generar({ script: import.meta.url, carpeta: 'pelotas', pieces: { parque, copa }, atlases: { cosas, yo: Object.fromEntries(Object.entries(YO).map(([n, make]) => [n, () => sculpt(66, 80, make(), { ground: 76, cx: 28 })])) } });
