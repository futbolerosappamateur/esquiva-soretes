// Las casas de Coghlan: la estación, la locomotora, la de la jirafa podada, la galera, el invernadero, el erizo, el piano y la
// tortuga; los negocios de jardín y de media tarde, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, brickWall, door, flowerBox, foliage, H, molding, plinth, pot, rect, ring, rod, wall, wallLamp, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar, texto } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA, MADERA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de', '#a8683a'];
const VIVOS = ['#e8432f', '#3f8fc0', '#ffcf3a', '#4fae6a', '#8a5fc0', '#ff8a3a', '#e8567a', '#3fa8a0'];
/** Un ojo contento. */
const ojo = (x, u, r, tall) => [pieza(blob(x + r * 0.3, u + r * 0.36, r * 0.24), BLANCO, tall + 4), pieza(blob(x + r * 0.16, u, r * 0.62), NEGRO, tall + 2, { shine: 0.9 }), pieza(blob(x, u, r), BLANCO, tall)];

// ================================================================== casas

/** La estación: ladrillo a la inglesa, alero con puntilla de madera y un reloj que siempre dice la hora del té. */
function estacion() {
  const W = 384;
  const m = 192;
  return casa(W, '#c8644a', 88, [
    // El reloj, en la punta del techo.
    pieza(join(0, rod(m, 107, m, 114, 1.1), rod(m, 107, m + 6, 107, 1.3)), NEGRO, 26), ...Array.from({ length: 12 }, (_, k) => pieza(blob(...polar(m, 107, 9.6, (k * TAU) / 12), k % 3 ? 0.7 : 1.2), NEGRO, 25)), { d: blob(m, 107, 11.6), color: hex('#fffbe8'), tall: 22, bevel: 1.6, lit: hex('#ffe9a8') }, liso(blob(m, 107, 14.4), '#2f7a5a', 20, 30001, { bevel: 2.4, cast: 5 }),
    ...[-1, 1].map((d) => liso(rod(m, 130, m + d * 66, 88, 4), BLANCO, 18, 30003 + d, { bevel: 2.4, cast: 5 })), { ...brickWall(m - 60, m + 60, 128, { seed: 30005, from: 84 }), d: pts([m - 62, 86], [m, 128], [m + 62, 86]), tall: 9 },
    // El alero, con su puntilla.
    ...Array.from({ length: 26 }, (_, k) => pieza(pts([k * 15, 72], [k * 15 + 14, 72], [k * 15 + 7, 63]), k % 2 ? BLANCO : '#2f7a5a', 24, { bevel: 1.4, cast: 3 })), liso(rect(-4, 71, W + 4, 80, 1), '#2f7a5a', 25, 30007, { bevel: 2, cast: 7 }), ...[34, 116, 268, 350].flatMap((x, i) => [liso(rod(x, 2, x, 72, 2.2), '#2f7a5a', 17, 30011 + i, { cast: 4 }), pieza(curva([[x - 12, 71], [x - 3, 60], [x, 50]], 1.2), '#2f7a5a', 16), pieza(curva([[x + 12, 71], [x + 3, 60], [x, 50]], 1.2), '#2f7a5a', 16)]),
    door(m, 50, 50, '#2f7a5a', { leaves: 2, rise: 6, trim: CREMA, seed: 30017 }), wallLamp(m - 40, 46, -1), wallLamp(m + 40, 46, 1), [75, W - 75].map((x, i) => windowAt(x, 20, 36, 34, { trim: CREMA, frame: '#2f7a5a', arch: 8, seed: 30019 + i })),
    // La valija que alguien se olvidó.
    pieza(ring(rect(302, 22, 314, 28, 2), rect(304, 20, 312, 26, 1)), '#6a3a20', 17), pieza(join(0, rect(298, 2, 301, 22, 0.4), rect(315, 2, 318, 22, 0.4)), ORO, 20), liso(rect(292, 1, 324, 22, 3), '#b8743c', 18, 30023, { bevel: 3, cast: 5 }),
    molding(0, W, [[82, 89, 4]], CREMA, { seed: 30025, cast: 5 }), plinth(0, W, 9, '#8a8478', { seed: 30027 }), brickWall(0, W, 86, { seed: 30029 }), cielo(W, 30031),
  ], { lamps: [{ x: m, up: 107, r: 34, k: 0.9 }, { x: m - 40, up: 48, r: 28, k: 0.9 }, { x: m + 40, up: 48, r: 28, k: 0.9 }, { x: 75, up: 40, r: 30, k: 0.5 }, { x: W - 75, up: 40, r: 30, k: 0.5 }] });
}

