// Las casas de Saavedra: la del tronco, la del topo, la del hongo, la zapatilla, la del búho, la del cucú, la de la pelota y el
// polideportivo; los negocios para una tarde en el parque, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni clubes, ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, molding, plinth, pot, rect, ring, rod, wall, wallLamp, windowAt, Y } from './piezas.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA, MADERA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de', '#a8683a'];
const VIVOS = ['#e8432f', '#3f8fc0', '#ffcf3a', '#4fae6a', '#8a5fc0', '#ff8a3a', '#e8567a', '#3fa8a0'];
export const copa = (x, u, rx, ry, seed, more = {}) => bush(x, u, rx, ry, seed, { leaves: Math.round(rx * ry * 0.16) + 40, size: 5, ...more });
export const polar = (x, u, r, a) => [x + r * Math.cos(a), u + r * Math.sin(a)];
export const curva = (puntos, r) => join(0, ...puntos.slice(1).map((p, i) => rod(...puntos[i], ...p, r)));
export const texto = (t, cap, x, u, color, tall) => pieza(letters(t, cap, x, Y(u) - cap / 2), color, tall, { bevel: 0.6 });
/** Todo lo de una lista, más adelante. */
export const alto = (parts, k) => [parts].flat(9).map((p) => ({ ...p, tall: (p.tall ?? 1) + k }));

// ================================================================== lo que se repite

/** Una ventana redonda, con su marco y su cruz. */
export const ojoDeBuey = (x, u, r, color, seed, tall = 7) => [
  pieza(join(0, rod(x - r, u, x + r, u, 0.9), rod(x, u - r, x, u + r, 0.9)), color, tall + 2), liso(ring(blob(x, u, r + 3.6), blob(x, u, r - 0.6)), color, tall, seed, { bevel: 2, cast: 4 }),
  { d: blob(x, u, r + 1), color: (px, y) => mixColor(hex('#4a6ab0'), hex('#a8d8f8'), Math.min(1, Math.max(0, (H - y - u + r) / (2 * r)))), tall: tall - 4, bevel: 0.6, skin: 0, shine: 0.8, lit: hex('#ffd98c') },
];
/** La pelota de gajos: el del medio, los cinco de alrededor y las costuras. */
const futbol = (x, u, r, seed, tall, turn = 0.3) => {
  const gajo = (a, b, s, g) => pts(...Array.from({ length: 5 }, (_, k) => polar(a, b, s, g + (k * TAU) / 5)));
  return [
    pieza(gajo(x, u, r * 0.34, turn), NEGRO, tall + 2, { bevel: 0.6 }), ...Array.from({ length: 5 }, (_, k) => { const g = turn + (k * TAU) / 5; return [pieza(gajo(...polar(x, u, r * 0.8, g), r * 0.23, g + Math.PI), NEGRO, tall + 2, { bevel: 0.6 }), pieza(rod(...polar(x, u, r * 0.34, g), ...polar(x, u, r * 0.62, g), r * 0.025), '#8a8894', tall + 1)]; }).flat(),
    liso(blob(x, u, r), '#fffdf6', tall, seed, { bevel: r * 0.4, cast: 5, shine: 0.5 }),
  ];
};
/** La anaranjada, con sus rayas. */
const basquet = (x, u, r, seed, tall) => [pieza(join(0, rod(x - r * 0.94, u, x + r * 0.94, u, r * 0.05), rod(x, u - r * 0.94, x, u + r * 0.94, r * 0.05), curva([[x - r * 0.66, u + r * 0.66], [x - r * 0.4, u], [x - r * 0.66, u - r * 0.66]], r * 0.05), curva([[x + r * 0.66, u + r * 0.66], [x + r * 0.4, u], [x + r * 0.66, u - r * 0.66]], r * 0.05)), NEGRO, tall + 2, { bevel: 0.4 }), liso(blob(x, u, r), '#f08a3a', tall, seed, { bevel: r * 0.4, cast: 4 })];
const tenis = (x, u, r, seed, tall) => [pieza(join(0, curva([[x - r * 0.7, u + r * 0.62], [x - r * 0.2, u + r * 0.3], [x - r * 0.1, u - r * 0.4], [x - r * 0.4, u - r * 0.84]], r * 0.08), curva([[x + r * 0.6, u + r * 0.72], [x + r * 0.4, u + r * 0.1], [x + r * 0.9, u - r * 0.2]], r * 0.08)), BLANCO, tall + 2, { bevel: 0.4 }), liso(blob(x, u, r), '#c8e83a', tall, seed, { bevel: r * 0.4, cast: 4 })];
/** Hojitas que caen de un árbol. */
const corteza = (x, y) => 0.5 + 0.5 * Math.sin(x * 0.55 + 2.4 * Math.sin(y * 0.07));

// ================================================================== casas

/** La del tronco: la puerta está entre las raíces y arriba hay nido. */
function tronco() {
  const W = 326;
  const m = 150;
  const palo = (d, tall, more = {}) => ({ d, color: (x, y) => mixColor(hex('#8a5430'), hex('#c08850'), corteza(x, y)), tall, bevel: 9, skin: 0.6, cast: 7, ...more });
  return casa(W, '#a8d8ec', 118, [
    alto(door(m, 38, 48, '#4fae6a', { rise: 17, trim: '#ffe0a0', seed: 29001 }), 20), ojoDeBuey(m - 42, 62, 10, '#ffe0a0', 29003, 20), ojoDeBuey(m + 44, 72, 11, '#ffe0a0', 29004, 20), ojoDeBuey(m + 2, 90, 9, '#ffe0a0', 29005, 20),
    // El nido, con tres pichones pidiendo la merienda.
    ...[-9, 0, 9].flatMap((d, i) => [pieza(pts([256 + d - 2.6, 97], [256 + d + 2.6, 97], [256 + d, 104]), '#ff8a2a', 22), ...[-1, 1].map((e) => pieza(blob(256 + d + e * 2.4, 98.6, 0.9), NEGRO, 23)), liso(blob(256 + d, 96, 5.4, 6.4), ['#ffcf3a', '#ffe07a', '#ffcf3a'][i], 17, 29007 + i, { bevel: 3 })]), liso(join(2, blob(256, 87, 21, 6.6)), '#a87840', 19, 29011, { bevel: 4, cast: 5, skin: 1.4 }),
    palo(join(5, curva([[m + 40, 76], [m + 78, 80], [m + 124, 82]], 6.4), rod(m + 98, 82, m + 116, 100, 4)), 13), palo(join(5, curva([[m - 40, 82], [m - 78, 96], [m - 112, 98]], 6), rod(m - 80, 95, m - 92, 116, 4)), 12),
    palo(join(10, rect(m - 56, 8, m + 58, 130, 18), blob(m - 70, 4, 30, 16), blob(m + 74, 4, 32, 17), blob(m, 2, 40, 10)), 10, { bevel: 16, cast: 9 }),
    // El hamaquero de goma cuelga de la rama de la izquierda.
    liso(ring(blob(46, 34, 14), blob(46, 34, 7)), '#3a3444', 14, 29013, { bevel: 4, cast: 5 }), pieza(rod(46, 48, 46, 98, 1), '#e8c890', 9),
    copa(34, 118, 40, 19, 29015), copa(m, 136, 80, 16, 29017), copa(292, 116, 40, 18, 29019), copa(16, 6, 28, 14, 29021, { flowers: ['#ffcf3a', BLANCO], blooms: 8 }), copa(300, 6, 36, 16, 29023, { flowers: ['#e8567a', BLANCO], blooms: 9 }), copa(250, 4, 26, 10, 29025), cielo(W, 29027),
  ], { lamps: [{ x: m, up: 44, r: 38, k: 0.7 }, { x: m - 42, up: 62, r: 24, k: 0.7 }, { x: m + 44, up: 72, r: 26, k: 0.7 }, { x: m + 2, up: 90, r: 22, k: 0.7 }] });
}

