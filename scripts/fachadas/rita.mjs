// Las casas de Villa Santa Rita, el barrio de los cumpleaños: la torta, el regalo, la piñata, el bonete, el perro de globos,
// el oso, el muffin y la caja sorpresa; los negocios de cotillón, los murales y las dos esquinas.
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
const FIESTA = ['#ff5a8a', '#ffcf3a', '#4fb8f0', '#6fd05a', '#a870f0', '#ff8a3a'];
const mod = (a, b) => ((a % b) + b) % b;
/** Una carita de ojos grandes, siempre de fiesta. */
const ojos = (x, u, d, r, tall, i) => [-1, 1].flatMap((k) => [pieza(blob(x + k * d, u - r * 0.1, r * 0.48, r * 0.6), NEGRO, tall + 5), pieza(blob(x + k * d - r * 0.16, u + r * 0.24, r * 0.17), BLANCO, tall + 8), liso(blob(x + k * d, u, r, r * 1.1), BLANCO, tall, 45800 + i + k, { bevel: r * 0.4 })]);
const sonrisa = (x, u, w, col, tall, r = 1.6) => pieza(curva([[x - w, u + w * 0.22], [x - w * 0.5, u - w * 0.06], [x, u - w * 0.16], [x + w * 0.5, u - w * 0.06], [x + w, u + w * 0.22]], r), col, tall);
const cachetes = (x, u, d, col, tall, i) => [-1, 1].map((k) => liso(blob(x + k * d, u, 6.4, 4.2), col, tall, 45820 + i + k, { bevel: 2 }));
/** Papelitos por la pared. */
const papelitos = (list) => list.map(([x, u], i) => pieza(i % 3 ? blob(x, u, 2.4) : rect(x - 2.6, u - 1.4, x + 2.6, u + 1.4, 0.5, 0.6 + i), FIESTA[i % 6], 5));
/** Una velita prendida. */
const vela = (x, u, s, col, tall, i) => [liso(f.flame(x, u + 14 * s, 3 * s, 7.4 * s), '#ffb02a', tall + 2, 45840 + i, { bevel: 1.2, lit: hex('#ffe88a') }), { d: rect(x - 2.4 * s, u, x + 2.4 * s, u + 14 * s, 1 * s), color: (px, y) => (mod(H - y + (px - x) * 0.9, 6 * s) < 2.6 * s ? hex(BLANCO) : hex(col)), tall, bevel: 1.6 * s, skin: 0.1, shine: 0.4, cast: 3 }];
/** El borde de crema que chorrea. */
const chorreado = (x0, x1, u, n, col, tall, i, k = 1) => liso(join(3 * k, rect(x0, u - 3 * k, x1, u + 5 * k, 4 * k), ...Array.from({ length: n }, (_, j) => { const x = lerp(x0 + 5 * k, x1 - 5 * k, j / (n - 1)); return rod(x, u, x, u - (5 + 5 * mod(j * 0.62, 1)) * k, 4 * k); })), col, tall, 45860 + i, { bevel: 3 * k, shine: 0.5, cast: 4 });
const globo = (x, u, r, col, tall, i, largo = 30) => [pieza(blob(x - r * 0.34, u + r * 0.4, r * 0.2, r * 0.3), BLANCO, tall + 4, { shine: 1 }), liso(join(0.6, blob(x, u, r, r * 1.16), pts([x - r * 0.2, u - r * 1.34], [x + r * 0.2, u - r * 1.34], [x, u - r * 1.02])), col, tall, 45880 + i, { bevel: r * 0.6, shine: 0.8, cast: 4 }), pieza(curva([[x, u - r * 1.3], [x + 2, u - r * 1.3 - largo * 0.4], [x - 1, u - r * 1.3 - largo]], 0.6), '#f4ecd8', tall - 3)];
/** Un moño de dos vueltas. */
const mono = (x, u, s, col, tall, i) => [liso(blob(x, u, 5 * s, 4.6 * s), col, tall + 4, 45900 + i, { bevel: 2 * s, shine: 0.6 }), ...[-1, 1].map((d) => liso(ring(blob(x + d * 12 * s, u + 3 * s, 11 * s, 7.6 * s), blob(x + d * 13 * s, u + 3 * s, 5 * s, 2.6 * s)), col, tall, 45903 + i + d, { bevel: 2.6 * s, shine: 0.6, cast: 4 })), ...[-1, 1].map((d) => liso(pts([x, u], [x + d * 15 * s, u - 13 * s], [x + d * 8 * s, u - 15 * s]), col, tall - 2, 45906 + i + d, { bevel: 1.6 * s }))];
const cierre = (W, u, zoc, pared, i, cap = BLANCO) => [molding(0, W, [[u, u + 8, 4]], cap, { seed: 45920 + i, cast: 5 }), plinth(0, W, 9, zoc, { seed: 45921 + i }), wall(0, W, u + 6, pared, { seed: 45922 + i, damp: 0.1 }), cielo(W, 45923 + i)];

// ================================================================== casas

/** La torta: tres pisos, y nadie sabe cuántos cumple. */
function torta() {
  const W = 360;
  const m = 142;
  return casa(W, '#ffd8e4', 131, [
    [-18, 0, 18].map((d, i) => vela(m + d, 106, 0.94, FIESTA[i + 2], 16, i)),
    ojos(m, 66, 20, 9, 34, 0), sonrisa(m, 54, 12, '#9a3a5a', 34), cachetes(m, 56, 34, '#ff8aa8', 32, 0),
    chorreado(m - 34, m + 34, 104, 7, '#fff8ec', 20, 0), ...[-24, -8, 8, 24].map((d, i) => liso(blob(m + d, 88, 3.4), ROJO, 20, 45001 + i, { bevel: 2, shine: 1 })), liso(rect(m - 32, 78, m + 32, 106, 4), '#ffe08a', 15, 45006, { bevel: 5, cast: 5 }),
    chorreado(m - 52, m + 52, 78, 9, '#fff8ec', 24, 1), liso(rect(m - 50, 40, m + 50, 80, 5), '#ff9ac0', 19, 45008, { bevel: 7, cast: 6 }),
    alto(door(m, 34, 34, '#8a4ae0', { rise: 12, trim: CREMA, seed: 45010 }), 32), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 19, 8, CREMA, 45012 + i), 30)), chorreado(m - 72, m + 72, 42, 13, '#fff8ec', 27, 2), liso(rect(m - 70, -4, m + 70, 44, 5), '#a86a3a', 22, 45015, { bevel: 7, cast: 8 }),
    windowAt(326, 28, 32, 38, { trim: BLANCO, frame: '#c04a7a', arch: 10, seed: 45017 }), flowerBox(326, 18, 38, 45019, { flowers: ['#ffcf3a', '#ff7ab4'] }), papelitos([[22, 72], [40, 40], [252, 74], [276, 54], [292, 76], [262, 32]]),
    cierre(W, 82, '#c05a84', '#ff9ebc', 0),
  ], { lamps: [{ x: m - 42, up: 19, r: 24, k: 0.9 }, { x: m + 42, up: 19, r: 24, k: 0.9 }, { x: 326, up: 48, r: 30, k: 0.7 }, { x: m, up: 122, r: 36, k: 0.6 }] });
}

