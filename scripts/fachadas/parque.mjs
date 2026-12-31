// Las casas de Villa del Parque, el barrio de los bichos: la vaquita, la oruga, el abejorro, el bicho bolita, el hormiguero,
// la luciérnaga, el grillo y el escarabajo; los negocios para bichos y para quien los mira, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni personajes de nadie, ni edificios copiados.
import { both, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, ROJO] = ['#e8b040', '#2b2730', '#ffffff', '#fff3d4', '#e8432f'];
const PASTO = ['#6fc04a', '#4f9f3a', '#8ad860'];
export const mod = (a, b) => ((a % b) + b) % b;
/** Una carita de ojos grandes, siempre curiosa. */
export const ojos = (x, u, d, r, tall, i) => [-1, 1].flatMap((k) => [pieza(blob(x + k * d, u - r * 0.1, r * 0.48, r * 0.6), NEGRO, tall + 5), pieza(blob(x + k * d - r * 0.16, u + r * 0.24, r * 0.17), BLANCO, tall + 8), liso(blob(x + k * d, u, r, r * 1.1), BLANCO, tall, 47800 + i + k, { bevel: r * 0.4 })]);
export const sonrisa = (x, u, w, col, tall, r = 1.6) => pieza(curva([[x - w, u + w * 0.22], [x - w * 0.5, u - w * 0.06], [x, u - w * 0.16], [x + w * 0.5, u - w * 0.06], [x + w, u + w * 0.22]], r), col, tall);
export const cachetes = (x, u, d, col, tall, i) => [-1, 1].map((k) => liso(blob(x + k * d, u, 6.4, 4.2), col, tall, 47820 + i + k, { bevel: 2 }));
/** Un moño de dos vueltas. */
export const mono = (x, u, s, col, tall, i) => [liso(blob(x, u, 5 * s, 4.6 * s), col, tall + 4, 47900 + i, { bevel: 2 * s, shine: 0.6 }), ...[-1, 1].map((d) => liso(ring(blob(x + d * 12 * s, u + 3 * s, 11 * s, 7.6 * s), blob(x + d * 13 * s, u + 3 * s, 5 * s, 2.6 * s)), col, tall, 47903 + i + d, { bevel: 2.6 * s, shine: 0.6, cast: 4 })), ...[-1, 1].map((d) => liso(pts([x, u], [x + d * 15 * s, u - 13 * s], [x + d * 8 * s, u - 15 * s]), col, tall - 2, 47906 + i + d, { bevel: 1.6 * s }))];

/** Dos antenas con su bolita. */
const antenas = (x, u, dx, du, r, col, tall, i, punta = col) => [-1, 1].flatMap((k) => [liso(blob(x + k * dx, u + du, r * 2), punta, tall + 3, 47940 + i + k, { bevel: r, shine: 0.6 }), pieza(curva([[x + k * dx * 0.3, u], [x + k * dx * 0.5, u + du * 0.62], [x + k * dx, u + du]], r), col, tall)]);
/** Lo que asoma del piso para arriba. */
export const media = (d, x, r) => both(d, rect(x - r - 4, -4, x + r + 4, 140, 0));
/** Una mata de pasto, para que los bichos se sientan en casa. */
const pasto = (x, n, i, k = 1) => Array.from({ length: n }, (_, j) => liso(curva([[x + j * 5, -2], [x + j * 5 + 1, 8 * k], [x + j * 5 + (j % 2 ? 6 : -4), (15 + 5 * mod(j * 0.62, 1)) * k]], 1.8), PASTO[j % 3], 36, 47960 + i + j, { bevel: 1.2, cast: 2 }));
const hoja = (x, u, s, g, col, tall, i) => { const p = (a, b) => [x + (a * Math.cos(g) - b * Math.sin(g)) * s, u + (a * Math.sin(g) + b * Math.cos(g)) * s]; return [pieza(curva([p(-12, 0), p(0, 1), p(11, 0)], 0.8 * s), '#e0f8b0', tall + 3), liso(pts(p(-14, 0), p(-8, 6), p(1, 7.6), p(9, 5), p(15, 0), p(9, -5), p(1, -7.6), p(-8, -6)), col, tall, 47980 + i, { bevel: 2 * s, cast: 3 })]; };
/** Una hormiga de costado, con lo que lleve arriba. */
const hormiga = (x, u, s, d, col, tall) => [pieza(blob(x + d * 7.6 * s, u + 7 * s, 0.9 * s), BLANCO, tall + 3), pieza(join(0.4, blob(x + d * 7 * s, u + 6 * s, 3 * s), blob(x, u + 5 * s, 2.6 * s, 2.2 * s), blob(x - d * 7 * s, u + 6 * s, 4.4 * s, 3.2 * s), ...[-4, 0, 4].map((k) => rod(x + k * 0.5 * s, u + 4 * s, x + k * s, u, 0.6 * s)), rod(x + d * 8 * s, u + 8 * s, x + d * 11 * s, u + 12 * s, 0.5 * s)), col, tall)];
export const cierre = (W, u, zoc, pared, i, cap = BLANCO) => [molding(0, W, [[u, u + 8, 4]], cap, { seed: 47920 + i, cast: 5 }), plinth(0, W, 9, zoc, { seed: 47921 + i }), wall(0, W, u + 6, pared, { seed: 47922 + i, damp: 0.1 }), cielo(W, 47923 + i)];
const ventana = (x, marco, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: marco, arch: 10, seed: 47000 + i }), flowerBox(x, 18, 38, 47002 + i, { flowers: flores })];

// ================================================================== casas

