// Los dibujos del gato de la azotea, de plastilina → public/assets/gato (npm run gato).
//
//   npm run gato                    todo
//   npm run gato -- cosas           sólo ese atlas, o una pared
//   npm run gato -- --rapido        una pasada de prueba, con menos detalle
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, hash, hex, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { gato, YO_CUADROS } from './figuras.mjs';

const ANCHO = 480;
/** Alto de un piso del conventillo: las dos paredes se alternan. */
const PISO = 150;
const mezcla = (a, b, f) => (x, y) => mixColor(hex(a), hex(b), clamp(f(x, y)));

/** Una ventana con sus postigos, apagada: es fondo, no se pisa. */
const ventana = (x, y, postigo, luz) => [
  { d: join(0, box(x, y, 0.9, 19), box(x, y - 3, 11, 0.9)), color: hex('#d8c7b0'), tall: 1.6, bevel: 0.6 },
  { d: box(x, y, 11, 19, 0.6), color: mezcla(luz, '#4a4a72', (px, py) => 0.35 + (py - y) / 60 + 0.3 * noise(px / 5, py / 7, 9903)), tall: 0.4, bevel: 0.4, shine: 0.5, skin: 0.2 },
  ...[-1, 1].flatMap((s) => [
    { d: join(0, ...Array.from({ length: 8 }, (_, i) => box(x + s * 18, y - 15.4 + i * 4.4, 4.4, 0.7, 0.3))), color: mixColor(hex(postigo), hex('#1c2038'), 0.34), tall: 1.9, bevel: 0.4, cast: 0 },
    { d: box(x + s * 18, y, 6, 19.6, 0.8), color: hex(postigo), tall: 1.6, bevel: 0.9, cast: 1 },
  ]),
  { d: box(x, y, 13.4, 21.6, 1), color: hex('#e2d0b4'), tall: 1, bevel: 0.9 },
];
/** Un pedazo de revoque caído, con los ladrillos a la vista. */
const ladrillos = (cx, cy, r, seed) => ({
  d: join(3, ...Array.from({ length: 5 }, (_, i) => ball(cx + (hash(i, 1, seed) - 0.5) * r * 1.7, cy + (hash(i, 2, seed) - 0.5) * r, r * 0.6, r * 0.42))),
  color: (x, y) => {
    const row = Math.floor(y / 5);
    const u = x / 11 + (row % 2) * 0.5;
    const joint = Math.max(smooth(0.42, 0.5, Math.abs(u - Math.round(u))), smooth(0.36, 0.5, Math.abs(y / 5 - row - 0.5)));
    return mixColor(mixColor(hex('#cc7a5e'), hex('#b8654e'), hash(Math.round(u), row, seed)), hex('#dcc0a4'), joint);
  },
  tall: 0.3, bevel: 0.4, skin: 0.6, cast: 0,
});
const pared = (a, b, postigo, luz, seed) => () =>
  model(ANCHO, PISO, [
    ...[76, 186, 294, 404].flatMap((x, i) => ventana(x, 74, postigo, (i + seed) % 3 ? '#8a90b8' : luz)),
    // La moldura entre piso y piso, y las bajadas de agua a los costados.
    { d: box(ANCHO / 2, 144, ANCHO, 2.2, 0.6), color: hex('#e6d4b8'), tall: 1.4, bevel: 1.2, cast: 1.2 },
    ...[11, ANCHO - 11].flatMap((x) => [{ d: join(0, box(x, 36, 6.4, 2.2, 0.8), box(x, 110, 6.4, 2.2, 0.8)), color: hex('#6d6884'), tall: 5, bevel: 1.2 }, { d: box(x, PISO / 2, 4.4, PISO, 0.2), color: hex('#8f8aa8'), tall: 3.6, bevel: 4, shine: 0.3, cast: 2 }]),
    ladrillos(132, 118, 19, seed + 9910), ladrillos(352, 30, 17, seed + 9914), ladrillos(240, 122, 12, seed + 9918),
    { d: box(ANCHO / 2, PISO / 2, ANCHO, PISO), color: mezcla(a, b, (x, y) => 0.5 + 0.8 * noise(x / 46, y / 30, seed + 9920, 0) + 0.25 * noise(x / 6, y / 9, seed + 9924)), tall: 0, bevel: 0.2, skin: 1, cast: 0 },
  ], { seed: 9900 + seed });

