// La del flipper: la que llama por teléfono y la que mira la partida al lado de la mesa.
import { bolita, FLIPPERA } from '../gente/coghlan.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
export const RETRATO = () => muneco({ ...FLIPPERA, k: 0.94 }, con(PARADO, { arms: [mano(11, 8, 7), mano(11, 7, -4)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => bolita(S));
export const YO = {
  mira: () => muneco(FLIPPERA, con(PARADO, { arms: [mano(9, 5, 7), mano(9, 5, -7)], grips: [true, true], head: { yaw: 0.2, lean: 0.1 }, face: { mouth: 'sonrisa', browUp: 0.3 } })),
  bien: () => muneco(FLIPPERA, con(PARADO, { arms: [mano(6, 24, 8), mano(3, 4, -9)], grips: [true, true], head: { yaw: 0.4, lean: -0.1 }, face: { mouth: 'abierta', browUp: 0.7 } })),
  uy: () => muneco(FLIPPERA, con(PARADO, { arms: [mano(5, 17, 9), mano(5, 17, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } })),
  gana0: () => muneco(FLIPPERA, win0),
  gana1: () => muneco(FLIPPERA, win1),
  triste: () => muneco(FLIPPERA, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } })),
};
