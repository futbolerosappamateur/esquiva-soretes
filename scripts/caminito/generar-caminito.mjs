// Los dibujos del nivel de pintar Caminito, de plastilina → public/assets/caminito (npm run caminito).
//
//   npm run caminito                    todo
//   npm run caminito -- cosas           sólo ese atlas (yo, chapas, cosas, rodillo) o el techo
//   npm run caminito -- --rapido        una pasada de prueba, con menos detalle
import { chapa } from '../fachadas/boca.mjs';
import { H, darker, lighter } from '../fachadas/piezas.mjs';
import { pelota } from '../picado/pibes.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, both, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, MANOS, YO_CUADROS } from './figuras.mjs';

/** Las medidas de cada chapa: las mismas que src/caminito/caminitoTuning.ts, y una unidad que se encima. */
const [CW, CH] = [57, 59];
const COLOR = { rojo: '#e8443a', amarillo: '#ffc62e', azul: '#2f7fd6', verde: '#3fae5a', naranja: '#f2843a', celeste: '#7cc8ea', rosa: '#f78fb4' };
const PINTURAS = ['rojo', 'amarillo', 'azul', 'verde'];

/** La seña de cada color, para no depender del color: corazón, sol, ola y hoja. */
const SENA = {
  rojo: (x, y, s) => join(0.4 * s, ball(x - 2 * s, y - 1.2 * s, 2.5 * s), ball(x + 2 * s, y - 1.2 * s, 2.5 * s), poly([[x - 3.6 * s, y + 0.2 * s], [x + 3.6 * s, y + 0.2 * s], [x, y + 4 * s]], 0.7 * s)),
  amarillo: (x, y, s) => join(0, ball(x, y, 2.6 * s), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return stick(x + 3.7 * s * Math.cos(a), y + 3.7 * s * Math.sin(a), x + 4.7 * s * Math.cos(a), y + 4.7 * s * Math.sin(a), 0.62 * s); })),
  azul: (x, y, s) => join(0.2, ...[-2, 2].flatMap((dy) => Array.from({ length: 8 }, (_, i) => { const at = (k) => [x - 4.4 * s + k * 1.1 * s, y + dy * s + 1.1 * s * Math.sin(k * 1.57)]; return stick(...at(i), ...at(i + 1), 0.85 * s); }))),
  verde: (x, y, s) => join(0.3 * s, both(ball(x - 1.9 * s, y - 0.4 * s, 4.4 * s), ball(x + 1.9 * s, y - 0.4 * s, 4.4 * s)), stick(x, y + 2 * s, x, y + 5 * s, 0.6 * s)),
};

// ================================================================== las chapas

