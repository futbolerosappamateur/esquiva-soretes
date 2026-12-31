// Las casas de Agronomía, el campo adentro de la ciudad: la colmena, el tractor, el silo, el choclo, la bota de goma, la frutilla, el
// espantapájaros y el tambo de la facultad; los negocios de granja, los murales del surco y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni facultades ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { vaca } from './almagro.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, wallLamp, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar, texto } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA, MADERA, PAJA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de', '#a8683a', '#f0c860'];
const mod = (a, b) => ((a % b) + b) % b;
/** Una abeja de costado. `d`: para dónde vuela. */
const abeja = (x, u, s, d, tall) => [
  pieza(blob(x + d * 5.6 * s, u + 0.8 * s, 0.9 * s), NEGRO, tall + 4), ...[-1.4, 1.8].map((k) => pieza(rect(x + (k - 0.8) * s, u - 3.4 * s, x + (k + 0.8) * s, u + 3.4 * s, 0.6), NEGRO, tall + 3)), pieza(join(1, blob(x, u, 6 * s, 4 * s), blob(x + d * 5 * s, u, 3.2 * s)), '#ffcf3a', tall + 2, { bevel: 2 }),
  ...[-1, 1].map((k) => pieza(blob(x + (k * 2.4 - d) * s, u + 6 * s, 2.4 * s, 4 * s), '#eaf6ff', tall)),
];
/** Pasto en matitas, al pie. */
const pasto = (x0, x1, seed) => Array.from({ length: Math.floor((x1 - x0) / 13) }, (_, k) => liso(pts([x0 + k * 13, -3], [x0 + k * 13 + 11, -3], [x0 + k * 13 + 3 + (k % 3) * 2.4, 10 + ((k * 7 + seed) % 5)]), k % 2 ? '#5aa83f' : '#6fbe4c', 27, seed + k, { bevel: 2 }));
// ================================================================== casas

/** La colmena: la reina no abre a los vendedores. */
function colmena() {
  const W = 336;
  const m = 200;
  const vueltas = [[4, 74], [24, 76], [44, 71], [64, 60], [83, 45], [100, 27]];
  return casa(W, '#f8e8b8', 122, [
    abeja(m + 98, 98, 1.5, -1, 20), abeja(m - 92, 106, 1.3, 1, 20), abeja(m + 62, 118, 1, -1, 20),
    alto(door(m, 40, 48, '#8a4a24', { rise: 18, trim: CREMA, seed: 34601 }), 26), [-46, 46].map((d, i) => alto(ojoDeBuey(m + d, 40, 10, CREMA, 34603 + i), 24)), alto(ojoDeBuey(m, 84, 10, CREMA, 34606), 22),
    ...vueltas.map(([u, r], k) => liso(rod(m - r + 10, u, m + r - 10, u, 11.6), k % 2 ? '#f4b83a' : '#ffc84c', 14 - k * 0.4, 34611 + k, { bevel: 9, cast: 6 })), liso(blob(m, 116, 10, 7), '#f4b83a', 11, 34619, { bevel: 5 }),
    windowAt(34, 28, 40, 38, { trim: BLANCO, frame: '#c8842a', arch: 10, seed: 34621 }), flowerBox(34, 18, 46, 34623, { flowers: ['#e8567a', '#ffcf3a'] }), pasto(270, 336, 34630),
    molding(0, W, [[92, 100, 4]], BLANCO, { seed: 34641, cast: 5 }), plinth(0, W, 9, '#b88a4a', { seed: 34643 }), wall(0, W, 98, '#f4d890', { seed: 34645, damp: 0.1 }), cielo(W, 34647),
  ], { lamps: [{ x: 34, up: 46, r: 32, k: 0.7 }, { x: m - 46, up: 40, r: 26, k: 0.9 }, { x: m + 46, up: 40, r: 26, k: 0.9 }, { x: m, up: 84, r: 26, k: 0.9 }] });
}

/** El tractor: arranca los domingos, por las dudas. */
function tractor() {
  const W = 372;
  const rueda = (x, u, r, i) => [pieza(blob(x, u, r * 0.14), ORO, 32, { bevel: 2, shine: 0.8 }), ...Array.from({ length: 6 }, (_, k) => pieza(blob(...polar(x, u, r * 0.34, (k * TAU) / 6), r * 0.06), '#a8781a', 31)), liso(blob(x, u, r * 0.5), '#ffcf3a', 28, 34661 + i, { bevel: 5, cast: 3 }), liso(blob(x, u, r * 0.88), '#3a3444', 25, 34663 + i, { bevel: 8, cast: 6 }), ...Array.from({ length: 16 }, (_, k) => liso(rod(...polar(x, u, r * 0.84, (k * TAU) / 16), ...polar(x, u, r, (k * TAU) / 16 + 0.12), r * 0.08), '#2b2730', 23, 34665 + k, { bevel: 2, cast: 3 }))];
  return casa(W, '#a8d8ec', 118, [
    rueda(108, 40, 45, 0), rueda(318, 24, 28, 2),
    // El caño, con sus nubecitas.
    ...[0, 1, 2].map((k) => pieza(blob(278 + k * 11, 119 + k * 5, 6 + k * 2, 5 + k), '#fdfdff', 8)), liso(rod(270, 78, 270, 112, 4), '#5a5464', 12, 34687, { bevel: 3, cast: 4 }), pieza(rect(264, 110, 276, 114, 1.4), PLATA, 16),
    // La cabina, con su techo.
    liso(rect(52, 108, 196, 118, 5), '#ffcf3a', 24, 34689, { bevel: 4, cast: 6 }), alto(windowAt(88, 74, 38, 28, { trim: CREMA, frame: '#a82a20', seed: 34691, sill: false }), 18), alto(windowAt(154, 74, 40, 28, { trim: CREMA, frame: '#a82a20', seed: 34693, sill: false }), 18), liso(rect(60, 60, 188, 112, 6), '#e8432f', 16, 34695, { bevel: 5, cast: 7 }),
    // El capó: la puerta, la parrilla y el farol.
    alto(door(206, 42, 50, '#3f8fc0', { rise: 12, trim: CREMA, seed: 34697 }), 24), ...[0, 1, 2, 3].map((k) => pieza(rect(250, 50 + k * 6, 300, 53 + k * 6, 1), '#a82a20', 21)), liso(blob(344, 62, 8, 9), '#fff6c0', 24, 34699, { bevel: 4, shine: 0.9 }),
    liso(join(8, rect(60, 14, 336, 72, 10), rect(230, 30, 344, 78, 12)), '#e8432f', 15, 34701, { bevel: 9, cast: 9, shine: 0.6 }), pasto(6, 58, 34710), pasto(348, 372, 34720), copa(18, 6, 28, 18, 34725, { flowers: [BLANCO, '#ffcf3a'], blooms: 9 }), cielo(W, 34727),
  ], { lamps: [{ x: 88, up: 88, r: 32, k: 0.8 }, { x: 154, up: 88, r: 32, k: 0.8 }, { x: 344, up: 62, r: 30, k: 0.9 }, { x: 206, up: 46, r: 30, k: 0.6 }] });
}

