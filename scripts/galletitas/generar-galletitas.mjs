// Los dibujos de la fábrica de galletitas, de plastilina → public/assets/galletitas (npm run galletitas).
//
//   npm run galletitas                 todo
//   npm run galletitas -- latas        sólo ese atlas (yo, latas, cosas) o una pieza (fondo, camion, cinta, cintaLarga)
//   npm run galletitas -- --rapido     una pasada de prueba, con menos detalle
//
// Los lugares son los que usa src/scenes/GalletitasScene.ts: los pisos en y = 226, 166 y 106; las
// escaleras en x = 104 y 376.
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, PIBE } from './figuras.mjs';

const [W, H] = [480, 270];
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const [ORO, NEGRO] = ['#e0ad45', '#2f2838'];
const PISOS = [226, 166, 106];

// ---------------------------------------------------------------- la fábrica

const fondo = () => {
  const ventana = (x, y, w, h, i) => [
    { d: join(0, ...[-0.33, 0.33].map((k) => box(x + k * w * 1.0, y, 0.8, h, 0.1)), box(x, y, w, 0.8, 0.1)), color: hex('#8aa4a8'), tall: 3.4, bevel: 0.5, skin: 0 },
    { d: box(x, y, w, h, 0.6), color: (px, py) => mixColor(hex('#a8dcec'), hex('#eef8f4'), clamp(0.5 + 0.5 * Math.sin((px + py) * 0.12 + i))), tall: 1.6, bevel: 0.5, skin: 0.1, shine: 0.3 },
    { d: box(x, y, w + 3.4, h + 3.4, 1), color: hex('#d8c8b0'), tall: 4, bevel: 1.2, cast: 2 },
  ];
  const escalera = (x) => [
    { d: join(0, ...Array.from({ length: 20 }, (_, i) => box(x, 110 + i * 6.1, 8, 1, 0.5))), color: hex('#ffd86a'), tall: 7, bevel: 0.8, skin: 0.2, cast: 1.4 },
    { d: join(0, box(x - 8.6, 166, 1.5, 62, 0.8), box(x + 8.6, 166, 1.5, 62, 0.8)), color: hex('#f2b62e'), tall: 8, bevel: 1.1, skin: 0.2, shine: 0.4, cast: 2 },
  ];
  return model(W, H, [
    ...escalera(104), ...escalera(376),
    // Las pasarelas.
    ...PISOS.slice(1).flatMap((y, i) => [
      { d: box(240, y + 2, 157, 0.9, 0.3), color: hex('#ffe9b0'), tall: 9, bevel: 0.5, skin: 0 }, { d: box(240, y + 4, 158, 3.6, 1), color: tono('#5f8a98', '#4a7280', 18510 + i), tall: 7.6, bevel: 1.4, skin: 0.3, cast: 5 },
    ]),
    // El tobogán, del último piso al camión.
    { d: join(0, stick(97, 94, 60, 121, 1.2), stick(93, 104, 64, 126, 1.2)), color: hex('#e8483a'), tall: 9, bevel: 1, shine: 0.4 }, { d: poly([[97, 94], [93, 104], [64, 126], [58, 121]], 0.6), color: tono('#dfe5ee', '#b8c2d0', 18513, 8), tall: 6, bevel: 1, shine: 0.7, cast: 4 },
    // El horno, a la derecha: de ahí salen.
    { d: letters('HORNO', 8, 437, 156), color: hex('#ffffff'), tall: 13, bevel: 0.7 }, { d: box(437, 160, 27, 7.4, 1.6), color: tono('#a8342a', '#8a2a22', 18515), tall: 9, bevel: 1.4, cast: 2 },
    { d: join(0, ball(422, 178, 3), ball(437, 178, 3), ball(452, 178, 3)), color: (x) => hex(['#6fe07a', '#ffd23f', '#ff6a5a'][Math.floor((x - 415) / 15)] ?? '#ffd23f'), tall: 9, bevel: 1.4, shine: 0.7, glow: 0.3 },
    { d: box(405, 205, 12, 14, 3), color: (x, y) => mixColor(hex('#ffe070'), hex('#ff6a2a'), smooth(2, 15, Math.hypot(x - 402, y - 210))), tall: 7, bevel: 1, glow: 0.4, skin: 0.1 }, { d: box(405, 204, 15, 17, 4), color: hex('#5a5468'), tall: 8.4, bevel: 1.6, cast: 2 },
    { d: join(2, box(436, 190, 42, 42, 5)), color: tono('#c8d4d8', '#a4b4bc', 18517), tall: 6, bevel: 2.8, shine: 0.5, cast: 5 },
    { d: join(0, box(452, 100, 9, 52, 1), box(452, 142, 12, 3.4, 1), box(452, 90, 11.4, 3, 1)), color: tono('#b8c8cc', '#94a6ae', 18519), tall: 5, bevel: 2.4, shine: 0.5, cast: 3 },
    // El cartel, el reloj y los caños.
    { d: letters('GALLETITAS', 10, 240, 43.4), color: hex('#ffe9b0'), tall: 12, bevel: 0.8 }, { d: box(240, 48.6, 50, 9.4, 2), color: tono('#24608a', '#1d4f74', 18521), tall: 8, bevel: 1.6, shine: 0.3, cast: 3 },
    { d: join(0, stick(334, 48, 334, 42.6, 0.8), stick(334, 48, 338.4, 50, 0.8)), color: hex(NEGRO), tall: 13, bevel: 0.4, skin: 0 }, { d: ball(334, 48, 8.4), color: hex('#fffdf2'), tall: 10, bevel: 1, skin: 0.1 }, { d: ball(334, 48, 10.6), color: hex(ORO), tall: 9.4, bevel: 1.6, shine: 0.6, cast: 3 },
    { d: join(0, box(W / 2, 32, W, 2.4, 1), ...[60, 170, 300, 420].map((x) => box(x, 32, 2, 4, 0.6))), color: tono('#f2a04a', '#dc8434', 18523), tall: 6, bevel: 1.8, shine: 0.5, cast: 2 },
    ...[42, 148, 332].flatMap((x, i) => ventana(x === 42 ? 40 : x, x === 42 ? 72 : 76, x === 42 ? 24 : 26, 15, i)), ...ventana(240, 76, 26, 12, 7),
    // El muelle del camión y la vereda de afuera.
    { d: box(40, 203, 46, 4, 1), color: tono('#d9cbb0', '#c0ae8c', 18525), tall: 8, bevel: 1.6, cast: 4 }, { d: box(40, 160, 42, 42, 3), color: tono('#5a6a78', '#465462', 18527), tall: 2, bevel: 1.2 }, { d: box(40, 158, 46, 46, 4), color: tono('#e8d4b0', '#d4bc92', 18529), tall: 4, bevel: 1.6, cast: 2 },
    // El piso y la pared, de ladrillo claro hasta la mitad.
    { d: box(W / 2, 229, W, 2, 0.4), color: (x) => hex(x % 16 < 8 ? '#ffd23f' : '#4a4456'), tall: 5, bevel: 0.8, skin: 0.1 },
    { d: box(W / 2, 252, W, 24, 0.2), color: (x, y) => { const t = clamp((y - 228) / 42); const u = (x - W / 2) / (0.7 + 0.5 * t); return mixColor(hex((Math.floor(u / 24) + Math.floor(t * 3) + 40) % 2 ? '#d8c4a8' : '#c2aa8a'), hex('#a08464'), 0.25 * clamp(0.4 + fbm(x, y, 16, 3, 18531))); }, tall: 2, bevel: 0.6, skin: 0.6, shine: 0.3 },
    { d: box(W / 2, 178, W, 50, 0.2), color: (x, y) => { const j = Math.floor(y / 7); const u = x / 16 + (j % 2) / 2; const junta = (((y % 7) + 7) % 7) < 0.8 || (u % 1) * 16 < 0.8; return junta ? hex('#e8d4bc') : mixColor(hex('#dfa48a'), hex('#cf8e74'), hash(Math.floor(u), j, 18533)); }, h: () => 1.4, skin: 0.6 },
    { d: box(W / 2, H / 2, W, H, 0), color: tono('#f6e2bc', '#ecd09e', 18535, 40), h: () => 0.3, skin: 0.9 },
  ], { seed: 18509 });
};

