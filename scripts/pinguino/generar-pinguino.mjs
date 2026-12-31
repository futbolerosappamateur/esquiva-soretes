// Los dibujos de «El pingüino escapista», de plastilina → public/assets/pinguino (npm run pinguino).
//
//   npm run pinguino               todo
//   npm run pinguino -- cosas      sólo ese atlas (cosas, duena) o esa pieza (plaza)
//   npm run pinguino -- --rapido   una pasada de prueba, con menos detalle
//
// El tablero son hexágonos de 30 u de ancho, con las filas cada 26 u (src/scenes/PinguinoScene.ts).
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { DUENA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const mod = (a, b) => ((a % b) + b) % b;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);
const hexagono = (x, y, r, k = 1) => poly(Array.from({ length: 6 }, (_, i) => polar(x, y, r, -Math.PI / 2 + (i * TAU) / 6)), k);

// ---------------------------------------------------------------- la plaza nevada, de arriba

const pino = (x, y, s, k) => [2, 1, 0].map((j) => gordo(poly(Array.from({ length: 14 }, (_, i) => polar(x, y - j * 2.4 * s, (i % 2 ? 0.68 : 1) * (13 - j * 4) * s, (i * TAU) / 14 + j)), 1.4), j === 2 ? '#ffffff' : ['#3f8a5a', '#4f9f6a'][(j + k) % 2], 10 + j * 5, { bevel: 3, skin: 0.8, cast: 4 }));
const copo = (x, y, r) => pieza(join(0, ...[0, 1, 2].map((k) => stick(...polar(x, y, r, (k * TAU) / 6 + 0.2), ...polar(x, y, -r, (k * TAU) / 6 + 0.2), 0.5))), BLANCO, 5, { cast: 1 });
const plaza = () => model(480, 270, [
  pino(462, 104, 1.1, 0), pino(468, 252, 1, 1), pino(372, 244, 0.8, 0),
  // El lago, con su orilla de nieve.
  ...Array.from({ length: 46 }, (_, k) => { const p = (k / 46) * 1140; const [x, y] = p < 344 ? [6 + p, 26] : p < 574 ? [354, 26 + p - 344] : p < 918 ? [354 - (p - 574), 262] : [6, 262 - (p - 918)]; return gordo(ball(x, y, 9 + 3 * Math.sin(k * 2.3), 7 + 2 * Math.sin(k * 1.7)), tono('#ffffff', '#e4eefa', 50001 + k, 8), 9, { bevel: 4, skin: 0.8, cast: 4 }); }),
  pieza(box(180, 144, 172, 116, 16), tono('#8ccdf0', '#6cb4e4', 50003, 30), 3, { bevel: 1.4, shine: 0.7 }),
  ...Array.from({ length: 16 }, (_, k) => copo(370 + mod(k * 61.8, 104), 90 + mod(k * 47.3, 150), 3 + (k % 3))),
  ...Array.from({ length: 7 }, (_, k) => pieza(ball(390 + (k % 2) * 7 + k * 5, 262 - k * 11, 2.2, 3.4), '#c4d6ec', 3, { bevel: 0.5, cast: 0 })),
  pieza(box(240, 135, 246, 141, 0), tono('#f6faff', '#dce9f8', 50004, 26), 2, { bevel: 0.2, skin: 0.9 }),
], { seed: 50000 });

// ---------------------------------------------------------------- lo que hay en cada lugar

