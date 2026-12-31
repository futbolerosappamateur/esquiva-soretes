// La caballera, que dirige la catapulta desde el muro, y la vecina que vuelve a casa por el medio de la batalla.
import { bonete, CABALLERA, PRINCESA, sapo, yelmo } from '../gente/chacarita.mjs';
import { palma } from '../gente/cosas.mjs';
import { add, caminar, FLOOR, joint, muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
const chica = { ...CABALLERA, k: 0.72 };
const gorro = (S) => yelmo(S);
const mira = () => muneco(chica, con(PARADO, { arms: [mano(12, 14, 7), mano(2, 4, -9)], grips: [false, true], head: { yaw: 0.6 }, face: { mouth: 'sonrisa', browUp: 0.3 } }), gorro);
export const JEFA = {
  mira,
  bien: () => muneco(chica, con(PARADO, { arms: [mano(2, 25, 11), mano(2, 25, -11)], grips: [true, true], head: { yaw: 0.4, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.9 } }), gorro),
  uy: () => muneco(chica, con(PARADO, { arms: [mano(5, 17, 9), mano(5, 17, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } }), gorro),
  gana0: () => muneco(chica, win0, gorro), gana1: () => muneco(chica, win1, gorro),
  triste: () => muneco(chica, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }), gorro),
};
export const RETRATO = mira;

// La vecina camina para la derecha; el juego la da vuelta.
const vecina = { ...PRINCESA, k: 0.78 };
const paso = (i, cara) => () => muneco(vecina, con(caminar(i / 4, { distance: 20 }), { arms: [mano(11.4, 7.6, 6), mano(2, 4, -9)], grips: [false, false], face: cara }), (S) => [...bonete(S, '#c85aa0', '#fff0fa', Math.sin(i * 1.57)), ...sapo(joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [1, 1.4, 0]) }, [0, 0, 0], { yaw: 0.5 }))]);
export const VECINA = Object.fromEntries([0, 1, 2, 3].flatMap((i) => [[`va${i}`, paso(i, { mouth: 'sonrisa', browUp: 0.5 })], [`moja${i}`, paso(i, { mouth: 'abierta', brows: 0.8 })]]));
