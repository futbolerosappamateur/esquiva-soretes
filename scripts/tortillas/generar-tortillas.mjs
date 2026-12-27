// Los dibujos de las tortillas a la parrilla, de plastilina → public/assets/tortillas (npm run tortillas).
//
//   npm run tortillas                 todo
//   npm run tortillas -- masas        sólo ese atlas (yo, masas, cosas) o una pieza (fondo, tren, puesto)
//   npm run tortillas -- --rapido     una pasada de prueba, con menos detalle
//
// Los lugares de la parrilla son los que dibuja src/scenes/TortillasScene.ts: x = 64 + 46·i, y = 204.
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, both, box, join, model, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, PIBE } from './figuras.mjs';

const [W, H] = [480, 270];
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const vidrio = (a, b, p) => (x, y) => mixColor(hex(a), hex(b), smooth(0.2, 0.05, Math.abs((((x + y) / p) % 1) - 0.5)));
const [ORO, NEGRO, CREMA] = ['#e0ad45', '#2f2838', '#fff3dc'];
/** Un arco de medio punto, con la base en `y1`. */
const arco = (x, r, y0, y1) => join(0, both(ball(x, y0 + r, r), box(x, y0 + r / 2, r, r / 2 + 0.4, 0)), box(x, (y0 + r + y1) / 2, r, (y1 - y0 - r) / 2, 0.2));

// ---------------------------------------------------------------- la estación

const fondo = () => {
  const ventanal = (x, r, y0, y1, seed) => [
    { d: both(arco(x, r, y0, y1), join(0, ...[-1, -0.5, 0, 0.5, 1].map((a) => stick(x, y0 + r, x + Math.sin(a) * r, y0 + r - Math.cos(a) * r, 0.8)), box(x, y0 + r, r, 0.9, 0.1), ...[-0.5, 0, 0.5].map((k) => box(x + k * r, (y0 + r + y1) / 2, 0.8, (y1 - y0 - r) / 2, 0.1)))), color: hex('#5a7a86'), tall: 3.4, bevel: 0.6, skin: 0 },
    { d: arco(x, r, y0, y1), color: (px, y) => mixColor(hex('#8fd4ee'), hex('#fff0c4'), clamp((y - y0) / (y1 - y0) + 0.1 * fbm(px, y, 20, 2, seed))), tall: 1.6, bevel: 0.5, skin: 0.1, shine: 0.3 },
    { d: arco(x, r + 5, y0 - 5, y1 + 4), color: hex(CREMA), tall: 5, bevel: 1.8, cast: 3 },
  ];
  const banderin = (x0, x1, y, n) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; const [x, yy] = [x0 + (x1 - x0) * t, y + 9 * Math.sin(t * Math.PI)]; return { d: poly([[x - 5, yy], [x + 5, yy], [x, yy + 9]], 0.4), color: hex(['#e8483a', '#ffd23f', '#3fa8a0', '#e8567a', '#3f8fe0'][i % 5]), tall: 9, bevel: 0.8, skin: 0.4, cast: 2 }; });
  return model(W, H, [
    ...banderin(-6, 150, 32, 13), ...banderin(150, 330, 32, 15), ...banderin(330, 486, 32, 13),
    // El cartel del andén y el reloj.
    { d: letters('CONSTITUCIÓN', 9, 128, 132.6), color: hex('#ffffff'), tall: 12, bevel: 0.8 },
    { d: box(128, 137, 58, 9, 2), color: tono('#24608a', '#1d4f74', 16510), tall: 8, bevel: 1.6, shine: 0.3, cast: 3 },
    { d: join(0, stick(256, 74, 256, 66, 0.9), stick(256, 74, 261.6, 77, 0.9)), color: hex(NEGRO), tall: 13, bevel: 0.5, skin: 0 },
    ...Array.from({ length: 12 }, (_, i) => ({ d: ball(256 + 9.6 * Math.cos(i * 0.5236), 74 + 9.6 * Math.sin(i * 0.5236), 0.7), color: hex(NEGRO), tall: 11.4, bevel: 0.4, skin: 0 })),
    { d: ball(256, 74, 12), color: hex('#fffdf2'), tall: 10, bevel: 1, skin: 0.1 }, { d: ball(256, 74, 15), color: hex(ORO), tall: 9.4, bevel: 1.8, shine: 0.6, cast: 4 },
    ...ventanal(70, 44, 44, 116, 16511), ...ventanal(366, 60, 44, 150, 16512), ...ventanal(188, 30, 58, 116, 16513),
    // Los pilares, la cornisa y la pared.
    ...[8, 146, 230, 284, 446].map((x) => ({ d: join(0, box(x, 120, 6, 90, 1), box(x, 36, 9, 4, 1), box(x, 206, 9, 5, 1)), color: tono('#f4dcb0', '#e4c48e', 16514 + x), tall: 6, bevel: 1.8, skin: 0.5, cast: 3 })),
    { d: box(W / 2, 27, W, 5, 1), color: hex(CREMA), tall: 7, bevel: 1.8, cast: 3 },
    { d: box(W / 2, 12, W, 12, 1), color: tono('#c87a4a', '#b0663a', 16520), tall: 3, bevel: 1, skin: 0.6 },
    { d: box(W / 2, 176, W, 3, 0.6), color: hex('#3a8a7a'), tall: 5, bevel: 1, cast: 1.6 },
    { d: box(W / 2, 194, W, 17, 0.2), color: (x, y) => (Math.min(x % 9, (y - 177) % 7) < 0.7 ? hex('#cfe4d8') : mixColor(hex('#4fa08e'), hex('#3a8a7a'), hash(Math.floor(x / 9), Math.floor((y - 177) / 7), 16521))), tall: 3, bevel: 0.6, shine: 0.4, skin: 0.3 },
    // El piso, con su franja amarilla.
    { d: box(W / 2, 264, W, 3, 0.4), color: (x) => hex(x % 14 < 1 ? '#c89a2e' : '#ffd23f'), tall: 5, bevel: 1, cast: 1.4 },
    { d: box(W / 2, 242, W, 32, 0.2), color: (x, y) => { const t = clamp((y - 210) / 60); const u = (x - W / 2) / (0.6 + 0.6 * t); const k = (Math.floor(u / 22) + Math.floor(t * (1.6 - 0.6 * t) * 6) + 40) % 2; return mixColor(hex(k ? '#ead6b4' : '#cfae88'), hex('#a88464'), 0.25 * clamp(0.4 + fbm(x, y, 16, 3, 16522))); }, tall: 2, bevel: 0.6, skin: 0.6, shine: 0.3 },
    { d: box(W / 2, H / 2, W, H, 0), color: tono('#eec994', '#e2b67c', 16523, 40), h: () => 0.3, skin: 0.9 },
  ], { seed: 16509 });
};

