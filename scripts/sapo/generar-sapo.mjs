// Los dibujos del juego del sapo, de plastilina → public/assets/sapo (npm run sapo).
//
//   npm run sapo                    todo
//   npm run sapo -- cosas           sólo ese atlas (yo, pancha, cosas) o esa pieza (fondo, mesa)
//   npm run sapo -- --rapido        una pasada de prueba, con menos detalle
import * as c from '../fachadas/cosas.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { FLOOR, joint } from '../gente/muneco.mjs';
import { onScreen, SAPO } from '../../src/sapo/sapoTuning.ts';
import { CUADRO, GENTE, sapo, tejo } from './figuras.mjs';

const madera = (base, seed, largo = 14) => (x, y) => mixColor(hex(base), hex('#3a2016'), 0.34 * clamp(0.5 + 0.8 * noise(x / largo, y / 1.6, seed)) + 0.1 * smooth(0.5, 0.9, fbm(x, y, 30, 2, seed + 1)));

// ================================================================== la pulpería

/** Los estantes se arman con lo de las vidrieras, que mide las alturas desde los 132 u. */
const U = (y) => 132 - y;
const estante = (x0, x1, y, que, seed) => [
  ...c.row(x0 + 3, x1 - 3, U(y), que, seed, 1.2),
  { d: box((x0 + x1) / 2, y + 2, (x1 - x0) / 2, 2.2, 0.6), color: madera('#a8683a', seed), tall: 4, bevel: 1.2, skin: 0.4, cast: 4 },
];
const fondo = () => {
  const botellas = [c.bottle('#3f7a4a'), c.bottle('#8a2f2a'), c.bottle('#d9a03a'), c.bottle('#5f8fb0')];
  const varios = [c.can('#c9402f'), c.packet('#5fa8d8'), c.jar(['#e8567a', '#ffd23f', '#5fb8e8']), c.packet('#3f8a4a'), c.can('#e0a53a')];
  const pan = [c.loaf(14, 8), c.cheese(), c.jar(['#6a3a26', '#f4dcb8']), c.loaf(11, 6)];
  const lado = (x0, x1, s) => [
    ...estante(x0, x1, 62, botellas, s), ...estante(x0, x1, 96, varios, s + 2), ...estante(x0, x1, 130, pan, s + 4),
    { d: join(0, box(x0, 88, 2.4, 52, 0.8), box(x1, 88, 2.4, 52, 0.8)), color: madera('#8a5230', s + 6, 3), tall: 5, bevel: 1.4, skin: 0.4, cast: 3 },
    { d: box((x0 + x1) / 2, 88, (x1 - x0) / 2, 52, 0.6), color: madera('#6a3f2c', s + 7, 20), tall: 0.8, bevel: 0.6, skin: 0.4 },
  ];
  return model(480, 270, [
    ...lado(12, 134, 9110), ...lado(346, 468, 9130),
    // El pizarrón, detrás del sapo: el nombre lo escribe el juego.
    ...[176, 304].flatMap((x) => [{ d: join(0, stick(x, 0, x, 40, 0.7)), color: hex('#3a2a26'), tall: 2, bevel: 0.5 }]),
    { d: cut(box(240, 76, 84, 40, 2), box(240, 76, 79, 35, 1)), color: madera('#c98d4e', 9150), tall: 4, bevel: 1.6, skin: 0.4, cast: 4 },
    { d: box(240, 76, 81, 37, 1), color: (x, y) => mixColor(hex('#2f5a4c'), hex('#4a7a68'), 0.5 * clamp(0.5 + fbm(x, y, 24, 3, 9152))), tall: 1, bevel: 0.6, skin: 0.3 },
    // El mostrador.
    { d: box(240, 142, 250, 3.4, 1), color: madera('#c07a44', 9160, 30), tall: 6, bevel: 1.8, skin: 0.4, shine: 0.35, cast: 7 },
    { d: join(0, ...Array.from({ length: 10 }, (_, i) => box(24 + i * 48, 168, 18, 17, 1.4))), color: madera('#9a5a34', 9162), tall: 3, bevel: 2, skin: 0.4, cast: 2 },
    { d: box(240, 168, 250, 26, 0.4), color: madera('#7a452a', 9164, 24), tall: 1.4, bevel: 0.6, skin: 0.4 },
    // El piso de ladrillos.
    { d: box(240, 236, 250, 44, 0.2), color: (x, y) => { const f = Math.floor((y - 192) / 13); const px = x + (f % 2) * 17; const j = Math.min(px % 34, 34 - (px % 34), (((y - 192) % 13) + 13) % 13, 13 - ((((y - 192) % 13) + 13) % 13)); return mixColor(mixColor(hex('#c9785a'), hex('#a85a42'), hash(Math.floor(px / 34), f, 9170)), hex('#6a3a30'), 0.8 * smooth(1.2, 0.2, j)); }, h: (x, y) => { const f = Math.floor((y - 192) / 13); const px = x + (f % 2) * 17; const j = Math.min(px % 34, 34 - (px % 34), (((y - 192) % 13) + 13) % 13, 13 - ((((y - 192) % 13) + 13) % 13)); return 1.2 * smooth(0.2, 1.6, j); }, skin: 0.7, shine: 0.12 },
    { d: box(240, 100, 250, 110, 0.2), color: (x, y) => mixColor(hex('#e8b872'), hex('#c98a4e'), clamp(0.45 + fbm(x, y, 50, 3, 9180) + 0.3 * smooth(60, 0, y))), tall: 0.2, skin: 0.7, h: (x, y) => 0.7 * noise(x / 9, y / 5, 9182) },
  ], { seed: 9100 });
};

