// La gente que sólo anda por Vélez Sarsfield, el barrio de la banda: la cantante, el bajista, el trompetista, la de las
// maracas, la nena de los platillos y el nene de la pandereta. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, drum, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, BLANCO, NEGRO, PLATA] = ['#ffc83a', '#ffffff', '#2b2730', '#c8d0dc'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

export const microfono = (S, sway = 0) => { const F = enMano(S, 0, [0.6, 1, 0.4], { lean: 0.35 + 0.06 * sway }); return [roll(F, [0, -4, 0], [0, 2.6, 0], 0.9, 1.3, { color: NEGRO, skin: 0.1, shine: 0.6 }), ring(F, [0, 3, 0], [1.6, 1.6], 0.5, { color: ORO, skin: 0, shine: 0.9 }), ball(F, [0, 5, 0], [2.5, 2.6, 2.5], { color: PLATA, skin: 0, shine: 0.9, bump: (x, y, z) => 0.12 * Math.sin(x * 5) * Math.sin(y * 5) * Math.sin(z * 5 + 1) })]; };
export const bajo = (S, sway = 0) => {
  const F = enMano(S, 0, [0.4, -1, 1.4], { lean: 1 + 0.05 * sway });
  const madera = { color: '#3f8af0', skin: 0.1, shine: 0.8 };
  return [ball(F, [0, -3.4, 0], [5.2, 4.8, 1.5], madera), ball(F, [0, 1.8, 0], [4, 3.4, 1.5], madera), ...[-1, 1].map((d) => roll(F, [d * 2.6, 2, 0], [d * 4.2, 6.4 + d, 0], 1.5, 0.9, madera)), ball(F, [0.6, -2, 1.1], [2.6, 3.2, 0.7], { color: '#fff4d8', skin: 0 }), roll(F, [0, 2, 0.8], [0, 20, 0.8], 1, 0.9, { color: '#8a4b26', skin: 0.1 }), block(F, [0, 22, 0.8], [1.7, 2.6, 0.7], 0.4, { color: '#3f8af0', skin: 0 }), ...[-0.4, 0.4].map((x) => roll(F, [x, -4, 1.9], [x, 21, 1.9], 0.16, 0.16, { color: PLATA, skin: 0 })), ...[-4, -1].map((y) => block(F, [0, y, 1.8], [1.9, 0.5, 0.4], 0.2, { color: NEGRO, skin: 0 }))];
};
export const trompeta = (S, sway = 0) => {
  const F = enMano(S, 0, [0.4, 1.6, 0], { lean: 0.1 + 0.07 * sway });
  const oro = { color: ORO, skin: 0, shine: 1 };
  return [roll(F, [-8, 0, 0], [9, 0, 0], 0.8, 0.9, oro), roll(F, [9, 0, 0], [13, 0, 0], 1, 3.4, oro), ring(joint(F, [13.6, 0, 0], { lean: Math.PI / 2 }), [0, 0, 0], [4.2, 4.2], 0.7, oro), ball(F, [-8.6, 0, 0], 1.3, oro), roll(F, [-3, -2.8, 0], [5, -2.8, 0], 0.7, 0.7, oro), ...[-3, 5].map((x) => roll(F, [x, 0, 0], [x, -2.8, 0], 0.7, 0.7, oro)), ...[-0.6, 1.4, 3.4].map((x) => [roll(F, [x, -1, 0], [x, 2.6, 0], 0.75, 0.75, oro), ball(F, [x, 3.3, 0], 0.8, { color: BLANCO, skin: 0 })]).flat()];
};
const maracas = (S, sway = 0) => [0, 1].flatMap((i) => { const F = enMano(S, i, [0.4, 1, 0], { lean: -0.2 + (i ? -0.3 : 0.3) * sway, roll: i ? -0.2 : 0.2 }); const c = i ? '#3fa87a' : '#e8432f'; return [roll(F, [0, -3, 0], [0, 4, 0], 0.8, 0.8, { color: '#8a5a34', skin: 0.2 }), ball(F, [0, 7.4, 0], [3.6, 4.4, 3.6], { color: (x, y) => rgb(Math.abs(y - 7.4) < 0.9 ? '#ffe14d' : c), skin: 0.1, shine: 0.7 })]; });
const platillos = (S, sway = 0) => [0, 1].flatMap((i) => { const F = joint(enMano(S, i, [1, 0.6, i ? 1 + sway : -1 - sway], { lean: 0.15, roll: 0 }), [0, 0, 0], { roll: Math.PI / 2 - 0.12 }); return [drum(F, [0, 0, 0], [6.6, 6.6], 0.5, 0.3, { color: '#f4c04a', skin: 0, shine: 1 }), ball(F, [0, i ? -0.8 : 0.8, 0], [2, 1, 2], { color: '#ffe08a', skin: 0, shine: 1 })]; });
const pandereta = (S, sway = 0) => { const F = joint(enMano(S, 0, [1.4, 3, 0.6], { lean: 0.12 * sway }), [0, 0, 0], { roll: 1.25, yaw: -0.2 }); return [drum(F, [0, 0, 0], [6, 6], 0.7, 0.3, { color: '#fff4dc', skin: 0.1 }), ring(F, [0, 0, 0], [6.2, 6.2], 1.2, { color: '#e8432f', skin: 0.2 }), ...Array.from({ length: 7 }, (_, k) => ball(F, [6.4 * Math.cos((k * TAU) / 7), 0.4, 6.4 * Math.sin((k * TAU) / 7)], 1.5, { color: ORO, skin: 0, shine: 1 })), ball(F, [0, 1, 0], [2.4, 0.5, 2.4], { color: '#3f8af0', skin: 0 })]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** Un rayo en el pecho. */
const rayo = (fondo, color) => (x, y, z) => rgb(x > 0 && Math.abs(z - (y > 6 ? (y - 6) * 0.55 : (y - 6) * 0.55 + 1.8)) < 1.3 && y > 1 && y < 11 ? color : fondo);
export const CANTANTE = {
  k: 1.02, skin: '#b8784e', cheeks: 2.8,
  hair: { style: 'rulos', color: '#f04a8a' }, brows: { color: '#8a1f4a', r: 1.1, y: 3.6 }, lashes: true, lips: '#d8204a', nose: { r: 1.9 }, body: { bust: 0.7, wide: 1.06 },
  top: { kind: 'vestido', color: '#3a2a5a', sleeve: 'corta', long: 7, trim: '#ffe14d', cuff: '#ffe14d', paint: rayo('#4a347a', '#ffe14d'), sleevePaint: () => rgb('#4a347a') },
  bottom: { kind: 'nada' }, socks: { color: '#ff8ac0', tall: 5 }, shoes: { kind: 'zapato', color: '#ffcf3a', sole: '#c88a1a' },
};
export const BAJISTA = {
  k: 1.07, skin: '#f4c8a0', cheeks: 2.5,
  hair: { style: 'melena', color: '#2a1f2a' }, brows: { color: '#2a1f2a', r: 1.4, y: 3.5 }, nose: { r: 2.5 }, hat: { style: 'vincha', color: '#e8432f' }, body: { wide: 1.08 },
  top: { kind: 'remera', color: '#3fa87a', sleeve: 'corta', long: 4, trim: BLANCO, cuff: BLANCO, paint: rayo('#3fa87a', BLANCO), sleevePaint: () => rgb('#3fa87a') },
  bottom: { kind: 'largo', color: '#3f4f8a' }, shoes: { kind: 'zapatilla', color: '#e8432f', sole: BLANCO, accent: BLANCO },
};
export const TROMPETISTA = {
  k: 1.03, skin: '#8a5234', cheeks: 3.4,
  hair: { style: 'corto', color: '#1c1214' }, brows: { color: '#1c1214', r: 1.2, y: 3.8 }, nose: { r: 2.2 }, hat: { style: 'boina', color: '#3f6ad8' }, body: { wide: 1.2, belly: 0.8 },
  top: { kind: 'camisa', color: '#ff8a3a', sleeve: 'larga', long: 5, trim: '#fff0c0', cuff: '#fff0c0', paint: (x, y, z) => rgb(mod(z + 60, 4.4) < 1.3 ? '#fff0c0' : '#ff8a3a') },
  bottom: { kind: 'largo', color: '#5a3a2a' }, shoes: { kind: 'zapato', color: '#3a2a2a', sole: '#1c1214' },
};
const MARAQUERA = {
  k: 1, skin: '#e0a878', cheeks: 3,
  hair: { style: 'colita', color: '#8a3a1a' }, brows: { color: '#5a2410', r: 1, y: 3.6 }, lashes: true, lips: '#e8432f', nose: { r: 1.8 }, body: { bust: 0.9, wide: 1.2 },
  top: { kind: 'vestido', color: '#ffcf3a', sleeve: 'corta', long: 9, trim: '#e8432f', cuff: '#e8432f', paint: (x, y) => rgb(mod(y + 60, 5) < 1.5 ? '#e8432f' : mod(y + 60, 5) < 3 ? '#3fa87a' : '#ffcf3a'), sleevePaint: () => rgb('#ffcf3a') },
  bottom: { kind: 'nada' }, shoes: { kind: 'sandalia', color: '#e8432f', sole: '#8a3a1a', accent: '#e8432f' },
};
const NENA_PLATILLOS = {
  k: 0.86, skin: '#f8d0b0', cheeks: 3.2,
  hair: { style: 'rodete', color: '#e8a83a' }, brows: { color: '#b87820', r: 0.9, y: 3.7 }, lashes: true, lips: '#e06a7a', nose: { r: 1.5 }, body: { wide: 1.1 },
  top: { kind: 'saco', color: '#e8432f', sleeve: 'larga', long: 5, trim: ORO, cuff: ORO, paint: (x, y, z) => rgb(x > 0 && Math.abs(z) < 3.6 && mod(y + 60, 3) < 1 ? '#ffe08a' : '#e8432f') },
  bottom: { kind: 'largo', color: '#fff8ec' }, shoes: { kind: 'zapato', color: '#2b2730', sole: '#5a5468' },
};
const NENE_PANDERETA = {
  k: 0.84, skin: '#c88a5a', cheeks: 3,
  hair: { style: 'rulos', color: '#3a2014' }, brows: { color: '#3a2014', r: 1, y: 3.6 }, nose: { r: 1.5 }, body: { wide: 1.12 },
  top: { kind: 'remera', color: '#a870f0', sleeve: 'corta', long: 5, trim: '#ffe14d', cuff: '#ffe14d', paint: (x, y, z) => rgb(x > 0 && Math.hypot(y - 6.4, z) < 2.8 ? '#ffe14d' : '#a870f0'), sleevePaint: () => rgb('#a870f0') },
  bottom: { kind: 'corto', color: '#2f5ac0' }, shoes: { kind: 'zapatilla', color: '#5ac04a', sole: BLANCO, accent: BLANCO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const VELEZ = {
  cantante: anda(CANTANTE, 19, [88, 100], 36, dos([9.6, 10, 5], [4, 4, -11], { mouth: 'abierta', browUp: 0.7 }, -0.06, [true, false]), (S, f) => microfono(S, mece(f))),
  bajista: anda(BAJISTA, 20, [104, 108], 36, dos([9, 3, 5], [12, 7, -5], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => bajo(S, mece(f))),
  trompetista: anda(TROMPETISTA, 18, [104, 100], 36, dos([11, 14, 4], [10, 13, -4], { mouth: 'o', browUp: 0.6 }, -0.08), (S, f) => trompeta(S, mece(f))),
  maraquera: anda(MARAQUERA, 18, [96, 104], 42, dos([9, 1, 10], [9, 8, -10], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => maracas(S, mece(f))),
  'nena-platillos': anda(NENA_PLATILLOS, 19, [88, 92], 36, dos([10, 6, 4.6], [10, 6, -4.6], { mouth: 'sonrisa', browUp: 0.8 }), (S, f) => platillos(S, mece(f))),
  'nene-pandereta': anda(NENE_PANDERETA, 19, [92, 92], 36, dos([10, 4, 7], [4, 3, -9], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => pandereta(S, mece(f))),
};
Object.values(VELEZ).forEach(conParado);
