// Los dibujos de «El cantero mágico», de plastilina → public/assets/cantero (npm run cantero).
//
//   npm run cantero               todo
//   npm run cantero -- cosas      sólo ese atlas (cosas, ella) o esa pieza (jardin)
//   npm run cantero -- --rapido   una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { ELLA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO, VERDE, HOJA] = ['#2b2730', '#ffffff', '#ffcf3a', '#3f9a3a', '#5ab84a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- las plantas (54 × 54)

const cara = (x, y, s, tall = 30, col = NEGRO) => [[-1, 1].map((d) => pieza(ball(x + d * 3.4 * s, y, 1.1 * s, 1.5 * s), col, tall)), pieza(linea(0.55 * s, [x - 2 * s, y + 3 * s], [x, y + 4.1 * s], [x + 2 * s, y + 3 * s]), col, tall)];
/** El pan de tierra de cada planta: el color dice qué tan crecida está. */
const pan = (col) => gordo(box(27, 27, 24, 24, 8), col, 8, { bevel: 4, shine: 0.4, cast: 3 });
const hoja = (x, y, a, r, col = HOJA, tall = 14) => gordo(ball(...polar(x, y, r * 0.8, a), r * (0.5 + 0.5 * Math.abs(Math.cos(a))), r * (0.5 + 0.5 * Math.abs(Math.sin(a)))), col, tall, { bevel: 2, cast: 2 });
/** Pétalos alrededor de un centro. */
const petalos = (x, y, n, r0, r1, w, col, tall, giro = 0) => Array.from({ length: n }, (_, k) => { const a = giro + (k * TAU) / n; return gordo(stick(...polar(x, y, r0, a), ...polar(x, y, r1, a), w), typeof col === 'string' ? col : col[k % col.length], tall, { bevel: w * 0.7, cast: 2 }); });
const PLANTAS = [
  // La semilla, que duerme.
  () => [[-1, 1].map((d) => pieza(linea(0.7, [27 + d * 4 - 1.6, 27], [27 + d * 4, 28], [27 + d * 4 + 1.6, 27]), '#3a1f10', 30)), pieza(ball(24, 20, 2, 3), '#e8b888', 30, { shine: 1 }), gordo(join(4, ball(27, 30, 11, 10), ball(27, 20, 5, 7)), '#a86a34', 20, { bevel: 6, shine: 0.7, cast: 4 }), pan('#e8d0a8')],
  // El brote.
  () => [cara(27, 37, 0.9, 30), gordo(ball(27, 38, 8, 7), '#a86a34', 22, { bevel: 4, shine: 0.6 }), [-1, 1].map((d) => gordo(poly([[27, 23], [27 + d * 6, 12], [27 + d * 15, 12], [27 + d * 12, 21]], 2.6), d > 0 ? '#6ad05a' : HOJA, 20, { bevel: 3, shine: 0.4 })), gordo(stick(27, 22, 27, 33, 2), VERDE, 17, { bevel: 1.4 }), pan('#cdeab0')],
  // El pimpollo.
  () => [cara(27, 20, 0.95, 31), gordo(join(3, ball(27, 21, 9, 10), poly([[21, 14], [33, 14], [27, 5]], 2)), '#ff8ab4', 24, { bevel: 5, shine: 0.5, cast: 4 }), [-1, 1].map((d) => gordo(poly([[27, 32], [27 + d * 10, 20], [27 + d * 8, 32]], 1.6), HOJA, 27, { bevel: 2 })), gordo(stick(27, 30, 27, 46, 2), VERDE, 17, { bevel: 1.4 }), hoja(28, 42, -0.3, 6), hoja(26, 44, Math.PI + 0.3, 6), pan('#a8e0d8')],
  // La margarita.
  () => [cara(27, 25, 1, 34), gordo(ball(27, 26, 7.6), ORO, 28, { bevel: 3.4, cast: 2 }), petalos(27, 26, 10, 9, 14.6, 4, BLANCO, 21), hoja(27, 44, 0.1, 7, HOJA, 12), hoja(27, 44, Math.PI - 0.1, 7, HOJA, 12), pan('#6ab8f0')],
  // El tulipán.
  () => [cara(27, 24, 1.1, 34), gordo(poly([[15, 10], [21, 16], [27, 8], [33, 16], [39, 10], [38, 26], [33, 33], [21, 33], [16, 26]], 3), '#f0402f', 25, { bevel: 6, shine: 0.6, cast: 4 }), gordo(stick(27, 32, 27, 47, 2.2), VERDE, 16, { bevel: 1.4 }), [-1, 1].map((d) => gordo(poly([[27 + d * 1, 48], [27 + d * 6, 40], [27 + d * 15, 30], [27 + d * 12, 44]], 1.6), HOJA, 15, { bevel: 2 })), pan('#ffe06a')],
  // La rosa.
  () => [cara(27, 26, 1, 40), gordo(ball(27, 26.6, 7.4), '#ff9ac4', 33, { bevel: 3, cast: 2 }), petalos(27, 26, 5, 7, 8.6, 6, ['#ff6aa4'], 28, 0.3), petalos(27, 26, 6, 11, 12.6, 6.4, ['#e83a84'], 22, 0), hoja(38, 42, 0.6, 8, HOJA, 13), hoja(16, 42, Math.PI - 0.6, 8, HOJA, 13), pan('#b88af8')],
  // El girasol, que ya no entra en el cantero.
  () => [cara(27, 26, 1.25, 42, '#fff0c0'), gordo(ball(27, 27, 10), '#7a4420', 34, { bevel: 4, cast: 3 }), petalos(27, 27, 12, 11, 18.4, 3.6, ['#ffd23f'], 28), petalos(27, 27, 12, 13, 21, 3.4, ['#ff9a1e'], 22, TAU / 24), pan('#ff7a5a')],
];

