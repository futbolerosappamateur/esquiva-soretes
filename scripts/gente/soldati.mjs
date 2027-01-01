// La gente que sólo anda por Villa Soldati, el barrio de los aparatos: la que arregla todo, el de la aspiradora, el del
// parlante, la nena disfrazada de robot, el nene de la linterna y la abuela de la radio. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, BLANCO, PLATA] = ['#ecb83c', '#2f2a3a', '#ffffff', '#c8d0dc'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La vincha con una lamparita adelante. */
export const foco = (S) => { const H = S.head; return [ball(H, [12, 5.6, 0], [1.6, 2.6, 2.6], { color: '#fff6a8', skin: 0, shine: 1 }), ball(H, [10.6, 5.6, 0], [2, 3.7, 3.7], { color: PLATA, skin: 0, shine: 0.9 })]; };
/** El destornillador, más largo que la mano. */
export const destornillador = (S, sway = 0) => { const F = enMano(S, 0, [0.6, 0, 0], { lean: 0.6 + 0.1 * sway }); return [roll(F, [0, -4.6, 0], [0, 4, 0], 2.3, 2, { color: '#ffcf3a', skin: 0.1, shine: 0.8 }), ball(F, [0, -4.8, 0], [2.4, 1.6, 2.4], { color: '#e8432f', skin: 0.1, shine: 0.8 }), roll(F, [0, 4, 0], [0, 14, 0], 0.9, 0.9, { color: PLATA, skin: 0, shine: 1 }), block(F, [0, 14.6, 0], [1.5, 1.6, 0.6], 0.2, { color: PLATA, skin: 0, shine: 1 })]; };
/** La aspiradora de pie, que va adelante. */
const aspiradora = (S, f = {}) => { const F = enMano(S, 0, [0, 0, 0], { lean: -0.42 + 0.06 * mece(f) }); const B = enMano(S, 0, [9, -18, 0], {}); return [roll(F, [0, -20, 0], [0, 3, 0], 1, 1, { color: PLATA, skin: 0, shine: 0.9 }), roll(F, [0, -13, 0], [0, -5, 0], 3.6, 2.8, { color: '#ff6a4a', skin: 0.1, shine: 0.8 }), ball(F, [1.6, -9, 2.4], [0.8, 0.9, 0.8], { color: NEGRO, skin: 0 }), block(B, [1.4, 0, 0], [6, 1.8, 5.2], 1.4, { color: '#ff6a4a', skin: 0.1, shine: 0.8 }), block(B, [6.6, -0.4, 0], [1.2, 1.3, 5], 0.5, { color: '#ffcf3a', skin: 0.1 })]; };
/** El parlante, abrazado. */
const parlante = (S, f = {}) => { const late = 0.5 + 0.5 * mece({ t: (f.t ?? 0) * 2 }); const F = enMano(S, 0, [1, 2, -8], { yaw: -0.5, lean: 0.03 * mece(f) }); return [block(F, [0, 0, 0], [6.4, 9.6, 5.6], 1.2, { color: '#4a4462', skin: 0.3 }), ...[[-4.2, 4.3], [4, 2.8]].flatMap(([y, r]) => [ball(F, [0, y, 6], [r, r, 0.9], { color: BLANCO, skin: 0.1 }), ball(F, [0, y, 6.6], [r * (0.66 + 0.14 * late), r * (0.66 + 0.14 * late), 1], { color: '#e8432f', skin: 0.1 }), ball(F, [0, y, 7.6], [r * 0.3, r * 0.3, 0.7], { color: '#ffcf3a', skin: 0, shine: 0.8 })])]; };
/** El disfraz de robot: una caja plateada y las antenas. */
const robot = (S, f = {}) => { const s = mece(f); const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [-3.4, 6 + 0.4 * s, -7]) }, [0, 0, 0]); const H = S.head; return [block(F, [0, 0, 0], [8.4, 7.4, 8.4], 1.4, { color: '#aebccc', skin: 0.3, shine: 0.6 }), block(F, [0, 1.6, 8.6], [5.6, 3.4, 0.5], 0.5, { color: '#2f3a5a', skin: 0 }), ...[['#ff5a4a', -3.4], ['#ffcf3a', 0], ['#5ad06a', 3.4]].map(([c, x]) => ball(F, [x, 1.8 + 0.8 * s * Math.sign(x), 9.2], [1.2, 1.2, 0.7], { color: c, skin: 0, shine: 1 })), block(F, [0, -4, 8.6], [4.6, 0.8, 0.4], 0.3, { color: '#ffcf3a', skin: 0 }), ...[-1, 1].flatMap((d) => [roll(H, [-1, 10, d * 5], [-2 - s, 17, d * 8], 0.7, 0.7, { color: PLATA, skin: 0, shine: 0.9 }), ball(H, [-2 - s, 18, d * 8], [1.9, 1.9, 1.9], { color: d > 0 ? '#ff5a4a' : '#5ad06a', skin: 0, shine: 1 })])]; };
/** La linterna, encendida aunque sea de día. */
const linterna = (S, sway = 0) => { const F = enMano(S, 0, [1, 0, 0], { lean: 1.35 + 0.14 * sway }); return [roll(F, [0, -4, 0], [0, 5.4, 0], 2.2, 2.2, { color: '#3f8ae0', skin: 0.1, shine: 0.8 }), roll(F, [0, 5.4, 0], [0, 9, 0], 2.4, 4.2, { color: '#ffcf3a', skin: 0.1, shine: 0.8 }), ball(F, [0, 9.6, 0], [3.8, 1.6, 3.8], { color: '#fffbd0', skin: 0, shine: 1 }), ball(F, [-2.2, 1.4, 0], [0.8, 1.3, 1], { color: '#e8432f', skin: 0 })]; };
/** La radio portátil, con la antena estirada. */
const radio = (S, f = {}) => { const F = enMano(S, 0, [1.6, -5.4, 1], { lean: 0.07 * mece(f) }); return [block(F, [0, 0, 0], [7.4, 4.8, 2.4], 1.2, { color: '#3fb0a0', skin: 0.2, shine: 0.5 }), ball(F, [-3, -0.6, 2.6], [3, 3, 0.6], { color: '#fff4dc', skin: 0 }), ...[0, 1, 2].map((k) => block(F, [-3, 0.9 - k * 1.5, 3.2], [2, 0.3, 0.3], 0.1, { color: '#6a4a3a', skin: 0 })), block(F, [3.6, 1.6, 2.6], [2.6, 1, 0.4], 0.3, { color: '#fff4dc', skin: 0 }), ...[2, 5].map((x) => ball(F, [x, -2, 2.8], [1.1, 1.1, 0.6], { color: '#ffcf3a', skin: 0, shine: 0.9 })), ...[-1, 1].map((d) => roll(F, [d * 5, 4.4, 0], [d * 3.4, 6.8, 0], 0.8, 0.8, { color: '#2a7a70', skin: 0 })), roll(F, [-3.4, 6.8, 0], [3.4, 6.8, 0], 0.9, 0.9, { color: '#2a7a70', skin: 0 }), roll(F, [6, 4.4, -1.4], [11 + mece(f), 17, -1.4], 0.5, 0.4, { color: PLATA, skin: 0, shine: 1 }), ball(F, [11 + mece(f), 17.4, -1.4], [0.9, 0.9, 0.9], { color: '#e8432f', skin: 0 })]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

export const ARREGLATODO = {
  k: 1, skin: '#a86a44', cheeks: 2.7,
  hair: { style: 'rodete', color: '#241410' }, brows: { color: '#1c100c', r: 1, y: 3.8 }, lashes: true, lips: '#c83a5a', nose: { r: 1.8 }, hat: { style: 'vincha', color: '#e8432f' }, body: { bust: 0.6, wide: 1.14 },
  top: { kind: 'remera', color: '#ffe08a', sleeve: 'corta', long: 6, trim: '#3a6ac0', cuff: '#e8a02a', paint: (x, y, z) => rgb((Math.abs(z) < 5 && y < 9) || y < 1 ? '#3a6ac0' : '#ffe08a') },
  bottom: { kind: 'largo', color: '#3a6ac0' }, shoes: { kind: 'zapato', color: '#c8702a', sole: '#4a2a14', accent: ORO },
};
const ASPIRADORISTA = {
  k: 1.03, skin: '#f4c8a0', cheeks: 2.5,
  hair: { style: 'corto', color: '#6a3a1e' }, brows: { color: '#4a2814', r: 1.3, y: 3.5 }, nose: { r: 2.2 }, hat: { style: 'vincha', color: '#5ac0e0' }, body: { wide: 1.14, belly: 0.4 },
  top: { kind: 'camisa', color: '#8ad0e8', sleeve: 'corta', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(Math.abs(z) < 5.4 && y < 8 ? '#fff6e4' : '#8ad0e8') },
  bottom: { kind: 'largo', color: '#5a6a8a' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: BLANCO },
};
const PARLANTERO = {
  k: 1.03, skin: '#7e4a2e', cheeks: 2.4,
  hair: { style: 'rulos', color: '#181010' }, brows: { color: '#181010', r: 1.3, y: 3.6 }, nose: { r: 2.1 }, body: { wide: 1.16 },
  top: { kind: 'remera', color: '#5ad07a', sleeve: 'corta', long: 7, trim: '#ffe08a', cuff: '#ffe08a', paint: (x, y) => rgb(mod(y + 60, 6) < 1.6 ? '#ffe08a' : '#5ad07a') },
  bottom: { kind: 'corto', color: '#a84ac0' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#e8432f', accent: '#e8432f' },
};
const NENA_ROBOT = {
  k: 0.86, skin: '#f8d0b0', cheeks: 3,
  hair: { style: 'colita', color: '#b8602a' }, brows: { color: '#8a4418', r: 0.9, y: 3.7 }, lashes: true, lips: '#e06a7a', nose: { r: 1.5 }, body: { wide: 1.1 },
  top: { kind: 'remera', color: '#c8a0f0', sleeve: 'larga', long: 5, trim: '#8a5ac8', cuff: PLATA },
  bottom: { kind: 'largo', color: '#8a9ab0' }, shoes: { kind: 'zapatilla', color: '#e8432f', sole: BLANCO, accent: BLANCO },
};
const NENE_LINTERNA = {
  k: 0.86, skin: '#c88a5a', cheeks: 3,
  hair: { style: 'corto', color: '#2a1810' }, brows: { color: '#2a1810', r: 1, y: 3.6 }, nose: { r: 1.5 }, hat: { style: 'gorra', color: '#ff8a3a' }, body: { wide: 1.12 },
  top: { kind: 'remera', color: '#ff8ab4', sleeve: 'corta', long: 5, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(y > 4.6 && y < 9 ? BLANCO : '#ff8ab4') },
  bottom: { kind: 'corto', color: '#4a5ab0' }, shoes: { kind: 'zapatilla', color: '#5ad07a', sole: BLANCO, accent: BLANCO },
};
const ABUELA_RADIO = {
  k: 0.97, skin: '#f0c4a0', cheeks: 3,
  hair: { style: 'rodete', color: '#e4e0ea' }, brows: { color: '#b4aebc', r: 1, y: 3.7 }, lashes: true, lips: '#d8506a', nose: { r: 2 }, body: { bust: 0.9, wide: 1.2, belly: 0.3 },
  top: { kind: 'saco', color: '#d85a8a', sleeve: 'larga', long: 7, trim: '#ffe0ea', cuff: '#ffe0ea', paint: (x, y, z) => rgb(mod(y + 60, 5) < 2 && mod(z + 60 + 2.5 * (Math.floor((y + 60) / 5) % 2), 5) < 2 ? '#ffe0ea' : '#d85a8a') },
  bottom: { kind: 'largo', color: '#6a4a7a' }, shoes: { kind: 'zapato', color: '#8a3a5a', sole: '#3a1828', accent: ORO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const SOLDATI = {
  arreglatodo: anda(ARREGLATODO, 17, [96, 108], 36, dos([12, 2, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => [...foco(S), ...destornillador(S, mece(f))]),
  aspiradorista: anda(ASPIRADORISTA, 15, [108, 106], 36, dos([12, 0, 8], [9, 0, -5], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => aspiradora(S, f)),
  parlantero: anda(PARLANTERO, 17, [96, 108], 36, dos([11, -3, 8], [10, -3, -7], { mouth: 'abierta', browUp: 0.7 }), (S, f) => parlante(S, f)),
  'nena-robot': anda(NENA_ROBOT, 18, [88, 100], 40, dos([9, -1, 8], [9, -1, -8], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => robot(S, f)),
  'nene-linterna': anda(NENE_LINTERNA, 19, [92, 92], 36, dos([11, 2, 8], [4, 0, -9], { mouth: 'abierta', browUp: 0.8 }), (S, f) => linterna(S, mece(f))),
  'abuela-radio': anda(ABUELA_RADIO, 15, [96, 104], 36, dos([10, 0, 9], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => radio(S, f)),
};
Object.values(SOLDATI).forEach(conParado);
