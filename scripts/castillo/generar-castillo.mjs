// Los dibujos de la defensa del castillo, de plastilina → public/assets/castillo (npm run castillo).
//
//   npm run castillo                 todo
//   npm run castillo -- cosas        sólo ese atlas (cosas, tropa, jefa, vecina) o esa pieza (campo)
//   npm run castillo -- --rapido     una pasada de prueba, con menos detalle
//
// El campo se arma con las medidas de src/castillo/castilloTuning.ts: el piso en 234 y la puerta en 108.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { JEFA, VECINA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const mod = (a, b) => ((a % b) + b) % b;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO, PLATA, ROJO, AZUL, MADERA] = ['#2b2730', '#ffffff', '#ffcf3a', '#c4d0de', '#e8432f', '#3f7fd0', '#b8783e'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);
const tabla = (a = '#c08448', b = '#7a4a20', w = 7) => (x, y) => mixColor(hex(a), hex(b), mod(x, w) < 0.9 ? 1 : 0.35 * clamp(0.4 + fbm(x * 2, y * 0.3, 5, 2, 40001)));
const sillar = (a, b) => (x, y) => { const f = Math.floor(y / 10); const px = x + mod(f, 2) * 8; return mod(y, 10) < 0.9 || mod(px, 16) < 0.9 ? hex(b) : mixColor(hex(a), hex(b), 0.12 * (1 + Math.sin(f * 2.7 + Math.floor(px / 16) * 4.1))); };

// ---------------------------------------------------------------- el campo de batalla

