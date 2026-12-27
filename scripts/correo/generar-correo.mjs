// Los dibujos del correo aéreo, de plastilina → public/assets/correo (npm run correo).
//
//   npm run correo                 todo
//   npm run correo -- cosas        sólo ese atlas (avion, edificios, cosas), la calle o el fondo
//   npm run correo -- --rapido     una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick } from '../plastilina/formas.mjs';
import { letters, textWidth } from '../plastilina/letras.mjs';
import { clamp, hash, hex, knead, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { palomita } from '../reina/figuras.mjs';
import { AVION_CUADROS, helice } from './figuras.mjs';

const LARGO = 480;
const vuelta = (x, r, make) => [x, ...(x - r < 0 ? [x + LARGO] : []), ...(x + r > LARGO ? [x - LARGO] : [])].flatMap(make);

// ================================================================== el barrio, desde arriba

/** Los edificios donde esperan: medio ancho y alto, los mismos números que src/correo/correoTuning.ts. */
const EDIFICIOS = [[40, 44, '#f7b56a', '#e07a4a'], [38, 66, '#8fd0c4', '#3f9f94'], [36, 92, '#f2a0b0', '#cf6480'], [34, 118, '#b9a6ea', '#7f68c0']];
/** Lo que sobresale para arriba del techo. */
const AIRE = 26;
const edificio = ([half, high, pared, borde], n) => () => {
  const [w, h, cx] = [half * 2 + 8, high + AIRE, half + 4];
  const roof = AIRE;
  const pisos = Math.round(high / 22);
  const alto = (high - 8) / pisos;
  const marca = half - 13;
  const toldos = ['#ff6a5a', '#ffd23f', '#4fb0e8', '#6fcf6a'];
  const ropa = (x, y, k) => [
    ...[0, 1, 2].map((i) => ({ d: box(x - 5 + i * 5, y + 3, 1.9, 2.6, 0.6), color: hex(toldos[(k + i) % 4]), tall: 7, bevel: 0.7, cast: 0.8 })),
    { d: stick(x - 8, y, x + 8, y, 0.35), color: hex('#ffffff'), tall: 6.6, bevel: 0.3 },
  ];
  return model(w, h, [
    // La alfombra donde hay que embocar, con el centro amarillo.
    { d: box(cx, roof + 0.6, 7, 2, 0.8), color: hex('#ffd23f'), tall: 9.4, bevel: 1, shine: 0.4, cast: 0 },
    { d: box(cx, roof + 1, marca, 2, 0.9), color: (x) => hex(Math.floor((Math.abs(x - cx) + 3) / 5) % 2 ? '#ffffff' : '#e8443a'), tall: 8.6, bevel: 1, shine: 0.3, cast: 1 },
    // El tanque de agua, a un costado.
    { d: join(0.6, box(cx - half + 6, roof - 9, 5, 5.6, 1.6), ball(cx - half + 6, roof - 14.4, 4.6, 1.8)), color: hex('#6f9fd0'), tall: 5, bevel: 2.6, shine: 0.4 },
    { d: join(0.2, box(cx - half + 3, roof - 2, 0.7, 3), box(cx - half + 9, roof - 2, 0.7, 3)), color: hex('#6a6478'), tall: 4, bevel: 0.5 },
    ...Array.from({ length: pisos }, (_, f) => {
      const y = roof + 7 + alto * (f + 0.5);
      return [-0.56, 0, 0.56].flatMap((k, i) => {
        const x = cx + k * half;
        const balcon = (f + i + n) % 3 === 0;
        return [
          ...(balcon && (f + n) % 2 ? ropa(x, y + 2, f + i) : []),
          ...(balcon ? [{ d: box(x, y + 5.4, 8, 2.6, 0.9), color: hex(borde), tall: 6, bevel: 1.2, cast: 2 }] : [{ d: box(x, y - 5.6, 6.6, 1.5, 0.6), color: hex(toldos[(f * 2 + i + n) % 4]), tall: 6, bevel: 1, cast: 1.6 }]),
          { d: box(x, y, 4.6, 5.6, 0.8), color: (px, py) => mixColor(hex('#cfeefa'), hex('#6fa8d0'), clamp((py - y + 5) / 10)), tall: 4.6, bevel: 0.8, shine: 0.7, cast: 0 },
          { d: box(x, y, 5.8, 6.8, 1), color: hex('#fff6e6'), tall: 4.2, bevel: 0.8, cast: 0.6 },
        ];
      });
    }).flat(),
    { d: box(cx, roof + 3.6, half + 1.6, 3.4, 1.2), color: hex(borde), tall: 5.4, bevel: 1.6, cast: 2 },
    { d: box(cx, roof + high / 2 + 2, half, high / 2 + 2, 1), color: (x, y) => mixColor(hex(pared), hex(borde), 0.18 * smooth(roof, h, y)), tall: 3, bevel: 1.8, skin: 1.2 },
  ], { seed: 10100 + n });
};
const casita = (pared, techo, puerta, n) => () => model(70, 46, [
  { d: box(24, 33, 5, 9, 0.8), color: hex(puerta), tall: 5, bevel: 0.9, cast: 0 },
  { d: box(46, 30, 6, 5.4, 0.8), color: hex('#8fc4e4'), tall: 5, bevel: 0.8, shine: 0.6, cast: 0 },
  { d: box(46, 30, 7.4, 6.8, 1), color: hex('#fff6e6'), tall: 4.4, bevel: 0.8, cast: 0.6 },
  { d: poly([[3, 20], [67, 20], [55, 4], [15, 4]], 1.4), color: (x, y) => mixColor(hex(techo), hex('#7a3040'), 0.3 * (0.5 + 0.5 * Math.sin(y * 1.9)) * (0.6 + 0.4 * Math.sin(x * 1.3))), h: (x, y) => 0.5 * Math.sin(x * 1.5), tall: 6, bevel: 2, cast: 2.4 },
  { d: box(54, 6, 3, 5.6, 0.8), color: hex('#e2a08a'), tall: 4, bevel: 1 },
  { d: box(35, 31, 29, 15, 1), color: hex(pared), tall: 3, bevel: 1.4 },
], { seed: 10130 + n });
const arbolito = (c1, c2, n) => () => model(48, 56, [
  ...[[24, 13, 13, 10], [13, 22, 12, 10], [35, 22, 12, 10], [24, 28, 14, 10]].map(([x, y, rx, ry], i) => ({ d: ball(x, y, rx, ry), color: hex(i % 2 ? c1 : c2), tall: 5 + i, bevel: 8, skin: 1.4, cast: 2 })),
  { d: stick(24, 30, 24, 54, 2.8), color: hex('#9487a8'), tall: 3, bevel: 2.4 },
], { seed: 10140 + n });

const HONDO = 34;
/** La calle con su vereda: queda abajo de todo. */
const calle = () => clayOf(LARGO, HONDO, { wrap: true }).render((x, y) => {
  const mud = 0.3 * knead(x, y, 10153, 1, LARGO);
  if (y < 9) {
    const j = smooth(0.8, 0.1, Math.min(x % 12, 12 - (x % 12)));
    return { h: 1.4 + mud - 0.5 * j, color: mixColor(hex('#e6d8c4'), hex('#b5a596'), 0.5 * j), shine: 0.1 };
  }
  const linea = Math.min(smooth(20, 21, y), smooth(24, 23, y)) * smooth(17, 16, Math.abs((x % 48) - 24));
  return { h: mud + 0.5 * linea, color: mixColor(mixColor(hex('#7d7a90'), hex('#6b687e'), clamp(0.5 + noise(x / 9, y / 4, 10155))), hex('#fff6e0'), linea), shade: 0.8 + 0.2 * smooth(9, 13, y), shine: 0.08 };
});
/** A lo lejos: los monoblocks y la arboleda del parque, con aire en los colores. */
const fondo = () => {
  const copa = (x, y, r, c, seed) => vuelta(x, r * 1.4, (cx) => [{ d: join(3, ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + hash(seed, i); return ball(cx + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.42, r * (0.5 + 0.14 * hash(i, seed, 3)), r * 0.44); })), color: hex(c), tall: 7, bevel: 5, skin: 1.5, cast: 1 }]);
  const mono = (x, w, top, c) => vuelta(x, w, (cx) => [
    ...Array.from({ length: Math.floor((112 - top) / 13) }, (_, f) => Array.from({ length: 4 }, (_, i) => ({ d: box(cx - w / 2 + (w * (i + 0.5)) / 4, top + 10 + f * 13, w / 14, 3, 0.5), color: hex('#a9c4dc'), tall: 4, bevel: 0.6, shine: 0.4, cast: 0 }))).flat(),
    { d: box(cx - w * 0.2, top - 4, 6, 5, 0.8), color: mixColor(hex(c), hex('#8f8fb0'), 0.3), tall: 2, bevel: 1.2 },
    { d: box(cx, 60 + top / 2, w / 2, 60 - top / 2 + 6, 1.2), color: hex(c), tall: 3, bevel: 1.4, cast: 1.6 },
  ]);
  return model(LARGO, 170, [
    ...Array.from({ length: 15 }, (_, i) => copa(10 + i * 32, 114 - 6 * hash(i, 5, 101), 18, ['#a5d8b0', '#93cca4', '#b7e0b4'][i % 3], 10200 + i)).flat(),
    ...mono(44, 58, 34, '#e9dfe9'), ...mono(122, 46, 58, '#f1dfd0'), ...mono(204, 62, 22, '#dfe4f0'), ...mono(292, 50, 50, '#efe0e4'), ...mono(368, 60, 30, '#e2ecea'), ...mono(446, 44, 62, '#f2e6d2'),
    { d: box(LARGO / 2, 145, LARGO, 34), color: hex('#a5d8b0'), tall: 0.6, bevel: 0.2, cast: 0 },
  ], { seed: 10190 });
};