/** El galpón con sus dos silos: uno tiene maíz; el otro, un sobrino. */
function silo() {
  const W = 356;
  const uno = (x, r, top, i) => [liso(blob(x, top + 6, r + 1, 12), '#dfe8f2', 13, 34741 + i, { bevel: 8, cast: 4, shine: 0.7 }), ...[14, 60, 92].filter((u) => u < top).map((u) => pieza(rect(x - r, u, x + r, u + 2, 0.4), '#8a9ab0', 14)), alto(ojoDeBuey(x, 76, 9, '#e8432f', 34745 + i), 16), alto(windowAt(x, 28, 26, 26, { trim: '#e8432f', frame: '#8a2a20', seed: 34749 + i }), 16), liso(rect(x - r, -4, x + r, top + 6, 3), '#c4d0de', 11, 34751 + i, { bevel: 12, cast: 8, shine: 0.7 })];
  return casa(W, '#a8d8ec', 104, [
    uno(286, 27, 106, 0), uno(330, 24, 92, 2),
    // El galpón, colorado y con su techo quebrado.
    door(92, 56, 58, '#fff3d4', { leaves: 2, trim: BLANCO, seed: 34761 }), windowAt(92, 76, 26, 20, { trim: BLANCO, frame: '#8a2a20', seed: 34763 }), windowAt(30, 28, 28, 32, { trim: BLANCO, frame: '#8a2a20', seed: 34765 }),
    liso(curva([[2, 74], [26, 102], [92, 126], [158, 102], [182, 74]], 5), BLANCO, 10, 34767, { bevel: 3, cast: 5 }), liso(pts([4, 74], [27, 101], [92, 124], [157, 101], [180, 74]), '#c83a2f', 5, 34769, { bevel: 2, cast: 4 }),
    pasto(186, 256, 34775), molding(184, 258, [[78, 84, 4]], BLANCO, { seed: 34785, cast: 4 }), wall(0, 258, 82, '#d8483a', { seed: 34787, damp: 0.1 }), cielo(W, 34789),
  ], { lamps: [{ x: 286, up: 76, r: 26, k: 0.9 }, { x: 330, up: 76, r: 26, k: 0.9 }, { x: 92, up: 86, r: 28, k: 0.8 }, { x: 30, up: 44, r: 30, k: 0.7 }] });
}

/** El choclo: en verano, cada tanto, salta un pochoclo. */
function chocloCasa() {
  const W = 330;
  const m = 130;
  const grano = (x, y) => { const u = H - y; const fila = Math.floor(u / 10); const p = mod(x - m + (fila % 2) * 6, 12) / 12 - 0.5; const q = mod(u, 10) / 10 - 0.5; return mixColor(hex('#ffd848'), hex('#d89a20'), Math.hypot(p, q) > 0.43 ? 0.85 : 0); };
  return casa(W, '#c8e8b0', 126, [
    alto(door(m, 40, 48, '#e8432f', { rise: 16, trim: CREMA, seed: 34801 }), 30), alto(ojoDeBuey(m, 80, 11, CREMA, 34803), 20), alto(ojoDeBuey(m, 108, 8, CREMA, 34805), 18),
    // Las hojas que lo abrazan, y la barba de arriba.
    ...[-1, 1].flatMap((d, i) => [pieza(curva([[m + d * 34, 6], [m + d * 58, 34], [m + d * 78, 74]], 1.1), '#3f8a30', 29), liso(pts([m + d * 14, -4], [m + d * 58, -4], [m + d * 76, 26], [m + d * 84, 58], [m + d * 82, 88], [m + d * 66, 62], [m + d * 48, 40], [m + d * 28, 24]), i ? '#5aa83f' : '#6fbe4c', 24, 34807 + i, { bevel: 7, cast: 7 }), liso(pts([m + d * 22, -4], [m + d * 70, -4], [m + d * 96, 14], [m + d * 112, 36], [m + d * 84, 30], [m + d * 56, 20]), i ? '#7ac858' : '#62b046', 26, 34809 + i, { bevel: 6, cast: 6 })]),
    ...[-3, -1, 1, 3].map((k) => pieza(curva([[m + k * 3, 120], [m + k * 6, 128], [m + k * 10, 131]], 1.7), '#c8783a', 13)), { d: join(8, rect(m - 42, 0, m + 42, 90, 20), blob(m, 90, 40, 38)), color: grano, tall: 13, bevel: 16, skin: 0.2, shine: 0.5, cast: 9 },
    windowAt(290, 28, 42, 38, { trim: BLANCO, frame: '#3f7a3a', arch: 10, seed: 34821 }), flowerBox(290, 18, 48, 34823, { flowers: ['#ffcf3a', BLANCO] }), molding(0, W, [[86, 94, 4]], BLANCO, { seed: 34825, cast: 5 }), plinth(0, W, 9, '#7a9a5a', { seed: 34827 }), wall(0, W, 92, '#a8d888', { seed: 34829, damp: 0.1 }), cielo(W, 34831),
  ], { lamps: [{ x: 290, up: 46, r: 32, k: 0.7 }, { x: m, up: 80, r: 28, k: 0.9 }, { x: m, up: 108, r: 22, k: 0.8 }, { x: m, up: 44, r: 30, k: 0.6 }] });
}

