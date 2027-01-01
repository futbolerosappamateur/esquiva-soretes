// La gente que sólo anda por Liniers, el barrio de las herramientas: la ferretera, el albañil del balde, la electricista, la
// carpintera, el nene del casco y la nena de la cinta métrica. Todos inventados.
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

/** El pañuelo de la cabeza y el lápiz en la oreja. */
export const vincha = (S) => { const H = S.head; return [ball(H, [-1.4, 9, 0], [11.4, 4.6, 11.8], { color: (x, y, z) => rgb(mod(Math.floor((x + 40) / 3) + Math.floor((z + 40) / 3), 4) ? '#e8432f' : BLANCO), skin: 0.5 }), ball(H, [-3, 13.6, 0], [2.6, 2, 3], { color: '#e8432f', skin: 0.4 }), roll(H, [-7, 3.6, 11.6], [5, 5.6, 11.8], 1, 1, { color: '#ffcf3a', skin: 0.1 }), roll(H, [5, 5.6, 11.8], [7.4, 6, 11.8], 0.9, 0.3, { color: NEGRO, skin: 0 })]; };
/** El martillo de la casa. */
export const martillo = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: 0.75 + 0.16 * sway }); return [roll(F, [0, -7, 0], [0, 13, 0], 1.5, 1.3, { color: '#e8a45a', skin: 0.3 }), roll(F, [-5, 14, 0], [5.6, 14, 0], 3, 3, { color: '#b4c0d4', skin: 0.1, shine: 0.9 }), roll(F, [5.6, 14, 0], [7.4, 14, 0], 3.6, 3.6, { color: '#e8432f', skin: 0.1 }), roll(F, [-5, 14, 0], [-10, 11, 0], 2.4, 0.8, { color: '#b4c0d4', skin: 0.1, shine: 0.9 })]; };
/** El casco de obra, del color que toque. */
const casco = (S, col, claro) => { const H = S.head; return [ball(H, [-1, 8.6, 0], [12, 7.4, 12.2], { color: col, skin: 0.1, shine: 0.7 }), ball(H, [0.6, 8, 0], [14, 1.5, 13.2], { color: col, skin: 0.1, shine: 0.6 }), roll(H, [-7, 14, 0], [5, 14, 0], 2, 2, { color: claro, skin: 0.1, shine: 0.7 })]; };
/** El balde con mezcla, lleno hasta el borde. */
const balde = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: 0.07 * sway }); return [...[-1, 1].map((d) => roll(F, [0, 0, 0], [d * 5, -6, 0], 0.6, 0.6, { color: '#c0ccdc', skin: 0 })), roll(F, [0, -7, 0], [0, -15, 0], 5.8, 4.4, { color: '#3f8ae0', skin: 0.2, shine: 0.5, cut: (x, y) => 7 - y }), ball(F, [0, -6.8, 0], [5.4, 1.8, 5.4], { color: '#b8b0a8', skin: 1 }), roll(F, [2, -7, 2], [5, 0, 3], 0.9, 0.9, { color: '#a8683a', skin: 0.2 })]; };
/** La lamparita, que se prende sola en su mano. */
const lamparita = (S, sway = 0) => { const F = enMano(S, 0, [0, 1, 0], { lean: 0.1 * sway }); return [roll(F, [0, -2, 0], [0, 4, 0], 2.6, 2.6, { color: '#a8b4c8', skin: 0.1, shine: 0.9 }), ball(F, [0, 9, 0], [5, 5.8, 5], { color: sway > 0 ? '#fff8b0' : '#ffe86a', skin: 0, shine: 1 }), ...[0, 1, 2, 3, 4].map((k) => { const a = -0.3 + k * 0.94; return roll(F, [7.4 * Math.cos(a), 9 + 7.8 * Math.sin(a), 0], [(10 + sway) * Math.cos(a), 9 + (10.4 + sway) * Math.sin(a), 0], 0.8, 0.8, { color: '#ffcf3a', skin: 0 }); })]; };
/** El rollo de cable, al hombro. */
const cable = (S) => { const F = enMano(S, 1, [0, -6, 0]); return Array.from({ length: 12 }, (_, k) => { const p = (j) => [6.4 * Math.cos((j * TAU) / 12), 6.8 * Math.sin((j * TAU) / 12), 0]; return roll(F, p(k), p(k + 1), 1.9, 1.9, { color: '#e8432f', g: 'cable', k: 0.6, skin: 0.2 }); }); };
/** El serrucho, con los dientes para el piso. */
const serrucho = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: 1.35 + 0.08 * sway }); return [roll(F, [0, -4, 0], [0, 4, 0], 2.8, 2.8, { color: '#e8703a', skin: 0.3 }), ball(F, [0, 15, 0], [4.6, 13, 1], { color: '#ccd8e6', skin: 0, shine: 0.9 }), ...Array.from({ length: 7 }, (_, k) => roll(F, [3, 6 + k * 3, 0], [6.4, 6.6 + k * 3, 0], 1.1, 0.3, { color: '#ccd8e6', skin: 0 }))]; };
/** La cinta métrica, que mide todo lo que pasa. */
const cinta = (S, sway = 0) => { const F = enMano(S, 0, [1, 1, 0]); return [ball(F, [0, 0, 0], [4.8, 4.8, 3], { color: '#ffb81a', skin: 0.1, shine: 0.7 }), ball(F, [0, 0, 2.4], [2.4, 2.4, 1], { color: '#e8432f', skin: 0 }), ...Array.from({ length: 8 }, (_, k) => roll(F, [4 + k * 2.4, -2 + 0.3 * sway * k * 0.3, 0], [6.4 + k * 2.4, -2 + 0.3 * sway * (k + 1) * 0.3, 0], 1.7, 1.7, { color: k % 2 ? '#ffe89a' : '#ffffff', skin: 0 })), roll(F, [23.4, -2 + 0.72 * sway, 0], [23.4, -5.4 + 0.72 * sway, 0], 1.4, 1.2, { color: '#a8b4c8', skin: 0, shine: 0.8 })]; };
/** Su destornillador, que sirve de espada. */
const espadita = (S) => { const F = enMano(S, 0, [0, 0, 0], { lean: 2.4 }); return [roll(F, [0, -3, 0], [0, 3, 0], 1.6, 1.6, { color: '#4f9af0', skin: 0.2 }), roll(F, [0, 3, 0], [0, 11, 0], 0.9, 0.7, { color: '#ccd8e6', skin: 0, shine: 0.9 })]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

export const FERRETERA = {
  k: 1, skin: '#c88858', cheeks: 2.8,
  hair: { style: 'rodete', color: '#2a1a18' }, brows: { color: '#2a1a18', r: 1, y: 3.6 }, lashes: true, lips: '#c8405a', nose: { r: 2 }, body: { bust: 0.9, wide: 1.2 },
  top: { kind: 'vestido', color: '#3f6ac8', sleeve: 'larga', long: 12, trim: ORO, cuff: '#ffe9c0', paint: (x, y, z) => rgb(Math.abs(z) < 5 && y > -4 && y < 4 && x > 0 ? '#5a88e0' : '#3f6ac8') },
  bottom: { kind: 'calza', color: '#2a3a5a' }, shoes: { kind: 'zapato', color: '#a8683a', sole: '#3a2414', accent: ORO },
};
const ALBANIL = {
  k: 1.04, skin: '#8e5636', cheeks: 2.4,
  hair: { style: 'corto', color: '#1c1210' }, brows: { color: '#1c1210', r: 1.4, y: 3 }, nose: { r: 2.5 }, body: { wide: 1.2 },
  top: { kind: 'camisa', color: '#ff8a3a', sleeve: 'corta', long: 6, trim: '#fff4a0', cuff: '#fff4a0', paint: (x, y) => rgb(mod(y + 60, 12) < 3 ? '#fff4a0' : '#ff8a3a') },
  bottom: { kind: 'largo', color: '#5a6478' }, shoes: { kind: 'zapato', color: '#c8843a', sole: '#3a2414', accent: ORO },
};
const ELECTRICISTA = {
  k: 1, skin: '#f4c8a0', cheeks: 2.8,
  hair: { style: 'melena', color: '#d8642a' }, brows: { color: '#b84a1a', r: 0.9, y: 3.8 }, lashes: true, lips: '#d8506a', nose: { r: 1.7 }, body: { bust: 0.7, wide: 1.1 },
  top: { kind: 'campera', color: '#2fa88a', sleeve: 'larga', long: 7, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'largo', color: '#3a4458' }, shoes: { kind: 'zapato', color: '#ffcf3a', sole: BLANCO, accent: BLANCO },
};
const CARPINTERA = {
  k: 1, skin: '#e8b08a', cheeks: 2.6,
  hair: { style: 'rodete', color: '#e0dce4' }, brows: { color: '#8a8494', r: 1, y: 3.8 }, lashes: true, lips: '#c84a5a', nose: { r: 1.9 }, body: { bust: 0.8, wide: 1.16 },
  top: { kind: 'vestido', color: '#a8542a', sleeve: 'larga', long: 13, trim: '#ffe0a0', cuff: '#ffe0a0', paint: (x, y, z) => rgb(mod(y + 60, 7) < 1.3 || mod(z + 60, 7) < 1.3 ? '#ffcf8a' : '#a8542a') },
  bottom: { kind: 'calza', color: '#4a3a34' }, shoes: { kind: 'zapato', color: '#3f9a5a', sole: BLANCO, accent: BLANCO },
};
const NENE_CASCO = {
  k: 0.86, skin: '#f8d0b0', cheeks: 3,
  hair: { style: 'corto', color: '#8a5430' }, brows: { color: '#7a4420', r: 0.9, y: 3 }, nose: { r: 1.5 }, body: { wide: 1.14 },
  top: { kind: 'remera', color: '#4f9af0', sleeve: 'corta', long: 5, trim: BLANCO, cuff: BLANCO },
  bottom: { kind: 'corto', color: '#c83a2a' }, shoes: { kind: 'zapato', color: '#ffb81a', sole: BLANCO, accent: BLANCO },
};
const NENA_CINTA = {
  k: 0.86, skin: '#b87848', cheeks: 3,
  hair: { style: 'colita', color: '#2a1a18' }, brows: { color: '#2a1a18', r: 0.8, y: 3.8 }, lashes: true, nose: { r: 1.4 }, body: { wide: 1.12 },
  top: { kind: 'vestido', color: '#ff8ab4', sleeve: 'corta', long: 11, trim: BLANCO, cuff: BLANCO, paint: (x, y) => rgb(mod(y + 60, 8) < 2 ? BLANCO : '#ff8ab4') },
  bottom: { kind: 'calza', color: '#6a4ac0' }, shoes: { kind: 'zapato', color: '#3fa8d8', sole: BLANCO, accent: BLANCO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const LINIERS = {
  ferretera: anda(FERRETERA, 16, [100, 106], 34, dos([12, 1, 9], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => [...vincha(S), ...martillo(S, mece(f))]),
  'albanil-balde': anda(ALBANIL, 16, [92, 106], 36, dos([12, -3, 9], [3, 0, -11], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => [...casco(S, '#ffc21a', '#ffe48a'), ...balde(S, mece(f))]),
  electricista: anda(ELECTRICISTA, 17, [92, 106], 34, dos([16, 3, 8], [5, 0, -10], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => [...lamparita(S, mece(f)), ...cable(S)]),
  carpintera: anda(CARPINTERA, 16, [112, 104], 32, dos([8, -2, 10], [5, 0, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => serrucho(S, mece(f))),
  'nene-casco': anda(NENE_CASCO, 18, [80, 96], 34, dos([5, 0, 10], [5, 1, -10], { mouth: 'sonrisa', browUp: 0.6 }), (S) => [...casco(S, '#e8432f', '#ff9a8a'), ...espadita(S)]),
  'nena-cinta': anda(NENA_CINTA, 17, [104, 90], 32, dos([10, 2, 9], [5, 0, -9], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => cinta(S, mece(f))),
};
Object.values(LINIERS).forEach(conParado);
