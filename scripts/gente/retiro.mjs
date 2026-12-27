// La gente que sólo anda por Retiro: el guarda, la maquinista, la de la valija enorme, el mochilero,
// el diariero y la del café con termos. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, darker, drum, FLOOR, joint, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, MARINO, ROJO] = ['#e8b84a', '#dfe5ee', '#2c4a72', '#d8432f'];
/** Algo que se tiene en una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El farol del guarda, con la luz verde. */
function farol(S, sway = 0) {
  const F = enMano(S, 0, [0, -1.2, 0], { lean: 0.12 * sway });
  return [
    ring(joint(F, [0, -1.2, 0], { lean: Math.PI / 2 }), [0, 0, 0], [2.1, 2.1], 0.4, { color: '#3a4152', skin: 0.1, shine: 0.5 }),
    drum(F, [0, -4, 0], [1.4, 1.4], 0.9, 0.4, { color: ORO, skin: 0.2, shine: 0.6 }),
    drum(F, [0, -5.4, 0], [3, 3], 0.8, 0.5, { color: '#3a4152', skin: 0.3, shine: 0.4 }),
    ball(F, [0, -8.4, 0], [2.6, 2.9, 2.6], { color: '#7dffa0', skin: 0, shine: 0.8, glow: 0.4 }),
    ...[0, 1, 2, 3].map((i) => roll(F, [2.7 * Math.cos(i * 1.57 + 0.78), -5.4, 2.7 * Math.sin(i * 1.57 + 0.78)], [2.7 * Math.cos(i * 1.57 + 0.78), -11, 2.7 * Math.sin(i * 1.57 + 0.78)], 0.36, 0.36, { color: '#3a4152', skin: 0.1 })),
    drum(F, [0, -11.6, 0], [3.3, 3.3], 0.9, 0.5, { color: '#3a4152', skin: 0.3, shine: 0.4 }),
  ];
}

/** La llave inglesa de la maquinista. */
function llave(S) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.5 });
  return [
    roll(F, [0, -4, 0], [0, 8, 0], 0.95, 0.95, { color: PLATA, skin: 0.1, shine: 0.8 }),
    ball(F, [0, -5, 0], [1.6, 1.6, 1], { color: PLATA, skin: 0.1, shine: 0.8 }),
    ball(F, [0, 9, 0], [2.6, 2, 1.2], { color: PLATA, skin: 0.1, shine: 0.8, g: 'boca', k: 0.4 }),
    ...[-1, 1].map((k) => roll(F, [2 * k, 9.4, 0], [2.3 * k, 13, 0], 1.05, 0.8, { color: PLATA, skin: 0.1, shine: 0.8, g: 'boca', k: 0.4 })),
  ];
}

/** La valija con rueditas, más grande que quien la lleva. */
function valijota(S, sway = 0) {
  const F = joint({ ...FLOOR, s: S.k }, [-13.4, 0, 6.4], { lean: 0.16 + 0.02 * sway });
  const mano = palma(S.arms[0]);
  const top = joint(F, [2, 21, 0]).o;
  return [
    roll({ ...FLOOR }, top, mano, 0.62 * S.k, 0.62 * S.k, { color: PLATA, skin: 0, shine: 0.7 }),
    block(F, [0, 11.4, 0], [5.4, 9.2, 3.6], 1.8, { color: '#e8566a', skin: 0.5, shine: 0.3 }),
    ...[6, 16.6].map((y) => block(F, [0, y, 0], [5.6, 0.7, 3.8], 0.5, { color: '#7a2a44', skin: 0.3 })),
    // Las calcomanías de los viajes.
    ball(F, [-1.6, 12.6, 3.5], [1.9, 1.9, 0.35], { color: '#ffd84f', skin: 0.1 }), ball(F, [2.2, 10, 3.5], [1.5, 1.5, 0.35], { color: '#5fc0d8', skin: 0.1 }), block(F, [1.6, 14, 3.5], [1.4, 1, 0.3], 0.2, { color: '#ffffff', skin: 0.1 }),
    ...[-3.4, 3.4].map((x) => ball(F, [x, 1.5, 2], [1.5, 1.5, 0.8], { color: '#2b2f3c', skin: 0.2 })),
  ];
}

