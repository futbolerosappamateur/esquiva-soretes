// Los dibujos de la milonga a oscuras, de plastilina → public/assets/milonga (npm run milonga).
//
//   npm run milonga                 todo
//   npm run milonga -- cosas        sólo ese atlas (yo, pareja, cosas) o la pieza (fondo)
//   npm run milonga -- --rapido     una pasada de prueba, con menos detalle
//
// La pista es la de src/scenes/MilongaScene.ts: 6 × 4 baldosas de 52 × 36 desde (84, 92).
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, EL, ELLA, MUSICO, YO_BAILA } from './figuras.mjs';

const [W, H] = [480, 270];
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const [ORO, NEGRO] = ['#e8b84a', '#2f2838'];
const PISTA = { x: 84, y: 92, w: 52, h: 36, cols: 6, rows: 4 };

// ---------------------------------------------------------------- el salón

const mesa = (x, y, i) => [
  { d: ball(x, y - 13, 1.6, 2.4), color: hex('#ffe070'), tall: 16, bevel: 1, glow: 0.7, skin: 0 }, { d: box(x, y - 9, 1.6, 2.4, 0.6), color: hex('#fff6e4'), tall: 15, bevel: 0.8 },
  { d: ball(x, y - 5, 17.4, 5), color: tono('#fff4dc', '#f0dcb4', 19010 + i), tall: 13, bevel: 2, cast: 3 },
  { d: join(1.4, poly([[x - 16, y - 5], [x + 16, y - 5], [x + 18.4, y + 10], [x - 18.4, y + 10]], 1), ...[-14, -7, 0, 7, 14].map((k) => ball(x + k, y + 10.4, 3.6, 2.6))), color: tono('#c8344a', '#a8263c', 19014 + i), tall: 11, bevel: 2, cast: 4 },
];
const silla = (x, y, i) => [
  { d: join(0, box(x, y - 14, 6.4, 1.6, 0.8), box(x, y - 8.6, 6.4, 1.2, 0.6), box(x - 6, y - 7, 1.1, 9, 0.5), box(x + 6, y - 7, 1.1, 9, 0.5)), color: tono('#8a5230', '#6a3a20', 19018 + i), tall: 8, bevel: 1, cast: 2 },
  { d: join(0, box(x, y + 2, 7.4, 2, 1), box(x - 6, y + 8, 1.1, 6, 0.5), box(x + 6, y + 8, 1.1, 6, 0.5)), color: tono('#9a6038', '#7a4426', 19022 + i), tall: 9, bevel: 1, cast: 2 },
];
const fondo = () => {
  const ventana = (x) => [
    { d: join(0, box(x, 54, 0.9, 20, 0.1), box(x, 50, 17, 0.9, 0.1)), color: hex('#f4e2bc'), tall: 4.4, bevel: 0.6, skin: 0 },
    x === 348 ? { d: ball(x + 7, 42, 3.4), color: hex('#fff6d0'), tall: 3, bevel: 1, glow: 0.4, skin: 0 } : { d: join(0, ball(x - 8, 41, 0.7), ball(x + 6, 45, 0.8), ball(x + 11, 39, 0.6)), color: hex('#fff6d0'), tall: 3, bevel: 1, glow: 0.4, skin: 0 },
    { d: box(x, 54, 16.4, 20, 1), color: (px, y) => mixColor(hex('#2a3a78'), hex('#7a6ab8'), smooth(34, 74, y)), tall: 1.6, bevel: 0.6, skin: 0.1, shine: 0.2 },
    { d: box(x, 54, 19.6, 23, 1.6), color: tono('#f4e2bc', '#e0c898', 19030), tall: 5, bevel: 1.6, cast: 3 },
  ];
  const aplique = (x) => [{ d: ball(x, 46, 3.6, 4.6), color: hex('#fff0b0'), tall: 9, bevel: 1.8, glow: 0.6, skin: 0 }, { d: join(0, box(x, 53, 2.4, 1.6, 0.6), box(x, 56, 1, 3, 0.4)), color: hex(ORO), tall: 8, bevel: 0.8, shine: 0.7 }];
  const { x: px, y: py, w, h, cols, rows } = PISTA;
  const [fx, fy] = [px + (w * cols) / 2, py + (h * rows) / 2];
  return model(W, H, [
    ...mesa(38, 128, 0), ...mesa(38, 214, 1), ...mesa(442, 128, 2), ...mesa(442, 214, 3),
    ...silla(14, 116, 0), ...silla(14, 202, 1), ...silla(466, 116, 2), ...silla(466, 202, 3),
    // El cartel y la guirnalda.
    { d: letters('MILONGA', 11, 240, 41), color: hex('#fff0c0'), tall: 13, bevel: 0.9 }, { d: box(240, 46.6, 42, 10, 3), color: tono('#c8344a', '#a8263c', 19041), tall: 9, bevel: 1.8, shine: 0.3, cast: 3 }, { d: box(240, 46.6, 44.4, 12.4, 4), color: hex(ORO), tall: 8, bevel: 1.4, shine: 0.6, cast: 2 },
    // La tarima del músico.
    { d: box(306, 84, 19, 4, 1), color: tono('#b87840', '#9a6030', 19043), tall: 9, bevel: 1.4, cast: 4 },
    ...[66, 132, 348, 414].flatMap(ventana), ...[99, 175, 381].flatMap(aplique),
    // La pared: arriba lisa, abajo de madera.
    { d: box(W / 2, 87.6, W, 1.8, 0.4), color: hex('#5a2f22'), tall: 6, bevel: 1, cast: 3 }, { d: box(W / 2, 78, W, 1.4, 0.4), color: hex('#b87a44'), tall: 5.4, bevel: 0.8, cast: 1.4 },
    { d: box(W / 2, 83, W, 5, 0.2), color: (x, y) => (Math.abs((x % 20) - 10) > 9.3 ? hex('#5a3222') : tono('#8a5230', '#74422a', 19045)(x, y)), tall: 3, bevel: 0.6 },
    // La pista: el borde y las baldosas de madera, en dos tonos.
    ...Array.from({ length: cols * rows }, (_, i) => { const [c, r] = [i % cols, Math.floor(i / cols)]; const a = (c + r) % 2; return { d: box(px + (c + 0.5) * w, py + (r + 0.5) * h, w / 2 - 0.7, h / 2 - 0.7, 1.6), color: (x, y) => mixColor(tono(a ? '#e8b878' : '#c98a50', a ? '#d8a262' : '#b87842', 19050 + i, 10)(x, y), hex('#8a5a34'), 0.22 * smooth(0.55, 0.95, 0.5 + 0.5 * Math.sin((a ? x : y) * 1.1 + 3 * hash(i, 1, 19051)))), tall: 3.4, bevel: 1.1, skin: 0.4, shine: 0.45 }; }),
    { d: box(fx, fy, (w * cols) / 2 + 3, (h * rows) / 2 + 3, 2), color: tono('#6a3a24', '#58301e', 19081), tall: 2.4, bevel: 1.2 },
    { d: box(W / 2, 180, W, 92, 0.2), color: tono('#8a4a4a', '#743c40', 19083, 24), tall: 1, bevel: 0.6, skin: 0.7 },
    { d: box(W / 2, H / 2, W, H, 0), color: tono('#e8a07a', '#d88a68', 19085, 40), h: () => 0.3, skin: 0.9 },
  ], { seed: 19009 });
};

