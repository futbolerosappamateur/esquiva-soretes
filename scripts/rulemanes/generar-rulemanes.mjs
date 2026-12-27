// Los dibujos de la carrera de rulemanes, de plastilina → public/assets/rulemanes (npm run rulemanes).
//
//   npm run rulemanes                 todo
//   npm run rulemanes -- cosas        sólo ese atlas (yo, rivales, cosas), el pasto o el fondo
//   npm run rulemanes -- --rapido     una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { letters, textWidth } from '../plastilina/letras.mjs';
import { RIVALES_CUADROS, ruleman, YO_CUADROS } from './figuras.mjs';

const LARGO = 480;
const vuelta = (x, r, make) => [x, ...(x - r < 0 ? [x + LARGO] : []), ...(x + r > LARGO ? [x - LARGO] : [])].flatMap(make);

// ================================================================== la barranca

/** Un corte de la barranca: el sendero por donde se baja, el pasto y, más abajo, franjas de otros verdes. */
const HONDO = 200;
const pasto = () => clayOf(LARGO, HONDO, { wrap: true }).render((x, y) => {
  const senda = smooth(9.4, 8.2, y + 0.9 * noise(x / 12, 2, 9803, 40));
  const mata = noise(x / 2, y / 3, 9805, 240);
  const onda = y + 9 * noise(x / 60, 5, 9807, 8);
  const franja = clamp(0.5 + 0.5 * Math.sin(onda / 13));
  const verde = mixColor(mixColor(hex('#86cc58'), hex('#6dbb50'), franja), hex('#3f8f4a'), 0.75 * smooth(20, 170, y));
  const polvo = mixColor(hex('#f6d79a'), hex('#eac07e'), clamp(0.5 + 0.7 * noise(x / 7, y / 2, 9809, 68.571428)));
  // Florcitas salpicadas.
  const [cx, cy] = [Math.floor(x / 20), Math.floor((y - 16) / 16)];
  const [fx, fy] = [(cx + 0.25 + 0.5 * hash(cx, cy, 9811)) * 20, 16 + (cy + 0.25 + 0.5 * hash(cy, cx, 9813)) * 16];
  const flor = cy >= 0 && hash(cx, cy, 9815) < 0.3 ? 1.9 - Math.hypot(x - fx, y - fy) : -1;
  if (flor > 0) return { h: 1.4 * Math.sqrt(flor), color: flor > 1.2 ? hex('#ffd23f') : hex(['#ffffff', '#ff9ac0', '#c9a8f0'][Math.floor(hash(cy, cx, 9817) * 3)]), shine: 0.2 };
  return { h: (1 - senda) * (1 + 0.8 * mata) * smooth(9, 12, y) + 0.35 * knead(x, y, 9819, 1, LARGO) + 0.6 * senda, color: mixColor(verde, polvo, senda), shine: 0.08 };
});

