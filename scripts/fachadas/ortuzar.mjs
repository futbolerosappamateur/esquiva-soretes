// Las casas de Villa Ortúzar, el barrio de los piratas sin mar: el galeón, el cofre, el loro, la botella, la isla, el tiburón, el cañón
// y el timón; los negocios para salir a navegar, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de'];
const mod = (a, b) => ((a % b) + b) % b;
const arco = (x, u, r, a0, a1, w, n = 14) => curva(Array.from({ length: n + 1 }, (_, i) => polar(x, u, r, lerp(a0, a1, i / n))), w);
/** Tablones pintados, a lo largo. */
const tablones = (d, a, b, tall, more = {}) => ({ d, color: (x, y) => { const k = mod(H - y, 9); return k < 0.9 ? hex(b) : mixColor(hex(a), hex(b), 0.16 * (1 + Math.sin(Math.floor((H - y) / 9) * 2.3 + x * 0.05))); }, tall, bevel: 4, skin: 0.4, cast: 7, ...more });
const calavera = (x, u, s, tall) => [...[-1, 1].map((d) => pieza(blob(x + d * 3.4 * s, u + 0.6 * s, 2 * s, 2.3 * s), NEGRO, tall + 3)), pieza(curva([[x - 2.6 * s, u - 5 * s], [x, u - 6.2 * s], [x + 2.6 * s, u - 5 * s]], 0.6 * s), NEGRO, tall + 3), liso(join(2 * s, blob(x, u + 1.6 * s, 8 * s, 7 * s), blob(x, u - 5 * s, 5 * s, 3.4 * s)), BLANCO, tall, 37900, { bevel: 3 * s, cast: 2 })];
const ancla = (x, u, s) => join(0, ring(blob(x, u + 30 * s, 4 * s), blob(x, u + 30 * s, 1.9 * s)), rod(x, u + 26 * s, x, u + 3 * s, 1.9 * s), rod(x - 8 * s, u + 21 * s, x + 8 * s, u + 21 * s, 1.7 * s), arco(x, u + 13 * s, 12 * s, Math.PI, TAU, 2 * s), ...[-1, 1].map((d) => pts([x + d * 7.4 * s, u + 13 * s], [x + d * 12.4 * s, u + 20 * s], [x + d * 16.4 * s, u + 11.4 * s])));

// ================================================================== casas

/** El galeón: encalló en 1902 y le pusieron timbre. */
function galeon() {
  const W = 384;
  const m = 188;
  const vela = (x, u, w, h, i) => [liso(pts([x - w, u + h], [x + w, u + h], [x + w * 1.14, u], [x - w * 1.14, u]), '#fff6e0', 17, 37000 + i, { bevel: 7, cast: 6 })];
  return casa(W, '#a8d8ec', 130, [
    // El palo mayor, con su vela y la bandera.
    calavera(m - 2, 101, 1.3, 24), vela(m, 86, 40, 32, 0), vela(m - 88, 80, 25, 25, 1), vela(m + 88, 80, 25, 25, 2), [[m, 128], [m - 88, 112], [m + 88, 112]].flatMap(([x, u], i) => [liso(rod(x, 60, x, u, 2.6), '#8a5a34', 11, 37005 + i, { bevel: 2 }), liso(pts([x, u + 1], [x + 17, u - 4], [x, u - 9]), ['#e8432f', ORO, ORO][i], 12, 37008 + i, { bevel: 1.2 })]),
    // La puerta en el casco, los ojos de buey y los cañoncitos.
    alto(door(m, 40, 48, '#3f8fc0', { rise: 14, trim: ORO, seed: 37011 }), 25), [-112, -74, -40, 40, 74, 112].map((d, i) => alto(ojoDeBuey(m + d, 33, 9.6, ORO, 37013 + i), 25)), liso(rect(m - 170, 60, m + 170, 66, 2), ORO, 26, 37021, { bevel: 2, cast: 4, shine: 0.7 }),
    // La popa, con su farol, y la proa con el mascarón.
    alto(windowAt(48, 66, 22, 18, { trim: ORO, frame: '#7a4420', seed: 37023, sill: false, border: 3 }), 24), liso(join(2, blob(20, 98, 5), rod(20, 88, 20, 94, 2)), '#ffd66a', 24, 37025, { bevel: 3, lit: hex('#fff0a0') }), tablones(pts([14, 60], [78, 60], [74, 90], [8, 90]), '#c87a3a', '#8a4a20', 20),
    liso(rod(344, 62, 380, 84, 3), '#8a5a34', 22, 37027, { bevel: 2.4, cast: 4 }), liso(blob(358, 56, 7, 8), ORO, 28, 37029, { bevel: 4, shine: 0.8 }), tablones(join(6, pts([12, 62], [368, 62], [330, -4], [46, -4]), rect(20, 40, 356, 62, 4)), '#b8683a', '#7a3f1c', 17, { bevel: 9, cast: 9 }),
    // Las olas de cemento.
    Array.from({ length: 20 }, (_, i) => liso(blob(i * 21 - 4, -2, 14, 11), i % 2 ? '#5ab4e4' : '#3f98d0', 31 + (i % 2), 37031 + (i % 4), { bevel: 5, cast: 3, shine: 0.6 })), wall(0, W, 24, '#8ac4dc', { seed: 37037, damp: 0.1 }), cielo(W, 37039),
  ], { lamps: [-112, -74, -40, 40, 74, 112].map((d) => ({ x: m + d, up: 33, r: 24, k: 0.8 })).concat([{ x: 20, up: 98, r: 40, k: 1 }, { x: 48, up: 76, r: 26, k: 0.8 }]) });
}

