// Quienes se mojan en «Se viene el agua», de plastilina y con esqueleto (ver scripts/gente/muneco.mjs):
// quien juega, de piloto amarillo y botas, y la plomera del barrio.
import { YO } from '../bochas/figuras.mjs';
import { joint, muneco, PARADO, ring } from '../gente/muneco.mjs';
import { PLOMERA } from '../gente/pompeya.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const K = 0.66;
const chico = (look) => ({ ...look, k: (look.k ?? 1) * K });
const PILOTO = {
  ...YO,
  hat: { style: 'gorra', color: '#ffcf2e' },
  top: { kind: 'campera', color: '#ffcf2e', sleeve: 'larga', long: 5.4, trim: '#e8a81e', cuff: '#e8a81e' },
  bottom: { kind: 'largo', color: '#3a5aa0' },
  shoes: { kind: 'zapato', color: '#e8372f', sole: '#a8241e' },
};
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.4, -1, Math.sign(z) * 0.8] });
/** Una llave de paso en la mano: la rueda roja con la que se gira todo. */
const rueda = (S, turn = 0) => {
  const F = joint(S.chest, [13.4, 6.4, 0], { yaw: 0.5, roll: turn });
  return [ring(joint(F, [0, 0, 0], { lean: Math.PI / 2 }), [0, 0, 0], [4.6, 4.6], 0.9, { color: '#e8372f', skin: 0.2, shine: 0.6 })];
};

export const CUADRO = { w: 50, h: 52, cx: 24, suelo: 48 };
const { win0, win1 } = cuadros();
const alegre = { face: { mouth: 'sonrisa', browUp: 0.3 }, head: { yaw: 0.7 } };
const quieto = con(PARADO, alegre);
const respira = con(quieto, { hip: { y: -0.7 }, soft: 0.95 });
const brazos = (y) => con(PARADO, { ...alegre, arms: [mano(12, 6.4 + y, 4.4), mano(12, 6.4 - y, -4.4)], grips: [true, true] });
const uy = con(PARADO, { chest: { lean: -0.12 }, head: { yaw: 0.75, lean: 0.2 }, arms: [mano(4, 19, 10), mano(4, 19, -10)], face: { mouth: 'grito', browUp: 0.9 } });
const triste = con(PARADO, { chest: { lean: 0.14 }, head: { yaw: 0.8, lean: 0.34 }, face: { mouth: 'triste', brows: -0.7 } });
const quien = (look) => {
  const de = (p, cosas = null) => () => muneco(chico(look), p, cosas);
  return { base0: de(quieto), base1: de(respira), gira0: de(brazos(2.6), (S) => rueda(S, 0.4)), gira1: de(brazos(-2.6), (S) => rueda(S, -0.4)), uy: de(uy), triste: de(triste), gana0: de(win0), gana1: de(win1) };
};
export const YO_LLUVIA = quien(PILOTO);
export const JEFA = quien(PLOMERA);

/** Para el teléfono: la plomera, a los gritos, con la llave de paso en la mano. */
export const RETRATO = () => muneco({ ...PLOMERA, k: 0.96 }, con(brazos(1.6), { face: { mouth: 'grito', browUp: 0.7 } }), (S) => rueda(S, 0.3));
