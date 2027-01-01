// La gente que sólo anda por Villa Real, el barrio que parece mentira: la pintora de cielos, el señor de la nube, la nena del
// caleidoscopio, el nene del bigote, la señora del pez volador y el espejero. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, BLANCO] = ['#ecb83c', '#2f2a3a', '#ffffff'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
const COLORES = ['#e8432f', '#ffcf3a', '#4f9af0', '#5ab84a', '#a870f0', '#ff8ab4'];

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La boina, el pincel y la paleta con los colores del día. */
const boina = (S, col) => { const H = S.head; return [ball(H, [-3, 9.4, 0], [11.4, 4.8, 11.6], { color: col, skin: 0.8 }), ball(H, [-4, 14.4, 0], [1.4, 1.8, 1.4], { color: col, skin: 0.4 })]; };
export const pincel = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: 0.5 + 0.14 * sway }); return [roll(F, [0, -7, 0], [0, 11, 0], 1, 1.1, { color: '#a8683a', skin: 0.1 }), roll(F, [0, 11, 0], [0, 13, 0], 1.6, 1.6, { color: ORO, skin: 0 }), roll(F, [0, 13, 0], [0, 18, 0], 2, 0.8, { color: '#4f9af0', skin: 0.8 })]; };
const paleta = (S) => { const F = enMano(S, 1, [3, 3, 0]); return [ball(F, [0, 0, 0], [9.4, 8, 1.6], { color: '#d8a468', skin: 0.4 }), ...COLORES.map((col, k) => ball(F, [6 * Math.cos(k * 0.86 + 0.3), 5 * Math.sin(k * 0.86 + 0.3), 1.6], [1.8, 1.8, 1.4], { color: col, skin: 0.1, shine: 0.8 }))]; };
/** La nube propia: le llueve sólo a él. */
const nube = (S, sway = 0) => {
  const F = joint(S.head, [0, 24 + 0.8 * sway, 0]);
  return [...[[-8, 0, 0, 6], [0, 3, 0, 8], [8, 0, 0, 6], [-3, 0, 5, 6], [4, 0, 5, 6], [2, 0, -5, 6]].map(([x, y, z, r]) => ball(F, [x, y, z], [r, r * 0.8, r], { color: '#dce8f8', g: 'nube', k: 2, skin: 0.8 })), ...[[-8, -8], [-1, -10], [6, -7.6], [11, -10]].map(([x, y], k) => roll(F, [x, y + (k % 2 ? 1 : -1) * sway, 6], [x, y + 2.6 + (k % 2 ? 1 : -1) * sway, 6], 0.9, 0.4, { color: '#4fa8f0', skin: 0, shine: 1 }))];
};
/** El paraguas cerrado, porque él se olvida. */
const cerrado = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: -0.1 + 0.08 * sway }); return [roll(F, [0, 3, 0], [0, -15, 0], 2.8, 0.8, { color: '#e8485a', skin: 0.6 }), roll(F, [0, 3, 0], [0, 7, 0], 1, 1, { color: '#8a5228', skin: 0.1 }), roll(F, [0, 7, 0], [3, 8, 0], 1, 1, { color: '#8a5228', skin: 0.1 })]; };
/** El caleidoscopio: por ahí el barrio se ve normal. */
const caleidoscopio = (S) => { const F = joint(S.head, [0, 0, 0]); return [roll(F, [10, 1.6, 3.4], [25, 3.4, 3.4], 2.6, 3.4, { color: (x) => rgb(COLORES[mod(Math.floor(x / 2.6), 6)]), skin: 0.2, shine: 0.6 }), roll(F, [25, 3.4, 3.4], [25.6, 3.5, 3.4], 3.9, 3.9, { color: ORO, skin: 0.1, shine: 0.8, cut: (x) => x - 26.4 })]; };
/** El bigote postizo: ya lo dejan pedir café. */
const postizo = (S) => { const H = S.head; return [1, -1].flatMap((s) => [roll(H, [10.6, -2.8, s * 0.6], [9, -3.6, s * 4.4], 1.9, 1.5, { color: '#3a2418', g: 'bigote', k: 1, skin: 0.9 }), roll(H, [9, -3.6, s * 4.4], [7.4, -0.8, s * 7], 1.4, 0.5, { color: '#3a2418', g: 'bigote', k: 1, skin: 0.9 })]); };
/** El pez que se pasea por el aire, con su correa. */
const pez = (S, sway = 0) => {
  const F = enMano(S, 0, [15, 27 + 1.4 * sway, 0]); const M = enMano(S, 0, [0, 0, 0]);
  return [
    roll(M, [0, 0, 0], [13, 22 + 1.4 * sway, 0], 0.5, 0.5, { color: '#e8432f', skin: 0 }), ball(F, [0, 0, 0], [9.6, 6.8, 4.6], { color: (x) => rgb(mod(x + 40, 6) < 2.2 ? BLANCO : '#ff8a2a'), skin: 0.3, shine: 0.6 }),
    ...[1, -1].map((d) => roll(F, [-8, 0, 0], [-15, d * 5.6, 1.6 * sway], 1.6, 3, { color: '#ff8a2a', skin: 0.3 })), roll(F, [0, 5, 0], [-3, 9.6, 0], 2.8, 1, { color: '#ff6a1a', skin: 0.3 }), roll(F, [0, -1, 4], [-4, -3.6, 7], 2, 1, { color: '#ff6a1a', skin: 0.3 }),
    ball(F, [5.4, 1.6, 3.2], [2.2, 2.4, 1.6], { color: BLANCO, skin: 0 }), ball(F, [6, 1.6, 4.6], [1.1, 1.3, 0.8], { color: NEGRO, skin: 0, shine: 1 }), ball(F, [9.4, -1, 0], [1.4, 1.6, 1.6], { color: '#ff9ab4', skin: 0 }),
  ];
};
/** El espejo, que pesa lo mismo que el que se mira. */
export const espejo = (S, sway = 0) => { const F = enMano(S, 0, [3, 2, -6], { lean: 0.05 * sway }); return [ball(F, [0, 0, 0], [10.4, 14.4, 1.8], { color: ORO, skin: 0.4, shine: 0.8 }), ball(F, [0, 0, 1], [8.2, 12, 1.4], { color: (x, y) => rgb(mod(x + y + 60, 13) < 2.4 ? BLANCO : '#a8dcf4'), skin: 0, shine: 1 }), ...[0, 1, 2, 3].map((k) => ball(F, [10.4 * Math.cos(k * 1.571), 14.4 * Math.sin(k * 1.571), 0.6], [2, 2, 1.8], { color: '#ffe08a', skin: 0.1, shine: 0.8 }))]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

export const PINTORA = {
  k: 1, skin: '#e8b08a', cheeks: 2.8,
  hair: { style: 'melena', color: '#2a1a28' }, brows: { color: '#2a1a28', r: 0.9, y: 3.8 }, lashes: true, lips: '#d8405a', nose: { r: 1.8 }, body: { bust: 0.6, wide: 1.1 },
  top: { kind: 'vestido', color: '#f4f0fa', sleeve: 'larga', long: 12, trim: '#4f9af0', cuff: '#4f9af0', paint: (x, y, z) => { const k = Math.floor(mod(y * 3 + z * 5 + x, 47)); return rgb(k < 5 ? COLORES[mod(Math.floor(y / 4) + Math.floor(z / 4), 6)] : '#f4f0fa'); } },
  bottom: { kind: 'calza', color: '#3a3a5a' }, shoes: { kind: 'zapato', color: '#e8432f', sole: BLANCO, accent: BLANCO },
};
const SENOR_NUBE = {
  k: 1.02, skin: '#f4c8a0', cheeks: 2.4,
  hair: { style: 'corto', color: '#8a8494' }, brows: { color: '#6a6474', r: 1.3, y: 3.4 }, nose: { r: 2.6 }, body: { wide: 1.16 },
  top: { kind: 'campera', color: '#ffc83a', sleeve: 'larga', long: 12, trim: '#e8a41a', cuff: '#e8a41a' },
  bottom: { kind: 'largo', color: '#3a5a8a' }, shoes: { kind: 'zapato', color: '#e8432f', sole: '#5a1a14', accent: BLANCO },
};
const NENA_CALEIDO = {
  k: 0.86, skin: '#8e5636', cheeks: 3,
  hair: { style: 'melena', color: '#1c1210' }, brows: { color: '#1c1210', r: 0.8, y: 3.8 }, lashes: true, nose: { r: 1.4 }, body: { wide: 1.12 },
  top: { kind: 'vestido', color: '#5ad0c0', sleeve: 'corta', long: 12, trim: '#ffe08a', cuff: '#ffe08a', paint: (x, y, z) => rgb(mod(Math.floor((y + 60) / 4) + Math.floor((z + x + 60) / 4), 2) ? '#5ad0c0' : '#ff8ab4') },
  bottom: { kind: 'calza', color: '#a870f0' }, shoes: { kind: 'zapato', color: '#ffcf3a', sole: BLANCO, accent: BLANCO },
};
const NENE_BIGOTE = {
  k: 0.86, skin: '#f8d0b0', cheeks: 3,
  hair: { style: 'corto', color: '#c8642a' }, brows: { color: '#a84a1a', r: 1, y: 3.6 }, nose: { r: 1.5 }, body: { wide: 1.14 },
  top: { kind: 'saco', color: '#4a3a8a', sleeve: 'larga', long: 6, trim: '#ffcf3a', cuff: BLANCO },
  bottom: { kind: 'corto', color: '#4a3a8a' }, shoes: { kind: 'zapato', color: '#2f2a3a', sole: BLANCO, accent: ORO },
};
const SENORA_PEZ = {
  k: 1, skin: '#c88858', cheeks: 2.6,
  hair: { style: 'rodete', color: '#d8d4dc' }, brows: { color: '#8a8494', r: 1, y: 3.8 }, lashes: true, lips: '#e8405a', nose: { r: 1.9 }, body: { bust: 0.8, wide: 1.18 },
  top: { kind: 'vestido', color: '#3f8ae0', sleeve: 'larga', long: 15, trim: '#bfe8ff', cuff: '#bfe8ff', paint: (x, y, z) => rgb(mod(y + 1.4 * Math.sin(z * 0.8 + x) + 60, 5) < 1.4 ? '#bfe8ff' : '#3f8ae0') },
  bottom: { kind: 'calza', color: '#2a4a7a' }, shoes: { kind: 'zapato', color: '#ff8a3a', sole: BLANCO, accent: BLANCO },
};
export const ESPEJERO = {
  k: 1.04, skin: '#e0a070', cheeks: 2.6,
  hair: { style: 'corto', color: '#4a2412' }, brows: { color: '#4a2412', r: 1.5, y: 3.4 }, nose: { r: 2.5 }, body: { wide: 1.18 },
  top: { kind: 'camisa', color: '#8a5ac8', sleeve: 'larga', long: 6, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#4a4658' }, shoes: { kind: 'zapato', color: '#8a4a24', sole: '#2a1a10', accent: ORO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const REAL = {
  'pintora-cielos': anda(PINTORA, 17, [92, 104], 36, dos([11, 5, 9], [10, 1, -5], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => [...boina(S, '#e8432f'), ...pincel(S, mece(f)), ...paleta(S)]),
  'senor-nube': anda(SENOR_NUBE, 16, [88, 124], 34, dos([6, -3, 10], [3, 0, -10], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => [...nube(S, mece(f)), ...cerrado(S, mece(f))]),
  'nena-caleidoscopio': anda(NENA_CALEIDO, 17, [96, 90], 32, dos([15, 19, 5], [12, 18, -4], { mouth: 'sonrisa', browUp: 0.7 }, 0), (S) => caleidoscopio(S)),
  'nene-bigote': anda(NENE_BIGOTE, 18, [80, 90], 34, dos([5, 0, 10], [4, 1, -10], { mouth: 'sonrisa', browUp: 0.6 }), (S) => postizo(S)),
  'senora-pez': anda(SENORA_PEZ, 16, [112, 118], 36, dos([11, 5, 7], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => pez(S, mece(f))),
  espejero: anda(ESPEJERO, 16, [92, 104], 34, dos([12, 1, 7], [12, 1, -7], { mouth: 'sonrisa', browUp: 0.5 }, -0.04, [false, false]), (S, f) => espejo(S, mece(f))),
};
Object.values(REAL).forEach(conParado);