/** El regalo: hace años que nadie se anima a abrirlo. */
function regalo() {
  const W = 348;
  const m = 134;
  return casa(W, '#cfe8f8', 130, [
    mono(m, 110, 1.36, '#ffcf3a', 34, 0), ojos(m, 68, 28, 9.4, 32, 3), sonrisa(m, 57, 12, '#7a1818', 44, 1.9), cachetes(m, 56, 42, '#ff9a8a', 30, 3),
    alto(door(m, 34, 33, '#3f7fd0', { rise: 12, trim: CREMA, seed: 45041 }), 40), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 26, 8, CREMA, 45043 + i), 28)),
    liso(rect(m - 9, 78, m + 9, 104, 1), '#ffcf3a', 33, 45045, { bevel: 2, shine: 0.6 }), liso(rect(m - 70, 80, m + 70, 102, 4), '#f0503c', 28, 45046, { bevel: 5, cast: 7 }),
    liso(rect(m - 9, -4, m + 9, 82, 1), '#ffcf3a', 25, 45047, { bevel: 2, shine: 0.6 }), { d: rect(m - 63, -4, m + 63, 84, 4), color: (x, y) => (Math.hypot(mod(x - m + 9 * (Math.floor((H - y) / 18) % 2), 18) - 9, mod(H - y, 18) - 9) < 3 ? hex('#ffe8d8') : hex('#e8432f')), tall: 20, bevel: 6, skin: 0.4, shine: 0.3, cast: 8 },
    windowAt(316, 28, 32, 38, { trim: BLANCO, frame: '#2f62a8', arch: 10, seed: 45050 }), flowerBox(316, 18, 38, 45052, { flowers: [ROJO, '#ffcf3a'] }), papelitos([[20, 70], [42, 48], [230, 74], [250, 44], [276, 70], [282, 34]]),
    cierre(W, 80, '#3a6aa0', '#7ab8ec', 4),
  ], { lamps: [{ x: m - 42, up: 26, r: 24, k: 0.9 }, { x: m + 42, up: 26, r: 24, k: 0.9 }, { x: 316, up: 48, r: 30, k: 0.7 }] });
}

/** La piñata: una estrella que no guarda rencor. */
function pinata() {
  const W = 376;
  const m = 146;
  const tiras = (x, y) => { const r = Math.hypot(x - m, H - y - 60); return hex(FIESTA[Math.floor(mod(r + 2.4 * Math.sin(Math.atan2(H - y - 60, x - m) * 22), 60) / 10)]); };
  return casa(W, '#fff0c0', 131, [
    ojos(m, 74, 15, 8.4, 38, 6), sonrisa(m, 61, 9, '#8a2a4a', 44), cachetes(m, 62, 25, '#ff8a8a', 36, 6),
    alto(door(m, 32, 38, '#2f9a8a', { rise: 12, trim: CREMA, seed: 45061 }), 38),
    // Los flecos de las puntas.
    ...[[0.32, '#ff5a8a'], [Math.PI - 0.32, '#4fb8f0']].flatMap(([g, col], j) => { const [x, u] = polar(m, 60, 69, g); return [-6, 0, 6].map((d, i) => liso(curva([[x + d * 0.3, u - 2], [x + d + 2, u - 15], [x + d - 1, u - 28]], 1.9), i % 2 ? '#ffcf3a' : col, 17, 45063 + j * 3 + i, { bevel: 1.4, cast: 3 })); }),
    { d: f.star(m, 60, 71), color: tiras, tall: 22, bevel: 14, skin: 1.1, shine: 0.2, cast: 9 }, [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 78, 26, 9, '#ff9a3a', 45071 + i), 4)),
    windowAt(338, 26, 34, 40, { trim: BLANCO, frame: '#d8702a', arch: 11, seed: 45075 }), flowerBox(338, 16, 40, 45077, { flowers: ['#ff5a8a', '#a870f0'] }), papelitos([[20, 76], [28, 44], [262, 76], [284, 50], [300, 78], [276, 28]]),
    cierre(W, 84, '#c88a2a', '#ffd060', 8),
  ], { lamps: [{ x: m - 78, up: 26, r: 26, k: 0.9 }, { x: m + 78, up: 26, r: 26, k: 0.9 }, { x: 338, up: 46, r: 32, k: 0.7 }] });
}

/** El bonete: el elástico le aprieta un poco. */
function bonete() {
  const W = 340;
  const m = 128;
  const borde = (u) => 62 * (1 - (u - 4) / 128);
  return casa(W, '#d8f4dc', 131, [
    ...Array.from({ length: 9 }, (_, k) => liso(blob(...polar(m, 119, 8, (k * TAU) / 9), 5), k % 2 ? '#ffffff' : '#ffcf3a', 32, 45081 + k, { bevel: 3, cast: 3 })), liso(blob(m, 119, 8), '#ffe88a', 34, 45091, { bevel: 5 }),
    ojos(m, 73, 14, 8.4, 34, 9), sonrisa(m, 61, 9, '#1f5a8a', 34), cachetes(m, 62, 24, '#ff9ac0', 32, 9),
    alto(door(m, 36, 42, '#ff7a3a', { rise: 13, trim: CREMA, seed: 45093 }), 36), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 28, 7.4, CREMA, 45095 + i), 32)),
    liso(join(3, ...Array.from({ length: 9 }, (_, k) => blob(m - 64 + k * 16, 3, 10, 8))), '#ffffff', 27, 45097, { bevel: 5, cast: 6 }),
    { d: join(4, pts([m - borde(2), 0], [m + borde(2), 0], [m + 4, 118], [m - 4, 118])), color: (x, y) => { const k = Math.floor(mod(H - y + (x - m) * 0.6, 44) / 11); return hex(['#4fb0f0', '#ffd23f', '#4fb0f0', '#ff6a9a'][k]); }, tall: 22, bevel: 13, skin: 0.4, shine: 0.4, cast: 9 },
    ...globo(238, 62, 15, '#ff6a6a', 14, 0, 34), ...globo(262, 74, 14, '#ffcf3a', 11, 1, 46), windowAt(306, 28, 32, 38, { trim: BLANCO, frame: '#3a8a5a', arch: 10, seed: 45101 }), flowerBox(306, 18, 38, 45103, { flowers: ['#4fb8f0', BLANCO] }), papelitos([[18, 74], [34, 50], [204, 78], [208, 36]]),
    cierre(W, 86, '#3a8a5a', '#8adc96', 12),
  ], { lamps: [{ x: m - 36, up: 28, r: 22, k: 0.9 }, { x: m + 36, up: 28, r: 22, k: 0.9 }, { x: 306, up: 48, r: 30, k: 0.7 }] });
}