/** La vaquita de San Antonio: hay que pedirle un deseo antes de tocar el timbre. */
function vaquita() {
  const W = 362;
  const m = 156;
  const lomo = media(blob(m, 14, 78, 92), m, 78);
  return casa(W, '#d4f0c4', 131, [
    ojos(m - 84, 52, 11, 8.4, 40, 0), sonrisa(m - 84, 38, 9, '#ffb0a0', 40), cachetes(m - 84, 39, 19, '#ff7a7a', 38, 0), antenas(m - 84, 70, 16, 22, 1.7, NEGRO, 22, 0, ROJO), liso(blob(m - 84, 46, 27, 27), '#3a3444', 32, 47011, { bevel: 12, shine: 0.6, cast: 7 }),
    alto(door(m, 36, 42, '#fff0c8', { rise: 13, trim: NEGRO, seed: 47013 }), 38), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 40, 34, 9, CREMA, 47015 + i), 34)),
    pieza(both(curva([[m, 50], [m, 108]], 1.5), lomo), NEGRO, 30), ...[[-28, 84, 10], [28, 84, 10], [-58, 58, 9], [58, 58, 9], [-64, 18, 8], [64, 18, 8]].map(([x, u, r], i) => liso(both(blob(m + x, u, r, r * 1.06), lomo), '#33303c', 29, 47017 + i, { bevel: 3, shine: 0.6 })),
    liso(lomo, '#e8382c', 22, 47025, { bevel: 18, shine: 0.7, cast: 9 }),
    ventana(330, '#3a8a4a', [ROJO, BLANCO], 0), pasto(6, 7, 0), pasto(246, 8, 10), hoja(272, 62, 1, 0.5, PASTO[0], 9, 0), hoja(292, 38, 0.8, -0.4, PASTO[2], 9, 1),
    cierre(W, 82, '#3a7a3a', '#94d47c', 0),
  ], { lamps: [{ x: m - 40, up: 34, r: 26, k: 0.9 }, { x: m + 40, up: 34, r: 26, k: 0.9 }, { x: 330, up: 48, r: 30, k: 0.7 }] });
}

/** La oruga: el frente es largo porque ella también. */
function oruga() {
  const W = 396;
  const col = ['#8ad84a', '#6cc23a'];
  const nudos = [[78, 86, 26], [104, 52, 25], [142, 34, 29], [196, 42, 40], [250, 34, 29], [286, 46, 23], [312, 68, 17]];
  return casa(W, '#fbe4c0', 130, [
    ojos(66, 92, 11, 8.8, 42, 3), sonrisa(64, 76, 10, '#2f6a1a', 42), cachetes(64, 78, 20, '#ff9a7a', 40, 3), antenas(74, 106, 15, 20, 1.8, '#4a8a2a', 24, 3, '#ff8a3a'), liso(blob(70, 86, 29, 27), '#a4e85a', 34, 47031, { bevel: 13, shine: 0.4, cast: 7 }),
    alto(door(196, 38, 46, '#ff8a3a', { rise: 13, trim: CREMA, seed: 47033 }), 40), [142, 250].map((x, i) => alto(ojoDeBuey(x, 34, 10, CREMA, 47035 + i), 36)),
    ...nudos.slice(1).map(([x, u, r], i) => [liso(blob(x, u + r * 0.94, 4, 3), '#ffcf3a', 33, 47037 + i, { bevel: 2 }), liso(media(blob(x, u, r, r * 1.04), x, r), col[i % 2], 22 + (i % 2) * 4, 47044 + i, { bevel: 10, shine: 0.4, cast: 7 })]),
    // Los zapatitos.
    ...[126, 152, 178, 214, 240, 264].map((x, i) => liso(blob(x, 3, 9, 6), ['#e8432f', '#4f9af0', '#ffcf3a'][i % 3], 38, 47052 + i, { bevel: 3, shine: 0.6, cast: 3 })),
    ventana(364, '#c0702a', ['#ff7ab4', BLANCO], 60), pasto(4, 6, 60), pasto(318, 4, 66), hoja(28, 60, 1.1, 0.9, PASTO[1], 9, 60), hoja(344, 76, 0.8, 0.2, PASTO[0], 9, 61),
    cierre(W, 78, '#b0682a', '#ffc070', 4),
  ], { lamps: [{ x: 142, up: 34, r: 28, k: 0.9 }, { x: 250, up: 34, r: 28, k: 0.9 }, { x: 364, up: 48, r: 30, k: 0.7 }] });
}

/** El abejorro: el ingeniero dijo que esa casa no podía volar. */
function abejorro() {
  const W = 368;
  const m = 146;
  const panza = media(blob(m, 32, 56, 52), m, 56);
  return casa(W, '#cfe8fa', 131, [
    ojos(m, 96, 14, 9, 42, 6), sonrisa(m, 82, 9, '#6a3a10', 42), cachetes(m, 84, 25, '#ff9a6a', 40, 6), antenas(m, 112, 20, 15, 1.7, NEGRO, 22, 6, '#ffcf3a'), liso(blob(m, 92, 34, 25), '#ffd84a', 34, 47071, { bevel: 12, skin: 0.8, cast: 7 }),
    alto(door(m, 36, 44, '#4a8ae0', { rise: 13, trim: CREMA, seed: 47073 }), 40), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 32, 8, CREMA, 47075 + i), 36)),
    { d: panza, color: (x, y) => hex(mod(H - y + 0.0022 * (x - m) ** 2 + 6, 30) < 15 ? '#35303a' : '#ffcf3a'), tall: 24, bevel: 14, skin: 0.9, shine: 0.2, cast: 8 },
    ...[-1, 1].flatMap((d) => [pieza(curva([[m + d * 46, 64], [m + d * 76, 80], [m + d * 100, 82]], 1), '#a8d0ea', 19), pieza(curva([[m + d * 50, 58], [m + d * 80, 62], [m + d * 98, 62]], 1), '#a8d0ea', 19), liso(join(2, blob(m + d * 76, 80, 36, 21), blob(m + d * 70, 54, 24, 13)), '#eaf6ff', 14, 47078 + d, { bevel: 5, shine: 0.9, cast: 6 })]),
    ventana(328, '#2f62a8', ['#ffcf3a', BLANCO], 64), pasto(8, 6, 80), pasto(252, 7, 90),
    cierre(W, 82, '#3a6aa0', '#84bcec', 8),
  ], { lamps: [{ x: m - 36, up: 32, r: 24, k: 0.9 }, { x: m + 36, up: 32, r: 24, k: 0.9 }, { x: 328, up: 48, r: 30, k: 0.7 }] });
}