/** El cofre: la llave la tiene la vecina. */
function cofre() {
  const W = 348;
  const m = 180;
  return casa(W, '#f8d8a8', 126, [
    alto(door(m, 38, 44, '#7a3f1c', { rise: 13, trim: '#ffe08a', seed: 37051 }), 30), pieza(blob(m, 66, 3.4, 4.4), NEGRO, 36), liso(rect(m - 13, 54, m + 13, 78, 4), ORO, 31, 37053, { bevel: 3, shine: 0.9, cast: 4 }),
    [-62, 62].map((d, i) => alto(windowAt(m + d, 20, 32, 30, { trim: ORO, frame: '#7a3f1c', seed: 37055 + i, border: 3.4 }), 24)),
    // Los herrajes, el oro que se asoma y la tapa entreabierta.
    [m - 92, m + 92].map((x, i) => liso(rect(x - 6, -4, x + 6, 62, 1.4), ORO, 27, 37059 + i, { bevel: 2.4, shine: 0.9 })), Array.from({ length: 19 }, (_, i) => liso(blob(m - 94 + i * 10.4, 67 + 5 * Math.sin(i * 1.9), 8), i % 3 ? '#ffd84a' : '#ffc02a', 17 + (i % 3), 37063 + (i % 5), { bevel: 3, shine: 1, cast: 2 })), liso(blob(m - 60, 79, 7), '#e8567a', 16, 37069, { bevel: 4, shine: 1 }), liso(pts([m + 52, 90], [m + 61, 81], [m + 52, 72], [m + 43, 81]), '#4fd0e0', 16, 37071, { bevel: 3, shine: 1 }),
    tablones(rect(m - 106, -4, m + 106, 60, 4), '#b86a34', '#7a3f1c', 19, { bevel: 6, cast: 8 }), [m - 92, m + 92].map((x, i) => liso(pts([x - 6, 84], [x + 6, 84], [x + (i ? 0 : 12), 118], [x - (i ? 12 : 0), 118]), ORO, 16, 37073 + i, { bevel: 2.4, shine: 0.9 })), tablones(join(5, pts([m - 106, 80], [m + 106, 80], [m + 90, 112], [m - 90, 112]), rect(m - 78, 100, m + 78, 122, 9)), '#c87a3e', '#7a3f1c', 11, { bevel: 9, cast: 8 }), liso(rect(m - 100, 60, m + 100, 84, 1), '#4a2414', 9, 37077),
    windowAt(38, 28, 36, 40, { trim: BLANCO, frame: '#c8783a', arch: 10, seed: 37079 }), flowerBox(38, 18, 42, 37081, { flowers: ['#e8432f', '#ffcf3a'] }),
    molding(0, W, [[84, 92, 4]], BLANCO, { seed: 37087, cast: 5 }), plinth(0, W, 9, '#a87a4a', { seed: 37089 }), wall(0, W, 90, '#f4bc78', { seed: 37091, damp: 0.1 }), cielo(W, 37093),
  ], { lamps: [{ x: 38, up: 48, r: 32, k: 0.7 }, { x: m - 62, up: 36, r: 30, k: 0.8 }, { x: m + 62, up: 36, r: 30, k: 0.8 }, { x: m, up: 72, r: 60, k: 0.5 }] });
}

/** El loro: repite todo lo que se dice en la vereda. */
function casaLoro() {
  const W = 340;
  const m = 138;
  const ala = (d, i) => liso(join(4, blob(m + d * 56, 50, 15, 34), pts([m + d * 46, 26], [m + d * 68, 30], [m + d * 64, 0])), i ? '#3f8fc0' : '#4a9ad0', 23, 37101 + i, { bevel: 8, cast: 7 });
  return casa(W, '#d0ecc8', 130, [
    alto(door(m, 38, 46, '#e8432f', { rise: 14, trim: '#ffe14d', seed: 37103 }), 30),
    // La cara: el pico, los ojos y el copete.
    ...[-1, 1].flatMap((d) => [pieza(blob(m + d * 19, 97, 4.4, 5), NEGRO, 40), pieza(blob(m + d * 20.4, 99, 1.4), BLANCO, 43), liso(blob(m + d * 20, 97, 11, 12), BLANCO, 36, 37105 + d, { bevel: 4 })]), pieza(curva([[m - 9, 80], [m, 77], [m + 9, 80]], 0.8), '#b8641a', 42), liso(join(3, blob(m, 86, 12, 9), blob(m, 76, 6, 9)), '#ffb02a', 37, 37109, { bevel: 6, shine: 0.7, cast: 5 }), ...[-1, 0, 1].map((d) => liso(blob(m + d * 9, 126 - Math.abs(d) * 3, 5, 9), ['#ffcf3a', '#e8432f', '#3f8fc0'][d + 1], 18, 37111 + d, { bevel: 4 })), liso(blob(m, 95, 42, 32), '#e8432f', 27, 37115, { bevel: 14, cast: 7 }),
    [-1, 1].map((d, i) => ala(d, i)), alto(ojoDeBuey(m - 30, 40, 7.4, '#ffe14d', 37121), 28), alto(ojoDeBuey(m + 30, 40, 7.4, '#ffe14d', 37123), 28), liso(blob(m, 34, 42, 40), '#ffe14d', 17, 37125, { bevel: 10 }), liso(blob(m, 42, 58, 54), '#4fc05a', 12, 37127, { bevel: 16, cast: 9 }), liso(rod(m - 84, 2, m + 84, 2, 5), '#8a5a34', 32, 37129, { bevel: 4, cast: 4 }),
    windowAt(238, 28, 38, 40, { trim: BLANCO, frame: '#3f8f5a', arch: 10, seed: 37131 }), flowerBox(238, 18, 44, 37133, { flowers: ['#e8432f', '#ffcf3a'] }), windowAt(28, 30, 26, 36, { trim: BLANCO, frame: '#3f8f5a', seed: 37139 }),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 37141, cast: 5 }), plinth(0, W, 9, '#6a946a', { seed: 37143 }), wall(0, W, 88, '#a4d8a0', { seed: 37145, damp: 0.1 }), cielo(W, 37147),
  ], { lamps: [{ x: 238, up: 48, r: 32, k: 0.7 }, { x: 28, up: 46, r: 26, k: 0.7 }, { x: m - 30, up: 40, r: 22, k: 0.9 }, { x: m + 30, up: 40, r: 22, k: 0.9 }] });
}

