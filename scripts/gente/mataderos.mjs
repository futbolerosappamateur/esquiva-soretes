// La gente que sólo anda por Mataderos: el gaucho del mate, la paisana que baila zamba, el del
// bombo, el asador, la de las empanadas y el talabartero con su montura. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, darker, drum, FLOOR, joint, lathe, noise3, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA] = ['#e0ad45', '#dfe5ee'];
/** Algo que se tiene en una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// La ropa de campo
// ---------------------------------------------------------------------------

/** Pañuelo al cuello, con las dos puntas. */
const panuelo = (S, color) => [
  ring(joint(S.chest, [0.35, 13.9, 0], { lean: 0.22 }), [0, 0, 0], [2.7, 2.9], 1.05, { color, skin: 0.7 }),
  ball(S.over(12.7, 0, 0.6), [0, 0, 0], [0.9, 0.9, 1], { color: darker(color, 0.12), skin: 0.4 }),
  ...[0.9, -0.7].map((z, i) => roll({ ...FLOOR }, S.over(12.4, z * 0.6, 0.5).o, S.over(9.6 - i, z * 2.2, 0.6).o, 0.9 * S.k, 0.4 * S.k, { color, skin: 0.6 })),
];
/** Faja ancha y, encima, la rastra con sus monedas. */
const rastra = (S, faja) => {
  const [rx, rz, shift] = S.wide(2);
  return [
    ring(S.slice(2.4), [shift, 0, 0], [rx, rz], 1, { color: faja, skin: 0.7 }), ring(S.slice(1), [shift, 0, 0], [rx, rz], 1, { color: faja, skin: 0.7 }),
    ...[-2, -1, 0, 1, 2].map((i) => ball(S.over(1.7, i * 1.35, 0.9), [0, 0, 0], [0.45, i ? 0.72 : 1.15, i ? 0.72 : 1.15], { color: i ? PLATA : ORO, shine: 0.9, skin: 0 })),
  ];
};
/** Las botas: la caña por afuera de la bombacha, que cae ancha encima. */
const botas = (color, tela, side = 1) => (S) => S.legs.map((l) => {
  const p = (t) => l.knee.map((v, i) => v + (l.ankle[i] - v) * t);
  return [
    roll({ ...FLOOR }, p(0.55), p(1), 2.45 * S.k, 2.2 * S.k, { color, shine: 0.45, skin: 0.4, g: `bota${l.side}`, k: 1 }),
    ball({ ...FLOOR, o: p(0.4), s: S.k }, [0, 0, 0], [3.4 * side, 2.3, 3.2 * side], { color: l.side > 0 ? tela : darker(tela, 0.12), skin: 0.8, bump: (x, y, z) => 0.16 * Math.sin(Math.atan2(z, x) * 9), g: `bombacha${l.side}`, k: 1 }),
  ];
});

/** Dos trenzas que caen por delante, con su moño. */
const trenzas = (S, color, tie, sway = 0) => [1, -1].map((s) => [
  ...[0, 1, 2, 3, 4].map((i) => ball(S.head, [-1.6 + i * 0.5 + 0.25 * sway * i, -3.6 - i * 2.35, s * (6.4 - i * 0.16)], [1.75 - i * 0.13, 1.6, 1.7 - i * 0.13], { color, skin: 0.7, g: `trenza${s}`, k: 0.35 })),
  ball(S.head, [0.9 + 1.2 * sway, -15, s * 5.7], [1.2, 0.9, 1.2], { color: tie, skin: 0.4 }),
  ball(S.head, [1 + 1.3 * sway, -16.6, s * 5.7], [1, 1.3, 1], { color, skin: 0.7 }),
]);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El mate con bombilla. */
function mate(S) {
  const F = enMano(S, 0, [0.6, 1.4, 0], { lean: 0.1 });
  return [
    ball(F, [0, 0, 0], [2.4, 2.5, 2.4], { color: '#7a3f28', shine: 0.5, skin: 0.4 }),
    ring(F, [0, 2, 0], [1.7, 1.7], 0.55, { color: PLATA, shine: 0.9, skin: 0 }),
    ball(F, [0, 2, 0], [1.6, 0.7, 1.6], { color: '#7f9a44', skin: 1.2 }),
    roll(F, [0.2, 2, 0], [-2.2, 6.4, 0], 0.34, 0.34, { color: PLATA, shine: 0.9, skin: 0 }),
  ];
}
/** El pañuelo de la zamba, que flamea en la mano. */
function panuelito(S, sway = 0) {
  const F = enMano(S, 0, [0, 0.6, 0], { roll: 0.1 * sway });
  const o = { color: '#ffffff', skin: 0.7, g: 'zamba', k: 1.6 };
  return [
    ball(F, [0, 1, 0], [1.2, 1.5, 1.2], o),
    ...[[1.6, 3.6, 0, 2], [4.2, 5 + 0.7 * sway, 0.6, 2.5], [7, 4.4 + 1.4 * sway, 0.2, 2.1], [9.2, 5.6 + 2 * sway, 0.4, 1.2]].map(([x, y, z, r]) => ball(F, [x, y, z], [r, r * 1.15, 1], o)),
  ];
}

