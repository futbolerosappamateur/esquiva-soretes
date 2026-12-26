// El pibe repartidor en su moto, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs).
// La moto es inventada: ni marca ni modelo de nadie. Mira a la derecha.
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { cordon } from '../gente/cosas.mjs';
import { add, armar, at, ball, block, darker, drum, FLOOR, into, joint, lighter, muneco, PARADO, rgb, ring, roll, ROPA } from '../gente/muneco.mjs';

const G = FLOOR;
const ROJO = '#e23c34';
const CREMA = '#fff1d2';
const NEGRO = '#2b2830';
const metal = { color: '#b9bfc9', shine: 0.75, skin: 0.2 };
/** Las ruedas: dónde está el eje de cada una y el radio (u). El juego les pone encima los rayos que giran. */
export const RUEDAS = [{ x: -19, y: 9 }, { x: 21, y: 9 }];
export const RADIO = 9;

const rueda = ({ x, y }, dy = 0) => {
  const F = joint(G, [x, y + dy, 0], { roll: Math.PI / 2 });
  return [
    ring(F, [0, 0, 0], RADIO - 2, 2, { color: '#2f2b33', skin: 0.5, bump: (a, b, c) => 0.18 * Math.sin(Math.atan2(c, a) * 26) }),
    ring(F, [0, 0, 0], RADIO - 4.1, 0.6, metal),
    drum(F, [0, 0, 0], 4.8, 0.35, 0.2, { color: '#5b5866', skin: 0.2 }),
  ];
};

/** Los rayos solos (giran arriba de la rueda). */
export const rayos = () => {
  const F = joint(G, [0, 6, 0], { roll: Math.PI / 2 });
  return [
    ...[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2;
      return roll(F, [0, 0, 0], [Math.cos(a) * 4.5, 0, Math.sin(a) * 4.5], 0.75, 0.6, { ...metal, g: 'rayos', k: 0.5 });
    }),
    drum(F, [0, 0, 0], 1.5, 0.9, 0.4, { ...metal }),
  ];
};

/** La moto sin nadie. `dy` hunde la suspensión; `caja` = false, sin la caja. */
export function moto({ dy = 0, caja = true, luz = true } = {}) {
  const b = (x, y, z = 0) => [x, y + dy, z];
  const pizza = (x, y, z) => {
    if (z < 0) return rgb(ROJO);
    const [px, py] = [x + 22, y - 36.6 - dy];
    const r = Math.hypot(px, py);
    if (r > 4.9) return Math.abs(py) > 5.9 && Math.abs(py) < 6.6 ? rgb('#ffd66b') : rgb(ROJO);
    if (r > 4) return rgb('#e0a050');
    const dots = [[-1.6, 1.4], [1.7, 1.2], [0.1, -1.9], [-2, -1.4], [2.3, -1.3]];
    return Math.min(...dots.map(([u, v]) => Math.hypot(px - u, py - v))) < 0.95 ? rgb('#c9302a') : rgb('#ffd45a');
  };
  return [
    RUEDAS.map((r) => rueda(r)),
    // Horquilla, manubrio y farol.
    ...[1.9, -1.9].map((z) => roll(G, [21, 9, z], b(13.6, 30, z), 0.85, 0.85, { ...metal, g: `horq${z}` })),
    cordon([b(9.4, 34, 7.6), b(12.6, 33.6, 3.4), b(12.6, 33.6, -3.4), b(9.4, 34, -7.6)], 0.7, { ...metal, g: 'manubrio' }, 4),
    ...[7, -7].map((z) => roll(G, b(9.8, 34, z), b(8.8, 34, z + Math.sign(z) * 2.2), 1.05, 1.05, { color: NEGRO, skin: 0.3 })),
    ...[1, -1].flatMap((s) => [roll(G, b(11.4, 34, s * 5.4), b(12, 38.4, s * 6.2), 0.35, 0.35, metal), ball(G, b(12.2, 39.4, s * 6.3), [0.7, 1.8, 2], { color: '#3a3742', shine: 0.6 })]),
    ball(G, b(17.4, 29.6), [3, 3.1, 3], { color: ROJO, shine: 0.5, skin: 0.4 }),
    ball(G, b(19.4, 29.5), [1.6, 2.4, 2.4], { color: '#fff3b8', shine: 0.8, glow: luz ? 0.45 : 0, skin: 0 }),
    // Guardabarros.
    ...RUEDAS.map(({ x }, i) => {
      const F = joint(G, [x, 9, 0], { roll: Math.PI / 2 });
      return ring(F, [0, 0, 0], RADIO + 1.6, 1.15, { color: ROJO, shine: 0.45, skin: 0.4, cut: (px, py, pz) => (i ? 3 - pz - 0.35 * px : 2.4 - pz + 0.3 * px) });
    }),
    // Tanque, asiento, cachas, motor y escape.
    ball(G, b(6.6, 25.6), [6.6, 4, 3.6], { color: ROJO, g: 'chapa', k: 1.4, shine: 0.55, skin: 0.4 }),
    ball(G, b(6.9, 25.8, 3.2), [3.4, 1.5, 0.7], { color: CREMA, shine: 0.4, skin: 0.3 }),
    roll(G, b(-3, 23.6), b(-13, 25.2), 2.4, 2.1, { color: NEGRO, skin: 0.6, g: 'asiento', k: 1 }),
    roll(G, b(-4, 18.6, 1.6), b(-14, 21, 1.6), 2.2, 1.6, { color: ROJO, g: 'chapa', k: 1.4, shine: 0.45, skin: 0.4 }),
    roll(G, b(12, 26), b(5, 13), 1.3, 1.3, { color: NEGRO, g: 'cuadro', k: 0.5 }),
    roll(G, b(-3, 20), [-19, 9.4, 1.6], 1, 1, { color: NEGRO, g: 'cuadro', k: 0.5 }),
    block(G, b(2.6, 14.4), [4, 3.6, 2.6], 1.2, { color: '#8d929d', shine: 0.5, bump: (x, y) => 0.25 * Math.sin(y * 4), skin: 0.4 }),
    drum(joint(G, b(1.2, 12.4, 2.8), { roll: Math.PI / 2 }), [0, 0, 0], 2.3, 0.7, 0.4, { ...metal }),
    cordon([b(6, 13, 2.4), b(6.4, 9.4, 2.8), b(0, 7.8, 3.2), [-10, 8.6, 3.6]], 0.8, { ...metal, g: 'caño' }, 4),
    roll(G, [-10, 8.6, 3.6], [-24, 11, 3.8], 1.3, 1.65, { ...metal, g: 'caño', k: 0.4 }),
    roll(G, [-23.6, 11, 3.8], [-24.6, 11.2, 3.8], 1.1, 1.1, { color: '#25222a', skin: 0 }),
    ball(G, b(-15.6, 21.6, 3), [1.6, 1.1, 1], { color: '#ff6a4a', shine: 0.7, glow: 0.3 }),
    // La caja del reparto, con su pizza pintada.
    caja
      ? [
          ...[3, -3].map((z) => roll(G, b(-13, 21, z), b(-24, 27, z), 0.7, 0.7, { color: NEGRO, skin: 0.2 })),
          block(G, b(-22, 27.6), [6.6, 0.7, 5.6], 0.4, metal),
          block(G, b(-22, 35.8), [7.6, 7.6, 7], 1.1, { color: pizza, skin: 0.6, shine: 0.25 }),
          block(G, b(-22, 43.6), [8, 1.2, 7.4], 0.9, { color: darker(ROJO, 0.14), skin: 0.6, shine: 0.25 }),
        ]
      : null,
  ];
}

