// Los dibujos del tesoro del baldío, de plastilina → public/assets/tesoro (npm run tesoro).
//
//   npm run tesoro                 todo
//   npm run tesoro -- cosas        sólo ese atlas (cosas, jefa) o esa pieza (baldio)
//   npm run tesoro -- --rapido     una pasada de prueba, con menos detalle
//
// Las casillas miden 28 u de lado, como en src/scenes/TesoroScene.ts.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { JEFA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const mod = (a, b) => ((a % b) + b) % b;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);
const mata = (x, y, r, i, a = '#6fbe4c', b = '#4a9a3a') => gordo(join(1.4, ball(x, y, r), ball(x - r * 0.7, y + r * 0.3, r * 0.6), ball(x + r * 0.7, y + r * 0.1, r * 0.64)), tono(a, b, 38100 + i, 4), 12, { bevel: r * 0.7, cast: 4 });

// ---------------------------------------------------------------- el baldío, desde arriba

const baldio = () => {
  // La medianera de ladrillos de arriba, con su sirena de tiza, y el alambrado de los costados.
  const ladrillo = (x, y) => { const f = Math.floor(y / 6); return mod(y, 6) < 0.8 || mod(x + (f % 2) * 7, 14) < 0.9 ? hex('#e8d4bc') : mixColor(hex('#c8704a'), hex('#a8523a'), clamp(0.4 + fbm(x, y, 7, 2, 38010))); };
  const palmera = (x, y, i) => [...Array.from({ length: 7 }, (_, k) => { const a = (k * TAU) / 7 + i; const [p, q] = polar(x, y, 17, a); const [m, n] = polar(x, y, 9, a + 0.12); return gordo(join(2, stick(x, y, m, n, 2.6), stick(m, n, p, q, 2)), k % 2 ? '#5fb84a' : '#4aa03e', 18 + (k % 3), { bevel: 2, cast: 5 }); }), ...[0, 2.1, 4.2].map((a) => gordo(ball(...polar(x, y, 3.4, a + i), 2.7), '#8a5a34', 25, { bevel: 2, cast: 2 }))];
  const caracol = (x, y, c) => [pieza(ball(x + 0.6, y, 1.4), '#fff6e0', 11), gordo(ball(x, y, 3.6, 3), c, 8, { bevel: 2 })];
  const cruz = (x, y, s) => pieza(join(0, stick(x - s, y - s, x + s, y + s, 1.6), stick(x + s, y - s, x - s, y + s, 1.6)), '#e8432f', 6);
  return model(480, 270, [
    // La marea que pintaron los chicos en la vereda de abajo.
    ...Array.from({ length: 24 }, (_, i) => gordo(ball(i * 21 + 4, 268, 13, 7), i % 2 ? '#6ac0ec' : '#4aa4dc', 9 + (i % 2), { bevel: 4, cast: 3, shine: 0.6 })), ...Array.from({ length: 24 }, (_, i) => pieza(ball(i * 21 + 4, 260.4, 8, 1.5), BLANCO, 14)),
    palmera(26, 66, 0.3), palmera(456, 60, 1.1), palmera(452, 232, 2),
    mata(20, 128, 7, 0), mata(48, 104, 5, 1, '#8ad05a', '#5fa83f'), mata(18, 176, 6, 2), mata(462, 212, 5, 3), mata(436, 84, 5, 4, '#8ad05a', '#5fa83f'), mata(66, 160, 4.4, 5), mata(70, 60, 5, 6),
    caracol(70, 206, '#ff9ab0'), caracol(444, 200, '#ffcf5a'), caracol(58, 132, '#8ad0e0'), caracol(438, 262, '#ff9ab0'), cruz(62, 84, 4),
    // Un barquito de madera tirado, a medio enterrar.
    pieza(stick(18, 196, 18, 214, 1), '#8a5a34', 12), gordo(poly([[19, 195], [33, 206], [19, 208]], 0.6), '#fffaf0', 13, { bevel: 1 }), 
    // El terreno, apenas hundido, con su borde de maderas.
    pieza(box(256, 146, 169, 99, 3), tono('#b88a5a', '#a87848', 38020, 14), 3, { skin: 0.8 }), gordo(cut(box(256, 146, 175, 105, 5), box(256, 146, 169, 99, 3)), (x, y) => mixColor(hex('#a8683a'), hex('#7a4824'), mod(x + y, 23) < 1.2 ? 1 : 0.4 * clamp(0.5 + fbm(x, y, 6, 2, 38022))), 8, { bevel: 2.4, cast: 4 }),
    pieza(box(240, 32, 246, 2.4, 0.6), '#f0e4d0', 13, { cast: 5 }), pieza(box(240, 13, 246, 19, 0), ladrillo, 9, { cast: 6, skin: 0.5 }),
    pieza(box(240, 135, 246, 141, 0), (x, y) => mixColor(hex('#f4d89a'), hex('#e4c07a'), clamp(0.5 + fbm(x, y, 24, 3, 38024) * 0.9)), 1.6, { bevel: 0.3, skin: 1 }),
  ], { seed: 38000 });
};

