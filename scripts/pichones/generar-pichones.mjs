// Los dibujos de «Los pichones saltarines», de plastilina → public/assets/pichones (npm run pichones).
//
//   npm run pichones               todo
//   npm run pichones -- cosas      sólo ese atlas (cosas, ellos) o esa pieza (valle)
//   npm run pichones -- --rapido   una pasada de prueba, con menos detalle
//
// Se ve de costado; las medidas del valle son las de src/pichones/pichonesTuning.ts.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { ELLOS } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const mod = (a, b) => ((a % b) + b) % b;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, HUESO] = ['#2b2730', '#ffffff', '#fff4dc'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- el valle

const helecho = (x, y, k, i) => Array.from({ length: 5 }, (_, j) => { const d = (j - 2) / 2; return gordo(join(0.6, stick(x, y, x + d * 13 * k, y - (20 - 7 * Math.abs(d)) * k, 1.5 * k), ...[0.4, 0.65, 0.9].map((t) => stick(x + d * 13 * k * t - 4 * k, y - (20 - 7 * Math.abs(d)) * k * t - 2 * k, x + d * 13 * k * t + 4 * k, y - (20 - 7 * Math.abs(d)) * k * t, 1.3 * k))), ['#4f9f3a', '#6fc04a', '#3f8a4a'][(i + j) % 3], 26, { bevel: 1.2, cast: 3 }); });
const risco = (puntos, s) => gordo(poly(puntos, 7), (x, y) => mixColor(hex('#c88a5a'), hex('#96603c'), clamp(0.5 + 0.35 * Math.sin(y * 0.2 + Math.sin(x * 0.08) * 1.4) + fbm(x, y, 12, 3, s) * 0.4)), 18, { bevel: 8, skin: 1, cast: 9 });
const valle = () => model(480, 270, [
  helecho(26, 252, 1.1, 0), helecho(466, 250, 1, 1), helecho(112, 264, 0.8, 2), helecho(388, 266, 0.8, 0),
  // Los dos riscos, con pasto arriba: del de la izquierda saltan, en el de la derecha está el nido.
  ...[[12, 98], [34, 96], [58, 98], [78, 100]].map(([x, y]) => gordo(ball(x, y, 14, 5), '#7acb54', 22, { bevel: 3, skin: 0.8 })), risco([[-20, 98], [84, 98], [90, 112], [76, 140], [84, 176], [72, 212], [80, 244], [-20, 250]], 52001),
  ...[[404, 134], [428, 132], [452, 133], [474, 132]].map(([x, y]) => gordo(ball(x, y, 14, 5), '#7acb54', 22, { bevel: 3, skin: 0.8 })), risco([[394, 134], [500, 134], [500, 250], [402, 246], [410, 212], [396, 180], [404, 156]], 52002),
  // El piso, con las tres cruces de tiza.
  ...[150, 240, 330].flatMap((x) => [pieza(linea(1.6, [x - 9, 238], [x + 9, 246]), '#fff8e0', 9, { cast: 0 }), pieza(linea(1.6, [x + 9, 238], [x - 9, 246]), '#fff8e0', 9, { cast: 0 })]),
  ...Array.from({ length: 22 }, (_, k) => pieza(ball(90 + mod(k * 61.8, 300), 234 + mod(k * 17.3, 34), 2 + (k % 3), 1.2 + (k % 3) * 0.5), k % 2 ? '#c89858' : '#f0cc90', 8)), gordo(box(240, 254, 250, 28, 3), tono('#e4b878', '#d0a062', 52003, 18), 7, { bevel: 2, skin: 0.8, cast: 4 }),
  // Lejos: el volcán, los cerros y las nubes.
  ...[[250, 74, 7], [262, 62, 9], [280, 50, 11], [302, 42, 8]].map(([x, y, r]) => gordo(ball(x, y, r * 1.2, r), '#f0e4e4', 6, { bevel: 3 })), gordo(join(1, poly([[222, 96], [262, 96], [256, 108], [246, 104], [240, 116], [232, 102]], 2)), '#ff7a3a', 6, { shine: 0.8 }), gordo(poly([[150, 236], [222, 94], [262, 94], [338, 236]], 4), tono('#a87a8a', '#8a6078', 52004, 20), 5, { bevel: 5, skin: 0.6 }),
  gordo(join(12, ball(120, 236, 70, 44), ball(360, 238, 80, 52)), tono('#8ac070', '#74aa60', 52005, 20), 4, { bevel: 6, skin: 0.6 }), ...[[140, 40, 15], [160, 34, 18], [182, 42, 14], [376, 62, 13], [394, 56, 16], [414, 64, 12]].map(([x, y, r]) => gordo(ball(x, y, r * 1.2, r * 0.74), BLANCO, 4, { bevel: 4, skin: 0.6 })),
  pieza(box(240, 135, 246, 141, 0), (x, y) => mixColor(hex('#8ad4f4'), hex('#ffe4b8'), clamp(y / 230 + fbm(x, y, 30, 2, 52006) * 0.12)), 1, { bevel: 0.2, skin: 0.7 }),
], { seed: 52000 });

