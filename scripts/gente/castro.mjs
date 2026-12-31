// La gente que sólo anda por Monte Castro, el barrio más antiguo de todos: el cavernícola del garrote, la nena del hueso, la
// paleontóloga, el nene dinosaurio, la señora del huevo y el inventor de la rueda. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { salacot } from './parque.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, BLANCO, HUESO] = ['#ecb83c', '#2f2a3a', '#ffffff', '#fff4dc'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
/** La piel manchada, de moda desde siempre. */
const piel = (a, b, k = 6) => (x, y, z) => { const f = Math.floor((y + 48) / k); const d = Math.hypot(mod(y + 48, k) - k / 2, mod(z + x * 0.4 + 48 + (f % 2) * k * 0.5, k) - k / 2); return rgb(d < k * 0.32 ? b : a); };

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

const unHueso = (F, l, r, eje = 'y') => { const p = (a, b) => (eje === 'y' ? [b, a, 0] : [b, 0, a]); return [roll(F, p(-l, 0), p(l, 0), r * 0.7, r * 0.7, { color: HUESO, skin: 0.1 }), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => ball(F, p(s * (l + r * 0.3), d * r * 0.8), [r, r, r], { color: HUESO, g: `hueso${l}`, k: 0.6, skin: 0.1, shine: 0.5 })))]; };
/** El garrote, con sus nudos. */
export const garrote = (S, arm = 0, sway = 0) => { const F = enMano(S, arm, [0, 0, 0], { lean: 0.5 + 0.06 * sway }); return [roll(F, [0, -7, 0], [0, 14, 0], 1.7, 2.8, { color: '#a8683a', skin: 0.7 }), ball(F, [0, 20, 0], [5.4, 9.6, 5.4], { color: '#a8683a', skin: 0.9 }), ...[[4.4, 17, 2], [4, 24, -1], [-3.6, 20, 3], [2, 21, 5]].map((p) => ball(F, p, [1.7, 1.7, 1.7], { color: '#6a3a1c', skin: 0.2 }))]; };
/** El hueso atravesado en el pelo. */
export const colita = (S) => unHueso(joint(S.head, [-1, 7.4, 0], { yaw: 0.5 }), 9, 2.2, 'z');
const huesoEnMano = (S, sway = 0) => unHueso(enMano(S, 0, [1, 1, 0], { lean: 0.9 + 0.06 * sway }), 9, 2.7);
/** El pincel de limpiar fósiles, y el caracol de piedra. */
export const pincel = (S, sway = 0) => { const F = enMano(S, 0, [0, 0, 0], { lean: 0.7 + 0.1 * sway }); return [roll(F, [0, -6, 0], [0, 8, 0], 1, 1.1, { color: '#e8432f', skin: 0.1 }), roll(F, [0, 8, 0], [0, 10, 0], 1.9, 1.9, { color: ORO, skin: 0 }), roll(F, [0, 10.6, 0], [0, 16, 0], 1.9, 2.8, { color: '#f0d8a8', skin: 1 })]; };
export const caracol = (S) => { const F = enMano(S, 1, [2, 4, 0]); return [ball(F, [0, 0, 0], [7.4, 7.4, 3], { color: '#c8b898', skin: 0.9 }), ...Array.from({ length: 15 }, (_, k) => { const r = 0.6 + k * 0.38; const a = k * 0.72; return ball(F, [r * Math.cos(a), r * Math.sin(a), 2.6 - k * 0.06], [1.3, 1.3, 1.3], { color: '#8a5a2a', g: 'espiral', k: 0.5, skin: 0.1 }); })]; };
/** El disfraz de dinosaurio: la capucha con dientes, la cresta y la cola. */
const disfraz = (S, sway = 0) => {
  const H = S.head; const V = '#5ab84a'; const F = joint(S.pelvis, [-6, 1, 0], { lean: 0.1 * sway });
  return [
    ball(H, [-1.6, 5, 0], [10.6, 11.6, 11], { color: V, skin: 0.7, cut: (x, y) => Math.max(y - 5.4, -x - 1.6) }), ...[-3, -1, 1, 3].map((z) => roll(H, [8.4 - Math.abs(z) * 0.5, 7.4, z * 1.9], [9 - Math.abs(z) * 0.5, 4.6, z * 1.9], 1.2, 0.3, { color: BLANCO, skin: 0 })), ...[1, -1].flatMap((s) => [ball(H, [3.4, 15.4, s * 4.6], [2.6, 2.9, 2.6], { color: BLANCO, skin: 0 }), ball(H, [5.4, 15.8, s * 5], [1, 1.4, 1.1], { color: NEGRO, skin: 0, shine: 1 })]),
    ...[[-3, 17.4], [-9.4, 13], [-12.4, 6.4]].map(([x, y], k) => roll(H, [x, y, 0], [x - 2 - k, y + 4.4 - k * 1.8, 0], 2.6, 0.5, { color: '#ff9a3a', skin: 0.2 })), roll(F, [0, 0, 0], [-10, -7, 0], 5, 3.2, { color: V, skin: 0.7 }), roll(F, [-10, -7, 0], [-19, -6 + 2 * sway, 0], 3.2, 1, { color: V, skin: 0.7 }), ...[[-6, -0.6], [-13, -3.4]].map(([x, y]) => roll(F, [x, y, 0], [x - 1.6, y + 4, 0], 2, 0.4, { color: '#ff9a3a', skin: 0.2 })),
  ];
};
/** El huevo, que en cualquier momento. */
const huevo = (S, sway = 0) => { const F = enMano(S, 0, [1.4, 5, -6], { lean: 0.06 * sway }); return [ball(F, [0, 0, 0], [9.4, 12, 9.4], { color: (x, y, z) => rgb(Math.hypot(mod(y + 40, 8) - 4, mod(z + x + 40, 8) - 4) < 2.3 ? '#5ab894' : '#fff4dc'), skin: 0.2, shine: 0.6 })]; };
/** La rueda: todavía no le encontró la utilidad. */
const rueda = (S, sway = 0) => { const F = enMano(S, 0, [3, 3, -6], { lean: 0.12 * sway }); return [roll(F, [0, 0, -2.6], [0, 0, 2.6], 12.4, 12.4, { color: '#a8a4b0', skin: 1, cut: (x, y, z) => Math.min(z + 2.6, 2.6 - z) }), roll(F, [0, 0, 2], [0, 0, 3.2], 3.2, 3.2, { color: '#4a4658', skin: 0.2, cut: (x, y, z) => 3.2 - z }), ...[[6, 5], [-7, 3], [2, -8]].map(([x, y]) => ball(F, [x, y, 2.4], [1.4, 1, 0.8], { color: '#7e7a8c', skin: 0 }))]; };

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** Con la piel de un solo bretel y los brazos al aire. */
const prehistorico = (skin, a, b, long) => ({ kind: 'vestido', color: a, sleeve: 'corta', long, trim: b, cuff: skin, paint: piel(a, b), sleevePaint: () => rgb(skin) });
export const CAVERNICOLA = {
  k: 1.04, skin: '#e0a070', cheeks: 2.8,
  hair: { style: 'melena', color: '#5a2e18' }, brows: { color: '#4a2412', r: 1.7, y: 3.2 }, nose: { r: 2.8 }, body: { wide: 1.2 },
  top: prehistorico('#e0a070', '#ffb04a', '#7a3a14', 9),
  bottom: { kind: 'nada' }, shoes: { kind: 'sandalia', color: '#8a5228', sole: '#4a2a14', accent: HUESO },
};
export const NENA_HUESO = {
  k: 0.88, skin: '#c88858', cheeks: 2.8,
  hair: { style: 'melena', color: '#c8482a' }, brows: { color: '#8a2e18', r: 0.9, y: 3.6 }, lashes: true, nose: { r: 1.4 }, body: { wide: 1.1 },
  top: prehistorico('#c88858', '#ff9ab4', '#a02a5a', 9),
  bottom: { kind: 'nada' }, shoes: { kind: 'sandalia', color: '#a8683a', sole: '#4a2a14', accent: HUESO },
};
export const PALEONTOLOGA = {
  k: 1, skin: '#8e5636', cheeks: 2.4,
  hair: { style: 'melena', color: '#1c1210' }, brows: { color: '#1c1210', r: 0.9, y: 3.8 }, lashes: true, lips: '#c8405a', nose: { r: 1.8 }, body: { bust: 0.6, wide: 1.08 },
  top: { kind: 'camisa', color: '#5a9ac0', sleeve: 'larga', long: 5, trim: BLANCO, cuff: BLANCO },
  bottom: { kind: 'largo', color: '#a8884a' }, shoes: { kind: 'zapato', color: '#6a4424', sole: '#2a1a10', accent: ORO },
};
const NENE_DINO = {
  k: 0.86, skin: '#f4c8a0', cheeks: 3,
  hair: { style: 'corto', color: '#a8642a' }, brows: { color: '#a8642a', r: 0.8, y: 3.6 }, nose: { r: 1.4 }, body: { wide: 1.16 },
  top: { kind: 'campera', color: '#5ab84a', sleeve: 'larga', long: 4, trim: '#c8f0a0', cuff: '#c8f0a0', paint: (x, y, z) => rgb(x > 1 && Math.abs(z) < 5 ? '#c8f0a0' : '#5ab84a'), sleevePaint: () => rgb('#5ab84a') },
  bottom: { kind: 'largo', color: '#5ab84a' }, shoes: { kind: 'zapato', color: '#3f8a3a', sole: BLANCO, accent: BLANCO },
};
const SENORA_HUEVO = {
  k: 1, skin: '#e8b08a', cheeks: 2.8,
  hair: { style: 'corto', color: '#8a8494' }, brows: { color: '#6a6474', r: 1, y: 3.8 }, lashes: true, lips: '#d8405a', nose: { r: 1.9 }, body: { bust: 0.8, wide: 1.2 },
  top: { kind: 'vestido', color: '#e8703a', sleeve: 'larga', long: 15, trim: '#ffe08a', cuff: '#ffe08a' },
  bottom: { kind: 'calza', color: '#7a3a5a' }, shoes: { kind: 'zapato', color: '#5a3a7a', sole: BLANCO, accent: BLANCO },
};
const INVENTOR = {
  k: 1.02, skin: '#b87848', cheeks: 2.4,
  hair: { style: 'melena', color: '#d8d4dc' }, brows: { color: '#c0bcc8', r: 1.6, y: 3.6 }, nose: { r: 2.5 }, body: { wide: 1.12 },
  top: prehistorico('#b87848', '#a8b0c8', '#4a5070', 9),
  bottom: { kind: 'nada' }, shoes: { kind: 'sandalia', color: '#6a4424', sole: '#2a1a10', accent: HUESO },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const CASTRO = {
  cavernicola: anda(CAVERNICOLA, 19, [92, 104], 36, dos([9, 4, 11], [4, 0, -11], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => garrote(S, 0, mece(f))),
  'nena-hueso': anda(NENA_HUESO, 18, [84, 96], 34, dos([10, 4, 8], [4, 1, -9], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => [...colita(S), ...huesoEnMano(S, mece(f))]),
  paleontologa: anda(PALEONTOLOGA, 17, [88, 100], 36, dos([10, 3, 9], [10, 2, -5], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => [...salacot(S), ...pincel(S, mece(f)), ...caracol(S)]),
  'nene-dino': anda(NENE_DINO, 17, [96, 96], 48, dos([9, 5, 9], [9, 5, -9], { mouth: 'abierta', browUp: 0.7 }, 0, [false, false]), (S, f) => disfraz(S, mece(f))),
  'senora-huevo': anda(SENORA_HUEVO, 15, [84, 100], 34, dos([11, 1, 6], [11, 1, -6], { mouth: 'sonrisa', browUp: 0.6 }, 0, [false, false]), (S, f) => huevo(S, mece(f))),
  inventor: anda(INVENTOR, 17, [88, 100], 34, dos([11, 2, 7], [11, 2, -7], { mouth: 'sonrisa', browUp: 0.6 }, -0.06, [false, false]), (S, f) => rueda(S, mece(f))),
};
Object.values(CASTRO).forEach(conParado);
