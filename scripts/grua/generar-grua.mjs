// Los dibujos de la grúa del puerto, de plastilina → public/assets/grua (npm run grua).
//
//   npm run grua                 todo
//   npm run grua -- cosas        sólo ese atlas (yo, cosas) o una pieza (fondo, agua, muelle)
//   npm run grua -- --rapido     una pasada de prueba, con menos detalle
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, POSES } from './figuras.mjs';

const W = 480;
const AMA = '#f2b62e';
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), typeof b === 'string' ? hex(b) : b, clamp(0.45 + fbm(x, y, k, 3, s)));
/** Fierro en celosía entre dos puntos. */
const celosia = (x0, y0, x1, y1, w, n, color, more = {}) => {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const [nx, ny] = [-Math.sin(a) * w, Math.cos(a) * w];
  const p = (t, k) => [x0 + (x1 - x0) * t + nx * k, y0 + (y1 - y0) * t + ny * k];
  return { d: join(0, stick(...p(0, 1), ...p(1, 1), 1.5), stick(...p(0, -1), ...p(1, -1), 1.5), ...Array.from({ length: n }, (_, i) => stick(...p(i / n, i % 2 ? 1 : -1), ...p((i + 1) / n, i % 2 ? -1 : 1), 0.9))), color: hex(color), tall: 6, bevel: 1.2, skin: 0.4, shine: 0.3, cast: 2, ...more };
};
const olas = (y0, s) => (x, y) => mixColor(mixColor(hex('#5fb4cc'), hex('#2f85a8'), clamp((y - y0) / 50)), hex('#e2f7f4'), 0.75 * smooth(0.84, 0.97, Math.sin(x * 0.11 + (y - y0) * 0.8 + 4 * fbm(x, y * 2, 28, 2, s))));

/** El puerto: la otra orilla con los docks y las torres, el agua, el muelle y la grúa. */
const fondo = () => {
  const torre = (x, w, top, c, seed) => [
    ...Array.from({ length: Math.floor((184 - top) / 9) }, (_, j) => Array.from({ length: Math.floor((w - 4) / 7) }, (_, i) => ({ d: box(x - w / 2 + 5.6 + i * 7, top + 8 + j * 9, 2.4, 3, 0.6), color: hex(hash(i, j, seed) > 0.72 ? '#fff3c0' : '#d8f0f6'), tall: 2.4, bevel: 0.6, shine: 0.6, skin: 0.1, cast: 0.4 }))).flat(),
    { d: box(x, (top + 190) / 2, w / 2, (190 - top) / 2, 2), color: tono(c, mixColor(hex(c), [1, 1, 1], 0.35), seed, 30), tall: 1.4, bevel: 1.6, skin: 0.6, cast: 1.6 },
  ];
  const dock = (x, w, seed) => [
    ...Array.from({ length: Math.floor((w - 6) / 11) }, (_, i) => ({ d: join(0, box(x - w / 2 + 9 + i * 11, 178, 2.6, 3.6, 0.6), ball(x - w / 2 + 9 + i * 11, 174.6, 2.6)), color: hex(hash(i, seed) > 0.5 ? '#fff0bc' : '#7a4a52'), tall: 4, bevel: 0.6, skin: 0.1, cast: 0.4 })),
    { d: box(x, 165.4, w / 2 + 1.6, 1.8, 0.8), color: hex('#f4dcc0'), tall: 4.4, bevel: 1, cast: 1.4 },
    { d: box(x, 178, w / 2, 12.6, 1), color: tono('#dc8a6a', '#c8704e', seed), tall: 3, bevel: 1.4, skin: 0.6, cast: 2 },
  ];
  return model(W, 270, [
    // La viga por donde corre el carro, con las patas de la grúa.
    { d: letters('GRÚA 7', 7, 240, 33), color: hex('#3a4152'), tall: 12, bevel: 0.7 }, { d: box(240, 36, 30, 7, 1.6), color: hex('#ffd76a'), tall: 10.6, bevel: 1.4, cast: 2 },
    { d: box(W / 2, 45, 236, 2.6, 1), color: hex('#d9981e'), tall: 9, bevel: 1.4, shine: 0.3, cast: 3 },
    celosia(6, 36, 474, 36, 5, 44, AMA, { tall: 8 }),
    celosia(14, 46, 14, 216, 5, 17, AMA), celosia(468, 46, 468, 256, 5, 21, AMA),
    { d: join(2, box(14, 218, 12, 4, 2)), color: hex('#3a4152'), tall: 8, bevel: 2, cast: 2 },
    // El agua, la orilla, los docks y las torres.
    { d: box(W / 2, 232, W, 42, 0.2), color: olas(190, 9805), h: (x, y) => 0.6 * Math.sin((y - 190) * 0.8 + 2 * Math.sin(x * 0.06)), tall: 1, skin: 0.6, shine: 0.5 },
    { d: box(W / 2, 191.6, W, 2, 0.6), color: hex('#ddd6c6'), tall: 4, bevel: 1, cast: 1.6 },
    ...[[178, 92, 1], [276, 92, 2], [374, 92, 3], [454, 60, 4], [96, 62, 5]].flatMap(([x, w, s]) => dock(x, w, 9810 + s)),
    ...torre(146, 34, 112, '#9fd0e0', 9821), ...torre(222, 30, 92, '#b4c4ec', 9823), ...torre(326, 40, 122, '#8fc8c8', 9825), ...torre(420, 32, 100, '#a8d4ee', 9827), ...torre(60, 36, 126, '#c4d4f0', 9829),
    ...Array.from({ length: 16 }, (_, i) => ({ d: ball(i * 32 + 8, 186, 20, 10 + 5 * hash(i, 3)), color: hex(i % 2 ? '#8cc48c' : '#a0d09a'), tall: 0.8, bevel: 4, skin: 1.2 })),
    // La ciudad de atrás, celeste de tan lejos: tapa hasta donde llega la arboleda del cielo.
    ...Array.from({ length: 21 }, (_, i) => { const top = 100 + 22 * hash(i, 7, 9833); return { d: box(i * 24 + 2, (top + 190) / 2, 10.5 + 3 * hash(i, 8, 9833), (190 - top) / 2, 1.4), color: hex(['#a9cbe6', '#b6c8ea', '#9fc6dc'][i % 3]), tall: 0.8, bevel: 1.2, skin: 0.5, cast: 0.8 }; }),
    { d: box(W / 2, 155, W, 38, 0.2), color: hex('#b9d6ea'), tall: 0.3, bevel: 0.2 },
  ], { seed: 9800 });
};

