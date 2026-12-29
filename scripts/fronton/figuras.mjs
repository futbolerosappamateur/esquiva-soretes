// Quien juega en el frontón, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs), y la de la paleta, que
// llama por teléfono.
import { YO } from '../bochas/figuras.mjs';
import { PALETERA, paletaYPelota } from '../gente/almagro.mjs';
import { muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const PIBE = {
  ...YO, k: (YO.k ?? 1) * 0.86, hat: { style: 'vincha', color: '#e8432f' }, hair: { style: 'corto', color: '#6a3a1f' },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 1.4, trim: '#e8432f', cuff: '#e8432f', paint: (x, y) => (y < 2.6 ? rgb('#e8432f') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'corto', color: '#f4f4fa', long: 0.8 }, socks: { color: '#e8432f', tall: 4 },
};
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
/** La paleta: `giro` para dónde se inclina. */
const conPaleta = (giro) => (S) => paletaYPelota(S, 0, { giro, pelota: false });
const arriba = (p, x = 9, y = 17, more = {}) => con(p, { arms: [mano(x, y, 5), mano(4, 5, -8)], grips: [true, false], head: { yaw: 0.5, lean: -0.16 }, face: { mouth: 'sonrisa', browUp: 0.4 }, ...more });
export const CUADRO = { w: 66, h: 72, cx: 28, suelo: 66 };
const Q = cuadros();
const yo = (p, cosas) => () => muneco(PIBE, p, cosas);
const paso = (i) => yo(arriba(Q[`run${i * 2}`], 9, 16, { face: { mouth: 'abierta', browUp: 0.4 } }), conPaleta(0.2));
export const YO_FRONTON = {
  base0: yo(arriba(PARADO), conPaleta(0.1)), base1: yo(arriba(PARADO, 9, 16.4, { hip: { y: -0.6 }, soft: 0.95 }), conPaleta(0.14)),
  corre0: paso(0), corre1: paso(1), corre2: paso(2), corre3: paso(3),
  pega: yo(arriba(PARADO, 13, 18, { chest: { lean: 0.16 }, face: { mouth: 'abierta', brows: 0.4 } }), conPaleta(0.75)),
  patina: yo(con(PARADO, { chest: { lean: -0.3 }, arms: [mano(-2, 20, 9), mano(6, 18, -9)], grips: [true, false], face: { mouth: 'grito', browUp: 0.9 } }), conPaleta(-0.5)),
  uy: yo(con(PARADO, { chest: { lean: -0.12 }, head: { yaw: 0.75, lean: 0.16 }, arms: [mano(3, 23, 6.4), mano(3, 23, -6.4)], face: { mouth: 'grito', browUp: 0.8 } }), null),
  triste: yo(con(PARADO, { chest: { lean: 0.14 }, head: { yaw: 0.8, lean: 0.34 }, face: { mouth: 'triste', brows: -0.7 } }), null),
  gana0: yo(Q.win0, null), gana1: yo(Q.win1, null),
};
/** Para el teléfono: la de la paleta, haciendo picar la pelota. */
export const RETRATO = () => muneco({ ...PALETERA, k: 0.94 }, con(PARADO, { arms: [mano(12, 9, 6), mano(4, 3, -8)], grips: [true, false], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => paletaYPelota(S, 2, { giro: 0.4 }));
