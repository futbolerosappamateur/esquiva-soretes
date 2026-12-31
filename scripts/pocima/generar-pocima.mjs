// Los dibujos de la pócima de la bruja, de plastilina → public/assets/pocima (npm run pocima).
//
//   npm run pocima                 todo
//   npm run pocima -- cosas        sólo ese atlas (cosas, jefa) o esa pieza (cocina)
//   npm run pocima -- --rapido     una pasada de prueba, con menos detalle
//
// El frasco mide 26 × 64 u por dentro (cuatro capas de 16), como en src/scenes/PocimaScene.ts; los estantes, en 130 y 236.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { JEFA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const mod = (a, b) => ((a % b) + b) % b;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- la cocina

const cocina = () => {
  // Piedras disparejas, violetas, que no le compiten a los frascos.
  const piedra = (x, y) => { const f = Math.floor(y / 15); const px = x + mod(f * 11, 26); const n = Math.floor(px / 26); return mod(y, 15) < 1 || mod(px, 26) < 1.1 ? hex('#3a2f5a') : mixColor(hex('#5f4f8a'), hex('#4e4178'), clamp(0.45 + 0.35 * Math.sin(f * 2.7 + n * 4.1) + 0.5 * fbm(x, y, 7, 2, 42010))); };
  const madera = (x, y) => mixColor(hex('#b87a44'), hex('#8a5228'), clamp(0.4 + 0.9 * fbm(x * 0.25, y * 2.2, 5, 2, 42012)));
  const estante = (y) => [pieza(box(240, y + 1.2, 152, 1, 0.6), '#e0a468', 16), gordo(box(240, y + 4, 156, 4.4, 1.6), madera, 13, { bevel: 2, cast: 7 }), ...[106, 240, 374].map((x) => gordo(poly([[x - 4, y + 8], [x + 4, y + 8], [x + 2.6, y + 18], [x - 2.6, y + 18]], 1), '#7a4824', 10, { bevel: 2, cast: 4 }))];
  const tela = (x, y, s, sx) => { const a = [0, 0.4, 0.8, 1.2, 1.57]; const P = (r, k) => [x + sx * r * Math.cos(a[k]), y + r * Math.sin(a[k])]; return [...a.map((_, k) => pieza(stick(x, y, ...P(40 * s, k), 0.5), '#b8b0d8', 5)), ...[14, 25, 36].map((r) => pieza(linea(0.45, ...a.map((_, k) => P(r * s, k))), '#b8b0d8', 5))]; };
  const vela = (x, y) => [{ ...pieza(join(0.6, ball(x, y - 15, 2, 3), poly([[x - 1.6, y - 16], [x + 1.6, y - 16], [x, y - 21]], 0.3)), '#ffb02a', 14), lit: hex('#ffe88a') }, gordo(join(1, box(x, y - 6, 3.2, 6.4, 1), ball(x - 2.4, y - 7, 1.6, 3.6)), '#fff4dc', 12, { bevel: 2 }), gordo(box(x, y + 1.4, 7, 1.8, 1), ORO, 11, { bevel: 1, shine: 0.8 })];
  return model(480, 270, [
    // El caldero, abajo a la derecha, que ya está por hervir.
    ...[[430, 226, 5], [441, 221, 6.4], [453, 224, 5.6], [463, 227, 4]].map(([x, y, r], i) => [pieza(ball(x - r * 0.3, y - r * 0.36, r * 0.24), BLANCO, 27), gordo(ball(x, y, r), i % 2 ? '#b4f07a' : '#8ae05a', 21 + (i % 2), { bevel: r * 0.7, shine: 1 })]),
    gordo(box(446, 231, 26, 3, 2), '#5a5e78', 25, { bevel: 2, shine: 0.7 }), gordo(join(4, ball(446, 247, 27, 16), box(446, 237, 23, 6, 2)), '#33364a', 20, { bevel: 8, shine: 0.7, cast: 6 }), ...[424, 438, 452, 468].map((x, i) => [pieza(poly([[x - 3, 270], [x + 3, 270], [x + 1, 261]], 0.8), '#ffe14d', 26), gordo(poly([[x - 6, 271], [x + 6, 271], [x + (i % 2 ? 3 : -3), 253]], 1.4), '#ff7a2a', 24, { bevel: 2 })]),
    // La ventana con la luna, los hierbajos colgados y las velas.
    pieza(box(42, 82, 1.4, 27, 0.6), '#a86a38', 15), pieza(box(42, 84, 24, 1.4, 0.6), '#a86a38', 15), { ...pieza(cut(ball(52, 72, 9), ball(56, 70, 7.6)), '#fff0a8', 9), lit: hex('#fff6c8') }, ...[[28, 72], [32, 98], [56, 98]].map(([x, y]) => pieza(estrella5(x, y, 2.4), '#fff4b0', 9)),
    pieza(join(0, ball(42, 78, 23, 23), box(42, 95, 23, 14, 1)), tono('#2f3f86', '#24306a', 42020, 16), 6), gordo(cut(join(0, ball(42, 78, 28, 28), box(42, 98, 28, 16, 2)), join(0, ball(42, 78, 23, 23), box(42, 95, 23, 14, 1))), madera, 13, { bevel: 2.4, cast: 5 }),
    ...[[104, '#7ac85a'], [376, '#c88ae0']].map(([x, c], i) => [...[-5, 0, 5].map((d, k) => gordo(ball(x + d, 39 + (k % 2) * 4, 3.4, 7), c, 9 + k, { bevel: 2 })), pieza(stick(x, 22, x, 32, 0.8), '#c8a070', 8)]),
    vela(66, 172), vela(458, 78), gordo(box(66, 176.4, 12, 2, 1), '#7a4824', 9, { cast: 4 }), gordo(box(458, 82.4, 12, 2, 1), '#7a4824', 9, { cast: 4 }),
    estante(130), estante(236), tela(0, 0, 1.3, 1), tela(480, 0, 1.3, -1),
    pieza(box(240, 266, 246, 8, 0), tono('#7a4a68', '#6a3c5a', 42022, 12), 8, { cast: 4 }), pieza(box(240, 135, 246, 141, 0), piedra, 2, { bevel: 0.5, skin: 0.8 }),
  ], { seed: 42000 });
};

