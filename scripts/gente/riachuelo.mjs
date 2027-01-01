// La gente que sólo anda por Villa Riachuelo, el barrio de las carreras: la de la pista de autitos, el banderillero, la
// automovilista, la de las cubiertas, el cronometrista y el nene del karting de cartón. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, BLANCO] = ['#ecb83c', '#2f2a3a', '#ffffff'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
const damero = (n) => (x, y, z) => rgb(mod(Math.floor((x + 60) / n) + Math.floor((y + 60) / n) + Math.floor((z + 60) / n), 2) ? NEGRO : BLANCO);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La gorra de la pista, con dos antiparras arriba de la visera. */
export const antiparras = (S) => { const H = S.head; return [1, -1].flatMap((d) => [ball(H, [9.6, 7.4, d * 4], [1.6, 3, 3.4], { color: '#8ae0ff', skin: 0, shine: 1 }), ball(H, [8.8, 7.4, d * 4], [1.8, 3.9, 4.3], { color: '#3a3a4a', skin: 0.1 })]).concat([ring(joint(H, [-0.6, 7.2, 0], {}), [0, 0, 0], [11.4, 11.8], 1, { color: '#3a3a4a', skin: 0.1 })]); };
/** El control de la pista: un gatillo con su cable. */
export const control = (S, sway = 0) => { const F = enMano(S, 0, [1, 0, 0], { lean: -0.1 + 0.08 * sway }); return [roll(F, [0, -5, 0], [0.6, 4, 0], 2.3, 2.9, { color: '#e8432f', skin: 0.1, shine: 0.7 }), ball(F, [2.8, 2.4, 0], [1.6, 2, 1.3], { color: '#ffcf3a', skin: 0, shine: 0.8 }), ball(F, [0.6, 6, 0], [3, 1.8, 2.8], { color: NEGRO, skin: 0.1 }), ...Array.from({ length: 5 }, (_, k) => roll(F, [-1.4 * Math.sin(k), -5 - k * 2.4, 0], [-1.4 * Math.sin(k + 1), -7.4 - k * 2.4, 0], 0.7, 0.7, { color: NEGRO, skin: 0 }))]; };
/** La bandera a cuadros, que flamea al paso. */
const bandera = (S, f = {}) => { const F = enMano(S, 0, [0, 0, 0], { lean: 0.35 + 0.1 * mece(f) }); const o = (k) => 1.1 * Math.sin((f.t ?? 0) * TAU + k * 1.1); return [roll(F, [0, -8, 0], [0, 27, 0], 0.9, 0.9, { color: '#c98d4e', skin: 0.2 }), ...Array.from({ length: 4 }, (_, i) => Array.from({ length: 3 }, (_, j) => block(F, [2.8 + i * 4.4, 15 + j * 4.4 + 0.5 * o(i), o(i)], [2.3, 2.3, 0.7], 0.3, { color: (i + j) % 2 ? NEGRO : BLANCO, skin: 0.1 }))).flat()]; };
/** El casco de carrera, abajo del brazo. */
const cascoEnMano = (S, sway = 0) => { const F = enMano(S, 0, [2, -2, 0], { lean: 0.06 * sway }); return [ball(F, [0, 0, 0], [7.2, 7, 6.8], { color: '#fff6ee', skin: 0.1, shine: 0.9 }), ball(F, [3, 0.8, 1.2], [5, 2.9, 6.4], { color: '#24304a', skin: 0, shine: 1 }), ball(F, [-0.4, 3, 0], [6.4, 4.9, 6.9], { color: '#e8432f', skin: 0.1, shine: 0.8 }), ball(F, [0.4, -5.6, 0], [6.2, 1.8, 6], { color: '#e8432f', skin: 0.1 })]; };
/** Una cubierta, que va rodando al lado. */
const cubierta = (S, f = {}) => { const F = enMano(S, 0, [3, -9, 1], {}); const g = -(f.t ?? 0) * TAU * 0.5; return [...Array.from({ length: 10 }, (_, k) => { const [a, b] = [g + k * 0.6283, g + (k + 1) * 0.6283]; return roll(F, [7 * Math.cos(a), 7 * Math.sin(a), 0], [7 * Math.cos(b), 7 * Math.sin(b), 0], 2.9, 2.9, { color: k % 5 ? '#3a3844' : '#55525f', skin: 0.2 }); }), ...Array.from({ length: 5 }, (_, k) => { const a = g + k * 1.2566; return roll(F, [0, 0, 0], [4.8 * Math.cos(a), 4.8 * Math.sin(a), 0], 0.9, 0.9, { color: '#c8d0dc', skin: 0, shine: 0.9 }); }), ball(F, [0, 0, 0.6], [1.8, 1.8, 1.6], { color: '#e8432f', skin: 0, shine: 0.8 })]; };
/** El cronómetro, más grande que la mano. */
const cronometro = (S, sway = 0) => { const F = enMano(S, 0, [3, 3, 0], { lean: 0.06 * sway, yaw: -0.5 }); const a = sway * 1.4 + 0.8; return [ball(F, [0, 0, 0], [6.2, 6.2, 2], { color: ORO, skin: 0, shine: 1 }), ball(F, [0, 0, 1.2], [5, 5, 1.6], { color: '#fffdf4', skin: 0 }), ...Array.from({ length: 8 }, (_, k) => ball(F, [3.9 * Math.cos(k * 0.785), 3.9 * Math.sin(k * 0.785), 2.4], [0.6, 0.6, 0.5], { color: NEGRO, skin: 0 })), roll(F, [0, 0, 3], [3.2 * Math.sin(a), 3.2 * Math.cos(a), 3], 0.6, 0.5, { color: '#e8432f', skin: 0 }), roll(F, [0, 6, 0], [0, 8.6, 0], 1.3, 1.6, { color: ORO, skin: 0, shine: 1 })]; };
/** El karting de cartón, colgado de los hombros. */
const karting = (S, sway = 0) => { const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [-3, -3.6 + 0.5 * sway, -7]) }, [0, 0, 0]); const C = '#e8432f'; return [block(F, [0, 0, 9], [13, 4, 1.4], 1, { color: C, skin: 0.5 }), block(F, [0, 0, -9], [13, 4, 1.4], 1, { color: C, skin: 0.5 }), block(F, [13, -0.4, 0], [1.6, 3.6, 9], 1, { color: C, skin: 0.5 }), block(F, [-13, 1, 0], [1.6, 5, 9], 1, { color: C, skin: 0.5 }), ball(F, [0.6, 0, 10.8], [3.6, 3.4, 0.7], { color: BLANCO, skin: 0.1 }), ...[-8.6, 9].flatMap((x) => [ball(F, [x, -4, 10.6], [3.8, 3.8, 1.5], { color: '#3a3844', skin: 0.2 }), ball(F, [x, -4, 11.8], [1.7, 1.7, 0.8], { color: '#ffcf3a', skin: 0 })]), ...[-5, 5].map((z) => ball(F, [15, 0, z], [1, 1.8, 1.8], { color: '#fff4a0', skin: 0, shine: 1 }))]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