/** La bota de goma: la otra la perdieron en el barro. */
function bota() {
  const W = 340;
  return casa(W, '#a8d8ec', 124, [
    // El borde, la manija y la suela.
    liso(rod(40, 118, 136, 118, 8), '#ffe27a', 24, 34841, { bevel: 6, cast: 5 }), { d: ring(blob(30, 96, 14, 20), blob(30, 96, 8, 13)), color: hex('#e8a020'), tall: 10, bevel: 4, cast: 5 }, liso(rect(30, -4, 262, 12, 5), '#5a4a3a', 24, 34843, { bevel: 4, cast: 5 }), ...Array.from({ length: 11 }, (_, k) => pieza(rect(38 + k * 20, -4, 48 + k * 20, 6, 1), '#3f3228', 27)),
    alto(door(88, 40, 50, '#3f8fc0', { rise: 15, trim: CREMA, seed: 34845 }), 30), alto(windowAt(88, 74, 36, 30, { trim: CREMA, frame: '#a8641a', arch: 8, seed: 34847 }), 22), alto(ojoDeBuey(170, 42, 12, CREMA, 34849), 22), alto(ojoDeBuey(216, 36, 10, CREMA, 34851), 22),
    // El brillo de la puntera.
    pieza(curva([[206, 66], [228, 58], [242, 46]], 2.6), '#fff6c8', 26, { shine: 1 }), liso(join(14, rect(42, 4, 134, 120, 10), blob(196, 34, 62, 40), rect(60, 4, 220, 50, 12)), '#ffc02a', 14, 34853, { bevel: 14, cast: 9, shine: 0.9 }),
    // El charco, el patito y la canilla.
    pieza(blob(302, 3, 32, 5), '#6ab8e8', 26, { shine: 1 }), pieza(blob(296, 18.6, 1.1), NEGRO, 32), pieza(pts([288, 17], [282, 15], [288, 13]), '#ff8a2a', 31), liso(join(2, blob(294, 17, 6), blob(304, 9, 12, 7)), '#fff6e0', 28, 34857, { bevel: 4, cast: 3 }),
    pasto(258, 276, 34860), copa(14, 4, 26, 16, 34865, { flowers: ['#e8567a', BLANCO], blooms: 9 }), molding(140, W, [[74, 80, 4]], BLANCO, { seed: 34867, cast: 4 }), wall(140, W, 78, '#f0a890', { seed: 34869, damp: 0.1 }), cielo(W, 34871),
  ], { lamps: [{ x: 88, up: 88, r: 32, k: 0.9 }, { x: 170, up: 42, r: 28, k: 0.8 }, { x: 216, up: 36, r: 26, k: 0.8 }, { x: 88, up: 46, r: 28, k: 0.5 }] });
}

/** La frutilla: huele a dulce desde la esquina. */
function frutilla() {
  const W = 340;
  const m = 212;
  const pepa = (x, u) => pieza(blob(x, u, 1.9, 3), '#ffe48a', 20, { bevel: 1 });
  return casa(W, '#ffd8e0', 120, [
    // El sombrerito verde.
    ...[-58, -34, -10, 14, 38, 60].map((d, k) => liso(pts([m + d - 14, 108], [m + d + 14, 108], [m + d * 1.3, 86 + Math.abs(d) * 0.16]), k % 2 ? '#5aa83f' : '#6fbe4c', 26, 34881 + k, { bevel: 4, cast: 5 })), liso(join(4, blob(m, 110, 62, 11)), '#5aa83f', 25, 34889, { bevel: 6, cast: 6 }), liso(rod(m, 112, m + 9, 131, 5), '#6a9a3a', 22, 34891, { bevel: 4, cast: 4 }),
    alto(door(m, 42, 50, '#fff3d4', { rise: 17, trim: '#ffcf3a', seed: 34893 }), 26), [-48, 48].map((d, i) => alto(ojoDeBuey(m + d, 60, 12, CREMA, 34895 + i), 22)), ...[[-70, 82], [-24, 80], [22, 80], [70, 82], [-74, 58], [74, 58], [-48, 34], [48, 34], [0, 72], [-34, 18], [34, 18]].map(([d, u]) => pepa(m + d, u)),
    liso(join(12, blob(m, 74, 88, 40), blob(m, 34, 56, 44)), '#e8324a', 12, 34899, { bevel: 24, cast: 10, shine: 0.6 }),
    windowAt(36, 28, 42, 38, { trim: BLANCO, frame: '#c83a5a', arch: 10, seed: 34901 }), flowerBox(36, 18, 48, 34903, { flowers: [BLANCO, '#ffcf3a'] }), pasto(278, 340, 34910), molding(0, W, [[84, 92, 4]], BLANCO, { seed: 34921, cast: 5 }), plinth(0, W, 9, '#a87a8a', { seed: 34923 }), wall(0, W, 90, '#ffc8d0', { seed: 34925, damp: 0.1 }), cielo(W, 34927),
  ], { lamps: [{ x: 36, up: 46, r: 32, k: 0.7 }, { x: m - 48, up: 60, r: 28, k: 0.9 }, { x: m + 48, up: 60, r: 28, k: 0.9 }, { x: m, up: 46, r: 30, k: 0.6 }] });
}

