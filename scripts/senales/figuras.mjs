// Quien atiende la cabina de señales, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs):
// el pibe del barrio con gorra de ferroviario, chaleco y pañuelo.
import { YO } from '../bochas/figuras.mjs';
import { ball, block, drum, FLOOR, joint, muneco, PARADO, rgb, ring, roll, ROPA } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const LOOK = {
  ...YO,
  hair: { style: 'corto', color: '#b8502a' },
  hat: { style: 'plato', color: '#2c4a72', band: '#1c3354', badge: '#e8b84a' },
  top: { kind: 'camisa', color: '#3f6fa8', sleeve: 'larga', long: 1.6, trim: '#e8b84a', cuff: '#ffffff', paint: (x, y, z) => (Math.abs(z) > 1.6 || x < 0 ? rgb('#3f6fa8') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#2c4a72' },
  shoes: { kind: 'zapato', color: '#4a3020', sole: '#2a1a14' },
  details: (S) => [ring(joint(S.chest, [0.4, 13.6, 0], { lean: 0.2 }), [0, 0, 0], [2.8, 3], 1, { color: '#d8432f', skin: 0.7 }), ROPA.botones(S, '#e8b84a', 3, 2, 8, 1.6)],
};
/** La palanca: `lean`, para dónde está volcada. */
const palanca = (lean) => {
  const F = joint(FLOOR, [15, 0, 5], { lean });
  return [
    ball(F, [0, 23, 0], 2.4, { color: '#d8432f', shine: 0.7, skin: 0.2 }),
    roll(F, [0, 2, 0], [0, 21, 0], 1, 0.9, { color: '#dfe5ee', shine: 0.8, skin: 0 }),
    drum(FLOOR, [15, 1.6, 5], [4.4, 4.4], 1.6, 0.6, { color: '#3a4152', skin: 0.3 }),
    block(FLOOR, [15, 3, 5], [2.4, 1.4, 2], 0.6, { color: '#f2b62e', skin: 0.3 }),
  ];
};
const pose = (lean, more = {}) => {
  // La mano sigue a la punta de la palanca.
  const x = 15 - Math.sin(lean) * 21;
  const y = Math.cos(lean) * 21 - 16;
  return con(PARADO, { arms: [{ hand: [x, y, 5], pole: [-0.6, -1, 0.6] }, { hand: [3, 1.4, -6], pole: [-0.7, -1, -0.6] }], grips: [true, false], head: { yaw: 0.4, lean: -0.04 }, face: { mouth: 'recta', brows: 0.3 }, ...more });
};
const base = [pose(0.05), 0.05];
const tira0 = [pose(0.42, { chest: { lean: -0.1 }, face: { mouth: 'mueca', brows: 0.5 } }), 0.42];
const tira1 = [pose(-0.32, { chest: { lean: 0.18 }, face: { mouth: 'mueca', brows: 0.5 } }), -0.32];
const uy = [pose(0.05, { arms: [{ hand: [3, 15, 8], pole: [0, -0.4, 1] }, { hand: [3, 15, -8], pole: [0, -0.4, -1] }], grips: [false, false], face: { mouth: 'grito', browUp: 0.8 } }), 0.05];
const { win0, win1 } = cuadros();
const triste = [con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }), 0.05];

export const CUADRO = { w: 66, h: 66, cx: 24, suelo: 61 };
export const POSES = Object.fromEntries(Object.entries({ base, tira0, tira1, uy, triste, gana0: [win0, 0.05], gana1: [win1, 0.05] }).map(([n, [p, l]]) => [n, () => [muneco(LOOK, p), palanca(l)].flat(9)]));
export const RETRATO = POSES.tira0;
