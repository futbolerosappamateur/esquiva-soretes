// La gente que sólo anda por Villa Santa Rita, el barrio de los cumpleaños: la cumpleañera, la de la torta, la payasa,
// el de la piñata, el nene de la corneta y el que lleva todos los regalos. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado, lunares } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO] = ['#ecb83c', '#2f2a3a'];
const FIESTA = ['#ff5a8a', '#ffcf3a', '#4fb8f0', '#6fd05a', '#a870f0', '#ff8a3a'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El bonete, con su pompón. */
export function bonete(S, a = '#4fb8f0', b = '#ffcf3a', sway = 0) {
  const F = joint(S.head, [-0.8, 8.6, 0], { lean: -0.06 + 0.02 * sway });
  return [
    // Un cono hecho de rodajas cada vez más chicas.
    ...Array.from({ length: 6 }, (_, k) => roll(F, [0, k * 2.3, 0], [0, k * 2.3 + 2.2, 0], 7 - k * 1.1, 6 - k * 1.1, { color: k % 2 ? b : a, g: 'bonete', k: 0.3, skin: 0.1, shine: 0.4 })),
    ball(F, [0, 15.4, 0], [2.5, 2.5, 2.5], { color: '#ffffff', skin: 0.7 }), ring(F, [0, -0.4, 0], [7.4, 7.4], 0.8, { color: '#ffffff', skin: 0.2 }),
  ];
}
/** Un globo atado a la muñeca. */
function globo(S, arm, color, sway = 0) {
  const F = enMano(S, arm, [0, 0, 0], { lean: -0.08 + 0.05 * sway });
  return [roll(F, [0, 0, 0], [0, 34, 0], 0.35, 0.35, { color: '#f4ecd8', skin: 0 }), ball(F, [0, 34.6, 0], [1.2, 1.2, 1.2], { color, skin: 0 }), ball(F, [0, 43, 0], [7.4, 8.8, 7.4], { color, skin: 0, shine: 1 })];
}
/** La torta, con las velitas prendidas. */
export function torta(F, sway = 0) {
  const piso = (y0, y1, r, color) => roll(F, [0, y0, 0], [0, y1, 0], r, r, { color, skin: 0.3, cut: (x, y) => Math.min(y - y0, y1 - y) });
  return [
    piso(-1.2, 0, 10, '#ffffff'), piso(0, 6, 8.4, '#ff9ac0'), piso(5.4, 7.2, 8.8, '#fffaf0'), piso(7, 12, 5.6, '#ffe08a'), piso(11.4, 13, 6, '#fffaf0'),
    ...Array.from({ length: 8 }, (_, k) => ball(F, [8.4 * Math.cos((k * TAU) / 8), 5, 8.4 * Math.sin((k * TAU) / 8)], [1.5, 1.7, 1.5], { color: '#fffaf0', skin: 0 })),
    ...[-3, 0, 3].flatMap((z, i) => [roll(F, [0, 13, z], [0, 17, z], 0.7, 0.7, { color: FIESTA[i + 2], skin: 0 }), ball(F, [0, 19 + 0.3 * sway, z], [0.9, 1.6, 0.9], { color: '#ffb02a', skin: 0, shine: 1 })]),
  ];
}
/** Los rulos de colores y la nariz. */
function payaseada(S) {
  const H = S.head;
  return [
    ball(H, [11, -0.4, 0], [2.7, 2.7, 2.7], { color: '#e8322a', skin: 0, shine: 1 }),
    ...[1, -1].flatMap((s) => [[-2, 5, 11.4, 5], [-1, -1, 12.4, 4.6], [-6, 9, 8, 5], [-6, 1, 10.4, 5]].map(([x, y, z, r]) => ball(H, [x, y, s * z], [r, r, r], { color: '#ff7a2a', skin: 1.2, g: 'peluca' + s, k: 1 }))),
    roll(H, [-1, 11, 0], [-1, 16, 0], 3.6, 3.2, { color: '#4a5ad0', skin: 0.2 }), ring(H, [-1, 10.6, 0], [4.6, 4.6], 1.2, { color: '#4a5ad0', skin: 0.2 }), roll(H, [0, 16, 0], [2, 21, 1], 0.5, 0.5, { color: '#4fae44', skin: 0 }), ball(H, [2.4, 22, 1], [2.4, 2.4, 2.4], { color: '#ffcf3a', skin: 0.3 }),
    ...Array.from({ length: 9 }, (_, k) => ball(S.chest, [6.8 * Math.cos((k * TAU) / 9), 8, 7.8 * Math.sin((k * TAU) / 9)], [3, 1.4, 3], { color: k % 2 ? '#ffffff' : '#ffcf3a', skin: 0.1 })),
  ];
}
/** Un perrito hecho con un solo globo. */
function perrito(S, sway = 0) {
  const F = enMano(S, 0, [6, 0, 0], { lean: 0.08 * sway, yaw: 0.1 });
  const g = (a, b, r = 1.9) => roll(F, a, b, r, r, { color: '#4fb8f0', skin: 0, shine: 1 });
  return [g([-5, 4, 0], [5, 4, 0], 2.3), ...[[-5, 1.6], [-5, -1.6], [5, 1.6], [5, -1.6]].map(([x, z]) => g([x, 3, z], [x, -2.4, z * 1.4], 1.7)), g([5, 5, 0], [6, 10, 0]), g([6, 11.4, 0], [12, 11, 0], 2), g([5, 12, 1.6], [4, 16, 2], 1.6), g([5, 12, -1.6], [4, 16, -2], 1.6), g([-5.4, 5, 0], [-9, 11, 0], 1.3)];
}
/** La piñata colgada del palo. */
function pinata(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.5 });
  const G = enMano(S, 0, [15, 14, 0], { lean: 0.12 * sway });
  const punta = (k) => (k * TAU) / 5 + Math.PI / 2;
  return [
    roll(F, [0, -12, 0], [0, 32, 0], 1, 0.9, { color: '#b87a44', skin: 0.3 }), roll(G, [0, 6, 0], [0, 15, 0], 0.4, 0.4, { color: '#f4ecd8', skin: 0 }),
    ball(G, [0, 0, 0], [6, 6, 3.6], { color: '#ffcf3a', g: 'estrella', k: 0.6, skin: 0.8 }), ...Array.from({ length: 5 }, (_, k) => { const a = punta(k); return roll(G, [4 * Math.cos(a), 4 * Math.sin(a), 0], [11 * Math.cos(a), 11 * Math.sin(a), 0], 3, 1, { color: FIESTA[[0, 2, 3, 4, 5][k]], g: 'estrella', k: 0.6, skin: 0.8 }); }),
    ...[1, -1].flatMap((s) => [ball(G, [1.9, 1, s * 3.6], [0.9, 1.3, 0.6], { color: NEGRO, skin: 0, shine: 0.6 }), ball(G, [-1.9, 1, s * 3.6], [0.9, 1.3, 0.6], { color: NEGRO, skin: 0, shine: 0.6 })]),
    ...[2, 3].map((k) => { const a = punta(k); return roll(G, [11 * Math.cos(a), 11 * Math.sin(a), 0], [11 * Math.cos(a) - sway, 11 * Math.sin(a) - 8, 0], 1, 0.6, { color: '#ff5a8a', skin: 0.2 }); }),
  ];
}
/** El espantasuegras: se estira y se enrosca. */
function corneta(S, t = 0) {
  const H = joint(S.head, [10.4, -4.6, 0], { lean: -0.05 });
  const largo = 6 + 9 * Math.max(0, Math.sin(t * TAU * 2));
  return [roll(H, [0, 0, 0], [4, 0.4, 0], 1, 1.3, { color: '#ffffff', skin: 0 }), roll(H, [4, 0.4, 0], [4 + largo, 1, 0], 1.3, 1.3, { color: (x, y, z) => rgb(mod(x, 3) < 1.5 ? '#ff5a8a' : '#ffcf3a'), skin: 0 }), ring(joint(H, [4 + largo, 3, 0], { lean: 0 }), [0, 0, 0], [2.2, 2.2], 1.2, { color: '#ff5a8a', skin: 0 }), ball(H, [5.4 + largo, 2.4, 0], [2.4, 2.4, 1.4], { color: '#ffcf3a', skin: 0 })];
}
/** Los regalos, uno arriba del otro. */
function regalos(S, sway = 0) {
  const F = enMano(S, 0, [1, 0, -8], { yaw: 0.2 });
  const caja = (y, w, h, color, cinta, d, turn) => { const G = joint(F, [d, y, 0], { yaw: turn }); return [block(G, [0, h / 2, 0], [w, h / 2, w * 0.9], 0.8, { color, skin: 0.3 }), block(G, [0, h / 2, 0], [w + 0.3, h / 2 + 0.2, 1.3], 0.4, { color: cinta, skin: 0 }), block(G, [0, h / 2, 0], [1.3, h / 2 + 0.2, w * 0.9 + 0.3], 0.4, { color: cinta, skin: 0 })]; };
  const M = joint(F, [0.8 * sway, 15.4, 0], {});
  return [...caja(-7, 9.4, 9, '#4f9af0', '#ffcf3a', 0, 0), ...caja(2, 7.6, 7.6, '#ff6a6a', '#ffffff', 0.4 * sway, 0.3), ...caja(9.6, 5.4, 5.6, '#6fd05a', '#ff5a9a', 0.8 * sway, -0.2), ...[1, -1].map((s) => ball(M, [0, 1.4, s * 3], [1.5, 2, 3], { color: '#ff5a9a', skin: 0, shine: 0.5 })), ball(M, [0, 1, 0], [1.6, 1.6, 1.6], { color: '#ff5a9a', skin: 0 })];
}
/** La corona de cartulina, con el número en el medio. */
export function corona(S) {
  const H = S.head;
  return [ring(H, [-0.6, 8.6, 0], [9, 9], 1.6, { color: ORO, skin: 0.2, shine: 0.6 }), ...Array.from({ length: 7 }, (_, k) => { const a = (k * TAU) / 7; const P = [-0.6 + 9 * Math.cos(a), 0, 9 * Math.sin(a)]; return [roll(H, [P[0], 9, P[2]], [P[0], 14, P[2]], 1.9, 0.7, { color: ORO, skin: 0.1, shine: 0.6 }), ball(H, [P[0], 15, P[2]], [1.3, 1.3, 1.3], { color: FIESTA[k % 6], skin: 0, shine: 1 })]; }).flat()];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La cumpleañera: cumple hoy, y ayer también. */
export const CUMPLEANERA = {
  k: 0.86, skin: '#e8b088', cheeks: 2.4,
  hair: { style: 'melena', color: '#5a2f1c' }, brows: { color: '#5a2f1c', r: 0.8, y: 3.8 }, lashes: true, nose: { r: 1.3 }, body: { wide: 0.98 },
  top: { kind: 'vestido', color: '#ff6aa4', paint: lunares('#ff6aa4', '#ffffff', { r: 0.9, step: 4.4 }), sleevePaint: () => rgb('#ff6aa4'), sleeve: 'corta', long: 11, trim: '#ffffff', cuff: '#ffffff' },
  bottom: { kind: 'calza', color: '#ffe08a' }, shoes: { kind: 'zapatilla', color: '#4fb8f0', sole: '#ffffff', accent: '#ffcf3a' },
};
const TORTERA = {
  k: 1, skin: '#c88a5c', cheeks: 2.2,
  hair: { style: 'corto', color: '#2a1a16' }, brows: { color: '#2a1a16', r: 1, y: 4 }, lashes: true, lips: '#d8405a', nose: { r: 1.8 }, body: { bust: 0.9, wide: 1.14 },
  top: { kind: 'vestido', color: '#8ad8d0', sleeve: 'larga', long: 11, trim: '#ffffff', cuff: '#ffffff' },
  bottom: { kind: 'calza', color: '#6a4a8a' }, shoes: { kind: 'zapato', color: '#d8506a', sole: '#5a1a28', accent: ORO },
};
const PAYASA = {
  k: 1, skin: '#f8dcc4', cheeks: 3,
  hair: { style: 'corto', color: '#ff7a2a' }, brows: { color: '#4a5ad0', r: 1.1, y: 5 }, lashes: true, lips: '#e8322a', nose: { r: 1.2 }, body: { bust: 0.4, wide: 1.12 },
  top: { kind: 'camisa', color: '#ffcf3a', paint: lunares('#ffcf3a', '#e8432f', { r: 1.2, step: 5 }), sleevePaint: () => rgb('#ffcf3a'), sleeve: 'larga', long: 6, trim: '#4a5ad0', cuff: '#4a5ad0' },
  bottom: { kind: 'largo', color: '#4fae6a' }, shoes: { kind: 'zapatilla', color: '#e8322a', sole: '#ffffff', accent: '#ffcf3a' },
};
const PINATERO = {
  k: 1.04, skin: '#b87848', cheeks: 1.8,
  hair: { style: 'corto', color: '#241814' }, brows: { color: '#241814', r: 1.3, y: 4 }, nose: { r: 2.2 }, body: { wide: 1.12 },
  top: { kind: 'camisa', color: '#4a8ae0', sleeve: 'corta', long: 6, trim: '#ffffff', cuff: '#ffffff' },
  bottom: { kind: 'largo', color: '#e0c89a' }, shoes: { kind: 'zapato', color: '#8a4a24', sole: '#3a1c10', accent: '#ffcf3a' },
};
const CORNETERO = {
  k: 0.84, skin: '#f4c8a0', cheeks: 2.6,
  hair: { style: 'corto', color: '#c87a2a' }, brows: { color: '#a85a1a', r: 0.8, y: 4.4 }, nose: { r: 1.3 }, body: { wide: 1 },
  top: { kind: 'remera', color: '#6fc85a', sleeve: 'corta', long: 5, trim: '#ffffff', cuff: '#ffffff' },
  bottom: { kind: 'corto', color: '#3a5aa8' }, shoes: { kind: 'zapatilla', color: '#ff8a3a', sole: '#ffffff', accent: '#ffffff' },
};
const REGALERO = {
  k: 1.02, skin: '#e0a880', cheeks: 2,
  hair: { style: 'corto', color: '#8a8490' }, brows: { color: '#6a6470', r: 1.2, y: 4 }, nose: { r: 2.2 }, body: { wide: 1.08 },
  top: { kind: 'campera', color: '#a05ac8', sleeve: 'larga', long: 5, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'largo', color: '#3f4a6a' }, shoes: { kind: 'zapato', color: '#2f2a3a', sole: '#141018', accent: '#ffcf3a' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const RITA = {
  cumpleanera: anda(CUMPLEANERA, 18, [76, 122], 34, dos([8, 9, 10], [8, 3, -10], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => [...corona(S), ...globo(S, 0, '#4fb8f0', mece(f))]),
  tortera: anda(TORTERA, 16, [84, 92], 32, dos([12.4, 0, 6], [12.4, 0, -6], { mouth: 'sonrisa', browUp: 0.5 }, 0, [false, false]), (S, f) => torta(enMano(S, 0, [2, 2.4, -6]), mece(f))),
  payasa: anda(PAYASA, 18, [84, 100], 34, dos([12, 2, 8], [2, 4, -11], { mouth: 'sonrisa', browUp: 0.8 }), (S, f) => [...payaseada(S), ...perrito(S, mece(f))]),
  pinatero: anda(PINATERO, 18, [96, 106], 34, dos([9, 7, 8], [2, 3, -10], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => pinata(S, mece(f))),
  cornetero: anda(CORNETERO, 18, [90, 92], 32, dos([4, 6, 10], [6, 9, -10], { mouth: 'recta', browUp: 0.7 }), (S, f) => [...bonete(S, '#ff5a8a', '#ffcf3a', mece(f)), ...corneta(S, f.t ?? 0)]),
  regalero: anda(REGALERO, 17, [84, 96], 34, dos([10, 1, 8], [10, 1, -8], { mouth: 'sonrisa', browUp: 0.5 }, -0.08, [false, false]), (S, f) => regalos(S, mece(f))),
};
Object.values(RITA).forEach(conParado);
