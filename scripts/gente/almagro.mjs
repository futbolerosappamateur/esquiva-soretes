// La gente que sólo anda por Almagro: quien juega a la paleta, la del tambo, la trapecista, el de los trompos, la
// de los almohadones y el actor del teatrito. Todos inventados.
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

/** La paleta de madera y la pelotita, que pica en ella. `alto`: cuánto saltó la pelota (u). */
export function paletaYPelota(S, alto = 0, { giro = 0, pelota = true } = {}) {
  const F = enMano(S, 0, [0, 0, 0], { lean: giro });
  return [
    roll(F, [0, -3, 0], [0, 4, 0], 1.1, 1.1, { color: '#3a2f44', skin: 0.2 }), block(F, [0, 6, 0], [1.5, 3, 0.8], 0.6, { color: '#c98d4e', skin: 0.4 }), ball(F, [0, 11.4, 0], [4.8, 5.8, 1.1], { color: '#e0a85e', skin: 0.4 }),
    ...(pelota ? [ball(F, [1.4, 20 + alto, 0], 1.9, { color: BLANCO, skin: 0.2, shine: 0.5 })] : []),
  ];
}
/** Los dos tarros de leche. */
function tarros(S, sway = 0) {
  return [0, 1].flatMap((arm) => {
    const F = enMano(S, arm, [0, -9.4, 0], { lean: 0.08 * sway });
    return [
      roll(F, [-3, 6, 0], [0, 9.4, 0], 0.5, 0.5, { color: '#9aa8bc', skin: 0 }), roll(F, [3, 6, 0], [0, 9.4, 0], 0.5, 0.5, { color: '#9aa8bc', skin: 0 }),
      drum(F, [0, -1, 0], [4.3, 4.3], 4.4, 1, { color: '#c4d0de', skin: 0, shine: 0.9 }), drum(F, [0, 0.6, 0], [4.5, 4.5], 0.4, 0.3, { color: '#8a9ab0', skin: 0, shine: 0.8 }), drum(F, [0, 5, 0], [2.8, 2.8], 1.4, 0.6, { color: PLATA, skin: 0, shine: 0.9 }),
    ];
  });
}
/** Las tres clavas: una en cada mano y otra en el aire. */
function clavas(S, sway = 0) {
  const clava = (F, color) => [roll(F, [0, -3, 0], [0, 3, 0], 0.8, 0.9, { color: BLANCO, skin: 0 }), roll(F, [0, 3, 0], [0, 7.4, 0], 1, 2.2, { color, skin: 0.1, shine: 0.5 }), roll(F, [0, 7.4, 0], [0, 11, 0], 2.2, 1.3, { color, skin: 0.1, shine: 0.5 }), ball(F, [0, -3.6, 0], 1.1, { color, skin: 0 })];
  return [...clava(enMano(S, 0, [0.4, 0.6, 0], { lean: 0.3 + 0.2 * sway }), ROJO), ...clava(enMano(S, 1, [0.4, 0.6, 0], { lean: -0.2 - 0.2 * sway }), '#3f8fc0'), ...clava(joint(S.chest, [13, 21 + 2 * sway, 0], { lean: 1.2 + sway }), '#ffcf3a')];
}
/** El trompo que baila en la palma, y el piolín en la otra. */
function trompo(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 2.4, 0], { lean: 0.16 * sway });
  const G = enMano(S, 1, [0, 0, 0]);
  return [
    roll(F, [0, -0.4, 0], [0, 2, 0], 0.4, 0.8, { color: PLATA, skin: 0, shine: 0.9 }), roll(F, [0, 1.6, 0], [0, 5.4, 0], 1.2, 4, { color: ROJO, skin: 0.1, shine: 0.6 }), drum(F, [0, 6.6, 0], [4.8, 4.8], 0.8, 0.6, { color: '#ffcf3a', skin: 0, shine: 0.6 }), ball(F, [0, 8, 0], [4, 1.8, 4], { color: '#3f8fc0', skin: 0.1, shine: 0.6 }), roll(F, [0, 9, 0], [0, 12, 0], 0.9, 0.8, { color: '#c98d4e', skin: 0.2 }),
    ...[0, 1, 2].map((k) => roll(G, [k * 0.6, -k * 3, 0], [k * 0.6 + 0.8 * (k % 2 ? -1 : 1) + 0.6 * sway, -(k + 1) * 3, 0], 0.4, 0.4, { color: BLANCO, skin: 0 })),
  ];
}
/** La pila de almohadones que le tapa media cara. */
function cojines(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 0, -5.4], { lean: -0.05 * sway });
  return ['#8a5fc0', '#ffcf3a', '#e8567a'].flatMap((color, k) => [
    ball(F, [0.4 * k * sway, 2.4 + k * 5, 0], [6.6 - k * 0.5, 2.9, 6.6 - k * 0.5], { color, skin: 0.6 }), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ball(F, [a * (5.2 - k * 0.4) + 0.4 * k * sway, 2.4 + k * 5, b * (5.2 - k * 0.4)], 1.4, { color: k === 1 ? ROJO : ORO, skin: 0.4 })),
  ]);
}
/** Las dos caretas del teatro: la que ríe y la que llora. */
function caretas(S, sway = 0) {
  return [0, 1].flatMap((arm) => {
    const ríe = arm === 0;
    const F = enMano(S, arm, [1, 5.4, 0], { lean: (ríe ? 0.16 : -0.16) * sway });
    return [
      roll(F, [0, -7, 0], [0, -3, 0], 0.6, 0.6, { color: '#7a4a2a', skin: 0.2 }), ball(F, [0, 0, 0], [4.4, 5, 1.6], { color: ríe ? '#ffe08a' : '#a8c8f4', skin: 0.2 }), ...[-1.6, 1.6].map((x) => ball(F, [x, 1.2, 1.6], [0.8, 1, 0.4], { color: NEGRO, skin: 0 })),
      ...[-1.6, 0, 1.6].map((x) => ball(F, [x, -1.9 + (x ? (ríe ? 0.7 : -0.7) : 0), 1.5], [0.95, 0.55, 0.4], { color: NEGRO, skin: 0 })),
    ];
  });
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** Quien juega a la paleta: chomba blanca, faja y vincha rojas. */
export const PALETERA = {
  k: 1, skin: '#d89a70', cheeks: 1.5,
  hair: { style: 'colita', color: '#4a2a1a' }, brows: { color: '#4a2a1a', r: 0.65, y: 3.8 }, lashes: true, nose: { r: 1.4 }, hat: { style: 'vincha', color: ROJO }, body: { bust: 0.6, wide: 1.03 },
  top: { kind: 'remera', color: BLANCO, sleeve: 'corta', long: 1.6, trim: ROJO, cuff: ROJO, paint: (x, y) => (y < 2.4 ? rgb('#d8432f') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#f4f4fa' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#c98d4e', accent: ROJO },
};
/** La del tambo: camisa a cuadros, delantal y pañuelo. */
const TAMBERA = {
  k: 1.02, skin: '#f0b890', cheeks: 1.7,
  hair: { style: 'rodete', color: '#d8983a' }, brows: { color: '#b87a2a', r: 0.65, y: 3.8 }, lashes: true, nose: { r: 1.5 }, hat: { style: 'vincha', color: '#3f7ab0' }, body: { bust: 0.9, wide: 1.1, belly: 0.9 },
  top: { kind: 'camisa', color: '#5a9ad0', sleeve: 'corta', long: 2, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => (x > -1 && Math.abs(z) < 5 && y < 12 ? rgb('#fffaf0') : (Math.floor(Math.atan2(z, x) * 4) + Math.floor(y / 2.2)) % 2 ? rgb('#4a8ac8') : rgb('#a8d0f0')), sleevePaint: () => rgb('#5a9ad0') },
  bottom: { kind: 'largo', color: '#6a4a34' }, shoes: { kind: 'zapato', color: '#4fae6a', sole: '#2f5a3a' },
};
/** La trapecista: malla violeta con estrellas. */
const TRAPECISTA = {
  k: 1, skin: '#8a5434', cheeks: 1.3,
  hair: { style: 'rodete', color: '#24181a' }, brows: { color: '#24181a', r: 0.6, y: 3.9 }, lashes: true, lips: '#e8487a', nose: { r: 1.4 }, body: { bust: 0.6, wide: 0.99 },
  top: { kind: 'remera', color: '#8a4ac8', sleeve: 'corta', long: 1.6, trim: ORO, cuff: ORO, paint: (x, y, z) => (Math.hypot((((y % 5) + 5) % 5) - 2.5, (((z % 5) + 5) % 5) - 2.5) < 1 ? rgb('#ffe14d') : rgb('#8a4ac8')), sleevePaint: () => rgb('#8a4ac8') },
  bottom: { kind: 'calza', color: '#e8567a' }, shoes: { kind: 'zapato', color: ORO, sole: '#b8862a' },
};
/** El de los trompos: gorra, remera a rayas y pantalón corto. */
const TROMPISTA = {
  k: 0.9, skin: '#e8b48c', cheeks: 1.7,
  hair: { style: 'corto', color: '#2f1f1a' }, brows: { color: '#2f1f1a', r: 0.65, y: 3.8 }, nose: { r: 1.4 }, hat: { style: 'gorra', color: '#4fae6a' }, body: { wide: 1.02 },
  top: { kind: 'remera', color: '#ffcf3a', sleeve: 'corta', long: 1.6, trim: ROJO, cuff: ROJO, paint: (x, y) => (Math.floor(y / 2.4) % 2 ? rgb('#ffcf3a') : rgb('#e8543a')), sleevePaint: () => rgb('#ffcf3a') },
  bottom: { kind: 'corto', color: '#3f6ab0' }, shoes: { kind: 'zapatilla', color: '#8a5fc0', sole: BLANCO, accent: BLANCO },
};
/** La de los almohadones: vestido lila y anteojos. */
const ALMOHADONERA = {
  k: 0.99, skin: '#f4c8a8', cheeks: 1.6,
  hair: { style: 'melena', color: '#a83a2a' }, brows: { color: '#8a2a1a', r: 0.6, y: 3.8 }, lashes: true, glasses: { color: '#3fa8a0' }, nose: { r: 1.4 }, body: { bust: 0.8, wide: 1.05 },
  top: { kind: 'vestido', color: '#3fa8a0', sleeve: 'corta', long: 9, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => ((Math.floor(y / 3) + Math.floor(Math.atan2(z, x) * 3)) % 2 ? rgb('#3fa8a0') : rgb('#6ad0c4')), sleevePaint: () => rgb('#3fa8a0') },
  bottom: { kind: 'nada' }, shoes: { kind: 'zapato', color: ROJO, sole: '#7a1f1a' },
};
/** El actor: capa no, pero sí chaleco bordó, moño y bigote en punta. */
const ACTOR = {
  k: 1.04, skin: '#e2ab84', cheeks: 1.3,
  hair: { style: 'corto', color: '#3a3444' }, brows: { color: '#3a3444', r: 0.8, y: 4.1 }, mustache: { color: '#3a3444', w: 3.8, r: 0.75 }, nose: { r: 1.6 }, body: { wide: 1.05 },
  top: { kind: 'camisa', color: '#fff8ec', sleeve: 'larga', long: 2, trim: ORO, cuff: ORO, paint: (x, y, z) => (x > 2 && Math.abs(z) < 2 ? rgb('#fff8ec') : rgb('#8a2440')), sleevePaint: () => rgb('#fff8ec') },
  bottom: { kind: 'largo', color: '#3a3454' }, shoes: { kind: 'zapato', color: NEGRO, sole: ORO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const ALMAGRO = {
  paletera: anda(PALETERA, 21, [62, 84], 27, dos([12, 6, 6], [6, 1, -7.4], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => paletaYPelota(S, 3 * Math.abs(mece(f)), { giro: 0.3 })),
  tambera: anda(TAMBERA, 19, [64, 72], 27, dos([3, -2, 9.4], [3, -2, -9.4], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => tarros(S, mece(f))),
  trapecista: anda(TRAPECISTA, 21, [70, 86], 27, dos([10.4, 9, 7], [10.4, 9, -7], { mouth: 'abierta', browUp: 0.5 }), (S, f) => clavas(S, mece(f))),
  trompista: anda(TROMPISTA, 20, [62, 72], 26, dos([11, 7.4, 5.6], [6, 2, -7], { mouth: 'sonrisa', browUp: 0.5 }, -0.06), (S, f) => trompo(S, mece(f))),
  almohadonera: anda(ALMOHADONERA, 18, [64, 76], 26, dos([9.6, 3.4, 5.4], [9.6, 3.4, -5.4], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => cojines(S, mece(f))),
  actor: anda(ACTOR, 19, [70, 76], 27, dos([11, 9.4, 7], [10, 6, -7], { mouth: 'abierta', browUp: 0.6 }), (S, f) => caretas(S, mece(f))),
};
Object.values(ALMAGRO).forEach(conParado);
