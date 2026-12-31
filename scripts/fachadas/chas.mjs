// Las casas de Parque Chas, el barrio donde las calles dan la vuelta: la brújula, el mundo, el molino, la rosquilla, la valija, el
// platillo que se perdió, la torre torcida y el laberinto de ligustro; los negocios para viajeros, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar, texto } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA, MADERA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de', '#a8683a'];
const mod = (a, b) => ((a % b) + b) % b;
/** La flor de la rosa de los vientos: `n` puntas. */
const rosa = (x, u, r, n, g = Math.PI / 2, k = 0.3) => pts(...Array.from({ length: n * 2 }, (_, i) => polar(x, u, i % 2 ? r * k : r, g + (i * Math.PI) / n)));
/** Un caracol de `v` vueltas, desde el centro hasta el radio `r`. */
const espiral = (x, u, r, v, g, w, desde = 0.06) => curva(Array.from({ length: Math.round(v * 16) + 1 }, (_, i) => { const k = i / Math.round(v * 16); return polar(x, u, r * lerp(desde, 1, k), g + k * v * TAU); }), w);
const cara = (x, u, s, tall) => [...[-1, 1].map((d) => pieza(blob(x + d * 4 * s, u, 1.3 * s, 1.7 * s), NEGRO, tall)), pieza(curva([[x - 3 * s, u - 4 * s], [x, u - 5.6 * s], [x + 3 * s, u - 4 * s]], 0.7 * s), NEGRO, tall)];

// ================================================================== casas

/** La brújula: señala el norte, que queda para el otro lado. */
function brujula() {
  const W = 344;
  const m = 206;
  return casa(W, '#cfe6f4', 126, [
    // La aguja, con las puertas y las ventanas alrededor.
    pieza(blob(m, 74, 5), ORO, 34, { bevel: 3, shine: 0.9 }), liso(pts([m - 7, 76], [m + 7, 72], [m + 28, 104]), '#e8432f', 29, 36001, { bevel: 2, cast: 4, shine: 0.6 }), liso(pts([m - 7, 76], [m + 7, 72], [m - 28, 44]), '#fffaf0', 29, 36003, { bevel: 2, cast: 4 }),
    [['N', 0, 42], ['E', 45, 0], ['O', -45, 0]].map(([t, a, b]) => texto(t, 9, m + a, 74 + b, '#2f5a8a', 24)), alto(door(m, 38, 40, '#2f6a9a', { rise: 13, trim: ORO, seed: 36005 }), 30),
    [-34, 34].map((d, i) => alto(ojoDeBuey(m + d, 48, 8, ORO, 36007 + i), 24)), liso(blob(m, 74, 53), '#fff6e0', 17, 36009, { bevel: 4 }), liso(ring(blob(m, 74, 60), blob(m, 74, 52)), '#d8a03a', 23, 36011, { bevel: 4, cast: 6, shine: 0.9 }), liso(rect(m - 58, -4, m + 58, 34, 6), '#c08a2a', 13, 36013, { bevel: 5, cast: 6 }), pieza(ring(blob(m, 130, 10), blob(m, 130, 5)), ORO, 10, { bevel: 3, shine: 0.9 }),
    windowAt(38, 28, 42, 40, { trim: BLANCO, frame: '#2f6a9a', arch: 10, seed: 36015 }), flowerBox(38, 18, 48, 36017, { flowers: ['#e8432f', '#ffcf3a'] }), windowAt(98, 30, 30, 36, { trim: BLANCO, frame: '#2f6a9a', seed: 36019 }), windowAt(306, 30, 34, 36, { trim: BLANCO, frame: '#2f6a9a', seed: 36021 }),
    molding(0, W, [[88, 96, 4]], BLANCO, { seed: 36023, cast: 5 }), plinth(0, W, 9, '#7a90a8', { seed: 36025 }), wall(0, W, 94, '#9cc8e4', { seed: 36027, damp: 0.1 }), cielo(W, 36029),
  ], { lamps: [{ x: 38, up: 48, r: 32, k: 0.7 }, { x: 98, up: 48, r: 26, k: 0.7 }, { x: 306, up: 48, r: 28, k: 0.7 }, { x: m - 34, up: 48, r: 24, k: 0.9 }, { x: m + 34, up: 48, r: 24, k: 0.9 }] });
}

/** El mundo entero: la puerta cae justo en la Argentina. */
function mundo() {
  const W = 336;
  const m = 150;
  const [x, u, r] = [m, 68, 56];
  const tierra = (a, y) => { const [p, q] = [(a - x) / r, (H - y - u) / r]; const k = Math.sin(p * 4.1 + 1.2) * Math.cos(q * 3.6 - 0.5) + 0.5 * Math.sin(p * 9 + q * 7) ; return Math.abs(q) > 0.86 ? hex('#f4fbff') : k > 0.28 ? hex(k > 0.75 ? '#5aa83f' : '#7ac858') : hex('#4aa4e0'); };
  return casa(W, '#f8dcc0', 126, [
    alto(door(m, 40, 48, '#e8703a', { rise: 15, trim: CREMA, seed: 36041 }), 32), [-36, 36].map((d, i) => alto(ojoDeBuey(m + d, 62, 10, CREMA, 36043 + i), 26)), alto(ojoDeBuey(m, 96, 9, CREMA, 36046), 24),
    { d: blob(x, u, r), color: tierra, tall: 14, bevel: 26, skin: 0.2, shine: 0.7, cast: 9 },
    // El arco que lo sostiene, y su pie.
    liso(ring(blob(x, u, r + 9), blob(x, u, r + 3.4)), ORO, 10, 36047, { bevel: 3, cast: 5, shine: 0.9 }), ...[1.05, 1.05 + Math.PI].map((a, i) => liso(blob(...polar(x, u, r + 6, a), 6), '#c08a2a', 16, 36049 + i, { bevel: 4, shine: 0.9 })), liso(join(6, rect(m - 34, -4, m + 34, 10, 5), rect(m - 58, -4, m + 58, 5, 3)), '#8a5a34', 9, 36051, { bevel: 4, cast: 5 }),
    windowAt(292, 28, 42, 40, { trim: BLANCO, frame: '#a8643a', arch: 10, seed: 36053 }), flowerBox(292, 18, 48, 36055, { flowers: ['#3f8fc0', BLANCO] }), windowAt(236, 30, 28, 34, { trim: BLANCO, frame: '#a8643a', seed: 36057 }), windowAt(40, 28, 38, 38, { trim: BLANCO, frame: '#a8643a', seed: 36059 }),
    molding(0, W, [[84, 92, 4]], BLANCO, { seed: 36061, cast: 5 }), plinth(0, W, 9, '#a88060', { seed: 36063 }), wall(0, W, 90, '#f0b890', { seed: 36065, damp: 0.1 }), cielo(W, 36067),
  ], { lamps: [{ x: 292, up: 48, r: 32, k: 0.7 }, { x: 236, up: 46, r: 26, k: 0.7 }, { x: 40, up: 46, r: 30, k: 0.7 }, { x: m - 36, up: 62, r: 26, k: 0.9 }, { x: m + 36, up: 62, r: 26, k: 0.9 }] });
}

