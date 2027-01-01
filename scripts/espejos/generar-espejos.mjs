// Los dibujos de «El rayo rebotador», de plastilina → public/assets/espejos (npm run espejos).
//
//   npm run espejos               todo
//   npm run espejos -- cosas      sólo ese atlas (cosas, dueno) o esa pieza (taller)
//   npm run espejos -- --rapido   una pasada de prueba, con menos detalle
//
// El piso son baldosas de 32 u, diez por siete, desde (22, 32) (src/scenes/EspejosScene.ts).
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { EL } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- el taller, de arriba

const [X0, Y0, LADO] = [22, 32, 32];
const espejito = (x, y, rx, ry, col, i) => [pieza(stick(x - rx * 0.5, y + ry * 0.2, x + rx * 0.1, y - ry * 0.5, 0.9), BLANCO, 16, { shine: 1 }), pieza(ball(x, y, rx, ry), '#a8dcf4', 13, { shine: 1 }), gordo(ball(x, y, rx + 3, ry + 3), col, 11, { bevel: 2, shine: 0.7, cast: 4, seed: 54030 + i })];
const taller = () => model(480, 270, [
  // Los espejos colgados del lado del dueño, y la alfombra.
  espejito(368, 104, 10, 13, '#e8485a', 0), espejito(398, 96, 12, 9, '#5ab884', 1), espejito(430, 102, 9, 13, '#a870f0', 2), espejito(461, 97, 10, 10, ORO, 3),
  gordo(ball(424, 248, 50, 13), '#ff8a6a', 6, { bevel: 2, skin: 0.9 }), gordo(ball(424, 249, 58, 17), '#c8405a', 4, { bevel: 2, skin: 0.9 }),
  // El piso, con su borde de madera.
  ...Array.from({ length: 70 }, (_, k) => { const [c, r] = [k % 10, Math.floor(k / 10)]; return gordo(box(X0 + LADO * (c + 0.5), Y0 + LADO * (r + 0.5), LADO / 2 - 0.7, LADO / 2 - 0.7, 2.4), (c + r) % 2 ? tono('#5a4c8e', '#4e4180', 54040 + k, 12) : tono('#463a74', '#3c3166', 54040 + k, 12), 5, { bevel: 1.2, skin: 0.4, shine: 0.3, cast: 1 }); }),
  gordo(box(182, 144, 168, 120, 7), tono('#a8683a', '#8a5228', 54001, 14), 3, { bevel: 2.4, skin: 0.7, cast: 7 }),
  ...Array.from({ length: 9 }, (_, k) => pieza(stick(352 + k * 16, 176, 352 + k * 16, 270, 0.5), '#8a5a34', 1.6, { cast: 0 })), pieza(box(420, 223, 72, 48, 0), tono('#c08a54', '#a87440', 54002, 16), 1.4, { bevel: 0.4, skin: 0.7 }), gordo(box(420, 175, 72, 3, 1), '#8a5a34', 3, { bevel: 1, cast: 3 }),
  pieza(box(240, 135, 246, 141, 0), tono('#4a3f78', '#3e3468', 54003, 26), 1, { bevel: 0.2, skin: 0.9 }),
], { seed: 54000 });

// ---------------------------------------------------------------- lo que hay en cada baldosa

