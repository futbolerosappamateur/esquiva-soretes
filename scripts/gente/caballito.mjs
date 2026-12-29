// La gente que sólo anda por Caballito: quien maneja el tranvía, el de las estampillas, la frutera, la de los
// relojes cucú, la violinista y el de los gatos. Todos inventados.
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

/** La campana del tranvía y la manivela. */
export function campana(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 1, 0], { lean: 0.35 * sway });
  const G = enMano(S, 1, [0.6, 0, 0], { lean: 0.5 });
  return [
    roll(F, [0, -2, 0], [0, 4, 0], 1, 1, { color: '#7a3a24', skin: 0.2 }), ball(F, [0, -9, 0], 1.4, { color: NEGRO, skin: 0 }), drum(F, [0, -5, 0], [4.4, 4.4], 1, 0.6, { color: ORO, skin: 0, shine: 1 }), ball(F, [0, -3, 0], [3.3, 3.4, 3.3], { color: ORO, skin: 0, shine: 1 }),
    roll(G, [0, -3, 0], [0, 7, 0], 0.9, 0.9, { color: PLATA, skin: 0, shine: 0.9 }), roll(G, [0, 7, 0], [5, 7, 0], 0.9, 0.9, { color: PLATA, skin: 0, shine: 0.9 }), ball(G, [5.4, 7.6, 0], 1.5, { color: ROJO, skin: 0, shine: 0.6 }),
  ];
}
/** El álbum abierto y la lupa. */
function album(S, sway = 0) {
  const F = enMano(S, 0, [2, 3.4, 0], { lean: -0.18 });
  const G = enMano(S, 1, [0.6, 1, 0], { lean: 0.3 + 0.1 * sway });
  return [
    block(F, [0, 0, 0], [6.4, 5, 0.8], 0.6, { color: '#2f5a9a', skin: 0.3 }), block(F, [0, 0, 0.9], [5.7, 4.4, 0.4], 0.3, { color: '#fff8ea', skin: 0.1 }), ...[[-3.6, 1.9, '#e8432f'], [0, 1.9, '#4fae6a'], [3.6, 1.9, '#ffcf3a'], [-3.6, -1.9, '#8a5fc0'], [0, -1.9, '#ff8a3a'], [3.6, -1.9, '#3f8fc0']].map(([x, y, color]) => block(F, [x, y, 1.5], [1.2, 1.3, 0.3], 0.15, { color, skin: 0 })),
    roll(G, [0, -3, 0], [0, 3, 0], 0.9, 0.8, { color: '#7a3a24', skin: 0.1 }), ...Array.from({ length: 14 }, (_, i) => { const p = (k) => [3.6 * Math.sin((k / 14) * TAU), 6.8 + 3.6 * Math.cos((k / 14) * TAU), 0]; return roll(G, p(i), p(i + 1), 0.7, 0.7, { color: ORO, skin: 0, shine: 0.9 }); }), ball(G, [0, 6.8, 0], [3.2, 3.2, 0.4], { color: '#c8ecf8', skin: 0, shine: 1 }),
  ];
}
/** El cajón de frutas, con el ananá que sobresale. */
function cajon(S) {
  const F = enMano(S, 0, [-0.6, 0, -5]);
  const fruta = [[-4.6, '#e8432f'], [-1.8, '#ff9a2a'], [1.2, '#7ab83a'], [4.4, '#ffcf3a']];
  return [
    ...[-1.6, 1.6].map((y) => block(F, [0, y, 0], [7.6, 1.2, 5.4], 0.4, { color: '#c98d4e', skin: 0.6 })), block(F, [0, -2.4, 0], [7.2, 0.6, 5], 0.3, { color: '#8a5a34', skin: 0.4 }),
    ...fruta.flatMap(([x, color], i) => [-2.6, 2.6].map((z) => ball(F, [x + (z > 0 ? 0.6 : -0.6), 3.8 + (i % 2) * 0.6, z], 2.3, { color, skin: 0.2, shine: 0.5 }))),
    ball(F, [0, 7, 0], [2.6, 3.8, 2.6], { color: '#e8a03a', skin: 0.4, bump: (x, y, z) => 0.3 * Math.sin(y * 3 + z) * Math.sin(x * 3) }), ...[-0.5, -0.2, 0.15, 0.5].map((a) => roll(F, [0, 10, 0], [6 * Math.sin(a), 10 + 5.4 * Math.cos(a), 0], 1, 0.3, { color: '#4fae4a', skin: 0.2 })),
  ];
}
/** El reloj cucú, con el pajarito que sale y entra. */
function cucu(S, sway = 0) {
  const F = enMano(S, 0, [2.4, 1.4, -4.4]);
  const pica = 1.6 * Math.max(0, sway);
  return [
    block(F, [0, 0, 0], [4.8, 5, 2.4], 0.5, { color: '#a8683a', skin: 0.5 }), ...[1, -1].map((d) => roll(F, [d * 6.6, 4.4, 0], [0, 10.4, 0], 1.3, 1.3, { color: '#4fae6a', skin: 0.4 })), ball(F, [0, 6.4, 0.6], [3.4, 2.8, 2], { color: '#a8683a', skin: 0.4 }),
    ball(F, [0, -0.6, 2.6], [3.4, 3.4, 0.6], { color: '#fffaf0', skin: 0 }), roll(F, [0, -0.6, 3.4], [0, 1.6, 3.4], 0.4, 0.4, { color: NEGRO, skin: 0 }), roll(F, [0, -0.6, 3.4], [1.6, -0.6, 3.4], 0.4, 0.4, { color: NEGRO, skin: 0 }),
    ball(F, [0.4, 6 , 3 + pica], 1.5, { color: '#ffe14d', skin: 0.1 }), ball(F, [2, 5.8, 3.4 + pica], [1, 0.5, 0.6], { color: '#ff8a3a', skin: 0 }), ball(F, [1, 6.6, 4.4 + pica], 0.35, { color: NEGRO, skin: 0 }),
    ...[-2, 2].flatMap((x, i) => [roll(F, [x, -5, 0.6], [x + 0.6 * sway, -9 - i * 2, 0.6], 0.3, 0.3, { color: ORO, skin: 0 }), ball(F, [x + 0.6 * sway, -10 - i * 2, 0.6], [1, 1.8, 1], { color: '#7a4a2a', skin: 0.4 })]),
  ];
}
/** El violín apoyado en el hombro y el arco que va y viene. */
function violin(S, sway = 0) {
  const F = joint(S.chest, [7.6, 11.6, 9.4], { lean: 1.05 });
  const G = enMano(S, 0, [0, 0, 0], { lean: -0.5 });
  const t = 3 * sway;
  return [
    ball(F, [0, -1, 0], [3.4, 3.4, 1.4], { color: '#c8602f', skin: 0.1, shine: 0.8 }), ball(F, [0, 3.8, 0], [2.8, 2.8, 1.4], { color: '#c8602f', skin: 0.1, shine: 0.8 }), block(F, [0, 8.4, 0.4], [0.7, 5, 0.6], 0.3, { color: NEGRO, skin: 0 }), ball(F, [0, 14, 0.2], 1.3, { color: '#8a3a1a', skin: 0 }), roll(F, [0, -2, 1.6], [0, 12, 1.4], 0.25, 0.25, { color: BLANCO, skin: 0 }),
    roll(G, [-3 + t, 0, 1], [15 + t, 0, 1], 0.5, 0.4, { color: '#7a3a24', skin: 0 }), roll(G, [-2 + t, -1.2, 1], [14.4 + t, -1.2, 1], 0.25, 0.25, { color: BLANCO, skin: 0 }),
  ];
}
/** Un gato en brazos y otro en el hombro. */
function gato(F, color, claro, sway, dir = 1) {
  return [
    ball(F, [0, 0, 0], [4.6, 3.2, 3], { color, skin: 0.6 }), ball(F, [dir * 4.4, 3, 0], [2.8, 2.6, 2.7], { color, skin: 0.5 }), ...[1, -1].map((s) => roll(F, [dir * 4.2, 4.6, s * 1.5], [dir * 4, 7, s * 1.9], 1.1, 0.35, { color, skin: 0.2 })), ...[1, -1].map((s) => ball(F, [dir * 6.6, 3.5, s * 1.1], 0.5, { color: NEGRO, skin: 0 })), ball(F, [dir * 6.9, 2.4, 0], [0.8, 0.7, 1.2], { color: claro, skin: 0 }), ball(F, [dir * 7.6, 2.8, 0], 0.4, { color: '#ff8ab0', skin: 0 }),
    roll(F, [-dir * 4, 0.6, 0], [-dir * 7.6, 3 + sway, 0], 1, 0.9, { color, skin: 0.4 }), roll(F, [-dir * 7.6, 3 + sway, 0], [-dir * 7.4, 7 + sway, 0], 0.9, 0.7, { color, skin: 0.4 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** Quien maneja el tranvía: uniforme azul con botones, moño y gorra. */
export const TRANVIARIA = {
  k: 1.01, skin: '#e2a67c', cheeks: 1.4,
  hair: { style: 'rodete', color: '#7a3a24' }, brows: { color: '#7a3a24', r: 0.6, y: 3.8 }, lashes: true, nose: { r: 1.4 }, hat: { style: 'gorra', color: '#24386a' }, body: { bust: 0.6, wide: 1.04 },
  top: { kind: 'camisa', color: '#2f4a8a', sleeve: 'larga', long: 2, trim: ORO, cuff: ORO, paint: (x, y, z) => (x > 0 && Math.abs(Math.abs(z) - 1.8) < 0.7 && Math.abs((((y % 3) + 3) % 3) - 1.5) < 0.7 ? rgb('#ffd65a') : rgb('#2f4a8a')), sleevePaint: () => rgb('#2f4a8a') },
  bottom: { kind: 'largo', color: '#24386a' }, shoes: { kind: 'zapato', color: '#3a2a24', sole: NEGRO },
};
/** El de las estampillas: chaleco a cuadros, moño y anteojos. */
export const FILATELISTA = {
  k: 1, skin: '#f0c4a4', cheeks: 1.4,
  hair: { style: 'corto', color: '#d8d4dc' }, brows: { color: '#b8b4bc', r: 0.75, y: 3.9 }, glasses: { color: '#7a3a24' }, mustache: { color: '#e8e4ea', w: 3.6, r: 0.95 }, nose: { r: 1.7 }, body: { wide: 1.08, belly: 1.2 },
  top: { kind: 'camisa', color: '#fff4dc', sleeve: 'larga', long: 1.8, trim: '#fff4dc', cuff: BLANCO, paint: (x, y, z) => ((Math.floor(Math.atan2(z, x) * 4) + Math.floor(y / 2.2)) % 2 ? rgb('#c8602f') : rgb('#e89a4a')), sleevePaint: () => rgb('#fff4dc') },
  bottom: { kind: 'largo', color: '#6a5a3a' }, shoes: { kind: 'zapato', color: '#7a3a24', sole: '#2f1f14' },
};
/** La frutera: delantal verde y pañuelo a lunares. */
export const FRUTERA = {
  k: 1, skin: '#a8683f', cheeks: 1.3,
  hair: { style: 'melena', color: '#2f1f1a' }, brows: { color: '#2f1f1a', r: 0.65, y: 3.8 }, lashes: true, lips: '#c8404a', nose: { r: 1.5 }, hat: { style: 'vincha', color: '#ffcf3a' }, body: { bust: 0.9, wide: 1.08 },
  top: { kind: 'remera', color: '#ff8a3a', sleeve: 'corta', long: 1.8, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => (x > -1 && Math.abs(z) < 5.4 && y < 11 ? rgb('#4a9a4a') : rgb('#ff8a3a')), sleevePaint: () => rgb('#ff8a3a') },
  bottom: { kind: 'largo', color: '#3f6aa8' }, shoes: { kind: 'zapatilla', color: ROJO, sole: BLANCO, accent: BLANCO },
};
/** La relojera: overol violeta y rodete. */
export const RELOJERA = {
  k: 0.98, skin: '#f0b48a', cheeks: 1.5,
  hair: { style: 'rodete', color: '#e8e4ea' }, brows: { color: '#c8c4cc', r: 0.6, y: 3.8 }, lashes: true, glasses: { color: ORO }, nose: { r: 1.4 }, body: { bust: 0.7, wide: 1.05, belly: 0.9 },
  top: { kind: 'camisa', color: '#8ad0c0', sleeve: 'corta', long: 1.6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => (x > -2 && Math.abs(z) < 4.8 && y < 11 ? rgb('#7a4aa0') : Math.abs(Math.abs(z) - 3.8) < 0.8 ? rgb('#7a4aa0') : rgb('#8ad0c0')), sleevePaint: () => rgb('#8ad0c0') },
  bottom: { kind: 'largo', color: '#7a4aa0' }, shoes: { kind: 'zapato', color: '#ffcf3a', sole: '#b8862a' },
};
/** La violinista: vestido rojo y rulos. */
export const VIOLINISTA = {
  k: 1, skin: '#7a4a30', cheeks: 1.2,
  hair: { style: 'rulos', color: '#2a1a18', r: 1.5, count: 90 }, brows: { color: '#2a1a18', r: 0.6, y: 3.9 }, lashes: true, lips: '#d8404a', nose: { r: 1.4 }, body: { bust: 0.8, wide: 1.02 },
  top: { kind: 'vestido', color: '#d8323f', sleeve: 'corta', long: 9, trim: ORO, cuff: ORO, paint: (x, y) => (Math.abs(y - 1) < 0.8 ? rgb('#ffcf4a') : rgb('#d8323f')), sleevePaint: () => rgb('#d8323f') },
  bottom: { kind: 'nada' }, shoes: { kind: 'zapato', color: NEGRO, sole: ORO },
};
/** El de los gatos: buzo a rayas, barba y gorro de lana. */
export const GATERO = {
  k: 1.03, skin: '#f0b48a', cheeks: 1.4,
  hair: { style: 'corto', color: '#c8602f' }, brows: { color: '#a8481f', r: 0.75, y: 3.8 }, beard: { color: '#c8602f' }, nose: { r: 1.6 }, hat: { style: 'lana', color: '#3f8a8a' }, body: { wide: 1.08, belly: 1 },
  top: { kind: 'remera', color: '#8a6ac0', sleeve: 'larga', long: 1.8, trim: '#6a4aa0', cuff: '#6a4aa0', paint: (x, y) => (Math.floor(y / 2.2) % 2 ? rgb('#8a6ac0') : rgb('#f4e8ff')), sleevePaint: () => rgb('#8a6ac0') },
  bottom: { kind: 'largo', color: '#4a5a7a' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: '#4a5a7a' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const CABALLITO = {
  tranviaria: anda(TRANVIARIA, 21, [62, 72], 26, dos([10.4, 12, 7.4], [10, 5, -6.4], { mouth: 'abierta', browUp: 0.3 }), (S, f) => campana(S, mece(f))),
  filatelista: anda(FILATELISTA, 18, [62, 70], 25, dos([10, 7, 5.4], [11, 10.6, -4], { mouth: 'sonrisa', browUp: 0.4 }, 0.1), (S, f) => album(S, mece(f))),
  frutera: anda(FRUTERA, 20, [64, 76], 26, dos([10.4, 7, 6], [10.4, 7, -6], { mouth: 'sonrisa', browUp: 0.3 }), (S) => cajon(S)),
  relojera: anda(RELOJERA, 19, [64, 72], 26, dos([10, 7, 5.6], [10, 7, -5], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => cucu(S, mece(f))),
  violinista: anda(VIOLINISTA, 20, [70, 74], 27, dos([11, 11, 5], [13, 11.4, -2], { mouth: 'sonrisa', brows: 0.2 }), (S, f) => violin(S, mece(f))),
  gatero: anda(GATERO, 20, [64, 80], 27, dos([9.4, 7, 5.6], [9.4, 7, -5], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => [...gato(enMano(S, 0, [0.6, 3, -4]), '#e8984a', '#fff0d8', mece(f)), ...gato(joint(S.chest, [-4.4, 15.6, 7]), '#4a4654', BLANCO, -mece(f))]),
};
Object.values(CABALLITO).forEach(conParado);
