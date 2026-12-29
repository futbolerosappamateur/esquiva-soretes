// Quien maneja la grúa, que llama por teléfono (con la radio y el cono).
import { conoYRadio, GRUERA } from '../gente/crespo.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
export const RETRATO = () => muneco({ ...GRUERA, k: 0.94 }, con(PARADO, { arms: [mano(11, 12, 7), mano(3, 2, -8.6)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => conoYRadio(S, 0));
