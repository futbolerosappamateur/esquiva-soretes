// La gente que sólo anda por San Cristóbal: la milonguera con sus zapatos, el bandoneonista, el sodero
// con el cajón de sifones, la soldadora, la bombera y el pastero. Todos inventados.
import { anda } from './boca.mjs';
import { cordon, palma } from './cosas.mjs';
import { add, at, ball, block, drum, FLOOR, joint, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO] = ['#e8b84a', '#dfe5ee', '#d8432f'];
/** Algo que se tiene en una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Los zapatos de taco, colgando de las tiritas. */
function zapatos(S, sway = 0) {
  return [0, 1].flatMap((i) => {
    const F = enMano(S, 0, [i * 5 - 1, -8.6 - i * 3, 2 - i * 4], { lean: 0.12 * sway * (i ? -1 : 1) });
    const cuero = { color: i ? '#c81f34' : '#f03a4a', skin: 0.1, shine: 0.9, g: `zapato${i}`, k: 1.2 };
    return [
      roll(F, [-3.4, 3, 0], [1.6, -1.6, 0], 1.7, 1.2, cuero), roll(F, [1.6, -1.8, 0], [5, -2, 0], 1.3, 1.5, cuero), ball(F, [-3.8, 4, 0], [1.3, 2.2, 1.8], cuero),
      roll(F, [-4, 2.4, 0], [-3.4, -3.2, 0], 0.9, 0.45, { color: '#24181c', skin: 0.1, shine: 0.6 }),
      roll(F, [-3, 5.4, 0], [1 - i * 5, 8.6 + i * 3, 0], 0.4, 0.4, { color: '#ffd84f', skin: 0 }), ball(F, [0.6, 0.8, 1.2], [0.9, 0.9, 0.5], { color: '#ffd84f', skin: 0, shine: 0.8 }),
    ];
  });
}

/** El bandoneón, que respira: las dos cajas y el fuelle a rayas. */
export function bandoneon(S, sway = 0) {
  const F = joint(S.chest, [7, 3.6, 0], { yaw: 0 });
  const open = 5 + 1.1 * sway;
  const caja = (s) => {
    const G = joint(F, [0, -0.7, s * (open + 1.5)], { yaw: -0.16 * s, roll: 0.14 * s });
    return [
      block(G, [0, 0, 0], [2.9, 3.9, 1.6], 0.5, { color: '#4a2430', shine: 0.7, skin: 0.2 }),
      ...[-2, 0, 2].flatMap((y) => [-0.7, 0.7].map((z) => ball(G, [3, y, z], [0.4, 0.55, 0.45], { color: '#fff6e4', skin: 0, shine: 0.6 }))),
    ];
  };
  return [caja(1), caja(-1), ...Array.from({ length: 9 }, (_, i) => { const t = (i - 4) / 4.5; return block(F, [0, 0.9 * (1 - t * t), t * open], [2.7, 3.6, (open / 9) * 0.94], 0.2, { color: i % 2 ? ROJO : '#ffe6c0', skin: 0.3 }); })];
}

/** El cajón de sifones, con las dos manos. */
function cajon(S) {
  const F = joint(S.chest, [13.4, -0.6, 0], { lean: 0 });
  const madera = { color: '#c98d4e', skin: 0.6 };
  const sifon = (x, z, color) => [
    roll(F, [x, 1.4, z], [x, 7, z], 2.2, 2.2, { color, skin: 0, shine: 0.9 }), roll(F, [x, 7, z], [x, 9.8, z], 1.7, 0.8, { color, skin: 0, shine: 0.9 }),
    drum(F, [x, 11, z], [1, 1], 1, 0.3, { color: PLATA, skin: 0, shine: 0.8 }), roll(F, [x, 11.4, z], [x + 3, 11, z], 0.5, 0.5, { color: PLATA, skin: 0, shine: 0.8 }),
  ];
  return [
    block(F, [0, 0.4, 0], [8.4, 0.6, 3.6], 0.3, madera),
    ...[3.6, -3.6].flatMap((z) => [1.6, 4.4].map((y) => block(F, [0, y, z], [8.4, 0.9, 0.4], 0.2, madera))), ...[8.2, -8.2].map((x) => block(F, [x, 2.8, 0], [0.4, 2.4, 3.6], 0.2, madera)),
    ...sifon(-5.2, 0, '#9fe0ee'), ...sifon(0, 0, '#f0b0c8'), ...sifon(5.2, 0, '#a8e0a0'),
  ];
}