/** El perro de globos: no ladra, chilla. */
function perroGlobo() {
  const W = 392;
  const m = 170;
  const g = (d, tall, i, col = '#ff5a9a') => liso(d, col, tall, 45110 + i, { bevel: 9, shine: 0.9, cast: 7 });
  const brillo = (x, u, a = 3, b = 6) => pieza(blob(x, u, a, b), '#ffe4f0', 44, { shine: 1 });
  return casa(W, '#e0dcfc', 131, [
    // La cabeza, con el hocico para la izquierda.
    pieza(blob(m - 116, 88, 5, 4.4), NEGRO, 40, { shine: 1 }), ojos(m - 80, 100, 9, 7.6, 36, 12), sonrisa(m - 98, 80, 8, '#8a1f4a', 36), brillo(m - 104, 94, 5, 2.4),
    g(blob(m - 97, 88, 20, 12), 30, 0), g(blob(m - 74, 96, 19, 19), 25, 1), [[-86, 120], [-62, 120]].map(([x, u], i) => g(rod(m + x + 4, u - 12, m + x, u, 7), 20, 2 + i, '#ff7ab0')),
    g(rod(m - 66, 80, m - 58, 60, 9), 20, 5, '#ff7ab0'),
    // El cuerpo, con la puerta en la panza, las patas y la cola.
    alto(door(m, 38, 44, '#5a4ac0', { rise: 13, trim: CREMA, seed: 45120 }), 38), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 48, 7.6, CREMA, 45122 + i), 34)), brillo(m - 22, 74, 12, 3.4),
    g(blob(m, 54, 66, 28), 26, 6), g(rect(m - 26, -4, m + 26, 50, 8), 25, 7),
    ...[[-54, -62], [54, 62], [-42, -40], [42, 40]].flatMap(([a, b], i) => [g(rod(m + a, 40, m + b, 8, 10), i < 2 ? 22 : 17, 8 + i, i < 2 ? '#ff5a9a' : '#e84a88')]),
    g(rod(m + 64, 66, m + 82, 92, 6.4), 20, 13, '#ff7ab0'), g(blob(m + 86, 102, 9, 10), 22, 14), 
    windowAt(356, 26, 34, 40, { trim: BLANCO, frame: '#5a4a9a', arch: 11, seed: 45126 }), flowerBox(356, 16, 40, 45128, { flowers: ['#ffcf3a', '#ff7ab4'] }), papelitos([[20, 44], [36, 66], [280, 72], [300, 44], [316, 76], [288, 24]]),
    cierre(W, 86, '#5a4a9a', '#a898ec', 16),
  ], { lamps: [{ x: m - 36, up: 48, r: 24, k: 0.9 }, { x: m + 36, up: 48, r: 24, k: 0.9 }, { x: 356, up: 46, r: 32, k: 0.7 }] });
}

/** El oso: se lo regalaron a todo el barrio. */
function oso() {
  const W = 352;
  const m = 136;
  const [PELO, CLARO] = ['#c8864a', '#f4cc94'];
  const pelo = (d, tall, i, more = {}) => ({ d, color: (x, y) => mixColor(hex(PELO), hex('#a8682f'), 0.4 + 0.4 * Math.sin(x * 0.9 + 3 * Math.sin(y * 0.4)) * Math.sin(y * 0.8)), tall, bevel: 12, skin: 1.1, shine: 0.1, cast: 8, ...more, seed: 45130 + i });
  return casa(W, '#c8ecf0', 131, [
    pieza(blob(m, 88, 6.4, 4.6), NEGRO, 44, { shine: 1 }), pieza(curva([[m - 9, 76], [m - 4, 73.6], [m, 79], [m + 4, 73.6], [m + 9, 76]], 1.4), NEGRO, 42), liso(blob(m, 81, 18, 13), CLARO, 34, 45131, { bevel: 7 }),
    ojos(m, 99, 22, 7.6, 34, 15), cachetes(m, 82, 34, '#ff9a8a', 30, 15), mono(m, 60, 0.9, ROJO, 44, 20),
    pelo(blob(m, 91, 48, 33), 25, 0), ...[-1, 1].flatMap((d) => [liso(blob(m + d * 40, 117, 8), CLARO, 24, 45133 + d, { bevel: 4 }), pelo(blob(m + d * 40, 116, 14), 19, 1)]),
    alto(door(m, 36, 40, '#3f8fd0', { rise: 13, trim: CREMA, seed: 45136 }), 38), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 34, 34, 7.4, CREMA, 45138 + i), 34)),
    ...[-1, 1].flatMap((d) => [liso(blob(m + d * 68, 12, 10, 11), CLARO, 36, 45141 + d, { bevel: 5 }), pelo(blob(m + d * 68, 11, 18, 19), 28, 2), pelo(rod(m + d * 46, 54, m + d * 72, 40, 12), 24, 3)]), liso(blob(m, 26, 34, 34), CLARO, 27, 45144, { bevel: 8 }), pelo(blob(m, 28, 56, 44), 20, 4),
    windowAt(320, 28, 32, 38, { trim: BLANCO, frame: '#2f7a8a', arch: 10, seed: 45146 }), flowerBox(320, 18, 38, 45148, { flowers: [ROJO, BLANCO] }), papelitos([[18, 76], [30, 52], [240, 76], [262, 48], [284, 72], [252, 26]]),
    cierre(W, 82, '#3a7a88', '#78c8d4', 20),
  ], { lamps: [{ x: m - 34, up: 34, r: 24, k: 0.9 }, { x: m + 34, up: 34, r: 24, k: 0.9 }, { x: 320, up: 48, r: 30, k: 0.7 }] });
}

