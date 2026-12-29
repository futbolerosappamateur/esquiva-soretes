// La gente que sólo anda por Colegiales: la del mercado de pulgas, el camarógrafo, la directora de cine, el de los
// patitos, la de las mamushkas y el que arregla sillas. Todos inventados.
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

/** Un velador colorado y un despertador. */
export function veladorYReloj(S, sway = 0) {
  const F = enMano(S, 0, [1.4, 0, 0], { lean: -0.2 + 0.08 * sway });
  const G = enMano(S, 1, [1, -4, 0], { lean: 0.1 * sway });
  return [
    roll(F, [0, -4, 0], [0, 7, 0], 0.9, 0.9, { color: ORO, skin: 0, shine: 0.8 }), ball(F, [0, 1.6, 0], [1.9, 2.4, 1.9], { color: ORO, skin: 0, shine: 0.8 }), drum(F, [0, -4.4, 0], [3.2, 3.2], 0.7, 0.4, { color: ORO, skin: 0, shine: 0.8 }), ...[5, 4.5, 4, 3.5, 3].map((R, k) => drum(F, [0, 5.6 + k * 1.5, 0], [R, R], 1, 0.4, { color: k ? '#e8432f' : '#ffe9a0', skin: 0.1, shine: 0.4 })),
    ball(G, [0, 0, 0], [3.6, 3.8, 2], { color: '#3fa8a0', skin: 0.1, shine: 0.6 }), ball(G, [0, 0, 1.4], [2.7, 2.9, 1], { color: BLANCO, skin: 0 }), roll(G, [0, 0, 2.6], [0, 1.8, 2.6], 0.4, 0.4, { color: NEGRO, skin: 0 }), roll(G, [0, 0, 2.6], [1.3, 0.4, 2.6], 0.4, 0.4, { color: NEGRO, skin: 0 }), ...[-2, 2].map((x) => ball(G, [x, 4, 0], 1.3, { color: ORO, skin: 0, shine: 0.8 })),
  ];
}
/** La cámara de cine al hombro, con sus dos rollos. */
function camara(S, sway = 0) {
  const F = enMano(S, 0, [2, 4, 0], { lean: 0.04 * sway });
  const gris = { color: '#3a4058', skin: 0.1, shine: 0.5 };
  return [
    block(F, [0, 1, 0], [6, 3.6, 2.6], 1, gris), roll(F, [6, 1, 0], [10, 1, 0], 1.9, 2.8, { color: NEGRO, skin: 0, shine: 0.7 }), ball(F, [10.4, 1, 0], [0.9, 2.2, 2.2], { color: '#8ad0f0', skin: 0, shine: 1 }), ...[-3.4, 3].flatMap((x, i) => [ball(F, [x, 7, 0], [3.4, 3.4, 1.4], { color: i ? '#5a6484' : '#4a5474', skin: 0, shine: 0.6 }), ...[0, 1, 2].map((k) => ball(F, [x + 1.7 * Math.cos(k * 2.1), 7 + 1.7 * Math.sin(k * 2.1), 1.1], [0.8, 0.8, 0.6], { color: '#1c1a26', skin: 0 }))]), ball(F, [4, 3, 2.6], 0.8, { color: '#ff4a3a', skin: 0, shine: 0.8 }), roll(F, [0, -2, 0], [0, -4, 0], 0.9, 0.9, gris),
  ];
}
/** El megáfono y la claqueta. */
function megafono(S, sway = 0) {
  const F = enMano(S, 0, [1, 1, 0], { lean: -0.06 * sway });
  const B = joint(F, [0, 0, 0], { lean: -1.35 });
  const G = enMano(S, 1, [1, -4, 0], { lean: 0.1 * sway });
  return [
    ...[1.6, 2, 2.5, 3.1, 3.8, 4.6, 5.2].map((R, k) => drum(B, [0, k * 1.5, 0], [R, R], 1, 0.4, { color: k > 4 ? ROJO : '#ffcf3a', skin: 0.1, shine: 0.6 })), drum(B, [0, 10.1, 0], [4.2, 4.2], 0.3, 0.2, { color: '#5a2018', skin: 0 }), roll(F, [-2.4, -0.2, 0], [-1, 0, 0], 1.7, 1.5, { color: ROJO, skin: 0 }), roll(F, [1.6, 0, 0], [1.2, -3.6, 0], 0.8, 0.7, { color: NEGRO, skin: 0 }),
    block(G, [0, -1, 0], [4.6, 3.4, 0.7], 0.3, { color: '#33303c', skin: 0.1 }), block(G, [0, 3.2, 0], [4.6, 0.9, 0.9], 0.2, { color: BLANCO, skin: 0 }), ...[-3, 0, 3].map((x) => block(G, [x, 3.2, 0.5], [0.8, 0.9, 0.7], 0.1, { color: NEGRO, skin: 0 })), ...[0, -2].map((y) => block(G, [0, y, 0.7], [3.2, 0.3, 0.2], 0.1, { color: BLANCO, skin: 0 })),
  ];
}
/** Un patito de goma, parado en `F`. */
const pato = (F, [x, y, z], s, color) => [
  ball(F, [x, y + 3 * s, z], [5 * s, 3.2 * s, 3.8 * s], { color, skin: 0.1, shine: 0.7 }), ball(F, [x - 4.4 * s, y + 4.6 * s, z], [1.8 * s, 1.4 * s, 1.6 * s], { color, skin: 0.1, shine: 0.7 }), ball(F, [x + 2.6 * s, y + 8 * s, z], 3 * s, { color, skin: 0.1, shine: 0.7 }), ball(F, [x + 6 * s, y + 7.6 * s, z], [1.7 * s, 0.7 * s, 1.5 * s], { color: '#ff8a2a', skin: 0 }), ...[-1, 1].map((d) => ball(F, [x + 4.2 * s, y + 9 * s, z + d * 1.9 * s], 0.75 * s, { color: NEGRO, skin: 0, shine: 0.9 })),
];
/** Una bandeja con tres patitos. */
function bandeja(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 0, -5.4], { lean: -0.05 * sway });
  return [block(F, [0, 0, 0], [5.4, 0.8, 8], 0.5, { color: '#4a9ad8', skin: 0.1, shine: 0.5 }), pato(F, [0, 1, 4.6], 0.8, '#ffd23f'), pato(F, [0, 1, -4.6], 0.8, '#ff9ab8'), pato(F, [1, 1.4 + 0.5 * sway, 0], 1, '#ffd23f')].flat(3);
}
/** La mamushka grande y la chiquita. */
function mamushkas(S, sway = 0) {
  const F = enMano(S, 0, [0.6, -3, 0], { lean: 0.06 * sway });
  const G = enMano(S, 1, [0.6, -1, 0], { lean: -0.08 * sway });
  const una = (J, s, manto, falda) => [ball(J, [0, 3 * s, 0], [4.4 * s, 4.6 * s, 4.2 * s], { color: manto, skin: 0.1, shine: 0.7 }), ball(J, [0, 9.6 * s, 0], [3.3 * s, 3.4 * s, 3.2 * s], { color: manto, skin: 0.1, shine: 0.7 }), ball(J, [1.4 * s, 9.6 * s, 0.9 * s], [2.4 * s, 2.5 * s, 2.5 * s], { color: '#ffe0c8', skin: 0 }), ball(J, [1.8 * s, 3 * s, 0.9 * s], [3.2 * s, 3.4 * s, 3.4 * s], { color: falda, skin: 0.1 }), ...[-0.6, 1.8].map((z) => ball(J, [3.7 * s, 10 * s, z * s], 0.5 * s, { color: NEGRO, skin: 0 })), ball(J, [4.8 * s, 3 * s, 1.2 * s], 1.1 * s, { color: '#e8567a', skin: 0 })];
  return [...una(F, 1.1, '#e8432f', '#ffcf3a'), ...una(G, 0.7, '#3f8fc0', '#ff9ab8')];
}
/** La silla que está arreglando, colgada del brazo, y el pincel. */
function sillaYPincel(S, sway = 0) {
  const F = enMano(S, 0, [1, -4, 0], { lean: 0.08 * sway });
  const G = enMano(S, 1, [0.4, 0, 0], { lean: 0.5 + 0.1 * sway });
  const palo = { color: '#3f8fc0', skin: 0.2, shine: 0.4 };
  return [
    block(F, [0, 0, 0], [4.4, 0.8, 4], 0.5, { color: '#ffcf3a', skin: 0.2 }), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => roll(F, [x * 3.6, 0, z * 3.2], [x * 3.8, -8, z * 3.4], 0.7, 0.6, palo))), ...[-3.2, 0, 3.2].map((z) => roll(F, [-3.8, 0, z], [-4.4, 9, z], 0.7, 0.7, palo)), roll(F, [-4.4, 9, -3.6], [-4.4, 9, 3.6], 1.1, 1.1, palo),
    roll(G, [0, -3, 0], [0, 6, 0], 0.7, 0.8, { color: '#c98d4e', skin: 0.1 }), roll(G, [0, 6, 0], [0, 7.6, 0], 1.1, 1.3, { color: PLATA, skin: 0, shine: 0.9 }), roll(G, [0, 7.6, 0], [0, 11, 0], 1.5, 0.8, { color: '#3f8fc0', skin: 0.3 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La del mercado de pulgas: pañuelo, anteojos grandes y poncho de retazos. */
export const PULGUERA = {
  k: 1, skin: '#e8b48c', cheeks: 1.8,
  hair: { style: 'melena', color: '#c8482a' }, brows: { color: '#9a3218', r: 0.65, y: 3.8 }, lashes: true, lips: '#d8324a', glasses: { color: '#3fa8a0' }, nose: { r: 1.6 }, hat: { style: 'vincha', color: '#ffcf3a' }, body: { bust: 0.9, wide: 1.1, belly: 0.8 },
  top: { kind: 'vestido', color: '#8a5fc0', sleeve: 'larga', long: 9, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => rgb(['#e8567a', '#ffb84a', '#4fae9a', '#8a6ad0', '#f8e8c8'][(((Math.floor(y / 3.4) * 2 + Math.floor((z + 30) / 3.4) + (x > 0 ? 0 : 2)) % 5) + 5) % 5]), sleevePaint: () => rgb('#8a5fc0') },
  bottom: { kind: 'nada' }, shoes: { kind: 'zapato', color: '#a83a2a', sole: '#5a1f14' },
};
/** El camarógrafo: chaleco lleno de bolsillos. */
const CAMAROGRAFO = {
  k: 1.05, skin: '#b87a50', cheeks: 1.3,
  hair: { style: 'corto', color: '#24181a' }, brows: { color: '#24181a', r: 0.8, y: 4 }, nose: { r: 1.6 }, hat: { style: 'gorra', color: '#3f6ab0' }, body: { wide: 1.08 },
  top: { kind: 'remera', color: '#b8a070', sleeve: 'corta', long: 2, trim: '#8a7448', cuff: '#f4f0e8', paint: (x, y, z) => (x > 2 && Math.abs(z) < 1.4 ? rgb('#f4f0e8') : x > 0 && y > 2 && y < 6 && Math.abs(Math.abs(z) - 4.6) < 1.8 ? rgb('#8a7448') : rgb('#c8b080')), sleevePaint: () => rgb('#f4f0e8') },
  bottom: { kind: 'largo', color: '#4a5a7a' }, shoes: { kind: 'zapatilla', color: '#e8703a', sole: BLANCO, accent: BLANCO },
};
/** La directora: boina, remera a rayas y anteojos negros. */
const DIRECTORA = {
  k: 1.01, skin: '#8a5636', cheeks: 1.3,
  hair: { style: 'rodete', color: '#1f1618' }, brows: { color: '#1f1618', r: 0.7, y: 3.9 }, lashes: true, lips: '#e8425a', nose: { r: 1.5 }, hat: { style: 'vincha', color: '#e8432f' }, body: { bust: 0.7, wide: 1.02 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'larga', long: 1.8, trim: '#e8432f', cuff: '#24202c', paint: (x, y) => rgb(((Math.floor(y / 1.7) % 2) + 2) % 2 ? '#33303c' : '#fffaf4'), sleevePaint: () => rgb('#33303c') },
  bottom: { kind: 'largo', color: '#e8432f' }, shoes: { kind: 'zapato', color: NEGRO, sole: '#5a5468' },
};
/** El de los patitos: salvavidas celeste y gorro de baño. */
const PATERO = {
  k: 0.98, skin: '#f4c4a4', cheeks: 2,
  hair: { style: 'corto', color: '#e8a83a' }, brows: { color: '#c8882a', r: 0.7, y: 3.9 }, nose: { r: 1.7 }, hat: { style: 'gorra', color: '#ffd23f' }, body: { wide: 1.14, belly: 1.2 },
  top: { kind: 'remera', color: '#5ab8e8', sleeve: 'corta', long: 2, trim: BLANCO, cuff: '#ffd23f', paint: (x, y, z) => (Math.hypot(((y + 20) % 5) - 2.5, ((z + 30) % 5) - 2.5) < 1.1 ? rgb('#ffffff') : rgb('#5ab8e8')), sleevePaint: () => rgb('#5ab8e8') },
  bottom: { kind: 'corto', color: '#ff8a3a' }, shoes: { kind: 'zapatilla', color: '#ffd23f', sole: BLANCO, accent: '#ff8a3a' },
};
/** La de las mamushkas: abuela con pañuelo floreado, igual a sus muñecas. */
const MAMUSHKERA = {
  k: 0.96, skin: '#f8d0b4', cheeks: 2.2,
  hair: { style: 'rodete', color: '#e8e4ee' }, brows: { color: '#b8b4c4', r: 0.6, y: 3.8 }, lashes: true, lips: '#d8324a', nose: { r: 1.6 }, hat: { style: 'vincha', color: '#e8432f' }, body: { bust: 1, wide: 1.16, belly: 1.1 },
  top: { kind: 'vestido', color: '#c8322f', sleeve: 'larga', long: 10, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => (x > 0 && Math.abs(z) < 5.4 && y < 10 ? (Math.hypot(y - 3, z) < 2.4 ? rgb('#e8567a') : rgb('#fff0c8')) : rgb('#d8403a')), sleevePaint: () => rgb('#fff0c8') },
  bottom: { kind: 'nada' }, shoes: { kind: 'zapato', color: '#3a2a4a', sole: '#1f1628' },
};
/** El que arregla sillas: delantal manchado de todos los colores. */
const SILLERO = {
  k: 1.04, skin: '#d89a70', cheeks: 1.4,
  hair: { style: 'corto', color: '#9a94a4' }, brows: { color: '#7a7484', r: 0.8, y: 4 }, glasses: { color: NEGRO }, nose: { r: 1.8 }, body: { wide: 1.08, belly: 0.9 },
  top: { kind: 'camisa', color: '#4f9a6a', sleeve: 'corta', long: 6, trim: '#2f6a44', cuff: '#2f6a44', paint: (x, y, z) => { if (!(x > 0 && Math.abs(z) < 5.6 && y < 11)) return rgb('#4f9a6a'); const i = [[8, 3], [4, -3], [1, 2], [7, -1], [-2, -2]].findIndex(([a, b]) => Math.hypot(y - a, z - b) < 1.2); return rgb(i < 0 ? '#d8b88a' : ['#e8432f', '#3f8fc0', '#ffcf3a', '#e8567a', '#4fae6a'][i]); }, sleevePaint: () => rgb('#4f9a6a') },
  bottom: { kind: 'largo', color: '#5a4a3a' }, shoes: { kind: 'zapato', color: '#8a5a34', sole: '#4a2f1f' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const COLEGIALES = {
  pulguera: anda(PULGUERA, 18, [62, 74], 26, dos([12.4, 5, 8], [4, 1, -8.4], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => veladorYReloj(S, mece(f))),
  camarografo: anda(CAMAROGRAFO, 20, [64, 80], 27, dos([12.6, 10, 8], [9, 9, -7], { mouth: 'sonrisa', browUp: 0.2 }), (S, f) => camara(S, mece(f))),
  directora: anda(DIRECTORA, 21, [66, 84], 27, dos([9, 13, 6], [3, 2, -8.4], { mouth: 'abierta', browUp: 0.5 }), (S, f) => megafono(S, mece(f))),
  patero: anda(PATERO, 18, [62, 74], 26, dos([10, 5, 6], [10, 5, -6], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => bandeja(S, mece(f))),
  mamushkera: anda(MAMUSHKERA, 16, [58, 68], 25, dos([10, 6, 6.6], [6, 4, -8], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => mamushkas(S, mece(f))),
  sillero: anda(SILLERO, 19, [62, 76], 27, dos([5, 3, 10], [11, 10, -7], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => sillaYPincel(S, mece(f))),
};
Object.values(COLEGIALES).forEach(conParado);
