// La banda de «La prueba de sonido», que toca atrás de las cajas, y la cantante que llama por teléfono.
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';
import { BAJISTA, bajo, CANTANTE, microfono, trompeta, TROMPETISTA } from '../gente/velez.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const toca = (look, k, a, b, face, cosa) => [-1, 1].map((d) => () => muneco({ ...look, k }, con(PARADO, { hip: { yaw: 0.3 + 0.12 * d, roll: 0.05 * d, y: d > 0 ? 0 : -0.8 }, chest: { lean: 0.05 * d }, head: { yaw: 0.6, lean: 0.1 * d, roll: 0.06 * d }, arms: [mano(a[0], a[1] + d * 0.7, a[2]), mano(b[0], b[1] + d * (b[3] ?? 0.7), b[2])], grips: [true, true], face }), (S) => cosa(S, d)));
const [b0, b1] = toca(BAJISTA, 1.1, [9, 3, 5], [12, 7, -5], { mouth: 'sonrisa', browUp: 0.4 }, bajo);
const [c0, c1] = toca(CANTANTE, 1.1, [9.6, 10.6, 5], [6, 16, -11, 4], { mouth: 'abierta', browUp: 0.8 }, microfono);
const [t0, t1] = toca(TROMPETISTA, 1.08, [11, 14, 4], [10, 13, -4], { mouth: 'o', browUp: 0.7 }, trompeta);
export const BANDA = { bajista0: b0, bajista1: b1, cantante0: c0, cantante1: c1, trompetista0: t0, trompetista1: t1 };
export const RETRATO = () => muneco({ ...CANTANTE, k: 0.78 }, con(PARADO, { arms: [{ hand: [9, 14, 8], pole: [0, -1, 0.6] }, { hand: [4, 0, -10], pole: [-0.5, -1, -0.7] }], grips: [false, true], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }));
