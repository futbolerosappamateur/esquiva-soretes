// La gente que sólo anda por Balvanera: la telera con sus rollos, la rockera, el globero, el
// changarín del Once, el fileteador y la calesitera. Todos inventados.
import { anda } from './boca.mjs';
import { cordon, palma } from './cosas.mjs';
import { add, at, ball, block, darker, drum, FLOOR, joint, lighter, piece, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, MARINO, ROJO] = ['#e8b84a', '#dfe5ee', '#2c4a72', '#d8432f'];
/** Algo que se tiene en una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Tres rollos de tela al hombro. */
function rollos(S) {
  const F = joint(S.chest, [-3.4, 13.4, 6], { lean: 0.1 });
  const tela = (color, tipo) => (x) => (tipo === 1 ? (Math.sin(x * 1.5) > 0.2 ? lighter(color, 0.6) : rgb(color)) : rgb(color));
  return [['#e8483a', 0, 0, 0], ['#3fa8a0', 1, 0, 4.6], ['#ffd84f', 0, 4, 2.2]].flatMap(([color, tipo, y, z]) => [
    roll(F, [-13, y, z - 2], [13, y, z - 2], 2.3, 2.3, { color: tela(color, tipo), skin: 0.5 }),
    ...[-1, 1].flatMap((k) => [ball(F, [14.9 * k, y, z - 2], [0.7, 1.7, 1.7], { color: lighter(color, 0.45), skin: 0.2 }), ball(F, [15.5 * k, y, z - 2], [0.4, 0.75, 0.75], { color: '#8a6a4a', skin: 0 })]),
  ]);
}

/** La guitarra eléctrica, cruzada adelante. */
function electrica(S) {
  const F = joint(S.chest, [7.4, 0.4, 0.6], { yaw: 0.34, roll: 0 });
  const G = joint(F, [0, 0, 0], { lean: -0.46 });
  const forma = (x, y) => Math.min(Math.hypot(x / 1.1, y) - 4.6, Math.hypot(x - 4.4, y - 2.8) - 2.3, Math.hypot(x - 4.2, y + 3) - 2.2, Math.max(Math.abs(y) - 0.85, Math.abs(x - 11) - 8));
  const caja = (x, y, z) => { const a = forma(x, y) + 0.5; const b = Math.abs(z) - 0.6; return (Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.5) * 0.85; };
  return [
    piece(G, caja, 24, { mid: [6, 0, 0], color: (x) => (x > 6.6 ? rgb('#8a5a34') : rgb('#e8372f')), skin: 0.2, shine: 0.7 }),
    block(G, [20, 0.6, 0], [2, 1.6, 0.8], 0.5, { color: '#24202c', skin: 0.2 }),
    ...[-1.4, 1.4].map((x) => block(G, [x, 0, 1.3], [0.6, 1.8, 0.3], 0.2, { color: '#ffffff', skin: 0 })),
    ...[-0.4, 0.4].map((y) => roll(G, [-3, y, 1.4], [19, y, 1.4], 0.16, 0.16, { color: PLATA, skin: 0 })),
    cordon([S.over(3, 4.4, 0.4).o, S.over(8, 3.4, 0.4).o, at(S.chest, 1, 14.4, 2.6), at(S.chest, -2.4, 13, 2.6)], 0.7 * S.k, { color: '#ffd84f', g: 'correa' }, 4),
  ];
}

/** El racimo de globos, que se bambolea. */
function globos(S, sway = 0) {
  const mano = palma(S.arms[0]);
  const F = joint({ ...FLOOR, s: S.k, o: mano }, [0, 0, 0], { lean: 0.05 * sway });
  const lista = [[-1, 25, 0, '#e8372f'], [8, 27, 2, '#3f8fc0'], [3, 34, -1, '#ffd84f'], [-5.4, 33, 2, '#4fae6a'], [11.6, 35, -1, '#e8567a'], [6, 42, 1, '#8a5fc0']];
  return lista.flatMap(([x, y, z, color]) => [
    ball(F, [x, y, z], [4.1, 4.8, 4.1], { color, skin: 0, shine: 0.9 }),
    ball(F, [x, y - 5, z], [0.8, 0.7, 0.8], { color: darker(color, 0.15), skin: 0 }),
    ball(F, [x - 1.4, y + 1.8, z + 3.5], [0.8, 1.2, 0.5], { color: '#ffffff', skin: 0 }),
    roll(F, [0, 0, 0], [x, y - 5.4, z], 0.2, 0.2, { color: '#f4f4f4', skin: 0 }),
  ]);
}