// ================================================================== la mesa

/** El rincón de la pantalla donde va la mesa. */
export const MESA = { x: 108, y: 110, w: 264, h: 150 };
const mesa = () => {
  const { front, back, half, x: cx } = SAPO.table;
  const S = (x, d) => { const p = onScreen(x, d); return [p.x - MESA.x, p.y - MESA.y]; };
  const c0 = cx - MESA.x;
  const [yf, yb] = [front - MESA.y, back - MESA.y];
  const tapa = (g) => poly([[c0 - half.front - g, yf + g * 0.7], [c0 + half.front + g, yf + g * 0.7], [c0 + half.back + g, yb - g * 0.7], [c0 - half.back - g, yb - g * 0.7]], 1);
  const hoyos = SAPO.holes.filter((h) => h.kind !== 'sapo');
  const oval = (h, g) => { const [x, y] = S(h.x, h.d); return ball(x, y, h.r * lerp(half.front, half.back, h.d) + g, h.rd * (front - back) + g * 0.8); };
  const bronce = { color: hex('#e0a848'), shine: 0.85, skin: 0.2 };
  const [mx, my] = S(0, SAPO.holes.find((h) => h.kind === 'molinete').d);
  return model(MESA.w, MESA.h, [
    // Los parantes del molinete.
    ...[-1, 1].flatMap((s) => [{ ...bronce, d: join(0, stick(mx + 17 * s, my + 1, mx + 15 * s, my - 13, 1.3), ball(mx + 17.4 * s, my + 1.6, 3, 1.8)), tall: 6, bevel: 1.2, cast: 2.4 }]),
    ...hoyos.map((h) => ({ d: oval(h, 0), color: (x, y) => mixColor(hex('#1c1014'), hex('#4a2a22'), smooth(-3, 6, y - S(h.x, h.d)[1])), tall: 5, h: () => -2, skin: 0, flat: true })),
    ...hoyos.map((h) => ({ ...bronce, d: cut(oval(h, 2.4), oval(h, 0)), tall: 3.6, bevel: 1.2, cast: 1.6 })),
    // La tapa, verde de paño gastado, con su marco de madera.
    { d: tapa(0), color: (x, y) => mixColor(hex('#4fa07a'), hex('#357a5c'), clamp(0.5 + fbm(x, y * 1.8, 30, 3, 9201))), tall: 2, bevel: 0.6, skin: 0.8, shine: 0.05 },
    { d: tapa(6), color: madera('#b06a38', 9203, 26), tall: 4, bevel: 2.4, skin: 0.4, shine: 0.4, cast: 5 },
    // El frente: los cajoncitos donde caen los tejos.
    ...[-2, -1, 0, 1, 2].flatMap((i) => [
      { ...bronce, d: ball(c0 + i * 44, yf + 17, 2.4), tall: 7, bevel: 1.6, cast: 1.4 },
      { d: box(c0 + i * 44, yf + 17, 19, 8.6, 1.4), color: madera('#c98046', 9210 + i), tall: 5, bevel: 1.8, skin: 0.4, shine: 0.3, cast: 2 },
    ]),
    { d: poly([[c0 - half.front - 2, yf + 4], [c0 + half.front + 2, yf + 4], [c0 + half.front - 2, yf + 29], [c0 - half.front + 2, yf + 29]], 1), color: madera('#8a4e2c', 9220, 26), tall: 3, bevel: 1.6, skin: 0.4, shine: 0.25, cast: 5 },
    ...[-1, 1].map((s) => ({ d: join(0.6, stick(c0 + s * (half.front - 9), yf + 26, c0 + s * (half.front - 5), MESA.h - 5, 3.4), ball(c0 + s * (half.front - 5), MESA.h - 5, 4.6, 3.4)), color: madera('#8a4e2c', 9230 + s, 3), tall: 4, bevel: 2.4, skin: 0.4, shine: 0.3, cast: 4 })),
  ], { seed: 9200 });
};

