// La gente que sólo anda por Parque Chacabuco: la jardinera, el nadador, el tenista, la del minigolf, quien
// cuida el parque y la del picnic. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, drum, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO, NEGRO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La regadera y una maceta con su flor. */
function regadera(S, sway = 0) {
  const F = enMano(S, 0, [1, -4.6, 0], { lean: 0.08 * sway });
  const G = enMano(S, 1, [1, 1.4, 0]);
  return [
    drum(F, [0, 0, 0], [3.8, 3.2], 3.2, 0.8, { color: '#3f8fc0', skin: 0.2, shine: 0.7 }), ring(F, [0, 1.6, 0], [3.95, 3.35], 0.4, { color: BLANCO, skin: 0 }), roll(F, [3, -1.6, 0], [8, 3.4, 0], 0.9, 0.7, { color: '#3f8fc0', skin: 0.1 }), ball(F, [8.4, 3.8, 0], [1.1, 1.5, 1.5], { color: ORO, skin: 0, shine: 0.8 }), roll(F, [-2.4, 3, 0], [0, 5, 0], 0.6, 0.6, { color: ORO, skin: 0 }), roll(F, [0, 5, 0], [2.6, 3, 0], 0.6, 0.6, { color: ORO, skin: 0 }),
    drum(G, [0, 0, 0], [2.8, 2.8], 2.2, 0.5, { color: '#d8703a', skin: 0.4 }), ring(G, [0, 2, 0], [2.9, 2.9], 0.6, { color: '#c05a2a', skin: 0.3 }), roll(G, [0, 2, 0], [0.4, 8, 0], 0.5, 0.45, { color: '#4a9a4a', skin: 0.2 }), ball(G, [1.6, 5, 0.8], [1.6, 0.6, 1], { color: '#5ab04a', skin: 0.2 }),
    ball(G, [0.4, 9, 0.9], 1.3, { color: '#ffd23f', skin: 0.2 }), ...[0, 1, 2, 3, 4, 5].map((k) => ball(G, [0.4 + 2.2 * Math.sin((k * TAU) / 6), 9 + 2.2 * Math.cos((k * TAU) / 6), 0.2], [1.3, 1.3, 0.7], { color: '#ff6a9a', skin: 0.1 })),
  ];
}
/** El salvavidas con cabeza de pato, puesto en la cintura. */
function salvavidas(S) {
  const F = joint(S.chest, [0.4, 1.4, 0]);
  return [
    ring(F, [0, 0, 0], [7.6, 8], 2.5, { color: '#ffd23f', skin: 0, shine: 0.9 }), roll(F, [9, 1, 0], [10.6, 6, 0], 1.7, 1.6, { color: '#ffd23f', skin: 0, shine: 0.9 }), ball(F, [11, 7.6, 0], 2.7, { color: '#ffd23f', skin: 0, shine: 0.9 }), ball(F, [14, 7, 0], [1.6, 0.7, 1.3], { color: '#ff8a3a', skin: 0 }), ...[1, -1].map((s) => ball(F, [12.4, 8.6, s * 1.8], 0.6, { color: NEGRO, skin: 0 })),
  ];
}
/** La raqueta y la pelotita que pica en la palma. */
function raqueta(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 0, 0], { lean: 0.42 + 0.08 * sway });
  const G = enMano(S, 1, [0.6, 2.6 + 1.2 * Math.abs(sway), 0]);
  return [
    roll(F, [0, -3, 0], [0, 4, 0], 0.9, 0.8, { color: NEGRO, skin: 0 }), roll(F, [0, 4, 0], [0, 8, 0], 0.7, 0.7, { color: ROJO, skin: 0 }),
    ...Array.from({ length: 20 }, (_, i) => { const p = (k) => [4.6 * Math.sin((k / 20) * TAU), 13.6 + 5.8 * Math.cos((k / 20) * TAU), 0]; return roll(F, p(i), p(i + 1), 0.7, 0.7, { color: ROJO, skin: 0, shine: 0.6 }); }),
    ...[-2.6, 0, 2.6].map((x) => roll(F, [x, 9, 0], [x, 18.2, 0], 0.22, 0.22, { color: BLANCO, skin: 0 })), ...[-3, 0, 3].map((y) => roll(F, [-3.8, 13.6 + y, 0], [3.8, 13.6 + y, 0], 0.22, 0.22, { color: BLANCO, skin: 0 })),
    ball(G, [0, 0, 0], 1.7, { color: '#d8f04a', skin: 0.4 }),
  ];
}
/** El palo de minigolf al hombro y la pelota. */
export function palo(S) {
  const F = joint(S.chest, [3.4, 11.6, 8], { lean: -0.66 });
  const G = enMano(S, 1, [0.6, 1.6, 0]);
  return [
    roll(F, [0, -14, 0], [0, -6, 0], 1, 0.9, { color: '#e8432f', skin: 0.1 }), roll(F, [0, -6, 0], [0, 15, 0], 0.6, 0.6, { color: PLATA, skin: 0, shine: 0.9 }), block(F, [2, 15.6, 0], [3.4, 1.3, 1.2], 0.5, { color: '#ffcf2e', skin: 0, shine: 0.7 }),
    ball(G, [0, 0, 0], 2, { color: BLANCO, skin: 0, shine: 0.7, bump: (x, y, z) => 0.14 * Math.sin(x * 5) * Math.sin(y * 5) * Math.sin(z * 5) }),
  ];
}
/** El rastrillo parado y la bolsa de hojas. */
function rastrillo(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 0, 0], { lean: 0.3 + 0.03 * sway });
  const G = enMano(S, 1, [0.6, -5.4, 0], { lean: 0.06 * sway });
  return [
    roll(F, [0, -10, 0], [0, 15, 0], 0.75, 0.7, { color: '#c98d4e', skin: 0.3 }), roll(F, [0, 15, 0], [0, 17, 0], 1, 1, { color: '#4a4a5c', skin: 0 }), ...[-2, -1, 0, 1, 2].map((k) => roll(F, [0, 17, 0], [k * 1.8, 22.4, 0], 0.4, 0.4, { color: '#4fae6a', skin: 0, shine: 0.4 })), roll(F, [-2.4, 20, 0.2], [2.4, 20, 0.2], 0.35, 0.35, { color: '#4fae6a', skin: 0 }),
    ball(G, [0, 0, 0], [4, 4.4, 3.8], { color: '#3f7a4a', skin: 0.9, bump: (x, y, z) => 0.3 * Math.sin(z * 2 + x) }), ...[[1, 4.4, 1.4, '#e8903a'], [-1.4, 4.6, -1, '#d8602f'], [0.4, 5, -0.6, '#f2b62e'], [2.2, 4, -1.6, '#d8602f']].map(([x, y, z, color]) => ball(G, [x, y, z], [1.7, 0.7, 1.3], { color, skin: 0.4 })),
  ];
}
/** La canasta con el mantel a cuadros y la botella. */
function canasta(S, sway = 0) {
  const F = enMano(S, 0, [0.4, -6, 0], { lean: 0.08 * sway });
  const G = enMano(S, 1, [0.6, 1.6, 0], { lean: 0.1 });
  return [
    drum(F, [0, 0, 0], [5.2, 3.8], 2.8, 0.8, { color: (x, y, z) => ((Math.floor(Math.atan2(z, x) * 5) + Math.floor(y * 1.1)) % 2 ? rgb('#d8a05a') : rgb('#a8703a')), skin: 0.5 }), ball(F, [0, 2.8, 0], [5, 1.5, 3.6], { color: (x, y, z) => ((Math.floor(x / 1.5) + Math.floor(z / 1.5)) % 2 ? rgb('#e8483a') : rgb('#fff4ec')), skin: 0.4 }), roll(F, [-4, 2, 0], [0, 6.6, 0], 0.65, 0.65, { color: '#a8703a', skin: 0.4 }), roll(F, [0, 6.6, 0], [4, 2, 0], 0.65, 0.65, { color: '#a8703a', skin: 0.4 }), roll(F, [2.4, 2, 1], [5.4, 6.8, 1.6], 1.1, 1, { color: '#e8b060', skin: 0.5 }),
    // Un sánguche, con su mordisco.
    ...[-1, 0, 1].map((k) => block(G, [0, k * 0.9, 0], [2.6, 0.45, 2], 0.3, { color: k ? '#f4d8a0' : '#6ab84a', skin: 0.4 })), ball(G, [0.6, 0.2, 1.2], [1.6, 0.5, 1.2], { color: '#e8432f', skin: 0.2 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La jardinera: sombrero de paja, jardinero de jean y botas amarillas. */
const JARDINERA = {
  k: 0.99, skin: '#c98a62', cheeks: 1.4,
  hair: { style: 'colita', color: '#3a2420' }, brows: { color: '#3a2420', r: 0.6, y: 3.8 }, lashes: true, nose: { r: 1.4 }, hat: { style: 'ala', color: '#f0cf7a' }, body: { bust: 0.6, wide: 1.02 },
  top: { kind: 'remera', color: '#ffb0c8', sleeve: 'corta', long: 1.2, trim: '#ff8ab0', cuff: '#ff8ab0', paint: (x, y, z) => (x > -2 && Math.abs(z) < 4.6 && y < 10 ? rgb('#3f6aa8') : Math.abs(Math.abs(z) - 3.6) < 0.8 ? rgb('#3f6aa8') : rgb('#ffb0c8')), sleevePaint: () => rgb('#ffb0c8') },
  bottom: { kind: 'largo', color: '#3f6aa8' }, shoes: { kind: 'zapato', color: '#ffcf2e', sole: '#c8901e' },
};
/** El nadador: gorra de goma, antiparras y ojotas. */
const NADADOR = {
  k: 1, skin: '#f0b48a', cheeks: 1.5,
  hair: { style: 'corto', color: '#6a3a24' }, brows: { color: '#6a3a24', r: 0.65, y: 3.6 }, glasses: { color: '#2f62b8' }, nose: { r: 1.6 }, hat: { style: 'lana', color: '#e8432f' }, body: { wide: 1.06, belly: 0.9 },
  top: { kind: 'musculosa', color: '#3fb8c8', sleeve: 'nada', long: 0.8, trim: BLANCO }, bottom: { kind: 'corto', color: '#e8567a' }, shoes: { kind: 'sandalia', color: '#ffcf2e', sole: '#3f8fc0' },
};
/** El tenista: vincha, chomba blanca y medias altas. */
const TENISTA = {
  k: 1.02, skin: '#8a5638', cheeks: 1,
  hair: { style: 'rulos', color: '#e8e4ea', r: 1.4, count: 80 }, brows: { color: '#c8c4cc', r: 0.65, y: 3.8 }, mustache: { color: '#e8e4ea', w: 3, r: 0.8 }, nose: { r: 1.5 }, hat: { style: 'vincha', color: '#d8f04a' }, body: { wide: 1.03 },
  top: { kind: 'remera', color: BLANCO, sleeve: 'corta', long: 1.4, trim: '#2f8a62', cuff: '#2f8a62', paint: (x, y) => (Math.abs(y - 9) < 1 ? rgb('#2f8a62') : rgb(BLANCO)), sleevePaint: () => rgb(BLANCO) },
  bottom: { kind: 'corto', color: '#2f8a62' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#2f8a62', accent: '#d8f04a' },
};
/** La del minigolf: visera, chaleco a rombos y pantalón a rayas. */
export const GOLFISTA = {
  k: 1, skin: '#f0c4a4', cheeks: 1.4,
  hair: { style: 'melena', color: '#d8602f' }, brows: { color: '#a8451e', r: 0.55, y: 3.9 }, lashes: true, nose: { r: 1.3 }, hat: { style: 'gorra', color: '#4fae6a' }, body: { bust: 0.7, wide: 1.02 },
  top: { kind: 'camisa', color: BLANCO, sleeve: 'corta', long: 1.6, trim: BLANCO, cuff: '#ffcf2e', paint: (x, y, z) => { const a = Math.atan2(z, x) * 6; return Math.abs((((a % 4) + 4) % 4) - 2) + Math.abs((((y % 5) + 5) % 5) - 2.5) * 0.8 < 1.5 ? rgb('#ffcf2e') : rgb('#e8567a'); }, sleevePaint: () => rgb(BLANCO) },
  bottom: { kind: 'largo', color: '#3f6fc8' }, shoes: { kind: 'zapato', color: BLANCO, sole: '#e8567a' },
};
/** Quien cuida el parque: uniforme verde, silbato y gorra. */
export const GUARDAPARQUE = {
  k: 1.03, skin: '#e2a67c', cheeks: 1.3,
  hair: { style: 'corto', color: '#7a4a2a' }, brows: { color: '#7a4a2a', r: 0.75, y: 3.8 }, beard: { color: '#7a4a2a' }, nose: { r: 1.6 }, hat: { style: 'ala', color: '#a88a4a' }, body: { wide: 1.08, belly: 1 },
  top: { kind: 'camisa', color: '#7a9a4a', sleeve: 'corta', long: 1.8, trim: '#5a7a34', cuff: '#5a7a34', paint: (x, y, z) => (x > 0 && y < 11 && y > 7.4 && Math.abs(Math.abs(z) - 3.4) < 1.6 ? rgb('#5a7a34') : rgb('#7a9a4a')), sleevePaint: () => rgb('#7a9a4a') },
  bottom: { kind: 'largo', color: '#8a6a3a' }, shoes: { kind: 'zapato', color: '#5a3a24', sole: '#2f1f14' },
  details: (S) => [ball(S.over(9, 0, 0.8), [0, 0, 0], [0.8, 1, 1.4], { color: ORO, skin: 0, shine: 0.9 })],
};
/** La del picnic: vestido a cuadritos y pañuelo. */
const PICNIQUERA = {
  k: 0.98, skin: '#f0b48a', cheeks: 1.6,
  hair: { style: 'rodete', color: '#e8b84a' }, brows: { color: '#b8862a', r: 0.55, y: 3.8 }, lashes: true, lips: '#d8505a', nose: { r: 1.3 }, hat: { style: 'vincha', color: ROJO }, body: { bust: 0.8, wide: 1.03 },
  top: { kind: 'vestido', color: '#8ac8f0', sleeve: 'corta', long: 9, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => ((Math.floor(Math.atan2(z, x) * 5) + Math.floor(y / 1.6)) % 2 ? rgb('#8ac8f0') : rgb('#f4fbff')), sleevePaint: () => rgb('#8ac8f0') },
  bottom: { kind: 'nada' }, shoes: { kind: 'sandalia', color: ROJO, sole: '#7a3a24' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const CHACABUCO = {
  jardinera: anda(JARDINERA, 20, [62, 70], 25, dos([10.4, 7.4, 6.4], [10.4, 7, -5], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => regadera(S, mece(f))),
  nadador: anda(NADADOR, 21, [60, 66], 25, dos([7, 11, 11.4], [6, 10.6, -11.4], { mouth: 'abierta', browUp: 0.4 }), (S) => salvavidas(S)),
  tenista: anda(TENISTA, 22, [64, 74], 26, dos([10.4, 6, 7.4], [10.4, 6, -6], { mouth: 'sonrisa', brows: 0.3 }), (S, f) => raqueta(S, mece(f))),
  golfista: anda(GOLFISTA, 21, [70, 74], 36, dos([7, 8.4, 8.4], [10, 5.4, -6.4], { mouth: 'sonrisa', browUp: 0.3 }), (S) => palo(S)),
  guardaparque: anda(GUARDAPARQUE, 20, [62, 78], 25, dos([10.4, 7, 7.4], [9, 4, -7.4], { mouth: 'sonrisa', brows: 0.2 }), (S, f) => rastrillo(S, mece(f))),
  picniquera: anda(PICNIQUERA, 19, [60, 68], 24, dos([9.4, 5, 7], [10.6, 9, -4.4], { mouth: 'abierta', browUp: 0.3 }), (S, f) => canasta(S, mece(f))),
};
Object.values(CHACABUCO).forEach(conParado);
