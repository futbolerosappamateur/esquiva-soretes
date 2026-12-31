// Las casas de La Paternal, el barrio embrujado (pero simpático): la bruja, el caldero, el fantasma, el murciélago, la mansión torcida,
// la araña, la momia y la bola de cristal; los negocios para hacer magia, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni personajes de nadie, ni edificios copiados.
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
const [ORO, NEGRO, BLANCO, CREMA, PLATA, ROJO, AZUL] = ['#e8b040', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de', '#e8432f', '#3f7fd0'];
const mod = (a, b) => ((a % b) + b) % b;
const arco = (x, u, r, a0, a1, w, n = 14) => curva(Array.from({ length: n + 1 }, (_, i) => polar(x, u, r, lerp(a0, a1, i / n))), w);
const [VIOLETA, VERDE, NARANJA] = ['#6a3fa0', '#7ac85a', '#ff9a3a'];
/** Una carita de ojos grandes, siempre de buen humor. */
const ojos = (x, u, d, r, tall, i) => [-1, 1].flatMap((k) => [pieza(blob(x + k * d, u - r * 0.1, r * 0.48, r * 0.6), NEGRO, tall + 5), pieza(blob(x + k * d - r * 0.16, u + r * 0.24, r * 0.17), BLANCO, tall + 8), liso(blob(x + k * d, u, r, r * 1.1), BLANCO, tall, 42800 + i + k, { bevel: r * 0.4 })]);
const sonrisa = (x, u, w, col, tall, r = 1.6) => pieza(curva([[x - w, u + w * 0.22], [x - w * 0.5, u - w * 0.06], [x, u - w * 0.16], [x + w * 0.5, u - w * 0.06], [x + w, u + w * 0.22]], r), col, tall);
/** Un murciélago chiquito, de los que cuelgan en cualquier lado. */
const bicho = (x, u, s, col, tall, i) => [...[-1, 1].map((k) => pieza(blob(x + k * 1.5 * s, u + 1 * s, 0.8 * s), '#fff2a8', tall + 2)), liso(join(0.6 * s, blob(x, u, 3.4 * s, 4 * s), pts([x - 3 * s, u + 2 * s], [x - 0.6 * s, u + 3 * s], [x - 2.6 * s, u + 6.4 * s]), pts([x + 3 * s, u + 2 * s], [x + 0.6 * s, u + 3 * s], [x + 2.6 * s, u + 6.4 * s]), ...[-1, 1].flatMap((k) => [pts([x + k * 2 * s, u + 2 * s], [x + k * 9 * s, u + 6 * s], [x + k * 7 * s, u - 1 * s]), pts([x + k * 6 * s, u + 4 * s], [x + k * 14 * s, u + 5 * s], [x + k * 12 * s, u - 2 * s])])), col, tall, 42820 + i, { bevel: 1.4 * s, cast: 3 })];
/** Un frasco panzón con su corcho y lo que tenga adentro. */
const frasco = (x, u, s, col, i, tall = 17) => [pieza(blob(x - 5 * s, u + 11 * s, 1.5 * s, 3 * s), BLANCO, tall + 6, { shine: 1 }), ...[[-2, 6, 1.5], [3, 9, 1.1], [1, 4, 0.9]].map(([a, b, r]) => pieza(blob(x + a * s, u + b * s, r * s), '#ffffff', tall + 5, { shine: 1 })), liso(rect(x - 3 * s, u + 22 * s, x + 3 * s, u + 26.6 * s, 1), '#c08448', tall + 2, 42840 + i, { bevel: 1.4 }), liso(rect(x - 4.4 * s, u + 19.6 * s, x + 4.4 * s, u + 22.4 * s, 1), '#d8f0f4', tall + 3, 42850 + i, { bevel: 1.2, shine: 1 }), { d: join(2 * s, blob(x, u + 8.6 * s, 10 * s, 8.6 * s), rect(x - 3.4 * s, u + 12 * s, x + 3.4 * s, u + 21 * s, 0.6)), color: (px, y) => (H - y > u + 12.4 * s ? hex('#d4ecf4') : hex(col)), tall, bevel: 4 * s, skin: 0.1, shine: 0.9, cast: 3 }];
/** Una escoba de paja, de `l` de largo, apoyada en el ángulo `g`. */
const escoba = (x, u, l, g, col, tall, i, s = 1) => { const E = (a, b) => [x + a * Math.cos(g) - b * Math.sin(g), u + a * Math.sin(g) + b * Math.cos(g)]; return [pieza(rod(...E(17 * s, -4.4 * s), ...E(17 * s, 4.4 * s), 1.4 * s), col, tall + 3), { d: join(1, pts(E(20 * s, 2 * s), E(20 * s, -2 * s), E(14 * s, -5 * s), E(0, -8 * s), E(1.6 * s, -3 * s), E(-1.4 * s, 0), E(1.6 * s, 3 * s), E(0, 8 * s), E(14 * s, 5 * s))), color: (a, b) => mixColor(hex('#f0c868'), hex('#b8803a'), mod(((a - x) * Math.sin(g) + (H - b - u) * -Math.cos(g)) * 1.1, 3) < 0.8 ? 1 : 0.1), tall, bevel: 2.4 * s, skin: 0.8, cast: 3 }, liso(rod(...E(19 * s, 0), ...E(l, 0), 1.7 * s), '#8a5a34', tall - 2, 42870 + i, { bevel: 1.4, cast: 2 })]; };

// ================================================================== casas

/** La bruja: atiende de noche, menos los jueves. */
function bruja() {
  const W = 356;
  const m = 140;
  return casa(W, '#d8c8f0', 130, [
    // El sombrero, con la punta doblada y la hebilla.
    liso(ring(rect(m - 10, 90, m + 10, 104, 1.4), rect(m - 6, 93.4, m + 6, 100.6, 0.6)), ORO, 40, 41001, { bevel: 2, shine: 0.9 }), liso(rect(m - 40, 91, m + 40, 103, 3), NARANJA, 36, 41002, { bevel: 3 }), liso(join(5, pts([m - 42, 90], [m + 42, 90], [m + 26, 118], [m - 8, 126]), curva([[m + 4, 116], [m + 24, 126], [m + 46, 121]], 8)), '#4a2f7a', 31, 41003, { bevel: 9, cast: 6 }), liso(blob(m, 89, 88, 9), '#5a3a90', 34, 41004, { bevel: 5, cast: 9 }),
    // La cara verde, la nariz con su verruga y la puerta en la boca.
    ojos(m, 74, 25, 9, 28, 0), pieza(blob(m + 11, 62, 2.4), '#4a8a34', 40), liso(join(3, pts([m - 7, 78], [m + 5, 78], [m + 12, 58], [m - 9, 58]), blob(m + 4, 58, 11, 6)), '#8ad86a', 34, 41005, { bevel: 5, cast: 5 }), ...[-1, 1].map((d) => liso(blob(m + d * 42, 54, 9, 6), '#ff9a8a', 25, 41006 + d, { bevel: 2 })),
    alto(door(m, 38, 46, '#8a3fb0', { rise: 14, trim: '#ffe08a', seed: 41008 }), 26), liso(join(10, blob(m, 46, 58, 46), blob(m, 14, 40, 22)), VERDE, 18, 41009, { bevel: 14, cast: 7 }), ...[-1, 1].flatMap((d) => [0, 1, 2, 3].map((k) => liso(curva([[m + d * (44 + k * 5), 84], [m + d * (62 + k * 6), 56], [m + d * (58 + k * 8), 28], [m + d * (68 + k * 8), 6 + k * 2]], 6), k % 2 ? '#ffb04a' : '#f0883a', 14 - k, 41010 + k + d * 5 + 5, { bevel: 4, cast: 4 }))),
    windowAt(326, 28, 32, 38, { trim: BLANCO, frame: '#5a3a90', arch: 10, seed: 41021 }), flowerBox(326, 18, 38, 41023, { flowers: ['#b06ae0', NARANJA] }), bicho(20, 70, 1, '#4a2f7a', 8, 0),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 41025, cast: 5 }), plinth(0, W, 9, '#7a68a8', { seed: 41027 }), wall(0, W, 88, '#b8a0e4', { seed: 41029, damp: 0.1 }), cielo(W, 41031),
  ], { lamps: [{ x: 326, up: 48, r: 30, k: 0.7 }, { x: m, up: 74, r: 50, k: 0.4 }] });
}

