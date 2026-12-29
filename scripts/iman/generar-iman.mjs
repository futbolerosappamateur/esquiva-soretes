// Los dibujos de la pesca con imán, de plastilina → public/assets/iman (npm run iman).
//
//   npm run iman                 todo
//   npm run iman -- cosas        sólo ese atlas (cosas, bichos, yo) o esa pieza (costa, agua, lecho)
//   npm run iman -- --rapido     una pasada de prueba, con menos detalle
//
// Los nombres de la chatarra son los de src/iman/imanTuning.ts.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';
import { YO } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.5, cast: 3, ...more });
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, PLATA, ORO, MADERA, OXIDO] = ['#2b2730', '#ffffff', '#c4d0de', '#e0ad45', '#a8683a', '#c87a44'];
const arco = (cx, cy, r, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n).map((g) => [cx + r * Math.cos(g), cy + r * Math.sin(g)]);
/** Manchitas de óxido, para que se note que estaba en el río. */
const oxido = (lista, tall) => lista.map(([x, y, r]) => pieza(ball(x, y, r, r * 0.8), OXIDO, tall, { bevel: 0.4 }));

// ---------------------------------------------------------------- el imán y la chatarra

const iman = (prendido) => () => model(36, 34, [
  pieza(cut(ball(18, 4, 4), ball(18, 4, 2)), PLATA, 8, { shine: 0.8 }),
  ...(prendido ? [-1, 1].flatMap((d) => [0, 1].map((k) => pieza(linea(1, [18 + d * (13 + k * 1), 26 + k * 0.4], [18 + d * (16 + k * 0.6), 24], [18 + d * 14.4, 21]), '#ffe14d', 14))) : []),
  ...[8, 28].map((x) => gordo(R(x - 5, 22, x + 5, 31, 1), PLATA, 13, { bevel: 2, shine: 0.9 })), gordo(join(1, linea(5, ...arco(18, 17, 10, Math.PI, TAU)), R(3, 16, 13, 24, 1), R(23, 16, 33, 24, 1)), prendido ? '#ff5a3a' : '#e8322f', 11, { bevel: 4, shine: 0.7 }), pieza(linea(1, ...arco(18, 17, 12.4, Math.PI * 1.15, Math.PI * 1.42, 5)), BLANCO, 16),
], { seed: 28800 });

