// Los dibujos del atasco de Warnes, de plastilina → public/assets/atasco (npm run atasco).
//
//   npm run atasco                 todo
//   npm run atasco -- autos        sólo ese atlas (autos, cosas) o la pieza (calle)
//   npm run atasco -- --rapido     una pasada de prueba, con menos detalle
//
// Cada lugar mide 36 y el tablero empieza en (132, 40): los mismos números que src/scenes/AtascoScene.ts.
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const [NEGRO, BLANCO, PLATA] = ['#24202c', '#ffffff', '#c4d0de'];

// ---------------------------------------------------------------- los autos, desde arriba

/** Las formas de un vehículo que mira a la derecha; con `v`, parado y mirando para abajo. */
const mira = (v, cx, cy) => ({
  caja: (x, y, hx, hy, r) => (v ? box(cx - y, cy + x, hy, hx, r) : box(cx + x, cy + y, hx, hy, r)),
  bola: (x, y, rx, ry = rx) => (v ? ball(cx - y, cy + x, ry, rx) : ball(cx + x, cy + y, rx, ry)),
  palo: (x0, y0, x1, y1, r) => (v ? stick(cx - y0, cy + x0, cx - y1, cy + x1, r) : stick(cx + x0, cy + y0, cx + x1, cy + y1, r)),
});
/** Los ojos del parabrisas. */
const ojos = (F, x, s = 1) => [-1, 1].flatMap((d) => [pieza(F.bola(x + 1.1 * s, d * 4.4, 1.5 * s), NEGRO, 21), pieza(F.bola(x, d * 4.4, 3 * s), BLANCO, 20, { bevel: 1.4, shine: 0.6 })]);
const ruedas = (F, xs, w) => xs.flatMap((x) => [-1, 1].map((d) => pieza(F.caja(x, d * w, 5, 2.4, 1.2), '#2f2a38', 4)));
const luces = (F, x, w) => [-1, 1].flatMap((d) => [pieza(F.caja(x, d * w, 1.5, 2.6, 0.8), '#fff2a0', 13, { shine: 0.8 }), pieza(F.caja(-x, d * w, 1.3, 2.6, 0.8), '#e8322f', 13, { shine: 0.6 })]);

