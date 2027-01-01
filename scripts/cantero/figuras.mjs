// La del vivero: mira el cantero con su maceta, festeja, se asusta, y llama por teléfono.
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { maceta, VIVERISTA } from '../gente/flores.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const dibujo = (pose, tiene = false) => () => muneco({ ...VIVERISTA, k: 1.9 }, pose, (S) => (tiene ? maceta(S) : []));
const mira = (p, y) => con(p, { arms: [mano(11, y, 8), mano(6, y - 1, -8)], grips: [true, false] });
export const ELLA = { mira0: dibujo(mira(idle0, -3), true), mira1: dibujo(mira(idle1, -2), true), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };
export const RETRATO = () => muneco({ ...VIVERISTA, k: 0.78 }, con(PARADO, { arms: [mano(11, -2, 9), mano(4, 0, -10)], grips: [true, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => maceta(S));