// ================================================================== lo demás

const lazo = (cx, cy, w, h, c) => [
  { d: join(0.4, ball(cx - 2.4, cy - h - 1.4, 2.2, 1.4), ball(cx + 2.4, cy - h - 1.4, 2.2, 1.4)), color: hex('#ffd23f'), tall: 8, bevel: 1, shine: 0.4 },
  { d: join(0, box(cx, cy, 1.1, h, 0.3), box(cx, cy, w, 1, 0.3)), color: hex('#ffd23f'), tall: 7, bevel: 0.7, shine: 0.3, cast: 0.4 },
  { d: box(cx, cy, w, h, 1.2), color: hex(c), tall: 5, bevel: 2, shine: 0.25, cast: 1 },
];
const caja = () => model(16, 16, lazo(8, 10, 5.6, 4.6, '#e88a4a'), { seed: 10210 });
const paracaidas = (a, b) => () => model(34, 42, [
  ...lazo(17, 36, 5.6, 4.6, '#e88a4a'),
  { d: join(0, ...[3.4, 10, 24, 30.6].map((x) => stick(x, 15, 17, 30, 0.35))), color: hex('#fffaf0'), tall: 3, bevel: 0.3, cast: 0 },
  ...[[4.4, 3.6], [29.6, 3.6], [10.7, 4.2], [23.3, 4.2], [17, 4.4]].map(([x, r]) => ({ d: ball(x, 14, r, 2.2), color: hex('#fff6e6'), tall: 2, bevel: 1 })),
  { d: poly(Array.from({ length: 17 }, (_, i) => { const t = Math.PI * (1 + i / 16); return [17 + 15.4 * Math.cos(t), 14.6 + 12.6 * Math.sin(t)]; }), 1), color: (x) => hex(Math.floor((x + 1.2) / 6.6) % 2 ? a : b), h: (x) => 0.8 * Math.abs(Math.sin(((x + 1.2) / 6.6) * Math.PI)), tall: 5, bevel: 6, shine: 0.35, cast: 2 },
], { seed: 10220 });
/** La manga que muestra el viento: acostada, el juego la da vuelta. */
const manga = () => model(30, 14, [
  { d: poly([[3, 2], [27, 5], [27, 9.6], [3, 12]], 1), color: (x) => hex(Math.floor(x / 5) % 2 ? '#ffffff' : '#ff6a2e'), tall: 5, bevel: 3, shine: 0.2 },
], { seed: 10230 });
const hangar = () => {
  const alto = Math.min(9, (9 * 96) / textWidth('AERÓDROMO', 9));
  return model(160, 100, [
    { d: letters('AERÓDROMO', alto, 80, 37 - alto / 2), color: hex('#ffffff'), tall: 10, bevel: 0.8, cast: 0.6 },
    { d: box(80, 37, 54, 8, 2), color: hex('#e8443a'), tall: 8, bevel: 1.8, shine: 0.3, cast: 2 },
    { d: join(0, ...Array.from({ length: 5 }, (_, i) => box(46 + i * 17, 74, 7.8, 23, 0.8))), color: hex('#5f86b8'), h: (x) => 0.4 * Math.sin(x * 1.6), tall: 6, bevel: 1.2, shine: 0.3 },
    { d: poly([...Array.from({ length: 17 }, (_, i) => { const t = Math.PI * (1 + i / 16); return [80 + 72 * Math.cos(t), 54 + 48 * Math.sin(t)]; }), [152, 98], [8, 98]], 1.4), color: (x, y) => mixColor(hex('#dfe6ee'), hex('#aab8cc'), 0.5 + 0.5 * Math.sin(x / 3)), h: (x) => 0.5 * Math.sin(x / 1.5), tall: 3, bevel: 4, shine: 0.3 },
  ], { seed: 10240 });
};
const cinco = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3);
const estrella = () => model(12, 12, [{ d: cinco(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 10250 });
const flecha = () => model(20, 20, [{ d: join(0.8, poly([[3, 9.6], [17, 9.6], [10, 2]], 1.2), box(10, 13.6, 3, 5, 1.2)), color: hex('#ffd23f'), tall: 4, bevel: 2.4, shine: 0.5, glow: 0.3 }], { seed: 10260 });
const mira = () => model(20, 20, [{ d: (x, y) => 1.4 - Math.abs(Math.hypot(x - 10, y - 10) - 7), color: hex('#ffffff'), tall: 3, bevel: 1.2, glow: 0.4 }, { d: ball(10, 10, 2.2), color: hex('#ff4a3a'), tall: 3, bevel: 1.4, glow: 0.3 }], { seed: 10262 });
const pluma = () => model(10, 10, [{ d: poly([[1, 8.6], [3, 3.4], [9, 1], [7, 6.4]], 1), color: hex('#c9cfe0'), tall: 2, bevel: 1.4 }], { seed: 10264 });

const A = { w: 76, h: 60, suelo: 52, cx: 36 };
await generar({
  script: import.meta.url,
  carpeta: 'correo',
  recortar: true,
  pieces: { calle, fondo },
  atlases: {
    avion: Object.fromEntries(Object.entries(AVION_CUADROS).map(([n, make]) => [n, () => sculpt(A.w, A.h, make(), { ground: A.suelo, cx: A.cx, tilt: 0.16 })])),
    edificios: {
      ...Object.fromEntries(EDIFICIOS.map((e, i) => [`edificio${i}`, edificio(e, i)])),
      casita0: casita('#f7e0b0', '#d9694a', '#3f8f6a', 0), casita1: casita('#bfe0ea', '#c9574f', '#b5633f', 1), casita2: casita('#f6c4c0', '#a8506a', '#4a6fb0', 2),
      arbolito0: arbolito('#5cb860', '#6cc468', 0), arbolito1: arbolito('#f0709e', '#ff9ac0', 1), hangar,
    },
    cosas: {
      caja, paracaidas0: paracaidas('#ff5a5a', '#ffd23f'), paracaidas1: paracaidas('#4fb0e8', '#ffffff'), paracaidas2: paracaidas('#8f6fd8', '#ff9ac8'),
      manga, estrella, flecha, mira, pluma,
      ...Object.fromEntries([0.7, 0.1, -0.5].map((up, i) => [`paloma${i}`, () => sculpt(44, 36, palomita(up), { ground: 30, cx: 22, tilt: 0.2 })])),
      helice: () => sculpt(14, 28, helice(), { ground: 26, cx: 6 }),
    },
  },
  meta: { avion: { origin: { x: A.cx / A.w, y: (A.suelo - 16) / A.h } } },
});
