// La tacera: señala la plataforma, festeja, se agarra la cabeza, y llama por teléfono con una tacita en la mano.
import { galerita, TACERA, tacita } from '../gente/avellaneda.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const dibujo = (pose) => () => muneco({ ...TACERA, k: 1.24 }, pose, (S) => galerita(S));
const senala = (p, y) => con(p, { arms: [mano(13, y, 9), mano(4, 0, -11)], grips: [false, false] });
export const ELLA = { mira0: dibujo(senala(idle0, 2)), mira1: dibujo(senala(idle1, 5)), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };
export const RETRATO = () => muneco({ ...TACERA, k: 0.78 }, con(PARADO, { arms: [mano(11, 4, 9), mano(4, 0, -10)], grips: [true, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...galerita(S), ...tacita(S)]);
