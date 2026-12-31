// La gente que sólo anda por Villa General Mitre, el barrio espacial: la astronauta, el marciano de la maceta, la astrónoma,
// el nene robot, la señora del sombrero de Saturno y el que instala antenas. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, PLATA] = ['#ecb83c', '#2f2a3a', '#c4d0de'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El casco (abierto adelante, que si no se empaña) y la mochila de aire. */
export function escafandra(S) {
  const [H, C] = [S.head, S.chest];
  return [
    ball(H, [-0.6, 1.4, 0], [12.4, 12.6, 12.4], { color: '#ffffff', skin: 0.2, shine: 0.5, cut: (x, y, z) => Math.max(2.4 - x, (Math.hypot((y - 0.4) / 8.4, z / 9.4) - 1) * 8.4) }), ...[1, -1].flatMap((s) => [ball(H, [0, 1, s * 12], [3, 3.6, 1.8], { color: '#ff7a3a', skin: 0.1 })]), roll(H, [0, 2, 12.4], [0, 13, 12.8], 0.5, 0.5, { color: PLATA, skin: 0 }), ball(H, [0, 14, 12.8], [1.4, 1.4, 1.4], { color: '#e8432f', skin: 0, shine: 1 }),
    roll(C, [-8.4, -5, 0], [-8.4, 7, 0], 4.6, 4.6, { color: PLATA, g: 'mochila', k: 0.6, skin: 0.2, shine: 0.6 }), ...[1, -1].map((s) => roll(C, [-10, -4, s * 3.8], [-10, 6, s * 3.8], 2.6, 2.6, { color: '#ff7a3a', skin: 0.2, shine: 0.5 })), ball(C, [7.4, 1, 2.6], [1, 1.2, 1.2], { color: '#e8432f', skin: 0, shine: 1 }), ball(C, [7.6, 1, -0.6], [1, 1.2, 1.2], { color: '#4fae6a', skin: 0, shine: 1 }),
  ];
}
/** La bandera de la plaza, por si hay que plantarla. */
function bandera(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.1, yaw: 0.4 });
  return [roll(F, [0, -8, 0], [0, 26, 0], 0.7, 0.7, { color: '#e8dcc0', skin: 0 }), ball(F, [0, 26.6, 0], [1.3, 1.3, 1.3], { color: ORO, skin: 0, shine: 1 }), ...[0, 1, 2, 3].map((k) => roll(F, [0.6, 14 + k * 3, 0], [12.4, 14.4 + k * 3 + 0.8 * sway, 1.4 * sway], 1.7, 1.7, { color: k % 2 ? '#ffcf3a' : '#e8567a', g: 'tela' + k, k: 0.4, skin: 0.1 }))];
}
/** Las antenitas, y el ojo de la frente. */
function antenitas(S, sway = 0) {
  const H = S.head;
  return [...[1, -1].flatMap((s) => { const P = [-1 + sway * 0.8, 17, s * 6.4]; return [roll(H, [0, 8, s * 3], P, 0.9, 0.8, { color: '#5aae44', skin: 0.1 }), ball(H, P, [2.4, 2.4, 2.4], { color: '#ff5aa8', skin: 0, shine: 1 })]; }), ball(H, [8, 6.6, 0], [2, 2.6, 2.6], { color: '#ffffff', skin: 0, shine: 0.6 }), ball(H, [9.6, 6.6, 0], [0.8, 1.4, 1.3], { color: NEGRO, skin: 0, shine: 0.6 })];
}
/** Una maceta con una margarita: allá no hay. */
function maceta(F) {
  return [roll(F, [0, -3, 0], [0, 3, 0], 3, 4.6, { color: '#d8703a', skin: 0.4, cut: (x, y) => Math.min(y + 4.6, 3.4 - y) }), roll(F, [0, 2.6, 0], [0, 3.4, 0], 5.4, 5.4, { color: '#e8844a', skin: 0.3, cut: (x, y) => Math.min(y - 1.4, 4.2 - y) }), roll(F, [0, 3, 0], [0, 3.6, 0], 4.4, 4.4, { color: '#5a3a20', skin: 0.8, cut: (x, y) => Math.min(y - 2, 4.8 - y) }), roll(F, [0, 4, 0], [0.6, 12, 0], 0.7, 0.7, { color: '#4fae44', skin: 0.1 }), ball(F, [2.4, 7, 1], [2.2, 0.8, 1.4], { color: '#6ac84e', skin: 0.2 }), ...Array.from({ length: 7 }, (_, k) => ball(F, [1.4, 14 + 3.4 * Math.sin((k * TAU) / 7), 3.4 * Math.cos((k * TAU) / 7)], [1, 1.9, 1.9], { color: '#ffffff', skin: 0 })), ball(F, [2, 14, 0], [1.6, 2, 2], { color: '#ffcf3a', skin: 0.2 })];
}
/** El telescopio al hombro. */
function telescopio(S, sway = 0) {
  const F = enMano(S, 0, [0, 1, 0], { lean: 0.95 + 0.03 * sway, yaw: 0.12 });
  return [roll(F, [0, -8, 0], [0, 6, 0], 2, 2.4, { color: '#3f62b0', skin: 0.1, shine: 0.7 }), roll(F, [0, 6, 0], [0, 20, 0], 3, 3.4, { color: '#5a86d8', skin: 0.1, shine: 0.7 }), ...[[-8, 2.4], [6, 3.4], [20, 4]].map(([y, r]) => ring(joint(F, [0, y, 0], {}), [0, 0, 0], [r, r], 0.9, { color: ORO, skin: 0, shine: 0.9 })), ball(F, [0, 20.6, 0], [3.2, 0.9, 3.2], { color: '#c8f0ff', skin: 0, shine: 1 })];
}
/** El disfraz: dos tachos, una antena y mucha cinta. */
function lata(S, sway = 0) {
  const [H, C] = [S.head, S.chest];
  return [
    roll(H, [-0.6, -4, 0], [-0.6, 6, 0], 11, 11, { color: (x, y) => rgb(Math.abs(y - 7) < 0.7 || Math.abs(y + 6) < 0.7 ? '#8a94a8' : PLATA), g: 'lata', k: 0.1, skin: 0.2, shine: 0.6, cut: (x, y, z) => Math.min(10.6 - y, y + 8.4, Math.max(3 - x, -5 - y, y - 5.6, Math.abs(z) - 8)) }),
    roll(H, [-0.6, 10, 0], [-0.6 + sway, 19, 0], 0.7, 0.7, { color: '#8a94a8', skin: 0 }), ball(H, [-0.6 + sway, 20, 0], [2.2, 2.2, 2.2], { color: '#e8432f', skin: 0, shine: 1 }), ...[1, -1].map((s) => ball(H, [-0.6, 1, s * 11.4], [2.8, 2.8, 1.6], { color: '#ffcf3a', skin: 0.1, shine: 0.6 })),
    roll(C, [0, -8, 0], [0, 6, 0], 9.6, 9.2, { color: '#b4c0d0', g: 'tacho', k: 0.4, cut: (x, y) => Math.min(y + 9.6, 9 - y), skin: 0.2, shine: 0.6 }), ball(C, [9, 1.6, 2.6], [1, 1.7, 1.7], { color: '#e8432f', skin: 0, shine: 1 }), ball(C, [9.2, 1.6, -1.6], [1, 1.7, 1.7], { color: '#ffcf3a', skin: 0, shine: 1 }), roll(C, [9, -4, -3], [9, -4, 3], 1, 1, { color: '#3f7fd0', skin: 0 }),
  ];
}
/** La llave del disfraz, en la espalda: hay que darle cuerda. */
function cuerda(S, t = 0) {
  const F = joint(S.chest, [-10, 0, 0], {});
  const P = (r, a) => [-5, r * Math.cos(a), r * Math.sin(a)];
  const a = t * TAU;
  return [roll(F, [0, 0, 0], [-5, 0, 0], 0.9, 0.9, { color: ORO, skin: 0, shine: 0.8 }), ...[0, Math.PI].map((d) => ball(F, P(3.4, a + d), [1, 2.6, 2.6], { color: ORO, skin: 0, shine: 0.8 }))];
}
/** El sombrero de Saturno, con anillo y todo. */
function saturnito(S) {
  const H = S.head;
  const F = joint(H, [-0.6, 14, 0], { lean: 0.22 });
  return [ball(F, [0, 0, 0], [8, 7.4, 8], { color: (x, y) => rgb(mod(y + 20, 5) < 1.9 ? '#f0a050' : '#ffd07a'), skin: 0.3, shine: 0.4 }), ring(F, [0, 0, 0], [13, 13], 1.2, { color: '#d870c8', skin: 0.1, shine: 0.7 }), ring(F, [0, 0, 0], [10.8, 10.8], 1, { color: '#ff9ad8', skin: 0.1, shine: 0.7 })];
}
/** El bolso con estrellas. */
function bolso(S, sway = 0) {
  const F = enMano(S, 0, [0, -7, 0], { lean: 0.1 * sway, yaw: 0.4 });
  return [ball(F, [0, -1, 0], [5.6, 5, 3.4], { color: '#4a4ab0', g: 'b', k: 0.8, skin: 0.4 }), ...[[-2, 1], [2, -2], [2.6, 1.8]].map(([x, y]) => ball(F, [x, y - 1, 3.2], [0.9, 0.9, 0.5], { color: '#ffe14d', skin: 0, shine: 0.7 })), ...[1, -1].map((s) => roll(F, [s * 3.4, 3, 0], [s * 0.6, 7, 0], 0.6, 0.6, { color: ORO, skin: 0 }))];
}
/** La antena de plato y el rollo de cable. */
function plato(S, sway = 0) {
  const F = enMano(S, 0, [2, 2, -4], { lean: -0.3 + 0.04 * sway, yaw: 0.5 });
  return [ball(F, [0, 4, 0], [3.4, 9.6, 9.6], { color: '#eef4fc', skin: 0.1, shine: 0.6, cut: (x) => 0.6 - x }), ring(joint(F, [0.4, 4, 0], { lean: Math.PI / 2 }), [0, 0, 0], [9.4, 9.4], 0.8, { color: '#8a9cb8', skin: 0, shine: 0.6 }), roll(F, [-1, 4, 0], [8, 4, 0], 0.6, 0.6, { color: '#5a6478', skin: 0 }), ball(F, [8.6, 4, 0], [1.6, 1.6, 1.6], { color: '#e8432f', skin: 0, shine: 1 })];
}
function gorra(S, color = '#3f7fd0') {
  const H = S.head;
  return [ball(H, [-0.6, 4.6, 0], [9.8, 6.6, 9.6], { color, skin: 0.3, g: 'g', k: 0.5, cut: (x, y) => y + 1 }), ball(H, [8, 4.6, 0], [6, 1.1, 6.4], { color, skin: 0.2, g: 'g', k: 0.5 }), ball(H, [-0.6, 11.2, 0], [1.3, 0.9, 1.3], { color: '#ffcf3a', skin: 0 })];
}
const cable = (S) => [0, 1, 2].map((k) => ring(joint(S.chest, [0, 1 - k * 0.4, 0.4], { roll: 0.7 }), [0, 0, 0], [9.6 + k * 0.7, 9.6 + k * 0.7], 0.8, { color: k % 2 ? '#4a4a5c' : '#2f2f3c', skin: 0 }));

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La astronauta: entrena en la calesita. */
export const ASTRONAUTA = {
  k: 1, skin: '#d89a70', cheeks: 2,
  hair: { style: 'corto', color: '#4a2a1a' }, brows: { color: '#4a2a1a', r: 0.9, y: 4 }, lashes: true, nose: { r: 1.6 }, body: { bust: 0.4, wide: 1.1 },
  top: { kind: 'campera', color: '#f8faff', sleeve: 'larga', long: 5, trim: '#ff7a3a', cuff: '#ff7a3a' },
  bottom: { kind: 'largo', color: '#eef2fa' }, shoes: { kind: 'zapatilla', color: '#ff7a3a', sole: '#8a94a8', accent: '#ffffff' },
};
const MARCIANO = {
  k: 0.94, skin: '#86d466', cheeks: 1.8,
  hair: { style: 'corto', color: '#6abf4c' }, brows: { color: '#3f8a2c', r: 0.7, y: 3.4 }, nose: { r: 1.2 }, body: { wide: 0.96 },
  top: { kind: 'camisa', color: '#a05ae0', sleeve: 'corta', long: 5, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'corto', color: '#3f4a9a' }, shoes: { kind: 'zapatilla', color: '#ff5aa8', sole: '#ffffff', accent: '#ffffff' },
};
const ASTRONOMA = {
  k: 1, skin: '#f4c8a4', cheeks: 2,
  hair: { style: 'melena', color: '#c8c4d0' }, brows: { color: '#8a8494', r: 0.9, y: 4 }, lashes: true, lips: '#d8506a', nose: { r: 1.8 }, body: { bust: 0.7, wide: 1.02 },
  top: { kind: 'vestido', color: '#2f3a80', sleeve: 'larga', long: 11, trim: '#ffe08a', cuff: '#ffe08a' },
  bottom: { kind: 'calza', color: '#6a5ab0' }, shoes: { kind: 'zapato', color: '#8a3f5a', sole: '#3a1a28', accent: ORO },
};
const ROBOTITO = {
  k: 0.82, skin: '#f0b890', cheeks: 2.2,
  hair: { style: 'corto', color: '#3a2418' }, brows: { color: '#3a2418', r: 0.8, y: 3.4 }, nose: { r: 1.2 }, body: { wide: 0.94 },
  top: { kind: 'remera', color: '#e8603a', sleeve: 'larga', long: 5, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'largo', color: '#5a6a8a' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: '#ffffff', accent: '#e8432f' },
};
const SATURNINA = {
  k: 1, skin: '#e8b08a', cheeks: 2.4,
  hair: { style: 'melena', color: '#a0482a' }, brows: { color: '#7a3018', r: 1, y: 4 }, lashes: true, lips: '#e0406a', nose: { r: 2 }, body: { bust: 1, wide: 1.14 },
  top: { kind: 'vestido', color: '#e8688a', sleeve: 'corta', long: 11, trim: '#ffd07a', cuff: '#ffd07a' },
  bottom: { kind: 'calza', color: '#8a5ac0' }, shoes: { kind: 'zapato', color: '#4a4ab0', sole: '#22224a', accent: ORO },
};
const ANTENISTA = {
  k: 1.04, skin: '#c88a60', cheeks: 1.6,
  hair: { style: 'corto', color: '#2a1c18' }, brows: { color: '#2a1c18', r: 1.2, y: 4 }, nose: { r: 2 }, body: { wide: 1.06 },
  top: { kind: 'remera', color: '#4fae8a', sleeve: 'corta', long: 5, trim: '#ffffff', cuff: '#ffffff' },
  bottom: { kind: 'largo', color: '#3a4a78' }, shoes: { kind: 'zapato', color: '#a8602a', sole: '#4a2810', accent: '#ffcf3a' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const MITRE = {
  astronauta: anda(ASTRONAUTA, 17, [90, 100], 38, dos([10, 6, 9], [2, 4, -10], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => [...escafandra(S), ...bandera(S, mece(f))]),
  marciano: anda(MARCIANO, 17, [70, 94], 30, dos([10.4, 5, 4.4], [10.4, 5, -4.4], { mouth: 'sonrisa', browUp: 0.6 }, 0, [false, false]), (S, f) => [...antenitas(S, mece(f)), ...maceta(enMano(S, 0, [0.6, 2, -4.4], { yaw: 0.45 }))]),
  astronoma: anda(ASTRONOMA, 17, [84, 96], 38, dos([6, 9, 8], [2, 4, -10], { mouth: 'sonrisa', browUp: 0.5 }, -0.06), (S, f) => telescopio(S, mece(f))),
  robotito: anda(ROBOTITO, 18, [76, 88], 36, dos([9, 5, 11], [9, 8, -11], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => [...lata(S, mece(f)), ...cuerda(S, f.t ?? 0)]),
  saturnina: anda(SATURNINA, 17, [76, 98], 34, dos([4, 1, 10], [8, 10, -9], { mouth: 'sonrisa', browUp: 0.6 }, 0, [true, false]), (S, f) => [...saturnito(S), ...bolso(S, mece(f))]),
  antenista: anda(ANTENISTA, 18, [86, 92], 34, dos([10, 5, 8], [9, 5, -6], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => [...gorra(S), ...cable(S), ...plato(S, mece(f))]),
};
Object.values(MITRE).forEach(conParado);
