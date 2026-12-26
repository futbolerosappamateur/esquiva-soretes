// El limpiavidrios colgado de su silleta, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs).
// Trabaja de espaldas a quien mira, contra el edificio.
import { cordon, palma } from '../gente/cosas.mjs';
import { add, at, ball, block, drum, FLOOR, joint, muneco, PARADO, rgb, ring, roll } from '../gente/muneco.mjs';

const G = FLOOR;
const VERDE = '#1f9e8f';
const AMARILLO = '#ffc62e';
const SOGA = '#f0dfb4';
const metal = { color: '#b9bfc9', shine: 0.7, skin: 0.2 };
const K = 0.84;

export const LIMPIADOR = {
  k: K,
  big: 1.12,
  skin: '#dc9d70',
  hair: { style: 'corto', color: '#2b2320' },
  brows: { y: 3.5 },
  cheeks: 0.6,
  nose: { r: 1.35 },
  hat: { style: 'gorra', color: AMARILLO },
  body: { wide: 0.98, girth: 0.98 },
  top: { kind: 'remera', color: '#fff1d2', sleeve: 'corta', long: 1, paint: (x, y, z) => (Math.abs(Math.abs(z) - 3) < 1 || y < 6.4 ? rgb(VERDE) : rgb('#fff1d2')), sleevePaint: () => rgb('#fff1d2') },
  bottom: { kind: 'largo', color: VERDE },
  shoes: { kind: 'zapatilla', color: AMARILLO, sole: '#ffffff', accent: '#ffffff' },
};

/** El secador de goma, en la mano. */
const secador = (arm, up = [0.2, 1, 0]) => {
  const p = palma(arm);
  const n = Math.hypot(...up);
  const u = up.map((v) => v / n);
  const top = add(p, u, 9);
  return [
    roll(G, add(p, u, -3), top, 0.8, 0.8, { color: '#e8553a', skin: 0.3 }),
    roll(G, add(top, [-6.4, -0.6, 0]), add(top, [6.4, 0.6, 0]), 0.85, 0.85, metal),
    roll(G, add(top, [-6.4, 0.7, -0.5]), add(top, [6.4, 1.9, -0.5]), 0.7, 0.7, { color: '#2b2830', skin: 0.2 }),
  ];
};

/** La tabla, las sogas que la sostienen y el balde colgado al costado. `high`, a qué altura está el asiento. */
const silleta = (high, sway = 0) => [
  block(G, [0, high - 4.6, 0], [12.4, 1, 4.6], 0.6, { color: '#e8b264', skin: 0.8, g: 'tabla' }),
  ...[-1, 1].map((s) => cordon([[s * 11.4, high - 5.8, 1.6], [s * 11.6, high + 8, 1.4], [s * 8.6, high + 26, 0.6], [s * 0.8, high + 48, 0]], 0.6, { color: SOGA, g: `soga${s}`, bump: (x, y) => 0.16 * Math.sin(y * 3) }, 5)),
  ring(joint(G, [0, high + 49.4, 0], { roll: Math.PI / 2 }), [0, 0, 0], 1.7, 0.6, metal),
  // El balde, con la espuma asomando.
  ...[(() => {
    const B = joint(G, [-16.4 + sway, high - 13, 2], { lean: 0.05 + sway * 0.03 });
    return [
      cordon([[-11.6, high - 4.6, 2], [-15 + sway * 0.5, high - 5.4, 2], [-16.4 + sway, high - 7.4, 2]], 0.4, { color: SOGA, g: 'cuerda' }, 4),
      drum(B, [0, 0, 0], 4.6, 4.2, 0.8, { color: '#3f7ac2', shine: 0.4, skin: 0.4 }),
      drum(B, [0, 3.9, 0], 5, 0.6, 0.4, { color: '#6da2df', shine: 0.4 }),
      ...[[-2, 4.8, 1], [1.4, 5.2, 0.6], [3, 4.6, -1], [-0.4, 5.6, -1.4]].map(([x, y, z], i) => ball(B, [x, y, z], 1.9 - i * 0.12, { color: '#ffffff', g: 'espuma', k: 0.8, shine: 0.5, skin: 0.4 })),
    ];
  })()],
];

/**
 * Colgado. `turn` negativo = de espaldas; `reach` levanta el brazo del secador; `legs` estira las piernas contra la pared.
 */
