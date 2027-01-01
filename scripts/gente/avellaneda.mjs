// La gente que sólo anda por Parque Avellaneda, el barrio del parque de diversiones: la tacera, el vendedor de copos, el
// forzudo, la boletera, la nena del molinillo y el nene del peluche. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, BLANCO] = ['#ecb83c', '#2f2a3a', '#ffffff'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

const COLORES = ['#e8432f', '#ffcf3a', '#4f9af0', '#5ab84a', '#a870f0', '#ff8ab4'];
/** La galerita de la función, apenas torcida. */
export const galerita = (S) => { const H = S.head; return [ball(H, [-1, 8.6, 0], [13.4, 1.6, 13], { color: '#e8432f', skin: 0.3 }), roll(H, [-1.4, 9, 0], [-2, 17, 0], 7.4, 8, { color: '#e8432f', skin: 0.3 }), roll(H, [-1.4, 10.4, 0], [-1.5, 12, 0], 8.6, 8.6, { color: '#ffcf3a', skin: 0.1 })]; };
/** La tacita de adorno, que usa de bocina. */
export const tacita = (S, sway = 0) => { const F = enMano(S, 0, [3, 3, 0], { lean: 0.16 * sway }); return [roll(F, [0, -3.4, 0], [0, 3.6, 0], 4, 6.4, { color: '#5aa8f0', skin: 0.1, shine: 0.9 }), ball(F, [0, 5.6, 0], [7, 1.3, 7], { color: BLANCO, skin: 0, shine: 0.8 }), ...[-1, 0, 1].map((k) => ball(F, [3.4 * k, 0.6, 5.2 - Math.abs(k)], [1.3, 1.3, 0.8], { color: BLANCO, skin: 0 }))]; };
/** La vara con los copos de azúcar. */
const copos = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: 0.5 + 0.06 * sway }); return [roll(F, [0, -12, 0], [0, 24, 0], 0.9, 0.9, { color: '#c98d4e', skin: 0.2 }), ...[['#ff9ad0', 4.4, 10], ['#8ad8ff', -3, 19], ['#ffe49a', 4.4, 26]].flatMap(([col, x, y]) => [ball(F, [x, y, 0], [5.6, 5.4, 5.2], { color: col, skin: 1 }), ball(F, [x * 1.5, y - 2, 1], [3.6, 3.4, 3.6], { color: col, skin: 1 })])]; };
/** La pesa, que de cerca es de telgopor. */
const pesa = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: 1.571 + 0.06 * sway }); return [roll(F, [0, -9, 0], [0, 9, 0], 1.3, 1.3, { color: '#a8b4c8', skin: 0, shine: 0.9 }), ...[-1, 1].flatMap((d) => [ball(F, [0, d * 12, 0], [6, 6, 6], { color: '#3a3a4a', skin: 0.2, shine: 0.6 }), ball(F, [-1.6, d * 12, 5.4], [1.8, 1.8, 0.9], { color: BLANCO, skin: 0 })])]; };
/** La tira de boletos, que no se termina más. */
const tira = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0]); return Array.from({ length: 8 }, (_, k) => roll(F, [2 + 3.4 * Math.sin(k * 0.9 + 0.4 * sway), 2 - k * 2.5, 0], [2 + 3.4 * Math.sin((k + 0.8) * 0.9 + 0.4 * sway), -k * 2.5, 0], 2.3, 2.3, { color: k % 2 ? '#ffe49a' : '#ff8ab4', skin: 0.1 })); };
/** El molinillo, que gira cuando ella camina. */
const molinillo = (S, f = {}) => { const F = enMano(S, 0, [0, 0, 0], { lean: 0.75 }); const g = (f.t ?? 0) * TAU * 0.25; return [roll(F, [0, -5, 0], [0, 13, 0], 0.8, 0.8, { color: BLANCO, skin: 0.1 }), ...[0, 1, 2, 3].map((k) => { const a = g + k * 1.571; return ball(F, [4.6 * Math.cos(a), 14 + 4.6 * Math.sin(a), 1.4], [3.6, 3.6, 1], { color: COLORES[k], skin: 0.1, shine: 0.6 }); }), ball(F, [0, 14, 2.6], [1.5, 1.5, 1.2], { color: '#ffe08a', skin: 0, shine: 0.9 })]; };
/** El peluche que se ganó, más grande que la mochila. */
const peluche = (S, sway = 0) => { const F = enMano(S, 0, [3, 0, -6], { lean: 0.05 * sway }); const P = '#8ad0a0'; return [ball(F, [0, -4, 0], [6, 7, 5.4], { color: P, skin: 0.9 }), ball(F, [1, -4, 3], [4, 5, 3.4], { color: '#e8fff0', skin: 0.8 }), ball(F, [0, 7, 0], [6.4, 6, 6], { color: P, skin: 0.9 }), ...[-1, 1].flatMap((d) => [ball(F, [-1, 12.4, d * 4.4], [2.4, 2.6, 2], { color: P, skin: 0.9 }), ball(F, [5.4, 8.4, d * 2.4 + 1], [1.1, 1.4, 1], { color: NEGRO, skin: 0, shine: 1 }), ball(F, [2, -11, d * 3.4], [3.6, 2.6, 2.6], { color: P, skin: 0.9 })]), ball(F, [6, 5.4, 0.6], [1.8, 1.4, 1.8], { color: '#3a5a4a', skin: 0 })]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

export const TACERA = {
  k: 1, skin: '#f4c8a0', cheeks: 2.8,
  hair: { style: 'melena', color: '#5a2a7a' }, brows: { color: '#4a1a6a', r: 0.9, y: 3.6 }, lashes: true, lips: '#d8305a', nose: { r: 1.8 }, body: { bust: 0.7, wide: 1.12 },
  top: { kind: 'vestido', color: '#ffcf3a', sleeve: 'larga', long: 12, trim: '#e8432f', cuff: '#e8432f', paint: (x, y, z) => rgb(mod(Math.floor((Math.atan2(z, x) + 4) * 3), 2) ? '#ffcf3a' : BLANCO) },
  bottom: { kind: 'calza', color: '#e8432f' }, shoes: { kind: 'zapato', color: '#4f6ad8', sole: BLANCO, accent: ORO },
};
const COPERO = {
  k: 1.02, skin: '#c88858', cheeks: 2.6,
  hair: { style: 'corto', color: '#2a1a18' }, brows: { color: '#2a1a18', r: 1.3, y: 3.4 }, nose: { r: 2.3 }, hat: { style: 'gorra', color: '#ff8ac4' }, body: { wide: 1.18 },
  top: { kind: 'camisa', color: '#ffb0d8', sleeve: 'corta', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(mod(z + 60, 6) < 3 ? '#ffb0d8' : BLANCO) },
  bottom: { kind: 'largo', color: '#4a6ac0' }, shoes: { kind: 'zapato', color: BLANCO, sole: '#8a94a8', accent: '#ff8ac4' },
};
const FORZUDO = {
  k: 1.06, skin: '#f0b890', cheeks: 2.6,
  hair: { style: 'corto', color: '#3a2418' }, brows: { color: '#3a2418', r: 1.6, y: 3.2 }, nose: { r: 2.6 }, body: { wide: 1.32 },
  top: { kind: 'remera', color: '#e8432f', sleeve: 'corta', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y) => rgb(mod(y + 60, 6) < 3 ? '#e8432f' : BLANCO) },
  bottom: { kind: 'corto', color: '#2f3a6a' }, shoes: { kind: 'zapato', color: '#3a2a24', sole: '#1a1210', accent: ORO },
};
const BOLETERA = {
  k: 1, skin: '#8e5636', cheeks: 2.6,
  hair: { style: 'rodete', color: '#e4e0e8' }, brows: { color: '#9a94a4', r: 1, y: 3.8 }, lashes: true, lips: '#c83a5a', nose: { r: 1.9 }, body: { bust: 0.8, wide: 1.18 },
  top: { kind: 'saco', color: '#3a5ac0', sleeve: 'larga', long: 8, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'largo', color: '#24346a' }, shoes: { kind: 'zapato', color: '#c83a4a', sole: BLANCO, accent: ORO },
};
const NENA_MOLINILLO = {
  k: 0.86, skin: '#f8d0b0', cheeks: 3,
  hair: { style: 'colita', color: '#d8983a' }, brows: { color: '#b87a2a', r: 0.8, y: 3.8 }, lashes: true, nose: { r: 1.4 }, body: { wide: 1.12 },
  top: { kind: 'vestido', color: '#5ac8c0', sleeve: 'corta', long: 11, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(Math.hypot(mod(y + 60, 7) - 3.5, mod(z + x + 60, 7) - 3.5) < 1.7 ? BLANCO : '#5ac8c0') },
  bottom: { kind: 'calza', color: '#ff8a3a' }, shoes: { kind: 'zapato', color: '#e8432f', sole: BLANCO, accent: BLANCO },
};
const NENE_PELUCHE = {
  k: 0.86, skin: '#b87848', cheeks: 3,
  hair: { style: 'corto', color: '#1c1210' }, brows: { color: '#1c1210', r: 0.9, y: 3.6 }, nose: { r: 1.5 }, body: { wide: 1.14 },
  top: { kind: 'remera', color: '#ffb83a', sleeve: 'corta', long: 5, trim: '#a84ac0', cuff: '#a84ac0' },
  bottom: { kind: 'corto', color: '#a84ac0' }, shoes: { kind: 'zapato', color: '#4f9af0', sole: BLANCO, accent: BLANCO },
};
/** Los bigotes de punta del forzudo. */
const bigotes = (S) => [1, -1].flatMap((s) => [roll(S.head, [10.6, -2.8, s * 0.6], [9, -3.4, s * 4.4], 1.8, 1.4, { color: '#3a2418', skin: 0.8 }), roll(S.head, [9, -3.4, s * 4.4], [7.8, 0, s * 7], 1.3, 0.5, { color: '#3a2418', skin: 0.8 })]);

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const AVELLANEDA = {
  tacera: anda(TACERA, 17, [92, 112], 36, dos([12, 2, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => [...galerita(S), ...tacita(S, mece(f))]),
  algodonero: anda(COPERO, 16, [100, 112], 38, dos([14, 2, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => copos(S, mece(f))),
  forzudo: anda(FORZUDO, 15, [100, 106], 40, dos([11, -1, 10], [5, -1, -12], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => [...bigotes(S), ...pesa(S, mece(f))]),
  boletera: anda(BOLETERA, 16, [96, 106], 36, dos([11, 4, 9], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => tira(S, mece(f))),
  'nena-molinillo': anda(NENA_MOLINILLO, 18, [88, 92], 34, dos([12, 0, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => molinillo(S, f)),
  'nene-peluche': anda(NENE_PELUCHE, 17, [84, 92], 34, dos([10, 0, 6], [10, 0, -6], { mouth: 'sonrisa', browUp: 0.6 }, 0, [false, false]), (S, f) => peluche(S, mece(f))),
};
Object.values(AVELLANEDA).forEach(conParado);