/** La botella: nadie sabe cómo entró el sillón. */
function botella() {
  const W = 372;
  const u = 62;
  const vela = (x, y, w, h, col, i) => liso(pts([x, y], [x + w, y + 3], [x, y + h]), col, 23, 37161 + i, { bevel: 2, cast: 3 });
  return casa(W, '#d8e4f4', 118, [
    // El barquito de adentro.
    vela(118, 62, 26, 34, '#fffaf0', 0), vela(112, 62, -20, 28, '#ffe0a0', 1), pieza(rod(115, 52, 115, 100, 1.4), '#7a4420', 22), liso(pts([115, 101], [128, 97], [115, 93]), '#e8432f', 23, 37164, { bevel: 1 }), liso(pts([82, 56], [150, 56], [138, 42], [94, 42]), '#c8643a', 24, 37165, { bevel: 4, cast: 4 }), Array.from({ length: 11 }, (_, i) => liso(blob(38 + i * 15, 36, 11, 8), i % 2 ? '#5ab4e4' : '#3f98d0', 25, 37166 + (i % 3), { bevel: 4, shine: 0.6 })),
    // La puerta en el vidrio, el corcho y los reflejos.
    alto(door(230, 38, 46, '#2f6a9a', { rise: 14, trim: CREMA, seed: 37171 }), 27), alto(ojoDeBuey(190, 66, 9, CREMA, 37173), 26), pieza(arco(74, u + 4, 40, 1.9, 2.8, 2.4), '#f4ffff', 30, { shine: 1 }), pieza(blob(40, u - 14, 2.6, 5), '#f4ffff', 30), liso(rect(334, u - 13, 362, u + 13, 4), '#d8a468', 20, 37175, { bevel: 4, cast: 5 }), liso(rect(322, u - 19, 336, u + 19, 4), '#8ad0c0', 24, 37177, { bevel: 4, shine: 1, cast: 4 }),
    liso(join(16, rect(26, 6, 250, u + 54, 34), rect(230, u - 14, 332, u + 14, 6)), '#a8e0dc', 13, 37179, { bevel: 18, shine: 1, cast: 9 }), ...[70, 216].map((x, i) => liso(join(3, rect(x - 20, -4, x + 20, 9, 3), rect(x - 12, 4, x + 12, 16, 3)), '#8a5a34', 29, 37181 + i, { bevel: 4, cast: 5 })),
    windowAt(292, 10, 30, 26, { trim: BLANCO, frame: '#4a6aa0', seed: 37183, sill: false }), windowAt(348, 10, 30, 26, { trim: BLANCO, frame: '#4a6aa0', seed: 37185, sill: false }),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 37187, cast: 5 }), plinth(0, W, 7, '#7084a8', { seed: 37189 }), wall(0, W, 88, '#a8bce4', { seed: 37191, damp: 0.1 }), cielo(W, 37193),
  ], { lamps: [{ x: 292, up: 24, r: 24, k: 0.7 }, { x: 348, up: 24, r: 24, k: 0.7 }, { x: 116, up: 66, r: 70, k: 0.7 }, { x: 190, up: 66, r: 24, k: 0.9 }] });
}

/** La isla desierta: con dos ambientes y balcón. */
function isla() {
  const W = 360;
  const m = 176;
  const hoja = (a, l, i) => { const P = (k) => [252 + l * k * Math.cos(a), 104 + l * k * Math.sin(a) - 26 * k * k]; return liso(join(1.4, curva([P(0), P(0.35), P(0.7), P(1)], 3.6), blob(...P(0.4), 7, 5)), i % 2 ? '#5fb84a' : '#48a03c', 27 + (i % 3), 37201 + i, { bevel: 3, cast: 5 }); };
  return casa(W, '#a8dcf0', 128, [
    // La palmera, con sus cocos y la hamaca.
    [0.1, 0.75, 1.5, 2.25, 3].map((a, i) => hoja(a, 48, i)), [[244, 98], [258, 97], [251, 92]].map(([x, u], i) => liso(blob(x, u, 6), '#7a4a24', 33, 37211 + i, { bevel: 4, shine: 0.4 })), ...Array.from({ length: 10 }, (_, i) => liso(rect(222 + i * 3.1 - 7, 7 + i * 9.4, 222 + i * 3.1 + 7, 18 + i * 9.4, 3), i % 2 ? '#b8803e' : '#a06a30', 24, 37215 + (i % 7), { bevel: 3, cast: 4 })),
    // La choza de paja.
    alto(door(m - 48, 36, 46, '#4aa4e0', { rise: 13, trim: CREMA, seed: 37223 }), 22), [-1, 1].map((d, i) => alto(windowAt(m - 48 + d * 44, 40, 24, 24, { trim: CREMA, frame: '#8a5a34', seed: 37225 + i }), 18)), { d: pts([m - 134, 74], [m + 38, 74], [m + 4, 116], [m - 100, 116]), color: (x, y) => mixColor(hex('#f4cc6a'), hex('#c8923a'), mod(x * 0.9 + Math.sin(y * 0.5) * 2, 4.4) < 1.2 || mod(H - y, 14) < 1.4 ? 0.9 : 0.1), tall: 26, bevel: 6, skin: 0.9, cast: 9 }, { d: rect(m - 118, 16, m + 22, 78, 2), color: (x) => mixColor(hex('#e8c078'), hex('#a87840'), mod(x, 7) < 1 ? 1 : 0), tall: 14, bevel: 3, skin: 0.4, cast: 7 },
    // El mensaje en la botella, el cangrejo y la arena.
    ...[-1, 1].flatMap((d) => [pieza(blob(306 + d * 4, 37, 1.4), NEGRO, 36), pieza(rod(306 + d * 9, 26, 306 + d * 16, 33, 1.6), '#e8432f', 30), liso(blob(306 + d * 17, 36, 5), '#e8432f', 31, 37231 + d, { bevel: 3 })]), pieza(rod(302, 30, 302, 36, 1), '#e8432f', 32), pieza(rod(310, 30, 310, 36, 1), '#e8432f', 32), liso(blob(306, 26, 12, 7.6), '#f0563f', 33, 37235, { bevel: 5, shine: 0.6 }),
    liso(join(10, blob(m, -4, 172, 26), blob(m - 40, 6, 96, 16)), '#f4d894', 20, 37237, { bevel: 12, cast: 6, skin: 0.7 }), Array.from({ length: 19 }, (_, i) => liso(blob(i * 21 - 4, -3, 14, 9), i % 2 ? '#5ab4e4' : '#3f98d0', 38, 37241 + (i % 3), { bevel: 4, cast: 3, shine: 0.6 })),
    molding(0, W, [[64, 71, 4]], BLANCO, { seed: 37245, cast: 5 }), wall(0, W, 69, '#8ac8e4', { seed: 37247, damp: 0.1 }), cielo(W, 37249),
  ], { lamps: [{ x: m - 92, up: 52, r: 28, k: 0.9 }, { x: m - 4, up: 52, r: 28, k: 0.9 }] });
}

