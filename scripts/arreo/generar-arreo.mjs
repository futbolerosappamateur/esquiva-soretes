// Los dibujos del arreo de la facultad, de plastilina → public/assets/arreo (npm run arreo).
//
//   npm run arreo                 todo
//   npm run arreo -- rodeo        sólo ese atlas (rodeo, perra, jefa, cosas) o esa pieza (campo)
//   npm run arreo -- --rapido     una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { JEFA, OVEJERA, RODEO } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);
const mod = (a, b) => ((a % b) + b) % b;
const MARRON = (s) => tono('#8a5a30', '#6a4020', s, 4);
/** Un poste y los alambres (de madera) entre dos puntos. */
const cerco = (puntos, seed, tall = 20) => [
  ...puntos.map(([x, y], i) => gordo(R(x - 2.6, y - 15, x + 2.6, y + 3, 1.4), tono('#b87a44', '#96602f', seed + i, 4), tall + 3, { bevel: 2, cast: 5 })),
  ...puntos.slice(1).flatMap(([x, y], i) => [-11, -4].map((d) => gordo(linea(1.6, [puntos[i][0], puntos[i][1] + d], [x, y + d]), '#cf9258', tall, { bevel: 1.4, cast: 5 }))),
];

const cosas = {
  // Lo que dejan las vacas, con sus ojitos.
  sorete: () => model(28, 22, [
    ...[-1, 1].flatMap((d) => [pieza(ball(14.4 + d * 3, 10.4, 0.9, 1.2), NEGRO, 22), pieza(ball(14 + d * 3.2, 10, 2.2, 2.4), BLANCO, 19)]), pieza(linea(0.7, [11.4, 14.6], [14, 15.8], [16.6, 14.6]), '#3a2010', 20),
    { d: join(1.6, ball(14.4, 3.6, 2, 2), ball(13.6, 6.6, 5, 3), ball(14, 11, 8.6, 4), ball(14, 16, 12, 4.4)), color: MARRON(35618), tall: 11, bevel: 4, shine: 0.6, skin: 0.5, cast: 3 },
  ], { seed: 35618 }),
  mancha: () => model(44, 24, [gordo(join(2, ball(22, 12, 13, 6), ball(7, 14, 4, 2.4), ball(38, 9, 4, 2.4), ball(31, 19, 5, 2.4), ball(12, 5, 3, 2)), MARRON(35620), 2.4, { bevel: 2, cast: 1 })], { seed: 35620 }),
  guau: () => model(34, 40, [0, 1, 2].map((k) => gordo(linea(1.7, ...Array.from({ length: 7 }, (_, i) => polar(2, 20, 9 + k * 9, -0.62 + i * 0.207))), ORO, 6, { bevel: 1.6 })), { seed: 35622 }),
  vaquita: () => model(18, 16, [
    ...[-3, 3].map((d) => pieza(ball(9 + d, 6.4, 1, 1.3), NEGRO, 16)), ...[-1.6, 1.6].map((d) => pieza(ball(9 + d, 11.6, 0.7, 0.9), '#a84a6a', 16)), gordo(ball(9, 11.6, 5, 3), '#ffb0bc', 11, { bevel: 2 }), pieza(ball(5.8, 6, 2.6, 3), '#3a3440', 12), gordo(ball(9, 7.4, 5.4, 5.4), '#fffaf2', 7), ...[-1, 1].flatMap((d) => [gordo(ball(9 + d * 6.8, 5.6, 2, 1.3), d < 0 ? '#3a3440' : '#fffaf2', 5, { bevel: 1 }), pieza(stick(9 + d * 3, 3, 9 + d * 4.4, 0.8, 0.9), '#e8d0a0', 5)]),
  ], { seed: 35624 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

/** El potrero de la facultad, con la manga y el corral. Los bordes son los de src/arreo/arreoTuning.ts. */
const copa = (x, y, r, i) => [...[[-0.5, 0.1], [0.5, 0.12], [0, -0.42], [-0.2, 0.4], [0.3, 0.42]].map(([a, b], k) => gordo(ball(x + a * r, y + b * r, r * 0.56, r * 0.5), tono('#5fae4a', '#4a9440', 35640 + i * 7 + k, 5), 9 + k, { bevel: 5, cast: 4 })), gordo(R(x - 2.4, y + r * 0.5, x + 2.4, 76, 1), '#8a5a34', 6)];
const campo = () => model(480, 270, [
  // La manga, y los costados de la tranquera.
  cerco([[388, 143], [362, 128], [334, 111], [306, 94]], 35650, 22), cerco([[388, 215], [362, 230], [334, 246], [306, 262]], 35660, 26),
  cerco([[388, 143], [388, 118], [388, 94]], 35670, 21), cerco([[388, 262], [388, 238], [388, 215]], 35680, 27), cerco([[388, 94], [420, 94], [452, 94], [484, 94]], 35690, 20),
  // La tranquera, abierta contra el alambrado.
  ...[[-13, 0], [-7, 0], [-1, 0]].map(([d]) => gordo(linea(1.5, [392, 215 + d], [430, 226 + d]), '#fff3d4', 28, { bevel: 1.4, cast: 5 })), gordo(linea(1.5, [393, 214], [429, 214]), '#fff3d4', 29, { bevel: 1.2 }),
  // El fardo y el bebedero del corral.
  { d: R(442, 236, 476, 258, 4), color: (x, y) => mixColor(hex('#f0cc60'), hex('#cf9c34'), mod(x * 0.5 + y, 4) < 1.2 ? 0.8 : 0.1), tall: 24, bevel: 4, skin: 1, cast: 5 }, ...[451, 467].map((x) => pieza(R(x - 0.8, 236, x + 0.8, 258, 0), '#c8432f', 30)),
  // El alambrado del fondo.
  cerco(Array.from({ length: 11 }, (_, i) => [-4 + i * 31, 90]), 35700, 16),
  // El galpón, los silos, los árboles y la huerta, allá atrás.
  gordo(poly([[36, 34], [64, 12], [92, 34]], 1), '#c83a2f', 11, { cast: 4 }), pieza(R(54, 48, 74, 76, 1), '#fff3d4', 13), pieza(linea(1, [55, 49], [73, 75]), '#c83a2f', 15), pieza(linea(1, [73, 49], [55, 75]), '#c83a2f', 15), pieza(R(59, 26, 69, 36, 1), '#fff3d4', 14), gordo(R(42, 32, 86, 78, 1), '#e0503f', 8, { cast: 5 }),
  ...[[104, 12], [122, 22]].flatMap(([x, y], i) => [gordo(ball(x, y + 4, 8.6, 6), '#e8eef6', 9 - i, { shine: 0.7 }), gordo(R(x - 8, y + 4, x + 8, 78, 1), '#c4d0de', 7 - i, { bevel: 5, shine: 0.6 })]),
  ...[[14, 40, 22], [160, 44, 22], [196, 36, 26], [330, 38, 25], [372, 44, 22], [466, 34, 28]].flatMap(([x, y, r], i) => copa(x, y, r, i)),
  ...Array.from({ length: 4 }, (_, q) => Array.from({ length: 9 }, (_, k) => gordo(ball(226 + k * 9 + q * 2, 50 + q * 8, 3.6, 2.6), (k + q) % 4 ? '#7ac858' : '#ff8a2a', 7 + q, { bevel: 2, cast: 2 }))), pieza(R(218, 44, 312, 80, 2), tono('#a87040', '#8a5830', 35710, 6), 4, { cast: 1 }),
  gordo(ball(424, 72, 40, 20), '#6fb852', 3.5, { bevel: 6 }), gordo(ball(270, 62, 90, 34), '#7cc45c', 2.6, { bevel: 8 }), gordo(ball(60, 66, 100, 34), '#74bc56', 2.4, { bevel: 8 }),
  ...[[148, 12, 12], [312, 18, 10], [420, 12, 13]].flatMap(([x, y, r]) => [gordo(join(3, ball(x, y, r, r * 0.42), ball(x - r * 0.5, y + 2, r * 0.6, r * 0.3), ball(x + r * 0.5, y + 2, r * 0.7, r * 0.3)), '#fdfdff', 3, { bevel: 3 })]),
  gordo(R(-6, 58, 486, 90, 0), '#74bc56', 2, { bevel: 1, cast: 1 }), pieza(R(-6, -6, 486, 64, 0), (x, y) => mixColor(hex('#8accf0'), hex('#d4f0fa'), clamp(y / 56)), 1, { bevel: 0.3, skin: 0.6 }),
  // Las matas de trébol y las flores del potrero.
  ...Array.from({ length: 46 }, (_, k) => { const x = 8 + ((k * 83) % 372); const y = 100 + ((k * 57) % 164); return k % 3 ? gordo(join(0.6, ball(x - 2, y, 2, 1.4), ball(x + 2, y, 2, 1.4), ball(x, y - 2, 2, 1.6)), '#6cbc4a', 5.4, { bevel: 1.4, cast: 1 }) : [pieza(ball(x, y, 0.9), ORO, 7), pieza(join(0, ...[0, 1, 2, 3, 4].map((i) => ball(...polar(x, y, 1.7, (i * TAU) / 5), 1.1))), k % 2 ? BLANCO : '#ffb8cc', 6)]; }),
  // El piso: el pasto del potrero, y la tierra del corral.
  pieza(join(6, R(388, 86, 486, 276, 0), ball(390, 179, 22, 33)), tono('#d8a870', '#c08c54', 35712, 12), 4.6, { bevel: 1.2, skin: 0.9 }),
  pieza(R(-6, 78, 486, 276, 0), (x, y) => mixColor(hex('#7cc850'), hex('#94d85e'), clamp(0.5 + fbm(x, y, 26, 3, 35714) * 0.9 + (mod(Math.floor(y / 24), 2) ? 0.14 : 0))), 4, { bevel: 0.4, skin: 0.8 }),
], { seed: 35600 });

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'arreo', pieces: { campo }, atlases: { cosas, rodeo: suelto(66, 50, 30)(RODEO), perra: suelto(44, 34, 20)(OVEJERA), jefa: suelto(66, 80, 30)(JEFA) } });
