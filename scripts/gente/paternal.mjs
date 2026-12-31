// La gente que sólo anda por La Paternal, el barrio embrujado: la bruja de la escoba, el nene fantasma, el vampiro del jugo de tomate,
// la momia que se desenrolla, la adivina y el lobito. Todos inventados, y ninguno da miedo.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, NEGRO, HUESO] = ['#ecb83c', '#2f2a3a', '#fff6e0'];
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El sombrero de bruja, con la punta caída y su hebilla. */
export function puntudo(S, color = '#5a3a94', cinta = '#ff9a3a') {
  const H = S.head;
  const P = (k) => [-1 - 6.4 * k * k, 6 + 19 * k - 5 * k * k * k, 0];
  return [
    ball(H, [-0.4, 5.6, 0], [13.6, 1.5, 13], { color, skin: 0.4, g: 'ala', k: 0.8 }), ...Array.from({ length: 6 }, (_, k) => roll(H, P(k / 6), P((k + 1) / 6), 8 - k * 1.22, 6.8 - k * 1.22, { color, g: 'cono', k: 0.8, skin: 0.5 })),
    ring(joint(H, [-1, 8, 0], {}), [0, 0, 0], [7.8, 7.8], 1.5, { color: cinta, skin: 0.2 }), ...[-1, 1].flatMap((s) => [roll(H, [7, 6.6, s * 1.9], [6.6, 9.6, s * 1.9], 0.7, 0.7, { color: ORO, skin: 0, shine: 0.9 })]), roll(H, [6.6, 9.6, -1.9], [6.6, 9.6, 1.9], 0.7, 0.7, { color: ORO, skin: 0, shine: 0.9 }), roll(H, [7.1, 6.6, -1.9], [7.1, 6.6, 1.9], 0.7, 0.7, { color: ORO, skin: 0, shine: 0.9 }),
  ];
}
/** La escoba, que hoy va caminando porque está nublado. */
function escoba(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: -0.16 + 0.05 * sway, yaw: 0.4 });
  return [roll(F, [0, -12, 0], [0, 19, 0], 1, 1, { color: '#8a5a34', skin: 0.3 }), roll(F, [0, -22, 0], [0, -11, 0], 5, 2.4, { color: (x, y, z) => rgb(mod(Math.atan2(z, x) * 5, 1.6) < 0.5 ? '#c08a3a' : '#f0c868'), skin: 1 }), ring(joint(F, [0, -13, 0], {}), [0, 0, 0], [2.8, 2.8], 0.9, { color: '#e8432f', skin: 0.1 })];
}
/** La sábana del fantasma: le queda larga y se la prestó la abuela. */
function sabana(S, sway = 0) {
  const [H, C] = [S.head, S.chest];
  const tela = { color: '#fbfcff', g: 'sabana', k: 3, skin: 0.4 };
  const F = joint({ ...FLOOR, s: S.k, o: S.hip?.o ?? C.o }, [0, 0, 0], { yaw: 0.45 });
  return [
    ball(H, [-0.4, 1.6, 0], [10.2, 10.6, 10.2], tela), ball(C, [0, 5, 0], [9.6, 8.4, 9.8], tela), roll(C, [0, 2, 0], [-0.6 + 0.8 * sway, -13, 0], 9, 11, tela), ...Array.from({ length: 9 }, (_, k) => { const a = (k * TAU) / 9; return ball(C, [-0.6 + 0.8 * sway + 9 * Math.cos(a), -15 - (k % 2) * 1.6, 9 * Math.sin(a)], [3.6, 4, 3.6], tela); }),
    ...[1, -1].map((s) => ball(H, [9.2, 2.4, s * 3.4], [1.3, 2.4, 1.8], { color: NEGRO, skin: 0, shine: 0.4 })), ball(H, [9.8, -3, 0], [0.9, 1.6, 1.5], { color: '#4a4460', skin: 0 }), ...[1, -1].map((s) => ball(H, [8, -1.4, s * 6], [0.9, 1.4, 1.8], { color: '#ffb8cc', skin: 0 })), ball(F, [0, -400, 0], [0.1, 0.1, 0.1], { color: NEGRO }),
  ];
}
/** La canasta de caramelos con forma de calabaza. */
function calabaza(S, sway = 0) {
  const F = enMano(S, 0, [0.6, -6.4, 0], { lean: 0.1 * sway, yaw: 0.6 });
  return [...[0, 1, 2, 3, 4].map((k) => { const a = (k * TAU) / 5; return ball(F, [2 * Math.cos(a), 0, 2 * Math.sin(a)], [3.4, 4.2, 3.4], { color: '#ff9a3a', g: 'c', k: 0.5, skin: 0.3 }); }), ...[1, -1].map((s) => ball(F, [4.8, 1.2, s * 1.7], [0.7, 1, 0.9], { color: '#5a2a0a', skin: 0 })), roll(F, [5, -1.4, -1.8], [5, -1.4, 1.8], 0.6, 0.6, { color: '#5a2a0a', skin: 0 }), ...[[-1.4, 1], [1.4, -0.8], [0, 2]].map(([x, z], i) => ball(F, [x, 4.2, z], [1.4, 1.2, 1.4], { color: ['#e8432f', '#4fc0e0', '#ffe14d'][i], skin: 0, shine: 0.7 })), ...[1, -1].map((s) => roll(F, [0, 3, s * 3.4], [0, 7, s * 0.6], 0.5, 0.5, { color: NEGRO, skin: 0 }))];
}
/** La capa del vampiro, de cuello bien alto. */
function capa(S, sway = 0) {
  const F = joint(S.chest, [-4.6, 8.4, 0], { lean: -0.14 - 0.07 * sway });
  const P = (k, z) => [-1 - 5 * k - 0.8 * Math.sin(k * 3 + z), -22 * k, z * (5.4 + 5 * k)];
  return [
    ...[-1, -0.5, 0, 0.5, 1].flatMap((z) => Array.from({ length: 4 }, (_, k) => roll(F, P(k / 4, z), P((k + 1) / 4, z), 2 + k * 0.3, 2.3 + k * 0.3, { color: NEGRO, g: 'capa', k: 1.6, skin: 0.4 }))), ...[-1, 1].map((z) => roll(F, P(0.1, z * 1.14), P(1, z * 1.14), 1, 1.3, { color: '#c8323a', skin: 0.3 })),
    ...[1, -1].map((s) => roll(F, [2.4, 0, s * 5.6], [0.6, 8, s * 7.6], 2.2, 1, { color: '#c8323a', g: `cu${s}`, k: 0.6, skin: 0.3 })), roll(F, [-0.6, 0.6, -5], [-0.6, 0.6, 5], 1.8, 1.8, { color: '#c8323a', skin: 0.3 }), ball(S.chest, [6, 7.6, 0], [1.3, 1.5, 1.5], { color: ORO, skin: 0, shine: 1 }),
  ];
}
/** El jugo de tomate, con su pajita y su apio. */
function jugo(S) {
  const F = enMano(S, 0, [0.6, 1.8, 0], { yaw: 0.4, lean: 0.08 });
  return [roll(F, [0, -3, 0], [0, 3.4, 0], 2.6, 3.2, { color: '#e03a2a', skin: 0, shine: 0.9 }), roll(F, [0, 3.4, 0], [0, 4.6, 0], 3.3, 3.4, { color: '#e8f4fa', skin: 0, shine: 1 }), roll(F, [0.6, 3, 0.6], [-3, 11, 0.6], 0.6, 0.6, { color: '#ffffff', skin: 0 }), roll(F, [0.6, 3, -1.4], [2.4, 9.4, -1.8], 0.9, 1.1, { color: '#7ac85a', skin: 0.2 }), ball(F, [2.6, 10, -1.8], [1.9, 1.6, 1.6], { color: '#5aae44', skin: 0.6 })];
}
/** La cabeza vendada, con una punta que se va soltando. */
function vendas(S, sway = 0) {
  const H = S.head;
  const P = (k) => [-8 - 13 * k, 4 - 5 * k + 2.4 * Math.sin(k * 6 + sway), 2 * Math.sin(k * 4)];
  return [
    ball(H, [-0.6, 1.8, 0], [9, 9.6, 9], { color: (x, y) => rgb(mod(y + x * 0.22 + 40, 3.4) < 0.5 ? '#bca878' : mod(Math.floor((y + x * 0.22 + 40) / 3.4), 2) ? '#fbf2d8' : '#ecdeb8'), skin: 0.4, cut: (x, y, z) => (x > 3 && y > -2.6 && y < 4.6 && Math.abs(z) < 7.4 ? -1 : 1) }),
    ...Array.from({ length: 6 }, (_, k) => roll(H, P(k / 6), P((k + 1) / 6), 1.5, 1.5, { color: '#f4e8c4', g: 'suelta', k: 0.5, skin: 0.4 })),
  ];
}
/** El sarcófago de bolsillo: adentro lleva las llaves. */
function valijita(S, sway = 0) {
  const F = enMano(S, 0, [0, -8.4, 0], { lean: 0.08 * sway, yaw: 0.5 });
  return [roll(F, [0, -5, 0], [0, 3.4, 0], 3.4, 4.4, { color: (x, y) => rgb(mod(y + 20, 3.2) < 1.4 ? '#2f8ab0' : ORO), skin: 0.1, shine: 0.7 }), ball(F, [0, 5, 0], [3.4, 3, 3.4], { color: ORO, skin: 0, shine: 0.8 }), ...[1, -1].map((s) => ball(F, [3, 5.2, s * 1.3], [0.5, 0.6, 0.7], { color: NEGRO, skin: 0 })), ring(joint(F, [0, 8, 0], { lean: Math.PI / 2 }), [0, 0, 0], [1.8, 1.8], 0.5, { color: '#8a5a34', skin: 0 })];
}
/** La bola de cristal: muestra el pronóstico extendido. */
export function bolita(F) {
  return [ball(F, [0, 6, 0], [5.4, 5.4, 5.4], { color: (x, y, z) => { const k = 0.5 + 0.5 * Math.sin(x * 0.9 + y * 0.7 + Math.sin(z * 0.8) * 2); return rgb(k > 0.6 ? '#c8a4ff' : k > 0.3 ? '#8a7af0' : '#6a9af8'); }, skin: 0, shine: 1 }), ball(F, [3, 9, 2.4], [1.2, 1.2, 1], { color: '#ffffff', skin: 0, shine: 1 }), roll(F, [0, -0.4, 0], [0, 1.6, 0], 4, 3, { color: ORO, skin: 0, shine: 0.9 })];
}
/** El turbante de la adivina, con su piedra. */
function turbante(S) {
  const H = S.head;
  return [ball(H, [-1, 5.4, 0], [9.6, 6, 9.4], { color: '#2fa0a8', g: 't', k: 1, skin: 0.4, cut: (x, y) => y + 1.4 }), roll(H, [5.6, 4, -6], [5, 9, 5], 2.6, 2.6, { color: '#3fb8c0', g: 't', k: 0.6, skin: 0.3 }), roll(H, [5.6, 4, 6], [5, 9, -5], 2.6, 2.6, { color: '#3fb8c0', g: 't2', k: 0.6, skin: 0.3 }), ball(H, [8.4, 7.2, 0], [1.4, 1.9, 1.7], { color: '#e8432f', skin: 0, shine: 1 }), roll(H, [7, 9, 0], [4, 17, 0], 1, 1.9, { color: '#ff9ad0', skin: 0.7 }), ...[1, -1].map((s) => ring(joint(H, [0.6, -5.6, s * 8.4], { yaw: 0.3 }), [0, 0, 0], [1.8, 1.8], 0.5, { color: ORO, skin: 0, shine: 1 }))];
}
/** Las orejas, el hocico y la cola del lobito. */
function lobo(S, sway = 0) {
  const [H, C] = [S.head, S.chest];
  const pelo = '#9a7250';
  return [
    ...[1, -1].flatMap((s) => [roll(H, [-0.6, 7, s * 4.6], [-0.4, 14.4, s * 6.6], 3.2, 0.7, { color: pelo, skin: 0.6 }), roll(H, [1.4, 8, s * 4.8], [1, 12.4, s * 6.2], 1.7, 0.4, { color: '#f0b8a0', skin: 0.2 })]), ball(H, [7.6, -2.4, 0], [4.4, 3.1, 4], { color: '#e8cba4', skin: 0.4 }), ball(H, [11.6, -1, 0], [1.4, 1.2, 1.7], { color: NEGRO, skin: 0, shine: 0.8 }), ...[1, -1].map((s) => roll(H, [10, -4, s * 1.6], [10.2, -6, s * 1.6], 0.7, 0.3, { color: '#ffffff', skin: 0 })), ...[1, -1].map((s) => ball(H, [0.6, -3.4, s * 7.4], [3.4, 4, 2], { color: pelo, skin: 0.9 })),
    ...Array.from({ length: 5 }, (_, k) => { const P = (q) => [-5 - 11 * q, -6 + 9 * q * q + 2 * sway * q, 0]; return roll(C, P(k / 5), P((k + 1) / 5), 1.8 + Math.sin((k / 5) * 3) * 1.6, 1.8 + Math.sin(((k + 1) / 5) * 3) * 1.6, { color: k > 3 ? '#e8cba4' : pelo, g: 'cola', k: 0.8, skin: 0.9 }); }),
  ];
}
/** El globito con forma de luna, para no extrañar. */
function lunita(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { yaw: 0.4 });
  const M = [-3 + 2 * sway, 27, 0];
  return [roll(F, [0, 0, 0], add(M, [0, -6, 0]), 0.35, 0.35, { color: HUESO, skin: 0 }), ball(F, M, [6.4, 6.4, 5], { color: '#ffe88a', skin: 0.2, shine: 0.6 }), ...[[4.4, 2, 2.4, 1.5], [5, -2, 1, 1.1], [2, 3.4, 3.8, 1.1]].map(([x, y, z, r]) => ball(F, add(M, [x, y, z]), [r, r, r], { color: '#e8c860', skin: 0.1 }))];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La bruja: buenísima vecina, pésima cocinera. */