/** El bombo legüero, colgado adelante, y la maza que marca el paso. */
function bombo(S, sway = 0) {
  const F = joint(S.chest, [8.4, -0.6, 0], { roll: Math.PI / 2, yaw: 0.35 });
  const madera = (x, y, z) => { const a = (Math.atan2(z, x) / TAU) * 10; const t = Math.abs((((a + 0.5) % 1) + 1) % 1 - 0.5) * 2; return Math.abs((y + 4.4) / 8.8 - t) < 0.085 ? rgb('#fff1d0') : rgb('#a8502e'); };
  return [
    drum(F, [0, 0, 0], [5.4, 5.4], 4.6, 0.4, { color: madera, skin: 0.4, shine: 0.3 }),
    ...[1, -1].flatMap((s) => [drum(F, [0, 4.4 * s, 0], [5.9, 5.9], 0.75, 0.4, { color: '#e0964a', skin: 0.4 }), drum(F, [0, 5.2 * s, 0], [5.1, 5.1], 0.4, 0.3, { color: '#f7ead0', skin: 0.9 })]),
    ROPA.tira(S, 2, 13, -1.8, 0.6, { color: '#5a3426', g: 'correa' }),
    ...[0, 1].map((i) => {
      const M = enMano(S, i, [0, 0.4, 0], { lean: -0.4 + 0.3 * sway * (i ? -1 : 1), roll: i ? 0.5 : -0.5 });
      return [roll(M, [0, -2, 0], [0, 6, 0], 0.5, 0.45, { color: '#c98d4e', skin: 0.3 }), i ? null : ball(M, [0, 7, 0], 1.7, { color: '#f7f0e2', skin: 1 })];
    }),
  ];
}

/** La tabla del asador: chorizos humeantes y la pinza. */
function choris(S, sway = 0) {
  const F = joint(S.chest, [8, 0.6, 0], { lean: 0.03 * sway });
  const carne = (x) => (Math.sin(x * 4) > 0.55 ? rgb('#6a241a') : rgb('#c94f2e'));
  return [
    block(F, [0, 0, 0], [4.2, 0.6, 7], 0.4, { color: '#c98d4e', skin: 0.7, bump: (x, y, z) => 0.1 * Math.sin(x * 5 + noise3(x, y, z * 0.2, 3)) }),
    ...[-4.4, -1.5, 1.5, 4.4].map((z) => [
      ball(F, [0, 1.4, z], [3.7, 1, 1.35], { color: '#eebd74', skin: 0.5 }),
      roll(F, [-2.8, 2.5, z], [2.8, 2.5, z], 1.05, 1.05, { color: carne, shine: 0.7, skin: 0.3 }),
    ]),
  ];
}