/** La locomotora, que se quedó a vivir. */
function locomotora() {
  const W = 344;
  const rueda = (x, r, i) => [pieza(blob(x, r + 2, r * 0.2), ORO, 27, { shine: 0.8 }), ...Array.from({ length: 4 }, (_, k) => pieza(rod(...polar(x, r + 2, r * 0.78, (k * Math.PI) / 4 + 0.2), ...polar(x, r + 2, -r * 0.78, (k * Math.PI) / 4 + 0.2), 1.2), '#ffcf3a', 24)), liso(ring(blob(x, r + 2, r), blob(x, r + 2, r * 0.76)), '#e8432f', 25, 30041 + i, { bevel: 2, cast: 5 }), pieza(blob(x, r + 2, r * 0.8), '#6a2a24', 20)];
  return casa(W, '#a8d8ec', 118, [
    // Las ruedas y la biela.
    liso(rod(150, 16, 236, 16, 2.4), PLATA, 29, 30047, { bevel: 1.6, cast: 3, shine: 0.8 }), rueda(150, 21, 0), rueda(204, 21, 1), rueda(256, 15, 2),
    // La cabina, con la puerta de casa.
    alto(door(64, 40, 48, '#ffcf3a', { rise: 10, trim: BLANCO, seed: 30049 }), 16), alto(windowAt(64, 68, 44, 24, { trim: '#ffcf3a', frame: '#8a3a24', arch: 5, seed: 30051 }), 16), liso(rect(16, 102, 116, 111, 4), '#e8432f', 23, 30053, { bevel: 3, cast: 7 }), liso(rect(26, 6, 106, 106, 3), '#3f9a6a', 12, 30055, { bevel: 4, cast: 7 }),
    // La caldera, con sus aros, la campana y los ojos de buey.
    ojoDeBuey(150, 72, 10, '#ffcf3a', 30057, 21), ojoDeBuey(196, 72, 10, '#ffcf3a', 30058, 21), ...[126, 173, 220, 262].map((x, i) => liso(rect(x, 44, x + 5, 96, 1), '#ffcf3a', 19, 30061 + i, { bevel: 1.6, cast: 2 })), pieza(blob(172, 101, 2.4), NEGRO, 17), liso(join(2, blob(172, 110, 8, 9), rect(162, 101, 182, 105, 1)), ORO, 14, 30067, { bevel: 4, shine: 0.8, cast: 4 }),
    { d: blob(290, 70, 8), color: hex('#fff6c0'), tall: 26, bevel: 3, shine: 0.8, lit: true }, liso(blob(288, 70, 12), ORO, 22, 30069, { bevel: 3, cast: 4 }), liso(rect(270, 42, 288, 98, 5), '#3a3444', 16, 30071, { bevel: 5, cast: 5 }), liso(rect(104, 44, 276, 96, 12), '#3f9a6a', 11, 30073, { bevel: 14, cast: 8, shine: 0.5 }),
    liso(join(1, pts([232, 94], [258, 94], [264, 118], [226, 118]), rect(222, 114, 268, 121, 2)), '#3a3444', 13, 30075, { bevel: 4, cast: 5 }), liso(pts([276, 32], [300, 32], [324, 2], [276, 2]), '#e8432f', 21, 30077, { bevel: 3, cast: 5 }), ...[286, 296, 306].map((x) => pieza(rod(x, 28, x + 6, 5, 1), '#ffcf3a', 25)), liso(rect(20, 26, 300, 38, 2), '#e8432f', 14, 30079, { bevel: 3, cast: 6 }),
    // El humo es de algodón.
    ...[[252, 128, 13], [278, 126, 16], [306, 124, 18], [334, 128, 14]].map(([x, u, r], i) => liso(blob(x, u, r, r * 0.7), '#ffffff', 5 + i, 30081 + i, { bevel: 7, cast: 4 })),
    copa(8, 4, 20, 14, 30087, { flowers: ['#ffcf3a', BLANCO], blooms: 7 }), copa(336, 4, 18, 18, 30089), copa(126, 2, 30, 8, 30091), cielo(W, 30093),
  ], { lamps: [{ x: 290, up: 70, r: 52, k: 1 }, { x: 64, up: 80, r: 34, k: 0.8 }, { x: 150, up: 72, r: 26, k: 0.8 }, { x: 196, up: 72, r: 26, k: 0.8 }] });
}

/** La de la jirafa: el dueño empezó podando un cerco y se entusiasmó. */
function jirafa() {
  const W = 384;
  const x = 300;
  const cuerpo = join(5, blob(x, 48, 30, 17), rod(x - 22, 44, x - 24, 2, 5), rod(x - 8, 44, x - 8, 2, 5), rod(x + 10, 44, x + 9, 2, 5), rod(x + 24, 44, x + 25, 2, 5), rod(x - 22, 54, x - 40, 104, 7), blob(x - 50, 112, 15, 8), rod(x + 28, 54, x + 38, 34, 2));
  return casa(W, '#f6e6c8', 80, [
    ojo(x - 48, 116, 4, 27), ...[-38, -30].map((d, i) => [pieza(blob(x + d - 4, 127, 2.4), '#ffcf3a', 25), pieza(rod(x + d - 4, 117, x + d - 4, 126, 1), '#3f7a34', 23)]).flat(), pieza(curva([[x - 62, 109], [x - 56, 107], [x - 51, 109]], 0.9), '#2a4a24', 27),
    alto(foliage(cuerpo, 30101, { size: 3.2, step: 3, flowers: ['#ffcf3a', '#fff3b0'], rate: 0.16, fill: '#3f7a34' }), 12),
    door(150, 42, 50, '#e8567a', { rise: 14, trim: BLANCO, seed: 30105 }), wallLamp(116, 46, -1), windowAt(42, 22, 44, 34, { trim: BLANCO, frame: '#5a8a5a', shutter: '#6ab07a', seed: 30107 }), flowerBox(42, 12, 50, 30109, { flowers: ['#e8567a', BLANCO] }), windowAt(212, 24, 32, 30, { trim: BLANCO, frame: '#5a8a5a', seed: 30111 }),
    f.roofTiles(-4, W + 4, 74, 96, { seed: 30113, colors: ['#c8644a', '#d87a5a', '#b8523a'] }), f.chimney(92, 94, 24), plinth(0, W, 9, '#a88a64', { seed: 30115 }), wall(0, W, 78, '#fdf2dc', { seed: 30117, damp: 0.2 }), cielo(W, 30119),
  ], { lamps: [{ x: 116, up: 48, r: 28, k: 0.9 }, { x: 42, up: 40, r: 32, k: 0.6 }, { x: 212, up: 40, r: 26, k: 0.6 }] });
}

/** La galera: nadie sabe si adentro hay un conejo. */
function galera() {
  const W = 336;
  const m = 168;
  return casa(W, '#d8c4f0', 82, [
    // El conejo, que se asoma por un costado.
    ...[-1, 1].flatMap((d) => [pieza(blob(m + 58 + d * 5, 127, 1.6, 7), '#ffb0c0', 9), liso(blob(m + 58 + d * 5, 126, 3.6, 11), '#fffdf8', 7, 30131 + d, { bevel: 2 })]), ojo(m + 63, 108, 2.6, 11), pieza(blob(m + 70, 104, 2), '#ff8a9a', 12), liso(blob(m + 58, 107, 14, 12), '#fffdf8', 7, 30133, { bevel: 5, cast: 4 }),
    // La copa, la cinta y el ala.
    pieza(rect(m - 9, 86, m + 9, 99, 1), ORO, 27, { shine: 0.8 }), pieza(rect(m - 5, 89, m + 5, 96, 0.6), '#e8432f', 29), liso(rect(m - 50, 85, m + 50, 100, 1), '#e8432f', 22, 30135, { bevel: 2, cast: 3 }), liso(join(5, blob(m, 80, 96, 7), blob(m, 77, 80, 7)), '#2f2a3c', 24, 30137, { bevel: 5, cast: 8, shine: 0.6 }), liso(pts([m - 48, 82], [m - 56, 131], [m + 56, 131], [m + 48, 82]), '#3a3448', 14, 30139, { bevel: 10, cast: 8, shine: 0.6 }),
    door(m, 42, 50, '#e8432f', { rise: 15, trim: BLANCO, seed: 30141 }), wallLamp(m - 36, 46, -1), wallLamp(m + 36, 46, 1), [46, W - 46].map((x, i) => [windowAt(x, 22, 44, 34, { trim: BLANCO, frame: '#5a4a8a', arch: 9, seed: 30143 + i }), flowerBox(x, 12, 50, 30145 + i, { flowers: ['#e8432f', '#ffcf3a'] })]),
    molding(0, W, [[72, 79, 4.4]], BLANCO, { seed: 30147, cast: 5 }), plinth(0, W, 9, '#6a5a9a', { seed: 30149 }), wall(0, W, 77, '#e6d6fa', { seed: 30151, damp: 0.1 }), copa(26, 84, 30, 10, 30153), copa(W - 26, 84, 30, 10, 30155), cielo(W, 30157),
  ], { lamps: [{ x: m - 36, up: 48, r: 28, k: 0.9 }, { x: m + 36, up: 48, r: 28, k: 0.9 }, { x: 46, up: 40, r: 30, k: 0.5 }, { x: W - 46, up: 40, r: 30, k: 0.5 }] });
}