// ---------------------------------------------------------------- la cama elástica

/** `hunde`: lo que baja en el medio cuando alguien rebota. */
const lona = (hunde) => () => {
  const y = (x) => 9 + hunde * (1 - ((x - 38) / 34) ** 2);
  const linea2 = (dy, r) => linea(r, ...Array.from({ length: 13 }, (_, k) => [5 + k * 5.5, y(5 + k * 5.5) + dy]));
  return model(76, 30, [
    ...[6, 70].map((x) => gordo(ball(x, 9, 4), HUESO, 18, { bevel: 2, shine: 0.6 })), pieza(linea2(-2.4, 1), '#ffd0dc', 16, { cast: 0 }), gordo(linea2(0, 3.4), (x) => hex(mod(x, 11) < 5.5 ? '#ff5a8a' : '#ffe08a'), 13, { bevel: 2, skin: 0.6, cast: 3 }),
    ...Array.from({ length: 9 }, (_, k) => pieza(stick(10 + k * 7, y(10 + k * 7) + 2, 9 + k * 7.2, y(10 + k * 7) + 8 - hunde * 0.2, 0.7), '#a86a3a', 8)),
  ], { seed: 52010 + hunde });
};

// ---------------------------------------------------------------- los pterodáctilos

const COLOR = { pichon: ['#8a6ae0', '#c8b4fa', '#6a4ac0'], gordo: ['#4fa8d8', '#c0e8f8', '#2f7cae'], rapido: ['#ff8a4a', '#ffd8a8', '#d85a24'] };
/** Un pichón: `ala`, arriba (1) o abajo (-1); miran a la derecha. */
const pichon = (clase, ala, cara = 'feliz') => () => {
  const [c, panza, borde] = COLOR[clase];
  const [rx, ry] = { pichon: [8.4, 8.8], gordo: [11.4, 10.6], rapido: [7, 7.8] }[clase];
  const [x, y] = [22, 25];
  return model(46, 44, [
    ...[-1, 1].flatMap((d) => [pieza(ball(x + 4.4 + d * 3.4 + 0.7, y - 11.6, 1.4, 1.8), NEGRO, 34), pieza(ball(x + 4.4 + d * 3.4, y - 12, 3.3, 3.7), BLANCO, 31)]),
    cara === 'feliz' ? gordo(poly([[x + 6, y - 9.6], [x + 18, y - 7.4], [x + 7, y - 4.6]], 1), '#ffb03a', 33, { bevel: 1.4, shine: 0.6, cast: 1 }) : [gordo(poly([[x + 6, y - 10], [x + 17, y - 11.4], [x + 8, y - 6.6]], 1), '#ffb03a', 33, { bevel: 1.2, cast: 1 }), gordo(poly([[x + 6, y - 6.6], [x + 15, y - 3.4], [x + 6, y - 3]], 1), '#ffb03a', 32, { bevel: 1.2, cast: 1 })],
    // El pañal de cáscara de huevo.
    gordo(poly([[x - rx, y + 2], [x - rx * 0.5, y + 4.6], [x, y + 1.6], [x + rx * 0.5, y + 4.6], [x + rx, y + 2], [x + rx * 0.7, y + ry], [x - rx * 0.7, y + ry]], 1.6), HUESO, 30, { bevel: 2, shine: 0.5, cast: 2 }), pieza(ball(x - rx * 0.4, y + 6.6, 1.4), '#5ab894', 32), pieza(ball(x + rx * 0.5, y + 7.4, 1.1), '#5ab894', 32),
    gordo(ball(x + 2, y, rx * 0.66, ry * 0.7), panza, 27, { bevel: 2, cast: 0 }), gordo(join(1, ball(x + 3, y - 9.6, 7.4, 6.6), stick(x, y - 14, x - 7, y - 19.4, 2.2)), c, 28, { bevel: 4, shine: 0.4 }), gordo(ball(x, y, rx, ry), c, 25, { bevel: 5, shine: 0.4 }),
    ...[-1, 1].map((d) => gordo(poly([[x + d * rx * 0.6, y - 4], [x + d * (rx + 11), y - 4 - ala * 12], [x + d * (rx + 8), y - ala * 5 + 1], [x + d * (rx + 4), y + 1 - ala], [x + d * rx * 0.6, y + 4]], 1), borde, d > 0 ? 24 : 18, { bevel: 2, skin: 0.5, cast: 3 })), ...[-3, 4].map((d) => gordo(stick(x + d, y + ry - 1, x + d + 1, y + ry + 4, 1.3), '#ffb03a', 22, { bevel: 0.9, cast: 1 })),
  ], { seed: 52020 + ala + rx });
};
/** La mamá, al lado del nido. */
const mama = (ala) => () => model(84, 74, [
  ...[-1, 1].flatMap((d) => [pieza(ball(34 + d * 6.4 - 1, 23, 2.4, 3), NEGRO, 34), pieza(ball(34 + d * 6.4, 22.4, 5.6, 6.2), BLANCO, 31), ...[-1, 0, 1].map((k) => pieza(stick(34 + d * 6.4 + k * 3, 17, 34 + d * 6.4 + k * 4.4, 13.6, 0.7), NEGRO, 32))]), gordo(poly([[28, 28], [40, 28], [30, 44]], 1.4), '#ffb03a', 36, { bevel: 2, shine: 0.6 }), ...[-1, 1].map((d) => pieza(ball(34 + d * 13, 30, 3, 2), '#ff9ac0', 32)),
  gordo(ball(35, 54, 12, 14), '#f8c0dc', 26, { bevel: 4, cast: 0 }), gordo(join(2, ball(34, 26, 15, 12), stick(40, 16, 56, 6, 4)), '#d85a9a', 28, { bevel: 6, shine: 0.4 }), gordo(ball(36, 54, 17, 18), '#d85a9a', 23, { bevel: 8, shine: 0.3, cast: 5 }),
  ...[-1, 1].map((d) => gordo(poly([[36 + d * 12, 44], [36 + d * 33, 40 - ala * 16], [36 + d * 32, 52 - ala * 8], [36 + d * 24, 56 - ala * 3], [36 + d * 13, 62]], 1.4), '#b03a7a', 18, { bevel: 3, skin: 0.5, cast: 4 })), ...[28, 44].map((x) => gordo(join(0.6, stick(x, 68, x - 5, 72, 1.6), stick(x, 68, x + 1, 72.4, 1.6)), '#ffb03a', 25, { bevel: 1 })),
], { seed: 52030 + ala });
const nido = () => model(64, 30, [...Array.from({ length: 16 }, (_, k) => gordo(stick(6 + mod(k * 13.7, 36), 13 + mod(k * 5.3, 11), 22 + mod(k * 13.7, 36), 11 + mod(k * 7.9, 13), 1.6), ['#a8743a', '#c8944a', '#8a5a2a'][k % 3], 16 + (k % 4), { bevel: 1.2, cast: 2 })), gordo(ball(32, 18, 28, 9), '#9a6832', 10, { bevel: 4, skin: 1, cast: 4 })], { seed: 52035 });