/** El bicho bolita: cuando hay visitas, se cierra solo. */
function bolita() {
  const W = 344;
  const m = 138;
  const cas = media(blob(m, 26, 74, 84), m, 74);
  const placa = (x, y) => { const g = Math.atan2(H - y - 6, x - m + 0.01); return mixColor(hex('#6a7a98'), hex('#a8b8d4'), 0.5 + 0.5 * Math.sin(mod(g * 9.5 / Math.PI, 1) * Math.PI - 0.6)); };
  return casa(W, '#f4d8e8', 131, [
    ojos(m, 74, 16, 9, 42, 9), sonrisa(m, 61, 10, '#2f3a58', 42), cachetes(m, 62, 28, '#ff9ab4', 40, 9), antenas(m, 90, 24, 10, 1.5, '#4a5878', 36, 9), liso(blob(m, 70, 38, 24), '#c0cce4', 34, 47091, { bevel: 11, shine: 0.4, cast: 6 }),
    alto(door(m, 36, 42, '#e8567a', { rise: 13, trim: CREMA, seed: 47093 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 26, 8.4, CREMA, 47095 + i), 34)),
    { d: cas, color: placa, tall: 24, bevel: 16, skin: 0.3, shine: 0.6, cast: 9 }, ...[-66, -52, 52, 66].map((x, i) => liso(blob(m + x, 1, 7, 5), '#4a5878', 32, 47097 + i, { bevel: 2 })),
    ventana(304, '#a03a6a', ['#ff7ab4', '#ffcf3a'], 68), pasto(6, 7, 100), pasto(226, 7, 110), hoja(246, 58, 0.9, 0.6, PASTO[0], 9, 100),
    cierre(W, 84, '#a04a78', '#f0a4c8', 12),
  ], { lamps: [{ x: m - 42, up: 26, r: 24, k: 0.9 }, { x: m + 42, up: 26, r: 24, k: 0.9 }, { x: 304, up: 48, r: 30, k: 0.7 }] });
}

/** El hormiguero: adentro viven once mil, y todas pagan expensas. */
function hormiguero() {
  const W = 378;
  const m = 156;
  const monte = join(10, pts([m - 96, -6], [m + 96, -6], [m + 52, 58], [m + 20, 108], [m - 16, 112], [m - 50, 62]), blob(m + 2, 104, 20, 14));
  const tierra = (x, y) => mixColor(hex('#c87a42'), hex('#a45a2c'), 0.5 + 0.4 * Math.sin(y * 0.3 + 2 * Math.sin(x * 0.07)));
  const hueco = (x, u, r, i) => [pieza(blob(x, u, r * 0.7, r * 0.76), '#ffe08a', 37, { lit: hex('#fff0a8') }), liso(ring(blob(x, u, r * 1.3, r * 1.36), blob(x, u, r * 0.84, r * 0.9)), '#8a4a24', 36, 47111 + i, { bevel: 2, cast: 3 })];
  return casa(W, '#fff0c4', 131, [
    // La reina, asomada arriba.
    ojos(m + 2, 112, 6.4, 5, 46, 12), sonrisa(m + 2, 103, 5, '#ffd0b0', 46, 1.2), liso(pts([m - 8, 121], [m + 12, 121], [m + 14, 130], [m + 7, 125], [m + 2, 131], [m - 3, 125], [m - 10, 130]), ORO, 45, 47114, { bevel: 1.4, shine: 0.9 }), liso(blob(m + 2, 110, 15, 13), '#5a2f28', 40, 47115, { bevel: 7, shine: 0.6, cast: 5 }),
    alto(door(m, 34, 42, '#3f9a5a', { rise: 13, trim: CREMA, seed: 47117 }), 42), hueco(m - 30, 60, 7, 0), hueco(m + 26, 70, 7, 1), hueco(m - 54, 26, 8, 2), hueco(m + 54, 28, 8, 3), hueco(m - 8, 78, 6, 4),
    // La fila que lleva la verdura.
    ...[[m + 30, 48, 0], [m - 34, 82, 1], [m - 62, 44, 0]].flatMap(([x, u, k], i) => [hoja(x, u + 12, 0.62, 0.3, PASTO[k * 2], 44, 110 + i), hormiga(x, u, 0.86, 1, '#4a2420', 42)]),
    { d: monte, color: tierra, tall: 24, bevel: 14, skin: 1, shine: 0.1, cast: 9 },
    ...[[276, 12], [300, 12]].flatMap(([x], i) => [hoja(x, 21, 0.7, 0.2, PASTO[i], 44, 116 + i), hormiga(x, 9, 1, -1, '#4a2420', 42)]),
    ventana(342, '#a85a24', [ROJO, '#ffcf3a'], 72), pasto(10, 7, 120), hoja(286, 62, 1, 0.7, PASTO[0], 9, 118),
    cierre(W, 80, '#a8622a', '#ffd070', 16),
  ], { lamps: [{ x: m - 54, up: 26, r: 24, k: 1 }, { x: m + 54, up: 28, r: 24, k: 1 }, { x: m - 30, up: 60, r: 20, k: 0.9 }, { x: m + 26, up: 70, r: 20, k: 0.9 }, { x: 342, up: 48, r: 30, k: 0.7 }] });
}

/** La luciérnaga: es la única que nunca pagó la luz. */
function luciernaga() {
  const W = 366;
  const m = 132;
  return casa(W, '#d8d4f8', 131, [
    ojos(m, 95, 13, 8.6, 42, 15), sonrisa(m, 82, 9, '#ffc0a0', 42), cachetes(m, 83, 23, '#ff8a9a', 40, 15), antenas(m, 111, 18, 16, 1.6, '#3a3470', 22, 15, '#ffe85a'), liso(blob(m, 91, 32, 24), '#5a52a8', 34, 47131, { bevel: 12, shine: 0.6, cast: 7 }),
    alto(door(m, 36, 44, '#6a4ac0', { rise: 13, trim: BLANCO, seed: 47133 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 34, 34, 8, '#fff4b0', 47135 + i), 38)),
    { d: media(blob(m, 28, 52, 46), m, 52), color: (x, y) => mixColor(hex('#fff27a'), hex('#ffc42a'), Math.min(1, Math.hypot(x - m, H - y - 28) / 56)), tall: 28, bevel: 13, skin: 0.2, shine: 0.8, cast: 7, lit: hex('#fff29a') },
    ...[-1, 1].map((d) => liso(join(3, blob(m + d * 50, 56, 22, 34), blob(m + d * 62, 32, 15, 24)), '#4a4298', 20, 47138 + d, { bevel: 8, shine: 0.7, cast: 7 })),
    // Las amigas, que vinieron de visita.
    ...[[236, 68, 1], [262, 42, 0.8], [288, 72, 0.9], [18, 74, 0.8]].flatMap(([x, u, s]) => [pieza(blob(x, u, 5 * s, 6 * s), '#ffe85a', 18, { lit: hex('#fff6a0'), shine: 0.8 }), pieza(blob(x, u + 8 * s, 4 * s, 4 * s), '#4a4298', 17), ...[-1, 1].map((d) => pieza(blob(x + d * 6 * s, u + 4 * s, 4.4 * s, 2.6 * s), '#c8c4f4', 14))]),
    ventana(332, '#4a3f9a', ['#ffe85a', '#ff8ac0'], 76), pasto(214, 8, 130), pasto(34, 5, 140),
    cierre(W, 84, '#4a4490', '#9c94e4', 20),
  ], { lamps: [{ x: m, up: 30, r: 74, k: 1 }, { x: 236, up: 68, r: 24, k: 0.9 }, { x: 262, up: 42, r: 20, k: 0.9 }, { x: 288, up: 72, r: 22, k: 0.9 }, { x: 18, up: 74, r: 20, k: 0.9 }, { x: 332, up: 48, r: 30, k: 0.7 }] });
}

