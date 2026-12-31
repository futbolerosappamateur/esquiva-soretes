// Los dibujos de la barredora redonda, de plastilina → public/assets/barredora (npm run barredora).
//
//   npm run barredora                 todo
//   npm run barredora -- autos        sólo ese atlas (autos, jefa, perro, cosas) o esa pieza (barrio)
//   npm run barredora -- --rapido     una pasada de prueba, con menos detalle
//
// Las calles son las de src/barredora/barredoraTuning.ts: los mismos radios y las mismas esquinas.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { JEFA, PERRO } from './figuras.mjs';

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
const MARRON = (s) => tono('#8a5a30', '#6a4020', s, 4);

// ---------------------------------------------------------------- el barrio, desde arriba

const [CX, CY] = [240, 147];
const CALLES = [[86, 44], [142, 74], [198, 104]];
const P = (r, a) => { const i = r < 1 ? 0 : 1; const k = r - i; return [CX + lerp(CALLES[i][0], CALLES[i + 1][0], k) * Math.cos(a), CY + lerp(CALLES[i][1], CALLES[i + 1][1], k) * Math.sin(a)]; };
const esquina = (k) => TAU / 16 + (k * TAU) / 8;
const anillo = ([rx, ry], w) => cut(ball(CX, CY, rx + w * 1.15, ry + w), ball(CX, CY, rx - w * 1.15, ry - w));
const barrio = () => {
  const radial = (k, w, r1 = 6) => { const [a, b] = [P(-0.05, esquina(k)), P(r1, esquina(k))]; return stick(...a, ...b, w); };
  const calles = (w) => [...CALLES.map((c) => anillo(c, w)), ...Array.from({ length: 8 }, (_, k) => radial(k, w * 0.86))];
  // Las rayitas del medio de cada calle.
  const rayas = CALLES.flatMap(([rx, ry], i) => { const n = [18, 32, 44][i]; return Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) * TAU) / n; const q = mod(a - TAU / 16 + TAU / 16, TAU / 8) - TAU / 16; return Math.abs(q) * rx < 15 ? [] : pieza(stick(CX + rx * Math.cos(a - 0.05 - 0.02 * (2 - i)), CY + ry * Math.sin(a - 0.05 - 0.02 * (2 - i)), CX + rx * Math.cos(a + 0.05 + 0.02 * (2 - i)), CY + ry * Math.sin(a + 0.05 + 0.02 * (2 - i)), 0.6), '#f0ecd8', 3.3, { bevel: 0.4, cast: 0.4 }); }); });
  const TECHOS = [['#d8583a', '#f08058'], ['#3f8fc0', '#6ab4e0'], ['#4fae6a', '#7acc88'], ['#e8a83a', '#ffcf6a'], ['#8a5fc0', '#b08ae0'], ['#e8567a', '#ff8aa4']];
  const techo = (x, y, hx, hy, i) => { const [a, b] = TECHOS[i % 6]; return [pieza(box(x + hx * 0.44, y - hy * 0.3, 1.5, 1.7, 0.4), '#fff3d4', 16, { cast: 3 }), pieza(stick(x - hx * 0.62, y, x + hx * 0.62, y, 0.8), BLANCO, 14), { d: box(x, y, hx, hy, 1.4), color: (px, py) => mixColor(hex(py < y ? b : a), hex('#000000'), mod(px, 3.4) < 0.7 ? 0.12 : 0), h: (px, py) => 13 - Math.abs(py - y) * (7 / hy), skin: 0.3, shine: 0.2, cast: 6 }]; };
  const arbol = (x, y, r, i) => gordo(join(1.4, ball(x, y, r), ball(x - r * 0.6, y + r * 0.3, r * 0.6), ball(x + r * 0.6, y - r * 0.2, r * 0.62)), tono(i % 3 ? '#5fae4a' : '#8ac84a', i % 3 ? '#3f8a36' : '#5a9a34', 37100 + i, 4), 11, { bevel: r * 0.7, cast: 4 });
  const manzanas = [0.5, 1.5].flatMap((r, b) => Array.from({ length: 8 }, (_, k) => { const a = (k * TAU) / 8; const n = b ? 5 : 3; return Array.from({ length: n }, (_, j) => { const g = a + ((j - (n - 1) / 2) / n) * (b ? 0.6 : 0.54); const [x, y] = P(r, g); const lado = Math.abs(Math.cos(g)); return (j + k + b) % 3 === 2 ? arbol(x, y, 4.6 + lado * 2, k * 7 + j + b * 60) : techo(x, y, 6.4 + lado * 3, 4.4 + lado * 3.4, k * 5 + j * 3 + b); }); }));
  // Lo que se ve del otro lado de la última calle.
  const afuera = [[14, 40], [40, 34], [70, 46], [16, 74], [46, 66], [14, 146], [466, 38], [438, 34], [410, 46], [464, 76], [434, 66], [468, 146], [466, 224], [438, 234], [408, 254], [440, 262], [470, 260], [112, 34], [368, 34], [88, 252], [124, 262], [360, 262]].map(([x, y], i) => (i % 3 === 1 ? arbol(x, y, 8, 200 + i) : techo(x, y, 12, 8, i)));
  // La plaza, con su espiral de flores y la fuente.
  const flores = Array.from({ length: 40 }, (_, k) => { const t = (k + 4) / 44; const a = t * TAU * 2.4; return gordo(ball(CX + 58 * t * Math.cos(a), CY + 26 * t * Math.sin(a), 2.2, 1.9), ['#e8567a', '#ffcf3a', '#ffffff', '#a87ae0'][k % 4], 8, { bevel: 1.6, cast: 2 }); });
  return model(480, 270, [
    gordo(ball(CX, CY - 3, 3, 3), '#bfeaff', 18, { shine: 1 }), gordo(ball(CX, CY, 7, 5.4), '#6ab8e8', 12, { shine: 1, bevel: 1 }), gordo(ball(CX, CY, 9.6, 7.6), '#e8e0d0', 11, { bevel: 2, cast: 4 }), flores, ...[[-52, -8], [52, 8], [-38, 16], [38, -16], [-14, -22], [14, 22]].map(([x, y], i) => arbol(CX + x, CY + y, 5, 300 + i)),
    manzanas, afuera, rayas,
    // Las sendas peatonales, el asfalto y el cordón.
    { d: join(0, ...calles(9.4)), color: tono('#6a6674', '#5a5664', 37010, 12), tall: 3, bevel: 1, skin: 0.7, shine: 0.1 }, { d: join(0, ...calles(11.8)), color: tono('#e8dcc4', '#d4c6ac', 37012, 6), tall: 5, bevel: 1, skin: 0.4, cast: 2 },
    pieza(ball(CX, CY, 76, 35), tono('#9ae06a', '#7cc850', 37014, 10), 4.6, { bevel: 2, skin: 0.6 }), pieza(box(240, 135, 246, 141, 0), (x, y) => mixColor(hex('#86cc58'), hex('#a0dc6e'), clamp(0.5 + fbm(x, y, 22, 3, 37016) * 0.9)), 4, { bevel: 0.3, skin: 0.8 }),
  ], { seed: 37000 });
};

