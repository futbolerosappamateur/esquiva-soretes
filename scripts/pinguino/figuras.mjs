// La del pingüino, de Habana: espera con los brazos abiertos, festeja, se agarra la cabeza, y llama por teléfono.
import { gorro, PINGUINERA, pinguino } from '../gente/devoto.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const { idle0, idle1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const duena = { ...PINGUINERA, k: 1.18 };
const dibujo = (pose, more = () => []) => () => muneco(duena, pose, (S) => [...gorro(S, '#5a4ab0', '#b8a8f0', '#ff9ac0'), ...more(S)]);
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const llama = (p, y) => con(p, { arms: [mano(12, y, 9), mano(11, y - 1, -9)], grips: [false, false] });
const abraza = (p) => con(p, { arms: [mano(11, 1, 6), mano(11, 1, -6)], grips: [false, false], face: { mouth: 'sonrisa', browUp: 0.8 } });
export const DUENA = { mira0: dibujo(llama(idle0, 3)), mira1: dibujo(llama(idle1, 6)), susto: dibujo(stepShock), gana0: dibujo(abraza(idle0), (S) => pinguino(S, -0.6)), gana1: dibujo(abraza(idle1), (S) => pinguino(S, 0.8)) };
export const RETRATO = () => muneco({ ...PINGUINERA, k: 0.8 }, con(PARADO, { arms: [mano(11, 1, 6), mano(11, 1, -6)], grips: [false, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...gorro(S, '#5a4ab0', '#b8a8f0', '#ff9ac0'), ...pinguino(S)]);
