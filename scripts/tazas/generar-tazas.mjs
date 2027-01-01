// Los dibujos de «Las tazas locas», de plastilina → public/assets/tazas (npm run tazas).
//
//   npm run tazas               todo
//   npm run tazas -- cosas      sólo ese atlas (cosas, ella) o esa pieza (feria)
//   npm run tazas -- --rapido   una pasada de prueba, con menos detalle
//
// Cada taza se arma con cuatro dibujos del mismo tamaño: el fondo, quien viaja, el frente y la tapa (src/scenes/TazasScene.ts).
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
const COLORES = ['#e8432f', '#ffcf3a', '#4f9af0', '#5ab84a', '#a870f0', '#ff8ab4'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- la kermés, de fondo

const [CX, CY] = [240, 172];
const elipse = (y, x) => Math.hypot((x - CX) / 210, (y - CY) / 80);
const guirnalda = (x0, x1, y, n, s) => Array.from({ length: n }, (_, k) => { const t = (k + 0.5) / n; const [x, yy] = [x0 + (x1 - x0) * t, y + 44 * t * (1 - t) * 1.2]; return [gordo(ball(x, yy + 4, 3), COLORES[(k + s) % 6], 9, { bevel: 2, shine: 1, cast: 2 }), pieza(ball(x, yy, 1.3), NEGRO, 8)]; });
const feria = () => model(480, 270, [
  guirnalda(-4, 164, 26, 10, 0), guirnalda(160, 322, 26, 10, 2), guirnalda(318, 484, 26, 10, 4), ...[162, 320].map((x) => pieza(ball(x, 27, 2.4), ORO, 9)),
  // La plataforma: gira toda junta.
  gordo(ball(CX, CY, 22, 8), ORO, 18, { bevel: 4, shine: 0.8 }), pieza(ball(CX, CY, 196, 71), (x, y) => { const a = Math.atan2((y - CY) / 71, (x - CX) / 196); return hex(Math.floor((a / TAU + 1) * 16) % 2 ? '#ffd9e8' : '#ff9cc0'); }, 12, { bevel: 1.4, skin: 0.5, cast: 2 }),
  ...Array.from({ length: 22 }, (_, k) => { const a = (k * TAU) / 22; return pieza(ball(CX + 203 * Math.cos(a), CY + 75.4 * Math.sin(a), 2.4, 2), k % 2 ? '#fff4a0' : BLANCO, 15, { shine: 1 }); }),
  gordo(ball(CX, CY, 210, 80), '#d8406a', 9, { bevel: 2.4, shine: 0.6, cast: 3 }), gordo(join(0, ball(CX, CY + 12, 210, 80), box(CX, CY + 6, 210, 6, 0)), '#8a2a5a', 7, { bevel: 2, cast: 8 }),
  // El pasto, los árboles y la noria, a lo lejos.
  pieza(box(240, 200, 246, 90, 0), tono('#6ac46a', '#4fa858', 58001, 18), 4, { skin: 0.9, bevel: 2 }), ...[[24, 104, 30], [66, 108, 22], [420, 106, 26], [462, 102, 32]].map(([x, y, r], i) => gordo(join(4, ball(x, y - r * 0.5, r, r * 0.9), ball(x - r * 0.6, y, r * 0.7), ball(x + r * 0.6, y, r * 0.7)), tono('#3f9a5a', '#5ab86a', 58002 + i, 7), 3.6, { bevel: 7, skin: 1 })),
  ...Array.from({ length: 8 }, (_, k) => { const [x, y] = polar(348, 74, 29, (k * TAU) / 8 + 0.2); return pieza(ball(x, y, 4.6), COLORES[k % 6], 3.4, { bevel: 2 }); }), pieza(join(0, cut(ball(348, 74, 30), ball(348, 74, 27.6)), ...Array.from({ length: 4 }, (_, k) => stick(...polar(348, 74, 29, k * 0.785), ...polar(348, 74, 29, k * 0.785 + Math.PI), 0.8)), stick(348, 74, 334, 118, 1.6), stick(348, 74, 362, 118, 1.6)), '#f0e8ff', 3, { bevel: 0.8 }),
  // La carpa.
  ...[0, 1, 2, 3, 4].map((k) => pieza(poly([[138, 54], [104 + k * 13.6, 92], [117.6 + k * 13.6, 92]], 0.2), k % 2 ? BLANCO : '#e8485a', 3.6, { bevel: 1 })), pieza(box(138, 104, 31, 14, 1), (x) => hex(Math.floor(x / 7) % 2 ? '#fff0f0' : '#f07a8a'), 3.2, { bevel: 1 }), pieza(poly([[138, 44], [150, 48], [138, 53]], 0.3), ORO, 3.8),
  pieza(box(240, 135, 246, 141, 0), (x, y) => mixColor(hex('#7ac8f4'), hex('#fce4c8'), clamp((y - 10) / 100)), 1, { bevel: 0.2, skin: 0.7 }),
], { seed: 58000 });

// ---------------------------------------------------------------- las tazas (64 × 60; la base, en y = 55)

const T = (i, partes) => () => model(64, 60, partes, { seed: 58010 + i });
const BOCA = 22;
const mitad = (d, abajo) => cut(d, abajo ? box(32, BOCA - 40, 60, 40, 0) : box(32, BOCA + 40, 60, 40, 0));
const lunares = (x, y) => (Math.hypot(((x + 4.5) % 13) - 6.5, ((y + 2) % 11) - 5.5) < 2.6 ? hex(BLANCO) : hex('#4fa4f0'));
const ojitos = (x, y, d, r) => [-1, 1].flatMap((k) => [pieza(ball(x + k * d - r * 0.16, y - r * 0.3, r * 0.2), BLANCO, 34), pieza(ball(x + k * d, y, r * 0.5, r * 0.66), NEGRO, 32), pieza(ball(x + k * d, y, r, r * 1.16), BLANCO, 30)]);
const brazos = (piel) => [-1, 1].map((k) => gordo(stick(32 + k * 9, 24, 32 + k * 17, 7, 2.7), piel, 15, { bevel: 2, cast: 2 }));
const chico = (i, piel, pelo, remera, mas) => T(i, [pieza(linea(1, [28.4, 18], [32, 20.2], [35.6, 18]), '#8a2a2a', 32), ojitos(32, 12.4, 4.2, 3), ...[-1, 1].map((k) => pieza(ball(32 + k * 7.6, 16.4, 2, 1.4), '#ff8a8a', 30)), ...mas(pelo), gordo(ball(32, 14, 10.6, 10.4), piel, 22, { bevel: 6, cast: 2 }), gordo(cut(ball(32, 10.6, 12.2, 10.6), box(32, 26, 20, 11, 0)), pelo, 18, { bevel: 4, skin: 0.9 }), brazos(piel), gordo(box(32, 31, 10, 7, 4), remera, 14, { bevel: 3 })]);
const cosas = {
  fondo: T(0, [pieza(ball(32, BOCA + 1, 21, 5), '#1f4a80', 6), gordo(ball(32, BOCA, 24.6, 7.4), '#a8d8ff', 5, { bevel: 1.6, shine: 0.9, cast: 0 })]),
  taza: T(1, [pieza(ball(17.4, 33, 1.8, 5), BLANCO, 26, { shine: 1 }), gordo(cut(mitad(ball(32, BOCA, 24.6, 7.4), true), ball(32, BOCA, 22, 5.4)), BLANCO, 20, { bevel: 1, shine: 0.9, cast: 2 }), gordo(cut(join(2, mitad(ball(32, BOCA, 24, 31), true), box(32, 50, 9, 3, 1.4)), ball(32, BOCA, 23.4, 6.8)), lunares, 16, { bevel: 7, shine: 0.9, cast: 3 }), gordo(cut(ball(57, 33, 6.4, 7.4), ball(56.4, 33, 3, 4)), '#4fa4f0', 10, { bevel: 2, shine: 0.9 }), gordo(ball(32, 54, 21, 4), '#ffe08a', 8, { bevel: 2, shine: 0.7, cast: 3 })]),
  tapa: T(2, [pieza(ball(22, 12, 4, 2.2), BLANCO, 24, { shine: 1 }), gordo(ball(32, 3.8, 3.6), ORO, 22, { bevel: 2.4, shine: 0.9, cast: 2 }), ...[20, 32, 44].map((x, k) => pieza(estrella5(x, k === 1 ? 15.6 : 17.4, 3), ORO, 23, { shine: 0.7 })), gordo(join(0, mitad(ball(32, BOCA, 25.4, 16.6), false), ball(32, BOCA, 25.4, 7.6)), '#f0507a', 14, { bevel: 5, shine: 0.8, cast: 3 })]),
  nene: chico(3, '#f4c8a0', '#8a4a24', '#5ab84a', (pelo) => [gordo(poly([[24, 5], [32, 2.4], [41, 5], [37, 9], [33, 6.4], [28, 9]], 1.4), pelo, 27, { bevel: 1.6, skin: 0.9 })]),
  nena: chico(4, '#a86a40', '#2a1814', '#ffb03a', (pelo) => [...[-1, 1].flatMap((k) => [pieza(ball(32 + k * 11.4, 6.6, 1.8), '#ff5a8a', 28), gordo(ball(32 + k * 14.6, 8, 3.8, 4.6), pelo, 24, { bevel: 2, skin: 0.9 })]), gordo(cut(ball(32, 7.4, 10, 5), ball(32, 12, 9, 5)), pelo, 27, { bevel: 1.6, skin: 0.9 })]),
  sorete: T(5, [pieza(linea(1, [28, 19.4], [32, 21.4], [36, 19.4]), '#3a1a10', 34), ojitos(32, 13.6, 4, 2.9), gordo(join(1, ball(33, 2.8, 2, 2.4), stick(33, 2, 35, 0.6, 0.9)), '#84502c', 28, { bevel: 1.6, shine: 0.6, cast: 1 }), gordo(ball(32, 8, 7, 4.2), '#7e4a28', 27, { bevel: 3, shine: 0.6, cast: 1 }), gordo(ball(32, 15, 11, 5.4), '#7a4624', 25, { bevel: 4, shine: 0.6, cast: 2 }), gordo(ball(32, 23.4, 14, 7), '#724020', 23, { bevel: 4, shine: 0.6, cast: 2 })]),
  cursor: () => model(22, 20, [gordo(poly([[3, 3], [19, 3], [11, 17]], 1.6), ORO, 10, { bevel: 2.4, shine: 0.9, cast: 2 })], { seed: 58020 }),
  globo: () => model(20, 20, [pieza(ball(7.4, 5.8, 1.6, 2), BLANCO, 16, { shine: 1 }), gordo(join(0.6, ball(10, 8.6, 6.4, 7.2), poly([[8.4, 17.6], [11.6, 17.6], [10, 14.6]], 0.2)), '#f0507a', 10, { bevel: 4, shine: 0.9, cast: 2 }), pieza(stick(10, 17, 11, 20, 0.5), BLANCO, 6)], { seed: 58021 }),
  chispa: () => model(12, 12, [{ d: poly(Array.from({ length: 8 }, (_, i) => polar(6, 6, i % 2 ? 1.8 : 5.4, (i * TAU) / 8)), 0.3), color: hex('#fff4b0'), tall: 4, bevel: 1, shine: 0.6 }], { seed: 58022 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'tazas', pieces: { feria }, atlases: { cosas, ella: suelto(108, 132, 46)(ELLA) } });
