// La dueña de la pista: aprieta el control, festeja, se agarra la cabeza, y llama por teléfono con el control en la mano.
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { antiparras, AUTITERA, control } from '../gente/riachuelo.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const dibujo = (pose, tiene = false) => () => muneco({ ...AUTITERA, k: 1.16 }, pose, (S) => [...antiparras(S), ...(tiene ? control(S) : [])]);
const maneja = (p, y) => con(p, { arms: [mano(11, y, 7), mano(9, y - 1, -5)], grips: [true, false] });
export const ELLA = { mira0: dibujo(maneja(idle0, 3), true), mira1: dibujo(maneja(idle1, 4), true), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };
export const RETRATO = () => muneco({ ...AUTITERA, k: 0.78 }, con(PARADO, { arms: [mano(11, 4, 9), mano(4, 0, -10)], grips: [true, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...antiparras(S), ...control(S)]);
