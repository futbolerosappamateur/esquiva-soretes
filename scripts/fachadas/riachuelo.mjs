// Las casas de Villa Riachuelo, el barrio de las carreras: el bólido, la cubierta, la copa, el casco, el volante, el
// velocímetro, el semáforo de largada y el podio; los negocios para pilotos de vereda, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas ni autódromos de verdad.
import { both, cut, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, ORO, GOMA] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a', '#3c3a48'];
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 60000 + i }), flowerBox(x, 18, 38, 60002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 60050 + i, ...more });
const fiesta = (x0, x1, u, i) => blando(banderines(x0, u, x1, u, Math.round((x1 - x0) / 15), i, 5));
/** Cuadritos blancos y negros, como la bandera. */
const damero = (n, a = NEGRO, b = '#fdfaf2') => (x, y) => hex((Math.floor(x / n) + Math.floor((H - y) / n)) & 1 ? a : b);
const puerta = (x, w, h, col, i, tall, trim = CREMA) => alto(door(x, w, h, col, { rise: Math.round(w * 0.35), trim, seed: 60080 + i }), tall);
const redondas = (m, d, u, i, tall, r = 8.4, trim = CREMA) => [-1, 1].map((k, j) => alto(ojoDeBuey(m + k * d, u, r, trim, 60090 + i * 2 + j), tall));
/** Una rueda parada, con su llanta. */
const rueda = (x, u, r, col, i, tall) => [liso(blob(x, u, r * 0.16), col, tall + 6, 60110 + i, { bevel: 1.4, shine: 0.9 }), ...Array.from({ length: 5 }, (_, k) => pieza(rod(x, u, ...polar(x, u, r * 0.5, (k * TAU) / 5 + 0.3), r * 0.06), '#eef2f8', tall + 4, { shine: 0.8 })), liso(blob(x, u, r * 0.58), '#8a94a8', tall + 2, 60130 + i, { bevel: 2, shine: 0.8 }), liso(blob(x, u, r), GOMA, tall, 60150 + i, { bevel: r * 0.24, shine: 0.3, cast: 6 })];

// ================================================================== casas

/** El bólido: estacionado, pero con cara de apurado. */
function bolido() {
  const W = 430;
  const m = 166;
  return casa(W, '#d4ecfc', 131, [
    // El piloto, que mira para la esquina.
    ojos(m + 6, 104, 8, 6, 52, 0), sonrisa(m + 6, 94, 6, '#8a3a14', 50), liso(both(blob(m + 6, 104, 23, 23), rect(m - 18, 90, m + 30, 117, 6)), '#ffd8b0', 44, 60161, { bevel: 4 }), liso(blob(m + 4, 103, 26, 25), ORO, 38, 60162, { bevel: 9, shine: 0.9, cast: 6 }), pieza(rod(m + 40, 84, m + 32, 102, 1.8), '#8ae0ff', 34, { shine: 1 }),
    rueda(m - 76, 27, 29, ORO, 0, 50), rueda(m + 82, 25, 27, ORO, 1, 50),
    puerta(m + 2, 32, 40, '#3f8ac8', 0, 50), redondas(m + 2, 29, 34, 0, 44, 7.6), liso(blob(m - 40, 62, 13, 13), BLANCO, 40, 60163, { bevel: 1.4 }), pieza(f.star(m - 40, 62, 9), '#3a5ac8', 44),
    grande(join(6, rect(m - 106, 18, m + 62, 74, 12), pts([m + 40, 20], [m + 40, 78], [m + 136, 34], [m + 136, 20])), (x, y) => (Math.abs(H - y - 48 + (x - m) * 0.06) < 4.4 ? hex('#ffffff') : mixColor(hex('#d8283a'), hex('#ff5a5a'), 0.5 + 0.5 * Math.sin(x * 0.03 + y * 0.06))), 34, 0, { bevel: 10, shine: 0.9 }),
    // El alerón de atrás y el de adelante.
    liso(rect(m - 130, 92, m - 78, 102, 3), ORO, 40, 60164, { bevel: 3, shine: 0.7, cast: 6 }), liso(rect(m - 132, 84, m - 124, 110, 3), '#3a5ac8', 42, 60165, { bevel: 2 }), [-112, -94].map((d, i) => liso(rod(m + d, 64, m + d, 94, 2.6), '#8a94a8', 30, 60166 + i, { bevel: 1.6 })), liso(rect(m + 110, 6, m + 150, 16, 4), ORO, 40, 60168, { bevel: 3, shine: 0.7, cast: 5 }),
    ventana(396, '#2f6ab0', ['#ff5a8a', ORO], 0), fiesta(232, 372, 112, 0), cierre(W, 82, '#3a6a98', '#a4cff0', 0),
  ], luces([[m - 27, 34], [m + 31, 34]], 396));
}