/** El invernadero: adentro es siempre primavera. */
function invernadero() {
  const W = 344;
  const m = 172;
  const nave = join(1, blob(m, 62, 92, 64), rect(m - 92, -4, m + 92, 62, 1));
  const lado = (d) => rect(Math.min(m + d * 92, m + d * 166), -4, Math.max(m + d * 92, m + d * 166), 64, 1);
  const palma = (x, u, s, i) => [...Array.from({ length: 7 }, (_, k) => { const g = 0.2 + k * 0.46; return liso(curva([[x, u], polar(x, u + 3 * s, 12 * s, g), polar(x, u - 5 * s, 22 * s, g)], 2.2 * s), k % 2 ? '#4fae5a' : '#6ac86a', 8, 30161 + i * 8 + k, { bevel: 1.8, cast: 2, lit: true }); }), pieza(rod(x, 6, x, u, 2 * s), MADERA, 5, { lit: true })];
  return casa(W, '#c8ecd8', 124, [
    alto(door(m, 46, 52, '#3f9a8a', { leaves: 2, rise: 16, trim: BLANCO, seed: 30181 }), 14),
    // Los hierros blancos.
    pieza(blob(m, 130, 4), ORO, 22, { shine: 0.8 }), liso(ring(nave, join(1, blob(m, 62, 87, 59), rect(m - 87, -4, m + 87, 62, 1))), BLANCO, 15, 30183, { bevel: 2, cast: 5 }), ...[-58, -29, 0, 29, 58].map((d) => pieza(rod(m + d, 62, m + d * 0.6, 62 + 60 * Math.sqrt(1 - ((d * 0.6) / 90) ** 2), 1.2), BLANCO, 14)), liso(rect(m - 90, 60, m + 90, 65, 1), BLANCO, 16, 30185, { cast: 3 }), ...[-64, 64].map((d) => pieza(rod(m + d, 8, m + d, 61, 1.2), BLANCO, 14)),
    ...[-1, 1].flatMap((d) => [liso(rect(Math.min(m + d * 90, m + d * 170), 62, Math.max(m + d * 90, m + d * 170), 68, 1), BLANCO, 15, 30187 + d, { cast: 4 }), ...[112, 130, 149, 167].map((k) => pieza(rod(m + d * k, 8, m + d * k, 63, 1.2), BLANCO, 13)), pieza(rod(m + d * 92, 36, m + d * 170, 36, 1), BLANCO, 13)]),
    // Las plantas de adentro.
    palma(m - 48, 54, 1, 0), palma(m + 48, 54, 1, 1), palma(m, 84, 0.9, 2), ...[-1, 1].flatMap((d) => [100, 121, 140, 158].map((k, i) => [pieza(blob(m + d * k, 24 + (i % 2) * 14, 2.4), '#ffe14d', 11, { lit: true }), liso(join(0.6, ...Array.from({ length: 6 }, (_, q) => blob(...polar(m + d * k, 24 + (i % 2) * 14, 5, (q * TAU) / 6), 3))), VIVOS[(i * 3 + (d > 0 ? 1 : 0)) % 7], 8, 30191 + i + d * 4, { bevel: 1.8, lit: true }), pieza(rod(m + d * k, 8, m + d * k, 22 + (i % 2) * 14, 1.1), '#3f9a4a', 6, { lit: true }), pieza(blob(m + d * k + 4, 14, 4, 1.8), '#4fae5a', 6, { lit: true })])),
    ...[nave, lado(1), lado(-1)].map((d) => ({ d, color: (x, y) => mixColor(hex('#7ac8b8'), hex('#d4f6ec'), Math.min(1, Math.max(0, (H - y) / 120))), tall: 2, bevel: 0.6, skin: 0, shine: 0.7, lit: hex('#e8ffc8') })),
    plinth(0, W, 9, '#c88a6a', { seed: 30199 }), cielo(W, 30201),
  ], { lamps: [{ x: m, up: 70, r: 80, k: 0.7 }, { x: 40, up: 36, r: 40, k: 0.5 }, { x: W - 40, up: 36, r: 40, k: 0.5 }] });
}