/** Un vagón del tren, de costado, con las puertas abiertas y gente adentro. */
const tren = () => {
  const [w, h] = [420, 104];
  const cara = (x, y, piel, pelo) => [
    { d: join(0, ball(x - 2.4, y, 0.8), ball(x + 2.4, y, 0.8)), color: hex(NEGRO), tall: 8, bevel: 0.4, skin: 0 }, { d: both(ball(x, y + 2, 2.4, 2.4), box(x, y + 4, 3, 1.8, 0)), color: hex('#8a2a2a'), tall: 8, bevel: 0.4, skin: 0 },
    { d: ball(x, y + 0.6, 5.6, 6), color: hex(piel), tall: 6, bevel: 2.4, skin: 0.4 }, { d: ball(x, y - 2, 6.6, 6), color: hex(pelo), tall: 5, bevel: 2, skin: 0.6 },
  ];
  const GENTE = [['#f0b48a', '#5a3420'], ['#8a5638', '#24181c'], ['#e2a67c', '#c8543a'], ['#c98a62', '#3a2422'], ['#f4c8a4', '#e8b23a'], ['#b87850', '#4a4048']];
  const vent = [46, 88, 176, 218, 306, 348];
  const puertas = [132, 262];
  return model(w, h, [
    ...vent.flatMap((x, i) => cara(x + (i % 2 ? 4 : -4), 41, ...GENTE[i])),
    ...vent.map((x) => ({ d: box(x, 37, 16, 13, 3), color: vidrio('#ffe2a0', '#fff6d8', 40), tall: 3, bevel: 0.6, skin: 0.1, glow: 0.15 })), ...vent.map((x) => ({ d: box(x, 37, 18.4, 15.4, 4), color: hex('#e8ecf2'), tall: 9, bevel: 1.2, shine: 0.6, cast: 2 })),
    ...puertas.flatMap((x) => [{ d: join(0, box(x - 6, 40, 4, 12, 1.4), box(x + 6, 40, 4, 12, 1.4)), color: vidrio('#8ac4dc', '#eefafc', 24), tall: 9, bevel: 0.7, shine: 0.7, skin: 0 }, { d: box(x, 50, 0.7, 34, 0.2), color: hex('#8a2a22'), tall: 9.4, bevel: 0.4 }, { d: box(x, 50, 13, 34, 2), color: tono('#ffd84f', '#f2bf34', 16531), tall: 7.4, bevel: 1.6, shine: 0.4, cast: 2 }]),
    { d: letters('AL MAR', 9, 197, 65), color: hex('#ffffff'), tall: 9, bevel: 0.8 }, { d: letters('AL MAR', 9, 67, 65), color: hex('#ffffff'), tall: 9, bevel: 0.8 }, { d: letters('AL MAR', 9, 327, 65), color: hex('#ffffff'), tall: 9, bevel: 0.8 },
    { d: box(w / 2, 58, w / 2 - 4, 1.8, 0.6), color: hex(CREMA), tall: 7, bevel: 0.8 }, { d: box(w / 2, 81, w / 2 - 4, 1.8, 0.6), color: hex(CREMA), tall: 7, bevel: 0.8 },
    { d: join(2, box(w / 2, 11, w / 2 - 4, 6, 4)), color: tono('#dfe5ee', '#c4ccd8', 16532), tall: 8, bevel: 2.6, shine: 0.4, cast: 3 },
    { d: box(w / 2, 48, w / 2 - 3, 40, 6), color: tono('#e8483a', '#d03a2e', 16533), tall: 5.6, bevel: 3, shine: 0.5, skin: 0.5 },
    ...[40, 76, 340, 376].flatMap((x) => [{ d: ball(x, 94, 3), color: hex('#ffd76a'), tall: 9, bevel: 1.2, shine: 0.6 }, { d: ball(x, 94, 9), color: hex('#4a4456'), tall: 7, bevel: 2, shine: 0.4 }]),
    { d: box(w / 2, 90, w / 2 - 14, 4, 1), color: hex('#3a3444'), tall: 3, bevel: 1.2 },
  ], { seed: 16530 });
};