/** La mochila gigante, con la bolsa de dormir arriba y la ollita que se bambolea. */
function mochilon(S, sway = 0) {
  const F = joint(S.chest, [-7.4, 4, 0], { lean: 0.05 });
  return [
    block(F, [0, 1.6, 0], [4.2, 8.4, 5.2], 2.4, { color: '#3f8a6a', skin: 0.6 }),
    block(F, [-1.6, -1.6, 0], [3.6, 3, 4], 1.6, { color: '#f2a23a', skin: 0.5 }),
    block(F, [0, 9, 0], [4.4, 1.6, 5.3], 1.2, { color: '#2f6a50', skin: 0.5 }),
    roll(F, [0, 12.6, -6], [0, 12.6, 6], 2.8, 2.8, { color: '#5f8fd0', skin: 0.6 }),
    ...[-3.4, 3.4].map((z) => ring(joint(F, [0, 12.6, z], { roll: Math.PI / 2 }), [0, 0, 0], [2.9, 2.9], 0.5, { color: '#24476e', skin: 0.2 })),
    ...[1, -1].flatMap((z) => [roll(S.chest, [2.6, 12.4, 3.6 * z], [4.4, 5, 3.9 * z], 0.9, 0.8, { color: '#2f6a50', skin: 0.4 }), roll(S.chest, [-3, 12, 3.6 * z], [2.6, 12.4, 3.6 * z], 0.9, 0.9, { color: '#2f6a50', skin: 0.4 })]),
    // La ollita.
    roll(F, [-2, -4, 5], [-2 + 0.6 * sway, -7, 5.6], 0.3, 0.3, { color: '#3a4152', skin: 0 }),
    drum(joint(F, [-2 + 0.8 * sway, -8.6, 5.8], { lean: 0.2 * sway }), [0, 0, 0], [2, 2], 1.4, 0.5, { color: PLATA, skin: 0.1, shine: 0.8 }),
  ];
}

/** Los diarios bajo el brazo y uno en alto. */
function diarios(S) {
  const F = joint(S.chest, [3, 1.4, 6], { yaw: 0.1, lean: 0.2 });
  const G = enMano(S, 1, [0.6, 3, 0], { lean: -0.12 });
  const hoja = (x, y) => (y > 2.4 && y < 4.4 ? rgb('#2a2a33') : Math.abs(((y * 1.1) % 1) - 0.5) < 0.2 && y < 1.6 && Math.abs(x) < 2.8 ? rgb('#8a8a92') : rgb('#fbf7ea'));
  return [
    ...[0, 1, 2, 3].map((i) => block(F, [0.2 * (i % 2), -2 + i * 1.3, 0], [4.8, 0.7, 2.4], 0.4, { color: i % 2 ? '#fbf7ea' : '#e8e2d2', skin: 0.4 })),
    block(G, [0, 3.6, 0], [3.6, 5, 0.5], 0.3, { color: hoja, skin: 0.4 }),
    block(G, [-1.7, 0.6, 0.5], [1.3, 1.2, 0.25], 0.2, { color: '#7fa8c8', skin: 0.1 }),
  ];
}