/** El grillo: ensaya de noche, con las ventanas abiertas. */
function grillo() {
  const W = 384;
  const m = 160;
  const V = '#58b84a';
  return casa(W, '#f8dcc4', 131, [
    ojos(m - 62, 92, 11, 8.6, 42, 18), sonrisa(m - 64, 77, 9, '#1f5a2a', 42), cachetes(m - 63, 79, 19, '#ffa07a', 40, 18), antenas(m - 60, 108, 20, 18, 1.4, '#3a8a38', 22, 18), mono(m - 56, 60, 0.66, ROJO, 42, 20), liso(blob(m - 62, 86, 27, 26), '#74d060', 34, 47151, { bevel: 12, shine: 0.4, cast: 7 }),
    alto(door(m, 36, 44, '#8a4ac0', { rise: 13, trim: CREMA, seed: 47153 }), 42), [-32, 36].map((d, i) => alto(ojoDeBuey(m + d, 42, 8, CREMA, 47155 + i), 36)),
    // Las patas de saltar, el cuerpo y las alas.
    liso(join(2, rod(m + 34, 38, m + 68, 104, 9), rod(m + 68, 104, m + 86, 4, 5), rod(m + 84, 2, m + 98, 1, 4)), '#48a43c', 34, 47157, { bevel: 5, cast: 7 }), liso(rod(m - 48, 40, m - 62, 0, 5), '#48a43c', 24, 47158, { bevel: 3, cast: 5 }),
    liso(join(6, blob(m + 4, 46, 60, 28), rect(m - 28, -4, m + 26, 50, 8)), V, 27, 47159, { bevel: 12, shine: 0.4, cast: 8 }), liso(pts([m - 30, 68], [m + 20, 82], [m + 88, 52], [m + 40, 48]), '#a8e88a', 25, 47160, { bevel: 4, shine: 0.6, cast: 5 }),
    // El violín, apoyado en la pared.
    liso(blob(282, 18, 4.4, 3), NEGRO, 24, 47161, { bevel: 1 }), pieza(rod(282, 14, 282, 66, 0.9), BLANCO, 25), liso(rect(279, 36, 285, 68, 1.4), '#5a2a18', 22, 47162, { bevel: 1.4 }), liso(join(3, blob(282, 14, 13, 12), blob(282, 32, 10, 9)), '#c8622a', 18, 47163, { bevel: 4, shine: 0.9, cast: 5 }), pieza(rod(302, 2, 296, 64, 1), '#8a5a34', 18),
    ventana(348, '#b8602a', [ROJO, BLANCO], 80), pasto(6, 7, 150), pasto(312, 3, 158),
    cierre(W, 82, '#b8602a', '#ffb484', 24),
  ], { lamps: [{ x: m - 32, up: 42, r: 24, k: 0.9 }, { x: m + 36, up: 42, r: 24, k: 0.9 }, { x: 348, up: 48, r: 30, k: 0.7 }] });
}

