// Los dibujos del mercado de pulgas, de plastilina → public/assets/pulgas (npm run pulgas).
//
//   npm run pulgas                 todo
//   npm run pulgas -- cosas        sólo ese atlas (cosas, bichos) o la pieza (puesto)
//   npm run pulgas -- --rapido     una pasada de prueba, con menos detalle
//
// Cada cachivache entra en 40×40 y se llama <qué><color> (lampara0 es la roja): lo mismo que src/pulgas/pulgasTuning.ts.
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.5, cast: 3, ...more });
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, PLATA, ORO, MADERA] = ['#2b2730', '#ffffff', '#c4d0de', '#e0ad45', '#a8683a'];
/** Rojo, azul, amarillo y verde: el tono y su sombra. */
const COLORES = [['#e8432f', '#c8321f'], ['#3f8fe0', '#2f72c0'], ['#ffd02a', '#f0b41a'], ['#4fb45a', '#3a9446']];

// ---------------------------------------------------------------- los cachivaches (en 40×40, apoyados en y = 37)

const COSAS = {
  lampara: (c) => [gordo(poly([[13, 4], [27, 4], [34, 20], [6, 20]], 1.4), c, 12), pieza(R(6, 19, 34, 21.4, 1), '#fff2c0', 13), pieza(join(0.6, stick(20, 20, 20, 34, 1.3), ball(20, 28, 3.4, 4), ball(20, 35, 8, 2.2)), ORO, 9, { shine: 0.8, bevel: 1.6 })],
  silla: (c) => [gordo(R(8, 22, 32, 26.6, 2), c, 13, { bevel: 2 }), gordo(cut(R(9, 3, 31, 24, 5), R(14, 8, 26, 19, 3)), c, 10, { bevel: 2 }), pieza(join(0, stick(11, 26, 10, 36, 1.8), stick(29, 26, 30, 36, 1.8)), MADERA, 9)],
  tetera: (c) => [pieza(ball(20, 9, 2.4), ORO, 15, { shine: 0.8 }), pieza(ball(20, 13.4, 8, 2.6), BLANCO, 13), pieza(join(0, ball(16, 25, 2), ball(24, 25, 2), ball(20, 30, 2)), BLANCO, 15), gordo(ball(20, 25, 12, 11), c, 10, { bevel: 6 }), gordo(linea(2.4, [30, 28], [34, 22], [37, 15]), c, 8), pieza(cut(ball(7.6, 24, 6.4, 7.6), ball(8, 24, 3.6, 4.8)), c, 7, { bevel: 1.4 })],
  reloj: (c) => [pieza(join(0, stick(20, 22, 20, 15.4, 0.9), stick(20, 22, 25, 24, 0.9)), NEGRO, 16), ...[0, 1, 2, 3].map((k) => pieza(ball(20 + 8 * Math.cos((k * TAU) / 4), 22 + 8 * Math.sin((k * TAU) / 4), 0.9), NEGRO, 15)), pieza(ball(20, 22, 10), '#fffbf0', 13), gordo(ball(20, 22, 13.4), c, 10), pieza(join(0, ball(10.6, 7.4, 4.6), ball(29.4, 7.4, 4.6)), ORO, 9, { shine: 0.8, bevel: 2.4 }), pieza(join(0, stick(20, 4, 20, 9, 1.2), stick(11, 32, 8, 37, 1.8), stick(29, 32, 32, 37, 1.8)), PLATA, 8)],
  telefono: (c) => [pieza(ball(20, 25, 2.4), c, 17), ...Array.from({ length: 8 }, (_, k) => pieza(ball(20 + 4.9 * Math.cos((k * TAU) / 8), 25 + 4.9 * Math.sin((k * TAU) / 8), 1.1), NEGRO, 16)), pieza(ball(20, 25, 7.2), '#fff4d8', 14), gordo(poly([[13, 14], [27, 14], [35, 36], [5, 36]], 2.4), c, 10), gordo(join(2, linea(2.8, [8, 10], [20, 6.6], [32, 10]), ball(7, 11.6, 4.8, 3.8), ball(33, 11.6, 4.8, 3.8)), c, 15)],
  sombrero: (c) => [pieza(join(0, R(9.6, 20, 30.4, 25, 1)), NEGRO, 13), gordo(join(2, R(10, 8, 30, 26, 5), ball(20, 10, 9, 4)), c, 11, { bevel: 4 }), gordo(ball(20, 28, 18, 5.4), c, 9)],
  paraguas: (c) => [...[-9, 0, 9].map((d) => pieza(linea(0.6, [20, 4], [20 + d * 0.9, 10], [20 + d * 1.1, 19]), mezcla(c), 14)), gordo(cut(cut(ball(20, 20, 18, 16), R(0, 19.4, 40, 40, 0)), join(0, ...[-12, -4, 4, 12].map((d) => ball(20 + d, 20.6, 4, 2.6)))), c, 11, { bevel: 4 }), pieza(join(0, stick(20, 2.4, 20, 5, 1), linea(1.4, [20, 18], [20, 33], [21.4, 36], [24.6, 36], [26, 33])), MADERA, 8)],
  taza: (c) => [pieza(ball(18, 11.6, 9.8, 2.6), '#6a3a20', 14), pieza(ball(18, 11.6, 12, 4), BLANCO, 13), pieza(R(6.6, 20, 29.4, 23.4, 0.6), BLANCO, 13), gordo(join(2, R(6, 11, 30, 26, 2), ball(18, 25, 11.4, 8)), c, 11, { bevel: 4 }), pieza(cut(ball(31, 19.6, 6.6, 7), ball(31, 19.6, 3.6, 4)), c, 8, { bevel: 1.6 }), pieza(ball(18, 34.6, 15, 2.4), '#f0ece4', 7, { shine: 0.6 })],
  valija: (c) => [...[12, 28].map((x) => pieza(R(x - 1.8, 12, x + 1.8, 36, 0.6), MADERA, 14)), ...[12, 28].map((x) => pieza(R(x - 2.6, 18, x + 2.6, 22, 0.8), ORO, 16, { shine: 0.8 })), gordo(R(3, 12, 37, 36, 4), c, 11), pieza(cut(R(13, 5, 27, 16, 4), R(16, 8, 24, 18, 2.4)), MADERA, 9, { bevel: 1.6 })],
  pato: (c) => [pieza(ball(27.6, 11, 1.8, 2.2), NEGRO, 17, { shine: 0.9 }), gordo(join(0.6, ball(34, 14.6, 4, 1.8), ball(33, 16.6, 3, 1.4)), '#ff8a2a', 15, { bevel: 1.4 }), pieza(ball(15, 27, 6.6, 4), mezcla(c), 14, { bevel: 2 }), gordo(join(2.4, ball(18, 28, 14.6, 8.4), ball(26, 13.4, 8), poly([[8, 25], [2, 16], [14, 22]], 1)), c, 10, { bevel: 5 })],
  radio: (c) => [...[0, 1, 2, 3].map((k) => pieza(R(7, 18 + k * 3.6, 20, 19.8 + k * 3.6, 0.6), NEGRO, 14)), pieza(ball(29, 26, 4.6), ORO, 15, { shine: 0.8, bevel: 2 }), pieza(R(23, 15, 35, 19, 1), '#fff2b0', 14, { shine: 0.8 }), pieza(R(5, 15, 22, 33.4, 2), '#fff4d8', 13), gordo(R(2, 11, 38, 36, 5), c, 10), pieza(join(0, stick(30, 12, 35, 2.6, 0.7), ball(35, 2.8, 1.5)), PLATA, 7)],
  guitarra: (c) => [...[-1.4, 0, 1.4].map((d) => pieza(stick(20 + d, 5, 20 + d, 31, 0.3), '#fffbe8', 17)), pieza(ball(20, 25, 3), NEGRO, 14), pieza(R(16, 30.6, 24, 32.4, 0.6), NEGRO, 16), pieza(R(18, 6, 22, 22, 0.6), '#7a4426', 13), gordo(join(2.4, ball(20, 20.6, 7.4, 6), ball(20, 30, 10, 8)), c, 10), pieza(R(16.6, 1.6, 23.4, 7, 1.4), c, 12), pieza(join(0, ball(15.6, 3.2, 1.2), ball(15.6, 5.8, 1.2), ball(24.4, 3.2, 1.2), ball(24.4, 5.8, 1.2)), ORO, 11)],
  botella: (c) => [pieza(R(17, 1.6, 23, 6, 1), '#c98d4e', 12), pieza(ball(20, 26.4, 3), c, 15), pieza(R(11.4, 21, 28.6, 32, 1.4), '#fff4d8', 14), pieza(linea(0.9, [14.6, 17], [13.6, 20]), BLANCO, 14), gordo(join(2.4, R(17, 5, 23, 16, 1), R(11, 15.6, 29, 37, 4)), c, 10, { bevel: 4, shine: 0.9 })],
  zapato: (c) => [...[0, 1, 2].map((k) => pieza(stick(17 + k * 3.4, 16.6 + k * 2.6, 21 + k * 3, 14.4 + k * 2.6, 0.9), BLANCO, 15)), pieza(join(1, R(3, 31.6, 37, 36, 2)), '#5a3a24', 12), gordo(join(3, R(4, 9, 16, 32, 3), ball(27, 27, 10, 6.4), poly([[6, 14], [16, 12], [30, 24], [30, 32], [6, 32]], 2)), c, 10, { bevel: 4 }), pieza(ball(10, 9.4, 6, 2.2), NEGRO, 12)],
};
let claro = '#ffffff';
function mezcla() {
  return claro;
}
const cosas = {};
Object.entries(COSAS).forEach(([id, partes], n) =>
  COLORES.forEach(([a, b], i) => {
    cosas[`${id}${i}`] = () => {
      claro = b;
      return model(40, 40, partes(tono(a, b, 27401 + n * 4 + i)), { seed: 27400 + n * 4 + i });
    };
  }),
);