/** El hielo (0 y 1), y el del borde, por donde se escapa. */
const hielo = (n) => () => model(32, 34, [
  pieza(linea(0.5, [8 + n * 5, 14 + n * 4], [13 + n * 4, 10 + n * 4]), BLANCO, 9, { shine: 1 }), pieza(linea(0.4, [18 - n * 5, 25 - n], [23 - n * 5, 21 - n]), BLANCO, 9, { shine: 1 }),
  gordo(hexagono(16, 17, 16, 1.6), n === 2 ? tono('#ffdf9a', '#f4c878', 50012, 10) : tono(n ? '#c4e8fa' : '#d4effc', n ? '#aedcf4' : '#bfe4f8', 50010 + n, 10), 6, { bevel: 1.8, skin: 0.2, shine: 0.7, cast: 2 }),
], { seed: 50010 + n });
/** El sorete congelado: adentro de su cubito. */
const sorete = (n) => () => {
  const s = n ? -1 : 1;
  const M = tono('#8f5630', '#6e3e1c', 50020 + n, 6);
  return model(32, 36, [
    pieza(linea(0.9, [8, 12], [8, 22]), BLANCO, 34, { shine: 1 }), pieza(ball(10.5, 8.6, 1.4), BLANCO, 34, { shine: 1 }),
    ...[-1, 1].flatMap((d) => [pieza(ball(16 + d * 3, 19.8, 1.1, 1.3), NEGRO, 33), pieza(ball(16 + d * 3, 19.4, 2.4, 2.6), BLANCO, 31)]), pieza(linea(0.8, [13.4, 25.4], [15, 24.4], [17, 25.4], [18.6, 24.4]), '#3a1a10', 32),
    gordo(join(1, ball(16 + s, 11, 2.4, 3), stick(16 + s, 10, 16 + s * 3, 7.6, 1.1)), M, 28, { bevel: 2, shine: 0.6, cast: 1 }), gordo(ball(16, 16.4, 5.8, 3.8), M, 27, { bevel: 3, shine: 0.6, cast: 1 }), gordo(ball(16, 24, 8.6, 5.4), M, 26, { bevel: 4, shine: 0.6, cast: 1 }),
    gordo(box(16, 18.4, 12.4, 13.4, 4), '#9adcf8', 14, { bevel: 4, shine: 1, skin: 0.1, cast: 5 }),
  ], { seed: 50020 + n });
};
/** El montón de nieve. */
const monton = () => model(32, 34, [
  ...[[10, 14], [19, 9.6], [21, 19]].map(([x, y]) => pieza(ball(x, y, 1), '#d4e4f8', 30)), gordo(ball(16, 12, 6.4, 5.8), '#ffffff', 26, { bevel: 4, skin: 0.9, cast: 2 }), ...[[9.6, 20], [22, 20.6], [16, 18]].map(([x, y]) => gordo(ball(x, y, 7, 6.4), '#fbfdff', 21, { bevel: 4, skin: 0.9, cast: 2 })), gordo(ball(16, 23, 13.4, 8), '#eef5fd', 15, { bevel: 5, skin: 0.9, cast: 5 }),
], { seed: 50030 });

// ---------------------------------------------------------------- el pingüino

