// La gente que sólo anda por Chacarita, el reino más chico del mundo: la caballera, el rey que toma mate, la bufona, el trovador, el
// escudero cargado y la princesa del sapo. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, PLATA, HUESO] = ['#ecb83c', '#2f2a3a', '#c8d4e2', '#fff6e0'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
const metal = { color: PLATA, skin: 0, shine: 1 };

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El yelmo, con la visera levantada y su penacho. */
export function yelmo(S, pluma = '#e8432f') {
  const H = S.head;
  const P = (k) => [-1 - 11 * k, 12.6 + 3.4 * Math.sin(k * 2.6) - 5 * k * k, 0];
  return [
    ball(H, [-1, 2.6, 0], [9.2, 9.4, 9.2], { ...metal, cut: (x, y) => y - (x > 1 ? 1.6 : -5.4) }), roll(H, [-6, -5.4, -5.6], [-6, -5.4, 5.6], 1.6, 1.6, metal),
    // La visera, levantada, con dos ranuras.
    ball(H, [2.6, 9.4, 0], [7.2, 2.6, 8.6], { ...metal, color: '#aebccf' }), ...[-1, 1].map((s) => roll(H, [8.6, 9.2, s * 1.4], [6.6, 9.2, s * 5.6], 0.7, 0.7, { color: NEGRO, skin: 0 })), ...[-1, 1].map((s) => ball(H, [0, 4.6, s * 9.2], [1.7, 1.7, 1], { color: ORO, skin: 0, shine: 0.9 })),
    ...Array.from({ length: 6 }, (_, k) => roll(H, P(k / 6), P((k + 1) / 6), 2.5 - k * 0.1, 2.5 - k * 0.16, { color: pluma, g: 'pluma', k: 0.8, skin: 0.6 })),
  ];
}
/** Una corona de puntas con bolitas, apoyada en la cabeza (o donde se le diga). */
export function corona(F, y = 6.6, r = 7.2, col = ORO, alto = 5) {
  return [
    ring(joint(F, [-0.6, y, 0], {}), [0, 0, 0], [r, r], 1.3, { color: col, skin: 0, shine: 0.9 }),
    ...Array.from({ length: 8 }, (_, i) => { const a = (i * TAU) / 8 + 0.2; const [c, s] = [Math.cos(a), Math.sin(a)]; return [roll(F, [-0.6 + r * c, y, r * s], [-0.6 + r * 1.12 * c, y + alto, r * 1.12 * s], 1.7, 0.7, { color: col, skin: 0, shine: 0.9 }), ball(F, [-0.6 + r * 1.13 * c, y + alto + 0.9, r * 1.13 * s], [1.05, 1.05, 1.05], { color: i % 2 ? '#e8432f' : '#4fc0e0', skin: 0, shine: 1 })]; }).flat(),
  ];
}
/** La capa, que cuelga de los hombros y vuela un poco. */
function capa(S, color, vivo, sway = 0) {
  const C = S.chest;
  const F = joint(C, [-4.4, 8.6, 0], { lean: -0.16 - 0.08 * sway });
  const P = (k, z) => [-1 - 5 * k - 0.8 * Math.sin(k * 3 + z), -21 * k, z * (5 + 4.4 * k)];
  return [
    ...[-1, -0.5, 0, 0.5, 1].flatMap((z) => Array.from({ length: 4 }, (_, k) => roll(F, P(k / 4, z), P((k + 1) / 4, z), 1.9 + k * 0.28, 2.18 + k * 0.28, { color, g: 'capa', k: 1.6, skin: 0.4 }))),
    ...[-1, -0.5, 0, 0.5].map((z) => roll(F, P(1, z), P(1, z + 0.5), 1.5, 1.5, { color: vivo, g: 'vivo', k: 0.8, skin: 0.4 })), roll(F, [0.6, 0.6, -5.2], [0.6, 0.6, 5.2], 2, 2, { color: vivo, skin: 0.4 }),
  ];
}
/** El escudo de la caballera, con una pata de perro. */
function escudo(S) {
  const F = enMano(S, 0, [1.6, 0, 3], { yaw: 0.5 });
  const tapa = (z, k, col, more = {}) => [block(F, [0, 1.6, z], [5.6 * k, 4 * k, 0.7], 0.8, { color: col, g: `e${z}`, k: 1.2, skin: 0.1, ...more }), ball(F, [0, -3.6, z], [4.8 * k, 5 * k, 0.9], { color: col, g: `e${z}`, k: 1.2, skin: 0.1, ...more })];
  return [...tapa(0, 1.18, ORO, { shine: 0.8 }), ...tapa(0.9, 0.96, '#3f7fd0', { shine: 0.4 }), ball(F, [0, -2.2, 2.2], [2.3, 1.8, 0.7], { color: HUESO, skin: 0 }), ...[-2.6, 0, 2.6].map((x) => ball(F, [x, x ? 0.8 : 1.7, 2.2], [1, 1.2, 0.6], { color: HUESO, skin: 0 }))];
}
/** El mate del rey, de oro y con bombilla. */
function mate(S) {
  const F = enMano(S, 0, [0.6, 1.4, 0], { yaw: 0.4, lean: 0.1 });
  return [ball(F, [0, 1, 0], [3.1, 3.2, 3.1], { color: '#8a4a24', skin: 0.4 }), ring(joint(F, [0, 3.6, 0], {}), [0, 0, 0], [2.2, 2.2], 0.8, { color: ORO, skin: 0, shine: 0.9 }), ball(F, [0, 3.7, 0], [2, 0.9, 2], { color: '#7ab84a', skin: 0.6 }), roll(F, [0.4, 3.4, 0], [-3.4, 9.6, 0], 0.6, 0.6, metal)];
}
/** El gorro de cascabeles de la bufona. */
function cascabeles(S, sway = 0) {
  const H = S.head;
  const gajo = (z, x, col, i) => { const P = (k) => [x * k * 1.5 + 0.7 * sway * k, 9 + 6 * Math.sin(k * 2.5) - 5.4 * k * k, z * k]; return [...Array.from({ length: 5 }, (_, k) => roll(H, P(k / 5), P((k + 1) / 5), 3.8 - k * 0.52, 3.3 - k * 0.52, { color: col, g: `g${i}`, k: 0.8, skin: 0.4 })), ball(H, add(P(1), [0, -1.2, 0]), [1.8, 1.8, 1.8], { color: ORO, skin: 0, shine: 1 })]; };
  return [
    ball(H, [-0.8, 3, 0], [9, 8.6, 8.9], { color: (x, y, z) => rgb(z > 0 ? '#e8432f' : '#8a4ac0'), skin: 0.3, cut: (x, y) => y - 1.6 }), roll(H, [-1, 4.6, 0], [-1, 4.8, 0], 0.1, 0.1, { color: ORO }), ring(joint(H, [-0.8, 4.4, 0], {}), [0, 0, 0], [8.6, 8.5], 1.1, { color: '#ffd84a', skin: 0.2 }),
    ...gajo(11, 1, '#e8432f', 0), ...gajo(-11, 1, '#8a4ac0', 1), ...gajo(0, -8, '#3fa8c0', 2),
  ];
}
/** Las tres pelotitas de los malabares, en su vuelta. */
export function malabares(S, t = 0) {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [4.4, 2, -5]) }, [0, 0, 0], { yaw: 0.45 });
  return [0, 1, 2].map((i) => { const a = (t + i / 3) * TAU; return ball(F, [7.4 * Math.cos(a), 9 + 8.4 * Math.sin(a), 0], [2.5, 2.5, 2.5], { color: ['#ffcf3a', '#4fc06a', '#4a9ae0'][i], skin: 0.3, shine: 0.5 }); });
}
/** El laúd: afinado, aunque no parezca. */
function laud(S, sway = 0) {
  const F = joint(S.chest, [8.6, 1.4, 0], { yaw: 0.2, roll: 0.02 * sway });
  const E = (l, y = 0) => [0.6, 0.42 * l + y, 0.9 * l];
  return [
    ball(F, E(-3.6), [2.6, 6, 6], { color: '#c87a34', g: 'caja', k: 2, skin: 0.2, shine: 0.6 }), ball(F, E(1.6), [2.2, 3.8, 4], { color: '#c87a34', g: 'caja', k: 2, skin: 0.2, shine: 0.6 }), ball(F, add(E(-2.4), [2.4, 0, 0]), [0.5, 2, 2], { color: '#4a2412', skin: 0 }), roll(F, add(E(3), [1, 0, 0]), add(E(15), [1, 0, 0]), 1.3, 1.1, { color: '#7a4420', skin: 0.1 }), roll(F, add(E(15), [1, 0, 0]), add(E(17), [-2.6, 1, 0]), 1.4, 1.2, { color: '#7a4420', skin: 0.1 }),
    ...[-0.6, 0.6].map((d) => roll(F, add(E(-6), [2.8, d, 0]), add(E(15), [2.4, d, 0]), 0.24, 0.24, { color: HUESO, skin: 0 })), roll(F, add(E(-7), [2.4, -1.2, 0]), add(E(-7), [2.4, 1.8, 0]), 0.6, 0.6, { color: '#4a2412', skin: 0 }),
  ];
}
/** El sombrero del trovador, con una pluma larguísima. */
function sombrero(S, color, pluma) {
  const H = S.head;
  const P = (k) => [2 - 15 * k, 8 + 8 * Math.sin(k * 2.4), 6.6 + 2.4 * k];
  return [ball(H, [-0.8, 7, 0], [8.4, 5.4, 8.4], { color, skin: 0.4, cut: (x, y) => y - 0 }), ball(H, [0.8, 6.4, 0], [11, 1.4, 10], { color, skin: 0.4 }), ring(joint(H, [-0.8, 7.6, 0], {}), [0, 0, 0], [8.2, 8.2], 0.9, { color: ORO, skin: 0, shine: 0.7 }), ...Array.from({ length: 6 }, (_, k) => roll(H, P(k / 6), P((k + 1) / 6), 1.7 - Math.abs(k - 2) * 0.22, 1.7 - Math.abs(k - 1.6) * 0.24, { color: pluma, g: 'pl', k: 0.6, skin: 0.5 }))];
}
/** El atado del escudero: tres lanzas a rayas y el almuerzo. */
function atado(S, sway = 0) {
  const F = enMano(S, 0, [-2, 1, 0], { yaw: 0.12, lean: 0.36 + 0.03 * sway });
  const raya = (a, b) => (x) => rgb(mod(x + 60, 7) < 3.5 ? a : b);
  return [[0, 0, '#e8432f'], [2.5, 1.3, '#3f7fd0'], [0.4, 2.6, '#4fae6a']].flatMap(([y, z, col]) => [roll(F, [-19, y, z - 1.4], [18, y, z - 1.4], 1.3, 1.3, { color: raya(col, HUESO), skin: 0.1 }), roll(F, [18, y, z - 1.4], [22.6, y, z - 1.4], 1.7, 0.4, metal)]).concat([ring(joint(F, [0.4, 1.4, 0], { lean: Math.PI / 2 }), [0, 0, 0], [3.4, 3.4], 0.8, { color: '#8a5a34', skin: 0.2 }), roll(F, [-13, 0, 0], [-13, -4, 0], 0.5, 0.5, { color: '#8a5a34', skin: 0 }), ball(F, [-13, -7, 0], [4, 3.8, 3.8], { color: (x, y, z) => rgb(Math.hypot(mod(y + 20, 3.4) - 1.7, mod(z + x + 20, 3.4) - 1.7) < 0.8 ? HUESO : '#e8567a'), skin: 0.4 })]);
}
/** El bonete de princesa, con su velo. */
export function bonete(S, color, velo, sway = 0) {
  const F = joint(S.head, [-2, 6, 0], { lean: -0.42 });
  const P = (k) => [-1 - 9 * k - 1.4 * sway * k, 19 - 22 * k * k, 0];
  return [
    ...Array.from({ length: 7 }, (_, k) => roll(F, [0, k * 2.8, 0], [0, (k + 1) * 2.8, 0], 7.2 - k * 0.96, 6.24 - k * 0.96, { color: k % 3 === 1 ? ORO : color, g: k % 3 === 1 ? `v${k}` : 'cono', k: 0.5, skin: 0.3 })), ball(F, [0, 20.4, 0], [1.4, 1.4, 1.4], { color: ORO, skin: 0, shine: 1 }), ring(joint(F, [0, 0.6, 0], {}), [0, 0, 0], [7.4, 7.4], 1.2, { color: ORO, skin: 0, shine: 0.8 }),
    ...Array.from({ length: 5 }, (_, k) => roll(F, P(k / 5), P((k + 1) / 5), 1.2 + k * 0.4, 1.6 + k * 0.4, { color: velo, g: 'velo', k: 0.9, skin: 0.4 })),
  ];
}
/** El sapo con su coronita: todavía lo está pensando. */
export function sapo(F, salta = 0) {
  return [
    ball(F, [0, 3.2, 0], [4.4, 3.6, 4.2], { color: '#6fc04a', skin: 0.4 }), ball(F, [2, 2.6, 0], [3, 2.8, 3], { color: '#dcf0a0', skin: 0.3 }), ball(F, [1.8, 6.6 + salta, 0], [3.9, 2.8, 4.2], { color: '#6fc04a', skin: 0.4 }),
    ...[1, -1].flatMap((s) => [ball(F, [2.6, 9.2 + salta, s * 2.5], [1.7, 1.7, 1.5], { color: '#6fc04a', skin: 0.2 }), ball(F, [3.7, 9.4 + salta, s * 2.6], [1, 1.2, 1], { color: '#ffffff', skin: 0 }), ball(F, [4.5, 9.4 + salta, s * 2.6], [0.5, 0.7, 0.6], { color: NEGRO, skin: 0 }), ball(F, [0.4, 1, s * 4], [2.6, 1.6, 1.4], { color: '#549c36', skin: 0.3 })]),
    roll(F, [5.4, 6 + salta, -1.8], [5.4, 6 + salta, 1.8], 0.4, 0.4, { color: '#3f7a28', skin: 0 }), ...corona(joint(F, [1, 0, 0], {}), 9.4 + salta, 1.9, ORO, 2.2).slice(0, 9),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La caballera: desafía a todo el mundo, sobre todo a las palomas. */
export const CABALLERA = {
  k: 1.04, skin: '#f0c09a', cheeks: 2,
  hair: { style: 'corto', color: '#8a4420' }, brows: { color: '#6a3014', r: 1, y: 4 }, lashes: true, nose: { r: 1.8 }, body: { bust: 0.7, wide: 1.1 },
  top: { kind: 'campera', color: '#b8c6d8', sleeve: 'larga', long: 7, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#7a8aa4' }, shoes: { kind: 'zapato', color: '#93a4bc', sole: '#4a5468', accent: ORO },
};
const REY = {
  k: 1.06, skin: '#f4c8a8', cheeks: 2.4,
  hair: { style: 'corto', color: '#e8e4ea' }, brows: { color: '#d4d0d8', r: 1.4, y: 4.2 }, beard: { color: '#f0ecf2', long: 4 }, nose: { r: 2.6 }, body: { wide: 1.3 },
  top: { kind: 'camisa', color: '#7a3fb0', sleeve: 'larga', long: 8, trim: ORO, cuff: HUESO },
  bottom: { kind: 'largo', color: '#f4e4c4' }, shoes: { kind: 'zapato', color: '#c8323a', sole: '#5f1a1c', accent: ORO },
};
const mitad = (a, b) => (x, y, z) => rgb(z > 0 ? a : b);
const BUFONA = {
  k: 0.98, skin: '#a86c48', cheeks: 2.2,
  hair: { style: 'corto', color: '#2a1c1a' }, brows: { color: '#2a1c1a', r: 1, y: 4 }, lashes: true, nose: { r: 1.9 }, body: { bust: 0.7, wide: 1 },
  top: { kind: 'remera', color: '#e8432f', sleeve: 'larga', long: 6, trim: ORO, cuff: ORO, paint: mitad('#8a4ac0', '#e8432f') },
  bottom: { kind: 'largo', color: '#3fa8c0' }, shoes: { kind: 'zapato', color: '#ffcf3a', sole: '#a8741f', accent: '#e8432f' },
};
const TROVADOR = {
  k: 1.03, skin: '#d89a70', cheeks: 1.8,
  hair: { style: 'melena', color: '#3a2418' }, brows: { color: '#3a2418', r: 1.1, y: 4 }, nose: { r: 2.1 }, body: { wide: 1 },
  top: { kind: 'camisa', color: '#2f8a5a', sleeve: 'larga', long: 6, trim: ORO, cuff: HUESO },
  bottom: { kind: 'largo', color: '#c8a05a' }, shoes: { kind: 'zapato', color: '#6a3f1f', sole: '#3a200e', accent: ORO },
};
const ESCUDERO = {
  k: 0.88, skin: '#f4c4a0', cheeks: 2.4,
  hair: { style: 'rulos', color: '#d8822f' }, brows: { color: '#a85a18', r: 0.9, y: 4 }, nose: { r: 1.6 }, body: { wide: 0.98 },
  top: { kind: 'remera', color: '#3f7fd0', sleeve: 'larga', long: 7, trim: ORO, cuff: ORO, paint: mitad('#3f7fd0', '#ffcf3a') },
  bottom: { kind: 'largo', color: '#7a5a3a' }, shoes: { kind: 'zapato', color: '#5a3a24', sole: '#2f1c10', accent: ORO },
};
export const PRINCESA = {
  k: 0.98, skin: '#7a4a30', cheeks: 2,
  hair: { style: 'melena', color: '#1f1618' }, brows: { color: '#1f1618', r: 0.9, y: 4 }, lashes: true, lips: '#d8405a', nose: { r: 1.7 }, body: { bust: 0.8, wide: 1.02 },
  top: { kind: 'vestido', color: '#ff9ac0', sleeve: 'larga', long: 16, trim: ORO, cuff: ORO },
  bottom: { kind: 'corto', color: '#ff9ac0' }, shoes: { kind: 'zapato', color: '#ffffff', sole: '#c8a8b8', accent: ORO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const CHACARITA = {
  caballera: anda(CABALLERA, 18, [80, 90], 32, dos([8, 7, 10], [2, 4, -10], { mouth: 'sonrisa', brows: 0.3 }), (S) => [...yelmo(S), ...escudo(S)]),
  rey: anda(REY, 15, [80, 90], 34, dos([9.6, 10.4, 6], [2, 4, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => [...corona(S.head), ...capa(S, '#d8323f', HUESO, mece(f)), ...mate(S)]),
  bufona: anda(BUFONA, 18, [80, 96], 34, dos([10, 8, 7], [10, 8, -7], { mouth: 'abierta', browUp: 0.7 }, -0.06, [false, false]), (S, f) => [...cascabeles(S, mece(f)), ...malabares(S, f.t ?? 0)]),
  trovador: anda(TROVADOR, 17, [84, 92], 34, dos([10.4, 3, 1], [12, 11, 10], { mouth: 'abierta', browUp: 0.5 }), (S, f) => [...sombrero(S, '#7a2f4a', '#ffcf3a'), ...laud(S, mece(f))]),
  escudero: anda(ESCUDERO, 16, [84, 88], 40, dos([6, 8.6, 9], [3, 4, -9], { mouth: 'o', browUp: 0.6 }), (S, f) => atado(S, mece(f))),
  princesa: anda(PRINCESA, 16, [80, 96], 34, dos([11.4, 7.6, 6], [2, 4, -9], { mouth: 'sonrisa', browUp: 0.6 }, 0, [false, false]), (S, f) => [...bonete(S, '#c85aa0', '#fff0fa', mece(f)), ...sapo(enMano(S, 0, [1, 1.4, 0], { yaw: 0.5 }), 0.4 * mece(f))]),
};
Object.values(CHACARITA).forEach(conParado);
