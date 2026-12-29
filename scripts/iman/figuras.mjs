// La del imán: la que llama por teléfono y la que está en el muelle, soga en mano.
import { IMANERA, imanYSoga } from '../gente/nunez.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
export const RETRATO = () => muneco({ ...IMANERA, k: 0.94 }, con(PARADO, { arms: [mano(12.4, 9, 8), mano(4, 1, -8.4)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => imanYSoga(S, 0));
/** Soltando la soga, tirando fuerte en dos tiempos, festejando y con cara de «otra vez será». */
export const YO = {
  suelta: () => muneco(IMANERA, con(PARADO, { arms: [mano(12, 8, 4), mano(11, 6, -4)], grips: [true, true], chest: { lean: 0.12 }, head: { lean: 0.25 }, face: { mouth: 'sonrisa', brows: 0.3 } })),
  tira0: () => muneco(IMANERA, con(PARADO, { arms: [mano(13, 8, 4), mano(8, 8, -4)], grips: [true, true], chest: { lean: -0.12 }, face: { mouth: 'grito', brows: 0.8 } })),
  tira1: () => muneco(IMANERA, con(PARADO, { arms: [mano(7, 9, 4), mano(13, 7, -4)], grips: [true, true], chest: { lean: -0.24 }, face: { mouth: 'grito', brows: 0.8 } })),
  gana0: () => muneco(IMANERA, win0),
  gana1: () => muneco(IMANERA, win1),
  triste: () => muneco(IMANERA, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } })),
};
