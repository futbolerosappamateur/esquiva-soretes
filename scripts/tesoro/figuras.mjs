// La capitana, que mira desde el costado del baldío con su pala.
import { CAPITANA, pala, tricornio } from '../gente/ortuzar.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
const chica = { ...CAPITANA, k: 0.86 };
const gorro = (S) => tricornio(S, '#6a4aa0');
const mira = () => muneco(chica, con(PARADO, { arms: [mano(12, 7, 8), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.5 }, face: { mouth: 'sonrisa', browUp: 0.4 } }), (S) => [...gorro(S), ...pala(S, 0)]);
export const JEFA = {
  mira,
  bien: () => muneco(chica, con(PARADO, { arms: [mano(2, 25, 11), mano(2, 25, -11)], grips: [true, true], head: { yaw: 0.4, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.9 } }), gorro),
  uy: () => muneco(chica, con(PARADO, { arms: [mano(5, 17, 9), mano(5, 17, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } }), gorro),
  gana0: () => muneco(chica, win0, gorro), gana1: () => muneco(chica, win1, gorro),
  triste: () => muneco(chica, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }), gorro),
};
export const RETRATO = mira;
