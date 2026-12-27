// El pibe del puesto de tortillas, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs): delantal
// a cuadros, vincha y pinza en mano.
import { YO } from '../bochas/figuras.mjs';
import { palma } from '../gente/cosas.mjs';
import { add, ball, drum, FLOOR, joint, muneco, PARADO, rgb, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const LOOK = {
  ...YO,
  hat: { style: 'vincha', color: '#d8432f' },
  top: { kind: 'remera', color: '#3f8fe0', sleeve: 'corta', long: 1.6, trim: '#ffffff', cuff: '#ffe14d', paint: (x, y, z) => (x > 0 && Math.abs(z) < 4.6 && y < 9 ? ((Math.sin(y * 1.9) > 0) !== (Math.sin(z * 1.9) > 0) ? rgb('#ffffff') : rgb('#e8604a')) : rgb('#3f8fe0')), sleevePaint: () => rgb('#3f8fe0') },
  bottom: { kind: 'largo', color: '#3a4a7a' },
};
/** La pinza, en la mano de adelante. */
const pinza = (S) => {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0, 0, 0]) }, [0, 0, 0], { lean: 1.9 });
  return [1, -1].map((s) => roll(F, [0, -2, 0.4 * s], [0, 9.6, 1.3 * s], 0.6, 0.5, { color: '#dfe5ee', skin: 0, shine: 0.8 }));
};
const manos = (a, b, x = 8.4) => [{ hand: [x, 4 + a, 5], pole: [-0.5, -1, 0.8] }, { hand: [x - 1, 4 + b, -5.6], pole: [-0.5, -1, -0.8] }];
const base = con(PARADO, { chest: { lean: 0.1 }, head: { yaw: 0.6, lean: 0.12 }, arms: manos(0, 0), grips: [true, false], face: { mouth: 'sonrisa', browUp: 0.3 } });
const izq = con(base, { hip: { roll: 0.08 }, arms: manos(2, -1), face: { mouth: 'mueca' } });
const der = con(base, { hip: { roll: -0.08 }, arms: manos(-1, 2), face: { mouth: 'mueca' } });
const pone = con(base, { chest: { lean: 0.24 }, arms: manos(-3, -3, 10.4), head: { lean: 0.24 }, face: { mouth: 'recta', brows: 0.3 } });
const vuelta = con(base, { chest: { lean: 0 }, arms: manos(9, 0, 9.4), head: { lean: -0.2 }, face: { mouth: 'abierta', browUp: 0.7 } });
const sirve = con(base, { arms: [{ hand: [11.4, 9, 3], pole: [-0.4, -1, 0.8] }, { hand: [4, 3, -7], pole: [-0.5, -1, -0.8] }], head: { yaw: 0.2, lean: -0.05 }, face: { mouth: 'abierta', browUp: 0.6 } });
const uy = con(base, { head: { lean: -0.05 }, arms: [{ hand: [3, 16, 8], pole: [0, -0.4, 1] }, { hand: [3, 16, -8], pole: [0, -0.4, -1] }], face: { mouth: 'grito', browUp: 0.9 } });
const triste = con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });
const { win0, win1 } = cuadros();

export const CUADRO = { w: 66, h: 72, cx: 32, suelo: 67 };
const hace = (cosas) => (p) => () => muneco(LOOK, p, cosas);
const todas = (list, f) => Object.fromEntries(Object.entries(list).map(([n, p]) => [n, f(p)]));
export const PIBE = { ...todas({ base, izq, der, pone, vuelta, sirve }, hace(pinza)), ...todas({ uy, triste, gana0: win0, gana1: win1 }, hace(null)) };

/** El pibe, con una pila de tortillas en la mano. */
export const RETRATO = () => {
  const P = con(base, { arms: [{ hand: [11, 9, 3], pole: [-0.4, -1, 0.8] }, { hand: [3, 4, -8], pole: [-0.5, -1, -0.8] }], face: { mouth: 'abierta', browUp: 0.6 } });
  return muneco(LOOK, P, (S) => {
    const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [2.4, 1.6, 0]) }, [0, 0, 0], { yaw: 0.2 });
    const tostada = (x, y, z) => (Math.abs(((x + z * 0.5 + 40) % 4) - 2) < 0.6 ? rgb('#9a5226') : rgb('#f0c070'));
    return [
      drum(F, [0, 0, 0], [9, 9], 0.6, 0.4, { color: '#ffffff', skin: 0, shine: 0.5 }),
      ...[0, 1, 2, 3].map((i) => drum(joint(F, [(i % 2) * 0.8 - 0.4, 2 + i * 2.1, 0], { yaw: i * 1.3 }), [0, 0, 0], [7.4 - i * 0.2, 7.4 - i * 0.2], 0.95, 0.7, { color: tostada, skin: 0.8 })),
      ball(F, [3, 9.4, 4], [2.6, 1, 2.4], { color: '#ffd84f', skin: 0.3, shine: 0.6 }), roll(F, [6.6, 8.4, 3.4], [7.4, 5, 3.6], 0.9, 0.7, { color: '#ffd84f', skin: 0.2, shine: 0.6 }),
    ];
  });
};
