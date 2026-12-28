// La gente que sólo anda por Nueva Pompeya: la farolera, el lechero, la de los pájaros, el marionetista, la
// plomera y el de los caramelos. Todos inventados.
import { mixColor } from '../plastilina/plastilina.mjs';
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, at, ball, block, drum, FLOOR, joint, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO, NEGRO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La vara larga con el farolito encendido en la punta. */
function vara(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 0, 0], { lean: 0.06 + 0.02 * sway });
  const G = joint(F, [3.4, 27, 0], { lean: -0.06, roll: 0.05 * sway });
  return [
    roll(F, [0, -14, 0], [0, 32, 0], 0.62, 0.55, { color: '#8a5a34', skin: 0.5 }), roll(F, [0, 32, 0], [3.4, 32, 0], 0.5, 0.45, { color: NEGRO, skin: 0 }),
    drum(G, [0, 4, 0], [2.6, 2.6], 0.7, 0.4, { color: NEGRO, skin: 0 }), ball(G, [0, 4.8, 0], 1, { color: NEGRO, skin: 0 }), ball(G, [0, 0.8, 0], [2.3, 2.9, 2.3], { color: '#ffe58a', skin: 0, shine: 0.8 }), drum(G, [0, -2.4, 0], [2.2, 2.2], 0.6, 0.3, { color: NEGRO, skin: 0 }),
  ];
}
/** Dos tarros de leche, uno en cada mano. */
const tarros = (S) => [0, 1].flatMap((a) => {
  const F = enMano(S, a, [0.4, -6.6, 0]);
  return [
    ...[1, -1].map((k) => roll(F, [k * 2.6, 2.4, 0], [k * 0.4, 6.6, 0], 0.36, 0.36, { color: '#8a94a4', skin: 0 })),
    drum(F, [0, -3, 0], [3.7, 3.7], 4, 1, { color: PLATA, skin: 0.1, shine: 0.9 }), drum(F, [0, 1.8, 0], [2.5, 2.5], 1.2, 0.5, { color: '#c8d0da', skin: 0, shine: 0.9 }), drum(F, [0, 3.2, 0], [3, 3], 0.6, 0.3, { color: '#4f8ac8', skin: 0, shine: 0.6 }),
  ];
});
/** Un pajarito de plastilina, parado donde le digan. */
const pajarito = (F, color, wing = 0) => [
  ball(F, [0, 1.9, 0], [2.6, 2, 1.9], { color, skin: 0.2, g: `ave${color}`, k: 0.8 }), ball(F, [2, 3.8, 0], 1.5, { color, skin: 0.2, g: `ave${color}`, k: 0.8 }), roll(F, [-1.8, 1.9, 0], [-4.8, 2.4, 0], 0.9, 0.6, { color, skin: 0.2, g: `ave${color}`, k: 0.8 }),
  roll(F, [3.2, 3.7, 0], [4.6, 3.4, 0], 0.55, 0.15, { color: '#ff9a2e', skin: 0 }), ...[1, -1].flatMap((z) => [ball(F, [2.7, 4.2, z * 1.1], 0.36, { color: NEGRO, skin: 0 }), ball(F, [-0.4, 2.2 + wing, z * 1.7], [1.8, 1.1, 0.6], { color: mixColor(rgb(color), rgb(BLANCO), 0.4), skin: 0.2 })]),
];
const conPajaros = (S, sway = 0) => [
  ...pajarito(joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [1, 1.6, 0]) }, [0, 0.4 * sway, 0], {}), '#3f9ad8', 0.3 * sway), ...pajarito(joint({ ...FLOOR, s: S.k, o: at(S.head, -1, 9.4, 0) }, [0, 0, 0], {}), '#ffd23f', -0.3 * sway),
  ...pajarito(joint({ ...FLOOR, s: S.k, o: at(S.chest, -1.4, 14, -6) }, [0, 0, 0], {}), '#e8483a', 0.3 * sway),
];
/** El títere, colgado de los hilos de su cruz. */
function titere(S, sway = 0) {
  const F = enMano(S, 0, [1.4, 0.6, 0]);
  const G = joint(F, [1 + 0.6 * sway, -13, 0], { lean: 0.06 * sway });
  return [
    roll(F, [-3, 0, 0], [3.4, 0, 0], 0.55, 0.55, { color: '#8a5a34', skin: 0.3 }), roll(F, [0, 0, -3], [0, 0, 3], 0.55, 0.55, { color: '#8a5a34', skin: 0.3 }),
    ...[[-2.6, 0, -3.4, 3], [3, 0, 3.6, 3], [0, 0, 0, 8.6]].map(([x, z, tx, ty]) => roll(F, [x, 0, z], [1 + tx, -13 + ty, 0], 0.16, 0.16, { color: BLANCO, skin: 0 })),
    ball(G, [0, 6.4, 0], 2.7, { color: '#f0b48a', skin: 0.1 }), ball(G, [2.7, 6.2, 0.4], 0.7, { color: ROJO, skin: 0 }), ...[0.9, -0.9].map((z) => ball(G, [2.3, 7.3, z], 0.45, { color: NEGRO, skin: 0 })), roll(G, [0, 8, 0], [-0.6, 12, 0], 2.2, 0.3, { color: '#8a5fc0', skin: 0.1 }), ball(G, [-0.6, 12.2, 0], 0.8, { color: '#ffe14d', skin: 0 }),
    roll(G, [0, 3.6, 0], [0, -0.6, 0], 1.7, 2.8, { color: (x, y, z) => (Math.sin(Math.atan2(z, x) * 5) > 0 ? rgb('#ffcf2e') : rgb('#3fa8a0')), skin: 0.1 }), ...[1, -1].flatMap((k) => [roll(G, [k * 1.2, 2.8, 0], [k * 3.8, 3 + 0.8 * k * sway, 0], 0.7, 0.7, { color: '#3fa8a0', skin: 0 }), roll(G, [k * 1.2, -1, 0], [k * 1.5, -4.6 + 0.7 * k * sway, 0], 0.8, 0.8, { color: '#5a6ac0', skin: 0 }), ball(G, [k * 1.5 + 0.6, -5.2 + 0.7 * k * sway, 0], [1.4, 0.8, 0.9], { color: ROJO, skin: 0 })]),
  ];
}
/** La llave inglesa al hombro y un caño en la otra mano. */
function llave(S) {
  const F = joint(S.chest, [3.4, 12.4, 8], { lean: -0.9 });
  const C = enMano(S, 1, [0, 0, 0], { lean: 1.3 });
  return [
    roll(F, [0, -9, 0], [0, 8, 0], 1.05, 1.05, { color: '#d8432f', skin: 0.1, shine: 0.6 }), block(F, [0, 10, 0], [2.8, 2.4, 1.1], 0.6, { color: PLATA, skin: 0, shine: 0.9 }), ...[1, -1].map((k) => block(F, [k * 2.2, 13, 0], [0.9, 2, 1], 0.4, { color: PLATA, skin: 0, shine: 0.9 })),
    roll(C, [0, -7, 0], [0, 8, 0], 1.6, 1.6, { color: '#5aa8c8', skin: 0.1, shine: 0.7 }), ...[-7, 8].map((y) => drum(C, [0, y, 0], [2.3, 2.3], 0.9, 0.3, { color: ORO, skin: 0, shine: 0.8 })),
  ];
}
/** El chupetín gigante, con su espiral. */
function chupetin(S, sway = 0) {
  const F = enMano(S, 0, [0.8, 0, 0], { lean: 0.1 + 0.03 * sway });
  const D = joint(F, [0, 18, 0], { yaw: 0.5 });
  return [roll(F, [0, -6, 0], [0, 14, 0], 0.6, 0.6, { color: BLANCO, skin: 0 }), ball(D, [0, 0, 0], [7, 7, 2.1], { color: (x, y) => (Math.sin(Math.atan2(y, x) * 2 + Math.hypot(x, y) * 1.5) > 0 ? rgb('#e8372f') : rgb('#fff6e4')), skin: 0, shine: 0.9 })];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La farolera: gorra, chaleco y pañuelo. */
const FAROLERA = {
  k: 0.98, skin: '#c98a62', cheeks: 1,
  hair: { style: 'melena', color: '#2a1e22' }, brows: { color: '#2a1e22', r: 0.6, y: 3.7 }, lashes: true, nose: { r: 1.3 },
  hat: { style: 'gorra', color: '#2f4a7a' }, body: { bust: 0.6, wide: 1.02 },
  top: { kind: 'camisa', color: '#fff0c8', sleeve: 'larga', long: 1.4, trim: '#fff0c8', cuff: '#fff0c8', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.2 + 0.14 * Math.max(0, y - 6) ? rgb('#fff0c8') : rgb('#2f6a8a')), sleevePaint: () => rgb('#fff0c8') },
  bottom: { kind: 'largo', color: '#5a4a6a' }, shoes: { kind: 'zapato', color: '#6a3f28', sole: '#3a2418' },
  details: (S) => [ring(joint(S.chest, [0.4, 14, 0], { lean: 0.2 }), [0, 0, 0], [2.9, 3.1], 1, { color: '#ff8a3a', skin: 0.5 })],
};
/** El lechero: boina, delantal blanco y bigotes. */
const LECHERO = {
  k: 1.03, skin: '#f0b48a', cheeks: 1.5,
  hair: { style: 'corto', color: '#c8a05a' }, brows: { color: '#a8803a', r: 0.7, y: 3.7 }, mustache: { color: '#c8a05a', w: 4, r: 0.95 }, nose: { r: 1.6 },
  hat: { style: 'boina', color: '#2f62a8' }, body: { wide: 1.06, belly: 1 },
  top: { kind: 'remera', color: '#8ac0e8', sleeve: 'corta', long: 1.4, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => (x > 0 && Math.abs(z) < 4.8 && y < 10 ? rgb(BLANCO) : rgb('#8ac0e8')), sleevePaint: () => rgb('#8ac0e8') },
  bottom: { kind: 'largo', color: '#4a5a7a' }, shoes: { kind: 'zapato', color: '#3a3040', sole: '#1f1a24' },
};
/** La de los pájaros: abuela de rodete, chal y pollera floreada. */
const JILGUERA = {
  k: 0.95, skin: '#e2a67c', cheeks: 1.4,
  hair: { style: 'rodete', color: '#d8d4dc' }, brows: { color: '#a8a4ac', r: 0.5, y: 3.8 }, lashes: true, lips: '#c8504a', nose: { r: 1.4 },
  body: { bust: 0.9, wide: 1.06 },
  top: { kind: 'vestido', color: '#4fae8a', sleeve: 'larga', long: 10, flare: 1.8, trim: '#fff0c8', cuff: '#fff0c8', paint: (x, y, z) => { const a = Math.atan2(z, x) * 5; return Math.hypot((((a % 1.6) + 1.6) % 1.6) - 0.8, ((((y + 20) % 3.4) + 3.4) % 3.4) - 1.7) < 0.62 ? rgb('#ffe14d') : rgb('#4fae8a'); }, sleevePaint: () => rgb('#4fae8a') },
  shoes: { kind: 'zapato', color: '#8a3a5a', sole: '#4a1f30' },
  details: (S) => [ring(joint(S.chest, [0.2, 12.4, 0], { lean: 0.12 }), [0, 0, 0], [4.4, 6], 1.7, { color: '#e87ab0', skin: 0.8 })],
};
/** El marionetista: galera, frac a medias y pantalón a rayas. */
const MARIONETISTA = {
  k: 1, skin: '#8a5638', cheeks: 0.9,
  hair: { style: 'rulos', color: '#241a1c', r: 1.4, count: 80 }, brows: { color: '#241a1c', r: 0.7, y: 3.7 }, nose: { r: 1.5 },
  hat: { style: 'ala', color: '#a8242f' }, body: { wide: 1.01 },
  top: { kind: 'campera', color: '#a8242f', sleeve: 'larga', long: 2.4, trim: '#ffd84f', cuff: '#ffd84f', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.3 ? rgb('#fff6e4') : rgb('#a8242f')), sleevePaint: () => rgb('#a8242f') },
  bottom: { kind: 'largo', color: '#3a4a7a' }, shoes: { kind: 'zapato', color: '#ffd84f', sole: NEGRO },
  details: (S) => [ball(S.over(12.6, 0, 0.6), [0, 0, 0], [0.9, 1.1, 1.1], { color: '#ffd84f' }), ...[1, -1].map((s) => ball(S.over(12.6, s * 1.9, 0.5), [0, 0, 0], [0.7, 1.4, 1.5], { color: '#ffd84f' }))],
};
/** La plomera: enterito azul, remera a rayas y botas de goma. */
export const PLOMERA = {
  k: 1, skin: '#d89a70', cheeks: 1.2,
  hair: { style: 'colita', color: '#a8482a' }, brows: { color: '#8a3a20', r: 0.65, y: 3.7 }, lashes: true, nose: { r: 1.3 },
  hat: { style: 'gorra', color: '#e8372f' }, body: { bust: 0.6, wide: 1.05 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 1.4, trim: '#2f62b8', cuff: BLANCO, paint: (x, y, z) => ((x > -2 && Math.abs(z) < 4.4 && y < 9) || (Math.abs(Math.abs(z) - 3.4) < 0.9 && y >= 9) ? rgb('#2f62b8') : Math.sin(y * 2.4) > 0 ? rgb('#e8372f') : rgb(BLANCO)), sleevePaint: (x, y) => (Math.sin(y * 2.4) > 0 ? rgb('#e8372f') : rgb(BLANCO)) },
  bottom: { kind: 'largo', color: '#2f62b8' }, shoes: { kind: 'zapato', color: '#ffcf2e', sole: '#c89a1e' },
  details: (S) => [ROPA.cinto(S, 0.8, '#6a4128', ORO)],
};
/** El de los caramelos: saco a rayas rosas y moño. */
const CARAMELERO = {
  k: 0.99, skin: '#f0c4a4', cheeks: 1.8,
  hair: { style: 'corto', color: '#4a2f22' }, brows: { color: '#4a2f22', r: 0.6, y: 3.8 }, nose: { r: 1.4 },
  hat: { style: 'pintor', color: '#ffffff' }, body: { wide: 1.05, belly: 0.9 },
  top: { kind: 'campera', color: '#ffffff', sleeve: 'larga', long: 2, trim: '#ff6aa8', cuff: '#ff6aa8', paint: (x, y, z) => (Math.cos(Math.atan2(z, x) * 12) > 0.1 ? rgb('#ff8ac0') : rgb(BLANCO)), sleevePaint: (x, y) => (Math.sin(y * 1.9) > 0 ? rgb('#ff8ac0') : rgb(BLANCO)) },
  bottom: { kind: 'largo', color: '#8a5fc0' }, shoes: { kind: 'zapato', color: '#c8307a', sole: '#ffffff' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const una = (hand, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [hand[0], hand[1] + dy, hand[2]], pole: [-0.5, -1, 0.7] }, p.arms[1]], grips: [true, false], face, head: { ...p.head, lean } });
