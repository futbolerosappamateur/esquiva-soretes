// Los dibujos de «Los clavados de la abuela», de plastilina → public/assets/clavados (npm run clavados).
//
//   npm run clavados               todo
//   npm run clavados -- cosas      sólo ese atlas (cosas, abuela) o esa pieza (club, agua)
//   npm run clavados -- --rapido   una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { ABUELA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- las cosas

/** Un sorete en su salvavidas, que toma sol. */
const sorete = (k) => () => model(54, 46, [
  k ? [-1, 1].map((d) => pieza(linea(0.8, [27 + d * 4.6 - 2.2, 19], [27 + d * 4.6, 20], [27 + d * 4.6 + 2.2, 19]), NEGRO, 36)) : [-1, 1].map((d) => [pieza(ball(27 + d * 4.2, 19.4, 1.5, 2), NEGRO, 36), pieza(ball(27 + d * 4.4, 19, 3.1, 3.6), BLANCO, 34)]), pieza(linea(0.9, [23.6, 25.4], [27, 27.2], [30.4, 25.4]), '#3a1a10', 36),
  // El salvavidas, por delante.
  [0, 1, 2, 3, 4].map((i) => gordo(stick(6 + i * 9.4, 34.4, 10.4 + i * 9.4, 34.4 + (i === 2 ? 0.6 : 0), 5.4), i % 2 ? BLANCO : '#ff5a5a', 32, { bevel: 4, shine: 0.8, cast: 2 })),
  gordo(join(1, ball(27.6, 7.6, 2.8, 3.2), stick(27.6, 7, 30.4, 4.8, 1.2)), '#8a5630', 28, { bevel: 2, shine: 0.6 }), gordo(ball(27, 13.6, 7.6, 4.8), '#84502c', 27, { bevel: 3.4, shine: 0.6 }), gordo(ball(27, 21.6, 11.4, 6.4), '#7e4a28', 26, { bevel: 4, shine: 0.6 }), gordo(ball(27, 30, 15, 7), '#724020', 25, { bevel: 4.6, shine: 0.6 }),
  gordo(ball(27, 30, 23, 6), '#f4ece4', 14, { bevel: 4, shine: 0.6, cast: 0 }),
], { seed: 65000 + k });
/** La salpicada: gotas que saltan para todos lados. `n`: 0 finita, 1 grandota. */
const chapuzon = (n) => () => {
  const [w, h] = n ? [110, 64] : [44, 40];
  const c = w / 2;
  const P = n ? [[-46, 26, 4], [-36, 12, 6], [-22, 22, 7], [-10, 8, 6], [6, 16, 7], [18, 6, 5], [26, 20, 7], [38, 14, 5], [47, 28, 4], [0, 32, 9], [-28, 36, 9], [28, 36, 9]] : [[-14, 22, 2.6], [-8, 12, 3], [0, 7, 3.2], [7, 14, 2.8], [14, 23, 2.4], [0, 20, 4.4]];
  return model(w, h, [
    P.map(([x, y, r]) => [pieza(ball(c + x - r * 0.3, y - r * 0.35, r * 0.3), BLANCO, 22), gordo(ball(c + x, y, r, r * 1.15), '#a8e8ff', 16, { bevel: r * 0.7, shine: 1, cast: 2 })]),
    gordo(join(3, ...P.slice(n ? 9 : 5).map(([x, y, r]) => stick(c + x * 0.7, h, c + x, y, r * 0.9))), '#7ad4fc', 10, { bevel: 4, shine: 1, cast: 2 }), gordo(ball(c, h - 2, c * 0.86, 6), BLANCO, 8, { bevel: 3, cast: 0 }),
  ], { seed: 65010 + n });
};
const cosas = {
  sorete0: sorete(0), sorete1: sorete(1), chapuzon0: chapuzon(0), chapuzon1: chapuzon(1),
  // El trampolín: la tabla, con su baranda y su apoyo en la torre.
  trampolin: () => model(140, 40, [
    gordo(stick(8, 27, 133, 27, 3), tono('#4fb8f0', '#7ad0ff', 65020, 8), 22, { bevel: 2, shine: 0.6, cast: 4 }), [0, 1, 2, 3].map((i) => pieza(box(112 + i * 6, 25.6, 1.4, 1.6, 0.4), BLANCO, 26)),
    gordo(box(40, 33.6, 42, 5, 2), '#e8e4f0', 16, { bevel: 2, cast: 5 }), gordo(linea(1.5, [6, 26], [6, 6], [70, 6], [76, 12], [76, 26]), ORO, 18, { bevel: 1.2, shine: 0.8, cast: 3 }), gordo(linea(1.3, [40, 26], [40, 6]), ORO, 17, { bevel: 1, shine: 0.8 }), gordo(linea(1.1, [6, 16], [76, 16]), ORO, 17, { bevel: 0.9, shine: 0.8 }),
  ], { seed: 65020 }),
  gorra: () => model(18, 15, [[[5.4, 6, '#ffffff'], [11.6, 5.4, '#ffcf3a']].map(([x, y, c]) => [pieza(ball(x, y, 0.8), '#ff8a3a', 15), Array.from({ length: 5 }, (_, k) => pieza(ball(...polar(x, y, 1.5, (k * TAU) / 5), 1.1), c, 13))]), gordo(box(9, 11.6, 7.8, 1.4, 1), '#ff9ac4', 11, { bevel: 1 }), gordo(cut(ball(9, 10, 7, 8), box(9, 18, 10, 6)), '#ff5a98', 8, { bevel: 2.6, shine: 0.8 })], { seed: 65030 }),
  // Una media vuelta por dar (se prende al darla).
  giro: () => model(14, 14, [gordo(cut(cut(ball(7, 7, 5.6), ball(7, 7, 3)), poly([[7, 7], [14, 1], [14, 8]], 0)), BLANCO, 8, { bevel: 1.2, shine: 0.6 }), gordo(poly([[8.4, 6.6], [13.6, 6.6], [11, 10.6]], 0.3), BLANCO, 9, { bevel: 0.8 })], { seed: 65031 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

// ---------------------------------------------------------------- el club

const hincha = (x, y, s, piel, pelo, ropa, i) => [
  [-1, 1].map((d) => pieza(ball(x + d * 2.1 * s, y - 0.4 * s, 0.7 * s, 0.95 * s), NEGRO, 21)), i % 3 ? pieza(linea(0.5 * s, [x - 1.8 * s, y + 2 * s], [x, y + 3 * s], [x + 1.8 * s, y + 2 * s]), '#8a2a2a', 21) : pieza(ball(x, y + 2.4 * s, 1.1 * s, 1.3 * s), '#8a2a2a', 21),
  gordo(ball(x, y - 3.6 * s, 5.4 * s, 3.4 * s), pelo, 19, { bevel: 1.6, cast: 0 }), gordo(ball(x, y, 5 * s, 5.4 * s), piel, 17, { bevel: 2.4, cast: 2 }),
  i % 2 ? [-1, 1].map((d) => [gordo(ball(x + d * 9 * s, y - 7 * s, 1.7 * s), piel, 16, { bevel: 1 }), gordo(stick(x + d * 5 * s, y + 8 * s, x + d * 9 * s, y - 5 * s, 1.7 * s), ropa, 14, { bevel: 1 })]) : [],
  gordo(join(2, ball(x, y + 11 * s, 7 * s, 6 * s), box(x, y + 15 * s, 7 * s, 5 * s, 2)), ropa, 13, { bevel: 2.4, cast: 3 }),
];
const [PIELES, PELOS, ROPAS] = [['#f4c8a0', '#b87850', '#8a5234', '#f8d0b0', '#e0a878'], ['#3a1f14', '#e8b84a', '#181010', '#b8602a', '#e8e4ec'], ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a']];
const fila = (x0, x1, y, paso, s, desde) => Array.from({ length: Math.floor((x1 - x0) / paso) }, (_, i) => hincha(x0 + paso * (i + 0.5) + ((i * 7) % 5) - 2, y + ((i * 11) % 4), s, PIELES[(i * 3 + desde) % 5], PELOS[(i * 2 + desde) % 5], ROPAS[(i + desde) % 6], i + desde));
const club = () => model(480, 270, [
  // La torre de la pileta, con su escalera.
  Array.from({ length: 13 }, (_, k) => gordo(stick(24, 62 + k * 15, 46, 62 + k * 15, 1.5), '#d4dce8', 27, { bevel: 1.2, shine: 0.8, cast: 2 })), [24, 46].map((x) => gordo(stick(x, 50, x, 262, 2), '#eef2f8', 29, { bevel: 1.4, shine: 0.8, cast: 4 })),
  gordo(box(70, 168, 17, 112, 3), tono('#8a7af8', '#a090ff', 65040, 12), 20, { bevel: 4, cast: 7 }), [0, 1, 2, 3, 4].map((k) => pieza(ball(70, 78 + k * 34, 6), BLANCO, 23)),
  // El borde de la pileta.
  gordo(box(70, 258, 80, 21, 4), tono('#f4e8d8', '#fff8ec', 65041, 8), 26, { bevel: 4, cast: 5 }), gordo(box(472, 258, 22, 21, 4), tono('#f4e8d8', '#fff8ec', 65042, 8), 26, { bevel: 4, cast: 5 }),
  pieza(box(310, 252, 180, 18, 0), '#2f9ad8', 4),
  // La tribuna llena, con el piso de baldosas adelante.
  ...Array.from({ length: 15 }, (_, k) => pieza(box(126 + k * 25, 231, 0.6, 9, 0), '#d8c8b4', 6)), gordo(box(310, 231, 200, 10, 1), tono('#f0e0cc', '#fff0dc', 65045, 10), 5, { bevel: 2, cast: 0 }),
  gordo(box(310, 214, 190, 9, 2), '#3f7ae0', 24, { bevel: 2, cast: 5 }), Array.from({ length: 9 }, (_, k) => gordo(estrella5(150 + k * 40, 214.4, 6), k % 2 ? BLANCO : ORO, 27, { bevel: 1.4, cast: 2 })),
  fila(112, 470, 184, 24, 0.9, 0), gordo(box(310, 204, 190, 8, 1), '#c8874a', 11, { bevel: 2, cast: 2 }), fila(122, 470, 152, 26, 0.84, 2), gordo(box(310, 176, 190, 8, 1), '#d89a5c', 9, { bevel: 2, cast: 2 }), fila(112, 470, 122, 25, 0.78, 4), gordo(box(310, 146, 190, 10, 1), '#e8ae70', 7, { bevel: 2, cast: 2 }), gordo(box(310, 128, 190, 26, 2), '#f4c48a', 5, { bevel: 2, cast: 4 }),
  // Los banderines y el cielo.
  Array.from({ length: 17 }, (_, k) => { const x = 104 + k * 23; const y = 50 + 9 * Math.abs(Math.sin(k * 0.55)); return gordo(poly([[x - 7, y], [x + 7, y], [x, y + 13]], 0.8), ROPAS[k % 6], 7, { bevel: 1.2, cast: 3 }); }),
  ...[[150, 84, 0.8], [318, 90, 1], [440, 80, 0.8], [226, 34, 0.9], [396, 36, 1.1]].map(([x, y, s]) => gordo(join(3, ball(x, y, 16 * s, 7 * s), ball(x - 10 * s, y + 2 * s, 10 * s, 5 * s), ball(x + 11 * s, y + 2 * s, 11 * s, 5 * s)), BLANCO, 3, { bevel: 4, cast: 3 })),
  pieza(box(240, 135, 250, 140, 0), (x, y) => mixColor(hex('#6ac4f8'), hex('#d4f2ff'), clamp(y / 170 + 0.1 * fbm(x, y, 30, 3, 65043))), 1, { bevel: 0.2, skin: 0.5 }),
], { seed: 65044 });
/** El agua de adelante, que tapa lo que se hunde (en el juego va un poco transparente). */
const agua = () => model(300, 36, [
  Array.from({ length: 7 }, (_, k) => pieza(join(0, ball(24 + k * 42, 18 + (k % 3) * 5, 10, 1.3), ball(33 + k * 42, 19 + (k % 3) * 5, 7, 1.1)), '#c8f0ff', 16)),
  gordo(join(4, ...Array.from({ length: 13 }, (_, k) => ball(k * 25, 9, 16, 5)), box(150, 24, 156, 15, 0)), tono('#2f9ad8', '#4ab8f0', 65050, 12), 10, { bevel: 4, shine: 0.9, cast: 0 }),
], { seed: 65051 });

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'clavados', pieces: { club, agua }, atlases: { cosas, abuela: suelto(92, 96, 44)(ABUELA) } });