// ---------------------------------------------------------------- los autos, desde arriba

const VISTAS = 24;
/** Las partes giradas alrededor del centro: la luz queda siempre del mismo lado. */
const girar = (partes, cx, cy, a) => partes.flat(9).map((p) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const T = (x, y) => [cx + (x - cx) * c + (y - cy) * s, cy - (x - cx) * s + (y - cy) * c];
  return { ...p, d: (x, y) => p.d(...T(x, y)), ...(typeof p.color === 'function' ? { color: (x, y, d) => p.color(...T(x, y), d) } : {}) };
});
const [M, LADO] = [20, 40];
const B = (x, y, hx, hy, r) => box(M + x, M + y, hx, hy, r);
const O = (x, y, r, q = r) => ball(M + x, M + y, r, q);
const ojos = (x, s) => [-1, 1].flatMap((d) => [pieza(O(x + 1, d * 3.6, 1.2 * s), NEGRO, 21), pieza(O(x, d * 3.6, 2.6 * s), BLANCO, 20, { bevel: 1.2, shine: 0.6 })]);
const ruedas = (xs, w) => xs.flatMap((x) => [-1, 1].map((d) => pieza(B(x, d * w, 3, 1.8, 0.9), NEGRO, 4)));
/** La barredora: los dos cepillos de adelante giran (`g`). */
const barredora = (g) => [
  ojos(6, 1), gordo(B(-7, 0, 5.4, 5.6, 2), '#7acc88', 17, { bevel: 2 }), ...[-3, 0, 3].map((y) => pieza(B(-7, y, 4, 0.7, 0.3), '#3f8a54', 18)), gordo(O(1.4, 0, 2.2), '#ff8a2a', 20, { shine: 1 }),
  gordo(B(4, 0, 5, 6.2, 2.4), '#bfe4f4', 15, { shine: 1 }), gordo(B(-1.4, 0, 12, 7.6, 3), tono('#4fae6a', '#3f9a5a', 37030, 6), 12, { bevel: 3, shine: 0.5 }), pieza(B(-12.6, 0, 1.2, 6, 0.6), ORO, 13), ruedas([-8, 5], 8),
  ...[-1, 1].flatMap((d) => [pieza(O(12, d * 6, 1.6), ORO, 11), ...Array.from({ length: 7 }, (_, k) => pieza(stick(M + 12, M + d * 6, ...polar(M + 12, M + d * 6, 5.2, d * g + (k * TAU) / 7), 1), k % 2 ? '#ffcf3a' : '#ff8a2a', 8, { bevel: 0.8, cast: 1.6 }))]),
];
/** El taxi perdido, con el mapa pegado en el techo. */
const taxi = () => [
  ojos(4.4, 0.95), pieza(join(0, stick(M - 5.4, M - 1, M - 1, M + 1, 0.5), ball(M - 3, M, 1.2)), '#e8432f', 21), gordo(B(-3.4, 0, 3.8, 3.2, 0.6), '#fff6da', 19, { bevel: 0.8 }), gordo(B(-2.4, 0, 6.8, 5.6, 2.2), ORO, 15, { bevel: 2, shine: 0.6 }), pieza(B(4.8, 0, 2.6, 5.8, 1.4), '#6aa0c8', 13, { shine: 0.9 }), pieza(B(-9.8, 0, 1.8, 5, 1), '#6aa0c8', 13, { shine: 0.9 }),
  ...[-1, 1].flatMap((d) => [pieza(B(13, d * 4.8, 1, 1.5, 0.5), '#fff6b0', 12, { shine: 1 }), pieza(B(-13.2, d * 4.8, 0.9, 1.5, 0.5), '#e8322f', 12)]), gordo(B(0, 0, 14, 7.6, 3.8), tono('#3a3444', '#2f2a38', 37040, 6), 9, { bevel: 3.4, shine: 0.6, cast: 4 }), ruedas([-8, 8], 7.8),
];
const vueltas = (n, f) => Object.fromEntries(Array.from({ length: VISTAS }, (_, i) => [`${n}${i}`, () => model(LADO, LADO, girar(f(), M, M, (i * TAU) / VISTAS), { seed: 37050 })]));