/** Las aspas del molinete: la escena las gira. */
const aspas = () => model(34, 34, [
  { d: ball(17, 17, 3.2), color: hex('#fbdc8a'), tall: 6, bevel: 2, shine: 0.9 },
  ...[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2; const p = (r, w) => [17 + Math.cos(a) * r - Math.sin(a) * w, 17 + Math.sin(a) * r + Math.cos(a) * w]; return { d: poly([p(2, -1.4), p(14, -4), p(14, 4), p(2, 1.4)], 0.8), color: hex(i % 2 ? '#e8503a' : '#ffd23f'), tall: 4, bevel: 1.4, shine: 0.5, cast: 1.6 }; }),
], { seed: 9240 });

const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9250 });

const bronces = (opts) => () => sculpt(62, 50, sapo(opts), { ground: 42, cx: 31, tilt: 0.16 });
const disco = (roll, lean, barro) => () => sculpt(18, 18, tejo(joint(FLOOR, [0, 6, 0], { roll, lean }), 6.4, barro), { ground: 15, cx: 9 });
await generar({
  script: import.meta.url,
  carpeta: 'sapo',
  recortar: true,
  pieces: { fondo, mesa },
  atlases: {
    ...Object.fromEntries(Object.entries(GENTE).map(([n, frames]) => [n, Object.fromEntries(Object.entries(frames).map(([f, make]) => [f, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })]))])),
    cosas: {
      sapo: bronces({}), avisa: bronces({ avisa: true }), cerrada: bronces({ boca: 'cerrada', avisa: true }), traga: bronces({ boca: 'traga' }),
      // En la mesa queda acostado; en el aire da vueltas.
      tejo: disco(0.7, 0), barro: disco(0.7, 0, true), gira0: disco(1.4, 0.2), gira1: disco(0.9, 0.6), gira2: disco(0.3, 0.3), gira3: disco(-0.6, 0.2),
      aspas, estrella,
    },
  },
  meta: Object.fromEntries(Object.keys(GENTE).map((n) => [n, { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } }])),
});
