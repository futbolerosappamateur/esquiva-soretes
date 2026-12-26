// La pintora de Caminito, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs). El rodillo es
// un dibujo aparte (cambia de color): cada cuadro dice dónde queda la mano, y el juego se lo pone ahí.
import { palma } from '../gente/cosas.mjs';
import { add, caminar, FLOOR, muneco, PARADO, rgb, roll, ROPA } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const JEAN = '#3f73b8';
const REMERA = '#fff1d2';
const RAYA = '#e2574c';
/** Las manchas del mameluco, de todos los colores que usó. */
const MANCHAS = [[2.4, 3, 2, '#ffcf2e', 1], [-1, -4, 3, '#e8443a', 1.2], [3, 7, -1.6, '#4fae5a', 0.9], [-3, 2, -3.4, '#ffcf2e', 1.1], [-3.4, 6, 1.4, '#ff8fb0', 1]];
const mameluco = (x, y, z) => {
  const pechera = y < 9.4 && Math.abs(z) < 3.6;
  const tirador = Math.abs(Math.abs(z) - 2.9) < 0.75;
  if (!pechera && !tirador && y > 3) return Math.sin(y * 2.1) > 0.25 ? rgb(RAYA) : rgb(REMERA);
  for (const [a, b, c, color, r] of MANCHAS) if (Math.hypot(x > 0 === a > 0 ? 0 : 9, y - b, z - c) < r) return rgb(color);
  return rgb(JEAN);
};

export const PINTORA = {
  k: 0.8,
  big: 1.12,
  skin: '#d99a6c',
  hair: { style: 'colita', color: '#5a2f1e', tie: '#ffcf2e' },
  brows: { r: 0.5, y: 3.6 },
  lashes: true,
  cheeks: 0.7,
  nose: { r: 1.2 },
  hat: { style: 'pintor', color: '#fff8e8' },
  body: { wide: 0.92, girth: 0.94, shoulders: 0.9 },
  top: { kind: 'remera', color: REMERA, sleeve: 'corta', long: 1, paint: mameluco, sleevePaint: (x, y) => (Math.sin(y * 2.1) > 0.25 ? rgb(RAYA) : rgb(REMERA)) },
  bottom: { kind: 'largo', color: JEAN },
  shoes: { kind: 'zapatilla', color: '#ffcf2e', sole: '#ffffff', accent: '#e8443a' },
  details: (S) => ROPA.bolsillo(S, 6.4, 0, '#5a8ccc', [1.7, 2]),
};

const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.4, -1, 0.7 * s] });
/** Lo que se avanza en una vuelta del paso (u), en ocho cuadros. */
export const VUELTA = 34;
const LLEVA = { arms: [brazo(7.6, 8.4, 5.4, 1), { swing: 0.12, out: 0.16, bend: 0.2 }], grips: [true, false], face: { mouth: 'sonrisa', brows: 0.3 } };
const paso = (i) => {
  const p = caminar(i / 8, { distance: VUELTA / 0.8, lift: 3.2, lean: 0.1, turn: 0.42, wide: 2.1 });
  return { ...p, ...LLEVA, arms: [LLEVA.arms[0], p.arms[1]] };
};

/** De espaldas, contra la pared. */
const TURN = -1.2;
const deEspaldas = ({ feet = [[0, 0], [0, 0]], arms, high, look = -0.7, roll = 0, face = {} }) => {
  const [fx, fz] = [Math.cos(TURN), Math.sin(TURN)];
  const [lx, lz] = [-Math.sin(TURN), Math.cos(TURN)];
  const pie = (s, [d, y]) => ({ x: fx * d + lx * 2.7 * s, z: fz * d + lz * 2.7 * s, y, yaw: TURN, weight: y > 0.5 ? 0 : 1, pole: [fx, 0.2, fz], pitch: y > 0.5 ? 0.1 : 0 });
  return { hip: { yaw: TURN, high }, chest: { yaw: 0.02, lean: 0.03 }, head: { yaw: look, lean: -0.08, roll }, feet: [pie(1, feet[0]), pie(-1, feet[1])], arms, grips: [true, false], face: { mouth: 'sonrisa', ...face } };
};
const { win0, win1 } = cuadros();
const EN_ALTO = (p, y) => ({ ...p, arms: [brazo(3, y, 8, 1), p.arms[1]], grips: [true, false] });

