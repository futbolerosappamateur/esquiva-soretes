// Los dibujos de los colados del cumple, de plastilina → public/assets/colados (npm run colados).
//
//   npm run colados                todo
//   npm run colados -- cosas       sólo ese atlas (cosas, cumple) o esa pieza (salon)
//   npm run colados -- --rapido    una pasada de prueba, con menos detalle
//
// Las cajas van en src/scenes/ColadosScene.ts: el que se asoma (46 × 50 u) queda detrás del frente de la caja.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { CUMPLE } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const mod = (a, b) => ((a % b) + b) % b;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const FIESTA = ['#ff5a8a', '#ffcf3a', '#4fb8f0', '#6fd05a', '#a870f0', '#ff8a3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2, k = 0.46, n = 10) => poly(Array.from({ length: n }, (_, i) => polar(x, y, i % 2 ? r * k : r, g + (i * TAU) / n)), 0.4);

// ---------------------------------------------------------------- el salón

const globo = (x, y, r, c, i, hilo = 60) => [pieza(ball(x - r * 0.34, y - r * 0.4, r * 0.18, r * 0.28), BLANCO, 14, { cast: 0 }), gordo(join(0.6, ball(x, y, r, r * 1.16), poly([[x - r * 0.2, y + r * 1.34], [x + r * 0.2, y + r * 1.34], [x, y + r]], 0)), c, 9 + (i % 2), { bevel: r * 0.6, shine: 0.8, cast: 4 }), pieza(linea(0.5, [x, y + r * 1.3], [x + 3, y + r * 1.3 + hilo * 0.4], [x - 1, y + r * 1.3 + hilo]), '#f8ecd8', 6)];
const salon = () => model(480, 270, [
  // Las guirnaldas de banderines, arriba.
  ...[[0, 160, 0], [160, 320, 2], [320, 480, 4]].flatMap(([a, b, k]) => { const y = (t) => 27 + 15 * 4 * t * (1 - t); return [...Array.from({ length: 9 }, (_, i) => { const t = (i + 0.5) / 9; const [x, u] = [a + (b - a) * t, y(t)]; return gordo(poly([[x - 6.4, u], [x + 6.4, u], [x, u + 12]], 0.6), FIESTA[(i + k) % 6], 8, { bevel: 1.2, cast: 3 }); }), pieza(linea(0.7, ...Array.from({ length: 17 }, (_, i) => [a + ((b - a) * i) / 16, y(i / 16)])), '#fff8e8', 10)]; }),
  ...[[20, 74, 12], [66, 62, 11], [44, 90, 11], [462, 70, 12], [414, 64, 11], [440, 88, 11]].map(([x, y, r], i) => globo(x, y, r, FIESTA[(i * 5 + 2) % 6], i)),
  // La mesa de la torta, con su mantel.
  pieza(box(432, 196.6, 46, 1.6, 1), '#fffdf6', 16), gordo(join(2, box(432, 201, 46, 5, 2), ...Array.from({ length: 6 }, (_, i) => ball(394 + i * 15.4, 206, 7.8, 6))), '#ffffff', 14, { bevel: 2, cast: 6 }),
  gordo(poly([[390, 204], [474, 204], [478, 274], [386, 274]], 1), (x, y) => mixColor(hex('#ff8ab4'), hex('#f0689a'), 0.5 + 0.5 * Math.sin(x * 0.42 + y * 0.01)), 10, { bevel: 2, cast: 6 }),
  // El piso, con papelitos tirados; y la pared.
  ...Array.from({ length: 46 }, (_, k) => { const [x, y] = [mod(k * 137.5, 480), 100 + mod(k * 61.8, 168)]; return pieza(k % 3 ? ball(x, y, 1.7, 1.2) : box(x, y, 2.4, 1, 0.4, k), FIESTA[k % 6], 4, { cast: 1 }); }),
  pieza(box(240, 93, 246, 2.6, 1), '#fff4dc', 7, { cast: 4 }), pieza(box(240, 184, 246, 91, 0), (x, y) => { const s = 0.5 + (y - 94) / 300; const fila = Math.floor((y - 94) / 22); return mixColor(hex((Math.floor((x - 240) / (44 * s) + 500) + fila) % 2 ? '#b4a4e4' : '#a896dc'), hex('#9484cc'), clamp(0.3 + fbm(x, y, 20, 2, 46001))); }, 3, { bevel: 0.2, skin: 0.4 }),
  pieza(box(240, 45, 246, 52, 0), (x, y) => (mod(x, 26) < 13 ? hex('#8ad4e4') : hex('#7ac8dc')), 2, { bevel: 0.2, skin: 0.6 }),
], { seed: 46000 });