/** El caldero: hoy, guiso de lentejas. */
function caldero() {
  const W = 360;
  const m = 146;
  const llama = (x, h, i) => [liso(f.flame(x, -2, h * 0.32, h * 0.6), '#ffe14d', 36, 41041 + i, { bevel: 2, lit: hex('#fff0a0') }), liso(f.flame(x, -3, h * 0.52, h), '#ff7a2a', 33, 41047 + i, { bevel: 3, lit: hex('#ffa04a') })];
  return casa(W, '#d0ecd0', 130, [
    [-84, -58, 58, 84].map((d, i) => llama(m + d, 26 + (i % 2) * 8, i)), alto(door(m, 38, 46, '#e8803a', { rise: 14, trim: CREMA, seed: 41053 }), 32), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 44, 46, 10, '#8a94a8', 41055 + i), 28)),
    // Las burbujas, el borde y la cuchara.
    ...[[-52, 98, 10], [-26, 104, 13], [6, 101, 11], [32, 105, 14], [58, 97, 9], [-8, 119, 7], [40, 124, 5], [-40, 121, 5]].map(([a, u, r], i) => [pieza(blob(m + a - r * 0.3, u + r * 0.36, r * 0.24), BLANCO, 36, { shine: 1 }), liso(blob(m + a, u, r), i % 3 ? '#8ae05a' : '#b4f07a', 18 + (i % 3), 41060 + i, { bevel: r * 0.7, shine: 1, cast: 3 })]).flat(),
    ...[-34, 14, 44].map((a, i) => liso(join(2, rect(m + a - 6, 78 - i * 5, m + a + 6, 92, 5)), '#8ae05a', 38, 41071 + i, { bevel: 4, shine: 0.9 })), liso(rect(m - 86, 84, m + 86, 95, 5), '#4a4e62', 34, 41075, { bevel: 5, shine: 0.7, cast: 6 }), liso(rod(m + 56, 92, m + 88, 128, 4), '#a86a34', 14, 41076, { bevel: 3 }),
    ...[-1, 1].map((d) => liso(ring(blob(m + d * 92, 62, 13), blob(m + d * 92, 62, 7.4)), '#5a5e74', 30, 41077 + d, { bevel: 3, shine: 0.7, cast: 4 })), liso(join(8, blob(m, 46, 92, 48), rect(m - 78, 60, m + 78, 88, 4)), '#3a3d50', 20, 41079, { bevel: 18, shine: 0.7, cast: 9 }), ...[-1, 1].map((d) => liso(pts([m + d * 56, 14], [m + d * 74, 18], [m + d * 80, -4], [m + d * 66, -4]), '#2f3142', 18, 41081 + d, { bevel: 4 })),
    windowAt(330, 28, 32, 38, { trim: BLANCO, frame: '#3f8a4a', arch: 10, seed: 41083 }), flowerBox(330, 18, 38, 41085, { flowers: ['#ffcf3a', BLANCO] }),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 41087, cast: 5 }), plinth(0, W, 9, '#6a9a6a', { seed: 41089 }), wall(0, W, 88, '#a4d8a0', { seed: 41091, damp: 0.1 }), cielo(W, 41093),
  ], { lamps: [{ x: m - 44, up: 46, r: 26, k: 0.9 }, { x: m + 44, up: 46, r: 26, k: 0.9 }, { x: 330, up: 48, r: 30, k: 0.7 }, { x: m - 70, up: 6, r: 40, k: 0.7 }, { x: m + 70, up: 6, r: 40, k: 0.7 }] });
}

/** El fantasma: se asusta con el timbre. */
function fantasma() {
  const W = 348;
  const m = 134;
  return casa(W, '#c8dcf4', 130, [
    ojos(m, 90, 20, 10, 36, 3), ...[-1, 1].map((d) => liso(blob(m + d * 36, 76, 8, 5), '#ffb0c4', 32, 41101 + d, { bevel: 2 })), sonrisa(m, 73, 13, '#5a6a9a', 36),
    // El moño y la puerta.
    ...[-1, 1].map((d) => liso(pts([m, 61], [m + d * 17, 68], [m + d * 17, 54]), '#e8432f', 40, 41103 + d, { bevel: 3, cast: 3 })), liso(blob(m, 61, 4.4), '#ff6a5a', 43, 41105, { bevel: 3 }), alto(door(m, 38, 46, '#4a7ad0', { rise: 14, trim: '#ffe08a', seed: 41106 }), 30), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 40, 34, 8, '#8ab0e8', 41107 + i), 28)),
    ...[-1, 1].map((d) => liso(join(6, rod(m + d * 56, 62, m + d * 82, 76, 11), blob(m + d * 87, 81, 12)), '#f4f8ff', 26, 41109 + d, { bevel: 8, cast: 6 })), liso(join(8, blob(m, 78, 60, 50), pts([m - 60, 78], [m + 60, 78], [m + 74, 4], [m - 74, 4]), ...[-60, -30, 0, 30, 60].map((k) => blob(m + k, 4, 17, 12))), '#ffffff', 18, 41111, { bevel: 18, cast: 10 }),
    windowAt(320, 28, 32, 38, { trim: BLANCO, frame: '#3f5a9a', arch: 10, seed: 41113 }), flowerBox(320, 18, 38, 41115, { flowers: ['#8ac0ff', BLANCO] }), ...[[16, 64], [262, 72], [290, 76]].map(([x, u]) => pieza(f.star(x, u, 4.6), '#fff4b0', 5)),
    molding(0, W, [[82, 90, 4]], '#ffffff', { seed: 41117, cast: 5 }), plinth(0, W, 9, '#5a74a8', { seed: 41119 }), wall(0, W, 88, '#8ab0e4', { seed: 41121, damp: 0.1 }), cielo(W, 41123),
  ], { lamps: [{ x: m - 40, up: 34, r: 24, k: 0.9 }, { x: m + 40, up: 34, r: 24, k: 0.9 }, { x: 320, up: 48, r: 30, k: 0.7 }] });
}

