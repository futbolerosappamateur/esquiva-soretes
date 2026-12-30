// Los dibujos de la torre de helado, de plastilina → public/assets/helado (npm run helado).
//
//   npm run helado                 todo
//   npm run helado -- cosas        sólo ese atlas (cosas, yo, clientes) o esa pieza (local)
//   npm run helado -- --rapido     una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { CLIENTES, YO } from './figuras.mjs';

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
const mod = (a, b) => ((a % b) + b) % b;
const barquillo = (k) => (x, y) => hex(mod(x + y, k) < k * 0.17 || mod(x - y, k) < k * 0.17 ? '#c07a34' : '#eab466');

// Frutilla, chocolate, crema, menta, durazno, uva y cielo: el color, el más oscuro y las pintitas.
const GUSTOS = [['#ff9ab8', '#f07a9c', '#d83a5a'], ['#7a4a2e', '#643a22', '#a87048'], ['#fff0c4', '#f0dca0', '#e0b860'], ['#a4e6b4', '#84d098', '#5a3420'], ['#ffb27a', '#f59a5a', '#fff0d0'], ['#c8a0ea', '#ae84d8', '#7a4ab0'], ['#94d8f6', '#74c2e8', '#ffffff']];
/** Una bocha: lisa y redonda, con el rulito de helado abajo. 32×26, el centro en (16, 12). */
const bocha = ([a, b, c], i) => model(32, 26, [
  pieza(ball(10.6, 7, 2.6, 1.6), BLANCO, 16, { shine: 1 }), ...[[20, 6], [13, 11.6], [23, 11], [8, 13], [18, 14]].map(([x, y]) => pieza(ball(x, y, 0.9), c, 15)),
  gordo(join(2.4, ball(16, 11, 12, 9.6), ...[5, 9.6, 14, 18.4, 23, 27].map((x, k) => ball(x, 17.6 + (k % 2) * 1.2, 3.2, 2.8))), tono(a, b, 32000 + i, 5), 8, { bevel: 5, cast: 2, shine: 0.6 }),
], { seed: 32000 + i });
const MARRON = (s) => tono('#8a5a30', '#6a4020', s, 4);

