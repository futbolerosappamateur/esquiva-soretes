// La gente que sólo anda por Villa Luro, el barrio de los superhéroes: la supervecina, el Capitán Rayo, el Doctor Puaj, la nena
// del antifaz, el nene de la capa y la cronista que los persigue. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, drum, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, BLANCO, NEGRO, PLATA] = ['#ffc83a', '#ffffff', '#2b2730', '#c8d0dc'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La capa: cuelga de los hombros y vuela. `largo` y `vuelo`, para cuando va por el aire. */
export const capa = (S, color, vivo, sway = 0, largo = 21, vuelo = 0) => {
  const F = joint(S.chest, [-4.4, 8.6, 0], { lean: -0.2 - 0.1 * sway - vuelo });
  const P = (k, z) => [-1 - 6 * k - 1.2 * Math.sin(k * 3.4 + z + sway), -largo * k, z * (5 + 4.6 * k)];
  return [...[-1, -0.5, 0, 0.5, 1].flatMap((z) => Array.from({ length: 4 }, (_, k) => roll(F, P(k / 4, z), P((k + 1) / 4, z), 1.9 + k * 0.28, 2.18 + k * 0.28, { color, g: 'capa', k: 1.6, skin: 0.4 }))), ...[-1, -0.5, 0, 0.5].map((z) => roll(F, P(1, z), P(1, z + 0.5), 1.5, 1.5, { color: vivo, g: 'vivo', k: 0.8, skin: 0.4 })), roll(F, [0.6, 0.6, -5.2], [0.6, 0.6, 5.2], 2, 2, { color: vivo, skin: 0.4 })];
};
const plumero = (S, sway = 0) => { const F = enMano(S, 0, [0.4, 1, 0], { lean: 0.55 + 0.1 * sway }); return [roll(F, [0, -5, 0], [0, 5, 0], 0.8, 0.8, { color: '#8a5a34', skin: 0.2 }), ...[[0, 11, 0, 4], [1.6, 8, 1.6, 3.2], [-1.6, 8, -1.6, 3.2], [1.4, 13, -1.4, 3], [-1.2, 14, 1.2, 2.8]].map(([x, y, z, r], k) => ball(F, [x, y, z], r, { color: k % 2 ? '#ffb0d8' : '#ff7ac0', skin: 1, bump: (a, b, d) => 0.3 * Math.sin(a * 3) * Math.sin(b * 3) * Math.sin(d * 3) }))]; };
const control = (S, sway = 0) => { const F = enMano(S, 0, [1, 1.6, 0.4], { lean: 0.1 * sway, yaw: -0.3 }); return [block(F, [0, 0, 0], [5.4, 3.2, 1.3], 0.9, { color: '#5a5284', skin: 0.1, shine: 0.6 }), ball(F, [-2.4, 0, 1.6], [1.6, 1.6, 0.8], { color: '#e8432f', skin: 0, shine: 0.9 }), ...[0.6, 3].map((x) => ball(F, [x, 0.8, 1.5], 0.7, { color: ORO, skin: 0 })), roll(F, [3.6, 3, 0], [3.6, 10, 0], 0.35, 0.3, { color: PLATA, skin: 0 }), ball(F, [3.6, 10.6, 0], 1, { color: '#8af05a', skin: 0, shine: 0.9 })]; };
const lupa = (S, sway = 0) => { const F = enMano(S, 0, [1, 2, 0.6], { lean: 0.1 * sway - 0.2 }); return [roll(F, [0, -4, 0], [0, 1.6, 0], 0.9, 0.8, { color: '#8a4b26', skin: 0.2 }), ring(joint(F, [0, 6.4, 0], { roll: Math.PI / 2 }), [0, 0, 0], [4.6, 4.6], 0.9, { color: ORO, skin: 0, shine: 0.9 }), ball(F, [0, 6.4, 0], [4.2, 4.2, 0.6], { color: '#c8f0ff', skin: 0, shine: 1 })]; };
const peluche = (S, sway = 0) => { const F = enMano(S, 0, [1.4, -2, 0.6], { lean: 0.12 * sway }); const c = { color: '#c88a4a', skin: 0.6 }; return [ball(F, [0, 0, 0], [3.8, 4.4, 3.4], c), ball(F, [0.4, 6.6, 0], [3.6, 3.4, 3.4], c), ...[-1, 1].flatMap((d) => [ball(F, [0, 9.4, d * 2.8], 1.5, c), roll(F, [0.4, 2, d * 3], [2.6, 0, d * 4.4], 1.4, 1.3, c), roll(F, [0.4, -3, d * 2], [2.6, -5.4, d * 2.4], 1.6, 1.5, c)]), ball(F, [3.4, 6, 0], [1.6, 1.4, 1.7], { color: '#f4dcb8', skin: 0.2 }), ...[-1, 1].map((d) => ball(F, [3.4, 7.8, d * 1.5], 0.6, { color: NEGRO, skin: 0 })), ...[0, 1, 2].map((k) => roll(F, [-2.6 - k * 1.2, 3 - k * 2.4, 0], [-3.8 - k * 1.2, 0.6 - k * 2.4, 0], 2.2, 2.5, { color: '#3f7ae0', skin: 0.3 }))]; };
const camara = (S, sway = 0) => { const F = enMano(S, 0, [0.6, 1.4, -1.6], { lean: 0.05 * sway }); return [block(F, [0, 0, 0], [2.6, 3, 4.4], 0.7, { color: NEGRO, skin: 0.2, shine: 0.4 }), roll(F, [2, 0, 0], [5.4, 0, 0], 2.3, 2.5, { color: '#5a5468', skin: 0, shine: 0.6 }), ball(F, [5.6, 0, 0], [0.8, 1.8, 1.8], { color: '#8ad8ff', skin: 0, shine: 1 }), block(F, [0, 4, 0], [1.4, 1.3, 1.8], 0.4, { color: BLANCO, skin: 0, shine: 0.8 })]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El emblema en el pecho: un redondel con lo que diga `dibujo`. */
const emblema = (fondo, color, dibujo) => (x, y, z) => { const r = Math.hypot(y - 8.4, z); return rgb(x > 0 && r < 3.4 ? (dibujo(y - 8.4, z) ? fondo : color) : fondo); };
const botas = (color) => ({ kind: 'calza', color, long: 0.3 });
export const SUPERVECINA = {
  k: 1, skin: '#f4c8a0', cheeks: 3,
  hair: { style: 'ruleros', color: '#8a4a2a' }, brows: { color: '#6a3418', r: 1, y: 4.2 }, lashes: true, lips: '#d8204a', nose: { r: 2 }, glasses: { color: '#e8308a', r: 2.9, grueso: 1.05 }, body: { bust: 0.8, wide: 1.2, belly: 0.3 },
  top: { kind: 'vestido', color: '#3fb0c8', sleeve: 'corta', long: 6, trim: '#ffe14d', cuff: '#ffe14d', paint: emblema('#3fb0c8', '#ffe14d', (y, z) => Math.abs(z) < 0.7 || Math.abs(y) < 0.7), sleevePaint: () => rgb('#3fb0c8') },
  bottom: botas('#2a7a98'), gloves: '#ffe14d', shoes: { kind: 'pantufla', color: '#ff8ac0', accent: BLANCO },
  wears: (S) => capa(S, '#e8308a', '#ffe14d', S.aire ?? 0, S.largo ?? 21, S.vuelo ?? 0),
};
const CAPITAN = {
  k: 1.08, skin: '#b87850', cheeks: 2.4,
  hair: { style: 'corto', color: '#1c1214' }, brows: { color: '#1c1214', r: 1.3, y: 4.2 }, nose: { r: 2.3 }, glasses: { color: '#ffcf3a', r: 2.9, grueso: 1 }, body: { wide: 1.24, girth: 1.2, shoulders: 1.16 },
  top: { kind: 'remera', color: '#3f5ad8', sleeve: 'larga', long: 5, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y, z) => rgb(x > 0 && Math.abs(z - (y > 7 ? (y - 7) * 0.55 : (y - 7) * 0.55 + 1.9)) < 1.4 && y > 2.4 && y < 12 ? '#ffe14d' : y < 1 ? '#ffcf3a' : '#3f5ad8') },
  bottom: { kind: 'calza', color: '#3f5ad8', long: 0.4 }, gloves: '#e8432f', shoes: { kind: 'zapato', color: '#e8432f', sole: '#a82a1a' },
};
export const DOCTOR = {
  k: 1, skin: '#d8dca0', cheeks: 2.4,
  hair: { style: 'pelado', color: '#5a3a8a' }, brows: { color: '#5a3a8a', r: 1.6, y: 4 }, nose: { r: 2.9 }, glasses: { color: '#8a5ae0', r: 2.8, grueso: 0.7, glass: '#a8f06a' }, body: { wide: 1.14, belly: 0.9 },
  top: { kind: 'saco', color: '#f4f4fc', sleeve: 'larga', long: 9, trim: '#d4d4e8', cuff: '#8a5ae0', paint: (x, y, z) => { const a = Math.hypot(((y + 41) % 9) - 4.5, ((z + 37) % 8) - 4); return rgb(a < 1.3 ? '#8a5a34' : '#f4f4fc'); }, sleevePaint: () => rgb('#f4f4fc') },
  bottom: { kind: 'largo', color: '#5a3a8a' }, gloves: '#8a5ae0', shoes: { kind: 'zapato', color: '#2b2730', sole: '#5a5468' },
};
const NENA = {
  k: 0.86, skin: '#8a5234', cheeks: 3.2,
  hair: { style: 'colita', color: '#1c1214' }, brows: { color: '#1c1214', r: 0.9, y: 4.2 }, lashes: true, lips: '#d85a7a', nose: { r: 1.5 }, glasses: { color: '#3fc08a', r: 2.9, grueso: 1 }, body: { wide: 1.1 },
  top: { kind: 'vestido', color: '#ffcf3a', sleeve: 'larga', long: 6, trim: '#3fa87a', cuff: '#3fa87a', paint: emblema('#ffcf3a', '#3fa87a', (y, z) => Math.abs(Math.hypot(y, z) - 1.6) < 0.6) },
  bottom: botas('#3fa87a'), shoes: { kind: 'zapatilla', color: '#e8432f', sole: BLANCO, accent: BLANCO },
  wears: (S) => capa(S, '#3fa87a', '#ffcf3a', S.aire ?? 0, 15),
};
const NENE = {
  k: 0.84, skin: '#f8d0b0', cheeks: 3.2,
  hair: { style: 'corto', color: '#e0a03a' }, brows: { color: '#b87820', r: 0.9, y: 3.8 }, nose: { r: 1.5 }, body: { wide: 1.12 },
  top: { kind: 'remera', color: '#e8432f', sleeve: 'corta', long: 5, trim: '#ffe14d', cuff: '#ffe14d', paint: emblema('#e8432f', '#ffe14d', (y, z) => y > 0.4 && Math.abs(z) < 1.4), sleevePaint: () => rgb('#e8432f') },
  bottom: { kind: 'corto', color: '#3f5ad8' }, shoes: { kind: 'zapatilla', color: '#3f5ad8', sole: BLANCO, accent: '#ffe14d' },
  // La capa es la toalla de la playa.
  wears: (S) => capa(S, (x, y) => rgb((((Math.floor(y / 2.4) % 2) + 2) % 2) ? '#4fb8f0' : '#f4fbff'), '#4fb8f0', S.aire ?? 0, 17),
};
const CRONISTA = {
  k: 1.01, skin: '#e0a878', cheeks: 2.6,
  hair: { style: 'melena', color: '#c8442a' }, brows: { color: '#8a2a14', r: 1, y: 3.8 }, lashes: true, lips: '#c83a4a', nose: { r: 1.8 }, hat: { style: 'boina', color: '#5a4a3a' }, body: { bust: 0.7, wide: 1.06 },
  top: { kind: 'saco', color: '#d8a860', sleeve: 'larga', long: 9, trim: '#8a6430', cuff: '#8a6430', paint: (x, y, z) => rgb(x > 0 && Math.abs(z) < 0.7 ? '#8a6430' : y > 1 && y < 3 ? '#8a6430' : '#d8a860') },
  bottom: { kind: 'largo', color: '#4a4a6a' }, shoes: { kind: 'zapato', color: '#8a4a2a', sole: '#5a2c14' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const LURO = {
  supervecina: anda(SUPERVECINA, 18, [100, 108], 48, dos([13, -4, 8], [-2, 2, -9], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => plumero(S, mece(f))),
  'capitan-rayo': anda(CAPITAN, 20, [100, 104], 48, dos([-1, 2, 11], [-1, 2, -11], { mouth: 'sonrisa', brows: 0.4 }, -0.06), (S, f) => capa(S, '#e8432f', '#ffcf3a', mece(f), 24)),
  'doctor-puaj': anda(DOCTOR, 17, [96, 104], 38, dos([10, 4, 6], [10, 3, -6], { mouth: 'sonrisa', brows: 0.9 }), (S, f) => control(S, mece(f))),
  'nena-antifaz': anda(NENA, 19, [92, 96], 44, dos([11, 1, 7], [2, 2, -9], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => lupa(S, mece(f))),
  'nene-capa': anda(NENE, 20, [92, 92], 44, dos([9, 2, 7], [4, 3, -9], { mouth: 'sonrisa', browUp: 0.8 }), (S, f) => peluche(S, mece(f))),
  cronista: anda(CRONISTA, 19, [92, 104], 36, dos([10, 11, 5], [9, 10, -5], { mouth: 'o', browUp: 0.7 }), (S, f) => camara(S, mece(f))),
};
Object.values(LURO).forEach(conParado);
