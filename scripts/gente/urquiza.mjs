// La gente que sólo anda por Villa Urquiza: la de los cucuruchos, el bailarín de la pista, la velera, la de la gallina, el de las
// pantuflas y la del rompecabezas. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, BLANCO, NEGRO] = ['#e8b84a', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
const rayas = (a, b, k) => (x, y) => rgb(((Math.floor((y + 24) / k) % 2) + 2) % 2 ? a : b);
const lunares = (a, b, k = 5, r = 1.4) => (x, y, z) => { const [p, q] = [(((y + 24) % k) + k) % k - k / 2, (((z + 25) % k) + k) % k - k / 2]; return rgb(p * p + q * q < r ? b : a); };

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El cucurucho de `gustos`, que se bambolea al caminar. */
export function cucurucho(S, sway = 0, gustos = ['#ffb0c8', '#fff0c0', '#8a5434']) {
  const F = enMano(S, 0, [1, 0, 0]);
  return [
    roll(F, [0, -4, 0], [0, 3.4, 0], 0.7, 2.7, { color: (x, y, z) => rgb((((y + z) * 0.9) % 1 + 1) % 1 < 0.24 || (((y - z) * 0.9) % 1 + 1) % 1 < 0.24 ? '#c07a34' : '#eab466'), skin: 0.2 }),
    ...gustos.map((g, k) => ball(F, [sway * 0.34 * (k + 1), 5.6 + k * 4.5, 0], [3.7, 3.4, 3.7], { color: g, skin: 0.4, shine: 0.5 })),
    ball(F, [sway * 0.34 * (gustos.length + 1), 4 + gustos.length * 4.6, 0], [1.2, 1.2, 1.2], { color: '#e8283a', skin: 0, shine: 1 }),
  ];
}
/** La rosa del bailarín. */
function rosa(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 0, 0], { lean: 0.12 * sway });
  return [roll(F, [0, -5, 0], [0, 6, 0], 0.5, 0.5, { color: '#3f8a3a', skin: 0 }), ball(F, [1.6, 1.6, 0.4], [1.8, 0.8, 0.6], { color: '#4fae4a', skin: 0 }), ball(F, [0, 7.6, 0], [2.8, 2.6, 2.8], { color: '#d8283a', skin: 0.2, shine: 0.4 }), ...[0, 1, 2].map((k) => ball(F, [Math.cos(k * 2.1) * 1.4, 8.8, 0.6 + Math.sin(k * 2.1) * 1.4], [1.2, 1, 1.2], { color: '#f0505a', skin: 0 }))];
}
/** El velón con su platito; la llama baila sola. */
function velon(S, sway = 0) {
  const F = enMano(S, 0, [2, 1, 0]);
  return [ball(F, [0, -1.4, 0], [5, 0.8, 5], { color: ORO, skin: 0, shine: 0.9 }), roll(F, [0, -0.6, 0], [0, 8, 0], 2.6, 2.5, { color: rayas('#fff3d4', '#ff9ab0', 2.2), skin: 0.1, shine: 0.5 }), roll(F, [0, 9, 0], [0, 10.6, 0], 0.3, 0.3, { color: NEGRO, skin: 0 }), ball(F, [0.4 * sway, 12.8, 0], [1.6, 2.8, 1.6], { color: '#ffa82a', skin: 0, shine: 0.6 }), ball(F, [0.3 * sway, 12.2, 0.9], [0.8, 1.6, 0.9], { color: '#fff3a0', skin: 0 })];
}
/** La gallina a upa, que mira para todos lados. */
function gallina(S, sway = 0) {
  const F = enMano(S, 0, [2, 2.4, -3]);
  const t = sway * 0.6;
  return [
    ball(F, [0, 0, 0], [7, 5.2, 5], { color: '#fffaf0', skin: 0.5 }), ball(F, [-6.4, 3.4, 0], [3, 3.6, 1.6], { color: '#f0dcc0', skin: 0.4 }), roll(F, [4, 2, 0.6], [6.6 + t, 8, 0.8], 2.8, 2.3, { color: '#fffaf0', skin: 0.4 }),
    ball(F, [7 + t, 9.4, 0.8], [2.7, 2.6, 2.5], { color: '#fffaf0', skin: 0.3 }), ball(F, [6.4 + t, 12.4, 0.8], [2, 1.4, 0.7], { color: '#e8432f', skin: 0 }), ball(F, [10.2 + t, 9, 1], [1.5, 0.7, 0.8], { color: '#ffb02a', skin: 0 }), ball(F, [9 + t, 7, 1.4], [0.8, 1.2, 0.6], { color: '#e8432f', skin: 0 }), ball(F, [7.8 + t, 10, 3], [0.6, 0.7, 0.4], { color: NEGRO, skin: 0, shine: 1 }), ball(F, [-1, 0.6, 4.4], [4, 2.8, 1], { color: '#f0dcc0', skin: 0.4 }),
  ];
}
/** El diario enrollado y la taza: salió a buscar el diario y siguió caminando. */
function desayuno(S, sway = 0) {
  const [F, G] = [enMano(S, 0, [2, 1.4, 0]), enMano(S, 1, [0, 0, 1], { lean: 0.5 + 0.1 * sway })];
  return [roll(F, [0, -2, 0], [0, 2.6, 0], 2.7, 3.2, { color: '#3f8fc0', skin: 0, shine: 0.8 }), ball(F, [0, 2.9, 0], [2.7, 0.5, 2.7], { color: '#5a3420', skin: 0 }), ball(F, [3.8, 0.4, 0], [1.4, 1.7, 0.6], { color: '#3f8fc0', skin: 0 }), ...[0, 1].map((k) => ball(F, [Math.sin(k * 2 + sway) * 1.1, 6 + k * 2.6, 0], [1.2, 1.4, 0.8], { color: '#f4f8ff', skin: 0 })), roll(G, [0, -6, 0], [0, 6, 0], 1.7, 1.7, { color: (x, y) => rgb((((y + 20) * 0.8) % 1) < 0.3 ? '#a8acb8' : '#f8f8f4'), skin: 0.1 })];
}
/** La pieza que faltaba, enorme. */
function piezaGrande(S, sway = 0) {
  const F = enMano(S, 0, [2.6, 1.4, -5], { lean: 0.08 * sway });
  const o = { color: '#ffcf3a', skin: 0.1, shine: 0.4 };
  return [block(F, [0, 0, 0], [6, 6, 1.5], 0.8, o), ball(F, [0, 7.6, 0], [2.6, 2.6, 1.5], o), ball(F, [7.6, 0, 0], [2.6, 2.6, 1.5], o), ...[[-2, 1.6], [2, 1.6]].map(([x, y]) => ball(F, [x, y, 1.6], [0.8, 1, 0.4], { color: NEGRO, skin: 0 })), ball(F, [0, -1.8, 1.5], [2, 0.6, 0.4], { color: '#c8323a', skin: 0 })];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La de los cucuruchos: gorrito, delantal a rayas y muy buen pulso. */
export const CUCURUCHERA = {
  k: 1.02, skin: '#a86a46', cheeks: 1.8,
  hair: { style: 'rulos', color: '#3a2018' }, brows: { color: '#3a2018', r: 0.8, y: 4 }, lashes: true, lips: '#d83a5a', nose: { r: 1.6 }, hat: { style: 'gorra', color: '#ff7a9a' }, body: { bust: 0.8, wide: 1.08 },
  top: { kind: 'camisa', color: '#fffaf4', sleeve: 'corta', long: 5, trim: '#ff7a9a', cuff: '#ff7a9a', paint: (x, y, z) => rgb(x > 0 && Math.abs(z) < 5 && y < 9 ? ((Math.floor((z + 24) / 1.7) % 2) + 2) % 2 ? '#ff9ab4' : '#fffaf4' : '#8ad8d0'), sleevePaint: () => rgb('#8ad8d0') },
  bottom: { kind: 'largo', color: '#3f6a8a' }, shoes: { kind: 'zapatilla', color: '#ff7a9a', sole: BLANCO, accent: BLANCO },
};
export const BAILARIN = {
  k: 1.05, skin: '#e8b48c', cheeks: 1.3,
  hair: { style: 'corto', color: '#1c181e' }, brows: { color: '#1c181e', r: 1, y: 4 }, nose: { r: 1.8 }, hat: { style: 'ala', color: '#2f2a3c' }, body: { wide: 1 },
  top: { kind: 'camisa', color: '#8a2f5a', sleeve: 'larga', long: 3, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(x > 0 && Math.abs(z) < 1.5 ? BLANCO : (((Math.floor((z + 24) / 2) % 2) + 2) % 2) ? '#8a2f5a' : '#a0406e'), sleevePaint: () => rgb('#8a2f5a') },
  bottom: { kind: 'largo', color: '#2f2a3c' }, shoes: { kind: 'zapato', color: BLANCO, sole: '#1c181e' },
};
const VELERA = {
  k: 0.99, skin: '#f4cca8', cheeks: 2,
  hair: { style: 'melena', color: '#e8a84a' }, brows: { color: '#c07a2a', r: 0.7, y: 4 }, lashes: true, lips: '#d84a5a', nose: { r: 1.5 }, body: { bust: 0.8, wide: 1.04 },
  top: { kind: 'remera', color: '#5a4a9a', sleeve: 'larga', long: 7, trim: '#ffcf3a', cuff: '#ffcf3a', paint: lunares('#5a4a9a', '#ffcf3a'), sleevePaint: () => rgb('#5a4a9a') },
  bottom: { kind: 'calza', color: '#3a2f6a' }, shoes: { kind: 'zapato', color: '#ffcf3a', sole: '#8a6a1a' },
};
export const GALLINERA = {
  k: 1, skin: '#8a5a3e', cheeks: 1.8,
  hair: { style: 'colita', color: '#241a1c' }, brows: { color: '#241a1c', r: 0.8, y: 4 }, lashes: true, nose: { r: 1.7 }, hat: { style: 'ala', color: '#f0d080' }, body: { bust: 0.9, wide: 1.1 },
  top: { kind: 'camisa', color: '#4fae6a', sleeve: 'larga', long: 4, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => { const [a, b] = [(((y + 24) % 4) + 4) % 4 < 2, (((z + 24) % 4) + 4) % 4 < 2]; return rgb(a && b ? '#2f7a45' : a || b ? '#4fae6a' : '#d8f4d8'); }, sleevePaint: rayas('#4fae6a', '#2f7a45', 2) },
  bottom: { kind: 'largo', color: '#3f5a8a' }, shoes: { kind: 'zapato', color: '#e8432f', sole: '#8a1f18' },
};
export const PANTUFLERO = {
  k: 1.03, skin: '#f0c09a', cheeks: 1.8,
  hair: { style: 'pelado', color: '#c8c0b8' }, brows: { color: '#a8a098', r: 1, y: 4 }, glasses: { color: '#3a3444' }, nose: { r: 2.1 }, body: { wide: 1.16 },
  top: { kind: 'camisa', color: '#c8505a', sleeve: 'larga', long: 10, trim: '#fff0d0', cuff: '#fff0d0', paint: (x, y, z) => rgb(Math.abs(y - 3) < 0.9 ? '#fff0d0' : (((Math.floor((z + 24) / 2.4) % 2) + 2) % 2) ? '#c8505a' : '#d8707a'), sleevePaint: () => rgb('#c8505a') },
  bottom: { kind: 'largo', color: '#8ab8d8' }, shoes: { kind: 'pantufla', color: '#ffb8cc', sole: '#a85a7a', accent: BLANCO },
};
const ARMADORA = {
  k: 0.98, skin: '#d8a078', cheeks: 1.9,
  hair: { style: 'rodete', color: '#6a3a8a' }, brows: { color: '#4a2a5a', r: 0.8, y: 4 }, lashes: true, lips: '#c83a6a', glasses: { color: '#e8432f' }, nose: { r: 1.6 }, body: { bust: 0.7, wide: 1.02 },
  top: { kind: 'remera', color: '#3f8fc0', sleeve: 'corta', long: 3, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(['#3f8fc0', '#e8567a', '#4fae6a', '#ff8a3a'][(((Math.floor((y + 24) / 5) * 2 + Math.floor((z + 25) / 5)) % 4) + 4) % 4]), sleevePaint: () => rgb('#3f8fc0') },
  bottom: { kind: 'largo', color: '#e8dcc0' }, shoes: { kind: 'zapatilla', color: '#4fae6a', sole: BLANCO, accent: BLANCO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const URQUIZA = {
  cucuruchera: anda(CUCURUCHERA, 18, [70, 82], 28, dos([13, 8, 7], [3, 2, -8], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => cucurucho(S, mece(f))),
  bailarin: anda(BAILARIN, 21, [70, 86], 28, dos([11, 11, 7], [2, 4, -9], { mouth: 'sonrisa', browUp: 0.4 }, -0.06), (S, f) => rosa(S, mece(f))),
  velera: anda(VELERA, 16, [68, 80], 28, dos([13, 6, 6], [12, 9, -3], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => velon(S, mece(f))),
  gallinera: anda(GALLINERA, 18, [76, 82], 28, dos([10, 5, 6], [11, 6, -5], { mouth: 'abierta', browUp: 0.5 }), (S, f) => gallina(S, mece(f))),
  pantuflero: anda(PANTUFLERO, 14, [68, 82], 28, dos([13, 8, 7], [5, 2, -9], { mouth: 'recta', browUp: 0.1 }), (S, f) => desayuno(S, mece(f))),
  armadora: anda(ARMADORA, 19, [78, 80], 28, dos([11, 8, 6], [11, 7, -5], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => piezaGrande(S, mece(f))),
};
Object.values(URQUIZA).forEach(conParado);
