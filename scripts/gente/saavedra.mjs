// La gente que sólo anda por Saavedra: la de las pelotas, el árbitro, el malabarista, la basquetbolista, el chupetinero y
// el de la radio. Todos inventados.
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, FLOOR, joint, rgb, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO, NEGRO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Una pelota: el color y las manchas o rayas que se le ven de este lado. */
const bola = (F, p, r, color, marcas = []) => [ball(F, p, [r, r, r], { color, skin: 0.1, shine: 0.6 }), ...marcas.map(([y, x, k, c]) => ball(F, add(p, [x * r, y * r, Math.sqrt(Math.max(0, 0.86 - x * x - y * y)) * r]), [r * k, r * k, r * 0.16], { color: c, skin: 0 }))];
const GAJOS = [[0, 0, 0.34, NEGRO], [0.66, 0.1, 0.24, NEGRO], [-0.62, 0.3, 0.24, NEGRO], [0.1, -0.7, 0.24, NEGRO], [0.12, 0.76, 0.2, NEGRO]];
/** La red llena de pelotas, al hombro. */
export function redDePelotas(S, sway = 0) {
  const F = enMano(S, 1, [-1, -7, -1], { lean: 0.08 * sway });
  return [...bola(F, [0, 0, 3], 5.4, '#fffdf4', GAJOS), ...bola(F, [-6, 5, 0], 4.8, '#f08a3a', [[0, 0, 0.12, NEGRO], [0.4, 0, 0.1, NEGRO], [-0.4, 0, 0.1, NEGRO]]), ...bola(F, [5, 6, 0], 4.2, '#e8432f', [[0, 0, 0.36, BLANCO]]), ...bola(F, [-1, 9, 1], 3.6, '#c8e83a'), ...bola(F, [-6, -4, -1], 4, '#8a5fc0', [[0, 0, 0.36, '#ffe14d']]), ...[-6, 0, 6].map((x) => roll(F, [x, 10, 2], [1, 16, 1], 0.5, 0.5, { color: BLANCO, skin: 0 }))];
}
export const enLaMano = (S, sway = 0) => bola(enMano(S, 0, [2, 5, 0], { lean: 0.1 * sway }), [0, 0, 0], 5.2, '#fffdf4', GAJOS);
/** El silbato y la tarjeta amarilla en alto. */
function tarjeta(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 5, 0], { lean: 0.1 * sway });
  const G = enMano(S, 1, [1, 1, 0], {});
  return [block(F, [0, 0, 0], [2.9, 4, 0.5], 0.4, { color: '#ffe02a', skin: 0, shine: 0.4 }), ball(G, [0, 0, 0], [2.2, 2.2, 1.5], { color: PLATA, skin: 0, shine: 0.9 }), block(G, [2.4, 1, 0], [2, 0.8, 1], 0.3, { color: PLATA, skin: 0, shine: 0.9 })];
}
/** Tres pelotitas que nunca se caen. */
function malabares(S, f) {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [8, 4, -4]) }, [0, 0, 0]);
  return [ROJO, '#3fa0e0', '#ffcf3a', '#4fae6a'].flatMap((color, k) => { const a = ((f.t ?? 0) + k / 4) * TAU; return bola(F, [5 + 7 * Math.cos(a), 11 + 11 * Math.sin(a), 0], 3, color, [[0, 0, 0.34, BLANCO]]); });
}
/** La pelota anaranjada, girando en un dedo. */
const giradora = (S, sway = 0) => bola(enMano(S, 0, [0.6, 8, 0], { lean: 0.3 * sway }), [0, 0, 0], 5.6, '#f08a3a', [[0, -0.8, 0.12, NEGRO], [0, -0.4, 0.12, NEGRO], [0, 0, 0.12, NEGRO], [0, 0.4, 0.12, NEGRO], [0, 0.8, 0.12, NEGRO], [0.5, 0, 0.12, NEGRO], [-0.5, 0, 0.12, NEGRO]]);
/** El palo con chupetines clavados. */
function chupetinero(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.06 * sway });
  return [roll(F, [0, -12, 0], [0, 26, 0], 0.9, 0.9, { color: '#a8683a', skin: 0.2 }), roll(F, [0, 25, 0], [0, 38, 0], 3.2, 3.2, { color: '#f0c070', skin: 0.4 }), ...Array.from({ length: 9 }, (_, k) => { const [y, a] = [27 + (k % 3) * 5, (k * 2.1) % 3.4 - 1.7]; const p = [8 * Math.sin(a), y + 2, 6 * Math.cos(a)]; const c = [ROJO, '#3fa0e0', '#ffcf3a', '#4fae6a', '#e8567a'][k % 5]; return [roll(F, [0, y, 0], p, 0.4, 0.4, { color: BLANCO, skin: 0 }), ball(F, p, [2.8, 2.8, 1.1], { color: c, skin: 0, shine: 0.9 }), ball(F, add(p, [0, 0, 0.8]), [1.3, 1.3, 0.6], { color: BLANCO, skin: 0 })]; }).flat()];
}
/** La radio a pilas, pegada a la oreja. */
function radio(S, sway = 0) {
  const F = enMano(S, 0, [0, 2, 1], { lean: 0.05 * sway });
  return [block(F, [0, 0, 0], [5, 3.6, 1.8], 0.8, { color: '#3f8a9a', skin: 0.1, shine: 0.5 }), ball(F, [-1.8, -0.2, 1.7], [2.2, 2.2, 0.6], { color: NEGRO, skin: 0 }), ball(F, [2.8, 1, 1.7], [1.1, 1.1, 0.7], { color: ORO, skin: 0 }), block(F, [2.8, -1.6, 1.7], [1.4, 0.6, 0.4], 0.2, { color: '#fff0c0', skin: 0 }), roll(F, [3.6, 3, 0], [8, 13, 0], 0.4, 0.3, { color: PLATA, skin: 0, shine: 0.9 })];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La de las pelotas: buzo de lana, rodilleras y paciencia. */
export const PELOTERA = {
  k: 1, skin: '#e8b088', cheeks: 1.8,
  hair: { style: 'rodete', color: '#8a3a24' }, brows: { color: '#8a3a24', r: 0.7, y: 3.9 }, lashes: true, lips: '#d8425a', nose: { r: 1.6 }, hat: { style: 'vincha', color: '#ffcf3a' }, body: { bust: 0.7, wide: 1.06 },
  top: { kind: 'remera', color: '#3fae6a', sleeve: 'larga', long: 2.4, trim: BLANCO, cuff: BLANCO, paint: (x, y) => (y > 4 && y < 6.6 ? rgb('#ffffff') : rgb('#3fae6a')), sleevePaint: () => rgb('#3fae6a') },
  bottom: { kind: 'corto', color: '#2f4a7a' }, shoes: { kind: 'zapatilla', color: '#e8432f', sole: BLANCO, accent: BLANCO },
};
/** El árbitro, que cobra hasta los estornudos. */
const ARBITRO = {
  k: 1.03, skin: '#d8986a', cheeks: 1.3,
  hair: { style: 'corto', color: '#3a3038' }, brows: { color: '#3a3038', r: 0.95, y: 3.9 }, nose: { r: 1.8 }, body: { wide: 1.08 },
  top: { kind: 'remera', color: '#ffe02a', sleeve: 'corta', long: 2, trim: NEGRO, cuff: NEGRO, paint: (x, y, z) => (x > 0 && Math.abs(z - 4) < 2 && y > 4 && y < 8 ? rgb('#24202c') : rgb('#ffe02a')), sleevePaint: () => rgb('#ffe02a') },
  bottom: { kind: 'corto', color: '#24202c' }, shoes: { kind: 'zapatilla', color: '#24202c', sole: BLANCO, accent: BLANCO },
};
/** El malabarista del semáforo, con un pantalón de cada color. */
const MALABARISTA = {
  k: 1.02, skin: '#a86a46', cheeks: 1.5,
  hair: { style: 'melena', color: '#2a1a18' }, brows: { color: '#2a1a18', r: 0.75, y: 4 }, nose: { r: 1.9, color: '#e8432f' }, hat: { style: 'gorra', color: '#8a5fc0' }, body: { wide: 1 },
  top: { kind: 'remera', color: '#ff8a3a', sleeve: 'larga', long: 2, trim: '#8a5fc0', cuff: '#8a5fc0', paint: (x, y, z) => rgb(((Math.floor((z + 24) / 2.6) % 2) + 2) % 2 ? '#ff8a3a' : '#ffe14d'), sleevePaint: (x, y) => rgb(((Math.floor(y / 2.6) % 2) + 2) % 2 ? '#ff8a3a' : '#ffe14d') },
  bottom: { kind: 'largo', color: '#8a5fc0' }, shoes: { kind: 'zapato', color: '#e8432f', sole: '#8a2a1a' },
};
/** La basquetbolista: alta, y encima con rodete. */
const BASQUETBOLISTA = {
  k: 1.1, skin: '#7a4a34', cheeks: 1.4,
  hair: { style: 'rodete', color: '#1f1618' }, brows: { color: '#1f1618', r: 0.7, y: 4 }, lashes: true, lips: '#a83a4a', nose: { r: 1.6 }, hat: { style: 'vincha', color: BLANCO }, body: { bust: 0.6, wide: 0.98 },
  top: { kind: 'remera', color: '#3f6ad0', sleeve: 'corta', long: 2.4, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => (x > 0 && Math.abs(z) < 0.8 && y > 1.6 && y < 8 ? rgb('#ffffff') : rgb('#3f6ad0')), sleevePaint: () => rgb('#3f6ad0') },
  bottom: { kind: 'corto', color: '#3f6ad0' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#e8432f', accent: '#3f6ad0' },
};
/** El chupetinero, de guardapolvo a rayas. */
const CHUPETINERO = {
  k: 1.01, skin: '#f4c8a4', cheeks: 2,
  hair: { style: 'corto', color: '#d8d4d8' }, brows: { color: '#c8c4c8', r: 0.95, y: 4 }, nose: { r: 1.9 }, hat: { style: 'gorra', color: '#e8567a' }, body: { wide: 1.14 },
  top: { kind: 'camisa', color: '#ffb0c8', sleeve: 'larga', long: 7, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => rgb(((Math.floor((z + 24) / 2.2) % 2) + 2) % 2 ? '#ff9ab8' : '#ffffff'), sleevePaint: () => rgb('#ff9ab8') },
  bottom: { kind: 'largo', color: '#5a5a7a' }, shoes: { kind: 'zapato', color: '#4a2f24', sole: '#2a1c18' },
};
/** El de la radio: si grita, fue gol. */
const RADIOESCUCHA = {
  k: 0.99, skin: '#e0a47c', cheeks: 1.6,
  hair: { style: 'corto', color: '#8a8088' }, brows: { color: '#6a6068', r: 0.95, y: 4 }, glasses: { color: '#2b2730' }, nose: { r: 2 }, body: { wide: 1.12 },
  top: { kind: 'camisa', color: '#a8583a', sleeve: 'larga', long: 3, trim: '#7a3a24', cuff: '#7a3a24', paint: (x, y, z) => { const [a, b] = [((y + 24) % 5) - 2.5, ((z + 25) % 5) - 2.5]; return rgb(Math.abs(a) + Math.abs(b) < 1.8 ? '#ffd88a' : '#a8583a'); }, sleevePaint: () => rgb('#a8583a') },
  bottom: { kind: 'largo', color: '#6a5a4a' }, shoes: { kind: 'zapato', color: '#3a2a24', sole: '#1f1614' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const SAAVEDRA = {
  pelotera: anda(PELOTERA, 20, [72, 78], 32, dos([11, 8, 7], [-3, 6, -9], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => [...redDePelotas(S, mece(f)), ...enLaMano(S, mece(f))]),
  arbitro: anda(ARBITRO, 21, [70, 88], 27, dos([14.5, 17, 7], [9, 9, -4], { mouth: 'grito', brows: 0.7 }), (S, f) => tarjeta(S, mece(f))),
  malabarista: anda(MALABARISTA, 20, [86, 96], 28, dos([11, 7, 6], [11, 7, -4], { mouth: 'abierta', browUp: 0.6 }, -0.1), malabares),
  basquetbolista: anda(BASQUETBOLISTA, 23, [72, 100], 28, dos([14.5, 12, 7], [3, 3, -8], { mouth: 'sonrisa', browUp: 0.5 }, -0.1), (S, f) => giradora(S, mece(f))),
  chupetinero: anda(CHUPETINERO, 18, [78, 104], 28, dos([15, 7, 6], [3, 3, -8], { mouth: 'sonrisa', browUp: 0.4 }), (S, f) => chupetinero(S, mece(f))),
  radioescucha: anda(RADIOESCUCHA, 17, [64, 84], 27, dos([-3, 19, 8.4], [3, 2, -8], { mouth: 'abierta', browUp: 0.7 }), (S, f) => radio(S, mece(f))),
};
Object.values(SAAVEDRA).forEach(conParado);