/** El muffin: recién salido del horno, en 1948. */
function muffin() {
  const W = 344;
  const m = 130;
  return casa(W, '#fbdcc8', 131, [
    vela(m, 108, 1.02, '#4fb8f0', 14, 5),
    ...[[-34, 78], [-18, 94], [6, 100], [26, 90], [40, 74], [-46, 66], [12, 82], [-6, 80]].map(([x, u], i) => pieza(rod(m + x - 3, u - 1.6, m + x + 3, u + 1.6, 1.5), FIESTA[i % 6], 34)),
    ojos(m, 64, 19, 9, 38, 18), sonrisa(m, 52, 11, '#7a3a1a', 42), cachetes(m, 50, 32, '#ff8a8a', 36, 18),
    liso(join(8, blob(m, 62, 62, 17), blob(m, 78, 50, 16), blob(m, 94, 34, 14), blob(m, 106, 15, 9)), '#ffb0d4', 24, 45151, { bevel: 12, shine: 0.4, cast: 9 }),
    alto(door(m, 34, 34, '#c0503a', { rise: 12, trim: CREMA, seed: 45153 }), 36), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 28, 7.6, CREMA, 45155 + i), 32)),
    { d: join(2, pts([m - 44, -4], [m + 44, -4], [m + 58, 56], [m - 58, 56])), color: (x, y) => mixColor(hex('#8ae0d0'), hex('#4ab0a4'), 0.5 + 0.5 * Math.sin(((x - m) / (44 + 14 * ((H - y) / 56))) * 34)), tall: 19, bevel: 6, skin: 0.4, shine: 0.3, cast: 8 },
    windowAt(312, 28, 32, 38, { trim: BLANCO, frame: '#a85a3a', arch: 10, seed: 45160 }), flowerBox(312, 18, 38, 45162, { flowers: ['#ff7ab4', '#ffcf3a'] }), papelitos([[20, 74], [36, 44], [226, 78], [246, 52], [274, 74], [238, 26]]),
    cierre(W, 82, '#a85a3a', '#f4a47c', 24),
  ], { lamps: [{ x: m - 36, up: 28, r: 22, k: 0.9 }, { x: m + 36, up: 28, r: 22, k: 0.9 }, { x: 312, up: 48, r: 30, k: 0.7 }, { x: m, up: 122, r: 30, k: 0.6 }] });
}