/** La carretilla de dos ruedas, cargada hasta arriba de cajas. */
function carretilla(S, sway = 0) {
  const F = joint({ ...FLOOR, s: S.k }, [13.6, 0, 0], { lean: -0.2 + 0.012 * sway });
  const top = [joint(F, [-2, 21, 4.4]).o, joint(F, [-2, 21, -4.4]).o];
  const caja = (y, h, w, color, cinta) => [block(F, [2.6 + w - 5, y + h, 0], [w, h, 5.4], 0.7, { color, skin: 0.6 }), block(F, [2.6 + w - 5, y + h, 0], [w + 0.12, h + 0.12, 1], 0.4, { color: cinta, skin: 0.1 })];
  return [
    ...[0, 1].map((i) => roll({ ...FLOOR }, joint(F, [-2, 3, i ? -4.4 : 4.4]).o, top[i], 0.7 * S.k, 0.7 * S.k, { color: ROJO, skin: 0.1, shine: 0.5 })),
    block(F, [2.6, 2.6, 0], [5, 0.5, 5], 0.4, { color: ROJO, skin: 0.1 }),
    ...caja(3.2, 4.2, 5, '#d8a868', '#f4e6c4'), ...caja(11.8, 3.4, 4.6, '#c98d4e', '#7ad0c0'), ...caja(18.8, 2.8, 4, '#e0b87a', '#e8567a'),
    ...[5.2, -5.2].flatMap((z) => [drum(joint(F, [-1.6, 2.6, z], { roll: Math.PI / 2 }), [0, 0, 0], [2.9, 2.9], 0.9, 0.5, { color: '#2b2f3c', skin: 0.3 }), drum(joint(F, [-1.6, 2.6, z], { roll: Math.PI / 2 }), [0, 0, 0], [1.2, 1.2], 1.2, 0.3, { color: ORO, skin: 0 })]),
  ];
}

/** El pincel finito y el cartel fileteado recién pintado. */
function filete(S) {
  const P = enMano(S, 0, [0, 0, 0], { lean: 0.5 });
  const F = enMano(S, 1, [0.4, -2.4, -1.6], { yaw: 0.3 });
  const dibujo = (x, up) => {
    const y = up + 3.4;
    const a = Math.hypot(x, y);
    if (Math.abs(x) > 5.4 || Math.abs(y) > 4) return rgb('#ffd84f');
    if (a < 0.9) return rgb('#ffd84f');
    if (a < 2.4 && Math.cos(Math.atan2(y, x) * 5) > -0.3) return rgb('#ff7a9a');
    if (Math.abs(Math.hypot(Math.abs(x) - 3.8, y) - 1.2) < 0.45) return rgb('#8fe0c0');
    return rgb('#24406e');
  };
  return [
    roll(P, [0, -4, 0], [0, 7, 0], 0.55, 0.45, { color: '#c98d4e', skin: 0.1 }), roll(P, [0, 7, 0], [0, 8.6, 0], 0.7, 0.7, { color: PLATA, skin: 0 }), roll(P, [0, 8.6, 0], [0, 11, 0], 0.7, 0.2, { color: '#ff7a9a', skin: 0.2 }),
    block(F, [0, -3.4, 0], [6.4, 5, 0.6], 0.5, { color: dibujo, skin: 0.2, shine: 0.3 }),
  ];
}

