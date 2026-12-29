// La de las pelotas: la que llama por teléfono y la que está al pie del árbol, por tirar.
import { enLaMano, PELOTERA, redDePelotas } from '../gente/saavedra.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
export const RETRATO = () => muneco({ ...PELOTERA, k: 0.94 }, con(PARADO, { arms: [mano(11, 9, 8), mano(-3, 5, -9)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => [...redDePelotas(S), ...enLaMano(S)]);
/** Apuntando, recién tirada, festejando y con cara de «otra vez será». La pelota la pone el juego. */
export const YO = {
  apunta: () => muneco(PELOTERA, con(PARADO, { arms: [mano(12, 7, 5), mano(12, 7, -5)], grips: [false, false], head: { lean: -0.3, yaw: 0.3 }, face: { mouth: 'sonrisa', browUp: 0.3 } })),
  tira: () => muneco(PELOTERA, con(PARADO, { arms: [mano(9, 22, 5), mano(9, 21, -5)], grips: [false, false], chest: { lean: 0.06 }, head: { lean: -0.4, yaw: 0.3 }, face: { mouth: 'abierta', browUp: 0.6 } })),
  gana0: () => muneco(PELOTERA, win0),
  gana1: () => muneco(PELOTERA, win1),
  triste: () => muneco(PELOTERA, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } })),
};
