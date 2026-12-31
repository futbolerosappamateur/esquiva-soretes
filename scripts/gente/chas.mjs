// La gente que sólo anda por Parque Chas: el que se perdió con su mapa, la exploradora, la del aro, el rosquillero, la de la valija y
// la de la barredora. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const ORO = '#e8b84a';
const mod = (a, b) => ((a % b) + b) % b;
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El mapa, desplegado y al revés: calles redondas por donde se mire. */
export function mapa(S, sway = 0) {
  const F = enMano(S, 0, [1.4, 2, -5], { yaw: 0.55, lean: 0.2 + 0.05 * sway });
  const dibujo = (x, y, z) => { const r = Math.hypot(x, y - 0.4); return rgb(z < 0 ? '#e8dcc0' : r < 1.5 ? '#6fbe4c' : mod(r, 2.6) < 0.8 ? '#e8567a' : Math.abs(x + y * 0.4) < 0.4 ? '#3f8fc0' : '#fff6da'); };
  return [block(F, [0, 0, 0], [9.6, 6.8, 0.5], 0.4, { color: dibujo, skin: 0.1 }), ...[-3.2, 3.2].map((x) => roll(F, [x, -6.6, 0.5], [x, 6.6, 0.5], 0.28, 0.28, { color: '#d8c8a0', skin: 0 }))];
}
/** La brújula grande, con la aguja que no se decide. */
function compas(S, sway = 0) {
  const F = enMano(S, 0, [2.2, 2.6, 0], { yaw: 0.45, lean: 0.15 });
  const g = 0.8 + 0.7 * sway;
  const P = (r, a, z = 0) => [r * Math.cos(a), r * Math.sin(a), z];
  return [ball(F, [0, 0, 0], [6, 6, 1.6], { color: '#fff6e0', skin: 0, shine: 0.6 }), ...Array.from({ length: 18 }, (_, k) => roll(F, P(6, (k * TAU) / 18), P(6, ((k + 1) * TAU) / 18), 1.2, 1.2, { color: ORO, skin: 0, shine: 0.9 })), roll(F, P(0, 0, 2), P(4.6, g, 1.4), 1, 0.4, { color: '#e8432f', skin: 0 }), roll(F, P(0, 0, 2), P(4.6, g + Math.PI, 1.4), 1, 0.4, { color: '#3f6ab0', skin: 0 }), ball(F, [0, 0, 2.2], [1, 1, 0.8], { color: ORO, skin: 0, shine: 0.9 }), ball(F, [0, 8.4, 0], [1.6, 1.6, 1], { color: ORO, skin: 0, shine: 0.9 })];
}
/** El aro, que da vueltas a la cintura. */
function aro(S, f) {
  const a = (f.t ?? 0) * TAU;
  const F = joint(S.pelvis, [1.6 * Math.cos(a), 4.6, 1.6 * Math.sin(a)], { lean: 0.12 * Math.sin(a) });
  const P = (k) => [11.4 * Math.cos((k * TAU) / 28), 0, 11.4 * Math.sin((k * TAU) / 28)];
  return Array.from({ length: 28 }, (_, k) => roll(F, P(k), P(k + 1), 1.15, 1.15, { color: Math.floor(k / 2) % 2 ? '#ffcf3a' : '#e8567a', skin: 0, shine: 0.7 }));
}
/** El palo de las rosquillas, para el que tiene hambre y para el que no. */
function rosquillas(S, sway = 0) {
  const F = enMano(S, 0, [0.6, 0, 0], { lean: 0.3 + 0.05 * sway });
  const colores = ['#ff8ab4', '#8a4a2a', '#fff0d0', '#8ad0c8'];
  return [roll(F, [0, -10, 0], [0, 25, 0], 0.9, 0.9, { color: '#a8683a', skin: 0.3 }), ball(F, [0, 25.6, 0], [1.6, 1.6, 1.6], { color: ORO, skin: 0, shine: 0.8 }), ...colores.flatMap((col, i) => [ring(F, [0, 7 + i * 4.6, 0], [3.4, 3.4], 2.3, { color: '#e0a050', skin: 0.3 }), ring(F, [0, 8.2 + i * 4.6, 0], [3.4, 3.4], 1.9, { color: col, skin: 0.1, shine: 0.8 })])];
}
/** La valija de cuero, con sus calcos. */
function valija(S, sway = 0) {
  const F = enMano(S, 0, [0, -8.4, 0], { lean: 0.1 * sway });
  const cuero = (x, y, z) => { const c = (a, b, r) => Math.hypot(x - a, y - b) < r; return rgb(z > 0 && c(-3.4, 1.4, 1.8) ? '#ffcf3a' : z > 0 && c(3, -1.6, 2) ? '#3f8fc0' : z > 0 && c(3.6, 2.8, 1.3) ? '#e8432f' : Math.abs(Math.abs(x) - 6.2) < 0.8 ? '#6a3a1c' : '#c87a3a'); };
  return [block(F, [0, 0, 0], [8, 5.4, 2.6], 1.4, { color: cuero, skin: 0.3, shine: 0.3 }), roll(F, [-2.4, 5.4, 0], [-2, 8.2, 0], 0.7, 0.7, { color: '#6a3a1c', skin: 0 }), roll(F, [-2, 8.2, 0], [2, 8.2, 0], 0.8, 0.8, { color: '#6a3a1c', skin: 0 }), roll(F, [2, 8.2, 0], [2.4, 5.4, 0], 0.7, 0.7, { color: '#6a3a1c', skin: 0 }), ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => ball(F, [a * 7.2, b * 4.6, 0], [1.6, 1.6, 2.9], { color: ORO, skin: 0, shine: 0.9 }))];
}
/** El escobillón de las cerdas verdes. */
export function escobillon(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { yaw: 1.1, lean: 0.1 + 0.05 * sway });
  return [roll(F, [0, -9.4, 0], [0, 17, 0], 0.9, 0.9, { color: '#ffcf3a', skin: 0.1, shine: 0.4 }), block(F, [0, -10, 0], [2, 1.2, 5.6], 0.8, { color: '#3f6ab0', skin: 0.1, shine: 0.4 }), ...[-4.4, -2.2, 0, 2.2, 4.4].map((z) => roll(F, [0, -11, z], [0.5, -14, z * 1.12], 1.3, 1.5, { color: '#6fd06a', skin: 0.5 }))];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El perdido: salió a comprar pan en marzo. */