/** El patio: baldosas en damero, vistas de arriba. */
const patio = () =>
  model(ANCHO, 60, [
    { d: box(ANCHO / 2, 2, ANCHO, 2.4, 0.6), color: hex('#b7a58f'), tall: 1.4, bevel: 1 },
    { d: box(ANCHO / 2, 32, ANCHO, 32), color: (x, y) => { const row = Math.floor(Math.sqrt(Math.max(0, y) * 2.6)); const k = Math.floor(x / 24); return mixColor(hex((k + row) % 2 ? '#d9684f' : '#f3e2c4'), hex('#8a4f58'), 0.2 * smooth(14, 0, y)); }, tall: 0, bevel: 0.3, skin: 0.8, shine: 0.2, cast: 0 },
  ], { seed: 9930 });
/** La azotea: la baranda de atrás y el borde donde se llega. */
const azotea = () =>
  model(ANCHO, 40, [
    { d: box(ANCHO / 2, 4, ANCHO, 3.4, 1), color: hex('#d9805c'), tall: 4, bevel: 2, cast: 3 },
    ...Array.from({ length: 24 }, (_, i) => ({ d: box(10 + i * 20, 11, 6, 4, 0.8), color: hex('#e6d4b8'), tall: 3, bevel: 1.4 })),
    { d: box(ANCHO / 2, 22, ANCHO, 17, 0.4), color: mezcla('#e8d6ba', '#cdb698', (x, y) => 0.5 + noise(x / 20, y / 8, 9941)), tall: 1.4, bevel: 1, cast: 2 },
  ], { seed: 9940 });
const tanque = () =>
  model(70, 74, [
    { d: join(0, box(35, 20, 27, 1.2), box(35, 44, 27, 1.2)), color: hex('#5f7fb0'), tall: 7, bevel: 1 },
    { d: poly([[8, 10], [35, 1.6], [62, 10]], 1), color: hex('#7fa0cc'), tall: 6.4, bevel: 2, shine: 0.3 },
    { d: box(35, 31, 26, 22, 2), color: hex('#8fb0d8'), tall: 5, bevel: 12, shine: 0.35, cast: 3 },
    { d: join(0, stick(14, 52, 10, 73, 1.8), stick(56, 52, 60, 73, 1.8), stick(12, 62, 58, 62, 1.3)), color: hex('#6d6884'), tall: 3, bevel: 1.4 },
  ], { seed: 9950 });

// ================================================================== los apoyos: se pisa a SUELO del borde de arriba

const SUELO = 22;
const hierro = { color: hex('#2f3350'), tall: 3, bevel: 0.9, shine: 0.4, skin: 0.3 };
const balcon = () => {
  const barra = (x) => stick(x, 5, x, SUELO, 0.8);
  return model(88, 42, [
    { d: join(0, ...[-1, 1].map((s) => ball(44 + s * 29, 17, 5, 4))), color: hex('#ff6f86'), tall: 5, bevel: 3, skin: 1.4 },
    { d: join(0, ...[-1, 1].map((s) => ball(44 + s * 29, 20, 6, 3.4))), color: hex('#4fa858'), tall: 4, bevel: 2.6, skin: 1.4 },
    { d: box(44, SUELO + 3.6, 41, 3.8, 1.2), color: hex('#f6e6c8'), tall: 6, bevel: 2, cast: 3 },
    { d: join(0, ...[-1, 1].map((s) => poly([[44 + s * 34, SUELO + 6], [44 + s * 20, SUELO + 6], [44 + s * 34, SUELO + 17]], 1))), color: hex('#d8c09a'), tall: 3.4, bevel: 1.6, cast: 2 },
    { d: join(0, stick(5, 4, 83, 4, 1.2), ...Array.from({ length: 13 }, (_, i) => barra(5 + i * 6.5))), ...hierro, cast: 1 },
  ], { seed: 9960 });
};
const aire = () =>
  model(50, 50, [
    { d: cut(ball(18, SUELO + 11, 8, 8), ball(18, SUELO + 11, 6.6, 6.6)), color: hex('#8a90a8'), tall: 6, bevel: 0.6 },
    { d: join(0, stick(12, SUELO + 11, 24, SUELO + 11, 1.4), stick(18, SUELO + 5, 18, SUELO + 17, 1.4)), color: hex('#5c6078'), tall: 5, bevel: 0.8 },
    { d: join(0, ...[0, 1, 2, 3].map((i) => box(37, SUELO + 5 + i * 4, 6, 0.8, 0.3))), color: hex('#8a90a8'), tall: 5.6, bevel: 0.4 },
    { d: box(25, SUELO + 11, 22.4, 10.8, 2), color: hex('#f2f4f6'), tall: 5, bevel: 2.4, shine: 0.3, cast: 3 },
    { d: join(0, box(9, SUELO + 23, 2, 3), box(41, SUELO + 23, 2, 3)), color: hex('#5c6078'), tall: 3, bevel: 1 },
  ], { seed: 9961 });