/** La cubierta: cuando llueve, no resbala. */
function cubierta() {
  const W = 392;
  const m = 154;
  const u = 64;
  return casa(W, '#fce8b8', 131, [
    ojos(m, 84, 14, 8.6, 56, 3), sonrisa(m, 70, 10, '#6a1a2a', 54), cachetes(m, 73, 27, '#ff8a8a', 52, 3),
    puerta(m, 32, 44, '#e8532f', 1, 54), redondas(m, 30, 42, 1, 48, 7.4), liso(blob(m, u, 45, 45), '#c8d4e4', 40, 60181, { bevel: 4, shine: 0.9, cast: 3 }), liso(ring(blob(m, u, 50, 50), blob(m, u, 44, 44)), ORO, 44, 60182, { bevel: 2, shine: 0.9 }),
    // Los dibujos de la goma.
    ...Array.from({ length: 26 }, (_, k) => { const a = (k * TAU) / 26; return liso(rod(...polar(m, u, 59, a), ...polar(m, u, 69, a + 0.1), 2.8), '#55535f', 40, 60183 + k, { bevel: 1.4 }); }), liso(ring(blob(m, u, 57, 57), blob(m, u, 54.6, 54.6)), BLANCO, 40, 60211, { bevel: 0.8 }),
    grande(blob(m, u, 74, 69), GOMA, 32, 10, { bevel: 13, shine: 0.3 }), [-1, 1].map((d, i) => grande(pts([m + d * 30, -4], [m + d * 88, -4], [m + d * 64, 26]), '#e8532f', 46, 11 + i, { bevel: 5 })),
    ventana(356, '#b0602a', ['#4f9af0', BLANCO], 4), fiesta(246, 332, 112, 1), fiesta(4, 74, 112, 3), cierre(W, 82, '#b87a3a', '#ffd88a', 4),
  ], luces([[m - 30, 42], [m + 30, 42]], 356));
}

/** La copa: brilla tanto que los vecinos usan anteojos. */
function copaGrande() {
  const W = 388;
  const m = 152;
  return casa(W, '#dcd8fc', 131, [
    pieza(f.star(m + 42, 112, 9), BLANCO, 62, { shine: 1 }), ojos(m, 90, 17, 9.8, 56, 6), sonrisa(m, 73, 12, '#8a5a0a', 54), cachetes(m, 76, 34, '#ff9a7a', 52, 6),
    puerta(m, 32, 38, '#c83a5a', 2, 58), redondas(m, 38, 20, 2, 54, 8), liso(rect(m - 64, -4, m + 64, 36, 5), '#7a4a34', 50, 60221, { bevel: 5, cast: 7 }), liso(rect(m - 70, 32, m + 70, 40, 3), '#9a6244', 54, 60222, { bevel: 3 }),
    liso(rect(m - 62, 112, m + 62, 122, 5), '#ffe48a', 48, 60223, { bevel: 4, shine: 1, cast: 5 }), grande(join(7, both(blob(m, 116, 58, 66), rect(m - 70, 10, m + 70, 117, 0)), rect(m - 14, 36, m + 14, 60, 4)), (x) => mixColor(hex('#f0a81a'), hex('#ffe06a'), 0.5 + 0.5 * Math.sin((x - m) * 0.07 + 1)), 38, 20, { bevel: 14, shine: 1 }),
    [-1, 1].map((d, i) => liso(ring(blob(m + d * 62, 92, 25, 26), blob(m + d * 62, 92, 15, 16)), '#f0b02a', 30, 60224 + i, { bevel: 4, shine: 1, cast: 7 })),
    ventana(352, '#5a4ab0', [ORO, '#ff5a8a'], 8), fiesta(252, 328, 110, 2), fiesta(4, 60, 112, 0), cierre(W, 82, '#5a50a8', '#bcb2f4', 8),
  ], luces([[m - 38, 20], [m + 38, 20]], 352));
}

/** El casco: se entra por la visera. */
function piloto() {
  const W = 396;
  const m = 154;
  return casa(W, '#d0f4e0', 131, [
    ojos(m, 74, 20, 11, 56, 9), cachetes(m, 58, 42, '#ff9a8a', 54, 9), liso(rect(m - 54, 46, m + 54, 94, 20), '#ffe0c0', 42, 60241, { bevel: 4, cast: 2 }), liso(rect(m - 62, 40, m + 62, 101, 25), '#24304a', 40, 60242, { bevel: 3, shine: 0.9 }),
    // La visera, levantada.
    liso(both(blob(m, 92, 74, 34), rect(m - 80, 98, m + 80, 130, 0)), '#6ac8f8', 50, 60243, { bevel: 5, shine: 1, cast: 6 }), [-1, 1].map((d, i) => [liso(blob(m + d * 68, 92, 9), '#c8d0dc', 54, 60244 + i, { bevel: 3, shine: 0.9 }), pieza(rod(m + d * 68 - 4, 92, m + d * 68 + 4, 92, 1.2), NEGRO, 58)]),
    puerta(m, 32, 34, '#ffcf3a', 3, 54), redondas(m, 40, 19, 3, 48, 8), liso(rect(m - 62, -4, m + 62, 36, 14), '#fffaf0', 40, 60248, { bevel: 7, cast: 6 }),
    grande(join(10, blob(m, 66, 82, 64), rect(m - 70, -4, m + 70, 50, 18)), (x, y) => (Math.abs(x - m) < 13 ? damero(6.5)(x - m + 130, y) : mixColor(hex('#2f9a6a'), hex('#5ad09a'), 0.5 + 0.5 * Math.sin(x * 0.03 + y * 0.05))), 32, 30, { bevel: 14, shine: 0.9 }),
    ventana(360, '#2a7a5a', ['#ff8a3a', BLANCO], 12), fiesta(262, 336, 112, 3), fiesta(4, 54, 112, 5), cierre(W, 82, '#3a8a68', '#a0e0c0', 12),
  ], luces([[m - 40, 19], [m + 40, 19]], 360));
}