/** La caja sorpresa: avisa siempre, y siempre asusta. */
function cajaSorpresa() {
  const W = 368;
  const m = 148;
  const lado = (x, y) => { const k = Math.floor(mod(x - m + 14, 56) / 28); return k ? hex('#ffd23f') : hex('#4f9af0'); };
  return casa(W, '#f4d4f0', 131, [
    // El que salta, con su gorro de tres puntas.
    ...[[-40, 112, '#ffcf3a'], [40, 112, '#ffcf3a'], [0, 127, '#ffcf3a']].map(([x, u, col], i) => liso(blob(m + x, u - 2, 5), col, 34, 45171 + i, { bevel: 3, shine: 1 })), liso(join(2, pts([m - 22, 104], [m - 6, 112], [m - 42, 114]), pts([m - 14, 106], [m + 14, 106], [m, 126])), '#e8432f', 27, 45174, { bevel: 4, cast: 5 }), liso(pts([m + 22, 104], [m + 6, 112], [m + 42, 114]), '#3fa85a', 27, 45175, { bevel: 4, cast: 5 }),
    pieza(blob(m, 90, 5.4), ROJO, 44, { shine: 1 }), ojos(m, 97, 12, 7, 36, 21), sonrisa(m, 82, 10, '#8a2a2a', 38, 1.8), cachetes(m, 86, 20, '#ff9a9a', 34, 21), liso(blob(m, 91, 29, 20), '#ffe0c0', 26, 45177, { bevel: 10, cast: 6 }),
    // El resorte y las tapas abiertas.
    ...[62, 68, 74].map((u, i) => liso(blob(m, u, 22 - i * 2, 3.6), '#c4ccdc', 20 + i, 45179 + i, { bevel: 2, shine: 0.9, cast: 3 })), ...[-1, 1].map((d) => liso(pts([m + d * 60, 60], [m + d * 88, 78], [m + d * 84, 83], [m + d * 56, 65]), '#e8567a', 26, 45183 + d, { bevel: 3, cast: 6 })),
    alto(door(m, 38, 42, '#e8432f', { rise: 13, trim: CREMA, seed: 45186 }), 36), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 28, 8.4, CREMA, 45188 + i), 32)), liso(rect(m - 66, 55, m + 66, 64, 2), '#e8567a', 30, 45190, { bevel: 3, cast: 5 }), { d: rect(m - 62, -4, m + 62, 60, 3), color: lado, tall: 22, bevel: 5, skin: 0.4, shine: 0.3, cast: 8 },
    // La manivela.
    liso(blob(m + 92, 40, 5.6), ROJO, 26, 45192, { bevel: 3, shine: 1 }), liso(curva([[m + 60, 26], [m + 82, 26], [m + 82, 38], [m + 92, 38]], 2.6), '#a8b0c0', 20, 45193, { bevel: 2, shine: 0.8, cast: 4 }),
    windowAt(334, 28, 32, 38, { trim: BLANCO, frame: '#8a3f8a', arch: 10, seed: 45194 }), flowerBox(334, 18, 38, 45196, { flowers: ['#ffcf3a', '#4fb8f0'] }), papelitos([[20, 74], [40, 46], [262, 74], [284, 50], [300, 76], [274, 24]]),
    cierre(W, 84, '#8a4a8a', '#dc94d8', 28),
  ], { lamps: [{ x: m - 42, up: 28, r: 24, k: 0.9 }, { x: m + 42, up: 28, r: 24, k: 0.9 }, { x: 334, up: 48, r: 30, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];

/** Bonetes: talle cabeza y talle perro. */
const bonetes = () => local({
  ...BASE, w: 214, wall: '#ffe4b8', seed: 45400, name: 'BONETES', board: { bg: '#e8568a', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#ff8ab4', '#fffaf4'], front: '#7a2448', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, a, b, i) => [liso(blob(x, u + 25 * s, 3.2 * s), BLANCO, 23, 45401 + i, { bevel: 2 }), { d: join(1, pts([x - 10 * s, u + 1], [x + 10 * s, u + 1], [x, u + 25 * s])), color: (px, y) => (i % 2 ? hex(mod(H - y - u + (px - x) * 0.5, 8 * s) < 3.4 * s ? b : a) : hex(Math.hypot(mod(px - x + 4 * s, 8 * s) - 4 * s, mod(H - y - u, 8 * s) - 4 * s) < 1.8 * s ? b : a)), tall: 18, bevel: 3 * s, skin: 0.2, shine: 0.4, cast: 4 }, liso(rect(x - 11 * s, u, x + 11 * s, u + 2.6 * s, 1), b, 21, 45411 + i, { bevel: 1.2 })];
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => uno(X(k), u0 + 34, 0.8, FIESTA[i], [BLANCO, '#e8432f', '#ffcf3a', BLANCO][i], i)), [0.2, 0.5, 0.8].map((k, i) => uno(X(k), u0 + 4, 1.04, ['#8a5ac0', '#ff8a3a', '#3f8fd0'][i], ['#ffcf3a', BLANCO, '#ff9ac0'][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Piñatas: el palo se vende aparte. */
const pinatas = () => local({
  ...BASE, w: 226, wall: '#c8ecd8', seed: 45430, name: 'PIÑATAS', board: { bg: '#2f9a72', fg: '#ffffff', edge: '#ffe08a', cap: 12, lit: BLANCO }, stripes: ['#4fbc90', '#fffbf4'], front: '#14503a', back: '#f8fffb', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const flecos = (cx, cu, k = 0) => (x, y) => hex(FIESTA[Math.floor(mod(H - y - cu + 1.2 * Math.sin((x - cx) * 1.4) + k, 30) / 5)]);
    const carita = (x, u, s) => [...[-1, 1].map((d) => pieza(blob(x + d * 2.6 * s, u, 1 * s, 1.4 * s), NEGRO, 27)), pieza(curva([[x - 2 * s, u - 3 * s], [x, u - 4 * s], [x + 2 * s, u - 3 * s]], 0.6 * s), NEGRO, 27)];
    const hilo = (x, u) => pieza(rod(x, u, x, u0 + 63, 0.5), '#8a7a5a', 12);
    const una = (d, x, u, k) => ({ d, color: flecos(x, u, k), tall: 18, bevel: 4, skin: 0.8, cast: 4 });
    const burro = (x, u, s) => [pieza(blob(x - 13 * s, u + 19 * s, 0.9 * s), NEGRO, 27), una(join(1, rect(x - 9 * s, u + 7 * s, x + 11 * s, u + 16 * s, 3), ...[-7, -3, 5, 9].map((d) => rod(x + d * s, u + 1.4, x + d * s, u + 9 * s, 1.7 * s)), rod(x - 7 * s, u + 13 * s, x - 11 * s, u + 20 * s, 3 * s), rod(x - 11 * s, u + 19 * s, x - 17 * s, u + 17 * s, 2.7 * s), rod(x - 9 * s, u + 21 * s, x - 8 * s, u + 26 * s, 1.3 * s), rod(x - 12 * s, u + 22 * s, x - 12 * s, u + 26 * s, 1.3 * s)), x, u, 3)];
    return adentro([[0.15, 0], [0.5, 1], [0.85, 2]].map(([k, i]) => { const [x, u] = [X(k), u0 + 48]; const d = i === 0 ? f.star(x, u, 12) : i === 1 ? blob(x, u, 10.4, 9) : join(1, blob(x - 4.6, u + 3, 5.6), blob(x + 4.6, u + 3, 5.6), pts([x - 9.6, u + 1], [x + 9.6, u + 1], [x, u - 10])); return [carita(x, u + 1, 1), una(d, x, u, i * 7), hilo(x, u)]; }), burro(X(0.25), u0 + 4, 1.02), burro(X(0.76), u0 + 4, 1.02), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Velitas: hasta el 100, y después se repiten. */
const velitas = () => local({
  ...BASE, w: 208, wall: '#e0d8fa', seed: 45460, name: 'VELITAS', board: { bg: '#6a4ac0', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#8f70dc', '#fffbf4'], front: '#30206a', back: '#3a2c74',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const num = (x, u, n, col, i) => { const D = { 1: [[[-3, 11], [1, 15], [1, 0]]], 3: [[[-5, 13], [0, 15], [4, 11.4], [0, 8]], [[0, 8], [5, 4], [0, 0], [-5, 2]]], 7: [[[-5, 15], [5, 15], [-1, 0]]], 2: [[[-5, 11], [0, 15], [5, 11], [-5, 0], [6, 0]]] }[n]; return [liso(f.flame(x + (n === 1 ? 1 : 0), u + 21, 2.2, 5.6), '#ffb02a', 22, 45461 + i, { bevel: 1, lit: hex('#ffe88a') }), liso(join(0.6, ...D.map((p) => curva(p.map(([a, b]) => [x + a, u + 3 + b]), 2.5))), col, 19, 45471 + i, { bevel: 1.8, shine: 0.6, cast: 3 })]; };
    return adentro([1, 3, 7, 2].map((n, i) => num(X([0.13, 0.38, 0.62, 0.87][i]), u0 + 34, n, ['#ff6a9a', '#4fc0f0', '#ffcf3a', '#7ae06a'][i], i)), Array.from({ length: 9 }, (_, i) => vela(X(0.06 + i * 0.11), u0 + 4, 0.92 + 0.12 * (i % 3), FIESTA[i % 6], 18, 10 + i)), estantes(x0, x1, u0)); },
});
/** Cornetas: los vecinos firmaron una nota. */
const cornetas = () => local({
  ...BASE, w: 222, wall: '#c4e4fa', seed: 45490, name: 'CORNETAS', board: { bg: '#2a72c0', fg: '#ffffff', edge: '#ffcf3a', cap: 11.2, lit: BLANCO }, stripes: ['#4f94dc', '#fffbf4'], front: '#143a6a', back: '#f8fcff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const cono = (x, u, s, a, b, i) => [liso(blob(x, u + 26 * s, 9 * s, 3 * s), '#fff0c0', 21, 45491 + i, { bevel: 1.2 }), { d: join(1, pts([x - 9 * s, u + 26 * s], [x + 9 * s, u + 26 * s], [x + 1.4 * s, u + 4 * s], [x - 1.4 * s, u + 4 * s])), color: (px, y) => hex(mod(H - y + (px - x) * 0.6, 8) < 3.6 ? b : a), tall: 18, bevel: 3 * s, skin: 0.1, shine: 0.6, cast: 3 }, liso(rect(x - 2 * s, u, x + 2 * s, u + 5 * s, 0.8), '#ffcf3a', 20, 45501 + i, { bevel: 1 })];
    // El espantasuegras: el rulo de papel y la boquilla.
    const rulo = (x, u, col, i) => [liso(join(0.4, curva(Array.from({ length: 22 }, (_, k) => polar(x - 6, u + 9, 7.6 - k * 0.28, -Math.PI / 2 - k * 0.55)), 1.3), rod(x - 6, u + 1.6, x + 6, u + 1.6, 1.4)), col, 19, 45511 + i, { bevel: 1, shine: 0.5, cast: 3 }), liso(rect(x + 5, u, x + 14, u + 3.4, 1), BLANCO, 21, 45521 + i, { bevel: 1 })];
    return adentro([0.15, 0.4, 0.62, 0.86].map((k, i) => cono(X(k), u0 + 34, 0.94, FIESTA[i], [BLANCO, ROJO, BLANCO, '#ffcf3a'][i], i)), [0.18, 0.5, 0.82].map((k, i) => rulo(X(k), u0 + 5, ['#ff5a8a', '#4fae6a', '#ff8a3a'][i], i)), estantes(x0, x1, u0)); },
});
/** Guirnaldas: se venden por metro o por fiesta. */
const guirnaldas = () => local({
  ...BASE, w: 236, wall: '#f8d0dc', seed: 45540, name: 'GUIRNALDAS', board: { bg: '#d84a3a', fg: '#ffffff', edge: '#ffe08a', cap: 10, lit: BLANCO }, stripes: ['#ee7a6a', '#fffdf4'], front: '#6a1f18', back: '#fffaf2',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const tira = (u, sag, n, hace) => Array.from({ length: n }, (_, k) => { const t = (k + 0.5) / n; return hace(X(t), u - sag * 4 * t * (1 - t), k); }).concat(pieza(curva(Array.from({ length: 15 }, (_, k) => [X(k / 14), u - sag * 4 * (k / 14) * (1 - k / 14)]), 0.6), '#8a7a6a', 14));
    return adentro(tira(u0 + 60, 5, 9, (x, u, k) => liso(pts([x - 7, u], [x + 7, u], [x, u - 13]), FIESTA[k % 6], 18, 45541 + k, { bevel: 1.2, cast: 3 })), tira(u0 + 42, 5, 14, (x, u, k) => liso(ring(blob(x, u, 6.4, 5), blob(x, u, 3.6, 2.4)), FIESTA[(k * 2 + 1) % 6], 18 + (k % 2) * 2, 45551 + k, { bevel: 1.4, cast: 3 })), tira(u0 + 25, 4, 10, (x, u, k) => liso(k % 2 ? f.star(x, u - 2, 6) : blob(x, u - 2, 4.6), FIESTA[(k + 2) % 6], 18, 45567 + k, { bevel: 1.8, shine: 0.6, cast: 3 })), [0.14, 0.38, 0.62, 0.86].map((k, i) => [pieza(blob(X(k), u0 + 9, 2), '#fff4dc', 24), liso(blob(X(k), u0 + 9, 7, 5.6), FIESTA[i], 18, 45580 + i, { bevel: 2.4, shine: 0.5, cast: 3 })]), c.board(x0, x1, u0 + 3, '#8a5a34')); },
});
/** Sorpresitas: la bolsita que uno abre en el colectivo. */
const sorpresitas = () => local({
  ...BASE, w: 240, wall: '#d4f0c0', seed: 45600, name: 'SORPRESITAS', board: { bg: '#4a9a2f', fg: '#ffffff', edge: '#ffe08a', cap: 9.4, lit: BLANCO }, stripes: ['#74bc58', '#fffdf4'], front: '#23500f', back: '#fbfff4', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const bolsa = (x, u, s, col, i) => [pieza(f.star(x, u + 9 * s, 4 * s), BLANCO, 23), liso(rect(x - 5 * s, u + 17 * s, x + 5 * s, u + 19.4 * s, 1), '#ffcf3a', 23, 45601 + i, { bevel: 1 }), liso(join(1.4 * s, blob(x, u + 8 * s, 9 * s, 8 * s), rect(x - 7 * s, u, x + 7 * s, u + 5 * s, 2), pts([x - 4 * s, u + 16 * s], [x + 4 * s, u + 16 * s], [x + 7 * s, u + 25 * s], [x, u + 23 * s], [x - 7 * s, u + 25 * s])), col, 18, 45611 + i, { bevel: 3 * s, shine: 0.5, cast: 4 })];
    const caja = (x, u, s, a, b, i) => [mono(x, u + 17 * s, 0.42 * s, b, 24, 40 + i), liso(rect(x - 1.6 * s, u, x + 1.6 * s, u + 17 * s, 0.4), b, 22, 45621 + i, { bevel: 1 }), liso(rect(x - 10 * s, u, x + 10 * s, u + 16 * s, 1.4), a, 18, 45631 + i, { bevel: 2, cast: 4 })];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => bolsa(X(k), u0 + 34, 0.94, FIESTA[i], i)), caja(X(0.17), u0 + 4, 1, '#4fb8f0', '#ffcf3a', 0), bolsa(X(0.5), u0 + 4, 1, '#a870f0', 5), caja(X(0.83), u0 + 4, 1, '#ff6a6a', BLANCO, 1), estantes(x0, x1, u0)); },
});
/** Confites: los plateados son los que rompen muelas. */
const confites = () => local({
  ...BASE, w: 210, wall: '#fcd8c4', seed: 45650, name: 'CONFITES', board: { bg: '#e07a2a', fg: '#ffffff', edge: '#fff0c0', cap: 11.8, lit: BLANCO }, stripes: ['#f49a50', '#fffaf0'], front: '#743a0f', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const frasco = (x, u, s, cols, tapa, i) => [liso(rect(x - 7 * s, u + 19 * s, x + 7 * s, u + 23 * s, 1.4), tapa, 23, 45651 + i, { bevel: 1.4, shine: 0.5 }), pieza(rod(x - 6 * s, u + 5 * s, x - 6 * s, u + 15 * s, 0.8 * s), BLANCO, 25, { shine: 1 }), ...Array.from({ length: 17 }, (_, k) => { const f0 = Math.floor(k / 4); return pieza(blob(x + (mod(k, 4) - 1.5 + (f0 % 2 ? 0.25 : -0.25)) * 3.9 * s, u + (2.6 + f0 * 3.5) * s, 2.1 * s, 1.8 * s), cols[(k * 7 + f0) % cols.length], 21, { shine: 0.8 }); }), liso(rect(x - 9 * s, u, x + 9 * s, u + 20 * s, 3), '#dff2f8', 16, 45661 + i, { bevel: 2, shine: 1, cast: 4 })];
    return adentro([0.16, 0.5, 0.84].map((k, i) => frasco(X(k), u0 + 34, 1, [['#ff6a9a', '#ffd0e0', BLANCO], ['#c4ccd8', '#e8ecf4', '#a8b0c0'], ['#8a4a24', '#6a3418', '#a86238']][i], FIESTA[i], i)), [0.25, 0.74].map((k, i) => frasco(X(k), u0 + 4, 1.12, [FIESTA, ['#6fd05a', '#ffcf3a', '#4fb8f0']][i], ['#8a5ac0', ROJO][i], i + 3)), estantes(x0, x1, u0)); },
});

// ================================================================== paredones

/** El cumple de la cuadra: la torta en el medio, y todos esperando que corten. */
function paredonCumple() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 45701 + i));
  const nene = (x, u, piel, pelo, ropa, gorro, i) => [...[-1, 1].map((d) => P(blob(x + d * 4, u + 1, 1.3, 1.8), NEGRO, 1)), P(curva([[x - 3.6, u - 4], [x, u - 6], [x + 3.6, u - 4]], 0.9), NEGRO, 1), P(blob(x, u + 26, 2.6), BLANCO, 1), P(pts([x - 8, u + 8], [x + 8, u + 8], [x, u + 26]), gorro, 2), P(blob(x, u, 10, 10.4), piel, 3), P(blob(x, u + 3, 12, 10.6), pelo, 4), P(join(3, rect(x - 9, 12, x + 9, u - 8, 5), rod(x - 8, u - 14, x - 16, u - 4 + 3 * (i % 2), 2.6), rod(x + 8, u - 14, x + 16, u - 4, 2.6)), ropa, 5)];
  return casa(W, '#ffe0a8', top, [
    ...[-14, 0, 14].flatMap((d, i) => [P(f.flame(142 + d, 73, 2.4, 6), '#ffb02a', 1), P(rect(140.4 + d, 62, 143.6 + d, 73, 0.4), FIESTA[i + 2], 2)]), P(join(1, rect(118, 56, 166, 63, 3), ...[122, 132, 142, 152, 162].map((x, i) => rod(x, 58, x, 51 - (i % 2) * 4, 3))), '#fffaf0', 3), P(rect(119, 40, 165, 60, 3), '#ff8ab8', 4), P(rect(108, 22, 176, 42, 3), '#a86a3a', 5), P(join(1, rect(107, 37, 177, 43, 2), ...[112, 124, 136, 148, 160, 172].map((x, i) => rod(x, 39, x, 33 - (i % 2) * 3, 3))), '#fffaf0', 4), 
    P(rect(66, 14, 218, 23, 2), BLANCO, 6), P(rect(72, -3, 212, 16, 1), '#4fb0e8', 7),
    nene(38, 48, '#f4c8a0', '#6a3a1c', '#e8567a', '#ffcf3a', 0), nene(86, 46, '#a86a44', '#2a1a14', '#6fc85a', '#ff6a3a', 1), nene(198, 46, '#f8d4b4', '#e0a030', '#8a5ac0', '#4fb8f0', 2), nene(246, 48, '#c8885a', '#3a2018', '#ff8a3a', '#e8568a', 3),
    ...Array.from({ length: 13 }, (_, k) => { const x = 11 + k * 22; const u = 91 - 7 * Math.sin(((k % 4.33) / 4.33) * Math.PI); return P(pts([x - 7, u], [x + 7, u], [x, u - 11]), FIESTA[k % 6], 8); }),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 45721, { cast: 4 }), wall(0, W, top, '#ffc86a', { seed: 45723, rough: 0.8 }),
  ]);
}
/** Los animales que agarraron demasiados globos. */
function paredonVuelo() {
  const W = 276;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 45731 + i));
  const ojitos = (x, u, d = 3) => [-1, 1].map((k) => P(blob(x + k * d, u, 1.2, 1.7), NEGRO, 1));
  const racimo = (x, u, desde, n) => Array.from({ length: n }, (_, k) => { const a = (k - (n - 1) / 2) * 11; const gu = u - Math.abs(a) * 0.32; return [P(blob(x + a - 2, gu + 3, 1.4, 2.2), BLANCO, 1), P(blob(x + a, gu, 7, 8), FIESTA[(k * 2 + Math.round(x)) % 6], 2 + (k % 2)), P(rod(x + a, gu - 8, x, desde, 0.5), '#5a4a6a', 9)]; });
  return casa(W, '#b8e0f8', top, [
    // El gato, el elefante, el hornero y la vaca.
    ojitos(48, 41), P(blob(48, 38, 1.4, 1), '#ff8aa0', 1), P(join(0.6, blob(48, 40, 9.6, 8), pts([39, 42], [45, 47], [40, 53]), pts([57, 42], [51, 47], [56, 53])), '#ff9a4a', 3), P(join(2, blob(48, 25, 8, 9), rod(44, 18, 42, 11, 2.2), rod(52, 18, 54, 11, 2.2), rod(54, 22, 65, 27, 1.8)), '#f08a3a', 5), racimo(48, 78, 48, 3),
    ojitos(128, 42, 5), P(curva([[128, 38], [127, 30], [132, 25], [137, 27]], 2.8), '#8aa4c4', 2), P(blob(128, 41, 11, 10), '#9ab4d4', 3), ...[-1, 1].map((d) => P(blob(128 + d * 14, 42, 8.6, 10), '#b8cce4', 4)), P(join(3, blob(128, 24, 14, 11), rod(119, 17, 118, 8, 4), rod(137, 17, 138, 8, 4)), '#8aa4c4', 5), racimo(128, 77, 50, 6),
    ojitos(196, 36, 2.6), P(pts([188, 33], [181, 31], [188, 29.6]), '#ffb02a', 2), P(join(2, blob(196, 34, 7.4), blob(198, 24, 8.6, 7.4), pts([204, 24], [216, 18], [206, 17])), '#b06a3a', 4), P(join(0, rod(195, 18, 194, 11, 0.9), rod(200, 18, 200, 11, 0.9)), '#e08a2a', 5), racimo(196, 72, 42, 1),
    ojitos(244, 45), P(blob(244, 38, 6.4, 4.4), '#ffb8c4', 2), P(blob(244, 42, 9, 9), BLANCO, 3), ...[-1, 1].map((d) => P(blob(244 + d * 11, 46, 4.4, 2.6), '#3a3038', 4)), ...[[238, 26, 4], [250, 22, 3.6]].map(([x, u, r]) => P(blob(x, u, r), '#3a3038', 4)), P(join(3, blob(244, 25, 12, 10), rod(236, 18, 235, 9, 2.8), rod(252, 18, 253, 9, 2.8)), BLANCO, 5), racimo(244, 78, 50, 4),
    ...[[16, 66], [90, 60], [168, 30], [216, 56], [12, 20], [266, 14]].map(([x, u]) => P(join(3, blob(x, u, 9, 4.4), blob(x + 5, u + 3, 5.6, 4)), '#eaf6ff', 12)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 45751, { cast: 4 }), wall(0, W, top, '#74c0ec', { seed: 45753, rough: 0.8 }),
  ]);
}
/** El paredón de las buganvillas, que acá les dicen santa ritas, con lugar para una cartelera. */
function paredonBuganvillas() {
  const W = 208;
  const flores = ['#e83a9a', '#ff6ab8', '#c82a8a'];
  return casa(W, '#f4dcc0', 100, [
    ...[[12, 45761], [196, 45763]].map(([x, s]) => copa(x, 18, 18, 38, s, { size: 4, flowers: flores, blooms: 26 })), copa(56, 102, 46, 8, 45765, { size: 3, flowers: flores, blooms: 32 }), copa(154, 102, 46, 8, 45767, { size: 3, flowers: flores, blooms: 32 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 45769, cast: 4 }),
    { ...plinth(0, W, 8, '#a8683a', { seed: 45771 }), soft: true }, brickWall(0, W, 100, { seed: 45773, colors: ['#f0c48a', '#f8d49c', '#e4b478'], mortar: '#fff4e0' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Pizzetas: las primeras que se terminan en cualquier cumpleaños. */
const esquinaPizzetas = () => esquina({
  side: 'left', wall: '#ffe0b0', trim: '#ffffff', front: '#7a2418', name: 'PIZZETAS', board: { bg: '#d83a2a', fg: '#ffffff', edge: '#ffe08a', cap: 11.4, lit: BLANCO }, stripes: ['#4fae5a', '#fffdf4'], back: '#fffaf0', lit: '#ffeab0', seed: 45780,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 45781 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, r, i) => [...[[-0.4, 0.2], [0.36, 0.34], [0.08, -0.4], [0.5, -0.24], [-0.36, -0.42]].map(([a, b], k) => pieza(blob(x + a * r, u + r + b * r, r * (k % 2 ? 0.13 : 0.2)), k % 2 ? '#3f7a2c' : i % 2 ? '#c8382a' : '#4a3a4a', 26, { shine: 0.6 })), liso(blob(x, u + r, r * 0.76), i % 2 ? '#ffe28a' : '#fff0b8', 23, 45783 + i, { bevel: 1.6, skin: 0.9 }), pieza(blob(x, u + r, r * 0.86), '#d8402a', 21), liso(blob(x, u + r, r), '#e8b060', 18, 45793 + i, { bevel: r * 0.24, skin: 0.6, cast: 3 })];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => uno(X(k), u0 + 35, 10, i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5, 12.6, i + 5)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Postres: en copa, con cucharita larga. */
const esquinaPostres = () => esquina({
  side: 'right', wall: '#d8dcfc', trim: '#ffffff', front: '#3a2a74', name: 'POSTRES', board: { bg: '#7a52c8', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#ff8ab4', '#ffffff'], back: '#fffaff', lit: '#ffeab8', seed: 45810,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 45811, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const copita = (x, u, s, a, b, i) => [liso(blob(x, u + 24.6 * s, 2 * s), ROJO, 26, 45813 + i, { bevel: 1.4, shine: 1 }), liso(join(1.4 * s, blob(x, u + 18.4 * s, 7 * s, 3.4 * s), blob(x, u + 21.4 * s, 4 * s, 2.8 * s)), '#fffaf0', 23, 45823 + i, { bevel: 2 }), { d: pts([x - 8.6 * s, u + 18 * s], [x + 8.6 * s, u + 18 * s], [x + 4 * s, u + 6 * s], [x - 4 * s, u + 6 * s]), color: (px, y) => hex(mod(H - y - u - 6 * s, 6 * s) < 3 * s ? a : b), tall: 20, bevel: 2, skin: 0.1, shine: 0.9, cast: 3 }, liso(join(0.6, rod(x, u + 2 * s, x, u + 7 * s, 1.2 * s), rect(x - 5 * s, u, x + 5 * s, u + 2 * s, 0.8)), '#cfe4f0', 18, 45833 + i, { bevel: 1, shine: 1 })];
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => copita(X(k), u0 + 35, 0.94, ['#8a4a24', '#ff8ab4', '#ffcf5a', '#8ad05a'][i], ['#f4d8a8', '#fff0f4', '#fff4d4', '#f0fad8'][i], i)), [0.18, 0.5, 0.82].map((k, i) => copita(X(k), u0 + 5, 1.08, ['#e8567a', '#6a3418', '#ff9a3a'][i], ['#fff0f0', '#e8b060', '#fff4d8'][i], i + 5)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const RITA = {
  'casa-torta': torta,
  'casa-regalo': regalo,
  'casa-pinata': pinata,
  'casa-bonete': bonete,
  'casa-perro-globo': perroGlobo,
  'casa-oso': oso,
  'casa-muffin': muffin,
  'casa-sorpresa': cajaSorpresa,
  bonetes,
  pinatas,
  velitas,
  cornetas,
  guirnaldas,
  sorpresitas,
  confites,
  'paredon-cumple': paredonCumple,
  'paredon-animales-globo': paredonVuelo,
  'paredon-buganvillas': paredonBuganvillas,
  'esquina-pizzetas': esquinaPizzetas,
  'esquina-postres': esquinaPostres,
};