/** El puesto: la parrilla con sus brasas, el frente de ladrillo y la mesada de servir. */
const puesto = () => {
  const [w, h] = [268, 84];
  // En la escena va con la esquina en (36, 186): el lugar i queda en x = 28 + 46·i, y = 18.
  return model(w, h, [
    { d: letters('TORTILLAS', 7.6, 120, 58.2), color: hex('#8a2a1a'), tall: 13, bevel: 0.7 }, { d: box(120, 62, 38, 7.4, 1.6), color: tono(CREMA, '#f4dcb0', 16541), tall: 9, bevel: 1.4, cast: 2.4 },
    // La mesada, con el mantel.
    { d: poly([[238, 27], [268, 27], [268, 40], ...Array.from({ length: 5 }, (_, i) => [265 - i * 6, i % 2 ? 40 : 43]), [238, 40]], 0.4), color: (x, y) => mixColor(hex((Math.floor(x / 5) + Math.floor(y / 5)) % 2 ? '#e8604a' : '#ffffff'), hex('#ffffff'), 0.1), tall: 10, bevel: 0.8, cast: 2 },
    { d: box(252, 18, 16, 11, 1.6), color: tono('#e8b46a', '#c98d4e', 16542, 8), tall: 8, bevel: 1.6, cast: 2 },
    // Los fierros: finitos, para que se vea lo que hay arriba.
    { d: join(0, box(120, 7.4, 117, 1.6, 0.8), box(120, 28.6, 117, 1.8, 0.8), ...Array.from({ length: 30 }, (_, i) => stick(6 + i * 7.9, 8, 4.4 + i * 7.97, 28, 0.6))), color: hex('#6a6478'), tall: 9, bevel: 0.7, shine: 0.6, skin: 0, cast: 1.4 },
    // Las brasas: más vivas en el medio, que es donde más calienta.
    ...Array.from({ length: 74 }, (_, i) => { const x = 8 + 224 * hash(i, 1, 16543); const k = 1 - Math.abs(x - 120) / 120; return { d: ball(x, 11 + 15 * hash(i, 2, 16543), 3.6 + 2 * hash(i, 3, 16543), 2.6 + hash(i, 4, 16543)), color: mixColor(hex('#5a2420'), hex(hash(i, 5, 16543) > 0.5 ? '#ff7a2a' : '#ffb83a'), clamp(0.25 + 0.75 * k + 0.3 * (hash(i, 6, 16543) - 0.5))), tall: 5, bevel: 1.8, skin: 0.8, glow: 0.12 + 0.4 * k }; }),
    { d: box(120, 18, 116, 10, 1), color: (x) => mixColor(hex('#4a1c18'), hex('#a8341c'), clamp(1 - Math.abs(x - 120) / 120)), tall: 2, bevel: 0.6 },
    { d: box(120, 18, 119, 13.6, 2), color: tono('#8a8498', '#6e687e', 16544), tall: 7, bevel: 2, shine: 0.3, cast: 3 },
    { d: box(120, 34, 119, 3, 1), color: tono('#d9cbb0', '#c4b08c', 16545), tall: 8, bevel: 1.4, cast: 3 },
    { d: box(120, 58, 115, 25, 0.6), color: (x, y) => { const j = Math.floor((y - 34) / 7); const u = x / 15 + (j % 2) / 2; const junta = (y - 34) % 7 < 0.9 || (u % 1) * 15 < 0.9; return junta ? hex('#e4cda8') : mixColor(hex('#c8603e'), hex('#a4482e'), hash(Math.floor(u), j, 16546)); }, h: (x, y) => { const j = Math.floor((y - 34) / 7); const u = x / 15 + (j % 2) / 2; return (y - 34) % 7 < 0.9 || (u % 1) * 15 < 0.9 ? 4 : 5; }, skin: 0.7 },
    { d: join(0, box(242, 58, 2, 26, 0.6), box(264, 58, 2, 26, 0.6), box(253, 66, 12, 1.6, 0.4)), color: tono('#c98d4e', '#a86a34', 16547), tall: 5, bevel: 1.2 },
  ], { seed: 16540 });
};