const PISO = 234;
const campo = () => {
  const mata = (x, y, r, i, a = '#6fbe4c', b = '#4a9a3a') => gordo(join(1.4, ball(x, y, r), ball(x - r * 0.8, y + r * 0.3, r * 0.6), ball(x + r * 0.8, y + r * 0.2, r * 0.64)), tono(a, b, 40010 + i, 4), 9, { bevel: r * 0.7, cast: 4 });
  const nube = (x, y, s, i) => gordo(join(3, ball(x, y, 15 * s, 9 * s), ball(x - 15 * s, y + 3 * s, 11 * s, 6 * s), ball(x + 15 * s, y + 3 * s, 12 * s, 7 * s)), i % 2 ? '#fff6fa' : BLANCO, 3, { bevel: 6, cast: 3 });
  const arbol = (x, y, s, i) => [gordo(join(3, ball(x, y - 22 * s, 11 * s), ball(x - 7 * s, y - 15 * s, 8 * s), ball(x + 7 * s, y - 15 * s, 8 * s)), tono('#7ac858', '#4a9a40', 40030 + i, 5), 8, { bevel: 6 }), gordo(stick(x, y - 10 * s, x, y, 2 * s), '#8a5a34', 6)];
  // Una casita del barrio, allá al fondo.
  const casita = (x, y, w, h, c, t, i) => [...[0.28, 0.72].map((k) => pieza(box(x + (k - 0.5) * w, y - h * 0.55, 3, 4, 0.6), '#fff4c8', 7)), gordo(poly([[x - w * 0.62, y - h], [x + w * 0.62, y - h], [x, y - h - 13]], 1), t, 6, { bevel: 2 }), gordo(box(x, y - h / 2, w / 2, h / 2, 1), tono(c, c, 40040 + i), 5, { bevel: 2 })];
  const almenas = (x0, x1, y, n) => join(0.6, ...Array.from({ length: n }, (_, i) => box(x0 + 5 + ((x1 - x0 - 10) * i) / (n - 1), y - 4, 4.6, 6, 0.8)));
  return model(480, 270, [
    // La torre de la dragona, con su bandera, y el muro con el arco de la puerta.
    ...[[22, 158], [58, 162]].map(([x, y]) => [pieza(box(x, y, 1.6, 9, 0.8), NEGRO, 33), gordo(cut(box(x, y, 5, 13, 4), box(x, y, 2.6, 10, 1)), '#d8c4a4', 32, { bevel: 1.4 })]),
    gordo(cut(join(0, ball(82, 196, 20, 20), box(82, 216, 20, 20, 0)), join(0, ball(82, 197, 14.6, 15), box(82, 218, 14.6, 22, 0))), '#d0b48c', 31, { bevel: 2.4, cast: 3 }), pieza(join(0, ball(82, 197, 15, 15), box(82, 218, 15, 22, 0)), '#3a2a34', 24),
    gordo(join(0, box(20, 111, 25, 7, 1), almenas(-6, 46, 102, 4)), sillar('#f4e8d4', '#c0ac90'), 30, { bevel: 2.4, cast: 6 }), gordo(box(20, 176, 22, 66, 1), sillar('#eadcc6', '#b8a488'), 27, { bevel: 4, cast: 6 }),
    gordo(join(0, box(74, 138, 34, 6, 1), almenas(40, 108, 130, 5)), sillar('#f4e8d4', '#c0ac90'), 28, { bevel: 2.4, cast: 5 }), gordo(box(72, 188, 32, 50, 1), sillar('#e4d4bc', '#b4a086'), 22, { bevel: 3, cast: 8 }),
    // El camino y el pasto de adelante.
    ...Array.from({ length: 16 }, (_, i) => pieza(ball(126 + ((i * 71) % 350), 236 + ((i * 13) % 12), 3 + (i % 3), 1.4), i % 2 ? '#c8a070' : '#f4dcb0', 13, { bevel: 0.8 })),
    mata(128, 268, 8, 0), mata(212, 270, 10, 1, '#8ad05a', '#5fa83f'), mata(300, 268, 8, 2), mata(392, 270, 10, 3, '#8ad05a', '#5fa83f'), mata(466, 267, 8, 4), ...[[160, 262, '#ff8ab4'], [252, 260, '#ffcf3a'], [345, 263, BLANCO], [430, 261, '#ff8ab4']].map(([x, y, c]) => [pieza(ball(x, y, 1.3), '#ffb02a', 18), ...[0, 1, 2, 3, 4].map((k) => pieza(ball(...polar(x, y, 2.6, (k * TAU) / 5), 1.6), c, 16))]),
    pieza(box(240, 262, 246, 12, 0), tono('#74bc4c', '#56a03c', 40050, 12), 12, { bevel: 2, skin: 0.8, cast: 3 }), pieza(box(240, 241, 246, 11, 0), tono('#e4c08a', '#cfa468', 40051, 12), 10, { skin: 0.8, bevel: 2, cast: 3 }),
    pieza(box(240, 226, 246, 9, 0), tono('#8ccc5c', '#6ab048', 40052, 12), 9, { bevel: 4, skin: 0.8 }),
    // El barrio al fondo: lomas, árboles y casitas.
    arbol(150, 221, 0.9, 0), arbol(262, 223, 1.05, 1), arbol(356, 222, 0.85, 2), arbol(462, 222, 1, 3), casita(188, 218, 26, 20, '#ffb8a0', ROJO, 0), casita(222, 219, 24, 26, '#ffe08a', '#c8703a', 1), casita(306, 219, 28, 22, '#a8d8f0', AZUL, 2), casita(400, 219, 26, 28, '#e0b8f0', '#8a4ab0', 3), casita(430, 220, 24, 20, '#b8e8b0', '#3f9a5a', 4),
    gordo(join(10, ball(180, 236, 90, 34), ball(330, 240, 120, 42), ball(460, 236, 70, 32)), tono('#a0d878', '#80c060', 40053, 20), 3, { bevel: 8 }), gordo(join(14, ball(130, 240, 120, 62), ball(290, 246, 90, 74), ball(440, 240, 100, 70)), tono('#b8e0b0', '#9ccc9c', 40054, 24), 2, { bevel: 8 }),
    nube(160, 44, 1, 0), nube(300, 66, 0.8, 1), nube(420, 38, 1.1, 2), gordo(ball(236, 34, 15), '#ffe070', 2, { bevel: 8, shine: 0.6 }),
    pieza(box(240, 135, 246, 141, 0), (x, y) => mixColor(hex('#8ed0f4'), hex('#dcf2fa'), clamp(y / 210 + 0.1 * fbm(x, y, 26, 2, 40055))), 0.6, { bevel: 0.2, skin: 1 }),
  ], { seed: 40000 });
};

