// La del mercado, que llama por teléfono (con el velador y el despertador).
import { PULGUERA, veladorYReloj } from '../gente/colegiales.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
export const RETRATO = () => muneco({ ...PULGUERA, k: 0.94 }, con(PARADO, { arms: [mano(12.6, 5, 8), mano(4, 1, -8.4)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => veladorYReloj(S, 0));