/** El erizo: pincha, pero convida mate cocido. */
function erizo() {
  const W = 348;
  const m = 160;
  const pua = (r, n, tall, color, i) => Array.from({ length: n }, (_, k) => { const g = 0.12 + (k / (n - 1)) * 2.9; const [x, u] = [m + (r + 0) * 1.12 * Math.cos(g), 26 + r * Math.sin(g)]; const [a, b] = [Math.cos(g), Math.sin(g)]; return liso(pts([x - b * 8, u + a * 8], [x + b * 8, u - a * 8], [x + a * 20, u + b * 20]), color, tall, 30211 + i + k, { bevel: 2.6, cast: 3 }); });
  return casa(W, '#a8d8ec', 122, [
    ojo(262, 52, 5.4, 27), pieza(blob(312, 38, 6.4), NEGRO, 27, { shine: 1 }), pieza(curva([[284, 26], [292, 22], [302, 25]], 1.2), '#6a4030', 26), pieza(blob(268, 36, 7, 4.6), '#ff9a8a', 23), liso(join(8, blob(256, 34, 34, 28), blob(296, 35, 18, 9)), '#f0c898', 20, 30209, { bevel: 9, cast: 6 }), liso(blob(232, 64, 9, 10), '#d8a070', 23, 30210, { bevel: 4 }),
    alto(door(m - 6, 42, 50, '#4fae6a', { rise: 16, trim: CREMA, seed: 30207 }), 22), ojoDeBuey(m - 60, 40, 11, CREMA, 30205, 22), ojoDeBuey(m + 46, 40, 10, CREMA, 30206, 22),
    liso(blob(m - 4, 26, 84, 42), '#f4d4a8', 17, 30204, { bevel: 9, cast: 5 }), pua(58, 12, 14, '#8a5a40', 0), pua(74, 15, 11, '#6e4432', 20), pua(88, 17, 8, '#8a5a40', 40), liso(blob(m, 20, 104, 92), '#5a3628', 5, 30203, { bevel: 14, cast: 8 }),
    // La manzana que se le quedó en las púas.
    pieza(blob(108, 125, 4, 2), '#4fae6a', 26), liso(join(2, blob(98, 114, 8, 8.6), blob(106, 114, 8, 8.6)), '#e8432f', 23, 30257, { bevel: 4, cast: 4, shine: 0.8 }),
    copa(14, 6, 30, 18, 30259, { flowers: ['#ffcf3a', BLANCO], blooms: 9 }), copa(336, 4, 26, 12, 30261, { flowers: ['#e8567a', BLANCO], blooms: 7 }), copa(16, 100, 30, 12, 30263), cielo(W, 30265),
  ], { lamps: [{ x: m - 60, up: 40, r: 28, k: 0.8 }, { x: m + 46, up: 40, r: 28, k: 0.8 }, { x: m - 6, up: 50, r: 34, k: 0.6 }] });
}

/** La del piano: los gatos dan concierto en el techo. */
function piano() {
  const W = 388;
  const n = 18;
  const t = W / n;
  return casa(W, '#f8d088', 116, [
    f.cat(62, 117, { dir: 1, s: 0.8 }), f.cat(318, 117, { dir: -1, s: 0.8, color: '#5a5a6a' }),
    ...Array.from({ length: n }, (_, k) => k).filter((k) => ![2, 6].includes(k % 7)).map((k) => liso(rect((k + 1) * t - 5, 94, (k + 1) * t + 5, 114, 1.4), NEGRO, 17, 30271 + k, { bevel: 2, cast: 4, shine: 0.7 })), ...Array.from({ length: n }, (_, k) => liso(rect(k * t + 0.6, 80, (k + 1) * t - 0.6, 114, 1.4), '#fffdf4', 11, 30291 + k, { bevel: 1.8, cast: 3, shine: 0.5 })), liso(rect(-4, 113, W + 4, 119, 1), '#c8323a', 14, 30311, { bevel: 2, cast: 4 }),
    door(194, 46, 50, '#c8323a', { rise: 14, trim: BLANCO, seed: 30313 }), wallLamp(156, 46, -1), wallLamp(232, 46, 1), [44, W - 44].map((x, i) => [windowAt(x, 22, 44, 34, { trim: BLANCO, frame: '#8a3a2a', seed: 30315 + i }), flowerBox(x, 12, 50, 30317 + i, { flowers: ['#c8323a', '#ffcf3a'] })]),
    molding(0, W, [[72, 80, 4]], BLANCO, { seed: 30319, cast: 5 }), plinth(0, W, 9, '#b87a34', { seed: 30321 }), wall(0, W, 116, '#fcdc9c', { seed: 30323, damp: 0.1 }), cielo(W, 30325),
  ], { lamps: [{ x: 156, up: 48, r: 28, k: 0.9 }, { x: 232, up: 48, r: 28, k: 0.9 }, { x: 44, up: 40, r: 30, k: 0.5 }, { x: W - 44, up: 40, r: 30, k: 0.5 }] });
}