// ---------------------------------------------------------------- los frascos

/** Las siete pócimas: el color, y un dibujo para distinguirlas aunque no se vean los colores. */
const POCIMAS = [
  ['#8a5a30', '#6e4422'], ['#ff6fa8', '#ee5592'], ['#ffd23f', '#f2bc22'], ['#3fb8ee', '#2a9edc'], ['#6fd44e', '#56bc3a'], ['#a86af0', '#9052dc'], ['#ff8a2a', '#ee7214'],
];
const [CW, CH] = [27, 17];
const senal = (x, y) => [
  // La apestosa, con su soretito.
  [...[-1, 1].flatMap((d) => [pieza(ball(x + d * 1.9, y + 0.8, 0.8, 1), NEGRO, 14), pieza(ball(x + d * 1.9, y + 0.7, 1.6, 1.8), BLANCO, 12)]), gordo(join(1, ball(x + 0.2, y - 5, 1.2), ball(x, y - 2.6, 3.2, 2), ball(x, y + 0.8, 5.4, 2.6), ball(x, y + 4, 7.2, 2.4)), '#5a3418', 8, { bevel: 2, shine: 0.7 })],
  // El corazón, la estrella, la gota, la hoja, la luna y la llama.
  [gordo(join(0.6, ball(x - 2.4, y - 1.6, 3), ball(x + 2.4, y - 1.6, 3), poly([[x - 5, y - 0.4], [x + 5, y - 0.4], [x, y + 5.4]], 0.4)), '#fff0f6', 7, { bevel: 1.6 })],
  [gordo(estrella5(x, y + 0.4, 6), '#fffbe0', 7, { bevel: 1.6 })],
  [gordo(join(0.6, ball(x, y + 1.8, 3.8), poly([[x - 3, y], [x + 3, y], [x, y - 6]], 0.5)), '#ecfaff', 7, { bevel: 1.6 })],
  [pieza(stick(x - 5, y + 4.6, x + 3, y - 2.6, 0.6), '#3f9a2c', 11), gordo(join(0.6, ball(x, y, 4.2), poly([[x + 6, y - 5.6], [x - 1, y - 4], [x + 4, y + 2]], 0.6), poly([[x - 5, y + 4], [x - 4, y - 1], [x + 1, y + 4]], 0.6)), '#f2ffe4', 7, { bevel: 1.6 })],
  [gordo(cut(ball(x - 0.6, y, 5.6), ball(x + 2.4, y - 1.2, 4.8)), '#f8f0ff', 7, { bevel: 1.4 })],
  [gordo(join(0.6, ball(x, y + 2.2, 4, 3.6), poly([[x - 4, y + 2], [x + 1, y + 1], [x - 2, y - 5]], 0.4), poly([[x - 1, y + 2], [x + 4, y + 2], [x + 2.4, y - 6]], 0.4)), '#fff4d8', 7, { bevel: 1.6 })],
];
const capa = (i) => () => model(CW, CH, [
  senal(CW / 2, CH / 2 + 0.4)[i], pieza(box(CW / 2, 1.1, CW / 2 + 1, 1.2, 0), mixColor(hex(POCIMAS[i][0]), hex(BLANCO), 0.35), 4, { shine: 0.8, cast: 0 }),
  pieza(box(CW / 2, CH / 2, CW / 2 + 2, CH / 2 + 2, 0), tono(...POCIMAS[i], 42100 + i, 7), 3, { bevel: 0.2, skin: 0.6, shine: 0.6, cast: 0 }),
], { seed: 42100 + i });
/** El vidrio: el borde solo, con sus reflejos. Por el medio se ve lo que hay adentro. */
const vidrio = () => model(44, 88, [
  { ...pieza(stick(12.6, 24, 12.6, 58, 1.3), BLANCO, 20), a: 0.75 }, { ...pieza(ball(12.6, 66, 1.3, 1.8), BLANCO, 20), a: 0.75 },
  gordo(box(22, 9.4, 15.6, 2.8, 2.4), '#e4f6fc', 18, { bevel: 2, shine: 1, cast: 2 }),
  gordo(cut(join(0, box(22, 46, 16.6, 37, 9), box(22, 20, 16.6, 10, 1)), join(0, box(22, 47, 13, 33.4, 5.5), box(22, 20, 13, 14, 0))), '#c4e6f2', 14, { bevel: 1.8, shine: 1, cast: 2 }),
], { seed: 42200 });
const hueco = () => model(34, 74, [pieza(box(17, 37, 16, 36, 8), '#d8f0fa', 1, { cast: 0, bevel: 0.2 })], { seed: 42202 });
const gatito = (a) => () => model(44, 38, [
  ...[-1, 1].flatMap((d) => [pieza(ball(31 + d * 2.9, 12, 0.7, 1.8), NEGRO, 26), pieza(ball(31 + d * 2.9, 12, 2.1, 2.3), '#c8f06a', 24)]), pieza(ball(31, 15.4, 1.1, 0.8), '#ff9ab4', 25), ...[-1, 1].map((d) => gordo(poly([[31 + d * 7, 9], [31 + d * 1.6, 6], [31 + d * 6.4, 0.8]], 0.6), '#3a3548', 18, { bevel: 1.6 })), gordo(ball(31, 12, 8, 7), '#3a3548', 19, { bevel: 4 }),
  pieza(box(24, 21, 1.2, 1.2, 0.4), ORO, 24), gordo(stick(26, 19, 34, 20.4, 1.2), '#ff8a2a', 22, { bevel: 1 }),
  ...(a ? [[13, 9], [18, 20], [26, 23], [30, 35]] : [[15, 15], [19, 16], [27, 28], [30, 28]]).map((x, i) => gordo(stick(x[0], 26, x[1], 35, 2.2), i % 2 ? '#3a3548' : '#2f2a3c', 12 + (i % 2), { bevel: 1.6 })), gordo(ball(21, 24, 11, 6.4), '#3a3548', 15, { bevel: 4 }), gordo(linea(1.9, [11, 22], [5, 18], a ? [3, 10] : [6, 8]), '#3a3548', 11, { bevel: 1.6 }),
], { seed: 42300 });

