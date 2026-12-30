// Los dibujos del metegol del club, de plastilina → public/assets/metegol (npm run metegol).
//
//   npm run metegol                 todo
//   npm run metegol -- cosas        sólo ese atlas (cosas, yo, gente) o esa pieza (salon)
//   npm run metegol -- --rapido     una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { GENTE, YO } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.5, cast: 3, ...more });
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const aro = (x, y, r, g) => cut(ball(x, y, r), ball(x, y, r - g));
const [NEGRO, BLANCO, ORO, PLATA] = ['#2b2730', '#ffffff', '#ffcf3a', '#c8d2e0'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);
const mod = (a, b) => ((a % b) + b) % b;
const MARRON = (s) => tono('#8a5a30', '#6a4020', s, 4);

// Los muñequitos, desde arriba y mirando a la derecha: la varilla los cruza en (13, 11). 32×22.
const EQUIPOS = { me: ['#e8432f', '#b8281f', '#5a3424', BLANCO], rival: ['#3f8fc0', '#24608f', '#e8b84a', '#24407a'] };
const jugador = ([casaca, oscuro, pelo, pie], patea, i) => model(32, 22, [
  pieza(ball(11, 8.6, 1.4, 1), BLANCO, 21, { shine: 1 }), gordo(ball(12.4, 11, 4.4, 4.2), pelo, 15, { bevel: 3.4, cast: 2 }), pieza(ball(16, 11, 1.9, 2.4), '#f0c09a', 14, { bevel: 1.4 }),
  gordo(join(1.6, R(9, 3, 17, 19, 3), ball(13, 4.4, 3.6, 3), ball(13, 17.6, 3.6, 3)), tono(casaca, oscuro, 34000 + i, 6), 9, { bevel: 3, cast: 3 }),
  // El pie: parado, apenas asoma; pateando, sale para adelante.
  ...(patea ? [gordo(R(22, 6.4, 30, 15.6, 2.6), NEGRO, 8, { bevel: 2, cast: 3 }), gordo(R(14, 7.4, 25, 14.6, 2), pie, 6, { bevel: 2, cast: 2 })] : [gordo(R(15, 6.6, 21.4, 15.4, 2.4), NEGRO, 5, { bevel: 2, cast: 2 })]),
], { seed: 34000 + i });

