// La gente que sólo anda por Villa Pueyrredón: la campeona de metegol, el de la siesta, la tejedora, el del mate, el plumerero y la
// panchera. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, BLANCO, NEGRO, PLATA] = ['#e8b84a', '#ffffff', '#24202c', '#c8d2e0'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
const rayas = (a, b, k) => (x, y) => rgb(mod(Math.floor((y + 24) / k), 2) ? a : b);
const lunares = (a, b, k = 5, r = 1.4) => (x, y, z) => { const [p, q] = [mod(y + 24, k) - k / 2, mod(z + 25, k) - k / 2]; return rgb(p * p + q * q < r ? b : a); };

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El jugador de metegol gigante, con su varilla: es el trofeo del club. */
export function trofeo(S, sway = 0) {
  const F = enMano(S, 0, [1.4, 2, -4], { lean: 0.1 * sway });
  return [
    roll(F, [0, 1, -9], [0, 1, 9], 0.7, 0.7, { color: PLATA, skin: 0, shine: 1 }), ...[-9, 9].map((z) => ball(F, [0, 1, z], [1.5, 1.5, 1.5], { color: NEGRO, skin: 0, shine: 0.6 })),
    block(F, [0, 1.4, 0], [2.2, 4.4, 2.9], 1, { color: '#e8432f', skin: 0.1, shine: 0.5 }), block(F, [0, -4.6, 0], [1.9, 2, 2.6], 0.7, { color: BLANCO, skin: 0.1, shine: 0.5 }), block(F, [0.7, -7.8, 0], [2.6, 1.3, 2.4], 0.6, { color: NEGRO, skin: 0, shine: 0.5 }), ball(F, [0, 8.4, 0], [2.7, 2.8, 2.7], { color: '#f0c09a', skin: 0.1 }), ball(F, [-0.3, 9.8, 0], [2.8, 1.9, 2.8], { color: '#5a3424', skin: 0 }), ...[-1, 1].map((z) => ball(F, [2.5, 8.6, z], [0.4, 0.5, 0.4], { color: NEGRO, skin: 0 })),
  ];
}
/** La almohada, bien abrazada. */
export function almohada(S, sway = 0) {
  const F = enMano(S, 0, [1.4, 2.4, -5], { lean: 0.07 * sway });
  const o = { color: (x, y, z) => rgb(mod(x + 24, 4) < 1.4 ? '#8ab8e8' : '#fffdf6'), skin: 0.5 };
  return [block(F, [2.4, 0, 0], [7.6, 6, 2.6], 2.4, o), ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => ball(F, [2.4 + b * 7.2, a * 5.6, 0], [1.5, 1.5, 1.5], { color: '#fffdf6', skin: 0.3 }))];
}
/** El tejido, que ya le llega al piso, y las agujas. */
function tejido(S, sway = 0) {
  const F = enMano(S, 0, [1, 0, -5]);
  const G = enMano(S, 0, [1.6, -1, -5], { lean: 0.06 * sway });
  return [
    ...[-1, 1].map((d) => roll(F, [2 + d * 6, 0, d], [2 - d * 7, 7, d], 0.6, 0.6, { color: '#d8b080', skin: 0 })), ...[-1, 1].map((d) => ball(F, [2 - d * 7.4, 7.3, d], [1.1, 1.1, 1.1], { color: '#e8432f', skin: 0, shine: 0.7 })),
    ...[0, 1, 2, 3].map((k) => block(G, [2 + k * 0.3 * sway, -1 - k * 4.4, 0], [4.6, 2.4, 1.4], 0.7, { color: ['#e8567a', '#ffcf3a', '#3fa8a0', '#8a5fc0'][k], skin: 0.7 })),
  ];
}
/** El mate en una mano y el termo abajo del brazo. */
function matecito(S, sway = 0) {
  const [F, G] = [enMano(S, 0, [2, 1, 0]), enMano(S, 1, [-1, 4, 1], { lean: 0.3 + 0.05 * sway })];
  return [
    ball(F, [0, 0, 0], [3.4, 3.2, 3.4], { color: '#a8623a', skin: 0.1, shine: 0.6 }), roll(F, [0, 2.2, 0], [0, 3.4, 0], 2.7, 2.8, { color: PLATA, skin: 0, shine: 1 }), ball(F, [0, 3.6, 0], [2.4, 0.8, 2.4], { color: '#6a9a3a', skin: 0.4 }), roll(F, [0.4, 3, 0], [-2.4, 9.4, 0], 0.45, 0.45, { color: PLATA, skin: 0, shine: 1 }),
    roll(G, [0, -7, 0], [0, 6, 0], 2.9, 2.9, { color: '#3f7a4a', skin: 0.1, shine: 0.6 }), roll(G, [0, 6, 0], [0, 9.4, 0], 2.2, 1.9, { color: NEGRO, skin: 0, shine: 0.5 }), roll(G, [0, -1.6, 0], [0, 0, 0], 3.05, 3.05, { color: '#ffcf3a', skin: 0 }),
  ];
}
/** El plumero de colores, para saludar y para hacer cosquillas. */
function plumero(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 0, 0], { lean: 0.22 * sway });
  const col = ['#e8567a', '#ffcf3a', '#3fa8d8', '#4fae6a', '#8a5fc0', '#ff8a3a'];
  return [roll(F, [0, -6, 0], [0, 6, 0], 0.8, 0.8, { color: '#a8683a', skin: 0 }), ball(F, [0, 11, 0], [3.4, 4.4, 3.4], { color: '#fff3d4', skin: 0.6 }), ...Array.from({ length: 12 }, (_, k) => { const a = (k * TAU) / 6; const up = k < 6; return ball(F, [Math.cos(a) * 3.4, up ? 9 : 13.4, Math.sin(a) * 3.4], [2.4, 3, 2.4], { color: col[(k + (up ? 0 : 2)) % 6], skin: 0.6 }); }), ball(F, [0, 16.4, 0], [2.4, 2.6, 2.4], { color: '#ff8a3a', skin: 0.6 })];
}
/** El superpancho, con las dos manos. */
export function superpancho(S, sway = 0) {
  const F = enMano(S, 0, [3.6, 1.6, -5.4], { lean: 0.08 + 0.05 * sway });
  return [
    ...[-1, 1].map((d) => roll(F, [-7, 0, d * 2], [7, 0, d * 2], 2.5, 2.5, { color: '#eab066', skin: 0.3 })), roll(F, [-9.6, 1.8, 0], [9.6, 1.8, 0], 2, 2, { color: '#c8563a', skin: 0.1, shine: 0.8 }), ...[-9.6, 9.6].map((x) => ball(F, [x, 1.8, 0], [1.8, 2, 2], { color: '#c8563a', skin: 0.1, shine: 0.8 })),
    ...Array.from({ length: 7 }, (_, k) => roll(F, [-7 + k * 2, k % 2 ? 4.4 : 3.2, 1], [-5 + k * 2, k % 2 ? 3.2 : 4.4, 1], 0.5, 0.5, { color: '#ffcf3a', skin: 0, shine: 0.5 })),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La campeona del club: camiseta roja con banda y vincha de la suerte. */
export const METEGOLERA = {
  k: 1, skin: '#c88a60', cheeks: 1.9,
  hair: { style: 'colita', color: '#2a1a1c' }, brows: { color: '#2a1a1c', r: 0.9, y: 4 }, lashes: true, nose: { r: 1.6 }, body: { bust: 0.7, wide: 1.04 },
  top: { kind: 'remera', color: '#e8432f', sleeve: 'corta', long: 4, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(Math.abs(y - 4 - z * 0.7) < 2 ? BLANCO : '#e8432f'), sleevePaint: () => rgb('#e8432f') },
  bottom: { kind: 'corto', color: '#24407a' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: '#e8432f' },
};
export const SIESTERO = {
  k: 1.04, skin: '#f0c4a0', cheeks: 2.2,
  hair: { style: 'corto', color: '#8a5a34' }, brows: { color: '#8a5a34', r: 0.9, y: 4.6 }, nose: { r: 1.9 }, hat: { style: 'lana', color: '#5a6ac8' }, body: { wide: 1.12 },
  top: { kind: 'camisa', color: '#8ad0f0', sleeve: 'larga', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(mod(z + 24, 3.4) < 1.2 ? BLANCO : '#8ad0f0'), sleevePaint: () => rgb('#8ad0f0') },
  bottom: { kind: 'largo', color: '#8ad0f0' }, shoes: { kind: 'pantufla', color: '#5a6ac8', sole: '#2f3a7a', accent: '#ffe08a' },
};
export const TEJEDORA = {
  k: 0.97, skin: '#f4d0b0', cheeks: 2,
  hair: { style: 'rodete', color: '#d8d4dc' }, brows: { color: '#a8a4b0', r: 0.8, y: 4 }, lashes: true, lips: '#d84a6a', glasses: { color: '#8a5fc0' }, nose: { r: 1.8 }, body: { bust: 1, wide: 1.12 },
  top: { kind: 'vestido', color: '#3fa8a0', sleeve: 'larga', long: 14, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => rgb(mod(y + 24 + Math.abs(mod(z + 24, 5) - 2.5), 5) < 1.5 ? '#a8ece0' : '#3fa8a0'), sleevePaint: () => rgb('#3fa8a0') },
  bottom: { kind: 'calza', color: '#5a4a7a' }, shoes: { kind: 'zapato', color: '#8a5fc0', sole: '#4a2f7a' },
};
export const MATERO = {
  k: 1.06, skin: '#a87048', cheeks: 1.4,
  hair: { style: 'corto', color: '#1f1a1c' }, brows: { color: '#1f1a1c', r: 1.1, y: 4 }, nose: { r: 2 }, hat: { style: 'boina', color: '#7a4a2a' }, body: { wide: 1.1 },
  top: { kind: 'campera', color: '#c87a2a', sleeve: 'larga', long: 4, trim: '#fff3d4', cuff: '#8a4a1a', paint: (x, y, z) => rgb(x > 0 && Math.abs(z) < 2.6 ? '#fff3d4' : '#c87a2a'), sleevePaint: () => rgb('#c87a2a') },
  bottom: { kind: 'largo', color: '#4a5a7a' }, shoes: { kind: 'zapato', color: '#5a3a24', sole: '#2f1c10' },
};
const PLUMERERO = {
  k: 1.02, skin: '#e8b890', cheeks: 1.6,
  hair: { style: 'rulos', color: '#c8602a' }, brows: { color: '#a84a1a', r: 0.9, y: 4 }, nose: { r: 2 }, body: { wide: 1 },
  top: { kind: 'remera', color: '#ffe08a', sleeve: 'corta', long: 5, trim: '#8a3a7a', cuff: '#8a3a7a', paint: lunares('#ffe08a', '#e8567a'), sleevePaint: () => rgb('#ffe08a') },
  bottom: { kind: 'largo', color: '#8a3a7a' }, shoes: { kind: 'zapatilla', color: '#4fae6a', sole: BLANCO, accent: BLANCO },
};
export const PANCHERA = {
  k: 1, skin: '#7a4a34', cheeks: 1.7,
  hair: { style: 'rulos', color: '#1f1618' }, brows: { color: '#1f1618', r: 0.9, y: 4 }, lashes: true, lips: '#d83a4a', nose: { r: 1.8 }, hat: { style: 'gorra', color: '#e8432f' }, body: { bust: 0.9, wide: 1.1 },
  top: { kind: 'camisa', color: '#fff6e0', sleeve: 'corta', long: 6, trim: '#e8432f', cuff: '#e8432f', paint: (x, y, z) => rgb(x > 0 && Math.abs(z) < 5.4 && y < 9 ? '#e8432f' : mod(z + 24, 4) < 1.6 ? '#ffcf3a' : '#fff6e0'), sleevePaint: rayas('#fff6e0', '#ffcf3a', 2) },
  bottom: { kind: 'largo', color: '#3a3448' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: '#e8432f' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const PUEYRREDON = {
  metegolera: anda(METEGOLERA, 20, [74, 82], 28, dos([11, 12, 6], [11, 12, -5], { mouth: 'abierta', browUp: 0.6 }), (S, f) => trofeo(S, mece(f))),
  siestero: anda(SIESTERO, 15, [78, 84], 28, dos([10, 6, 6], [10, 6, -5], { mouth: 'recta', browUp: 0.9 }, 0.12), (S, f) => almohada(S, mece(f))),
  tejedora: anda(TEJEDORA, 15, [78, 80], 28, dos([11, 7, 5], [11, 7, -5], { mouth: 'sonrisa', browUp: 0.4 }, 0.06), (S, f) => tejido(S, mece(f))),
  matero: anda(MATERO, 20, [70, 84], 28, dos([12, 11, 6], [1, 5, -8], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => matecito(S, mece(f))),
  plumerero: anda(PLUMERERO, 19, [74, 86], 28, dos([14, 8, 7], [2, 3, -9], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => plumero(S, mece(f))),
  panchera: anda(PANCHERA, 18, [80, 82], 28, dos([11, 7, 6], [11, 7, -5], { mouth: 'abierta', browUp: 0.5 }), (S, f) => superpancho(S, mece(f))),
};
Object.values(PUEYRREDON).forEach(conParado);