/** El soplete con su llamita y un engranaje recién hecho. */
function soplete(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.2 });
  const G = enMano(S, 1, [1, 1, -1], { yaw: 0.3 });
  const diente = Array.from({ length: 9 }, (_, i) => (i / 9) * TAU + 0.1 * sway);
  return [
    roll(F, [-2.4, 0, 0], [5, 0.6, 0], 0.9, 0.7, { color: '#3f8fc0', skin: 0.2, shine: 0.5 }), roll(F, [5, 0.6, 0], [8.4, -1, 0], 0.6, 0.5, { color: PLATA, skin: 0, shine: 0.8 }),
    roll(F, [8.8, -1.2, 0], [12.4 + sway, -2.8, 0], 1.2, 0.2, { color: '#7ad8ff', skin: 0, glow: 0.8 }), ball(F, [9.4, -1.5, 0], [1, 0.7, 0.7], { color: '#ffffff', skin: 0, glow: 0.9 }),
    ring(joint(G, [0, 0, 0], { roll: Math.PI / 2 }), [0, 0, 0], [4.6, 4.6], 1.7, { color: ORO, skin: 0.2, shine: 0.7 }), ...diente.map((a) => block(joint(G, [6.6 * Math.cos(a), 6.6 * Math.sin(a), 0], { lean: a }), [0, 0, 0], [1.1, 1, 1.2], 0.3, { color: ORO, skin: 0.2, shine: 0.7 })),
  ];
}

/** La manguera enrollada al hombro y el pico de bronce. */
function manga(S) {
  const F = joint(S.chest, [1, 7.4, 6.4], { lean: 0.1 });
  const P = enMano(S, 0, [0.4, 0, 0], { lean: 0.5 });
  return [
    ...[0, 1, 2].map((i) => ring(joint(F, [0, 0, i * 1.4 - 1], { roll: Math.PI / 2 }), [0, 0, 0], [6.6 - i * 0.4, 7.4 - i * 0.4], 0.95, { color: i === 1 ? '#ffd84f' : '#f7ecd2', skin: 0.5 })),
    roll(P, [-2.4, 0, 0], [3, 0, 0], 1.2, 1.1, { color: ROJO, skin: 0.3 }), roll(P, [3, 0, 0], [8, 0, 0], 1.3, 0.8, { color: ORO, skin: 0, shine: 0.9 }), drum(joint(P, [8.2, 0, 0], { lean: Math.PI / 2 }), [0, 0, 0], [1.3, 1.3], 0.5, 0.2, { color: ORO, skin: 0, shine: 0.9 }),
  ];
}

