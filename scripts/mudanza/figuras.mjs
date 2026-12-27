// Los de la mudanza de la milonga, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs): el
// pibe con gorra y faja de changador, y el dueño del salón, de traje, que baila de los nervios.
import { YO } from '../bochas/figuras.mjs';
import { ball, block, drum, FLOOR, joint, muneco, PARADO, rgb, ring, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const LOOK = {
  ...YO,
  hat: { style: 'gorra', color: '#3f8fe0', visor: '#2f6fb8' },
  top: { kind: 'remera', color: '#fff3dc', sleeve: 'corta', long: 1.2, trim: '#d8344a', cuff: '#d8344a', paint: (x, y) => (y < 3.4 ? rgb('#d8344a') : Math.sin(y * 2.2) > 0.55 ? rgb('#3f8fe0') : rgb('#fff3dc')), sleevePaint: () => rgb('#fff3dc') },
  bottom: { kind: 'largo', color: '#5a6ea8' },
  shoes: { kind: 'zapato', color: '#c9803a', sole: '#6a4420' },
};
const DUENO = {
  ...YO,
  hair: { style: 'corto', color: '#3a3040' },
  hat: { style: 'gorra', color: '#4a3a6a', visor: '#3a2c56' },
  top: { kind: 'remera', color: '#7a4fb0', sleeve: 'larga', long: 2, trim: '#5a3688', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 0.5 + 0.22 * Math.max(0, y - 2) ? rgb('#ffffff') : rgb('#7a4fb0')), sleevePaint: () => rgb('#7a4fb0') },
  bottom: { kind: 'largo', color: '#4a3a6a' },
  shoes: { kind: 'zapato', color: '#ffffff', sole: '#3a3040' },
};
/** Los bigotes y el clavel. */
const galan = (S) => [
  ...[1, -1].map((s) => roll(S.head, [7.4, -1.9, 0.3 * s], [6.6, -1.3, 3.2 * s], 0.8, 0.4, { color: '#3a3040', skin: 0.2 })),
  ball(S.chest, [5.4, 6.6, 3.4], [1, 1.5, 1.5], { color: '#ff4a5a', skin: 0.8 }),
];
const manos = (a, b) => [{ hand: [7.4, 11 + a, 6], pole: [-0.4, -1, 0.8] }, { hand: [7.4, 11 + b, -6], pole: [-0.4, -1, -0.8] }];
/** Mira para arriba y guía la carga con las manos. */
const base = con(PARADO, { head: { yaw: 0.5, lean: -0.24 }, arms: manos(0, 0), grips: [false, false], face: { mouth: 'recta', brows: 0.2, browUp: 0.3 } });
const izq = con(base, { hip: { roll: 0.06 }, arms: manos(3, -2), face: { mouth: 'mueca' } });
const der = con(base, { hip: { roll: -0.06 }, arms: manos(-2, 3), face: { mouth: 'mueca' } });
const suelta = con(base, { arms: manos(-6, -6), head: { lean: -0.1 }, face: { mouth: 'sonrisa', browUp: 0.6 } });
const uy = con(base, { head: { lean: -0.05 }, arms: [{ hand: [3, 16, 8], pole: [0, -0.4, 1] }, { hand: [3, 16, -8], pole: [0, -0.4, -1] }], face: { mouth: 'grito', browUp: 0.9 } });
const triste = con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });
const { win0, win1 } = cuadros();

const D = PARADO;
const espera = (k) => con(D, { hip: { roll: 0.07 * k }, head: { yaw: 0.6, lean: -0.1 }, arms: [{ hand: [6, 6 + k, 4], pole: [-0.7, -1, 0.7] }, { hand: [6, 6 - k, -4], pole: [-0.7, -1, -0.7] }], grips: [true, true], face: { mouth: 'sonrisa', browUp: 0.3 } });
const susto = con(uy, {});

export const CUADRO = { w: 66, h: 72, cx: 32, suelo: 67 };
const hace = (look, cosas) => (p) => () => muneco(look, p, cosas);
const todas = (list, f) => Object.fromEntries(Object.entries(list).map(([n, p]) => [n, f(p)]));
export const PIBE = todas({ base, izq, der, suelta, uy, triste, gana0: win0, gana1: win1 }, hace(LOOK, null));
export const JEFE = todas({ espera0: espera(1), espera1: espera(-1), susto, triste, gana0: win0, gana1: win1 }, hace(DUENO, galan));

/** El pibe, con la bola de espejos y el parlante. */
export const RETRATO = () => {
  const B = joint(FLOOR, [25, 23.6, 0], { yaw: 0.3 });
  const P = joint(FLOOR, [25, 0, 0], { yaw: 0.5 });
  return [
    ...muneco(LOOK, con(base, { arms: [{ hand: [10, 9, 5], pole: [-0.4, -1, 0.8] }, { hand: [9, 11, -5], pole: [-0.4, -1, -0.8] }], face: { mouth: 'sonrisa', browUp: 0.6 } }), null),
    ball(B, [0, 0, 0], [7.4, 7.4, 7.4], { color: (x, y, z) => rgb(['#ffffff', '#a8d8f8', '#f0b8e0', '#ffe6a0'][((Math.floor((x + 40) / 2.6) * 3 + Math.floor((y + 40) / 2.6) * 5 + Math.floor((z + 40) / 2.6)) % 4 + 4) % 4]), skin: 0, shine: 1 }),
    drum(B, [0, 7.4, 0], [1.8, 1.8], 1, 0.4, { color: '#e0ad45', skin: 0, shine: 0.7 }),
    block(P, [0, 8, 0], [6.4, 8, 6.4], 1.2, { color: '#8a4a34', skin: 0.5 }),
    ...[[4.4, 2.2], [10.8, 3.6]].flatMap(([y, r]) => [ball(P, [6.4, 16 - y - 0.4, 0], [0.9, r, r], { color: '#2f2838', skin: 0.2, shine: 0.4 }), ball(P, [7.2, 16 - y - 0.4, 0], [0.7, r * 0.4, r * 0.4], { color: '#ffd23f', skin: 0.1 })]),
    ring(joint(P, [7, 4.8, 0], { lean: Math.PI / 2 }), [0, 0, 0], [3.8, 3.8], 0.4, { color: '#ffd23f', skin: 0 }),
  ];
};