const CHATARRA = {
  lata: [24, 26, [pieza(R(5, 8, 19, 9.6, 0.4), BLANCO, 13), pieza(R(5, 17, 19, 18.6, 0.4), BLANCO, 13), pieza(ball(12, 5, 7.4, 2.6), PLATA, 12, { shine: 0.8 }), gordo(R(4, 5, 20, 22, 3), '#4fae6a', 10, { bevel: 4 }), pieza(ball(17, 3.4, 5, 2), '#a8b4c4', 8)]],
  llave: [28, 18, [oxido([[17, 8, 1.4]], 13), gordo(join(0, cut(ball(7.4, 8.4, 6.2), ball(7.4, 8.4, 2.8)), stick(12, 8.4, 25, 8.4, 1.8), R(19, 8, 21.4, 14, 0.5), R(23.4, 8, 26, 15, 0.5)), ORO, 10, { bevel: 1.8, shine: 0.8 })]],
  candado: [24, 28, [pieza(join(0, ball(12, 17, 2.2), R(11, 17, 13, 22, 0.4)), NEGRO, 14), gordo(R(3, 11, 21, 26, 3), '#ffb02a', 11, { bevel: 3 }), pieza(linea(2, [6.6, 12], ...arco(12, 8, 5.4, Math.PI, TAU, 8), [17.4, 12]), PLATA, 8, { shine: 0.8, bevel: 1.8 })]],
  herradura: [28, 28, [...arco(14, 13, 9, Math.PI * 0.86, Math.PI * 2.14, 6).map(([x, y]) => pieza(ball(x, y, 1), NEGRO, 14)), gordo(join(0, linea(3.4, ...arco(14, 13, 9, Math.PI * 0.76, Math.PI * 2.24)), R(3, 21, 9, 25, 1), R(19, 21, 25, 25, 1)), tono('#8a94a8', '#a86a44', 28811, 5), 10, { bevel: 2.4 })]],
  sarten: [40, 28, [pieza(ball(13, 13, 7.4), '#4a4658', 13, { shine: 0.6 }), gordo(ball(13, 13, 11), '#33303e', 10, { bevel: 3 }), gordo(linea(2.4, [23, 16], [37, 21]), '#e8432f', 9, { bevel: 2 }), pieza(ball(36, 20.6, 0.9), NEGRO, 12)]],
  pava: [34, 32, [pieza(ball(17, 9.4, 1.8), NEGRO, 16), pieza(ball(17, 12, 6, 2), '#ffffff', 14), oxido([[11, 24, 1.8], [21, 27, 1.2]], 15), gordo(join(1, ball(17, 21, 11.4, 9.4), R(8, 24, 26, 30, 3)), '#3f8fe0', 11, { bevel: 5, shine: 0.8 }), gordo(linea(1.8, [27, 22], [31, 17], [33, 12]), '#3f8fe0', 9, { bevel: 1.6 }), pieza(linea(1.4, [8, 14], [8, 5], [13, 2], [21, 2], [26, 5], [26, 14]), NEGRO, 8)]],
  olla: [38, 30, [pieza(ball(19, 4.4, 2.2), NEGRO, 15), pieza(ball(19, 8.4, 12, 3.4), PLATA, 13, { shine: 0.8, bevel: 2 }), pieza(R(7, 13, 31, 15, 0.4), BLANCO, 14), oxido([[13, 22, 1.8], [25, 20, 1.3]], 14), gordo(R(6, 9, 32, 28, 4), '#e8567a', 11, { bevel: 4 }), pieza(join(0, cut(ball(5, 15, 4.4), ball(5, 15, 2)), cut(ball(33, 15, 4.4), ball(33, 15, 2))), NEGRO, 8)]],
  trompeta: [44, 26, [...[16, 21, 26].map((x) => pieza(join(0, R(x - 1.3, 5, x + 1.3, 14, 0.4), ball(x, 4.6, 2.2, 1.4)), PLATA, 14, { shine: 0.8 })), gordo(join(1, stick(4, 12, 34, 12, 1.8), poly([[30, 9.6], [41, 2], [41, 22], [30, 14.4]], 1)), ORO, 11, { bevel: 2, shine: 0.9 }), pieza(cut(R(11, 12, 31, 22, 4.6), R(14, 13.6, 28, 19, 3)), '#c8922f', 9, { shine: 0.8 }), pieza(ball(3, 12, 1.8, 2.8), PLATA, 12)]],
  rueda: [40, 40, [pieza(ball(20, 20, 3), PLATA, 14, { shine: 0.9 }), ...Array.from({ length: 10 }, (_, k) => pieza(stick(20, 20, 20 + 14 * Math.cos((k * TAU) / 10), 20 + 14 * Math.sin((k * TAU) / 10), 0.6), PLATA, 9)), pieza(cut(ball(20, 20, 15.4), ball(20, 20, 13.4)), '#a8b4c4', 11), gordo(cut(ball(20, 20, 18.6), ball(20, 20, 14.6)), '#33303e', 10, { bevel: 2.2 })]],
  ancla: [40, 44, [oxido([[20, 22, 1.8], [11, 34, 1.4]], 14), gordo(join(1, cut(ball(20, 6, 5), ball(20, 6, 2.4)), stick(20, 10, 20, 38, 2.6), stick(11, 15, 29, 15, 2.2), linea(2.8, ...arco(20, 25, 14, Math.PI * 0.08, Math.PI * 0.92, 10)), poly([[2, 28], [10, 25], [7, 35]], 0.6), poly([[38, 28], [30, 25], [33, 35]], 0.6)), tono('#5a6a84', '#7a6a6a', 28815, 6), 11, { bevel: 2.6 })]],
  bici: [66, 44, [pieza(ball(33, 31, 2.6), PLATA, 15), pieza(join(0, stick(25, 11, 31, 11, 1.8), stick(46, 8, 51, 5.4, 1.4), stick(46, 8, 46.6, 13, 1.2)), NEGRO, 15), gordo(join(0, stick(14, 30, 28, 14, 1.5), stick(28, 14, 46, 14, 1.5), stick(28, 14, 33, 31, 1.5), stick(33, 31, 46, 14, 1.5), stick(14, 30, 33, 31, 1.5), stick(46, 12, 52, 30, 1.5)), '#e8432f', 13, { bevel: 1.4, cast: 2 }), ...[14, 52].flatMap((x) => [...Array.from({ length: 8 }, (_, k) => pieza(stick(x, 30, x + 10 * Math.cos((k * TAU) / 8), 30 + 10 * Math.sin((k * TAU) / 8), 0.45), PLATA, 8)), gordo(cut(ball(x, 30, 12.6), ball(x, 30, 9.8)), '#33303e', 9, { bevel: 1.6 })])]],
  heladera: [44, 60, [pieza(R(9, 23, 12, 33, 1), PLATA, 16, { shine: 0.9 }), pieza(R(9, 10, 12, 16, 1), PLATA, 16, { shine: 0.9 }), pieza(R(5, 19, 39, 20.6, 0.4), '#5a9ab0', 15), pieza(linea(0.9, [20, 40], [22, 44], [29, 44], [31, 40]), NEGRO, 15), ...[21, 30].map((x) => pieza(ball(x, 35, 1.6, 2.2), NEGRO, 15)), oxido([[34, 52, 2.6], [30, 12, 1.6], [12, 47, 1.8]], 15), gordo(R(4, 3, 40, 55, 6), '#8adce0', 11, { bevel: 5, shine: 0.7 }), pieza(join(0, R(8, 53, 14, 59, 1), R(30, 53, 36, 59, 1)), NEGRO, 7)]],
  robot: [50, 58, [...[18, 32].flatMap((x) => [pieza(ball(x, 16, 2), NEGRO, 18), pieza(ball(x, 16, 4.6), '#ffe14d', 16, { shine: 0.9 })]), pieza(linea(1, [18, 24], [22, 26], [28, 26], [32, 24]), NEGRO, 16), gordo(R(10, 7, 40, 29, 5), '#a4b8d0', 13, { bevel: 4 }), pieza(join(0, stick(25, 2, 25, 8, 1), ball(25, 2.6, 2.2)), '#e8432f', 10), ...['#e8432f', '#ffcf3a', '#4fae6a'].map((c, i) => pieza(ball(18 + i * 7, 39, 2.2), c, 17, { shine: 0.8 })), oxido([[34, 45, 2.2], [14, 11, 1.4]], 17), gordo(R(12, 31, 38, 50, 4), '#8aa4c4', 12, { bevel: 4 }), pieza(join(0, linea(2.2, [12, 35], [5, 39], [4, 46]), linea(2.2, [38, 35], [45, 32], [46, 25])), '#6a7a94', 9), pieza(join(0, R(15, 48, 22, 57, 2), R(28, 48, 35, 57, 2)), '#5a6a84', 9)]],
};
const cosas = { iman: iman(false), prendido: iman(true) };
Object.entries(CHATARRA).forEach(([id, [w, h, partes]], i) => (cosas[id] = () => model(w, h, partes, { seed: 28820 + i })));