const auto = ([a, b, raya = b], i) => (v) => () => {
  const F = v ? mira(v, 18, 36) : mira(v, 36, 18);
  const techo = [
    [pieza(F.caja(-3, 0, 9, 2, 0.6), BLANCO, 18)],
    [pieza(join(0, F.palo(-10, -7, 4, -7, 0.8), F.palo(-10, 7, 4, 7, 0.8), F.palo(-6, -7, -6, 7, 0.6), F.palo(0, -7, 0, 7, 0.6)), PLATA, 19, { shine: 0.8 }), pieza(F.caja(-3, 0, 5, 4.6, 1), '#a8683a', 20, { cast: 2 })],
    [-6, 0, 6].map((y) => pieza(F.caja(-3, y, 9, 1.2, 0.4), raya, 18)),
    [pieza(F.bola(-3, 0, 5), raya, 18), pieza(F.bola(-3, 0, 2.4), BLANCO, 19)],
    [pieza(F.caja(-3, 0, 6, 5.4, 2), '#8ac8f0', 18, { shine: 0.9 })],
    [pieza(F.caja(-3, 0, 4.4, 2.8, 1), '#ffe14d', 20, { cast: 2, shine: 0.6 })],
    [pieza(join(0, F.caja(-3, 0, 9, 1.6, 0.5), F.caja(-3, 0, 1.6, 8, 0.5)), raya, 18)],
    [pieza(F.bola(-3, 0, 5.4), raya, 18), pieza(F.bola(-3, 0, 3), a, 19)],
  ][i];
  return model(v ? 36 : 72, v ? 72 : 36, [
    techo, ojos(F, 13), { d: F.caja(-3, 0, 12, 10, 4), color: tono(a, b, 27001 + i, 8), tall: 15, bevel: 3, shine: 0.5, skin: 0.3, cast: 3 },
    pieza(F.caja(11, 0, 6, 10.4, 3), '#4a6a90', 13, { shine: 0.8, bevel: 1.6 }), pieza(F.caja(-17, 0, 4, 9.4, 2.4), '#4a6a90', 13, { shine: 0.8, bevel: 1.6 }),
    luces(F, 30.4, 8), pieza(join(0, F.palo(20, -5, 27, -5, 0.5), F.palo(20, 5, 27, 5, 0.5)), b, 12), { d: F.caja(0, 0, 31.6, 13.4, 6.6), color: tono(a, b, 27011 + i, 9), tall: 9, bevel: 5, shine: 0.5, skin: 0.4, cast: 5 }, ruedas(F, [-19, 19], 13),
  ], { seed: 27000 + i * 2 + (v ? 1 : 0) });
};
const largo = (i) => (v) => () => {
  const F = v ? mira(v, 18, 54) : mira(v, 54, 18);
  const [a, b] = [['#3f7ac8', '#2f62a8'], ['#4fae6a', '#3a8e54'], ['#e8703a', '#c8562a']][i];
  const cabina = [ojos(F, 41, 0.95), pieza(F.caja(43, 0, 4.4, 10.6, 2.4), '#4a6a90', 14, { shine: 0.8, bevel: 1.6 }), { d: F.caja(38, 0, 11, 13.4, 4), color: tono(a, b, 27031 + i, 9), tall: 11, bevel: 4, shine: 0.5, skin: 0.4, cast: 4 }];
  const cuerpo = [
    // El colectivo: el techo con sus rayas y las tapas de ventilación.
    () => [ojos(F, 42, 0.95), [-24, 4].map((x) => pieza(F.caja(x, 0, 5.4, 5, 1.4), '#e8eef6', 18, { cast: 3 })), [-9, 9].map((y) => pieza(F.caja(-4, y, 40, 1.4, 0.5), '#ffcf3a', 15)), pieza(F.caja(-9, 0, 4, 4, 1), '#ffcf3a', 17), pieza(F.caja(43, 0, 4.6, 11, 2.4), '#4a6a90', 14, { shine: 0.8, bevel: 1.6 }), { d: F.caja(0, 0, 49.6, 14, 5), color: tono(a, b, 27041, 10), tall: 11, bevel: 5, shine: 0.5, skin: 0.4, cast: 5 }],
    // El camión de las gomas.
    () => [cabina, [-36, -20, -4, 12].flatMap((x, k) => [-6.2, 6.2].map((y) => ({ d: cut(F.bola(x + (k % 2) * 1.4, y, 7.4, 6), F.bola(x + (k % 2) * 1.4, y, 3.2, 2.6)), color: hex('#3a3444'), tall: 15 + (k % 2), bevel: 2.4, shine: 0.4, skin: 0.4, cast: 3 }))), { d: F.caja(-12, 0, 37.6, 13.8, 2), color: tono('#c98d4e', '#a8703a', 27045, 6), tall: 7, bevel: 2, skin: 0.7, cast: 5 }],
    // El de las naranjas.
    () => [cabina, Array.from({ length: 27 }, (_, k) => pieza(F.bola(-44 + (k % 9) * 7.6 + 1.6 * hash(k, 1, 27047), -7.4 + Math.floor(k / 9) * 7.4 + 1.4 * hash(k, 2, 27047), 4.4), k % 5 === 3 ? '#ffb83a' : '#ff9a2a', 13 + (k % 3), { bevel: 3, shine: 0.4, cast: 2 })), { d: cut(F.caja(-12, 0, 37.6, 13.8, 2), F.caja(-12, 0, 35, 11.4, 1)), color: tono('#d8a868', '#b8844a', 27049, 6), tall: 14, bevel: 1.2, skin: 0.6, cast: 4 }, pieza(F.caja(-12, 0, 37, 13, 2), '#8a5a34', 6)],
  ][i]();
  return model(v ? 36 : 108, v ? 108 : 36, [cuerpo, luces(F, 48.6, 8.6), ruedas(F, [-32, -20, 34], 13.4)], { seed: 27050 + i * 2 + (v ? 1 : 0) });
};
/** La grúa: amarilla, con la baliza y el gancho atrás. */
const grua = () => {
  const F = mira(false, 36, 18);
  return model(72, 36, [
    [-1, 1].map((d) => pieza(F.bola(9, d * 7.4, 2.6), d < 0 ? '#ff5a3a' : '#3fa8ff', 24, { shine: 0.9, bevel: 1.6 })), pieza(F.caja(9, 0, 1.8, 9, 0.8), '#4a5464', 22), ojos(F, 19),
    pieza(join(0, cut(F.bola(-28, 0, 4.6), F.bola(-28.6, 0.4, 2.6)), F.palo(-24, 0, -20, 0, 1)), PLATA, 22, { shine: 0.9, cast: 2 }), { d: join(0, F.palo(0, -5, -21, 0, 1.8), F.palo(0, 5, -21, 0, 1.8)), color: hex('#e8432f'), tall: 19, bevel: 1.6, shine: 0.5, cast: 4 }, pieza(F.bola(-2, 0, 4), '#4a5464', 18, { shine: 0.6 }),
    pieza(F.caja(17.4, 0, 5.4, 10.4, 3), '#4a6a90', 14, { shine: 0.8, bevel: 1.6 }), { d: F.caja(10, 0, 9, 11.4, 3.4), color: tono('#ffd83a', '#f0b81a', 27061, 8), tall: 16, bevel: 3, shine: 0.5, skin: 0.3, cast: 3 }, luces(F, 30.4, 8),
    { d: F.caja(-14, 0, 15.6, 11, 1.4), color: (x, y) => hex(Math.floor((x + y) / 5) % 2 ? '#3a3444' : '#ffd83a'), tall: 11, bevel: 1.6, skin: 0.4 }, { d: F.caja(0, 0, 31.6, 13.6, 5), color: tono('#ffcf2a', '#f0b01a', 27063, 9), tall: 9, bevel: 5, shine: 0.5, skin: 0.4, cast: 5 }, ruedas(F, [-19, 19], 13),
  ], { seed: 27060 });
};

