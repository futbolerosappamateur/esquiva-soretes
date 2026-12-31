// La gente que sólo anda por Villa Devoto, el barrio donde nevó una vez y nunca se derritió: la nena de la pala, el nene de la
// bola de nieve, la del pingüino, el esquiador, el del bufandón y la del trineo. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, BLANCO, NIEVE] = ['#ecb83c', '#2f2a3a', '#ffffff', '#f4faff'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
/** Las tapas chatas de un cilindro (el corte es la distancia al borde). */
const corte = (y0, y1) => (x, y) => Math.min(y - y0, y1 - y);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El gorro de lana, con la vuelta y el pompón. */
export function gorro(S, a, b, pompon = BLANCO) {
  const H = S.head;
  return [
    ball(H, [-0.8, 6, 0], [9.8, 11.4, 9.8], { color: (x, y) => rgb(mod(y, 5) < 2.4 ? a : b), skin: 0.8, cut: corte(5, 30) }), roll(H, [-0.8, 4.4, 0], [-0.8, 8.4, 0], 10.6, 10.6, { color: a, skin: 1, cut: corte(4.4, 8.4) }),
    ...[[0, 0, 0], [1.6, 0.8, 1.4], [-1.6, 0.6, 1.2], [0.4, 1.4, -1.6]].map(([x, y, z]) => ball(H, [-0.8 + x, 18.4 + y, z], [2.7, 2.7, 2.7], { color: pompon, g: 'pompon', k: 0.6, skin: 1 })),
  ];
}
/** La bufanda: `largo`, lo que cuelga por delante. */
const bufanda = (S, a, b, largo = 9, r = 2.6) => { const raya = (x, y, z) => rgb(mod(x * 0.6 + y + z, 5) < 2.5 ? a : b); return [ring(S.chest, [0.4, 9.4, 0], [6.4, 6.8], r, { color: raya, skin: 0.8 }), roll(S.chest, [7, 8, 3], [8.6, 8 - largo, 4], r * 0.9, r, { color: raya, skin: 0.8 })]; };
/** La pala de juntar nieve (y lo que venga). */
export function pala(S, arm = 0, sway = 0) {
  const F = enMano(S, arm, [0, 0, 0], { lean: 0.2 + 0.04 * sway });
  return [roll(F, [0, -12, 0], [0, 20, 0], 1.1, 1.1, { color: '#b8783a', skin: 0.2 }), block(F, [0, 26, 0], [1.2, 6.4, 5.6], 1, { color: '#e8432f', skin: 0.1, shine: 0.8 }), roll(F, [0, -13, -3], [0, -13, 3], 1.3, 1.3, { color: '#e8432f', skin: 0.1 }), ball(F, [1, 27.4, 0], [2.6, 5, 5], { color: NIEVE, skin: 0.6 })];
}
/** Una bola de nieve casi tan grande como él. */
const bolon = (S) => { const F = enMano(S, 0, [1.4, 6, -7]); return [ball(F, [0, 0, 0], [11, 11, 11], { color: NIEVE, skin: 0.9, shine: 0.3 }), ...[[7, 5, 6], [-3, 7, 8], [6, -4, 8]].map((p) => ball(F, p, [3, 2.6, 2.6], { color: BLANCO, g: 'bola', k: 1, skin: 0.6 }))]; };
/** El pingüino que la adoptó. */
export function pinguino(S, sway = 0) {
  const F = enMano(S, 0, [1, 3, -6], { lean: 0.06 * sway });
  return [
    ball(F, [0, 0, 0], [6.4, 8.6, 6.6], { color: '#3a4058', skin: 0.1, shine: 0.6 }), ball(F, [2, -0.6, 0], [5.4, 7.4, 5.4], { color: BLANCO, skin: 0 }), ball(F, [0.4, 10.4, 0], [5.2, 5, 5.2], { color: '#3a4058', skin: 0.1, shine: 0.6 }), ...[1, -1].flatMap((s) => [ball(F, [3.4, 11, s * 2.2], [2.4, 2.4, 2.2], { color: BLANCO, skin: 0 }), ball(F, [5.4, 11.4, s * 2.6], [0.8, 1.1, 0.8], { color: NEGRO, skin: 0, shine: 1 }), ball(F, [-0.6, 0.4 + sway, s * 6.6], [2, 5.6, 1.6], { color: '#2f3448', skin: 0.1 }), ball(F, [2.6, -8.4, s * 2.6], [3.4, 1.4, 2.2], { color: '#ff9a2a', skin: 0 })]),
    roll(F, [5, 9, 0], [9.4, 8.4, 0], 1.8, 0.7, { color: '#ff9a2a', skin: 0 }), ring(F, [0.2, 6.6, 0], [4.6, 4.8], 1.3, { color: '#e8432f', skin: 0.6 }),
  ];
}
/** Los esquíes al hombro, y las antiparras en la frente. */
const esquies = (S, sway = 0) => { const F = joint(S.chest, [-1, 9, -8.6], { lean: 0.5 + 0.03 * sway }); return [[0, '#e8432f'], [2.8, '#ffcf3a']].flatMap(([z, c]) => [block(F, [z * 0.6, 4, z - 1], [1.1, 27, 1.9], 0.6, { color: (x, y) => rgb(mod(y, 12) < 4 ? BLANCO : c), skin: 0, shine: 0.7 }), roll(F, [z * 0.6, 30, z - 1], [z * 0.6 + 4, 35, z - 1], 1.4, 1, { color: c, skin: 0 })]); };
const antiparras = (S) => { const H = S.head; return [ring(H, [-0.4, 6, 0], [10.4, 10.2], 1.2, { color: '#3a3448', skin: 0 }), ...[1, -1].map((s) => ball(H, [8.6, 6.6, s * 3.8], [2.4, 3, 3.6], { color: '#ff9a3a', skin: 0, shine: 1 }))]; };
/** El trineo, con la soga. */
const trineo = (S, sway = 0) => { const F = enMano(S, 0, [0, -6, 2.4], { lean: 0.1 + 0.05 * sway }); return [...[0, 1, 2].map((k) => block(F, [0, 1, k * 2.8 - 2.8], [15, 0.8, 1.2], 0.4, { color: k % 2 ? '#ffcf3a' : '#e8432f', skin: 0.2, shine: 0.4 })), ...[1, -1].flatMap((s) => [roll(F, [-15, -5, s * 3.4], [14, -5, s * 3.4], 0.9, 0.9, { color: '#b8783a', skin: 0.1 }), roll(F, [14, -5, s * 3.4], [19, 0, s * 3.4], 0.9, 0.9, { color: '#b8783a', skin: 0.1 }), ...[-9, 8].map((x) => roll(F, [x, -5, s * 3.4], [x, 1, s * 3.4], 0.8, 0.8, { color: '#b8783a', skin: 0.1 }))]), roll(F, [0, 1, 0], [0, 6, -1], 0.6, 0.6, { color: '#f4ecd8', skin: 0 })]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La nena de la pala: hace muñecos todo el año. */
export const NENA = {
  k: 0.88, skin: '#f0c098', cheeks: 3,
  hair: { style: 'melena', color: '#7a3a1c' }, brows: { color: '#7a3a1c', r: 0.8, y: 3.6 }, lashes: true, nose: { r: 1.3 }, body: { wide: 1.14 },
  top: { kind: 'campera', color: '#4fb8f0', sleeve: 'larga', long: 7, trim: BLANCO, cuff: BLANCO },
  bottom: { kind: 'largo', color: '#5a4ab0' }, shoes: { kind: 'zapato', color: '#e8568a', sole: BLANCO, accent: BLANCO },
};
const BOLERO = {
  k: 0.86, skin: '#b87848', cheeks: 2.6,
  hair: { style: 'corto', color: '#241814' }, brows: { color: '#241814', r: 0.9, y: 3.6 }, nose: { r: 1.4 }, body: { wide: 1.14 },
  top: { kind: 'campera', color: '#ff8a3a', sleeve: 'larga', long: 6, trim: '#ffe08a', cuff: '#ffe08a' },
  bottom: { kind: 'largo', color: '#3a6a5a' }, shoes: { kind: 'zapato', color: '#6a4424', sole: '#2a1a10', accent: ORO },
};
export const PINGUINERA = {
  k: 1, skin: '#e8b48c', cheeks: 2.6,
  hair: { style: 'corto', color: '#d8d4e0' }, brows: { color: '#b8b4c4', r: 1, y: 3.8 }, lashes: true, lips: '#d8405a', nose: { r: 1.8 }, body: { bust: 0.7, wide: 1.16 },
  top: { kind: 'campera', color: '#c84a7a', sleeve: 'larga', long: 10, trim: BLANCO, cuff: BLANCO },
  bottom: { kind: 'largo', color: '#4a3a5a' }, shoes: { kind: 'zapato', color: '#8a5a34', sole: BLANCO, accent: BLANCO },
};
const ESQUIADOR = {
  k: 1.04, skin: '#d89a6c', cheeks: 2.8,
  hair: { style: 'corto', color: '#c8803a' }, brows: { color: '#a8642a', r: 1.2, y: 3.6 }, nose: { r: 2.2 }, body: { wide: 1.12 },
  top: { kind: 'campera', color: '#3fa87a', sleeve: 'larga', long: 6, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'largo', color: '#2f4a8a' }, shoes: { kind: 'zapato', color: '#e8ecf4', sole: NEGRO, accent: '#e8432f' },
};
const BUFANDON = {
  k: 1.02, skin: '#f4c8a8', cheeks: 3,
  hair: { style: 'corto', color: '#3a2a20' }, brows: { color: '#3a2a20', r: 1.3, y: 4 }, nose: { r: 2.4 }, body: { wide: 1.14 },
  top: { kind: 'campera', color: '#6a6a8a', sleeve: 'larga', long: 9, trim: '#4a4a68', cuff: '#4a4a68' },
  bottom: { kind: 'largo', color: '#5a4438' }, shoes: { kind: 'zapato', color: '#3a2a20', sole: '#140c08', accent: ORO },
};
const TRINEERA = {
  k: 0.98, skin: '#8a5438', cheeks: 2.2,
  hair: { style: 'melena', color: '#1c1210' }, brows: { color: '#1c1210', r: 0.9, y: 3.8 }, lashes: true, lips: '#d84a5a', nose: { r: 1.7 }, body: { bust: 0.6, wide: 1.1 },
  top: { kind: 'campera', color: '#ffcf3a', sleeve: 'larga', long: 6, trim: '#e8432f', cuff: '#e8432f' },
  bottom: { kind: 'largo', color: '#a83a4a' }, shoes: { kind: 'zapato', color: '#4a6ac0', sole: BLANCO, accent: BLANCO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const DEVOTO = {
  'nena-pala': anda(NENA, 18, [84, 100], 32, dos([10, 3, 8], [3, 3, -10], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => [...gorro(S, '#e8432f', BLANCO), ...bufanda(S, '#ffcf3a', '#e8432f', 8, 2), ...pala(S, 0, mece(f))]),
  'nene-bola': anda(BOLERO, 17, [80, 96], 32, dos([11, 2, 7], [11, 2, -7], { mouth: 'sonrisa', browUp: 0.6 }, -0.08, [false, false]), (S) => [...gorro(S, '#3f8fd0', '#ffe08a', '#ffcf3a'), ...bolon(S)]),
  pinguinera: anda(PINGUINERA, 16, [80, 100], 32, dos([11, 1, 6], [11, 1, -6], { mouth: 'sonrisa', browUp: 0.5 }, 0, [false, false]), (S, f) => [...gorro(S, '#5a4ab0', '#b8a8f0', '#ff9ac0'), ...pinguino(S, mece(f))]),
  esquiador: anda(ESQUIADOR, 18, [104, 122], 52, dos([4, 9, -11], [6, 1, 11], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => [...antiparras(S), ...esquies(S, mece(f))]),
  bufandon: anda(BUFANDON, 17, [84, 104], 38, dos([7, 0, 11], [6, 1, -11], { mouth: 'recta', browUp: 0.5 }), (S, f) => [...gorro(S, '#3a8a5a', '#8ad0a0'), ...bufanda(S, '#e8432f', '#fff4d8', 24, 3.4), roll(S.chest, [-6, 9, -2], [-19, 4 + 2 * mece(f), -3], 3, 3.2, { color: (x) => rgb(mod(x, 5) < 2.5 ? '#e8432f' : '#fff4d8'), skin: 0.8 })]),
  trineera: anda(TRINEERA, 18, [88, 100], 38, dos([5, 0, 12], [5, 2, -11], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => [...gorro(S, '#e8568a', BLANCO), ...trineo(S, mece(f))]),
};
Object.values(DEVOTO).forEach(conParado);