/** El muelle, donde espera el camión: el piso queda en y = 5. */
const muelle = () => model(150, 54, [
    ...[34, 92, 132].map((x) => ({ d: join(0.6, box(x, 26, 3, 5, 1), ball(x, 21, 5.6, 2.8)), color: hex('#3a4152'), tall: 11, bevel: 2, shine: 0.4, cast: 2 })),
    { d: box(66, 8, 78, 3.4, 1.2), color: hex('#e6e0d2'), tall: 9, bevel: 1.6, skin: 0.6, cast: 4 },
    { d: box(66, 33, 76, 24, 1), color: (x, y) => mixColor(tono('#b9bcc0', '#a2a6ae', 9803)(x, y), hex('#7f8690'), Math.abs((x % 30) - 15) > 14.2 || Math.abs(y - 28) < 0.8 ? 0.7 : 0), tall: 7, bevel: 1.6, skin: 0.8, cast: 4 },
], { seed: 9802 });

/** El agua de adelante, que tapa la panza de la barcaza. */
const agua = () => model(W + 40, 46, [
  { d: within((x, y) => y - 5 - 2.4 * Math.sin(x * 0.157) - 1.2 * Math.sin(x * 0.0785 + 1), [0, 0, W + 40, 46]), color: olas(0, 9831), h: (x, y) => 0.8 * Math.sin(y * 0.7 + 2 * Math.sin(x * 0.0785)), tall: 3, bevel: 2, skin: 0.6, shine: 0.6 },
], { seed: 9830 });

