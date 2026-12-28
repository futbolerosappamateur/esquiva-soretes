// Quien juega al minigolf, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs), y quien cuida el
// parque, que llama por teléfono.
import { YO } from '../bochas/figuras.mjs';
import { GUARDAPARQUE, palo } from '../gente/chacabuco.mjs';
import { palma } from '../gente/cosas.mjs';
import { block, FLOOR, joint, muneco, PARADO, rgb, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const PIBE = {
  ...YO, k: (YO.k ?? 1) * 0.8, hat: { style: 'gorra', color: '#e8432f' }, hair: { style: 'corto', color: '#b8502a' },
  top: { kind: 'remera', color: '#ffcf2e', sleeve: 'corta', long: 1.2, trim: '#ffffff', cuff: '#ffffff', paint: (x, y) => (Math.abs(y - 8) < 1.4 ? rgb('#ffffff') : rgb('#ffcf2e')), sleevePaint: () => rgb('#ffcf2e') },
  bottom: { kind: 'corto', color: '#3f6fc8', long: 0.8 }, socks: { color: '#ffffff', tall: 4 },
};
/** El palo, de las manos hasta donde apoya (en puntos del muñeco, con los pies en el cero). */
const conPalo = ([x, y]) => (S) => {
  const p = palma(S.arms[0]);
  const F = joint({ ...FLOOR, s: S.k, o: p }, [0, 0, 0]);
  const to = [x - p[0] / S.k, y - p[1] / S.k, 1 - p[2] / S.k];
  const l = Math.hypot(...to);
  return [roll(F, to.map((v) => (-v * 4) / l), to.map((v) => (v * 2) / l), 0.95, 0.95, { color: '#e8432f', skin: 0.1 }), roll(F, [0, 0, 0], to, 0.6, 0.6, { color: '#dfe5ee', skin: 0, shine: 0.9 }), block(F, [to[0] + 0.6, to[1], to[2]], [1.5, 1.4, 3], 0.5, { color: '#3f8fc0', skin: 0, shine: 0.7 })];
};
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const agarra = (p, x, y, more = {}) => con(p, { arms: [mano(x, y, 2), mano(x - 0.6, y + 1.6, -1.6)], grips: [true, true], chest: { lean: 0.24 }, head: { yaw: 0.7, lean: 0.2 }, face: { mouth: 'recta', brows: 0.3 }, ...more });
export const CUADRO = { w: 60, h: 62, cx: 26, suelo: 56 };
const { win0, win1 } = cuadros();
const yo = (p, cosas) => () => muneco(PIBE, p, cosas);
export const YO_GOLF = {
  base0: yo(agarra(PARADO, 8.6, 10.4), conPalo([15, 1.4])), base1: yo(agarra(PARADO, 8.6, 10, { hip: { y: -0.6 }, soft: 0.95 }), conPalo([15, 1.4])),
  tira0: yo(agarra(PARADO, 2, 11.4, { chest: { lean: 0.2 } }), conPalo([-9, 7])), tira1: yo(agarra(PARADO, 11, 13, { chest: { lean: 0.12 }, face: { mouth: 'abierta', browUp: 0.5 } }), conPalo([21, 8])),
  uy: yo(con(PARADO, { chest: { lean: -0.12 }, head: { yaw: 0.75, lean: 0.16 }, arms: [mano(3, 23, 6.4), mano(3, 23, -6.4)], face: { mouth: 'grito', browUp: 0.8 } }), null),
  triste: yo(con(PARADO, { chest: { lean: 0.14 }, head: { yaw: 0.8, lean: 0.34 }, face: { mouth: 'triste', brows: -0.7 } }), null),
  gana0: yo(win0, null), gana1: yo(win1, null),
};
/** Para el teléfono: quien cuida el parque, con el palo de la suerte al hombro. */
export const RETRATO = () => muneco({ ...GUARDAPARQUE, k: 0.96 }, con(PARADO, { arms: [mano(7, 8.4, 8.4), mano(10, 5.4, -6.4)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => palo(S));
