// Los dibujos de «El enredo de cables», de plastilina → public/assets/cables (npm run cables).
//
//   npm run cables               todo
//   npm run cables -- cosas      sólo ese atlas (cosas, ella) o esa pieza (taller)
//   npm run cables -- --rapido   una pasada de prueba, con menos detalle
//
// Los cables son blancos: cada uno toma su color en el juego.
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { ELLA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const aro = (x, y, r, g) => cut(ball(x, y, r), ball(x, y, r - g));
const [NEGRO, BLANCO, CREMA, ORO, PLATA] = ['#2b2730', '#ffffff', '#fff6e4', '#ffcf3a', '#c8d0dc'];
/** Los mismos colores que en la escena, en el mismo orden. */
const COLORES = ['#e8432f', '#ffc828', '#3f7cf0', '#48b244', '#a060f0', '#ff84c0', '#f4f0ea'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- los aparatos (48 × 48)

/** Dormido o despierto. */
const cara = (x, y, s, on, tall = 24) => [
  [-1, 1].map((d) => (on ? pieza(ball(x + d * 3.4 * s, y, 1.1 * s, 1.5 * s), NEGRO, tall) : pieza(linea(0.55 * s, [x + d * 3.4 * s - 1.5 * s, y], [x + d * 3.4 * s, y + 0.8 * s], [x + d * 3.4 * s + 1.5 * s, y]), NEGRO, tall))),
  on ? pieza(both(ball(x, y + 2.6 * s, 2.3 * s, 2.5 * s), box(x, y + 4.6 * s, 4 * s, 2 * s, 0)), '#8a2438', tall) : pieza(linea(0.5 * s, [x - 1.2 * s, y + 3.6 * s], [x + 1.2 * s, y + 3.6 * s]), NEGRO, tall),
];
/** La figurita de cada color, para reconocerlo sin el color. */
const figurita = (k, x, y, r) => [ball(x, y, r * 0.9), box(x, y, r * 0.8, r * 0.8, 0.3), poly([[x - r, y + r * 0.8], [x + r, y + r * 0.8], [x, y - r]], 0.3), estrella5(x, y, r * 1.2), poly([[x, y - r * 1.1], [x + r, y], [x, y + r * 1.1], [x - r, y]], 0.3), join(0.4, ball(x - r * 0.45, y - r * 0.3, r * 0.55), ball(x + r * 0.45, y - r * 0.3, r * 0.55), poly([[x - r * 0.95, y - r * 0.1], [x + r * 0.95, y - r * 0.1], [x, y + r]], 0.2)), join(0, box(x, y, r, r * 0.34, 0.2), box(x, y, r * 0.34, r, 0.2))][k];
/** La chapa de color de abajo, con su figurita en la esquina. */
const chapa = (k) => [pieza(figurita(k, 39.4, 39.4, 3.2), k === 1 || k === 6 ? NEGRO : BLANCO, 27), gordo(ball(39.4, 39.4, 5.2), k === 6 ? '#d8d0c8' : mixColor(hex(COLORES[k]), hex('#000000'), 0.28), 24, { bevel: 1.2, cast: 2 }), gordo(box(24, 24, 20.6, 20.6, 7), COLORES[k], 9, { bevel: 3, shine: 0.5, cast: 3 })];
const APARATOS = [
  // La lámpara.
  (on) => [cara(24, 18, 1.05, on), on ? [-2, -1, 0, 1, 2].map((k) => pieza(linea(0.9, polar(24, 18, 17, Math.PI / 2 * 3 + k * 0.5), polar(24, 18, 19.4, Math.PI / 2 * 3 + k * 0.5)), '#fff6a0', 20)) : [], gordo(poly([[17, 9], [31, 9], [37, 25], [11, 25]], 2), on ? '#fff08a' : '#c8b8a8', 18, { bevel: 4 }), gordo(stick(24, 24, 24, 37, 1.6), PLATA, 14, { bevel: 1, shine: 1 }), gordo(ball(24, 38, 8.4, 3), CREMA, 15, { bevel: 2 })],
  // La radio.
  (on) => [cara(17.4, 25, 0.9, on, 26), pieza(ball(17.4, 26, 7), on ? '#fff0c8' : '#cbbfae', 20), [-1, 1].map((d) => gordo(ball(32 + d * 3.2, 31, 2), ORO, 21, { bevel: 1, shine: 0.9 })), pieza(box(32, 22.4, 6, 3, 1), on ? '#8af0b0' : '#5a6a6a', 21), pieza(box(on ? 34 : 29.6, 22.4, 0.6, 3, 0), '#e8432f', 22), gordo(box(24, 26, 17, 10.4, 3.4), '#8a5230', 17, { bevel: 3, shine: 0.6 }), gordo(linea(0.8, [35, 16], on ? [40, 5] : [43, 9]), PLATA, 13, { bevel: 0.6, shine: 1 }), pieza(ball(on ? 40 : 43, on ? 5 : 9, 1.5), '#e8432f', 15), gordo(linea(1.4, [14, 16], [14, 11], [28, 11], [28, 16]), '#6a3a20', 13, { bevel: 1 })],
  // El ventilador.
  (on) => [cara(24, 19.4, 0.62, on, 27), gordo(ball(24, 20, 5.2), CREMA, 23, { bevel: 2 }), [0, 1, 2, 3].map((k) => { const a = k * TAU / 4 + (on ? 0.9 : 0.2); const [x, y] = polar(24, 20, 8.2, a); return gordo(join(1, ball(x, y, 4.6), stick(24, 20, x, y, 2.6)), on ? '#8ae4ff' : '#9ab0bc', 18, { bevel: 2, shine: 0.6 }); }), pieza(aro(24, 20, 15, 1.7), PLATA, 21, { shine: 1 }), gordo(ball(24, 20, 14), '#e4ecf4', 13, { bevel: 1.4 }), gordo(stick(24, 32, 24, 39, 2), PLATA, 12, { bevel: 1 }), gordo(box(24, 40, 8, 2.2, 1.6), CREMA, 15, { bevel: 1.4 })],
  // La tele.
  (on) => [cara(21, 24, 1.15, on, 26), pieza(box(21, 25.4, 10, 8, 3), on ? '#9af0ff' : '#4a5468', 21, { shine: 0.8 }), [0, 1].map((k) => gordo(ball(35.4, 21 + k * 6, 1.9), ORO, 21, { bevel: 1, shine: 0.9 })), [0, 1].map((k) => pieza(box(35.4, 32 + k * 2, 2.4, 0.5, 0), '#5a2a1a', 20)), gordo(box(24, 26, 17.4, 11.6, 3.6), '#d8782e', 17, { bevel: 3, shine: 0.5 }), [-1, 1].map((d) => [gordo(linea(0.8, [24, 15], [24 + d * 9, 5]), PLATA, 12, { bevel: 0.6, shine: 1 }), pieza(ball(24 + d * 9, 5, 1.4), PLATA, 14, { shine: 1 }), gordo(stick(24 + d * 10, 36, 24 + d * 12, 41, 1.5), '#6a3a20', 12, { bevel: 1 })])],
  // La licuadora.
  (on) => [cara(24, 21, 1, on, 27), pieza(poly([[16.6, on ? 13.4 : 20], [31.4, on ? 13.4 : 20], [29.4, 29], [18.6, 29]], 1), on ? '#ff6a9a' : '#e0a0b0', 21), on ? [[19, 17], [28.6, 24], [21.4, 26.4]].map(([x, y]) => pieza(ball(x, y, 1.1), '#ffd0e0', 24)) : [], gordo(poly([[14.6, 9], [33.4, 9], [30.6, 30.6], [17.4, 30.6]], 1.6), '#dff4fc', 17, { bevel: 2, shine: 1 }), gordo(linea(1.5, [32.4, 12], [38, 13], [37, 23], [31.6, 25]), '#dff4fc', 14, { bevel: 1, shine: 1 }), gordo(box(24, 7.4, 10.6, 2, 1.2), '#4a4458', 20, { bevel: 1.4 }), pieza(ball(24, 36.4, 2), on ? '#5af07a' : '#8a3a3a', 23, { shine: 1 }), gordo(poly([[16.6, 31], [31.4, 31], [34, 42], [14, 42]], 2), CREMA, 18, { bevel: 2.6 })],
  // La tostadora.
  (on) => [cara(23, 27, 1.1, on, 26), [-1, 1].map((d) => gordo(join(1.6, box(23 + d * 5.8, on ? 13 : 19.4, 4.2, 5, 1.6), ball(23 + d * 5.8 - 2, on ? 9 : 15.6, 3), ball(23 + d * 5.8 + 2, on ? 9 : 15.6, 3)), on ? '#e8a04a' : '#f4d8a8', 13, { bevel: 1.6, skin: 0.7 })), pieza(box(23, 19.4, 12, 1.2, 0.8), '#4a4458', 20), gordo(box(38.6, on ? 31 : 24, 2.4, 1.8, 0.9), NEGRO, 19, { bevel: 1 }), gordo(box(23, 28, 15.6, 10, 5), PLATA, 17, { bevel: 4, shine: 1 }), [-1, 1].map((d) => gordo(box(23 + d * 9, 38.6, 3, 1.8, 0.8), NEGRO, 12, { bevel: 1 }))],
  // La pava.
  (on) => [cara(22, 26, 1.1, on, 27), on ? [[38, 13, 2.4], [41, 8, 3], [36.6, 5, 2.2]].map(([x, y, r]) => gordo(ball(x, y, r), '#ffffff', 20, { bevel: 1.4 })) : [], gordo(ball(22, 11.6, 2.4), '#e8432f', 23, { bevel: 1.4, shine: 0.9 }), gordo(both(ball(22, 17, 9.4, 5), box(22, 13, 12, 4, 0)), '#4aa0a8', 21, { bevel: 1.6, shine: 0.8 }), gordo(join(3, ball(22, 27, 14, 11.6), box(22, 34.6, 11, 3.4, 2)), '#5ac0c8', 18, { bevel: 5, shine: 0.9 }), gordo(linea(2.4, [33, 29], [37, 23], [39, 18]), '#4aa0a8', 15, { bevel: 1.6, shine: 0.8 }), gordo(linea(1.6, [10, 22], [9, 8], [14, 5], [30, 5], [34, 9], [33, 19]), '#4a3a34', 12, { bevel: 1.2 })],
];
const enchufe = (k) => () => model(48, 48, [
  [-1, 1].map((d) => pieza(box(24 + d * 4.4, 21.4, 1.5, 3.6, 0.6, d * 0.42), NEGRO, 24)), pieza(box(24, 29.4, 1.4, 2.6, 0.5), NEGRO, 24),
  gordo(ball(24, 24, 11.6), '#fffdf6', 18, { bevel: 2, shine: 0.6, cast: 2 }), gordo(box(24, 24, 15, 15, 4), '#ece4d8', 14, { bevel: 2, shine: 0.5 }), chapa(k),
], { seed: 61020 + k });

// ---------------------------------------------------------------- los cables

/** Un tramo de cable que sale por los lados de `m` (1 arriba, 2 derecha, 4 abajo, 8 izquierda). Con un solo lado, termina en ficha. */
const LADOS = { 1: [0, -1], 2: [1, 0], 4: [0, 1], 8: [-1, 0] };
const tramo = (m) => () => {
  const van = [1, 2, 4, 8].filter((b) => m & b).map((b) => LADOS[b]);
  const R = 6.2;
  if (van.length === 1) {
    const [x, y] = van[0];
    return model(48, 48, [gordo(ball(24, 24, 9), '#ffffff', 14, { bevel: 4, shine: 0.7 }), gordo(stick(24, 24, 24 + x * 40, 24 + y * 40, R), '#f4f2f4', 10, { bevel: 4.6, shine: 0.6 })], { seed: 61040 });
  }
  const [a, b] = van;
  let forma;
  if (a[0] + b[0] === 0 && a[1] + b[1] === 0) forma = stick(24 + a[0] * 40, 24 + a[1] * 40, 24 + b[0] * 40, 24 + b[1] * 40, R);
  else {
    // Una vuelta redonda, de borde a borde.
    const g = 15;
    const arco = Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * (Math.PI / 2); return [24 + (a[0] + b[0]) * g - g * (b[0] * Math.cos(Math.PI / 2 - t) + a[0] * Math.cos(t)), 24 + (a[1] + b[1]) * g - g * (b[1] * Math.cos(Math.PI / 2 - t) + a[1] * Math.cos(t))]; });
    // El arco arranca sobre el brazo de `b` y termina sobre el de `a`.
    const [p, q] = [arco[0], arco[8]];
    const cerca = (v) => (Math.hypot(24 + v[0] * g - p[0], 24 + v[1] * g - p[1]) < 1 ? p : q);
    forma = join(0, linea(R, ...arco), stick(...cerca(a), 24 + a[0] * 40, 24 + a[1] * 40, R), stick(...cerca(b), 24 + b[0] * 40, 24 + b[1] * 40, R));
  }
  return model(48, 48, [gordo(forma, '#f4f2f4', 10, { bevel: 4.6, shine: 0.6 })], { seed: 61040 });
};