const hoja = (color, more = {}) => chapa(0, 56, H - CH, H + 1, color, { step: 5.6, hoja: [28, 62], rust: 0.12, ...more });
const pintada = (name, i) => () => model(CW, CH, [hoja(COLOR[name], { seed: 8000 + i, shine: 0.3 })], { seed: 8010 + i });
/** La que perdió la pintura: gris y con óxido. */
const pelada = () => model(CW, CH, [hoja('#a9adb6', { seed: 8031, rust: 0.75 })], { seed: 8030 });
/** Las ventanas y las puertas tienen el hueco abierto: la gente se dibuja atrás. */
const VENTANAS = [['celeste', '#e8443a', '#ffd23f'], ['naranja', '#2f7fd6', '#fff1d2'], ['rosa', '#3fae5a', '#fff1d2']];
const ventana = (i) => () => {
  const [wall, hoja0, marco] = VENTANAS[i];
  const [cx, cy, hw, hh] = [28, 27, 12, 17];
  const hole = box(cx, cy, hw, hh, 0.6);
  const postigo = (s) => {
    const x = cx + s * (hw + 7.6);
    return [
      ...Array.from({ length: 6 }, (_, k) => ({ d: box(x, cy - 13 + k * 5.2, 3.8, 1.5, 0.6), color: lighter(hoja0, 0.16), tall: 1.2, bevel: 0.9, skin: 0.5 })),
      { d: box(x, cy, 5.6, hh + 0.6, 0.8), color: hex(hoja0), tall: 1.7, bevel: 1.1, skin: 0.7, cast: 2.6 },
    ];
  };
  return model(CW, CH, [
    { d: box(cx, cy + hh + 3.4, hw + 4, 1.9, 0.8), color: hex(marco), tall: 2.6, bevel: 1.4, cast: 3 },
    { d: cut(box(cx, cy, hw + 2.4, hh + 2.4, 1), hole), color: hex(marco), tall: 2, bevel: 1.2, cast: 2 },
    ...postigo(-1),
    ...postigo(1),
    hoja(COLOR[wall], { seed: 8040 + i, shape: cut(box(28, 29, 30, 31, 0), hole) }),
  ], { seed: 8050 + i });
};
const puerta = () => {
  const [cx, top] = [28, 9];
  const hojas = [-1, 1].flatMap((s) => [
    { d: ball(cx + s * 2.6, 36, 1.1), color: hex('#ffd66b'), tall: 2, bevel: 0.9, shine: 0.7 },
    ...[22, 43].map((y) => ({ d: box(cx + s * 7, y, 4.2, 7.6, 0.6), color: lighter('#2f8f6a', 0.12), tall: 1, bevel: 1, skin: 0.6 })),
    { d: box(cx + s * 7, 35, 6.7, 25, 0.6), color: hex('#2f8f6a'), tall: 1.8, bevel: 1, skin: 0.7, cast: 1.4 },
  ]);
  return model(CW, CH, [
    ...hojas,
    { d: join(0, box(cx - 15.6, 34, 2, 26, 0.6), box(cx + 15.6, 34, 2, 26, 0.6), box(cx, top - 1.4, 18, 2.4, 0.8)), color: hex('#ffd23f'), tall: 2.2, bevel: 1.2, cast: 2.4 },
    hoja(COLOR.celeste, { seed: 8061 }),
  ], { seed: 8060 });
};
/** Lo de adentro de una ventana. */
const adentro = () => model(28, 38, [{ d: box(14, 19, 16, 21, 0), color: (x, y) => mixColor(hex('#8a5a6a'), hex('#4a3048'), smooth(2, 34, y)), h: () => 0, skin: 0.4, shine: 0 }], { seed: 8070 });

// ================================================================== lo del andamio

const madera = (seed) => (x, y) => mixColor(hex('#e6b56e'), hex('#b67a3e'), clamp(0.45 + 0.7 * noise(x / 13, y * 0.8, seed) + 0.25 * noise(x / 3, y * 2, seed + 1)));
const tablon = () =>
  model(CW, 9, [
    { d: box(28.5, 6, 31, 2.3, 0.3), color: (x, y) => darker(madera(8101)(x, y), 0.16), tall: 1.6, bevel: 0.8, skin: 0.5, cast: 1 },
    { d: box(28.5, 2.6, 31, 2.2, 0.3), color: madera(8103), tall: 1, bevel: 0.7, skin: 0.5 },
  ], { seed: 8100 });
/** La punta de la tabla, al borde de un hueco: a rayas, para que se vea. */
const borde = () => model(7, 11, [{ d: box(3.5, 5, 2.8, 4.4, 0.8), color: (x, y) => (Math.sin((x + y) * 1.5) > 0 ? hex('#ffcf2e') : hex('#3a3044')), tall: 2, bevel: 1, shine: 0.3, cast: 1 }], { seed: 8110 });
const cano = () => model(6, CH, [{ d: box(3, 29, 1.7, 33, 0.2), color: hex('#ffb52e'), h: (x) => 2 * Math.sqrt(Math.max(0, 1 - ((x - 3) / 1.8) ** 2)), shine: 0.5, skin: 0.3 }], { seed: 8120 });
const escalera = () => {
  const [w, h] = [24, 62];
  return model(w, h, [
    ...[4, 20].map((x) => ({ d: box(x, 31, 1.9, 30, 0.9), color: hex('#ffe2a0'), tall: 2.4, bevel: 1.4, skin: 0.6, cast: 3 })),
    ...Array.from({ length: 7 }, (_, i) => ({ d: box(12, 6 + i * 8.4, 9, 1.6, 0.8), color: madera(8131 + i), tall: 2, bevel: 1.2, skin: 0.5, cast: 3 })),
  ], { seed: 8130 });
};

/** El borde del techo de chapa, que cruza todo el frente. */
const techo = () =>
  model(480, 22, [
    { d: box(240, 18, 232, 2.6, 0.8), color: hex('#ffd23f'), tall: 2.4, bevel: 1.4, cast: 3, skin: 0.6 },
    { d: box(240, 9.4, 236, 7.6, 1), color: (x, y) => mixColor(hex('#c65a3e'), hex('#8f3a2c'), clamp(0.3 + 0.5 * fbm(x, y * 0.4, 12, 2, 8141) + 0.3 * Math.sin(x * 1.12))), h: (x, y) => 1.4 + 0.9 * Math.cos((x / 5.6) * Math.PI * 2) + 0.14 * y, skin: 0.3, shine: 0.16, cast: 3 },
  ], { seed: 8140 });