/** La bandeja con los termos de colores y los vasitos, colgada del cuello. */
function termos(S) {
  const F = joint(S.chest, [9.4, -1, 0], { lean: -0.04 });
  return [
    block(F, [0, 0, 0], [4.2, 1, 6.6], 0.6, { color: '#c98d4e', skin: 0.6 }),
    ...[[-0.8, -4.2, ROJO], [-0.8, 0, '#3f8fc0'], [-0.8, 4.2, '#f2b62e']].flatMap(([x, z, color]) => [
      drum(F, [x, 4.4, z], [1.8, 1.8], 3.4, 0.5, { color, skin: 0.3, shine: 0.5 }), drum(F, [x, 8.6, z], [1.3, 1.3], 0.9, 0.4, { color: PLATA, skin: 0.1, shine: 0.7 })]),
    ...[-3, 0.4, 3.8].map((z) => drum(F, [2.6, 2, z], [1, 1], 1.1, 0.3, { color: '#ffffff', skin: 0.1 })),
    ...[1, -1].map((s) => roll({ ...FLOOR }, joint(F, [-2, 0.6, s * 5.4]).o, S.over(13, s * 2.6, 0.5).o, 0.5 * S.k, 0.5 * S.k, { color: '#6a4128', skin: 0.2 })),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El guarda del tren: uniforme azul, gorra y silbato. */
const GUARDA = {
  k: 1.03, skin: '#d89a70', cheeks: 0.8,
  hair: { style: 'corto', color: '#5a4a44' }, brows: { color: '#4a3a34', r: 0.7, y: 3.7 }, mustache: { color: '#5a4a44', w: 4.2, r: 1 }, nose: { r: 1.5 },
  hat: { style: 'plato', color: MARINO, band: '#1c3354', badge: ORO },
  body: { wide: 1.04, belly: 0.9 },
  top: { kind: 'camisa', color: '#3a5f92', sleeve: 'larga', long: 2.4, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: MARINO }, shoes: { kind: 'zapato', color: '#24242e', sole: '#17171e' },
  details: (S) => [ROPA.botones(S, ORO, 4, 1.6, 10, 0), ROPA.cuello(S, '#ffffff'), ROPA.corbata(S, ROJO)],
};
/** La maquinista: enterito de jean, pañuelo rojo y gorra a rayas. */
const MAQUINISTA = {
  k: 1, skin: '#b9764e',
  hair: { style: 'colita', color: '#2b1f1b', tie: ROJO }, brows: { r: 0.5, y: 3.9 }, lashes: true, lips: '#c2505a', nose: { r: 1.25 },
  hat: { style: 'gorra', color: '#6f9ac8', visor: '#3a5f92' },
  body: { bust: 0.7, wide: 1 },
  top: { kind: 'remera', color: '#4a74a8', sleeve: 'corta', long: 1.6, trim: '#3a5f92', cuff: '#f4ead2', paint: (x, y, z) => (y > 9 && Math.abs(z) > 2.6 ? rgb('#f4ead2') : y > 9.6 && x < 0 ? rgb('#f4ead2') : rgb('#4a74a8')), sleevePaint: () => rgb('#f4ead2') },
  bottom: { kind: 'largo', color: '#4a74a8' }, shoes: { kind: 'zapato', color: '#8a5632', sole: '#4a3020' },
  details: (S) => [ROPA.bolsillo(S, 6, 0, '#3a5f92', [1.8, 2]), ring(joint(S.chest, [0.4, 13.6, 0], { lean: 0.2 }), [0, 0, 0], [2.9, 3.1], 1.1, { color: ROJO, skin: 0.7 }), ball(S.over(11.6, 0, 0.6), [0, 0, 0], [1, 1.8, 1.5], { color: ROJO, skin: 0.6 })],
};
/** La viajera de la valija enorme: tapado mostaza y boina. */
const VIAJERA = {
  k: 0.98, skin: '#f2c2a2', cheeks: 1.2,
  hair: { style: 'melena', color: '#6a3a2a', low: -2.4 }, brows: { color: '#5a3022', r: 0.45, y: 4 }, lashes: true, lips: '#d8435a', nose: { r: 1.15 },
  hat: { style: 'boina', color: '#8a2f4a' },
  body: { bust: 0.7, wide: 0.96 },
  top: { kind: 'camisa', color: '#e8b23a', sleeve: 'larga', long: 5.4, trim: '#c98f24', cuff: '#c98f24' },
  bottom: { kind: 'calza', color: '#3a3a56' }, shoes: { kind: 'zapato', color: '#8a2f4a', sole: '#4a1a2a' },
  details: (S) => [ROPA.botones(S, '#7a4a1a', 4, 0.6, 10, 0), ROPA.cuello(S, '#f7ecd2'), ROPA.cinto(S, 1.6, '#b07a1c', ORO)],
};
/** El mochilero: barba, vincha y bermudas. */
const MOCHILERO = {
  k: 1.04, skin: '#e2a67c', stubble: 0.8,
  hair: { style: 'rulos', color: '#a8642e', r: 1.5, count: 90 }, brows: { color: '#8a4f24', r: 0.6, y: 3.8 }, nose: { r: 1.4 },
  hat: { style: 'vincha', color: ROJO },
  body: { wide: 1 },
  top: { kind: 'remera', color: '#f4ecd8', sleeve: 'corta', long: 1.6, trim: '#d8a45a', cuff: '#d8a45a', paint: (x, y) => (Math.abs(y - 6) < 1 ? rgb('#d8a45a') : Math.abs(y - 3.4) < 0.7 ? rgb('#4f9f8a') : rgb('#f4ecd8')), sleevePaint: () => rgb('#f4ecd8') },
  bottom: { kind: 'corto', color: '#8a8f5a', long: 1.1 }, socks: { color: '#d8432f', tall: 4.4 }, shoes: { kind: 'zapato', color: '#a8693a', sole: '#4a3020' },
};
/** El diariero que grita las noticias: boina, chaleco y pantalón corto. */
const DIARIERO = {
  k: 0.84, big: 1.1, skin: '#eab08a', cheeks: 1.3,
  hair: { style: 'corto', color: '#c2622e' }, brows: { color: '#9a4a20', r: 0.55, y: 3.7 }, nose: { r: 1.2 },
  hat: { style: 'boina', color: '#8a7a5a' },
  body: { wide: 0.95 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.4, trim: '#6a5a8a', cuff: '#ffffff', paint: (x, y, z) => (Math.abs(z) > 1.5 || x < 0 ? rgb('#6a5a8a') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'corto', color: '#8a6a4a', long: 1 }, socks: { color: '#e8e0cc', tall: 6 }, shoes: { kind: 'zapato', color: '#4a3a34', sole: '#2a2020' },
};
/** La del café: delantal, pañuelo y la bandeja de los termos. */
const CAFETERA = {
  k: 0.99, skin: '#a86c48', cheeks: 1,
  hair: { style: 'rulos', color: '#241a1c', r: 1.5, count: 90 }, brows: { r: 0.5, y: 3.9 }, lashes: true, lips: '#d8435a', nose: { r: 1.3 },
  hat: { style: 'vincha', color: '#ffd84f' },
  body: { bust: 1, wide: 1.04, belly: 0.5 },
  top: { kind: 'remera', color: '#3f9a8a', sleeve: 'corta', long: 2.2, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 3.4 && y < 9 ? rgb('#ffffff') : rgb('#3f9a8a')), sleevePaint: () => rgb('#3f9a8a') },
  bottom: { kind: 'largo', color: '#7a4a6a' }, shoes: { kind: 'zapatilla', color: '#ffffff', sole: darker('#ffffff', 0.2), accent: '#ffd84f' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const abrazando = (y, face, x = 7.4, z = 5) => (p, dy = 0) => ({ ...p, arms: [{ hand: [x, y + dy, z], pole: [-0.7, -1, 0.7] }, { hand: [x, y + dy, -z], pole: [-0.7, -1, -0.7] }], grips: [false, false], face });
const unaMano = (hand, pole, face, head = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [hand[0], hand[1] + dy, hand[2]], pole }, p.arms[1]], grips: [true, false], face, head: { ...p.head, lean: head } });
const gritando = (p, dy = 0) => ({ ...p, arms: [{ hand: [5.4, 0.6 + dy, 7], pole: [-1, -0.6, 0.8] }, { hand: [11.6, 14.6 + dy, -4], pole: [0.2, -1, -0.6] }], grips: [false, true], face: { mouth: 'abierta', browUp: 0.6 }, head: { ...p.head, lean: -0.08 } });

export const RETIRO = {
  guarda: anda(GUARDA, 21, [48, 62], 20, unaMano([8.4, 5.4, 5.4], [-0.6, -1, 0.7], { mouth: 'sonrisa', brows: 0.2 }), (S, f) => farol(S, mece(f))),
  maquinista: anda(MAQUINISTA, 23, [52, 62], 20, unaMano([7.6, 4.4, 5.4], [-0.6, -1, 0.7], { mouth: 'sonrisa', browUp: 0.2 }), (S) => llave(S)),
  viajera: anda(VIAJERA, 20, [64, 62], 36, unaMano([-6.4, 2.4, 6.4], [-0.6, -0.4, 1], { mouth: 'mueca', brows: 0.3 }), (S, f) => valijota(S, mece(f))),
  mochilero: anda(MOCHILERO, 22, [60, 66], 32, abrazando(6.4, { mouth: 'sonrisa', browUp: 0.3 }, 5.4, 4.6), (S, f) => mochilon(S, mece(f))),
  diariero: anda(DIARIERO, 23, [58, 68], 21, gritando, (S) => diarios(S)),
  cafetera: anda(CAFETERA, 20, [54, 62], 20, abrazando(-1.6, { mouth: 'sonrisa', browUp: 0.3 }, 9, 6.6), (S) => termos(S)),
};
Object.values(RETIRO).forEach(conParado);