/** El volante: dobla siempre a la derecha, porque a la izquierda está la pared. */
function volante() {
  const W = 390;
  const m = 152;
  const u = 66;
  return casa(W, '#fcd8d0', 131, [
    ojos(m, 78, 14, 8.6, 58, 12), sonrisa(m, 65, 9, '#ffffff', 56), cachetes(m, 67, 27, '#ff8a8a', 54, 12), liso(blob(m, 74, 39, 27), '#4a5ac8', 46, 60261, { bevel: 8, shine: 0.6, cast: 6 }),
    puerta(m, 32, 40, '#f0a82a', 4, 50), redondas(m, 31, 22, 4, 46, 7.4), [-1, 1].map((d, i) => liso(blob(m + d * 50, 70, 6), ['#5ad07a', '#ff5a4a'][i], 52, 60262 + i, { bevel: 2.6, shine: 1 })),
    liso(rect(m - 66, 60, m + 66, 80, 8), '#c0cad8', 40, 60264, { bevel: 4, shine: 0.9, cast: 5 }), liso(rect(m - 22, -4, m + 22, 60, 6), '#c0cad8', 38, 60265, { bevel: 4, shine: 0.9, cast: 4 }),
    // Donde van las manos, las costuras.
    ...[0.5, 2.64].flatMap((a0, j) => Array.from({ length: 6 }, (_, k) => liso(rod(...polar(m, u, 53, a0 - 0.35 + k * 0.14), ...polar(m, u, 68, a0 - 0.35 + k * 0.14), 1.3), ORO, 46, 60266 + j * 6 + k, { bevel: 0.8 }))), grande(ring(blob(m, u, 72, 66), blob(m, u, 50, 45)), '#c8303a', 36, 40, { bevel: 9, shine: 0.6 }), pieza(blob(m, u, 51, 46), '#8a4a52', 8, { bevel: 2 }),
    ventana(354, '#b04a3a', ['#ffcf3a', BLANCO], 16), fiesta(244, 330, 112, 4), fiesta(4, 74, 112, 2), cierre(W, 82, '#b05a4a', '#ffb4a4', 16),
  ], luces([[m - 31, 22], [m + 31, 22]], 354));
}

/** El velocímetro: cuando hay milanesas, llega al máximo. */
function velocimetro() {
  const W = 398;
  const m = 156;
  const u = 52;
  return casa(W, '#d8dcfc', 131, [
    // La aguja, que le hace de nariz.
    liso(blob(m, u + 4, 7), '#e8432f', 64, 60281, { bevel: 3, shine: 0.9 }), liso(pts([m - 4, u + 4], [m + 3, u + 8], [m + 42, u + 50]), '#e8432f', 60, 60282, { bevel: 2, shine: 0.7, cast: 4 }), ojos(m, 76, 20, 9.4, 56, 15), sonrisa(m, 49, 14, '#3a3a5a', 54), cachetes(m, 56, 36, '#ff9ab4', 52, 15),
    puerta(m, 32, 36, '#4f8ae0', 5, 62), redondas(m, 44, 20, 5, 58, 8),
    ...Array.from({ length: 9 }, (_, k) => { const a = Math.PI - 0.12 - (k * (Math.PI - 0.24)) / 8; return liso(rod(...polar(m, u, 62, a), ...polar(m, u, k % 2 ? 56 : 51, a), 1.9), k > 6 ? '#e8432f' : NEGRO, 48, 60283 + k, { bevel: 1 }); }), liso(both(blob(m, u, 68, 68), rect(m - 80, 32, m + 80, 130, 0)), '#fffdf2', 42, 60293, { bevel: 3, shine: 0.4 }),
    liso(rect(m - 82, -4, m + 82, 37, 8), '#3a4488', 50, 60294, { bevel: 6, cast: 7 }), grande(both(blob(m, u, 80, 79), rect(m - 90, 6, m + 90, 140, 0)), '#5a68c0', 34, 50, { bevel: 9, shine: 0.8 }),
    ventana(364, '#4a52a8', ['#ff8ab4', ORO], 20), fiesta(262, 340, 112, 5), fiesta(4, 58, 112, 1), cierre(W, 82, '#4a5298', '#b0b8f0', 20),
  ], luces([[m - 44, 20], [m + 44, 20]], 364));
}