/** La del topo, que se asomó en el techo y se quedó a mirar. */
function topo() {
  const W = 388;
  const x = 194;
  const mano = (d) => [...[0, 1, 2, 3].map((k) => liso(blob(x + d * 62 + (k - 1.5) * 5, 82, 3, 5), '#ffb8a8', 22, 29041 + k + d * 5, { bevel: 2 })), liso(blob(x + d * 62, 89, 13, 8), '#ff9a90', 19, 29051 + d, { bevel: 4, cast: 4 })];
  return casa(W, '#f4d8a0', 78, [
    mano(1), mano(-1), ...[-1, 1].flatMap((d) => [pieza(ring(blob(x + d * 14, 112, 9.6), blob(x + d * 14, 112, 7.6)), ORO, 24, { shine: 0.8 }), pieza(blob(x + d * 14 + 1.4, 113, 1.2), BLANCO, 25), pieza(blob(x + d * 14, 111.6, 3, 3.4), NEGRO, 23, { shine: 0.9 }), pieza(blob(x + d * 14, 112, 8), BLANCO, 21), pieza(join(0, rod(x + d * 18, 95, x + d * 32, 98, 0.7), rod(x + d * 18, 93, x + d * 32, 92, 0.7)), NEGRO, 23)]), pieza(rod(x - 5, 113, x + 5, 113, 1.2), ORO, 24),
    ...[-3, 3].map((d) => pieza(rect(x + d - 2.6, 80, x + d + 2.6, 87, 1), BLANCO, 23)), liso(blob(x, 99, 8, 6), '#ff7a8a', 25, 29055, { bevel: 4, shine: 0.8 }), liso(blob(x, 93, 20, 11), '#a88a94', 20, 29057, { bevel: 6 }), liso(blob(x, 96, 46, 36), '#6a5870', 14, 29059, { bevel: 18, cast: 7, shine: 0.3 }),
    // El montón de tierra.
    ...[[82, 84, 5], [112, 90, 4], [232, 88, 5], [252, 82, 4], [98, 80, 3]].map(([a, u, r], i) => liso(blob(a, u, r), '#c08a54', 18, 29061 + i, { bevel: 3 })), liso(join(6, blob(x - 56, 78, 46, 16), blob(x + 56, 78, 46, 16), blob(x, 74, 60, 14)), '#a06a3c', 11, 29067, { bevel: 8, cast: 6, skin: 1.4 }),
    door(x, 42, 50, '#8a5fc0', { rise: 14, trim: BLANCO, seed: 29069 }), wallLamp(x - 34, 46, -1), wallLamp(x + 34, 46, 1), [44, W - 44].map((a, i) => [windowAt(a, 22, 44, 34, { trim: BLANCO, frame: '#6a4a9a', arch: 8, seed: 29071 + i }), flowerBox(a, 12, 50, 29073 + i, { flowers: ['#c89af0', '#ffcf3a'] })]),
    molding(0, W, [[72, 79, 4.4]], CREMA, { seed: 29075, cast: 5 }), plinth(0, W, 9, '#a87a44', { seed: 29077 }), wall(0, W, 76, '#fbe2b0', { seed: 29079, damp: 0.2 }), copa(20, 84, 26, 11, 29081), copa(W - 20, 84, 26, 11, 29083), cielo(W, 29085),
  ], { lamps: [{ x: x - 34, up: 48, r: 26, k: 0.9 }, { x: x + 34, up: 48, r: 26, k: 0.9 }, { x: 44, up: 40, r: 30, k: 0.5 }, { x: W - 44, up: 40, r: 30, k: 0.5 }] });
}