// ---------------------------------------------------------------- las cosas

const L = 28;
const tapa = (i) => () => model(L, L, [
  ...[[7, 9], [19, 7], [14, 18], [22, 20], [6, 21]].slice(i, i + 3).map(([x, y], k) => pieza(join(0.4, stick(x, y + 2, x - 1.6, y - 2, 0.7), stick(x, y + 2, x + 1.6, y - 2.4, 0.7), stick(x, y + 2, x, y - 3, 0.7)), k % 2 ? '#d8f08a' : '#5a9a3a', 14)),
  gordo(box(14, 13.4, 13, 12.6, 4), tono(['#8ed05a', '#86c854', '#96d862'][i], '#6cb044', 38040 + i, 6), 10, { bevel: 3.4, cast: 2 }), gordo(box(14, 14.8, 13.2, 12.8, 4), '#8a5a30', 5, { bevel: 2, cast: 1 }),
], { seed: 38040 + i });
const pozo = (i) => () => model(L, L, [
  ...[[7, 20], [21, 8], [20, 21]].slice(0, 2 + i).map(([x, y]) => pieza(ball(x, y, 1.4, 1), '#8a6038', 4)), pieza(box(14, 14, 12.6, 12.6, 3.4), tono(i ? '#7a5230' : '#825834', '#6a4426', 38050 + i, 7), 2, { bevel: 1, skin: 0.8, cast: 0 }), pieza(box(14, 14, 13.7, 13.7, 3), '#5a381e', 1, { cast: 0 }),
], { seed: 38050 + i });
const lorito = (a) => () => model(34, 30, [
  pieza(ball(20.4, 8.6, 1), NEGRO, 24), pieza(ball(20, 8.6, 2.2), BLANCO, 22), gordo(join(1, ball(25, 10.4, 3, 2.4), ball(26.4, 12.6, 1.4, 2)), '#ffb02a', 17, { bevel: 1.6, shine: 0.6 }),
  gordo(a ? join(2, stick(15, 16, 9, 6, 3.4), stick(9, 6, 6, 3, 2)) : join(2, stick(15, 17, 9, 22, 3.6), stick(9, 22, 5, 25, 2)), '#3f8fc0', 20, { bevel: 2.4, cast: 4 }), gordo(ball(20, 10, 5.6), '#e8432f', 15), gordo(ball(18.4, 20, 4, 4.4), '#ffe14d', 14), gordo(ball(16, 18, 7, 7.4), '#4fc05a', 12), gordo(join(1, stick(11, 22, 3, 27, 2.2), stick(12, 23, 6, 28, 1.8)), '#e8432f', 9),
], { seed: 38060 });
const cofrecito = (abierto) => () => model(56, 50, [
  pieza(ball(28, 32.6, 1.1, 1.6), NEGRO, 26), gordo(box(28, 32, 4, 4.4, 1.2), ORO, 23, { bevel: 1.4, shine: 0.9 }), ...[12, 44].map((x) => gordo(box(x, 36, 2.2, 10, 0.8), ORO, 21, { bevel: 1.4, shine: 0.8 })), gordo(box(28, 36, 21, 10, 2), (x, y) => hex(mod(y, 5) < 0.7 ? '#7a4420' : '#b8703a'), 17, { bevel: 2.4, cast: 5 }),
  ...(abierto
    ? [...[[16, 24], [22, 20], [28, 23], [34, 19], [40, 24], [25, 25], [32, 25]].map(([x, y], i) => gordo(ball(x, y, 4, 3.8), i % 2 ? '#ffe14d' : '#ffcf3a', 15 - (i % 3), { bevel: 1.6, shine: 1, cast: 2 })), gordo(ball(21, 15, 3, 3), '#e8567a', 12, { shine: 1 }), gordo(poly([[36, 9], [41, 14], [36, 20], [31, 14]], 0.4), '#4fd0e0', 12, { shine: 1 }), gordo(box(28, 12, 22, 9, 6), (x, y) => hex(mod(y, 5) < 0.7 ? '#5a2f14' : '#8a5028'), 6, { bevel: 3, cast: 4 })]
    : [...[12, 44].map((x) => gordo(box(x, 20, 2.2, 8, 0.8), ORO, 20, { bevel: 1.4, shine: 0.8 })), gordo(join(2, box(28, 23, 21, 5, 1), box(28, 17, 18, 5, 4)), (x, y) => hex(mod(y, 5) < 0.7 ? '#7a4420' : '#c87e44'), 16, { bevel: 4, cast: 5 })]),
], { seed: 38070 });