// ---------------------------------------------------------------- las tortillas, en perspectiva

const [MW, MH] = [44, 26];
const [cx, cy, rx, ry] = [22, 14, 18, 8.6];
/** `caras`: color claro, color de las manchas y cuánto de tostado. */
const masa = (a, b, k, seed, extra = []) => () => model(MW, MH, [
  ...extra,
  { d: both(ball(cx, cy, rx - 2, ry - 1.4), join(0, ...[-2, -1, 0, 1, 2].map((i) => stick(cx + i * 7 - 4, cy + 9, cx + i * 7 + 4, cy - 9, 0.8)))), color: mixColor(hex(a), hex(b), k), tall: 7.3, bevel: 0.5, skin: 0.2, cast: 0.3 },
  { d: ball(cx, cy, rx, ry), color: (x, y) => mixColor(hex(a), hex(b), k * clamp(0.5 + 1.2 * fbm(x, y, 5, 3, seed))), tall: 6.4, bevel: 2.4, skin: 1, shine: 0.15 },
  { d: ball(cx, cy + 1.6, rx, ry), color: mixColor(hex(a), hex(b), 0.35 + 0.4 * k), tall: 4, bevel: 2.4, skin: 0.8, cast: 2 },
], { seed });
const queso = [
  { d: join(0, ...[[-6, -1], [2, 2.6], [8, -1.4], [-1, -3.4]].map(([x, y]) => ball(cx + x, cy + y, 1.5, 0.9))), color: hex('#e8a020'), tall: 10, bevel: 0.6, skin: 0 },
  { d: join(1.4, ball(cx, cy - 0.6, 13, 5.6), ball(cx - 10, cy + 3, 3.4, 3), ball(cx + 9, cy + 4, 3.4, 3.4), ball(cx + 1, cy + 5, 3, 3)), color: tono('#ffe04a', '#ffc42e', 16561, 6), tall: 9, bevel: 1.8, shine: 0.7, skin: 0.3, cast: 1.4 },
];
const rota = () => model(MW, MH, [
  ...[[-9, 0, 0.3], [1, 3, -0.2], [9, -2, 0.5], [-1, -5, 0.1]].map(([x, y, a], i) => ({ d: box(cx + x, cy + y, 5.4, 3, 1.6, a), color: tono('#f8e8c0', '#ecd09a', 16565 + i, 6), tall: 6 + i * 0.3, bevel: 1.6, skin: 1, cast: 2 })),
], { seed: 16564 });
/** Para el pedido: redonda, de frente. */
const ico = (conQueso) => () => model(18, 18, [
  ...(conQueso ? [{ d: join(0, ball(6.4, 7, 1), ball(11.4, 9.6, 1.2), ball(8, 11.6, 0.8)), color: hex('#e08a1a'), tall: 9, bevel: 0.5, skin: 0 }, { d: join(1, ball(9, 8.6, 5.6), ball(5, 13, 1.8, 2.4), ball(12.6, 13.4, 1.7, 2.6)), color: hex('#ffe04a'), tall: 8, bevel: 1.4, shine: 0.7, skin: 0.2, cast: 1.4 }]
    : [{ d: both(ball(9, 9, 6.8), join(0, ...[-1, 0, 1].map((k) => stick(9 + k * 4.6 - 4, 17, 9 + k * 4.6 + 4, 1, 0.75)))), color: hex('#9a5226'), tall: 7.4, bevel: 0.4, skin: 0.1 }]),
  { d: ball(9, 9, 7.8), color: tono('#f6cc80', '#dc9c4a', 16570, 5), tall: 6, bevel: 2, skin: 0.7, cast: 1.4 },
], { seed: 16571 });