// ---------------------------------------------------------------- la tropa (marchan para la izquierda)

/** Un sorete parado en `y`, con sus zapatitos. `p`: el paso. */
const cuerpo = (x, y, s, p, { cara = 'malo', color = ['#8a5a30', '#6a4020'] } = {}) => {
  const ojo = (d) => [pieza(ball(x - 3.4 * s + d * 2.9 * s, y - 13 * s, 1.1 * s, 1.4 * s), NEGRO, 24), pieza(ball(x - 2.8 * s + d * 2.9 * s, y - 13.2 * s, 2.3 * s, 2.6 * s), BLANCO, 21), cara === 'malo' && pieza(stick(x - 2.8 * s + d * 4.6 * s, y - 17 * s, x - 2.8 * s + d * 1.4 * s, y - 15.4 * s, 0.7 * s), NEGRO, 25)].filter(Boolean);
  const boca = cara === 'malo' ? linea(0.6 * s, [x - 5 * s, y - 7.4 * s], [x - 2.6 * s, y - 8.6 * s], [x + 0.2 * s, y - 7.4 * s]) : ball(x - 2.6 * s, y - 7.6 * s, 2 * s, 2.3 * s);
  return [ojo(-1), ojo(1), pieza(boca, NEGRO, 22), { d: join(1.4 * s, ball(x + 0.4 * s, y - 23 * s, 1.8 * s, 2 * s), ball(x, y - 19.4 * s, 4.6 * s, 3 * s), ball(x + 0.2 * s, y - 13.8 * s, 7.6 * s, 4.4 * s), ball(x, y - 7.4 * s, 10 * s, 5 * s)), color: tono(...color, 40060, 4), tall: 11, bevel: 3.6 * s, shine: 0.6, skin: 0.5, cast: 2 }, ...[-1, 1].map((d) => gordo(ball(x - 1 * s + d * (4 + p * 1.6) * s, y - 2 * s - (d * p > 0 ? 1.6 * s : 0), 4 * s, 2.4 * s), '#4a3a5a', 9, { bevel: 2 }))];
};
const espada = (x, y, l, g) => { const E = (a, b) => [x + a * Math.cos(g) - b * Math.sin(g), y + a * Math.sin(g) + b * Math.cos(g)]; return [gordo(stick(...E(4, -3.6), ...E(4, 3.6), 1.2), ORO, 28, { bevel: 1, shine: 0.7 }), gordo(stick(...E(0, 0), ...E(4, 0), 1.4), '#8a4a24', 27, { bevel: 1 }), gordo(poly([E(4, 1.9), E(l - 3, 1.7), E(l, 0), E(l - 3, -1.7), E(4, -1.9)], 0.3), '#ecdcb4', 26, { bevel: 1.2, cast: 2 })]; };
/** La olla en la cabeza. */
const olla = (x, y, s, c) => [gordo(stick(x + 7 * s, y - 20 * s, x + 14 * s, y - 21.6 * s, 1.2 * s), NEGRO, 25, { bevel: 1 }), gordo(box(x, y - 18.4 * s, 8.4 * s, 1.3 * s, 1), c, 27, { bevel: 1, shine: 0.8 }), gordo(box(x, y - 22.6 * s, 7.2 * s, 4.6 * s, 2.4 * s), c, 26, { bevel: 3, shine: 0.9, cast: 3 })];
const soldado = (p) => () => model(44, 44, [espada(12, 32, 18, -2.2 + p * 0.12), olla(25, 41 - Math.abs(p), 1.1, '#a8b8cc'), cuerpo(25, 41, 1.1, p)], { seed: 40070 });
const corredor = (p) => () => model(40, 36, [gordo(linea(1.2, [29, 17], [34, 14 + p * 2], [38, 17 - p]), ROJO, 24, { bevel: 1 }), gordo(box(21.4, 17.6, 7, 1.5, 1), ROJO, 27, { bevel: 1 }), cuerpo(21, 33, 0.92, p * 1.7), ...[0, 1, 2].map((k) => pieza(stick(33 + k, 22 + k * 4, 38, 22 + k * 4, 0.6), BLANCO, 5))], { seed: 40072 });
const paraguas = (p, abierto) => () => model(56, 60, [
  ...(abierto ? [...[0, 1, 2, 3, 4].map((k) => pieza(ball(8 + k * 9, 27, 4.6, 1.6), k % 2 ? '#fff0d0' : '#4fae6a', 22)), gordo(cut(ball(26, 27, 23, 20), box(26, 40, 30, 13, 0)), (x) => hex(mod(Math.floor((x - 3) / 9.2), 2) ? '#fff0d0' : '#4fae6a'), 20, { bevel: 8, cast: 4 }), gordo(stick(26, 5, 26, 9, 1.2), ORO, 21, { bevel: 1 }), gordo(linea(1.1, [26, 26], [22, 47], [20, 49]), '#8a5a34', 30, { bevel: 1 })] : [gordo(ball(36, 34, 3.4, 2.4), '#ffc0a0', 26)]),
  cuerpo(31, 57, 1.1, p, { cara: abierto ? 'malo' : 'uy' }),
], { seed: 40074 });
const globero = (p) => () => model(48, 76, [
  ...[[14, 14, ROJO], [33, 13, AZUL], [24, 22, ORO]].map(([x, y, c], i) => [pieza(ball(x - 3, y - 4, 1.8, 2.6), BLANCO, 34 + i, { shine: 1 }), gordo(join(0.6, ball(x, y, 9, 11), ball(x, y + 11.6, 1.8, 1.4)), c, 28 + i, { bevel: 6, shine: 0.9, cast: 3 })]), ...[[14, 26], [33, 25], [24, 34]].map(([x, y]) => pieza(stick(x, y, 24, 50, 0.4), '#fff6e0', 14)), cuerpo(24, 73 - 1 + p * 0.6, 0.92, p * 0.8),
], { seed: 40076 });
const general = (p, uy) => () => model(84, 84, [
  espada(20, 62, 32, -2.3 + p * 0.08), ...[-1, 0, 1].map((k) => pieza(ball(48 + k * 8.4, 26 - (k ? 0 : 3), 2), k ? '#4fd0e0' : ROJO, 34, { shine: 1 })), gordo(join(0.8, box(48, 38, 13, 3.4, 1), ...[-1, 0, 1].map((k) => poly([[48 + k * 8.4 - 4.4, 37], [48 + k * 8.4 + 4.4, 37], [48 + k * 8.4, 27 - (k ? 0 : 3)]], 0.4))), ORO, 31, { bevel: 2.4, shine: 0.9, cast: 3 }),
  // Los bigotes y la capa.
  ...[-1, 1].map((d) => gordo(linea(1.7, [43 + d * 1.6, 62], [43 + d * 7, 60], [43 + d * 11, 63]), '#2f2430', 32, { bevel: 1.4 })), cuerpo(48, 80, 2, p * 0.7, { cara: uy ? 'uy' : 'malo', color: ['#9a6434', '#6f4422'] }), gordo(join(2, poly([[50, 42], [66, 48], [80, 78 + p], [56, 79]], 2)), ROJO, 7, { bevel: 4, cast: 4 }),
], { seed: 40078 });