/** El tacho de pintura, con su seña y chorreando. */
const tacho = (name, i) => () => {
  const c = COLOR[name];
  const metal = '#d9dde4';
  return model(28, 27, [
    { d: SENA[name](14, 17, 0.86), color: hex('#ffffff'), tall: 5, bevel: 1, shine: 0.3, cast: 0.8 },
    { d: join(1.4, ball(14, 6, 9.6, 3), stick(6.4, 6, 6.4, 11 + i, 1.7), stick(20.6, 6, 20.6, 13 - i, 1.5), stick(11, 6, 11, 9.4, 1.4)), color: hex(c), tall: 4.4, bevel: 2, shine: 0.7, skin: 0.3, cast: 1.2 },
    { d: box(14, 16.6, 8.6, 6.6, 1.6), color: hex(c), tall: 3.2, bevel: 1, shine: 0.3, cast: 0 },
    { d: poly([[4, 7], [24, 7], [22.6, 25], [5.4, 25]], 0.9), color: hex(metal), h: (x, y, d) => 3 * Math.sqrt(Math.max(0, 1 - ((x - 14) / 11.6) ** 2)) + 0.5 * smooth(0, 1, d), shine: 0.6, skin: 0.5, cast: 2 },
  ], { seed: 8150 + i });
};
/** La muestra pegada en la chapa que hay que pintar. */
const muestra = (name, i) => () =>
  model(26, 26, [
    { d: SENA[name](13, 13.2, 1.2), color: hex('#ffffff'), tall: 5, bevel: 1.2, shine: 0.3, cast: 1 },
    { d: join(2, ball(13, 13, 11, 10.4), ball(6, 8, 4), ball(20, 18.6, 4.2), ball(19, 6.6, 3.2)), color: hex(COLOR[name]), tall: 2.4, bevel: 2.4, shine: 0.5, cast: 2 },
  ], { seed: 8160 + i });

/** El rodillo, agarrado del mango (a 6 u del borde de abajo). */
const rodillo = (name, i) => () => {
  const c = name ? COLOR[name] : '#fff4de';
  return model(24, 32, [
    { d: box(11, 6, 9.4, 4.2, 2.4), color: (x, y) => mixColor(hex(c), lighter(c, 0.3), 0.6 * clamp(noise(x / 1.4, y / 1.4, 8171 + i))), tall: 3.6, bevel: 3.6, skin: 1.4, shine: name ? 0.6 : 0.1, cast: 1.6 },
    { d: join(0.3, stick(20, 6, 22, 6, 0.8), stick(22, 6, 22, 14, 0.8), stick(22, 14, 12, 16, 0.8), stick(12, 16, 12, 21, 0.8)), color: hex('#b9bfc9'), tall: 1.8, bevel: 0.8, shine: 0.7, skin: 0.2 },
    { d: box(12, 25, 1.9, 5.4, 1.6), color: hex('#e8553a'), tall: 2.6, bevel: 1.8, shine: 0.4 },
  ], { seed: 8170 + i });
};

// ================================================================== lo que cae, y lo demás