/** La bandeja de ravioles y el palo de amasar. */
function ravioles(S) {
  const B = enMano(S, 0, [2.6, 1.4, -4.6]);
  const P = enMano(S, 1, [0, 0, 0], { roll: 0.2 });
  return [
    block(B, [0, 0, 0], [6, 0.6, 7.6], 0.4, { color: '#c98d4e', skin: 0.4 }),
    ...[-3.6, 0, 3.6].flatMap((x) => [-5.4, -1.8, 1.8, 5.4].map((z) => block(B, [x, 1.4, z], [1.5, 0.7, 1.5], 0.6, { color: '#ffe6a4', skin: 0.3 }))),
    roll(P, [0, -5.6, 0], [0, 5.6, 0], 1.5, 1.5, { color: '#d8a868', skin: 0.4 }), ...[1, -1].map((k) => roll(P, [0, 5.6 * k, 0], [0, 8.4 * k, 0], 0.7, 0.8, { color: ROJO, skin: 0.2, shine: 0.4 })),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La milonguera: vestido de vuelo y una flor en el rodete. */
export const MILONGUERA = {
  k: 1, skin: '#d89a70', cheeks: 1.1,
  hair: { style: 'rodete', color: '#24181c' }, brows: { color: '#24181c', r: 0.5, y: 3.9 }, lashes: true, lips: '#d8243a', nose: { r: 1.2 },
  body: { bust: 0.9, wide: 0.98 },
  top: { kind: 'vestido', color: '#3f6ad8', sleeve: 'corta', long: 10, flare: 2.2, trim: '#ffd84f', cuff: '#ffd84f', paint: (x, y, z) => (y < -6.4 && Math.sin(Math.atan2(z, x) * 9) > 0.2 ? rgb('#7a9af0') : rgb('#3f6ad8')), sleevePaint: () => rgb('#3f6ad8') },
  shoes: { kind: 'zapato', color: '#a8242f', sole: '#5a1418' },
  details: (S) => [ROPA.cinto(S, 0.8, '#ffd84f', '#ffffff'), ...[0, 1, 2, 3, 4].map((i) => ball(S.head, [-2 + 1.3 * Math.cos(i * 1.257), 6 + 1.3 * Math.sin(i * 1.257), 5.4], [0.9, 0.9, 0.7], { color: '#ff5a6a', skin: 0.2 })), ball(S.head, [-2, 6, 6], [0.7, 0.7, 0.5], { color: '#ffd84f', skin: 0 })],
};
/** El bandoneonista: chaleco, camisa blanca y moñito. */
export const BANDONEONISTA = {
  k: 1.02, skin: '#f0c4a4', cheeks: 0.9,
  hair: { style: 'corto', color: '#4a4652' }, brows: { color: '#3a3642', r: 0.7, y: 3.7 }, mustache: { color: '#4a4652', w: 3.4, r: 0.7 }, nose: { r: 1.5 },
  hat: { style: 'ala', color: '#3a3a52', band: ROJO, brim: 3.6, tall: 4.6, weave: false },
  body: { wide: 1.02, belly: 0.7 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.6, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.1 + 0.14 * Math.max(0, y - 6) ? rgb('#ffffff') : rgb('#6a3a8a')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#3a3a52' }, shoes: { kind: 'zapato', color: '#24202c', sole: '#ffffff' },
  details: (S) => [ball(S.over(12.6, 0, 0.6), [0, 0, 0], [0.9, 1.1, 1.1], { color: ROJO }), ...[1, -1].map((s) => ball(S.over(12.6, s * 1.9, 0.5), [0, 0, 0], [0.7, 1.4, 1.5], { color: ROJO }))],
};
/** El sodero: gorra celeste y remera a rayas. */
const SODERO = {
  k: 1.04, skin: '#c98a62', stubble: 0.5, cheeks: 0.8,
  hair: { style: 'corto', color: '#2a1e20' }, brows: { r: 0.7, y: 3.7 }, nose: { r: 1.5 },
  hat: { style: 'gorra', color: '#3fa8d8', visor: '#2f7fb0' },
  body: { wide: 1.1, belly: 0.6 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 1.4, trim: '#3fa8d8', cuff: '#3fa8d8', paint: (x, y) => (Math.sin(y * 1.5) > 0 ? rgb('#5fc0e8') : rgb('#ffffff')), sleevePaint: () => rgb('#5fc0e8') },
  bottom: { kind: 'largo', color: '#2f5f96' }, shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#3fa8d8', accent: ROJO },
  details: (S) => [ROPA.cinto(S, 0.8, '#5a3a24', PLATA)],
};
/** La soldadora: mameluco, pañuelo y antiparras sobre la frente. */
const SOLDADORA = {
  k: 1, skin: '#8a5638', cheeks: 0.8,
  hair: { style: 'colita', color: '#1e1618' }, brows: { color: '#1e1618', r: 0.6, y: 3.6 }, lashes: true, lips: '#c8504a', nose: { r: 1.3 },
  hat: { style: 'vincha', color: '#ffd84f' },
  body: { bust: 0.6, wide: 1 },
  top: { kind: 'camisa', color: '#e8703a', sleeve: 'larga', long: 1.8, trim: '#ffd84f', cuff: '#4a4456', paint: () => rgb('#e8703a'), sleevePaint: () => rgb('#e8703a') },
  bottom: { kind: 'largo', color: '#e8703a' }, shoes: { kind: 'zapato', color: '#5a4030', sole: '#ffd84f' },
  details: (S) => [ROPA.cierre(S, PLATA), ROPA.cinto(S, 0.8, '#4a4456', ORO), ROPA.bolsillo(S, 8, 3, '#c8582a', [1.4, 1.4]), ...[2.3, -2.3].flatMap((z) => [ball(S.head, [5.6, 5.6, z], [1.2, 2, 2], { color: '#4a4456', skin: 0.2 }), ball(S.head, [6.4, 5.7, z], [0.8, 1.4, 1.4], { color: '#7ad8c0', skin: 0, shine: 0.9 })])],
};
/** La bombera: casco amarillo y campera con bandas que brillan. */
const BOMBERA = {
  k: 1.02, skin: '#e2a67c', cheeks: 1,
  hair: { style: 'colita', color: '#a8502a' }, brows: { color: '#8a3e1e', r: 0.6, y: 3.7 }, lashes: true, lips: '#d8606a', nose: { r: 1.2 },
  hat: { style: 'ala', color: '#ffd23f', band: ROJO, brim: 2.6, tall: 5.4, weave: false },
  body: { bust: 0.5, wide: 1.08 },
  top: { kind: 'camisa', color: '#3a3f5a', sleeve: 'larga', long: 3, trim: '#ffe14d', cuff: '#ffe14d', paint: (x, y) => (Math.abs(y - 3) < 0.9 || Math.abs(y - 8.4) < 0.9 ? rgb('#ffe14d') : rgb('#3a3f5a')), sleevePaint: () => rgb('#3a3f5a') },
  bottom: { kind: 'largo', color: '#3a3f5a' }, shoes: { kind: 'zapato', color: '#24202c', sole: '#ffe14d' },
  details: (S) => [ROPA.cierre(S, PLATA, 0, 12), block(S.head, [7, 7.4, 0], [0.5, 1.7, 1.5], 0.5, { color: ROJO, skin: 0.1, shine: 0.6 })],
};
/** El pastero: delantal enharinado y pañuelo al cuello. */
const PASTERO = {
  k: 0.98, skin: '#f0c4a4', cheeks: 1.4,
  hair: { style: 'pelado', color: '#c8c0b8' }, brows: { color: '#a8a098', r: 0.7, y: 3.7 }, mustache: { color: '#c8c0b8', w: 4.6, r: 1.1 }, nose: { r: 1.6 },
  body: { wide: 1.1, belly: 1.4 },
  top: { kind: 'camisa', color: '#4fa87a', sleeve: 'corta', long: 2.6, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 4.2 && y < 10 ? (Math.hypot(((y + 20) % 5) - 2.5, ((z + 20) % 5) - 2.5) < 0.7 ? rgb('#f0dcb0') : rgb('#ffffff')) : rgb('#4fa87a')), sleevePaint: () => rgb('#4fa87a') },
  bottom: { kind: 'largo', color: '#4a5a7a' }, shoes: { kind: 'zapato', color: '#8a5632', sole: '#4a3020' },
  details: (S) => [ring(joint(S.chest, [0.4, 13.6, 0], { lean: 0.2 }), [0, 0, 0], [3, 3.2], 0.9, { color: ROJO, skin: 0.4 }), cordon([S.over(9.6, 4, 0.4).o, at(S.chest, 0.6, 13.4, 3)], 0.5 * S.k, { color: '#ffffff', g: 'tira' }, 4)],
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const brazos = (a, b, grips, face, head = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [a[0], a[1] + dy, a[2]], pole: [-0.6, -1, 0.7] }, { hand: [b[0], b[1] + dy, b[2]], pole: [-0.6, -1, -0.7] }], grips, face, head: { ...p.head, lean: head } });
const unaMano = (hand, pole, face, arm = 0) => (p, dy = 0) => ({ ...p, arms: p.arms.map((a, i) => (i === arm ? { hand: [hand[0], hand[1] + dy, hand[2]], pole } : a)), grips: [arm === 0, arm === 1], face });