/** `gesto`: camina, encerrado (un puchero) o fiesta (salta). Mira a la derecha. */
const pingu = (paso, gesto = 'camina') => () => {
  const [mal, fiesta] = [gesto === 'encerrado', gesto === 'fiesta'];
  const x = 18 + (gesto === 'camina' ? paso * 1.2 : 0);
  const ala = (d) => (fiesta ? [x + d * 9, 24, x + d * 15, 13 + paso] : mal ? [x + d * 9, 25, x + d * 11, 33] : [x + d * 9, 24, x + d * 14, 31 - (paso + 1) * d]);
  return model(36, 44, [
    ...[-1, 1].flatMap((d) => [pieza(ball(x + 1.4 + d * 3.8 + (mal ? 0 : 0.8), mal ? 14.6 : 13.4, 1.3, 1.7), NEGRO, 34, { shine: 1 }), pieza(ball(x + 1.4 + d * 3.8, 13.4, 3.3, 3.7), BLANCO, 31)]),
    ...(mal ? [-1, 1].map((d) => pieza(linea(0.8, [x + 1.4 + d * 2, 8.8], [x + 1.4 + d * 6.6, 10.4]), NEGRO, 35)) : []),
    gordo(poly([[x - 1.4, 16.4], [x + 5, 16.4], [x + (fiesta ? 3 : 7), 20.4], [x + 1.4, 20.8]], 1), '#ff9a2a', 36, { bevel: 1.4, shine: 0.6, cast: 2 }), ...[-1, 1].map((d) => pieza(ball(x + 1.4 + d * 7.4, 18, 1.9, 1.4), '#ff9ab0', 31)),
    gordo(join(1, box(x, 23, 9, 1.9, 1.8), stick(x - 6, 23, x - 9 - paso, 30, 1.8)), (px, y) => hex(mod(px * 0.8 + y, 4.4) < 2.2 ? '#e8432f' : '#ffffff'), 33, { bevel: 1.4, skin: 0.8, cast: 2 }),
    ...[-1, 1].map((d) => gordo(linea(2.7, ala(d).slice(0, 2), ala(d).slice(2)), '#2f3448', d > 0 ? 30 : 20, { bevel: 2, cast: 2 })),
    gordo(ball(x + 1, 30.4, 7.6, 8.6), '#fafcff', 26, { bevel: 4, cast: 0 }), ...[-1, 1].map((d) => gordo(ball(x + 1 + d * 5 + (gesto === 'camina' ? d * paso * 0.8 : 0), 40 - (gesto === 'camina' && d === paso ? 1.8 : 0), 4.8, 2.4), '#ff9a2a', 17, { bevel: 1.6, cast: 2 })),
    gordo(join(3, ball(x, 29.6, 10.6, 11), ball(x + 0.6, 14, 9.6, 9)), '#3a4058', 22, { bevel: 7, shine: 0.7, cast: 5 }),
  ], { seed: 50040 });
};

// ---------------------------------------------------------------- los carteles

const lupita = () => model(30, 30, [pieza(ball(10, 9, 2, 1.4), BLANCO, 12), gordo(cut(ball(13, 13, 9), ball(13, 13, 6.4)), ORO, 10, { bevel: 1.4, shine: 0.8 }), pieza(ball(13, 13, 7), '#bfe8f8', 7, { shine: 1 }), gordo(stick(20, 20, 26, 26, 2.4), '#a85a2c', 8, { bevel: 1.6 })], { seed: 50060 });
const anillo = (color, s) => () => model(36, 38, [gordo(cut(hexagono(18, 19, 17, 1.6), hexagono(18, 19, 13.4, 1.2)), color, 8, { bevel: 1.4, shine: 0.7, cast: 2 })], { seed: s });
const carita = () => model(20, 20, [...[-1, 1].flatMap((d) => [pieza(ball(10 + d * 2.8, 8.8, 1, 1.3), NEGRO, 16), pieza(ball(10 + d * 2.8, 8.6, 2.4, 2.7), BLANCO, 13)]), gordo(poly([[7.8, 11], [12.2, 11], [10, 14.4]], 0.6), '#ff9a2a', 17, { bevel: 1 }), gordo(ball(10, 10, 8.4), '#3a4058', 9, { bevel: 4, shine: 0.7, cast: 2 })], { seed: 50063 });

const cosas = {
  hielo0: hielo(0), hielo1: hielo(1), borde: hielo(2), sorete0: sorete(0), sorete1: sorete(1), monton,
  pingu0: pingu(-1), pingu1: pingu(1), quieto: pingu(0), encerrado0: pingu(0, 'encerrado'), encerrado1: pingu(0.6, 'encerrado'), fiesta0: pingu(-1, 'fiesta'), fiesta1: pingu(1, 'fiesta'),
  cursor: anillo('#ffe14d', 50061), ayuda: anillo('#ff2a6a', 50062), lupita, carita,
  polvo: () => model(12, 12, [gordo(ball(6, 6, 4.4, 4), '#ffffff', 4, { bevel: 2, cast: 0 })], { seed: 50070 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'pinguino', pieces: { plaza }, atlases: { cosas, duena: suelto(104, 136, 44)(DUENA) } });