// ---------------------------------------------------------------- la avenida

const [X0, Y0, L] = [132, 40, 36];
const calle = () => {
  const [x1, y1] = [X0 + 6 * L, Y0 + 6 * L];
  const salida = Y0 + 2 * L;
  const pista = join(0, R(X0 - 5, Y0 - 5, x1 + 5, y1 + 5, 6), R(x1 - 10, salida - 2, 490, salida + L + 2, 0));
  const arbol = (x, y, r, i) => [...[0, 1, 2, 3, 4, 5].map((k) => ({ d: ball(x + r * 0.5 * Math.cos((k * TAU) / 6 + i), y + r * 0.5 * Math.sin((k * TAU) / 6 + i), r * 0.56), color: tono(['#7ac05a', '#6ab04a', '#8ad06a'][k % 3], '#4a8a3a', 27101 + i * 7 + k, 5), tall: 22 + (k % 3) * 2, bevel: r * 0.36, skin: 1.2, cast: 6 })), pieza(ball(x, y, r * 0.4), '#8ad06a', 29, { bevel: 4, skin: 1 })];
  const goma = (x, y, i) => ({ d: cut(ball(x, y, 9), ball(x, y, 4)), color: hex('#3a3444'), tall: 8 + i * 2, bevel: 2.6, shine: 0.4, skin: 0.4, cast: 4 });
  const cono = (x, y) => [pieza(ball(x, y, 1.6), '#ff7a2a', 14), pieza(ball(x, y, 3.2), BLANCO, 11), pieza(ball(x, y, 4.8), '#ff7a2a', 9, { bevel: 2 }), pieza(R(x - 6.4, y - 6.4, x + 6.4, y + 6.4, 1.6), '#e8602a', 6, { cast: 3 })];
  return model(480, 270, [
    // Los árboles, las gomas apiladas y los conos de la salida.
    arbol(38, 74, 25, 0), arbol(92, 196, 21, 1), arbol(30, 236, 23, 2), arbol(404, 226, 25, 3), arbol(458, 60, 22, 4), goma(98, 58, 1), goma(108, 66, 0), goma(372, 60, 0), goma(382, 52, 1), cono(364, 100), cono(364, 160), cono(116, 246),
    // El cartel de la avenida.
    pieza(letters('AV. WARNES', 9, 62, 130.5), BLANCO, 13, { bevel: 0.5 }), pieza(R(20, 126, 104, 144, 3), '#2f5a9a', 11, { cast: 4 }), pieza(R(18, 124, 106, 146, 4), BLANCO, 9, { cast: 3 }),
    // Las rayas: los lugares y la flecha de la salida.
    ...[1, 2, 3, 4, 5].flatMap((k) => [0, 1, 2, 3, 4, 5, 6].flatMap((j) => [pieza(R(X0 + k * L - 0.6, Y0 + j * L - 4, X0 + k * L + 0.6, Y0 + j * L + 4, 0.2), '#a8b0c0', 5.2, { skin: 0.4 }), pieza(R(X0 + j * L - 4, Y0 + k * L - 0.6, X0 + j * L + 4, Y0 + k * L + 0.6, 0.2), '#a8b0c0', 5.2, { skin: 0.4 })])),
    pieza(poly([[x1 + 14, salida + 14], [x1 + 30, salida + 14], [x1 + 30, salida + 8], [x1 + 42, salida + 18], [x1 + 30, salida + 28], [x1 + 30, salida + 22], [x1 + 14, salida + 22]], 0.6), '#ffd23f', 5.4, { skin: 0.4 }),
    // La calle hundida, el cordón y las baldosas.
    { d: pista, color: tono('#6e7688', '#5c6476', 27151, 18), tall: 4.6, bevel: 0.6, skin: 1.2 },
    { d: join(0, R(X0 - 10, Y0 - 10, x1 + 10, y1 + 10, 9), R(x1 - 10, salida - 7, 490, salida + L + 7, 0)), color: tono('#e8e0d0', '#d0c6b4', 27153, 10), tall: 4, bevel: 1.4, skin: 0.7, cast: 2 },
    { d: R(-4, -4, 484, 274, 0), color: (x, y) => { const j = Math.min(((x % 20) + 20) % 20, ((y % 20) + 20) % 20) < 1; return mixColor(hex(j ? '#c0a888' : '#e0ccaa'), hex('#caa982'), j ? 0 : 0.5 * hash(Math.floor(x / 20), Math.floor(y / 20), 27155)); }, tall: 1.6, bevel: 0.4, skin: 0.7 },
  ], { seed: 27100 });
};