// ---------------------------------------------------------------- los bichos y lo demás

const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);
/** El sorete que se hace el cachivache. */
const sorete = () => model(40, 40, [[-1, 1].flatMap((d) => [pieza(ball(20 + d * 4.6, 20, 1.6, 2), NEGRO, 20), pieza(ball(20 + d * 5, 19.4, 3.4, 3.8), BLANCO, 17)]), pieza(linea(0.9, [16, 27], [20, 28.6], [24, 27]), '#4a2a18', 18), { d: join(2, ball(20, 7, 3.4), ball(19.4, 13, 8, 5), ball(20, 21.4, 13, 6.4), ball(20, 31, 17.4, 6.6)), color: MARRON(27481), tall: 11, bevel: 5, shine: 0.5, skin: 0.5, cast: 3 }], { seed: 27480 });
/** La pulga: parada y en el aire. */
const pulga = (salta) => () => {
  const y = salta ? 9 : 12;
  const pata = (...p) => linea(1.1, ...p);
  return model(30, 24, [
    pieza(join(0, ball(23, y - 2.4, 1.1), ball(27, y - 2.4, 1.1)), NEGRO, 17), pieza(join(0, ball(22.6, y - 2.6, 2.7), ball(26.8, y - 2.6, 2.5)), BLANCO, 15), ...[-4, 0, 4].map((d) => pieza(stick(11 + d, y - 5, 12 + d, y + 5, 0.5), '#7a2f1a', 14)),
    gordo(join(1.4, ball(12, y, 9, 7), ball(23, y, 5.4, 5)), tono('#d8603a', '#b84a28', 27491, 5), 10, { bevel: 4 }),
    pieza(salta ? join(0, pata([8, y + 5], [3, y + 8], [1.6, y + 14]), pata([13, y + 6], [11, y + 10], [8, y + 14]), pata([19, y + 4], [23, y + 8], [27, y + 8])) : join(0, pata([7, y + 4], [1.6, y], [3.4, y + 9], [1.4, y + 11]), pata([13, y + 5], [13, y + 9], [16, y + 11]), pata([19, y + 4], [20, y + 9], [23, y + 11])), '#8a3a20', 8),
  ], { seed: 27490 + (salta ? 1 : 0) });
};
const mano = () => model(26, 30, [gordo(join(1.4, stick(9, 15, 9, 3.4, 2.6), stick(13.6, 15, 14, 9.6, 2.5), stick(18, 16, 18.6, 11, 2.4), stick(5.6, 19, 2.8, 13.6, 2.2), ball(12.6, 19, 8.4, 7.4)), '#ffd8b8', 12), gordo(R(6, 24, 20, 29, 2), '#8a5fc0', 14, { bevel: 2 })], { seed: 27495 });
const mancha = () => model(44, 40, [{ d: join(1.6, ball(22, 20, 13, 10), ball(6, 12, 3.4, 2.8), ball(38, 11, 3, 2.6), ball(9, 32, 3.4, 2.8), ball(35, 31, 4, 3.2), ball(23, 5, 2.6)), color: MARRON(27497), tall: 4, bevel: 2.4, shine: 0.6, skin: 0.4, cast: 2 }], { seed: 27496 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

// ---------------------------------------------------------------- el puesto: la lona a cuadros, el toldo y el cartel

const puesto = () => model(480, 270, [
  pieza(letters('PULGAS', 10, 418, 42), '#ffe14d', 13, { bevel: 0.6 }), pieza(R(378, 35, 458, 60, 3), '#2f5a4a', 11, { cast: 4 }), pieza(R(375, 32, 461, 63, 4), ORO, 9, { cast: 3 }),
  // El toldo, a rayas.
  ...Array.from({ length: 17 }, (_, k) => ({ d: join(0, R(k * 30 - 15, -6, k * 30 + 15, 24, 0.5), ball(k * 30, 24, 15, 6)), color: tono(k % 2 ? '#fff6e4' : '#e8604a', k % 2 ? '#f0e2c8' : '#d04a36', 27501 + k, 12), tall: 9, bevel: 3, skin: 0.6, cast: 7 })),
  // La lona, con su puntilla, arriba de los adoquines.
  { d: join(0, R(12, 72, 468, 264, 5)), color: (x, y) => { const [i, j] = [Math.floor(x / 24), Math.floor(y / 24)]; return mixColor(hex((i + j) % 2 ? '#f4e2bc' : '#ecd4a4'), hex('#d8bc88'), 0.35 * clamp(0.4 + fbm(x, y, 16, 3, 27521))); }, tall: 4, bevel: 1.6, skin: 1, cast: 4 },
  ...Array.from({ length: 39 }, (_, k) => [70, 266].map((y) => pieza(ball(12 + k * 12, y, 6.4, 4), '#c8584a', 2.6, { skin: 0.4, cast: 3 }))),
  { d: R(-4, -4, 484, 274, 0), color: (x, y) => { const fila = Math.floor(y / 14); const j = Math.min((((x + (fila % 2) * 12) % 24) + 24) % 24, ((y % 14) + 14) % 14) < 1.2; return mixColor(hex(j ? '#6a6474' : '#a49cac'), hex('#8a8294'), j ? 0 : 0.7 * hash(Math.floor((x + (fila % 2) * 12) / 24), fila, 27525)); }, tall: 1.6, bevel: 0.4, skin: 0.8 },
], { seed: 27500 });

await generar({ script: import.meta.url, carpeta: 'pulgas', pieces: { puesto }, atlases: { cosas, bichos: { sorete, pulga: pulga(false), salto: pulga(true), mano, mancha, estrella } } });