/** La canasta de empanadas, con su repasador a cuadros. */
function canasta(S, sway = 0) {
  const F = joint(S.chest, [8, -1.4, 0], { lean: 0.03 * sway });
  const mimbre = (x, y, z) => 0.2 * Math.sin(Math.atan2(z, x) * 22) * Math.sin(y * 3.6);
  const empanada = (p, yaw) => {
    const G = joint(F, p, { yaw, lean: 0.25 });
    return [ball(G, [0, 0, 0], [1.1, 1.75, 2.3], { color: '#eeb055', skin: 0.5, shine: 0.2 }), ...[-2, -1, 0, 1, 2].map((i) => ball(G, [0, 1.75 - 0.32 * i * i, i * 1.02], 0.56, { color: '#d48f3a', skin: 0.3 }))];
  };
  return [
    lathe(F, [[-2.6, 3.7, 5], [0, 4.3, 6], [1.8, 4.7, 6.5]], 0.4, { color: '#c98d4e', bump: mimbre, skin: 0.4 }),
    ring(F, [0, 1.8, 0], [4.5, 6.3], 0.65, { color: '#a8693a', bump: (x, y, z) => 0.16 * Math.sin(Math.atan2(z, x) * 30), skin: 0.4 }),
    ball(F, [0, 1.6, 0], [4.2, 1.3, 6], { color: (x, y, z) => ((Math.floor(x * 0.9) + Math.floor(z * 0.9)) % 2 ? rgb('#d8432f') : rgb('#ffffff')), skin: 0.8 }),
    empanada([1.2, 3.6, -3.6], 0.2), empanada([1.4, 3.8, 0.1], -0.1), empanada([1, 3.6, 3.7], 0.15), empanada([-1.4, 4.2, -1.8], 0), empanada([-1.4, 4.2, 2], 0.3),
  ];
}