/** La soga con ropa: en el medio, una sábana tirante que hace de cama elástica. */
const soga = (hundida) => () => {
  const y = SUELO + hundida;
  return model(80, 58, [
    ...[[14, '#ff5a7a'], [66, '#ffd23f'], [32, '#6fd0f0'], [48, '#ff5a7a']].map(([x, c]) => ({ d: box(x, SUELO + 1 + hundida * (x > 24 && x < 56 ? 1 : 0.4), 1.1, 3, 0.4), color: hex(c), tall: 6, bevel: 0.8 })),
    { d: poly([[24, y], [56, y], [57, y + 24], [49, y + 21], [40, y + 25], [31, y + 21], [23, y + 24]], 1), color: (x) => mixColor(hex('#ffffff'), hex('#8fc8f0'), smooth(0.4, 0.6, Math.abs(((x / 8) % 1) - 0.5) * 2)), tall: 4, bevel: 1.6, skin: 1, cast: 3 },
    { d: poly([[8, SUELO + 2], [20, SUELO + 2], [22, SUELO + 7], [18, SUELO + 8], [18, SUELO + 18], [10, SUELO + 18], [10, SUELO + 8], [6, SUELO + 7]], 1), color: hex('#ff8a3c'), tall: 3.4, bevel: 1.6, cast: 2 },
    { d: join(0, box(66, SUELO + 5, 5.6, 3.6, 0.8), box(63, SUELO + 13, 2.4, 6, 0.8), box(69, SUELO + 13, 2.4, 6, 0.8)), color: hex('#7a5fc0'), tall: 3.4, bevel: 1.6, cast: 2 },
    { d: join(0, stick(2, SUELO - 1, 24, y, 0.9), stick(24, y, 56, y, 0.9), stick(56, y, 78, SUELO - 1, 0.9)), color: hex('#fff4dc'), tall: 3, bevel: 0.8 },
    { d: join(0, ball(2.4, SUELO - 1, 2.2), ball(77.6, SUELO - 1, 2.2)), ...hierro },
  ], { seed: 9962 });
};
const cornisa = () =>
  model(64, 40, [
    { d: join(0, stick(20, SUELO, 24, SUELO + 5, 0.5), stick(24, SUELO + 5, 21, SUELO + 9, 0.5), stick(42, SUELO, 38, SUELO + 6, 0.5), stick(38, SUELO + 6, 43, SUELO + 10, 0.5)), color: hex('#6a4a48'), tall: 5, bevel: 0.3 },
    { d: box(32, SUELO + 2, 30, 2.6, 0.9), color: hex('#f0a070'), tall: 5, bevel: 1.4, cast: 2 },
    { d: poly([[4, SUELO + 4], [60, SUELO + 4], [54, SUELO + 11], [40, SUELO + 9], [31, SUELO + 13], [20, SUELO + 10], [9, SUELO + 12]], 1), color: hex('#d98560'), tall: 3.6, bevel: 1.6, skin: 1.4, cast: 2 },
  ], { seed: 9963 });
