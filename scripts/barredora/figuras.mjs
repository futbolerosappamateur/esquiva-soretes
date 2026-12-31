// La de la barredora, que mira desde la esquina, y el perrito que anda suelto.
import { BARREDORISTA, escobillon } from '../gente/chas.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { perro } from '../gente/perros.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const TAU = Math.PI * 2;
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
const mira = () => muneco({ ...BARREDORISTA, k: 0.86 }, con(PARADO, { arms: [mano(11, 8, 7), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.5 }, face: { mouth: 'sonrisa', browUp: 0.4 } }), (S) => escobillon(S, 0));
const chica = { ...BARREDORISTA, k: 0.86 };
export const JEFA = {
  mira,
  bien: () => muneco(chica, con(PARADO, { arms: [mano(2, 25, 11), mano(2, 25, -11)], grips: [true, true], head: { yaw: 0.4, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.9 } })),
  uy: () => muneco(chica, con(PARADO, { arms: [mano(5, 17, 9), mano(5, 17, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } })),
  gana0: () => muneco(chica, win0), gana1: () => muneco(chica, win1),
  triste: () => muneco(chica, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } })),
};
const PICHICHO = { body: [9.4, 3.8], legs: 6.4, head: 4.6, snout: 3, ears: 'una', tail: 'curva', fur: '#e0a050', patch: '#fff6e8', collar: '#3f8fc0', fluffy: 0.2, brow: true };
export const PERRO = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`va${i}`, () => perro(PICHICHO, { t: i / 6, wag: Math.sin((i * TAU) / 6) })]));
export const RETRATO = mira;