// ---------------------------------------------------------------- los del río

const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);
const sorete = () => model(34, 32, [[-1, 1].flatMap((d) => [pieza(ball(17 + d * 4, 17, 1.4, 1.7), NEGRO, 20), pieza(ball(17 + d * 4.4, 16.4, 3, 3.4), BLANCO, 17)]), pieza(linea(0.8, [13.6, 22.4], [17, 23.8], [20.4, 22.4]), '#4a2a18', 18), { d: join(1.8, ball(17, 5, 2.8), ball(16.4, 10, 6.6, 4.2), ball(17, 17, 11, 5.4), ball(17, 25, 14.6, 5.6)), color: MARRON(28841), tall: 11, bevel: 5, shine: 0.5, skin: 0.5, cast: 3 }], { seed: 28840 });
/** Cada pez nada para la derecha; `cola` va y viene. */
const PECES = [
  // El dorado, el bagre con bigotes, el pejerrey finito y la mojarra redonda.
  { w: 48, h: 26, c: ['#ffb02a', '#f08a1a'], cuerpo: ball(26, 13, 15, 8), aleta: poly([[20, 7], [30, 6], [24, 1]], 0.6), extra: [[18, 23, 28].map((x) => pieza(linea(0.7, [x, 9], [x + 1.6, 13], [x, 17]), '#e8701a', 13))] },
  { w: 50, h: 26, c: ['#8a9ab0', '#6a7a94'], cuerpo: join(3, ball(24, 13, 14, 6.4), ball(33, 13.6, 9, 7.6)), aleta: poly([[24, 8], [30, 7], [26, 1.6]], 0.6), extra: [pieza(join(0, linea(0.7, [40, 16], [45, 19], [48, 17]), linea(0.7, [38, 18], [41, 23], [45, 24])), '#5a6a84', 14), pieza(ball(26, 18, 9, 2.6), '#dfe6ee', 12)] },
  { w: 48, h: 18, c: ['#8ad8c8', '#5ab8b0'], cuerpo: ball(26, 9, 16, 5), aleta: poly([[20, 5], [27, 5], [22, 1]], 0.5), extra: [pieza(R(14, 8.4, 36, 10, 0.6), '#f4fffa', 13)] },
  { w: 44, h: 34, c: ['#f0789a', '#d8507a'], cuerpo: ball(25, 17, 13, 12), aleta: poly([[18, 7], [30, 6], [22, 1]], 0.8), extra: [[17, 23].map((x) => pieza(linea(1.4, [x, 9], [x + 1, 17], [x, 25]), BLANCO, 13))] },
];
const pez = ({ w, h, c, cuerpo, aleta, extra }, n, k) => () => {
  const y = h / 2;
  const ojo = [w - 13 + (n === 1 ? 2 : 0), y - 2.4];
  const dy = k ? 3 : -3;
  return model(w, h, [
    pieza(ball(ojo[0] + 0.7, ojo[1], 1.3), NEGRO, 17), pieza(ball(...ojo, 2.7), BLANCO, 15), pieza(linea(0.7, [w - 8.6, y + 2.6], [w - 11, y + 4.4], [w - 14, y + 4]), NEGRO, 15), extra, gordo(cuerpo, tono(c[0], c[1], 28851 + n, 6), 11, { bevel: 4.6, shine: 0.7 }),
    gordo(join(0.6, poly([[14, y], [2, y - h * 0.32 + dy], [5, y + dy * 0.5], [2, y + h * 0.32 + dy]], 1), aleta), c[1], 8, { bevel: 1.6 }), pieza(poly([[24, y + 4], [19, y + 9 + dy * 0.4], [28, y + 7]], 0.6), c[1], 14),
  ], { seed: 28850 + n });
};
const alga = (k) => () => model(26, 70, [...[0, 1, 2].map((i) => gordo(linea(2.6 - i * 0.3, ...Array.from({ length: 9 }, (_, j) => [13 + (i - 1) * 6 + 3 * Math.sin(j * 0.9 + i * 2 + k * 1.5), 69 - j * (7.4 - i * 1.2)])), ['#4a9a5a', '#5ab068', '#3a8250'][i], 9 - i, { bevel: 2 }))], { seed: 28860 + k });
const burbuja = () => model(12, 12, [pieza(ball(4.4, 4.2, 1.3), BLANCO, 8), { d: cut(ball(6, 6, 5.2), ball(6, 6, 3.9)), color: hex('#e4fbff'), tall: 5, bevel: 0.7, shine: 1 }], { seed: 28865 });
const mancha = () => model(44, 40, [{ d: join(1.6, ball(22, 20, 13, 10), ball(6, 12, 3.4, 2.8), ball(38, 11, 3, 2.6), ball(9, 32, 3.4, 2.8), ball(35, 31, 4, 3.2), ball(23, 5, 2.6)), color: MARRON(28867), tall: 4, bevel: 2.4, shine: 0.6, skin: 0.4, cast: 2 }], { seed: 28866 });
const gota = () => model(12, 16, [pieza(ball(4.6, 9.6, 1.2), BLANCO, 8), gordo(join(1, ball(6, 10.4, 4.6), poly([[6, 1], [9.4, 8], [2.6, 8]], 0.6)), '#8ae0f4', 6, { bevel: 2.4, shine: 0.9 })], { seed: 28868 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });
const bichos = { sorete, alga0: alga(0), alga1: alga(1), burbuja, gota, mancha, estrella };
PECES.forEach((p, n) => [0, 1].forEach((k) => (bichos[`pez${n}${k}`] = pez(p, n, k))));

