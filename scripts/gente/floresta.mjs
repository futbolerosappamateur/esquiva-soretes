// La gente que sólo anda por Floresta, el barrio de las olimpíadas: la entrenadora, la abuela clavadista, la pesista, el
// esgrimista, el nene de la medalla y la judoca de la copa. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, drum, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, BLANCO, NEGRO] = ['#ecb83c', '#ffffff', '#2b2730'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
/** Una flor de goma, de las de las gorras de baño. */
const flor = (F, [x, y, z], r, color) => [ball(F, [x, y, z], r * 0.6, { color: '#ffe14d', skin: 0.1 }), ...Array.from({ length: 5 }, (_, k) => ball(F, [x - 0.2, y + r * 0.8 * Math.cos((k * TAU) / 5), z + r * 0.8 * Math.sin((k * TAU) / 5)], [r * 0.45, r * 0.55, r * 0.55], { color, skin: 0.1 }))];

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La gorra de baño con flores, que va en la cabeza. */
const gorraDeFlores = (S) => [flor(S.head, [5.6, 8, 4.6], 2, '#ffffff'), flor(S.head, [4.6, 9.4, -2.6], 1.9, '#ff8a3a'), flor(S.head, [-2.4, 8.8, 6.2], 2, '#8ad8ff')];
/** La planilla de la entrenadora, con todo anotado. */
const planilla = (S, sway = 0) => { const F = enMano(S, 0, [1.6, 2, 0.6], { lean: 0.1 + 0.06 * sway, yaw: -0.3 }); return [block(F, [0, 0, 0], [5, 6.4, 0.7], 0.6, { color: '#c8874a', skin: 0.3 }), block(F, [0, -0.5, 0.8], [4.2, 5.4, 0.3], 0.2, { color: BLANCO, skin: 0 }), block(F, [0, 5.8, 1], [2, 0.9, 0.5], 0.3, { color: '#9aa4b4', skin: 0, shine: 0.8 }), ...[0, 1, 2, 3].map((k) => [block(F, [0.8, 3 - k * 2.2, 1.2], [2.6, 0.35, 0.2], 0.1, { color: '#8a94a8', skin: 0 }), ball(F, [-2.9, 3 - k * 2.2, 1.2], [0.7, 0.7, 0.3], { color: k === 2 ? '#e8432f' : '#3fa85a', skin: 0 })]).flat()]; };
/** El patito inflable, abajo del brazo. */
const patito = (S, sway = 0) => { const F = enMano(S, 0, [2, -2.4, 1.4], { lean: 0.08 * sway }); return [ring(joint(F, [0, 0, 0], { lean: 0, roll: 1.2 }), [0, 0, 0], [5.6, 5.6], 2.3, { color: '#ffd23f', skin: 0.1, shine: 0.8 }), ball(F, [5.4, 6.6, 1], [3.4, 3.4, 3.2], { color: '#ffd23f', skin: 0.1, shine: 0.8 }), roll(F, [8, 6.2, 1.2], [10.4, 5.8, 1.2], 1.4, 0.9, { color: '#ff8a3a', skin: 0.1 }), ball(F, [6.8, 7.8, 3.6], [0.7, 0.9, 0.5], { color: NEGRO, skin: 0 })]; };
/** La barra con discos, arriba de todo. */
const barra = (S, sway = 0) => { const [a, b] = [palma(S.arms[0]), palma(S.arms[1])]; const F = joint({ ...FLOOR, s: S.k, o: add(a, b).map((v) => v / 2) }, [0, 0.6, 0], { roll: 0.05 * sway }); return [roll(F, [-16, 0, 0], [16, 0, 0], 0.8, 0.8, { color: '#b8c0cc', skin: 0, shine: 0.9 }), ...[-1, 1].flatMap((d) => [[11, 5.4, '#e8432f'], [13.4, 4.4, '#3f7ae0'], [15.4, 3.2, '#ffcf3a']].map(([x, r, color]) => drum(joint(F, [d * x, 0, 0], { lean: Math.PI / 2 }), [0, 0, 0], [r, r], 1, 0.5, { color, skin: 0.3 })))]; };
/** El florete, que apunta al colectivo. */
const florete = (S, sway = 0) => { const F = enMano(S, 0, [1, 0, 0.6], { lean: -0.16 - 0.1 * sway }); return [roll(F, [-1.6, 0, 0], [1.6, 0, 0], 0.9, 0.9, { color: '#5a3a2a', skin: 0.2 }), ball(F, [2, 0, 0], [0.9, 2.8, 2.8], { color: ORO, skin: 0, shine: 0.9 }), roll(F, [2.4, 0, 0], [17, 1, 0], 0.55, 0.4, { color: '#d4dce8', skin: 0, shine: 1 }), ball(F, [17.4, 1, 0], 1.1, { color: '#e8432f', skin: 0.1 })]; };
/** La medalla, más grande que el nene. */
const medalla = (S, sway = 0) => { const F = enMano(S, 0, [2.2, 1.4, 0.6], { lean: 0.07 * sway, yaw: -0.2 }); return [ball(F, [0, 0, 0], [6.4, 6.4, 1.3], { color: '#ffc82a', skin: 0.1, shine: 1 }), ball(F, [0, 0, 1], [4.8, 4.8, 0.8], { color: '#ffe06a', skin: 0.1, shine: 1 }), roll(F, [0.2, -2.4, 2], [0.2, 2.6, 2], 0.8, 0.8, { color: '#c8801a', skin: 0 }), roll(F, [0.2, 2.6, 2], [-1.6, 1.2, 2], 0.7, 0.6, { color: '#c8801a', skin: 0 }), ...[-1, 1].map((d) => roll(F, [d * 0.8, 6, 0], [d * 4, 12.4, -1], 1.3, 1.3, { color: d > 0 ? '#3f7ae0' : '#e8432f', skin: 0.2 }))]; };
/** La copa de la judoca. */
const copa = (S, sway = 0) => { const F = enMano(S, 0, [1.6, 1, 0.8], { lean: 0.06 * sway }); return [drum(F, [0, -2.4, 0], [3, 3], 1.1, 0.4, { color: '#5a3a2a', skin: 0.3 }), roll(F, [0, -1.4, 0], [0, 2.4, 0], 1, 1, { color: ORO, skin: 0, shine: 1 }), ball(F, [0, 5.6, 0], [4.6, 4.2, 4.2], { color: '#ffc82a', skin: 0.1, shine: 1 }), ring(F, [0, 8, 0], [4.4, 4.2], 0.7, { color: '#ffe06a', skin: 0, shine: 1 }), ...[-1, 1].map((d) => ring(joint(F, [d * 5, 5.8, 0], { lean: Math.PI / 2 }), [0, 0, 0], [1.9, 1.9], 0.6, { color: ORO, skin: 0, shine: 1 }))]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

const rayas = (a, b) => (x, y) => rgb(mod(y + 60, 5) < 2.5 ? a : b);
export const CLAVADISTA = {
  k: 0.97, skin: '#f4c8a0', cheeks: 3.2,
  hair: { style: 'rulos', color: '#f0ecf4' }, brows: { color: '#b4aebc', r: 1, y: 3.7 }, lashes: true, lips: '#d8304a', nose: { r: 2 }, hat: { style: 'lana', color: '#ff6aa4' }, body: { bust: 0.8, wide: 1.2, belly: 0.4 },
  top: { kind: 'remera', color: '#3f6ad8', sleeve: 'corta', long: 7, trim: BLANCO, cuff: BLANCO, paint: rayas('#3f6ad8', BLANCO) },
  bottom: { kind: 'corto', color: '#3f6ad8' }, shoes: { kind: 'sandalia', color: '#ffcf3a', sole: '#e8832f', accent: BLANCO },
  wears: gorraDeFlores,
};
const ENTRENADORA = {
  k: 1.02, skin: '#b87850', cheeks: 2.6,
  hair: { style: 'colita', color: '#2a1810' }, brows: { color: '#1c100c', r: 1.1, y: 3.5 }, lashes: true, lips: '#c83a5a', nose: { r: 1.9 }, hat: { style: 'gorra', color: '#e8432f' }, body: { bust: 0.6, wide: 1.1 },
  top: { kind: 'remera', color: '#e8432f', sleeve: 'larga', long: 6, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(Math.abs(z) < 1 && x > 0 ? BLANCO : y > 9 && y < 11.4 ? BLANCO : '#e8432f') },
  bottom: { kind: 'largo', color: '#2f3a6a' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#e8432f', accent: '#3f7ae0' },
};
const PESISTA = {
  k: 1.05, skin: '#8a5234', cheeks: 2.8,
  hair: { style: 'rodete', color: '#181010' }, brows: { color: '#181010', r: 1.3, y: 3.4 }, lashes: true, lips: '#b8304a', nose: { r: 2.1 }, hat: { style: 'vincha', color: '#ffcf3a' }, body: { bust: 0.6, wide: 1.3, girth: 1.2, shoulders: 1.1 },
  top: { kind: 'remera', color: '#3fa87a', sleeve: 'corta', long: 6, trim: '#ffcf3a', cuff: '#ffcf3a', paint: (x, y) => rgb(y < 2.4 ? '#5a3a2a' : '#3fa87a') },
  bottom: { kind: 'calza', color: '#2a5a4a' }, shoes: { kind: 'zapatilla', color: '#ffcf3a', sole: BLANCO, accent: BLANCO },
};
const ESGRIMISTA = {
  k: 1.04, skin: '#f0bc94', cheeks: 2.5,
  hair: { style: 'corto', color: '#c8702a' }, brows: { color: '#8a4418', r: 1.3, y: 3.6 }, nose: { r: 2.4 }, body: { wide: 1.02 },
  top: { kind: 'camisa', color: '#f8f8ff', sleeve: 'larga', long: 6, trim: '#a870f0', cuff: '#a870f0', paint: (x, y, z) => rgb(Math.abs(y - 6 - z * 0.7) < 1.5 ? '#a870f0' : '#f8f8ff') },
  bottom: { kind: 'largo', color: '#ececf8' }, shoes: { kind: 'zapatilla', color: '#a870f0', sole: BLANCO, accent: BLANCO },
};
const NENE_MEDALLA = {
  k: 0.86, skin: '#e0a878', cheeks: 3,
  hair: { style: 'rulos', color: '#6a3a1e' }, brows: { color: '#4a2814', r: 1, y: 3.6 }, nose: { r: 1.5 }, body: { wide: 1.12 },
  top: { kind: 'remera', color: '#5ac0e0', sleeve: 'corta', long: 5, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(Math.abs(z) < 5.6 && y > 3.6 && y < 9 && x > 0 ? BLANCO : '#5ac0e0') },
  bottom: { kind: 'corto', color: '#2f5ac0' }, shoes: { kind: 'zapatilla', color: '#ff8a3a', sole: BLANCO, accent: BLANCO },
};
const JUDOCA = {
  k: 0.96, skin: '#f8d0b0', cheeks: 3,
  hair: { style: 'melena', color: '#2a1a24' }, brows: { color: '#2a1a24', r: 1, y: 3.7 }, lashes: true, lips: '#e06a7a', nose: { r: 1.6 }, body: { bust: 0.4, wide: 1.16 },
  top: { kind: 'saco', color: '#fffaf0', sleeve: 'larga', long: 7, trim: '#e4dcd0', cuff: '#e4dcd0', paint: (x, y) => rgb(y > 0.6 && y < 3.4 ? NEGRO : '#fffaf0') },
  bottom: { kind: 'largo', color: '#fffaf0' }, shoes: { kind: 'sandalia', color: '#8a5a34', sole: '#5a3a1e', accent: '#8a5a34' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const FLORESTA = {
  entrenadora: anda(ENTRENADORA, 18, [96, 104], 36, dos([10, 1, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => planilla(S, mece(f))),
  'abuela-clavadista': anda(CLAVADISTA, 16, [100, 104], 36, dos([10, 0, 9], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.7 }), (S, f) => patito(S, mece(f))),
  pesista: anda(PESISTA, 17, [104, 124], 50, (p, dy = 0) => ({ ...p, arms: [{ hand: [3, 29 + dy, 8], pole: [0.2, 0.2, 1] }, { hand: [3, 29 + dy, -8], pole: [0.2, 0.2, -1] }], grips: [true, true], face: { mouth: 'sonrisa', brows: 0.3 } }), (S, f) => barra(S, mece(f))),
  esgrimista: anda(ESGRIMISTA, 19, [108, 104], 36, dos([12, 1, 7], [-5, 4, -9], { mouth: 'sonrisa', brows: 0.5 }), (S, f) => florete(S, mece(f))),
  'nene-medalla': anda(NENE_MEDALLA, 19, [96, 92], 36, dos([10, 1, 7], [4, 2, -9], { mouth: 'sonrisa', browUp: 0.8 }), (S, f) => medalla(S, mece(f))),
  judoca: anda(JUDOCA, 17, [96, 100], 36, dos([10, 0, 8], [4, 0, -10], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => copa(S, mece(f))),
};
Object.values(FLORESTA).forEach(conParado);