/** La tortuga: se está mudando desde 1920. */
function tortuga() {
  const W = 352;
  const m = 158;
  const hexa = (x, u, r) => pts(...Array.from({ length: 6 }, (_, k) => polar(x, u, r, (k * TAU) / 6)));
  return casa(W, '#a8d8ec', 114, [
    ojo(300, 62, 6, 25), pieza(curva([[296, 45], [308, 41], [320, 46]], 1.3), '#3a6a34', 25), pieza(blob(286, 50, 6, 4), '#ff9a8a', 24), liso(join(7, blob(300, 55, 27, 22), rod(250, 28, 286, 44, 13)), '#9ad05a', 18, 30341, { bevel: 9, cast: 6 }),
    // El sombrerito de paja, con una flor.
    pieza(blob(312, 80, 3.4), '#e8567a', 29), liso(join(2, blob(302, 74, 26, 4.4), blob(303, 80, 14, 9)), '#f4d47a', 26, 30343, { bevel: 3, cast: 5 }),
    alto(door(m, 42, 48, '#ff8a3a', { rise: 16, trim: CREMA, seed: 30345 }), 24), ojoDeBuey(m - 58, 38, 12, CREMA, 30347, 24), ojoDeBuey(m + 58, 38, 12, CREMA, 30348, 24),
    ...[[0, 88, 19], [-44, 74, 15], [44, 74, 15], [-80, 48, 12], [80, 48, 12]].flatMap(([d, u, r], i) => [liso(hexa(m + d, u, r * 0.6), '#ffd24a', 20, 30351 + i, { bevel: 3 }), liso(hexa(m + d, u, r), '#c88a3a', 17, 30357 + i, { bevel: 3, cast: 3 })]),
    liso(rect(m - 118, 8, m + 118, 20, 6), '#f4d47a', 21, 30363, { bevel: 4, cast: 6 }), liso(join(2, blob(m, 14, 112, 98)), '#8a6a34', 9, 30365, { bevel: 18, cast: 9, shine: 0.3 }), ...[-86, 86].map((d, i) => liso(rect(m + d - 20, -6, m + d + 20, 14, 8), '#8ac04e', 12, 30367 + i, { bevel: 6, cast: 5 })), liso(pts([m - 108, 22], [m - 136, 8], [m - 106, 8]), '#8ac04e', 8, 30369, { bevel: 3 }),
    copa(8, 4, 22, 20, 30371, { flowers: ['#e8567a', BLANCO], blooms: 8 }), copa(340, 2, 24, 12, 30373, { flowers: ['#ffcf3a', BLANCO], blooms: 7 }), copa(24, 100, 36, 14, 30375), cielo(W, 30377),
  ], { lamps: [{ x: m - 58, up: 38, r: 28, k: 0.8 }, { x: m + 58, up: 38, r: 28, k: 0.8 }, { x: m, up: 48, r: 34, k: 0.6 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);

/** Scones: con dulce, con manteca o con las dos cosas. */
const scones = () => local({
  ...BASE, w: 214, wall: '#f8d8b0', seed: 30400, name: 'SCONES', board: { bg: '#8a4a2a', fg: '#ffffff', edge: '#ffcf3a', cap: 12, lit: BLANCO }, stripes: ['#e8567a', '#fff8ea'], front: '#6a3a24', back: '#fff6ec',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, i) => [liso(join(1, blob(x, u + 14 * s, 4.4 * s, 2.4 * s), blob(x + 3 * s, u + 11 * s, 1.6 * s, 2.6 * s)), i % 2 ? '#c8323a' : '#8a3a7a', 16, 30401 + i, { bevel: 1.4, shine: 0.9 }), liso(blob(x, u + 14 * s, 6.6 * s, 3.4 * s), '#fffdf4', 14, 30407 + i, { bevel: 1.6 }), liso(blob(x, u + 9 * s, 8.8 * s, 5 * s), '#e8b468', 12, 30411 + i, { bevel: 4, cast: 2 }), liso(rect(x - 8 * s, u, x + 8 * s, u + 7 * s, 2.4 * s), '#f4cc88', 11, 30421 + i, { bevel: 2.4, cast: 2 })];
    // La torre de tres pisos.
    const m = X(0.5);
    return adentro([[40, 18, 2], [20, 28, 3]].flatMap(([u, r, n], p) => [...Array.from({ length: n }, (_, k) => uno(m + (k - (n - 1) / 2) * 17, u0 + u, 0.92, p * 3 + k)), liso(blob(m, u0 + u - 1, r + 4, 2.2), '#ffffff', 12, 30431 + p, { bevel: 1.4, cast: 3, shine: 0.8 })]), pieza(rod(m, u0, m, u0 + 60, 1.2), ORO, 5), pieza(ring(blob(m, u0 + 62, 4), blob(m, u0 + 62, 2.4)), ORO, 6), [0.12, 0.88].map((k, i) => [uno(X(k), u0 + 32, 1, 6 + i), liso(rect(X(k) - 7, u0 + 17, X(k) + 7, u0 + 22, 1), '#ffffff', 13, 30435 + i, { cast: 2 }), liso(rect(X(k) - 8, u0, X(k) + 8, u0 + 18, 3), i ? '#8a3a7a' : '#c8323a', 11, 30437 + i, { bevel: 4, cast: 3, shine: 0.9 })]), c.board(X(0), X(0.25), u0 + 32, '#8a5a34'), c.board(X(0.75), X(1), u0 + 32, '#8a5a34')); },
});
/** Postales de lugares adonde se llega en tren. */
const postales = () => local({
  ...BASE, w: 222, wall: '#a8d0e8', seed: 30440, name: 'POSTALES', board: { bg: '#2f6a9a', fg: '#ffffff', edge: '#ffe14d', cap: 11.4, lit: BLANCO }, stripes: ['#4a8ac0', '#ffffff'], front: '#1f4a6a', back: '#fffaf0', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, cielo_, piso, i) => [pieza(rect(x + 8, u + 14, x + 12, u + 19, 0.4), '#e8432f', 15), ...(i % 3 === 0 ? [pieza(pts([x - 11, u + 5], [x - 2, u + 17], [x + 7, u + 5]), '#8a94b0', 13)] : i % 3 === 1 ? [pieza(blob(x + 2, u + 15, 4), '#ffcf3a', 13)] : [pieza(pts([x - 4, u + 6], [x - 4, u + 18], [x + 6, u + 8]), BLANCO, 14)]), pieza(rect(x - 13, u + 2, x + 13, u + 8, 0.4), piso, 14), pieza(rect(x - 13, u + 2, x + 13, u + 20, 0.4), cielo_, 11), liso(rect(x - 15.4, u, x + 15.4, u + 22, 1), '#ffffff', 8, 30441 + i, { bevel: 1, cast: 3 })];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => una(X(k), u0 + 40, ['#a8e0f8', '#ffb08a', '#8ac8f0', '#d8b0f0'][i], ['#4fae6a', '#3f8fc0', '#2f7ac0', '#6ab04a'][i], i)), [0.25, 0.5, 0.75].map((k, i) => una(X(k), u0 + 9, ['#ffd08a', '#a8e0f8', '#ffb8c8'][i], ['#e0a040', '#4fae6a', '#3f8fc0'][i], 4 + i)), [38, 7].map((u, i) => liso(rect(x0, u0 + u - 2, x1, u0 + u + 1.6, 0.8), '#c98d4e', 12, 30451 + i, { cast: 3 }))); },
});
/** Regaderas para jardines grandes y para macetas solas. */
const regaderas = () => local({
  ...BASE, w: 228, wall: '#c0e8a8', seed: 30460, name: 'REGADERAS', board: { bg: '#3f8a4a', fg: '#ffffff', edge: '#ffcf3a', cap: 10.8, lit: BLANCO }, stripes: ['#5aae5a', '#fffbe8'], front: '#24562f', back: '#f8fff0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, color, i, d = 1) => [liso(blob(x + d * 24 * s, u + 23 * s, 5.4 * s, 4 * s), color, 14, 30461 + i, { bevel: 2, cast: 2 }), liso(rod(x + d * 8 * s, u + 5 * s, x + d * 23 * s, u + 21 * s, 2 * s), color, 10, 30467 + i, { bevel: 1.6 }), liso(ring(blob(x - d * 9 * s, u + 11 * s, 9 * s, 11 * s), blob(x - d * 9 * s, u + 11 * s, 6.4 * s, 8.4 * s)), color, 9, 30473 + i, { bevel: 1.6 }), pieza(rect(x - 10 * s, u + 13 * s, x + 10 * s, u + 15.6 * s, 0.6), BLANCO, 15), liso(rect(x - 10 * s, u, x + 10 * s, u + 19 * s, 3 * s), color, 12, 30479 + i, { bevel: 4 * s, cast: 4, shine: 0.6 })];
    return adentro(una(X(0.47), u0 + 7, 1.5, '#e8432f', 0), una(X(0.13), u0 + 44, 0.74, '#3f8fc0', 1), una(X(0.87), u0 + 44, 0.74, '#ffcf3a', 2, -1), una(X(0.13), u0 + 7, 0.84, '#8a5fc0', 3), una(X(0.88), u0 + 7, 0.84, '#ff8a3a', 4, -1), c.board(X(0), X(0.28), u0 + 43, '#8a5a34'), c.board(X(0.72), X(1), u0 + 43, '#8a5a34'), c.board(x0, x1, u0 + 6, '#8a5a34')); },
});
/** Flautas: la larga es para vecinos con paciencia. */
const flautas = () => local({
  ...BASE, w: 208, wall: '#d0c0f0', seed: 30500, name: 'FLAUTAS', board: { bg: '#5a4a9a', fg: '#ffffff', edge: '#ffcf3a', cap: 12, lit: BLANCO }, stripes: ['#7a68b8', '#fff8ea'], front: '#3a2f6a', back: '#fffaf0', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, h, color, anillo, i) => [...Array.from({ length: 5 }, (_, k) => pieza(blob(x, u0 + 8 + ((h - 22) * k) / 4, 1.2), NEGRO, 17)), ...[4, h - 9].map((u) => pieza(rect(x - 4.4, u0 + u, x + 4.4, u0 + u + 2.6, 0.6), anillo, 16)), liso(join(1, rod(x, u0 + 4, x, u0 + h - 4, 3.6), pts([x - 3.6, u0 + h - 4], [x + 3.6, u0 + h - 4], [x + 1.6, u0 + h + 3], [x - 1.6, u0 + h + 3])), color, 12, 30501 + i, { bevel: 2.4, cast: 4, shine: 0.6 })];
    const nota = (x, u, color) => [pieza(blob(x, u, 3.6, 2.8), color, 9), pieza(rod(x + 3, u, x + 3, u + 12, 0.8), color, 9), pieza(rod(x + 3, u + 12, x + 8, u + 9, 1.1), color, 9)];
    return adentro([[0.08, 34, '#e8b06a', BLANCO], [0.22, 44, '#c8d4e0', ORO], [0.36, 54, '#8a4a2a', ORO], [0.5, 62, '#fff0cc', '#e8432f'], [0.64, 54, '#3f8fc0', BLANCO], [0.78, 44, '#e8567a', BLANCO], [0.92, 34, '#4fae6a', BLANCO]].map(([k, h, a, b], i) => una(X(k), h, a, b, i)), nota(X(0.12), u0 + 50, '#8a5fc0'), nota(X(0.82), u0 + 56, '#e8432f'), liso(rect(x0, u0 - 2, x1, u0 + 5, 1), '#8a5a34', 18, 30509, { bevel: 2 })); },
});
/** Enanitos de jardín: de noche cambian de lugar. */
const enanitos = () => local({
  ...BASE, w: 218, wall: '#ffd8a0', seed: 30520, name: 'ENANITOS', board: { bg: '#c8452f', fg: '#ffffff', edge: '#ffe14d', cap: 11.4, lit: BLANCO }, stripes: ['#e8604a', '#fffbe8'], front: '#8a2f24', back: '#f4fff0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, gorro, saco, i) => [...[-1, 1].map((d) => pieza(blob(x + d * 3 * s, u + 25 * s, 1.1 * s), NEGRO, 18)), liso(blob(x, u + 22 * s, 2.4 * s), '#ff9a80', 19, 30521 + i, { bevel: 1.4 }), liso(pts([x - 9.6 * s, u + 27 * s], [x + 9.6 * s, u + 27 * s], [x + 3 * s, u + 47 * s]), gorro, 17, 30527 + i, { bevel: 3, cast: 3 }), liso(join(2, blob(x, u + 16 * s, 8 * s, 7 * s), pts([x - 7 * s, u + 14 * s], [x + 7 * s, u + 14 * s], [x, u + 5 * s])), '#ffffff', 15, 30533 + i, { bevel: 3 }), pieza(blob(x, u + 23 * s, 8 * s, 6 * s), '#f8c8a0', 13), liso(join(2, blob(x, u + 9 * s, 11 * s, 9 * s)), saco, 11, 30539 + i, { bevel: 4, cast: 3 }), ...[-1, 1].map((d) => pieza(blob(x + d * 5 * s, u + 1.4 * s, 5 * s, 2.4 * s), '#5a3a24', 14))];
    return adentro(uno(X(0.5), u0 + 2, 1.24, '#e8432f', '#3f8fc0', 0), uno(X(0.26), u0 + 2, 0.86, '#ffcf3a', '#8a5fc0', 1), uno(X(0.74), u0 + 2, 0.86, '#4fae6a', '#e8567a', 2), uno(X(0.08), u0 + 2, 0.66, '#3f8fc0', '#ff8a3a', 3), uno(X(0.92), u0 + 2, 0.66, '#ff8a3a', '#4fae6a', 4), c.board(x0, x1, u0 + 2, '#5aae4a', 3)); },
});
/** Bonsáis: árboles para veredas muy angostas. */
const bonsais = () => local({
  ...BASE, w: 220, wall: '#a0d8c8', seed: 30560, name: 'BONSÁIS', board: { bg: '#24564a', fg: '#ffffff', edge: '#ffb0c8', cap: 11.4, lit: BLANCO }, stripes: ['#3f8a74', '#fff4f8'], front: '#183c34', back: '#fffaf4', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, flor, i) => [...[[0, 27, 12, 6], [-11, 19, 8, 5], [11, 21, 9, 5]].flatMap(([a, b, rx, ry], k) => copa(x + a * s, u + b * s, rx * s, ry * s, 30561 + i * 4 + k, { size: 2.6, leaves: 34, ...(flor ? { flowers: [flor, '#ffffff'], blooms: 7 } : {}) })), liso(curva([[x + 2 * s, u + 7 * s], [x - 3 * s, u + 13 * s], [x + 2 * s, u + 19 * s], [x, u + 26 * s]], 1.8 * s), '#8a5a34', 8, 30581 + i, { bevel: 1.4 }), liso(join(1, rect(x - 11 * s, u, x + 11 * s, u + 6 * s, 1.6), rect(x - 12.6 * s, u + 5 * s, x + 12.6 * s, u + 8 * s, 0.8)), VIVOS[(i * 3 + 1) % 8], 13, 30587 + i, { bevel: 2, cast: 3, shine: 0.7 })].flat();
    return adentro(uno(X(0.5), u0 + 4, 1.5, '#ff9ac0', 0), uno(X(0.13), u0 + 38, 0.72, null, 1), uno(X(0.87), u0 + 38, 0.72, '#ffcf3a', 2), uno(X(0.13), u0 + 4, 0.78, '#ffffff', 3), uno(X(0.87), u0 + 4, 0.78, null, 4), c.board(X(0), X(0.27), u0 + 38, '#8a5a34'), c.board(X(0.73), X(1), u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Campanas de andén, de puerta y de vaca. */
const campanas = () => local({
  ...BASE, w: 212, wall: '#f8b8a0', seed: 30600, name: 'CAMPANAS', board: { bg: '#a8682a', fg: '#ffffff', edge: '#ffe9a0', cap: 11, lit: BLANCO }, stripes: ['#c88a3a', '#fff8e4'], front: '#6a3f1a', back: '#f4f8ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, color, i) => [pieza(blob(x, u, 3 * s), NEGRO, 10), pieza(rect(x - 11 * s, u + 5 * s, x + 11 * s, u + 7 * s, 0.4), BLANCO, 17), liso(join(2 * s, blob(x, u + 17 * s, 8 * s, 8 * s), pts([x - 8 * s, u + 17 * s], [x + 8 * s, u + 17 * s], [x + 12 * s, u + 3 * s], [x - 12 * s, u + 3 * s]), rect(x - 14 * s, u + 1 * s, x + 14 * s, u + 4 * s, 1)), color, 13, 30601 + i, { bevel: 4 * s, cast: 4, shine: 0.9 }), pieza(ring(blob(x, u + 27 * s, 3.4 * s), blob(x, u + 27 * s, 1.8 * s)), color, 11), pieza(rod(x, u + 28 * s, x, u0 + 64, 0.6), '#8a5a34', 6)];
    return adentro(una(X(0.5), u0 + 12, 1.4, '#ffca4a', 0), una(X(0.16), u0 + 34, 0.86, '#c4d0de', 1), una(X(0.84), u0 + 34, 0.86, '#e8804a', 2), una(X(0.2), u0 + 5, 0.72, '#e8432f', 3), una(X(0.8), u0 + 5, 0.72, '#4fae6a', 4), pieza(rod(x0, u0 + 64, x1, u0 + 64, 1), '#8a5a34', 9)); },
});

// ================================================================== paredones

/** Los zorros del jardín, tomando el té. */
function paredonZorros() {
  const W = 262;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 30641 + i));
  const zorro = (x, d, i) => [
    P(blob(x + d * 17, 50, 2.2), NEGRO, i), ...[-4, 7].map((k) => P(blob(x + d * k, 58, 1.8), NEGRO, i)), P(pts([x + d * 17, 50], [x - d * 2, 54], [x + d * 2, 44]), '#fffaf0', i), ...[-8, 6].map((k) => P(pts([x + k - 5, 64], [x + k + 5, 64], [x + k, 80]), '#e8803a', i)), P(join(3, blob(x, 57, 14, 11), pts([x + d * 18, 50], [x, 62], [x, 45])), '#f0904a', i),
    P(blob(x + d * 2, 28, 6, 10), '#fffaf0', i), P(join(3, blob(x, 26, 13, 18), rod(x + d * 6, 32, x + d * 24, 30, 3)), '#e8803a', i), P(blob(x - d * 34, 34, 6, 5), '#fffaf0', i), P(curva([[x - d * 8, 14], [x - d * 24, 16], [x - d * 32, 30]], 6), '#e8803a', i),
  ];
  return casa(W, '#f0d8f0', top, [
    zorro(76, 1, 0), zorro(186, -1, 1), P(join(0, blob(116, 33, 5, 4), blob(146, 33, 5, 4)), BLANCO, 3), P(join(1, blob(131, 38, 9, 8), rod(137, 38, 146, 45, 2), rect(127, 45, 135, 48, 1)), '#3f8fc0', 4), P(rect(98, 22, 164, 27, 1), '#ffffff', 5), P(rod(131, 6, 131, 24, 3), '#a8683a', 6), ...[20, 240].flatMap((x, i) => [P(blob(x, 26, 7), i ? '#ffcf3a' : '#e8567a', 7), P(rod(x, 6, x, 22, 1.4), '#4fae6a', 8)]), P(blob(224, 78, 9), '#ffcf3a', 9), P(rect(0, -3, W, 14, 0), '#7ac46a', 10),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 30661, { cast: 4 }), wall(0, W, top, '#c8e8f8', { seed: 30663, rough: 0.8 }),
  ]);
}
/** La locomotora pintada, con todo el barrio arriba. */
function paredonVagones() {
  const W = 266;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 30671 + i));
  const piel = ['#f8c8a0', '#a86a46', '#e0a070', '#7a4a34'];
  const vagon = (x, color, i) => [...[14, 42].flatMap((k, q) => [P(join(0, blob(x + k - 2.6, 50, 1), blob(x + k + 2.6, 50, 1)), NEGRO, i), P(blob(x + k, 54, 7, 3.4), ['#3a2420', '#e8a83a', '#8a4a2a', '#24202c'][(i + q) % 4], i), P(blob(x + k, 49, 6.4, 7), piel[(i + q * 2) % 4], i), P(rect(x + k - 10, 38, x + k + 10, 60, 2), '#d8f4ff', i)]), P(rect(x, 22, x + 56, 66, 4), color, i), ...[13, 43].flatMap((k) => [P(blob(x + k, 18, 3), '#ffcf3a', i), P(blob(x + k, 18, 8), NEGRO, i)])];
  return casa(W, '#b8dcf0', top, [
    vagon(8, '#ffcf3a', 0), vagon(72, '#4fae6a', 1), P(rect(144, 44, 164, 60, 2), '#d8f4ff', 4), P(rect(136, 22, 170, 68, 3), '#e8432f', 5), P(rect(168, 22, 232, 50, 8), '#e8432f', 6), P(rect(212, 48, 224, 68, 1), NEGRO, 7), P(pts([232, 26], [252, 10], [226, 10]), '#ffcf3a', 8), ...[150, 184, 214].flatMap((x) => [P(blob(x, 18, 3.4), '#ffcf3a', 9), P(blob(x, 18, 9), NEGRO, 10)]), ...[[222, 78, 8], [204, 84, 10], [180, 82, 8]].map(([x, u, r]) => P(blob(x, u, r, r * 0.8), BLANCO, 11)), P(rect(0, 5, W, 9, 0), '#8a8a98', 12), P(rect(0, -3, W, 6, 0), '#b8905a', 13),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 30691, { cast: 4 }), wall(0, W, top, '#a8dcf4', { seed: 30693, rough: 0.8 }),
  ]);
}
/** El paredón del rosal, con lugar para una cartelera. */
function paredonRosal() {
  const W = 208;
  return casa(W, '#d8b0a0', 100, [
    ...[[14, 30701], [194, 30703]].map(([x, s]) => copa(x, 16, 20, 34, s, { size: 4, flowers: ['#e8324a', '#ff8aa0'], blooms: 12 })), copa(56, 102, 44, 7, 30705, { size: 3, flowers: ['#e8324a', '#fff0f0'], blooms: 16 }), copa(150, 102, 44, 7, 30707, { size: 3, flowers: ['#e8324a', '#fff0f0'], blooms: 16 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 30709, cast: 4 }),
    { ...plinth(0, W, 8, '#7a6a5a', { seed: 30711 }), soft: true }, brickWall(0, W, 100, { seed: 30713, colors: ['#c8745a', '#d4866a', '#b8644c'], mortar: '#f0dccc' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Crumble de manzana, recién salido del horno. */
const esquinaCrumble = () => esquina({
  side: 'left', wall: '#f8c8a0', trim: '#fffdf4', front: '#7a3a24', name: 'CRUMBLE', board: { bg: '#4f8a4a', fg: '#ffffff', edge: '#ffcf3a', cap: 11.4, lit: BLANCO }, stripes: ['#6aa85a', '#fff8e8'], back: '#fffaf0', lit: '#ffe0a0', seed: 30730,
  above: [f.cornice(0, 196, 121, '#fffdf4', { seed: 30731 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const manzana = (x, u, r, color, i) => [pieza(blob(x + 2.6, u + r + 2, 3, 1.6), '#4fae6a', 17), pieza(rod(x, u + r * 0.7, x + 0.8, u + r + 3, 0.7), '#6a3a20', 16), liso(join(1.4, blob(x - r * 0.4, u, r * 0.76, r), blob(x + r * 0.4, u, r * 0.76, r)), color, 12, 30733 + i, { bevel: r * 0.5, cast: 3, shine: 0.8 })];
    const fuente = (x, u, i) => [...Array.from({ length: 12 }, (_, k) => liso(blob(x - 22 + k * 4, u + 12 + ((k * 7) % 5), 3.6, 3), k % 2 ? '#e8b060' : '#d89a48', 15, 30745 + i * 14 + k, { bevel: 1.8 })), liso(rect(x - 25, u + 8, x + 25, u + 14, 2), '#c8703a', 13, 30773 + i, {}), liso(pts([x - 28, u + 11], [x + 28, u + 11], [x + 22, u], [x - 22, u]), i ? '#3f8fc0' : '#e8432f', 14, 30775 + i, { bevel: 3, cast: 4, shine: 0.7 })];
    return adentro(fuente(X(0.27), u0 + 4, 0), fuente(X(0.73), u0 + 4, 1), [0.12, 0.31, 0.5, 0.69, 0.88].map((k, i) => manzana(X(k), u0 + 42, 7.6, ['#e8432f', '#8ac04a', '#ffcf3a', '#8ac04a', '#e8432f'][i], i)), c.board(x0, x1, u0 + 34, '#c98d4e', 2.6)); },
});
/** Té helado, con hojita de menta. */
const esquinaTeHelado = () => esquina({
  side: 'right', wall: '#b0dce8', trim: '#ffffff', front: '#2f5a7a', name: 'TÉ HELADO', board: { bg: '#c8702a', fg: '#ffffff', edge: '#ffe9a0', cap: 10.4, lit: BLANCO }, stripes: ['#e08a3a', '#ffffff'], back: '#fffff4', lit: '#ffe9b0', seed: 30790,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 30791, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const vaso = (x, u, s, color, i) => [...[-1, 1].map((d) => liso(blob(x + d * 3 * s, u + 31 * s, 3.4 * s, 2.2 * s), '#4fbe5a', 20, 30793 + i * 2 + d, { bevel: 1.2 })), pieza(rod(x + 3 * s, u + 14 * s, x + 8 * s, u + 40 * s, 1.2 * s), i % 2 ? '#3f8fc0' : '#e8432f', 15), ...[[-3, 20], [3.4, 15], [-2, 10]].map(([a, b], k) => pieza(rect(x + (a - 2.6) * s, u + (b - 2.6) * s, x + (a + 2.6) * s, u + (b + 2.6) * s, 1, 0.3 * k), '#ffe8c0', 17, { shine: 1 })), pieza(ring(blob(x - 8 * s, u + 28 * s, 6 * s), blob(x - 8 * s, u + 28 * s, 4.6 * s)), '#ffd23f', 19), pieza(blob(x - 8 * s, u + 28 * s, 5 * s), '#fff0a0', 18), liso(pts([x - 8.4 * s, u + 25 * s], [x + 8.4 * s, u + 25 * s], [x + 6.4 * s, u + 1 * s], [x - 6.4 * s, u + 1 * s]), color, 13, 30801 + i, { bevel: 3, cast: 4, shine: 0.9 }), pieza(pts([x - 10 * s, u + 29 * s], [x + 10 * s, u + 29 * s], [x + 7.6 * s, u], [x - 7.6 * s, u]), '#e8f8ff', 10, { shine: 1 })];
    return adentro(vaso(X(0.5), u0 + 3, 1.3, '#d8802a', 0), vaso(X(0.18), u0 + 3, 1, '#c84a3a', 1), vaso(X(0.82), u0 + 3, 1, '#7ab04a', 2), c.board(x0, x1, u0 + 3, '#f0f4d8', 2.6)); },
});

export const COGHLAN = {
  'estacion-inglesa': estacion,
  'casa-locomotora': locomotora,
  'casa-jirafa': jirafa,
  'casa-galera': galera,
  'casa-invernadero': invernadero,
  'casa-erizo': erizo,
  'casa-piano': piano,
  'casa-tortuga': tortuga,
  scones,
  postales,
  regaderas,
  flautas,
  enanitos,
  bonsais,
  campanas,
  'paredon-zorros': paredonZorros,
  'paredon-vagones': paredonVagones,
  'paredon-rosal': paredonRosal,
  'esquina-crumble': esquinaCrumble,
  'esquina-te-helado': esquinaTeHelado,
};