/** Una cinta: la goma arriba, los rodillos y las patas cortitas. */
const cinta = (w, n = Math.round((w - 14) / 17)) => () => model(w, 18, [
  ...Array.from({ length: n + 1 }, (_, i) => { const x = 7 + (i * (w - 14)) / n; return [{ d: ball(x, 7, 1.4), color: hex(NEGRO), tall: 11, bevel: 0.6, skin: 0 }, { d: ball(x, 7, 3.6), color: hex('#dfe5ee'), tall: 9, bevel: 1.4, shine: 0.8, skin: 0 }]; }).flat(),
  { d: box(w / 2, 12.4, w / 2 - 3, 2.6, 1), color: tono('#e8703a', '#d05c2a', 18541), tall: 8, bevel: 1.4, shine: 0.4, cast: 2 },
  { d: box(w / 2, 6.6, w / 2 - 1, 5.6, 5.4), color: tono('#5a5468', '#463f54', 18543), tall: 6, bevel: 1.8, skin: 0.2, cast: 2 },
], { seed: 18540 });

/** El camión, de cola, con la caja abierta: los estantes esperan las latas (de x = 11 a 73, y = 14 a 50). */
const camion = () => model(84, 78, [
  { d: letters('AL KIOSCO', 6, 42, 54.4), color: hex('#ffffff'), tall: 13, bevel: 0.6 },
  { d: box(42, 57.4, 36, 5, 1.4), color: tono('#d8432f', '#bc3626', 18551), tall: 9, bevel: 1.4, shine: 0.5, cast: 2 },
  { d: join(0, box(42, 31.6, 31, 1.2, 0.3)), color: hex('#c98d4e'), tall: 7, bevel: 0.7 },
  { d: box(42, 32, 32, 19, 1.4), color: (x, y) => mixColor(hex('#8a6a58'), hex('#5a4448'), smooth(50, 14, y)), tall: 1.4, bevel: 0.6 },
  { d: box(42, 32, 36.4, 23, 3), color: tono('#fff4dc', '#ecdcb8', 18553), tall: 7, bevel: 2, cast: 3 },
  ...[10, 74].flatMap((x) => [{ d: ball(x, 57.4, 3), color: hex('#ff5a3a'), tall: 11, bevel: 1.2, shine: 0.7, glow: 0.2 }]),
  { d: box(42, 65, 33, 3, 1), color: hex('#8a94a4'), tall: 7, bevel: 1.2, shine: 0.6 },
  ...[16, 68].map((x) => ({ d: box(x, 69, 7, 8, 2.6), color: tono('#3a3444', '#2a2434', 18555), tall: 4, bevel: 2, skin: 0.4 })),
], { seed: 18550 });

