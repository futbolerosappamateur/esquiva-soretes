// Los dibujos del último subte, de plastilina → public/assets/subte (npm run subte).
//
//   npm run subte                 todo
//   npm run subte -- tren         sólo ese atlas (yo, tren, cosas), el túnel o la estación
//   npm run subte -- --rapido     una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { MAQUINISTA_CUADROS, YO_CUADROS } from './figuras.mjs';

const ROJO = hex('#d8434a');
const CREMA = hex('#f4ead2');
const ACERO = hex('#aeb6c4');
const NEGRO = hex('#2b2734');
const AMARILLO = hex('#ffc72e');
const LUZ = hex('#ffe9a8');

// ================================================================== el tren

const LARGO = 260;
const ALTO = 86;
const CUERPO = { x0: 3, x1: 257, y0: 7, y1: 62 };
const SOMBRERO = ['#e0833a', '#4a3b52', '#e8c65a', '#8d8a94', '#2f2430', '#b5523a'];
const ROPAS = ['#5f93c4', '#6fae5a', '#e2688c', '#f2a63c', '#8f6fc0', '#3fa7a0'];
const PIELES = ['#f0bd96', '#c98a5e', '#8a5a3c', '#e6a67c'];

/** Alguien que viaja sentado o parado, del otro lado del vidrio. */
const viajero = (x, y, n) => [
  { d: join(0, ball(x + 1.7, y - 0.4, 0.55), ball(x + 4.2, y - 0.4, 0.55)), color: NEGRO, tall: 4.2, bevel: 0.4 },
  { d: join(0.6, ball(x - 0.6, y - 3.2, 5, 3), ball(x - 3.4, y - 0.6, 2, 3.4)), color: hex(SOMBRERO[n % 6]), tall: 4, bevel: 1.2 },
  { d: ball(x, y, 4.6, 5), color: hex(PIELES[(n * 3) % 4]), tall: 3.2, bevel: 1.8, shine: 0.2 },
  { d: within((px, py) => Math.min(box(x - 0.6, y + 9, 5.6, 5, 2.6)(px, py), 39 - py), [x - 7, y + 3, x + 6, 39]), color: hex(ROPAS[(n * 5) % 6]), tall: 2.6, bevel: 1.8 },
];
const ventana = (cx, w, n) => [
  { d: poly([[cx - w + 5, 38], [cx - w + 9, 38], [cx - w + 17, 21], [cx - w + 13, 21]], 0), color: hex('#fff8dc'), tall: 4.8, bevel: 0.4, shine: 0.9, skin: 0 },
  ...(n === null ? [] : viajero(cx + ((n * 7) % 9) - 4, 31, n)),
];
const marco = (cx, w) => [
  { d: box(cx, 29.6, w, 9.6, 2.6), color: (x, y) => mixColor(LUZ, hex('#f6c878'), smooth(20, 39, y)), tall: 1.4, bevel: 0.6, glow: 0.35, skin: 0.2 },
  { d: box(cx, 29.6, w + 1.8, 11.4, 3.6), color: ACERO, tall: 3.6, bevel: 1.2, shine: 0.7 },
];
const puerta = (cx) => [
  ...[-6.4, 6.4].flatMap((dx) => [
    { d: box(cx + dx, 28, 3.6, 7.6, 1.6), color: LUZ, tall: 2.4, bevel: 0.6, glow: 0.35, skin: 0.2 },
    { d: box(cx + dx, 36, 5.8, 20.4, 1.2), color: mixColor(AMARILLO, hex('#ffffff'), 0.1), tall: 3.6, bevel: 1.4, shine: 0.4 },
  ]),
  { d: box(cx, 36, 13.8, 22, 1.8), color: hex('#8d2a34'), tall: 2.8, bevel: 1 },
];
/** La tapa de una ventilación o la reja del techo. */
const techo = (ventila) => [
  ...ventila.map((x) => ({ d: box(x, 7.2, 13, 2.4, 1.4), color: (px) => (((px - x + 40) % 4) < 1.4 ? hex('#7f8796') : ACERO), tall: 6.4, bevel: 1.2, shine: 0.6 })),
];
const ruedas = (cx) => [
  ...[-15, 15].flatMap((dx) => [
    { d: ball(cx + dx, 73, 2.6), color: hex('#6c7282'), tall: 6, bevel: 1.2, shine: 0.6 },
    { d: ball(cx + dx, 73, 8), color: ACERO, tall: 5, bevel: 2, shine: 0.6 },
  ]),
  { d: box(cx, 68.6, 26, 4.6, 2), color: hex('#4a4654'), tall: 4, bevel: 1.6, shine: 0.3 },
];
const caja = (forma) => [
  // El techo de chapa, que es por donde se corre, y el cuerpo rojo con su franja.
  { d: forma(0, 0), color: (x, y) => (y < 12.4 ? mixColor(hex('#c9d0da'), hex('#a9b1bf'), smooth(7, 12, y)) : y < 14.6 ? hex('#8d2a34') : y > 45 && y < 51 ? CREMA : ROJO), h: (x, y) => (y < 12.4 ? 0.7 : 0) + (y > 45 && y < 51 ? 0.5 : 0), tall: 3, bevel: 3, shine: 0.35 },
  { d: box(130, 64, 122, 3, 1), color: hex('#3a3644'), tall: 1.6, bevel: 1 },
];
const riel = [
  { d: box(130, 83.4, 134, 1.6, 0.4), color: ACERO, tall: 2, bevel: 0.8, shine: 0.8 },
];
const vagon = (seed) => () => model(LARGO, ALTO, [
  ...techo(seed % 2 ? [60, 200] : [130]),
  ...[[33, 19, 0], [130, 25, 1], [227, 19, 2]].flatMap(([x, w, i]) => [...ventana(x, w, (seed * 5 + i * 3) % 7 === 0 ? null : seed * 3 + i * 2 + 1), ...marco(x, w)]),
  ...puerta(79), ...puerta(181),
  ...ruedas(48), ...ruedas(212),
  ...caja(() => box(130, 34.5, 127, 27.5, 5)),
  ...riel,
], { seed: 9500 + seed });
/** El primer vagón: la trompa redondeada, el faro y la ventana de la cabina. */
const cabina = () => model(LARGO + 14, ALTO, [
  { d: box(150, 6.4, 12, 2.6, 1.6), color: AMARILLO, tall: 7, bevel: 1.6, shine: 0.6 },
  { d: box(150, 7.4, 15, 2.6, 1.6), color: NEGRO, tall: 6, bevel: 1.2 },
  ...[[33, 19, 11], [122, 16, 12]].flatMap(([x, w, n]) => [...ventana(x, w, n), ...marco(x, w)]),
  ...puerta(79),
  // La ventana de la cabina: al maquinista lo pone el juego.
  { d: box(192, 30, 26, 12, 3), color: (x, y) => mixColor(hex('#bfe6ee'), hex('#8fc6da'), smooth(18, 42, y)), tall: 1.2, bevel: 0.6, glow: 0.25, skin: 0.2 },
  { d: box(192, 30, 28.4, 14.4, 4.4), color: ACERO, tall: 3.6, bevel: 1.2, shine: 0.7 },
  { d: poly([[238, 20], [247, 20], [256, 38], [238, 38]], 2), color: hex('#8fc6da'), tall: 4, bevel: 1.4, shine: 0.9, glow: 0.15, skin: 0.2 },
  { d: poly([[238, 20], [247, 20], [256, 38], [238, 38]], 4.4), color: ACERO, tall: 3.4, bevel: 1.2, shine: 0.7 },
  { d: ball(258, 53, 4), color: hex('#fff6c8'), tall: 6, bevel: 2, shine: 0.9, glow: 0.7, skin: 0 },
  { d: ball(257, 53, 6), color: ACERO, tall: 5, bevel: 1.6, shine: 0.7 },
  ...ruedas(48), ...ruedas(206),
  { d: box(252, 68, 14, 4.6, 3), color: hex('#4a4654'), tall: 5, bevel: 2 },
  ...caja(() => join(4, box(120, 34.5, 117, 27.5, 5), poly([[225, 11], [246, 11], [262, 42], [262, 58], [225, 58]], 4))),
  { d: box(137, 83.4, 141, 1.6, 0.4), color: ACERO, tall: 2, bevel: 0.8, shine: 0.8 },
], { seed: 9530 });
/** Lo que une dos vagones: el fuelle y las cadenas. */
const fuelle = () => model(40, 64, [
  ...[8, 15, 22, 29].map((x) => ({ d: box(x + 1.4, 18, 2.6, 17, 1.4), color: hex('#4a4654'), tall: 5, bevel: 2, shine: 0.2 })),
  { d: box(20, 18, 17, 15.6, 1), color: NEGRO, tall: 2, bevel: 1 },
  { d: box(20, 45, 20, 3, 1.4), color: ACERO, tall: 4, bevel: 1.4, shine: 0.6 },
], { seed: 9540 });