/** La del hongo: cuando llueve, es la única que sonríe. */
function hongo() {
  const W = 306;
  const m = 153;
  const lunar = (x, u, rx, ry, i) => liso(blob(x, u, rx, ry), '#fffaf0', 21, 29101 + i, { bevel: 3, cast: 2 });
  return casa(W, '#a8d8ec', 118, [
    [[m, 116, 18, 9], [m - 54, 104, 14, 9], [m + 56, 102, 15, 9], [m - 96, 84, 11, 7], [m + 96, 82, 10, 7], [m + 20, 92, 9, 6], [m - 26, 88, 10, 6]].map((p, i) => lunar(...p, i)),
    pieza(rect(m - 112, 69, m + 112, 74, 2.4), '#ffe8c8', 20), liso(join(4, pts([m - 126, 72], [m - 118, 90], [m - 96, 108], [m - 60, 122], [m, 130], [m + 60, 122], [m + 96, 108], [m + 118, 90], [m + 126, 72])), '#e8432f', 15, 29111, { bevel: 14, cast: 9, shine: 0.6 }),
    alto(door(m, 42, 50, '#3f8fc0', { rise: 17, trim: BLANCO, seed: 29113 }), 10), ojoDeBuey(m - 50, 40, 11, '#e8703a', 29115, 17), ojoDeBuey(m + 50, 40, 11, '#e8703a', 29116, 17), ...[-1, 1].map((d) => alto(flowerBox(m + d * 50, 18, 32, 29118 + d, { flowers: ['#ffcf3a', '#e8567a'] }), 12)),
    liso(join(6, rect(m - 78, -8, m + 78, 76, 16), blob(m - 76, 4, 20, 14), blob(m + 76, 4, 20, 14)), '#fff0d4', 9, 29121, { bevel: 12, cast: 7 }),
    // Dos honguitos más, por si vienen visitas.
    ...[[26, 1, '#ff8a3a'], [W - 24, 0.8, '#8a5fc0']].flatMap(([x, s, color], i) => [pieza(blob(x - 6 * s, 37 * s, 3 * s, 2 * s), BLANCO, 16), pieza(blob(x + 7 * s, 33 * s, 2.6 * s, 1.8 * s), BLANCO, 16), liso(pts([x - 19 * s, 28 * s], [x - 13 * s, 38 * s], [x, 44 * s], [x + 13 * s, 38 * s], [x + 19 * s, 28 * s]), color, 11, 29123 + i, { bevel: 5, cast: 5, shine: 0.6 }), liso(rect(x - 6 * s, -3, x + 6 * s, 30 * s, 3), '#fff0d4', 8, 29125 + i, { bevel: 3 })]), copa(66, 4, 30, 10, 29127), copa(244, 4, 30, 10, 29129), cielo(W, 29131),
  ], { lamps: [{ x: m, up: 46, r: 42, k: 0.7 }, { x: m - 50, up: 40, r: 26, k: 0.7 }, { x: m + 50, up: 40, r: 26, k: 0.7 }] });
}

/** La zapatilla: nadie encontró la otra. */
function zapatilla() {
  const W = 340;
  const cordon = (x, u, i) => liso(rod(x - 13, u + 5, x + 13, u - 5, 3), BLANCO, 24, 29141 + i, { bevel: 2, cast: 3 });
  const cuero = pts([26, 24], [24, 74], [30, 112], [40, 122], [104, 122], [116, 112], [150, 88], [196, 70], [250, 66], [290, 58], [310, 40], [312, 24]);
  return casa(W, '#a8d8ec', 118, [
    [[128, 106], [146, 95], [165, 85], [185, 77]].map(([x, u], i) => cordon(x, u, i)), pieza(join(0, blob(118, 122, 7, 4), blob(134, 124, 7, 4)), BLANCO, 25, { bevel: 2 }),
    alto(door(76, 38, 52, '#ffcf3a', { rise: 13, trim: BLANCO, seed: 29147 }), 22), ojoDeBuey(142, 54, 11, BLANCO, 29149, 22), ojoDeBuey(188, 46, 10, BLANCO, 29150, 22), ojoDeBuey(76, 96, 9, BLANCO, 29151, 22),
    // El rayo del costado, la puntera y la suela.
    pieza(pts([212, 60], [238, 58], [228, 46], [246, 44], [214, 26], [222, 40], [206, 42]), '#ffcf3a', 21), liso(join(6, blob(292, 34, 28, 22)), '#fffaf0', 19, 29153, { bevel: 9, cast: 4 }), ...Array.from({ length: 13 }, (_, k) => pieza(rect(34 + k * 23, 5, 38 + k * 23, 13, 1), '#e8432f', 25)), liso(join(2, rect(16, 0, 326, 20, 9)), '#fffaf0', 21, 29155, { bevel: 5, cast: 5 }),
    liso(rect(30, 112, 110, 124, 5), '#ff8a7a', 19, 29157, { bevel: 4, cast: 4 }), liso(join(4, cuero), '#e8432f', 14, 29159, { bevel: 12, cast: 8, shine: 0.5 }),
    copa(8, 6, 20, 16, 29161, { flowers: ['#ffcf3a', BLANCO], blooms: 7 }), copa(330, 4, 18, 22, 29163), copa(270, 2, 30, 8, 29165), f.flag(262, 78, ['#4fae6a', BLANCO, '#4fae6a'], { seed: 29167 }), cielo(W, 29169),
  ], { lamps: [{ x: 76, up: 44, r: 38, k: 0.7 }, { x: 142, up: 54, r: 26, k: 0.7 }, { x: 188, up: 46, r: 24, k: 0.7 }, { x: 76, up: 96, r: 22, k: 0.7 }] });
}

/** La del búho: de noche es la única que está despierta. */
function buho() {
  const W = 292;
  const m = 146;
  const ojo = (d) => [pieza(blob(m + d * 33 - 5, 100, 3.6), BLANCO, 30, { shine: 1 }), pieza(blob(m + d * 33, 94, 8.4), NEGRO, 28, { shine: 0.9, bevel: 3 }), { d: blob(m + d * 33, 94, 17), color: hex('#ffd23f'), tall: 24, bevel: 4, shine: 0.7, lit: true }, liso(ring(blob(m + d * 33, 94, 25), blob(m + d * 33, 94, 16.4)), '#fff0cc', 22, 29181 + d, { bevel: 4, cast: 5 })];
  const pluma = (x, u, i) => liso(join(1, blob(x, u, 8, 6)), ['#e8b87a', '#d89a5a', '#f4d0a0'][i % 3], 15, 29185 + i, { bevel: 2.6, cast: 3 });
  return casa(W, '#d8b0e0', 128, [
    ojo(-1), ojo(1), liso(pts([m - 9, 90], [m + 9, 90], [m, 72]), '#ff8a2a', 29, 29201, { bevel: 4, cast: 4 }),
    alto(door(m, 42, 50, '#e8567a', { rise: 15, trim: BLANCO, seed: 29203 }), 18), ...[-1, 1].flatMap((d) => [alto(windowAt(m + d * 52, 22, 28, 32, { trim: BLANCO, frame: '#8a5030', arch: 8, seed: 29205 + d }), 16)]),
    ...[0, 1].flatMap((r) => Array.from({ length: 8 - r }, (_, k) => pluma(m - 56 + r * 8 + k * 16, 66 - r * 8, r * 8 + k)).filter((_, k) => r || Math.abs(k - 3.5) > 1)),
    ...[-1, 1].map((d) => liso(pts([m + d * 66, 118], [m + d * 84, 138], [m + d * 34, 126]), '#8a5a3c', 16, 29221 + d, { bevel: 4, cast: 4 })), ...[-1, 1].map((d) => liso(join(4, blob(m + d * 92, 50, 17, 44)), '#8a5a3c', 17, 29225 + d, { bevel: 8, cast: 6 })),
    liso(join(10, rect(m - 88, -8, m + 88, 122, 40)), '#b87a4c', 10, 29229, { bevel: 16, cast: 8 }), copa(18, 12, 30, 22, 29231, { flowers: ['#ffcf3a', '#e8567a'], blooms: 9 }), copa(W - 18, 12, 30, 22, 29233, { flowers: ['#ffcf3a', '#e8567a'], blooms: 9 }), cielo(W, 29235),
  ], { lamps: [{ x: m - 33, up: 94, r: 40, k: 0.9 }, { x: m + 33, up: 94, r: 40, k: 0.9 }, { x: m, up: 40, r: 38, k: 0.5 }] });
}

