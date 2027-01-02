// Las casas de Villa Luro, el barrio de los superhéroes: el antifaz, el rayo, el puño, la capa, la cabina, el ¡PAF!, la guarida
// y el superperro; los negocios para héroes, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado.
import { both, cut, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, molding, plinth, rect, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, ORO, PLATA] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a', '#c8d0dc'];
const COLORES = ['#e8432f', '#3f7ae0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 68000 + i }), flowerBox(x, 18, 38, 68002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 68050 + i, ...more });
const fiesta = (x0, x1, u, i) => blando(banderines(x0, u, x1, u, Math.round((x1 - x0) / 15), i, 5));
const puerta = (x, w, h, col, i, tall, trim = CREMA) => alto(door(x, w, h, col, { rise: Math.round(w * 0.35), trim, seed: 68080 + i }), tall);
const redondas = (m, d, u, i, tall, r = 8.4, trim = CREMA) => [-1, 1].map((k, j) => alto(ojoDeBuey(m + k * d, u, r, trim, 68090 + i * 2 + j), tall));
/** Un aro de radio r y grosor w. */
const aro = (x, u, r, w) => cut(blob(x, u, r + w / 2), blob(x, u, r - w / 2));
const mezcla = (a, b, fn) => (x, y) => mixColor(hex(a), hex(b), 0.5 + 0.5 * fn(x, y));
/** Una explosión de historieta: `n` puntas, de r a r1. */
const estallido = (x, u, rx, ry, n, k = 0.74, giro = 0.1) => pts(...Array.from({ length: n * 2 }, (_, i) => { const a = giro - (i * TAU) / (n * 2); const q = i % 2 ? k : 1 + 0.08 * Math.sin(i * 2.3); return [x + rx * q * Math.cos(a), u + ry * q * Math.sin(a)]; }));
const relampago = (x, u, s) => pts([x + 3 * s, u + 16 * s], [x - 8 * s, u - 2 * s], [x - 1 * s, u - 2 * s], [x - 4 * s, u - 16 * s], [x + 8 * s, u + 3 * s], [x + 1.4 * s, u + 3 * s], [x + 9 * s, u + 16 * s]);
/** Un cielo de estallidos chiquitos para la pared de al lado. */
const chispa = (x, u, s, col, i) => blando([liso(estallido(x, u, 5 * s, 5 * s, 7, 0.5), BLANCO, 24, 68140 + i * 2, { bevel: 1 }), liso(estallido(x, u, 11 * s, 11 * s, 9, 0.62), col, 20, 68141 + i * 2, { bevel: 1.6 })]);
/** Los ojos blancos de quien lleva antifaz. */
const miradas = (m, u, d, rx, ry, tall, i) => [-1, 1].map((k, j) => [pieza(blob(m + k * d - 1.6, u + ry * 0.3, rx * 0.16, ry * 0.2), BLANCO, tall + 8), pieza(blob(m + k * d, u - 0.6, rx * 0.44, ry * 0.58), NEGRO, tall + 6), liso(blob(m + k * d, u, rx, ry), BLANCO, tall, 68160 + i * 2 + j, { bevel: 3, shine: 0.8 })]);

// ================================================================== casas

/** El antifaz: nadie sabe quién vive acá. El cartero, sí. */
function antifaz() {
  const W = 392;
  const m = 156;
  return casa(W, '#fce8c0', 131, [
    puerta(m, 32, 34, '#3fa87a', 0, 62), redondas(m, 44, 32, 0, 58, 7.4), sonrisa(m, 54, 13, '#8a2a1a', 60), cachetes(m, 53, 44, '#ff9a8a', 56, 0), liso(blob(m, 64, 8, 6.6), '#f0b088', 64, 68170, { bevel: 5 }),
    miradas(m, 82, 27, 15, 11, 58, 0),
    grande(join(8, blob(m - 30, 83, 33, 20), blob(m + 30, 83, 33, 20), rect(m - 20, 76, m + 20, 92, 6)), mezcla('#c8203a', '#e8435a', (x, y) => Math.sin((x - y) * 0.06)), 50, 1, { bevel: 6, shine: 0.8 }),
    // El moño, que asoma por el costado.
    grande(pts([m + 66, 88], [m + 100, 104], [m + 96, 86]), '#e8435a', 34, 2, { bevel: 4 }), grande(pts([m + 66, 84], [m + 104, 78], [m + 92, 62]), '#c8203a', 32, 3, { bevel: 4 }),
    grande(both(blob(m, 88, 74, 44), rect(m - 80, 100, m + 80, 134, 0)), mezcla('#5a3018', '#7a4826', (x) => Math.sin(x * 0.3)), 48, 4, { bevel: 8 }), grande(join(14, blob(m, 74, 72, 56), rect(m - 66, -4, m + 66, 50, 20)), mezcla('#f4c49a', '#f8d4b0', (x, y) => Math.sin((x + y) * 0.05)), 40, 5, { bevel: 12 }),
    chispa(276, 96, 0.9, '#ffcf3a', 0), ventana(352, '#b0602a', ['#e8432f', BLANCO], 0), fiesta(298, 330, 114, 0), fiesta(4, 74, 118, 2), cierre(W, 82, '#b8803a', '#fcd89a', 0),
  ], luces([[m - 44, 32], [m + 44, 32]], 352));
}

/** El rayo: no hace falta tocar el timbre. */
function rayo() {
  const W = 398;
  const m = 152;
  return casa(W, '#c8d8fc', 131, [
    puerta(m - 14, 30, 28, '#e8432f', 1, 62), ojos(m + 2, 78, 16, 9, 62, 3), sonrisa(m + 2, 62, 12, '#8a4a0a', 60), cachetes(m + 2, 66, 31, '#ff9a5a', 58, 3), redondas(m + 20, 0, 108, 1, 58, 7.6).slice(0, 1),
    grande(pts([m - 20, 131], [m + 66, 131], [m + 36, 86], [m + 74, 86], [m + 18, -4], [m - 62, -4], [m - 30, 44], [m - 68, 44]), mezcla('#ffc81e', '#ffe45a', (x, y) => Math.sin(y * 0.07)), 46, 10, { bevel: 9, shine: 0.9 }),
    grande(pts([m - 34, 131], [m + 82, 131], [m + 56, 98], [m + 94, 98], [m + 30, -4], [m - 78, -4], [m - 46, 34], [m - 88, 34]), '#ff8a2a', 36, 11, { bevel: 6, shine: 0.7 }),
    // La nube que lo soltó, y otra que mira.
    grande(join(8, blob(m - 74, 112, 26, 14), blob(m - 52, 120, 24, 13), blob(m - 92, 120, 18, 10)), '#f4f8ff', 50, 12, { bevel: 8 }), grande(join(8, blob(m + 104, 110, 26, 13), blob(m + 84, 118, 20, 12), blob(m + 122, 118, 16, 9)), '#f4f8ff', 50, 13, { bevel: 8 }), ojos(m + 102, 113, 7, 3.6, 60, 6), sonrisa(m + 102, 106.4, 5, NEGRO, 60),
    chispa(60, 70, 0.7, '#fff0a0', 1), chispa(262, 66, 0.9, '#8ad8ff', 2), ventana(356, '#3a5ab0', [ORO, BLANCO], 4), fiesta(296, 334, 112, 1), cierre(W, 82, '#4a60a8', '#a8bcf4', 4),
  ], luces([[m + 20, 108]], 356));
}

/** El puño: choca los cinco con los que pasan. */
function puno() {
  const W = 404;
  const m = 154;
  const dedo = (k) => grande(rect(m - 64 + k * 32, 66, m - 34 + k * 32, 120 - Math.abs(k - 1.4) * 5, 13), mezcla('#e03a2a', '#f4604a', (x, y) => Math.sin((x - y) * 0.07)), 46 - Math.abs(k - 1.5), 20 + k, { bevel: 11, shine: 0.8 });
  return casa(W, '#d0f4e0', 131, [
    puerta(m, 32, 20, '#ffcf3a', 2, 62), ojos(m, 61, 17, 8.6, 68, 9), sonrisa(m, 46, 11, '#6a0c08', 66), cachetes(m, 50, 33, '#ff9a8a', 62, 9),
    // El pulgar cruza por delante de los cuatro dedos.
    grande(join(8, rod(m - 62, 66, m + 20, 80, 12), blob(m + 20, 80, 13, 12)), mezcla('#e03a2a', '#f4604a', (x, y) => Math.sin((x + y) * 0.05)), 56, 24, { bevel: 10, shine: 0.8 }), [0, 1, 2, 3].map(dedo), grande(join(14, rect(m - 66, 24, m + 64, 80, 20)), '#e8432f', 44, 25, { bevel: 11, shine: 0.7 }),
    [-44, 44].map((d, i) => liso(f.star(m + d, 15, 7), BLANCO, 58, 68180 + i, { bevel: 2 })), grande(rect(m - 60, -4, m + 60, 30, 5), mezcla('#ffc83a', '#ffe06a', (x) => Math.sin(x * 0.2)), 50, 26, { bevel: 7, shine: 0.8 }),
    grande(estallido(m, 62, 104, 76, 13, 0.82), '#8ae0c0', 24, 27, { bevel: 4 }), chispa(282, 92, 0.9, '#ffcf3a', 3), ventana(362, '#2f8a5a', ['#ff8a3a', BLANCO], 8), fiesta(304, 340, 112, 2), cierre(W, 82, '#3a8a60', '#a4e4c0', 8),
  ], luces([[m, 18, 30]], 362));
}

/** La capa: se cuelga sola cuando llega el dueño. */
function capaCasa() {
  const W = 402;
  const m = 158;
  const paño = join(6, pts([m - 40, 116], [m + 40, 116], [m + 92, 4], [m - 92, 4]), blob(m - 74, 10, 20, 12), blob(m - 26, 8, 24, 12), blob(m + 26, 8, 24, 12), blob(m + 74, 10, 20, 12));
  return casa(W, '#fcdce8', 131, [
    puerta(m, 34, 38, '#ffcf3a', 3, 62), redondas(m, 44, 30, 2, 58, 8), ojos(m, 80, 16, 9, 60, 12), sonrisa(m, 64, 12, BLANCO, 58), cachetes(m, 68, 31, '#ff8ab4', 56, 12),
    // El cuello, con el broche.
    grande(blob(m, 114, 9), ORO, 60, 30, { bevel: 4, shine: 1 }), [-1, 1].map((d, i) => grande(pts([m + d * 4, 112], [m + d * 46, 131], [m + d * 40, 108]), '#8a4af0', 54, 31 + i, { bevel: 4, shine: 0.7 })),
    // Los pliegues, el ribete y la tela.
    ...[-64, -36, 36, 64].map((d, k) => pieza(both(rod(m + d * 0.44, 112, m + d * 1.1, 2, 1.1), paño), '#5a2ac0', 48 + (k % 2))), grande(both(paño, rect(m - 110, -6, m + 110, 10, 0)), ORO, 48, 33, { bevel: 4, shine: 0.8 }), grande(paño, mezcla('#7038d8', '#9a62f4', (x, y) => Math.sin((x - m) * 0.14)), 42, 34, { bevel: 10, shine: 0.7 }),
    [-1, 1].map((d, i) => chispa(m + d * 84, 96, 0.9, i ? '#8ad8ff' : '#ffcf3a', 4 + i)), ventana(362, '#b04a7a', ['#a870f0', BLANCO], 12), fiesta(284, 338, 112, 3), cierre(W, 82, '#a84a78', '#fcb0cc', 12),
  ], luces([[m - 44, 30], [m + 44, 30]], 362));
}

/** La cabina: entra un vecino cualquiera, sale otro. */
function cabina() {
  const W = 386;
  const m = 150;
  return casa(W, '#d4ecfc', 131, [
    // La puerta vidriada, con medio cambio de ropa adentro.
    puerta(m, 36, 44, '#3f7ae0', 4, 66), ojos(m, 84, 16, 9, 64, 15), sonrisa(m, 68, 12, BLANCO, 62), cachetes(m, 72, 32, '#ff8a7a', 60, 15),
    [-1, 1].map((d, i) => [0, 1, 2].map((k) => grande(rect(m + d * 42 - 11, 10 + k * 28, m + d * 42 + 11, 32 + k * 28, 3), '#b8ecff', 54, 40 + i * 3 + k, { bevel: 3, shine: 1, cast: 3 }))),
    ...[-30, -10, 10, 30].map((d, k) => liso(f.star(m + d, 110, 5.4), ['#e8432f', '#3f7ae0', '#3fa87a', '#a870f0'][k], 66, 68186 + k, { bevel: 1.6 })), grande(rect(m - 52, 103, m + 52, 117, 4), '#fff8ea', 56, 46, { bevel: 4 }),
    grande(rect(m - 62, -4, m + 62, 121, 6), mezcla('#c81e2a', '#e8404a', (x, y) => Math.sin(y * 0.05)), 42, 47, { bevel: 8, shine: 0.8 }), grande(rect(m - 70, 119, m + 70, 131, 5), '#a81420', 48, 48, { bevel: 5, shine: 0.8 }), grande(rect(m - 70, -4, m + 70, 7, 3), '#a81420', 46, 49, { bevel: 4 }),
    // El traje de oficina, apurado en el perchero.
    blando([liso(pts([236, 74], [262, 74], [258, 26], [240, 26]), '#5a6a8a', 28, 68190, { bevel: 4 }), liso(pts([247, 72], [251, 72], [253, 44], [249, 38], [245, 44]), '#e8432f', 34, 68191, { bevel: 1.4 }), liso(rod(249, -2, 249, 88, 1.6), '#8a5a34', 22, 68192, { bevel: 1 }), liso(rod(238, 80, 260, 80, 1.6), '#8a5a34', 24, 68193, { bevel: 1 }), liso(join(3, blob(249, 92, 12, 3), blob(249, 97, 7, 6)), '#4a5470', 30, 68194, { bevel: 2.4 })]),
    chispa(56, 92, 0.9, '#ffcf3a', 6), ventana(346, '#2f6ab0', ['#ff5a8a', ORO], 16), fiesta(276, 324, 112, 4), cierre(W, 82, '#3a6a98', '#a4cff0', 16),
  ], luces([[m - 42, 50, 30], [m + 42, 50, 30]], 346));
}

/** El ¡PAF!: se cayó la maceta y quedó así. */
function paf() {
  const W = 410;
  const m = 164;
  const letra = (hace, x, i) => [liso(hace(x), '#e8432f', 64, 68200 + i * 2, { bevel: 2.4, shine: 0.8, cast: 4 }), liso(hace(x + 2.6), NEGRO, 56, 68201 + i * 2, { bevel: 1 })];
  const A = (x) => cut(pts([x - 13, 78], [x - 4, 112], [x + 5, 112], [x + 14, 78], [x + 6, 78], [x + 4, 85], [x - 3, 85], [x - 5, 78]), pts([x - 1.6, 92], [x + 0.6, 101], [x + 2.6, 92]));
  const P = (x) => cut(join(0, rect(x - 11, 78, x - 2, 112, 1), blob(x, 101, 12, 11)), blob(x + 2, 101, 4, 3.6));
  const F = (x) => join(0, rect(x - 10, 78, x - 1, 112, 1), rect(x - 10, 103, x + 13, 112, 1), rect(x - 10, 90, x + 9, 98, 1));
  const I = (x, d) => (d ? join(0, pts([x - 4, 112], [x + 5, 112], [x + 3, 89], [x - 2, 89]), blob(x + 0.5, 82, 4)) : join(0, pts([x - 3, 98], [x + 2, 98], [x + 5, 75], [x - 4, 75]), blob(x, 106, 4)));
  return casa(W, '#d8d0fc', 131, [
    puerta(m, 32, 34, '#3f7ae0', 5, 62), ojos(m, 60, 17, 8.6, 60, 18), sonrisa(m, 46, 11, '#a82a1a', 62), cachetes(m, 49, 34, '#ff8a5a', 58, 18), redondas(m, 54, 34, 3, 58, 8),
    letra((x) => I(x, 0), m - 56, 0), letra(P, m - 32, 1), letra(A, m, 2), letra(F, m + 30, 3), letra((x) => I(x, 1), m + 58, 4),
    grande(estallido(m, 62, 104, 74, 12, 0.84), mezcla('#ffdc3a', '#fff07a', (x, y) => Math.sin((x - y) * 0.05)), 42, 50, { bevel: 6, shine: 0.7 }), grande(estallido(m, 62, 130, 96, 14, 0.8, 0.3), '#ff7a2a', 32, 51, { bevel: 6 }), grande(estallido(m, 62, 150, 116, 16, 0.8, 0.2), '#e8305a', 22, 52, { bevel: 5 }),
    ventana(372, '#5a4ab0', [ORO, BLANCO], 20), fiesta(322, 352, 114, 5), cierre(W, 82, '#5a50a8', '#bcb2f4', 20),
  ], luces([[m - 54, 34], [m + 54, 34]], 372));
}

/** La guarida: secretísima. La flecha la puso la municipalidad. */
function guarida() {
  const W = 396;
  const m = 162;
  const piedra = (x, u, rx, ry, i, k = 0) => grande(blob(x, u, rx, ry), mezcla(['#5a6a9a', '#6a7aac', '#4e5c8a'][i % 3], '#8494c4', (a, b) => Math.sin((a + b) * 0.08 + i)), 38 + k, 60 + i, { bevel: 10 });
  return casa(W, '#e8dcf8', 131, [
    // La boca de la cueva, con la puerta de acero.
    puerta(m, 34, 36, '#8a96b0', 6, 62, ORO), ojos(m, 79, 19, 10, 62, 21), sonrisa(m, 63, 13, BLANCO, 64), cachetes(m, 67, 36, '#a88af0', 58, 21),
    grande(blob(m, 34, 62, 66), mezcla('#2a2450', '#3a3468', (x, y) => Math.sin(y * 0.06)), 46, 59, { bevel: 4, shine: 0.3 }),
    [[-76, 14, 30, 26], [-72, 52, 26, 26], [-52, 88, 28, 24], [-16, 108, 32, 22], [26, 108, 30, 22], [58, 86, 28, 24], [74, 50, 26, 26], [78, 14, 30, 26]].map(([d, u, rx, ry], i) => piedra(m + d, u, rx, ry, i, 2 + (i % 2))),
    // Las antenas que la delatan y la flecha.
    [[m - 30, 118, 131], [m + 44, 112, 130]].map(([x, u, u1], i) => blando([liso(rod(x, u, x, u1, 1.4), PLATA, 54, 68230 + i, { bevel: 0.8 })])), grande(pts([310, 92], [282, 92], [282, 101], [262, 84], [282, 67], [282, 76], [310, 76]), '#ffcf3a', 50, 70, { bevel: 4, shine: 0.7 }), blando([liso(rod(292, -2, 292, 76, 2), '#8a5a34', 26, 68234, { bevel: 1.2 })]), ...[-1, 1].map((d) => pieza(blob(286 + d * 4, 86, 1.2, 1.6), NEGRO, 62)), sonrisa(286, 81, 3, NEGRO, 62, 0.7),
    ventana(356, '#6a4ab0', ['#3fc08a', BLANCO], 24), fiesta(296, 334, 112, 0), cierre(W, 82, '#6a50a0', '#d0bcf4', 24),
  ], luces([[m, 40, 40]], 356));
}

/** El superperro: cuida la cuadra y vuela bajito. */
function superperro() {
  const W = 412;
  const m = 156;
  return casa(W, '#c8f0fc', 131, [
    puerta(m, 32, 32, '#e8432f', 7, 66), miradas(m, 86, 23, 11, 10, 60, 2), liso(blob(m, 68, 11, 8), NEGRO, 70, 68240, { bevel: 5, shine: 1 }), [-1, 1].map((d) => pieza(curva([[m, 62], [m + d * 5, 53], [m + d * 15, 51], [m + d * 22, 56]], 1.4), NEGRO, 70)), cachetes(m, 56, 42, '#ffb07a', 60, 24),
    grande(join(8, blob(m - 15, 58, 22, 16), blob(m + 15, 58, 22, 16)), '#fff4e0', 58, 80, { bevel: 8 }),
    // El antifaz, las orejas paradas y la cabezota.
    grande(join(6, blob(m - 24, 87, 23, 17), blob(m + 24, 87, 23, 17)), '#3f5ad8', 52, 81, { bevel: 5, shine: 0.8 }), [-1, 1].map((d, i) => [liso(pts([m + d * 42, 108], [m + d * 66, 126], [m + d * 64, 96]), '#ffb0a0', 50, 68242 + i, { bevel: 3 }), grande(pts([m + d * 26, 112], [m + d * 74, 131], [m + d * 70, 82]), '#b87838', 42, 82 + i, { bevel: 7 })]),
    grande(join(12, blob(m, 82, 60, 42), blob(m, 52, 46, 34)), mezcla('#d8984a', '#ecb468', (x, y) => Math.sin((x + y) * 0.07)), 46, 84, { bevel: 12 }), grande(join(8, rect(m - 54, -4, m + 54, 46, 16)), mezcla('#d8984a', '#ecb468', (x, y) => Math.sin((x - y) * 0.07)), 42, 85, { bevel: 9 }),
    grande(rect(m - 50, 32, m + 50, 41, 4), '#e8432f', 54, 86, { bevel: 3, shine: 0.8 }),
    // La capa al viento, que se va por atrás.
    grande(join(6, pts([m + 30, 44], [m + 56, 60], [m + 132, 46], [m + 138, 16], [m + 96, 22], [m + 40, 2])), mezcla('#e8303a', '#ff6a5a', (x) => Math.sin(x * 0.12)), 32, 87, { bevel: 7, shine: 0.7 }),
    chispa(60, 104, 0.8, '#ffcf3a', 7), chispa(268, 92, 1, '#ffcf3a', 8), ventana(370, '#2a7a98', ['#e8432f', BLANCO], 28), fiesta(300, 348, 112, 1), cierre(W, 82, '#3a80a0', '#a0dcf0', 28),
  ], luces([[m, 20, 34]], 370));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Dos ojitos y una sonrisa para las cosas chicas. */
const carita = (x, u, s, tall, col = NEGRO) => [[-1, 1].map((d) => pieza(blob(x + d * 3 * s, u, 1.1 * s, 1.5 * s), col, tall)), sonrisa(x, u - 3.4 * s, 2.4 * s, col, tall, 0.6 * s)];
const chapa = (bg, cap, edge = '#ffe08a') => ({ bg, fg: '#ffffff', edge, cap, lit: BLANCO });
/** Cuatro arriba, tres abajo. */
const filas = (x0, x1, u0, una, arriba, abajo) => { const X = X_(x0, x1); return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => una(X(k), u0 + 35.4, arriba, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, abajo, i + 4)), estantes(x0, x1, u0)); };
const negocio = (w, wallColor, seed, name, board, stripes, front, back, una, arriba, abajo, side) => () => local({ ...BASE, w, wall: wallColor, seed, name, board, stripes, front, back, ...(side ? { side } : {}), goods: (x0, x1, u0) => filas(x0, x1, u0, una, arriba, abajo) });

