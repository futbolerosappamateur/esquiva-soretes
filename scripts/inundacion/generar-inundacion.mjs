// Los dibujos de «Se viene el agua», de plastilina → public/assets/inundacion (npm run inundacion).
//
//   npm run inundacion                 todo
//   npm run inundacion -- cosas        sólo ese atlas (yo, jefa, canos, cosas) o la pieza (fondo)
//   npm run inundacion -- --rapido     una pasada de prueba, con menos detalle
//
// La grilla es la de src/scenes/InundacionScene.ts: 7 × 4 lugares de 40 × 40 desde (100, 84).
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, JEFA, YO_LLUVIA } from './figuras.mjs';

const [W, H] = [480, 270];
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const G = { x: 100, y: 84, s: 40, cols: 7, rows: 4 };

// ---------------------------------------------------------------- el corte de la calle

const casa = (x, w, h, color, techo, i) => {
  const top = 72 - h;
  const n = Math.max(1, Math.floor(w / 17));
  const ventanas = Array.from({ length: n }, (_, k) => x + ((k + 0.5) * w) / n);
  return [
    ...ventanas.flatMap((vx, k) => (k === 0 ? [
      { d: ball(vx + 2.4, 62, 0.7), color: hex('#ffd84f'), tall: 6, bevel: 0.5 }, { d: box(vx, 62.6, 4.4, 9, 0.8), color: tono('#7a4a2c', '#643a20', 19410 + i), tall: 4.6, bevel: 1, cast: 1.4 },
    ] : [
      { d: join(0, box(vx, 57, 0.5, 5.4, 0.1), box(vx, 56, 4.4, 0.5, 0.1)), color: hex('#fff4dc'), tall: 5, bevel: 0.4, skin: 0 },
      { d: box(vx, 57, 4.4, 5.6, 0.6), color: hex(hash(i, k, 7) > 0.4 ? '#ffdf80' : '#5a7a9a'), tall: 3.4, bevel: 0.6, glow: hash(i, k, 7) > 0.4 ? 0.5 : 0, skin: 0 },
      { d: box(vx, 57, 5.6, 6.8, 0.8), color: hex('#fff4dc'), tall: 4, bevel: 0.8, cast: 1.4 },
    ])),
    { d: box(x + w / 2, top + 1.6, w / 2 + 1, 2.2, 0.8), color: hex(techo), tall: 6, bevel: 1.2, cast: 2 },
    { d: box(x + w / 2, 72 - h / 2, w / 2 - 0.4, h / 2, 1), color: tono(color, color, 19420 + i), tall: 3, bevel: 1.2, cast: 2, skin: 0.7 },
  ];
};
const fondo = () => {
  const casas = [[2, 38, 34, '#e88a6a', '#a8483a'], [42, 30, 40, '#8ac0a0', '#3a7a62'], [180, 34, 36, '#f0c060', '#b8782a'], [216, 44, 42, '#a890d0', '#5a4a8a'], [262, 32, 33, '#e8a0b0', '#a84a68'], [296, 44, 39, '#80b8d8', '#2f6a92'], [342, 34, 35, '#f0d890', '#a88a3a']];
  const piedra = (i) => { const [x, y] = [6 + 402 * hash(i, 1, 19440), 90 + 176 * hash(i, 2, 19440)]; const r = 1.8 + 2.6 * hash(i, 3, 19440); return { d: ball(x, y, r * 1.3, r), color: tono('#a08a78', '#867062', 19441 + i, 5), tall: 2.4, bevel: 1.4, cast: 1 }; };
  const hoyo = (i) => { const [c, r] = [i % G.cols, Math.floor(i / G.cols)]; return { d: box(G.x + (c + 0.5) * G.s, G.y + (r + 0.5) * G.s, 18.8, 18.8, 3), color: tono('#5a4038', '#4c352f', 19480 + i, 9), tall: 1.6, bevel: 1, skin: 0.6 }; };
  // La orilla: del borde de la calle al fondo del río.
  const orilla = poly([[412, 74], [W + 6, 74], [W + 6, H + 6], [424, H + 6], [416, 200], [420, 140]], 3);
  return model(W, H, [
    // El puente de hierro, con sus dos torres, del otro lado.
    ...[430, 468].flatMap((x) => [{ d: poly([[x - 6, 36], [x, 28], [x + 6, 36]], 0.6), color: hex('#3a7a62'), tall: 5, bevel: 1 }, { d: box(x, 55, 4.6, 20, 0.8), color: tono('#e8c890', '#d4b078', 19400), tall: 4, bevel: 1.2, cast: 2 }, { d: box(x, 48, 2, 4, 1.8), color: hex('#6a4a3a'), tall: 5, bevel: 0.6 }]),
    { d: join(0, box(449, 62, 32, 1.6, 0.4), box(449, 47, 16, 1, 0.3), ...[-12, -4, 4, 12].map((k) => stick(449 + k, 47, 449 + k + 4, 62, 0.7))), color: hex('#5a6a7a'), tall: 3.4, bevel: 0.8, cast: 1.6 },
    ...casas.flatMap(([x, w, h, c, t], i) => casa(x, w, h, c, t, i)),
    // La vereda, el cordón y la rejilla por donde baja el agua.
    ...[-6, -2, 2, 6].map((k) => ({ d: box(80 + k, 78.6, 0.9, 3, 0.3), color: hex('#24202c'), tall: 7, bevel: 0.3, skin: 0 })), { d: box(80, 78.6, 11, 4.4, 1), color: hex('#8a94a4'), tall: 6, bevel: 1, shine: 0.6, cast: 2 },
    { d: box(206, 73.6, 210, 2.2, 0.5), color: (x, y) => (((x % 16) + 16) % 16 < 0.8 ? hex('#8a8078') : tono('#d8ccc0', '#c4b6a8', 19430)(x, y)), tall: 5, bevel: 0.8 },
    { d: box(206, 78.8, 211, 4.2, 0.8), color: tono('#6a6672', '#5a5662', 19431), tall: 4, bevel: 1.2, cast: 3 },
    { d: orilla, color: (x, y) => mixColor(tono('#4a9ac0', '#3a86b0', 19433, 18)(x, y), hex('#1f4a78'), smooth(90, 270, y)), h: (x, y, d) => 0.6 * smooth(0, 3, -d) + 0.25 * Math.sin(x * 0.35 + 2 * Math.sin(y * 0.12)), shine: 0.5, skin: 0.3, sunk: 1.4 },
    ...Array.from({ length: G.cols * G.rows }, (_, i) => hoyo(i)),
    { d: box(240, 164, 143, 83, 5), color: tono('#8a6450', '#785542', 19435), tall: 2.6, bevel: 1.8, cast: 3 },
    ...Array.from({ length: 46 }, (_, i) => piedra(i)),
    { d: box(W / 2, 180, W, 102, 0.2), color: (x, y) => mixColor(tono('#a8745a', '#94624a', 19437, 20)(x, y), hex('#5a3a3a'), smooth(90, 270, y) * 0.7), tall: 1.4, bevel: 0.6, skin: 1 },
    // El cielo de tormenta.
    ...[[60, 14, 40], [150, 8, 46], [260, 14, 50], [370, 8, 44], [450, 16, 34]].map(([x, y, r], i) => ({ d: join(4, ball(x, y, r, 9), ball(x - r * 0.4, y - 4, r * 0.5, 10), ball(x + r * 0.35, y - 3, r * 0.5, 9)), color: tono('#7a84a0', '#66708c', 19450 + i), tall: 2.4, bevel: 5, cast: 3 })),
    { d: box(W / 2, 40, W, 60, 0), color: (x, y) => mixColor(hex('#8a96b4'), hex('#b8c4d4'), smooth(10, 74, y)), h: () => 0.3, skin: 0.8 },
  ], { seed: 19400 });
};