// ---------------------------------------------------------------- las latas

const lata = (color, oscuro, i, extra = []) => () => model(26, 25, [
  ...extra,
  // El ojo de vidrio, con una galletita asomada.
  { d: join(0, ball(11, 13, 0.9), ball(14.6, 12.4, 0.9), ball(12.8, 15.8, 0.9)), color: hex(i % 2 ? '#ffffff' : '#5a3018'), tall: 10, bevel: 0.4, skin: 0 }, { d: ball(13, 14, 4), color: hex(i % 2 ? '#ff9ac0' : '#f0c078'), tall: 9, bevel: 1.2, skin: 0.4 },
  { d: ball(13, 14, 5.4), color: hex('#fff6dc'), tall: 7.6, bevel: 0.6, shine: 0.8, skin: 0 }, { d: ball(13, 14, 6.6), color: hex(ORO), tall: 8, bevel: 1, shine: 0.7, skin: 0 },
  { d: box(13, 4.6, 11, 2.4, 1.2), color: hex('#e8ecf2'), tall: 8.6, bevel: 1.2, shine: 0.8, skin: 0.1, cast: 1.4 }, { d: box(13, 23, 10.4, 1, 0.5), color: hex('#e8ecf2'), tall: 7.6, bevel: 0.6, shine: 0.7, skin: 0 },
  { d: box(13, 14, 10.4, 9.6, 1.6), color: tono(color, oscuro, 18560 + i, 9), tall: 6, bevel: 2.2, shine: 0.6, skin: 0.2, cast: 2 },
], { seed: 18560 });
/** Lo que le cae encima. */
const mugre = () => model(26, 14, [
  { d: join(0.8, ball(13, 3.6, 3), ball(13.6, 6.4, 5), ball(13, 9.4, 7.4, 3.4)), color: tono('#8a5a30', '#6a4220', 18571, 4), tall: 6, bevel: 2.4, shine: 0.6, skin: 0.4, cast: 1.4 },
], { seed: 18570 });
const rota = () => model(40, 22, [
  { d: box(12, 13, 9, 6, 1.6, 0.35), color: tono('#c8d0da', '#98a4b4', 18573), tall: 8, bevel: 1.6, shine: 0.7, cast: 2 },
  { d: box(29, 9, 8, 2, 1, -0.5), color: hex('#e8ecf2'), tall: 7, bevel: 1, shine: 0.8, cast: 2 },
  ...Array.from({ length: 9 }, (_, i) => ({ d: ball(5 + 30 * hash(i, 1, 18575), 14 + 6 * hash(i, 2, 18575), 2.4 + hash(i, 3, 18575)), color: hex(['#f0c078', '#ff9ac0', '#7a4a2c'][i % 3]), tall: 6 + (i % 3), bevel: 1.2, skin: 0.6 })),
], { seed: 18572 });