// ---------------------------------------------------------------- lo suelto

/** Las huellas de una baldosa, para la derecha: un zapato de él y uno de ella. */
const huella = () => model(34, 24, [
  { d: join(0, ball(20, 7.4, 6.4, 3.5), ball(9.6, 7.8, 3, 2.7)), color: hex('#ffffff'), tall: 4, bevel: 1.6, glow: 0.5, skin: 0.1 },
  { d: join(0, poly([[18, 13.6], [27, 17], [18, 20.4]], 1.6), ball(12, 17, 1.7)), color: hex('#ffffff'), tall: 4, bevel: 1.4, glow: 0.5, skin: 0.1 },
], { seed: 19101 });
const cara = (x, y, s = 1) => [{ d: join(0, ball(x - 2.2 * s, y, 0.75), ball(x + 2.2 * s, y, 0.75)), color: hex(NEGRO), tall: 12, bevel: 0.3, skin: 0 }, { d: join(0, ball(x - 2.2 * s, y, 1.7), ball(x + 2.2 * s, y, 1.7)), color: hex('#ffffff'), tall: 11, bevel: 0.7, skin: 0 }];
const sorete = () => model(24, 22, [
  ...cara(12, 11.4),
  { d: join(0.6, ball(12.6, 4.6, 2, 2.6), ball(12, 9.6, 5.4, 3.8), ball(12, 15.4, 8.8, 4.6)), color: tono('#8a5a30', '#6a4220', 19111, 5), tall: 7, bevel: 3, shine: 0.6, skin: 0.4, cast: 2 },
], { seed: 19110 });
const pisado = () => model(36, 24, [
  { d: join(0, ...[-1.7, 0, 1.7].map((k) => box(18 + k * 3, 12, 0.6, 3.6, 0.3))), color: hex('#4a2c14'), tall: 5, bevel: 0.4, skin: 0 },
  { d: join(1.4, ball(18, 12, 12, 6.6), ball(6.4, 9, 3, 2.2), ball(30, 14.6, 3.2, 2.4), ball(25, 5, 2.6, 1.8), ball(9.6, 18, 2.8, 1.8)), color: tono('#8a5a30', '#6a4220', 19121, 5), tall: 4, bevel: 2, shine: 0.7, skin: 0.4, cast: 1.2 },
], { seed: 19120 });
const foco = () => model(16, 20, [
  { d: ball(8, 7.4, 5.6), color: hex('#ffe66a'), tall: 6, bevel: 3, shine: 0.6, glow: 0.3, skin: 0 }, { d: box(8, 15, 2.8, 3, 0.8), color: hex('#b8c2d0'), tall: 5.4, bevel: 1, shine: 0.7, skin: 0 },
], { seed: 19130 });
const nota = () => model(14, 16, [{ d: join(0, ball(4.6, 12, 3, 2.3), stick(7, 12, 7, 2.4, 0.8), stick(7, 2.6, 11, 5.4, 1.1)), color: hex('#ffffff'), tall: 4, bevel: 1.2, skin: 0.1 }], { seed: 19140 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });
const figura = (make) => () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx });
const todas = (set, pre = '') => Object.fromEntries(Object.entries(set).map(([n, make]) => [pre + n, figura(make)]));
const origin = { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h };

await generar({
  script: import.meta.url,
  carpeta: 'milonga',
  recortar: true,
  pieces: { fondo },
  atlases: {
    yo: todas(YO_BAILA),
    pareja: { ...todas(EL, 'el-'), ...todas(ELLA, 'ella-'), ...todas(MUSICO) },
    cosas: { huella, sorete, pisado, foco, nota, corazon, estrella },
  },
  meta: { yo: { origin }, pareja: { origin } },
});
