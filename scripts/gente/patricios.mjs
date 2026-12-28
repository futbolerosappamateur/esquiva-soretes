// La gente que sólo anda por Parque Patricios: la aeronauta con su globito, la inventora y su robot, la
// boxeadora, el maestro con el mundo, el milonguero de la flor y la patinadora. Todos inventados.
import { mixColor } from '../plastilina/plastilina.mjs';
import { anda } from './boca.mjs';
import { cordon, palma } from './cosas.mjs';
import { add, at, ball, block, drum, FLOOR, joint, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO, NEGRO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Un globo aerostático de juguete, atado a la muñeca: flota y se hamaca. */
function globito(S, sway = 0) {
  const F = enMano(S, 0, [1.4, 0, 0]);
  const x = 1.6 * sway;
  const G = joint(F, [x + 3, 36, 0], { roll: 0.05 * sway });
  const gajos = (px, y, z) => [rgb('#e8372f'), rgb('#ffd84f'), rgb(BLANCO)][Math.floor(((Math.atan2(z, px) / TAU + 1) * 9) % 9) % 3];
  return [
    ball(G, [0, 0, 0], [7, 7.6, 7], { color: gajos, skin: 0.2, shine: 0.4 }), drum(G, [0, -6.6, 0], [3, 3], 1.4, 0.8, { color: '#e8372f', skin: 0.1 }),
    ...[1, -1].map((k) => roll(G, [k * 2.4, -7, 0], [k * 1.8, -12, 0], 0.32, 0.32, { color: '#5a4a3a', skin: 0 })), block(G, [0, -13.4, 0], [2.4, 1.8, 2.2], 0.5, { color: '#b8783a', skin: 0.6 }),
    roll(F, [0, 0, 0], [x + 3, 21.6, 0], 0.3, 0.3, { color: '#fff4dc', skin: 0 }),
  ];
}

/** El control remoto en las manos y el robotito que la sigue. */
function robotito(S, t = 0) {
  const C = joint(S.chest, [9.4, 2.4, 0], { lean: 0.3 });
  const R = joint({ ...FLOOR, s: S.k }, [24, 0, 1], { yaw: 0.35 });
  const paso = Math.sin(t * TAU * 2);
  return [
    block(C, [0, 0, 0], [1.4, 1.8, 3.6], 0.6, { color: '#3a3f54', skin: 0.1 }), roll(C, [0, 1.6, 2.4], [0, 6, 2.4], 0.3, 0.3, { color: PLATA, skin: 0 }), ball(C, [0, 6.4, 2.4], 0.7, { color: ROJO, skin: 0 }),
    block(R, [0, 8, 0], [3.6, 3.6, 4], 0.9, { color: (x, y, z) => (x > 2.8 && Math.abs(y) < 0.8 && Math.abs((Math.abs(z) % 1.9) - 0.1) < 0.7 ? rgb(ROJO) : rgb('#3fa8c8')), skin: 0.1, shine: 0.6 }),
    block(R, [0, 15.6 + 0.3 * paso, 0], [3.4, 2.8, 3.8], 0.9, { color: '#7ad0e8', skin: 0.1, shine: 0.6 }), ...[1, -1].map((z) => ball(R, [3.4, 16 + 0.3 * paso, z * 1.6], 1.1, { color: '#ffe14d', skin: 0, shine: 0.8 })),
    roll(R, [0, 18, 0], [0, 21, 0], 0.35, 0.35, { color: PLATA, skin: 0 }), ball(R, [0, 21.6, 0], 0.9, { color: ROJO, skin: 0 }),
    ...[1, -1].flatMap((z) => [block(R, [z * paso * 1.6, 2, z * 2], [2.2, 2, 1.5], 0.6, { color: '#5a6478', skin: 0.1, shine: 0.5 }), roll(R, [0, 10, z * 4.6], [1.4 + z * paso, 5.6, z * 5.6], 0.9, 1.1, { color: '#8a94a4', skin: 0, shine: 0.6 })]),
  ];
}

/** El globo terráqueo del grado, con su pie. */
function mundo(S) {
  const F = joint(S.chest, [11.6, 3.4, 0], {});
  const G = joint(F, [0, 3.4, 0], { roll: 0.4 });
  const tierra = (x, y, z) => (Math.sin(x * 0.9 + 1.2) + Math.sin(y * 1.1 + z * 0.4) + Math.sin(z * 0.9 + 0.6) > 0.5 ? rgb('#6ac05a') : Math.abs(y) > 4.6 ? rgb(BLANCO) : rgb('#3f9ad8'));
  return [
    ball(G, [0, 0, 0], 5.4, { color: tierra, skin: 0.3, shine: 0.6 }), ring(joint(F, [0, 3.4, 0], { lean: Math.PI / 2, yaw: Math.PI / 2 }), [0, 0, 0], [6.4, 6.4], 0.6, { color: ORO, skin: 0, shine: 0.8 }),
    roll(F, [0, -3, 0], [0, -4.6, 0], 1, 1, { color: ORO, skin: 0, shine: 0.8 }), drum(F, [0, -5.4, 0], [3.4, 3.4], 0.8, 0.4, { color: '#7a4a2c', skin: 0.3 }),
  ];
}

/** El clavel de la solapa y el pañuelo que asoma. */
const clavel = (S) => [
  ...[[0, 0], [1.1, 0.4], [-0.9, 0.7], [0.2, 1.3], [0.3, -0.9]].map(([y, z]) => ball(joint(S.chest, [5.4, 10.4, 3.6], {}), [0.4, y, z], 1.05, { color: ROJO, skin: 0.6 })),
];

/** Los patines: cuatro rueditas abajo de cada zapatilla. */
const rueditas = (S) => S.legs.flatMap(({ foot }) => [2.8, -1.6].flatMap((x) => [1.5, -1.5].map((z) => ball(foot, [x, -S.B.ankle + 0.3, z], [1.4, 1.4, 0.8], { color: '#ffd84f', skin: 0, shine: 0.6 }))));

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La aeronauta: campera de cuero, gorro y bufanda. */
const AERONAUTA = {
  k: 0.99, skin: '#d89a70', cheeks: 1.2,
  hair: { style: 'melena', color: '#5a2f22' }, brows: { color: '#4a2822', r: 0.6, y: 3.8 }, lashes: true, lips: '#c8504a', nose: { r: 1.3 },
  hat: { style: 'lana', color: '#8a5a34' },
  body: { bust: 0.7, wide: 1.04 },
  top: { kind: 'campera', color: '#a8623a', sleeve: 'larga', long: 1.8, trim: '#fff0d4', cuff: '#fff0d4', paint: () => rgb('#a8623a'), sleevePaint: () => rgb('#a8623a') },
  bottom: { kind: 'largo', color: '#5a6a8a' }, shoes: { kind: 'zapato', color: '#5a3420', sole: '#3a2418' },
  details: (S) => [ring(joint(S.chest, [0.4, 14, 0], { lean: 0.2 }), [0, 0, 0], [3, 3.2], 1.4, { color: BLANCO, skin: 0.7 }), roll(S.chest, [-3, 13, -1.6], [-10, 11, -4], 1.3, 1.5, { color: BLANCO, skin: 0.7 })],
};
/** La inventora: guardapolvo corto, anteojos y rulos. */
const INVENTORA = {
  k: 0.96, skin: '#8a5638', cheeks: 0.8,
  hair: { style: 'rulos', color: '#241a1c', r: 1.6, count: 96 }, brows: { color: '#241a1c', r: 0.6, y: 3.7 }, lashes: true, lips: '#b8504a', nose: { r: 1.4 },
  hat: { style: 'vincha', color: '#3fd0c0' },
  body: { bust: 0.7, wide: 1.02 },
  top: { kind: 'remera', color: '#ffcf2e', sleeve: 'larga', long: 1.4, trim: '#3f8fc0', cuff: '#3f8fc0', paint: (x, y, z) => (x > 0 && Math.hypot(y - 7, z) < 2.6 && Math.hypot(y - 7, z) > 1.3 ? rgb('#3f8fc0') : rgb('#ffcf2e')), sleevePaint: () => rgb('#ffcf2e') },
  bottom: { kind: 'largo', color: '#8a5fc0' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#3fd0c0', accent: '#ff7a3c' },
};
/** La boxeadora: vuelve de entrenar, con los guantes puestos. */
const BOXEADORA = {
  k: 1, skin: '#c98a62', cheeks: 1,
  hair: { style: 'colita', color: '#2a1e22' }, brows: { color: '#2a1e22', r: 0.75, y: 3.6 }, lashes: true, nose: { r: 1.35 },
  hat: { style: 'vincha', color: '#ffffff' },
  body: { bust: 0.6, wide: 1.08 },
  top: { kind: 'musculosa', color: '#2f6ab8', long: 1, trim: BLANCO, paint: (x, y, z) => (Math.abs(z) > 5.4 ? rgb(BLANCO) : rgb('#2f6ab8')) },
  bottom: { kind: 'corto', color: '#e8372f', long: 0.9 }, socks: { color: BLANCO, tall: 5 }, shoes: { kind: 'zapatilla', color: '#e8372f', sole: BLANCO, accent: BLANCO },
};
/** El maestro: guardapolvo blanco y moño. */
const MAESTRO = {
  k: 1.02, skin: '#f0b48a', cheeks: 1.3,
  hair: { style: 'corto', color: '#b8602a' }, brows: { color: '#9a4a1e', r: 0.7, y: 3.7 }, mustache: { color: '#b8602a', w: 3.6, r: 0.8 }, nose: { r: 1.5 },
  body: { wide: 1.03, belly: 0.6 },
  top: { kind: 'vestido', color: '#fbfbf6', sleeve: 'larga', long: 9, flare: 1.1, trim: '#d8dce4', cuff: '#d8dce4', paint: (x, y, z) => (x > 0 && Math.abs(z) < 0.35 ? rgb('#c0c6d2') : rgb('#fbfbf6')), sleevePaint: () => rgb('#fbfbf6') },
  bottom: { kind: 'largo', color: '#3a4a6a' }, shoes: { kind: 'zapato', color: '#5a3420', sole: '#2a1a14' },
  details: (S) => [1, -1].map((z) => ball(joint(S.chest, [5.2, 13, 0], {}), [0, 0, z * 1.5], [0.8, 1.1, 1.5], { color: ROJO, skin: 0.2 })),
};
/** El milonguero: traje a rayas, sombrero y un clavel. */
export const MILONGUERO = {
  k: 1.02, skin: '#e2a67c', cheeks: 0.9,
  hair: { style: 'corto', color: '#8a8488' }, brows: { color: '#6a6468', r: 0.7, y: 3.7 }, mustache: { color: '#8a8488', w: 3.4, r: 0.7 }, nose: { r: 1.6 },
  hat: { style: 'ala', color: '#4a3a6a' },
  body: { wide: 1.03, belly: 0.8 },
  top: { kind: 'campera', color: '#5a4a8a', sleeve: 'larga', long: 2.6, trim: '#3a2e60', cuff: BLANCO, paint: (x, y, z) => (Math.cos(Math.atan2(z, x) * 14) > 0.9 ? rgb('#c8c0e8') : rgb('#5a4a8a')), sleevePaint: () => rgb('#5a4a8a') },
  bottom: { kind: 'largo', color: '#4a3c74' }, shoes: { kind: 'zapato', color: BLANCO, sole: NEGRO },
  details: (S) => clavel(S),
};
/** La patinadora: calzas, rodilleras y dos colitas al viento. */
const PATINADORA = {
  k: 0.94, skin: '#f0b48a', cheeks: 1.5,
  hair: { style: 'colita', color: '#ff8a3a' }, brows: { color: '#c8602a', r: 0.55, y: 3.8 }, lashes: true, nose: { r: 1.2 },
  hat: { style: 'gorra', color: '#3fa8a0' },
  body: { bust: 0.5, wide: 1 },
  top: { kind: 'remera', color: '#ff6ab0', sleeve: 'corta', long: 1, trim: BLANCO, cuff: BLANCO, paint: (x, y) => (Math.sin(y * 1.5) > 0.5 ? rgb(BLANCO) : rgb('#ff6ab0')), sleevePaint: () => rgb('#ff6ab0') },
  bottom: { kind: 'calza', color: '#3a3f6a' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#ff6ab0', accent: '#3fa8a0' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const brazos = (a, b, grips, face, head = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [a[0], a[1] + dy, a[2]], pole: [-0.6, -1, 0.7] }, { hand: [b[0], b[1] + dy, b[2]], pole: [-0.6, -1, -0.7] }], grips, face, head: { ...p.head, lean: head } });
const conGlobo = (p, dy = 0) => ({ ...p, arms: [{ hand: [8.6, 12 + dy, 6.4], pole: [-0.5, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'abierta', browUp: 0.5 }, head: { ...p.head, lean: -0.1 } });
/** Los guantes, dos bolas rojas en los puños. */
const guantes = (S) => [0, 1].flatMap((a) => { const F = enMano(S, a, [0.8, 0, 0]); return [ball(F, [0.6, 0.4, 0], [4, 3.6, 3.4], { color: '#e8372f', skin: 0.1, shine: 0.8 }), ball(F, [0, 2.4, a ? 2.2 : -2.2], [2, 1.6, 1.4], { color: '#e8372f', skin: 0.1, shine: 0.8 })]; });
const saluda = (p, dy = 0) => ({ ...p, arms: [{ hand: [10.6, 7.4 + dy * 1.6, 7.4], pole: [-0.4, -1, 0.8] }, p.arms[1]], grips: [false, false], face: { mouth: 'sonrisa', browUp: 0.3 }, chest: { ...p.chest, lean: -0.03 } });

export const PATRICIOS = {
  aeronauta: anda(AERONAUTA, 21, [64, 102], 24, conGlobo, (S, f) => globito(S, mece(f))),
  inventora: anda(INVENTORA, 20, [66, 62], 22, brazos([8.6, 1.8, 5], [8.6, 1.8, -5], [true, true], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => robotito(S, f.t ?? 0)),
  boxeadora: anda(BOXEADORA, 23, [54, 62], 22, brazos([8.8, 9, 5], [10, 6.4, -4.6], [true, true], { mouth: 'sonrisa', brows: 0.4 }), (S) => guantes(S)),
  maestro: anda(MAESTRO, 21, [54, 62], 22, brazos([10, 0.2, 4.6], [10, 0.2, -4.6], [true, true], { mouth: 'sonrisa', browUp: 0.3 }), (S) => mundo(S)),
  milonguero: anda(MILONGUERO, 22, [50, 66], 22, saluda, null),
  patinadora: anda(PATINADORA, 26, [54, 62], 23, brazos([6, 5.4, 11], [2, 5, -11.6], [false, false], { mouth: 'abierta', browUp: 0.4 }), (S) => rueditas(S), { lift: 0.6 }),
};
Object.values(PATRICIOS).forEach(conParado);