// ---------------------------------------------------------------- la paloma y lo suelto

/** Volando en el lugar, de costado; `a`: las alas, arriba o abajo. */
const paloma = (a) => () => model(36, 34, [
  { d: ball(26.4, 11, 0.9), color: hex(NEGRO), tall: 14, bevel: 0.4, skin: 0, shine: 0.8 }, { d: ball(26, 11.2, 2.2), color: hex('#ff9a3a'), tall: 12.4, bevel: 0.8, skin: 0 },
  { d: poly([[29, 11.4], [34, 13], [29, 14.4]], 0.4), color: hex('#5a5068'), tall: 9, bevel: 0.8 },
  { d: a ? poly([[11, 16], [21, 16], [15, 1], [6, 2]], 2) : poly([[11, 16], [21, 16], [16, 31], [7, 30]], 2), color: (x, y) => mixColor(hex('#b8c4e0'), hex('#5a6490'), smooth(5, 13, Math.abs(y - 16))), tall: 11, bevel: 2, skin: 0.5, cast: 2 },
  { d: join(0.6, ball(24.6, 11.6, 5), stick(24, 13, 20, 17, 3.4)), color: hex('#6a78a8'), tall: 9, bevel: 2.8, skin: 0.4 }, { d: ball(21.6, 16.4, 3.6, 2.6), color: hex('#35b08a'), tall: 10, bevel: 1.4, shine: 0.5 },
  { d: join(1, ball(15, 18.6, 9, 6.2), poly([[8, 16], [1, 14], [1, 20], [8, 21]], 1)), color: tono('#9aa6cc', '#7e8ab4', 18581, 6), tall: 7, bevel: 3, skin: 0.6, cast: 2 },
  { d: join(0, stick(15, 24, 14, 28, 0.8), stick(18, 24, 17, 28, 0.8)), color: hex('#f0708a'), tall: 5, bevel: 0.6 },
], { seed: 18580 });
const sorete = () => model(10, 11, [{ d: join(0.5, ball(5, 2.6, 1.3), ball(5.2, 5, 2.4, 1.8), ball(5, 7.8, 3.6, 2)), color: hex('#7a4c26'), tall: 5, bevel: 1.8, shine: 0.6, skin: 0.3 }], { seed: 18583 });
const marca = () => model(8, 6, [{ d: box(4, 3, 2.4, 1.2, 0.8), color: hex('#8a849a'), tall: 3, bevel: 0.8, skin: 0 }], { seed: 18584 });
const humo = () => model(20, 20, [{ d: join(2, ball(8, 12, 5), ball(13, 9, 4.6), ball(8, 6.6, 3.6)), color: hex('#ffffff'), tall: 5, bevel: 4, skin: 0.6 }], { seed: 16584 });
const chispa = () => model(8, 8, [{ d: ball(4, 4, 2.2), color: hex('#ffffff'), tall: 3, bevel: 1.4, glow: 0.4, skin: 0 }], { seed: 16585 });
const aviso = () => model(14, 24, [{ d: join(0, ball(7, 19.6, 2.4), poly([[3.6, 2.6], [10.4, 2.6], [8.8, 14.6], [5.2, 14.6]], 1)), color: hex('#ff4a3a'), tall: 6, bevel: 1.8, shine: 0.5, cast: 1.6 }], { seed: 18586 });
const flecha = () => model(18, 14, [{ d: poly([[2, 2], [16, 2], [9, 12]], 1), color: hex('#ffd23f'), tall: 5, bevel: 1.8, shine: 0.5, cast: 2 }], { seed: 16586 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

await generar({
  script: import.meta.url,
  carpeta: 'galletitas',
  recortar: true,
  pieces: { fondo, camion, cinta: cinta(236), cintaLarga: cinta(280) },
  atlases: {
    yo: Object.fromEntries(Object.entries(PIBE).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })])),
    latas: {
      lata0: lata('#d8432f', '#b83424', 0), lata1: lata('#3f8fc0', '#2f74a4', 1), lata2: lata('#4fae6a', '#3a9052', 2), lata3: lata('#8a5fc0', '#7048a4', 3),
      dorada: lata('#ffd23f', '#f0a82a', 4, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 1.7 : 3.8; return [21 + k * Math.cos(a), 6 + k * Math.sin(a)]; }), 0.2), color: hex('#ffffff'), tall: 13, bevel: 0.8, shine: 0.7, skin: 0 }]),
      mugre, rota,
    },
    cosas: { paloma0: paloma(true), paloma1: paloma(false), sorete, marca, humo, chispa, aviso, flecha, corazon, estrella },
  },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } } },
});
