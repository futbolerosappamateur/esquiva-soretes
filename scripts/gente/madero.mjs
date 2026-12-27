// La gente que sólo anda por Puerto Madero: el capitán del catalejo, la marinera con su soga, el
// de la grúa, la remadora, la que mira pájaros y el nene del barquito. Todos inventados.
import { anda } from './boca.mjs';
import { cordon, mochila, palma } from './cosas.mjs';
import { add, ball, block, darker, drum, FLOOR, joint, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, MARINO, ROJO] = ['#e8b84a', '#dfe5ee', '#24476e', '#d8432f'];
/** Algo que se tiene en una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
/** Rayas de marinero. */
const rayas = (a, b, paso = 2.6) => (x, y) => ((((y / paso) % 1) + 1) % 1 < 0.42 ? rgb(b) : rgb(a));

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El catalejo, de tres tramos, apuntando al río. */
function catalejo(S) {
  const F = enMano(S, 0, [0, 1, 0], { lean: -Math.PI / 2 + 0.28 });
  return [
    drum(F, [0, -2.4, 0], [1.25, 1.25], 2.6, 0.3, { color: '#a8603a', skin: 0.3, shine: 0.4 }),
    drum(F, [0, 2.4, 0], [1.6, 1.6], 2.4, 0.3, { color: '#a8603a', skin: 0.3, shine: 0.4 }),
    drum(F, [0, 6.6, 0], [2, 2], 2, 0.3, { color: '#a8603a', skin: 0.3, shine: 0.4 }),
    ...[[-5, 1.45], [0, 1.75], [4.7, 2.15], [8.7, 2.3]].map(([y, r]) => drum(F, [0, y, 0], [r, r], 0.5, 0.2, { color: ORO, skin: 0.1, shine: 0.8 })),
    drum(F, [0, 9.2, 0], [1.8, 1.8], 0.15, 0.1, { color: '#bfe6f4', skin: 0, shine: 1 }),
  ];
}

/** El rollo de soga, a upa, con la punta que cuelga. */
function rollo(S, sway = 0) {
  const F = joint(S.chest, [8, 1.4, 0], { yaw: 0.5, lean: 0.04 * sway });
  const L = joint(F, [0, 0, 0], { lean: Math.PI / 2 });
  return [
    ...[-1.7, 0, 1.7].map((y, i) => ring(L, [0.2 * i, y, 0], [4.7, 5.4], 1.15, { color: i % 2 ? '#e2c68a' : '#f2dca6', bump: (x, _, z) => 0.24 * Math.sin(Math.atan2(z, x) * 26), skin: 0.4 })),
    roll(F, [2.6, 5.6, 0], [2.6, 2.8, 0], 1.5, 1.5, { color: ROJO, skin: 0.4 }),
    roll(F, [2.4, -4.4, 2.4], [2.4, -9.6, 2.6 + 0.8 * sway], 0.95, 0.9, { color: '#f2dca6', bump: (x, y) => 0.2 * Math.sin(y * 4), skin: 0.4, g: 'punta', k: 0.2 }),
    ball(F, [2.4, -10.4, 2.7 + 0.9 * sway], [1.3, 1.1, 1.3], { color: ROJO, skin: 0.4 }),
  ];
}

/** El control de la grúa, colgado, con sus palancas y botones. */
export function control(S) {
  const F = joint(S.chest, [7.6, 0.4, 0], { lean: -0.35 });
  return [
    block(F, [0, 0, 0], [2.6, 1.9, 4.6], 0.7, { color: '#3a4152', skin: 0.4, shine: 0.3 }),
    block(F, [0, 1.7, 0], [2.3, 0.4, 4.2], 0.3, { color: '#f2b62e', skin: 0.3 }),
    ...[[-2.4, ROJO], [2.4, '#3f9a6a']].map(([z, color]) => [roll(F, [0, 2, z], [0.5, 4.4, z], 0.42, 0.4, { color: PLATA, shine: 0.7, skin: 0 }), ball(F, [0.6, 5, z], 1.05, { color, shine: 0.6, skin: 0.1 })]),
    ...[-0.9, 0.9].map((z) => ball(F, [1, 2.1, z], [0.6, 0.5, 0.6], { color: z > 0 ? '#ffffff' : '#5fb0e0', shine: 0.5, skin: 0.1 })),
    ...[1, -1].map((s) => cordon([joint(F, [-0.6, 1.4, s * 4.4]).o, S.over(8, s * 3, 0.4).o, S.over(12.4, s * 2.6, 0.45).o], 0.45 * S.k, { color: '#2b2f3c', g: `tira${s}` }, 5)),
  ];
}