export const PERDIDO = {
  k: 1.04, skin: '#f4c8a4', cheeks: 1.8,
  hair: { style: 'corto', color: '#c8783a' }, brows: { color: '#a85a24', r: 1.1, y: 4.2 }, nose: { r: 2.3 }, glasses: { color: '#3a3444' }, hat: { style: 'plato', color: '#e8d8a8' }, body: { wide: 1.06 },
  top: { kind: 'camisa', color: '#ffcf3a', sleeve: 'corta', long: 5, trim: '#e8703a', cuff: '#e8703a', paint: (x, y, z) => { const [p, q] = [mod(y + 24, 7) - 3.5, mod(z + 24, 7) - 3.5]; const r = Math.hypot(p, q); return rgb(r < 1 ? '#fff6da' : r < 2.6 ? '#3fa8a0' : '#ffcf3a'); }, sleevePaint: () => rgb('#ffcf3a') },
  bottom: { kind: 'corto', color: '#7a8a5a' }, shoes: { kind: 'sandalia', color: '#8a5a34', sole: '#5a3418' }, socks: { color: '#ffffff' },
};
const EXPLORADORA = {
  k: 0.98, skin: '#8a5438', cheeks: 1.6,
  hair: { style: 'rulos', color: '#241a1c' }, brows: { color: '#241a1c', r: 0.9, y: 4 }, lashes: true, nose: { r: 1.8 }, hat: { style: 'ala', color: '#b8a070' }, body: { bust: 0.7, wide: 1.02 },
  top: { kind: 'camisa', color: '#c8b078', sleeve: 'corta', long: 5, trim: '#7a6a3a', cuff: '#7a6a3a', paint: (x, y, z) => rgb(x > 0 && Math.abs(Math.abs(z) - 3) < 1.6 && Math.abs(y - 7) < 1.6 ? '#a08a50' : Math.abs(z + y * 0.5 - 4) < 0.8 ? '#e8432f' : '#c8b078'), sleevePaint: () => rgb('#c8b078') },
  bottom: { kind: 'corto', color: '#7a6a3a' }, shoes: { kind: 'zapato', color: '#7a4a24', sole: '#3f2414', accent: '#ffcf3a' }, socks: { color: '#e8432f' },
};
const ARERA = {
  k: 0.94, skin: '#f8d0b0', cheeks: 2.2,
  hair: { style: 'colita', color: '#ffb03a' }, brows: { color: '#c87a1a', r: 0.9, y: 4 }, lashes: true, lips: '#e8567a', nose: { r: 1.6 }, hat: { style: 'vincha', color: '#4fd0b0' }, body: { bust: 0.6 },
  top: { kind: 'musculosa', color: '#8a5fc0', long: 3, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'calza', color: '#3fa8a0' }, shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#e8567a', accent: '#8a5fc0' },
};
const ROSQUILLERO = {
  k: 1.06, skin: '#d8a07a', cheeks: 2,
  hair: { style: 'corto', color: '#3a2418' }, brows: { color: '#3a2418', r: 1.3, y: 4 }, nose: { r: 2.4 }, hat: { style: 'gorra', color: '#ff8ab4' }, body: { wide: 1.24 },
  top: { kind: 'remera', color: '#fff6f0', sleeve: 'corta', long: 6, trim: '#ff8ab4', cuff: '#ff8ab4', paint: (x, y, z) => { const r = Math.hypot(y - 7, z); return rgb(x > 0 && r > 1.4 && r < 4 ? '#ff8ab4' : x > 0 && r < 4.8 && r >= 4 ? '#e0a050' : '#fff6f0'); }, sleevePaint: () => rgb('#fff6f0') },
  bottom: { kind: 'largo', color: '#8a4a6a' }, shoes: { kind: 'zapato', color: '#5a2c44', sole: '#2f1420' },
};
const VALIJERA = {
  k: 1, skin: '#f0c4a0', cheeks: 1.8,
  hair: { style: 'melena', color: '#7a3020' }, brows: { color: '#7a3020', r: 0.9, y: 4 }, lashes: true, lips: '#c8324a', nose: { r: 1.7 }, hat: { style: 'boina', color: '#e8432f' }, body: { bust: 0.9, wide: 1.02 },
  top: { kind: 'campera', color: '#3f6ab0', sleeve: 'larga', long: 8, trim: '#ffcf3a', cuff: '#ffcf3a' },
  bottom: { kind: 'largo', color: '#f0e0c0' }, shoes: { kind: 'zapato', color: '#e8432f', sole: '#8a1f14', accent: '#ffcf3a' },
};
/** La de la barredora: conoce todas las calles, pero sólo girando a la derecha. */
export const BARREDORISTA = {
  k: 1, skin: '#c88a60', cheeks: 1.9,
  hair: { style: 'rodete', color: '#2a1c1c' }, brows: { color: '#2a1c1c', r: 0.9, y: 4 }, lashes: true, nose: { r: 1.8 }, hat: { style: 'gorra', color: '#4fae6a' }, body: { bust: 0.8, wide: 1.08 },
  top: { kind: 'campera', color: '#ff8a2a', sleeve: 'larga', long: 6, trim: '#ffe86a', cuff: '#ffe86a', paint: (x, y) => rgb(Math.abs(y - 4) < 1.1 ? '#fff6a0' : '#ff8a2a'), sleevePaint: () => rgb('#ff8a2a') },
  bottom: { kind: 'largo', color: '#3f5a8a' }, shoes: { kind: 'zapato', color: '#4a3a34', sole: '#241a18', accent: '#ffcf3a' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0, grips = [true, true]) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips, face, head: { ...p.head, lean } });