// ---------------------------------------------------------------- las cajas (el frente, 66 × 30; la tapa cerrada, y la abierta de atrás)

const PAPELES = [['#4f9af0', ORO, 'rayas'], ['#ff6a8a', BLANCO, 'lunares'], ['#6fc85a', '#ffe14d', 'rayas']];
const papel = (n) => { const [a, , que] = PAPELES[n]; const c = mixColor(hex(a), hex(BLANCO), 0.34); return (x, y) => (que === 'rayas' ? (mod(x + y, 11) < 4 ? c : hex(a)) : Math.hypot(mod(x + 5 * (Math.floor(y / 9) % 2), 10) - 5, mod(y, 9) - 4.5) < 1.9 ? c : hex(a)); };
const frente = (n) => () => model(66, 32, [gordo(box(33, 17, 4.4, 14, 0.6), PAPELES[n][1], 13, { bevel: 1.2, shine: 0.6 }), gordo(box(33, 17, 29.6, 13.6, 2), papel(n), 9, { bevel: 3 })], { seed: 46010 + n });
const mono = (x, y, c) => [gordo(ball(x, y, 3.2), c, 22, { bevel: 1.6 }), ...[-1, 1].map((d) => gordo(cut(ball(x + d * 8, y - 2.4, 7, 5), ball(x + d * 8.6, y - 2.4, 3, 1.8)), c, 18, { bevel: 1.6, shine: 0.6 }))];
const tapa = (n) => () => model(72, 24, [mono(36, 9, PAPELES[n][1]), gordo(box(36, 17, 4.4, 5, 0.6), PAPELES[n][1], 16, { bevel: 1.2, shine: 0.6 }), gordo(box(36, 17, 33, 5, 1.8), papel(n), 12, { bevel: 2 })], { seed: 46020 + n });
const atras = (n) => () => model(66, 14, [gordo(box(33, 11, 28.4, 2.6, 0.8), mixColor(hex(PAPELES[n][0]), hex('#1a1230'), 0.72), 5, { bevel: 0.6, cast: 0 }), gordo(box(33, 6, 31, 4.6, 1.6), mixColor(hex(PAPELES[n][0]), hex('#2a1a40'), 0.3), 3, { bevel: 1.6 })], { seed: 46030 + n });

// ---------------------------------------------------------------- los que se asoman (46 × 50; el piso, abajo)