/** La del cucú: a la hora de la merienda, sale el pájaro. */
function cucu() {
  const W = 372;
  const m = 186;
  const pina = (x, u, i) => [...[0, 1, 2].flatMap((r) => [-1, 0, 1].map((k) => pieza(blob(x + k * 4 + (r % 2) * 2, u + 6 - r * 5, 2.6, 2.2), '#c88a4a', 17))), liso(blob(x, u, 7.6, 12), '#8a5230', 13, 29251 + i, { bevel: 4, cast: 4 }), pieza(rod(x, u + 10, x, 76, 0.8), ORO, 8)];
  return casa(W, '#c8e0a8', 82, [
    // El pájaro, su puertita y el reloj.
    pieza(blob(m + 7, 121, 1.4), NEGRO, 32), pieza(pts([m + 12, 121], [m + 12, 116], [m + 21, 118]), '#ff8a2a', 31), liso(join(2, blob(m + 4, 118, 9, 8), blob(m - 5, 112, 9, 6)), '#3fa0e0', 27, 29255, { bevel: 4, cast: 5 }), ...[-1, 1].map((d) => liso(pts([m + d * 12, 104], [m + d * 12, 126], [m + d * 21, 123], [m + d * 21, 106]), '#e8432f', 24, 29257 + d, { bevel: 1.6, cast: 3 })), pieza(arch(m - 12, 103, m + 12, 128, 8), '#4a2a2a', 20),
    pieza(join(0, rod(m, 82, m, 95, 1.3), rod(m, 82, m + 9, 86, 1.6)), NEGRO, 24), ...Array.from({ length: 12 }, (_, k) => pieza(blob(...polar(m, 82, 14.6, (k * TAU) / 12), k % 3 ? 0.9 : 1.6), '#8a4a2a', 23)), { d: blob(m, 82, 18), color: hex('#fff6dc'), tall: 20, bevel: 2, lit: hex('#ffe9a8') }, liso(blob(m, 82, 22), ORO, 18, 29261, { bevel: 3, cast: 4, shine: 0.8 }),
    // El techo a dos aguas, con hojas de madera.
    ...[-1, 1].flatMap((d) => [liso(rod(m + d * 4, 136, m + d * 92, 72, 6.4), '#8a4a2a', 19, 29263 + d, { bevel: 4, cast: 6 }), ...[0.2, 0.42, 0.64, 0.86].map((t, i) => liso(blob(m + d * lerp(8, 90, t), lerp(136, 74, t) + 1, 7, 4.6), '#5aae5a', 23, 29267 + i + d * 5, { bevel: 2.4 }))]), liso(pts([m - 86, 72], [m, 136], [m + 86, 72]), '#d89a5a', 12, 29279, { bevel: 2, cast: 3 }),
    pina(m - 66, 34, 0), pina(m + 66, 28, 1), door(m, 42, 50, '#4fae6a', { rise: 13, trim: BLANCO, seed: 29281 }), [36, W - 36].map((a, i) => [windowAt(a, 22, 40, 34, { trim: BLANCO, frame: '#a8583a', shutter: '#e8703a', seed: 29283 + i }), flowerBox(a, 12, 46, 29285 + i, { flowers: ['#e8432f', BLANCO] })]),
    molding(0, W, [[70, 76, 4]], '#8a4a2a', { seed: 29287, cast: 5 }), plinth(0, W, 9, '#8a5a3c', { seed: 29289 }), ...Array.from({ length: 5 }, (_, k) => ({ ...liso(rect(-2, 18 + k * 12, W + 2, 19 + k * 12, 0.3), '#c88a4c', 1.4, 29291 + k, { cast: 0.4 }), soft: true })), wall(0, W, 74, '#eec088', { seed: 29297, damp: 0.1 }), copa(24, 80, 32, 12, 29299), copa(W - 24, 80, 32, 12, 29301), cielo(W, 29303),
  ], { lamps: [{ x: m, up: 82, r: 34, k: 0.8 }, { x: 36, up: 40, r: 30, k: 0.6 }, { x: W - 36, up: 40, r: 30, k: 0.6 }, { x: m, up: 44, r: 28, k: 0.5 }] });
}

/** La de la pelota: cayó en el techo hace años y nadie la pudo bajar. */
function pelota() {
  const W = 344;
  const m = 206;
  return casa(W, '#f8c8a0', 76, [
    futbol(m, 98, 38, 29321, 15), liso(join(2, blob(m, 65, 44, 9)), '#c85a3a', 19, 29323, { bevel: 4, cast: 5 }),
    door(m, 42, 48, '#e8432f', { rise: 12, trim: BLANCO, seed: 29325 }), wallLamp(m - 34, 44, -1), wallLamp(m + 34, 44, 1), windowAt(302, 20, 44, 34, { trim: BLANCO, frame: '#3f8a5a', seed: 29327 }), flowerBox(302, 10, 50, 29329, { flowers: ['#ffcf3a', BLANCO] }), windowAt(134, 20, 40, 34, { trim: BLANCO, frame: '#3f8a5a', seed: 29331 }), flowerBox(134, 10, 46, 29333, { flowers: ['#ffcf3a', BLANCO] }),
    // Un arco pintado en la pared, y la escalera que no alcanza.
    liso(join(0, rod(262, 74, 250, 108, 1.8), rod(274, 74, 262, 110, 1.8), ...[0.2, 0.45, 0.7, 0.92].map((t) => rod(lerp(262, 250, t), lerp(74, 108, t), lerp(274, 262, t), lerp(74, 110, t), 1.3))), MADERA, 12, 29335, { cast: 5 }),
    { ...pintado(ring(rect(20, -4, 96, 52, 1), rect(24, -4, 92, 48, 0.6)), BLANCO, 29337), soft: true }, { ...pintado(join(0, ...Array.from({ length: 6 }, (_, k) => rod(34 + k * 10, 10, 34 + k * 10, 48, 0.4)), ...Array.from({ length: 4 }, (_, k) => rod(24, 16 + k * 9, 92, 16 + k * 9, 0.4))), '#fff4e8', 29339), soft: true },
    molding(0, W, [[69, 76, 4.4]], BLANCO, { seed: 29341, cast: 5 }), plinth(0, W, 9, '#c86a4a', { seed: 29343 }), wall(0, W, 74, '#ffb48a', { seed: 29345, damp: 0.2 }), copa(60, 80, 56, 13, 29347), copa(318, 80, 34, 12, 29349), cielo(W, 29351),
  ], { lamps: [{ x: m - 34, up: 46, r: 26, k: 0.9 }, { x: m + 34, up: 46, r: 26, k: 0.9 }, { x: 302, up: 38, r: 30, k: 0.6 }, { x: 134, up: 38, r: 28, k: 0.6 }] });
}

