// La gente que sólo anda por Coghlan: la del flipper, el podador, el cartero, la flautista, la apicultora y la del té.
// Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO, NEGRO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
const rayas = (a, b, k) => (x, y) => rgb(((Math.floor((y + 24) / k) % 2) + 2) % 2 ? a : b);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La bolita de acero, la de la suerte: enorme y muy lustrada. */
export function bolita(S, sway = 0) {
  const F = enMano(S, 0, [3, 1 + 0.4 * sway, -5]);
  return [ball(F, [0, 0, 0], [5.6, 5.6, 5.6], { color: '#c8d2e0', skin: 0, shine: 1 }), ball(F, [-1.6, 2.2, 4.4], [1.5, 1.2, 0.6], { color: BLANCO, skin: 0, shine: 1 })];
}
/** Las tijeras de podar, que abren y cierran al caminar. */
function tijeras(S, sway = 0) {
  const F = enMano(S, 0, [1, 1, -4]);
  const a = 2 + 1.4 * sway;
  return [-1, 1].flatMap((d) => [roll(F, [-3, d * a * 0.9, 0], [3, -d * 0.4, 0], 0.9, 0.8, { color: ROJO, skin: 0.1 }), roll(F, [3, -d * 0.4, 0], [15, -d * a, 0], 1.3, 0.4, { color: PLATA, skin: 0, shine: 1 })]).concat(ball(F, [3, 0, 0.8], [1, 1, 0.6], { color: ORO, skin: 0 }));
}
/** El bolso de cartas y una en la mano. */
function cartas(S, sway = 0) {
  const F = enMano(S, 0, [2, 2, 0], { lean: 0.1 * sway });
  const G = enMano(S, 1, [-1, -3, 1], { lean: 0.06 * sway });
  return [block(F, [0, 0, 0], [4.6, 3.1, 0.5], 0.4, { color: '#fffbe8', skin: 0 }), ball(F, [0, 0, 0.6], [1, 1, 0.3], { color: ROJO, skin: 0 }), block(F, [3, 1.7, 0.5], [0.9, 0.8, 0.3], 0.2, { color: '#3f8fc0', skin: 0 }), block(G, [0, 0, 0], [5.4, 4.4, 2.4], 1, { color: '#a8683a', skin: 0.4 }), block(G, [0, 1.8, 0.8], [5.6, 2.2, 2.2], 0.8, { color: '#8a5230', skin: 0.4 }), ball(G, [0, 0.2, 3], [0.9, 0.9, 0.5], { color: ORO, skin: 0 }), ...[-2.4, 0.4, 2.8].map((x, k) => block(G, [x, 5.2 + k * 0.4, -0.4], [1.8, 1.6, 0.4], 0.2, { color: ['#fffbe8', '#ffd8a0', '#d8f0ff'][k], skin: 0 }))];
}
/** La flauta, de costado. */
function flauta(S, sway = 0) {
  const F = enMano(S, 0, [0, 0.6, 0], { lean: 0.05 * sway });
  return [roll(F, [-6, 0.6, 0], [15, -1.4, 0], 1, 1, { color: PLATA, skin: 0, shine: 1 }), ...[1, 4, 7, 10].map((x) => ball(F, [x, 0.6 - x * 0.09, 0.9], [0.7, 0.7, 0.4], { color: ORO, skin: 0 }))];
}
/** El tarro de miel y las abejas que la siguen a todos lados. */
function miel(S, f) {
  const F = enMano(S, 0, [2, 2, -4]);
  const abejas = [0, 1, 2].flatMap((k) => { const a = ((f.t ?? 0) + k / 3) * TAU; const p = [6 + 6 * Math.cos(a), 11 + 3 * Math.sin(2 * a) + k * 3, 3 * Math.sin(a)]; return [ball(F, p, [1.7, 1.3, 1.3], { color: '#ffcf3a', skin: 0 }), ball(F, add(p, [0.2, 0, 0.5]), [0.5, 1.3, 1], { color: NEGRO, skin: 0 }), ball(F, add(p, [-0.2, 1.7, 0]), [0.9, 1.2, 0.4], { color: '#e8f6ff', skin: 0 })]; });
  return [roll(F, [0, -4, 0], [0, 3, 0], 4, 4, { color: '#f0a020', skin: 0, shine: 0.9 }), block(F, [0, 5.6, 0], [4.2, 1.6, 4], 0.8, { color: '#e8567a', skin: 0.1 }), block(F, [0, -0.6, 3.8], [2.4, 1.8, 0.4], 0.3, { color: '#fffbe8', skin: 0 }), ...abejas];
}
/** La taza con su platito: camina cuadras enteras sin volcar. */
function taza(S, sway = 0) {
  const F = enMano(S, 0, [2, 2, 0]);
  return [ball(F, [0, -1.4, 0], [5.6, 0.7, 5.6], { color: BLANCO, skin: 0, shine: 0.8 }), roll(F, [0, -0.6, 0], [0, 2.4, 0], 2.2, 3.4, { color: '#ffb8cc', skin: 0, shine: 0.8 }), ball(F, [0, 2.8, 0], [3, 0.5, 3], { color: '#a8602a', skin: 0 }), ball(F, [4.2, 1.4, 0], [1.4, 1.5, 0.5], { color: '#ffb8cc', skin: 0 }), ...[0, 1, 2].map((k) => ball(F, [Math.sin(k * 1.8 + sway) * 1.2, 6 + k * 2.6, 0], [1.3 - k * 0.24, 1.5, 0.8], { color: '#f4f8ff', skin: 0 }))];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La del flipper: campera con rayos y dedos rapidísimos. */
export const FLIPPERA = {
  k: 1.02, skin: '#c88a5e', cheeks: 1.7,
  hair: { style: 'melena', color: '#2a1f3a' }, brows: { color: '#2a1f3a', r: 0.75, y: 3.9 }, lashes: true, lips: '#c83a5a', nose: { r: 1.6 }, hat: { style: 'vincha', color: '#ff5aa0' }, body: { bust: 0.7, wide: 1.04 },
  top: { kind: 'remera', color: '#5a3fb0', sleeve: 'larga', long: 2.2, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => (x > 0 && Math.abs(z - (y - 5) * 0.5 * (y > 5 ? 1 : -1)) < 1 && y > 1.6 && y < 8.4 ? rgb('#ffcf3a') : rgb('#5a3fb0')), sleevePaint: (x, y) => (y > 5 && y < 6.8 ? rgb('#ffcf3a') : rgb('#5a3fb0')) },
  bottom: { kind: 'largo', color: '#2f6a9a' }, shoes: { kind: 'zapatilla', color: '#ff5aa0', sole: BLANCO, accent: BLANCO },
};
const PODADOR = {
  k: 1.04, skin: '#e8b088', cheeks: 1.6,
  hair: { style: 'corto', color: '#b8b0a8' }, brows: { color: '#a8a098', r: 1, y: 4 }, nose: { r: 2 }, hat: { style: 'gorra', color: '#4f8a3a' }, body: { wide: 1.14 },
  top: { kind: 'camisa', color: '#d84a3a', sleeve: 'larga', long: 3, trim: '#8a2a20', cuff: '#8a2a20', paint: (x, y, z) => { const [a, b] = [(((y + 24) % 4) + 4) % 4 < 1.4, (((z + 24) % 4) + 4) % 4 < 1.4]; return rgb(a && b ? '#8a2a20' : a || b ? '#b8382c' : '#e8604e'); }, sleevePaint: rayas('#b8382c', '#e8604e', 2) },
  bottom: { kind: 'largo', color: '#4f6a3a' }, shoes: { kind: 'zapato', color: '#6a4a2a', sole: '#3a2818' },
};
const CARTERO = {
  k: 1.03, skin: '#8a5a3e', cheeks: 1.4,
  hair: { style: 'corto', color: '#1f1618' }, brows: { color: '#1f1618', r: 0.95, y: 4 }, nose: { r: 1.8 }, hat: { style: 'gorra', color: '#2f5a9a' }, body: { wide: 1.02 },
  top: { kind: 'camisa', color: '#8ac0e8', sleeve: 'corta', long: 2.8, trim: '#2f5a9a', cuff: '#2f5a9a' },
  bottom: { kind: 'corto', color: '#2f5a9a' }, shoes: { kind: 'zapato', color: NEGRO, sole: '#141018' },
};
const FLAUTISTA = {
  k: 1, skin: '#f4c8a4', cheeks: 2,
  hair: { style: 'rodete', color: '#c8743a' }, brows: { color: '#a85a2a', r: 0.7, y: 4 }, lashes: true, lips: '#d8425a', nose: { r: 1.5 }, body: { bust: 0.7, wide: 1 },
  top: { kind: 'remera', color: '#3fa8a0', sleeve: 'larga', long: 5, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb((Math.floor((y + 24) / 3) + Math.floor((z + 24) / 3)) % 4 === 0 ? '#d8fff4' : '#3fa8a0'), sleevePaint: () => rgb('#3fa8a0') },
  bottom: { kind: 'largo', color: '#e8e0d0' }, shoes: { kind: 'zapato', color: '#e8567a', sole: '#8a2a4a' },
};
const APICULTORA = {
  k: 0.99, skin: '#d8986a', cheeks: 1.8,
  hair: { style: 'melena', color: '#5a3424' }, brows: { color: '#5a3424', r: 0.8, y: 4 }, lashes: true, nose: { r: 1.7 }, hat: { style: 'gorra', color: '#fff0b8' }, body: { bust: 0.8, wide: 1.1 },
  top: { kind: 'camisa', color: '#fff8e0', sleeve: 'larga', long: 6, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y) => rgb(y < 3 && ((Math.floor((y + 24) / 1.6) % 2) + 2) % 2 ? '#2b2730' : y < 3 ? '#ffcf3a' : '#fff8e0'), sleevePaint: () => rgb('#fff8e0') },
  bottom: { kind: 'largo', color: '#e8d8a8' }, shoes: { kind: 'zapato', color: '#ffcf3a', sole: '#8a6a1a' },
};
const TEISTA = {
  k: 0.96, skin: '#f0c4a0', cheeks: 2.1,
  hair: { style: 'rodete', color: '#e8e4ec' }, brows: { color: '#c8c0cc', r: 0.8, y: 4 }, lashes: true, lips: '#c83a4a', glasses: { color: '#8a5fc0' }, nose: { r: 1.7 }, body: { bust: 1, wide: 1.14 },
  top: { kind: 'camisa', color: '#c878b0', sleeve: 'larga', long: 8, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => { const [a, b] = [(((y + 24) % 5) + 5) % 5 - 2.5, (((z + 25) % 5) + 5) % 5 - 2.5]; return rgb(a * a + b * b < 1.4 ? '#fff0a0' : '#c878b0'); }, sleevePaint: () => rgb('#c878b0') },
  bottom: { kind: 'largo', color: '#7a4a7a' }, shoes: { kind: 'zapato', color: '#5a2a4a', sole: '#2a1424' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const COGHLAN = {
  flippera: anda(FLIPPERA, 20, [66, 78], 28, dos([11, 7, 6], [11, 6, -5], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => bolita(S, mece(f))),
  podador: anda(PODADOR, 19, [78, 82], 28, dos([13, 8, 6], [11, 7, -4], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => tijeras(S, mece(f))),
  cartero: anda(CARTERO, 22, [72, 82], 30, dos([14, 10, 7], [-4, 1, -9], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => cartas(S, mece(f))),
  flautista: anda(FLAUTISTA, 18, [76, 78], 28, dos([11, 15.4, 7], [16, 14.4, 4], { mouth: 'o', browUp: 0.5 }), (S, f) => flauta(S, mece(f))),
  apicultora: anda(APICULTORA, 18, [84, 88], 28, dos([12, 6, 6], [11, 5, -5], { mouth: 'sonrisa', browUp: 0.5 }), miel),
  teista: anda(TEISTA, 15, [70, 80], 28, dos([14, 7, 6], [4, 2, -8], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => taza(S, mece(f))),
};
Object.values(COGHLAN).forEach(conParado);
