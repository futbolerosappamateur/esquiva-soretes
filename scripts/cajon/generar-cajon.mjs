// Los dibujos de «El cajón de la ferretera», de plastilina → public/assets/cajon (npm run cajon).
//
//   npm run cajon               todo
//   npm run cajon -- cosas      sólo ese atlas (cosas, ella) o esa pieza (taller)
//   npm run cajon -- --rapido   una pasada de prueba, con menos detalle
//
// El cajón son lugares de 31 u, siete por siete, desde (16, 36) (src/scenes/CajonScene.ts).
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { ELLA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- la ferretería, de fondo

const [X0, Y0, LADO] = [16, 36, 31];
const ANCHO = LADO * 7;
const medio = [X0 + ANCHO / 2, Y0 + ANCHO / 2];
const taller = () => model(480, 270, [
  // El cajón, con sus divisiones.
  ...Array.from({ length: 49 }, (_, k) => { const [c, r] = [k % 7, Math.floor(k / 7)]; return pieza(box(X0 + LADO * (c + 0.5), Y0 + LADO * (r + 0.5), LADO / 2 - 0.9, LADO / 2 - 0.9, 3), (c + r) % 2 ? '#4a3424' : '#553c2a', 5, { bevel: 1, skin: 0.5, cast: 0 }); }),
  pieza(box(...medio, ANCHO / 2 + 1, ANCHO / 2 + 1, 3), '#3a281a', 4), gordo(box(...medio, ANCHO / 2 + 8, ANCHO / 2 + 8, 6), tono('#d8485a', '#b8303f', 56001, 16), 10, { bevel: 3, shine: 0.6, cast: 8 }),
  // El tablero de herramientas.
  ...[[262, 122], [300, 120], [338, 124]].flatMap(([x, y], i) => [pieza(ball(x, y - 15, 1.4), BLANCO, 9), i === 0 ? [gordo(box(x, y - 9, 9, 4, 1.6), '#8a94a8', 8, { bevel: 2, shine: 0.7 }), gordo(stick(x, y - 6, x, y + 16, 2.4), '#e8a43a', 7, { bevel: 2 })] : i === 1 ? [gordo(stick(x, y - 12, x, y + 2, 3.4), '#3f8ae0', 8, { bevel: 2 }), gordo(stick(x, y + 2, x, y + 17, 1.4), '#a8b0c0', 7, { bevel: 1, shine: 0.8 })] : [gordo(cut(ball(x, y - 8, 7), box(x, y - 14, 3, 6, 0)), '#a8b0c0', 8, { bevel: 2, shine: 0.8 }), gordo(stick(x, y - 2, x, y + 16, 2.8), '#a8b0c0', 7, { bevel: 2, shine: 0.8 })]]),
  ...Array.from({ length: 84 }, (_, k) => pieza(ball(252 + (k % 14) * 8.2, 102 + Math.floor(k / 14) * 8.6, 0.9), '#8a6a3a', 4, { cast: 0 })), gordo(box(306, 124, 62, 28, 4), tono('#dcb878', '#c8a060', 56002, 16), 3, { bevel: 2, cast: 5 }),
  // El mostrador y el piso.
  gordo(box(366, 262, 124, 16, 3), tono('#a8683a', '#8a5228', 56003, 14), 5, { bevel: 2.4, skin: 0.7, cast: 5 }), pieza(box(240, 135, 246, 141, 0), (x, y) => mixColor(hex('#8ad0c8'), hex('#5aa8a8'), clamp(y / 270 + 0.16 * Math.sin(x * 0.26))), 1, { bevel: 0.2, skin: 0.8 }),
], { seed: 56000 });

// ---------------------------------------------------------------- las piezas (31 × 31)

const P = (i, partes) => () => model(31, 31, partes, { seed: 56010 + i });
const hexagono = (x, y, r) => poly(Array.from({ length: 6 }, (_, i) => polar(x, y, r, (i * TAU) / 6)), 1.2);
const piezas = {
  tuerca: P(0, [pieza(ball(10, 9.4, 2, 1.2), BLANCO, 16, { shine: 1 }), gordo(cut(hexagono(15.5, 15.5, 12.6), ball(15.5, 15.5, 5.4)), '#5ab0f0', 12, { bevel: 2.8, shine: 0.9, cast: 3 }), pieza(ball(15.5, 15.5, 6), '#1f4a78', 5)]),
  martillo: P(1, [pieza(ball(10, 7.6, 3, 1), BLANCO, 18, { shine: 1 }), gordo(join(1, box(15, 9.6, 9.6, 4.6, 1.8), poly([[22, 6], [28.4, 3.6], [26, 12]], 0.8)), '#e8432f', 15, { bevel: 2.4, shine: 0.7, cast: 3 }), gordo(stick(15.4, 12, 15.4, 26, 2.9), '#f0b050', 11, { bevel: 2, cast: 2 })]),
  tornillo: P(2, [pieza(linea(1.1, [11, 7.4], [20, 7.4]), '#8a5a0a', 18), gordo(ball(15.5, 7.6, 9.4, 4.4), ORO, 15, { bevel: 2.6, shine: 0.9, cast: 3 }), ...[13.4, 17, 20.6].map((y, k) => gordo(stick(11.4 + k * 0.5, y + 1, 19.6 - k * 0.5, y - 1, 1.3), '#e8a41a', 14, { bevel: 1, shine: 0.8 })), gordo(poly([[11.6, 9], [19.4, 9], [18.4, 22], [15.5, 28.4], [12.6, 22]], 0.6), '#ffe08a', 11, { bevel: 2, shine: 0.8 })]),
  pincel: P(3, [gordo(stick(15.5, 4.6, 15.5, 12, 3), '#3a9a4a', 12, { bevel: 2, shine: 0.6 }), pieza(ball(15.5, 5, 1), '#14501f', 16), gordo(box(15.5, 14.6, 7.6, 2.8, 1), '#c8ccd8', 13, { bevel: 1.4, shine: 0.9 }), gordo(join(1, box(15.5, 20, 7, 4.4, 1), ...[-5, -1.6, 1.8, 5].map((d, k) => stick(15.5 + d, 20, 15.5 + d * 1.1, 26 + (k % 2) * 1.6, 2.1))), '#5ad05a', 11, { bevel: 2, skin: 0.9, cast: 3 })]),
  candado: P(4, [pieza(join(0, ball(15.5, 18.6, 2.3), stick(15.5, 19, 15.5, 23, 1.2)), '#3a1a5a', 17), pieza(ball(9.6, 15, 1.4, 2), BLANCO, 17, { shine: 1 }), gordo(box(15.5, 20, 9.6, 7.8, 2.6), '#a860f0', 13, { bevel: 3, shine: 0.8, cast: 3 }), gordo(cut(join(0, ball(15.5, 10.4, 7.4), box(15.5, 13, 7.4, 3, 0)), join(0, ball(15.5, 10.6, 3.8), box(15.5, 14, 3.8, 4, 0))), '#d0d4e0', 9, { bevel: 1.8, shine: 0.9 })]),
  resorte: P(5, [...[6.4, 11.4, 16.4, 21.4].map((y) => gordo(stick(7.4, y + 2.6, 23.6, y, 2.1), '#ff8a2a', 14, { bevel: 1.6, shine: 0.9, cast: 2 })), ...[9, 14, 19].map((y) => gordo(stick(23.4, y - 2, 7.6, y + 2, 1.5), '#c85a10', 9, { bevel: 1.2 })), gordo(stick(8, 26, 23, 26, 2.1), '#ff8a2a', 13, { bevel: 1.6, shine: 0.9, cast: 2 })]),
  sorete: P(6, [...[-1, 1].flatMap((d) => [pieza(ball(15.5 + d * 3, 16.6, 1.1, 1.3), NEGRO, 33), pieza(ball(15.5 + d * 3, 16.2, 2.4, 2.6), BLANCO, 31)]), pieza(linea(0.8, [13, 21.6], [15.5, 22.8], [18, 21.6]), '#3a1a10', 32), gordo(join(1, ball(16.4, 8, 2.4, 3), stick(16.4, 7, 18.4, 4.4, 1.1)), '#84502c', 28, { bevel: 2, shine: 0.6, cast: 1 }), gordo(ball(15.5, 13.4, 6.4, 4), '#7e4a28', 27, { bevel: 3, shine: 0.6, cast: 1 }), gordo(ball(15.5, 21.4, 10.4, 6.2), '#7a4624', 26, { bevel: 4, shine: 0.6, cast: 3 })]),
};
/** El aro del taladro: la pieza que lo lleva limpia su fila y su columna. */
const aro = () => model(35, 35, [...[0, 1, 2, 3].map((k) => gordo(poly([polar(17.5, 17.5, 17, k * 1.571), polar(17.5, 17.5, 11.6, k * 1.571 - 0.36), polar(17.5, 17.5, 11.6, k * 1.571 + 0.36)], 0.5), '#ff3a6a', 12, { bevel: 1.2, shine: 0.7 })), gordo(cut(ball(17.5, 17.5, 15), ball(17.5, 17.5, 12.6)), BLANCO, 9, { bevel: 1, shine: 0.9, cast: 2 })], { seed: 56020 });
const marco = (color, s) => () => model(35, 35, [gordo(cut(box(17.5, 17.5, 16.4, 16.4, 5), box(17.5, 17.5, 13.4, 13.4, 3.4)), color, 8, { bevel: 1.4, shine: 0.7, cast: 2 })], { seed: s });
/** Las vidas: cascos. */
const casco = () => model(20, 20, [pieza(ball(7.4, 7, 1.6, 1), BLANCO, 16, { shine: 1 }), gordo(box(10, 13.6, 9, 1.8, 1.6), '#ffb81a', 13, { bevel: 1.2 }), gordo(stick(10, 4, 10, 12, 1.5), '#ffe08a', 14, { bevel: 1 }), gordo(cut(ball(10, 12.6, 7.4, 8.6), box(10, 18, 12, 4, 0)), ORO, 10, { bevel: 3, shine: 0.7, cast: 2 })], { seed: 56024 });

const cosas = {
  ...piezas, aro, cursor: marco('#ffe14d', 56021), pista: marco('#ff5a9a', 56022), casco,
  chispa: () => model(12, 12, [{ d: poly(Array.from({ length: 8 }, (_, i) => polar(6, 6, i % 2 ? 1.8 : 5.4, (i * TAU) / 8)), 0.3), color: hex('#fff4b0'), tall: 4, bevel: 1, shine: 0.6 }], { seed: 56023 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'cajon', pieces: { taller }, atlases: { cosas, ella: suelto(160, 190, 68)(ELLA) } });