const cosas = {
  ...Object.fromEntries(GUSTOS.map((g, i) => [`bocha${i}`, () => bocha(g, i)])),
  // El disfrazado: del color del chocolate, pero con ojitos, puntita y mosca.
  sorete: () => model(32, 30, [
    pieza(ball(27, 5, 1.3, 1.1), NEGRO, 24), pieza(ball(28.4, 3.4, 1.5, 0.8), '#dff0ff', 23), pieza(ball(25.8, 3.2, 1.3, 0.8), '#dff0ff', 23),
    ...[-1, 1].flatMap((d) => [pieza(ball(16.4 + d * 3.8, 14.6, 1.1, 1.4), NEGRO, 22), pieza(ball(16 + d * 4, 14.2, 2.7, 3), BLANCO, 19)]), pieza(linea(0.8, [12.4, 20], [16, 21.6], [19.6, 20]), '#3a2010', 20),
    { d: join(1.8, ball(17, 3.6, 2, 2.4), ball(15.6, 8, 5.6, 3.6), ball(16, 14.6, 9.6, 4.8), ball(16, 21.4, 13, 5)), color: MARRON(32020), tall: 11, bevel: 4.6, shine: 0.6, skin: 0.5, cast: 2 },
  ], { seed: 32020 }),
  cereza: () => model(20, 26, [pieza(ball(7.6, 13.6, 2, 1.5), BLANCO, 14, { shine: 1 }), gordo(ball(10, 17, 7.2), '#e8283a', 8, { bevel: 5, shine: 1, cast: 2 }), pieza(linea(1, [10, 11], [11.6, 5], [16, 1.8]), '#4f8a3a', 6), pieza(ball(6.6, 4.4, 3.4, 1.8), '#5aae4a', 5)], { seed: 32022 }),
  // El borde de arriba en y = 6; se sostiene en su pie.
  cono: () => model(40, 46, [
    gordo(R(3, 2, 37, 9, 3), barquillo(6), 14, { bevel: 2.4, cast: 4, shine: 0.2 }), { d: poly([[7, 8], [33, 8], [21.4, 42], [18.6, 42]], 1), color: barquillo(7), tall: 9, bevel: 5, skin: 0.3, cast: 3 },
    gordo(R(9, 27, 31, 31, 1.6), PLATA, 16, { bevel: 1.4, shine: 1 }), pieza(R(9.6, 30, 12, 45, 0.6), PLATA, 6, { shine: 1 }), pieza(R(28, 30, 30.4, 45, 0.6), PLATA, 6, { shine: 1 }), gordo(R(5, 42.4, 35, 46, 1.4), PLATA, 7, { bevel: 1.4, shine: 1 }),
  ], { seed: 32024 }),
  // La cuchara: la media esfera en (17, 14) y el mango para arriba a la derecha.
  cuchara: () => model(66, 40, [gordo(stick(40, 15, 60, 6, 4), '#e8567a', 12, { bevel: 2.6 }), gordo(stick(26, 20, 42, 14, 2), PLATA, 8, { bevel: 1.4, shine: 1 }), { d: cut(ball(17, 16, 16, 14.6), ball(17, 13.4, 13.2, 12)), color: hex(PLATA), tall: 7, bevel: 1.6, shine: 1, skin: 0, cast: 2 }], { seed: 32026 }),
  mancha: () => model(40, 16, [pieza(ball(13, 5.6, 4, 1.4), BLANCO, 9, { shine: 1 }), gordo(join(2, ball(20, 8.4, 14, 5.4), ball(5, 11, 4, 2.4), ball(35, 10.6, 4, 2.6), ball(24, 5, 7, 3.4)), '#f4f0f4', 4, { bevel: 3, cast: 2 })], { seed: 32028 }),
  gota: () => model(10, 14, [pieza(ball(3.8, 8.6, 1, 1.4), BLANCO, 9, { shine: 1 }), gordo(join(1.4, ball(5, 9, 3.4, 3.8), stick(5, 3, 5, 7, 0.8)), '#8ad4f4', 4, { bevel: 2, cast: 0, shine: 1 })], { seed: 32030 }),
  corazon: () => model(16, 15, [pieza(ball(4.8, 4.8, 1.4, 1), BLANCO, 10, { shine: 1 }), gordo(join(1, ball(5, 5.4, 3.8), ball(11, 5.4, 3.8), poly([[2.4, 7.6], [13.6, 7.6], [8, 13]], 0.6)), '#f0405a', 4, { bevel: 2.4, cast: 1, shine: 0.8 })], { seed: 32032 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

/** El local, de adentro: azulejos, el estante, la heladera de los gustos, el mostrador y el piso en damero. */
const local = () => model(480, 270, [
  // El mostrador, con el pie de la torre en el medio.
  gordo(R(166, 246, 314, 256, 3), '#fffaf0', 20, { bevel: 2.6, shine: 0.7, cast: 7 }), ...Array.from({ length: 9 }, (_, k) => pieza(R(176 + k * 15, 257, 184 + k * 15, 274, 0.4), k % 2 ? '#ff9ab4' : '#fff4e4', 15, { bevel: 0.8 })), gordo(R(172, 252, 308, 280, 2), '#ff7a9a', 12, { bevel: 2.6, cast: 7 }),
  // El toldito de arriba, a rayas.
  ...Array.from({ length: 20 }, (_, k) => gordo(join(0, R(k * 24, -6, k * 24 + 24, 9, 0), ball(k * 24 + 12, 9, 12, 6)), k % 2 ? '#fffaf0' : '#ff7a9a', 14, { bevel: 2, cast: 5 })),
  // El estante de los cucuruchos, a la izquierda, y los frascos, a la derecha.
  ...[0, 1, 2, 3].flatMap((k) => [gordo(poly([[26 + k * 21, 78], [40 + k * 21, 78], [33 + k * 21, 104]], 0.8), barquillo(5), 9, { bevel: 2, cast: 3, shine: 0.1 }), pieza(poly([[27 + k * 21, 72], [39 + k * 21, 72], [33 + k * 21, 92]], 0.8), barquillo(5), 7)]),
  gordo(R(16, 102, 118, 107, 1.4), '#c8844a', 12, { bevel: 1.8, cast: 6 }),
  ...[['#ff8a6a', 0], ['#ffcf3a', 1], ['#8ad0f0', 2], ['#a8e0a0', 3]].flatMap(([c, k]) => [gordo(R(369 + k * 24, 72, 385 + k * 24, 77, 1.4), '#e8567a', 13, { bevel: 1.6 }), ...Array.from({ length: 7 }, (_, q) => pieza(ball(371 + k * 24 + ((q * 5) % 13), 100 - Math.floor(q / 3) * 5, 2.7), c, 11, { shine: 0.6 })), gordo(R(367 + k * 24, 76, 387 + k * 24, 103, 3), '#eaf8ff', 7, { bevel: 2, shine: 1, cast: 3 })]),
  gordo(R(362, 102, 464, 107, 1.4), '#c8844a', 12, { bevel: 1.8, cast: 6 }),
  // Dos cuadritos: un helado feliz y un corazón.
  ...[[28, 122], [420, 122]].flatMap(([x, y], k) => [k ? pieza(join(1, ball(x + 12, y + 13, 5), ball(x + 20, y + 13, 5), poly([[x + 8.4, y + 16], [x + 23.6, y + 16], [x + 16, y + 24]], 0.6)), '#f0405a', 9) : [pieza(ball(x + 16, y + 12, 6.4), '#ff9ab8', 9), pieza(poly([[x + 11, y + 17], [x + 21, y + 17], [x + 16, y + 28]], 0.4), '#eab466', 8)], pieza(R(x + 4, y + 4, x + 28, y + 30, 0.4), k ? '#fff0b8' : '#d8f4ff', 6), gordo(R(x, y, x + 32, y + 34, 1.6), k ? '#5ab8b0' : ORO, 4, { bevel: 2, cast: 4 })]),
  // El zócalo y el piso.
  gordo(R(-6, 212, 486, 219, 1), '#5ab8b0', 6, { bevel: 2, cast: 3 }), pieza(R(-6, 216, 486, 280, 0), (x, y) => { const d = 1 + (y - 216) / 60; return hex(mod(Math.floor((x - 240) / (26 * d)) + Math.floor(Math.log(1 + (y - 216) / 26) * 3.4), 2) ? '#fff4e4' : '#ffb4c4'); }, 2, { bevel: 0.4, skin: 0.6, shine: 0.3 }),
  // La pared: azulejos hasta la mitad y pintura arriba.
  pieza(R(-6, 164, 486, 169, 0.6), '#ff9ab4', 4, { cast: 2 }), pieza(R(-6, 167, 486, 216, 0), (x, y) => (mod(x, 16) < 1 || mod(y - 167, 12) < 1 ? hex('#a8d8d0') : mixColor(hex('#d4f4ec'), hex('#c0ece2'), mod(Math.floor(x / 16) * 7 + Math.floor((y - 167) / 12) * 3, 5) / 5)), 2, { bevel: 0.3, shine: 0.6 }),
  { d: R(-4, -4, 484, 274, 0), color: (x, y) => mixColor(hex('#fff2dc'), hex('#ffe6c8'), mod(Math.floor(x / 20), 2) ? 0.1 : 0.9), tall: 0.6, bevel: 0.2, skin: 0.8 },
], { seed: 32050 });

const gente = (cx = 30) => ([n, make]) => [n, () => sculpt(66, 80, make(), { ground: 76, cx })];
await generar({ script: import.meta.url, carpeta: 'helado', pieces: { local }, atlases: { cosas, yo: Object.fromEntries(Object.entries(YO).map(gente())), clientes: Object.fromEntries(Object.entries(CLIENTES).map(gente())) } });
