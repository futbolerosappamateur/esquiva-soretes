// La estatua viviente, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs): alguien pintado
// de plateado de pies a cabeza, con túnica y corona de laureles.
import { ball, darker, FLOOR, joint, lighter, muneco, PARADO, ring, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { palma } from '../gente/cosas.mjs';

const PLATA = '#c9d2de';
const HOJA = '#e3eaf2';
/** La corona de laureles y la banda cruzada de la túnica. */
const adornos = (S) => {
  const F = joint(S.head, [-0.4, 3.6, 0], { lean: -0.16 });
  return [
    ring(F, [0, 0, 0], [6.9, 6.9], 0.6, { color: darker(PLATA, 0.12), shine: 0.7, skin: 0.2 }),
    ...Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * Math.PI * 2; return ball(joint(F, [Math.cos(a) * 7.2, 0.5, Math.sin(a) * 7.2], { yaw: -a + 0.5, lean: i % 2 ? 0.5 : -0.4 }), [0, 0, 0], [0.7, 1, 2], { color: HOJA, shine: 0.8, skin: 0.2 }); }),
    ring(joint(S.chest, [0.3, 9.4, 0], { roll: 0.75, lean: 0.1 }), [0, 0, 0], [4.8, 5.4], 1.2, { color: lighter(PLATA, 0.08), shine: 0.5, skin: 0.6 }),
  ];
};
const LOOK = {
  k: 1.38,
  skin: PLATA,
  hair: { style: 'rulos', color: '#a9b4c4' },
  nose: { color: '#b7c1cf' },
  brows: { color: '#8793a5' },
  body: { wide: 1.02 },
  top: { kind: 'vestido', color: '#dbe2ec', sleeve: 'corta', long: 14, trim: '#b3bdcb', cuff: '#b3bdcb' },
  bottom: { kind: 'nada' },
  shoes: { kind: 'sandalia', color: '#a9b4c4', sole: '#8f9bad' },
  details: adornos,
};

const brazo = (x, y, z, s = 1) => ({ hand: [x, y, z], pole: [-0.4, -1, 0.6 * s] });
const base = con(PARADO, { hip: { yaw: 0.5 }, head: { yaw: 0.75, lean: 0 }, face: { mouth: 'recta', brows: 0 } });
/** Las tres poses de estatua: la antorcha, el pensador y el que señala lejos. */
const pose0 = con(base, { feet: [{ x: 1.4, z: 2.6, yaw: 0.6 }, { x: -1.6, z: -2.4, yaw: 0.1 }], arms: [brazo(3, 2, 7), brazo(5, 26, -7, -1)], grips: [false, true], head: { yaw: 0.8, lean: -0.08 } });
const pose1 = con(base, { chest: { lean: 0.12 }, arms: [brazo(6.4, 12.4, 1.6), brazo(4.4, 5.4, 4, -1)], grips: [true, true], head: { yaw: 0.8, lean: 0.16 }, face: { mouth: 'recta', brows: 0.5 } });
const pose2 = con(base, { feet: [{ x: 3.4, z: 2.6, yaw: 0.4 }, { x: -3.4, z: -2.6, yaw: 0.1, pitch: 0.3 }], arms: [brazo(12, 14, 5), brazo(-6, 3, -7, -1)], grips: [false, true], head: { yaw: 0.6, lean: -0.06 } });
/** En puntas de pie, apurada, que no la vean. */
const paso = con(base, { feet: [{ x: 5, y: 2, z: 2, yaw: 0.3, pitch: 0.2, weight: 0 }, { x: -2.6, z: -2, yaw: 0.3, pitch: 0.6 }], arms: [brazo(6, 7, 7), brazo(5, 8, -7, -1)], face: { mouth: 'mueca', browUp: 0.7 } });
const reverencia = con(base, { hip: { yaw: 0.5, lean: 0.1 }, chest: { lean: 0.8 }, head: { yaw: 0.7, lean: 0.3 }, arms: [brazo(5, 6, 3), brazo(-6, 8, -8, -1)], face: { mouth: 'sonrisa', eyes: 'cerrados' } });
const puaj = con(base, { chest: { lean: -0.05 }, arms: [brazo(3, 14, 9), brazo(3, 14, -9, -1)], face: { mouth: 'mueca', eyes: 'apretados', brows: 0.9 } });
const { win0, win1 } = cuadros();
const triste = con(base, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });

const antorcha = (S) => {
  const p = palma(S.arms[1]);
  return [
    roll(FLOOR, [p[0], p[1] - 4, p[2]], [p[0], p[1] + 5, p[2]], 1, 2.2, { color: '#a9b4c4', shine: 0.7 }),
    ball(FLOOR, [p[0], p[1] + 8.6, p[2]], [2.7, 3.6, 2.7], { color: HOJA, shine: 0.8, skin: 0.6 }),
    ball(FLOOR, [p[0] + 0.5, p[1] + 12.4, p[2]], [1.3, 2.2, 1.3], { color: HOJA, shine: 0.8, skin: 0.4 }),
  ];
};
export const ESTATUAS = {
  pose0: () => muneco(LOOK, pose0, antorcha), pose1: () => muneco(LOOK, pose1), pose2: () => muneco(LOOK, pose2),
  paso: () => muneco(LOOK, paso), saluda: () => muneco(LOOK, reverencia), puaj: () => muneco(LOOK, puaj), triste: () => muneco(LOOK, triste),
  gana0: () => muneco(LOOK, win0), gana1: () => muneco(LOOK, win1),
};
export const RETRATO = ESTATUAS.pose0;