/** El escarabajo: guarda el auto adentro, por si lo confunden. */
function escarabajo() {
  const W = 354;
  const m = 138;
  const cuerpo = media(blob(m, 20, 72, 60), m, 72);
  return casa(W, '#d0f0ec', 131, [
    ojos(m, 88, 17, 9, 42, 21), sonrisa(m, 75, 10, '#c0f0e0', 42), cachetes(m, 76, 30, '#ff8ab4', 40, 21),
    // El cuerno, que le quedó de la familia.
    liso(join(3, rod(m, 100, m, 116, 6), rod(m, 116, m - 12, 128, 3.4), rod(m, 116, m + 12, 128, 3.4)), '#3a2a6a', 38, 47171, { bevel: 4, shine: 0.8, cast: 5 }), liso(blob(m, 84, 42, 25), '#6a4ab8', 34, 47172, { bevel: 12, shine: 0.9, cast: 7 }),
    alto(door(m, 38, 44, '#ffb03a', { rise: 13, trim: CREMA, seed: 47174 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 30, 9, CREMA, 47176 + i), 36)), pieza(rod(m, 44, m, 70, 1.4), '#2a1f58', 34),
    { d: cuerpo, color: (x, y) => mixColor(hex('#5a48c8'), hex('#2fa8b8'), 0.5 + 0.5 * Math.sin((x - m) * 0.03 + (H - y) * 0.045)), tall: 26, bevel: 16, skin: 0.2, shine: 1, cast: 9 },
    ...[-1, 1].flatMap((d) => [liso(curva([[m + d * 62, 40], [m + d * 84, 52], [m + d * 92, 30]], 4), '#3a2a6a', 19, 47179 + d, { bevel: 2, cast: 4 }), liso(curva([[m + d * 66, 18], [m + d * 88, 22], [m + d * 94, -2]], 4), '#3a2a6a', 19, 47182 + d, { bevel: 2, cast: 4 })]),
    ventana(316, '#1f7a7a', ['#ff7ab4', '#ffcf3a'], 84), pasto(4, 6, 160), pasto(244, 7, 170), hoja(258, 66, 0.9, -0.5, PASTO[0], 9, 160),
    cierre(W, 84, '#2f8078', '#7cd4c8', 28),
  ], { lamps: [{ x: m - 42, up: 30, r: 26, k: 0.9 }, { x: m + 42, up: 30, r: 26, k: 0.9 }, { x: 316, up: 48, r: 30, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Un bichito de vidriera, visto de arriba. */
const bichito = (x, u, s, col, tall, i) => [pieza(rod(x, u - 3.4 * s, x, u + 2.6 * s, 0.4 * s), NEGRO, tall + 4), ...[[-1.8, 0.6], [1.8, 0.6], [-1.6, -2], [1.6, -2]].map(([a, b]) => pieza(blob(x + a * s, u + b * s, 0.8 * s), NEGRO, tall + 4)), liso(blob(x, u - 0.4 * s, 4 * s, 4.4 * s), col, tall + 1, 47300 + i, { bevel: 2 * s, shine: 0.7 }), pieza(join(0, blob(x, u + 4.4 * s, 2.3 * s, 1.8 * s), ...[-1, 1].flatMap((d) => [rod(x, u + 5 * s, x + d * 2.4 * s, u + 7.6 * s, 0.4 * s), ...[-2.6, 0, 2.4].map((k) => rod(x, u + k * s, x + d * 6 * s, u + (k * 1.3) * s, 0.5 * s))])), NEGRO, tall)];

/** Frascos: con agujeritos en la tapa, como corresponde. */
const frascos = () => local({
  ...BASE, w: 216, wall: '#cfeef4', seed: 47400, name: 'FRASCOS', board: { bg: '#2a8a9a', fg: '#ffffff', edge: '#ffe08a', cap: 12, lit: BLANCO }, stripes: ['#5ab4c4', '#fffbf4'], front: '#144a58', back: '#f4fdff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, tapa, i, dentro) => [dentro, liso(rect(x - 7.4 * s, u + 20 * s, x + 7.4 * s, u + 24 * s, 1.4), tapa, 23, 47401 + i, { bevel: 1.4, shine: 0.5 }), pieza(rod(x - 7 * s, u + 5 * s, x - 7 * s, u + 16 * s, 0.8 * s), BLANCO, 27, { shine: 1 }), pieza(blob(x, u + 2.4 * s, 7 * s, 2 * s), PASTO[i % 3], 19), liso(rect(x - 9.6 * s, u, x + 9.6 * s, u + 21 * s, 3), '#dff4f0', 16, 47411 + i, { bevel: 2, shine: 1, cast: 4 })];
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => uno(X(k), u0 + 34, 0.94, [ROJO, ORO, '#4f9af0', '#6fc04a'][i], i, bichito(X(k), u0 + 45, 0.9, [ROJO, '#ffcf3a', '#5a9af0', '#8ad84a'][i], 20, i))), [0.24, 0.74].map((k, i) => uno(X(k), u0 + 4, 1.14, ['#8a5ac0', '#ff8a3a'][i], i + 4, i ? [0, 1, 2].map((j) => pieza(blob(X(k) - 5 + j * 5, u0 + 12 + (j % 2) * 6, 1.8), '#ffe85a', 22, { lit: hex('#fff6a0') })) : bichito(X(k), u0 + 16, 1.2, '#7a5ac8', 20, 5))), estantes(x0, x1, u0)); },
});
/** Redes: para cazar, mirar y soltar. */
const redes = () => local({
  ...BASE, w: 196, wall: '#f4e4c0', seed: 47430, name: 'REDES', board: { bg: '#d8702a', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#f09a50', '#fffbf4'], front: '#6a3010', back: '#fffaf0', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const red = (x, col, aro, i, g) => { const [cx, cu] = [x + g * 5, u0 + 47]; return [liso(ring(blob(cx, cu, 11, 9.4), blob(cx, cu, 8.8, 7.2)), aro, 24, 47431 + i, { bevel: 1, shine: 0.6, cast: 3 }), { d: join(2, blob(cx, cu, 9.4, 8), pts([cx - 9, cu], [cx + 9, cu], [cx + g * 7, cu - 25])), color: (px, y) => (mod(px + y, 5) < 1 || mod(px - y, 5) < 1 ? hex(BLANCO) : hex(col)), tall: 18, bevel: 2, skin: 0.2, cast: 3 }, liso(rod(cx - g * 2, cu - 9, x - g * 7, u0 + 5, 1.6), '#a86a3a', 16, 47441 + i, { bevel: 1, cast: 3 })]; };
    return adentro([0.15, 0.49, 0.83].map((k, i) => red(X(k), ['#a8e0f0', '#ffc4d8', '#cdf0a0'][i], [ROJO, '#4f9af0', '#8a5ac0'][i], i, 1)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Cien Pies: la zapatería que hace feliz a una sola clienta. */
const cienPies = () => local({
  ...BASE, w: 232, wall: '#fcd4dc', seed: 47460, name: 'CIEN PIES', board: { bg: '#c03a6a', fg: '#ffffff', edge: '#ffe08a', cap: 11.6, lit: BLANCO }, stripes: ['#e87098', '#fffbf4'], front: '#5a1834', back: '#fffafc',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const bota = (x, u, s, col, d, i) => [liso(rect(x - 4.6 * s, u + 11.4 * s, x + 4.6 * s, u + 14.4 * s, 1), BLANCO, 23, 47461 + i, { bevel: 1 }), pieza(rect(x - 5 * s, u, x + 5 * s + d * 4 * s, u + 1.8 * s, 0.6), '#5a3a2a', 22), liso(join(2 * s, rect(x - 4 * s, u + 1, x + 4 * s, u + 13 * s, 1.4), blob(x + d * 5 * s, u + 4.4 * s, 5.4 * s, 4 * s)), col, 18, 47481 + i, { bevel: 2 * s, shine: 0.6, cast: 3 })];
    const cols = [ROJO, '#4f9af0', '#ffcf3a', '#6fc04a', '#8a5ac0', '#ff8a3a'];
    return adentro(Array.from({ length: 8 }, (_, i) => bota(X(0.07 + i * 0.123), u0 + 34, 0.96, cols[i % 6], 1, i)), Array.from({ length: 7 }, (_, i) => bota(X(0.08 + i * 0.14), u0 + 4, 1.16, cols[(i + 3) % 6], -1, i + 8)), estantes(x0, x1, u0)); },
});
/** Lunares: pintura para vaquitas coquetas. */
const lunaresTienda = () => local({
  ...BASE, w: 222, wall: '#e0f4c4', seed: 47500, name: 'LUNARES', board: { bg: '#d83a34', fg: '#ffffff', edge: '#2b2730', cap: 12, lit: BLANCO }, stripes: ['#e8564c', '#fffdf4'], front: '#4a1414', back: '#fffdf6', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const lata = (x, u, s, col, i) => [pieza(blob(x, u + 8 * s, 3.4 * s), col, 24), liso(join(1.4, blob(x, u + 17.4 * s, 9.4 * s, 2.4 * s), rod(x + 5 * s, u + 16 * s, x + 5 * s, u + 11 * s, 1.6 * s)), col, 22, 47501 + i, { bevel: 1.4, shine: 0.9 }), pieza(rect(x - 6.4 * s, u + 3 * s, x + 6.4 * s, u + 13 * s, 1), BLANCO, 21), liso(rect(x - 9 * s, u, x + 9 * s, u + 17 * s, 1.6), '#c4ccd8', 17, 47511 + i, { bevel: 2, shine: 0.9, cast: 4 })];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => lata(X(k), u0 + 34, 1, [NEGRO, ROJO, '#ffcf3a', '#4f9af0'][i], i)), bichito(X(0.18), u0 + 16, 2, ROJO, 18, 11), lata(X(0.5), u0 + 4, 1.2, '#8a5ac0', 5), bichito(X(0.82), u0 + 16, 2, '#ffcf3a', 18, 12), estantes(x0, x1, u0)); },
});
/** Migas: por gramo, o por hormiga. */
const migas = () => local({
  ...BASE, w: 200, wall: '#fbe0b4', seed: 47540, name: 'MIGAS', board: { bg: '#9a5a24', fg: '#fff4d0', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#c8894a', '#fffaf0'], front: '#4a2810', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const pan = (x, u, s, i) => [...[-5, 0, 5].map((d) => pieza(rod(x + d * s - 1.4 * s, u + 5 * s, x + d * s + 1.4 * s, u + 8.6 * s, 0.8 * s), '#ffe0a0', 23)), liso(blob(x, u + 5.4 * s, 12 * s, 6 * s), '#d8924a', 18, 47541 + i, { bevel: 4 * s, skin: 0.5, cast: 4 })];
    const monton = (x, u, n, i) => Array.from({ length: n }, (_, k) => { const f0 = k < 5 ? 0 : k < 9 ? 1 : 2; const kk = k - [0, 5, 9][f0]; return liso(blob(x + (kk - [2, 1.5, 1][f0]) * 5, u + 2.4 + f0 * 4, 3, 2.7), ['#f4d090', '#e0ac60', '#fff0c8'][(k + i) % 3], 18 + f0, 47551 + i * 13 + k, { bevel: 1.4, skin: 0.6 }); });
    return adentro([0.17, 0.5, 0.83].map((k, i) => pan(X(k), u0 + 34, 1, i)), monton(X(0.2), u0 + 4, 12, 0), monton(X(0.8), u0 + 4, 12, 1), [0.42, 0.58].map((k) => hormiga(X(k), u0 + 5, 0.86, 1, '#4a2420', 24)), [0.36, 0.7].map((k) => hormiga(X(k), u0 + 46, 0.7, -1, '#4a2420', 24)), estantes(x0, x1, u0)); },
});
/** Farolitos: los clientes prefieren mirar los de enfrente. */
const farolitosTienda = () => local({
  ...BASE, w: 230, wall: '#d4d0f8', seed: 47580, name: 'FAROLITOS', board: { bg: '#4a3a9a', fg: '#fff2a0', edge: '#ffe08a', cap: 10.6, lit: '#fff2a0' }, stripes: ['#7466c4', '#fffbf4'], front: '#221a58', back: '#322a68', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const farol = (x, u, s, col, lit, i) => [liso(rect(x - 4 * s, u + 19 * s, x + 4 * s, u + 22 * s, 1), ORO, 22, 47581 + i, { bevel: 1 }), liso(rect(x - 4 * s, u, x + 4 * s, u + 3 * s, 1), ORO, 22, 47591 + i, { bevel: 1 }), { d: blob(x, u + 11 * s, 9.4 * s, 9 * s), color: (px, y) => mixColor(hex(col), hex(BLANCO), mod(H - y - u, 4.4 * s) < 1.1 * s ? 0.35 : 0), tall: 18, bevel: 4 * s, skin: 0.1, shine: 0.6, cast: 3, lit: hex(lit) }];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => [farol(X(k), u0 + 40 - (i % 2) * 5, 0.92, ['#ff7a5a', '#ffcf3a', '#7ae08a', '#ff8ac0'][i], ['#ffb08a', '#fff0a0', '#c0ffc0', '#ffc8e4'][i], i), pieza(rod(X(k), u0 + 60 - (i % 2) * 5, X(k), u0 + 68, 0.6), '#e0dcf8', 12)]), [0.2, 0.5, 0.8].map((k, i) => farol(X(k), u0 + 4, 1.06, ['#4fc0f0', '#ff9a3a', '#c08af4'][i], ['#a8ecff', '#ffd08a', '#e8c8ff'][i], i + 4)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Capullos: se alquilan por temporada. */
const capullos = () => local({
  ...BASE, w: 226, wall: '#f4d0ec', seed: 47620, name: 'CAPULLOS', board: { bg: '#8a4ab0', fg: '#ffffff', edge: '#ffe08a', cap: 11.4, lit: BLANCO }, stripes: ['#b47ad4', '#fffbf4'], front: '#40205a', back: '#fffaff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const rama = curva(Array.from({ length: 12 }, (_, k) => [X(k / 11), u0 + 58 + 2 * Math.sin(k * 1.3)]), 1.8);
    const capullo = (x, col, i, asoma) => { const cu = u0 + 41; return [asoma ? [...[-1, 1].map((d) => pieza(blob(x + d * 2.4, cu - 4, 1, 1.4), NEGRO, 27)), pieza(blob(x, cu - 5, 5.4, 5), '#c8f08a', 24)] : [], { d: join(1, blob(x, cu, 8, 13), rod(x, cu + 10, x, u0 + 58, 1)), color: (px, y) => mixColor(hex(col), hex(BLANCO), mod(H - y + (px - x) * 0.7, 6) < 2 ? 0.45 : 0), tall: 18, bevel: 4, skin: 0.4, cast: 4 }]; };
    const ala = (x, u, s, a, b, i) => [pieza(join(0.4, rod(x, u - 6 * s, x, u + 5 * s, 1.2 * s), blob(x, u + 6 * s, 1.8 * s)), NEGRO, 24), ...[-1, 1].flatMap((d) => [pieza(blob(x + d * 7 * s, u + 4 * s, 2.6 * s), b, 23), liso(join(1, blob(x + d * 7 * s, u + 4 * s, 6 * s, 5.4 * s), blob(x + d * 5.4 * s, u - 4 * s, 4.4 * s, 4 * s)), a, 19, 47621 + i + d, { bevel: 2 * s, shine: 0.4, cast: 3 })])];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => capullo(X(k), ['#e8b0f0', '#a8e0c8', '#ffd08a', '#a8c8f8'][i], i, i === 1)), liso(rama, '#8a5a34', 16, 47630, { bevel: 1.4 }), [0.2, 0.52, 0.82].map((k, i) => ala(X(k), u0 + 14, 1, ['#ff8a4a', '#5aa8f0', '#ffcf3a'][i], ['#fff0b0', BLANCO, '#e8567a'][i], i * 3)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});

// ================================================================== paredones

/** El concierto de los grillos, un sábado a la noche en el pasto. */
function paredonConcierto() {
  const W = 288;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 47701 + i));
  const cara = (x, u, k = 1) => [...[-1, 1].map((d) => P(blob(x + d * 3.4 * k, u, 1.3 * k, 1.9 * k), NEGRO, 1)), P(curva([[x - 3 * k, u - 4 * k], [x, u - 5.6 * k], [x + 3 * k, u - 4 * k]], 0.8), NEGRO, 1)];
  const bicho = (x, u, col, s = 1) => [cara(x, u, s), P(join(0, ...[-1, 1].map((d) => curva([[x + d * 2, u + 7 * s], [x + d * 5 * s, u + 15 * s], [x + d * 10 * s, u + 17 * s]], 0.8))), col, 3), P(blob(x, u, 9.4 * s, 8.4 * s), col, 3), P(join(3, blob(x, u - 17 * s, 10 * s, 13 * s), rod(x - 5 * s, u - 26 * s, x - 9 * s, 9, 2), rod(x + 5 * s, u - 26 * s, x + 9 * s, 9, 2)), col, 6)];
  return casa(W, '#c8c4f0', top, [
    // El del violín, el del contrabajo, la cantante y el del tambor.
    P(rod(34, 36, 66, 46, 0.9), '#fff0c0', 1), P(join(1.4, blob(48, 40, 7, 5), blob(57, 43, 5, 4), rod(60, 44, 70, 47, 1.4)), '#d8702a', 2), bicho(44, 56, '#6fd05a'),
    P(rod(114, 14, 114, 66, 1.6), '#5a2a18', 1), P(join(3, blob(114, 21, 11, 12), blob(114, 38, 8, 8)), '#b8562a', 2), bicho(96, 58, '#ff9a5a', 0.96),
    P(rod(165, 10, 165, 52, 1), '#d8dcf0', 1), P(blob(165, 54, 3.4, 4), '#e8ecf8', 1), bicho(150, 60, '#ff7ab8', 1.02), P(blob(157, 68, 4, 3), '#ffe85a', 0),
    P(blob(208, 32, 17, 4), '#fff4d8', 1), P(rect(191, 12, 225, 32, 2), ROJO, 2), P(rod(196, 48, 206, 36, 1), '#fff0c0', 1), P(rod(222, 48, 212, 36, 1), '#fff0c0', 1), bicho(209, 60, '#5ac0f0', 0.96),
    P(blob(260, 78, 12), '#fff2a8', 8), P(blob(265, 81, 10), '#3a3a88', 7), ...[[20, 84], [72, 88], [126, 84], [184, 88], [232, 80], [278, 56]].map(([x, u]) => P(blob(x, u, 1.4), '#fff6c0', 7)),
    ...[[250, 40], [268, 26], [18, 30], [238, 22], [74, 24], [132, 24], [180, 26]].map(([x, u]) => P(blob(x, u, 2.2), '#ffe85a', 5)),
    P(join(0, ...Array.from({ length: 37 }, (_, k) => pts([k * 8 - 4, 4], [k * 8 + 5, 4], [k * 8 + (k % 2 ? 3 : -2), 13 + (k % 3) * 3]))), '#3f8a4a', 4), P(rect(0, -4, W, 9, 0), '#3f8a4a', 4),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 47721, { cast: 4 }), wall(0, W, top, '#3a3a88', { seed: 47723, rough: 0.8 }),
  ]);
}
/** El gran premio de caracoles: largaron en marzo. */
function paredonCarrera() {
  const W = 280;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 47731 + i));
  const caracol = (x, u, col, n, piel) => [P(blob(x + 21, u + 21, 1.4), NEGRO, 1), P(curva([[x + 19, u + 8], [x + 22, u + 7], [x + 24, u + 9]], 0.8), NEGRO, 1), P(curva(Array.from({ length: 26 }, (_, k) => polar(x, u + 13, 1.6 + k * 0.36, k * 0.52)), 1.1), BLANCO, 2), P(blob(x, u + 13, 12.6), col, 3), P(join(2, rod(x - 16, u + 1, x + 14, u + 1.6, 3), rod(x + 14, u + 2, x + 20, u + 9, 4), rod(x + 20, u + 10, x + 21, u + 20, 1), rod(x + 22, u + 10, x + 26, u + 18, 1)), piel, 4)];
  return casa(W, '#c4e8b4', top, [
    caracol(52, 62, '#e8432f', 1, '#f4d090'), caracol(142, 38, '#4f8af0', 2, '#e8c8a0'), caracol(86, 14, '#ffb02a', 3, '#f4dcb0'),
    // La llegada, a cuadros, y la tribuna de hormigas.
    P(both(rect(226, 10, 242, 80, 0), join(0, ...Array.from({ length: 14 }, (_, k) => rect(226 + (k % 2) * 8, 10 + k * 5, 234 + (k % 2) * 8, 15 + k * 5, 0)))), NEGRO, 2), P(rect(226, 10, 242, 80, 0), BLANCO, 3), P(rod(248, 10, 248, 88, 1.4), '#8a5a34', 3), P(pts([249, 88], [271, 82], [249, 74]), ROJO, 2),
    ...[34, 58].map((u) => P(join(0, ...Array.from({ length: 9 }, (_, k) => rect(8 + k * 25, u - 0.8, 22 + k * 25, u + 0.8, 0.3))), '#fff4d8', 5)), P(rect(0, 9, W, 82, 0), '#d8a062', 6),
    ...[14, 40, 66, 96, 124, 152, 180, 206].map((x, i) => [P(join(0.4, blob(x, 89, 3.4), blob(x - 5, 87, 3)), '#5a2a24', 6)]),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 47751, { cast: 4 }), wall(0, W, top, '#7cc860', { seed: 47753, rough: 0.8 }),
  ]);
}
/** El paredón de las verbenas, donde almuerzan los abejorros, con lugar para una cartelera. */
function paredonVerbenas() {
  const W = 210;
  const flores = ['#a884ec', '#c4a8f8', '#8a62d8'];
  return casa(W, '#dcecc8', 100, [
    ...[[12, 47761], [198, 47763]].map(([x, s]) => copa(x, 18, 18, 38, s, { size: 4, flowers: flores, blooms: 26 })), copa(56, 102, 46, 8, 47765, { size: 3, flowers: flores, blooms: 32 }), copa(156, 102, 46, 8, 47767, { size: 3, flowers: flores, blooms: 32 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 47769, cast: 4 }),
    { ...plinth(0, W, 8, '#6a7a4a', { seed: 47771 }), soft: true }, brickWall(0, W, 100, { seed: 47773, colors: ['#c8d8a0', '#d8e4b4', '#b8cc8e'], mortar: '#f4f8e4' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Néctar: se toma con trompa o con pajita. */
const esquinaNectar = () => esquina({
  side: 'left', wall: '#ffe4a8', trim: '#ffffff', front: '#7a3a14', name: 'NÉCTAR', board: { bg: '#e8842a', fg: '#ffffff', edge: '#fff0b0', cap: 12, lit: BLANCO }, stripes: ['#ffcf3a', '#fffdf4'], back: '#fffaf0', lit: '#ffeab0', seed: 47780,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 47781 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const vaso = (x, u, s, col, i) => [pieza(rod(x + 2 * s, u + 14 * s, x + 7 * s, u + 29 * s, 1.1 * s), i % 2 ? ROJO : '#4f9af0', 17), ...Array.from({ length: 5 }, (_, k) => liso(blob(...polar(x - 7 * s, u + 20 * s, 3.4 * s, (k * TAU) / 5), 2.4 * s), i % 2 ? '#ff8ac0' : BLANCO, 25, 47783 + i, { bevel: 1 })), pieza(blob(x - 7 * s, u + 20 * s, 1.8 * s), '#ffcf3a', 27), { d: pts([x - 8 * s, u + 20 * s], [x + 8 * s, u + 20 * s], [x + 5.6 * s, u], [x - 5.6 * s, u]), color: (px, y) => (H - y - u > 16 * s ? hex('#eaf6fa') : hex(col)), tall: 20, bevel: 2, skin: 0.1, shine: 0.9, cast: 3 }];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => vaso(X(k), u0 + 35, 0.9, ['#ffb02a', '#ff6a8a', '#8ad04a', '#c07af0'][i], i)), [0.18, 0.5, 0.82].map((k, i) => vaso(X(k), u0 + 5, 1.02, ['#ff8a3a', '#ffe14d', '#e84a5a'][i], i + 5)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Hojaldres: las orugas piden sin relleno. */
const esquinaHojaldres = () => esquina({
  side: 'right', wall: '#d4ecc4', trim: '#ffffff', front: '#2a5a2a', name: 'HOJALDRES', board: { bg: '#4a9a3a', fg: '#ffffff', edge: '#ffe08a', cap: 10.4, lit: BLANCO }, stripes: ['#ffb04a', '#ffffff'], back: '#fffdf4', lit: '#ffeab8', seed: 47810,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 47811, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const mil = (x, u, s, crema, i) => [liso(blob(x, u + 17 * s, 2.4 * s), ROJO, 24, 47813 + i, { bevel: 1.4, shine: 1 }), ...Array.from({ length: 5 }, (_, k) => liso(rect(x - 10 * s, u + k * 3 * s, x + 10 * s, u + (k * 3 + 3.2) * s, 1), k % 2 ? crema : '#e0a050', 18 + (k % 2 ? 0 : 1), 47823 + i * 5 + k, { bevel: 1, skin: 0.5, cast: 2 }))];
    const hojita = (x, u, s, i) => [pieza(curva([[x - 10 * s, u + 7 * s], [x, u + 8 * s], [x + 10 * s, u + 7 * s]], 0.7), '#a86a2a', 23), ...[-5, 0, 5].map((d) => pieza(rod(x + d * s, u + 8 * s, x + (d + 3) * s, u + 12 * s, 0.5), '#a86a2a', 23)), liso(pts([x - 13 * s, u + 7 * s], [x - 6 * s, u + 14 * s], [x + 3 * s, u + 14.6 * s], [x + 13 * s, u + 7 * s], [x + 4 * s, u + 0.6 * s], [x - 6 * s, u + 1 * s]), '#eab45e', 18, 47860 + i, { bevel: 3, skin: 0.5, cast: 3 })];
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => (i % 2 ? hojita(X(k), u0 + 35, 0.9, i) : mil(X(k), u0 + 35, 0.94, ['#fff4d8', '', '#ffc4d8'][i], i))), [0.18, 0.5, 0.82].map((k, i) => (i % 2 ? mil(X(k), u0 + 5, 1.1, '#fff0b0', 5) : hojita(X(k), u0 + 5, 1.1, i + 4))), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const PARQUE = {
  'casa-vaquita': vaquita,
  'casa-oruga': oruga,
  'casa-abejorro': abejorro,
  'casa-bolita': bolita,
  'casa-hormiguero': hormiguero,
  'casa-luciernaga': luciernaga,
  'casa-grillo': grillo,
  'casa-escarabajo': escarabajo,
  frascos,
  redes,
  'cien-pies': cienPies,
  lunares: lunaresTienda,
  migas,
  farolitos: farolitosTienda,
  capullos,
  'paredon-concierto-grillos': paredonConcierto,
  'paredon-carrera-caracoles': paredonCarrera,
  'paredon-verbenas': paredonVerbenas,
  'esquina-nectar': esquinaNectar,
  'esquina-hojaldres': esquinaHojaldres,
};