/** El murciélago: duerme cabeza abajo, y la cama está en el techo. */
function murcielago() {
  const W = 392;
  const m = 196;
  const ala = (d, i) => [...[0, 1, 2].map((k) => liso(rod(m + d * 48, 84, m + d * [178, 136, 92][k], [98, 20, 10][k], 2.6), '#3f2a68', 19, 41131 + k + i * 3, { bevel: 2 })), liso(join(4, pts([m + d * 40, 96], [m + d * 118, 124], [m + d * 182, 98], [m + d * 166, 60]), pts([m + d * 40, 96], [m + d * 182, 98], [m + d * 176, 34]), pts([m + d * 40, 90], [m + d * 160, 70], [m + d * 136, 16]), pts([m + d * 40, 84], [m + d * 120, 60], [m + d * 92, 6], [m + d * 46, 20])), '#6a4aa8', 12, 41137 + i, { bevel: 7, cast: 9 })];
  return casa(W, '#f4d4c0', 130, [
    ojos(m, 88, 19, 10, 38, 6), pieza(blob(m, 76, 4, 3), '#2f1f50', 40), sonrisa(m, 67, 16, '#2f1f50', 38), ...[-1, 1].map((d) => pieza(pts([m + d * 7 - 3.4, 66], [m + d * 7 + 3.4, 66], [m + d * 7, 57]), BLANCO, 41)), ...[-1, 1].map((d) => liso(blob(m + d * 34, 76, 7, 4.6), '#ff9ab4', 35, 41141 + d, { bevel: 2 })),
    ...[-1, 1].flatMap((d) => [pieza(pts([m + d * 20, 106], [m + d * 34, 102], [m + d * 34, 122]), '#ff9ab4', 34), liso(pts([m + d * 12, 104], [m + d * 42, 98], [m + d * 38, 130]), '#5a3a94', 30, 41143 + d, { bevel: 4, cast: 4 })]),
    alto(door(m, 38, 46, '#ffb03a', { rise: 14, trim: CREMA, seed: 41145 }), 34), liso(blob(m, 28, 36, 32), '#a88ae0', 28, 41146, { bevel: 7 }), liso(join(10, blob(m, 82, 46, 32), blob(m, 34, 50, 44)), '#5a3a94', 22, 41147, { bevel: 14, cast: 8 }),
    [-1, 1].map((d, i) => [alto(windowAt(m + d * 100, 52, 28, 30, { trim: '#ffe08a', frame: '#3f2a68', arch: 9, seed: 41149 + i, sill: false }), 20), ala(d, i)]),
    molding(0, W, [[74, 82, 4]], BLANCO, { seed: 41157, cast: 5 }), plinth(0, W, 9, '#b0745a', { seed: 41159 }), wall(0, W, 80, '#f0a888', { seed: 41161, damp: 0.1 }), cielo(W, 41163),
  ], { lamps: [-1, 1].map((d) => ({ x: m + d * 100, up: 68, r: 34, k: 0.9 })) });
}

/** La mansión torcida: el que la enderezó, la dejó peor. */
function embrujada() {
  const W = 368;
  const m = 172;
  const tablones = (d, a, b, tall, more = {}) => ({ d, color: (x, y) => (mod(H - y + x * 0.05, 8) < 0.9 ? hex(b) : mixColor(hex(a), hex(b), 0.2 * (1 + Math.sin(Math.floor((H - y) / 8) * 2.1)) * 0.5)), tall, bevel: 4, skin: 0.5, cast: 8, ...more });
  const techo = (p, tall, i) => ({ d: join(1, p), color: (x, y) => mixColor(hex('#4a3a72'), hex('#33264f'), mod(y, 7) < 1.2 || mod(x + Math.floor(y / 7) * 5, 10) < 1 ? 1 : 0.1), tall, bevel: 5, skin: 0.5, cast: 8, seed: i });
  const v = (x, u, w, h, g, i, luz = '#ffd98c') => [pieza(join(0, rod(x, u, x, u + h, 1), rod(x - w / 2, u + h / 2, x + w / 2, u + h / 2, 1)), '#fff0c8', 31), { d: rect(x - w / 2, u, x + w / 2, u + h, 1, g), color: hex('#6a7ab8'), tall: 27, bevel: 0.8, shine: 0.8, lit: hex(luz) }, liso(rect(x - w / 2 - 4, u - 4, x + w / 2 + 4, u + h + 4, 2, g), '#fff0c8', 25, 41171 + i, { bevel: 2, cast: 4 })];
  return casa(W, '#c8b8e8', 130, [
    alto(door(m, 38, 48, '#c8402f', { rise: 15, trim: '#fff0c8', seed: 41181 }), 28), v(m - 50, 28, 20, 26, 0.09, 0), v(m + 50, 26, 20, 26, -0.09, 1, '#b8f08a'), v(m - 22, 76, 15, 18, -0.07, 2, '#b8f08a'), v(m + 26, 78, 15, 18, 0.1, 3), alto(ojoDeBuey(m + 78, 86, 7, '#fff0c8', 41185), 26),
    // Una tabla cruzada, la chimenea que fuma y el gato del techo.
    liso(rect(m + 34, 34, m + 70, 40, 1, -0.4), '#c08a50', 35, 41187, { bevel: 2, cast: 3 }), techo(pts([m - 50, 100], [m + 52, 104], [m + 14, 131], [m - 14, 129]), 24, 1), techo(pts([m + 54, 96], [m + 104, 94], [m + 86, 127]), 24, 2), techo(pts([m - 92, 66], [m - 40, 68], [m - 44, 82], [m - 80, 80]), 26, 3), techo(pts([m + 40, 64], [m + 96, 68], [m + 82, 82], [m + 44, 78]), 26, 4), liso(rect(m - 44, 104, m - 30, 126, 1, 0.1), '#b8604a', 18, 41189, { bevel: 3 }),
    ...[[m - 46, 122, 5], [m - 58, 126, 6]].map(([x, u, r], i) => liso(blob(x, u, r), '#f4f0ff', 14, 41191 + i, { bevel: 3 })), tablones(pts([m - 44, 60], [m + 46, 60], [m + 50, 106], [m - 48, 102]), '#a888d8', '#6a4aa0', 20), tablones(pts([m + 58, 60], [m + 92, 60], [m + 100, 96], [m + 58, 98]), '#9878cc', '#6a4aa0', 18), tablones(pts([m - 80, -4], [m + 84, -4], [m + 90, 72], [m - 86, 70]), '#b498e0', '#7454ac', 16),
    // La reja y las calabacitas de la entrada.
    ...[[m - 104, 9], [m + 106, 9]].map(([x, u], i) => [...[-1, 1].map((d) => ({ d: pts([x + d * 4 - 2.4, u + 1], [x + d * 4 + 2.4, u + 1], [x + d * 4, u + 5]), color: hex('#5a2a0a'), tall: 34, bevel: 0.5, lit: hex('#ffe14d') })), pieza(curva([[x - 5, u - 2], [x, u - 4.4], [x + 5, u - 2]], 1.1), '#5a2a0a', 34, { lit: hex('#ffe14d') }), pieza(rod(x, u + 9, x + 2, u + 14, 1.6), '#4a8a34', 30), liso(join(2, blob(x - 6, u, 7, 9), blob(x + 6, u, 7, 9), blob(x, u, 7, 10)), NARANJA, 28, 41195 + i, { bevel: 5, cast: 4 })]).flat(),
    windowAt(24, 28, 26, 36, { trim: BLANCO, frame: '#4a3a72', arch: 9, seed: 41201 }), windowAt(344, 28, 26, 36, { trim: BLANCO, frame: '#4a3a72', arch: 9, seed: 41203 }),
    molding(0, W, [[76, 84, 4]], BLANCO, { seed: 41205, cast: 5 }), plinth(0, W, 9, '#5a7a8a', { seed: 41207 }), wall(0, W, 82, '#90c4c8', { seed: 41209, damp: 0.1 }), cielo(W, 41211),
  ], { lamps: [{ x: m - 50, up: 40, r: 32, k: 0.9 }, { x: m + 50, up: 38, r: 32, k: 0.9 }, { x: m - 22, up: 85, r: 26, k: 0.8 }, { x: m + 26, up: 87, r: 26, k: 0.8 }, { x: 24, up: 46, r: 26, k: 0.7 }, { x: 344, up: 46, r: 26, k: 0.7 }] });
}