// ---------------------------------------------------------------- lo demás

const M = tono('#8f5630', '#6e3e1c', 52040, 6);
const sorete = () => model(30, 32, [
  ...[-1, 1].flatMap((d) => [pieza(ball(15 + d * 3.4, 17.6, 1.2, 1.5), NEGRO, 30), pieza(ball(15 + d * 3.4, 17.2, 2.8, 3), BLANCO, 27)]), pieza(cut(ball(15, 23.6, 3.6, 2.8), box(15, 21.6, 6, 2, 0)), '#3a1a10', 28), gordo(join(1, ball(15.6, 8, 3, 3.6), stick(16, 7, 19, 4, 1.3)), M, 25, { bevel: 2, shine: 0.6 }), gordo(ball(15, 14.4, 7.4, 4.8), M, 23, { bevel: 3, shine: 0.6 }), gordo(ball(15, 23, 11.4, 6.6), M, 21, { bevel: 4, shine: 0.6, cast: 4 }),
], { seed: 52040 });
const sombra = () => model(48, 14, [pieza(ball(24, 7, 21, 5), '#5a3a24', 2, { bevel: 0.6, cast: 0, skin: 0 })], { seed: 52050 });
const cara = () => model(20, 20, [...[-1, 1].flatMap((d) => [pieza(ball(10 + d * 2.8, 8.8, 1, 1.3), NEGRO, 16), pieza(ball(10 + d * 2.8, 8.6, 2.4, 2.7), BLANCO, 13)]), gordo(poly([[7.6, 11], [12.4, 11], [10, 15.6]], 0.6), '#ffb03a', 17, { bevel: 1 }), gordo(ball(10, 10, 8.4), '#8a6ae0', 9, { bevel: 4, shine: 0.7, cast: 2 })], { seed: 52051 });

const cosas = {
  lona0: lona(0), lona1: lona(7), nido, mama0: mama(0), mama1: mama(1),
  ...Object.fromEntries(Object.keys(COLOR).flatMap((c) => [[`${c}0`, pichon(c, -1)], [`${c}1`, pichon(c, 1)], [`${c}Susto`, pichon(c, 1, 'susto')]])),
  sorete, sombra, cara, polvo: () => model(12, 12, [gordo(ball(6, 6, 4.4, 4), '#e8cf9a', 4, { bevel: 2, cast: 0 })], { seed: 52060 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
const ellos = Object.fromEntries(Object.entries(ELLOS).flatMap(([quien, o]) => Object.entries(o).map(([n, make]) => [`${quien}-${n}`, () => sculpt(96, 100, make(), { ground: 97, cx: 42 })])));
await generar({ script: import.meta.url, carpeta: 'pichones', pieces: { valle }, atlases: { cosas, ellos } });
