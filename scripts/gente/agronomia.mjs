// La gente que sólo anda por Agronomía: la arriera del tambo, el agrónomo, el tractorista, la de la zanahoria, el huevero y el de la
// sandía. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, BLANCO, NEGRO, PLATA] = ['#e8b84a', '#ffffff', '#24202c', '#c8d2e0'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
const cuadros = (a, b, k = 5) => (x, y, z) => { const p = mod(y + 24, k) < k / 2; const q = mod(z + 25, k) < k / 2; return p && q ? rgb(b) : p || q ? rgb(a).map((v, i) => (v + rgb(b)[i]) / 2) : rgb(a); };

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El cencerro, que suena a la hora del ordeñe. */
export function cencerro(S, sway = 0) {
  const F = enMano(S, 0, [0.8, -1, 0], { lean: 0.35 * sway });
  return [ring(joint(F, [0, 0.6, 0], { lean: 0 }), [0, 0, 0], [2.6, 1], 0.8, { color: '#8a4a24', skin: 0.3 }), roll(F, [0, -9, 0], [0, -3.4, 0], 4.3, 2.4, { color: ORO, skin: 0.1, shine: 0.9 }), ring(F, [0, -9.6, 0], [4.4, 4.2], 0.8, { color: '#c8902a', skin: 0, shine: 0.9 }), ball(F, [0.8 * sway, -10.4, 0], [1.3, 1.5, 1.3], { color: '#8a6420', skin: 0, shine: 0.7 })];
}
/** La lupa enorme, con una hojita del otro lado. */
function lupa(S) {
  const [F, G] = [enMano(S, 0, [0.6, 0, 0]), enMano(S, 1, [0.4, 0.4, 0])];
  return [
    roll(F, [0, -5, 0], [0, 4, 0], 1.3, 1.1, { color: '#a8643a', skin: 0.1, shine: 0.4 }), ball(F, [0, 10.4, 0], [5.2, 5.2, 0.8], { color: '#c8ecf8', skin: 0, shine: 1 }), ...Array.from({ length: 16 }, (_, k) => { const [a, b] = [(k * TAU) / 16, ((k + 1) * TAU) / 16]; return roll(F, [5.8 * Math.cos(a), 10.4 + 5.8 * Math.sin(a), 0], [5.8 * Math.cos(b), 10.4 + 5.8 * Math.sin(b), 0], 1, 1, { color: ORO, skin: 0, shine: 0.9 }); }),
    roll(G, [0, -3, 0], [0, 9, 0], 0.6, 0.5, { color: '#4a8a3a', skin: 0.1 }), ...[[-1, 5], [1, 7], [-1, 9]].map(([d, y]) => ball(G, [d * 2.6, y, 0], [2.8, 1.4, 1], { color: '#6fbe4c', skin: 0.1 })),
  ];
}
/** El volante: el tractor lo dejó en la esquina, pero uno nunca sabe. */
function volante(S, sway = 0) {
  const F = enMano(S, 0, [2, 0.6, -5], { yaw: 0.5, lean: 0.12 });
  const g = 0.4 * sway;
  const P = (r, a) => [r * Math.cos(a), r * Math.sin(a), 0];
  return [...Array.from({ length: 20 }, (_, k) => roll(F, P(7.4, (k * TAU) / 20), P(7.4, ((k + 1) * TAU) / 20), 1.2, 1.2, { color: '#3a3444', skin: 0, shine: 0.6 })), ...[0, 1, 2].map((k) => roll(F, [0, 0, 0], P(7, g + Math.PI / 2 + (k * TAU) / 3), 0.9, 0.9, { color: PLATA, skin: 0, shine: 0.9 })), ball(F, [0, 0, 0.6], [2.4, 2.4, 1.4], { color: '#e8432f', skin: 0, shine: 0.9 })];
}
/** La zanahoria más grande de la huerta. */
function zanahoria(S, sway = 0) {
  const F = enMano(S, 0, [1.6, 0, -5], { lean: 0.5 + 0.06 * sway });
  return [
    roll(F, [0, -11, 0], [0, 1, 0], 0.7, 3.4, { color: '#ff8a2a', skin: 0.3, shine: 0.3 }), roll(F, [0, 1, 0], [0, 6, 0], 3.4, 4.2, { color: '#ff8a2a', skin: 0.3, shine: 0.3 }), ...[[-4, 1.4], [0, -1.6], [3.6, 1.2]].map(([y, x]) => roll(F, [x - 1.2, y, 3.2 + y * 0.12], [x + 1.2, y, 3.2 + y * 0.12], 0.4, 0.4, { color: '#d8641a', skin: 0 })),
    ...[-1, 0, 1].flatMap((d) => [roll(F, [d, 8.6, 0], [d * 5, 18 - Math.abs(d) * 2.4, 0], 1.1, 0.8, { color: '#5aa83f', skin: 0.2 }), ...[0.5, 0.8, 1.05].map((k) => ball(F, [d * 5 * k, 8.6 + (9.4 - Math.abs(d) * 2.4) * k, 0], [2.3, 1.9, 1.5], { color: '#6fbe4c', skin: 0.4 }))]),
  ];
}
/** La canasta de huevos, y uno que ya nació. */
function canasta(S, sway = 0) {
  const F = enMano(S, 0, [1.6, -4.4, -5], { lean: 0.05 * sway });
  return [
    ...[[-5, 0], [-1.8, 1.4], [1.8, -0.8], [-3.4, -2.4], [0.4, 3]].map(([x, z], i) => ball(F, [x, 3.6, z], [2.3, 2.9, 2.3], { color: i % 2 ? '#e8b080' : '#fff6e8', skin: 0.1, shine: 0.5 })),
    ball(F, [5, 4.8, 0.4], [3, 3, 2.8], { color: '#ffd84a', skin: 0.5 }), ball(F, [6, 8.4, 0.4], [2.4, 2.3, 2.3], { color: '#ffd84a', skin: 0.5 }), roll(F, [8, 8.2, 0.6], [9.8, 7.9, 0.7], 0.9, 0.3, { color: '#ff8a2a', skin: 0 }), ...[-1, 1].map((d) => ball(F, [7.6, 9.2, 0.5 + d * 1.5], [0.5, 0.6, 0.5], { color: NEGRO, skin: 0 })),
    { ...block(F, [0, -1.4, 0], [8.6, 3.6, 5.6], 2, { color: (x, y, z) => rgb(mod(Math.floor((y + 24) / 1.7) + Math.floor((x + z + 48) / 3), 2) ? '#d8a050' : '#b87a34'), skin: 0.3 }) }, roll(F, [-9, 1.8, 0], [9, 1.8, 0], 1, 1, { color: '#a8683a', skin: 0.2 }),
  ];
}
/** La sandía entera, con las dos manos y con cuidado. */
function sandia(S, sway = 0) {
  const F = enMano(S, 0, [1.6, 1.4, -5], { lean: 0.05 * sway });
  return [ball(F, [0, 0, 0], [9.4, 7.6, 7.4], { color: (x, y, z) => { const a = Math.atan2(z, y); const w = mod(a * 6 / TAU * 1.5 + 0.09 * Math.sin(x * 1.3), 1); return rgb(w < 0.42 ? '#2f7a34' : '#7ac850'); }, skin: 0.1, shine: 0.7 }), roll(F, [-9, 0.6, 0], [-11.6, 2.4, 0], 0.8, 0.6, { color: '#6a8a3a', skin: 0 })];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La arriera del tambo: pañuelo, botas y ninguna paciencia con las vacas mañeras. */
export const ARRIERA = {
  k: 1, skin: '#d89a70', cheeks: 2,
  hair: { style: 'colita', color: '#7a3a1c' }, brows: { color: '#7a3a1c', r: 0.9, y: 4 }, lashes: true, nose: { r: 1.7 }, hat: { style: 'ala', color: '#f0cc70' }, body: { bust: 0.8, wide: 1.06 },
  top: { kind: 'camisa', color: '#e8432f', sleeve: 'larga', long: 5, trim: '#ffe08a', cuff: '#ffe08a', paint: cuadros('#e8432f', '#fff0e0'), sleevePaint: () => rgb('#e8432f') },
  bottom: { kind: 'largo', color: '#3a5a92' }, shoes: { kind: 'zapato', color: '#4fae6a', sole: '#2f6a3a', accent: '#ffe08a' },
};
const AGRONOMO = {
  k: 1.05, skin: '#f0c8a4', cheeks: 1.5,
  hair: { style: 'corto', color: '#3a2a24' }, brows: { color: '#3a2a24', r: 1, y: 4.4 }, nose: { r: 2 }, glasses: { color: '#2f7a4a' }, body: { wide: 1 },
  top: { kind: 'camisa', color: '#fffdf6', sleeve: 'larga', long: 11, trim: '#6fbe4c', cuff: '#6fbe4c' },
  bottom: { kind: 'largo', color: '#7a6a4a' }, shoes: { kind: 'zapato', color: '#a8683a', sole: '#5a3418', accent: '#ffe08a' },
};
const TRACTORISTA = {
  k: 1.08, skin: '#a86a44', cheeks: 1.5,
  hair: { style: 'corto', color: '#1f1a1c' }, brows: { color: '#1f1a1c', r: 1.2, y: 4 }, nose: { r: 2.1 }, hat: { style: 'gorra', color: '#4fae6a' }, body: { wide: 1.16 },
  top: { kind: 'remera', color: '#ffcf3a', sleeve: 'corta', long: 4, trim: '#c88a1a', cuff: '#c88a1a', paint: (x, y, z) => rgb(Math.abs(Math.abs(z) - 4.2) < 1.3 || (x > 0 && y < 4 && Math.abs(z) < 5) ? '#3f6ab0' : '#ffcf3a'), sleevePaint: () => rgb('#ffcf3a') },
  bottom: { kind: 'largo', color: '#3f6ab0' }, shoes: { kind: 'zapato', color: '#5a3a24', sole: '#2f1c10', accent: ORO },
};
const ZANAHORIERA = {
  k: 0.96, skin: '#7a4a34', cheeks: 1.8,
  hair: { style: 'rulos', color: '#1f1618' }, brows: { color: '#1f1618', r: 0.9, y: 4 }, lashes: true, lips: '#d8486a', nose: { r: 1.8 }, body: { bust: 0.9, wide: 1.04 },
  top: { kind: 'vestido', color: '#8ad06a', sleeve: 'corta', long: 13, trim: '#ff8a2a', cuff: '#ff8a2a', paint: (x, y, z) => { const [p, q] = [mod(y + 24, 6) - 3, mod(z + 24, 6) - 3]; return rgb(p * p + q * q < 2 ? '#ff8a2a' : '#8ad06a'); }, sleevePaint: () => rgb('#8ad06a') },
  bottom: { kind: 'calza', color: '#ff9a4a' }, shoes: { kind: 'zapato', color: '#e8567a', sole: '#a83050', accent: BLANCO },
};
const HUEVERO = {
  k: 1.03, skin: '#f4ccb0', cheeks: 2.2,
  hair: { style: 'corto', color: '#c8c4cc' }, brows: { color: '#a8a4b0', r: 1.2, y: 4 }, nose: { r: 2.3 }, hat: { style: 'boina', color: '#8a5fc0' }, body: { wide: 1.18 },
  top: { kind: 'camisa', color: '#8ad0f0', sleeve: 'larga', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(x > 0 && Math.abs(z) < 5.4 && y < 8 ? '#fff6e0' : '#8ad0f0'), sleevePaint: () => rgb('#8ad0f0') },
  bottom: { kind: 'largo', color: '#5a4a6a' }, shoes: { kind: 'zapato', color: '#7a4a2a', sole: '#3f2414' },
};
const SANDIERO = {
  k: 1, skin: '#c8865a', cheeks: 1.7,
  hair: { style: 'rulos', color: '#5a3420' }, brows: { color: '#5a3420', r: 1, y: 4 }, nose: { r: 1.9 }, hat: { style: 'ala', color: '#e8bc50' }, body: { wide: 1.04 },
  top: { kind: 'remera', color: '#ff6a7a', sleeve: 'corta', long: 4, trim: '#4fae6a', cuff: '#4fae6a', paint: (x, y, z) => { const [p, q] = [mod(y + 24, 5) - 2.5, mod(z + 25, 5) - 2.5]; return rgb((p * p) / 1.8 + q * q < 0.8 ? NEGRO : '#ff6a7a'); }, sleevePaint: () => rgb('#ff6a7a') },
  bottom: { kind: 'corto', color: '#3f8a4a' }, shoes: { kind: 'zapatilla', color: '#fff6e0', sole: '#4fae6a', accent: '#ff6a7a' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const AGRONOMIA = {
  arriera: anda(ARRIERA, 20, [74, 84], 28, dos([13, 16, 7], [2, 3, -9], { mouth: 'abierta', browUp: 0.6 }), (S, f) => cencerro(S, mece(f))),
  agronomo: anda(AGRONOMO, 17, [74, 82], 28, dos([14, 3, 6], [11, 5, -7], { mouth: 'o', browUp: 0.8 }, 0.08), (S) => lupa(S)),
  tractorista: anda(TRACTORISTA, 20, [76, 84], 28, dos([11, 9, 6], [11, 9, -5], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => volante(S, mece(f))),
  zanahoriera: anda(ZANAHORIERA, 17, [80, 86], 28, dos([10, 9, 6], [10, 9, -5], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => zanahoria(S, mece(f))),
  huevero: anda(HUEVERO, 16, [80, 82], 28, dos([11, 9, 6], [11, 9, -5], { mouth: 'recta', browUp: 0.7 }, 0.08), (S, f) => canasta(S, mece(f))),
  sandiero: anda(SANDIERO, 16, [78, 84], 28, dos([10, 6, 6], [10, 6, -5], { mouth: 'mueca', browUp: 0.5 }), (S, f) => sandia(S, mece(f))),
};
Object.values(AGRONOMIA).forEach(conParado);
