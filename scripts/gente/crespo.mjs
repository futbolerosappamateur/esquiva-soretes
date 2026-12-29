// La gente que sólo anda por Villa Crespo: la mecánica, la de las camperas, el pianista del clavel, la de los
// pepinos, el pibe del yoyó y quien maneja la grúa. Todos inventados.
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

/** La llave de tuercas, casi tan grande como ella. */
function llave(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.4 + 0.08 * sway });
  const metal = { color: '#c4d0de', skin: 0, shine: 0.9 };
  return [roll(F, [0, -4, 0], [0, 13, 0], 1.3, 1.5, metal), ball(F, [0, 14.4, 0], [3.2, 2.8, 1.5], metal), roll(F, [-2.4, 15.6, 0], [-2.8, 19, 0], 1.5, 1.1, metal), roll(F, [2.4, 15.6, 0], [2.8, 19, 0], 1.5, 1.1, metal), ball(F, [0, -5, 0], [2.2, 2.2, 1.3], metal)];
}
/** La campera que va a entregar, en su percha. */
function percha(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.12 * sway });
  const cuero = { color: '#c8582a', skin: 0.2, shine: 0.6 };
  return [
    roll(F, [0, 0, 0], [0, -3, 0], 0.5, 0.5, { color: ORO, skin: 0, shine: 0.8 }), block(F, [0, -9.4, 0], [4.6, 5.8, 1.7], 1.4, cuero), roll(F, [-4, -5, 0], [-6.4, -12.6, 0], 1.9, 1.7, cuero), roll(F, [4, -5, 0], [6.4, -12.6, 0], 1.9, 1.7, cuero),
    block(F, [0, -9.4, 1.5], [0.5, 5.4, 0.5], 0.2, { color: '#ffe08a', skin: 0, shine: 0.8 }), block(F, [0, -14.6, 0], [4.8, 0.9, 1.9], 0.5, { color: '#8a3418', skin: 0.1 }), ...[-1, 1].map((d) => block(F, [d * 1.9, -5.4, 1.6], [1.4, 1.9, 0.4], 0.3, { color: '#8a3418', skin: 0.1 })),
  ];
}
/** El clavel rojo en una mano y las partituras en la otra. */
function clavelYPartitura(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 0, 0], { lean: 0.14 + 0.1 * sway });
  const G = enMano(S, 1, [2, 1, 0], { lean: 0.2 });
  return [
    roll(F, [0, -5, 0], [0, 7, 0], 0.5, 0.5, { color: '#3f8a4a', skin: 0.1 }), ball(F, [1.6, 1.6, 0], [1.9, 0.7, 0.7], { color: '#4fae6a', skin: 0.1 }), ball(F, [0, 9, 0], [3.4, 2.8, 3.4], { color: '#e8322f', skin: 0.4 }), ...[0, 1, 2, 3, 4].map((k) => ball(F, [2.5 * Math.cos((k * TAU) / 5), 10.4, 2.5 * Math.sin((k * TAU) / 5)], 1.5, { color: '#f04a40', skin: 0.3 })),
    block(G, [0, 0, 0], [3.6, 4.8, 0.6], 0.3, { color: '#fffaf0', skin: 0.1 }), ...[-2.4, 0, 2.4].map((y) => block(G, [0, y, 0.6], [2.7, 0.3, 0.2], 0.1, { color: '#4a4454', skin: 0 })), ...[[-1.4, 1], [1, -1.4]].map(([x, y]) => ball(G, [x, y, 0.9], 0.8, { color: NEGRO, skin: 0 })),
  ];
}
/** El frasco de pepinos, abrazado. */
function frascote(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 0, -5.4], { lean: -0.05 * sway });
  return [
    ...[0, 1, 2, 3, 4, 5].map((k) => roll(F, [4 * Math.cos((k * TAU) / 6), 1.4, 4 * Math.sin((k * TAU) / 6)], [4 * Math.cos((k * TAU) / 6), 8.6, 4 * Math.sin((k * TAU) / 6)], 1.8, 1.8, { color: k % 2 ? '#5aa03a' : '#4a9034', skin: 0.2, shine: 0.6 })), drum(F, [0, 5, 0], [4.8, 4.8], 5, 1.2, { color: '#b8dca0', skin: 0, shine: 0.9 }), drum(F, [0, 11, 0], [5, 5], 1.4, 0.6, { color: ROJO, skin: 0.1, shine: 0.6 }), drum(F, [0, 5, 0], [5.1, 5.1], 1.5, 0.2, { color: '#fffbe8', skin: 0 }),
  ];
}
/** El yoyó, que baja y sube. */
function yoyo(S, baja = 0.5) {
  const F = enMano(S, 0, [0.6, 0, 0]);
  const y = -5 - 9 * baja;
  return [roll(F, [0, 0, 0], [0, y, 0], 0.35, 0.35, { color: BLANCO, skin: 0 }), ball(F, [0, y - 2.6, 0], [3.4, 3.4, 1.8], { color: '#e8432f', skin: 0.1, shine: 0.7 }), ball(F, [0, y - 2.6, 1.3], [1.7, 1.7, 0.9], { color: '#ffe14d', skin: 0, shine: 0.6 })];
}
/** El cono naranja y la radio. */
export function conoYRadio(S, sway = 0) {
  const F = enMano(S, 1, [0, -5, 0], { lean: 0.1 * sway });
  const G = enMano(S, 0, [0.6, 1.6, 0], { lean: -0.1 });
  return [
    block(F, [0, -4.4, 0], [4, 0.7, 4], 0.4, { color: '#e8602a', skin: 0.1 }), roll(F, [0, -4, 0], [0, 5, 0], 3.1, 0.9, { color: '#ff7a2a', skin: 0.1, shine: 0.4 }), roll(F, [0, -1.6, 0], [0, 0.6, 0], 2.8, 2.2, { color: BLANCO, skin: 0, shine: 0.6 }),
    block(G, [0, 0, 0], [1.7, 3, 1.2], 0.6, { color: '#3a3444', skin: 0.1, shine: 0.5 }), roll(G, [-0.8, 3, 0], [-0.8, 7, 0], 0.4, 0.3, { color: NEGRO, skin: 0 }), ball(G, [0.6, 1, 1.2], [0.7, 0.7, 0.4], { color: '#ffcf3a', skin: 0 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La mecánica: mameluco azul con manchas de grasa y pañuelo a lunares. */
const MECANICA = {
  k: 1.02, skin: '#c98a5e', cheeks: 1.5,
  hair: { style: 'rodete', color: '#2f1f1a' }, brows: { color: '#2f1f1a', r: 0.65, y: 3.8 }, lashes: true, nose: { r: 1.4 }, hat: { style: 'vincha', color: ROJO }, body: { bust: 0.7, wide: 1.05 },
  top: { kind: 'remera', color: '#3f6ab0', sleeve: 'corta', long: 1.8, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => (x > 2 && Math.abs(z) < 1 ? rgb('#ffcf3a') : Math.hypot(y - 6, z - 4) < 1.6 || Math.hypot(y - 11, z + 3) < 1.1 ? rgb('#2a3f6a') : rgb('#3f6ab0')), sleevePaint: () => rgb('#3f6ab0') },
  bottom: { kind: 'largo', color: '#3f6ab0' }, shoes: { kind: 'zapato', color: '#8a5a34', sole: '#4a2f1f' },
};
/** La de las camperas: canosa, elegante, con el centímetro al cuello. */
const CAMPERERA = {
  k: 1, skin: '#f0c0a0', cheeks: 1.5,
  hair: { style: 'melena', color: '#e4e0ea' }, brows: { color: '#a8a4b4', r: 0.6, y: 3.8 }, lashes: true, lips: '#c8324a', glasses: { color: '#d8432f' }, nose: { r: 1.5 }, body: { bust: 0.8, wide: 1.04 },
  top: { kind: 'camisa', color: '#4a2f5a', sleeve: 'larga', long: 2, trim: '#ffe14d', cuff: '#ffe14d', paint: (x, y, z) => (x > 0 && Math.abs(Math.abs(z) - 3) < 0.9 && y > 5 ? rgb(Math.floor(y * 1.2) % 2 ? '#ffe14d' : '#fff6c0') : rgb('#5a3a70')), sleevePaint: () => rgb('#5a3a70') },
  bottom: { kind: 'largo', color: '#c8a070' }, shoes: { kind: 'zapato', color: '#8a3418', sole: '#4a1f10' },
};
/** El pianista: traje azul noche y corbata moño. */
const PIANISTA = {
  k: 1.04, skin: '#e8b48c', cheeks: 1.3,
  hair: { style: 'corto', color: '#8a8494' }, brows: { color: '#6a6474', r: 0.8, y: 4 }, glasses: { color: NEGRO }, nose: { r: 1.7 }, body: { wide: 1.06, belly: 0.8 },
  top: { kind: 'camisa', color: '#2f3a6a', sleeve: 'larga', long: 2.6, trim: '#e8322f', cuff: BLANCO, paint: (x, y, z) => (x > 2 && Math.abs(z) < 1.9 ? (y > 12.4 ? rgb('#e8322f') : rgb('#fffaf4')) : rgb('#2f3a6a')), sleevePaint: () => rgb('#2f3a6a') },
  bottom: { kind: 'largo', color: '#2f3a6a' }, shoes: { kind: 'zapato', color: NEGRO, sole: '#5a5468' },
};
/** La de los pepinos: delantal a rayas verdes. */
const PEPINERA = {
  k: 0.99, skin: '#f4c4a4', cheeks: 1.9,
  hair: { style: 'rodete', color: '#d8683a' }, brows: { color: '#b8502a', r: 0.65, y: 3.8 }, lashes: true, nose: { r: 1.5 }, body: { bust: 0.9, wide: 1.12, belly: 1 },
  top: { kind: 'vestido', color: '#ffe08a', sleeve: 'corta', long: 9, trim: '#4a9034', cuff: '#4a9034', paint: (x, y, z) => (x > -1 && Math.abs(z) < 5.4 && y < 11 ? rgb(Math.floor((z + 20) / 1.5) % 2 ? '#fffbe8' : '#6ab04a') : rgb('#ffd870')), sleevePaint: () => rgb('#ffd870') },
  bottom: { kind: 'nada' }, shoes: { kind: 'zapato', color: '#4a9034', sole: '#2f5a24' },
};
/** El pibe del yoyó: rulos y remera con un sol. */
const YOYOISTA = {
  k: 0.88, skin: '#a86a44', cheeks: 1.7,
  hair: { style: 'corto', color: '#24181a' }, brows: { color: '#24181a', r: 0.65, y: 3.8 }, nose: { r: 1.4 }, hat: { style: 'gorra', color: '#ff8a3a' }, body: { wide: 1.02 },
  top: { kind: 'remera', color: '#3fa8a0', sleeve: 'corta', long: 1.6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => (x > 0 && Math.hypot(y - 7.4, z) < 2.8 ? rgb('#ffe14d') : rgb('#3fb0a8')), sleevePaint: () => rgb('#3fb0a8') },
  bottom: { kind: 'corto', color: '#5a4a9a' }, shoes: { kind: 'zapatilla', color: ROJO, sole: BLANCO, accent: BLANCO },
};
/** Quien maneja la grúa: chaleco naranja con franjas que brillan. */
export const GRUERA = {
  k: 1.03, skin: '#d89a70', cheeks: 1.4,
  hair: { style: 'colita', color: '#5a2f1f' }, brows: { color: '#5a2f1f', r: 0.7, y: 3.9 }, lashes: true, nose: { r: 1.5 }, hat: { style: 'gorra', color: '#ffcf3a' }, body: { bust: 0.6, wide: 1.06 },
  top: { kind: 'remera', color: '#ff7a2a', sleeve: 'corta', long: 1.8, trim: '#fff6b0', cuff: '#4a5464', paint: (x, y, z) => (Math.abs(y - 6) < 1.1 || (Math.abs(Math.abs(z) - 4) < 0.9 && y > 6) ? rgb('#fff6b0') : rgb('#ff7a2a')), sleevePaint: () => rgb('#5a6478') },
  bottom: { kind: 'largo', color: '#4a5464' }, shoes: { kind: 'zapato', color: '#c98d4e', sole: '#5a3a24' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const CRESPO = {
  tallerista: anda(MECANICA, 20, [66, 86], 27, dos([10, 8, 7], [3, 0, -8.4], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => llave(S, mece(f))),
  camperera: anda(CAMPERERA, 19, [64, 76], 27, dos([10, 15, 7.4], [4, 1, -8], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => percha(S, mece(f))),
  pianista: anda(PIANISTA, 19, [64, 78], 27, dos([11, 7, 7], [4, 3, -8.4], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => clavelYPartitura(S, mece(f))),
  pepinera: anda(PEPINERA, 18, [62, 74], 26, dos([9.6, 3, 5], [9.6, 3, -5], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => frascote(S, mece(f))),
  yoyoista: anda(YOYOISTA, 21, [62, 72], 26, dos([11, 11, 6], [4, 1, -7], { mouth: 'abierta', browUp: 0.5 }), (S, f) => yoyo(S, 0.5 + 0.5 * mece(f))),
  gruera: anda(GRUERA, 20, [64, 80], 27, dos([8, 15, 6], [3, 1, -8.6], { mouth: 'abierta', browUp: 0.4 }), (S, f) => conoYRadio(S, mece(f))),
};
Object.values(CRESPO).forEach(conParado);