// ---------------------------------------------------------------- lo demás

const sorete = (k) => () => model(54, 54, [
  k ? [-1, 1].map((d) => pieza(linea(0.8, [27 + d * 5 - 2.4, 24], [27 + d * 5, 25], [27 + d * 5 + 2.4, 24]), NEGRO, 32)) : [-1, 1].map((d) => [pieza(ball(27 + d * 4.6, 24.4, 1.7, 2.2), NEGRO, 32), pieza(ball(27 + d * 4.8, 24, 3.5, 4), BLANCO, 30)]), pieza(linea(1, [23, 31.4], [27, 33.4], [31, 31.4]), '#3a1a10', 32),
  gordo(join(1, ball(27.6, 11.6, 3, 3.4), stick(27.6, 11, 30.6, 8.6, 1.3)), '#8a5630', 26, { bevel: 2, shine: 0.6 }), gordo(ball(27, 18, 8.4, 5), '#84502c', 24, { bevel: 3.4, shine: 0.6 }), gordo(ball(27, 26.6, 12.4, 6.6), '#7e4a28', 22, { bevel: 4, shine: 0.6 }), gordo(ball(27, 37, 17, 8), '#724020', 20, { bevel: 4.6, shine: 0.6, cast: 5 }),
], { seed: 63050 });
const cosas = {
  ...Object.fromEntries(PLANTAS.map((f, k) => [`planta${k}`, () => model(54, 54, f(), { seed: 63000 + k })])),
  sorete0: sorete(0), sorete1: sorete(1),
  pozo: () => model(54, 54, [pieza(box(27, 28, 21.6, 21.2, 8), tono('#54301c', '#64402a', 63060, 8), 3, { bevel: 1, skin: 0.9 }), gordo(box(27, 27, 25.6, 25.6, 6), tono('#8a5a38', '#9c6a44', 63061, 7), 2.4, { bevel: 2, skin: 0.9, cast: 0 })], { seed: 63060 }),
  marca: () => model(58, 58, [gordo(cut(box(29, 29, 27, 27, 9), box(29, 29, 23.4, 23.4, 7)), '#fff06a', 10, { bevel: 1.6, shine: 0.7, cast: 2 })], { seed: 63062 }),
  regadera: () => model(24, 14, [gordo(ball(20.6, 3.6, 1.6, 2), ORO, 11, { bevel: 1 }), gordo(linea(1.2, [13, 10], [20, 4.4]), '#8ad8ff', 8, { bevel: 0.8 }), gordo(box(9, 8.4, 5, 4, 1.4), '#8ad8ff', 9, { bevel: 1.8, shine: 0.8 }), gordo(cut(ball(5, 7, 4.2, 4.6), ball(5, 7, 2.8, 3.2)), '#5ab0f0', 7, { bevel: 0.7 })], { seed: 63063 }),
  gota: () => model(12, 14, [pieza(ball(4.4, 9, 1, 1.6), BLANCO, 12), gordo(join(1.4, ball(6, 8.8, 4, 4), poly([[3.4, 7], [8.6, 7], [6, 1.4]], 0.5)), '#5ac0ff', 8, { bevel: 2, shine: 1 })], { seed: 63064 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

// ---------------------------------------------------------------- el jardín

const madera = (a, b, s, v = false) => (x, y) => mixColor(hex(a), hex(b), clamp(0.5 + fbm(v ? x * 1.4 : x * 0.12, v ? y * 0.12 : y * 1.4, 5, 3, s)));
const florcita = (x, y, r, col, alto = 12) => [pieza(ball(x, y, r * 0.45), ORO, 15, { bevel: 0.8 }), petalos(x, y, 6, r * 0.5, r * 0.85, r * 0.42, col, 12), gordo(stick(x, y, x, y + alto, 0.9), VERDE, 9, { bevel: 0.7, cast: 2 })];
const mariposa = (x, y, s, a, b) => [pieza(stick(x, y - 3 * s, x, y + 3 * s, 0.8 * s), NEGRO, 9), [-1, 1].map((d) => [pieza(ball(x + d * 3.4 * s, y - 2 * s, 1.2 * s), b, 8), gordo(ball(x + d * 3.4 * s, y - 2 * s, 3.2 * s, 2.8 * s), a, 7, { bevel: 1, cast: 3 }), gordo(ball(x + d * 2.8 * s, y + 2 * s, 2.3 * s), b, 6, { bevel: 1, cast: 3 })])];
const tabla = (x) => gordo(poly([[x - 9, 230], [x - 9, 164], [x, 155], [x + 9, 164], [x + 9, 230]], 1.4), madera('#fff6ea', '#ffffff', 63070, true), 5, { bevel: 2, cast: 4 });
const jardin = () => model(480, 270, [
  // El cantero de madera, con la tierra adentro.
  [[196, 24], [448, 24], [196, 270], [448, 270]].map(([x, y]) => gordo(ball(x, y + (y > 100 ? -6 : 7), 8), '#c8874a', 15, { bevel: 4, shine: 0.3, cast: 4 })),
  gordo(cut(box(322, 149, 130, 121, 7), box(322, 149, 115, 112, 4)), madera('#b0703a', '#c88a4c', 63071), 12, { bevel: 4, cast: 7 }), pieza(box(322, 149, 118, 114, 3), tono('#7a4c2e', '#8e5e3a', 63072, 8), 6, { bevel: 0.6, skin: 0.9 }),
  // Adelante: flores y pasto.
  florcita(14, 244, 6, '#ff6a8a', 20), florcita(30, 252, 5, '#ffffff', 16), florcita(146, 250, 6, '#a870f0', 18), florcita(162, 240, 5.4, '#ff8a3a', 24), florcita(178, 252, 5, '#ffffff', 14), florcita(466, 246, 6, '#ff6a8a', 18),
  gordo(join(3, ...Array.from({ length: 13 }, (_, k) => ball(k * 42 - 10, 268, 30, 13 + (k % 3) * 2))), tono('#5ab04a', '#74c85c', 63073, 8), 8, { bevel: 4, skin: 0.8, cast: 3 }),
  // El cerco blanco, las mariposas y las lomas.
  mariposa(150, 84, 1.5, '#ff8a3a', '#ffcf3a'), mariposa(24, 104, 1.2, '#a870f0', '#ff8ab4'),
  ...[14, 38, 62, 86, 110, 134, 158, 182, 466].map(tabla), ...[180, 212].map((y) => gordo(box(240, y, 250, 4, 1), '#f4ece0', 4, { bevel: 1.4, cast: 3 })),
  gordo(join(6, ball(60, 232, 120, 66), ball(250, 240, 150, 60), ball(440, 232, 110, 74)), tono('#7ac86a', '#94d880', 63074, 14), 3, { bevel: 8, skin: 0.6, cast: 4 }),
  ...[[40, 86, 1], [128, 112, 0.7], [456, 60, 0.9]].map(([x, y, s]) => gordo(join(3, ball(x, y, 16 * s, 7 * s), ball(x - 10 * s, y + 2 * s, 10 * s, 5 * s), ball(x + 11 * s, y + 2 * s, 11 * s, 5 * s)), BLANCO, 3, { bevel: 4, cast: 3 })),
  pieza(box(240, 135, 250, 140, 0), (x, y) => mixColor(hex('#7accf8'), hex('#d8f2ff'), clamp(y / 190 + 0.1 * fbm(x, y, 30, 3, 63075))), 1, { bevel: 0.2, skin: 0.5 }),
], { seed: 63076 });

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'cantero', pieces: { jardin }, atlases: { cosas, ella: suelto(184, 224, 78)(ELLA) } });