/** El molino: vino de Ámsterdam y todavía busca el canal. */
function molino() {
  const W = 340;
  const m = 118;
  const aspa = (g, i) => { const P = (l, a) => { const [x, u] = polar(m, 88, l, g); return [x + a * Math.cos(g + Math.PI / 2), u + a * Math.sin(g + Math.PI / 2)]; }; return [pieza(rod(m, 88, ...P(56, 0), 1.7), '#6a4020', 28, { bevel: 1.4, cast: 5 }), ...[18, 28, 38, 48].map((l) => pieza(rod(...P(l, 1), ...P(l, 12), 0.8), '#8a5a34', 27)), liso(pts(P(13, 1), P(56, 1), P(56, 13), P(13, 13)), i % 2 ? '#fff6e0' : '#ffe0a0', 23, 36081 + i, { bevel: 1.2, cast: 5 })]; };
  const tulipan = (x, i) => [liso(join(1, blob(x, 17, 4.4, 5), pts([x - 4.4, 18], [x - 4, 25], [x, 20], [x + 4, 25], [x + 4.4, 18])), ['#e8432f', '#ffcf3a', '#e8567a', '#ff8a2a'][i % 4], 30, 36091 + i, { bevel: 3, cast: 3 }), pieza(rod(x, -2, x, 13, 1.1), '#4a9a3f', 27), pieza(join(1, rod(x, 0, x + 5, 10, 1.6), rod(x, 0, x - 5, 8, 1.6)), '#6fbe4c', 26)];
  return casa(W, '#a8d8ec', 128, [
    pieza(blob(m, 88, 5), ORO, 34, { bevel: 3, shine: 0.9 }), [0.5, 0.5 + TAU / 4, 0.5 + TAU / 2, 0.5 + (3 * TAU) / 4].map(aspa),
    alto(door(m, 40, 48, '#3f8f5a', { rise: 14, trim: BLANCO, seed: 36101 }), 19), [-24, 24].map((d, i) => alto(windowAt(m + d * 1.5, 26, 17, 20, { trim: BLANCO, frame: '#3f8f5a', seed: 36103 + i, sill: false, border: 3 }), 17)),
    liso(join(6, blob(m, 106, 32, 20), rect(m - 34, 100, m + 34, 107, 2)), '#a8502c', 15, 36105, { bevel: 8, cast: 6 }), liso(rect(m - 56, 57, m + 56, 63, 2), '#8a5a34', 19, 36107, { bevel: 2, cast: 5 }), liso(pts([m - 58, -4], [m + 58, -4], [m + 34, 104], [m - 34, 104]), '#fff0d4', 11, 36109, { bevel: 10, cast: 9 }),
    Array.from({ length: 11 }, (_, i) => tulipan(192 + i * 14, i)), windowAt(232, 34, 34, 32, { trim: BLANCO, frame: '#3f8f5a', seed: 36121 }), windowAt(294, 34, 34, 32, { trim: BLANCO, frame: '#3f8f5a', seed: 36123 }),
    liso(pts([178, 78], [348, 78], [334, 100], [192, 100]), '#c8643a', 12, 36125, { bevel: 4, cast: 6 }), wall(180, W, 82, '#ffd8a0', { seed: 36127, damp: 0.1 }), copa(18, 6, 30, 22, 36129, { flowers: ['#ffcf3a', BLANCO], blooms: 9 }), liso(rect(-4, -4, 70, 26, 3), '#c8643a', 4, 36131, { cast: 3 }), cielo(W, 36133),
  ], { lamps: [{ x: 232, up: 50, r: 32, k: 0.8 }, { x: 294, up: 50, r: 32, k: 0.8 }, { x: m - 36, up: 36, r: 22, k: 0.9 }, { x: m + 36, up: 36, r: 22, k: 0.9 }] });
}

/** La rosquilla: se entra por el costado, porque el medio ya se lo comieron. */
function rosquilla() {
  const W = 344;
  const m = 196;
  const [x, u] = [m, 66];
  const onda = (a) => 52 + 3.4 * Math.sin(a * 7) + 2 * Math.sin(a * 11 + 1);
  const bano = (px, py) => { const [p, q] = [px - x, H - py - u]; const l = Math.hypot(p, q); const a = Math.atan2(q, p); return Math.min(onda(a) - l, l - 21 - 1.6 * Math.sin(a * 6)); };
  bano.in = [x - 60, H - u - 60, x + 60, H - u + 60];
  bano.far = 1;
  const granas = Array.from({ length: 30 }, (_, i) => { const a = i * 2.4; const r = 27 + ((i * 37) % 19); const [p, q] = polar(x, u, r, a); const g = i * 1.7; return Math.abs(p - x) < 26 && q < 58 ? [] : pieza(rod(p - 2.6 * Math.cos(g), q - 2.6 * Math.sin(g), p + 2.6 * Math.cos(g), q + 2.6 * Math.sin(g), 1.3), ['#ffcf3a', '#3f8fc0', '#4fae6a', BLANCO, '#8a5fc0'][i % 5], 27, { bevel: 1, cast: 2 }); });
  return casa(W, '#ffe0ec', 128, [
    alto(door(m, 38, 46, '#8a4a2a', { rise: 14, trim: CREMA, seed: 36151 }), 34), [-41, 41].map((d, i) => alto(ojoDeBuey(m + d, 58, 8.6, CREMA, 36153 + i), 29)), granas,
    { d: bano, color: hex('#ff8ab4'), tall: 23, bevel: 10, skin: 0.2, shine: 0.9, cast: 4 }, { d: ring(blob(x, u, 60), blob(x, u, 17)), color: hex('#e0a050'), tall: 13, bevel: 18, skin: 0.4, cast: 8 }, liso(rect(m - 48, -4, m + 48, 16, 6), '#d08a3a', 11, 36155, { bevel: 4, cast: 4 }),
    windowAt(38, 28, 42, 40, { trim: BLANCO, frame: '#c8508a', arch: 10, seed: 36157 }), flowerBox(38, 18, 48, 36159, { flowers: ['#ff8ab4', BLANCO] }), windowAt(98, 30, 30, 36, { trim: BLANCO, frame: '#c8508a', seed: 36161 }), windowAt(300, 30, 38, 36, { trim: BLANCO, frame: '#c8508a', seed: 36163 }),
    molding(0, W, [[86, 94, 4]], BLANCO, { seed: 36165, cast: 5 }), plinth(0, W, 9, '#a87a92', { seed: 36167 }), wall(0, W, 92, '#b8e0dc', { seed: 36169, damp: 0.1 }), cielo(W, 36171),
  ], { lamps: [{ x: 38, up: 48, r: 32, k: 0.7 }, { x: 98, up: 48, r: 26, k: 0.7 }, { x: 300, up: 48, r: 30, k: 0.7 }, { x: m - 41, up: 58, r: 24, k: 0.9 }, { x: m + 41, up: 58, r: 24, k: 0.9 }] });
}