export const CHAS = {
  perdido: anda(PERDIDO, 16, [80, 82], 28, dos([11, 9, 6], [11, 9, -5], { mouth: 'o', browUp: 0.9 }, 0.1), (S, f) => mapa(S, mece(f))),
  exploradora: anda(EXPLORADORA, 19, [74, 82], 28, dos([13, 9, 6], [2, 4, -9], { mouth: 'sonrisa', browUp: 0.7 }, 0.06), (S, f) => compas(S, mece(f))),
  arera: anda(ARERA, 17, [76, 82], 30, dos([3, 19, 11], [3, 19, -11], { mouth: 'abierta', browUp: 0.7 }, 0, [false, false]), (S, f) => aro(S, f)),
  rosquillero: anda(ROSQUILLERO, 16, [78, 96], 28, dos([13, 6, 7], [2, 3, -9], { mouth: 'sonrisa', browUp: 0.5 }), (S, f) => rosquillas(S, mece(f))),
  valijera: anda(VALIJERA, 20, [78, 82], 28, dos([3, 1, 10], [2, 4, -9], { mouth: 'recta', browUp: 0.6 }), (S, f) => valija(S, mece(f))),
  barredorista: anda(BARREDORISTA, 18, [76, 88], 28, dos([11, 7, 7], [2, 4, -9], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => escobillon(S, mece(f))),
};
Object.values(CHAS).forEach(conParado);
