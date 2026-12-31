// La gente que sólo anda por Villa del Parque, el barrio de los bichos: la bichóloga de la lupa, el nene de la red, la nena
// vaquita, el señor abejorro, la de la hoja gigante y el abuelo del frasco de luciérnagas. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado, lunares } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, BLANCO] = ['#ecb83c', '#2f2a3a', '#ffffff'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El sombrero de explorar canteros. */
export function salacot(S) {
  const H = S.head;
  const corte = (y0, y1) => (x, y) => Math.min(y - y0, y1 - y);
  return [
    ball(H, [-0.8, 7, 0], [9.6, 9.4, 9.6], { color: '#f0dca8', skin: 0.4, cut: corte(6.4, 30) }), roll(H, [-0.8, 5.4, 0], [-0.8, 7.2, 0], 14, 14, { color: '#e4cc90', skin: 0.4, cut: corte(5.4, 7.2) }),
    roll(H, [-0.8, 7, 0], [-0.8, 9.4, 0], 10, 10, { color: '#8a5a2c', skin: 0.2, cut: corte(7, 9.4) }), ball(H, [-0.8, 16.6, 0], [1.8, 1.4, 1.8], { color: '#8a5a2c', skin: 0.1 }),
  ];
}
/** Una vaquita de San Antonio, de costado. */
const vaquita = (F, [x, y, z], s = 1) => [ball(F, [x, y, z], [3.2 * s, 2.5 * s, 2.8 * s], { color: '#e8382c', skin: 0.1, shine: 1 }), ball(F, [x + 2.8 * s, y - 0.3 * s, z], [1.6 * s, 1.5 * s, 1.6 * s], { color: NEGRO, skin: 0 }), ...[[-0.6, 1.6, 2], [0.9, 1.7, 1.6], [-0.6, 1.6, -2], [0.9, 1.7, -1.6]].map(([a, b, d]) => ball(F, [x + a * s, y + b * s, z + d * s], [0.8 * s, 0.7 * s, 0.8 * s], { color: NEGRO, skin: 0 }))];
/** La lupa: el vidrio se ve porque es celeste. */
export function lupa(S, arm = 0, sway = 0) {
  const F = enMano(S, arm, [0, 0, 0], { lean: 0.62 + 0.06 * sway });
  return [roll(F, [0, -4, 0], [0, 8, 0], 1.7, 1.5, { color: '#8a4a24', skin: 0.2, shine: 0.6 }), ball(F, [0, 16, 0], [7, 7, 1], { color: '#cfeefa', skin: 0, shine: 1 }), ...Array.from({ length: 22 }, (_, k) => ball(F, [7.6 * Math.cos((k * TAU) / 22), 16 + 7.6 * Math.sin((k * TAU) / 22), 0], [1.5, 1.5, 1.5], { color: ORO, g: 'aro' + S.k, k: 0.6, skin: 0, shine: 0.8 })), ball(F, [-2.6, 19, 1.1], [1.6, 1, 0.4], { color: BLANCO, skin: 0, shine: 1 })];
}
/** La red de cazar mariposas, con una que la sigue por las dudas. */
function red(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: -0.28 });
  const alas = 0.5 + 0.5 * Math.abs(sway);
  const M = enMano(S, 0, [16, 34 + 2 * sway, 0], {});
  return [
    roll(F, [0, -14, 0], [0, 30, 0], 1, 0.9, { color: '#b87a44', skin: 0.3 }), ...Array.from({ length: 20 }, (_, k) => ball(F, [8 * Math.cos((k * TAU) / 20), 38 + 8 * Math.sin((k * TAU) / 20), 0], [1.2, 1.2, 1.2], { color: '#e8432f', g: 'aro', k: 0.5, skin: 0 })),
    roll(F, [0, 38, 0], [-13, 33, 0], 7.4, 2.6, { color: (x, y, z) => rgb(mod(x + y, 3.4) < 0.8 || mod(x - y, 3.4) < 0.8 ? '#ffffff' : '#a8e0ec'), skin: 0.1 }),
    roll(M, [0, -2, 0], [0, 2, 0], 0.7, 0.7, { color: NEGRO, skin: 0 }), ...[1, -1].flatMap((s) => [ball(M, [s * 3 * alas, 1.4, 0], [3 * alas, 2.8, 0.7], { color: '#ff8a3a', skin: 0 }), ball(M, [s * 2.4 * alas, -1.8, 0], [2.2 * alas, 2, 0.7], { color: '#ffcf3a', skin: 0 })]),
  ];
}
/** Las antenas de vincha. */
const vincha = (S, color, punta, sway = 0) => [...[1, -1].flatMap((s) => [roll(S.head, [-1, 7, s * 4], [0.6 + sway, 18, s * 7], 0.7, 0.6, { color, skin: 0 }), ball(S.head, [0.8 + sway, 19.4, s * 7.4], [2.3, 2.3, 2.3], { color: punta, skin: 0, shine: 1 })])];
/** El caparazón de cartón pintado. */
const caparazon = (S) => { const C = joint(S.chest, [-6.4, -2, 0], { lean: 0.04 }); return [ball(C, [0, 0, 0], [7.6, 12.6, 11.6], { color: '#e8382c', skin: 0.2, shine: 0.8 }), ...[[-5.6, 6, 5], [-7, -1, 5.4], [-5, -8, 5], [-5.6, 6, -5], [-7, -1, -5.4], [-5, -8, -5], [-1.4, 4, 10.6], [-1.4, -5, 10.4], [-1.4, 4, -10.6], [-1.4, -5, -10.4]].map((p) => ball(C, p, [2.1, 2.1, 2.1], { color: NEGRO, skin: 0 }))]; };
/** Las alitas de alambre y tul. */
const alitas = (S, sway = 0) => { const C = joint(S.chest, [-7.6, 5, 0], { lean: 0.5 + 0.12 * sway }); return [1, -1].flatMap((s) => [ball(C, [-6, 7, s * 3], [5, 10, 1.4], { color: '#e4f4ff', skin: 0, shine: 1 }), ball(C, [-6, -2, s * 3], [5.4, 4.4, 1.3], { color: '#cfe8fa', skin: 0, shine: 1 })]); };
/** La hoja, sostenida con las dos manos sobre la cabeza, como hacen las hormigas. */
function hojota(S, sway = 0) {
  const F = joint(S.head, [0, 11, 0], { lean: 0.05 * sway });
  return [ball(F, [0, 0, 0], [22, 3, 9], { color: '#6fc04a', g: 'hoja', k: 1.4, skin: 0.3, shine: 0.5 }), ball(F, [-12, 0.4, 0], [13, 2.6, 6], { color: '#6fc04a', g: 'hoja', k: 1.4, skin: 0.3 }), roll(F, [-28, 0.6, 0], [21, 1.6, 0], 1, 0.7, { color: '#c8f09a', skin: 0 }), ...[-14, -5, 4, 12].flatMap((x) => [1, -1].map((s) => roll(F, [x, 1.4, 0], [x + 5, 1.6, s * 7.4], 0.6, 0.4, { color: '#c8f09a', skin: 0 }))), vaquita(F, [10, 4, 2], 1.1)].flat();
}
/** El frasco con las luciérnagas (después las suelta). */
function frasco(S, t = 0) {
  const F = enMano(S, 0, [1, 2, -6], {});
  const lata = (y0, y1, r, color) => roll(F, [0, y0, 0], [0, y1, 0], r, r, { color, skin: 0.1, shine: 1, cut: (x, y) => Math.min(y - y0, y1 - y) });
  return [lata(-6, 8, 6, '#d4f0ec'), lata(8, 10.6, 6.4, '#e8432f'), lata(-6.4, -4, 6.2, '#6fc04a'), ...[[4, 0, 4.4], [5, 4, -3.4], [1, 5, 6], [0.6, -0.6, -6], [5.8, 1.4, 0.6]].map(([x, y, z], i) => ball(F, [x, y + 0.8 * Math.sin((t + i / 5) * TAU), z], [1.5, 1.5, 1.5], { color: '#ffe14d', skin: 0, shine: 1 }))];
}
/** Un caracol que viaja en la gorra. */
const caracol = (S) => { const F = joint(S.head, [-2, 9, 0], {}); return [roll(F, [-6, 0, 0], [6, 0, 0], 1.8, 1.8, { color: '#f4d8a0', skin: 0.1 }), roll(F, [6, 0, 0], [8, 4, 0], 1.8, 1.6, { color: '#f4d8a0', skin: 0.1 }), ...[1, -1].map((s) => roll(F, [8, 5, s], [9, 8.4, s * 1.8], 0.5, 0.5, { color: '#f4d8a0', skin: 0 })), ball(F, [-1, 5, 0], [5, 5, 3.4], { color: '#ff8a3a', skin: 0.1, shine: 0.8 }), ...[1, -1].flatMap((s) => Array.from({ length: 12 }, (_, k) => ball(F, [-1 + (0.4 + k * 0.28) * Math.cos(k * 0.8), 5 + (0.4 + k * 0.28) * Math.sin(k * 0.8), s * 3.2], [0.6, 0.6, 0.6], { color: '#8a3a1a', skin: 0 })))]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La bichóloga: saluda a cada uno por su nombre científico. */
export const BICHOLOGA = {
  k: 1, skin: '#d89a6c', cheeks: 2.2,
  hair: { style: 'melena', color: '#8a3a1c' }, brows: { color: '#6a2a14', r: 0.9, y: 4 }, lashes: true, lips: '#d8504a', nose: { r: 1.7 }, body: { bust: 0.7, wide: 1.06 },
  top: { kind: 'camisa', color: '#c8b078', sleeve: 'larga', long: 7, trim: '#8a6a3a', cuff: '#8a6a3a' },
  bottom: { kind: 'largo', color: '#7a8a4a' }, shoes: { kind: 'zapato', color: '#7a4424', sole: '#3a1c10', accent: ORO },
};
const CAZAMARIPOSAS = {
  k: 0.86, skin: '#f0c098', cheeks: 2.6,
  hair: { style: 'corto', color: '#e0a83a' }, brows: { color: '#b8802a', r: 0.8, y: 4.4 }, nose: { r: 1.3 }, body: { wide: 1 },
  top: { kind: 'remera', color: '#4fb8c8', sleeve: 'corta', long: 5, trim: BLANCO, cuff: BLANCO },
  bottom: { kind: 'corto', color: '#c8743a' }, shoes: { kind: 'zapatilla', color: '#6fc04a', sole: BLANCO, accent: BLANCO },
};
const NENA_VAQUITA = {
  k: 0.84, skin: '#a86a44', cheeks: 2.4,
  hair: { style: 'corto', color: '#241614' }, brows: { color: '#241614', r: 0.8, y: 4 }, lashes: true, nose: { r: 1.3 }, body: { wide: 1 },
  top: { kind: 'vestido', color: '#e8382c', paint: lunares('#e8382c', '#2f2a3a', { r: 1.2, step: 5 }), sleevePaint: () => rgb('#2f2a3a'), sleeve: 'larga', long: 9, trim: NEGRO, cuff: NEGRO },
  bottom: { kind: 'calza', color: '#3a3448' }, shoes: { kind: 'zapatilla', color: '#e8382c', sole: BLANCO, accent: NEGRO },
};
const franjas = (x, y) => rgb(mod(y, 6.4) < 3.2 ? '#ffcf3a' : '#35303c');
const ABEJORRO = {
  k: 1.02, skin: '#e8b48c', cheeks: 2.4,
  hair: { style: 'corto', color: '#3a2a20' }, brows: { color: '#3a2a20', r: 1.3, y: 4 }, nose: { r: 2.4 }, body: { wide: 1.3 },
  top: { kind: 'remera', color: '#ffcf3a', paint: franjas, sleevePaint: () => rgb('#35303c'), sleeve: 'larga', long: 7, trim: '#35303c', cuff: '#35303c' },
  bottom: { kind: 'largo', color: '#35303c' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: NEGRO },
};
const HOJERA = {
  k: 0.98, skin: '#c07a4c', cheeks: 2,
  hair: { style: 'corto', color: '#5a1f1a' }, brows: { color: '#5a1f1a', r: 0.9, y: 4 }, lashes: true, lips: '#c83a4a', nose: { r: 1.7 }, body: { bust: 0.6, wide: 1.04 },
  top: { kind: 'camisa', color: '#a83a2c', sleeve: 'corta', long: 6, trim: '#ffd8a0', cuff: '#ffd8a0' },
  bottom: { kind: 'largo', color: '#4a2a2a' }, shoes: { kind: 'zapatilla', color: '#ff9a4a', sole: BLANCO, accent: BLANCO },
};
const LUCIERNAGUERO = {
  k: 1, skin: '#f0c8a8', cheeks: 2.6,
  hair: { style: 'corto', color: '#e8e4ec' }, brows: { color: '#d0ccd8', r: 1.4, y: 4 }, nose: { r: 2.4 }, body: { wide: 1.12 },
  top: { kind: 'campera', color: '#5a52a8', sleeve: 'larga', long: 6, trim: '#ffe14d', cuff: '#ffe14d' },
  bottom: { kind: 'largo', color: '#6a5a4a' }, shoes: { kind: 'zapato', color: '#4a3020', sole: '#1c100a', accent: ORO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const PARQUE = {
  bichologa: anda(BICHOLOGA, 18, [80, 104], 32, dos([13, -1, 8], [4, 2, -11], { mouth: 'sonrisa', browUp: 0.6 }, 0.04), (S, f) => [...salacot(S), ...lupa(S, 0, mece(f))]),
  cazamariposas: anda(CAZAMARIPOSAS, 20, [96, 122], 36, dos([9, 7, 8], [3, 3, -10], { mouth: 'sonrisa', browUp: 0.8 }, -0.06), (S, f) => red(S, mece(f))),
  'nena-vaquita': anda(NENA_VAQUITA, 18, [76, 100], 34, dos([7, 0, 11], [6, 2, -11], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => [...vincha(S, NEGRO, '#e8382c', mece(f)), ...caparazon(S)]),
  'senor-abejorro': anda(ABEJORRO, 16, [88, 112], 38, dos([6, 1, 12], [6, 1, -12], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => [...vincha(S, NEGRO, '#ffcf3a', mece(f)), ...alitas(S, mece(f))]),
  hojera: anda(HOJERA, 18, [96, 116], 46, dos([2, 25, 8], [2, 25, -8], { mouth: 'recta', browUp: 0.4 }), (S, f) => hojota(S, mece(f))),
  luciernaguero: anda(LUCIERNAGUERO, 15, [80, 104], 32, dos([11.4, 1, 6], [11.4, 1, -6], { mouth: 'sonrisa', browUp: 0.6 }, -0.08, [false, false]), (S, f) => [...caracol(S), ...frasco(S, f.t ?? 0)]),
};
Object.values(PARQUE).forEach(conParado);