/** La valija: siempre a punto de irse. */
function valija() {
  const W = 356;
  const [x0, x1] = [70, 300];
  const m = 185;
  const sello = (x, u, s, col, forma, i) => [forma, liso(blob(x, u, 13 * s), BLANCO, 21, 36181 + i, { bevel: 1, cast: 2 }), pieza(ring(blob(x, u, 12 * s), blob(x, u, 10 * s)), col, 23)].flat(9);
  return casa(W, '#d8e8c8', 122, [
    // La manija, las correas y los herrajes.
    liso(join(5, rod(m - 24, 108, m - 24, 120, 4.4), rod(m - 24, 121, m + 24, 121, 4.4), rod(m + 24, 108, m + 24, 120, 4.4)), '#6a3a1c', 9, 36191, { bevel: 4, cast: 4 }), [112, 258].flatMap((x, i) => [liso(rect(x - 8, 68, x + 8, 82, 2), ORO, 26, 36193 + i, { bevel: 2, shine: 0.9 }), pieza(rect(x - 4, 72, x + 4, 78, 1), '#6a3a1c', 28), liso(rect(x - 6, -4, x + 6, 109, 1), '#7a4420', 22, 36195 + i, { bevel: 2, cast: 3 })]),
    alto(door(m, 44, 50, '#3f8fc0', { rise: 14, trim: CREMA, seed: 36197 }), 22), alto(windowAt(142, 34, 28, 28, { trim: CREMA, frame: '#6a3a1c', seed: 36199 }), 19), alto(windowAt(228, 34, 28, 28, { trim: CREMA, frame: '#6a3a1c', seed: 36201 }), 19),
    sello(146, 88, 1, '#e8432f', [pieza(pts([140, 82], [152, 82], [146, 96]), '#e8432f', 24)], 0), sello(m, 90, 1.05, '#2f6a9a', [pieza(blob(m, 90, 5), '#ffcf3a', 24)], 2), sello(226, 88, 1, '#4fae6a', [pieza(rect(220, 84, 232, 92, 1), '#4fae6a', 24)], 4), sello(281, 42, 0.86, '#8a5fc0', [pieza(rosa(281, 42, 8, 5), '#8a5fc0', 24)], 6), sello(89, 40, 0.86, '#ff8a2a', [pieza(blob(89, 40, 5, 3), '#ff8a2a', 24)], 8),
    [[x0 + 8, 100], [x1 - 8, 100], [x0 + 8, 6], [x1 - 8, 6]].map(([x, u], i) => liso(blob(x, u, 13), ORO, 19, 36211 + i, { bevel: 6, shine: 0.9 })), liso(rect(x0, -4, x1, 110, 13), '#c87a3a', 13, 36215, { bevel: 9, cast: 9, shine: 0.4 }),
    windowAt(32, 28, 36, 38, { trim: BLANCO, frame: '#5a8a4a', seed: 36217 }), windowAt(330, 28, 30, 38, { trim: BLANCO, frame: '#5a8a4a', seed: 36219 }), molding(0, W, [[82, 89, 4]], BLANCO, { seed: 36221, cast: 5 }), plinth(0, W, 9, '#7a946a', { seed: 36223 }), wall(0, W, 87, '#b0d498', { seed: 36225, damp: 0.1 }), cielo(W, 36227),
  ], { lamps: [{ x: 32, up: 46, r: 30, k: 0.7 }, { x: 330, up: 46, r: 28, k: 0.7 }, { x: 142, up: 48, r: 30, k: 0.8 }, { x: 228, up: 48, r: 30, k: 0.8 }] });
}

