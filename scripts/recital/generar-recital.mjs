// Los dibujos de «La prueba de sonido», de plastilina → public/assets/recital (npm run recital).
//
//   npm run recital               todo
//   npm run recital -- cosas      sólo ese atlas (cosas, banda) o esa pieza (escenario, publico)
//   npm run recital -- --rapido   una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { BANDA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO, PLATA] = ['#2b2730', '#ffffff', '#ffcf3a', '#c8d0dc'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);
const carita = (x, y, s, tall, col = NEGRO) => [[-1, 1].map((d) => pieza(ball(x + d * 3.2 * s, y, 1.1 * s, 1.5 * s), col, tall)), pieza(linea(0.6 * s, [x - 2 * s, y + 3 * s], [x, y + 4 * s], [x + 2 * s, y + 3 * s]), col, tall)];

// ---------------------------------------------------------------- las cosas (las cajas: 36 × 17)

const caja = (i) => () => model(36, 18, [
  i === 0 ? [pieza(linea(0.8, [26, 12.6], [26, 6.6], [23.6, 8.6]), '#8a4b1e', 14), pieza(linea(0.8, [26, 6.6], [28.4, 8.6]), '#8a4b1e', 14)] : i === 1 ? [pieza(ball(25, 11.4, 2, 1.6), '#8a4b1e', 14), pieza(linea(0.8, [26.6, 11], [26.6, 5.4], [29, 6.6]), '#8a4b1e', 14)] : carita(26, 7.8, 0.9, 14, '#6a3814'),
  gordo(box(11, 9, 2.6, 8, 0.4), ['#ffe08a', '#a8e0ff', '#ffb0c8'][i], 11, { bevel: 0.8, cast: 1 }), gordo(box(18, 9, 17.2, 8, 1.6), tono(['#c88a4a', '#d09654', '#c08040'][i], '#e0ac6c', 67400 + i, 7), 8, { bevel: 2, skin: 0.5, cast: 2 }),
], { seed: 67400 + i });
const baul = (abierto) => () => model(36, 18, [
  [[4, 4], [32, 4], [4, 14], [32, 14]].map(([x, y]) => gordo(ball(x, y, 2.5), PLATA, 15, { bevel: 1.4, shine: 1, cast: 1 })), abierto ? [pieza(linea(0.9, [12, 1.6], [16, 7], [13.6, 10], [19, 16.6]), '#140e1c', 16), pieza(linea(0.7, [16, 7], [22, 5]), '#140e1c', 16)] : [],
  gordo(box(18, 9, 3.4, 2.4, 0.6), ORO, 14, { bevel: 1, shine: 1, cast: 1 }), [3.2, 14.8].map((y) => gordo(box(18, y, 15, 1.2, 0.4), PLATA, 12, { bevel: 0.8, shine: 1, cast: 1 })),
  gordo(box(18, 9, 17.2, 8, 1.6), tono(abierto ? '#5a4a8a' : '#4a3a7a', '#6a58a4', 67410, 7), 9, { bevel: 2, shine: 0.6, cast: 2 }),
], { seed: 67410 + (abierto ? 1 : 0) });
const mastil = (sucia) => () => model(82, 24, [
  sucia ? [[30, 8, 5], [44, 11, 6], [22, 15, 4], [56, 10, 3.4]].map(([x, y, r]) => gordo(ball(x, y, r, r * 0.66), '#6e4022', 24, { bevel: 2, shine: 0.7 })) : [],
  // El mástil, con sus trastes y la cabeza.
  [0, 1, 2, 3, 4].map((k) => pieza(box(46 + k * 4.6, 12, 0.4, 2.3, 0), PLATA, 19)), [11.2, 12.8].map((y) => pieza(stick(14, y, 74, y, 0.3), '#fff8e0', 21)), gordo(stick(36, 12, 70, 12, 2.5), '#a8642e', 17, { bevel: 1.4 }),
  gordo(box(75, 12, 5.4, 4, 1.6), '#e8322f', 18, { bevel: 1.6, shine: 0.8 }), [72, 75.4, 78.6].map((x) => [-1, 1].map((d) => gordo(ball(x, 12 + d * 5, 1.3), PLATA, 16, { bevel: 0.8, shine: 1 }))),
  [16, 26].map((x) => gordo(box(x, 12, 1.5, 4, 0.5), NEGRO, 20, { bevel: 0.6 })), gordo(ball(22, 12.4, 11, 6), '#fff4dc', 16, { bevel: 1, cast: 1 }),
  gordo(join(4, ball(13, 12, 11, 10.4), ball(28, 12, 9, 8), stick(28, 7, 38, 3.4, 2.4), stick(28, 17, 37, 20.4, 2.4)), tono('#d8281f', '#f4503a', 67420, 8), 12, { bevel: 4, shine: 0.9, cast: 4 }),
], { seed: 67420 });
const cosas = {
  caja0: caja(0), caja1: caja(1), caja2: caja(2), baul: baul(false), 'baul-abierto': baul(true),
  bombo: () => model(36, 18, [carita(18, 6.8, 1, 15), gordo(ball(18, 9, 12.4, 6.2), '#fff6e4', 12, { bevel: 2, cast: 1 }), gordo(ball(18, 9, 17, 8.4), ORO, 9, { bevel: 2, shine: 0.9 }), Array.from({ length: 8 }, (_, k) => pieza(ball(18 + 14.8 * Math.cos((k * TAU) / 8), 9 + 7.3 * Math.sin((k * TAU) / 8), 0.9), '#e8432f', 14))], { seed: 67430 }),
  guitarra: mastil(false), 'guitarra-sucia': mastil(true),
  pua: () => model(14, 14, [pieza(linea(0.8, [7.8, 3.6], [6, 7], [8, 7], [6.2, 10.4]), '#c8501a', 11), gordo(poly([[2, 2.6], [12, 2.6], [7, 12.4]], 1.6), '#ffe14d', 7, { bevel: 2, shine: 1, cast: 2 })], { seed: 67431 }),
  moneda: () => model(17, 17, [pieza(ball(7, 11, 1.7, 1.4), '#b8700a', 12), pieza(linea(0.8, [8.4, 10.8], [8.4, 5.4], [11, 6.6]), '#b8700a', 12), gordo(ball(8.5, 8.5, 5.8), '#ffe26a', 10, { bevel: 1, shine: 0.9, cast: 0 }), gordo(ball(8.5, 8.5, 7.6), '#f4b020', 7, { bevel: 2, shine: 0.9 })], { seed: 67432 }),
  sorete: () => model(22, 22, [[-1, 1].map((d) => [pieza(ball(11 + d * 3, 12, 1, 1.3), NEGRO, 24), pieza(ball(11 + d * 3, 12, 2, 2.4), BLANCO, 22)]), pieza(linea(0.6, [9, 16.4], [11, 17.2], [13, 16.4]), '#3a1a10', 24), gordo(ball(11.4, 4, 2, 2.4), '#8a5630', 18, { bevel: 1.6, shine: 0.6 }), gordo(ball(11, 7.8, 4.8, 3), '#84502c', 17, { bevel: 2, shine: 0.6 }), gordo(ball(11, 12.4, 7, 3.8), '#7e4a28', 16, { bevel: 2.4, shine: 0.6 }), gordo(ball(11, 17, 9.2, 4), '#724020', 15, { bevel: 2.6, shine: 0.6 })], { seed: 67433 }),
  eco: () => model(22, 20, [[1, 2].map((k) => pieza(linea(0.8, ...Array.from({ length: 5 }, (_, i) => polar(9, 10, 5 + k * 3, -0.7 + i * 0.35))), '#8ad8ff', 14)), gordo(ball(6.4, 12.8, 2.2), '#8a94b0', 14, { bevel: 1 }), gordo(ball(6.4, 12.8, 3.8), NEGRO, 12, { bevel: 1 }), gordo(ball(6.4, 5.6, 2), NEGRO, 12, { bevel: 0.8 }), gordo(box(6.4, 10, 5.4, 9, 1.6), '#3f8af0', 9, { bevel: 2, shine: 0.7 })], { seed: 67434 }),
  pedazo: () => model(9, 7, [gordo(poly([[0.8, 1.4], [7.6, 0.8], [8.2, 5], [3, 6.2]], 0.5), '#d8a05c', 5, { bevel: 1.2 })], { seed: 67435 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

// ---------------------------------------------------------------- el escenario

const parlante = (x, y, w, h, c, i) => [
  carita(x, y + h * 0.14, w * 0.062, 34, BLANCO), gordo(ball(x, y + h * 0.2, w * 0.28), '#4a4460', 30, { bevel: 3, shine: 0.7 }), gordo(ball(x, y + h * 0.2, w * 0.38), '#201a2c', 27, { bevel: 2 }), gordo(ball(x, y - h * 0.28, w * 0.13), '#5a5474', 30, { bevel: 2, shine: 0.7 }), gordo(ball(x, y - h * 0.28, w * 0.2), '#201a2c', 27, { bevel: 1.4 }),
  gordo(box(x, y, w / 2, h / 2, 4), tono(c, mixHex(c), 67440 + i, 10), 20, { bevel: 4, cast: 6, shine: 0.4 }),
];
function mixHex(c) { const [r, g, b] = hex(c); const t = (v) => Math.round((v + (1 - v) * 0.22) * 255).toString(16).padStart(2, '0'); return `#${t(r)}${t(g)}${t(b)}`; }
const reflector = (x, y, d, color) => [gordo(ball(x + d * 4, y + 9, 5, 4), '#fff8d0', 34, { bevel: 2, shine: 1 }), gordo(join(1, box(x + d * 1.6, y + 3, 5.4, 6.4, 2)), color, 32, { bevel: 2.4, shine: 0.6 }), gordo(stick(x, y - 6, x, y, 1.2), '#8a90a4', 30, { bevel: 0.8 })];
const haz = (x, d, color) => ({ d: poly([[x - 5, 40], [x + 5, 40], [x + d * 60 + 26, 128], [x + d * 60 - 26, 128]], 2), color: hex(color), tall: 2.2, bevel: 2, skin: 0, flat: true });
const escenario = () => model(480, 270, [
  // Las torres de parlantes de los costados.
  [39, 441].map((x, j) => [parlante(x, 64, 66, 72, j ? '#3f6ad8' : '#d8403a', j), parlante(x, 139, 70, 74, j ? '#3a5ec4' : '#c43a34', j + 2), parlante(x, 217, 74, 78, j ? '#3454b0' : '#b0342e', j + 4)]),
  // El techo de hierro con los reflectores.
  Array.from({ length: 13 }, (_, k) => gordo(stick(84 + k * 26, 28, 97 + k * 26, 36, 1), '#a0a8bc', 26, { bevel: 0.8, shine: 0.8 })), [27, 37].map((y) => gordo(stick(78, y, 402, y, 1.5), '#c0c8d8', 28, { bevel: 1, shine: 0.9, cast: 4 })),
  [[108, 1, '#e8432f'], [174, 1, '#ffcf3a'], [306, -1, '#3fa87a'], [372, -1, '#4f9af0']].map(([x, d, c]) => reflector(x, 42, d, c)),
  // El piso de tablas, que viene para adelante.
  Array.from({ length: 15 }, (_, k) => { const a = 240 + (k - 7) * 23; const b = 240 + (k - 7) * 34; return pieza(stick(a, 133, b, 270, 0.7), '#8a5428', 12); }), [150, 176, 210].map((y, k) => Array.from({ length: 6 }, (_, i) => pieza(ball(110 + i * 52 + k * 17, y, 1), '#7a481f', 12))),
  gordo(box(240, 131, 166, 3, 1), '#f0c080', 15, { bevel: 1.4, cast: 2 }), gordo(box(240, 202, 166, 72, 0), (x, y) => mixColor(hex('#c88a4a'), hex('#e0a862'), clamp((y - 130) / 130 + 0.3 * fbm(x, y * 3, 9, 3, 67450))), 10, { bevel: 1, cast: 0, shine: 0.2 }),
  // El telón y las luces.
  [[108, 1, '#ffb0a0'], [174, 1, '#fff0a0'], [306, -1, '#a8f0c0'], [372, -1, '#a8d0ff']].map(([x, d, c]) => haz(x, d * 0.5, c)),
  gordo(estrella5(240, 86, 40), tono('#ffc83a', '#ffe06a', 67451, 10), 5, { bevel: 4, shine: 0.6 }),
  Array.from({ length: 17 }, (_, k) => gordo(box(84 + k * 19.6, 84, 9.6, 56, 5), tono(k % 2 ? '#5a2a8a' : '#6a36a0', k % 2 ? '#7a44b0' : '#8a54c4', 67460 + k, 12), 2.4, { bevel: 5, cast: 1 })),
  pieza(box(240, 135, 244, 140, 0), '#2a1a44', 1),
], { seed: 67452 });

const [PIELES, PELOS, ROPAS] = [['#f4c8a0', '#b87850', '#8a5234', '#f8d0b0', '#e0a878'], ['#3a1f14', '#e8b84a', '#181010', '#f04a8a', '#4ac0a0'], ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a']];
/** El público, de espaldas: cabecitas, manos en alto y algún cartel. */
const publico = () => model(480, 40, [
  [[96, 'B'], [330, 'C']].map(([x, c]) => [gordo(estrella5(x, 8, 6), c === 'B' ? '#ff5a8a' : '#4f9af0', 24, { bevel: 1.4 }), gordo(box(x, 8, 11, 7, 1.6), BLANCO, 21, { bevel: 1.4 }), gordo(stick(x, 14, x, 36, 1), '#a8642e', 18, { bevel: 0.6 })]),
  Array.from({ length: 21 }, (_, i) => { const x = 10 + i * 23 + ((i * 7) % 5); const y = 20 + ((i * 11) % 5); const piel = PIELES[(i * 3) % 5]; return [
    gordo(ball(x, y, 7.6, 7.4), PELOS[(i * 2) % 5], 19, { bevel: 3, shine: 0.3 }), [-1, 1].map((d) => gordo(ball(x + d * 7.4, y + 1.4, 1.8, 2.2), piel, 17, { bevel: 1 })),
    i % 3 === 1 ? [-1, 1].map((d) => [gordo(ball(x + d * 10, y - 12, 2.5), piel, 17, { bevel: 1.2 }), gordo(stick(x + d * 9, y + 13, x + d * 10, y - 9, 2.2), ROPAS[i % 6], 14, { bevel: 1.2 })]) : [],
    gordo(ball(x, y + 16, 11, 9), ROPAS[i % 6], 15, { bevel: 3 }),
  ]; }),
], { seed: 67470 });

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'recital', pieces: { escenario, publico }, atlases: { cosas, banda: suelto(84, 76, 36)(BANDA) } });