const tropa = {
  soldado0: soldado(-1), soldado1: soldado(1), corredor0: corredor(-1), corredor1: corredor(1), paraguas0: paraguas(-1, true), paraguas1: paraguas(1, true), mojado0: paraguas(-1, false), mojado1: paraguas(1, false), globo0: globero(-1), globo1: globero(1), general0: general(-1), general1: general(1), generaluy: general(0, true),
};

// ---------------------------------------------------------------- las cosas

const burbuja = (r, c = '#c4ecff') => [pieza(ball(r + 1 - r * 0.34, r + 1 - r * 0.38, r * 0.26, r * 0.2), BLANCO, 16, { shine: 1 }), pieza(ball(r + 1 + r * 0.4, r + 1 + r * 0.42, r * 0.13), BLANCO, 16), gordo(ball(r + 1, r + 1, r), (x, y) => mixColor(hex(c), hex('#f0d0ff'), clamp((x + y) / (r * 4))), 8, { bevel: r * 0.8, shine: 1, cast: 1 })];
const dragona = (sopla) => () => {
  const V = ['#5fc06a', '#4aa858'];
  return model(64, 56, [
    pieza(ball(41, 14, 1.6, 2.4), NEGRO, 34), pieza(ball(41.6, 13.2, 0.7), BLANCO, 36), pieza(ball(40.4, 14, 4, 4.4), BLANCO, 32), pieza(ball(56, sopla ? 16 : 19, 1), '#2f7a42', 34), ...(sopla ? [pieza(ball(55, 26, 5, 4), '#a83a5a', 34), gordo(ball(44, 21, 3, 2), '#ff9aa8', 33, { bevel: 1 })] : [pieza(linea(0.8, [46, 25], [52, 26.4], [58, 24]), '#2f7a42', 34), gordo(ball(44, 20, 3, 2), '#ff9aa8', 33, { bevel: 1 })]),
    gordo(poly([[33, 9], [37, 7], [29, 0]], 0.5), '#fff3d4', 28, { bevel: 1.6 }), gordo(join(4, ball(41, 17, 9.4, 9), ball(53, 21, 8, sopla ? 7.6 : 6)), V[0], 27, { bevel: 6, cast: 4 }), ...[0, 1, 2, 3].map((k) => gordo(poly([[27 - k * 4.4, 17 + k * 8.4], [31 - k * 4, 24 + k * 8], [21 - k * 4, 18 + k * 9]], 0.4), '#ffb03a', 14, { bevel: 1.4 })),
    ...[0, 1, 2].map((k) => pieza(stick(33 + k * 0.6, 37 + k * 5, 42 + k * 0.4, 37 + k * 5, 0.5), '#a8d078', 25)), gordo(ball(37, 43, 7, 10), '#dcf4a8', 23, { bevel: 4 }), gordo(sopla ? poly([[26, 34], [2, 10], [4, 34], [12, 40]], 2) : poly([[26, 34], [6, 22], [2, 40], [14, 44]], 2), '#ff9a4a', 22, { bevel: 3, cast: 4 }), gordo(join(6, ball(31, 42, 13, 13), stick(33, 34, 37, 22, 7)), V[0], 18, { bevel: 8, cast: 4 }), gordo(linea(4, [20, 50], [10, 52], [4, 48]), V[1], 16, { bevel: 3 }), ...[26, 40].map((x) => gordo(ball(x, 53, 6, 3), V[1], 26, { bevel: 2 })),
  ], { seed: 40080 });
};
const puerta = (n) => () => model(32, 54, [
  ...(n ? [pieza(linea(0.8, [9, 14], [13, 22], [10, 29], [15, 36]), '#3a1f10', 20)] : []), ...(n > 1 ? [gordo(stick(5, 40, 27, 30, 2.6), '#e0b070', 22, { bevel: 1.4, cast: 3 }), ...[[6, 39.6], [26, 30.4]].map(([x, y]) => pieza(ball(x, y, 1), NEGRO, 26)), pieza(linea(0.8, [23, 10], [19, 18], [24, 25]), '#3a1f10', 20)] : []),
  ...[16, 38].map((y) => gordo(box(16, y, 14.6, 2, 0.6), '#5a6070', 17, { bevel: 1, shine: 0.6 })), ...[16, 38].flatMap((y) => [6, 16, 26].map((x) => pieza(ball(x, y, 1.1), PLATA, 21, { shine: 1 }))), gordo(cut(ball(22, 28, 3, 3), ball(22, 28, 1.7, 1.7)), ORO, 21, { bevel: 1, shine: 0.8 }),
  gordo(join(0, ball(16, 16, 14.6, 14.6), box(16, 35, 14.6, 18.4, 0)), tabla('#b87440', '#6a3c18', 6), 12, { bevel: 2 }),
], { seed: 40082 });

