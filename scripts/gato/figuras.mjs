// Quien trepa y el gato Michifuz, de plastilina y en volumen (ver scripts/gente/muneco.mjs).
import { ball, FLOOR, joint, muneco, PARADO, rgb, roll } from '../gente/muneco.mjs';
import { con, correr, cuadros } from '../gente/poses.mjs';
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { PIBE } from '../moto/repartidor.mjs';

const YO = {
  ...PIBE,
  wears: null,
  gloves: null,
  details: null,
  skin: '#8f5a3c',
  hat: null,
  hair: { style: 'rulos', color: '#2a1c20', r: 1.5, count: 90 },
  top: { kind: 'remera', color: '#8a5fd0', sleeve: 'corta', long: 1, paint: (x, y) => (Math.abs(y - 8) < 1.3 ? rgb('#fff1d2') : rgb('#8a5fd0')), sleevePaint: () => rgb('#8a5fd0') },
  bottom: { kind: 'corto', color: '#f2a03a', long: 0.8 },
  socks: { color: '#ffffff', tall: 4.4 },
  shoes: { kind: 'zapatilla', color: '#2f9ed0', sole: '#ffffff', accent: '#ffffff' },
};
const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.3, -1, 0.5 * s] });
const { win0, win1 } = cuadros();
const POSES = {
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`corre${i}`, con(correr(i, { distance: 62, lean: 0.24 }), { face: { brows: 0.3, mouth: 'abierta' } })])),
  quieto: con(PARADO, { head: { yaw: 0.8, lean: -0.2 }, face: { mouth: 'sonrisa', brows: 0.4 } }),
  /** Subiendo: los brazos buscan de dónde agarrarse. */
  sube: {
    hip: { yaw: 0.46, lean: 0.04, high: 18 },
    chest: { yaw: 0.02, lean: -0.06 },
    head: { yaw: 0.8, lean: -0.28 },
    feet: [{ x: 5, y: 6, z: 2.2, pitch: 0.4, yaw: 0.2 }, { x: -5, y: 0.4, z: -2, pitch: 1.05, yaw: 0.1 }],
    arms: [brazo(4, 27, 6.4, 1), brazo(9, 25, -6, -1)],
    face: { mouth: 'abierta', browUp: 0.5 },
  },
  baja: {
    hip: { yaw: 0.46, lean: 0.08, high: 18.4 },
    chest: { yaw: 0.02, lean: 0.06 },
    head: { yaw: 0.84, lean: 0.16 },
    feet: [{ x: 5, y: 0.4, z: 2.3, pitch: -0.16, yaw: 0.2 }, { x: -4, y: 3, z: -2, pitch: 0.7, yaw: 0.1 }],
    arms: [brazo(-9, 18, 8, 1), brazo(11, 18, -7, -1)],
    face: { mouth: 'o', gaze: [0, -0.4], browUp: 0.4 },
  },
  golpe: {
    hip: { yaw: 0.5, lean: -0.24, high: 15.4 },
    chest: { yaw: 0.04, lean: 0.1 },
    head: { yaw: 0.84, lean: 0.1, roll: 0.24 },
    feet: [{ x: 6, y: 0.6, z: 3, pitch: -0.4 }, { x: -3, z: -2.6, yaw: 0.2 }],
    arms: [brazo(-8, 20, 8, 1), brazo(9, 21, -7, -1)],
    face: { eyes: 'mareados', mouth: 'grito', browUp: 0.9 },
  },
  triste: con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }),
  gana0: win0,
  gana1: win1,
};
export const YO_CUADROS = Object.fromEntries(Object.entries(POSES).map(([n, pose]) => [n, () => muneco(YO, pose)]));

const [NARANJA, OSCURO, CREMA] = ['#f79a3a', '#d9702a', '#fff0d8'].map(rgb);
/** Michifuz, sentado. `cola` la mueve y `maulla` le abre la boca. */
export const gato = ({ cola = 0, maulla = false, x = 0 } = {}) => {
  const F = joint(FLOOR, [x, 0, 0], { yaw: 0.85 });
  const rayas = (f) => (x, y, z) => mixColor(NARANJA, OSCURO, smooth(0.35, 0.7, Math.sin(f === 'y' ? y * 1.7 + 1 : x * 1.5 + 2)) * smooth(-1, -2.4, x - 1 + Math.abs(z) * 0.1));
  const H = joint(F, [3, 15.4, 0], { lean: maulla ? -0.3 : 0 });
  return [
    ball(F, [-1, 6, 0], [5.6, 6.4, 5], { color: rayas('y'), g: 'gato', k: 2 }),
    ball(F, [2.4, 8.6, 0], [3.8, 5, 3.8], { color: CREMA, g: 'gato', k: 2 }),
    ...[1, -1].flatMap((s) => [roll(F, [4, 7, s * 2.2], [5.2, 1.1, s * 2.4], 1.7, 1.5, { color: NARANJA, g: 'gato', k: 0.8 }), ball(F, [6, 1.1, s * 2.4], [1.9, 1.1, 1.5], { color: CREMA }), ball(F, [-1.4, 2.6, s * 4], [4, 2.8, 2], { color: NARANJA, g: 'gato', k: 1 })]),
    roll(F, [-5.4, 2, 1], [-10.6, 4 + cola, 3], 1.7, 1.6, { color: OSCURO, g: 'cola', k: 1 }),
    roll(F, [-10.6, 4 + cola, 3], [-11, 10 + cola * 1.6, 3 + cola], 1.6, 1.3, { color: NARANJA, g: 'cola', k: 1 }),
    ball(H, [0, 0, 0], [5.6, 5, 5.8], { color: rayas('x'), g: 'cara', k: 1.4 }),
    ball(H, [4.2, -1.6, 0], [2.2, 1.9, 2.8], { color: CREMA, g: 'cara', k: 1 }),
    ball(H, [6.2, -0.6, 0], [0.8, 0.7, 0.9], { color: '#e8607a', shine: 0.6 }),
    maulla ? ball(H, [5.4, -3, 0], [1.4, 1.5, 1.4], { color: '#a8304a', skin: 0.1 }) : null,
    ...[1, -1].flatMap((s) => [
      roll(H, [-0.4, 3, s * 3.2], [0, 7.6, s * 4.4], 2.2, 0.6, { color: NARANJA, g: 'cara', k: 0.8 }),
      roll(H, [0.8, 3.8, s * 3.3], [0.9, 6.6, s * 4.1], 1, 0.4, { color: '#f7a8a8', skin: 0.2 }),
      ball(H, [4.4, 1.1, s * 2.7], [1.3, 1.8, 1.6], { color: '#fff7c8', shine: 0.5, skin: 0.1 }),
      ball(H, [5.4, 1.1, s * 2.6], [0.7, 1.4, 0.8], { color: '#2f7a4a', shine: 0.8, skin: 0 }),
      ball(H, [5.9, 1.1, s * 2.5], [0.4, 1, 0.4], { color: '#1c1826', skin: 0 }),
    ]),
  ];
};
