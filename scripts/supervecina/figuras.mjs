// La supervecina en pleno vuelo, aturdida y festejando, y la que llama por teléfono.
import { muneco, PARADO } from '../gente/muneco.mjs';
import { capa, SUPERVECINA } from '../gente/luro.mjs';
import { con } from '../gente/poses.mjs';

/** Acostada en el aire: un puño adelante, el otro en la cintura y las pantuflas atrás. */
const vuela = (d, face, puno = [1, 25, 4]) => ({
  hip: { yaw: 0.34, lean: 1.28, high: 24 + d * 0.5, x: -2 }, chest: { yaw: 0.1, lean: 0.04 }, head: { yaw: 0.72, lean: 0.04 * d, y: 1.4 },
  feet: [{ x: -19, y: 17 + d * 1.6, z: 2.4, pitch: 1.3, yaw: 0, weight: 0, pole: [0.2, -1, 0.1] }, { x: -18, y: 20 - d * 1.6, z: -2.4, pitch: 1.3, yaw: 0, weight: 0, pole: [0.2, -1, -0.1] }],
  arms: [{ hand: puno, pole: [0.4, -0.4, 1] }, { hand: [5, 3, -8], pole: [-0.6, -0.4, -1] }], grips: [true, true], face,
});
const ELLA = { ...SUPERVECINA, k: 0.86, wears: null };
const dibujo = (pose, aire) => () => muneco(ELLA, pose, (S) => capa(S, '#e8308a', '#ffe14d', aire, 23, -0.5));
export const VUELA = {
  vuela0: dibujo(vuela(-1, { mouth: 'sonrisa', browUp: 0.3 }), -1), vuela1: dibujo(vuela(1, { mouth: 'sonrisa', browUp: 0.3 }), 1),
  golpe: dibujo(vuela(0, { mouth: 'o', browUp: 1 }, [5, 18, 8]), 0), gana: dibujo(vuela(0, { mouth: 'abierta', browUp: 0.8 }, [3, 25, 6]), 1),
};
export const RETRATO = () => muneco({ ...SUPERVECINA, k: 0.78 }, con(PARADO, { arms: [{ hand: [9, 14, 8], pole: [0, -1, 0.6] }, { hand: [4, 0, -10], pole: [-0.5, -1, -0.7] }], grips: [false, true], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }));