const antifacito = (x, u, s, i) => [-1, 1].map((d) => [pieza(blob(x + d * 4.4 * s, u + 7.6 * s, 1 * s, 1.5 * s), NEGRO, 36), pieza(blob(x + d * 4.4 * s, u + 7.6 * s, 2.7 * s, 2.5 * s), BLANCO, 33)]).concat([liso(join(2 * s, blob(x - 4.8 * s, u + 7.6 * s, 5.6 * s, 5 * s), blob(x + 4.8 * s, u + 7.6 * s, 5.6 * s, 5 * s)), COLORES[i % 6], 26, 68300 + i, { bevel: 2.4, shine: 0.8, cast: 4 })]);
const botita = (x, u, s, i) => [carita(x - 1 * s, u + 9.6 * s, 0.76 * s, 33, i % 6 === 2 ? NEGRO : BLANCO), liso(rect(x - 6.4 * s, u + 13.4 * s, x + 4.4 * s, u + 17 * s, 1.4 * s), ORO, 30, 68310 + i, { bevel: 1.4, shine: 0.8 }), liso(join(1.4 * s, rect(x - 5.6 * s, u + 1 * s, x + 3.6 * s, u + 15 * s, 1.6 * s), blob(x + 4 * s, u + 4 * s, 5 * s, 3.6 * s)), COLORES[i % 6], 27, 68320 + i, { bevel: 2.6, shine: 0.8, cast: 4 }), pieza(rect(x - 5.8 * s, u, x + 9.2 * s, u + 1.8 * s, 0.5), NEGRO, 28)];
const hebilla = (x, u, s, i) => [carita(x, u + 9 * s, 0.8 * s, 36), liso(i % 2 ? f.star(x, u + 8 * s, 7.6 * s) : blob(x, u + 8 * s, 6.4 * s), ORO, 30, 68330 + i, { bevel: 2.2, shine: 1, cast: 3 }), liso(rect(x - 11 * s, u + 4.4 * s, x + 11 * s, u + 11.6 * s, 2 * s), COLORES[(i * 2 + (i > 2 ? 1 : 0)) % 6 === 2 ? 0 : (i * 2 + (i > 2 ? 1 : 0)) % 6], 25, 68340 + i, { bevel: 2, shine: 0.6, cast: 3 })];
const frasco = (x, u, s, i) => [carita(x, u + 7.6 * s, 0.86 * s, 36), pieza(both(blob(x, u + 7 * s, 6.6 * s, 6.8 * s), rect(x - 8 * s, u, x + 8 * s, u + 9 * s, 0)), COLORES[i % 6], 32, { shine: 0.8 }), liso(join(1, blob(x, u + 7 * s, 7.8 * s, 7.4 * s), rect(x - 3 * s, u + 11 * s, x + 3 * s, u + 16 * s, 1)), '#dcf4ff', 27, 68350 + i, { bevel: 2, shine: 1, cast: 4 }), liso(rect(x - 3.4 * s, u + 15 * s, x + 3.4 * s, u + 18.4 * s, 1 * s), '#a8703c', 29, 68360 + i, { bevel: 1.2 })];
/** Una identidad secreta: anteojos, nariz y bigote. */
const disfraz = (x, u, s, i) => [[-1, 1].map((d) => [pieza(blob(x + d * 4.6 * s, u + 11 * s, 1 * s, 1.5 * s), NEGRO, 36), pieza(blob(x + d * 4.6 * s, u + 11 * s, 3 * s), '#e4f6ff', 32), liso(blob(x + d * 4.6 * s, u + 11 * s, 4.4 * s), COLORES[i % 6], 29, 68370 + i * 2 + d, { bevel: 1.2 })]), liso(blob(x, u + 7.6 * s, 3 * s, 3.6 * s), '#f4b890', 34, 68390 + i, { bevel: 2.4 }), [-1, 1].map((d, k) => liso(curva([[x, u + 3.6 * s], [x + d * 5 * s, u + 2.6 * s], [x + d * 8.6 * s, u + 5.4 * s]], 2 * s), ['#3a1f14', '#e8b84a', '#8a4a2a'][i % 3], 31, 68400 + i * 2 + k, { bevel: 1.6 }))];
const globo = (x, u, s, i) => [carita(x, u + 10 * s, 0.9 * s, 33, i % 6 === 2 ? NEGRO : BLANCO), pieza(pts([x - 2 * s, u + 6 * s], [x + 4 * s, u + 6 * s], [x - 3 * s, u + 0.4 * s]), COLORES[i % 6], 26), liso(i % 2 ? estallido(x, u + 9.4 * s, 9.4 * s, 8 * s, 9, 0.8) : blob(x, u + 9.4 * s, 8.8 * s, 6.8 * s), COLORES[i % 6], 27, 68420 + i, { bevel: 2.2, shine: 0.7, cast: 4 })];
const capita = (x, u, s, i) => [carita(x, u + 8.6 * s, 0.9 * s, 33, i % 6 === 2 ? NEGRO : BLANCO), pieza(blob(x, u + 15 * s, 2 * s), ORO, 34), liso(join(1.6 * s, pts([x - 4 * s, u + 15.6 * s], [x + 4 * s, u + 15.6 * s], [x + 8 * s, u + 2 * s], [x - 8 * s, u + 2 * s]), blob(x - 5 * s, u + 2.4 * s, 3 * s, 2 * s), blob(x + 5 * s, u + 2.4 * s, 3 * s, 2 * s)), COLORES[i % 6], 27, 68440 + i, { bevel: 2.4, shine: 0.6, cast: 4 })];