const PESA = (x, y) => [{ d: join(0.6, cut(ball(x, y - 4, 2.8), ball(x, y - 4, 1.4)), poly([[x - 3, y - 2], [x + 3, y - 2], [x + 4.6, y + 4.4], [x - 4.6, y + 4.4]], 0.6)), color: hex('#ffffff'), tall: 9, bevel: 0.9, skin: 0.1 }];
/** Un contenedor de 42 × 20. Los pesados llevan una pesa pintada y refuerzos. */
const caja = (color, pesado) => () => {
  const [w, h] = [46, 24];
  const c = hex(color);
  const borde = mixColor(c, hex('#1a1424'), pesado ? 0.42 : 0.2);
  return model(w, h, [
    ...(pesado ? [...PESA(23, 12.4), { d: ball(23, 12, 8, 7.4), color: borde, tall: 6, bevel: 1.4 }] : []),
    ...[4, 42].flatMap((x) => [4, 20].map((y) => ({ d: box(x, y, 1.8, 1.8, 0.5), color: hex('#e8ecf2'), tall: 7, bevel: 0.7, shine: 0.6 }))),
    { d: cut(box(23, 12, 21, 10, 1), box(23, 12, 18.4, 7.6, 0.6)), color: borde, tall: 5, bevel: 1.1, shine: 0.3 },
    { d: box(23, 12, 21, 10, 1), color: c, h: (x) => 1.1 * Math.tanh(3 * Math.sin(x * 1.5)), tall: 3, bevel: 1, shine: 0.3, skin: 0.4 },
  ], { seed: 9840 + color.charCodeAt(2) });
};
/** El carro de la viga, con la roldana, y el gancho. */
const carro = () => model(40, 26, [
  ...[9, 31].map((x) => ({ d: ball(x, 6, 4.4), color: hex('#3a4152'), tall: 8, bevel: 2, shine: 0.5, cast: 1 })),
  { d: ball(20, 18, 2), color: hex('#ffd76a'), tall: 11, bevel: 1, shine: 0.8 }, { d: ball(20, 18, 5.6), color: hex('#5a6478'), tall: 8, bevel: 1.8, shine: 0.5, cast: 1.4 },
  { d: box(20, 11, 17, 6.6, 2.4), color: hex('#d8432f'), tall: 5, bevel: 2.4, shine: 0.5, skin: 0.4, cast: 2 },
], { seed: 9850 });
const gancho = () => model(24, 24, [
  { d: box(12, 6, 6.4, 4.6, 1.8), color: (x) => hex(Math.floor((x + 40) / 3.2) % 2 ? '#f2b62e' : '#3a4152'), tall: 6, bevel: 2, shine: 0.4, cast: 1.4 },
  { d: join(0.4, stick(12, 9, 12, 14, 1.5), stick(12, 14, 15.6, 17, 1.5), stick(15.6, 17, 13.4, 20.6, 1.5), stick(13.4, 20.6, 9, 20, 1.4), stick(9, 20, 7.6, 17, 1.1)), color: hex('#c9d2de'), tall: 4, bevel: 1.3, shine: 0.8 },
], { seed: 9852 });
/** La barcaza: el piso donde se apila y el casco. La cubierta queda en y = 12. */
const barcaza = () => {
  const [w, h] = [250, 50];
  return model(w, h, [
    ...[0, 1, 2, 3].map((i) => ({ d: box(125 + (i - 1.5) * 46, 14.6, 19, 1.6, 0.6), color: hex('#ffd76a'), tall: 10, bevel: 0.7, skin: 0.2 })),
    { d: letters('DOÑA FLOTA', 7, 125, 23), color: hex('#ffffff'), tall: 10, bevel: 0.8, skin: 0.2 },
    ...[26, 224].map((x) => ({ d: cut(ball(x, 28, 6), ball(x, 28, 3)), color: (px, py) => hex(Math.cos(2 * Math.atan2(py - 28, px - x)) ** 2 > 0.7 ? '#d8432f' : '#ffffff'), tall: 9, bevel: 1.6, cast: 1.4 })),
    { d: box(125, 15.4, 119, 3.4, 1.4), color: hex('#f4ead2'), tall: 8, bevel: 1.8, skin: 0.5, cast: 3 },
    { d: poly([[8, 17], [242, 17], [222, 46], [28, 46]], 2), color: (x, y) => (y > 36 ? hex('#c23f34') : tono('#2f5f8a', '#24507a', 9861)(x, y)), tall: 5, bevel: 4, shine: 0.4, skin: 0.6, cast: 3 },
  ], { seed: 9860 });
};
/** La casilla de la barcaza, atrás de la carga. */
const casilla = () => model(40, 46, [
  ...[13, 27].map((x) => ({ d: box(x, 20, 4.6, 4.6, 1), color: (px, py) => mixColor(hex('#6fb0c8'), hex('#e8f8fa'), smooth(0.2, 0.05, Math.abs((((px + py) / 12) % 1) - 0.5))), tall: 6, bevel: 0.8, shine: 0.8, skin: 0 })),
  { d: box(20, 9.6, 18, 2.4, 1), color: hex('#d8432f'), tall: 7, bevel: 1.4, cast: 2 },
  { d: box(20, 28, 15, 18, 1.6), color: hex('#fffaf0'), tall: 4, bevel: 1.8, skin: 0.5, cast: 2 },
  { d: join(0, stick(20, 8, 20, 1.6, 0.9)), color: hex('#3a4152'), tall: 3, bevel: 0.7 },
], { seed: 9862 });
/** El camión que trae los contenedores: el de turno va encima, a 23 del piso. */
const camion = () => model(96, 40, [
  ...[18, 34, 76].flatMap((x) => [{ d: ball(x, 33, 2.4), color: hex('#dfe5ee'), tall: 9, bevel: 1, shine: 0.6 }, { d: ball(x, 33, 5.6), color: hex('#2f2b38'), tall: 7, bevel: 2.4, cast: 2 }]),
  { d: poly([[76, 9], [86, 9], [89, 19], [76, 19]], 0.8), color: (x, y) => mixColor(hex('#7fb8cc'), hex('#eefafc'), smooth(0.2, 0.05, Math.abs((((x + y) / 14) % 1) - 0.5))), tall: 7, bevel: 0.8, shine: 0.8, skin: 0 },
  { d: ball(90.4, 26, 1.8, 2.4), color: hex('#fff1b0'), tall: 8, bevel: 1, shine: 0.6 },
  { d: join(2, box(79, 21, 12, 9, 3), poly([[70, 6], [86, 6], [90, 20], [70, 20]], 1.6)), color: hex('#3f9a6a'), tall: 5, bevel: 3, shine: 0.5, skin: 0.5, cast: 3 },
  { d: box(36, 26, 32, 2.8, 1), color: hex('#5a6478'), tall: 5, bevel: 1.4, shine: 0.3, cast: 2 },
], { seed: 9864 });
/** La manga del viento: colgada, y soplada para la derecha. */
const manga = (sopla) => () => model(50, 44, [
  ...Array.from({ length: 5 }, (_, i) => { const t = i / 5; const [x, y] = sopla ? [14 + i * 6.4, 9 + i * 0.8] : [11.4 + i * 0.7, 12 + i * 5]; const r = 4.6 - t * 2; return { d: sopla ? box(x, y, 3.6, r, 1.2) : box(x, y, r, 2.9, 1.2), color: hex(i % 2 ? '#ffffff' : '#ff6a3a'), tall: 5, bevel: 1.6, skin: 0.5, cast: 1.4 }; }),
  { d: join(0, stick(8, 6, 8, 43, 1.2), ball(8, 5, 2)), color: hex('#5a6478'), tall: 4, bevel: 1, shine: 0.4 },
], { seed: 9866 });
const mancha = () => model(26, 18, [{ d: join(1.6, ball(13, 8, 8, 4.4), ball(6, 10, 3.6, 2.8), ball(20, 10, 3.6, 2.6), stick(9, 10, 8.6, 15, 1.4), stick(16, 10, 16.4, 16, 1.5)), color: hex('#7a4a28'), tall: 4, bevel: 3, shine: 0.5, skin: 0.5 }], { seed: 9868 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

const COLORES = ['#e8563f', '#3f9fd0', '#f2b62e', '#4fae6a'];
await generar({
  script: import.meta.url,
  carpeta: 'grua',
  recortar: true,
  pieces: { fondo, agua, muelle },
  atlases: {
    yo: Object.fromEntries(Object.entries(POSES).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })])),
    cosas: { ...Object.fromEntries(COLORES.flatMap((c, i) => [[`caja${i}`, caja(c, false)], [`pesada${i}`, caja(c, true)]])), carro, gancho, barcaza, casilla, camion, manga0: manga(false), manga1: manga(true), mancha, estrella },
  },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } } },
});
