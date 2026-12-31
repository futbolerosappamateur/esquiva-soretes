// La gente que sólo anda por Villa Ortúzar, el barrio de los piratas sin mar: el pirata del garfio, la del loro, la del cofre, el del
// catalejo, el grumete y la que busca tesoros. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, HUESO] = ['#e8b84a', '#2f2a3a', '#fff6e0'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El tricornio, con su calavera sonriente. */
export function tricornio(S, color = NEGRO, vivo = ORO) {
  const H = S.head;
  const puntas = [[12.4, 5.4, 0], [-8, 6, 10.4], [-8, 6, -10.4]];
  const lado = (a, b, i) => { const P = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 3 * Math.sin(k * Math.PI), (a[2] + (b[2] - a[2]) * k) * (1 + 0.16 * Math.sin(k * Math.PI))]; return Array.from({ length: 6 }, (_, k) => [roll(H, P(k / 6), P((k + 1) / 6), 2.1, 2.1, { color, g: `ala${i}`, k: 0.6, skin: 0.4 }), roll(H, add(P(k / 6), [0, 1.9, 0]), add(P((k + 1) / 6), [0, 1.9, 0]), 0.7, 0.7, { color: vivo, g: `vivo${i}`, k: 0.2, skin: 0, shine: 0.7 })]).flat(); };
  return [
    ball(H, [-0.6, 5.4, 0], [8.9, 6.6, 8.7], { color, skin: 0.4, cut: (x, y) => y - 0 }),
    ...[0, 1, 2].flatMap((i) => lado(puntas[i], puntas[(i + 1) % 3], i)),
    ...[1, -1].flatMap((s) => { const F = joint(H, [5, 9.4, s * 5.6], { yaw: -s * 0.9 }); return s > 0 ? [ball(F, [0, 0, 0], [1.6, 2.2, 2.2], { color: HUESO, skin: 0 }), ball(F, [0.3, -1.9, 0], [1.2, 1, 1.3], { color: HUESO, skin: 0 }), ...[-0.9, 0.9].map((z) => ball(F, [1.5, 0.1, z], [0.4, 0.6, 0.6], { color: NEGRO, skin: 0 }))] : []; }),
  ];
}
/** El pañuelo a lunares, con su nudo. */
const panuelo = (S, color, punto = HUESO) => {
  const H = S.head;
  return [
    ball(H, [-0.5, 2, 0], [8.8, 8.2, 8.6], { color: (x, y, z) => rgb(Math.hypot(mod(y * 1.1 + 20, 4.4) - 2.2, mod(Math.atan2(z, x) * 7 + 20, 4.4) - 2.2) < 0.95 ? punto : color), skin: 0.3, cut: (x, y) => y - 1.4 }),
    ball(H, [-8.6, 2.4, 1.4], [1.7, 1.7, 1.7], { color, skin: 0.3 }), roll(H, [-9, 2, 1.4], [-12, -3, 2.6], 1, 1.7, { color, skin: 0.4 }), roll(H, [-9, 2, 1.4], [-13, -0.6, 0.4], 1, 1.6, { color, skin: 0.4 }),
  ];
};
/** El parche del ojo de adelante. */
const parche = (S) => {
  const H = S.head;
  return [ball(H, [7.4, 1.4, 3.2], [1.7, 2.3, 2.3], { color: NEGRO, skin: 0.1, shine: 0.3 }), roll(H, [7, 2.8, 4.4], [-1, 6, 8.2], 0.5, 0.5, { color: NEGRO, skin: 0 }), roll(H, [7.8, 2.8, 1.8], [6, 7, -4], 0.5, 0.5, { color: NEGRO, skin: 0 })];
};
/** El garfio, que resulta comodísimo para llevar las bolsas. */
function garfio(S) {
  const F = enMano(S, 0, [0.6, 0, 0], { yaw: 0.4 });
  const P = (a) => [2 + 3.4 * Math.cos(a), 5.4 + 3.4 * Math.sin(a), 0];
  return [ball(F, [0, 0, 0], [2.9, 2.4, 2.9], { color: '#8a4a2a', skin: 0.3 }), roll(F, [0, 1, 0], [-1.4, 5.4, 0], 0.9, 0.9, { color: '#d4dce6', skin: 0, shine: 1 }), ...Array.from({ length: 8 }, (_, k) => roll(F, P(Math.PI - k * 0.5), P(Math.PI - (k + 1) * 0.5), 0.9 - k * 0.05, 0.86 - k * 0.05, { color: '#d4dce6', skin: 0, shine: 1 }))];
}
/** El loro, en el hombro: cuenta todo. */
export function loro(F, aletea = 0) {
  return [
    ball(F, [0, 5, 0], [3.1, 4.4, 2.9], { color: '#4fc05a', skin: 0.3 }), ball(F, [1.4, 4.4, 0], [2.3, 3.2, 2.2], { color: '#ffe14d', skin: 0.3 }), ball(F, [1, 10.4, 0], [3, 2.9, 2.8], { color: '#e8432f', skin: 0.3 }),
    ball(F, [3.7, 10.2, 0], [1.7, 1.5, 1.2], { color: '#ffb02a', skin: 0, shine: 0.6 }), ball(F, [4.4, 9, 0], [0.8, 1.2, 0.8], { color: '#ffb02a', skin: 0 }),
    ...[1, -1].flatMap((s) => [ball(F, [2.2, 11, s * 1.9], [1.1, 1.2, 0.9], { color: '#ffffff', skin: 0 }), ball(F, [2.8, 11, s * 2.4], [0.55, 0.65, 0.5], { color: NEGRO, skin: 0 }), ball(joint(F, [-0.8, 5.4, s * 2.8], { roll: -s * aletea }), [-0.8, -0.4, s * 0.5], [2.4, 3.8, 1.1], { color: '#3f8fc0', skin: 0.4 })]),
    roll(F, [-2, 2.6, 0], [-5.4, -4, 0], 1.5, 0.9, { color: '#e8432f', skin: 0.4 }), roll(F, [-1.6, 2.6, 0.9], [-4, -3.4, 1.4], 1, 0.7, { color: '#3f8fc0', skin: 0.4 }), ball(F, [0.6, 13.4, 0], [1, 1.5, 0.7], { color: '#ffb02a', skin: 0.3 }),
  ];
}
/** El cofre, que se cierra mal de tan lleno. */
export function cofre(S, sway = 0) {
  const F = enMano(S, 0, [2.6, 1.6, -5], { yaw: 0.45, lean: 0.05 * sway });
  const madera = (x, y) => rgb(mod(y + 20, 2.6) < 0.4 ? '#7a4420' : '#b06a34');
  return [
    block(F, [0, 0, 0], [6.6, 3.6, 4.4], 0.9, { color: madera, skin: 0.4 }), roll(joint(F, [0, 5.6, 0], { lean: 0.14 }), [-5.4, 0, 0], [5.4, 0, 0], 3.7, 3.7, { color: madera, skin: 0.4 }),
    ...[-4.6, 4.6].flatMap((x) => [block(F, [x, 0, 0], [0.8, 3.9, 4.7], 0.4, { color: ORO, skin: 0, shine: 0.8 }), ring(joint(F, [x, 5.4, 0], { yaw: Math.PI / 2, lean: Math.PI / 2 }), [0, 0, 0], [3.8, 3.8], 0.7, { color: ORO, skin: 0, shine: 0.8 })]),
    block(F, [0, 2.6, 4.8], [1.4, 1.7, 0.6], 0.4, { color: ORO, skin: 0, shine: 0.9 }), ball(F, [0, 2.4, 5.5], [0.5, 0.7, 0.3], { color: NEGRO, skin: 0 }),
    ...[-3.6, -1.4, 1.2, 3.4].map((x, i) => ball(F, [x, 3.9 + (i % 2) * 0.5, 4.2], [1.3, 1.3, 0.8], { color: '#ffd23f', skin: 0, shine: 1 })),
  ];
}
/** El catalejo, siempre apuntando al agua que no hay. */
function catalejo(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 0.4, 0], { yaw: 0.1, lean: 0.06 + 0.04 * sway });
  return [roll(F, [-4.6, 0, 0], [2, 0, 0], 1.6, 1.6, { color: '#8a4a2a', skin: 0.2, shine: 0.4 }), roll(F, [2, 0, 0], [7.6, 0, 0], 2.1, 2.1, { color: ORO, skin: 0, shine: 0.9 }), roll(F, [7.6, 0, 0], [13, 0, 0], 2.7, 2.7, { color: '#8a4a2a', skin: 0.2, shine: 0.4 }), ring(joint(F, [14.6, 0, 0], { lean: Math.PI / 2 }), [0, 0, 0], [2.5, 2.5], 0.9, { color: ORO, skin: 0, shine: 0.9 }), ball(F, [15, 0, 0], [0.9, 2.3, 2.3], { color: '#bfe8ff', skin: 0, shine: 1 })];
}
/** La pala, con la que ya dio vuelta media plaza. */
export function pala(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { yaw: 0.6, lean: -0.26 + 0.05 * sway });
  return [roll(F, [0, -9, 0], [0, 11, 0], 0.9, 0.9, { color: '#c08a4e', skin: 0.3 }), roll(F, [0, 11.4, -2.4], [0, 11.4, 2.4], 1, 1, { color: '#8a5a34', skin: 0 }), block(F, [0, -12.4, 0], [0.8, 4.2, 3.4], 0.8, { color: '#b8c4d0', skin: 0.1, shine: 0.9 }), ball(F, [0, -16, 0], [0.8, 2.4, 2.8], { color: '#b8c4d0', skin: 0.1, shine: 0.9 })];
}
/** El balde del grumete, con más espuma que agua. */
function baldecito(S, sway = 0) {
  const F = enMano(S, 0, [0, -8, 0], { lean: 0.12 * sway });
  return [roll(F, [0, -4, 0], [0, 2, 0], 3.6, 4.4, { color: '#4aa4e0', skin: 0.2, shine: 0.5 }), ...[[0, 5, 0, 3], [2, 4.6, 1.6, 2.2], [-2, 4.8, -1, 2.3], [0.6, 6.6, -0.6, 1.8]].map(([x, y, z, r]) => ball(F, [x, y, z], [r, r, r], { color: '#ffffff', skin: 0.2, shine: 0.7 })), ...[-1, 1].map((s) => roll(F, [s * 4, 2, 0], [0, 8.2, 0], 0.5, 0.5, { color: '#8a94a4', skin: 0 }))];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

const franjas = (a, b, w = 4.4) => (x, y) => rgb(mod(y + 40, w) < w / 2 ? a : b);
/** El del garfio: lo perdió jugando a las cartas. */
const PIRATA = {
  k: 1.08, skin: '#e8b890', cheeks: 2.2,
  hair: { style: 'corto', color: '#3a2a24' }, brows: { color: '#3a2a24', r: 1.4, y: 4.2 }, beard: { long: 3 }, nose: { r: 2.6 }, body: { wide: 1.2 },
  top: { kind: 'campera', color: '#c8323a', sleeve: 'larga', long: 9, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#3a3452' }, shoes: { kind: 'zapato', color: '#3a2a24', sole: '#1f1614', accent: ORO },
};
const LORERA = {
  k: 0.98, skin: '#c88a60', cheeks: 1.9,
  hair: { style: 'rulos', color: '#7a2c1c' }, brows: { color: '#5a2014', r: 0.9, y: 4 }, lashes: true, lips: '#c8324a', nose: { r: 1.7 }, body: { bust: 0.8, wide: 1.02 },
  top: { kind: 'camisa', color: '#fff6e6', sleeve: 'larga', long: 4, trim: '#fff6e6', cuff: '#e8dcc0' },
  bottom: { kind: 'largo', color: '#2f8a84' }, shoes: { kind: 'zapato', color: '#8a4a2a', sole: '#4a2414', accent: ORO },
};
const COFRERA = {
  k: 1.02, skin: '#8a5438', cheeks: 1.7,
  hair: { style: 'rodete', color: '#241a1c' }, brows: { color: '#241a1c', r: 1, y: 4 }, lashes: true, nose: { r: 1.9 }, body: { bust: 0.9, wide: 1.12 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 5, trim: '#3f6ab0', cuff: '#3f6ab0', paint: franjas('#3f6ab0', '#ffffff'), sleevePaint: franjas('#3f6ab0', '#ffffff') },
  bottom: { kind: 'largo', color: '#7a5a3a' }, shoes: { kind: 'zapato', color: '#3a2a24', sole: '#1f1614', accent: '#e8432f' },
};
const CATALEJERO = {
  k: 1.04, skin: '#f4c8a4', cheeks: 2,
  hair: { style: 'corto', color: '#d8d4d8' }, brows: { color: '#c8c4c8', r: 1.4, y: 4.2 }, beard: { color: '#e8e4e8', long: 2 }, nose: { r: 2.5 }, body: { wide: 1.1 },
  top: { kind: 'campera', color: '#2f4f8a', sleeve: 'larga', long: 9, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#f0e4cc' }, shoes: { kind: 'zapato', color: '#2f2a3a', sole: '#18141f', accent: ORO },
};
const GRUMETE = {
  k: 0.88, skin: '#f0bd96', cheeks: 2.2,
  hair: { style: 'corto', color: '#e08a3a' }, brows: { color: '#b8641f', r: 0.9, y: 4 }, nose: { r: 1.6 }, body: { wide: 0.96 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'larga', long: 4, trim: '#e8432f', cuff: '#e8432f', paint: franjas('#e8432f', '#ffffff'), sleevePaint: franjas('#e8432f', '#ffffff') },
  bottom: { kind: 'corto', color: '#3f5a8a' }, shoes: { kind: 'sandalia', color: '#8a5a34', sole: '#5a3418' },
};
/** La capitana: leyó el mapa al revés tres veces, y a la cuarta encontró el baldío. */
export const CAPITANA = {
  k: 1, skin: '#f0c4a0', cheeks: 2,
  hair: { style: 'melena', color: '#e0a03a' }, brows: { color: '#a86a1f', r: 1, y: 4 }, lashes: true, lips: '#d8405a', nose: { r: 1.8 }, body: { bust: 0.8, wide: 1.04 },
  top: { kind: 'campera', color: '#6a4aa0', sleeve: 'larga', long: 8, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#3a3452' }, shoes: { kind: 'zapato', color: '#8a4a2a', sole: '#4a2414', accent: ORO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });
/** El brazo de adelante, donde se posa el loro. */
const brazo = (S) => enMano(S, 0, [0.6, 1.4, 0], { yaw: 0.5 });

export const ORTUZAR = {
  pirata: anda(PIRATA, 18, [80, 92], 30, dos([9, 9, 8], [2, 4, -10], { mouth: 'sonrisa', brows: 0.3 }), (S) => [...tricornio(S), ...parche(S), ...garfio(S)]),
  lorera: anda(LORERA, 19, [76, 90], 30, dos([12.4, 7.6, 7], [2, 4, -9], { mouth: 'abierta', browUp: 0.6 }, 0, [true, false]), (S, f) => [...panuelo(S, '#e8432f'), ...loro(brazo(S), 0.3 + 0.3 * mece(f))]),
  cofrera: anda(COFRERA, 16, [78, 86], 28, dos([10, 8, 6], [10, 8, -6], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => [...panuelo(S, '#3f8fc0'), ...cofre(S, mece(f))]),
  catalejero: anda(CATALEJERO, 17, [84, 92], 30, dos([11, 18.6, 5], [3, 4, -9], { mouth: 'o', browUp: 0.8 }), (S, f) => [...tricornio(S, '#2f4f8a'), ...catalejo(S, mece(f))]),
  grumete: anda(GRUMETE, 17, [70, 78], 28, dos([4, 4, 9], [2, 4, -8], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => [...panuelo(S, '#4fae6a'), ...baldecito(S, mece(f))]),
  buscatesoros: anda(CAPITANA, 18, [78, 90], 28, dos([12, 6, 8], [2, 4, -9], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => [...tricornio(S, '#6a4aa0'), ...pala(S, mece(f))]),
};
Object.values(ORTUZAR).forEach(conParado);