/** La araña: teje para afuera, por encargo. */
function arana() {
  const W = 360;
  const m = 176;
  const pata = (d, k, i) => { const [a, b, c1] = [[[86, 74], [118, 98], [150, 60]], [[88, 58], [124, 74], [146, 24]], [[84, 42], [112, 48], [122, -2]], [[76, 26], [92, 26], [94, -3]]][k]; return [...(k < 3 ? [liso(blob(m + d * b[0], b[1], 5.4), '#ffb03a', 25, 41221 + i, { bevel: 3 })] : []), liso(curva([[m + d * 40, a[1] - 6], [m + d * (a[0] - 10), a[1]], [m + d * b[0], b[1]], [m + d * c1[0], c1[1]]], 4.4), k % 2 ? '#4a3468' : '#5a4080', 22, 41229 + i, { bevel: 3, cast: 6 })]; };
  return casa(W, '#f0e0c0', 128, [
    ojos(m, 88, 14, 9, 40, 9), ...[-1, 1].map((d) => [pieza(blob(m + d * 32, 98, 2.6, 3), NEGRO, 45), liso(blob(m + d * 32, 98, 5.4), BLANCO, 40, 41237 + d, { bevel: 2 })]).flat(), sonrisa(m, 73, 12, '#2f1f48', 41), ...[-1, 1].map((d) => liso(blob(m + d * 27, 78, 6, 4), '#ff9ab4', 38, 41239 + d, { bevel: 2 })), liso(join(2, blob(m - 9, 119, 9, 6), blob(m + 9, 119, 9, 6), blob(m, 118, 4)), '#e8567a', 42, 41241, { bevel: 3, cast: 3 }), liso(blob(m, 88, 42, 31), '#6a4a94', 32, 41242, { bevel: 14, cast: 7 }),
    alto(door(m, 38, 46, '#4fae8a', { rise: 14, trim: '#ffe08a', seed: 41243 }), 32), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 38, 36, 8, '#ffe08a', 41244 + i), 30)), liso(blob(m, 32, 62, 46), '#5a4080', 26, 41246, { bevel: 18, cast: 8 }), [-1, 1].map((d, j) => [0, 1, 2, 3].map((k) => pata(d, k, k + j * 4))),
    // La tela, tejida contra la pared.
    ...Array.from({ length: 9 }, (_, k) => pieza(rod(m, 40, ...polar(m, 40, 172, (k * Math.PI) / 8), 0.9), '#ffffff', 7)), ...[70, 100, 130, 160].map((r) => pieza(curva(Array.from({ length: 17 }, (_, k) => polar(m, 40, r * (k % 2 ? 0.93 : 1), (k * Math.PI) / 16)), 0.8), '#ffffff', 7)), ...[[52, 86], [300, 96], [318, 60]].map(([x, u]) => pieza(blob(x, u, 2.4), '#c8f0ff', 9, { shine: 1 })),
    molding(0, W, [[82, 89, 4]], '#d8a868', { seed: 41251, cast: 3 }), plinth(0, W, 9, '#a87a4a', { seed: 41253 }), wall(0, W, 87, '#e8b878', { seed: 41255, damp: 0.1 }), cielo(W, 41257),
  ], { lamps: [{ x: m - 38, up: 36, r: 24, k: 0.9 }, { x: m + 38, up: 36, r: 24, k: 0.9 }] });
}

/** La momia: envuelta para regalo desde hace tres mil años. */
function momia() {
  const W = 352;
  const m = 138;
  const venda = (d, tall, k, more = {}) => ({ d, color: (x, y) => { const u = H - y + (x - m) * k + 2.4 * Math.sin(x * 0.045); return mod(u, 10) < 1.1 ? hex('#b8a478') : mixColor(hex('#fbf2d8'), hex('#dccba0'), 0.5 + 0.5 * Math.sin(Math.floor(u / 10) * 2.3)); }, tall, bevel: 14, skin: 0.6, cast: 9, ...more });
  return casa(W, '#c4e8ec', 130, [
    // Los ojos en la rendija, y una venda que se escapó.
    ojos(m, 90, 20, 9.4, 32, 12), pieza(rect(m - 44, 80, m + 44, 100, 8), '#4a3a4a', 28), liso(curva([[m + 46, 112], [m + 72, 118], [m + 92, 108], [m + 112, 114], [m + 128, 104]], 5), '#fbf2d8', 13, 41271, { bevel: 2, cast: 5 }), sonrisa(m, 70, 11, '#8a7448', 30),
    alto(door(m, 38, 46, '#2fa0b0', { rise: 14, trim: ORO, seed: 41273 }), 32), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 40, 8.6, ORO, 41275 + i), 30)), liso(blob(m, 57, 6, 4.4), '#2fa0b0', 38, 41277, { bevel: 3, shine: 1 }), ...[-1, 1].map((d) => pieza(rod(m + d * 6, 57, m + d * 13, 60, 1.6), ORO, 36, { shine: 0.9 })),
    ...[-1, 1].map((d) => venda(join(6, rod(m + d * 56, 50, m + d * 84, 36, 13), blob(m + d * 88, 32, 14)), 24, d * 0.7, { bevel: 9 })), venda(join(6, blob(m, 90, 54, 40)), 18, 0.1), venda(join(6, blob(m, 36, 66, 36), rect(m - 60, -4, m + 60, 40, 6)), 15, -0.14),
    windowAt(322, 28, 32, 38, { trim: BLANCO, frame: '#c8783a', arch: 10, seed: 41281 }), flowerBox(322, 18, 38, 41283, { flowers: [NARANJA, '#ffcf3a'] }),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 41285, cast: 5 }), plinth(0, W, 9, '#c88a4a', { seed: 41287 }), wall(0, W, 88, '#ffc470', { seed: 41289, damp: 0.1 }), cielo(W, 41291),
  ], { lamps: [{ x: m - 42, up: 40, r: 24, k: 0.9 }, { x: m + 42, up: 40, r: 24, k: 0.9 }, { x: 322, up: 48, r: 30, k: 0.7 }] });
}