/** La pera de madera con la sortija, y el rollito de boletos. */
function sortija(S, sway = 0) {
  const F = enMano(S, 1, [0, 1, 0], { lean: -0.1 + 0.2 * sway });
  const B = enMano(S, 0, [0.8, -1.4, 0]);
  return [
    ball(F, [0, 3.6, 0], [2.7, 3.8, 2.7], { color: '#b0703a', skin: 0.4, shine: 0.4 }), drum(F, [0, 7.4, 0], [1.2, 1.2], 0.8, 0.4, { color: ORO, skin: 0, shine: 0.7 }),
    ring(joint(F, [3.4, 4.6, 0], { lean: Math.PI / 2 }), [0, 0, 0], [1.9, 1.9], 0.45, { color: ORO, skin: 0, shine: 0.9 }),
    drum(joint(B, [0, 0, 0], { roll: Math.PI / 2 }), [0, 0, 0], [2.2, 2.2], 1.1, 0.4, { color: '#ff9ab0', skin: 0.3 }), block(B, [1.6, -3.4, 0], [0.3, 2.4, 1], 0.2, { color: '#ff9ab0', skin: 0.2 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La telera: el centímetro al cuello y un vestido a lunares. */
const TELERA = {
  k: 1, skin: '#c98a62', cheeks: 1,
  hair: { style: 'rodete', color: '#3a2422' }, brows: { color: '#3a2422', r: 0.5, y: 3.9 }, lashes: true, lips: '#d8435a', nose: { r: 1.3 },
  body: { bust: 0.9, wide: 1.04, belly: 0.4 },
  top: { kind: 'remera', color: '#8a3a9a', sleeve: 'corta', long: 4.4, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (Math.hypot((((y + 40) % 3.4) + 3.4) % 3.4 - 1.7, (((z + 40) % 3.4) + 3.4) % 3.4 - 1.7) < 0.75 ? rgb('#ffffff') : rgb('#8a3a9a')), sleevePaint: () => rgb('#8a3a9a') },
  bottom: { kind: 'calza', color: '#2c3a5a' }, shoes: { kind: 'zapato', color: '#e8b23a', sole: '#8a5a1a' },
  details: (S) => [ring(joint(S.chest, [0.4, 13.4, 0], { lean: 0.24 }), [0, 0, 0], [3, 3.2], 0.7, { color: '#ffe14d', skin: 0.1 }), ROPA.tira(S, 4, 13, 1.8, 0.7, { color: '#ffe14d' }), ROPA.tira(S, 6, 13, -1.8, 0.7, { color: '#ffe14d' })],
};
/** La rockera: campera de cuero, remera a rayas y borcegos. */
const ROCKERA = {
  k: 1.02, skin: '#f0c4a4', cheeks: 0.7,
  hair: { style: 'melena', color: '#d83a5a', low: -3 }, brows: { color: '#7a2438', r: 0.6, y: 3.8 }, lashes: true, lips: '#a8244a', nose: { r: 1.15 },
  body: { bust: 0.6, wide: 0.98 },
  top: { kind: 'camisa', color: '#2f2c3a', sleeve: 'larga', long: 1.2, trim: PLATA, cuff: '#4a465a', paint: (x, y, z) => (x > 0 && Math.abs(z) < 2 ? (Math.sin(y * 2.2) > 0 ? rgb('#ffffff') : rgb('#24202c')) : rgb('#2f2c3a')), sleevePaint: () => rgb('#2f2c3a') },
  bottom: { kind: 'calza', color: '#4a6fa8' }, shoes: { kind: 'zapato', color: '#24202c', sole: '#ffd84f' },
  details: (S) => [ROPA.cinto(S, 0.8, '#17151d', PLATA), ...[8, 10, 12].map((y) => ball(S.over(y, 2.6, 0.2), [0, 0, 0], [0.4, 0.5, 0.5], { color: PLATA, skin: 0, shine: 0.8 }))],
};
/** El globero: saco a cuadros, bigote y galerita. */
const GLOBERO = {
  k: 1.02, skin: '#e2a67c', cheeks: 1.3,
  hair: { style: 'corto', color: '#d9d4cc' }, brows: { color: '#b8b0a4', r: 0.7, y: 3.7 }, mustache: { color: '#d9d4cc', w: 4.4, r: 1.1 }, nose: { r: 1.6 },
  hat: { style: 'ala', color: '#4fae9a', band: ROJO, brim: 3, tall: 5, weave: false },
  body: { wide: 1.06, belly: 1.1 },
  top: { kind: 'camisa', color: '#ffd06a', sleeve: 'larga', long: 2.6, trim: '#e8703a', cuff: '#ffffff', paint: (x, y, z) => ((((Math.floor(y / 2.6) + Math.floor((z + 20) / 2.6)) % 2) + 2) % 2 ? rgb('#ffd06a') : rgb('#f2a24a')), sleevePaint: () => rgb('#ffd06a') },
  bottom: { kind: 'largo', color: '#6a4a8a' }, shoes: { kind: 'zapato', color: '#a8342a', sole: '#5a1a14' },
  details: (S) => [ROPA.botones(S, ROJO, 3, 2, 9, 0), ROPA.cuello(S, '#ffffff'), ball(S.over(12.6, 0, 0.6), [0, 0, 0], [0.9, 1.1, 1.1], { color: ROJO }), ...[1, -1].map((s) => ball(S.over(12.6, s * 1.9, 0.5), [0, 0, 0], [0.7, 1.4, 1.5], { color: ROJO }))],
};
/** El changarín: musculosa, faja y gorra para atrás. */
const CHANGARIN = {
  k: 1.05, skin: '#a86c48', stubble: 0.7,
  hair: { style: 'corto', color: '#241a1c' }, brows: { r: 0.7, y: 3.7 }, nose: { r: 1.5 },
  hat: { style: 'gorra', color: '#3f8fc0', back: true },
  body: { wide: 1.12, belly: 0.3 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 1.2, trim: '#e8e4da', cuff: '#4fae6a', paint: (x, y) => (y < 3.4 ? rgb(ROJO) : Math.abs(y - 9) < 1.2 ? rgb('#4fae6a') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#5a6a8a' }, shoes: { kind: 'zapatilla', color: '#f2a22e', sole: '#ffffff', accent: '#24202c' },
};
/** El fileteador: mameluco manchado y boina de pintor. */
const FILETEADOR = {
  k: 1, skin: '#d89a70', cheeks: 0.9,
  hair: { style: 'corto', color: '#7a7078' }, brows: { color: '#5a5258', r: 0.6, y: 3.8 }, mustache: { color: '#7a7078', w: 3.6, r: 0.8 }, nose: { r: 1.4 },
  hat: { style: 'boina', color: '#a8342a' },
  body: { wide: 1, belly: 0.6 },
  top: { kind: 'camisa', color: '#4a7a9a', sleeve: 'larga', long: 2.8, trim: '#f7ecd2', cuff: '#f7ecd2', paint: (x, y, z) => { const n = Math.sin(y * 1.7 + z * 2.3) + Math.sin(z * 1.9 - y * 1.1); return n > 1.6 ? rgb('#ff7a9a') : n < -1.65 ? rgb('#ffd84f') : rgb('#4a7a9a'); }, sleevePaint: () => rgb('#4a7a9a') },
  bottom: { kind: 'largo', color: '#4a7a9a' }, shoes: { kind: 'zapato', color: '#8a5632', sole: '#4a3020' },
  details: (S) => [ROPA.botones(S, '#ffd84f', 4, 1.6, 10, 0), ROPA.cuello(S, '#f7ecd2')],
};
/** La calesitera: chaleco de rayas como el techo de la calesita. */
const CALESITERA = {
  k: 0.96, skin: '#eab08a', cheeks: 1.3, glasses: undefined,
  hair: { style: 'rulos', color: '#e8e2d8', r: 1.6, count: 90 }, brows: { color: '#b8aea0', r: 0.5, y: 3.8 }, lashes: true, lips: '#d8606a', nose: { r: 1.4 },
  body: { bust: 1, wide: 1.06, belly: 0.7 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 3, trim: ORO, cuff: ROJO, paint: (x, y, z) => ((((Math.floor((z + 20.8) / 1.6)) % 2) + 2) % 2 ? rgb('#e8483a') : rgb('#fff3dc')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#2f6a8a' }, shoes: { kind: 'zapato', color: '#7a2a33', sole: '#3a1418' },
  details: (S) => [ROPA.botones(S, ORO, 3, 2.4, 9, 0), ROPA.cuello(S, '#ffffff'), ROPA.bolsillo(S, 3, 3, ORO, [1.6, 1.8])],
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const brazos = (a, b, grips, face, head = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [a[0], a[1] + dy, a[2]], pole: [-0.6, -1, 0.7] }, { hand: [b[0], b[1] + dy, b[2]], pole: [-0.6, -1, -0.7] }], grips, face, head: { ...p.head, lean: head } });
const unaMano = (hand, pole, face, arm = 0) => (p, dy = 0) => ({ ...p, arms: p.arms.map((a, i) => (i === arm ? { hand: [hand[0], hand[1] + dy, hand[2]], pole } : a)), grips: [arm === 0, arm === 1], face });

export const BALVANERA = {
  telera: anda(TELERA, 21, [58, 64], 28, unaMano([6, 12.4, 7.6], [0.4, -1, 0.7], { mouth: 'sonrisa', browUp: 0.3 }), (S) => rollos(S)),
  rockera: anda(ROCKERA, 23, [60, 62], 24, brazos([8.6, 0.6, 5.4], [13.4, 4.6, -0.6], [false, true], { mouth: 'sonrisa', brows: 0.3 }), (S) => electrica(S)),
  globero: anda(GLOBERO, 20, [66, 100], 24, unaMano([12, 7.4, 4.6], [-0.4, -1, 0.7], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => globos(S, mece(f))),
  changarin: anda(CHANGARIN, 23, [64, 62], 18, brazos([8.6, 5.4, 4.6], [8.6, 5.4, -4.6], [true, true], { mouth: 'mueca', brows: 0.4 }), (S, f) => carretilla(S, mece(f))),
  fileteador: anda(FILETEADOR, 21, [54, 62], 24, brazos([9, 9.6, 5.4], [8.4, 2.4, -5.4], [true, true], { mouth: 'sonrisa', brows: 0.2 }), (S) => filete(S)),
  calesitera: anda(CALESITERA, 20, [50, 66], 22, brazos([6.4, 0.6, 6.4], [9.6, 13.4, -4.4], [true, true], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => sortija(S, mece(f))),
};
Object.values(BALVANERA).forEach(conParado);