/** El polideportivo: el tanteador, el aro y las gradas a rayas. */
function poli() {
  const W = 382;
  const num = (t, x) => [{ ...texto(t, 13, x, 107, '#ffd23f', 20), lit: true }, liso(rect(x - 12, 97, x + 12, 117, 2), '#24202c', 16, 29361 + (x | 0), { bevel: 1.6 })];
  return casa(W, '#7ab8d8', 122, [
    num('3', 82), num('3', 134), texto('LOCAL', 5, 82, 91, BLANCO, 19), texto('VISITA', 5, 134, 91, BLANCO, 19), pieza(join(0, blob(108, 111, 1.8), blob(108, 103, 1.8)), '#ffd23f', 19), liso(rect(60, 85, 156, 122, 4), '#2f6a4a', 13, 29371, { bevel: 2.4, cast: 6 }),
    // El aro, con la pelota por entrar.
    basquet(254, 116, 10, 29373, 20), pieza(join(0, ...Array.from({ length: 5 }, (_, k) => rod(243 + k * 5.5, 88, 247 + k * 3.5, 72, 0.7)), rod(245, 82, 263, 82, 0.6), rod(246, 77, 262, 77, 0.6)), BLANCO, 19), liso(rod(240, 89, 268, 89, 1.8), '#ff7a2a', 21, 29375, { bevel: 1.6, cast: 5 }), pieza(ring(rect(242, 92, 266, 108, 1), rect(244, 94, 264, 106, 0.6)), '#e8432f', 17), liso(rect(222, 84, 286, 124, 3), '#fffdf6', 13, 29377, { bevel: 2, cast: 6 }),
    door(108, 62, 50, '#e8703a', { leaves: 2, trim: BLANCO, seed: 29379 }), wallLamp(62, 48, -1), wallLamp(154, 48, 1), [250, 300, 350].map((x, i) => windowAt(x, 24, 34, 30, { trim: BLANCO, frame: '#2f6a9a', seed: 29381 + i })), pot(30, 29387, { flowers: ['#ffcf3a', '#ff8a3a'] }),
    molding(0, W, [[72, 79, 4]], BLANCO, { seed: 29389, cast: 5 }), plinth(0, W, 9, '#24588a', { seed: 29391 }), ...Array.from({ length: 14 }, (_, k) => ({ ...liso(rect(k * 28, 80, k * 28 + 14, 122, 0.4), '#f4fbff', 1.4, 29393 + k, { cast: 0.4 }), soft: true })), wall(0, W, 121, '#5aaee0', { seed: 29407, damp: 0.1 }), cielo(W, 29409),
  ], { lamps: [{ x: 108, up: 106, r: 46, k: 0.5 }, { x: 62, up: 50, r: 24, k: 0.9 }, { x: 154, up: 50, r: 24, k: 0.9 }, { x: 300, up: 40, r: 60, k: 0.4 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };

/** Pelotas de todos los deportes, y alguna que ya no se sabe de cuál. */
const pelotas = () => local({
  ...BASE, w: 222, wall: '#a8dcb0', seed: 29420, name: 'PELOTAS', board: { bg: '#2f8a54', fg: '#ffffff', edge: '#ffcf3a', cap: 12, lit: BLANCO }, stripes: ['#4fb070', '#ffffff'], front: '#22603c', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    return adentro(futbol(X(0.5), u0 + 25, 22, 29421, 11), basquet(X(0.16), u0 + 13, 13, 29423, 11), { ...c.beachBall(X(0.84), u0 + 13, 13, ['#e8432f', '#ffffff', '#3f8fc0', '#ffcf3a']), tall: 11 }, tenis(X(0.3), u0 + 6, 6, 29425, 14), tenis(X(0.7), u0 + 6, 6, 29427, 14), basquet(X(0.86), u0 + 48, 10, 29429, 11), futbol(X(0.14), u0 + 48, 10, 29431, 11, 1), c.board(X(0), X(0.28), u0 + 37, '#8a5a34'), c.board(X(0.72), X(1), u0 + 37, '#8a5a34')); },
});
/** Medias: se venden de a una, para reponer. */
const medias = () => local({
  ...BASE, w: 210, wall: '#f8c0d0', seed: 29440, name: 'MEDIAS', board: { bg: '#e8567a', fg: '#ffffff', edge: '#ffe14d', cap: 12.4, lit: BLANCO }, stripes: ['#f07a98', '#ffffff'], front: '#9a3a5a', back: '#fff8f4', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const una = (x, a, b, i) => [...[0, 1, 2].map((k) => pieza(rect(x - 7, u0 + 26 + k * 8, x + 7, u0 + 29.4 + k * 8, 0.6), b, 13)), pieza(blob(x + 13, u0 + 9.4, 5, 5.4), b, 13), liso(rect(x - 8.4, u0 + 47, x + 8.4, u0 + 53, 2), b, 14, 29441 + i, { bevel: 2 }), liso(join(4, rect(x - 7, u0 + 12, x + 7, u0 + 50, 2), rod(x, u0 + 11, x + 11, u0 + 9.6, 6.8)), a, 10, 29447 + i, { bevel: 3, cast: 4 }), pieza(rect(x - 1.6, u0 + 51, x + 1.6, u0 + 58, 0.6), ORO, 16)];
    return adentro([['#e8432f', '#ffe14d'], ['#3f8fc0', '#ffffff'], ['#4fae6a', '#ffcf3a'], ['#8a5fc0', '#ffb0d0'], ['#ff8a3a', '#fff0c8']].map(([a, b], i) => una(X((i + 0.36) / 5), a, b, i)), pieza(rod(x0, u0 + 57, x1, u0 + 57, 0.7), '#8a5a34', 6)); },
});
/** Molinetes: con viento del parque, no hace falta soplar. */
const molinetes = () => local({
  ...BASE, w: 226, wall: '#ffe29a', seed: 29460, name: 'MOLINETES', board: { bg: '#3f8fc0', fg: '#ffffff', edge: '#ffcf3a', cap: 11, lit: BLANCO }, stripes: ['#5aa8d8', '#fffbe8'], front: '#24587a', back: '#f0fbff',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const uno = (x, u, s, colores, i) => [pieza(blob(x, u, 2.4 * s), ORO, 18, { shine: 0.9 }), ...Array.from({ length: 6 }, (_, k) => { const g = (k * TAU) / 6 + i * 0.4; return liso(pts([x, u], polar(x, u, 17 * s, g), polar(x, u, 12 * s, g + 0.72)), colores[k % colores.length], 11 + (k % 2), 29461 + i * 6 + k, { bevel: 1.6, cast: 3, shine: 0.5 }); }), pieza(rod(x, u0, x, u, 1.3 * s), BLANCO, 8)];
    return adentro(uno(X(0.5), u0 + 38, 1.2, VIVOS, 0), uno(X(0.17), u0 + 42, 0.86, ['#e8432f', '#ffcf3a'], 1), uno(X(0.83), u0 + 42, 0.86, ['#8a5fc0', '#ffb0d0'], 2), uno(X(0.32), u0 + 17, 0.7, ['#4fae6a', '#ffffff'], 3), uno(X(0.68), u0 + 17, 0.7, ['#ff8a3a', '#ffe14d'], 4)); },
});
/** Silbatos: el dueño pide tarjeta amarilla para probarlos. */
const silbatos = () => local({
  ...BASE, w: 218, wall: '#b8c8f0', seed: 29500, name: 'SILBATOS', board: { bg: '#2b2730', fg: '#ffe14d', edge: '#e8432f', cap: 11, lit: '#fff0b0' }, stripes: ['#4a4a6a', '#ffe14d'], front: '#2f2f4a', back: '#fffaf0', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const uno = (x, u, s, color, i) => [pieza(rect(x + 2 * s, u + 5 * s, x + 9 * s, u + 9.6 * s, 0.6), NEGRO, 15), pieza(blob(x - 5 * s, u, 3 * s), '#8a5a34', 16), pieza(blob(x - 5 * s, u, 4.6 * s), NEGRO, 14), liso(join(1.4 * s, blob(x - 5 * s, u, 12 * s), rect(x - 5 * s, u + 2 * s, x + 19 * s, u + 12 * s, 1.6)), color, 11, 29501 + i, { bevel: 3.4, cast: 4, shine: 0.8 }), pieza(ring(blob(x - 17 * s, u + 8 * s, 4 * s), blob(x - 17 * s, u + 8 * s, 2.4 * s)), PLATA, 9)];
    return adentro(uno(X(0.5), u0 + 27, 1.5, '#e8432f', 0), uno(X(0.15), u0 + 46, 0.74, '#3f8fc0', 1), uno(X(0.85), u0 + 46, 0.74, '#ffcf3a', 2), uno(X(0.15), u0 + 12, 0.8, '#4fae6a', 3), uno(X(0.85), u0 + 12, 0.8, '#ff8a3a', 4), c.board(X(0), X(0.28), u0 + 36, '#8a5a34'), c.board(X(0.72), X(1), u0 + 36, '#8a5a34')); },
});
/** Chupetines que duran toda la tarde. */
const chupetines = () => local({
  ...BASE, w: 236, wall: '#d8c0f0', seed: 29520, name: 'CHUPETINES', board: { bg: '#8a5fc0', fg: '#ffffff', edge: '#ffb0d0', cap: 10.6, lit: BLANCO }, stripes: ['#a47ad8', '#fff4fb'], front: '#5a3a8a', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const uno = (x, u, r, a, b, i) => { const esp = Array.from({ length: 22 }, (_, k) => polar(x, u, r * (0.06 + k * 0.038), k * 0.62 + i)); return [...esp.slice(1).map((p, k) => pieza(rod(...esp[k], ...p, r * 0.085), b, 15)), liso(blob(x, u, r), a, 11, 29521 + i, { bevel: 4, cast: 4, shine: 0.9 }), pieza(rod(x, u0 + 1, x, u, r * 0.11), BLANCO, 8)]; };
    return adentro([[0.1, 44, 13, '#e8432f', '#ffffff'], [0.3, 32, 15, '#ffcf3a', '#ff8a3a'], [0.5, 42, 18, '#e8567a', '#ffe0ec'], [0.7, 32, 15, '#4fae6a', '#e8ffd8'], [0.9, 44, 13, '#3f8fc0', '#ffffff']].map(([k, u, r, a, b], i) => uno(X(k), u0 + u, r, a, b, i)), liso(rect(x0, u0 - 2, x1, u0 + 7, 1.6), '#8a5a34', 17, 29531, { bevel: 2 })); },
});
/** Raquetas y sus plumitas. */
const raquetas = () => local({
  ...BASE, w: 214, wall: '#f8b890', seed: 29540, name: 'RAQUETAS', board: { bg: '#e8703a', fg: '#ffffff', edge: '#ffe14d', cap: 11.2, lit: BLANCO }, stripes: ['#f08a54', '#fffdf4'], front: '#9a4a24', back: '#f6fff4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const una = (x, u, s, color, i) => [liso(rod(x, u, x, u + 13 * s, 2.4 * s), NEGRO, 13, 29541 + i, { bevel: 1.8 }), liso(ring(blob(x, u + 34 * s, 13 * s, 17 * s), blob(x, u + 34 * s, 10.4 * s, 14.4 * s)), color, 14, 29547 + i, { bevel: 2, cast: 4, shine: 0.7 }), pieza(rod(x, u + 12 * s, x, u + 18 * s, 2 * s), color, 12), pieza(join(0, ...[-6, -2, 2, 6].map((d) => rod(x + d * s, u + 21 * s, x + d * s, u + 47 * s, 0.4)), ...[-8, -3, 2, 7].map((d) => rod(x - 10 * s, u + (34 + d) * s, x + 10 * s, u + (34 + d) * s, 0.4))), '#b8b0a0', 8, { bevel: 0.3 })];
    const pluma = (x, u, i) => [liso(blob(x, u, 3.6), '#e8432f', 15, 29553 + i, { bevel: 2 }), liso(pts([x - 3, u + 1], [x + 3, u + 1], [x + 8, u + 14], [x - 8, u + 14]), BLANCO, 11, 29555 + i, { bevel: 1.6, cast: 3 })];
    return adentro(una(X(0.5), u0 + 2, 1.12, '#e8432f', 0), una(X(0.24), u0 + 6, 0.92, '#3f8fc0', 1), una(X(0.76), u0 + 6, 0.92, '#4fae6a', 2), pluma(X(0.07), u0 + 5, 0), pluma(X(0.93), u0 + 5, 1), tenis(X(0.38), u0 + 5, 5, 29557, 15), tenis(X(0.62), u0 + 5, 5, 29559, 15)); },
});
/** Hamacas paraguayas: el dueño atiende acostado. */
const hamacas = () => local({
  ...BASE, w: 232, wall: '#a0dcd4', seed: 29570, name: 'HAMACAS', board: { bg: '#2f9a94', fg: '#ffffff', edge: '#ffcf3a', cap: 12, lit: BLANCO }, stripes: ['#4ab8b0', '#fffbe8'], front: '#1f6a66', back: '#fff8ea', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    // La tela cuelga como una medialuna, a rayas, con flecos y con el oso durmiendo la siesta.
    const [a, z, m] = [X(0.13), X(0.87), X(0.5)];
    const borde = (n, u, hondo) => Array.from({ length: n + 1 }, (_, q) => [lerp(a, z, q / n), u - hondo * Math.sin((q / n) * Math.PI)]);
    const una = (u, colores, i) => [
      ...Array.from({ length: 13 }, (_, q) => { const [x, v] = borde(14, u, 25)[q + 1]; return pieza(rod(x, v, x, v - 5, 0.8), BLANCO, 11); }), ...[a, z].map((x, q) => pieza(blob(x, u, 2.6), ORO, 17 + q)),
      { ...liso(pts(...borde(16, u, 11), ...borde(16, u, 25).reverse()), colores[0], 13, 29571 + i, { bevel: 3, cast: 5 }), color: (x, y) => { const s = Math.sin(((x - a) / (z - a)) * Math.PI); return hex(colores[Math.floor(Math.max(0, (H - y - u + 25 * s) / (1 + 14 * s)) * 4.99) % colores.length]); } },
      ...[-1, 0, 1].flatMap((d) => [pieza(rod(X(0), u + 6, a, u + d * 1.4, 0.7), '#d8b080', 9), pieza(rod(X(1), u + 6, z, u + d * 1.4, 0.7), '#d8b080', 9)]),
    ];
    return adentro(una(u0 + 58, ['#e8432f', '#ffcf3a', '#ffffff'], 0), una(u0 + 28, ['#3f8fc0', '#ffffff', '#4fae6a'], 1), c.teddy(m, u0 + 14, 0.8)); },
});