const cosas = {
  ...Object.fromEntries(POCIMAS.map((_, i) => [`capa${i}`, capa(i)])), vidrio, hueco, gato0: gatito(0), gato1: gatito(1),
  corcho: () => model(28, 18, [...[[8, 5], [19, 7]].map(([x, y]) => pieza(ball(x, y, 0.8, 0.6), '#8a5a2c', 13)), gordo(box(14, 5.6, 9.6, 4, 2.6), tono('#cf955a', '#b47a3e', 42310, 4), 10, { bevel: 2.4 }), gordo(poly([[6.4, 7], [21.6, 7], [20.6, 16.4], [7.4, 16.4]], 1), '#a86e36', 7, { bevel: 1.8, cast: 1 })], { seed: 42310 }),
  deshacer: () => model(28, 26, [gordo(poly([[2.4, 9.6], [12, 3], [12, 16]], 0.8), '#ffe14d', 11, { bevel: 1.6, shine: 0.7 }), gordo(linea(2.2, [10, 9.6], [18, 9.6], [23, 12], [24, 17], [20, 21.4], [11, 21.6]), '#ffe14d', 10, { bevel: 1.8, shine: 0.7 })], { seed: 42312 }),
  burbuja: () => model(10, 10, [pieza(ball(3.6, 3.4, 1.1), BLANCO, 9), gordo(ball(5, 5, 4), '#e8fbff', 5, { bevel: 2.4, shine: 1, cast: 0 })], { seed: 42314 }),
  gota: () => model(8, 8, [gordo(ball(4, 4, 3), '#ffffff', 5, { bevel: 2, shine: 0.6, cast: 0 })], { seed: 42316 }),
  flecha: () => model(18, 14, [gordo(poly([[2, 2], [16, 2], [9, 12]], 1), '#ffe14d', 8, { bevel: 2, shine: 0.8, cast: 2 })], { seed: 42318 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'pocima', pieces: { cocina }, atlases: { cosas, jefa: suelto(82, 104, 36)(JEFA) } });