/** El espejo, parado de canto en diagonal (`/`): el otro lado sale girándolo. */
const espejo = (vidrio) => () => model(32, 32, [
  ...[[7, 25], [25, 7]].map(([x, y]) => gordo(ball(x, y, 3.2), vidrio ? '#5ad0c0' : ORO, 14, { bevel: 2, shine: 0.8, cast: 3 })),
  pieza(linea(0.6, [11, 19.4], [19.4, 11]), BLANCO, 15, { shine: 1 }), pieza(stick(8, 24, 24, 8, vidrio ? 1.5 : 2), vidrio ? '#d4fff4' : '#c8ecfc', 13, { shine: 1 }), gordo(stick(7, 25, 25, 7, 3.7), vidrio ? '#5ad0c0' : '#e0a42a', 10, { bevel: 1.6, shine: 0.7, cast: 5 }),
  gordo(ball(16, 16, 12.6), vidrio ? '#8ae0d4' : '#a898dc', 4, { bevel: 2, shine: 0.4, cast: 3 }),
], { seed: 54010 + (vidrio ? 1 : 0) });
const sorete = (n) => () => {
  const s = n ? -1 : 1;
  const M = tono('#8f5630', '#6e3e1c', 54020 + n, 6);
  return model(32, 32, [
    ...[-1, 1].flatMap((d) => [pieza(ball(16 + d * 3, 17.8, 1.1, 1.3), NEGRO, 33), pieza(ball(16 + d * 3, 17.4, 2.4, 2.6), BLANCO, 31)]), pieza(linea(0.8, [13.4, 23], [16, 24.2], [18.6, 23]), '#3a1a10', 32),
    gordo(join(1, ball(16 + s, 9, 2.4, 3), stick(16 + s, 8, 16 + s * 3, 5.4, 1.1)), M, 28, { bevel: 2, shine: 0.6, cast: 1 }), gordo(ball(16, 14.4, 6.4, 4), M, 27, { bevel: 3, shine: 0.6, cast: 1 }), gordo(ball(16, 22.4, 10, 6), M, 26, { bevel: 4, shine: 0.6, cast: 4 }),
  ], { seed: 54020 + n });
};
/** La lamparita: dormida o encendida. */
const lampara = (on) => () => model(32, 36, [
  ...(on ? [...[-1, 1].flatMap((d) => [pieza(ball(16 + d * 3.4, 13.4, 1.2, 1.7), NEGRO, 32, { shine: 1 })]), pieza(linea(0.9, [13, 18], [14.6, 19.6], [17.4, 19.6], [19, 18]), '#a85a14', 32), ...[-1, 1].map((d) => pieza(ball(16 + d * 6.4, 16.8, 1.7, 1.2), '#ff9a6a', 31))] : [...[-1, 1].map((d) => pieza(linea(0.8, [16 + d * 5, 14], [16 + d * 3.4, 15], [16 + d * 1.8, 14]), '#4a4a68', 32)), pieza(ball(16, 18.6, 1.1), '#4a4a68', 32)]),
  pieza(ball(11, 9, 1.8, 2.6), BLANCO, 32, { shine: 1 }), ...[25.4, 28.4].map((y) => gordo(box(16, y, 5, 1.2, 1), '#b8b4c8', 25, { bevel: 0.9, shine: 0.8 })), gordo(ball(16, 31, 3.4, 1.8), '#6a6478', 23, { bevel: 1 }),
  gordo(join(3, ball(16, 13.6, 10.4), box(16, 22, 4.6, 3, 1)), on ? '#ffe45a' : '#9a9ab8', 24, { bevel: 6, shine: 1, skin: 0.1, cast: 4 }),
], { seed: 54024 + (on ? 1 : 0) });
/** La ventana por donde entra el sol, apoyada en el borde. */
const ventana = () => model(26, 36, [
  ...[-1, 1].map((d) => pieza(ball(13 + d * 3, 16.4, 1.2, 1.6), NEGRO, 24)), pieza(linea(0.9, [10, 20.6], [13, 22], [16, 20.6]), '#a85a14', 24), gordo(ball(13, 18, 8), ORO, 18, { bevel: 4, shine: 0.6 }), ...Array.from({ length: 8 }, (_, k) => pieza(stick(...polar(13, 18, 8.6, (k * TAU) / 8 + 0.2), ...polar(13, 18, 11, (k * TAU) / 8 + 0.2), 1.1), '#ffb03a', 16)),
  pieza(box(13, 18, 9.4, 13.4, 1), '#7ac8f4', 9), gordo(box(13, 18, 12.4, 16.6, 3), '#f8f0e0', 8, { bevel: 2.4, cast: 4 }),
], { seed: 54026 });

// ---------------------------------------------------------------- los carteles

const lupita = () => model(30, 30, [pieza(ball(10, 9, 2, 1.4), BLANCO, 12), gordo(cut(ball(13, 13, 9), ball(13, 13, 6.4)), ORO, 10, { bevel: 1.4, shine: 0.8 }), pieza(ball(13, 13, 7), '#bfe8f8', 7, { shine: 1 }), gordo(stick(20, 20, 26, 26, 2.4), '#a85a2c', 8, { bevel: 1.6 })], { seed: 54060 });
const anillo = (color, s) => () => model(36, 36, [gordo(cut(box(18, 18, 16.6, 16.6, 5), box(18, 18, 13.4, 13.4, 3.4)), color, 8, { bevel: 1.4, shine: 0.7, cast: 2 })], { seed: s });
/** Las vidas: soles chiquitos. */
const sol = () => model(20, 20, [...[-1, 1].map((d) => pieza(ball(10 + d * 2.4, 9, 1, 1.4), NEGRO, 16)), pieza(linea(0.8, [7.6, 12], [10, 13.2], [12.4, 12]), '#a85a14', 16), gordo(ball(10, 10, 6.4), ORO, 10, { bevel: 3, shine: 0.7 }), ...Array.from({ length: 8 }, (_, k) => pieza(stick(...polar(10, 10, 7, (k * TAU) / 8), ...polar(10, 10, 8.8, (k * TAU) / 8), 1), '#ffb03a', 8))], { seed: 54063 });

const cosas = {
  espejo: espejo(false), vidrio: espejo(true), sorete0: sorete(0), sorete1: sorete(1), apagada: lampara(false), prendida: lampara(true), ventana, cursor: anillo('#ffe14d', 54061), ayuda: anillo('#ff2a6a', 54062), lupita, sol,
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'espejos', pieces: { taller }, atlases: { cosas, dueno: suelto(104, 128, 44)(EL) } });