const cosas = {
  sorete: () => model(18, 16, [
    ...[-1, 1].flatMap((d) => [pieza(ball(9 + d * 2.1, 7.4, 0.8, 1), NEGRO, 22), pieza(ball(9 + d * 2.2, 7.2, 1.7, 1.9), BLANCO, 19)]),
    { d: join(1.2, ball(9.2, 2.6, 1.4, 1.5), ball(8.8, 5, 3.4, 2.2), ball(9, 8.4, 5.6, 3), ball(9, 12, 7.8, 3)), color: MARRON(37060), tall: 9, bevel: 3, shine: 0.6, skin: 0.5, cast: 2 },
  ], { seed: 37060 }),
  flecha: () => model(18, 18, [gordo(poly([[3, 9], [9, 3], [15, 9], [11.4, 9], [11.4, 15], [6.6, 15], [6.6, 9]], 1), '#ffe14d', 8, { bevel: 2, shine: 0.6 }), gordo(poly([[3, 9], [9, 3], [15, 9], [11.4, 9], [11.4, 15], [6.6, 15], [6.6, 9]], 2.4), '#5a3a14', 4, { bevel: 1 })], { seed: 37062 }),
  duda: () => model(14, 18, [gordo(join(0, linea(1.6, ...Array.from({ length: 9 }, (_, k) => polar(7, 6, 3.6, Math.PI + (k / 8) * Math.PI * 1.35)), [7, 11.4]), ball(7, 15.2, 1.7)), '#ffffff', 8, { bevel: 1.5 }), gordo(join(0, linea(2.8, ...Array.from({ length: 9 }, (_, k) => polar(7, 6, 3.6, Math.PI + (k / 8) * Math.PI * 1.35)), [7, 11.4]), ball(7, 15.2, 2.7)), '#e8432f', 4, { bevel: 1 })], { seed: 37064 }),
  estrellita: () => model(12, 12, [gordo(estrella5(6, 6.3, 4.8), '#ffe14d', 5, { bevel: 1.6 })], { seed: 37066 }),
  polvo: () => model(16, 14, [gordo(join(2, ball(5, 8, 4), ball(10, 7, 4.6), ball(8, 10, 4, 3)), '#e8dcc4', 5, { bevel: 3, cast: 1 })], { seed: 37068 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'barredora', pieces: { barrio }, atlases: { cosas, autos: { ...vueltas('a', () => barredora(0)), ...vueltas('b', () => barredora(TAU / 14)), ...vueltas('taxi', taxi) }, jefa: suelto(60, 70, 28)(JEFA), perro: suelto(38, 30, 17)(PERRO) } });