// ================================================================== lo que viene de frente

const chevron = (x, y) => ((((x + y) % 9) + 9) % 9 < 4.5 ? AMARILLO : NEGRO);
const viga = () => model(24, 140, [
  { d: box(12, 126, 8.6, 12.4, 4), color: chevron, tall: 5, bevel: 3.4, shine: 0.4, cast: 2 },
  ...[20, 52, 84].map((y) => ({ d: ball(12, y, 1.6), color: hex('#8d95a4'), tall: 5, bevel: 1, shine: 0.6 })),
  { d: box(12, 58, 4.6, 62, 1), color: hex('#6c7282'), tall: 3.6, bevel: 1.6, shine: 0.4 },
  { d: box(12, 3, 9, 3, 1), color: hex('#8d95a4'), tall: 4, bevel: 1.2 },
], { seed: 9550 });
const ducto = () => model(136, 140, [
  ...[[4, 0], [132, 1]].map(([x]) => ({ d: box(x, 121, 3.6, 17, 1.6), color: chevron, tall: 7, bevel: 1.8, shine: 0.4 })),
  ...[36, 68, 100].map((x) => ({ d: box(x, 121, 2.4, 16.4, 1), color: hex('#8d95a4'), tall: 6, bevel: 1.2, shine: 0.6 })),
  { d: box(68, 121, 65, 15, 5), color: (x, y) => mixColor(hex('#5fa7a0'), hex('#3f7f80'), smooth(108, 136, y)), tall: 5, bevel: 8, shine: 0.5, cast: 2 },
  ...[20, 116].map((x) => ({ d: box(x, 54, 2, 54, 0.6), color: hex('#6c7282'), tall: 2.6, bevel: 1, shine: 0.5 })),
], { seed: 9560 });
/** Un tope de goma, que asoma desde el costado de la vía. */
const valla = () => model(26, 46, [
  { d: box(13, 9, 7, 6.6, 4), color: (x, y) => (((y % 7) + 7) % 7 < 3.5 ? hex('#ff5a4a') : hex('#fffaf0')), tall: 6, bevel: 4, shine: 0.4, cast: 2 },
  { d: box(13, 30, 3.4, 15.4, 1), color: hex('#6c7282'), tall: 3, bevel: 1.4, shine: 0.4 },
], { seed: 9570 });
const colchon = () => model(60, 92, [
  ...[14, 38, 62].map((y, i) => ({ d: box(28, y + 6, 24, 12, 7), color: hex(['#8fd0ea', '#f7a7c8', '#ffe08a'][i]), h: (x) => 0.5 * Math.sin(x * 0.7), tall: 6, bevel: 7, shine: 0.2, cast: 2 })),
  { d: box(53, 44, 5, 44, 2), color: chevron, tall: 5, bevel: 2 },
], { seed: 9580 });
const cartel = () => model(130, 28, [
  { d: box(65, 13, 60, 9.4, 2), color: hex('#2f4f9a'), tall: 5, bevel: 1.4, shine: 0.3 },
  { d: box(65, 13, 62.6, 12, 3), color: hex('#fffaf0'), tall: 3.6, bevel: 1.6, shine: 0.3 },
], { seed: 9590 });
const portal = () => model(46, 200, [
  ...Array.from({ length: 10 }, (_, i) => ({ d: box(23, 10 + i * 20, 19, 9.2, 2), color: mixColor(hex('#8a8296'), hex('#726a80'), hash(i, 3, 9601)), tall: 5, bevel: 2.4, cast: 2 })),
  { d: box(23, 100, 20, 100, 1), color: hex('#4a4458'), tall: 3, bevel: 1 },
], { seed: 9600 });
const flecha = () => model(20, 20, [{ d: join(0.8, poly([[3, 9.6], [17, 9.6], [10, 2]], 1.2), box(10, 13.6, 3, 5, 1.2)), color: hex('#ffd23f'), tall: 4, bevel: 2.4, shine: 0.5, glow: 0.3 }], { seed: 9610 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9620 });
const chispa = () => model(8, 8, [{ d: poly([[4, 1], [4.8, 3.2], [7, 4], [4.8, 4.8], [4, 7], [3.2, 4.8], [1, 4], [3.2, 3.2]], 0.3), color: hex('#ffe27a'), tall: 2, bevel: 1, glow: 0.7 }], { seed: 9630 });
/** La baliza que avisa la curva. */
const baliza = () => model(22, 22, [
  { d: ball(11, 9, 6, 7), color: hex('#ff4a3a'), tall: 5, bevel: 4, shine: 0.9, glow: 0.4, skin: 0.1 },
  { d: box(11, 17.4, 9, 3, 1.4), color: NEGRO, tall: 6, bevel: 1.4 },
], { seed: 9640 });