export const CRISTOBAL = {
  milonguera: anda(MILONGUERA, 22, [52, 62], 23, unaMano([10, 7.4, 6], [-0.4, -1, 0.7], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => zapatos(S, mece(f))),
  bandoneonista: anda(BANDONEONISTA, 20, [54, 64], 23, brazos([7.4, 2.6, 7], [7.4, 2.6, -7], [true, true], { mouth: 'sonrisa', brows: 0.2 }, 0.08), (S, f) => bandoneon(S, mece(f))),
  sodero: anda(SODERO, 21, [62, 62], 20, brazos([8.4, 1.2, 5], [8.4, 1.2, -5], [true, true], { mouth: 'sonrisa', browUp: 0.2 }), (S) => cajon(S)),
  soldadora: anda(SOLDADORA, 23, [60, 62], 23, brazos([9.4, 4.4, 5.6], [8.4, 9.4, -5.8], [true, true], { mouth: 'sonrisa', brows: 0.3 }), (S, f) => soplete(S, mece(f))),
  bombera: anda(BOMBERA, 24, [56, 64], 24, unaMano([9.4, 3.4, 5.6], [-0.6, -1, 0.7], { mouth: 'sonrisa', brows: 0.3 }), (S) => manga(S)),
  pastero: anda(PASTERO, 19, [56, 60], 22, brazos([9.4, 6.4, 5.4], [3, 1, -7.4], [true, true], { mouth: 'sonrisa', browUp: 0.4 }), (S) => ravioles(S)),
};
Object.values(CRISTOBAL).forEach(conParado);