const K = 0.84;
/** El casco: rojo con una franja, y la visera levantada. */
const casco = (S) => {
  const H = S.head;
  return [
    ball(H, [-0.6, 1.1, 0], [9.3, 9.3, 9.1], {
      color: (x, y, z) => (Math.abs(z) < 1.5 ? rgb(CREMA) : rgb(ROJO)),
      cut: (x, y, z) => Math.max(-(x - 1.2 + 0.25 * Math.abs(y)), y - 3.6, -y - 9),
      shine: 0.7,
      skin: 0.3,
    }),
    block(joint(H, [7.4, 6.4, 0], { lean: 0.42 }), [0, 0, 0], [2.9, 0.5, 5.6], 0.45, { color: NEGRO, shine: 0.5, skin: 0.2 }),
    ...[1, -1].map((s) => drum(joint(H, [0.4, 3, s * 8.6], { roll: Math.PI / 2 }), [0, 0, 0], 1.3, 0.5, 0.3, { color: CREMA, skin: 0.2 })),
    ...[1, -1].map((s) => roll(H, [0.8, -4.6, s * 7.4], [3.4, -7.6, s * 2.4], 0.5, 0.5, { color: NEGRO, skin: 0.2, g: 'correa' })),
  ];
};

export const PIBE = {
  k: K,
  big: 1.1,
  skin: '#e2a57c',
  hair: { style: 'corto', color: '#3a241c' },
  brows: { y: 3.4 },
  cheeks: 0.7,
  nose: { r: 1.3 },
  body: { wide: 0.92, girth: 0.94, shoulders: 0.94 },
  top: { kind: 'campera', color: '#f2b52e', sleeve: 'larga', long: 1.2, trim: '#d9901c', cuff: '#d9901c', paint: (x, y) => (y > 5.4 && y < 7.4 ? rgb(CREMA) : rgb('#f2b52e')), sleevePaint: () => rgb('#f2b52e') },
  bottom: { kind: 'largo', color: '#3f5f94' },
  shoes: { kind: 'zapatilla', color: ROJO, sole: '#ffffff', accent: '#ffffff' },
  details: (S) => ROPA.cierre(S, CREMA),
  wears: casco,
};

