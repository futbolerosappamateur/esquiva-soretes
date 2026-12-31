// La bruja, que mira desde el costado de la cocina con su cucharón.
import { palma } from '../gente/cosas.mjs';
import { add, ball, FLOOR, joint, muneco, PARADO, roll } from '../gente/muneco.mjs';
import { BRUJA, puntudo } from '../gente/paternal.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
const chica = { ...BRUJA, k: 1 };
const gorro = (S) => puntudo(S);
const cucharon = (S) => { const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0, 0, 0]) }, [0, 0, 0], { lean: -0.75, yaw: 0.4 }); return [roll(F, [0, -5, 0], [0, 15, 0], 0.9, 0.9, { color: '#c08448', skin: 0.3 }), ball(F, [0.6, 17, 0], [3.4, 3, 3.4], { color: '#c08448', skin: 0.3 }), ball(F, [1.8, 18, 0.8], [2.6, 2.2, 2.6], { color: '#8ae05a', skin: 0, shine: 0.9 })]; };
const mira = () => muneco(chica, con(PARADO, { arms: [mano(13, 3, 8), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.5 }, face: { mouth: 'sonrisa', browUp: 0.4 } }), (S) => [...gorro(S), ...cucharon(S)]);
export const JEFA = {
  mira,
  bien: () => muneco(chica, con(PARADO, { arms: [mano(4, 19, 12), mano(4, 19, -12)], grips: [true, true], head: { yaw: 0.4, lean: -0.1 }, face: { mouth: 'abierta', browUp: 0.9 } }), gorro),
  uy: () => muneco(chica, con(PARADO, { arms: [mano(5, 15, 9), mano(5, 15, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } }), gorro),
  gana0: () => muneco(chica, win0, gorro), gana1: () => muneco(chica, win1, gorro),
  triste: () => muneco(chica, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }), gorro),
};
/** Para el teléfono, más chica: el sombrero también tiene que entrar. */
export const RETRATO = () => muneco({ ...BRUJA, k: 0.76 }, con(PARADO, { arms: [mano(13, 3, 8), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.5 }, face: { mouth: 'sonrisa', browUp: 0.4 } }), (S) => [...gorro(S), ...cucharon(S)]);