const MARRON = tono('#8a5228', '#6e3e1c', 46040, 5);
const DORADO = tono('#ffd84a', '#f0b020', 46041, 5);
const ojos = (x, y, d, r, uy) => [-1, 1].flatMap((k) => (uy ? [pieza(join(0, stick(x + k * d - 1.8, y - 1.8, x + k * d + 1.8, y + 1.8, 0.7), stick(x + k * d - 1.8, y + 1.8, x + k * d + 1.8, y - 1.8, 0.7)), NEGRO, 32), pieza(ball(x + k * d, y, r, r * 1.1), BLANCO, 28)] : [pieza(ball(x + k * d - k * 0.4, y + 0.4, r * 0.46, r * 0.56), NEGRO, 32), pieza(ball(x + k * d, y, r, r * 1.1), BLANCO, 28)]));
const cuerpo = (x, y) => join(2, ball(x + 1, y - 13, 3, 3.4), ball(x, y - 7, 8, 5.6), ball(x, y + 1.6, 13, 6.6), ball(x, y + 11, 17, 7.4));
/** El colado: la boca, llena de ganas de torta. */
const sorete = (uy, piel = MARRON) => (uy ? [ojos(23, 28, 5.4, 3.6, true), pieza(ball(23, 37, 2.6, 3), '#3a1a10', 28)] : [ojos(23, 28, 5.4, 3.8, false), pieza(ball(26, 38, 1.8, 2.2), '#ff7a8a', 32), pieza(cut(ball(23, 35, 6, 5), box(23, 31.6, 8, 3.4, 0)), '#3a1a10', 28), ...[-1, 1].map((d) => pieza(stick(23 + d * 8, 21.6, 23 + d * 3.4, 23.4, 0.9), '#3a1a10', 30))]).concat(gordo(cuerpo(23, 32), piel, 18, { bevel: 5, shine: 0.7 }), ...[-1, 1].map((d) => gordo(ball(23 + d * 15.6, 43, 3.6, 3), piel, 24, { bevel: 2 })));
const conito = (x, y, s, a, b) => [gordo(ball(x, y - 15 * s, 2.6 * s), BLANCO, 38, { bevel: 1.6 }), gordo(box(x, y, 7.4 * s, 1.3 * s, 0.8), b, 37, { bevel: 0.8 }), gordo(poly([[x - 6.6 * s, y], [x + 6.6 * s, y], [x, y - 14 * s]], 0.6), (px, py) => hex(mod(py + px * 0.5, 5 * s) < 2 * s ? b : a), 34, { bevel: 2 })];
const nena = (uy) => [
  ...(uy ? ojos(23, 30, 4.6, 2.8, true) : [-1, 1].flatMap((k) => [pieza(ball(23 + k * 4.6, 30, 1.5, 2.1), NEGRO, 30), pieza(ball(23 + k * 4.6 - 0.5, 29.2, 0.5), BLANCO, 32)])), uy ? pieza(ball(23, 36.6, 1.8, 2.2), '#8a2a34', 30) : pieza(cut(ball(23, 35.4, 4, 3.4), box(23, 33, 6, 2.2, 0)), '#8a2a34', 30), ...[-1, 1].map((d) => pieza(ball(23 + d * 8, 34.6, 2.2, 1.6), '#ff8a8a', 29)),
  conito(23, 19, 0.96, '#4fb8f0', '#ffe14d'), gordo(both(ball(23, 27, 13, 11), join(0, box(23, 19, 14, 6, 1), box(9.6, 28, 3, 9, 1), box(36.4, 28, 3, 9, 1))), '#e0a030', 27, { bevel: 2 }), gordo(ball(23, 31.4, 11.4, 11), '#f8d0ac', 22, { bevel: 5 }), ...[-1, 1].map((d) => gordo(ball(23 + d * 14, 32, 4.4, 6), '#e0a030', 16, { bevel: 2.4 })), gordo(ball(23, 50, 13, 10), '#8a5ac0', 14, { bevel: 4 }), ...[-1, 1].map((d) => gordo(ball(23 + d * 15, 43.4, 3.2), '#f8d0ac', 26, { bevel: 2 })),
];
const gato = (uy) => [
  ...(uy ? ojos(23, 30, 5, 3, true) : [-1, 1].flatMap((k) => [pieza(ball(23 + k * 5, 30, 0.9, 2.3), NEGRO, 32), pieza(ball(23 + k * 5, 30, 2.7, 2.9), '#b8f07a', 29)])), pieza(poly([[21, 34], [25, 34], [23, 36.4]], 0.4), '#ff8aa4', 31), pieza(linea(0.5, [19.6, 38], [21.4, 38.8], [23, 36.6], [24.6, 38.8], [26.4, 38]), NEGRO, 31), ...[-1, 1].flatMap((d) => [-1, 1].map((k) => pieza(stick(23 + d * 8, 35 + k * 0.8, 23 + d * 16, 34 + k * 2.4, 0.35), BLANCO, 31))),
  conito(23, 20, 0.84, '#ff5a8a', '#ffffff'), ...[-1, 1].flatMap((d) => [gordo(poly([[23 + d * 6, 22], [23 + d * 11, 24], [23 + d * 11, 16]], 0.4), '#ffb4c0', 25, { bevel: 0.8 }), gordo(poly([[23 + d * 3, 23], [23 + d * 13, 28], [23 + d * 12.6, 13]], 0.8), '#ff9a4a', 20, { bevel: 2 })]), ...[-3.4, 3.4].map((d) => pieza(stick(23 + d, 22.6, 23 + d * 0.8, 26, 1), '#d8702a', 26)), gordo(ball(23, 32, 13, 10.4), '#ff9a4a', 22, { bevel: 5 }), gordo(ball(23, 50, 12, 10), '#ff9a4a', 14, { bevel: 4 }), ...[-1, 1].map((d) => gordo(ball(23 + d * 14.6, 43.4, 3.8, 3.2), '#ffe0c0', 26, { bevel: 2 })),
];
const cabeza = (partes, seed) => () => model(46, 50, partes, { seed });

// ---------------------------------------------------------------- la torta (de 8 porciones a ninguna) y lo demás

