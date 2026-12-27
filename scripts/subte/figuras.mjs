// Quien corre por los techos del último subte, y el maquinista que se durmió, de plastilina.
import { add, ball, block, drum, FLOOR, joint, muneco, PARADO, rgb, roll, ROPA } from '../gente/muneco.mjs';
import { con, correr } from '../gente/poses.mjs';

const AMARILLO = '#ffc72e';
const NARANJA = '#f2662e';
const PLATA = '#e6ecf2';

/** El casco de obra, con su linternita y la correa bien ajustada. */
const casco = (S) => {
  const H = S.head;
  return [
    ball(H, [-0.5, 2.4, 0], [8.7, 8.3, 8.4], { color: AMARILLO, cut: (x, y) => y - 1.9, shine: 0.6, skin: 0.4 }),
    drum(joint(H, [0.2, 4.4, 0], { lean: 0.06 }), [0, 0, 0], [9.9, 9], 0.45, 0.4, { color: AMARILLO, shine: 0.5, skin: 0.4 }),
    roll(H, [-7, 7.4, 0], [5.4, 9.2, 0], 1.1, 1, { color: '#ffdb6a', g: 'nervio', skin: 0.3 }),
    drum(joint(H, [8.2, 7, 0], { lean: Math.PI / 2 - 0.2 }), [0, 0, 0], 2, 0.9, 0.4, { color: '#4a4654', skin: 0.2 }),
    ball(H, [9.2, 7.2, 0], [0.8, 1.5, 1.5], { color: '#fff6c8', glow: 0.7, shine: 0.8, skin: 0 }),
    ...[1, -1].map((s) => roll(H, [0.6, 3.6, s * 7.3], [2.6, -7, s * 2.4], 0.5, 0.5, { color: '#4a4654', skin: 0.2, g: 'correa' })),
  ];
};
const YO = {
  k: 0.76,
  big: 1.1,
  skin: '#f0bd96',
  hair: { style: 'corto', color: '#e0833a' },
  brows: { r: 0.5, y: 3.7 },
  cheeks: 1,
  nose: { r: 1.15 },
  body: { wide: 0.95, girth: 0.95 },
  top: {
    kind: 'remera', color: NARANJA, sleeve: 'larga', sleeveColor: '#3f7fc2', cuff: '#2f66a4',
    // El chaleco, con sus franjas que brillan.
    paint: (x, y, z) => (Math.abs(y - 3.4) < 1 || (y > 3.4 && Math.abs(Math.abs(z) - 3) < 0.9) ? rgb(PLATA) : rgb(NARANJA)),
  },
  bottom: { kind: 'largo', color: '#3b4a78' },
  shoes: { kind: 'zapatilla', color: '#f4f1ea', sole: '#6fd0a0', accent: '#6fd0a0' },
  details: (S) => [ROPA.cinto(S, 1.4, '#4a4654', '#ffd23f')],
};
const yo = (pose) => () => muneco(YO, pose, casco);