const cosas = {
  ...Object.fromEntries(Object.entries(EQUIPOS).flatMap(([n, e], i) => [[`${n}0`, () => jugador(e, false, i * 2)], [`${n}1`, () => jugador(e, true, i * 2 + 1)]])),
  // La varilla (el dibujo se repite) y el mango.
  varilla: () => model(8, 20, [pieza(R(2.4, -4, 5.6, 24, 0.4), PLATA, 4, { bevel: 1.4, shine: 1, cast: 2 })], { seed: 34010 }),
  mango: () => model(16, 24, [gordo(R(3, 3, 13, 21, 3.4), NEGRO, 6, { bevel: 3, shine: 0.6 }), ...[7, 11, 15].map((y) => pieza(R(3.4, y, 12.6, y + 1.2, 0.4), '#4a4454', 12))], { seed: 34012 }),
  pelota: () => model(14, 14, [pieza(ball(5, 4.6, 1.5, 1.1), BLANCO, 12, { shine: 1 }), pieza(linea(0.5, [2.6, 8], [7, 9.6], [11.4, 8]), '#d8c8a8', 11), gordo(ball(7, 7, 5.4), '#fff6e0', 5, { bevel: 4, shine: 0.8, cast: 2 })], { seed: 34014 }),
  embarrada: () => model(16, 16, [pieza(ball(5.4, 5, 1.3, 1), '#e8c8a0', 14, { shine: 1 }), ...[[4, 9], [11, 6], [10, 12]].map(([x, y]) => pieza(ball(x, y, 1.2), '#5a3818', 12)), gordo(join(1.4, ball(8, 8, 5.6), ball(3, 11, 2), ball(13, 10, 2.2), ball(9, 2.6, 1.8)), MARRON(34016), 5, { bevel: 4, shine: 0.7, cast: 2 })], { seed: 34016 }),
  // El sorete de la paloma, visto de arriba pero con su puntita y sus ojos.
  sorete: () => model(26, 24, [
    ...[-1, 1].flatMap((d) => [pieza(ball(13.4 + d * 3, 12.4, 0.9, 1.2), NEGRO, 22), pieza(ball(13 + d * 3.2, 12, 2.2, 2.4), BLANCO, 19)]), pieza(linea(0.7, [10.4, 16.4], [13, 17.6], [15.6, 16.4]), '#3a2010', 20),
    { d: join(1.6, ball(13.8, 3, 1.6, 2), ball(12.6, 6.8, 4.6, 3), ball(13, 12, 7.8, 4), ball(13, 17.6, 10.6, 4.4)), color: MARRON(34018), tall: 11, bevel: 4, shine: 0.6, skin: 0.5, cast: 3 },
  ], { seed: 34018 }),
  mancha: () => model(40, 30, [pieza(ball(14, 10, 3.4, 1.4), '#a87848', 6, { shine: 1 }), gordo(join(2, ball(20, 15, 11, 7), ball(6, 19, 4, 3), ball(34, 11, 4, 3), ball(28, 23, 5, 3), ball(11, 6, 3, 2.4)), MARRON(34020), 2.4, { bevel: 2, cast: 1 })], { seed: 34020 }),
  ...Object.fromEntries([0, 1].map((k) => [`paloma${k}`, () => model(44, 34, [
    pieza(ball(34.6, 11.4, 1), NEGRO, 26), pieza(ball(34.4, 11.2, 1.9), '#ffb06a', 24), gordo(poly([[37.6, 12], [43, 14], [37.6, 15.6]], 0.4), ORO, 18, { bevel: 1 }), gordo(k ? poly([[14, 18], [28, 18], [18, 32], [9, 30]], 2) : poly([[14, 16], [28, 16], [20, 1], [9, 3]], 2), '#7a8498', 22, { bevel: 2, cast: 3 }),
    gordo(join(4, ball(33, 13, 5.6), ball(22, 18, 12, 7)), tono('#a8b2c6', '#8a94aa', 34030, 6), 10, { bevel: 5, cast: 2 }), pieza(ball(30, 17, 4, 2.4), '#7ab89a', 19), gordo(poly([[12, 16], [1, 13], [1, 22], [12, 21]], 1.4), '#7a8498', 7, { bevel: 2 }),
  ], { seed: 34030 + k })])),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

/** El salón del club, desde arriba: el piso, la mesa con su paño y los dos arcos. La mesa de juego va de (50, 76) a (430, 248). */
const CAL = '#f4fff0';
const pasto = (x, y) => mixColor(hex('#4fa85a'), hex('#5cb868'), mod(Math.floor((x - 50) / 23.75), 2) ? clamp(0.9 + fbm(x, y, 7, 2, 34051) * 0.4) : clamp(0.1 + fbm(x, y, 7, 2, 34051) * 0.4));
const salon = () => model(480, 270, [
  // Los arcos: el hueco con su red.
  ...[[36, 50], [430, 444]].flatMap(([a, b], i) => [pieza(R(a, 129, b, 195, 1), (x, y) => hex(mod(x + y, 6) < 1 || mod(x - y, 6) < 1 ? '#f4f4f8' : '#3a3440'), 12, { bevel: 0.4 }), gordo(R(i ? 429 : 46, 123, i ? 434 : 51, 131, 1.6), BLANCO, 24, { bevel: 1.6, shine: 0.7 }), gordo(R(i ? 429 : 46, 193, i ? 434 : 51, 201, 1.6), BLANCO, 24, { bevel: 1.6, shine: 0.7 })]),
  // Los dibujos de la cancha.
  pieza(R(239, 76, 241, 248, 0), CAL, 7, { bevel: 0.3 }), pieza(aro(240, 162, 26, 2), CAL, 7, { bevel: 0.3 }), pieza(ball(240, 162, 3), CAL, 7, { bevel: 0.3 }),
  ...[[50, 1], [430, -1]].flatMap(([x, d]) => [pieza(cut(R(Math.min(x, x + d * 50), 116, Math.max(x, x + d * 50), 208, 0), R(Math.min(x - d * 4, x + d * 48), 118, Math.max(x - d * 4, x + d * 48), 206, 0)), CAL, 7, { bevel: 0.3 })]),
  // Las barandas de madera, con las cuatro esquinas.
  ...[[38, 64], [442, 64], [38, 260], [442, 260]].map(([x, y]) => gordo(ball(x, y, 6), ORO, 26, { bevel: 4, shine: 1 })), gordo(cut(R(30, 57, 450, 267, 9), R(50, 76, 430, 248, 2)), tono('#c8844a', '#a8683a', 34053, 14), 20, { bevel: 4, cast: 10 }),
  pieza(R(48, 74, 432, 250, 0), pasto, 6, { bevel: 0.3, skin: 0.5 }),
  // El piso del salón, en damero, y la pared de arriba con los banderines.
  ...Array.from({ length: 17 }, (_, k) => gordo(poly([[k * 30 - 8, 3], [k * 30 + 14, 3], [k * 30 + 3, 18]], 0.6), ['#e8432f', ORO, '#3f8fc0', '#4fae6a'][k % 4], 12, { bevel: 1.4, cast: 3 })), pieza(R(-6, 1, 486, 3, 0), BLANCO, 13), gordo(R(-6, 40, 486, 46, 1), '#2f7a4a', 6, { bevel: 2, cast: 4 }),
  pieza(R(-6, -6, 486, 42, 0), tono('#fff0c8', '#f4deb0', 34055, 22), 3, { bevel: 0.4, skin: 0.8 }),
  { d: R(-4, -4, 484, 274, 0), color: (x, y) => mixColor(hex(mod(Math.floor(x / 24) + Math.floor((y - 46) / 24), 2) ? '#d8a878' : '#b87a52'), hex('#ffffff'), clamp(fbm(x, y, 12, 2, 34057) * 0.12)), tall: 0.6, bevel: 0.2, skin: 0.6 },
], { seed: 34050 });

const gente = (cx = 30) => ([n, make]) => [n, () => sculpt(66, 80, make(), { ground: 76, cx })];
await generar({ script: import.meta.url, carpeta: 'metegol', pieces: { salon }, atlases: { cosas, yo: Object.fromEntries(Object.entries(YO).map(gente())), gente: Object.fromEntries(Object.entries(GENTE).map(gente())) } });
