// La gente que sólo anda por Flores, el barrio donde todo florece: la del vivero, el enamorado del ramo, la nena
// disfrazada de flor, el nene de la regadera, la abuela de las rosas y la perfumista. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, drum, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, BLANCO, VERDE, BARRO] = ['#ecb83c', '#ffffff', '#4aa04a', '#d8703a'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
/** Una flor de frente: el centro y sus pétalos. */
const flor = (F, [x, y, z], r, color, centro = '#ffd23f', n = 6) => [ball(F, [x, y, z + r * 0.35], [r * 0.5, r * 0.5, r * 0.4], { color: centro, skin: 0.1 }), ...Array.from({ length: n }, (_, k) => ball(F, [x + r * 0.78 * Math.sin((k * TAU) / n), y + r * 0.78 * Math.cos((k * TAU) / n), z], [r * 0.48, r * 0.48, r * 0.3], { color, skin: 0.1 }))];

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Una maceta con un girasol que mira para adelante. */
export const maceta = (S, sway = 0) => { const F = enMano(S, 0, [2.4, -2, 1], { lean: 0.12 + 0.07 * sway }); return [drum(F, [0, 0, 0], [3.9, 3.9], 3, 0.6, { color: BARRO, skin: 0.4 }), ring(F, [0, 2.8, 0], [4.1, 4.1], 0.8, { color: '#c05a2a', skin: 0.3 }), roll(F, [0, 2.6, 0], [0.4, 9, 0], 0.7, 0.6, { color: VERDE, skin: 0.2 }), ball(F, [2.4, 5, 0.8], [2.2, 0.9, 1.2], { color: '#5ab84a', skin: 0.2 }), ball(F, [-1.8, 5.8, 0.8], [2, 0.8, 1.2], { color: '#5ab84a', skin: 0.2 }), ...flor(F, [0.9, 11, 1], 4.4, ORO, '#7a4a24', 9)]; };
/** El ramo del enamorado, envuelto en papel. */
const ramo = (S, sway = 0) => { const F = enMano(S, 0, [1, 0, 1], { lean: 0.34 + 0.08 * sway }); return [roll(F, [0, -4.6, 0], [0, 5.6, 0], 1.6, 5.2, { color: '#fff0f4', skin: 0.3 }), ball(F, [0, -1.6, 2], [2, 1.2, 1.2], { color: '#e8432f', skin: 0.1 }), ...[[-4, 7.6, 1.6, '#ff5a7a'], [4, 7.6, 1.6, '#ffcf3a'], [0, 9.4, 2.8, '#e8432f'], [-2.6, 12, 0.6, '#c88aff'], [3, 12, 0.6, '#ff8ab4']].flatMap(([x, y, z, c], i) => flor(F, [x, y, z], 3, c, i === 1 ? '#8a4a1a' : '#ffe88a', 5)), ...[-6, 6].map((x) => ball(F, [x, 6, -0.4], [2.4, 1.4, 1], { color: VERDE, skin: 0.2 }))]; };
/** El disfraz de flor: los pétalos alrededor de la cabeza. */
const petalos = (S, sway = 0) => { const H = S.head; return Array.from({ length: 10 }, (_, k) => { const a = (k * TAU) / 10 + 0.05 * sway; return ball(H, [-1 + 14 * Math.cos(a), 1 + 14 * Math.sin(a), -5], [5, 5, 2.4], { color: k % 2 ? '#ff7aa8' : '#ff9cc0', skin: 0.2 }); }); };
/** La regadera, que va goteando. */
const regadera = (S, f = {}) => { const F = enMano(S, 0, [1, -4.6, 0], { lean: -0.12 + 0.1 * mece(f) }); const gota = mod((f.t ?? 0) * 2, 1); return [drum(F, [0, 0, 0], [4.6, 3.9], 3.8, 0.9, { color: '#3f9ae0', skin: 0.2, shine: 0.7 }), ring(F, [0, 1.8, 0], [4.8, 4.1], 0.5, { color: BLANCO, skin: 0 }), roll(F, [3.4, -2, 0], [9.4, 3.4, 0], 1.1, 0.9, { color: '#3f9ae0', skin: 0.1 }), ball(F, [10, 4, 0], [1.5, 2.2, 2.2], { color: '#ffcf3a', skin: 0, shine: 0.6 }), ...[0, 0.5].map((d) => ball(F, [11.6 + 1.4 * mod(gota + d, 1), 3 - 8 * mod(gota + d, 1), 0.4], [0.7, 1, 0.7], { color: '#8ae0ff', skin: 0, shine: 1 })), ...[0, 1, 2, 3].map((k) => roll(F, [-4 * Math.cos(k * 0.7 - 1.05) - 1, 1 + 4.6 * Math.sin(k * 0.7 - 0.2), 0], [-4 * Math.cos(k * 0.7 - 0.35) - 1, 1 + 4.6 * Math.sin(k * 0.7 + 0.5), 0], 0.7, 0.7, { color: '#2a6ab0', skin: 0 }))]; };
/** La canasta de rosas. */
const canasta = (S, sway = 0) => { const F = enMano(S, 0, [1, -6.4, 1], { lean: 0.07 * sway }); return [drum(F, [0, 0, 0], [6.4, 4.6], 2.8, 0.8, { color: '#c98d4e', skin: 0.5 }), ...[-1.2, 1.2].map((y) => ring(F, [0, y, 0], [6.6, 4.8], 0.5, { color: '#a86a34', skin: 0.3 })), ...[[-4, 4, 1.6, '#e8324a'], [0, 4.8, 2.6, '#ff6a8a'], [4, 4, 1.6, '#e8324a'], [-2, 6, -1, '#ffb0c4'], [2.4, 6, -1, '#ff6a8a']].flatMap(([x, y, z, c]) => [ball(F, [x, y, z], [2.5, 2.3, 2.3], { color: c, skin: 0.3 }), ball(F, [x + 0.2, y + 0.7, z + 1.7], [1.1, 0.9, 0.8], { color: '#a81a34', skin: 0.1 })]), ...[-6, 6].map((x) => ball(F, [x, 3.4, 0.6], [1.8, 1, 1], { color: VERDE, skin: 0.2 })), ...Array.from({ length: 6 }, (_, k) => { const p = (q) => [5.8 * Math.cos((q * Math.PI) / 6), 1 + 7.4 * Math.sin((q * Math.PI) / 6), -0.6]; return roll(F, p(k), p(k + 1), 0.7, 0.7, { color: '#a86a34', skin: 0.3 }); })]; };
/** El frasco de perfume con su perita. */
const perfume = (S, f = {}) => { const F = enMano(S, 0, [1.4, 2, 1], { lean: 0.06 * mece(f) }); const p = 1 + 0.16 * mece({ t: (f.t ?? 0) * 2 }); return [ball(F, [0, 0, 0], [5, 5, 3.4], { color: '#c8a0ff', skin: 0, shine: 1 }), ball(F, [0, -0.4, 1.6], [3, 3, 2.4], { color: '#e8d4ff', skin: 0, shine: 1 }), roll(F, [0, 4.6, 0], [0, 7.4, 0], 1.6, 1.6, { color: ORO, skin: 0, shine: 1 }), roll(F, [0, 7.4, 0], [3.4, 7.4, 0], 1, 0.8, { color: ORO, skin: 0, shine: 1 }), roll(F, [0, 7.4, 0], [-4, 6.6, 1], 0.5, 0.5, { color: '#e85a8a', skin: 0 }), ball(F, [-5.4, 6, 1.2], [2.2 * p, 2 * p, 2 * p], { color: '#ff7aa8', skin: 0.1, shine: 0.5 }), ...[0, 1, 2].map((k) => ball(F, [6.4 + k * 2.4, 7.6 + (k - 1) * 1.6 * p, 0], [0.9 + k * 0.2, 0.9 + k * 0.2, 0.9], { color: '#ffe4f4', skin: 0, shine: 0.6 }))]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

export const VIVERISTA = {
  k: 1, skin: '#e0a878', cheeks: 2.8,
  hair: { style: 'melena', color: '#7a3a1a' }, brows: { color: '#5a2a12', r: 1, y: 3.8 }, lashes: true, lips: '#d8405a', nose: { r: 1.8 }, hat: { style: 'ala', color: '#f0cc6a' }, body: { bust: 0.6, wide: 1.12 },
  top: { kind: 'camisa', color: '#ff8aa8', sleeve: 'corta', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(Math.abs(z) < 5.4 && y < 9 ? '#4a9a5a' : '#ff8aa8') },
  bottom: { kind: 'largo', color: '#4a6a9a' }, shoes: { kind: 'zapato', color: '#3f8a4a', sole: '#1e4a26', accent: ORO },
};
const ENAMORADO = {
  k: 1.04, skin: '#8e5636', cheeks: 3,
  hair: { style: 'corto', color: '#1c1210' }, brows: { color: '#1c1210', r: 1.2, y: 3.9 }, nose: { r: 2.1 }, body: { wide: 1.08 },
  top: { kind: 'camisa', color: '#fffaf0', sleeve: 'larga', long: 5, trim: '#e8432f', cuff: '#e8432f', paint: (x, y, z) => rgb(Math.abs(z) < 1.3 && x > 0 ? '#e8432f' : '#fffaf0') },
  bottom: { kind: 'largo', color: '#3a4a8a' }, shoes: { kind: 'zapato', color: '#2a2430', sole: '#14101a', accent: BLANCO },
};
const NENA_FLOR = {
  k: 0.84, skin: '#f8d0b0', cheeks: 3,
  hair: { style: 'corto', color: '#e8b84a' }, brows: { color: '#b87a2a', r: 0.9, y: 3.7 }, lashes: true, lips: '#e06a7a', nose: { r: 1.5 }, body: { wide: 1.08 },
  top: { kind: 'remera', color: '#6ac85a', sleeve: 'larga', long: 6, trim: '#3f9a3a', cuff: '#3f9a3a' },
  bottom: { kind: 'largo', color: '#4aa84a' }, shoes: { kind: 'zapatilla', color: '#8a5a34', sole: '#5a3a1e', accent: '#8a5a34' },
};
const NENE_REGADERA = {
  k: 0.86, skin: '#c88a5a', cheeks: 3,
  hair: { style: 'rulos', color: '#3a1f14' }, brows: { color: '#2a140c', r: 1, y: 3.6 }, nose: { r: 1.5 }, body: { wide: 1.12 },
  top: { kind: 'remera', color: '#ffcf3a', sleeve: 'corta', long: 5, trim: '#e8832f', cuff: '#e8832f', paint: (x, y) => rgb(mod(y + 60, 5) < 1.6 ? '#ff9a3a' : '#ffcf3a') },
  bottom: { kind: 'corto', color: '#3a7a5a' }, shoes: { kind: 'zapatilla', color: '#e8432f', sole: BLANCO, accent: BLANCO },
};
const ABUELA_ROSAS = {
  k: 0.97, skin: '#f4c8a0', cheeks: 3,
  hair: { style: 'rulos', color: '#f0ecf4' }, brows: { color: '#b4aebc', r: 1, y: 3.7 }, lashes: true, lips: '#d8304a', nose: { r: 2 }, body: { bust: 0.9, wide: 1.2, belly: 0.3 },
  top: { kind: 'camisa', color: '#5ab0c8', sleeve: 'larga', long: 7, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(mod(y + 60, 6) < 2 && mod(z + 60 + 3 * (Math.floor((y + 60) / 6) % 2), 6) < 2 ? '#ffb0c4' : '#5ab0c8') },
  bottom: { kind: 'largo', color: '#a84a6a' }, shoes: { kind: 'zapato', color: '#6a3a2a', sole: '#2a1610', accent: ORO },
};
const PERFUMISTA = {
  k: 1.02, skin: '#f0bc94', cheeks: 2.7,
  hair: { style: 'rodete', color: '#2a1a24' }, brows: { color: '#2a1a24', r: 0.9, y: 4 }, lashes: true, lips: '#a82a6a', nose: { r: 2.3 }, hat: { style: 'vincha', color: '#c8a0ff' }, body: { bust: 0.7, wide: 1.06 },
  top: { kind: 'saco', color: '#8a5ac8', sleeve: 'larga', long: 7, trim: '#ffd0f0', cuff: '#ffd0f0', paint: (x, y, z) => rgb(Math.abs(z) < 1.4 && x > 0 ? '#ffd0f0' : '#8a5ac8') },
  bottom: { kind: 'largo', color: '#4a2f6a' }, shoes: { kind: 'zapato', color: '#e85a9a', sole: '#5a1a3a', accent: ORO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const FLORES = {
  viverista: anda(VIVERISTA, 17, [96, 106], 36, dos([11, -2, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => maceta(S, mece(f))),
  enamorado: anda(ENAMORADO, 16, [100, 108], 36, dos([11, 0, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.8 }), (S, f) => ramo(S, mece(f))),
  'nena-flor': anda(NENA_FLOR, 19, [96, 108], 42, dos([6, 2, 10], [6, 2, -10], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => petalos(S, mece(f))),
  'nene-regadera': anda(NENE_REGADERA, 19, [98, 92], 36, dos([10, 0, 8], [4, 0, -9], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => regadera(S, f)),
  'abuela-rosas': anda(ABUELA_ROSAS, 16, [96, 104], 36, dos([10, 1, 9], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => canasta(S, mece(f))),
  perfumista: anda(PERFUMISTA, 16, [100, 108], 36, dos([11, 0, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => perfume(S, f)),
};
Object.values(FLORES).forEach(conParado);
