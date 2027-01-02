// Los dibujos de «La supervecina», de plastilina → public/assets/supervecina (npm run supervecina).
//
//   npm run supervecina               todo
//   npm run supervecina -- cosas      sólo ese atlas (cosas, malos, ella) o esa pieza (cielo, lejos, techos)
//   npm run supervecina -- --rapido   una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { VUELA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO, PLATA] = ['#2b2730', '#ffffff', '#ffcf3a', '#c8d0dc'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);
const aro = (x, y, r, w) => cut(ball(x, y, r + w / 2), ball(x, y, r - w / 2));

// ---------------------------------------------------------------- las cosas

const cosas = {
  pompa: () => model(14, 14, [pieza(ball(4.8, 4.6, 1.6, 1.2), BLANCO, 12), pieza(aro(7, 7, 5.4, 1), '#ffffff', 10), gordo(ball(7, 7, 5.6), '#a8ecff', 7, { bevel: 2.4, shine: 1, cast: 0 })], { seed: 68300 }),
  plaf: () => model(24, 24, [Array.from({ length: 8 }, (_, k) => gordo(ball(...polar(12, 12, 8.4, (k * TAU) / 8 + 0.2), k % 2 ? 1.6 : 2.4), k % 2 ? BLANCO : '#a8ecff', 8, { bevel: 1, shine: 1, cast: 0 }))], { seed: 68301 }),
  bala: () => model(13, 13, [gordo(ball(5, 4.8, 1.4), '#a8703c', 12, { bevel: 0.8 }), gordo(join(2, ball(6.5, 6.8, 4.6), ball(9.4, 8.4, 2.6)), '#7a4526', 8, { bevel: 2.4, shine: 0.8 })], { seed: 68302 }),
  // El gatito que se fue volando con un globo.
  gato: () => model(32, 52, [
    pieza(ball(11.4, 8.6, 1.8, 2.6), BLANCO, 18), gordo(ball(16, 13, 10, 11.4), '#ff5a8a', 14, { bevel: 5, shine: 0.9 }), gordo(poly([[14, 23.4], [18, 23.4], [16, 26.4]].reverse(), 0.4), '#d8386a', 14, { bevel: 0.8 }), pieza(linea(0.5, [16, 25], [15, 30], [16, 34]), BLANCO, 8),
    [-1, 1].map((d) => [pieza(ball(16 + d * 3, 37.4, 1, 1.4), NEGRO, 24), pieza(linea(0.3, [16 + d * 4.6, 40], [16 + d * 9.4, 39.4]), '#5a3a2a', 22)]), pieza(ball(16, 39.6, 1, 0.8), '#ff7a9a', 24), pieza(linea(0.5, [14.2, 41], [16, 42], [17.8, 41]), '#5a2a1a', 24),
    gordo(ball(16, 38.6, 7, 5.8), '#ffb04a', 20, { bevel: 2.6 }), [-1, 1].map((d) => gordo(poly([[16 + d * 2, 34.6], [16 + d * 6.4, 29.6], [16 + d * 7, 37]].slice(0, 3).sort((a, b) => d * (b[0] - a[0])), 0.6), '#f09a30', 19, { bevel: 1.2 })),
    gordo(ball(16, 46.4, 5.4, 4.4), '#ffb04a', 16, { bevel: 2 }), gordo(linea(1.5, [21, 47], [26, 46], [27, 41.6]), '#f09a30', 14, { bevel: 1 }),
  ], { seed: 68303 }),
  corazon: () => model(17, 15, [gordo(join(2, ball(5.6, 5.4, 3.9), ball(11.4, 5.4, 3.9), poly([[2.8, 7.4], [14.2, 7.4], [8.5, 13.6]], 0.8)), '#ff4a6a', 7, { bevel: 2.4, shine: 0.9 })], { seed: 68304 }),
  // El pañuelo del superestornudo.
  panuelo: () => model(26, 24, [pieza(linea(0.9, [8, 9], [11, 12], [9, 15]), '#9ab8e0', 14), [[17, 8], [20, 12], [17, 16]].map(([x, y]) => pieza(ball(x, y, 1.3), '#4fb8f0', 14)), gordo(join(2, box(13, 12, 9, 7.6, 2), ball(5, 6, 3), ball(21, 18, 3), ball(21, 6, 2.6), ball(5, 18, 2.6)), BLANCO, 9, { bevel: 2.4, shine: 0.3 })], { seed: 68305 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

// ---------------------------------------------------------------- los malos

/** Un sorete de frente, con cara de pocos amigos. (x, y): el centro; s: el tamaño. */
const sorete = (x, y, s, t, susto) => [
  [-1, 1].map((d) => [pieza(ball(x + d * 3.4 * s - 1, y + 0.4 * s, 1.2 * s, 1.5 * s), NEGRO, t + 12), pieza(ball(x + d * 3.4 * s - 0.4, y, 2.5 * s, 2.9 * s), BLANCO, t + 10), susto ? [] : pieza(stick(x + d * 5.6 * s, y - 4.4 * s, x + d * 1.4 * s, y - 2.6 * s, 0.8 * s), '#3a1a10', t + 13)]),
  pieza(linea(0.8 * s, [x - 2.6 * s, y + 5.4 * s], [x, y + 4.4 * s], [x + 2.6 * s, y + 5.4 * s]), '#3a1a10', t + 12),
  gordo(ball(x + 0.6 * s, y - 9.4 * s, 2.4 * s, 2.8 * s), '#8a5630', t + 6, { bevel: 2 * s, shine: 0.6 }), gordo(ball(x, y - 4.6 * s, 6 * s, 3.6 * s), '#84502c', t + 5, { bevel: 2.6 * s, shine: 0.6 }), gordo(ball(x, y + 1 * s, 8.8 * s, 4.6 * s), '#7e4a28', t + 4, { bevel: 3 * s, shine: 0.6 }), gordo(ball(x, y + 6.4 * s, 11 * s, 4.6 * s), '#724020', t + 3, { bevel: 3.2 * s, shine: 0.6 }),
];
const ala = (x, y, d, arriba) => gordo(join(2, ...[0, 1, 2].map((k) => stick(x, y, x + d * (9 - k * 1.6), y + (arriba ? -8 + k * 5 : 8 - k * 4), 2.6 - k * 0.3))), '#f4f8ff', 6, { bevel: 2, cast: 2 });
const volador = (k) => () => model(48, 36, [sorete(24, 18, 1, 10), ala(33, 17, 1, k), ala(15, 17, -1, k)], { seed: 68310 + k });
const casco = (k) => () => model(48, 40, [
  // La olla de la abuela.
  gordo(box(25, 7.4, 2, 1.4, 0.6), '#5a6478', 32, { bevel: 0.8 }), gordo(box(25, 15.4, 13, 1.8, 1), '#e8eef8', 31, { bevel: 1, shine: 1 }), gordo(both(ball(25, 15, 11.6, 9), 15.4), tono('#9aa8bc', '#c4d0e0', 68320, 6), 28, { bevel: 4, shine: 1 }), [-1, 1].map((d) => gordo(stick(25 + d * 11, 13, 25 + d * 15, 13, 1.3), '#5a6478', 27, { bevel: 0.8 })),
  sorete(25, 24, 1, 10), ala(35, 24, 1, k), ala(15, 24, -1, k),
], { seed: 68320 + k });
function both(d, y1) { return cut(d, box(25, y1 + 20, 30, 20, 0)); }
const cohete = (k) => () => model(60, 34, [
  sorete(30, 12, 0.82, 22), gordo(ball(12, 23, 4, 4.6), '#ffe14d', 18, { bevel: 2, shine: 0.8 }), pieza(ball(22, 24, 2.4), '#8ad8ff', 20, { bevel: 1, shine: 1 }), pieza(ball(32, 24, 2.4), '#8ad8ff', 20, { bevel: 1, shine: 1 }),
  gordo(join(3, ball(16, 24, 9, 6.4), box(30, 24, 14, 6, 3)), tono('#d8281f', '#f4503a', 68330, 7), 14, { bevel: 5, shine: 0.9 }), gordo(poly([[37, 18], [46, 12], [46, 22]], 0.8), '#3f5ad8', 12, { bevel: 1.6 }), gordo(poly([[37, 28], [46, 27], [46, 33.4]], 0.8), '#3f5ad8', 12, { bevel: 1.6 }),
  gordo(ball(47, 24, 4, 3), '#fff0a0', 9, { bevel: 1.4, shine: 0.6, cast: 0 }), gordo(poly([[44, 19.6], [44, 28.4], [k ? 58.6 : 54, 24]].reverse(), 1), '#ff9a2e', 7, { bevel: 2, shine: 0.6, cast: 0 }),
], { seed: 68330 + k });
const paloma = (k) => () => model(46, 38, [
  pieza(ball(12.4, 14, 1.3), NEGRO, 30), [0, 1].map((i) => gordo(ball(12 + i * 6.6, 14, 3.5), i ? '#8ad8ff' : '#a8ecff', 27 - i * 2, { bevel: 1, shine: 1 })), [0, 1].map((i) => gordo(ball(12 + i * 6.6, 14, 4.5), '#5a3a8a', 26 - i * 2, { bevel: 1 })),
  gordo(poly([[3, 17.6], [9, 15.2], [9, 20]], 0.6), '#ff9a2e', 24, { bevel: 1 }), gordo(ball(16, 15, 8, 7.6), '#9aa4b8', 20, { bevel: 3 }), gordo(ball(17.6, 21.6, 6.4, 3.6), '#6ab09a', 19, { bevel: 1.8, shine: 0.7 }),
  gordo(join(3, ...[0, 1, 2].map((i) => stick(27, 22, 36 - i * 3, k ? 6 + i * 3 : 35 - i * 2, 3.4))), '#7a849a', 24, { bevel: 2.4 }), gordo(ball(26, 24, 11.4, 8), '#a8b2c4', 16, { bevel: 4 }), gordo(join(2, stick(34, 24, 43, 21, 2.6), stick(34, 26, 43, 27, 2.6)), '#7a849a', 12, { bevel: 2 }),
], { seed: 68340 + k });
/** El Doctor Puaj, en su inodoro volador. */
const doctor = (enojo, k) => () => model(104, 112, [
  // La cara.
  [-1, 1].map((d) => [pieza(ball(43 + d * 7.4, 34.4, 1.8, 2.2), enojo ? '#c81a1a' : NEGRO, 52), gordo(ball(44 + d * 7.4, 34, 5), '#c8f88a', 48, { bevel: 1.6, shine: 1 }), gordo(ball(44 + d * 7.4, 34, 6.6), '#8a5ae0', 46, { bevel: 1.4, shine: 0.7 }), gordo(stick(44 + d * 13, enojo ? 22 : 24.4, 44 + d * 3, enojo ? 28.6 : 26.6, 1.7), '#5a3a8a', 54, { bevel: 1 })]),
  gordo(ball(42, 42, 5, 4.4), '#c8c888', 56, { bevel: 2.6, shine: 0.5 }), [-1, 1].map((d) => gordo(linea(2, [43 + d * 2, 47.4], [43 + d * 9, 49], [43 + d * 15, 44.6]), '#5a3a8a', 54, { bevel: 1.4 })), enojo ? [gordo(box(43, 54, 6.4, 3, 1.2), BLANCO, 48, { bevel: 1 }), [0, 1, 2].map((i) => pieza(stick(39.6 + i * 3.4, 51.4, 39.6 + i * 3.4, 56.6, 0.3), NEGRO, 50))] : pieza(linea(1.2, [37, 53], [43, 55.6], [49, 53]), '#6a2a1a', 48),
  [-1, 1].map((d) => gordo(ball(45 + d * 18, 38, 3.4, 4.6), '#d0d494', 38, { bevel: 2 })), gordo(join(5, ball(45, 32, 17, 17.6), ball(44, 47, 14, 11)), '#dce0a8', 40, { bevel: 7, shine: 0.5 }),
  // La gorra de baño con hélice.
  gordo(stick(45, 6, 45, 14, 1.3), PLATA, 42, { bevel: 0.8 }), gordo(ball(45 + (k ? 8 : -8), 6, 12, 2.4), '#e8432f', 44, { bevel: 1.4, shine: 0.8 }), gordo(ball(45 - (k ? 8 : -8), 6, 8, 2), '#ff8a6a', 43, { bevel: 1.2, shine: 0.8 }), gordo(cut(ball(45, 22, 15.6, 11), box(45, 34, 20, 10, 0)), '#8a5ae0', 45, { bevel: 4, shine: 0.6 }),
  // El guardapolvo y la mano en la palanca.
  gordo(ball(20, 66, 4.6), '#8a5ae0', 48, { bevel: 2.4 }), gordo(linea(4.4, [34, 62], [26, 70], [21, 67]), '#f4f4fc', 42, { bevel: 2.6 }), gordo(linea(1.6, [14, 56], [20, 70]), PLATA, 44, { bevel: 1, shine: 1 }), gordo(ball(13.4, 54, 3.6), '#e8432f', 46, { bevel: 2, shine: 0.9 }), gordo(join(4, ball(46, 66, 15, 11), box(46, 72, 14, 9, 4)), '#f4f4fc', 36, { bevel: 5 }), [64, 71].map((y) => pieza(ball(43, y, 1.4), '#8a5ae0', 42)),
  // El inodoro, con sus turbinas.
  gordo(box(79, 62, 11, 20, 4), tono('#dfe6f4', '#ffffff', 68350, 9), 30, { bevel: 4, shine: 0.9 }), gordo(box(79, 42.6, 12.6, 3, 1.6), '#ffffff', 33, { bevel: 1.6, shine: 0.9 }), gordo(ball(79, 39, 3.4, 1.8), ORO, 34, { bevel: 1, shine: 1 }), pieza(linea(1, [75, 56], [79, 60], [75, 64]), '#8a5ae0', 34), pieza(linea(1, [81, 56], [85, 60], [81, 64]), '#8a5ae0', 34),
  gordo(ball(46, 78, 30, 5.4), '#ffffff', 40, { bevel: 3, shine: 0.9 }), gordo(join(6, ball(46, 84, 27, 9), ball(54, 92, 16, 9)), tono('#dfe6f4', '#ffffff', 68351, 9), 32, { bevel: 6, shine: 0.9 }), [-1, 1].map((d) => gordo(box(54 + d * 17, 97, 6, 6, 2), '#5a6478', 30, { bevel: 2, shine: 0.7 })), [-1, 1].map((d) => gordo(poly([[54 + d * 17 - 5, 101], [54 + d * 17, k === (d > 0) ? 111 : 107.6], [54 + d * 17 + 5, 101]], 1), '#ffb02e', 26, { bevel: 2, shine: 0.8, cast: 0 })),
], { seed: 68350 });
const malos = {
  volador0: volador(0), volador1: volador(1), casco0: casco(0), casco1: casco(1), cohete0: cohete(0), cohete1: cohete(1), paloma0: paloma(0), paloma1: paloma(1),
  doctor0: doctor(false, false), doctor1: doctor(false, true), enojo0: doctor(true, false), enojo1: doctor(true, true),
};

// ---------------------------------------------------------------- el cielo y la ciudad (las tiras empalman de punta a punta)

/** Repite a los costados lo que se sale de la tira. */
const vuelta = (x, hace) => [hace(x - 480), hace(x), hace(x + 480)];
const nube = (x, y, s, color = BLANCO, t = 4) => gordo(join(4, ball(x, y, 17 * s, 7.4 * s), ball(x - 12 * s, y + 2 * s, 11 * s, 5.4 * s), ball(x + 13 * s, y + 2 * s, 12 * s, 5.4 * s), ball(x + 4 * s, y - 5 * s, 9 * s, 6 * s)), color, t, { bevel: 4, cast: 3 });
const cielo = () => model(480, 270, [
  gordo(ball(402, 62, 21), tono('#ffe9a0', '#fff6d0', 68360, 7), 4, { bevel: 6, shine: 0.5, cast: 2 }), [[395, 56, 4], [409, 68, 5.4], [406, 50, 2.6]].map(([x, y, r]) => pieza(ball(x, y, r), '#f4d88a', 6)),
  [[40, 46], [92, 78], [150, 40], [204, 92], [256, 52], [318, 84], [352, 38], [450, 112], [28, 124], [120, 130], [290, 128]].map(([x, y], i) => gordo(estrella5(x, y, 2.6 + (i % 3)), '#fff6c0', 3, { bevel: 1, cast: 1 })),
  pieza(box(240, 135, 244, 140, 0), (x, y) => mixColor(mixColor(hex('#4a3aa8'), hex('#c86ac0'), clamp(y / 150)), hex('#ffb07a'), clamp((y - 130) / 120)), 1, { bevel: 0.2, skin: 0.5 }),
], { seed: 68361 });
const lejos = () => model(480, 120, [
  [[60, 30, 0.9], [190, 18, 1.1], [330, 34, 0.8], [430, 16, 1]].map(([x, y, s]) => vuelta(x, (q) => nube(q, y, s, '#ffd8ec', 4))),
  Array.from({ length: 24 }, (_, i) => { const x = i * 20; const h = 34 + ((i * 17) % 41); return vuelta(x, (q) => [Array.from({ length: Math.floor(h / 10) }, (_, k) => [-4, 4].map((d) => ((i * 3 + k * 5 + d) % 7 > 1 ? pieza(box(q + d, 126 - h + k * 10, 1.8, 2.6, 0.4), '#ffe08a', 7) : []))), gordo(box(q, 120 - h / 2 + 4, 9.6, h / 2 + 4, 1.4), i % 2 ? '#8a5ab8' : '#7a4ea8', 3, { bevel: 2, cast: 3 })]); }),
], { seed: 68362 });
const techos = () => model(480, 64, [
  // Tanques, antenas, ropa tendida y algún gato que mira.
  [[46, '#e8703a'], [286, '#4fa8a0']].map(([x, c]) => vuelta(x, (q) => [gordo(box(q, 11, 10, 2, 1), '#fff0d0', 16, { bevel: 1 }), gordo(box(q, 21, 9, 9, 2), c, 14, { bevel: 3, shine: 0.5 }), [-6, 6].map((d) => gordo(stick(q + d, 28, q + d, 40, 1.2), '#5a5468', 10, { bevel: 0.6 }))])),
  [[130, 1], [392, 2]].map(([x, s]) => vuelta(x, (q) => [gordo(stick(q - 26, 14, q - 26, 42, 1.3), '#8a5a34', 12, { bevel: 0.8 }), gordo(stick(q + 26, 14, q + 26, 42, 1.3), '#8a5a34', 12, { bevel: 0.8 }), pieza(stick(q - 26, 16, q + 26, 16, 0.6), '#fff8e0', 13), ['#e8432f', BLANCO, '#4f9af0', '#ffcf3a'].map((c, i) => gordo(box(q - 18 + i * 12, 22.6 + (i % 2), 4.4, 6.4, 1), s > 1 ? ['#a870f0', '#3fa87a', BLANCO, '#ff8ac0'][i] : c, 15, { bevel: 1.2 }))])),
  [[206, 0], [456, 1]].map(([x]) => vuelta(x, (q) => [pieza(stick(q, 6, q, 42, 0.8), '#5a5468', 12), ...[9, 14, 19].map((y, i) => pieza(stick(q - 9 + i * 1.6, y, q + 9 - i * 1.6, y, 0.7), '#5a5468', 13))])),
  vuelta(338, (q) => [[-1, 1].map((d) => pieza(ball(q + d * 2.6, 26.6, 0.9, 1.4), '#ffe14d', 24)), gordo(ball(q, 27, 6, 5.4), '#3a3050', 20, { bevel: 2.4 }), [-1, 1].map((d) => gordo(poly(d > 0 ? [[q + 1.4, 23.6], [q + 5.4, 18.6], [q + 6, 25.6]] : [[q - 6, 25.6], [q - 5.4, 18.6], [q - 1.4, 23.6]], 0.5), '#3a3050', 19, { bevel: 1 })), gordo(ball(q + 2, 36, 7, 7), '#3a3050', 17, { bevel: 2.4 }), gordo(linea(1.4, [q + 8, 38], [q + 14, 34], [q + 13, 27]), '#3a3050', 15, { bevel: 1 })]),
  // Las azoteas, con su cornisa y sus ventanas prendidas.
  Array.from({ length: 8 }, (_, i) => { const x = 30 + i * 60; const y = 40 + ((i * 5) % 3) * 3; const c = ['#e8788a', '#4f9ac8', '#e8a84a', '#8a7ae0', '#5ab08a', '#e88a5a', '#c870b0', '#5a8ad8'][i]; return vuelta(x, (q) => [gordo(box(q, y, 31, 2.6, 1), '#fff0e0', 22, { bevel: 1.4, cast: 3 }), [-18, 0, 18].map((d, k) => gordo(box(q + d, y + 13, 5, 6, 2), (i + k) % 3 ? '#ffe28a' : '#4a3a6a', 20, { bevel: 1, shine: 0.7 })), gordo(box(q, y + 24, 29.6, 24, 1), tono(c, c, 68370 + i, 9), 17, { bevel: 2, cast: 4 })]); }),
], { seed: 68363 });

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'supervecina', pieces: { cielo, lejos, techos }, atlases: { cosas, malos, ella: suelto(96, 60, 46)(VUELA) } });