const BLANCO = (x, y) => mixColor(hex('#ffffff'), hex('#b9bd9a'), smooth(0.55, 0.2, Math.hypot(x - 14, y - 13) / 14));
const manchon = () => model(28, 34, [{ d: join(1.6, ball(14, 12, 8.4, 6.8), ball(6.6, 14, 4), ball(21.4, 10, 3.8), stick(9, 14, 9, 25, 1.9), stick(15, 14, 15, 30, 2.1), stick(20, 12, 20, 21, 1.5)), color: BLANCO, tall: 2.6, bevel: 2.4, shine: 0.5, cast: 1.4 }], { seed: 8200 });
const cae = () => model(12, 18, [{ d: join(1.2, ball(6, 12, 4.4, 4.6), stick(6, 10, 6, 3, 1.4)), color: (x, y) => mixColor(hex('#ffffff'), hex('#a9ad8a'), smooth(3, 0.6, Math.hypot(x - 6.4, y - 12.6))), tall: 3, bevel: 2.6, shine: 0.6 }], { seed: 8210 });
const cinco = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3);
const estrella = () => model(12, 12, [{ d: cinco(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 8220 });
const aviso = () => model(14, 22, [{ d: join(0.2, poly([[4.4, 3], [9.6, 3], [8.4, 13], [5.6, 13]], 0.8), ball(7, 17.4, 2.3)), color: hex('#ff4a3a'), tall: 3, bevel: 1.6, shine: 0.4, cast: 1 }], { seed: 8230 });

/** El micro de los turistas, inventado: celeste y crema, con las cámaras asomando. */
const micro = () => {
  const [w, h] = [150, 74];
  const rueda = (x) => [
    { d: ball(x, 61, 3.6), color: hex('#d9dde4'), tall: 5, bevel: 1.6, shine: 0.6 },
    { d: ball(x, 61, 9.4), color: hex('#38323f'), tall: 4, bevel: 3, skin: 0.6, cast: 1.4 },
  ];
  const cara = (x, piel, pelo, i) => [
    ...[-1.7, 1.7].map((dx) => ({ d: ball(x + dx, 27.4, 0.75, 1), color: hex('#2a2440'), tall: 4.4, bevel: 0.5, cast: 0 })),
    { d: both(ball(x, 29.6, 2.4, 2.4), box(x, 31.4, 3, 1.4, 0.2)), color: hex('#a8303a'), tall: 4.2, bevel: 0.4, cast: 0 },
    ...(i % 2 ? [{ d: box(x + 6.4, 31.6, 3, 2.2, 0.6), color: hex('#38323f'), tall: 5, bevel: 0.8 }] : []),
    { d: both(ball(x, 25, 6.4, 6), box(x, 21, 9, 3.6)), color: hex(pelo), tall: 4, bevel: 1.6 },
    { d: ball(x, 28, 5.4, 5.8), color: hex(piel), tall: 3, bevel: 3 },
  ];
  const vidrio = (x, hw) => ({ d: box(x, 27.4, hw, 9.4, 1.6), color: (px, py) => mixColor(hex('#bfe8f6'), hex('#7db9d8'), smooth(18, 36, py + 0.3 * (px - x))), h: () => -0.4, sunk: 1.6, shine: 0.6, skin: 0.2 });
  return model(w, h, [
    ...rueda(34), ...rueda(114),
    ...[[17, '#f2c79c', '#ffd23f'], [41, '#c98d62', '#3a241a'], [65, '#f2c79c', '#d9603a'], [89, '#8f5a3c', '#2a1c20'], [111, '#e2a57c', '#ffffff']].flatMap(([x, p, q], i) => cara(x, p, q, i)),
    ...[17, 41, 65, 89, 111].map((x) => vidrio(x, 10)),
    vidrio(135, 9.4),
    { d: ball(145, 50, 2.6, 3.2), color: hex('#fff3b8'), tall: 4, bevel: 1.4, shine: 0.8, glow: 0.4 },
    { d: box(75, 44, 72, 1.8, 0.8), color: hex('#ffd23f'), tall: 3.4, bevel: 1 },
    { d: box(75, 53, 72, 7.4, 3), color: hex('#2f9ed0'), tall: 3, bevel: 2, shine: 0.4, cast: 0 },
    { d: box(75, 34, 72, 28, 8), color: hex('#fff1d2'), tall: 3, bevel: 5, shine: 0.35, cast: 2 },
    { d: box(56, 6.4, 40, 3, 1.4), color: hex('#d9653a'), tall: 2, bevel: 1.6 },
  ], { seed: 8240 });
};

const por = (names, make) => Object.fromEntries(names.map((n, i) => [n, make(n, i)]));
const conNombre = (prefijo, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`${prefijo}-${k}`, v]));
await generar({
  script: import.meta.url,
  carpeta: 'caminito',
  recortar: true,
  pieces: { techo },
  atlases: {
    yo: Object.fromEntries(Object.entries(YO_CUADROS).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })])),
    chapas: { ...por(Object.keys(COLOR), pintada), pelada, ventana0: ventana(0), ventana1: ventana(1), ventana2: ventana(2), puerta, adentro },
    rodillo: { seco: rodillo(null, 9), ...por(PINTURAS, rodillo) },
    cosas: {
      ...conNombre('tacho', por(PINTURAS, tacho)),
      ...conNombre('muestra', por(PINTURAS, muestra)),
      tablon, borde, cano, escalera, manchon, cae, estrella, aviso, micro,
      pelota: () => sculpt(18, 18, [pelota(0)], { ground: 16, cx: 9 }),
    },
  },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h }, manos: MANOS } },
});