/** A lo lejos: la arboleda, las casas inglesas y la glorieta de la plaza. */
const fondo = () => {
  const copa = (x, y, r, c, seed, tall = 3) => vuelta(x, r * 1.4, (cx) => [
    { d: join(3, ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + hash(seed, i); return ball(cx + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.42, r * (0.5 + 0.14 * hash(i, seed, 3)), r * 0.44); })), color: hex(c), tall, bevel: 5, skin: 1.5, cast: 1 },
  ]);
  const casa = (x, w, h, pared, techo) => {
    const top = 104 - h;
    return [
      ...[0.28, 0.72].flatMap((k) => [0, 1].map((f) => ({ d: box(x + w * (k - 0.5), top + 12 + f * 17, 3.4, 4.6, 0.8), color: hex('#8fb8d8'), tall: 5, bevel: 0.8, shine: 0.6, cast: 0 }))),
      { d: poly([[x - w / 2 - 4, top + 3], [x + w / 2 + 4, top + 3], [x + w * 0.24, top - 17], [x - w * 0.24, top - 17]], 1.4), color: hex(techo), tall: 5, bevel: 2.4, cast: 2 },
      { d: box(x + w * 0.2, top - 16, 3, 8, 0.8), color: hex('#d8a08a'), tall: 3.6, bevel: 1.2 },
      { d: box(x, top + h / 2, w / 2, h / 2, 1.4), color: hex(pared), tall: 3.4, bevel: 1.6, cast: 2 },
    ];
  };
  const verdes = ['#8ccb98', '#7dbf90', '#a2d3a2', '#93cda8', '#b4d99a'];
  const g = 330;
  return model(LARGO, 184, [
    ...Array.from({ length: 13 }, (_, i) => copa(12 + i * 37, 104 - 6 * hash(i, 5, 91), 20 + 5 * hash(i, 6, 91), verdes[i % 5], 9900 + i, 7)).flat(),
    // La glorieta.
    { d: poly([[g - 34, 56], [g + 34, 56], [g + 8, 36], [g - 8, 36]], 1.6), color: hex('#e88a7a'), tall: 7, bevel: 3, cast: 2 },
    { d: ball(g, 33, 3), color: hex('#fff1d2'), tall: 7, bevel: 1.6 },
    ...[-28, -14, 0, 14, 28].map((dx) => ({ d: box(g + dx, 74, 1.5, 19, 0.6), color: hex('#fff6e6'), tall: 6, bevel: 1, cast: 1.4 })),
    { d: box(g, 86, 30, 2, 0.8), color: hex('#fff6e6'), tall: 5.6, bevel: 1 },
    ...casa(70, 54, 58, '#f4d9b8', '#c9808a'), ...casa(186, 60, 66, '#e9c9c0', '#8f8fb8'), ...casa(432, 52, 54, '#f7e6c4', '#b5828f'),
    ...Array.from({ length: 12 }, (_, i) => copa(4 + i * 40, 66 - 14 * hash(i, 7, 91), 22, i % 2 ? '#b3dcc4' : '#bfe2cc', 9930 + i)).flat(),
    { d: box(LARGO / 2, 140, LARGO, 60), color: hex('#8ccb98'), tall: 0.6, bevel: 0.2, cast: 0 },
  ], { seed: 9900 });
};

// ================================================================== lo que hay en el camino