// ---------------------------------------------------------------- lo demás

const sorete = (k) => () => model(48, 48, [
  k ? [-1, 1].map((d) => pieza(linea(0.8, [24 + d * 5 - 2.4, 21], [24 + d * 5, 22], [24 + d * 5 + 2.4, 21]), NEGRO, 32)) : [-1, 1].map((d) => [pieza(ball(24 + d * 4.6, 21.4, 1.7, 2.2), NEGRO, 32), pieza(ball(24 + d * 4.8, 21, 3.5, 4), BLANCO, 30)]), pieza(linea(1, [20, 28.4], [24, 30.4], [28, 28.4]), '#3a1a10', 32),
  gordo(join(1, ball(24.6, 8.6, 3, 3.4), stick(24.6, 8, 27.6, 5.6, 1.3)), '#8a5630', 26, { bevel: 2, shine: 0.6 }), gordo(ball(24, 15, 8.4, 5), '#84502c', 24, { bevel: 3.4, shine: 0.6 }), gordo(ball(24, 23.6, 12.4, 6.6), '#7e4a28', 22, { bevel: 4, shine: 0.6 }), gordo(ball(24, 33.4, 16, 7.6), '#724020', 20, { bevel: 4.6, shine: 0.6, cast: 5 }),
], { seed: 61050 });
const cosas = {
  ...Object.fromEntries(APARATOS.flatMap((f, k) => [false, true].map((on) => [`aparato${k}${on ? 'on' : 'off'}`, () => model(48, 48, [f(on), chapa(k)], { seed: 61000 + k })]))),
  ...Object.fromEntries(COLORES.map((_, k) => [`enchufe${k}`, enchufe(k)])),
  ...Object.fromEntries([1, 2, 4, 8, 3, 6, 12, 9, 5, 10].map((m) => [`c${m}`, tramo(m)])),
  sorete0: sorete(0), sorete1: sorete(1),
  piso0: () => model(48, 48, [gordo(box(24, 24, 23.2, 23.2, 4), tono('#d2daea', '#dce4f2', 61060, 14), 4, { bevel: 1.6, skin: 0.5, cast: 1 })], { seed: 61060 }),
  piso1: () => model(48, 48, [gordo(box(24, 24, 23.2, 23.2, 4), tono('#bcc6dc', '#c8d2e6', 61061, 14), 4, { bevel: 1.6, skin: 0.5, cast: 1 })], { seed: 61061 }),
  cursor: () => model(52, 52, [gordo(cut(box(26, 26, 24, 24, 7), box(26, 26, 19.8, 19.8, 5)), '#ff7a1e', 10, { bevel: 1.8, shine: 0.7, cast: 2 })], { seed: 61062 }),
  cinta: () => model(48, 48, [pieza(linea(0.7, [20, 21], [28, 27]), '#8a7a4a', 24), pieza(linea(0.7, [20, 27], [28, 21]), '#8a7a4a', 24), gordo(box(24, 24, 10, 10, 2, 0.3), '#f4e4b0', 20, { bevel: 1, skin: 0.5 })], { seed: 61063 }),
  fusible: () => model(24, 12, [pieza(linea(0.6, [8, 6], [10, 4.6], [14, 7.4], [16, 6]), '#e8432f', 12), [-1, 1].map((d) => gordo(box(12 + d * 8, 6, 2.6, 4, 1), PLATA, 11, { bevel: 1.2, shine: 1 })), gordo(box(12, 6, 8, 3.2, 1), '#d8f4ff', 8, { bevel: 1.4, shine: 1 })], { seed: 61064 }),
  reloj: () => model(14, 14, [pieza(linea(0.7, [7, 4], [7, 7.4], [9.4, 8.6]), NEGRO, 12), pieza(ball(7, 7.2, 4.4), BLANCO, 10), gordo(ball(7, 7.2, 6), '#e8432f', 8, { bevel: 1.6, shine: 0.7 })], { seed: 61065 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

// ---------------------------------------------------------------- el taller

const madera = (a, b, s) => (x, y) => mixColor(hex(a), hex(b), clamp(0.5 + fbm(x * 0.12, y * 1.4, 5, 3, s)));
const estante = (x0, x1, y) => gordo(box((x0 + x1) / 2, y, (x1 - x0) / 2, 2.6, 1), madera('#a86a3a', '#c08248', 61070), 10, { bevel: 1.2, cast: 6 });
const llave = (x, y) => gordo(join(1, cut(ball(x, y, 5), box(x, y - 4, 1.8, 4, 0.4)), stick(x, y + 4, x, y + 22, 1.9), cut(ball(x, y + 25, 4), ball(x, y + 25, 1.8))), PLATA, 8, { bevel: 1.2, shine: 1, cast: 3 });
const martillo = (x, y) => [gordo(join(1, box(x, y, 8, 3.4, 1), poly([[x + 6, y - 3], [x + 13, y + 3], [x + 6, y + 3]], 0.6)), '#8a94a8', 9, { bevel: 1.4, shine: 0.9 }), gordo(stick(x, y + 2, x, y + 26, 2), '#c98d4e', 7, { bevel: 1.4 })];
const pinza = (x, y) => [...[-1, 1].map((d) => gordo(linea(2, [x + d, y + 8], [x + d * 5, y + 16], [x + d * 4, y + 26]), '#e8432f', 8, { bevel: 1.4, shine: 0.6 })), gordo(poly([[x - 4, y + 9], [x + 4, y + 9], [x + 1.6, y - 3], [x - 1.6, y - 3]], 1), '#8a94a8', 9, { bevel: 1.4, shine: 0.9 })];
const frasco = (x, y, col, tapa) => [gordo(box(x, y - 15, 5.6, 1.8, 0.8), tapa, 12, { bevel: 1 }), ...Array.from({ length: 7 }, (_, k) => pieza(ball(x - 3.6 + (k % 3) * 3.6, y - 3 - Math.floor(k / 3) * 3.4, 1.4), col, 13)), gordo(box(x, y - 7, 6.6, 7, 2), '#dff0f8', 10, { bevel: 1.6, shine: 1 })];
const rollo = (x, y, r, col) => [pieza(ball(x, y - r, r * 0.3), '#4a3a34', 15), ...[0.86, 0.66].map((k) => pieza(aro(x, y - r, r * k, 0.7), mixColor(hex(col), hex('#000000'), 0.25), 14)), gordo(ball(x, y - r, r), col, 11, { bevel: 2.4, shine: 0.5, cast: 4 })];
const taller = () => model(480, 270, [
  // El tablero de chapa, con sus tornillos.
  [[198, 30], [446, 30], [198, 264], [446, 264]].map(([x, y]) => [pieza(stick(x - 2, y - 1, x + 2, y + 1, 0.6), '#5a6478', 13), gordo(ball(x, y, 3.4), PLATA, 11, { bevel: 1.2, shine: 1 })]),
  pieza(box(322, 149, 118.5, 118.5, 5), tono('#3c4662', '#465070', 61071, 14), 9, { bevel: 1, skin: 0.5 }), gordo(box(322, 149, 130, 122, 9), tono('#8a9ab8', '#98a8c4', 61072, 16), 8, { bevel: 4, shine: 0.6, cast: 8 }),
  // Los estantes, las herramientas y los rollos de cable.
  frasco(22, 82, '#ffcf3a', '#e8432f'), frasco(42, 82, '#e8432f', '#3f7cf0'), frasco(62, 82, '#5ad07a', '#a060f0'), rollo(88, 82, 11, '#ff8a3a'), rollo(114, 82, 12, '#4fb8f0'), rollo(139, 82, 10.6, '#ff84c0'), frasco(164, 82, '#4f9af0', '#48b244'), estante(8, 180, 85),
  llave(28, 104), martillo(52, 102), pinza(80, 104), llave(104, 104), martillo(130, 102), pinza(156, 104), gordo(box(90, 117, 82, 24, 4), tono('#e0b47a', '#ecc48c', 61073, 12), 4, { bevel: 2, skin: 0.5, cast: 5 }),
  // Una guirnalda de lamparitas.
  ...Array.from({ length: 8 }, (_, k) => [14 + k * 24, 38 + 5 * Math.sin((k + 0.5) * 1.57)]).map(([x, y], k) => [gordo(ball(x, y + 5, 3.8, 4.6), ['#fff08a', '#ffb0a0', '#a8f0c0', '#b0d8ff'][k % 4], 9, { bevel: 2, shine: 1, cast: 3 }), gordo(box(x, y, 2, 2, 0.6), '#4a4458', 8, { bevel: 0.8 })]), pieza(linea(0.8, ...Array.from({ length: 25 }, (_, k) => [k * 8 - 2, 35 + 5 * Math.sin((k / 3) * 1.57)])), '#4a4458', 5),
  // El piso y la pared.
  gordo(box(240, 226, 250, 4, 1), '#fff2dc', 6, { bevel: 1.6, cast: 4 }), pieza(box(240, 252, 250, 24, 0), (x, y) => ((Math.floor(x / 24) + Math.floor((y - 230) / 20)) & 1 ? hex('#d88a5a') : hex('#e8a474')), 3, { bevel: 0.4, skin: 0.5 }),
  pieza(box(240, 115, 250, 116, 0), (x, y) => mixColor(hex('#8ad0c4'), hex(Math.floor(x / 20) & 1 ? '#a8e4d8' : '#98dacd'), clamp(0.7 + fbm(x, y, 16, 3, 61074))), 1, { bevel: 0.2, skin: 0.5 }),
], { seed: 61075 });

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'cables', pieces: { taller }, atlases: { cosas, ella: suelto(184, 224, 78)(ELLA) } });