/** El semáforo de la largada: se levantan todos al mismo tiempo. */
function semaforo() {
  const W = 400;
  const m = 158;
  const foco = (x, u, a, b, i) => [pieza(blob(x - 7, u + 8, 3.4, 2.4), BLANCO, 60, { shine: 1 }), liso(blob(x, u, 18), a, 50, 60301 + i, { bevel: 7, shine: 1 }), liso(ring(blob(x, u, 23), blob(x, u, 17.6)), b, 52, 60306 + i, { bevel: 2.4, shine: 0.6, cast: 4 })];
  return casa(W, '#fce4cc', 131, [
    [[-56, '#ff4a3a'], [0, '#ffc82a'], [56, '#4ad06a']].map(([d, col], i) => [ojos(m + d, 94, 6.4, 5, 60, 18 + i * 3), sonrisa(m + d, 84, 5, '#3a2a3a', 60, 1.3), foco(m + d, 90, col, '#22242e', i)]),
    grande(rect(m - 88, 60, m + 88, 122, 14), '#3c4254', 38, 60, { bevel: 8, shine: 0.6 }), liso(rect(m - 94, 119, m + 94, 127, 3), ORO, 42, 60311, { bevel: 3, shine: 0.7, cast: 5 }),
    puerta(m, 34, 44, '#e8532f', 6, 44), redondas(m, 38, 32, 6, 38), grande(rect(m - 62, -4, m + 62, 62, 4), damero(10.4, '#5a5f78'), 28, 61, { bevel: 4, cast: 6 }), [-1, 1].map((d, i) => liso(rect(m + d * 78 - 7, -4, m + d * 78 + 7, 66, 3), '#8a94a8', 26, 60313 + i, { bevel: 4, shine: 0.7, cast: 5 })),
    ventana(364, '#b0703a', ['#4f9af0', BLANCO], 24), fiesta(270, 340, 112, 0), fiesta(4, 58, 112, 4), cierre(W, 82, '#b07a4a', '#ffd0a4', 24),
  ], luces([[m - 38, 32], [m + 38, 32], [m - 56, 90, 22], [m + 56, 90, 22]], 364));
}