export const CORRE = 8;
export const PECHO_A_TIERRA = 4;
/** Cuerpo a tierra: avanza con los codos. */
const abajo = (i) => {
  const s = Math.sin((i / PECHO_A_TIERRA) * Math.PI * 2);
  return con(PARADO, {
    hip: { yaw: 0.3, lean: 1.42, high: 5.4, x: -7 },
    chest: { yaw: 0.06 * s, lean: 0.06 },
    head: { yaw: 0.7, lean: -1.2 },
    feet: [{ x: -25 + 2.4 * s, y: 1, z: 2.6, pitch: 1.3, yaw: 0.2, weight: 0 }, { x: -25 - 2.4 * s, y: 1, z: -2.6, pitch: 1.3, yaw: 0.1, weight: 0 }],
    arms: [{ hand: [6.4, 20 + 3 * s, 6.4], pole: [0.6, -0.4, 1] }, { hand: [6.4, 20 - 3 * s, -5.4], pole: [0.6, -0.4, -1] }],
    face: { mouth: 'recta', brows: 0.4 },
  });
};
const salto = (up) => con(PARADO, {
  hip: { yaw: 0.44, lean: 0.12, high: 19 },
  head: { yaw: 0.84, lean: up ? -0.12 : 0.06 },
  feet: up ? [{ x: 6, y: 6, z: 2.2, pitch: 0.2, yaw: 0.2, weight: 0 }, { x: -6, y: 0.8, z: -2, pitch: 1, yaw: 0.1, weight: 0 }] : [{ x: 7, y: 2, z: 2.2, pitch: -0.3, yaw: 0.2, weight: 0 }, { x: -4, y: 5, z: -2, pitch: 0.8, yaw: 0.1, weight: 0 }],
  arms: [{ hand: [-7, up ? 18 : 14, 7.6], pole: [-0.8, -0.6, 0.6] }, { hand: [10, up ? 18.6 : 14.6, -5.6], pole: [0.4, -1, -0.4] }],
  face: { mouth: 'abierta', browUp: 0.5 },
});
const POSES = {
  quieto: con(PARADO, { face: { mouth: 'recta', brows: 0.3 }, arms: [{ swing: -0.3, out: 0.5, bend: 0.5 }, { swing: 0.3, out: 0.5, bend: 0.5 }] }),
  sube: salto(true),
  baja: salto(false),
  golpe: con(PARADO, { hip: { yaw: 0.44, lean: -0.5, high: 13 }, head: { yaw: 0.8, lean: -0.1 }, feet: [{ x: 9, y: 3, z: 2.6, pitch: -0.6, yaw: 0.2, weight: 0 }, { x: 5, y: 0, z: -2.4, pitch: -0.2, yaw: 0.2 }], arms: [{ hand: [5, 17, 8], pole: [-0.6, -0.4, 1] }, { hand: [-9, 9, -7], pole: [-0.6, -0.4, -1] }], face: { mouth: 'grito', eyes: 'mareados' } }),
  // Colgado del borde: el juego lo pone debajo del techo.
  cuelga: con(PARADO, { hip: { yaw: 0.4, high: 19 }, head: { yaw: 0.8, lean: -0.2 }, feet: [{ x: 1.6, y: 2, z: 2.2, pitch: 0.7, yaw: 0.2, weight: 0 }, { x: -3.6, y: 3.4, z: -2, pitch: 0.9, yaw: 0.1, weight: 0 }], arms: [{ hand: [-7.6, 23, 6.4], pole: [0.2, -1, 0.6] }, { hand: [-3, 23.6, -6], pole: [0.2, -1, -0.6] }], face: { mouth: 'grito', browUp: 0.8 } }),
  festeja: con(PARADO, { arms: [{ hand: [10.4, 19.6, 4.6], pole: [-0.2, -0.6, 1] }, { hand: [-9.4, 19, -5], pole: [-0.2, -0.6, -1] }], head: { yaw: 0.8, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.7 } }),
  triste: con(PARADO, { arms: [{ swing: 0, out: 0.2, bend: 0.2 }, { swing: 0, out: 0.2, bend: 0.2 }], head: { yaw: 0.8, lean: 0.24 }, face: { mouth: 'triste', brows: -0.5 } }),
};
export const YO_CUADROS = {
  ...Object.fromEntries(Array.from({ length: CORRE }, (_, i) => [`corre${i}`, yo(con(correr(i, { lean: 0.2 }), { face: { mouth: 'recta', brows: 0.4 } }))])),
  ...Object.fromEntries(Array.from({ length: PECHO_A_TIERRA }, (_, i) => [`abajo${i}`, yo(abajo(i))])),
  ...Object.fromEntries(Object.entries(POSES).map(([n, pose]) => [n, yo(pose)])),
};

// ================================================================== el maquinista

const MAQUINISTA = {
  k: 0.68,
  big: 1.1,
  skin: '#c98a5e',
  hair: { style: 'corto', color: '#8d8a94' },
  brows: { r: 0.6, y: 3.7, color: '#8d8a94' },
  cheeks: 0.8,
  nose: { r: 1.5 },
  body: { wide: 1.1, girth: 1.15 },
  hat: { style: 'boina', color: '#2f5f8f' },
  top: { kind: 'remera', color: '#5f93c4', sleeve: 'larga', sleeveColor: '#5f93c4', cuff: '#2f5f8f' },
  bottom: { kind: 'largo', color: '#2f3f63' },
  shoes: { kind: 'zapatilla', color: '#3a3644', sole: '#24222b', accent: '#3a3644' },
};
const sentado = (over) => () => muneco(MAQUINISTA, con(PARADO, { arms: [{ swing: 0.5, out: 0.2, bend: 0.9 }, { swing: 0.5, out: 0.2, bend: 0.9 }], ...over }));
export const MAQUINISTA_CUADROS = {
  duerme0: sentado({ head: { yaw: 0.7, lean: 0.42, roll: 0.1 }, face: { eyes: 'cerrados', mouth: 'recta' } }),
  duerme1: sentado({ chest: { lean: -0.05 }, head: { yaw: 0.7, lean: 0.3, roll: 0.08 }, face: { eyes: 'cerrados', mouth: 'abierta' } }),
  despierta: sentado({ head: { yaw: 0.7, lean: -0.08 }, face: { mouth: 'grito', browUp: 0.9 } }),
};

/** Para el mapa, el barrio y la llamada: en pleno salto, sobre un pedacito de techo. */
export const RETRATO = () => {
  const F = joint(FLOOR, [2, -7, 0], {});
  return [
    ...muneco(YO, salto(true), casco),
    block(F, [0, 0, 0], [21, 2.6, 8], 1.8, { color: '#d8434a', shine: 0.5 }),
    block(F, [0, 2.8, 0], [19.6, 0.8, 6.6], 0.7, { color: '#f4ead2', shine: 0.4 }),
    drum(joint(F, add([0, 0, 0], [-12, 4, 0]), {}), [0, 0, 0], 2.6, 0.9, 0.5, { color: '#b9bfc9', shine: 0.7 }),
  ];
};
