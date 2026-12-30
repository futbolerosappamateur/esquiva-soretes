// La de los cucuruchos (la que llama y la que atiende) y los tres que esperan su helado.
import { GALLINERA, BAILARIN, CUCURUCHERA, cucurucho, PANTUFLERO } from '../gente/urquiza.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
export const RETRATO = () => muneco({ ...CUCURUCHERA, k: 0.9 }, con(PARADO, { arms: [mano(12, 9, 7), mano(3, 3, -8)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => cucurucho(S, 0));
export const YO = {
  mira: () => muneco(CUCURUCHERA, con(PARADO, { arms: [mano(9, 8, 7), mano(9, 6, -7)], grips: [true, true], head: { yaw: 0.2, lean: -0.16 }, face: { mouth: 'sonrisa', browUp: 0.4 } })),
  bien: () => muneco(CUCURUCHERA, con(PARADO, { arms: [mano(6, 24, 8), mano(3, 4, -9)], grips: [true, true], head: { yaw: 0.4, lean: -0.1 }, face: { mouth: 'abierta', browUp: 0.7 } })),
  uy: () => muneco(CUCURUCHERA, con(PARADO, { arms: [mano(5, 17, 9), mano(5, 17, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } })),
  gana0: () => muneco(CUCURUCHERA, win0),
  gana1: () => muneco(CUCURUCHERA, win1),
  triste: () => muneco(CUCURUCHERA, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } })),
};
/** Cada cliente, esperando y con el helado servido. */
export const CLIENTES = Object.fromEntries([GALLINERA, BAILARIN, PANTUFLERO].flatMap((look, i) => [
  [`espera${i}`, () => muneco(look, con(PARADO, { arms: [mano(4, 2, 8), mano(4, 2, -8)], grips: [false, false], head: { yaw: 0.3, lean: -0.14 }, face: { mouth: 'sonrisa', browUp: 0.5 } }))],
  [`feliz${i}`, () => muneco(look, con(PARADO, { arms: [mano(2, 25, 12), mano(2, 25, -12)], grips: [false, false], head: { yaw: 0.4, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.9 } }))],
]));