/** La bola de cristal: dice que va a llover, y siempre acierta algún día. */
function bola() {
  const W = 356;
  const m = 142;
  return casa(W, '#e8d0f0', 130, [
    // Lo que se ve adentro: una luna, estrellas y una nube.
    ...[[-22, 108, 5], [16, 114, 4], [30, 92, 5], [-34, 86, 3.6], [2, 66, 3.6]].map(([a, u, r]) => ({ d: f.star(m + a, u, r), color: hex('#fff4b0'), tall: 26, bevel: 0.8, lit: hex('#fff8d0') })), { d: ring(blob(m - 4, 90, 15), blob(m + 4, 94, 13)), color: hex('#ffe88a'), tall: 27, bevel: 2, lit: hex('#fff4b0') }, liso(join(4, blob(m + 14, 76, 10, 6), blob(m + 26, 74, 8, 5), blob(m + 4, 73, 8, 5)), '#ffffff', 28, 41301, { bevel: 3 }),
    pieza(arco(m, 88, 38, 1.9, 2.9, 2.6), '#ffffff', 32, { shine: 1 }), { d: blob(m, 86, 47, 44), color: (x, y) => mixColor(hex('#5a4ad0'), hex('#e88ae0'), 0.5 + 0.5 * Math.sin((x - m) * 0.05 + (H - y) * 0.07 + 1.6 * Math.sin((H - y) * 0.06))), tall: 16, bevel: 18, skin: 0.1, shine: 1, cast: 9 },
    // El pie, con la puerta y las garras doradas.
    alto(door(m, 36, 38, '#3f7fd0', { rise: 12, trim: '#ffe08a', seed: 41303 }), 36), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 38, 24, 7.6, '#ffe08a', 41305 + i), 34)), ...[-1, 1].map((d) => liso(curva([[m + d * 34, 44], [m + d * 48, 58], [m + d * 46, 74]], 5), ORO, 36, 41307 + d, { bevel: 4, shine: 0.9, cast: 4 })), liso(rect(m - 52, 40, m + 52, 48, 3.4), ORO, 32, 41309, { bevel: 3, shine: 0.9, cast: 5 }), liso(pts([m - 46, 42], [m + 46, 42], [m + 72, -4], [m - 72, -4]), '#8a3f9a', 28, 41311, { bevel: 7, cast: 7 }), ...[-62, -44, 44, 62].map((k) => pieza(blob(m + k, 3, 2.8), ORO, 40, { shine: 0.9 })),
    windowAt(28, 28, 28, 38, { trim: BLANCO, frame: '#8a3f7a', arch: 10, seed: 41313 }), windowAt(328, 28, 32, 38, { trim: BLANCO, frame: '#8a3f7a', arch: 10, seed: 41315 }), flowerBox(328, 18, 38, 41317, { flowers: ['#ffcf3a', '#b06ae0'] }),
    molding(0, W, [[78, 86, 4]], BLANCO, { seed: 41319, cast: 5 }), plinth(0, W, 9, '#a8587a', { seed: 41321 }), wall(0, W, 84, '#f098b4', { seed: 41323, damp: 0.1 }), cielo(W, 41325),
  ], { lamps: [{ x: 28, up: 48, r: 28, k: 0.7 }, { x: 328, up: 48, r: 30, k: 0.7 }, { x: m, up: 88, r: 70, k: 0.5 }, { x: m - 38, up: 24, r: 22, k: 0.9 }, { x: m + 38, up: 24, r: 22, k: 0.9 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];

/** Escobas: de paja, de viaje y para barrer, que también se usa. */
const escobas = () => local({
  ...BASE, w: 214, wall: '#f4dcb0', seed: 41400, name: 'ESCOBAS', board: { bg: '#a85a1f', fg: '#ffffff', edge: '#ffe08a', cap: 12.6, lit: BLANCO }, stripes: ['#d8863a', '#fffaf0'], front: '#5a2c0c', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    return adentro([0.1, 0.3, 0.5].map((k, i) => escoba(X(k), u0 + 6, 52, Math.PI / 2 + [0.06, -0.04, 0.05][i], ['#e8432f', '#3f7fd0', '#4fae6a'][i], 18, i, 0.98)), escoba(X(0.99), u0 + 47, 58, Math.PI - 0.06, '#8a4ab0', 18, 4, 0.94), escoba(X(0.64), u0 + 27, 54, 0.05, '#e8567a', 18, 5, 0.94), escoba(X(0.66), u0 + 12, 50, 0, '#ffcf3a', 18, 6, 0.8), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Calderos: con tapa, para pasarle la comida a la vecina. */
const calderos = () => local({
  ...BASE, w: 220, wall: '#c8d8c8', seed: 41430, name: 'CALDEROS', board: { bg: '#3a4458', fg: '#ffffff', edge: '#8ae05a', cap: 11.6, lit: BLANCO }, stripes: ['#5a6a84', '#fffbf0'], front: '#232a3a', back: '#f8fff8', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, sopa, i) => [...[[-4, 18, 2.6], [2, 19.4, 3.2], [6.4, 17.6, 2]].map(([a, b, r]) => pieza(blob(x + a * s, u + b * s, r * s), sopa, 20, { shine: 1 })), liso(rect(x - 11 * s, u + 14.4 * s, x + 11 * s, u + 17.6 * s, 1.4), col, 24, 41431 + i, { bevel: 1.6, shine: 0.7 }), ...[-1, 1].map((d) => liso(ring(blob(x + d * 12.4 * s, u + 10 * s, 3.4 * s), blob(x + d * 12.4 * s, u + 10 * s, 1.8 * s)), col, 21, 41441 + i, { bevel: 1 })), liso(join(1, blob(x, u + 8.6 * s, 12 * s, 8 * s)), col, 18, 41451 + i, { bevel: 5 * s, shine: 0.7, cast: 4 }), ...[-1, 1].map((d) => pieza(rod(x + d * 7 * s, u + 4 * s, x + d * 8.4 * s, u + 0.8 * s, 1.5 * s), col, 16))];
    return adentro(uno(X(0.22), u0 + 34, 0.96, '#c8703a', '#ffe14d', 0), uno(X(0.5), u0 + 34, 0.96, '#4a5068', '#8ae05a', 1), uno(X(0.79), u0 + 34, 0.96, '#8a3f9a', '#ff9ac0', 2), uno(X(0.27), u0 + 4, 1.3, '#3a3d50', '#b06ae0', 3), uno(X(0.74), u0 + 4, 1.3, '#4a5068', '#ff9a3a', 4), estantes(x0, x1, u0)); },
});
/** Pócimas: para el amor, para el hipo y para la prueba de matemática. */
const pocimas = () => local({
  ...BASE, w: 212, wall: '#e0d0f4', seed: 41460, name: 'PÓCIMAS', board: { bg: '#6a3fa0', fg: '#ffffff', edge: '#8ae05a', cap: 12.6, lit: BLANCO }, stripes: ['#8a5ac0', '#fffbf4'], front: '#38205a', back: '#fbf8ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => frasco(X(k), u0 + 34, 0.78, ['#ff7ab0', '#ffcf3a', '#4fc0e0', '#8ae05a'][i], i)), [0.18, 0.5, 0.82].map((k, i) => frasco(X(k), u0 + 4, 1, ['#8ae05a', '#b06ae0', '#ff8a3a'][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Amuletos: contra la mala suerte y los exámenes sorpresa. */
const amuletos = () => local({
  ...BASE, w: 218, wall: '#c0e0e8', seed: 41500, name: 'AMULETOS', board: { bg: '#1f6a80', fg: '#ffffff', edge: '#ffcf3a', cap: 11, lit: BLANCO }, stripes: ['#3f9ab4', '#fffbf0'], front: '#0f3a48', back: '#f6fdff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const cadena = (x, u, w, h) => pieza(curva(Array.from({ length: 13 }, (_, k) => [x + w * Math.cos(Math.PI + (k * Math.PI) / 12), u + h + h * Math.sin(Math.PI + (k * Math.PI) / 12)]), 0.9), ORO, 17, { shine: 0.9 });
    const luna = (x, u) => liso(ring(blob(x, u, 8), blob(x + 3.6, u + 2, 6.6)), '#ffd84a', 21, 41501, { bevel: 2, shine: 0.9, cast: 3 });
    const trebol = (x, u) => [pieza(blob(x, u, 1.6), '#ffe08a', 25), ...[0.785, 2.356, 3.927, 5.498].map((a, k) => liso(blob(...polar(x, u, 4.8, a), 4.4), '#4fc05a', 21, 41503 + k, { bevel: 2.4, cast: 2 }))];
    const ojo = (x, u) => [pieza(blob(x, u, 2.2), NEGRO, 27), pieza(blob(x, u, 4.2), '#8ad8f0', 25), pieza(blob(x, u, 6.2), BLANCO, 23), liso(blob(x, u, 9), '#2f62c0', 20, 41508, { bevel: 3, shine: 0.9, cast: 3 })];
    const gema = (x, u, col, i) => [liso(pts([x, u + 9], [x + 7, u + 2], [x, u - 9], [x - 7, u + 2]), col, 23, 41510 + i, { bevel: 3.4, shine: 1 }), liso(ring(blob(x, u, 11), blob(x, u, 8.4)), ORO, 19, 41514 + i, { bevel: 1.6, shine: 0.9 })];
    const herradura = (x, u) => [...[-0.5, 0.2, 0.9, 1.6, 2.3, 3.0, 3.7].map((a) => pieza(blob(...polar(x, u, 10, a - 0.02), 1.1), '#4a5468', 23)), liso(arco(x, u, 10, -0.7, Math.PI + 0.7, 3.4), '#b8c4d4', 19, 41519, { bevel: 2, shine: 0.9, cast: 3 })];
    return adentro([[0.16, () => luna(X(0.16), u0 + 38)], [0.5, () => ojo(X(0.5), u0 + 34)], [0.84, () => trebol(X(0.84), u0 + 37)]].map(([k, d]) => [d(), cadena(X(k), u0 + 44, 15, 14)]), gema(X(0.2), u0 + 15, '#e8432f', 0), herradura(X(0.5), u0 + 13), gema(X(0.8), u0 + 15, '#8a4ae0', 1), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Varitas: no se aceptan devoluciones después del primer sapo. */
const varitas = () => local({
  ...BASE, w: 208, wall: '#f8d0dc', seed: 41530, name: 'VARITAS', board: { bg: '#b03a6a', fg: '#ffffff', edge: '#ffe08a', cap: 13.4, lit: BLANCO }, stripes: ['#e0688f', '#fffaf4'], front: '#66183a', back: '#fffafc',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, l, g, col, punta, i) => { const [a, b] = polar(x, u, l, g); return [punta ? liso(f.star(a, b, 6.4, g), '#ffd84a', 24, 41531 + i, { bevel: 2, shine: 1, cast: 2 }) : pieza(blob(a, b, 2.6), '#fff4b0', 24, { shine: 1 }), ...[0.24, 0.34].map((k) => pieza(blob(...polar(x, u, l * k, g), 2.6), ORO, 22, { shine: 0.8 })), liso(join(0, rod(x, u, ...polar(x, u, l * 0.3, g), 2.4), rod(...polar(x, u, l * 0.3, g), a, b, 1.7)), col, 18, 41541 + i, { bevel: 1.6, cast: 3 })]; };
    const brillo = (x, u, r) => pieza(join(0, pts([x - r, u], [x, u + r * 0.24], [x + r, u], [x, u - r * 0.24]), pts([x, u - r], [x + r * 0.24, u], [x, u + r], [x - r * 0.24, u])), '#ffcf3a', 14);
    return adentro([0.1, 0.3, 0.5].map((k, i) => uno(X(k), u0 + 38, 26, 0.5, ['#8a4a24', '#3f6ab0', '#4a3a5a'][i], i % 2, i)), uno(X(0.72), u0 + 40, 24, 0.5, '#8a3f9a', 1, 3), brillo(X(0.9), u0 + 38, 4), brillo(X(0.06), u0 + 52, 3), brillo(X(0.42), u0 + 40, 3),
      // El vaso lleno y la caja con terciopelo.
      ...[-0.34, -0.1, 0.14, 0.38].map((g, i) => uno(X(0.22) + g * 14, u0 + 10, 22 - (i % 2) * 3, Math.PI / 2 - g, ['#e8432f', '#4fae6a', '#8a4a24', '#3f7fd0'][i], i % 2, i + 4)), liso(pts([X(0.22) - 12, u0 + 17], [X(0.22) + 12, u0 + 17], [X(0.22) + 9, u0 + 4], [X(0.22) - 9, u0 + 4]), '#4fc0c0', 28, 41551, { bevel: 3, cast: 3 }), uno(X(0.53), u0 + 13, 50, 0, '#c89048', 1, 8), liso(rect(X(0.48), u0 + 6, X(0.99), u0 + 21, 2), '#8a2f5a', 13, 41553, { bevel: 1.4 }), liso(rect(X(0.46), u0 + 4, X(1.0), u0 + 23, 2), '#c08448', 10, 41555, { bevel: 2, cast: 3 }), c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Hechizos: leer en voz baja, por las dudas. */
const hechizos = () => local({
  ...BASE, w: 214, wall: '#d0e4c0', seed: 41570, name: 'HECHIZOS', board: { bg: '#3f7a3a', fg: '#ffffff', edge: '#ffe08a', cap: 11.6, lit: BLANCO }, stripes: ['#62a85a', '#fffbf0'], front: '#1f441c', back: '#fafff6', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const libro = (x, u, s, col, dib, i) => [dib === 0 ? pieza(f.star(x + 1 * s, u + 13 * s, 5 * s), '#ffe14d', 24) : dib === 1 ? pieza(ring(blob(x + 1 * s, u + 13 * s, 5 * s), blob(x + 3 * s, u + 14.4 * s, 4.2 * s)), '#fff0a0', 24) : [pieza(blob(x + 1 * s, u + 13 * s, 1.8 * s, 2.4 * s), NEGRO, 26), pieza(blob(x + 1 * s, u + 13 * s, 5.4 * s, 3.6 * s), BLANCO, 24)], ...[4, 22].map((k) => pieza(rect(x - 9 * s, u + (k - 1) * s, x + 10 * s, u + (k + 0.6) * s, 0.4), ORO, 22, { shine: 0.8 })), pieza(rect(x + 7 * s, u + 11 * s, x + 12.4 * s, u + 15 * s, 1), ORO, 25, { shine: 0.9 }), liso(rect(x - 10 * s, u, x + 10.6 * s, u + 26 * s, 1.6), col, 17, 41571 + i, { bevel: 2.4, cast: 4 })].flat();
    const abierto = (x, u) => [...[-1, 1].flatMap((d) => [...[0, 1, 2, 3].map((k) => pieza(rod(x + d * 6, u + 18 - k * 3.6, x + d * 22, u + 20 - k * 3.6, 0.7), '#8a6a4a', 24)), liso(pts([x, u + 20], [x + d * 13, u + 25], [x + d * 27, u + 22], [x + d * 27, u + 3], [x + d * 13, u + 6], [x, u + 1]), '#fff4d8', 19, 41581 + d, { bevel: 2, cast: 2 })]), liso(pts([x - 30, u + 23], [x + 30, u + 23], [x + 30, u], [x - 30, u]), '#8a3f9a', 14, 41584, { bevel: 2, cast: 4 })];
    const vela = (x, u) => [{ d: f.flame(x, u + 17, 2.6, 8), color: hex('#ffb02a'), tall: 22, bevel: 1.6, lit: hex('#fff0a0') }, liso(join(1, rect(x - 3.4, u, x + 3.4, u + 15, 1), blob(x - 2.4, u + 12, 2, 4)), '#fff6e0', 18, 41586, { bevel: 2 })];
    return adentro([0.15, 0.4, 0.65].map((k, i) => libro(X(k), u0 + 34, 0.86, ['#c8323a', '#2f62b0', '#e08a2a'][i], i, i)), vela(X(0.88), u0 + 34), abierto(X(0.32), u0 + 5), libro(X(0.78), u0 + 4, 1, '#3f9a6a', 2, 4), estantes(x0, x1, u0)); },
});
/** Colmillos: de goma, de azúcar y con aparatos. */
const colmillos = () => local({
  ...BASE, w: 222, wall: '#f4c8c0', seed: 41600, name: 'COLMILLOS', board: { bg: '#a02a34', fg: '#ffffff', edge: '#ffe08a', cap: 10.8, lit: BLANCO }, stripes: ['#d0545a', '#fffaf4'], front: '#58141a', back: '#fffaf8',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, encia, fierros, i) => [...(fierros ? [pieza(rod(x - 12 * s, u + 11.6 * s, x + 12 * s, u + 11.6 * s, 0.8 * s), '#8a94a8', 27, { shine: 1 }), ...[-2, -1, 0, 1, 2].map((k) => pieza(rect(x + k * 5 * s - 1.2 * s, u + 10.4 * s, x + k * 5 * s + 1.2 * s, u + 12.8 * s, 0.3), '#c4d0de', 28, { shine: 1 }))] : []), ...[-1, 1].map((d) => liso(pts([x + d * 10 * s - 3.2 * s, u + 14 * s], [x + d * 10 * s + 3.2 * s, u + 14 * s], [x + d * 10 * s, u + 1 * s]), BLANCO, 23, 41601 + i * 3 + d, { bevel: 2, shine: 0.7, cast: 2 })), ...[-1, 0, 1].map((k) => liso(rect(x + k * 5 * s - 2.3 * s, u + 7.6 * s, x + k * 5 * s + 2.3 * s, u + 15 * s, 1.2 * s), '#fffdf4', 21, 41620 + i, { bevel: 1.4, shine: 0.6 })), liso(join(1, rect(x - 14 * s, u + 13 * s, x + 14 * s, u + 20 * s, 3 * s), blob(x, u + 19 * s, 8 * s, 3 * s)), encia, 25, 41630 + i, { bevel: 3 * s, shine: 0.7, cast: 4 })];
    return adentro(uno(X(0.24), u0 + 35, 0.92, '#e8567a', 0, 0), uno(X(0.75), u0 + 35, 0.92, '#4fae6a', 1, 1), uno(X(0.17), u0 + 6, 0.98, '#8a4ab0', 0, 2), uno(X(0.5), u0 + 6, 0.98, '#e8432f', 1, 3), uno(X(0.83), u0 + 6, 0.98, '#ff9a3a', 0, 4), estantes(x0, x1, u0)); },
});

// ================================================================== paredones

/** El vuelo nocturno: tres brujas, una luna y el gato que siempre llega tarde. */
function paredonVuelo() {
  const W = 276;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 41651 + i));
  const vuela = (x, u, s, ropa, pelo, i) => [P(blob(x + 7 * s, u + 15 * s, 1.1 * s), NEGRO, 1), P(pts([x - 5 * s, u + 20 * s], [x + 13 * s, u + 18 * s], [x + 1 * s, u + 33 * s]), '#3f2a68', 2), P(rod(x - 7 * s, u + 20 * s, x + 15 * s, u + 18 * s, 1.5 * s), '#3f2a68', 2), P(pts([x + 9 * s, u + 15 * s], [x + 14 * s, u + 11.6 * s], [x + 8 * s, u + 11 * s]), '#9ae07a', 3), P(blob(x + 4 * s, u + 14 * s, 6 * s), '#9ae07a', 3), P(curva([[x, u + 17 * s], [x - 9 * s, u + 14 * s], [x - 15 * s, u + 16 * s]], 3 * s), pelo, 4), P(pts([x - 3 * s, u + 10 * s], [x + 7 * s, u + 10 * s], [x + 6 * s, u - 3 * s], [x - 12 * s, u - 3 * s]), ropa, 5), P(rod(x + 4 * s, u - 1 * s, x + 9 * s, u - 9 * s, 1.8 * s), ropa, 5), P(rod(x - 14 * s, u - 3.4 * s, x + 26 * s, u, 1.4 * s), '#c08448', 6), P(pts([x - 12 * s, u - 1 * s], [x - 12 * s, u - 5.6 * s], [x - 31 * s, u - 11 * s], [x - 32 * s, u + 1 * s]), '#ffcf5a', 7 + i)];
  return casa(W, '#b8c0f0', top, [
    vuela(52, 34, 1, '#e8567a', '#ff9a3a', 0), vuela(146, 46, 1.04, '#3fae9a', '#ffe14d', 1), vuela(232, 30, 0.92, '#ff8a3a', '#e8432f', 2),
    // El gato, en su escobita.
    P(blob(98, 22, 4), '#2b2730', 8), ...[-1, 1].map((d) => P(pts([98 + d * 3.8, 23], [98 + d * 0.6, 25], [98 + d * 3, 30]), '#2b2730', 8)), P(blob(91, 16, 6, 5), '#2b2730', 8), P(curva([[86, 16], [80, 22], [82, 30]], 1.4), '#2b2730', 8), ...[-1.5, 1.8].map((d) => P(blob(99 + d, 23, 1), '#b8f06a', 9)), P(rod(74, 10, 112, 12, 1.2), '#c08448', 6), P(pts([76, 12], [76, 8], [64, 5], [64, 14]), '#ffcf5a', 7),
    ...[[18, 78], [92, 84], [122, 60], [190, 84], [260, 76], [268, 40], [12, 26], [186, 20]].map(([x, u], i) => P(f.star(x, u, 3 + (i % 2)), '#fff4b0', 10)), ...[[150, 78, 5], [138, 62, 4], [164, 58, 6]].map(([x, u, r]) => P(blob(x, u, r), '#f4e0a0', 11)), P(blob(150, 64, 29), '#fff0b8', 12), P(blob(150, 64, 33), '#7a74c8', 13),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 41671, { cast: 4 }), wall(0, W, top, '#5a58b0', { seed: 41673, rough: 0.8 }),
  ]);
}
/** La foto de la escuela de monstruos, sexto grado B. */
function paredonMonstruos() {
  const W = 272;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 41681 + i));
  const ojo = (x, u, r) => [P(blob(x, u, r * 0.5), NEGRO, 1), P(blob(x, u, r), BLANCO, 2)];
  const boca = (x, u, w) => P(curva([[x - w, u + w * 0.4], [x, u - w * 0.2], [x + w, u + w * 0.4]], 1.2), '#3a2a48', 3);
  const guarda = (x, w, i) => P(rect(x - w, -4, x + w, 26, 4), BLANCO, 4 + (i % 2));
  return casa(W, '#f8e4c0', top, [
    ojo(36, 58, 8), boca(36, 42, 8), P(pts([26, 80], [32, 78], [27, 90]), CREMA, 5), P(pts([46, 80], [40, 78], [45, 90]), CREMA, 5), guarda(36, 20, 0), P(join(4, blob(36, 54, 21, 27), rect(16, 0, 56, 50, 6)), '#6ac86a', 6),
    ojo(84, 46, 4.4), ojo(98, 48, 4.4), ojo(91, 58, 4.4), boca(91, 35, 7), guarda(91, 18, 1), P(join(4, blob(91, 44, 20, 24), rect(72, 0, 110, 40, 6)), '#ff9a4a', 7),
    ojo(138, 74, 6), ojo(154, 74, 6), boca(146, 58, 9), ...[140, 151].map((x) => P(pts([x - 2, 59], [x + 2, 59], [x, 53]), BLANCO, 2)), P(curva([[128, 84], [136, 92], [146, 88], [156, 92], [164, 84]], 4), '#4a2f7a', 8), guarda(146, 22, 0), P(join(4, blob(146, 64, 23, 26), rect(124, 0, 168, 60, 6)), '#a87ae0', 9),
    ojo(195, 44, 5), ojo(207, 44, 5), boca(201, 33, 6), P(pts([188, 54], [184, 66], [196, 58]), '#8a5a34', 10), P(pts([214, 54], [218, 66], [206, 58]), '#8a5a34', 10), guarda(201, 18, 1), P(join(4, blob(201, 42, 19, 20), rect(183, 0, 219, 40, 6)), '#b8804a', 11),
    ojo(236, 60, 5), ojo(250, 60, 5), boca(243, 46, 7), guarda(243, 19, 0), P(join(4, blob(243, 54, 20, 26), rect(224, 0, 262, 50, 6)), '#f4fbff', 12),
    ...Array.from({ length: 10 }, (_, i) => P(pts([i * 28 - 2, 95], [i * 28 + 20, 95], [i * 28 + 9, 85]), [NARANJA, '#6a3fa0', '#6ac86a'][i % 3], 13)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 41701, { cast: 4 }), wall(0, W, top, '#5ac0c8', { seed: 41703, rough: 0.8 }),
  ]);
}
/** El paredón de las violetas, con lugar para una cartelera. */
function paredonVioletas() {
  const W = 208;
  const flores = ['#8a4ae0', '#b88af4'];
  return casa(W, '#d0c8d8', 100, [
    ...[[12, 41711], [196, 41713]].map(([x, s]) => copa(x, 18, 18, 36, s, { size: 4, flowers: flores, blooms: 16 })), copa(56, 102, 44, 8, 41715, { size: 3, flowers: flores, blooms: 20 }), copa(154, 102, 44, 8, 41717, { size: 3, flowers: flores, blooms: 20 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 41719, cast: 4 }),
    { ...plinth(0, W, 8, '#6a6472', { seed: 41721 }), soft: true }, brickWall(0, W, 100, { seed: 41723, colors: ['#a89ab4', '#b8acc4', '#988aa8'], mortar: '#ece4f0' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Gelatinas: tiemblan, pero de frío. */
const esquinaGelatinas = () => esquina({
  side: 'left', wall: '#d4f0c0', trim: '#ffffff', front: '#2a5a1f', name: 'GELATINAS', board: { bg: '#4a9a3a', fg: '#ffffff', edge: '#ffe08a', cap: 9.6, lit: BLANCO }, stripes: ['#6ac05a', '#fffdf4'], back: '#fbfff4', lit: '#ffeab0', seed: 41740,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 41741 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, cara, i) => [...(cara ? [...[-1, 1].map((d) => pieza(blob(x + d * 3.6 * s, u + 11 * s, 1.2 * s, 1.6 * s), NEGRO, 26)), pieza(curva([[x - 2 * s, u + 8 * s], [x, u + 7 * s], [x + 2 * s, u + 8 * s]], 0.5 * s), NEGRO, 26)] : []), pieza(blob(x, u + 21 * s, 2.2 * s), '#e8432f', 24, { shine: 1 }), liso(blob(x, u + 18.6 * s, 4.4 * s, 2 * s), '#ffffff', 22, 41743 + i, { bevel: 1.4 }), liso(join(1.4 * s, ...[-1, 0, 1].map((k) => rect(x + k * 6 * s - 3.4 * s, u + 3 * s, x + k * 6 * s + 3.4 * s, u + 12 * s, 2.6 * s)), blob(x, u + 13 * s, 7.6 * s, 5 * s)), col, 18, 41750 + i, { bevel: 3.4 * s, shine: 1, cast: 3 }), liso(blob(x, u + 2 * s, 14 * s, 2 * s), '#d4e0ec', 20, 41760 + i, { bevel: 1.2, shine: 0.9, cast: 3 })];
    return adentro([0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 35, 0.92, ['#ff7a9a', '#ffcf3a', '#8a6ae0'][i], i === 1, i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5, 1.16, ['#ff9a3a', '#6ad05a', '#4fc0e8'][i], i !== 1, i + 3)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Sopas: con letras, y a veces forman palabras. */
const esquinaSopas = () => esquina({
  side: 'right', wall: '#f8d8b0', trim: '#ffffff', front: '#7a3410', name: 'SOPAS', board: { bg: '#e07a2a', fg: '#ffffff', edge: '#fff0c0', cap: 13.6, lit: BLANCO }, stripes: ['#f0a050', '#ffffff'], back: '#fffaf2', lit: '#ffeab8', seed: 41780,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 41781, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const plato = (x, u, s, col, sopa, i) => [...[-6, 0, 6].map((k, j) => pieza(curva([[x + k * s, u + 16 * s], [x + (k + 2) * s, u + 18.6 * s], [x + k * s, u + 21 * s]], 0.7 * s), '#d8e4ec', 16 + j)), ...[[-6, 0], [1, 0.4], [7, -0.2]].map(([a, b], j) => pieza(blob(x + a * s, u + (12.4 + b) * s, 1.7 * s, 1 * s), ['#4fae5a', '#ff8a3a', '#fff0b0'][j], 25)), liso(blob(x, u + 12 * s, 12 * s, 2.6 * s), sopa, 23, 41783 + i, { bevel: 1.2, shine: 0.7 }), liso(blob(x, u + 12 * s, 14.4 * s, 3.8 * s), '#ffffff', 21, 41790 + i, { bevel: 1.6 }), liso(pts([x - 14 * s, u + 11.6 * s], [x + 14 * s, u + 11.6 * s], [x + 6.4 * s, u + 1 * s], [x - 6.4 * s, u + 1 * s]), col, 18, 41797 + i, { bevel: 4 * s, shine: 0.6, cast: 4 })];
    const olla = (x, u) => [liso(blob(x, u + 24, 3), ORO, 26, 41804, { bevel: 2, shine: 0.9 }), liso(blob(x, u + 19.6, 15, 4.4), '#e8604a', 23, 41805, { bevel: 3, shine: 0.8 }), ...[-1, 1].map((d) => pieza(rod(x + d * 15, u + 13, x + d * 20, u + 13, 1.8), '#4a4e62', 21)), liso(rect(x - 15.4, u, x + 15.4, u + 19, 4), '#c8402f', 18, 41807, { bevel: 5, shine: 0.8, cast: 4 })];
    return adentro([0.18, 0.82].map((k, i) => plato(X(k), u0 + 35, 0.94, ['#3f7fd0', '#4fae6a'][i], ['#ffb04a', '#a8d85a'][i], i)), plato(X(0.5), u0 + 35, 0.94, '#e8567a', '#ff8a5a', 2), olla(X(0.5), u0 + 5), [0.17, 0.83].map((k, i) => plato(X(k), u0 + 5, 1.14, ['#ffcf3a', '#8a5ac0'][i], ['#8ac85a', '#ffc45a'][i], i + 3)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const PATERNAL = {
  'casa-bruja': bruja,
  'casa-caldero': caldero,
  'casa-fantasma': fantasma,
  'casa-murcielago': murcielago,
  'casa-embrujada': embrujada,
  'casa-arana': arana,
  'casa-momia': momia,
  'casa-bola': bola,
  escobas,
  calderos,
  pocimas,
  amuletos,
  varitas,
  hechizos,
  colmillos,
  'paredon-vuelo': paredonVuelo,
  'paredon-monstruos': paredonMonstruos,
  'paredon-violetas': paredonVioletas,
  'esquina-gelatinas': esquinaGelatinas,
  'esquina-sopas': esquinaSopas,
};
