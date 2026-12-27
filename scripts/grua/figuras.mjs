// Quien maneja la grúa del puerto, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs):
// el pibe del barrio con casco, chaleco que brilla y el control colgado.
import { YO } from '../bochas/figuras.mjs';
import { control } from '../gente/madero.mjs';
import { muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const LOOK = {
  ...YO,
  hair: { style: 'corto', color: '#b8502a' },
  hat: { style: 'gorra', color: '#ffffff', visor: '#dfe5ee' },
  top: { kind: 'remera', color: '#ff8a2e', sleeve: 'corta', long: 1.4, trim: '#2f8fb0', cuff: '#2f8fb0', paint: (x, y) => (Math.abs(y - 3) < 1 || Math.abs(y - 7.6) < 1 ? rgb('#f4f8c0') : rgb('#ff8a2e')), sleevePaint: () => rgb('#2f8fb0') },
  bottom: { kind: 'largo', color: '#3f5f96' },
  shoes: { kind: 'zapato', color: '#f2c23a', sole: '#7a5a24' },
};
const manos = (a, b) => [{ hand: [7, 2.4 + a, 4.6], pole: [-0.7, -1, 0.7] }, { hand: [7, 2.4 + b, -4.6], pole: [-0.7, -1, -0.7] }];
/** Mira para arriba, siguiendo la carga. */
const base = con(PARADO, { head: { yaw: 0.6, lean: -0.2 }, arms: manos(0, 0), grips: [true, true], face: { mouth: 'recta', brows: 0.3 } });
const izq = con(base, { hip: { roll: 0.05 }, arms: manos(1.4, -0.6), face: { mouth: 'mueca', brows: 0.4 } });
const der = con(base, { hip: { roll: -0.05 }, arms: manos(-0.6, 1.4), face: { mouth: 'mueca', brows: 0.4 } });
const suelta = con(base, { head: { lean: -0.12 }, arms: manos(-1.4, -1.4), face: { mouth: 'abierta', browUp: 0.6 } });
const uy = con(base, { head: { lean: -0.05 }, arms: [{ hand: [3, 15, 8], pole: [0, -0.4, 1] }, { hand: [3, 15, -8], pole: [0, -0.4, -1] }], grips: [false, false], face: { mouth: 'grito', browUp: 0.8 } });
const { win0, win1 } = cuadros();
const triste = con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });

export const CUADRO = { w: 60, h: 66, cx: 28, suelo: 61 };
export const POSES = Object.fromEntries(Object.entries({ base, izq, der, suelta, uy, triste, gana0: win0, gana1: win1 }).map(([n, p]) => [n, () => muneco(LOOK, p, control)]));
export const RETRATO = POSES.suelta;