/** El platillo volador: pidió indicaciones en 1983 y se quedó. */
function platillo() {
  const W = 352;
  const m = 176;
  return casa(W, '#c0c8f0', 128, [
    // La antenita, la cúpula y quien maneja.
    pieza(blob(m, 129, 3), '#e8432f', 20, { shine: 0.9 }), pieza(rod(m, 116, m, 128, 1.1), '#8a94aa', 12), cara(m, 100, 1.1, 24), ...[-1, 1].map((d) => pieza(curva([[m + d * 4, 108], [m + d * 8, 114]], 0.9), '#5aa83f', 20)), liso(join(3, blob(m, 99, 12, 11), blob(m, 90, 9, 8)), '#8ad86a', 19, 36241, { bevel: 6, cast: 3 }), liso(blob(m, 90, 42, 32), '#b8e8f4', 10, 36243, { bevel: 14, shine: 1 }),
    // El plato, con sus luces.
    ...Array.from({ length: 9 }, (_, i) => { const x = m - 108 + i * 27; return liso(blob(x, 71 - Math.abs(i - 4) * 0.6, 5.4), ['#ffcf3a', '#e8567a', '#4fd0b0'][i % 3], 32, 36245 + i, { bevel: 3, shine: 1, cast: 2, lit: hex('#fff0a0') }); }),
    liso(join(8, blob(m, 72, 132, 16)), '#b8c4d8', 24, 36255, { bevel: 12, cast: 9, shine: 0.9 }), liso(blob(m, 82, 84, 16), '#d8e0ee', 17, 36257, { bevel: 8, cast: 5, shine: 0.9 }),
    // La panza: la puerta con su rampa y las ventanas.
    alto(door(m, 42, 44, '#8a5fc0', { rise: 0, trim: '#e8eef8', seed: 36259 }), 20), [-52, 52].map((d, i) => alto(ojoDeBuey(m + d, 36, 11, '#e8eef8', 36261 + i), 19)), liso(pts([m - 74, 64], [m + 74, 64], [m + 58, -4], [m - 58, -4]), '#9aa8c4', 12, 36263, { bevel: 8, cast: 7, shine: 0.7 }), ...[-1, 1].map((d, i) => liso(rod(m + d * 96, 62, m + d * 112, 2, 4), '#7a88a4', 9, 36265 + i, { bevel: 3, cast: 5, shine: 0.7 })), ...[-1, 1].map((d, i) => liso(blob(m + d * 112, 2, 12, 5), '#5a6684', 12, 36267 + i, { bevel: 3, cast: 3 })),
    windowAt(26, 26, 30, 32, { trim: BLANCO, frame: '#5a4a92', seed: 36269 }), windowAt(W - 26, 26, 30, 32, { trim: BLANCO, frame: '#5a4a92', seed: 36271 }), copa(82, 2, 20, 14, 36273, { flowers: ['#e8a0ff', BLANCO], blooms: 7 }), copa(270, 2, 20, 14, 36275, { flowers: ['#e8a0ff', BLANCO], blooms: 7 }),
    molding(0, W, [[72, 79, 4]], BLANCO, { seed: 36277, cast: 5 }), plinth(0, W, 9, '#6a6494', { seed: 36279 }), wall(0, W, 77, '#a89ce0', { seed: 36281, damp: 0.1 }), cielo(W, 36283),
  ], { lamps: [{ x: 26, up: 42, r: 28, k: 0.7 }, { x: W - 26, up: 42, r: 28, k: 0.7 }, { x: m - 52, up: 36, r: 28, k: 0.9 }, { x: m + 52, up: 36, r: 28, k: 0.9 }, { x: m, up: 96, r: 40, k: 0.7 }] });
}

/** La torre torcida: el albañil era de otro barrio. */
function torcida() {
  const W = 326;
  const m = 96;
  const lado = (u) => m + u * 0.32;
  const piso = (u, h, r, i) => [...[-0.62, -0.2, 0.22, 0.64].flatMap((k) => { const x = lado(u + h / 2) + k * r; return [pieza(join(0, rect(x - 5, u + 5, x + 5, u + h - 12, 1), blob(x, u + h - 12, 5)), '#5a4a5a', 15, { lit: hex('#ffd98c') })]; }), liso(pts([lado(u) - r - 3, u], [lado(u) + r + 3, u], [lado(u + 5) + r + 3, u + 5], [lado(u + 5) - r - 3, u + 5]), '#fffaf0', 19, 36291 + i, { bevel: 2, cast: 4 }), liso(pts([lado(u) - r, u], [lado(u) + r, u], [lado(u + h) + r, u + h], [lado(u + h) - r, u + h]), i % 2 ? '#f8dcb8' : '#ffe8cc', 12, 36295 + i, { bevel: 8, cast: 8 })];
  return casa(W, '#a8d8ec', 128, [
    // La banderita y la campana.
    pieza(rod(lado(112), 112, lado(129), 129, 1), '#6a5a4a', 10), liso(pts([lado(130), 130], [lado(130) + 20, 125], [lado(120), 120]), '#e8432f', 12, 36301, { bevel: 1.4 }), alto(door(m + 4, 40, 40, '#a8432f', { rise: 13, trim: BLANCO, seed: 36303 }), 24), piso(94, 20, 32, 3), piso(70, 25, 43, 2), piso(45, 26, 46, 1), piso(-4, 50, 49, 0),
    // La que la sostiene, con un puntal.
    liso(rod(204, 0, 166, 62, 3.6), '#a8683a', 20, 36305, { bevel: 3, cast: 5 }), pieza(rect(196, -3, 214, 5, 1), '#7a4a24', 22),
    windowAt(228, 28, 38, 40, { trim: BLANCO, frame: '#7a4a6a', arch: 10, seed: 36307 }), windowAt(290, 28, 38, 40, { trim: BLANCO, frame: '#7a4a6a', arch: 10, seed: 36309 }), flowerBox(228, 18, 44, 36311, { flowers: ['#ffcf3a', '#e8432f'] }), flowerBox(290, 18, 44, 36313, { flowers: ['#ffcf3a', '#e8432f'] }),
    f.roofTiles(150, W, 80, 98, { seed: 36315, colors: ['#c8643a', '#d87a4a', '#b0522c'] }), plinth(0, W, 9, '#a8887a', { seed: 36317 }), wall(0, W, 82, '#f0b0a0', { seed: 36319, damp: 0.1 }), cielo(W, 36321),
  ], { lamps: [{ x: 228, up: 48, r: 32, k: 0.7 }, { x: 290, up: 48, r: 32, k: 0.7 }, { x: lado(58), up: 58, r: 40, k: 0.7 }, { x: lado(84), up: 84, r: 38, k: 0.7 }] });
}