/** El podio: ganó el que corría al cartero. */
function podio() {
  const W = 420;
  const m = 160;
  const perro = (x, u, s, a, b, i) => [ojos(x, u + 21 * s, 6 * s, 4.6 * s, 54, 27 + i * 3), pieza(blob(x, u + 14 * s, 3 * s, 2.2 * s), NEGRO, 62), liso(blob(x, u + 12 * s, 7 * s, 5 * s), '#fff4e4', 56, 60321 + i, { bevel: 2 }), [-1, 1].map((d) => liso(blob(x + d * 13 * s, u + 19 * s, 4.4 * s, 9 * s), b, 58, 60325 + i * 2 + d, { bevel: 2, skin: 0.8 })), liso(blob(x, u + 19 * s, 13 * s, 12 * s), a, 50, 60333 + i, { bevel: 5, skin: 0.8, cast: 4 }), liso(blob(x, u - 2, 2.6 + 2.4 * s), ORO, 52, 60337 + i, { bevel: 1.6, shine: 1 }), liso(rod(x, u + 8 * s, x, u - 1, 1.6), '#4f9af0', 50, 60341 + i, { bevel: 1 }), liso(blob(x, u, 11 * s, 11 * s), a, 42, 60345 + i, { bevel: 4, skin: 0.8 })];
  const numero = (x, u, k) => k === 1 ? liso(join(0, rod(x, u - 8, x, u + 8, 2.4), rod(x, u + 8, x - 5, u + 4, 2.2)), BLANCO, 50, 60351, { bevel: 1.4 }) : k === 2 ? liso(curva([[x - 5, u + 4], [x - 2, u + 8], [x + 3, u + 8], [x + 5, u + 4], [x - 5, u - 8], [x + 6, u - 8]], 2.1), BLANCO, 50, 60352, { bevel: 1.4 }) : liso(curva([[x - 5, u + 8], [x + 5, u + 8], [x, u + 1], [x + 5, u - 3], [x + 1, u - 8], [x - 5, u - 6]], 2.1), BLANCO, 50, 60353, { bevel: 1.4 });
  return casa(W, '#d0ecf4', 131, [
    perro(m, 92, 1, '#e8a45a', '#a8602a', 0), perro(m - 82, 64, 0.95, '#f4ead8', '#8a5a3a', 1), perro(m + 82, 50, 0.95, '#6a6478', '#3a3648', 2),
    puerta(m, 34, 44, '#3f8ac8', 7, 52), numero(m, 70, 1), numero(m - 82, 40, 2), numero(m + 82, 30, 3), redondas(m, 82, 10.6, 7, 46, 6.2),
    grande(rect(m - 42, -4, m + 42, 84, 5), '#e8432f', 42, 70, { bevel: 7 }), grande(rect(m - 122, -4, m - 40, 56, 5), '#4f8ae0', 36, 71, { bevel: 7 }), grande(rect(m + 40, -4, m + 122, 43, 5), '#3fa87a', 36, 72, { bevel: 7 }),
    ventana(384, '#2a7a90', ['#ff5a8a', ORO], 28), fiesta(292, 360, 112, 1), fiesta(4, 54, 112, 3), cierre(W, 82, '#3a7a90', '#a0d8e8', 28),
  ], luces([[m - 82, 15], [m + 82, 15]], 384));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Dos ojitos y una sonrisa para las cosas chicas. */
const carita = (x, u, s, tall, col = NEGRO) => [[-1, 1].map((d) => pieza(blob(x + d * 3 * s, u, 1.1 * s, 1.5 * s), col, tall)), sonrisa(x, u - 3.4 * s, 2.4 * s, col, tall, 0.6 * s)];
const chapa = (bg, cap, edge = '#ffe08a') => ({ bg, fg: '#ffffff', edge, cap, lit: BLANCO });

/** Cubiertas: también sirven de hamaca. */
const cubiertas = () => local({
  ...BASE, w: 236, wall: '#fce0c4', seed: 60400, name: 'CUBIERTAS', board: chapa('#c85a1a', 11), stripes: ['#f09a5a', '#fffbf4'], front: '#4a200a', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, r, col, i) => [carita(x, u + r + 0.6, r * 0.11, 32), liso(blob(x, u + r, r * 0.5), col, 26, 60401 + i, { bevel: 1.6, shine: 0.7 }), ...Array.from({ length: 12 }, (_, k) => pieza(blob(...polar(x, u + r, r * 0.84, k * 0.5236), r * 0.08), '#6a6876', 26)), liso(blob(x, u + r, r), GOMA, 22, 60411 + i, { bevel: 3, shine: 0.3, cast: 4 })];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => una(X(k), u0 + 35.4, 10, COLORES[i], i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, [12.6, 13.6, 12.6][i], ['#ff8ab4', '#ffe49a', '#8ad8ff'][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Volantes: para manejar el sillón. */
const volantes = () => local({
  ...BASE, w: 222, wall: '#d4e4fc', seed: 60430, name: 'VOLANTES', board: chapa('#2f5ac0', 11.6), stripes: ['#7aa4f0', '#fffbf4'], front: '#101f50', back: '#f6faff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, r, col, medio, i) => [carita(x, u + r + 0.8, r * 0.13, 32, BLANCO), liso(blob(x, u + r, r * 0.42, r * 0.36), medio, 27, 60431 + i, { bevel: 1.6, shine: 0.6 }), ...[0.1, Math.PI - 0.1, -Math.PI / 2].map((a, k) => liso(rod(x, u + r, ...polar(x, u + r, r * 0.86, a), r * 0.1), '#c0cad8', 23, 60441 + i * 3 + k, { bevel: 1, shine: 0.9 })), liso(ring(blob(x, u + r, r), blob(x, u + r, r * 0.76)), col, 25, 60471 + i, { bevel: 1.6, shine: 0.6, cast: 4 })];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 35.4, 10, COLORES[i], '#3a3a4a', i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5.4, [12.4, 13.4, 12.4][i], ['#8a4a2a', '#e8432f', '#3a3a4a'][i], ['#3a3a4a', '#2f5ac0', '#e8532f'][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Bocinas: se prueban afuera, por favor. */
const bocinas = () => local({
  ...BASE, w: 214, wall: '#fcf0b8', seed: 60500, name: 'BOCINAS', board: chapa('#b88a0a', 12.4, '#fff0b0'), stripes: ['#f0cc4a', '#fffbf4'], front: '#4a3804', back: '#fffdf2',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, col, i) => [pieza(blob(x + 9.6 * s, u + 10 * s, 2.2 * s, 5.2 * s), '#8a5a0a', 29), liso(blob(x + 9 * s, u + 10 * s, 3.6 * s, 8 * s), '#ffe48a', 27, 60501 + i, { bevel: 1.4, shine: 1 }), liso(pts([x - 4 * s, u + 11.6 * s], [x - 4 * s, u + 8.4 * s], [x + 9 * s, u + 3 * s], [x + 9 * s, u + 17 * s]), ORO, 24, 60511 + i, { bevel: 2, shine: 1, cast: 4 }), carita(x - 9 * s, u + 11 * s, 0.9 * s, 30), liso(blob(x - 9 * s, u + 10 * s, 7 * s, 6.4 * s), col, 25, 60521 + i, { bevel: 2.6, shine: 0.6, cast: 4 }), liso(rect(x - 3 * s, u, x + 3 * s, u + 4 * s, 1), '#8a94a8', 20, 60531 + i, { bevel: 1 })];
    return adentro([0.16, 0.5, 0.84].map((k, i) => una(X(k), u0 + 35.4, 0.9, COLORES[i], i)), [0.25, 0.75].map((k, i) => una(X(k), u0 + 5.4, 1.2, ['#a870f0', '#3fa87a'][i], i + 3)), estantes(x0, x1, u0)); },
});
/** Llaveros: lo difícil es encontrar las llaves. */
const llaveros = () => local({
  ...BASE, w: 226, wall: '#e0d8fc', seed: 60550, name: 'LLAVEROS', board: chapa('#6a3ac0', 11.6), stripes: ['#a884f0', '#fffbf4'], front: '#281254', back: '#faf6ff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, k, col, i) => [carita(x, u - 15.6 * s, 0.9 * s, 30), liso(k === 0 ? blob(x, u - 16 * s, 7 * s) : k === 1 ? f.star(x, u - 16 * s, 9 * s) : k === 2 ? rect(x - 6.4 * s, u - 22 * s, x + 6.4 * s, u - 10 * s, 2.4 * s) : join(2 * s, blob(x - 3.4 * s, u - 13.6 * s, 4.6 * s), blob(x + 3.4 * s, u - 13.6 * s, 4.6 * s), pts([x - 7 * s, u - 15 * s], [x + 7 * s, u - 15 * s], [x, u - 23 * s])), col, 25, 60551 + i, { bevel: 2, shine: 0.8, cast: 4 }), ...[0, 1].map((q) => pieza(ring(blob(x, u - (6.4 + q * 2.4) * s, 1.5 * s), blob(x, u - (6.4 + q * 2.4) * s, 0.7 * s)), '#c0cad8', 24 - q, { shine: 1 })), liso(ring(blob(x, u - 2.4 * s, 3.8 * s), blob(x, u - 2.4 * s, 2.6 * s)), ORO, 24, 60571 + i, { bevel: 0.8, shine: 1 }), pieza(blob(x, u + 1.4 * s, 1.1 * s), '#8a5a34', 26)];
    return adentro([0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => uno(X(k), u0 + 61, 0.96, i % 4, COLORES[i], i)), [0.16, 0.39, 0.62, 0.85].map((k, i) => uno(X(k), u0 + 30, 1.04, (i + 2) % 4, COLORES[(i + 3) % 6], i + 5)), c.board(x0, x1, u0 + 63.4, '#8a5a34'), c.board(x0, x1, u0 + 32.6, '#8a5a34')); },
});
/** Calcos: cada uno da cinco kilómetros más. */
const calcos = () => local({
  ...BASE, w: 206, wall: '#fcd4e4', seed: 60600, name: 'CALCOS', board: chapa('#c82a6a', 13), stripes: ['#f07aa8', '#fffbf4'], front: '#500c2a', back: '#fff6fa',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const calco = (x, u, r, col, k, i) => [k === 0 ? pieza(f.flame(x, u - r * 0.5, r * 0.5, r * 1.1), '#ffcf3a', 27) : k === 1 ? pieza(f.star(x, u, r * 0.66), '#ffcf3a', 27) : k === 2 ? pieza(pts([x + r * 0.2, u + r * 0.7], [x - r * 0.45, u - r * 0.1], [x, u - r * 0.1], [x - r * 0.2, u - r * 0.7], [x + r * 0.45, u + r * 0.15], [x, u + r * 0.15]), '#ffcf3a', 27) : carita(x, u + r * 0.1, r * 0.13, 27, BLANCO), liso(blob(x, u, r * 0.84), col, 24, 60601 + i, { bevel: 0.8, shine: 0.7 }), liso(blob(x, u, r), BLANCO, 21, 60621 + i, { bevel: 0.8, cast: 3 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => calco(X(k), u0 + 47, 9.4, COLORES[i], i, i)), [0.19, 0.5, 0.81].map((k, i) => calco(X(k), u0 + 18, [11.4, 12.6, 11.4][i], ['#a870f0', '#e8432f', '#3fa87a'][i], [2, 3, 0][i], i + 4)), c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Manoplas: una para cada cambio. */
const manoplas = () => local({
  ...BASE, w: 214, wall: '#ccf0e8', seed: 60650, name: 'MANOPLAS', board: chapa('#1f8a7a', 11), stripes: ['#5ac8b4', '#fffbf4'], front: '#083c34', back: '#f2fffc', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, d, i) => [carita(x, u + 11 * s, 0.9 * s, 30), liso(rect(x - 6 * s, u, x + 6 * s, u + 4.4 * s, 1.4 * s), BLANCO, 27, 60651 + i, { bevel: 1.2 }), liso(join(1.2 * s, rect(x - 6.4 * s, u + 3 * s, x + 6.4 * s, u + 16 * s, 3 * s), ...[-4.8, -1.6, 1.6, 4.8].map((q, k) => rod(x + q * s, u + 14 * s, x + q * 1.14 * s, u + [20, 23, 22.4, 19][k] * s, 1.7 * s)), rod(x + d * 5 * s, u + 7 * s, x + d * 10.4 * s, u + 13 * s, 2 * s)), col, 24, 60661 + i, { bevel: 2.2, skin: 0.7, cast: 4 })];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 35.4, 0.86, COLORES[i], i % 2 ? -1 : 1, i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5.4, 1.06, ['#8a4a2a', '#ff8ab4', '#3a3a4a'][i], [1, -1, 1][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Autitos: los más rápidos de la cuadra, si hay bajada. */
const autitos = () => local({
  ...BASE, w: 226, wall: '#fcd0cc', seed: 60700, name: 'AUTITOS', board: chapa('#c8281f', 12.4), stripes: ['#f0786a', '#fffbf4'], front: '#500a08', back: '#fff7f5',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, d, i) => [pieza(blob(x + d * 2 * s, u + 11.4 * s, 1.1 * s, 1.5 * s), NEGRO, 32), pieza(blob(x + d * 7 * s, u + 11.4 * s, 1.1 * s, 1.5 * s), NEGRO, 32), liso(rect(x + d * 4.4 * s - 6 * s, u + 8.6 * s, x + d * 4.4 * s + 6 * s, u + 14 * s, 2 * s), '#c8f0ff', 28, 60701 + i, { bevel: 1, shine: 1 }), ...[-7, 7].map((q, k) => [pieza(blob(x + q * s, u + 3.4 * s, 1.5 * s), '#e8ecf4', 31), liso(blob(x + q * s, u + 3.4 * s, 3.4 * s), GOMA, 29, 60711 + i * 2 + k, { bevel: 1.2 })]), pieza(blob(x + d * 13 * s, u + 6.4 * s, 1.4 * s), '#fff4a0', 30, { shine: 1 }), liso(join(2 * s, rect(x - 14 * s, u + 3 * s, x + 14 * s, u + 9 * s, 3 * s), rect(x - 8 * s + d * 2 * s, u + 7 * s, x + 8 * s + d * 2 * s, u + 16 * s, 4 * s)), col, 24, 60731 + i, { bevel: 2.4, shine: 0.8, cast: 4 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 35.4, 0.98, COLORES[i], i % 2 ? -1 : 1, i)), [0.25, 0.75].map((k, i) => uno(X(k), u0 + 5.4, 1.3, ['#3fa87a', '#a870f0'][i], i ? -1 : 1, i + 3)), estantes(x0, x1, u0)); },
});

// ================================================================== paredones

/** La largada: los bichos en sus autitos, todos con la primera puesta. */
function paredonLargada() {
  const W = 292;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 60761 + i));
  const bicho = (x, u, piel, orejas, auto) => [[-1, 1].map((d) => [P(blob(x - 2 + d * 4, u + 26, 1.4, 1.8), '#2f2a3a', 0), P(blob(x - 2 + d * 4, u + 26.4, 2.8, 3.2), BLANCO, 1)]), P(blob(x - 2, u + 20.4, 3, 2), '#a82a3a', 1), P(blob(x - 2, u + 24, 9, 8), piel, 2), P(join(0, ...[-1, 1].map((d) => (orejas === 'largas' ? blob(x - 2 + d * 4, u + 36, 2.4, 7) : orejas === 'puntas' ? pts([x - 2 + d * 2, u + 29], [x - 2 + d * 9, u + 27], [x - 2 + d * 8, u + 37]) : blob(x - 2 + d * 7, u + 31, 3.6)))), piel, 3), ...[-15, 15].map((q) => [P(blob(x + q, u + 3, 2.4), '#e8ecf4', 0), P(blob(x + q, u + 3, 6), '#35323e', 1)]), P(f.star(x + 13, u + 11.4, 3.4), BLANCO, 1), P(join(2, rect(x - 23, u + 2, x + 20, u + 15, 5), pts([x + 14, u + 15], [x + 14, u + 3], [x + 29, u + 5])), auto, 2)];
  return casa(W, '#c8ecfc', top, [
    bicho(48, 9, '#ffb04a', 'puntas', '#4f9af0'), bicho(122, 22, '#ff9ac0', 'largas', '#ffcf3a'), bicho(194, 9, '#a8784a', 'redondas', '#e8432f'),
    // La bandera, con sus cuadros pintados.
    ...Array.from({ length: 20 }, (_, k) => { const [i, j] = [k % 5, Math.floor(k / 5)]; return P(rect(236 + i * 9, 48 + j * 9 + 2 * Math.sin(i * 1.3), 245 + i * 9, 57 + j * 9 + 2 * Math.sin(i * 1.3), 0), (i + j) % 2 ? '#2f2a3a' : BLANCO, 4); }), P(rod(234, 8, 234, 88, 2), '#c98d4e', 4),
    ...[[20, 78], [88, 84], [160, 80]].map(([x, u]) => P(join(0, blob(x, u, 10, 5), blob(x + 8, u - 1, 7, 4)), BLANCO, 5)), P(rect(-2, 0, W + 2, 24, 0), '#7a7e92', 6), ...[0, 1, 2, 3, 4, 5, 6].map((k) => P(rect(k * 44 + 6, 19, k * 44 + 28, 21.4, 0), '#ffe8a0', 5)), P(rect(-2, 24, W + 2, 31, 0), '#6ac07a', 6),
    tabla(-1, top - 1, W + 1, top + 4, '#e8532f', 60781, { cast: 4 }), wall(0, W, top, '#8ad0f4', { seed: 60783, rough: 0.6 }),
  ]);
}
/** La tortuga que llegó primera porque salió el martes. */
function paredonTortuga() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 60791 + i));
  return casa(W, '#fce8c0', top, [
    // La tortuga y su copa.
    ...[-1, 1].map((d) => [P(blob(150 + d * 4, 50, 1.5, 2), '#2f2a3a', 0), P(blob(150 + d * 4, 50.6, 3.4, 4), BLANCO, 1)]), P(curva([[144, 42], [148, 40], [153, 40], [157, 42]], 1.2), '#2a6a3a', 1), P(blob(150, 46, 12, 12), '#8ad06a', 2), P(rod(136, 24, 148, 40, 6), '#8ad06a', 3),
    ...[[84, 38], [104, 44], [122, 34], [96, 26], [114, 22]].map(([x, u]) => P(blob(x, u, 7, 6), '#e0a84a', 2)), P(both(blob(104, 18, 42, 38), rect(50, 16, 160, 70, 0)), '#b8702a', 3), ...[74, 130].map((x) => P(rect(x - 7, 7, x + 7, 20, 4), '#8ad06a', 4)), P(pts([62, 18], [50, 12], [64, 24]), '#8ad06a', 4),
    P(join(1, both(blob(186, 52, 11, 18), rect(170, 20, 200, 52, 0)), rect(183, 24, 189, 36, 0), rect(177, 20, 195, 25, 1)), ORO, 3), P(f.star(186, 44, 5), BLANCO, 2), P(rod(162, 36, 178, 40, 3.4), '#8ad06a', 2),
    // La cinta de la llegada y la liebre, que recién aparece.
    { ...P(rect(-2, 74, W + 2, 90, 0), BLANCO, 5), color: damero(8) },
    ...[-1, 1].map((d) => P(blob(252 + d * 2.6, 24, 1.1, 1.5), '#2f2a3a', 1)), P(blob(252, 23, 8, 7), '#c8b0a0', 2), ...[-1, 1].map((d) => P(blob(252 + d * 3.4, 35, 2.2, 7), '#c8b0a0', 3)), P(blob(266, 15, 12, 7), '#c8b0a0', 3),
    P(rect(-2, 0, W + 2, 9, 0), '#6ab06a', 6), P(rect(-2, 9, W + 2, 13, 0), '#f4d48a', 6), tabla(-1, top - 1, W + 1, top + 4, '#3fa87a', 60811, { cast: 4 }), wall(0, W, top, '#ffd07a', { seed: 60813, rough: 0.6 }),
  ]);
}
/** El paredón de las petunias, con lugar para una cartelera. */
function paredonPetunias() {
  const W = 216;
  const flores = ['#e85ac0', '#a84af0', '#ffffff'];
  return casa(W, '#f4e0e4', 100, [
    ...[[13, 60821], [203, 60823]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 26 })), ...[[60, 60825], [158, 60827]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 18 })), molding(0, W, [[94, 100, 3]], '#e4dcd0', { seed: 60829, cast: 4 }),
    { ...plinth(0, W, 8, '#5a5a6a', { seed: 60831 }), soft: true }, brickWall(0, W, 100, { seed: 60833, colors: ['#c8745a', '#d88a6c', '#b8644c'], mortar: '#f0dcc8' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Boxes: se entra, cambian las cuatro zapatillas y se sale. */
const esquinaBoxes = () => esquina({
  side: 'left', wall: '#d4e0f4', trim: '#ffffff', front: '#14284a', name: 'BOXES', board: { bg: '#2a4a8a', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#ff8a3a', '#fffdfa'], back: '#f6f9ff', lit: '#e0ecff', seed: 60840,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 60841 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const bidon = (x, u, s, col, i) => [carita(x - 1 * s, u + 9 * s, 0.9 * s, 30, BLANCO), liso(rod(x + 5 * s, u + 17 * s, x + 11 * s, u + 23 * s, 1.5 * s), ORO, 24, 60843 + i, { bevel: 1 }), liso(cut(join(1.4 * s, rect(x - 9 * s, u, x + 8 * s, u + 16 * s, 2.4 * s), rect(x - 7 * s, u + 14 * s, x + 4 * s, u + 20 * s, 2 * s)), rect(x - 4.6 * s, u + 15.4 * s, x + 1.6 * s, u + 17.8 * s, 1 * s)), col, 25, 60853 + i, { bevel: 2.2, shine: 0.7, cast: 4 })];
    const goma = (x, u, r, i) => [pieza(blob(x, u + r, r * 0.2), '#e8432f', 28), liso(blob(x, u + r, r * 0.54), '#c8d0dc', 25, 60863 + i, { bevel: 1.4, shine: 0.9 }), liso(blob(x, u + r, r), GOMA, 22, 60873 + i, { bevel: 2.6, cast: 4 })];
    return adentro([0.14, 0.39, 0.64, 0.88].map((k, i) => (i % 2 ? goma(X(k), u0 + 35.4, 9, i) : bidon(X(k), u0 + 35.4, 0.92, ['#e8432f', 0, '#3fa87a'][i], i))), [0.18, 0.5, 0.82].map((k, i) => (i === 1 ? bidon(X(k), u0 + 5.4, 1.16, '#ff8a3a', 5) : goma(X(k), u0 + 5.4, 11.6, i + 4))), c.board(x0, x1, u0 + 34, '#8a94a8'), c.board(x0, x1, u0 + 4, '#8a94a8', 2.6)); },
});
/** Medallas: hay una por llegar, aunque sea caminando. */
const esquinaMedallas = () => esquina({
  side: 'right', wall: '#fcecc0', trim: '#ffffff', front: '#5a3404', name: 'MEDALLAS', board: { bg: '#b87a0a', fg: '#ffffff', edge: '#fff0b0', cap: 11, lit: BLANCO }, stripes: ['#f4bc3a', '#ffffff'], back: '#fffcf0', lit: '#fff0c0', seed: 60880,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 60881, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, cinta, metal, i) => [carita(x, u + 8 * s, s, 31), liso(ring(blob(x, u + 7.4 * s, 7.4 * s), blob(x, u + 7.4 * s, 5.8 * s)), BLANCO, 28, 60883 + i, { bevel: 0.6, shine: 1 }), liso(blob(x, u + 7.4 * s, 8 * s), metal, 25, 60893 + i, { bevel: 2, shine: 1, cast: 4 }), ...[-1, 1].map((d) => liso(pts([x - 2.4 * s, u + 14 * s], [x + 2.4 * s, u + 14 * s], [x + d * 6 * s + 2.4 * s, u + 25 * s], [x + d * 6 * s - 2.4 * s, u + 25 * s]), d > 0 ? cinta : BLANCO, 20 - d, 60903 + i * 2 + d, { bevel: 0.8, cast: 2 }))];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => una(X(k), u0 + 35.4, 0.82, COLORES[i], [ORO, '#c8d0dc', '#d8945a', ORO][i], i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.06, ['#a870f0', '#e8432f', '#3fa87a'][i], ['#c8d0dc', ORO, '#d8945a'][i], i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const RIACHUELO = {
  'casa-bolido': bolido,
  'casa-cubierta': cubierta,
  'casa-copa': copaGrande,
  'casa-piloto': piloto,
  'casa-volante': volante,
  'casa-velocimetro': velocimetro,
  'casa-semaforo': semaforo,
  'casa-podio': podio,
  cubiertas,
  volantes,
  bocinas,
  llaveros,
  calcos,
  manoplas,
  autitos,
  'paredon-largada': paredonLargada,
  'paredon-tortuga': paredonTortuga,
  'paredon-petunias': paredonPetunias,
  'esquina-boxes': esquinaBoxes,
  'esquina-medallas': esquinaMedallas,
};
