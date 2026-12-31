// Los dibujos de «El escarabajo pelotero», de plastilina → public/assets/pelotero (npm run pelotero).
//
//   npm run pelotero               todo
//   npm run pelotero -- cosas      sólo ese atlas (cosas, doctora) o esa pieza (plaza)
//   npm run pelotero -- --rapido   una pasada de prueba, con menos detalle
//
// El tablero se ve de arriba: cada lugar mide 32 × 32 u (src/scenes/PeloteroScene.ts).
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { DOCTORA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const mod = (a, b) => ((a % b) + b) % b;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const FLORES = ['#ff5a8a', '#ffcf3a', '#ffffff', '#a870f0', '#ff8a3a'];
const VERDES = ['#4f9f3a', '#5fb848', '#7acb54'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);
const flor = (x, y, r, c, tall) => [pieza(ball(x, y, r * 0.5), c === '#ffcf3a' ? '#ff8a3a' : ORO, tall + 3), ...Array.from({ length: 5 }, (_, k) => gordo(ball(...polar(x, y, r * 0.8, (k * TAU) / 5 + 0.3), r * 0.58), c, tall, { bevel: 1, cast: 1 }))];

// ---------------------------------------------------------------- la plaza, de arriba

const pastito = (x, y, k) => pieza(join(0, stick(x, y, x - 2, y - 4, 0.5), stick(x, y, x + 0.4, y - 5, 0.5), stick(x, y, x + 2.6, y - 3.6, 0.5)), VERDES[k % 3], 5, { cast: 1 });
const plaza = () => model(480, 270, [
  // El camino por donde llegó la bichóloga, y el borde de piedras.
  ...Array.from({ length: 13 }, (_, k) => gordo(ball(366 + 7 * Math.sin(k * 1.9), 30 + k * 20, 5.4, 4.6), ['#c8c4d0', '#b4b0c0', '#dcd8e0'][k % 3], 8, { bevel: 2.4 })),
  pieza(poly([[376, -6], [486, -6], [486, 276], [372, 276]], 6), tono('#e8cf96', '#d8b878', 48001, 16), 5, { bevel: 2, skin: 0.6, cast: 2 }),
  ...Array.from({ length: 24 }, (_, k) => [mod(k * 83.7, 352) + 4, mod(k * 47.3, 262) + 6]).filter(([x, y]) => x < 40 || x > 346 || y < 32).map(([x, y], k) => flor(x, y, 3.2, FLORES[k % 5], 7)),
  ...Array.from({ length: 90 }, (_, k) => pastito(mod(k * 61.8, 366), 8 + mod(k * 37.7, 262), k)),
  pieza(box(240, 135, 246, 141, 0), (x, y) => mixColor(hex(mod(Math.floor(x / 32) + Math.floor(y / 32), 2) ? '#8ed45e' : '#86cc56'), hex('#6cb444'), clamp(0.3 + fbm(x, y, 24, 3, 48002))), 2, { bevel: 0.2, skin: 0.8 }),
], { seed: 48000 });

// ---------------------------------------------------------------- lo que hay en cada lugar

const tierra = (n) => () => model(34, 34, [...[[9, 11], [24, 8], [20, 25], [8, 26]].map(([x, y], k) => pieza(ball(x + n * 3, y - n * 2, 1.2, 0.9), k % 2 ? '#a87a4a' : '#e8c890', 6)), pieza(box(17, 17, 17, 17, 0), tono(n ? '#d0a066' : '#c8965c', n ? '#c08e54' : '#b88650', 48010 + n, 10), 3, { bevel: 0.2, skin: 0.8 })], { seed: 48010 + n });
/** Las plantas que cierran el paso: redondas, con flores o con frutos. */
const mata = (n) => () => model(40, 40, [
  ...(n === 0 ? [[14, 14], [25, 19], [15, 25]].map(([x, y], k) => flor(x, y, 3.4, FLORES[k], 22)) : n === 1 ? [[13, 16], [22, 12], [27, 21], [18, 26]].map(([x, y]) => gordo(ball(x, y, 2.4), '#e8322a', 24, { bevel: 1.4, shine: 1, cast: 1 })) : [flor(20, 19, 5.4, '#ffffff', 22)]),
  ...Array.from({ length: 9 }, (_, k) => gordo(ball(...polar(20, 20, k < 3 ? 4 : 10.4, k * 2.1 + n), 6.4, 5.8), VERDES[(k + n) % 3], 18 - (k > 2 ? 3 : 0), { bevel: 3, skin: 1, cast: 2 })), gordo(ball(20, 21, 16, 15.4), '#3f8a34', 9, { bevel: 5, skin: 1, cast: 5 }),
], { seed: 48020 + n });
const cueva = () => model(36, 36, [pieza(ball(18, 19, 9.6, 8.8), tono('#3a2016', '#241208', 48030, 5), 9, { bevel: 0.4, cast: 0 }), gordo(cut(ball(18, 18, 14.6, 14), ball(18, 19, 9.4, 8.6)), tono('#8a5a34', '#6e4426', 48031, 5), 10, { bevel: 3, skin: 1, cast: 3 }), ...Array.from({ length: 7 }, (_, k) => gordo(ball(...polar(18, 18, 14.4, k * 0.9), 2.4), k % 2 ? '#a87246' : '#7a4c2a', 11, { bevel: 1.4 }))], { seed: 48030 });

// ---------------------------------------------------------------- la bola y el escarabajo

const MARRON = tono('#8f5630', '#6e3e1c', 48040, 6);
/** El sorete, hecho bola de tanto rodar. */
const bola = (cara) => () => model(32, 32, [
  ...(cara === 'feliz' ? [-1, 1].map((d) => pieza(linea(0.9, [16 + d * 4.6 - 2.4, 14.6], [16 + d * 4.6, 12.4], [16 + d * 4.6 + 2.4, 14.6]), NEGRO, 26)) : [-1, 1].flatMap((d) => [pieza(ball(16 + d * 4.4 + (cara === 'mareo' ? d * 0.8 : 0), 14 + (cara === 'mareo' ? d * 0.9 : 0.4), 1.6, 1.9), NEGRO, 28), pieza(ball(16 + d * 4.4, 13.6, 3.4, 3.7), BLANCO, 25)])),
  cara === 'mareo' ? pieza(linea(0.9, [12, 21], [14, 19.8], [16, 21.2], [18, 19.8], [20, 21]), '#3a1a10', 26) : pieza(cut(ball(16, 19.4, 4.4, 3.8), box(16, 16.4, 7, 2.8, 0)), '#3a1a10', 26),
  ...[[6, 11, 0.6], [25, 22, 2.2], [9, 24, 1.2], [22, 6, 0.1]].map(([x, y, a]) => pieza(stick(x, y, x + 4 * Math.cos(a), y + 4 * Math.sin(a), 0.7), '#d8b060', 22)),
  ...[0.4, 1.7, 2.9, 4.1, 5.4].map((a) => gordo(ball(...polar(16, 16, 10.4, a), 3.4), MARRON, 19, { bevel: 2.2, cast: 1 })), gordo(ball(16, 16, 13.4), MARRON, 17, { bevel: 7, shine: 0.6, cast: 5 }),
], { seed: 48040 });
/** El escarabajo, visto de arriba, mirando para `dir` (derecha, abajo, izquierda, arriba). */
const bicho = (dir, paso, fiesta = false) => () => {
  const a = (dir * TAU) / 4;
  const [c, s] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  // (f, l): para adelante y para el costado.
  const P = (f, l) => [18 + f * c - l * s, 18 + f * s + l * c];
  const ov = (f, l, rf, rl) => ball(...P(f, l), c ? rf : rl, c ? rl : rf);
  const pata = (f, l, k) => { const m = paso === 0 ? k : -k; return [gordo(linea(1.5, P(f, l * 7), P(f + 2 * m + (fiesta ? 3 : 0), l * 12), P(f + 4 * m - 2 + (fiesta ? 7 : 0), l * 15.4)), '#2a2050', 9, { bevel: 1, cast: 2 })]; };
  return model(36, 36, [
    ...[-1, 1].flatMap((l) => [pieza(ball(...P(9.4 + (fiesta ? 0 : 0.8), l * 4.1), 1.4, 1.4), NEGRO, 30), pieza(ov(8.6, l * 4, 2.9, 2.9), BLANCO, 27)]),
    // El cuernito, la cabeza, el cuello y las tapas de las alas, con su brillo.
    gordo(join(0.6, stick(...P(12, 0), ...P(16, 0), 1.6), ...[-1, 1].map((l) => stick(...P(15, 0), ...P(17, l * 2.6), 1))), '#3a2a78', 25, { bevel: 1.2 }), gordo(ov(9.4, 0, 4.8, 7), '#5a44b4', 22, { bevel: 3, shine: 0.8 }), gordo(ov(4.6, 0, 4, 9.4), '#4a86d8', 20, { bevel: 2.6, shine: 0.8 }),
    pieza(linea(0.6, P(2, 0), P(-11, 0)), '#241a50', 23), ...[-1, 1].map((l) => pieza(ov(-2.4, l * 4.4, 4, 1.2), '#a8e8f0', 24, { shine: 1 })),
    gordo(ov(-3.6, 0, 9.4, 10.4), (x, y) => mixColor(hex('#5a48c8'), hex('#2fa8b8'), clamp(0.5 + 0.05 * (x - 18 + y - 18))), 18, { bevel: 6, shine: 1, cast: 5 }),
    ...[-1, 1].flatMap((l) => [pata(5, l, l), pata(-2, l, -l), pata(-8, l, l)]),
  ], { seed: 48050 + dir });
};

// ---------------------------------------------------------------- los carteles

const flecha = () => model(26, 26, [gordo(poly([[3, 9.6], [13, 9.6], [13, 3.6], [23.4, 13], [13, 22.4], [13, 16.4], [3, 16.4]], 1), '#ffe14d', 8, { bevel: 2, shine: 0.8, cast: 3 })], { seed: 48060 });
const arco = (x, y, r, a0, a1, w) => linea(w, ...Array.from({ length: 13 }, (_, k) => polar(x, y, r, a0 + ((a1 - a0) * k) / 12)));
const deshacer = () => model(30, 30, [gordo(join(0.6, arco(16, 17, 7.4, Math.PI * 1.25, Math.PI * 2.55, 2), poly([[4, 9.6], [14, 5], [13.6, 15.4]], 0.8)), '#ffffff', 8, { bevel: 1.6, cast: 3 })], { seed: 48061 });
const denuevo = () => model(30, 30, [gordo(join(0.6, arco(15, 15, 8.2, -0.5, Math.PI * 1.45, 2), poly([[13.4, 1.6], [22, 6.4], [13.8, 12]], 0.8)), '#ffb08a', 8, { bevel: 1.6, cast: 3 })], { seed: 48062 });
const lupita = () => model(30, 30, [pieza(ball(10, 9, 2, 1.4), BLANCO, 12), gordo(cut(ball(13, 13, 9), ball(13, 13, 6.4)), ORO, 10, { bevel: 1.4, shine: 0.8 }), pieza(ball(13, 13, 7), '#bfe8f8', 7, { shine: 1 }), gordo(stick(20, 20, 26, 26, 2.4), '#a85a2c', 8, { bevel: 1.6 })], { seed: 48063 });

const cosas = {
  tierra0: tierra(0), tierra1: tierra(1), mata0: mata(0), mata1: mata(1), mata2: mata(2), cueva,
  bola: bola('normal'), bolaMareo: bola('mareo'), bolaFeliz: bola('feliz'),
  ...Object.fromEntries([0, 1, 2, 3].flatMap((d) => [0, 1].map((p) => [`bicho${d}${p}`, bicho(d, p)]))), fiesta0: bicho(3, 0, true), fiesta1: bicho(3, 1, true),
  flecha, deshacer, denuevo, lupita,
  polvo: () => model(12, 12, [gordo(ball(6, 6, 4.4, 4), '#e8cf9a', 4, { bevel: 2, cast: 0 })], { seed: 48070 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'pelotero', pieces: { plaza }, atlases: { cosas, doctora: suelto(104, 124, 44)(DOCTORA) } });