const bones = { k: K, big: 1.1, wideHip: 1, shoulders: 0.94 };
/** Las manos al manubrio: se busca dónde queda para cada pose. */
const agarrado = (pose, dy = 0) => {
  const S = armar({ ...pose, arms: [{ swing: 0 }, { swing: 0 }] }, bones);
  const hand = (z) => into(S.chest, [7.2, 34.6 + dy, z]);
  return { ...pose, arms: [{ hand: hand(7.4), pole: [-0.5, -0.8, 1] }, { hand: hand(-7.4), pole: [-0.5, -0.8, -1] }], grips: [true, true] };
};
/** Sentado en la moto. `lean` lo agacha y `up` lo levanta del asiento (u). */
const montado = ({ lean = 0.16, up = 0, back = 0, dy = 0, face = {}, look = {} } = {}) =>
  agarrado(
    {
      hip: { x: -4.6 / K - back, high: (26.4 + up + dy) / K, yaw: 0.16, lean: lean * 0.5 },
      chest: { lean, yaw: 0.06 },
      head: { yaw: 0.7, lean: 0.02, ...look },
      feet: [{ x: 1.6, y: 9.4 / K, z: 5.4, yaw: 0.16, pole: [1, 0.3, 0.5] }, { x: 1.6, y: 9.4 / K, z: -5.4, yaw: 0.1, pole: [1, 0.3, -0.5] }],
      face: { mouth: 'sonrisa', ...face },
    },
    dy,
  );

const enMoto = (opts = {}) => [moto({ dy: opts.dy ?? 0 }), muneco(PIBE, montado(opts))];

/** Las cajas de pizza sobre las manos. */
const cajas = (n) => (S) => {
  const o = at(S.chest, 9.4, 6.4, 0);
  return Array.from({ length: n }, (_, i) => block({ ...G, o: add(o, [0, i * 2.3, 0]) }, [0, 0, 0], [6.6, 1, 6.2], 0.4, { color: i % 2 ? lighter('#e9c48e', 0.2) : (x, y, z) => mixColor(rgb('#f1d7a8'), rgb(ROJO), smooth(1.1, 0.9, Math.abs(z)) * (x > 6 ? 1 : 0)), skin: 0.6 }));
};
const parado = (face, y = 6) => ({ ...PARADO, arms: [{ hand: [7.4, y, 4.6], pole: [-0.7, -1, 0.7] }, { hand: [7.4, y, -4.6], pole: [-0.7, -1, -0.7] }], grips: [false, false], face });

/** Cada cuadro: [ancho, alto, centro, piezas]. */
export const CUADROS = {
  anda0: [84, 76, 42, () => enMoto()],
  anda1: [84, 76, 42, () => enMoto({ dy: -0.7, up: 0.3 })],
  // Acelera agachado, frena echado para atrás y salta parado en los pedalines.
  acelera: [84, 76, 42, () => enMoto({ lean: 0.5, face: { mouth: 'sonrisa', brows: 0.3 } })],
  frena: [84, 76, 42, () => enMoto({ lean: -0.02, back: 1.4, dy: -1, face: { mouth: 'abierta', browUp: 0.6 } })],
  salta: [84, 80, 42, () => enMoto({ lean: 0.3, up: 5, back: 1, face: { mouth: 'abierta', browUp: 0.5 } })],
  patina: [84, 76, 42, () => enMoto({ lean: 0.04, face: { mouth: 'abierta', browUp: 1 }, look: { roll: 0.2 } })],
  sola: [84, 56, 42, () => moto({ caja: true, luz: false })],
  // Volando por el aire, y sentado en el piso viendo estrellitas.
  vuela: [60, 60, 30, () => muneco(PIBE, { hip: { high: 24, lean: 1.1, yaw: 0.4 }, chest: { lean: 0.1 }, head: { yaw: 0.7, lean: 0.2 }, feet: [{ x: -14, y: 24, z: 4, pitch: 1.2, weight: 0 }, { x: -12, y: 17, z: -4, pitch: 1.2, weight: 0 }], arms: [{ hand: [5, 21, 7], pole: [0, 0, 1] }, { hand: [8, 20, -6], pole: [0, 0, -1] }], face: { mouth: 'abierta', browUp: 1 } })],
  sentado: [56, 46, 24, () => muneco(PIBE, { hip: { high: 4.6, lean: -0.18, yaw: 0.5 }, chest: { lean: 0.28 }, head: { yaw: 0.8, roll: 0.22, lean: 0.1 }, feet: [{ x: 14, y: 0, z: 6, pitch: -0.7, weight: 0, pole: [0.2, 1, 0.3] }, { x: 13, y: 0, z: -1, pitch: -0.7, weight: 0, pole: [0.2, 1, -0.3] }], arms: [{ hand: [-2, 1, 9], pole: [-1, 0, 0.6] }, { hand: [4, 13, -7], pole: [-0.4, -1, -0.8] }], face: { mouth: 'abierta', lids: 0.45 } })],
  entrega0: [52, 62, 24, () => muneco(PIBE, parado({ mouth: 'sonrisa', browUp: 0.3 }), cajas(3))],
  entrega1: [52, 62, 24, () => muneco(PIBE, parado({ mouth: 'sonrisa', browUp: 0.7 }, 7.4), cajas(3))],
};