/** El espantapájaros: tiene tres palomas de amigas. */
function espantapajaros() {
  const W = 348;
  const m = 174;
  const arpillera = (x, y) => mixColor(hex('#e8c08a'), hex('#cfa068'), mod(x, 4) < 1 || mod(y, 4) < 1 ? 0.6 : 0.08);
  const gorrion = (x, u, d, i) => [pieza(blob(x + d * 6, u + 10, 1), NEGRO, 34), pieza(pts([x + d * 9, u + 10.6], [x + d * 14, u + 9], [x + d * 9, u + 7.4]), '#ffb02a', 32), liso(join(3, blob(x, u + 5, 9, 6), blob(x + d * 5, u + 9, 5)), i % 2 ? '#a87850' : '#8a94aa', 30, 34931 + i, { bevel: 4, cast: 3 }), pieza(pts([x - d * 7, u + 6], [x - d * 17, u + 9], [x - d * 8, u + 2]), '#7a5a40', 29)];
  return casa(W, '#a8d8ec', 126, [
    // El sombrero de paja, con la cinta y las visitas.
    gorrion(m + 76, 97, -1, 0), gorrion(m - 84, 97, 1, 1), liso(rect(m - 41, 102, m + 41, 110, 2), '#e8432f', 28, 34941, { bevel: 2 }), liso(join(5, blob(m, 97, 106, 9)), PAJA, 26, 34943, { bevel: 6, cast: 9 }), liso(join(6, rect(m - 40, 98, m + 40, 122, 10), blob(m, 120, 34, 11)), '#e8bc50', 22, 34945, { bevel: 8, cast: 6 }),
    // La cara: ojos de botón, cachetes y la sonrisa cosida.
    [-36, 36].map((d, i) => alto(ojoDeBuey(m + d, 72, 10.4, i ? '#3f8fc0' : '#4fae6a', 34947 + i), 24)), pieza(pts([m - 7, 85], [m + 7, 85], [m, 73]), '#ff8a3a', 24, { bevel: 2 }), ...[-58, 58].map((d) => pieza(blob(m + d, 50, 9, 6), '#f08a7a', 21)),
    alto(door(m, 40, 46, '#8a5fc0', { rise: 14, trim: '#ffcf3a', seed: 34951 }), 26), pieza(curva([[m - 62, 40], [m - 46, 32], [m - 28, 30]], 1.6), '#7a4a2a', 23), pieza(curva([[m + 62, 40], [m + 46, 32], [m + 28, 30]], 1.6), '#7a4a2a', 23), ...[-54, -40, 40, 54].map((d) => pieza(rod(m + d, 41 - Math.abs(Math.abs(d) - 47), m + d, 30, 1.2), '#7a4a2a', 24)),
    { d: join(12, blob(m, 52, 82, 50), rect(m - 60, -4, m + 60, 40, 12)), color: arpillera, tall: 12, bevel: 18, skin: 0.5, cast: 9 },
    // Los mechones de paja, a los costados.
    ...Array.from({ length: 10 }, (_, k) => { const d = k < 5 ? -1 : 1; const i = k % 5; return pieza(rod(m + d * 72, 88 - i * 4, m + d * (100 + (i % 2) * 6), 82 - i * 11, 2.6), i % 2 ? '#d8a83a' : PAJA, 9, { bevel: 2 }); }),
    windowAt(30, 28, 34, 34, { trim: BLANCO, frame: '#a8683a', seed: 34961 }), windowAt(W - 30, 28, 34, 34, { trim: BLANCO, frame: '#a8683a', seed: 34963 }), plinth(0, W, 9, '#8a7a5a', { seed: 34965 }), molding(0, W, [[76, 83, 4]], BLANCO, { seed: 34967, cast: 5 }), wall(0, W, 81, '#90c8b0', { seed: 34969, damp: 0.1 }), cielo(W, 34971),
  ], { lamps: [{ x: 30, up: 44, r: 30, k: 0.7 }, { x: W - 30, up: 44, r: 30, k: 0.7 }, { x: m - 34, up: 68, r: 28, k: 0.9 }, { x: m + 34, up: 68, r: 28, k: 0.9 }] });
}