// ---------------------------------------------------------------- los caños

const R = 8;
/** Las bocas (0 derecha, 1 abajo, 2 izquierda, 3 arriba) → la forma del caño de ese ancho. */
const tubo = (bocas, r) => join(0, ball(20, 20, r), ...bocas.map((b) => [box(31, 20, 11, r, 0), box(20, 31, r, 11, 0), box(9, 20, 11, r, 0), box(20, 9, r, 11, 0)][b]));
const brida = (b) => [box(37.4, 20, 2.2, R + 2, 1), box(20, 37.4, R + 2, 2.2, 1), box(2.6, 20, 2.2, R + 2, 1), box(20, 2.6, R + 2, 2.2, 1)][b];
const cano = (bocas, agua) => () => {
  const [a, b] = agua ? ['#4ab8f0', '#2f94dc'] : ['#c8d4dc', '#a8b8c4'];
  const s = 19500 + bocas[0] * 8 + bocas[1];
  return model(40, 40, [
    { d: join(0, ...bocas.map(brida)), color: hex(agua ? '#ffd84f' : '#e8a83a'), tall: 11, bevel: 1.4, shine: 0.7, skin: 0.3 },
    // La ranura del medio: por ahí se ve si está seco o corre el agua.
    { d: tubo(bocas, 3.6), color: agua ? (x, y) => mixColor(hex('#7ad8ff'), hex('#c8f4ff'), smooth(0.2, 0.9, 0.5 + 0.5 * Math.sin((x + y) * 0.7))) : hex('#4a4a5c'), tall: agua ? 9.4 : 7.4, bevel: 1.4, shine: agua ? 0.9 : 0.2, glow: agua ? 0.35 : 0, skin: 0 },
    { d: tubo(bocas, R), color: tono(a, b, s, 8), tall: 9, bevel: 4.4, shine: 0.7, skin: 0.35, cast: 2 },
  ], { seed: s });
};
const canos = {};
for (const [pre, agua] of [['', false], ['agua-', true]]) {
  for (let t = 0; t < 4; t++) canos[`${pre}codo${t}`] = cano([t, (t + 1) % 4], agua);
  for (let t = 0; t < 2; t++) canos[`${pre}recto${t}`] = cano([t, t + 2], agua);
}