export const BRUJA = {
  k: 1.02, skin: '#9ad478', cheeks: 2,
  hair: { style: 'melena', color: '#f0883a' }, brows: { color: '#b85a18', r: 1.1, y: 4 }, lashes: true, lips: '#8a3f9a', nose: { r: 2.7 }, body: { bust: 0.7, wide: 1.02 },
  top: { kind: 'vestido', color: '#5a3a94', sleeve: 'larga', long: 13, trim: '#ff9a3a', cuff: '#ff9a3a' },
  bottom: { kind: 'calza', color: '#8ae05a' }, shoes: { kind: 'zapato', color: '#2f2a3a', sole: '#18141f', accent: ORO },
};
const FANTASMA = {
  k: 0.82, skin: '#f4c8a8', cheeks: 2,
  hair: { style: 'corto', color: '#7a4a24' }, brows: { color: '#7a4a24', r: 0.8, y: 4 }, nose: { r: 1.2 }, body: { wide: 0.9 },
  top: { kind: 'remera', color: '#fbfcff', sleeve: 'larga', long: 6, trim: '#fbfcff', cuff: '#fbfcff' },
  bottom: { kind: 'largo', color: '#3f6ab0' }, shoes: { kind: 'zapatilla', color: '#e8432f', sole: '#ffffff', accent: '#ffffff' },
};
const VAMPIRO = {
  k: 1.08, skin: '#e8dcec', cheeks: 1.2,
  hair: { style: 'corto', color: '#1f1a28' }, brows: { color: '#1f1a28', r: 1.3, y: 4.4 }, nose: { r: 2.1 }, body: { wide: 0.98 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 4, trim: '#c8323a', cuff: '#ffffff' },
  bottom: { kind: 'largo', color: '#3a3452' }, shoes: { kind: 'zapato', color: '#1f1a28', sole: '#0f0c14', accent: '#c8323a' },
};
const tiras = (x, y) => rgb(mod(y + x * 0.24 + 40, 3.6) < 0.5 ? '#bca878' : mod(Math.floor((y + x * 0.24 + 40) / 3.6), 2) ? '#fbf2d8' : '#ecdeb8');
const MOMIA = {
  k: 1.02, skin: '#c89a78', cheeks: 1.4,
  hair: { style: 'corto', color: '#ecdeb8' }, brows: { color: '#8a6a4a', r: 0.9, y: 3.6 }, nose: { r: 1.6 }, body: { wide: 1.06 },
  top: { kind: 'remera', color: '#f4e8c8', sleeve: 'larga', long: 5, trim: '#dccba0', cuff: '#dccba0', paint: tiras, sleevePaint: tiras },
  bottom: { kind: 'largo', color: '#ecdeb8' }, shoes: { kind: 'pantufla', color: '#2fa0b0', sole: '#1a6470', accent: ORO },
};
const ADIVINA = {
  k: 1, skin: '#b87a50', cheeks: 2,
  hair: { style: 'melena', color: '#2a1a24' }, brows: { color: '#2a1a24', r: 1, y: 3.6 }, lashes: true, lips: '#d8405a', nose: { r: 1.9 }, body: { bust: 0.9, wide: 1.12 },
  top: { kind: 'camisa', color: '#c83f8a', sleeve: 'larga', long: 6, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#6a3fa0' }, shoes: { kind: 'sandalia', color: ORO, sole: '#8a5a24' },
};
const LOBITO = {
  k: 0.9, skin: '#b48a62', cheeks: 1.8,
  hair: { style: 'corto', color: '#9a7250' }, brows: { color: '#5a3a20', r: 1.3, y: 4 }, nose: { r: 1 }, body: { wide: 1 },
  top: { kind: 'remera', color: '#e8603a', sleeve: 'corta', long: 5, trim: '#ffe08a', cuff: '#ffe08a' },
  bottom: { kind: 'corto', color: '#3f5a9a' }, shoes: { kind: 'zapatilla', color: '#4fae6a', sole: '#ffffff', accent: '#ffffff' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const PATERNAL = {
  bruja: anda(BRUJA, 17, [84, 100], 34, dos([10, 5, 9], [2, 4, -10], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => [...puntudo(S), ...escoba(S, mece(f))]),
  fantasma: anda(FANTASMA, 18, [70, 78], 32, dos([11, 7, 8], [10, 10, -8], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => [...sabana(S, mece(f)), ...calabaza(S, mece(f))]),
  vampiro: anda(VAMPIRO, 18, [84, 92], 36, dos([10, 9.6, 6], [2, 4, -10], { mouth: 'sonrisa', brows: 0.3 }), (S, f) => [...capa(S, mece(f)), ...jugo(S)]),
  momia: anda(MOMIA, 14, [84, 88], 38, dos([5, 3, 9], [12, 14, -8], { mouth: 'sonrisa', browUp: 0.4 }, 0, [true, false]), (S, f) => [...vendas(S, mece(f)), ...valijita(S, mece(f))]),
  adivina: anda(ADIVINA, 16, [80, 94], 32, dos([10.4, 7.4, 5], [10.4, 7.4, -5], { mouth: 'o', browUp: 0.7 }, 0, [false, false]), (S) => [...turbante(S), ...bolita(enMano(S, 0, [1.4, 0.6, -4.6], { yaw: 0.45 }))]),
  lobito: anda(LOBITO, 18, [80, 100], 36, dos([7, 12, 9], [2, 4, -9], { mouth: 'sonrisa', browUp: 0.6 }), (S, f) => [...lobo(S, mece(f)), ...lunita(S, mece(f))]),
};
Object.values(PATERNAL).forEach(conParado);