const cosas = {
  tapa0: tapa(0), tapa1: tapa(1), tapa2: tapa(2), pozo0: pozo(0), pozo1: pozo(1), loro0: lorito(0), loro1: lorito(1), cofre0: cofrecito(false), cofre1: cofrecito(true),
  sorete: () => model(24, 22, [
    ...[-1, 1].flatMap((d) => [pieza(ball(12 + d * 2.8, 10.4, 1.1, 1.3), NEGRO, 22), pieza(ball(12 + d * 2.9, 10.2, 2.3, 2.5), BLANCO, 19)]),
    { d: join(1.4, ball(12.2, 3.8, 1.8, 1.9), ball(11.8, 7, 4.4, 2.8), ball(12, 11.6, 7.4, 3.8), ball(12, 16.4, 10, 3.8)), color: tono('#8a5a30', '#6a4020', 38080, 4), tall: 9, bevel: 3.4, shine: 0.6, skin: 0.5, cast: 2 },
  ], { seed: 38080 }),
  bandera: () => model(22, 26, [pieza(join(0, ball(12, 7.6, 1.8), box(12, 9.6, 1, 1, 0.4)), BLANCO, 15), gordo(poly([[7, 3], [18.6, 6.4], [7, 13.4]], 0.8), '#e8432f', 11, { bevel: 1.8 }), gordo(stick(6.4, 3, 6.4, 22, 1.2), '#fff0d0', 9, { bevel: 1.2 }), gordo(ball(6.6, 22.6, 4, 1.8), '#8a5a30', 7, { bevel: 1.4 })], { seed: 38082 }),
  cursor: () => model(34, 34, [...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => gordo(join(0, stick(17 + a * 14.4, 17 + b * 14.4, 17 + a * 7, 17 + b * 14.4, 1.5), stick(17 + a * 14.4, 17 + b * 14.4, 17 + a * 14.4, 17 + b * 7, 1.5)), '#ffe14d', 8, { bevel: 1.4, shine: 0.8, cast: 2 }))], { seed: 38084 }),
  pala: () => model(26, 26, [gordo(linea(1.7, [20, 3], [23, 6]), '#e8432f', 11, { bevel: 1.4 }), gordo(stick(21, 5, 11, 15, 1.4), '#c08a4e', 9, { bevel: 1.2 }), gordo(join(1.6, box(8.6, 17.4, 4.4, 3.8, 1.4, Math.PI / 4), ball(6, 20, 3.4)), '#b8c4d0', 10, { bevel: 2, shine: 0.9 })], { seed: 38086 }),
  polvo: () => model(24, 20, [gordo(join(2, ball(7, 12, 5), ball(15, 10, 6), ball(12, 14, 6, 4)), '#d8b080', 5, { bevel: 3, cast: 1 })], { seed: 38088 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'tesoro', pieces: { baldio }, atlases: { cosas, jefa: suelto(60, 74, 28)(JEFA) } });