const andamio = () =>
  model(64, 34, [
    { d: join(0, box(6, SUELO + 2, 1.6, 4), box(58, SUELO + 2, 1.6, 4)), color: hex('#5c6078'), tall: 6, bevel: 1, shine: 0.4 },
    { d: join(0, stick(32, 1, 6, SUELO, 0.8), stick(32, 1, 58, SUELO, 0.8)), color: hex('#f0dfb4'), tall: 2, bevel: 0.7 },
    { d: box(46, SUELO - 4, 4, 4, 1), color: hex('#4a90d0'), tall: 4, bevel: 2 },
    { d: box(32, SUELO + 3, 30, 3, 0.8), color: mezcla('#ffd06a', '#f0a840', (x, y) => 0.5 + noise(x / 12, y / 1.4, 9964)), tall: 4, bevel: 1.2, cast: 2 },
  ], { seed: 9964 });

const maceta = (flor, seed) => () =>
  model(24, 28, [
    ...[[8, 6], [15.6, 5], [12, 9.4]].map(([x, y]) => ({ d: ball(x, y, 3.3, 3), color: hex(flor), tall: 5, bevel: 2.4, skin: 1.2 })),
    { d: join(1, ball(7, 11, 4.6, 3.6), ball(16.6, 11, 4.6, 3.6), ball(12, 10, 5, 4)), color: hex('#4fa858'), tall: 4, bevel: 2.6, skin: 1.2, cast: 1 },
    { d: box(12, 15.4, 8, 2, 0.8), color: hex('#f08a58'), tall: 5, bevel: 1.2, cast: 1 },
    { d: poly([[5.4, 17], [18.6, 17], [16.6, 26], [7.4, 26]], 0.8), color: hex('#e07448'), tall: 4, bevel: 2.4, cast: 1 },
  ], { seed });
const cinco = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3);
const estrella = () => model(12, 12, [{ d: cinco(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9971 });
const aviso = () => model(14, 22, [{ d: join(0.2, poly([[4.4, 3], [9.6, 3], [8.4, 13], [5.6, 13]], 0.8), ball(7, 17.4, 2.3)), color: hex('#ff4a3a'), tall: 3, bevel: 1.6, shine: 0.4, cast: 1 }], { seed: 9972 });
const nube = () => model(26, 24, [{ d: poly([[14, 10], [8, 17], [12, 17], [9, 23], [18, 14.6], [13.6, 14.6], [17, 10]], 0.4), color: hex('#ffd23f'), tall: 4, bevel: 1, shine: 0.6 }, { d: join(2, ball(8, 9, 5.6, 4.6), ball(14, 6.4, 6, 5), ball(19, 9.6, 5, 4)), color: hex('#8a90b0'), tall: 4, bevel: 3.4, cast: 1 }], { seed: 9973 });

const [W, H] = [58, 64];
await generar({
  script: import.meta.url,
  carpeta: 'gato',
  recortar: true,
  pieces: { pared0: pared('#eec07a', '#e0a866', '#3f8a78', '#ffd98a', 0), pared1: pared('#e8a294', '#d98a82', '#4a78a8', '#ffd98a', 1), patio, azotea },
  atlases: {
    yo: Object.fromEntries(Object.entries(YO_CUADROS).map(([n, make]) => [n, () => sculpt(W, H, make(), { ground: H - 5, cx: W / 2 })])),
    cosas: {
      balcon, aire, soga: soga(2), soga1: soga(9), cornisa, andamio, tanque,
      maceta0: maceta('#ff5a7a', 9966), maceta1: maceta('#ffd23f', 9967), maceta2: maceta('#c78af0', 9968),
      gato0: () => sculpt(34, 34, gato({ cola: 0 }), { ground: 31, cx: 17, tilt: 0.1 }),
      gato1: () => sculpt(34, 34, gato({ cola: 2.4, maulla: true }), { ground: 31, cx: 17, tilt: 0.1 }),
      estrella, aviso, nube,
    },
  },
  meta: { yo: { origin: { x: 0.5, y: (H - 5) / H } } },
});