/** El tambo de la facultad: las vacas rinden libre. */
function tamboFacultad() {
  const W = 392;
  const m = 196;
  const box = (x, i) => [liso(rect(x - 28, 24, x + 28, 30, 1.4), '#fff3d4', 26, 34981 + i, { bevel: 2, cast: 4 }), ...[-14, 14].map((d) => pieza(rect(x + d - 0.7, 0, x + d + 0.7, 25, 0), '#7a2f24', 25)), liso(rect(x - 26, -3, x + 26, 26, 1), '#c8483a', 22, 34985 + i, { cast: 4 }), vaca(x, 31, 0.86), pieza(arch(x - 26, 0, x + 26, 78, 12), '#7a5230', 3, { lit: hex('#ffc870') }), liso(ring(arch(x - 31, -4, x + 31, 82, 15), arch(x - 26, -5, x + 26, 78, 12)), BLANCO, 9, 34989 + i, { bevel: 2, cast: 4 })];
  return casa(W, '#f4e4c4', 110, [
    texto('TAMBO DE LA FACULTAD', 9.6, m, 96, BLANCO, 26), liso(rect(m - 96, 86, m + 96, 107, 4), '#2f6a8a', 21, 35001, { bevel: 3, cast: 6 }),
    // El birrete, que se ganó la vaca del medio.
    pieza(rod(m + 16, 121, m + 24, 108, 1.2), ORO, 30), pieza(blob(m + 24, 107, 2.6), ORO, 31), liso(pts([m - 28, 121], [m, 131], [m + 28, 121], [m, 112]), NEGRO, 27, 35003, { bevel: 2, cast: 5 }), liso(rect(m - 13, 106, m + 13, 117, 2), '#3a3444', 24, 35005, { bevel: 2 }),
    box(118, 0), box(274, 2), alto(door(m, 46, 56, '#2f6a8a', { leaves: 2, rise: 10, trim: '#ffcf3a', seed: 35011 }), 4), wallLamp(158, 62, -1), wallLamp(234, 62, 1),
    // Los tarros de leche, en la punta.
    ...[[352, 1.1], [374, 0.9]].flatMap(([x, s], i) => [liso(join(2, rect(x - 8 * s, -3, x + 8 * s, 18 * s, 2), rect(x - 4.6 * s, 16 * s, x + 4.6 * s, 25 * s, 1)), PLATA, 24, 35013 + i, { bevel: 4, shine: 0.9, cast: 3 }), pieza(rect(x - 6 * s, 23 * s, x + 6 * s, 26 * s, 1), '#eef2f8', 27)]), pasto(6, 76, 35020),
    molding(0, W, [[103, 110, 4.4]], BLANCO, { seed: 35031, cast: 5 }), plinth(0, W, 9, '#c8a070', { seed: 35033 }), wall(0, W, 108, '#fff0cc', { seed: 35035, damp: 0.1 }), cielo(W, 35037),
  ], { lamps: [{ x: 118, up: 56, r: 36, k: 0.8 }, { x: 274, up: 56, r: 36, k: 0.8 }, { x: 158, up: 64, r: 28, k: 0.9 }, { x: 234, up: 64, r: 28, k: 0.9 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);

/** Huevos: por docena, y una docena son trece. */
const huevos = () => local({
  ...BASE, w: 204, wall: '#ffe0a0', seed: 35100, name: 'HUEVOS', board: { bg: '#c8642a', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#e88a4a', '#fffbf0'], front: '#7a3a1a', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const huevo = (x, u, s, col, i, pinta) => [...(pinta ? [[-0.4, 0.5], [0.3, 0.9], [0.1, 0.2]].map(([a, b]) => pieza(blob(x + a * 6 * s, u + b * 8 * s, 1 * s), pinta, 19)) : []), liso(join(2 * s, blob(x, u + 6 * s, 6 * s), blob(x, u + 9 * s, 4.6 * s, 6 * s)), col, 15, 35101 + i, { bevel: 4 * s, cast: 3, shine: 0.6 })];
    const maple = (x, u, i) => [...[-2, -1, 0, 1, 2].map((k) => huevo(x + k * 11, u + 4, 0.86, k % 2 ? '#fff6e8' : '#e8b080', i * 5 + k + 2)), liso(rect(x - 30, u, x + 30, u + 8, 2), '#a8a0b0', 19, 35121 + i, { bevel: 2, cast: 3 })];
    return adentro(maple(X(0.5) - 34, u0 + 37, 0), maple(X(0.5) + 34, u0 + 37, 1), huevo(X(0.5), u0 + 4, 1.9, '#8ad0c8', 20, '#4a8a80'), huevo(X(0.18), u0 + 4, 1.5, '#fff6e8', 21), huevo(X(0.82), u0 + 4, 1.5, '#e8b080', 22, '#a8683a'), c.board(x0, x1, u0 + 36, '#8a5a34'), c.board(x0, x1, u0 + 3, '#8a5a34')); },
});
/** Mieles: de trébol, de eucalipto y de la otra. */
const mieles = () => local({
  ...BASE, w: 216, wall: '#f8d070', seed: 35140, name: 'MIELES', board: { bg: '#7a4a1a', fg: '#ffe08a', edge: '#ffcf3a', cap: 13, lit: BLANCO }, stripes: ['#e8a82a', '#fff8e0'], front: '#5a3412', back: '#fff6da', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const frasco = (x, u, s, miel, i) => [pieza(rect(x - 6 * s, u + 6 * s, x + 6 * s, u + 14 * s, 1), '#fff6e0', 19), ...[0, 1, 2].map((k) => pieza(blob(x - 2.4 * s + k * 2.4 * s, u + (k % 2 ? 11.6 : 8.6) * s, 1.2 * s), '#ffb02a', 20)), liso(rect(x - 8.4 * s, u + 20 * s, x + 8.4 * s, u + 25 * s, 1.4), ['#e8432f', '#4fae6a', '#3f8fc0'][i % 3], 18, 35141 + i, { bevel: 2 }), liso(rect(x - 9 * s, u, x + 9 * s, u + 21 * s, 3 * s), miel, 14, 35151 + i, { bevel: 4 * s, shine: 1, cast: 3 })];
    return adentro([[0.14, '#ffb82a'], [0.38, '#d87a1a'], [0.62, '#ffd05a'], [0.86, '#a8561a']].map(([k, col], i) => frasco(X(k), u0 + 35, 0.78, col, i)), [[0.17, '#d87a1a'], [0.5, '#ffb82a'], [0.83, '#ffd05a']].map(([k, col], i) => frasco(X(k), u0 + 4, 1.04, col, i + 4)), c.board(x0, x1, u0 + 35, '#a8683a'), c.board(x0, x1, u0 + 4, '#a8683a')); },
});
/** Plantines: el tomate ya saluda. */
const plantines = () => local({
  ...BASE, w: 222, wall: '#b8e0a8', seed: 35180, name: 'PLANTINES', board: { bg: '#2f7a3f', fg: '#ffffff', edge: '#ffe08a', cap: 11.4, lit: BLANCO }, stripes: ['#5aae5a', '#fffdf0'], front: '#1f5228', back: '#f6fff0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, kind, i) => [
      ...(kind === 'tomate' ? [[-6, 22], [5, 27], [-1, 34]].map(([a, b], k) => liso(blob(x + a * s, u + b * s, 3.8 * s), '#e8432f', 18, 35181 + i * 5 + k, { bevel: 2, shine: 0.9 })) : kind === 'flor' ? [[-6, 26], [6, 26], [0, 34]].flatMap(([a, b]) => [pieza(blob(x + a * s, u + b * s, 1.8 * s), '#ffcf3a', 20), pieza(join(0, ...[0, 1, 2, 3, 4].map((k) => blob(...polar(x + a * s, u + b * s, 3 * s, (k * TAU) / 5), 2 * s))), '#e8567a', 18)]) : [[-5, 20], [5, 20], [0, 26]].map(([a, b], k) => liso(blob(x + a * s, u + b * s, 6.4 * s, 5.4 * s), k % 2 ? '#a8d84a' : '#8ac83f', 17, 35201 + i * 5 + k, { bevel: 2, cast: 2 }))),
      liso(join(2, blob(x, u + 26 * s, 9 * s, 10 * s), blob(x - 6 * s, u + 20 * s, 6 * s), blob(x + 6 * s, u + 20 * s, 6 * s)), '#4a9a3f', 12, 35221 + i, { bevel: 4, cast: 3 }), liso(rect(x - 8.6 * s, u + 11 * s, x + 8.6 * s, u + 15 * s, 1), '#d87a4a', 18, 35231 + i, { bevel: 1.6 }), liso(pts([x - 7.4 * s, u + 13 * s], [x + 7.4 * s, u + 13 * s], [x + 5.4 * s, u], [x - 5.4 * s, u]), '#c8643a', 15, 35241 + i, { bevel: 3, cast: 3 })];
    return adentro([['tomate', 0.12], ['lechuga', 0.37], ['flor', 0.63], ['tomate', 0.88]].map(([k, a], i) => uno(X(a), u0 + 33, 0.54, k, i)), [['flor', 0.17], ['tomate', 0.5], ['lechuga', 0.83]].map(([k, a], i) => uno(X(a), u0 + 4, 0.7, k, i + 4)), c.board(x0, x1, u0 + 33, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Sombreros de paja, para el sol o para el espantapájaros. */
const sombrerosPaja = () => local({
  ...BASE, w: 236, wall: '#a8d8e8', seed: 35260, name: 'SOMBREROS DE PAJA', board: { bg: '#2f6a8a', fg: '#ffffff', edge: '#ffe08a', cap: 7.6, lit: BLANCO }, stripes: ['#4a92b4', '#fffbea'], front: '#1c4860', back: '#fff8ec', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, cinta, i) => [pieza(rect(x - 9.6 * s, u + 4 * s, x + 9.6 * s, u + 8 * s, 1), cinta, 20), liso(blob(x, u + 3 * s, 20 * s, 4 * s), PAJA, 17, 35261 + i, { bevel: 2, cast: 4 }), { d: join(3 * s, rect(x - 9.4 * s, u + 3 * s, x + 9.4 * s, u + 14 * s, 3 * s), blob(x, u + 14 * s, 8 * s, 4 * s)), color: (a, y) => mixColor(hex('#f4d070'), hex('#cf9a34'), mod(a + y, 4) < 1 || mod(a - y, 4) < 1 ? 0.7 : 0), tall: 14, bevel: 4 * s, skin: 0.3, cast: 3 }];
    return adentro(uno(X(0.26), u0 + 37, 0.8, '#e8432f', 0), uno(X(0.74), u0 + 37, 0.8, '#3f8fc0', 1), uno(X(0.17), u0 + 6, 0.94, '#4fae6a', 2), uno(X(0.5), u0 + 9, 1, '#e8567a', 3), uno(X(0.83), u0 + 6, 0.94, '#8a5fc0', 4), liso(rect(X(0.5) - 3, u0, X(0.5) + 3, u0 + 9, 1), MADERA, 10, 35271), c.board(x0, x1, u0 + 35, '#a8683a'), c.board(x0, x1, u0 + 4, '#a8683a')); },
});
/** Dulce de leche: la cuchara la pone cada uno. */
const dulceDeLeche = () => local({
  ...BASE, w: 226, wall: '#f0c8a0', seed: 35290, name: 'DULCE DE LECHE', board: { bg: '#8a4a24', fg: '#fff3d4', edge: '#ffcf3a', cap: 8.8, lit: BLANCO }, stripes: ['#b86a3a', '#fffaf0'], front: '#5a2c12', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1); const m = X(0.5);
    const pote = (x, u, s, etiqueta, i) => [pieza(blob(x, u + 9 * s, 4.6 * s, 4 * s), BLANCO, 19), pieza(join(0, blob(x - 1.6 * s, u + 9.6 * s, 1.5 * s), blob(x + 1.8 * s, u + 8 * s, 1.1 * s)), NEGRO, 20), liso(rect(x - 9 * s, u + 18 * s, x + 9 * s, u + 22 * s, 1.4), CREMA, 18, 35291 + i, { bevel: 2 }), liso(rect(x - 8 * s, u, x + 8 * s, u + 19 * s, 2 * s), etiqueta, 14, 35301 + i, { bevel: 4 * s, cast: 3, shine: 0.6 })];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => pote(X(k), u0 + 38, 0.88, ['#3f8fc0', '#e8432f', '#4fae6a', '#8a5fc0'][i], i)),
      // La olla, con el cucharón que chorrea.
      pieza(join(1, blob(m + 25, u0 + 31, 4), rod(m + 25, u0 + 30, m + 25, u0 + 22, 1.4)), '#a8602a', 22, { shine: 1 }), pieza(rod(m + 4, u0 + 24, m + 26, u0 + 34, 1.8), MADERA, 20), liso(blob(m, u0 + 24, 23, 4.4), '#a8602a', 18, 35311, { bevel: 2, shine: 1 }), liso(join(4, rect(m - 24, u0 + 4, m + 24, u0 + 24, 7)), '#c4783a', 14, 35313, { bevel: 7, cast: 4, shine: 1 }), ...[-1, 1].map((d) => pieza(ring(blob(m + d * 27, u0 + 16, 5), blob(m + d * 27, u0 + 16, 2.8)), '#8a4a24', 12)),
      pote(X(0.1), u0 + 4, 0.94, '#ffb02a', 5), pote(X(0.9), u0 + 4, 0.94, '#e8567a', 6), c.board(x0, x1, u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Veletas: todas apuntan a la panadería. */
const veletas = () => local({
  ...BASE, w: 208, wall: '#c8c0ec', seed: 35340, name: 'VELETAS', board: { bg: '#4a3a7a', fg: '#ffffff', edge: '#ffcf3a', cap: 12.4, lit: BLANCO }, stripes: ['#6a5aa8', '#fffbf4'], front: '#2f2452', back: '#f8f8ff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const base = (x, h, i) => [pieza(rod(x - 13, u0 + h - 8, x + 13, u0 + h - 8, 0.9), NEGRO, 12), pieza(pts([x + 12, u0 + h - 12], [x + 19, u0 + h - 8], [x + 12, u0 + h - 4]), '#e8432f', 14), pieza(rect(x - 17, u0 + h - 11, x - 11, u0 + h - 5, 1), '#3f8fc0', 13), pieza(rod(x, u0 + 6, x, u0 + h + 2, 1.3), NEGRO, 11), liso(rect(x - 9, u0, x + 9, u0 + 7, 2), MADERA, 14, 35341 + i, { bevel: 2, cast: 3 })];
    const gallo = (x, u) => [pieza(blob(x + 9, u + 17, 1), NEGRO, 22), pieza(pts([x + 13, u + 17], [x + 18, u + 15], [x + 13, u + 13.6]), '#ffb02a', 20), pieza(join(0, blob(x + 6, u + 23, 2.4), blob(x + 10, u + 23, 2.4)), '#e8432f', 17), liso(join(3, blob(x, u + 6, 10, 7), blob(x + 9, u + 16, 5), ...[0, 1, 2].map((k) => rod(x - 7, u + 7, x - 15 + k * 2, u + 12 + k * 4, 2.4))), '#ffcf3a', 15, 35351, { bevel: 4, cast: 3 })];
    const pez = (x, u) => [pieza(blob(x + 7, u + 10, 1.2), NEGRO, 20), liso(join(1, blob(x, u + 8, 11, 6.4), pts([x - 9, u + 8], [x - 18, u + 15], [x - 18, u + 1])), '#3fa8a0', 15, 35353, { bevel: 4, cast: 3 })];
    const chancho = (x, u) => [pieza(blob(x + 9, u + 11, 1.1), NEGRO, 21), pieza(blob(x + 14, u + 8, 3, 3.6), '#ff9ab0', 19), liso(join(2, blob(x, u + 8, 12, 8), blob(x + 8, u + 9, 6.4), rect(x - 8, u - 2, x - 4, u + 4, 1), rect(x + 3, u - 2, x + 7, u + 4, 1)), '#ffb8c8', 15, 35355, { bevel: 4, cast: 3 }), pieza(blob(x - 13, u + 12, 1.8), '#ff9ab0', 14)];
    return adentro(base(X(0.17), 23, 0), gallo(X(0.17), u0 + 25), base(X(0.52), 32, 1), chancho(X(0.52), u0 + 36), base(X(0.85), 27, 2), pez(X(0.85), u0 + 29), c.board(x0, x1, u0 + 1, '#8a5a34')); },
});
const mixado = (col) => (col === '#f08098' ? '#d8607c' : '#e88098');
/** Lombrices: trabajan de noche y no se quejan. */
const lombrices = () => local({
  ...BASE, w: 218, wall: '#d8b898', seed: 35370, name: 'LOMBRICES', board: { bg: '#5a3a5a', fg: '#ffffff', edge: '#ff9ab0', cap: 11, lit: BLANCO }, stripes: ['#8a5a7a', '#fff6f4'], front: '#3a2438', back: '#fff8f0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const lombriz = (x, u, s, d, col, i) => [...[-1.6, 1.6].map((k) => pieza(blob(x + k * s, u + 19 * s, 0.9 * s), NEGRO, 23)), pieza(curva([[x - 1.8 * s, u + 15.6 * s], [x, u + 14.8 * s], [x + 1.8 * s, u + 15.6 * s]], 0.5 * s), '#a83a5a', 23), pieza(rod(x - 3 * s, u + 7 * s, x + 3 * s, u + 7.6 * s, 1.1 * s), mixado(col), 21), liso(join(2 * s, curva([[x + d * 6 * s, u - 4 * s], [x - d * 2 * s, u + 4 * s], [x, u + 12 * s], [x, u + 18 * s]], 3.8 * s)), col, 18, 35371 + i, { bevel: 3 * s, cast: 3, shine: 0.7 })];
    const cajon = (x, u, w, i) => [...Array.from({ length: Math.round(w / 7) }, (_, k) => liso(blob(x - w + 5 + k * 14, u + 15, 8, 4), k % 2 ? '#6a4428' : '#7a5030', 19, 35381 + i * 9 + k, { bevel: 2 })), liso(rect(x - w, u, x + w, u + 14, 2), '#c98d4e', 21, 35401 + i, { bevel: 2, cast: 4 }), pieza(rect(x - 11, u + 4, x + 11, u + 10, 1), '#fff6e0', 24)];
    return adentro(cajon(X(0.5), u0 + 4, (x1 - x0) * 0.42, 0), lombriz(X(0.2), u0 + 19, 1, 1, '#ff9ab0', 0), lombriz(X(0.5), u0 + 19, 1.3, -1, '#f08098', 1), lombriz(X(0.8), u0 + 19, 1, 1, '#ffb0a0', 2), c.board(x0, x1, u0 + 3, '#a8683a')); },
});

// ================================================================== paredones

/** El tractor que dibuja los surcos. */
function paredonTractor() {
  const W = 268;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 35431 + i));
  const [x, u] = [184, 40];
  return casa(W, '#a8d8ec', top, [
    // El tractor, con su perro.
    P(blob(x - 24, u, 5), '#ffcf3a', 0), P(blob(x - 24, u, 17), NEGRO, 1), P(blob(x + 28, u - 6, 4), '#ffcf3a', 0), P(blob(x + 28, u - 6, 11), NEGRO, 1), P(rect(x - 28, u + 22, x + 4, u + 40, 2), '#eaf6ff', 2), P(rect(x - 34, u + 40, x + 10, u + 46, 2), '#e8432f', 3), P(join(3, rect(x - 32, u - 4, x + 10, u + 24, 4), rect(x, u - 4, x + 40, u + 14, 5)), '#e8432f', 3), P(rect(x + 24, u + 12, x + 28, u + 30, 1), '#5a5464', 4), ...[0, 1, 2].map((k) => P(blob(x + 30 + k * 10, u + 36 + k * 5, 5 + k * 1.4), BLANCO, 5)),
    // Los surcos que quedan atrás, y las gaviotas.
    ...[0, 1, 2, 3].map((k) => P(curva([[-4, 4 + k * 9], [70, 8 + k * 8], [150, 14 + k * 5]], 1.8), '#6a4428', 6)), ...Array.from({ length: 12 }, (_, k) => P(join(1, blob(10 + (k % 6) * 24, 15 + Math.floor(k / 6) * 16, 2, 4), blob(14 + (k % 6) * 24, 16 + Math.floor(k / 6) * 16, 4, 2)), '#6fbe4c', 7)), P(join(4, rect(-2, -4, W + 2, 26, 0), blob(60, 24, 100, 20)), '#a87040', 8),
    ...[[96, 74], [122, 82], [146, 72]].map(([a, b]) => P(curva([[a - 8, b + 3], [a - 3, b + 4], [a, b], [a + 3, b + 4], [a + 8, b + 3]], 1.2), BLANCO, 9)), P(blob(36, 76, 11), '#ffd84a', 10), ...Array.from({ length: 8 }, (_, k) => P(rod(...polar(36, 76, 14, (k * TAU) / 8), ...polar(36, 76, 18, (k * TAU) / 8), 1.3), '#ffd84a', 10)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 35451, { cast: 4 }), wall(0, W, top, '#7ac0e8', { seed: 35453, rough: 0.8 }),
  ]);
}
/** Los choclos y el zapallo, que se hicieron amigos. */
function paredonCosecha() {
  const W = 264;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 35461 + i));
  const cara = (x, u, s, i) => [...[-1, 1].map((d) => P(blob(x + d * 5 * s, u, 1.5 * s, 2 * s), NEGRO, i)), P(curva([[x - 4 * s, u - 5 * s], [x, u - 7 * s], [x + 4 * s, u - 5 * s]], 0.9 * s), NEGRO, i), ...[-1, 1].map((d) => P(blob(x + d * 9 * s, u - 4 * s, 2 * s, 1.4 * s), '#ff9a8a', i))];
  return casa(W, '#ffe8b0', top, [
    cara(50, 44, 1, 0), P(join(3, curva([[34, 10], [26, 24], [22, 44]], 5)), '#5aa83f', 1), P(join(3, curva([[66, 10], [74, 24], [78, 44]], 5)), '#5aa83f', 1), P(blob(50, 42, 17, 36), '#ffd23a', 2),
    cara(132, 34, 1.3, 3), P(rod(132, 58, 138, 70, 3), '#5a8a3a', 4), ...[-18, 18].map((d) => P(ring(blob(132 + d, 32, 17, 25), blob(132 + d, 32, 15.4, 23.4)), '#d8641a', 5)), P(join(4, blob(132, 32, 20, 27), blob(112, 32, 18, 24), blob(152, 32, 18, 24)), '#f08a2a', 6),
    cara(214, 40, 1, 7), ...[-12, 0, 12].map((d) => P(rod(214, 58, 214 + d, 82, 3.4), '#6fbe4c', 8)), P(pts([194, 56], [234, 56], [218, 4], [210, 4]), '#ff7a2a', 9), P(blob(214, 56, 20, 9), '#ff7a2a', 9),
    ...Array.from({ length: 14 }, (_, k) => P(pts([k * 20, 0], [k * 20 + 12, 0], [k * 20 + 6, 13]), '#4f9a3a', 10)), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 35481, { cast: 4 }), wall(0, W, top, '#f8c8a8', { seed: 35483, rough: 0.8 }),
  ]);
}
/** El paredón de las campanillas, con lugar para una cartelera. */
function paredonCampanillas() {
  const W = 208;
  const flores = ['#7a6ae8', '#b8a0ff'];
  return casa(W, '#d8c8a8', 100, [
    ...[[12, 35501], [196, 35503]].map(([x, s]) => copa(x, 20, 18, 38, s, { size: 4, flowers: flores, blooms: 14 })), copa(54, 102, 46, 8, 35505, { size: 3, flowers: flores, blooms: 20 }), copa(152, 102, 46, 8, 35507, { size: 3, flowers: flores, blooms: 20 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 35509, cast: 4 }),
    { ...plinth(0, W, 8, '#7a6a5a', { seed: 35511 }), soft: true }, brickWall(0, W, 100, { seed: 35513, colors: ['#b8765a', '#c88868', '#a8644a'], mortar: '#f0e0c8' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Tortas fritas: cuando llueve hay cola. */
const esquinaTortasFritas = () => esquina({
  side: 'left', wall: '#f8d8a0', trim: '#fffdf4', front: '#7a3a1a', name: 'TORTAS FRITAS', board: { bg: '#c85a2a', fg: '#ffffff', edge: '#ffe08a', cap: 8.4, lit: BLANCO }, stripes: ['#e87a3a', '#fff8f0'], back: '#fffaf0', lit: '#ffe0a0', seed: 35530,
  above: [f.cornice(0, 196, 121, '#fffdf4', { seed: 35531 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const torta = (x, u, r, i) => [pieza(blob(x, u, r * 0.16), '#a8642a', 22), ...[[-0.5, 0.3], [0.4, 0.42], [0.3, -0.46], [-0.36, -0.4]].map(([a, b]) => pieza(blob(x + a * r, u + b * r, r * 0.09), BLANCO, 22)), liso(blob(x, u, r), i % 2 ? '#f0b050' : '#e8a040', 15 + (i % 3), 35533 + i, { bevel: r * 0.4, cast: 3 })];
    return adentro([[0.16, 14], [0.39, 14], [0.62, 14], [0.85, 14], [0.27, 26], [0.5, 26], [0.73, 26]].map(([k, u], i) => torta(X(k), u0 + u, 10, i)), [0.2, 0.5, 0.8].map((k, i) => torta(X(k), u0 + 48, 8.4, i + 8)), c.board(x0, x1, u0 + 40, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Chocolatada, con bigote incluido. */
const esquinaChocolatada = () => esquina({
  side: 'right', wall: '#c8e0f0', trim: '#ffffff', front: '#24487a', name: 'CHOCOLATADA', board: { bg: '#5a3020', fg: '#ffffff', edge: '#ffcf3a', cap: 9, lit: BLANCO }, stripes: ['#7a4a34', '#ffffff'], back: '#fffaf0', lit: '#ffe9b0', seed: 35590,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 35591, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const vaso = (x, u, s, pajita, i) => [pieza(rod(x + 2 * s, u + 26 * s, x + 9 * s, u + 45 * s, 1.5 * s), pajita, 12), liso(join(2, blob(x - 5 * s, u + 32 * s, 6 * s, 5 * s), blob(x + 4 * s, u + 32 * s, 6 * s, 5 * s), blob(x, u + 36 * s, 6 * s, 5 * s)), '#fffaf0', 17, 35593 + i, { bevel: 3 }), { d: pts([x - 11 * s, u + 31 * s], [x + 11 * s, u + 31 * s], [x + 8 * s, u], [x - 8 * s, u]), color: (a, y) => (H - y < u + 26 * s ? hex('#8a5034') : hex('#e0c0a0')), tall: 13, bevel: 4 * s, skin: 0.1, shine: 1, cast: 4 }, pieza(rect(x - 7 * s, u + 5 * s, x - 5 * s, u + 22 * s, 1), '#d8a888', 18)];
    return adentro(vaso(X(0.5), u0 + 4, 1.3, '#e8432f', 0), vaso(X(0.18), u0 + 4, 1.02, '#3f8fc0', 1), vaso(X(0.82), u0 + 4, 1.02, '#4fae6a', 2), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const AGRONOMIA = {
  'casa-colmena': colmena,
  'casa-tractor': tractor,
  'casa-silo': silo,
  'casa-choclo': chocloCasa,
  'casa-bota': bota,
  'casa-frutilla': frutilla,
  'casa-espantapajaros': espantapajaros,
  'tambo-facultad': tamboFacultad,
  huevos,
  mieles,
  plantines,
  'sombreros-paja': sombrerosPaja,
  'dulce-de-leche': dulceDeLeche,
  veletas,
  lombrices,
  'paredon-tractor': paredonTractor,
  'paredon-cosecha': paredonCosecha,
  'paredon-campanillas': paredonCampanillas,
  'esquina-tortas-fritas': esquinaTortasFritas,
  'esquina-chocolatada': esquinaChocolatada,
};