const torta = (n) => () => {
  const hasta = 7 + (n / 8) * 62;
  const queda = (d) => both(d, box((hasta - 10) / 2, 34, (hasta + 10) / 2, 60, 0));
  const mordida = (d) => (n === 8 ? d : cut(queda(d), join(0, ball(hasta, 27, 3.6), ball(hasta + 1, 36, 4.4), ball(hasta, 46, 3.8), ball(hasta, 55, 4))));
  const crema = (x0, x1, y, k) => join(1.4, box((x0 + x1) / 2, y, (x1 - x0) / 2, 3, 2), ...Array.from({ length: Math.round((x1 - x0) / 6) }, (_, i) => { const x = x0 + 3 + i * 6; return stick(x, y, x, y + 3 + 3 * mod((i + k) * 0.62, 1), 2.4); }));
  return model(76, 66, [
    ...[24, 38, 52].flatMap((x, i) => (x + 3 < hasta ? [{ ...gordo(join(0.6, ball(x, 8.6, 1.9, 2.4), poly([[x - 1.6, 8], [x + 1.6, 8], [x, 2]], 0.2)), '#ffb02a', 22, { bevel: 1.2 }), lit: hex('#ffe88a') }, gordo(box(x, 16, 1.7, 5.4, 0.6), (px, y) => hex(mod(y + px, 4) < 1.8 ? BLANCO : FIESTA[i + 2]), 20, { bevel: 1 })] : [])),
    ...(n ? [...(hasta > 27 ? [gordo(mordida(crema(17, 59, 23, 1)), '#fffaf0', 18, { bevel: 2, shine: 0.5 }), gordo(mordida(box(38, 30, 20, 9, 2)), '#ffe08a', 14, { bevel: 2 })] : []), gordo(mordida(crema(7, 69, 39, 0)), '#fffaf0', 24, { bevel: 2, shine: 0.5 }), ...[14, 26, 38, 50, 62].filter((x) => x + (n < 8 ? 7 : 0) < hasta).map((x) => gordo(ball(x, 35.4, 2.6), '#e8322a', 27, { bevel: 1.6, shine: 1 })), ...(n < 8 ? [48, 54].map((y) => pieza(mordida(box(hasta - 3, y, 3, 1.1, 0.4)), '#fff0c8', 24)) : []), gordo(mordida(box(38, 49, 30, 10.6, 2.6)), '#ff9ac0', 20, { bevel: 3 })] : [[30, 56, 2], [44, 57, 1.4], [38, 55.6, 1.6]].map(([x, y, r]) => gordo(ball(x, y, r), '#d8a060', 20, { bevel: 1 }))),
    gordo(box(38, 61, 35, 2, 1.6), '#f4f8ff', 12, { bevel: 1.4, shine: 0.8 }),
  ], { seed: 46060 });
};
const cosas = {
  ...Object.fromEntries([0, 1, 2].flatMap((n) => [[`frente${n}`, frente(n)], [`tapa${n}`, tapa(n)], [`atras${n}`, atras(n)]])),
  ...Object.fromEntries([['sorete', (u) => sorete(u)], ['oro', (u) => sorete(u, DORADO)], ['nena', nena], ['gato', gato]].flatMap(([n, make], i) => [[n, cabeza(make(false), 46042 + i)], [n + 'Uy', cabeza(make(true), 46042 + i)]])),
  bonete: cabeza([...conito(24, 17, 0.9, '#ff5a8a', '#ffe14d'), ...sorete(false)], 46042),
  gorro: () => model(20, 22, conito(10, 19, 0.94, '#ff5a8a', '#ffe14d'), { seed: 46050 }),
  ...Object.fromEntries(Array.from({ length: 9 }, (_, n) => [`torta${n}`, torta(n)])),
  // El martillo de cotillón, con la cabeza abajo a la izquierda: gira desde el mango.
  martillo: () => model(56, 50, [
    ...[0.3, 0.7].map((k) => gordo(stick(9 + 14 * k - 5.6, 21 + 13 * k + 6, 9 + 14 * k + 5.6, 21 + 13 * k - 6, 0.9), '#ff9a8a', 18, { bevel: 0.6 })),
    gordo(ball(8, 20, 7.4, 7.4), ORO, 15, { shine: 0.8 }), gordo(ball(25, 36, 7.4, 7.4), ORO, 15, { shine: 0.8 }), gordo(stick(10, 22, 23, 34, 8.4), '#e8432f', 14, { bevel: 4, shine: 0.8 }), gordo(stick(18, 27, 49, 6, 2.6), '#4fb8f0', 9, { bevel: 2, shine: 0.6 }), gordo(ball(50, 5.4, 3.6), BLANCO, 11, { bevel: 2 }),
  ], { seed: 46070 }),
  pum: () => model(60, 50, [gordo(estrella5(30, 25, 17, 0.2, 0.62, 18), '#fff6c0', 8, { bevel: 1.6, cast: 0 }), gordo(both(estrella5(30, 25, 27, 0, 0.62, 18), box(30, 25, 30, 24, 0)), ORO, 5, { bevel: 2, cast: 0 })], { seed: 46072 }),
  miga: () => model(10, 10, [gordo(ball(5, 5, 3.4, 3), '#ffb4d0', 5, { bevel: 1.8, cast: 0 })], { seed: 46074 }),
  flecha: () => model(18, 14, [gordo(poly([[2, 2], [16, 2], [9, 12]], 1), '#ffe14d', 8, { bevel: 2, shine: 0.8, cast: 2 })], { seed: 42318 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'colados', pieces: { salon }, atlases: { cosas, cumple: suelto(82, 112, 38)(CUMPLE) } });