const HIGH = 25;
const colgado = ({ turn = -1.05, look = -0.35, reach = 0, side = 0, legs = 0, face = {}, lean = 0.05, wild = false, front = false } = {}) => {
  const h = HIGH / K;
  const fwd = [Math.cos(turn), Math.sin(turn)];
  const lat = [-Math.sin(turn), Math.cos(turn)];
  const foot = (s, d, y) => ({ x: fwd[0] * d + lat[0] * 3.6 * s, z: fwd[1] * d + lat[1] * 3.6 * s, y, yaw: turn, pitch: wild ? 0.7 : -0.5, weight: 0, pole: [fwd[0], 0.9, fwd[1]] });
  const d = 9.5 + legs * 5;
  return {
    hip: { x: 0, high: h, yaw: turn, lean: -0.06 },
    chest: { lean, yaw: 0.02 },
    head: { yaw: look, lean: 0.02, roll: wild ? 0.25 : 0 },
    feet: [foot(1, d, h - 13 + legs * 6 + (wild ? 5 : 0)), foot(-1, d + (wild ? -5 : 0), h - 15.5 + legs * 6)],
    arms: [
      wild || front ? { hand: [-2, wild ? 15 : 13, 12.6], pole: [-0.4, -0.5, 1] } : { hand: [7.4, 10.6 + reach * 5.6, 6 + side], pole: [-0.3, -1, 0.9] },
      wild ? { hand: [4, 17, -11], pole: [-0.2, -0.4, -1] } : { hand: [2.4, 13.4, -8.4], pole: [-0.6, -1, -0.8] },
    ],
    grips: wild ? [true, false] : [true, true],
    face: { mouth: 'sonrisa', ...face },
  };
};
const enSoga = (opts = {}, sway = 0) => [silleta(HIGH, sway), muneco(LIMPIADOR, colgado(opts), (S) => secador(S.arms[0], opts.palo))];

const parado = (y, face) => ({ ...PARADO, hip: { yaw: 0.9 }, head: { yaw: 1.1 }, arms: [{ hand: [-2, y - 2, 12.4], pole: [-0.4, -0.5, 1] }, { hand: [3, 15, -9.4], pole: [-0.4, -0.7, -1] }], grips: [true, false], face });

/** Cada cuadro: [ancho, alto, centro, piezas]. Colgado, el asiento queda a 25 u del borde de abajo. */
export const CUADROS = {
  limpia0: [64, 92, 34, () => enSoga({ reach: 1, side: -3 })],
  limpia1: [64, 92, 34, () => enSoga({ reach: 0.55, side: 2.5 }, 0.6)],
  limpia2: [64, 92, 34, () => enSoga({ reach: 0, side: -1 }, 0.2)],
  // Patea la pared y sale para afuera; un golpe; y mirando a la cámara antes de bajar.
  patea: [64, 92, 34, () => enSoga({ legs: 1, reach: 0.7, side: 4, lean: -0.22, face: { mouth: 'abierta' } }, 2.4)],
  golpe: [64, 92, 34, () => enSoga({ turn: 0.9, look: 1.2, wild: true, lean: -0.1, face: { mouth: 'abierta', browUp: 1 } }, -2)],
  saluda: [64, 92, 34, () => enSoga({ turn: 0.9, look: 1.15, front: true, face: { mouth: 'sonrisa', browUp: 0.5 } })],
  // Abajo: festeja con el secador en alto; y sentado en el toldo cuando se corta la soga.
  festeja0: [56, 74, 28, () => muneco(LIMPIADOR, parado(16, { mouth: 'sonrisa', browUp: 0.4 }), (S) => secador(S.arms[0]))],
  festeja1: [56, 74, 28, () => muneco(LIMPIADOR, parado(19, { mouth: 'abierta', browUp: 0.8 }), (S) => secador(S.arms[0], [-0.3, 1, 0]))],
  sentado: [60, 48, 26, () => muneco(LIMPIADOR, { hip: { high: 4.8, lean: -0.18, yaw: 0.7 }, chest: { lean: 0.24 }, head: { yaw: 1, roll: 0.22, lean: 0.1 }, feet: [{ x: 13, y: 0, z: 8, pitch: -0.7, weight: 0, pole: [0.2, 1, 0.3] }, { x: 14, y: 0, z: 0, pitch: -0.7, weight: 0, pole: [0.2, 1, -0.3] }], arms: [{ hand: [-2, 1, 9], pole: [-1, 0, 0.6] }, { hand: [4, 13, -7], pole: [-0.4, -1, -0.8] }], face: { mouth: 'abierta', lids: 0.45 } }, (S) => cordon([at(S.chest, 3, 10, 0), at(S.chest, 5, 4, 5), at(S.chest, 4, -3, 7)], 0.7, { color: SOGA, g: 'cortada' }, 5))],
};