/** El laberinto de ligustro: el dueño entró a podar y manda saludos. */
function laberinto() {
  const W = 384;
  const m = 192;
  const seto = (d, col, tall, i, more = {}) => ({ d, color: (x, y) => mixColor(hex(col), hex('#2f6a2c'), mod(Math.sin(x * 1.9 + i) * Math.cos(y * 2.1) + 1, 1) * 0.36), tall, bevel: 5, skin: 1.1, cast: 6, ...more });
  const cartel = (x, u, d, t, col, i) => [texto(t, 5, x + d * 1, u, BLANCO, 38), liso(join(0.6, rect(x - 21, u - 6, x + 21, u + 6, 1), pts([x + d * 20, u - 6], [x + d * 29, u], [x + d * 20, u + 6])), col, 34, 36331 + i, { bevel: 1.6, cast: 4 })];
  return casa(W, '#c8e8c0', 118, [
    // El arco de la entrada, con la puerta.
    alto(door(m, 46, 54, '#c8432f', { leaves: 2, rise: 14, trim: CREMA, seed: 36341 }), 20), texto('ENTRADA', 8, m, 91, BLANCO, 34), liso(rect(m - 38, 82, m + 38, 100, 3), '#8a5a34', 28, 36343, { bevel: 2, cast: 5 }),
    // El cartel que apunta para todos lados.
    cartel(318, 74, 1, 'BERLÍN', '#3f8fc0', 0), cartel(314, 58, -1, 'LONDRES', '#e8432f', 2), cartel(318, 42, 1, 'DUBLÍN', '#4fae6a', 4), liso(rod(316, -2, 316, 84, 2.6), '#e8eef4', 30, 36345, { bevel: 2, cast: 3 }), pieza(blob(316, 87, 4), ORO, 33, { shine: 0.9 }),
    // Los setos: una espiral recortada de cada lado, y las bolas de los pilares.
    seto(espiral(72, 50, 40, 2.4, 0.4, 5), '#8ad85a', 22, 1), liso(blob(72, 50, 5), '#ffcf3a', 26, 36347, { bevel: 3 }), seto(espiral(316, 50, 40, 2.4, Math.PI - 0.4, 5), '#6cbc4a', 16, 2), [m - 48, m + 48].flatMap((x, i) => [seto(blob(x, 98, 17), '#7acc52', 22, 3 + i, { bevel: 12 }), liso(rect(x - 11, -4, x + 11, 84, 2), '#fff0d4', 18, 36349 + i, { bevel: 3, cast: 6 })]),
    seto(rect(-3, -4, W + 3, 94, 5), '#4f9a3c', 6, 9), cielo(W, 36355),
  ], { lamps: [{ x: m, up: 92, r: 44, k: 0.8 }, { x: 316, up: 86, r: 30, k: 0.8 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);

/** Rosquillas: el agujero va de regalo. */
const rosquillas = () => local({
  ...BASE, w: 214, wall: '#ffd0e0', seed: 36400, name: 'ROSQUILLAS', board: { bg: '#c8508a', fg: '#ffffff', edge: '#ffe08a', cap: 10.6, lit: BLANCO }, stripes: ['#ff8ab4', '#fffaf4'], front: '#7a2c52', back: '#fff8f4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, r, col, i) => [...Array.from({ length: 9 }, (_, k) => { const [a, b] = polar(x, u, r * 0.64, k * 2.1 + i); return pieza(rod(a - 1, b - 0.6, a + 1, b + 0.6, 0.7), ['#ffcf3a', BLANCO, '#3f8fc0', '#e8432f'][k % 4], 23); }), liso(ring(blob(x, u, r * 0.9), blob(x, u, r * 0.36)), col, 19, 36401 + i, { bevel: r * 0.24, shine: 0.9, cast: 2 }), liso(ring(blob(x, u, r), blob(x, u, r * 0.28)), '#e0a050', 14, 36411 + i, { bevel: r * 0.3, cast: 3 })];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => una(X(k), u0 + 48, 11, ['#ff8ab4', '#8a4a2a', '#fff6e0', '#8ad0c8'][i], i)), [0.17, 0.5, 0.83].map((k, i) => una(X(k), u0 + 20, 15, ['#ffcf5a', '#ff8ab4', '#8a4a2a'][i], i + 4)), c.board(x0, x1, u0 + 36, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e')); },
});
/** Souvenirs: recuerdos de lugares a los que nadie llegó. */
const souvenirs = () => local({
  ...BASE, w: 228, wall: '#b8dcf0', seed: 36430, name: 'SOUVENIRS', board: { bg: '#2f6a9a', fg: '#ffffff', edge: '#ffcf3a', cap: 11, lit: BLANCO }, stripes: ['#4a92c8', '#fffbea'], front: '#1c4468', back: '#f8fbff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const nieve = (x, u, s, i) => [...[[-4, 20], [3, 24], [6, 17], [-7, 14], [0, 14]].map(([a, b]) => pieza(blob(x + a * s, u + b * s, 1.1 * s), BLANCO, 24)), pieza(pts([x - 6 * s, u + 9 * s], [x + 6 * s, u + 9 * s], [x, u + 20 * s]), ['#4fae6a', '#e8432f', '#8a5fc0'][i % 3], 20), liso(blob(x, u + 17 * s, 12 * s), '#a8dcf4', 14, 36431 + i, { bevel: 6 * s, shine: 1, cast: 3 }), liso(rect(x - 11 * s, u, x + 11 * s, u + 8 * s, 2), '#a8643a', 22, 36435 + i, { bevel: 2, cast: 3 })];
    const torre = (x, u, s, col, i) => [pieza(rod(x, u + 34 * s, x, u + 41 * s, 0.8 * s), col, 16), liso(join(1.4, curva([[x - 10 * s, u], [x - 4 * s, u + 14 * s], [x, u + 35 * s]], 2 * s), curva([[x + 10 * s, u], [x + 4 * s, u + 14 * s], [x, u + 35 * s]], 2 * s), rect(x - 7.6 * s, u + 9 * s, x + 7.6 * s, u + 12 * s, 0.6), rect(x - 5 * s, u + 20 * s, x + 5 * s, u + 22.6 * s, 0.6)), col, 15, 36441 + i, { bevel: 1.8 * s, shine: 0.7, cast: 3 })];
    const molinito = (x, u, s, i) => [...[0, 1, 2, 3].map((k) => pieza(rod(x, u + 22 * s, ...polar(x, u + 22 * s, 12 * s, 0.6 + (k * TAU) / 4), 1.8 * s), BLANCO, 21)), pieza(blob(x, u + 22 * s, 2 * s), ORO, 23), liso(pts([x - 9 * s, u], [x + 9 * s, u], [x + 5 * s, u + 25 * s], [x - 5 * s, u + 25 * s]), '#3f8fc0', 14, 36445 + i, { bevel: 3, cast: 3 })];
    return adentro(nieve(X(0.13), u0 + 38, 0.72, 1), molinito(X(0.38), u0 + 38, 0.66, 0), nieve(X(0.63), u0 + 38, 0.72, 2), molinito(X(0.88), u0 + 38, 0.66, 1), torre(X(0.16), u0 + 4, 0.78, '#c08a2a', 0), nieve(X(0.5), u0 + 4, 1.02, 0), torre(X(0.84), u0 + 4, 0.78, '#e8567a', 2), c.board(x0, x1, u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Banderines: del país que se le ocurra. */
const banderines = () => local({
  ...BASE, w: 220, wall: '#ffe48a', seed: 36470, name: 'BANDERINES', board: { bg: '#c8432f', fg: '#ffffff', edge: '#ffe08a', cap: 10.4, lit: BLANCO }, stripes: ['#e8604a', '#fffbf0'], front: '#7a241a', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const dos = [['#e8432f', '#fffaf0'], ['#3f8fc0', '#ffcf3a'], ['#4fae6a', '#fffaf0'], ['#8a5fc0', '#ffcf3a'], ['#ff8a2a', '#2f6a9a'], ['#2b2730', '#e8567a']];
    const uno = (x, u, s, k, i) => [pieza(blob(x, u - 9 * s, 4 * s), dos[k][1], 20), pieza(rect(x - 12 * s, u - 3 * s, x + 12 * s, u, 0.5), ORO, 21), liso(pts([x - 11 * s, u], [x + 11 * s, u], [x, u - 27 * s]), dos[k][0], 15, 36471 + i, { bevel: 1.6, cast: 3 })];
    const copaTela = (x, u, s, k, i) => [pieza(rod(x - 11 * s, u, x - 11 * s, u + 33 * s, 1.2 * s), MADERA, 18), pieza(rect(x - 10 * s, u + 20 * s, x + 13 * s, u + 25 * s, 0.6), dos[k][1], 19), liso(rect(x - 10 * s, u + 13 * s, x + 13 * s, u + 32 * s, 1.4), dos[k][0], 15, 36481 + i, { bevel: 2, cast: 3 }), pieza(rect(x - 16 * s, u, x - 6 * s, u + 4 * s, 1), '#7a4a24', 20)];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 56, 0.86, i, i)), copaTela(X(0.2), u0 + 4, 0.9, 4, 0), copaTela(X(0.52), u0 + 4, 0.9, 1, 1), copaTela(X(0.84), u0 + 4, 0.9, 5, 2), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Zuecos: hacen ruido a propósito. */
const zuecos = () => local({
  ...BASE, w: 206, wall: '#c0e4b0', seed: 36500, name: 'ZUECOS', board: { bg: '#e87a2a', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#ffa050', '#fffaf0'], front: '#8a3f12', back: '#fbfff4', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, d, i) => [pieza(blob(x - d * 6 * s, u + 11.4 * s, 6.4 * s, 2.4 * s), '#6a3a1c', 21), pieza(join(0, ...[0, 1, 2, 3, 4].map((k) => blob(...polar(x + d * 6 * s, u + 7 * s, 2.4 * s, (k * TAU) / 5), 1.5 * s))), BLANCO, 21), pieza(blob(x + d * 6 * s, u + 7 * s, 1.3 * s), '#ffcf3a', 22), liso(join(3 * s, rect(x - 14 * s, u, x + 12 * s, u + 9 * s, 3 * s), blob(x + d * 6 * s, u + 8 * s, 9 * s, 7 * s), curva([[x + d * 11 * s, u + 7 * s], [x + d * 16 * s, u + 11 * s], [x + d * 17 * s, u + 14 * s]], 2.8 * s), blob(x - d * 9 * s, u + 7 * s, 6 * s)), col, 14, 36501 + i, { bevel: 4 * s, shine: 0.7, cast: 3 })];
    return adentro(uno(X(0.2), u0 + 38, 0.94, '#ffcf3a', 1, 0), uno(X(0.75), u0 + 38, 0.94, '#e8432f', 1, 1), uno(X(0.25), u0 + 5, 1.2, '#3f8fc0', 1, 2), uno(X(0.76), u0 + 5, 1.2, '#ff8a2a', 1, 3), c.board(x0, x1, u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Binoculares: para ver dónde quedó la avenida. */
const binoculares = () => local({
  ...BASE, w: 236, wall: '#d8c8f0', seed: 36530, name: 'BINOCULARES', board: { bg: '#4a3a7a', fg: '#ffffff', edge: '#4fd0b0', cap: 10, lit: BLANCO }, stripes: ['#6a5aa8', '#fffbf4'], front: '#2f2452', back: '#f8f8ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [...[-1, 1].flatMap((d) => [pieza(blob(x + d * 9 * s, u + 9 * s, 5.4 * s), '#a8e0f8', 23, { shine: 1 }), pieza(blob(x + d * 7.4 * s, u + 11 * s, 1.6 * s), BLANCO, 25), liso(blob(x + d * 9 * s, u + 9 * s, 8 * s), '#3a3444', 19, 36531 + i + d, { bevel: 2, shine: 0.6 }), liso(pts([x + d * 3 * s, u + 26 * s], [x + d * 9 * s, u + 26 * s], [x + d * 16 * s, u + 9 * s], [x + d * 2 * s, u + 9 * s]), col, 15, 36541 + i + d, { bevel: 3 * s, cast: 3, shine: 0.5 }), pieza(rect(x + (d > 0 ? 2 : -10) * s, u + 25 * s, x + (d > 0 ? 10 : -2) * s, u + 30 * s, 1), '#3a3444', 18)]), liso(rect(x - 4 * s, u + 11 * s, x + 4 * s, u + 20 * s, 1), ORO, 17, 36551 + i, { bevel: 2, shine: 0.8 })];
    return adentro(uno(X(0.17), u0 + 38, 0.74, '#e8567a', 0), uno(X(0.5), u0 + 38, 0.74, '#4fae6a', 3), uno(X(0.83), u0 + 38, 0.74, '#3f8fc0', 6), uno(X(0.27), u0 + 5, 1, '#ff8a2a', 9), uno(X(0.73), u0 + 5, 1, '#8a5fc0', 12), c.board(x0, x1, u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Aros: para dar vueltas sin salir de casa. */
const aros = () => local({
  ...BASE, w: 200, wall: '#a8e4dc', seed: 36570, name: 'AROS', board: { bg: '#1f8a84', fg: '#ffffff', edge: '#ffcf3a', cap: 14, lit: BLANCO }, stripes: ['#3fb0a8', '#fffbf0'], front: '#125a56', back: '#f6fffc', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, r, a, b, tall, i) => ({ d: ring(blob(x, u, r), blob(x, u, r - 4.4)), color: (px, py) => hex(mod(Math.floor((Math.atan2(H - py - u, px - x) / TAU) * 14 + i), 2) ? a : b), tall, bevel: 2.2, shine: 0.7, skin: 0.1, cast: 4 });
    return adentro(uno(X(0.24), u0 + 24, 21, '#e8432f', '#ffcf3a', 20, 0), uno(X(0.52), u0 + 40, 19, '#8a5fc0', '#ffffff', 16, 1), uno(X(0.79), u0 + 25, 21, '#3f8fc0', '#4fd0b0', 22, 2), uno(X(0.5), u0 + 14, 11, '#ff8a2a', '#fff6e0', 26, 0), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Planos: el del barrio viene redondo. */
const planos = () => local({
  ...BASE, w: 212, wall: '#f0dcb0', seed: 36600, name: 'PLANOS', board: { bg: '#5a7a3a', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#7a9a4a', '#fffdf0'], front: '#384f22', back: '#fffaea',
  goods: (x0, x1, u0) => { const X = X_(x0, x1); const m = X(0.5);
    const rollo = (x, u, l, col, i) => [pieza(rect(x - 4.4, u + l * 0.42, x + 4.4, u + l * 0.52, 0.6), col, 21), liso(rect(x - 4, u, x + 4, u + l, 2), i % 2 ? '#fff6e0' : '#f0e0b8', 15 + (i % 3), 36601 + i, { bevel: 3, cast: 3 })];
    return adentro(
      // El plano redondo del barrio, en el medio.
      [8, 14, 20].map((r) => pieza(ring(blob(m, u0 + 34, r), blob(m, u0 + 34, r - 1.8)), '#8a7a5a', 20)), ...Array.from({ length: 8 }, (_, k) => pieza(rod(...polar(m, u0 + 34, 7, (k * TAU) / 8 + 0.4), ...polar(m, u0 + 34, 24, (k * TAU) / 8 + 0.4), 0.8), '#8a7a5a', 20)), pieza(blob(m, u0 + 34, 4.4), '#6fbe4c', 21), pieza(join(0, rod(m + 13, u0 + 42, m + 13, u0 + 48, 1), blob(m + 13, u0 + 51, 3.4)), '#e8432f', 26, { shine: 0.8, cast: 3 }), liso(rect(m - 27, u0 + 6, m + 27, u0 + 62, 1.4), '#fff6da', 14, 36621, { bevel: 1.4, cast: 4 }),
      [[0.07, 44], [0.15, 52], [0.23, 40]].map(([k, l], i) => rollo(X(k), u0 + 8, l, ['#e8432f', '#3f8fc0', '#4fae6a'][i], i)), [[0.78, 48], [0.86, 40], [0.94, 52]].map(([k, l], i) => rollo(X(k), u0 + 8, l, ['#8a5fc0', '#ff8a2a', '#e8567a'][i], i + 4)),
      liso(rect(X(0.02), u0 + 3, X(0.28), u0 + 18, 2), MADERA, 24, 36631, { bevel: 2, cast: 4 }), liso(rect(X(0.73), u0 + 3, X(0.99), u0 + 18, 2), MADERA, 24, 36633, { bevel: 2, cast: 4 }), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});

// ================================================================== paredones

/** Las ciudades del barrio, todas en la misma cuadra. */
function paredonCiudades() {
  const W = 268;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 36651 + i));
  const vent = (x0, u0, n, q, col) => Array.from({ length: n * q }, (_, k) => P(rect(x0 + (k % n) * 8, u0 + Math.floor(k / n) * 11, x0 + 4 + (k % n) * 8, u0 + 6 + Math.floor(k / n) * 11, 0.6), col, 0));
  return casa(W, '#ffd8b0', top, [
    // El reloj, la torre, el molino, la cúpula y el puente.
    P(blob(30, 62, 6), CREMA, 1), P(rod(30, 62, 30, 66, 0.8), NEGRO, 1), P(rod(30, 62, 33, 61, 0.8), NEGRO, 1), P(pts([20, 72], [40, 72], [30, 88]), '#5a8a6a', 2), P(rect(21, 0, 39, 73, 1), '#c88a4a', 3), vent(24, 12, 2, 4, '#fff0c0'),
    P(curva([[62, 0], [74, 30], [80, 84]], 2.6), '#6a5a8a', 4), P(curva([[98, 0], [86, 30], [80, 84]], 2.6), '#6a5a8a', 4), P(rect(68, 24, 92, 29, 1), '#6a5a8a', 4), P(rect(73, 48, 87, 52, 1), '#6a5a8a', 4), P(rod(80, 80, 80, 90, 1), '#6a5a8a', 4),
    ...[0, 1, 2, 3].map((k) => P(rod(134, 50, ...polar(134, 50, 26, 0.5 + (k * TAU) / 4), 2.4), '#fffaf0', 5)), P(blob(134, 50, 3), '#e8432f', 6), P(pts([120, 0], [148, 0], [141, 52], [127, 52]), '#4a92b4', 7),
    P(rod(190, 62, 190, 76, 1.2), ORO, 8), P(blob(190, 44, 20, 20), '#4fae8a', 9), P(rect(170, 0, 210, 44, 1), '#ffe4b8', 10), vent(175, 8, 4, 3, '#c8783a'),
    ...[226, 256].map((x) => P(rect(x - 4, 0, x + 4, 52, 1), '#c8483a', 11)), P(curva([[212, 34], [226, 50], [241, 28], [256, 50], [270, 34]], 1.4), '#c8483a', 11), P(rect(208, 16, 270, 21, 0.6), '#c8483a', 11), P(rect(-2, -4, W + 2, 6, 0), '#8a94c0', 12), P(blob(232, 78, 9), '#fff0a0', 13),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 36671, { cast: 4 }), wall(0, W, top, '#ffb8a0', { seed: 36673, rough: 0.8 }),
  ]);
}
/** El caracol que da vueltas igual que las calles. */
function paredonEspiral() {
  const W = 264;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 36681 + i));
  const cartelito = (x, u, d, col) => [P(join(0, rect(x - 10, u - 4, x + 10, u + 4, 0.6), pts([x + d * 9, u - 6], [x + d * 18, u], [x + d * 9, u + 6])), col, 3)];
  return casa(W, '#d0f0e0', top, [
    P(espiral(112, 48, 33, 2.8, 0.6, 2.6), '#fff0c0', 0), P(blob(112, 48, 39), '#ff8a4a', 1),
    ...[-1, 1].map((d) => P(blob(178 + d * 4, 53, 1.6, 2.2), NEGRO, 2)), P(curva([[173, 44], [178, 41], [183, 44]], 1), NEGRO, 2), P(curva([[172, 62], [168, 78]], 1.6), '#8ac83f', 4), P(curva([[184, 62], [190, 78]], 1.6), '#8ac83f', 4), P(blob(168, 80, 3.4), '#8ac83f', 4), P(blob(190, 80, 3.4), '#8ac83f', 4), P(join(8, blob(178, 50, 14, 15), rect(50, 4, 186, 16, 6), blob(178, 24, 11, 20)), '#a8d84a', 5), P(pts([40, 5], [60, 16], [60, 4]), '#a8d84a', 5),
    cartelito(228, 66, 1, '#e8432f'), cartelito(228, 52, -1, '#3f8fc0'), P(rect(226, 0, 230, 76, 0.6), '#7a5a3a', 6), cartelito(24, 62, -1, '#8a5fc0'), P(rect(22, 0, 26, 72, 0.6), '#7a5a3a', 6), P(rect(-2, -4, W + 2, 6, 0), '#4f9a3a', 7),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 36701, { cast: 4 }), wall(0, W, top, '#8ad0d8', { seed: 36703, rough: 0.8 }),
  ]);
}
/** El paredón de la lavanda, con lugar para una cartelera. */
function paredonLavanda() {
  const W = 208;
  const flores = ['#a87ae0', '#c8a8f8'];
  return casa(W, '#d8c8a8', 100, [
    ...[[12, 36711], [196, 36713]].map(([x, s]) => copa(x, 18, 18, 36, s, { size: 4, flowers: flores, blooms: 16 })), copa(56, 102, 44, 8, 36715, { size: 3, flowers: flores, blooms: 20 }), copa(154, 102, 44, 8, 36717, { size: 3, flowers: flores, blooms: 20 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 36719, cast: 4 }),
    { ...plinth(0, W, 8, '#6a6472', { seed: 36721 }), soft: true }, brickWall(0, W, 100, { seed: 36723, colors: ['#c8a890', '#d8b8a0', '#b8947c'], mortar: '#f4ecdc' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Medialunas: de manteca o de discusión. */
const esquinaMedialunas = () => esquina({
  side: 'left', wall: '#ffe0b0', trim: '#fffdf4', front: '#6a3a1a', name: 'MEDIALUNAS', board: { bg: '#a8522a', fg: '#ffffff', edge: '#ffe08a', cap: 9, lit: BLANCO }, stripes: ['#d8864a', '#fff8f0'], back: '#fffaf0', lit: '#ffe0a0', seed: 36740,
  above: [f.cornice(0, 196, 121, '#fffdf4', { seed: 36741 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, r, i) => [...[0.5, 1.05, 1.57, 2.09, 2.64].map((a) => pieza(rod(...polar(x, u - r * 0.3, r * 0.62, a), ...polar(x, u - r * 0.3, r * 1.02, a), r * 0.05), '#a8641e', 22)), liso(curva(Array.from({ length: 13 }, (_, k) => polar(x, u - r * 0.3, r * 0.78, 0.05 + (k / 12) * 3.04)), r * 0.26), i % 2 ? '#e8a040' : '#d88a30', 15 + (i % 3), 36743 + i, { bevel: r * 0.24, shine: 0.7, cast: 3 }), liso(blob(x, u + r * 0.46, r * 0.42, r * 0.36), '#f0b050', 18, 36755 + i, { bevel: r * 0.2, shine: 0.7 })];
    return adentro([0.2, 0.5, 0.8].map((k, i) => una(X(k), u0 + 48, 12, i)), [0.15, 0.38, 0.62, 0.85].map((k, i) => una(X(k), u0 + 14, 13, i + 3)), c.board(x0, x1, u0 + 40, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Capuchino: la espuma dibuja el plano del barrio. */
const esquinaCapuchino = () => esquina({
  side: 'right', wall: '#d8ecd0', trim: '#ffffff', front: '#2f5a4a', name: 'CAPUCHINO', board: { bg: '#4a2a1a', fg: '#ffffff', edge: '#ffcf3a', cap: 9.6, lit: BLANCO }, stripes: ['#5a9a7a', '#ffffff'], back: '#fffaf0', lit: '#ffe9b0', seed: 36780,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 36781, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const taza = (x, u, s, col, i) => [pieza(espiral(x, u + 25 * s, 9 * s, 2, 0.3, 0.8 * s), '#8a5030', 24), liso(join(2, blob(x, u + 25 * s, 14 * s, 7 * s), blob(x, u + 28 * s, 10 * s, 6 * s)), '#fff6e6', 19, 36783 + i, { bevel: 4 * s }), { d: ring(blob(x + 16 * s, u + 14 * s, 7 * s), blob(x + 16 * s, u + 14 * s, 4 * s)), color: hex(col), tall: 11, bevel: 2, cast: 3 }, liso(join(3 * s, rect(x - 15 * s, u + 12 * s, x + 15 * s, u + 25 * s, 2), blob(x, u + 11 * s, 14 * s, 9 * s)), col, 15, 36787 + i, { bevel: 5 * s, shine: 0.9, cast: 4 }), liso(blob(x, u + 1.6 * s, 20 * s, 3 * s), BLANCO, 13, 36791 + i, { bevel: 1.6, cast: 3 })];
    return adentro(taza(X(0.5), u0 + 5, 1.2, '#e8432f', 0), taza(X(0.17), u0 + 5, 0.9, '#3f8fc0', 1), taza(X(0.83), u0 + 5, 0.9, '#4fae6a', 2), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const CHAS = {
  'casa-brujula': brujula,
  'casa-mundo': mundo,
  'casa-molino': molino,
  'casa-rosquilla': rosquilla,
  'casa-valija': valija,
  'casa-platillo': platillo,
  'casa-torcida': torcida,
  'casa-laberinto': laberinto,
  rosquillas,
  souvenirs,
  banderines,
  zuecos,
  binoculares,
  aros,
  planos,
  'paredon-ciudades': paredonCiudades,
  'paredon-espiral': paredonEspiral,
  'paredon-lavanda': paredonLavanda,
  'esquina-medialunas': esquinaMedialunas,
  'esquina-capuchino': esquinaCapuchino,
};
