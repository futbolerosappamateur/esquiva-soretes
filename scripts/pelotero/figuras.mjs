// La bichóloga de Nogoyá: mira con la lupa, festeja, se preocupa, y llama por teléfono.
import { muneco, PARADO } from '../gente/muneco.mjs';
import { BICHOLOGA, lupa, salacot } from '../gente/parque.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const doctora = { ...BICHOLOGA, k: 1.18 };
const dibujo = (pose, more = () => []) => () => muneco(doctora, pose, (S) => [...salacot(S), ...more(S)]);
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const mirando = (p) => con(p, { arms: [mano(13, -1, 8), mano(2, 1, -9)], grips: [true, false] });
export const DOCTORA = { mira0: dibujo(mirando(idle0), (S) => lupa(S, 0, 0)), mira1: dibujo(mirando(idle1), (S) => lupa(S, 0, 0.6)), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };
export const RETRATO = () => muneco({ ...BICHOLOGA, k: 0.8 }, con(PARADO, { arms: [mano(13, -1, 8), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...salacot(S), ...lupa(S, 0, 0)]);