const TRONCO = (x, y, seed) => mixColor(hex('#a99ab8'), hex('#8478a0'), clamp(0.5 + noise(x / 3, y / 14, seed)));
const arbol = (tonos, flor, seed) => () => {
  const [w, h, cx] = [104, 136, 52];
  return model(w, h, [
    ...Array.from({ length: 22 }, (_, i) => { const a = hash(i, 1, seed) * 6.28; const k = Math.sqrt(hash(i, 2, seed)); return { d: ball(cx + Math.cos(a) * 38 * k, 40 + Math.sin(a) * 27 * k, 2.3, 2), color: hex(flor), tall: 9, bevel: 1.6, skin: 0.6, cast: 0.8 }; }),
    ...[[0, 20, 25, 17], [-24, 34, 23, 18], [24, 34, 23, 18], [-15, 52, 22, 16], [16, 52, 22, 16], [0, 40, 26, 22]].map(([x, y, rx, ry], i) => ({ d: ball(cx + x, y, rx, ry), color: hex(tonos[i % tonos.length]), tall: 5 + (i % 3), bevel: 12, skin: 1.6, cast: 2 })),
    { d: join(3, stick(cx, 56, cx, h - 4, 5.4), stick(cx, 84, cx - 17, 58, 3), stick(cx, 90, cx + 17, 60, 3), stick(cx - 8, h - 2, cx + 8, h - 2, 3)), color: (x, y) => TRONCO(x, y, seed + 3), tall: 3, bevel: 4.6, skin: 1.4 },
  ], { seed });
};
const farol = () => model(24, 92, [
  { d: ball(12, 13, 6.4, 7.4), color: hex('#fff3c4'), tall: 5, bevel: 5, shine: 0.7, glow: 0.25, skin: 0.2 },
  { d: join(0.6, box(12, 4.4, 4.4, 1.6, 0.8), ball(12, 2.6, 1.6)), color: hex('#2f7f6a'), tall: 7, bevel: 1.4 },
  { d: join(1, box(12, 21, 4.8, 1.8, 0.8), box(12, 54, 1.7, 33, 0.6), box(12, 86, 5, 4.6, 1.4)), color: hex('#2f7f6a'), tall: 4, bevel: 1.6, shine: 0.4 },
], { seed: 9860 });
const banco = () => model(60, 32, [
  ...[8, 13.6, 20].map((y, i) => ({ d: box(30, y, 27, i === 2 ? 2.6 : 2, 1), color: hex(i === 2 ? '#f0a04a' : '#e58f3c'), tall: 5, bevel: 1.4, shine: 0.3, cast: 2 })),
  ...[10, 50].map((x) => ({ d: join(1, box(x, 17, 1.6, 13, 0.8), box(x, 28.6, 4, 1.6, 0.8)), color: hex('#2f7f6a'), tall: 3, bevel: 1.2 })),
], { seed: 9862 });
/** Un pasacalles entre dos postes: la largada y la llegada. */
const arco = (texto, fondo_, tinta) => () => {
  const [w, h] = [150, 128];
  const cap = 13;
  const alto = Math.min(cap, (cap * 118) / textWidth(texto, cap));
  const L = letters(texto, alto, w / 2, 20 - alto / 2);
  return model(w, h, [
    { d: L, color: hex(tinta), tall: 10, bevel: 1, shine: 0.3, cast: 0.8 },
    ...Array.from({ length: 11 }, (_, i) => ({ d: poly([[16 + i * 11, 33], [26 + i * 11, 33], [21 + i * 11, 44]], 0.6), color: hex(['#ff5a7a', '#ffd23f', '#3fb6f0', '#6fcf6a'][i % 4]), tall: 7, bevel: 1.2, cast: 1 })),
    { d: box(w / 2, 20, 66, 13, 2.4), color: hex(fondo_), tall: 8, bevel: 2.4, shine: 0.3, cast: 3 },
    ...[9, w - 9].flatMap((x) => [
      { d: ball(x, 5.4, 4.2), color: hex('#ffd23f'), tall: 8, bevel: 3, shine: 0.6 },
      { d: box(x, 66, 3, 60, 1), color: (_, y) => hex(Math.floor((y + x) / 9) % 2 ? '#ffffff' : '#e8443a'), tall: 5, bevel: 2.4, shine: 0.3 },
    ]),
  ], { seed: 9870 });
};
const fardo = () => model(40, 30, [
  ...[12, 28].map((x) => ({ d: box(x, 16, 1, 11.6, 0.5), color: hex('#e8574a'), tall: 9, bevel: 0.8 })),
  { d: box(20, 16, 18, 11.4, 3.4), color: (x, y) => mixColor(hex('#ffe08a'), hex('#eabf55'), clamp(0.5 + noise(x / 7, y / 1.2, 9873))), h: (x, y) => 0.6 * noise(x / 6, y, 9875), tall: 5, bevel: 4, skin: 1.4 },
], { seed: 9872 });
const cinco = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3);
const estrella = () => model(12, 12, [{ d: cinco(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9880 });
const polvito = () => model(12, 12, [{ d: join(1, ball(6, 6, 3.6), ball(3.6, 7, 2.4), ball(8.6, 7, 2.4)), color: hex('#fff0cf'), tall: 3, bevel: 3, skin: 0.8 }], { seed: 9882 });

const YO = { w: 76, h: 62, suelo: 56, cx: 32 };
const cuadros = (C, list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(C.w, C.h, make(), { ground: C.suelo, cx: C.cx })]));
const origin = { x: YO.cx / YO.w, y: YO.suelo / YO.h };
await generar({
  script: import.meta.url,
  carpeta: 'rulemanes',
  recortar: true,
  pieces: { pasto, fondo },
  atlases: {
    yo: cuadros(YO, YO_CUADROS),
    rivales: cuadros(YO, RIVALES_CUADROS),
    cosas: {
      arbol0: arbol(['#5cb860', '#4aa556', '#6cc468'], '#ffe76a', 9840),
      arbol1: arbol(['#ff9ac0', '#f0709e', '#fa86b0'], '#fff0f6', 9844),
      arbol2: arbol(['#a98ae6', '#8a68d0', '#9a79dc'], '#d9c4ff', 9848),
      farol, banco, fardo, estrella, polvito,
      largada: arco('LARGADA', '#3f8fd8', '#ffffff'),
      llegada: arco('LLEGADA', '#ffd23f', '#a8243a'),
      ruleman: () => sculpt(12, 12, ruleman(), { ground: 9.6, cx: 6, tilt: 0 }),
    },
  },
  meta: { yo: { origin }, rivales: { origin } },
});