/** El tiburón: es vegetariano, pero no lo cuenta. */
function tiburon() {
  const W = 372;
  const m = 176;
  const diente = (x, u, d, i) => liso(pts([x - 6, u], [x + 6, u], [x, u + d * 12]), BLANCO, 27, 37261 + (i % 5), { bevel: 2, cast: 3 });
  return casa(W, '#b8d4e8', 128, [
    // La boca abierta es la entrada.
    alto(door(m, 36, 42, '#ffcf3a', { rise: 13, trim: CREMA, seed: 37267 }), 22), Array.from({ length: 9 }, (_, i) => diente(m - 48 + i * 12, 60 - Math.abs(i - 4) * 2.6, -1, i)), liso(join(4, blob(m, 30, 60, 34), rect(m - 60, -4, m + 60, 28, 3)), '#c8405a', 15, 37271, { bevel: 4 }),
    ...[-1, 1].flatMap((d) => [pieza(blob(m + d * 48, 87, 4), NEGRO, 32), pieza(blob(m + d * 47, 88.6, 1.4), BLANCO, 35), liso(blob(m + d * 48, 87, 9), BLANCO, 28, 37273 + d, { bevel: 4 }), pieza(rod(m + d * 38, 99, m + d * 58, 95, 1.8), '#3f6a8a', 33), ...[0, 1, 2].map((k) => pieza(arco(m + d * (88 + k * 9), 48, 14, d > 0 ? -0.7 : Math.PI - 0.7, d > 0 ? 0.7 : Math.PI + 0.7, 1.4), '#3f6a8a', 24))]), pieza(blob(m - 9, 82, 1.8, 2.4), '#3f6a8a', 26), pieza(blob(m + 9, 82, 1.8, 2.4), '#3f6a8a', 26),
    liso(pts([m - 20, 100], [m + 22, 100], [m + 26, 134], [m + 10, 130]), '#4a82a8', 11, 37277, { bevel: 6, cast: 6 }), liso(join(8, blob(m, 26, 76, 40), rect(m - 76, -4, m + 76, 20, 4)), '#f0f6fa', 12, 37279, { bevel: 6 }), liso(join(12, blob(m, 54, 108, 54), rect(m - 108, -4, m + 108, 40, 6)), '#5a98c0', 9, 37281, { bevel: 16, cast: 9, shine: 0.4 }), ...[-1, 1].map((d, i) => liso(pts([m + d * 96, 40], [m + d * 142, 8], [m + d * 98, 10]), '#4a82a8', 14, 37283 + i, { bevel: 5, cast: 6 })),
    windowAt(32, 34, 34, 34, { trim: BLANCO, frame: '#2f5a7a', seed: 37285 }), windowAt(338, 34, 34, 34, { trim: BLANCO, frame: '#2f5a7a', seed: 37287 }), flowerBox(338, 24, 40, 37289, { flowers: ['#ff8ab4', BLANCO] }),
    molding(0, W, [[80, 88, 4]], BLANCO, { seed: 37291, cast: 5 }), plinth(0, W, 9, '#5a7a94', { seed: 37293 }), wall(0, W, 86, '#90bcd8', { seed: 37295, damp: 0.1 }), cielo(W, 37297),
  ], { lamps: [{ x: 32, up: 52, r: 30, k: 0.7 }, { x: 338, up: 52, r: 30, k: 0.7 }, { x: m, up: 30, r: 60, k: 0.6 }] });
}

/** El cañón: dispara papel picado los domingos. */
function canon() {
  const W = 356;
  const m = 150;
  const g = 0.34;
  const E = (l, a) => [m - 74 + l * Math.cos(g) - a * Math.sin(g), 48 + l * Math.sin(g) + a * Math.cos(g)];
  return casa(W, '#f4d0c8', 128, [
    // La rueda es la puerta.
    alto(door(m, 34, 40, '#e8a83a', { rise: 13, trim: CREMA, seed: 37301 }), 36), liso(blob(m, 26, 26), '#fff0d0', 31, 37303, { bevel: 2 }), ...Array.from({ length: 10 }, (_, k) => pieza(rod(...polar(m, 26, 26, (k * TAU) / 10 + 0.3), ...polar(m, 26, 37, (k * TAU) / 10 + 0.3), 2.6), '#c8783a', 28, { bevel: 2 })), liso(ring(blob(m, 26, 46), blob(m, 26, 36)), '#a8582a', 29, 37305, { bevel: 4, cast: 8 }),
    // El caño, con sus anillos, la mecha y los papelitos.
    ...[14, 74, 128].map((l, i) => liso(rod(...E(l, 25 - i * 2.4), ...E(l, -25 + i * 2.4), 5), ORO, 24, 37307 + i, { bevel: 3, shine: 0.9, cast: 4 })), alto(ojoDeBuey(...E(44, 1), 9, ORO, 37311), 23), alto(ojoDeBuey(...E(101, 0), 8, ORO, 37313), 23), liso(blob(...E(134, 0), 6, 17), NEGRO, 26, 37315, { bevel: 2 }), liso(join(5, pts(E(0, 25), E(0, -25), E(134, -18), E(134, 18)), blob(...E(2, 0), 25)), '#4a4a62', 17, 37317, { bevel: 14, shine: 0.8, cast: 9 }), pieza(curva([E(-10, 22), E(-16, 34), E(-8, 42), E(-14, 50)], 1.4), '#fff0d0', 20), liso(blob(...E(-14, 52), 4.4), '#ffb02a', 24, 37319, { bevel: 3, lit: hex('#ffe08a'), shine: 1 }),
    ...Array.from({ length: 16 }, (_, i) => { const [x, u] = E(156 + ((i * 29) % 58), -26 + ((i * 17) % 50)); return u > 126 ? [] : pieza(rect(x - 2.6, u - 1.8, x + 2.6, u + 1.8, 0.6, i), ['#ffcf3a', '#3f8fc0', '#4fae6a', '#e8567a', '#8a5fc0'][i % 5], 8, { bevel: 0.8 }); }).flat(),
    [[22, 8], [40, 8], [31, 22]].map(([x, u], i) => liso(blob(x, u, 9.4), '#3a3a50', 26 + i, 37321 + i, { bevel: 6, shine: 0.9, cast: 4 })),
    windowAt(248, 26, 36, 38, { trim: BLANCO, frame: '#a8503a', arch: 10, seed: 37325 }), flowerBox(248, 16, 42, 37327, { flowers: ['#ffcf3a', BLANCO] }),
    molding(0, W, [[78, 86, 4]], BLANCO, { seed: 37333, cast: 5 }), plinth(0, W, 9, '#a87868', { seed: 37335 }), wall(0, W, 84, '#f0a898', { seed: 37337, damp: 0.1 }), cielo(W, 37339),
  ], { lamps: [{ x: 248, up: 46, r: 32, k: 0.7 }, { x: E(44, 0)[0], up: E(44, 0)[1], r: 24, k: 0.9 }, { x: E(101, 0)[0], up: E(101, 0)[1], r: 22, k: 0.9 }] });
}