// ---------------------------------------------------------------- el río: la costa de arriba, el agua que se repite y el lecho

/** La costa: el cielo, la ciudad, los árboles y el muelle de madera. El agua empieza en y = 206. */
const AGUA = 206;
const costa = () => model(480, 230, [
  // El cartel y los tarros del muelle.
  pieza(letters('IMÁN', 9, 332, 128), '#ffe14d', 17, { bevel: 0.6 }), pieza(R(304, 121, 360, 142, 3), '#2f5a7a', 15, { cast: 4 }), pieza(R(329, 140, 335, 172, 1), MADERA, 11, { cast: 3 }),
  gordo(R(384, 148, 408, 171, 3), '#4fae6a', 13, { bevel: 4 }), pieza(ball(396, 149, 11, 3), '#2f6a40', 15), gordo(cut(ball(436, 160, 11), ball(436, 160, 5)), '#e8432f', 13), pieza(R(430, 148, 442, 153, 1), BLANCO, 17),
  // Las tablas y los pilotes, a la derecha: la soga baja por la punta.
  ...Array.from({ length: 9 }, (_, k) => ({ d: R(262 + k * 26, 170, 286 + k * 26, 180, 1.4), color: tono('#b87a48', '#a06436', 28901 + k, 8), tall: 12, bevel: 2, skin: 0.8, cast: 5 })), pieza(R(258, 178, 490, 185, 1), '#7a4a28', 9, { cast: 4 }), ...[280, 344, 408, 470].map((x, k) => ({ d: R(x - 6, 182, x + 6, 236, 2), color: tono('#8a5832', '#6a4022', 28911 + k, 7), tall: 7, bevel: 4, skin: 0.8, cast: 4 })),
  // La orilla de enfrente: árboles y edificios.
  ...Array.from({ length: 15 }, (_, k) => gordo(join(3, ball(12 + k * 33, 172 - 5 * hash(k, 1, 28920), 20, 14), ball(24 + k * 33, 178, 16, 11)), tono('#6ab868', '#4a9a58', 28921 + k, 9), 6, { bevel: 7, skin: 1.4 })),
  ...[[20, 118, 26], [56, 96, 22], [88, 128, 30], [132, 104, 24], [170, 134, 32], [212, 112, 24], [246, 138, 28], [286, 122, 24], [322, 100, 26], [364, 130, 30], [404, 108, 22], [440, 126, 30]].flatMap(([x, y, w], k) => [...Array.from({ length: Math.floor((166 - y) / 12) }, (_, j) => [0.28, 0.72].map((u) => pieza(R(x + w * u - 2.6, y + 5 + j * 12, x + w * u + 2.6, y + 11 + j * 12, 0.6), (j + k) % 3 ? '#dff4ff' : '#ffe9a0', 4, { bevel: 0.6 }))), gordo(R(x, y, x + w, 186, 2), ['#f0c8b0', '#c8d4ec', '#f4dcb0', '#d8c4e4'][k % 4], 2.4, { bevel: 2, cast: 3 })]),
  // El agua, con su espuma.
  ...Array.from({ length: 21 }, (_, k) => pieza(ball(k * 24, AGUA, 14, 3.4), '#e4fbff', 5, { bevel: 2 })), { d: R(-6, 184, 486, 206, 0), color: (x, y) => mixColor(hex('#8ad8e4'), hex('#5ab8cc'), clamp((y - 184) / 22)), tall: 2, bevel: 0.6, skin: 0.6 },
  ...[[70, 40, 1], [250, 26, 0.8], [400, 52, 1.1]].map(([x, y, s]) => gordo(join(4, ball(x, y, 26 * s, 11 * s), ball(x - 20 * s, y + 4 * s, 16 * s, 8 * s), ball(x + 22 * s, y + 4 * s, 18 * s, 8 * s), ball(x + 4 * s, y - 7 * s, 15 * s, 10 * s)), BLANCO, 3, { bevel: 7, cast: 2 })),
  { d: R(-4, -4, 484, 200, 0), color: (x, y) => mixColor(hex('#8accf0'), hex('#d4f0fa'), clamp(y / 170)), tall: 0.6, bevel: 0.2, skin: 1 },
  { d: R(-4, 200, 484, 236, 0), color: hex('#4aa8bc'), tall: 0.6, bevel: 0.2, skin: 0.8 },
], { seed: 28900 });