const cosas = {
  pompa: () => model(22, 22, burbuja(10), { seed: 40084 }), chica: () => model(12, 12, burbuja(5, '#ffd8f0'), { seed: 40085 }),
  espuma: () => model(72, 36, [...[[20, 26, 9], [34, 22, 12], [50, 25, 10], [10, 30, 6], [62, 30, 7], [42, 29, 8], [27, 31, 7]].map(([x, y, r], i) => gordo(ball(x, y - 2, r, r * 0.86), ['#ffffff', '#e8f8ff', '#fff0fa'][i % 3], 10 + (i % 3) * 3, { bevel: r * 0.7, shine: 0.7, cast: 2 })), ...[[14, 10, 3], [38, 5, 3.6], [58, 11, 2.8]].map(([x, y, r]) => gordo(ball(x, y, r), '#c4ecff', 8, { bevel: 2, shine: 1 }))], { seed: 40086 }),
  // La catapulta: el armazón y, aparte, el brazo (gira por la punta de la derecha del armazón).
  armazon: () => model(52, 34, [...[10, 40].map((x) => [gordo(ball(x, 27, 2), ORO, 24, { bevel: 1.4, shine: 0.9 }), gordo(cut(ball(x, 27, 6.6), ball(x, 27, 4)), '#7a4620', 22, { bevel: 1.6, cast: 3 }), pieza(join(0, stick(x - 4, 27, x + 4, 27, 0.9), stick(x, 23, x, 31, 0.9)), '#a86a30', 20)]), gordo(ball(30, 8, 2.8), ORO, 26, { bevel: 2, shine: 0.9 }), ...[-1, 1].map((d) => gordo(stick(30 + d * 9, 23, 30, 8, 2.4), '#a4662e', 18, { bevel: 1.6, cast: 3 })), gordo(box(25, 23, 23, 3.2, 1), MADERA, 15, { bevel: 1.6, cast: 3 })], { seed: 40088 }),
  brazo: () => model(56, 20, [gordo(cut(ball(9, 9, 8.4), box(9, 2, 10, 5, 0)), ROJO, 16, { bevel: 2.4, shine: 0.4 }), gordo(stick(8, 14.6, 53, 14.6, 2.4), '#c08448', 12, { bevel: 1.6, cast: 3 }), ...[24, 40].map((x) => pieza(box(x, 14.6, 1.4, 3, 0.4), ORO, 16, { shine: 0.8 }))], { seed: 40090 }),
  marca: () => model(64, 18, [pieza(cut(ball(32, 9, 30, 7), ball(32, 9, 26.4, 4.8)), '#ffe14d', 6, { bevel: 1.2, shine: 0.6 }), pieza(join(0, stick(28, 9, 36, 9, 1), stick(32, 7, 32, 11, 1)), ROJO, 6)], { seed: 40092 }),
  puerta0: puerta(0), puerta1: puerta(1), puerta2: puerta(2), dragona0: dragona(false), dragona1: dragona(true),
  corazon: () => model(18, 16, [pieza(ball(6, 5, 1.6), BLANCO, 12), gordo(join(0.6, ball(5.6, 6, 4), ball(12.4, 6, 4), poly([[2.2, 8], [15.8, 8], [9, 15]], 0.6)), ROJO, 7, { bevel: 2.4, shine: 0.8 })], { seed: 40094 }),
  astilla: () => model(14, 8, [gordo(poly([[1, 4], [9, 1], [13, 4], [5, 7]], 0.3), MADERA, 5, { bevel: 1 })], { seed: 40096 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'castillo', pieces: { campo }, atlases: { cosas, tropa, jefa: suelto(56, 64, 26)(JEFA), vecina: suelto(60, 82, 28)(VECINA) } });