/** El timón: a babor, la panadería; a estribor, el colectivo. */
function timon() {
  const W = 344;
  const m = 190;
  const u = 68;
  return casa(W, '#d0e8e4', 128, [
    alto(door(m, 38, 46, '#e8432f', { rise: 14, trim: CREMA, seed: 37351 }), 34), liso(blob(m, u + 8, 9), ORO, 38, 37353, { bevel: 5, shine: 0.9 }),
    ...Array.from({ length: 8 }, (_, k) => { const a = (k * TAU) / 8 + TAU / 16; return Math.sin(a) < -0.8 ? [] : [liso(rod(...polar(m, u, 48, a), ...polar(m, u, 60, a), 4), '#c87a3a', 24, 37355 + k, { bevel: 3, cast: 4 }), liso(rod(...polar(m, u, 14, a), ...polar(m, u, 40, a), 3), '#c87a3a', 20, 37365 + k, { bevel: 2.4, cast: 3 })]; }).flat(), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 27, u - 1, 7.6, CREMA, 37375 + i), 20)),
    ...Array.from({ length: 16 }, (_, k) => pieza(blob(...polar(m, u, 44, (k * TAU) / 16), 1.6), ORO, 31, { shine: 0.9 })), liso(ring(blob(m, u, 51), blob(m, u, 38)), '#a8582a', 25, 37377, { bevel: 5, cast: 8, shine: 0.4 }), liso(blob(m, u, 39), '#f4fbff', 11, 37379, { bevel: 2 }), liso(rect(m - 50, -4, m + 50, 20, 5), '#8a4a24', 22, 37381, { bevel: 4, cast: 6 }),
    // Las sogas con salvavidas.
    [[52, 52], [310, 52]].map(([x, y], i) => [{ d: ring(blob(x, y + 34, 11), blob(x, y + 34, 5)), color: (a, b) => hex(mod(Math.floor((Math.atan2(H - b - y - 34, a - x) / TAU) * 8 + 0.5), 2) ? '#e8432f' : '#ffffff'), tall: 12, bevel: 4, cast: 4 }, windowAt(x, 28, 42, 34, { trim: BLANCO, frame: '#2f7a74', seed: 37383 + i }), flowerBox(x, 18, 48, 37387 + i, { flowers: ['#ffcf3a', '#e8567a'] })]),
    molding(0, W, [[100, 107, 4]], BLANCO, { seed: 37393, cast: 5 }), plinth(0, W, 9, '#5a8a84', { seed: 37395 }), wall(0, W, 105, '#9cd4cc', { seed: 37397, damp: 0.1 }), cielo(W, 37399),
  ], { lamps: [{ x: 52, up: 46, r: 32, k: 0.7 }, { x: 310, up: 46, r: 32, k: 0.7 }, { x: m - 27, up: u, r: 22, k: 0.9 }, { x: m + 27, up: u, r: 22, k: 0.9 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];

/** Mapas: todos con una X, ninguno con escala. */
const mapas = () => local({
  ...BASE, w: 214, wall: '#f4dca8', seed: 37400, name: 'MAPAS', board: { bg: '#8a5a24', fg: '#ffffff', edge: '#ffe08a', cap: 14, lit: BLANCO }, stripes: ['#c88a3a', '#fffaea'], front: '#5a3414', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, w, h, i) => [pieza(join(0, rod(x + w * 0.4, u + h * 0.5, x + w * 0.66, u + h * 0.72, 1.3), rod(x + w * 0.66, u + h * 0.5, x + w * 0.4, u + h * 0.72, 1.3)), '#e8432f', 22), ...[0, 1, 2, 3, 4].map((k) => pieza(rod(x - w * 0.7 + k * w * 0.21, u + h * (0.24 + 0.05 * k + 0.05 * Math.sin(k * 2)), x - w * 0.6 + k * w * 0.21, u + h * (0.27 + 0.05 * k + 0.05 * Math.sin(k * 2)), 0.9), '#7a4a24', 21)), pieza(blob(x - w * 0.36, u + h * 0.72, w * 0.3, h * 0.13), '#7ac0d8', 20), pieza(blob(x + w * 0.2, u + h * 0.36, w * 0.34, h * 0.13), '#a8c86a', 19), liso(rect(x - w, u, x + w, u + h, 2), i % 2 ? '#f4e0b0' : '#ecd49a', 14, 37401 + i, { bevel: 1.6, cast: 4 }), ...[0, 1].map((k) => liso(rod(x - w - 1, u + k * h, x + w + 1, u + k * h, 2.4), '#d8b878', 18, 37405 + i * 2 + k, { bevel: 2, cast: 2 }))];
    return adentro(uno(X(0.24), u0 + 16, 27, 42, 0), uno(X(0.75), u0 + 16, 27, 42, 1), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Parches: de lunes a viernes, y uno de gala. */
const parches = () => local({
  ...BASE, w: 210, wall: '#e0c8f0', seed: 37430, name: 'PARCHES', board: { bg: '#3a2f52', fg: '#ffffff', edge: '#ffcf3a', cap: 12, lit: BLANCO }, stripes: ['#5a4a82', '#fffbf4'], front: '#241c38', back: '#fbf8ff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, m, i) => [m === 1 ? pieza(f.star(x, u + 11 * s, 4 * s), ORO, 24) : m === 2 ? calavera(x, u + 12 * s, 0.6 * s, 20) : pieza(blob(x, u + 11 * s, 2.4 * s), '#fff0d0', 23), liso(join(3 * s, blob(x, u + 12 * s, 11 * s, 9 * s), blob(x, u + 8 * s, 7 * s, 8 * s)), col, 17, 37431 + i, { bevel: 4 * s, cast: 3, shine: 0.4 }), pieza(join(0, rod(x - 9 * s, u + 16 * s, x - 17 * s, u + 25 * s, 0.9 * s), rod(x + 9 * s, u + 16 * s, x + 17 * s, u + 25 * s, 0.9 * s)), NEGRO, 14)].flat();
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 40, 0.92, ['#e8432f', '#3a3444', '#3f8fc0'][i], [0, 2, 1][i], i)), [0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 7, 1.06, ['#3a3444', '#e8567a', '#4fae6a'][i], [1, 0, 2][i], i + 3)), estantes(x0, x1, u0)); },
});
/** Catalejos: se ve hasta la otra cuadra. */
const catalejos = () => local({
  ...BASE, w: 228, wall: '#b8d8f0', seed: 37460, name: 'CATALEJOS', board: { bg: '#2f4f8a', fg: '#ffffff', edge: '#ffcf3a', cap: 11, lit: BLANCO }, stripes: ['#4a72b8', '#fffbf0'], front: '#1c3058', back: '#f8fbff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, g, col, i) => { const E = (l) => [x + l * s * Math.cos(g), u + l * s * Math.sin(g)]; return [pieza(blob(...E(23), 2.6 * s, 6.4 * s), '#bfe8ff', 25, { shine: 1 }), ...[[-22, 3.6], [-6, 5], [9, 6.4], [22, 7.4]].map(([l, r], k) => liso(blob(...E(l), r * 0.6 * s, r * s), ORO, 22, 37461 + i * 9 + k, { bevel: 2, shine: 0.9 })), liso(join(0, rod(...E(-20), ...E(-6), 3 * s), rod(...E(-6), ...E(9), 4.4 * s), rod(...E(9), ...E(20), 5.8 * s)), col, 18, 37465 + i * 9, { bevel: 3.4 * s, shine: 0.6, cast: 4 })]; };
    return adentro(uno(X(0.26), u0 + 50, 0.94, 0.12, '#8a4a2a', 0), uno(X(0.75), u0 + 50, 0.94, 0.12, '#3f8f5a', 1), uno(X(0.3), u0 + 18, 1.2, 0.2, '#e8432f', 2), uno(X(0.77), u0 + 16, 1.1, 0.16, '#8a5fc0', 3), estantes(x0, x1, u0)); },
});
/** Garfios: para zurdos y para diestros. */
const garfios = () => local({
  ...BASE, w: 204, wall: '#f0c0b0', seed: 37500, name: 'GARFIOS', board: { bg: '#a82f2a', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#d8544a', '#fffaf4'], front: '#5f1a16', back: '#fffaf4', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, d, col, i) => [liso(curva([[x, u + 12 * s], [x, u + 18 * s], ...Array.from({ length: 11 }, (_, k) => polar(x + d * 6 * s, u + 22 * s, 7.4 * s, d > 0 ? Math.PI - k * 0.42 : k * 0.42))], 1.7 * s), PLATA, 19, 37501 + i, { bevel: 1.6 * s, shine: 1, cast: 3 }), pieza(rect(x - 6.4 * s, u + 9.6 * s, x + 6.4 * s, u + 12.4 * s, 0.8), ORO, 21, { shine: 0.9 }), liso(pts([x - 6 * s, u + 12 * s], [x + 6 * s, u + 12 * s], [x + 8 * s, u], [x - 8 * s, u]), col, 17, 37511 + i, { bevel: 3 * s, cast: 3 })];
    return adentro([0.16, 0.5, 0.84].map((k, i) => uno(X(k), u0 + 38, 0.62, i % 2 ? -1 : 1, ['#8a4a2a', '#3f6ab0', '#4fae6a'][i], i)), [0.26, 0.72].map((k, i) => uno(X(k), u0 + 4, 1.04, i ? -1 : 1, ['#e8432f', '#3a3444'][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Tricornios: en punta por los tres lados. */
const tricornios = () => local({
  ...BASE, w: 232, wall: '#c0e4d0', seed: 37530, name: 'TRICORNIOS', board: { bg: '#1f6a5a', fg: '#ffffff', edge: '#ffcf3a', cap: 10.4, lit: BLANCO }, stripes: ['#3f9a84', '#fffbf0'], front: '#0f4038', back: '#f6fffa',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, cal, i) => [cal ? calavera(x, u + 12 * s, 0.62 * s, 26) : pieza(f.star(x, u + 11 * s, 4.4 * s), ORO, 27), pieza(curva([[x - 25 * s, u + 11 * s], [x - 13 * s, u + 18 * s], [x, u + 21 * s], [x + 13 * s, u + 18 * s], [x + 25 * s, u + 11 * s]], 1.3 * s), ORO, 24, { shine: 0.9 }), liso(join(3 * s, pts([x - 24 * s, u + 10 * s], [x - 12 * s, u + 17 * s], [x, u + 20 * s], [x + 12 * s, u + 17 * s], [x + 24 * s, u + 10 * s], [x, u + 2 * s])), col, 20, 37531 + i, { bevel: 4 * s, cast: 4 }), liso(blob(x, u + 20 * s, 12 * s, 9 * s), col, 14, 37541 + i, { bevel: 5 * s, cast: 2 })];
    return adentro(uno(X(0.25), u0 + 38, 0.86, '#c8323a', 0, 0), uno(X(0.75), u0 + 38, 0.86, '#2f4f8a', 1, 1), uno(X(0.25), u0 + 5, 1, '#3a3444', 1, 2), uno(X(0.75), u0 + 5, 1, '#6a4aa0', 0, 3), estantes(x0, x1, u0)); },
});
/** Anclas: para que no se vuele el mantel. */
const anclas = () => local({
  ...BASE, w: 200, wall: '#c8d4e4', seed: 37570, name: 'ANCLAS', board: { bg: '#3a4a68', fg: '#ffffff', edge: '#8ad0ff', cap: 13, lit: BLANCO }, stripes: ['#5a7298', '#fffdf6'], front: '#232f48', back: '#f8fbff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => liso(ancla(x, u, s), col, 17 + (i % 2) * 3, 37571 + i, { bevel: 2.2 * s, shine: 0.7, cast: 4 });
    return adentro(uno(X(0.24), u0 + 5, 1.5, '#4a5a78', 0), uno(X(0.62), u0 + 5, 0.92, '#e8432f', 1), uno(X(0.86), u0 + 5, 0.8, ORO, 2), uno(X(0.62), u0 + 38, 0.72, '#3f8fc0', 3), uno(X(0.87), u0 + 38, 0.72, '#4fae6a', 4), c.board(X(0.47), x1, u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Sogas: por metro, con nudo incluido. */
const sogas = () => local({
  ...BASE, w: 206, wall: '#f4e0c0', seed: 37600, name: 'SOGAS', board: { bg: '#c86a2a', fg: '#ffffff', edge: '#ffe08a', cap: 14, lit: BLANCO }, stripes: ['#e89450', '#fffaf0'], front: '#7a3a12', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const trenza = (a, b) => (x, y) => mixColor(hex(a), hex(b), mod(x + y * 0.8, 4) < 1.3 ? 1 : 0);
    const rollo = (x, u, r, n, a, b, i) => Array.from({ length: n }, (_, k) => ({ d: rod(x - r, u + 4 + k * 7, x + r, u + 4 + k * 7, 4), color: trenza(a, b), tall: 17 + (k % 2), bevel: 3.4, skin: 0.4, cast: 3 }));
    const colgada = (x, u, r, a, b) => [pieza(rect(x - 2, u + r, x + 2, u + r + 8, 1), PLATA, 22), { d: ring(blob(x, u, r * 0.76, r), blob(x, u, r * 0.4, r * 0.62)), color: trenza(a, b), tall: 17, bevel: 3.6, skin: 0.4, cast: 4 }, { d: rod(x - r * 0.5, u - r * 0.1, x + r * 0.5, u + r * 0.1, 2.6), color: trenza(b, a), tall: 21, bevel: 2, cast: 2 }];
    return adentro(colgada(X(0.2), u0 + 52, 13, '#e8c080', '#a87a40'), colgada(X(0.5), u0 + 52, 13, '#ff8a7a', '#c8323a'), colgada(X(0.8), u0 + 52, 13, '#8ac8f0', '#2f6aa0'), rollo(X(0.22), u0 + 4, 17, 4, '#f0d8a8', '#b88a4a', 0), rollo(X(0.76), u0 + 4, 20, 4, '#a8dc9a', '#4a9a4a', 1), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});

// ================================================================== paredones

/** El kraken, que sólo quiere que le devuelvan la pelota. */
function paredonKraken() {
  const W = 272;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 37651 + i));
  const brazo = (puntos, i) => [...puntos.slice(1, -1).map(([x, u], k) => P(blob(x, u, 2.4 - k * 0.3), '#ffc0d8', 1)), P(curva(puntos, 6.4), i % 2 ? '#a85ac0' : '#9a4ab4', 2)];
  return casa(W, '#c0e4f0', top, [
    ...[-1, 1].flatMap((d) => [P(blob(136 + d * 13, 56, 3.4, 4.4), NEGRO, 3), P(blob(136 + d * 13, 57, 8, 9), BLANCO, 4)]), P(curva([[126, 40], [136, 36], [146, 40]], 1.6), NEGRO, 3), P(blob(116, 45, 4, 2.6), '#ff9ac0', 5), P(blob(156, 45, 4, 2.6), '#ff9ac0', 5),
    P(blob(224, 74, 8), '#ff8a2a', 6), P(curva([[217, 78], [224, 74], [231, 78]], 0.8), BLANCO, 7), brazo([[160, 24], [186, 22], [204, 40], [212, 60], [222, 64]], 0), brazo([[112, 24], [86, 22], [68, 40], [64, 62], [50, 72]], 1), brazo([[156, 18], [190, 10], [224, 18], [240, 34]], 1), brazo([[116, 18], [82, 10], [46, 18], [30, 36]], 0),
    P(join(8, blob(136, 58, 31, 31), rect(112, 12, 160, 50, 8)), '#b86ad0', 8), ...Array.from({ length: 15 }, (_, i) => P(blob(i * 20 - 4, 3, 13, 9), i % 2 ? '#3f98d0' : '#2f7ab8', 9)), ...[[20, 84], [92, 82], [180, 86], [256, 76]].map(([x, u]) => P(blob(x, u, 3), '#c8f0ff', 10)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 37671, { cast: 4 }), wall(0, W, top, '#6ac4d8', { seed: 37673, rough: 0.8 }),
  ]);
}
/** El abordaje: la batalla de almohadas más grande de los siete barrios. */
function paredonAbordaje() {
  const W = 268;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 37681 + i));
  const barco = (x, d, casco, i) => [...calavera(x, 60, 0.9, 1).map((p) => firme({ ...p, tall: 0.4, cast: 0, bevel: 0.5 })), P(pts([x - 22, 78], [x + 22, 78], [x + 26, 44], [x - 26, 44]), i ? '#fff0d0' : '#3a3444', 1), P(rod(x, 34, x, 86, 1.6), '#6a3f1c', 2), P(pts([x, 90], [x + d * 16, 86], [x, 82]), '#e8432f', 3), ...[-18, 0, 18].map((k) => P(blob(x + k, 25, 4), '#ffcf3a', 4)), P(pts([x - 42, 36], [x + 42, 36], [x + 32, 10], [x - 32, 10]), casco, 5)];
  return casa(W, '#ffe0c0', top, [
    barco(62, 1, '#c8643a', 0), barco(206, -1, '#3f8f6a', 1),
    ...[[118, 62, 0.3], [140, 74, -0.4], [150, 52, 0.8]].map(([x, u, g], i) => P(rect(x - 9, u - 6, x + 9, u + 6, 3.4, g), [BLANCO, '#ffd0e0', '#d0e8ff'][i], 6)), ...Array.from({ length: 11 }, (_, i) => P(blob(108 + ((i * 23) % 54), 42 + ((i * 17) % 44), 2, 1.1), BLANCO, 7)),
    ...Array.from({ length: 15 }, (_, i) => P(blob(i * 20 - 4, 6, 13, 9), i % 2 ? '#4aa4dc' : '#3788c4', 8)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 37701, { cast: 4 }), wall(0, W, top, '#ffb070', { seed: 37703, rough: 0.8 }),
  ]);
}
/** El paredón del ceibo, con lugar para una cartelera. */
function paredonCeibo() {
  const W = 208;
  const flores = ['#e8322f', '#ff6a4a'];
  return casa(W, '#d8c8a8', 100, [
    ...[[12, 37711], [196, 37713]].map(([x, s]) => copa(x, 18, 18, 36, s, { size: 4, flowers: flores, blooms: 16 })), copa(56, 102, 44, 8, 37715, { size: 3, flowers: flores, blooms: 20 }), copa(154, 102, 44, 8, 37717, { size: 3, flowers: flores, blooms: 20 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 37719, cast: 4 }),
    { ...plinth(0, W, 8, '#6a6472', { seed: 37721 }), soft: true }, brickWall(0, W, 100, { seed: 37723, colors: ['#d8a878', '#e4b888', '#c89868'], mortar: '#f8ecd8' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Cocos: bajados a mano, uno por uno. */
const esquinaCocos = () => esquina({
  side: 'left', wall: '#c8ecd8', trim: '#ffffff', front: '#1f5a44', name: 'COCOS', board: { bg: '#2f8a5a', fg: '#ffffff', edge: '#ffe08a', cap: 12, lit: BLANCO }, stripes: ['#4fae7a', '#fffdf4'], back: '#fbfff6', lit: '#ffeab0', seed: 37740,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 37741 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const entero = (x, u, r, i) => [...[-1, 1].map((d) => pieza(blob(x + d * r * 0.3, u + r * 1.3, r * 0.13), '#3a1f10', 23)), pieza(blob(x, u + r * 0.96, r * 0.13), '#3a1f10', 23), liso(blob(x, u + r, r), i % 2 ? '#8a5228' : '#7a4420', 16, 37743 + i, { bevel: r * 0.7, skin: 1, cast: 4 })];
    const trago = (x, u, r, i) => [liso(pts([x + r * 0.4, u + r * 2.5], [x + r * 1.5, u + r * 2.2], [x + r * 1.1, u + r * 3.1]), ['#e8432f', '#8a5fc0', '#ff8a2a'][i % 3], 25, 37751 + i, { bevel: 1.4 }), pieza(rod(x - r * 0.2, u + r * 1.4, x - r * 0.7, u + r * 2.9, r * 0.11), '#ff6a8a', 24), pieza(blob(x, u + r * 1.56, r * 0.74, r * 0.2), '#fffaf0', 22), liso(blob(x, u + r * 1.56, r * 0.96, r * 0.32), '#fff0d8', 20, 37755 + i, { bevel: 1.6 }), liso(join(0, blob(x, u + r * 0.96, r)), '#7a4420', 15, 37759 + i, { bevel: r * 0.6, skin: 1, cast: 4 })];
    return adentro([0.2, 0.5, 0.8].map((k, i) => entero(X(k), u0 + 42, 9.4, i)), [0.18, 0.5, 0.82].map((k, i) => trago(X(k), u0 + 5, 10.6, i)), c.board(x0, x1, u0 + 41, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Cornalitos: la pesca del día, traída en el 71. */
const esquinaCornalitos = () => esquina({
  side: 'right', wall: '#c0dcf0', trim: '#ffffff', front: '#1f4a78', name: 'CORNALITOS', board: { bg: '#e8a02a', fg: '#ffffff', edge: '#fff0c0', cap: 9, lit: BLANCO }, stripes: ['#4a8ac8', '#ffffff'], back: '#f6fbff', lit: '#ffeab8', seed: 37780,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 37781, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const pez = (x, u, l, g, col, tall) => { const E = (a, b) => [x + a * Math.cos(g) - b * Math.sin(g), u + a * Math.sin(g) + b * Math.cos(g)]; return [pieza(blob(...E(l * 0.6, l * 0.08), l * 0.09), NEGRO, tall + 3), { d: join(1, rod(...E(-l * 0.5, 0), ...E(l * 0.6, 0), l * 0.24), pts(E(-l * 0.5, 0), E(-l, l * 0.34), E(-l, -l * 0.34))), color: hex(col), tall, bevel: l * 0.2, shine: 0.7, skin: 0.4, cast: 2 }]; };
    const cono = (x, u, s, col, i) => [...[-0.5, -0.22, 0.06, 0.3, 0.55].flatMap((g, k) => pez(x + (k - 2) * 5.6 * s, u + (27 + (k % 2) * 4) * s, 10 * s, Math.PI / 2 - g, k % 2 ? '#f0b04a' : '#e09a34', 15 + (k % 2) * 2)), pieza(rect(x - 9 * s, u + 11 * s, x + 9 * s, u + 14 * s, 0.6), BLANCO, 24), liso(pts([x - 16 * s, u + 23 * s], [x + 16 * s, u + 23 * s], [x + 9 * s, u], [x - 9 * s, u]), col, 21, 37783 + i, { bevel: 3, cast: 4 })];
    return adentro(cono(X(0.5), u0 + 5, 1.2, '#e8432f', 0), cono(X(0.17), u0 + 5, 0.94, '#3f8fc0', 1), cono(X(0.83), u0 + 5, 0.94, '#4fae6a', 2), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const ORTUZAR = {
  'casa-galeon': galeon,
  'casa-cofre': cofre,
  'casa-loro': casaLoro,
  'casa-isla': isla,
  'casa-tiburon': tiburon,
  'casa-botella': botella,
  'casa-canon': canon,
  'casa-timon': timon,
  mapas,
  parches,
  catalejos,
  garfios,
  tricornios,
  anclas,
  sogas,
  'paredon-kraken': paredonKraken,
  'paredon-abordaje': paredonAbordaje,
  'paredon-ceibo': paredonCeibo,
  'esquina-cocos': esquinaCocos,
  'esquina-cornalitos': esquinaCornalitos,
};