/** Un pedazo de río que se repite para abajo: remolinos suaves de barro celeste. El juego lo va oscureciendo. */
const ALTO = 240;
const agua = () => model(480, ALTO, [
  ...Array.from({ length: 26 }, (_, k) => { const [x, y, r] = [480 * hash(k, 1, 28930), ALTO * hash(k, 2, 28930), 16 + 26 * hash(k, 3, 28930)]; return [0, -ALTO, ALTO].map((dy) => ({ d: linea(1.5, ...arco(x, y + dy, r, 3.6 + hash(k, 4, 28930), 5.4 + hash(k, 5, 28930), 7)), color: hex(k % 2 ? '#62bccc' : '#58b2c4'), tall: 1.6, bevel: 1.4, skin: 0.4, cast: 0.6 })); }),
  { d: R(-6, -6, 486, ALTO + 6, 0), color: hex('#4aa8bc'), tall: 0.6, bevel: 0.2, skin: 0.7 },
], { seed: 28931 });
/** El lecho: barro, piedras y caracoles. Arriba es transparente. */
const lecho = () => model(480, 90, [
  ...[[60, 58, 9], [180, 66, 7], [300, 60, 10], [420, 68, 8]].map(([x, y, r], k) => [pieza(linea(1.1, ...arco(x, y, r * 0.5, 0, 5, 9)), '#fff0d0', 14), gordo(ball(x, y, r, r * 0.86), ['#ffb08a', '#f0d08a', '#d8a0c0', '#ffc8a0'][k], 11, { bevel: 4 })]),
  ...Array.from({ length: 22 }, (_, k) => gordo(ball(480 * hash(k, 1, 28940), 44 + 40 * hash(k, 2, 28940), 5 + 8 * hash(k, 3, 28940), 4 + 5 * hash(k, 4, 28940)), ['#9aa4b4', '#b8a894', '#8894a8'][k % 3], 7, { bevel: 3.4 })),
  { d: join(8, R(-10, 44, 490, 100, 0), ...Array.from({ length: 9 }, (_, k) => ball(k * 60, 44, 42, 12 + 8 * hash(k, 1, 28945)))), color: tono('#a8865a', '#8a6a44', 28947, 18), tall: 4, bevel: 6, skin: 1.4, cast: 4 },
], { seed: 28946 });

await generar({ script: import.meta.url, carpeta: 'iman', pieces: { costa, agua, lecho }, atlases: { cosas, bichos, yo: Object.fromEntries(Object.entries(YO).map(([n, make]) => [n, () => sculpt(66, 72, make(), { ground: 68, cx: 28 })])) } });
