// El espejero de Nogoyá: mira para dónde va el rayo, festeja, se agarra la cabeza, y llama por teléfono con un espejo en la mano.
import { ESPEJERO, espejo } from '../gente/real.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const dibujo = (pose, more = () => []) => () => muneco({ ...ESPEJERO, k: 1.12 }, pose, more);
/** Señala el piso con una mano y se rasca la pera con la otra. */
const piensa = (p, y) => con(p, { arms: [mano(13, y, 9), mano(8, 12, -5)], grips: [false, true] });
export const EL = { mira0: dibujo(piensa(idle0, 3)), mira1: dibujo(piensa(idle1, 6)), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };
export const RETRATO = () => muneco({ ...ESPEJERO, k: 0.8 }, con(PARADO, { arms: [mano(12, 1, 7), mano(12, 1, -7)], grips: [false, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => espejo(S));
