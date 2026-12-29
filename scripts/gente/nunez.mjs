// La gente que sólo anda por Núñez: la del imán, el de la tabla, la guitarrista, la nadadora, el maratonista y la
// baterista. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, drum, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO, NEGRO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El imán colorado, con las puntas plateadas, y la soga enrollada. */
export function imanYSoga(S, sway = 0) {
  const F = enMano(S, 0, [1, -1, 0], { lean: 0.1 * sway });
  const G = enMano(S, 1, [0.6, -4, 0], { lean: 0.08 * sway });
  const arco = Array.from({ length: 9 }, (_, k) => (k / 8) * Math.PI).map((a) => [5 * Math.cos(a), -4 + 5 * Math.sin(a), 0]);
  const vuelta = Array.from({ length: 13 }, (_, k) => (k / 12) * TAU).map((a) => [3.6 * Math.cos(a), 4.4 * Math.sin(a), 0]);
  return [
    ...arco.slice(1).map((p, k) => roll(F, arco[k], p, 2, 2, { color: '#e8322f', skin: 0.1, shine: 0.7 })), ...[-1, 1].flatMap((d) => [roll(F, [d * 5, -4, 0], [d * 5, -8, 0], 2, 2, { color: '#e8322f', skin: 0.1, shine: 0.7 }), roll(F, [d * 5, -8, 0], [d * 5, -11, 0], 2.1, 2.1, { color: PLATA, skin: 0, shine: 0.9 })]),
    ...[-0.9, 0, 0.9].flatMap((z) => vuelta.slice(1).map((p, k) => roll(G, add(vuelta[k], [0, 0, z]), add(p, [0, 0, z]), 0.8, 0.8, { color: z ? '#d8a860' : '#e8bc78', skin: 0.2 }))),
  ];
}
/** La tabla, abajo del brazo. */
function tabla(S, sway = 0) {
  const F = enMano(S, 0, [1, 2, 2], { lean: 1.45 + 0.03 * sway });
  return [ball(F, [0, 0, 0], [4.6, 17, 1.2], { color: '#3fb0c8', skin: 0.1, shine: 0.8 }), ball(F, [0, 0, 0.7], [1.1, 14.6, 0.9], { color: BLANCO, skin: 0 }), ball(F, [0, 9, 0.6], [2.6, 2.6, 1], { color: '#ffcf3a', skin: 0 }), ball(F, [0, -9, 0.6], [2.6, 2.6, 1], { color: '#ff7a3a', skin: 0 })];
}
/** La guitarra eléctrica, colgada. */
function guitarra(S, sway = 0) {
  const F = enMano(S, 0, [0, -1, 1], { lean: 1.05 + 0.05 * sway });
  const cuerpo = { color: '#e8322f', skin: 0.1, shine: 0.8 };
  return [
    ball(F, [0, -3, 0], [5, 4.4, 1.5], cuerpo), ball(F, [0, 1.6, 0], [3.9, 3.4, 1.5], cuerpo), ...[-1, 1].map((d) => roll(F, [d * 2.4, 2, 0], [d * 3.8, 5.6, 0], 1.5, 0.8, cuerpo)), ball(F, [0, -1.6, 1.1], [2.6, 3.4, 0.7], { color: BLANCO, skin: 0 }), roll(F, [0, 2, 0.8], [0, 17, 0.8], 1.05, 0.95, { color: '#8a4b26', skin: 0.1 }), block(F, [0, 19, 0.8], [1.8, 2.4, 0.7], 0.4, { color: NEGRO, skin: 0 }),
    ...[-0.4, 0.4].map((x) => roll(F, [x, -4, 1.9], [x, 18, 1.9], 0.16, 0.16, { color: PLATA, skin: 0 })), ...[-3.4, -0.4].map((y) => block(F, [0, y, 1.8], [1.8, 0.5, 0.4], 0.2, { color: NEGRO, skin: 0 })), ...[-1, 1].flatMap((d) => [17.8, 19.8].map((y) => ball(F, [d * 2.3, y, 0.8], 0.6, { color: PLATA, skin: 0, shine: 0.9 }))),
  ];
}
/** Una toalla y un patito inflable. */
function toallaYAro(S, sway = 0) {
  const F = enMano(S, 0, [1, -5, 0], { lean: 0.1 * sway });
  const aro = Array.from({ length: 17 }, (_, k) => (k / 16) * TAU).map((a) => [6 * Math.cos(a), 6 * Math.sin(a), 0]);
  const G = enMano(S, 1, [0, 0, 0], { lean: 0.08 * sway });
  return [...aro.slice(1).map((p, k) => roll(F, aro[k], p, 2.3, 2.3, { color: k % 4 < 2 ? '#e8432f' : BLANCO, skin: 0.1, shine: 0.7 })), ...[0, 1, 2, 3].map((k) => block(G, [0, -1.4 - k * 2, 0], [2.2, 1.1, 3], 0.4, { color: k % 2 ? '#ffe14d' : '#ff8a3a', skin: 0.4 }))];
}
/** La botellita de agua y la medalla que ganó llegando último. */
function botella(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 1, 0], { lean: -0.2 + 0.1 * sway });
  return [roll(F, [0, -4, 0], [0, 4, 0], 2, 2, { color: '#6ac8f0', skin: 0, shine: 0.9 }), drum(F, [0, 0, 0], [2.3, 2.3], 1.2, 0.3, { color: BLANCO, skin: 0 }), roll(F, [0, 5.4, 0], [0, 7.4, 0], 1, 0.9, { color: '#e8432f', skin: 0 })];
}
/** Dos palillos y el redoblante. */
function redoblante(S, sway = 0) {
  const G = enMano(S, 1, [2, -4, 0], { lean: 0.05 * sway });
  const palo = (F) => [roll(F, [0, -3, 0], [0, 10, 0], 0.7, 0.55, { color: '#d8a05a', skin: 0.1 }), ball(F, [0, 10.4, 0], 1, { color: '#d8a05a', skin: 0 })];
  const F = enMano(S, 0, [0.4, 0, 0], { lean: -0.7 + 0.3 * sway });
  const E = enMano(S, 0, [0.4, 0, -1.4], { lean: -0.2 + 0.3 * sway });
  return [...palo(F), ...palo(E), drum(G, [0, 0, 0], [6.4, 6.4], 3, 0.6, { color: '#3f6ac0', skin: 0.1, shine: 0.6 }), drum(G, [0, 3.1, 0], [6, 6], 0.5, 0.3, { color: '#fff8e8', skin: 0 }), ...[-3, 3].map((y) => drum(G, [0, y, 0], [6.8, 6.8], 0.6, 0.4, { color: ORO, skin: 0, shine: 0.8 }))];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La del imán: piloto amarillo, botas y gorro de lana. */
export const IMANERA = {
  k: 1.01, skin: '#c98a60', cheeks: 1.7,
  hair: { style: 'melena', color: '#3a2420' }, brows: { color: '#3a2420', r: 0.7, y: 3.9 }, lashes: true, lips: '#d8425a', nose: { r: 1.6 }, hat: { style: 'gorra', color: '#e8432f' }, body: { bust: 0.7, wide: 1.1 },
  top: { kind: 'camisa', color: '#ffcf2a', sleeve: 'larga', long: 7, trim: '#d89a1a', cuff: '#d89a1a', paint: (x, y, z) => (x > 0 && Math.abs(z) < 0.9 ? rgb('#d89a1a') : x > 0 && Math.abs(z) > 3 && Math.abs(z) < 6 && y > -1 && y < 2.4 ? rgb('#e8b01f') : rgb('#ffcf2a')), sleevePaint: () => rgb('#ffcf2a') },
  bottom: { kind: 'largo', color: '#3f5a8a' }, shoes: { kind: 'zapato', color: '#e8432f', sole: '#8a1f1a' },
};
/** El de la tabla, que siempre dice que mañana hay olas. */
const TABLISTA = {
  k: 1.04, skin: '#d89a6a', cheeks: 1.4,
  hair: { style: 'melena', color: '#f0c050' }, brows: { color: '#c8942a', r: 0.75, y: 4 }, nose: { r: 1.6 }, body: { wide: 1.04 },
  top: { kind: 'remera', color: '#ff7a5a', sleeve: 'corta', long: 2, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => { const a = Math.hypot(((y + 21) % 7) - 3.5, ((z + 35) % 7) - 3.5); return a < 1 ? rgb('#ffe14d') : a < 2.3 ? rgb('#ffffff') : rgb('#ff6a4a'); }, sleevePaint: () => rgb('#ff6a4a') },
  bottom: { kind: 'corto', color: '#2fa0b8' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: '#e8703a' },
};
/** La guitarrista: remera con un rayo y pelo violeta. */
const GUITARRISTA = {
  k: 1.02, skin: '#f4c8a8', cheeks: 1.6,
  hair: { style: 'melena', color: '#7a4ac0' }, brows: { color: '#4a2a80', r: 0.75, y: 3.9 }, lashes: true, lips: '#8a2a5a', nose: { r: 1.5 }, hat: { style: 'vincha', color: '#24202c' }, body: { bust: 0.7, wide: 1 },
  top: { kind: 'remera', color: '#24202c', sleeve: 'corta', long: 1.6, trim: '#5a5468', cuff: '#5a5468', paint: (x, y, z) => (x > 0 && Math.abs(z - (y > 5 ? (y - 5) * 0.6 : (y - 5) * 0.6 + 1.6)) < 1.2 && y > 0 && y < 10 ? rgb('#ffe14d') : rgb('#2f2a3a')), sleevePaint: () => rgb('#2f2a3a') },
  bottom: { kind: 'largo', color: '#4a5a8a' }, shoes: { kind: 'zapatilla', color: '#e8322f', sole: BLANCO, accent: BLANCO },
};
/** La nadadora: gorra de goma, antiparras y bata a rayas. */
const NADADORA = {
  k: 0.99, skin: '#a86a46', cheeks: 1.5,
  hair: { style: 'rodete', color: '#2a1a1a' }, brows: { color: '#2a1a1a', r: 0.65, y: 3.8 }, lashes: true, lips: '#c8425a', glasses: { color: '#3fa8e0' }, nose: { r: 1.5 }, hat: { style: 'vincha', color: '#ffcf3a' }, body: { bust: 0.8, wide: 1.06 },
  top: { kind: 'vestido', color: '#3f8fd0', sleeve: 'corta', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y) => rgb(((Math.floor(y / 2.6) % 2) + 2) % 2 ? '#3f8fd0' : '#f4fbff'), sleevePaint: () => rgb('#3f8fd0') },
  bottom: { kind: 'nada' }, shoes: { kind: 'zapato', color: '#ff8a3a', sole: '#c8602a' },
};
/** El maratonista, con su número y la vincha transpirada. */
const MARATONISTA = {
  k: 1.03, skin: '#8a5636', cheeks: 1.3,
  hair: { style: 'corto', color: '#1f1618' }, brows: { color: '#1f1618', r: 0.8, y: 4 }, nose: { r: 1.6 }, hat: { style: 'vincha', color: BLANCO }, body: { wide: 0.98 },
  top: { kind: 'remera', color: '#5ac04a', sleeve: 'corta', long: 1.4, trim: '#ffe14d', cuff: '#ffe14d', paint: (x, y, z) => (x > 0 && Math.abs(z) < 4 && y > 1.6 && y < 7.6 ? (Math.abs(z + 1.6) < 0.5 && y > 2.8 && y < 6.6 ? rgb('#24202c') : Math.abs(Math.hypot((y - 4.7) * 0.8, z - 1.6) - 1.4) < 0.45 ? rgb('#24202c') : rgb('#ffffff')) : rgb('#5ac04a')), sleevePaint: () => rgb('#5ac04a') },
  bottom: { kind: 'corto', color: '#24202c' }, shoes: { kind: 'zapatilla', color: '#ff5a8a', sole: BLANCO, accent: '#ffe14d' },
};
/** La baterista: camisa a cuadros y palillos hasta en el pelo. */
const BATERISTA = {
  k: 1, skin: '#f0b890', cheeks: 1.8,
  hair: { style: 'rodete', color: '#e8563a' }, brows: { color: '#b83a22', r: 0.7, y: 3.9 }, lashes: true, lips: '#d8324a', nose: { r: 1.6 }, body: { bust: 0.8, wide: 1.06 },
  top: { kind: 'camisa', color: '#e8703a', sleeve: 'corta', long: 4, trim: '#8a2f2a', cuff: '#8a2f2a', paint: (x, y, z) => { const [a, b] = [(((Math.floor(y / 2.4) % 2) + 2) % 2), (((Math.floor((z + 24) / 2.4) % 2) + 2) % 2)]; return rgb(a && b ? '#a8322f' : a || b ? '#d8503a' : '#ffd8a0'); }, sleevePaint: () => rgb('#d8503a') },
  bottom: { kind: 'largo', color: '#2f2a3a' }, shoes: { kind: 'zapatilla', color: '#3fa8a0', sole: BLANCO, accent: BLANCO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const NUNEZ = {
  imanera: anda(IMANERA, 19, [64, 78], 27, dos([12, 9, 8], [4, 2, -8.4], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => imanYSoga(S, mece(f))),
  tablista: anda(TABLISTA, 20, [82, 82], 30, dos([5, 2, 9], [6, 4, -8], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => tabla(S, mece(f))),
  guitarrista: anda(GUITARRISTA, 20, [72, 84], 30, dos([9, 3, 5], [12, 7, -5], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => guitarra(S, mece(f))),
  nadadora: anda(NADADORA, 19, [64, 76], 27, dos([7, 3, 9], [8, 6, -6.6], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => toallaYAro(S, mece(f))),
  maratonista: anda(MARATONISTA, 26, [64, 80], 27, dos([11, 9, 7], [2, 7, -8], { mouth: 'abierta', browUp: 0.5 }), (S, f) => botella(S, mece(f))),
  baterista: anda(BATERISTA, 20, [66, 78], 27, dos([10, 10, 6], [6, 2, -8], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => redoblante(S, mece(f))),
};
Object.values(NUNEZ).forEach(conParado);
