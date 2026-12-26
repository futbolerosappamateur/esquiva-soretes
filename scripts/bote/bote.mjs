// El bote de La Boca con su botero, de plastilina y en volumen. Mira a la derecha; el agua está en y = 0.
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { palma } from '../gente/cosas.mjs';
import { ball, block, FLOOR, joint, muneco, rgb, roll } from '../gente/muneco.mjs';

const G = FLOOR;
const LARGO = 47;
const ANCHO = 15;
const BORDA = 12;
const MADERA = { color: '#e8b264', skin: 0.8, shine: 0.15 };

export const BOTERO = {
  k: 0.8,
  big: 1.12,
  skin: '#d99a6c',
  hair: { style: 'corto', color: '#8f8b94' },
  brows: { y: 3.5 },
  cheeks: 0.6,
  nose: { r: 1.5 },
  hat: { style: 'gorra', color: '#2f5fa8' },
  body: { wide: 1, girth: 1.04 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 1, paint: (x, y) => (Math.sin(y * 1.5) > 0.15 ? rgb('#e23c34') : rgb('#fff8ea')), sleevePaint: () => rgb('#fff8ea') },
  bottom: { kind: 'largo', color: '#3a5a8c' },
  shoes: { kind: 'zapatilla', color: '#f2c53a', sole: '#ffffff', accent: '#ffffff' },
};

/** El casco, pintado a franjas como las casas del barrio. */
const casco = () => {
  const F = joint(G, [0, BORDA, 0]);
  const largo = (x) => Math.abs(x) / LARGO;
  const sube = (x) => 5 * largo(x) ** 2.4;
  const pintura = (x, y) => {
    const v = y - sube(x) * 0.8;
    const seam = 0.35 * smooth(0.5, 0.1, Math.abs(((v + 40) % 4.4) - 2.2));
    const c = v > -2.6 ? '#f2c53a' : v > -7 ? '#2f8fc4' : '#e23c34';
    return mixColor(rgb(c), rgb('#4a2a44'), seam);
  };
  return [
    ball(F, [0, 0, 0], [LARGO, 23, ANCHO], {
      color: pintura,
      shine: 0.35,
      skin: 0.6,
      cut: (x, y, z) => Math.min(sube(x) - y, y + BORDA + 1.4, (Math.hypot(x / (LARGO - 3.4), y / 20, z / (ANCHO - 2.6)) - 1) * (ANCHO - 2.6)),
    }),
    // El piso de adentro, y los bancos.
    block(G, [0, 2, 0], [27, 1, 7.4], 0.8, { ...MADERA, color: '#c98444' }),
    ...[-27, -8, 24].map((x) => block(G, [x, 8.4, 0], [3.6, 1, x === -8 ? 10.6 : 8], 0.6, MADERA)),
  ];
};

/** El remo de este lado: de la mano al agua, pasando por el borde. */
const remo = (hand, blade) => {
  const d = blade.map((v, i) => v - hand[i]);
  const at = (t) => hand.map((v, i) => v + d[i] * t);
  return [
    roll(G, at(-0.12), at(0.8), 0.85, 0.85, { color: '#e8b264', skin: 0.4 }),
    roll(G, at(0.78), at(1.08), 1.4, 2.6, { color: '#e23c34', skin: 0.4, shine: 0.3 }),
  ];
};

const sentado = (lean, arms, face, extra = {}) => ({
  hip: { x: -8, high: 12.5, lean: 0 },
  chest: { lean },
  head: { yaw: 0.35, lean: -lean * 0.6 },
  feet: [{ x: 8, y: 4, z: 4, pitch: -0.3, weight: 0, pole: [0.4, 1, 0.1] }, { x: 8, y: 4, z: -4, pitch: -0.3, weight: 0, pole: [0.4, 1, -0.1] }],
  arms,
  grips: [true, true],
  face: { mouth: 'sonrisa', ...face },
  ...extra,
});
const brazos = (x, y) => [{ hand: [x, y, 6.4], pole: [-0.4, -1, 0.7] }, { hand: [x, y, -6.4], pole: [-0.4, -1, -0.7] }];

/** Una remada: [cuánto se inclina, mano (x, y), pala]. */
const REMADA = [
  [0.26, [14, 9], [-14, -3, 36]],
  [0.02, [10, 8], [4, -4, 38]],
  [-0.2, [6, 9], [24, -3, 36]],
  [0.04, [10, 6], [5, 9, 38]],
];
const rema = (i, face) => {
  const [lean, [hx, hy], blade] = REMADA[i];
  return [casco(), muneco(BOTERO, sentado(lean, brazos(hx, hy), face), (S) => remo(palma(S.arms[0]), blade))];
};

export const CUADROS = {
  rema0: () => rema(0),
  rema1: () => rema(1),
  rema2: () => rema(2, { mouth: 'abierta' }),
  rema3: () => rema(3),
  festeja: () => [casco(), muneco(BOTERO, sentado(-0.08, [{ hand: [5, 24, 9], pole: [0, -0.4, 1] }, { hand: [5, 24, -9], pole: [0, -0.4, -1] }], { mouth: 'abierta', browUp: 0.7 }))],
  golpe: () => [casco(), muneco(BOTERO, sentado(-0.3, [{ hand: [3, 21, 13], pole: [0, -0.4, 1] }, { hand: [8, 20, -11], pole: [0, -0.4, -1] }], { mouth: 'abierta', browUp: 1 }))],
  // Panza arriba, con el botero agarrado a un costado.
  volcado: () => {
    const F = joint(G, [6, 1, 0], { roll: Math.PI });
    return [
      ball(F, [0, 0, 0], [LARGO, 15, ANCHO], { color: (x, y) => (y > -4 ? rgb('#2f8fc4') : rgb('#e23c34')), shine: 0.5, skin: 0.6, cut: (x, y) => 1 - y }),
      block(F, [0, -15, 0], [30, 1.2, 1], 0.6, { color: '#f2c53a', skin: 0.4 }),
      muneco(BOTERO, { ...sentado(0.2, [{ hand: [8, 15, 6], pole: [0.3, -0.4, 1] }, { hand: [9, 14, -6], pole: [0.3, -0.4, -1] }], { mouth: 'abierta', browUp: 1 }), hip: { x: -47, high: -11, lean: 0 }, feet: [{ x: -43, y: -24, z: 4, weight: 0 }, { x: -43, y: -24, z: -4, weight: 0 }] }).flat(9).filter((p) => p && p.c[1] > 1),
    ];
  },
};
