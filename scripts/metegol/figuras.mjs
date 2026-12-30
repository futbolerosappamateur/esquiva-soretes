// La campeona del metegol (la que llama y juega de tu lado), los dos rivales de la mesa y la paloma que molesta.
import { MATERO, METEGOLERA, SIESTERO, TEJEDORA, trofeo } from '../gente/pueyrredon.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
export const RETRATO = () => muneco({ ...METEGOLERA, k: 0.9 }, con(PARADO, { arms: [mano(11, 11, 6), mano(11, 11, -5)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => trofeo(S, 0));
const juega = (look) => ({
  mira: () => muneco(look, con(PARADO, { arms: [mano(11, 7, 8), mano(11, 7, -7)], grips: [true, true], chest: { lean: 0.16 }, head: { yaw: 0.2, lean: 0.12 }, face: { mouth: 'recta', brows: -0.3 } })),
  bien: () => muneco(look, con(PARADO, { arms: [mano(2, 25, 11), mano(2, 25, -11)], grips: [true, true], head: { yaw: 0.4, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.9 } })),
  uy: () => muneco(look, con(PARADO, { arms: [mano(5, 17, 9), mano(5, 17, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } })),
});
export const YO = {
  ...juega(METEGOLERA), gana0: () => muneco(METEGOLERA, win0), gana1: () => muneco(METEGOLERA, win1),
  triste: () => muneco(METEGOLERA, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } })),
};
/** El rival de la mesa, y los dos que miran. */
export const GENTE = {
  ...Object.fromEntries(Object.entries(juega(MATERO)).map(([k, f]) => [`rival-${k}`, f])),
  ...Object.fromEntries([['siestero', SIESTERO], ['tejedora', TEJEDORA]].flatMap(([n, look]) => [
    [`${n}-mira`, () => muneco(look, con(PARADO, { arms: [mano(3, 3, 8), mano(3, 3, -8)], grips: [false, false], head: { yaw: 0.7 }, face: { mouth: 'sonrisa', browUp: 0.4 } }))],
    [`${n}-bien`, juega(look).bien],
  ])),
};