// ================================================================== el túnel y la estación

const ANCHO = 480;
const HONDO = 200;
const tunel = () => clayOf(ANCHO, HONDO, { wrap: true }).render((x, y) => {
  const mud = 0.45 * knead(x, y, 9703, 1, ANCHO);
  const u = x % 120;
  const costilla = smooth(0, 1.4, 7 - Math.abs(u - 60));
  // Hileras de bloques, los caños y los cables que acompañan.
  const [bx, by] = [(x + (Math.floor(y / 14) % 2) * 15) % 30, y % 14];
  const junta = smooth(0.9, 0.1, Math.min(bx, 30 - bx, by, 14 - by));
  const base = mixColor(hex('#5a5678'), hex('#494565'), clamp(0.5 + fbm(x, y, 60, 3, 9705, ANCHO)));
  const cano = [[74, 3.4, '#b5743f'], [84, 2.2, '#5fa7a0'], [150, 2.6, '#8d95a4']].map(([cy, r, c]) => [r - Math.abs(y - cy), r, c]).find(([d]) => d > 0);
  // Una luz en la pared, entre costilla y costilla.
  const lx = Math.min(Math.abs((x % 240) - 120 + 120), 240 - Math.abs(x % 240));
  const lampara = 1 - Math.hypot(lx / 11, (y - 112) / 5);
  const halo = Math.max(0, 1 - Math.hypot(lx / 78, (y - 118) / 62));
  let color = mixColor(base, hex('#37334e'), 0.6 * junta);
  let h = mud - 0.6 * junta;
  let glow = 0;
  if (cano) {
    h += 2 * Math.sqrt(clamp(cano[0] / cano[1])) + 1;
    color = hex(cano[2]);
  }
  if (costilla > 0) {
    h = Math.max(h, 0) + 2.4 * costilla;
    color = mixColor(color, mixColor(hex('#7a748f'), hex('#645f7c'), clamp(0.5 + noise(x / 5, y / 5, 9707))), costilla);
  }
  if (lampara > 0) {
    h = 3 * Math.sqrt(lampara);
    color = hex('#fff2c0');
    glow = 0.8;
  }
  const luz = lerp(0.5, 1.2, halo) * lerp(0.55, 1, smooth(0, 60, y));
  return { h, color: mixColor(color, hex('#ffd98a'), 0.35 * halo * halo), shade: lampara > 0 ? 1 : luz, shine: cano ? 0.4 : 0.06, glow };
});
const estacion = () => clayOf(ANCHO, HONDO, { wrap: true }).render((x, y) => {
  const mud = 0.3 * knead(x, y, 9713, 1, ANCHO);
  if (y > 168) {
    // El andén, con su borde amarillo.
    const linea = y > 182 && y < 189;
    const [ex, ey] = [Math.min(x % 24, 24 - (x % 24)), Math.min((y - 168) % 14, 14 - ((y - 168) % 14))];
    const j = smooth(0.8, 0.1, Math.min(ex, ey));
    return { h: mud - 0.6 * j + (linea ? 0.6 : 0), color: mixColor(linea ? AMARILLO : hex('#c9bfb4'), hex('#8d8488'), 0.5 * j), shade: lerp(0.8, 1, smooth(168, 176, y)), shine: 0.2 };
  }
  if (y < 46) {
    // El cielorraso con sus tubos de luz.
    const tubo = Math.min(3 - Math.abs(y - 36), 46 - Math.abs((x % 120) - 60));
    return { h: mud + (tubo > 0 ? 1.5 * smooth(0, 1.4, tubo) : 0), color: tubo > 0 ? hex('#fffbe0') : mixColor(hex('#e6dcc6'), hex('#b9ae9c'), smooth(40, 4, y)), shade: tubo > 0 ? 1.1 : lerp(0.7, 1, smooth(6, 44, y)), glow: tubo > 0 ? 0.8 : 0, shine: 0.1 };
  }
  // Azulejos crema con una guarda de triángulos, inventada para el juego.
  const [ax, ay] = [Math.floor(x / 8), Math.floor((y - 46) / 8)];
  const [fx, fy] = [(x % 8) - 4, ((y - 46) % 8) - 4];
  const j = smooth(0.7, 0.1, 4 - Math.max(Math.abs(fx), Math.abs(fy)));
  let color = mixColor(hex('#f6ecd6'), hex('#e6d6b8'), hash(ax, ay, 9715));
  const fila = ay - 3;
  if (fila === -1 || fila === 6) color = hex('#2f7f8f');
  else if (fila >= 0 && fila < 6) {
    const u = ((x % 48) - 24) / 24;
    const v = (y - 46 - 24) / 48;
    const rombo = 1 - Math.abs(u) - Math.abs(v * 2 - 1);
    color = rombo > 0.55 ? hex('#ffd23f') : rombo > 0.25 ? hex('#e8574a') : rombo > 0 ? hex('#fffaf0') : hex('#3f9fa8');
  }
  if (ay >= 13) color = hex('#2f7f8f');
  return { h: mud * 0.6 + 0.5 - 0.7 * j, color: mixColor(color, hex('#9a8f86'), 0.5 * j), shade: lerp(0.92, 1.04, noise(x / 60, y / 40, 9717)), shine: 0.45 };
});

const YO = { w: 56, h: 58, suelo: 52, cx: 28 };
const cuadros = (C, list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(C.w, C.h, make(), { ground: C.suelo, cx: C.cx })]));
await generar({
  script: import.meta.url,
  carpeta: 'subte',
  recortar: true,
  pieces: { tunel, estacion },
  atlases: {
    yo: cuadros(YO, YO_CUADROS),
    tren: { vagon0: vagon(1), vagon1: vagon(2), vagon2: vagon(3), cabina, fuelle },
    cosas: {
      viga, ducto, valla, colchon, cartel, portal, flecha, estrella, chispa, baliza,
      // Sólo de la cintura para arriba: lo demás queda detrás de la chapa.
      ...Object.fromEntries(Object.entries(MAQUINISTA_CUADROS).map(([n, make]) => [n, () => sculpt(32, 23.5, make(), { ground: 34, cx: 13 })])),
    },
  },
  meta: { yo: { origin: { x: YO.cx / YO.w, y: YO.suelo / YO.h } } },
});
