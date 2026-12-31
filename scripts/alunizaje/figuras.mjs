// La astronauta de Camarones, a pie: planta la bandera cuando sale todo bien, y llama por teléfono.
import { palma } from '../gente/cosas.mjs';
import { ASTRONAUTA, escafandra } from '../gente/mitre.mjs';
import { add, ball, FLOOR, joint, muneco, PARADO, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const { win0, win1 } = cuadros();
const chica = { ...ASTRONAUTA, k: 0.5 };
export const ASTRO = { gana0: () => muneco(chica, win0, escafandra), gana1: () => muneco(chica, win1, escafandra) };

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
/** Un cohetito de juguete en la mano. */
function cohetito(S) {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0, 0, 0]) }, [0, 0, 0], { lean: 0.3, yaw: 0.4 });
  return [ball(F, [0, 5, 0], [3.8, 8, 3.8], { color: '#ffffff', skin: 0.2, shine: 0.5 }), ball(F, [0, 11, 0], [2.6, 4, 2.6], { color: '#e8432f', skin: 0.1, shine: 0.6 }), ball(F, [3, 6, 1], [1.4, 1.8, 1.8], { color: '#5ac8f0', skin: 0, shine: 1 }), ...[[1, 0], [-1, 0], [0, 1]].map(([a, b]) => roll(F, [a * 2, 1, b * 2], [a * 5.4, -4, b * 5.4], 1.2, 0.9, { color: '#ff7a3a', skin: 0.1 }))];
}
export const RETRATO = () => muneco({ ...ASTRONAUTA, k: 0.84 }, con(PARADO, { arms: [mano(13, 4, 8), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.5 }, face: { mouth: 'sonrisa', browUp: 0.5 } }), (S) => [...escafandra(S), ...cohetito(S)]);
