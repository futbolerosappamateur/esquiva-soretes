// La que arregla todo: mira el tablero con el destornillador, festeja, se asusta, y llama por teléfono.
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { ARREGLATODO, destornillador, foco } from '../gente/soldati.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const dibujo = (pose, tiene = false) => () => muneco({ ...ARREGLATODO, k: 1.96 }, pose, (S) => [...foco(S), ...(tiene ? destornillador(S) : [])]);
const mira = (p, y) => con(p, { arms: [mano(11, y, 8), mano(4, -1, -10)], grips: [true, false] });
export const ELLA = { mira0: dibujo(mira(idle0, 1), true), mira1: dibujo(mira(idle1, 2.4), true), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };
export const RETRATO = () => muneco({ ...ARREGLATODO, k: 0.78 }, con(PARADO, { arms: [mano(11, 3, 9), mano(4, 0, -10)], grips: [true, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...foco(S), ...destornillador(S)]);