/** La montura recién hecha, abrazada: ni ve la vereda. */
function montura(S, sway = 0) {
  const F = joint(S.chest, [8.4, 1, 0], { lean: 0.05 * sway });
  const CUERO = '#c0703c';
  return [
    ball(F, [0, 1, 0], [4.6, 3.4, 6.4], { color: CUERO, shine: 0.5, skin: 0.4, g: 'silla', k: 1.6 }),
    ball(F, [0, 4, 5.2], [3.6, 2.6, 1.7], { color: darker(CUERO, 0.1), shine: 0.5, skin: 0.4, g: 'silla', k: 1.6 }),
    ball(F, [0, 4.2, -5.2], [3.2, 2.8, 1.6], { color: darker(CUERO, 0.1), shine: 0.5, skin: 0.4, g: 'silla', k: 1.6 }),
    ball(F, [0.2, 3.6, 0], [3.8, 1.8, 4.6], { color: '#fbf0da', skin: 2 }),
    block(F, [3.4, -3.2, 0], [0.8, 3.4, 3.6], 0.6, { color: darker(CUERO, 0.18), shine: 0.4, skin: 0.4 }),
    ...[-1.9, 0, 1.9].map((z) => ball(F, [4.3, -2 - (z ? 0 : 1.6), z], [0.35, 0.8, 0.8], { color: PLATA, shine: 0.9, skin: 0 })),
    roll(F, [3.8, -6, 0], [3.8, -9 - 0.3 * sway, 0.3 * sway], 0.5, 0.5, { color: '#5a3426', skin: 0.3 }),
    ring(joint(F, [3.9, -11 - 0.3 * sway, 0.3 * sway], { lean: Math.PI / 2 }), [0, 0, 0], [1.9, 1.7], 0.5, { color: PLATA, shine: 0.9, skin: 0 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El gaucho: sombrero, pañuelo, rastra, bombacha y botas; y el mate siempre en la mano. */
const GAUCHO = {
  k: 1.04,
  skin: '#c98a60',
  hair: { style: 'melena', color: '#3a2a26', low: -2.2, nape: -5.2 },
  brows: { color: '#3a2a26', r: 0.65, y: 3.6 },
  mustache: { color: '#3a2a26', w: 4, r: 0.85 },
  nose: { r: 1.5 },
  hat: { style: 'ala', color: '#4a4a5e', band: '#c22f3f', brim: 3.8, tall: 4.4, weave: false },
  body: { wide: 1.02, girth: 1.12 },
  top: { kind: 'camisa', color: '#fbf3e2', sleeve: 'larga', long: 1, trim: '#e6d8bc', cuff: '#e6d8bc' },
  bottom: { kind: 'largo', color: '#4f6a8c' },
  shoes: { kind: 'zapato', color: '#4a3436', sole: '#2a1f22' },
  details: (S) => [panuelo(S, '#d8332f'), rastra(S, '#a82f3a')],
  wears: (S) => botas('#4a3436', '#4f6a8c')(S),
};

/** La paisana: trenzas, flores en el pelo y el vestido de bailar zamba. */
const PAISANA = {
  k: 0.98,
  skin: '#d9a078',
  hair: { style: 'corto', color: '#2f1f22' },
  brows: { r: 0.45, y: 4 },
  lashes: true,
  lips: '#d8334a',
  cheeks: 1,
  nose: { r: 1.2 },
  body: { bust: 0.7, wide: 0.95 },
  top: { kind: 'vestido', color: '#e8486a', sleeve: 'corta', long: 13, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => { if (y > 1 && y < 2.8) return rgb('#ffffff'); const a = Math.atan2(z, x) * 5.2; const [u, v] = [((a % 1.6) + 1.6) % 1.6 - 0.8, ((((y * 0.5) % 1.6) + 1.6) % 1.6) - 0.8]; return y < 0 && Math.hypot(u, v) < 0.36 ? rgb('#ffe08a') : rgb('#e8486a'); }, sleevePaint: () => rgb('#e8486a') },
  bottom: { kind: 'nada' },
  shoes: { kind: 'zapato', color: '#ffffff', sole: '#c9b8a8' },
  details: (S) => ROPA.cuello(S, '#ffffff'),
};

/** El del bombo: boina, chaleco y el ritmo adentro. */
const BOMBISTO = {
  k: 1,
  skin: '#a86f4a',
  hair: { style: 'corto', color: '#241a1c' },
  brows: { r: 0.6, y: 3.8 },
  stubble: 0.35,
  cheeks: 0.8,
  nose: { r: 1.35 },
  hat: { style: 'boina', color: '#a8324a' },
  body: { wide: 1, belly: 0.4, girth: 1.1 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.4, trim: '#2f5a4a', cuff: '#ffffff', paint: (x, y, z) => (Math.abs(z) > 1.9 || x < 0 ? rgb('#3f7a62') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#d9b47a' },
  shoes: { kind: 'zapatilla', color: '#2f5f9a', sole: '#ecd6a4', accent: '#2f5f9a' },
  details: (S) => panuelo(S, '#f2c23a'),
  wears: (S) => S.legs.map((l) => ball({ ...FLOOR, o: l.knee.map((v, i) => v + (l.ankle[i] - v) * 0.62), s: S.k }, [0, 0, 0], [3.1, 2.2, 3], { color: l.side > 0 ? '#d9b47a' : darker('#d9b47a', 0.12), skin: 0.8, g: `pantalon${l.side}`, k: 1.5 })),
};

/** El asador: delantal colorado, bigotes y orgullo. */
const ASADOR = {
  k: 1.02,
  skin: '#e2a27c',
  hair: { style: 'pelado', color: '#8a8088' },
  brows: { color: '#6a5f68', r: 0.7, y: 3.8 },
  mustache: { color: '#8a8088', w: 4, r: 0.95 },
  cheeks: 1.2,
  nose: { r: 1.6 },
  body: { belly: 2.2, wide: 1.08 },
  top: { kind: 'remera', color: '#5fa0c8', sleeve: 'corta', long: 1.6, trim: '#4a86ac', cuff: '#4a86ac', paint: (x, y, z) => (x > 0 && Math.abs(z) < 4.4 - Math.max(0, y - 7) * 0.4 ? rgb('#c9362f') : rgb('#5fa0c8')), sleevePaint: () => rgb('#5fa0c8') },
  bottom: { kind: 'largo', color: '#4a4f62' },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#d9d4c8', accent: '#c9362f' },
  details: (S) => [ROPA.bolsillo(S, 4.4, 0, '#a82a26', [1.4, 2]), ...[1, -1].map((s) => ROPA.tira(S, 10, 13.6, s * 1.8, 0.5, { color: '#a82a26', g: `del${s}` }))],
};

/** La de las empanadas: rodete, delantal con volados y la canasta. */
const EMPANADERA = {
  k: 0.96,
  skin: '#b87a54',
  hair: { style: 'rodete', color: '#5a4a50', tie: '#f2c23a' },
  brows: { color: '#4a3a40', r: 0.5, y: 4 },
  lashes: true,
  lips: '#b5384a',
  cheeks: 1,
  nose: { r: 1.4 },
  hat: { style: 'vincha', color: '#f2c23a' },
  body: { bust: 1, belly: 0.9, wide: 1.04 },
  top: { kind: 'vestido', color: '#3f8f9a', sleeve: 'corta', long: 9.5, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0.4 && Math.abs(z) < 3.4 ? rgb('#fff6e6') : rgb('#3f8f9a')), sleevePaint: () => rgb('#3f8f9a') },
  bottom: { kind: 'nada' },
  shoes: { kind: 'sandalia', color: '#c9402f', sole: '#e0bd84' },
  details: (S) => ROPA.cuello(S, '#ffffff'),
};

/** El talabartero, con la montura nueva a upa. */
const TALABARTERO = {
  k: 1,
  skin: '#8a5a3e',
  hair: { style: 'rulos', color: '#2a1f20', r: 1.3, count: 80 },
  brows: { r: 0.6, y: 3.9 },
  nose: { r: 1.45 },
  glasses: { color: '#e0ad45' },
  body: { wide: 1 },
  top: { kind: 'camisa', color: '#e8b04a', sleeve: 'larga', long: 1.6, trim: '#c98f34', cuff: '#c98f34', paint: (x, y, z) => (Math.abs(Math.sin(y * 1.1)) < 0.2 || Math.abs(Math.sin(z * 1.1)) < 0.2 ? rgb('#c9562f') : rgb('#e8b04a')), sleevePaint: (x, y) => (Math.abs(Math.sin(y * 1.1)) < 0.2 ? rgb('#c9562f') : rgb('#e8b04a')) },
  bottom: { kind: 'largo', color: '#3f5a4a' },
  shoes: { kind: 'zapato', color: '#7a4a30', sole: '#3a241e' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const abrazando = (y, face, x = 7.4) => (p, dy = 0) => ({ ...p, arms: [{ hand: [x, y + dy, 5], pole: [-0.7, -1, 0.7] }, { hand: [x, y + dy, -5], pole: [-0.7, -1, -0.7] }], grips: [false, false], face });
const mateando = (p, dy = 0) => ({ ...p, arms: [{ hand: [8.4, 6 + dy, 4.4], pole: [-0.6, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa', brows: 0.2 }, chest: { ...p.chest, lean: -0.03 } });
const zambeando = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [8.6, 13.6 + dy + 0.6 * Math.sin(TAU * t), 6], pole: [0, -1, 0.8] }, { hand: [3.4, -0.4 + dy, -8.4], pole: [-0.6, 0.2, -1] }], grips: [true, false], face: { mouth: 'sonrisa', browUp: 0.4 }, head: { ...p.head, lean: -0.08 } });
const bombeando = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [7.6, 4.6 + dy + 1.6 * Math.sin(TAU * t), 8], pole: [-0.6, -0.4, 1] }, { hand: [8.4, 5 + dy - 1.6 * Math.sin(TAU * t), -7.4], pole: [-0.6, -0.4, -1] }], grips: [true, true], face: { mouth: 'abierta', browUp: 0.4 } });

export const MATADEROS = {
  gaucho: anda(GAUCHO, 22, [46, 62], 20, mateando, (S) => mate(S)),
  paisana: anda(PAISANA, 20, [50, 66], 20, zambeando, (S, f) => [trenzas(S, '#2f1f22', '#ffd23f', 0.5 * mece(f)), panuelito(S, mece(f)), ...[0, 1, 2].map((i) => ball(S.head, [2.4 - i * 2.4, 5.6 + i * 0.8, 5.6 - i * 0.5], [1.4, 1.4, 0.9], { color: ['#ffd23f', '#ffffff', '#ff8ab0'][i], skin: 0.5 }))]),
  bombisto: anda(BOMBISTO, 21, [50, 62], 20, bombeando, (S, f) => bombo(S, mece(f))),
  asador: anda(ASADOR, 20, [50, 60], 21, abrazando(-0.2, { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => choris(S, mece(f))),
  empanadera: anda(EMPANADERA, 19, [50, 60], 20, abrazando(-1.6, { mouth: 'abierta', browUp: 0.4 }), (S, f) => canasta(S, mece(f))),
  talabartero: anda(TALABARTERO, 20, [50, 64], 20, abrazando(-0.4, { mouth: 'recta', browUp: 0.5 }), (S, f) => montura(S, mece(f))),
};
Object.values(MATADEROS).forEach(conParado);