/** Antifaces: se prueban de espaldas. */
const antifaces = negocio(222, '#fcd8d4', 68460, 'ANTIFACES', chapa('#c8203a', 11), ['#f07a80', '#fffbf4'], '#4a0a14', '#fff8f6', antifacito, 0.96, 1.2);
/** Botas: las de volar no dejan huella. */
const botas = negocio(206, '#ccecfc', 68480, 'SUPERBOTAS', chapa('#1f6ac0', 9.6), ['#6ab0ee', '#fffbf4'], '#0a244a', '#f4fbff', botita, 0.92, 1.14, 'left');
/** Cinturones: hasta con lugar para las llaves. */
const cinturones = negocio(230, '#fcf0b8', 68500, 'CINTURONES', chapa('#a87a0a', 9.8, '#fff0b0'), ['#f0cc4a', '#fffbf4'], '#4a3804', '#fffdf2', hebilla, 0.94, 1.18);
/** Superpoderes: no se aceptan devoluciones. */
const superpoderes = negocio(236, '#d4f4d8', 68520, 'SUPERPODERES', chapa('#2a8a4a', 8.8), ['#6ac88a', '#fffbf4'], '#0c3c1c', '#f4fff6', frasco, 0.9, 1.12, 'left');
/** Identidades secretas: no le cuente a nadie. */
const identidades = negocio(224, '#e4d8fc', 68540, 'IDENTIDADES', chapa('#6a3ab8', 10), ['#a884f0', '#fffbf4'], '#24104a', '#fbf8ff', disfraz, 0.96, 1.18);
/** Onomatopeyas: sueltas o por docena. */
const onomatopeyas = negocio(240, '#fce4cc', 68560, '¡PUM! ¡ZAS!', chapa('#d85a1a', 11), ['#f4a06a', '#fffbf4'], '#4a1c06', '#fffaf4', globo, 0.94, 1.2, 'left');
/** Capas: no usar en ascensores. */
const capas = negocio(208, '#ccf4ec', 68580, 'CAPAS', chapa('#1f8a7a', 15), ['#5ac8b4', '#fffbf4'], '#083c34', '#f4fffc', capita, 0.96, 1.22);