// ---------------------------------------------------------------- lo suelto

const globo = () => model(52, 32, [{ d: join(0.4, box(26, 13, 24, 12, 6), poly([[20, 23], [32, 23], [24, 31]], 0.6)), color: hex('#fffdf4'), tall: 5, bevel: 1.8, skin: 0.3, cast: 1.6 }], { seed: 16580 });
const bandeja = () => model(40, 22, [
  { d: ball(20, 11, 16, 6.4), color: tono('#f4f7fa', '#c8d0da', 16582, 9), tall: 5, bevel: 1, shine: 0.7, skin: 0.1 },
  { d: ball(20, 11.6, 19, 8.6), color: tono('#dfe5ee', '#aab4c4', 16583, 9), tall: 6, bevel: 1.8, shine: 0.8, skin: 0.1, cast: 2 },
], { seed: 16581 });
const humo = () => model(20, 20, [{ d: join(2, ball(8, 12, 5), ball(13, 9, 4.6), ball(8, 6.6, 3.6)), color: hex('#ffffff'), tall: 5, bevel: 4, skin: 0.6 }], { seed: 16584 });
const chispa = () => model(8, 8, [{ d: ball(4, 4, 2.2), color: hex('#ffffff'), tall: 3, bevel: 1.4, glow: 0.4, skin: 0 }], { seed: 16585 });
const flecha = () => model(18, 14, [{ d: poly([[2, 2], [16, 2], [9, 12]], 1), color: hex('#ffd23f'), tall: 5, bevel: 1.8, shine: 0.5, cast: 2 }], { seed: 16586 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

const parado = (list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })]));
await generar({
  script: import.meta.url,
  carpeta: 'tortillas',
  recortar: true,
  pieces: { fondo, tren, puesto },
  atlases: {
    yo: parado(PIBE),
    masas: {
      cruda: masa('#fff4d8', '#ecd4a4', 0.7, 16551), dorada: masa('#f8d48a', '#a85a24', 0.9, 16552), queso: masa('#f8d48a', '#a85a24', 0.9, 16552, queso), quemada: masa('#5a4038', '#1c1418', 0.9, 16553), rota,
      ico: ico(false), icoQueso: ico(true),
    },
    cosas: { globo, bandeja, humo, chispa, flecha, corazon, estrella },
  },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } } },
});