export const AUTITERA = {
  k: 1, skin: '#c88a5a', cheeks: 2.8,
  hair: { style: 'colita', color: '#3a1f14' }, brows: { color: '#2a140c', r: 0.9, y: 3.8 }, lashes: true, lips: '#d8405a', nose: { r: 1.7 }, body: { bust: 0.5, wide: 1.1 },
  top: { kind: 'saco', color: '#2f9ae0', sleeve: 'larga', long: 6, trim: BLANCO, cuff: '#ffcf3a', paint: (x, y) => (y > 7 && y < 10.4 ? damero(1.7)(x, y, 0) : rgb('#2f9ae0')) },
  bottom: { kind: 'largo', color: '#2f3a6a' }, shoes: { kind: 'zapatilla', color: '#e8432f', sole: BLANCO, accent: ORO },
};
const BANDERILLERO = {
  k: 1.04, skin: '#f0bc94', cheeks: 2.4,
  hair: { style: 'corto', color: '#b8b4bc' }, brows: { color: '#8a8690', r: 1.4, y: 3.4 }, nose: { r: 2.4 }, hat: { style: 'gorra', color: '#ff8a1e' }, body: { wide: 1.2, belly: 0.6 },
  top: { kind: 'saco', color: '#ff8a1e', sleeve: 'larga', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y) => rgb(mod(y + 60, 7) < 1.8 ? '#fffbe0' : '#ff8a1e') },
  bottom: { kind: 'largo', color: '#4a4a5a' }, shoes: { kind: 'zapato', color: '#3a2a24', sole: '#1a1210', accent: ORO },
};
const AUTOMOVILISTA = {
  k: 1.02, skin: '#8e5636', cheeks: 2.6,
  hair: { style: 'rulos', color: '#1c1210' }, brows: { color: '#1c1210', r: 1, y: 3.8 }, lashes: true, lips: '#c83a5a', nose: { r: 1.9 }, body: { bust: 0.6, wide: 1.1 },
  top: { kind: 'saco', color: '#4f6af0', sleeve: 'larga', long: 5, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => rgb(Math.abs(z) < 1.5 ? '#ffcf3a' : '#4f6af0') },
  bottom: { kind: 'largo', color: '#4f6af0' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: NEGRO },
};
const GOMERA = {
  k: 1, skin: '#f4c8a0', cheeks: 2.8,
  hair: { style: 'rodete', color: '#c8502a' }, brows: { color: '#a83a1a', r: 1, y: 3.7 }, lashes: true, lips: '#d8405a', nose: { r: 1.9 }, hat: { style: 'vincha', color: '#ffcf3a' }, body: { bust: 0.8, wide: 1.2 },
  top: { kind: 'remera', color: '#6ac08a', sleeve: 'corta', long: 6, trim: '#2f7a4a', cuff: '#2f7a4a', paint: (x, y, z) => rgb(Math.abs(z) < 3.4 && y < 8 ? '#3a5a8a' : '#6ac08a') },
  bottom: { kind: 'largo', color: '#3a5a8a' }, shoes: { kind: 'zapato', color: '#5a3a2a', sole: '#2a1a14', accent: ORO },
};
const CRONOMETRISTA = {
  k: 1.04, skin: '#e0a878', cheeks: 2.4,
  hair: { style: 'pelado', color: '#4a3a34' }, brows: { color: '#4a3a34', r: 1.5, y: 3.4 }, nose: { r: 2.4 }, hat: { style: 'boina', color: '#a83a5a' }, body: { wide: 1.14 },
  top: { kind: 'camisa', color: '#fff4e0', sleeve: 'corta', long: 6, trim: '#a83a5a', cuff: '#a83a5a', paint: (x, y, z) => rgb(mod(z + 60, 5) < 1 ? '#e08aa0' : '#fff4e0') },
  bottom: { kind: 'largo', color: '#6a5a4a' }, shoes: { kind: 'zapato', color: '#a83a5a', sole: '#3a1420', accent: BLANCO },
};
const NENE_KART = {
  k: 0.86, skin: '#f8d0b0', cheeks: 3,
  hair: { style: 'corto', color: '#e0a83a' }, brows: { color: '#b87a2a', r: 0.9, y: 3.6 }, nose: { r: 1.5 }, body: { wide: 1.12 },
  top: { kind: 'remera', color: '#ffcf3a', sleeve: 'corta', long: 5, trim: '#3a7ac0', cuff: '#3a7ac0' },
  bottom: { kind: 'corto', color: '#3a7ac0' }, shoes: { kind: 'zapatilla', color: '#5ab84a', sole: BLANCO, accent: BLANCO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const RIACHUELO = {
  autitera: anda(AUTITERA, 17, [92, 104], 36, dos([12, 3, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => [...antiparras(S), ...control(S, mece(f))]),
  banderillero: anda(BANDERILLERO, 15, [108, 112], 38, dos([13, 2, 8], [4, 0, -11], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => bandera(S, f)),
  automovilista: anda(AUTOMOVILISTA, 17, [92, 106], 36, dos([10, 2, 10], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => cascoEnMano(S, mece(f))),
  gomera: anda(GOMERA, 15, [96, 106], 36, dos([10, -1, 10], [5, 0, -10], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => cubierta(S, f)),
  cronometrista: anda(CRONOMETRISTA, 16, [96, 106], 36, dos([12, 3, 9], [4, 0, -11], { mouth: 'abierta', browUp: 0.7 }), (S, f) => cronometro(S, mece(f))),
  'nene-kart': anda(NENE_KART, 19, [92, 92], 40, dos([8, -2, 7], [8, -2, -7], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => karting(S, mece(f))),
};
Object.values(RIACHUELO).forEach(conParado);
