// Quien remonta el barrilete, y el barrilete, de plastilina (ver scripts/gente/muneco.mjs y scripts/plastilina/formas.mjs).
import { muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { con, correr, cuadros } from '../gente/poses.mjs';
import { PIBE } from '../moto/repartidor.mjs';
import { ball, box, cut, join, model, place, poly, stick } from '../plastilina/formas.mjs';
import { hex, mixColor } from '../plastilina/plastilina.mjs';

const YO = {
  ...PIBE,
  wears: null,
  gloves: null,
  details: null,
  skin: '#f0bd96',
  hat: null,
  hair: { style: 'corto', color: '#e0833a' },
  top: { kind: 'remera', color: '#2fb5a8', sleeve: 'corta', long: 1, paint: (x, y) => (Math.floor((y + 40) / 2.6) % 2 ? rgb('#fff6e0') : rgb('#2fb5a8')), sleevePaint: () => rgb('#2fb5a8') },
  bottom: { kind: 'corto', color: '#5a4fb0', long: 0.8 },
  socks: { color: '#ffffff', tall: 4.4 },
  shoes: { kind: 'zapatilla', color: '#ffc928', sole: '#ffffff', accent: '#ffffff' },
};
const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.3, -1, 0.5 * s] });
const mira = { yaw: 0.74, lean: -0.3 };
/** Corre con el piolín en la mano. Tirante: lo recoge contra el pecho; flojo: lo suelta para adelante. */
const corre = (i, tira) => con(correr(i, { distance: 62, lean: tira ? 0.12 : 0.22 }), {
  head: mira,
  arms: tira ? [brazo(8, 18, 8, 1), brazo(-8, 16, -8, -1)] : [brazo(13, 21, 6.4, 1), brazo(11, 17, -6, -1)],
  face: tira ? { brows: 0.8, mouth: 'grito' } : { brows: 0.3, mouth: 'abierta' },
});
const { win0, win1 } = cuadros();
const POSES = {
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`corre${i}`, corre(i, false)])),
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`tira${i}`, corre(i, true)])),
  quieto: con(PARADO, { head: mira, arms: [brazo(12.6, 21, 6, 1), brazo(8, 15, -6, -1)], face: { mouth: 'sonrisa', brows: 0.4 } }),
  triste: con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }),
  gana0: win0,
  gana1: win1,
};
export const YO_CUADROS = Object.fromEntries(Object.entries(POSES).map(([n, pose]) => [n, () => muneco(YO, pose)]));

export const MIO = ['#ff5a7a', '#ffd23f', '#3fb6f0', '#ffa23c'];
/** Un barrilete en rombo, con cara. Se dibuja derecho: el juego lo inclina. */
const partes = ([a, b, c, d], { susto = false, cara = true } = {}) => {
  const [cx, cy] = [20, 19];
  const [N, E, S, O] = [[cx, 2], [37, cy], [cx, 45], [3, cy]];
  const M = [cx, cy];
  const paño = { tall: 3, bevel: 1.3, shine: 0.3, skin: 0.8, cast: 1 };
  return [
    ...(cara ? [
      ...[-1, 1].flatMap((s) => [
        { d: ball(cx + s * 5.4 + 0.6, cy + (susto ? 0 : -0.4), susto ? 1.1 : 1.6, susto ? 1.2 : 2), color: hex('#2a2440'), tall: 7, bevel: 0.8, shine: 0.8, cast: 0 },
        { d: ball(cx + s * 5.4, cy, susto ? 3.7 : 3.1, susto ? 4.2 : 3.6), color: hex('#ffffff'), tall: 5.4, bevel: 1.4, shine: 0.4, cast: 0.8 },
      ]),
      susto ? { d: ball(cx, cy + 9.4, 2.4, 3), color: hex('#7a2040'), tall: 5, bevel: 0.8, cast: 0 } : { d: cut(ball(cx, cy + 7, 5, 4.4), box(cx, cy + 3.4, 8, 4)), color: hex('#7a2040'), tall: 5, bevel: 0.8, cast: 0 },
    ] : []),
    { d: join(0, stick(...N, ...S, 0.9), stick(...O, ...E, 0.9)), color: hex('#fff1d2'), tall: 4, bevel: 0.8, cast: 0.6 },
    { d: poly([N, E, M], 0.8), color: hex(a), ...paño },
    { d: poly([E, S, M], 0.8), color: hex(b), ...paño },
    { d: poly([S, O, M], 0.8), color: hex(c), ...paño },
    { d: poly([O, N, M], 0.8), color: hex(d), ...paño },
  ];
};
export const rombo = (colores, como, seed = 7300) => () => model(40, 48, partes(colores, como), { seed });
export const mono = (c, seed) => () =>
  model(18, 13, [
    { d: ball(9, 6.5, 2.2, 2.4), color: mixColor(hex(c), hex('#ffffff'), 0.3), tall: 4, bevel: 1.6, shine: 0.5, cast: 1 },
    { d: join(0.4, poly([[9, 6.5], [1.8, 1.8], [2.4, 11]], 1), poly([[9, 6.5], [16.2, 1.8], [15.6, 11]], 1)), color: hex(c), tall: 2.6, bevel: 1.8, shine: 0.4, cast: 1 },
  ], { seed });


/** Para el mapa, el barrio y la llamada: el barrilete con su cola. */
export const RETRATO = () =>
  model(66, 70, [
    ...place({ w: 40, h: 48, parts: partes(MIO) }, 20, 1, 1.12),
    ...[[33, 58, '#ff5a7a'], [21, 62, '#ffd23f'], [8, 58, '#3fb6f0']].flatMap(([x, y, c]) => [
      { d: ball(x, y, 1.8, 2), color: mixColor(hex(c), hex('#ffffff'), 0.3), tall: 6, bevel: 1.4, shine: 0.5, cast: 1 },
      { d: join(0.4, poly([[x, y], [x - 3.4, y - 6.4], [x + 3.4, y - 6]], 1), poly([[x, y], [x - 3.4, y + 6], [x + 3.4, y + 6.4]], 1)), color: hex(c), tall: 4, bevel: 1.8, shine: 0.4, cast: 1 },
    ]),
    { d: join(0, stick(42, 51, 33, 58, 0.9), stick(33, 58, 21, 62, 0.9), stick(21, 62, 8, 58, 0.9), stick(8, 58, 3, 53, 0.9)), color: hex('#fff1d2'), tall: 2, bevel: 0.8 },
  ], { seed: 7304 });