// ================================================================== paredones

/** Los topos del parque: uno solo salió con linterna. */
function paredonTopos() {
  const W = 262;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 29601 + i));
  const uno = (x, s, i, luz) => [
    ...(luz ? [P(blob(x + 13 * s, 41 * s, 3 * s), '#fff6b0', 1), P(rect(x + 9 * s, 36 * s, x + 17 * s, 44 * s, 1), '#ffcf3a', 2)] : []), P(blob(x, 35 * s, 3.6 * s, 2.8 * s), '#ff7a8a', 3), ...[-1, 1].flatMap((d) => [P(blob(x + d * 6 * s, 43 * s, 1.7 * s), NEGRO, 4), P(blob(x + d * 6 * s, 43 * s, 3.6 * s), BLANCO, 5), P(blob(x + d * 13 * s, 20 * s, 5 * s, 4 * s), '#ff9a90', 6)]), P(blob(x, 33 * s, 9 * s, 6 * s), '#c0a4b0', 7), P(join(3, blob(x, 36 * s, 16 * s, 18 * s), rect(x - 16 * s, 12 * s, x + 16 * s, 34 * s, 4)), ['#6a5870', '#7a5a50', '#5a5a78'][i % 3], 8 + i),
  ];
  return casa(W, '#8ad0a0', top, [
    ...[44, 110, 176, 232].flatMap((x, i) => [P(blob(x, 11, 27, 9), '#a06a3c', 15 + i), ...uno(x, [1, 1.24, 1.06, 0.84][i], i, i === 1)]), P(blob(214, 76, 10), '#ffe14d', 20), ...Array.from({ length: 11 }, (_, k) => P(pts([k * 26, 16], [k * 26 + 5, 28], [k * 26 + 9, 16]), '#3f9a54', 21)), P(rect(0, -3, W, 18, 0), '#4fae6a', 23),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 29631, { cast: 4 }), wall(0, W, top, '#a8e0f0', { seed: 29633, rough: 0.8 }),
  ]);
}
/** La hinchada: todos con bufanda y ninguno sabe cómo van. */
function paredonHinchada() {
  const W = 264;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 29641 + i));
  const piel = ['#f8c8a0', '#a86a46', '#e0a070', '#7a4a34', '#f0b48a'];
  const uno = (x, u, i) => [P(curva([[x - 4, u - 2], [x, u - 4.6], [x + 4, u - 2]], 1.1), NEGRO, i), ...[-1, 1].map((d) => P(blob(x + d * 4, u + 3, 1.3), NEGRO, i)), P(join(0, blob(x, u + 9, 11, 5)), ['#3a2420', '#e8a83a', '#24202c', '#8a4a2a'][i % 4], i), P(blob(x, u, 10.4, 11.4), piel[(i * 2) % 5], i), P(rect(x - 11, u - 17, x + 11, u - 10, 2), i % 2 ? '#ffcf3a' : '#e8432f', i), P(rod(x + 14, u - 14, x + 17, u + 16, 3), piel[(i * 2) % 5], i), P(rect(x - 14, u - 44, x + 14, u - 14, 6), VIVOS[(i * 3 + 1) % 8], i)];
  return casa(W, '#ffd890', top, [
    ...[30, 80, 130, 180, 230].flatMap((x, i) => uno(x, 34, i)), ...[54, 104, 154, 206].flatMap((x, i) => uno(x, 60, i + 5)), P(letters('¡AGUANTE EL PARQUE!', 7, 130, Y(89.6)), BLANCO, 19), P(rect(24, 80, 236, 92, 1), '#4fae6a', 20),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 29671, { cast: 4 }), wall(0, W, top, '#ffe2a4', { seed: 29673, rough: 0.8 }),
  ]);
}
/** El paredón de la glorieta, con lugar para una cartelera. */
function paredonGlorieta() {
  const W = 208;
  return casa(W, '#e0c0b0', 100, [
    ...[[14, 29681], [194, 29683]].map(([x, s]) => copa(x, 12, 20, 30, s, { size: 4, flowers: ['#ff9ac0', '#ffffff'], blooms: 9 })), ...[8, 200].map((x, i) => liso(join(1, rod(x, -2, x, 96, 4), blob(x, 101, 7, 5)), BLANCO, 7, 29685 + i, { bevel: 3, cast: 4 })), copa(56, 102, 42, 7, 29687, { size: 3, flowers: ['#ff9ac0', '#ffe14d'], blooms: 14 }), copa(150, 102, 42, 7, 29689, { size: 3, flowers: ['#ff9ac0', '#ffe14d'], blooms: 14 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 29691, cast: 4 }),
    { ...plinth(0, W, 8, '#8a6a5a', { seed: 29693 }), soft: true }, brickWall(0, W, 100, { seed: 29695, colors: ['#d89a80', '#e4ac90', '#c88870'], mortar: '#f8e8dc' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Pastelitos de membrillo, con grana de colores. */
const esquinaPastelitos = () => esquina({
  side: 'left', wall: '#ffe0b0', trim: '#fffdf4', front: '#9a5a2a', name: 'PASTELITOS', board: { bg: '#c8452f', fg: '#ffffff', edge: '#ffe14d', cap: 10.4, lit: BLANCO }, stripes: ['#e0604a', '#fff8e8'], back: '#fffaf0', lit: '#ffe0a0', seed: 29710,
  above: [f.cornice(0, 196, 121, '#fffdf4', { seed: 29711 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const uno = (x, u, s, i) => [...Array.from({ length: 7 }, (_, k) => pieza(blob(...polar(x, u, (4 + (k % 3) * 3) * s, k * 2.4 + i), 0.8 * s), VIVOS[(k + i) % 8], 19)), liso(blob(x, u, 4 * s), '#b8323a', 17, 29713 + i, { bevel: 2, shine: 0.9 }), ...[0, 1].map((k) => liso(join(1.6 * s, ...Array.from({ length: 4 }, (_, q) => { const g = (q * TAU) / 4 + k * 0.78; return pts([x, u], polar(x, u, 8 * s, g - 0.6), polar(x, u, 14 * s, g), polar(x, u, 8 * s, g + 0.6)); })), k ? '#f8cc80' : '#eab05a', 13 - k * 2, 29721 + i * 2 + k, { bevel: 2.4, cast: 3 }))];
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 43, 1, i)), c.board(x0, x1, u0 + 28, '#c98d4e', 2.6), [0.13, 0.38, 0.62, 0.87].map((k, i) => uno(X(k), u0 + 12, 0.78, 3 + i))); },
});
/** Naranjada recién exprimida. */
const esquinaNaranjada = () => esquina({
  side: 'right', wall: '#b8e0a0', trim: '#ffffff', front: '#2f7a5a', name: 'NARANJADA', board: { bg: '#ff8a2a', fg: '#ffffff', edge: '#4fae6a', cap: 10.6, lit: BLANCO }, stripes: ['#ff9a40', '#ffffff'], back: '#fffff4', lit: '#ffe9b0', seed: 29750,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 29751, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const naranja = (x, u, r, i) => [pieza(blob(x + 2, u + r, 3, 1.6), '#4fae6a', 16), liso(blob(x, u, r), '#ff9a2a', 12, 29753 + i, { bevel: r * 0.5, cast: 3, shine: 0.6 })];
    const vaso = (x, u, s, i) => [pieza(rod(x + 2 * s, u + 14 * s, x + 8 * s, u + 34 * s, 1.3 * s), '#e8432f', 18), ...Array.from({ length: 6 }, (_, k) => pieza(rod(...polar(x - 9 * s, u + 25 * s, 1.4 * s, (k * TAU) / 6), ...polar(x - 9 * s, u + 25 * s, 5 * s, (k * TAU) / 6), 0.5 * s), '#ffe0a0', 19)), pieza(blob(x - 9 * s, u + 25 * s, 7.4 * s), '#ff8a1a', 17), liso(pts([x - 9 * s, u + 22 * s], [x + 9 * s, u + 22 * s], [x + 7 * s, u + 1 * s], [x - 7 * s, u + 1 * s]), '#ffb43a', 13, 29771 + i, { bevel: 3, cast: 4, shine: 0.9 }), pieza(pts([x - 10.6 * s, u + 27 * s], [x + 10.6 * s, u + 27 * s], [x + 8 * s, u], [x - 8 * s, u]), '#e8f8ff', 10, { shine: 1 })];
    return adentro(vaso(X(0.22), u0 + 22, 1, 0), vaso(X(0.78), u0 + 22, 1, 1), naranja(X(0.44), u0 + 28, 7, 0), naranja(X(0.56), u0 + 28, 7, 1), naranja(X(0.5), u0 + 39, 7, 2), c.board(x0, x1, u0 + 21, '#f0f4d8', 2.6), Array.from({ length: 9 }, (_, i) => naranja(X((i + 0.5) / 9), u0 + 7, 6.4, 3 + i))); },
});

export const SAAVEDRA = {
  'casa-tronco': tronco,
  'casa-topo': topo,
  'casa-hongo': hongo,
  'casa-zapatilla': zapatilla,
  'casa-buho': buho,
  'casa-cucu': cucu,
  'casa-pelota': pelota,
  polideportivo: poli,
  pelotas,
  medias,
  molinetes,
  silbatos,
  chupetines,
  raquetas,
  hamacas,
  'paredon-topos': paredonTopos,
  'paredon-hinchada': paredonHinchada,
  'paredon-glorieta': paredonGlorieta,
  'esquina-pastelitos': esquinaPastelitos,
  'esquina-naranjada': esquinaNaranjada,
};