/** El remo, al hombro: la pala bien arriba. */
function remo(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.42 + 0.02 * sway });
  return [
    roll(F, [0, -9, 0], [0, 27, 0], 0.72, 0.66, { color: '#e6bd80', skin: 0.4, shine: 0.3 }),
    roll(F, [0, -10.4, 0], [0, -6.6, 0], 1, 1, { color: ROJO, skin: 0.3 }),
    block(F, [0, 32, 0], [2.7, 6.2, 0.6], 0.6, { color: (x, y) => (Math.abs(y - 1.4) < 1.2 ? rgb('#ffffff') : rgb('#2f8fb0')), skin: 0.4, shine: 0.4 }),
  ];
}

/** Los largavistas, y el pajarito que justo se le posó en el sombrero. */
function largavistas(S) {
  const F = enMano(S, 0, [0.4, 1.4, -2.6], { lean: -Math.PI / 2 });
  return [
    ...[1.7, -1.7].flatMap((z) => [
      drum(F, [0, 0, z], [1.5, 1.5], 2.2, 0.3, { color: '#3a4152', skin: 0.3, shine: 0.3 }),
      drum(F, [0, 2.6, z], [1.75, 1.75], 0.6, 0.2, { color: '#5a6478', skin: 0.2, shine: 0.3 }),
      drum(F, [0, 3.2, z], [1.35, 1.35], 0.15, 0.1, { color: '#bfe6f4', skin: 0, shine: 1 }),
    ]),
    block(F, [0, 0, 0], [0.7, 1.2, 1.2], 0.4, { color: '#2b3040', skin: 0.3 }),
  ];
}
function pajarito(S, sway = 0) {
  const F = joint(S.head, [0.4, 10, 0], { lean: 0.05 * sway });
  return [
    ball(F, [0, 0.6, 0], [2.7, 2, 1.9], { color: '#e8566a', skin: 0.5, g: 'pajaro', k: 0.8 }),
    ball(F, [2, 2.7, 0], 1.6, { color: '#e8566a', skin: 0.4, g: 'pajaro', k: 0.8 }),
    ball(F, [1, 0, 0], [1.8, 1.3, 1.6], { color: '#fff0dc', skin: 0.4 }),
    ball(F, [-0.6, 1, 1.5], [1.9, 1.1, 0.6], { color: darker('#e8566a', 0.25), skin: 0.4 }),
    roll(F, [-2, 0.8, 0], [-5, 1.6, 0], 0.9, 0.6, { color: darker('#e8566a', 0.25), skin: 0.4 }),
    roll(F, [3.2, 2.6, 0], [4.8, 2.3, 0], 0.55, 0.15, { color: '#f2a22e', skin: 0 }),
    ...[1, -1].map((s) => ball(F, [2.8, 3.1, 1 * s], 0.36, { color: '#241c20', shine: 0.9, skin: 0 })),
  ];
}