// ---------------------------------------------------------------- lo demás

const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 6);
/** El sorete gigante que tapa la avenida. */
const gigante = () => model(68, 62, [
  [-1, 1].flatMap((d) => [pieza(ball(34 + d * 8, 28, 2.4, 2.8), NEGRO, 26), pieza(ball(34 + d * 8.6, 27, 5.4, 6), BLANCO, 23, { bevel: 2, shine: 0.6 })]), pieza(stick(28, 40, 40, 40, 1.4), '#4a2a18', 24),
  { d: join(3, ball(34, 9, 6, 5), ball(33, 19, 14, 8), ball(34, 32, 22, 10), ball(34, 47, 30, 12)), color: MARRON(27201), tall: 14, bevel: 8, shine: 0.5, skin: 0.6, cast: 6 },
], { seed: 27200 });
const mancha = () => model(34, 28, [{ d: join(1.6, ball(17, 14, 9, 7), ball(6, 9, 3.4, 2.6), ball(28, 8, 3, 2.4), ball(9, 22, 3.2, 2.4), ball(26, 21, 4, 3), ball(18, 4, 2.2)), color: hex('#f4f2e8'), tall: 4, bevel: 2.4, shine: 0.6, skin: 0.4, cast: 2 }], { seed: 27210 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

const COLORES = [['#e8483a', '#c8342a'], ['#5ab0e8', '#3f8fc8'], ['#f8f4ea', '#e2dac8', '#d8432f'], ['#b88ae8', '#9a6ad0', '#ffe14d'], ['#ff9ab8', '#e8708f'], ['#3a3a48', '#24242e'], ['#5ac89a', '#3fa87c', '#fff6e4'], ['#5a6ad8', '#4452b8', '#ff9a3a']];
const autos = { grua };
COLORES.forEach((c, i) => Object.assign(autos, { [`a${i}h`]: auto(c, i)(false), [`a${i}v`]: auto(c, i)(true) }));
[0, 1, 2].forEach((i) => Object.assign(autos, { [`b${i}h`]: largo(i)(false), [`b${i}v`]: largo(i)(true) }));

await generar({ script: import.meta.url, carpeta: 'atasco', pieces: { calle }, atlases: { autos, cosas: { gigante, mancha, estrella } } });