/** Cada pose, y cuánto se inclina el rodillo en esa mano (grados). */
const POSES = {
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`anda${i}`, [paso(i), 24]])),
  quieta: [con(PARADO, LLEVA), 18],
  saluda: [con(PARADO, { arms: [LLEVA.arms[0], brazo(3, 21, -9, -1)], grips: [true, false], head: { yaw: 1, lean: -0.06 }, face: { mouth: 'abierta', browUp: 0.5 } }), 18],
  pinta0: [deEspaldas({ arms: [brazo(7, 20.4, 6, 1), brazo(3, 6, -7, -1)] }), 4],
  pinta1: [deEspaldas({ arms: [brazo(7.4, 15.6, 7, 1), brazo(3, 6, -7, -1)] }), 6],
  pinta2: [deEspaldas({ arms: [brazo(7.4, 10.4, 7.6, 1), brazo(3, 6.4, -7, -1)], look: -0.6 }), 8],
  sube0: [deEspaldas({ high: 16, feet: [[2.4, 5], [2.4, 0.6]], arms: [brazo(5, 14, 6, 1), brazo(6.4, 21.4, -4.4, -1)], look: -1.2 }), 34],
  sube1: [deEspaldas({ high: 16, feet: [[2.4, 0.6], [2.4, 5]], arms: [brazo(5, 15, 6.4, 1), brazo(6.4, 16, -4.4, -1)], look: -1.2 }), 34],
  salta: [{ hip: { yaw: 0.46, lean: 0.06, high: 17.6 }, chest: { yaw: 0.02, lean: -0.02 }, head: { yaw: 0.84, lean: -0.06 }, feet: [{ x: 6, y: 5, z: 2.2, pitch: 0.1, yaw: 0.2 }, { x: -5, y: 2.4, z: -2, pitch: 0.9, yaw: 0.1 }], arms: [brazo(7, 13, 7, 1), brazo(6, 19, -8, -1)], grips: [true, false], face: { mouth: 'abierta', browUp: 0.5 } }, 12],
  moja: [{ hip: { yaw: 0.7, lean: 0.3, high: 13.4 }, chest: { lean: 0.34 }, head: { yaw: 0.9, lean: 0.2 }, feet: [{ x: 2, z: 3, yaw: 0.4 }, { x: -3, z: -2.4, yaw: 0.2 }], arms: [brazo(9.4, 6, 4, 1), brazo(3, 3, -6, -1)], grips: [true, false], face: { mouth: 'sonrisa' } }, 118],
  golpe: [{ hip: { yaw: 0.5, lean: -0.24, high: 15.4 }, chest: { yaw: 0.04, lean: 0.1 }, head: { yaw: 0.84, lean: 0.1, roll: 0.24 }, feet: [{ x: 6, y: 0.6, z: 3, pitch: -0.4 }, { x: -3, z: -2.6, yaw: 0.2 }], arms: [brazo(-6, 18, 9, 1), brazo(9, 21, -7, -1)], grips: [true, false], face: { eyes: 'mareados', mouth: 'grito', browUp: 0.9 } }, -40],
  triste: [con(PARADO, { arms: [{ swing: 0.05, out: 0.2, bend: 0.1 }, { swing: 0.05, out: 0.16, bend: 0.1 }], grips: [true, false], head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }), 165],
  gana0: [EN_ALTO(win0, 20), -6],
  gana1: [EN_ALTO(win1, 22), 8],
};

export const CUADRO = { w: 64, h: 62, cx: 30, suelo: 57 };
const TILT = 0.1;
/** Dónde queda la mano del rodillo en cada cuadro (u desde los pies: x para adelante, y para arriba) y su giro. */
export const MANOS = Object.fromEntries(
  Object.entries(POSES).map(([name, [pose, angle]]) => {
    let hand;
    muneco(PINTORA, pose, (S) => {
      hand = palma(S.arms[0]);
      return null;
    });
    return [name, [hand[0], hand[1] * Math.cos(TILT) - hand[2] * Math.sin(TILT), angle].map((v) => Math.round(v * 10) / 10)];
  }),
);
export const YO_CUADROS = Object.fromEntries(Object.entries(POSES).map(([name, [pose]]) => [name, () => muneco(PINTORA, pose)]));
/** Para el mapa y la llamada, con el rodillo en la mano. */
const conRodillo = (S) => {
  const p = palma(S.arms[0]);
  const en = (x, y) => add(p, [x, y, 1]);
  const metal = { color: '#b9bfc9', shine: 0.7, skin: 0.2, g: 'alambre' };
  return [
    roll(FLOOR, en(-1, -3), en(1.4, 4), 1.3, 1.2, { color: '#e8553a', shine: 0.4 }),
    ...[[[1.4, 4], [2.4, 7]], [[2.4, 7], [16, 8]], [[16, 8], [16, 13]], [[16, 13], [13, 13]]].map(([a, b]) => roll(FLOOR, en(...a), en(...b), 0.6, 0.6, metal)),
    roll(FLOOR, en(6.4, 13), en(13, 13), 2.7, 2.7, { color: '#e8443a', shine: 0.5, skin: 1.4 }),
  ];
};
export const RETRATO = () => muneco(PINTORA, { ...POSES.saluda[0], arms: [brazo(9, 6, 5, 1), POSES.saluda[0].arms[1]] }, conRodillo);