const colgando = (p) => ({ ...p, arms: [{ swing: 0.05, bend: 0.12, out: 0.42 }, { swing: 0.05, bend: 0.12, out: 0.42 }], grips: [true, true], face: { mouth: 'sonrisa', browUp: 0.2 } });
const conLlave = (p, dy = 0) => ({ ...p, arms: [{ hand: [7, 8.4 + dy, 8.4], pole: [-0.5, -1, 0.7] }, { swing: 0.2, bend: 0.5, out: 0.3 }], grips: [true, true], face: { mouth: 'sonrisa', brows: 0.3 } });

export const POMPEYA = {
  farolera: anda(FAROLERA, 21, [58, 100], 22, una([9.4, 8, 6], { mouth: 'sonrisa', browUp: 0.4 }, -0.06), (S, f) => vara(S, mece(f))),
  lechero: anda(LECHERO, 20, [60, 64], 28, colgando, (S) => tarros(S)),
  jilguera: anda(JILGUERA, 18, [56, 74], 23, una([10, 9, 6], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => conPajaros(S, mece(f))),
  marionetista: anda(MARIONETISTA, 21, [64, 66], 23, una([11.6, 9.4, 5.6], { mouth: 'sonrisa', browUp: 0.3 }, 0.08), (S, f) => titere(S, mece(f))),
  plomera: anda(PLOMERA, 22, [62, 72], 27, conLlave, (S) => llave(S)),
  caramelero: anda(CARAMELERO, 20, [58, 78], 22, una([10, 6, 6], { mouth: 'abierta', browUp: 0.4 }), (S, f) => chupetin(S, mece(f))),
};
Object.values(POMPEYA).forEach(conParado);