// ================================================================== paredones

/** La tapa de la historieta: una cuadra, tres héroes y un gato en el árbol. */
function paredonHistorieta() {
  const W = 300;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 68601 + i));
  const heroe = (x, u, s, traje, capaCol, piel, pelo) => [[-1, 1].map((d) => P(blob(x + d * 3.6 * s, u + 27 * s, 1.4 * s, 1.8 * s), NEGRO, 0)), [-1, 1].map((d) => P(blob(x + d * 3.6 * s, u + 27 * s, 3 * s, 2.8 * s), BLANCO, 0)), P(join(2 * s, blob(x - 4 * s, u + 27 * s, 5.4 * s, 4 * s), blob(x + 4 * s, u + 27 * s, 5.4 * s, 4 * s)), capaCol, 1), P(curva([[x - 3 * s, u + 20.6 * s], [x, u + 19 * s], [x + 3 * s, u + 20.6 * s]], 0.9 * s), '#a02a2a', 0), P(both(blob(x, u + 27 * s, 9.6 * s, 10 * s), rect(x - 12 * s, u + 31 * s, x + 12 * s, u + 40 * s, 0)), pelo, 1), P(blob(x, u + 26 * s, 9 * s, 9.4 * s), piel, 2), P(f.star(x, u + 9 * s, 4 * s), '#ffe14d', 2), P(rod(x + 7 * s, u + 11 * s, x + 20 * s, u + 26 * s, 2.8 * s), traje, 3), P(blob(x + 21 * s, u + 27.4 * s, 3.6 * s), piel, 2), P(rod(x - 7 * s, u + 11 * s, x - 13 * s, u + 3 * s, 2.8 * s), traje, 3), P(join(3 * s, rect(x - 7.6 * s, u - 2 * s, x + 7.6 * s, u + 16 * s, 4 * s)), traje, 3), P(pts([x - 6 * s, u + 16 * s], [x + 4 * s, u + 16 * s], [x - 4 * s, u - 10 * s], [x - 30 * s, u - 6 * s]), capaCol, 5)];
  return casa(W, '#fcf0c4', top, [
    heroe(66, 38, 1.15, '#3fa87a', '#e8432f', '#8a5234', '#1c1214'), heroe(150, 46, 1.25, '#a870f0', '#ffcf3a', '#f4c8a0', '#c8442a'), heroe(234, 36, 1.15, '#3f7ae0', '#ff8a3a', '#e0a878', '#5a3018'),
    ...[[20, 78, '#fff6c0'], [108, 84, BLANCO], [196, 82, '#fff6c0'], [282, 74, BLANCO]].map(([x, u, k]) => P(f.star(x, u, 5), k, 4)),
    // La ciudad, abajo de todo.
    Array.from({ length: 13 }, (_, i) => { const [x, h] = [i * 25, 12 + ((i * 7) % 5) * 4]; return [P(rect(x - 2, h - 8, x + 2, h - 4, 0), '#ffe28a', 3), P(rect(x + 5, h - 8, x + 9, h - 4, 0), '#ffe28a', 3), P(rect(x - 8, 0, x + 16, h, 1), i % 2 ? '#3a2a7a' : '#4a3a92', 4)]; }),
    P(blob(150, 50, 76, 48), '#ffb04a', 7), tabla(-1, top - 1, W + 1, top + 4, '#3f7ae0', 68641, { cast: 4 }), wall(0, W, top, '#e8503a', { seed: 68643, rough: 0.6 }),
  ]);
}
/** Las viñetas: cómo se salvó el barrio en tres cuadritos. */
function paredonVinetas() {
  const W = 292;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 68651 + i));
  const sorete = (x, u, s, t) => [[-1, 1].map((d) => [P(blob(x + d * 3.2 * s, u + 7 * s, 1 * s, 1.4 * s), NEGRO, t), P(blob(x + d * 3.2 * s, u + 7 * s, 2.2 * s, 2.6 * s), BLANCO, t)]), P(join(2 * s, blob(x, u + 3.6 * s, 11 * s, 4 * s), blob(x, u + 8.6 * s, 8 * s, 4 * s), blob(x + 0.6 * s, u + 13 * s, 4.6 * s, 3.4 * s), blob(x + 1 * s, u + 16.4 * s, 2 * s, 2.4 * s)), '#7e4a28', t + 1)];
  const cuadro = (x0, x1, fondo) => [P(rect(x0, 12, x1, 86, 2), fondo, 6), P(rect(x0 - 3, 9, x1 + 3, 89, 2), NEGRO, 7)];
  const pano = (x, u) => [P(rect(x - 13, u, x + 13, u + 7, 2), '#8ad8ff', 2), P(rod(x, u + 7, x + 7, u + 34, 1.8), '#a8703c', 3)];
  return casa(W, '#dcecfc', top, [
    sorete(52, 20, 1.5, 1), [P(rod(36, 62, 38, 76, 2.4), '#e8432f', 1), P(blob(35.4, 57, 2.8), '#e8432f', 1), P(rod(68, 62, 66, 76, 2.4), '#e8432f', 1), P(blob(68.6, 57, 2.8), '#e8432f', 1)], cuadro(14, 90, '#ffe98a'),
    pano(146, 26), P(estallido(146, 46, 34, 30, 11, 0.76), '#ffffff', 4), P(estallido(146, 46, 40, 36, 11, 0.8), '#ff8a3a', 5), cuadro(108, 184, '#8ad0f4'),
    // Al final quedó una flor.
    Array.from({ length: 7 }, (_, k) => P(blob(...polar(240, 56, 12, (k * TAU) / 7), 7.4), '#ff6aa0', 2)), [-1, 1].map((d) => P(blob(240 + d * 3.2, 58, 1.3, 1.8), NEGRO, 0)), P(curva([[236.4, 53.4], [240, 51.6], [243.6, 53.4]], 0.9), NEGRO, 0), P(blob(240, 56, 8.4), '#ffe14d', 1), P(rod(240, 14, 240, 46, 2), '#3f9a3a', 3), [-1, 1].map((d) => P(blob(240 + d * 9, 26, 9, 4), '#4ab04a', 3)), cuadro(202, 278, '#c8f4a8'),
    tabla(-1, top - 1, W + 1, top + 4, '#ffcf3a', 68661, { cast: 4 }), wall(0, W, top, '#f8f4ec', { seed: 68663, rough: 0.6 }),
  ]);
}
/** El paredón de las begonias, con lugar para una cartelera. */
function paredonBegonias() {
  const W = 216;
  const flores = ['#ff5a6a', '#ff9a8a', '#fff0e0'];
  return casa(W, '#ecf0e0', 100, [
    ...[[13, 68671], [203, 68673]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 28 })), ...[[60, 68675], [158, 68677]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 20 })), molding(0, W, [[94, 100, 3]], '#e4e8d4', { seed: 68679, cast: 4 }),
    { ...plinth(0, W, 8, '#4a6a5a', { seed: 68681 }), soft: true }, brickWall(0, W, 100, { seed: 68683, colors: ['#e8c48a', '#f0d09a', '#dcb47a'], mortar: '#fff6e4' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** La academia: primer año, saltar charcos; segundo, volar. */
const esquinaAcademia = () => esquina({
  side: 'left', wall: '#ccdcfc', trim: '#ffffff', front: '#0c1a4a', name: 'ACADEMIA', board: { bg: '#2a4ac0', fg: '#ffffff', edge: '#ffe08a', cap: 12, lit: BLANCO }, stripes: ['#e8432f', '#fffdfa'], back: '#f6f9ff', lit: '#e8f0ff', seed: 68720,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 68721 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1); const una = (x, u, s, i) => [antifacito, capita, botita][i % 3](x, u, s * 0.94, i + 10);
    return adentro([0.14, 0.39, 0.64, 0.88].map((k, i) => una(X(k), u0 + 35.4, 0.94, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.18, i + 4)), c.board(x0, x1, u0 + 34, '#6a7ab0'), c.board(x0, x1, u0 + 4, '#6a7ab0', 2.6)); },
});
/** Las historietas: el próximo número sale ayer. */
const esquinaHistorietas = () => esquina({
  side: 'right', wall: '#fce8b4', trim: '#ffffff', front: '#4a2604', name: 'HISTORIETAS', board: { bg: '#d86a0a', fg: '#ffffff', edge: '#fff0b0', cap: 9.4, lit: BLANCO }, stripes: ['#ffb84a', '#ffffff'], back: '#fffcf4', lit: '#fff4dc', seed: 68760,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 68761, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const revista = (x, u, s, i) => [carita(x, u + 7.4 * s, 0.8 * s, 36), liso(estallido(x, u + 7 * s, 6.6 * s, 6 * s, 9, 0.78), i % 6 === 2 ? BLANCO : '#ffe14d', 31, 68763 + i, { bevel: 1.2 }), pieza(rect(x - 6 * s, u + 14 * s, x + 6 * s, u + 16.6 * s, 0.6), BLANCO, 31), liso(rect(x - 7.6 * s, u, x + 7.6 * s, u + 18.4 * s, 1), COLORES[i % 6], 26, 68773 + i, { bevel: 1.6, shine: 0.6, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => (i % 2 ? globo(X(k), u0 + 35.4, 0.92, i + 10) : revista(X(k), u0 + 35.4, 0.94, i))), [0.18, 0.5, 0.82].map((k, i) => revista(X(k), u0 + 5.4, 1.16, i + 3)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const LURO = {
  'casa-antifaz': antifaz,
  'casa-rayo': rayo,
  'casa-puno': puno,
  'casa-capa': capaCasa,
  'casa-cabina': cabina,
  'casa-paf': paf,
  'casa-guarida': guarida,
  'casa-superperro': superperro,
  antifaces,
  superbotas: botas,
  cinturones,
  superpoderes,
  identidades,
  onomatopeyas,
  'capas-voladoras': capas,
  'paredon-historieta': paredonHistorieta,
  'paredon-vinetas': paredonVinetas,
  'paredon-begonias': paredonBegonias,
  'esquina-academia': esquinaAcademia,
  'esquina-historietas': esquinaHistorietas,
};