/** El barquito a vela, abrazado contra la panza. */
function barquito(S, sway = 0) {
  const F = joint(S.chest, [10.4, 3.2, 0], { lean: 0.05 * sway });
  const lona = (x0, x1, y1, color, g) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const t = i / 6; const y = 2.4 + t * (y1 - 2.4); return roll(F, [x0, y, 0], [x0 + (x1 - x0) * (1 - t) + 0.01, y, 0], 0.95, 0.85, { color, skin: 0.4, g, k: 0.5 }); });
  return [
    ball(F, [0, -0.6, 0], [6.4, 2.6, 2.6], { color: ROJO, skin: 0.4, shine: 0.4, cut: (x, y) => 0.9 - y }),
    block(F, [0, 0.5, 0], [6, 0.5, 2.3], 0.4, { color: '#ffffff', skin: 0.3 }),
    roll(F, [0, 0.6, 0], [0, 15, 0], 0.5, 0.42, { color: '#d9a868', skin: 0.3 }),
    ...lona(-0.9, -5, 12.6, '#ffffff', 'mayor'), ...lona(0.9, 5, 10.6, '#ffd23f', 'foque'),
    ball(F, [-0.9, 15.4, 0], [1.4, 0.8, 0.4], { color: '#2f8fb0', skin: 0.2 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El capitán: barba blanca, gorra y botones dorados. */
const CAPITAN = {
  k: 1.03,
  skin: '#e8a884',
  cheeks: 1.2,
  hair: { style: 'corto', color: '#f2f0ea' },
  brows: { color: '#e4e0d8', r: 0.8, y: 3.7 },
  mustache: { color: '#f2f0ea', w: 4, r: 1.1 },
  nose: { r: 1.6 },
  hat: { style: 'plato', color: '#ffffff', band: MARINO, badge: ORO },
  body: { belly: 1.4, wide: 1.06 },
  top: { kind: 'camisa', color: MARINO, sleeve: 'larga', long: 2.4, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#f4efe2' },
  shoes: { kind: 'zapato', color: '#2b2f3c', sole: '#1c1e28' },
  details: (S) => [ROPA.botones(S, ORO, 3, 2, 9.6, 1.9), ROPA.botones(S, ORO, 3, 2, 9.6, -1.9), ROPA.cuello(S, '#ffffff')],
  wears: (S) => [
    // La barba, redonda.
    ...[[3.6, -4.6, 0, 3.4], [2.6, -3.6, 3, 2.7], [2.6, -3.6, -3, 2.7], [1, -2.2, 5, 2.1], [1, -2.2, -5, 2.1]].map(([x, y, z, r]) => ball(S.head, [x, y, z], [r, r * 0.95, r], { color: '#f2f0ea', skin: 1.1, g: 'barba', k: 1.2 })),
  ],
};

/** La marinera: rayas, gorrita de lana y botas amarillas. */
const MARINERA = {
  k: 0.99,
  skin: '#8f5a3e',
  hair: { style: 'rulos', color: '#241a1c', r: 1.5, count: 90 },
  brows: { r: 0.5, y: 3.9 },
  lashes: true,
  lips: '#c94a5a',
  cheeks: 0.8,
  nose: { r: 1.3 },
  hat: { style: 'lana', color: ROJO },
  body: { bust: 0.8, wide: 0.97 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'larga', long: 1.6, trim: MARINO, cuff: MARINO, paint: rayas('#ffffff', '#2f5f96'), sleevePaint: rayas('#ffffff', '#2f5f96') },
  bottom: { kind: 'largo', color: '#3a5a86' },
  shoes: { kind: 'zapato', color: '#f2c23a', sole: '#ffffff' },
};

/** El de la grúa: casco, chaleco que brilla y el control colgado. */
const GRUISTA = {
  k: 1.04,
  skin: '#c98a60',
  hair: { style: 'corto', color: '#2b1f1b' },
  brows: { r: 0.7, y: 3.6 },
  stubble: 0.4,
  nose: { r: 1.5 },
  hat: { style: 'gorra', color: '#ffffff', visor: '#e4e8ee' },
  body: { wide: 1.08, belly: 0.8 },
  top: { kind: 'remera', color: '#ff8a2e', sleeve: 'corta', long: 1.8, trim: '#3f6f9a', cuff: '#3f6f9a', paint: (x, y, z) => (Math.abs(y - 3) < 1 || Math.abs(y - 7.6) < 1 ? rgb('#f4f8c0') : Math.abs(z) < 0.5 && x > 0 ? rgb('#c9601e') : rgb('#ff8a2e')), sleevePaint: () => rgb('#3f6f9a') },
  bottom: { kind: 'largo', color: '#4a5a78' },
  shoes: { kind: 'zapato', color: '#d9a94a', sole: '#5a4a34' },
};

/** La remadora: musculosa celeste, vincha y el remo al hombro. */
const REMADORA = {
  k: 1,
  skin: '#e2a67c',
  hair: { style: 'colita', color: '#8a4a2a', tie: '#ffffff' },
  brows: { color: '#6a3a22', r: 0.45, y: 4 },
  lashes: true,
  cheeks: 1,
  nose: { r: 1.15 },
  hat: { style: 'vincha', color: '#ffffff' },
  body: { bust: 0.7, wide: 0.97, shoulders: 1.04 },
  top: { kind: 'remera', color: '#3fa8c8', sleeve: 'corta', long: 1, trim: '#ffffff', cuff: '#ffffff', paint: (x, y) => (Math.abs(y - 7) < 1.3 ? rgb('#ffffff') : rgb('#3fa8c8')), sleevePaint: () => rgb('#3fa8c8') },
  bottom: { kind: 'calza', color: MARINO },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#e8566a', accent: '#e8566a' },
};

/** La que mira pájaros en la reserva: sombrero, chaleco con bolsillos y mochila. */
const PAJARERA = {
  k: 0.96,
  skin: '#f2c2a2',
  hair: { style: 'melena', color: '#d9d4cc', low: -2.4 },
  brows: { color: '#b8b0a8', r: 0.45, y: 4 },
  lips: '#d9606a',
  cheeks: 1,
  nose: { r: 1.25 },
  hat: { style: 'ala', color: '#8fae6a', band: '#f2c23a', brim: 4, tall: 4.6, weave: false },
  body: { bust: 0.8, belly: 0.4 },
  top: { kind: 'camisa', color: '#fff3dc', sleeve: 'larga', long: 1.6, trim: '#5f8a5a', cuff: '#fff3dc', paint: (x, y, z) => (Math.abs(z) > 1.7 || x < 0 ? rgb('#6f9a62') : rgb('#fff3dc')), sleevePaint: () => rgb('#fff3dc') },
  bottom: { kind: 'largo', color: '#d9c49a' },
  shoes: { kind: 'zapatilla', color: '#5f8a5a', sole: '#ffffff', accent: '#f2c23a' },
  details: (S) => [ROPA.bolsillo(S, 3.4, 3.2, '#5a8450'), ROPA.bolsillo(S, 3.4, -3.2, '#5a8450')],
  wears: (S) => mochila(S, { color: '#f2a23a' }),
};

/** El nene del barquito, listo para largarlo en el dique. */
const NENE = {
  k: 0.74,
  big: 1.15,
  skin: '#f0bc98',
  hair: { style: 'rulos', color: '#d98a3a', r: 1.3, count: 80 },
  brows: { color: '#b56a2a', r: 0.5, y: 3.6 },
  cheeks: 1.3,
  nose: { r: 1.1 },
  body: { wide: 0.92, girth: 0.94 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 1.4, trim: ROJO, cuff: ROJO, paint: rayas('#ffffff', '#e8566a', 3), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'corto', color: '#3f6fb0', long: 0.9 },
  socks: { color: '#ffd23f', tall: 4 },
  shoes: { kind: 'zapatilla', color: '#2f8fb0', sole: '#ffffff', accent: '#ffffff' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const abrazando = (y, face, x = 7.4) => (p, dy = 0) => ({ ...p, arms: [{ hand: [x, y + dy, 5], pole: [-0.7, -1, 0.7] }, { hand: [x, y + dy, -5], pole: [-0.7, -1, -0.7] }], grips: [false, false], face });
const unaMano = (hand, pole, face, head = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [hand[0], hand[1] + dy, hand[2]], pole }, p.arms[1]], grips: [true, false], face, head: { ...p.head, lean: head } });

export const MADERO = {
  capitan: anda(CAPITAN, 21, [56, 62], 20, unaMano([8.6, 8.4, 5], [-0.6, -1, 0.7], { mouth: 'sonrisa', brows: 0.2 }, -0.05), (S) => catalejo(S)),
  marinera: anda(MARINERA, 22, [50, 62], 20, abrazando(1, { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => rollo(S, mece(f))),
  gruista: anda(GRUISTA, 21, [50, 62], 20, abrazando(1.4, { mouth: 'recta', browUp: 0.2 }, 7), (S) => control(S)),
  remadora: anda(REMADORA, 24, [60, 84], 28, unaMano([6.4, 9.6, 5.6], [-0.4, -1, 0.8], { mouth: 'sonrisa', browUp: 0.2 }), (S, f) => remo(S, mece(f))),
  pajarera: anda(PAJARERA, 19, [54, 72], 22, unaMano([8, 9, 3.6], [-0.4, -1, 0.8], { mouth: 'abierta', browUp: 0.5, gaze: [0.2, 0.3] }, -0.1), (S, f) => [largavistas(S), pajarito(S, mece(f))]),
  barquito: anda(NENE, 22, [54, 56], 22, abrazando(1.4, { mouth: 'abierta', browUp: 0.4 }, 7), (S, f) => barquito(S, mece(f))),
};
Object.values(MADERO).forEach(conParado);