// ---------------------------------------------------------------- lo suelto

const cursor = () => model(48, 48, [
  { d: cut(cut(box(24, 24, 22, 22, 6), box(24, 24, 18.6, 18.6, 4)), join(0, box(24, 24, 8, 30, 0), box(24, 24, 30, 8, 0))), color: hex('#ffe14d'), tall: 6, bevel: 1.6, shine: 0.6, glow: 0.35, skin: 0.1 },
], { seed: 19600 });
const sorete = () => model(26, 24, [
  { d: join(0, ball(10.6, 13, 0.8), ball(15.4, 13, 0.8)), color: hex('#24202c'), tall: 12, bevel: 0.3, skin: 0 }, { d: join(0, ball(10.6, 13, 1.9), ball(15.4, 13, 1.9)), color: hex('#ffffff'), tall: 11, bevel: 0.7, skin: 0 },
  { d: join(0.6, ball(13.6, 5, 2.2, 2.8), ball(13, 10.4, 6, 4.2), ball(13, 17, 9.8, 5)), color: tono('#9a6636', '#7a4c26', 19611, 5), tall: 7, bevel: 3, shine: 0.6, skin: 0.4, cast: 2 },
], { seed: 19610 });
const gota = () => model(10, 13, [{ d: join(1, ball(5, 8.4, 3.4), stick(5, 7, 5, 2, 0.7)), color: hex('#6ac8f8'), tall: 5, bevel: 2, shine: 0.9, glow: 0.2, skin: 0 }], { seed: 19620 });
const charco = () => model(44, 20, [{ d: join(3, ball(22, 11, 14, 6), ball(9, 9, 6, 3.6), ball(35, 13, 6.4, 4)), color: tono('#6ac8f8', '#4aa8e4', 19631, 7), tall: 3, bevel: 2, shine: 0.9, skin: 0.1 }], { seed: 19630 });
const flecha = () => model(22, 20, [{ d: join(0, box(7, 10, 6, 2.8, 0.6), poly([[11, 3], [20.4, 10], [11, 17]], 0.8)), color: hex('#7af08a'), tall: 5, bevel: 1.6, shine: 0.5, glow: 0.3, skin: 0.1 }], { seed: 19640 });
const ola = () => model(W, 34, [
  { d: (x, y) => y - 4 - 2 * Math.sin((x / W) * TAU * 12), color: (x, y) => mixColor(hex('#7ad0f6'), hex('#2a7cc4'), smooth(3, 11, y)), h: (x, y, d) => 2 * smooth(0, 3, d), shine: 0.8, skin: 0.2, a: 0.9 },
], { seed: 19650 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });
const todas = (set) => Object.fromEntries(Object.entries(set).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })]));
const origin = { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h };

await generar({
  script: import.meta.url,
  carpeta: 'inundacion',
  recortar: true,
  pieces: { fondo, ola },
  atlases: { yo: todas(YO_LLUVIA), jefa: todas(JEFA), canos, cosas: { cursor, sorete, gota, charco, flecha, corazon, estrella } },
  meta: { yo: { origin }, jefa: { origin } },
});
