// La cumpleañera de San Blas: cuida la torta, festeja cuando sale todo bien, y llama por teléfono.
import { palma } from '../gente/cosas.mjs';
import { add, FLOOR, joint, muneco, PARADO, ball, ring, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { corona, CUMPLEANERA } from '../gente/rita.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const chica = { ...CUMPLEANERA, k: 1.5 };
const dibujo = (pose) => () => muneco(chica, pose, corona);
export const CUMPLE = { mira0: dibujo(idle0), mira1: dibujo(idle1), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
/** El martillo de cotillón: hace ruido, y no duele. */
function martillo(S) {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0, 0, 0]) }, [0, 0, 0], { lean: 0.25, yaw: 0.4 });
  return [roll(F, [0, -4, 0], [0, 14, 0], 1.3, 1.3, { color: '#ffcf3a', skin: 0.1, shine: 0.6 }), roll(F, [-7, 17, 0], [7, 17, 0], 4.6, 4.6, { color: '#e8432f', skin: 0.1, shine: 0.8 }), ...[-9, 9].map((x) => ball(F, [x, 17, 0], [3, 5.4, 5.4], { color: '#ffcf3a', skin: 0, shine: 0.8 })), ring(joint(F, [0, 17, 0], { lean: Math.PI / 2 }), [0, 0, 0], [4.8, 4.8], 0.8, { color: '#ffffff', skin: 0 })];
}
export const RETRATO = () => muneco({ ...CUMPLEANERA, k: 0.86 }, con(PARADO, { arms: [mano(13, 4, 8), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.5 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...corona(S), ...martillo(S)]);
