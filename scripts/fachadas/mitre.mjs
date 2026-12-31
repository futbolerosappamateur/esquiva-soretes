// Las casas de Villa General Mitre, el barrio espacial: el marciano, Saturno, el astronauta, el satélite, el observatorio, el sol,
// el cometa y el módulo lunar; los negocios para viajeros del espacio, los murales y las dos esquinas.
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
const [ORO, NEGRO, BLANCO, CREMA, PLATA, ROJO, AZUL] = ['#e8b040', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de', '#e8432f', '#3f7fd0'];
const mod = (a, b) => ((a % b) + b) % b;
const arco = (x, u, r, a0, a1, w, n = 14) => curva(Array.from({ length: n + 1 }, (_, i) => polar(x, u, r, lerp(a0, a1, i / n))), w);
const [VERDE, NARANJA] = ['#7ad05a', '#ff9a3a'];
/** Una carita de ojos grandes, siempre de buen humor. */
const ojos = (x, u, d, r, tall, i) => [-1, 1].flatMap((k) => [pieza(blob(x + k * d, u - r * 0.1, r * 0.48, r * 0.6), NEGRO, tall + 5), pieza(blob(x + k * d - r * 0.16, u + r * 0.24, r * 0.17), BLANCO, tall + 8), liso(blob(x + k * d, u, r, r * 1.1), BLANCO, tall, 43800 + i + k, { bevel: r * 0.4 })]);
const sonrisa = (x, u, w, col, tall, r = 1.6) => pieza(curva([[x - w, u + w * 0.22], [x - w * 0.5, u - w * 0.06], [x, u - w * 0.16], [x + w * 0.5, u - w * 0.06], [x + w, u + w * 0.22]], r), col, tall);
/** Un planetita con su franja, y el anillo si le toca. */
const planeta = (x, u, r, a, b, tall, i, anillo) => [...(anillo ? [liso(both(ring(blob(x, u, r * 1.75, r * 0.5), blob(x, u, r * 1.4, r * 0.32)), rect(x - r * 2, u - r, x + r * 2, u - r * 0.05)), anillo, tall + 6, 43810 + i, { bevel: 1, shine: 0.6 })] : []), { d: blob(x, u, r), color: (px, y) => (mod(H - y - u + 0.12 * (px - x) + 40 * r, r * 0.8) < r * 0.28 ? hex(b) : hex(a)), tall, bevel: r * 0.7, skin: 0.2, shine: 0.5, cast: 3 }, ...(anillo ? [liso(ring(blob(x, u, r * 1.75, r * 0.5), blob(x, u, r * 1.4, r * 0.32)), anillo, tall - 3, 43830 + i, { bevel: 1, shine: 0.6 })] : [])];
/** Las estrellitas pintadas en la pared. */
const estrellitas = (list, col = '#fff4b0') => list.map(([x, u, r = 4]) => pieza(f.star(x, u, r), col, 5));
const cohetito = (x, u, s, col, i, tall = 17) => [liso(blob(x, u + 15 * s, 2.8 * s), '#9ae0ff', tall + 5, 43850 + i, { bevel: 1.2, shine: 1 }), pieza(blob(x, u + 15 * s, 4 * s), BLANCO, tall + 3), ...[-1, 1].map((d) => liso(pts([x + d * 4 * s, u + 10 * s], [x + d * 10 * s, u + 2 * s], [x + d * 4 * s, u + 4 * s]), '#ffcf3a', tall - 1, 43860 + i, { bevel: 1.4, cast: 2 })), { d: join(1 * s, blob(x, u + 14 * s, 6 * s, 11 * s), pts([x - 4 * s, u + 20 * s], [x + 4 * s, u + 20 * s], [x, u + 28 * s])), color: (px, y) => (H - y > u + 20 * s ? hex('#ffcf3a') : hex(col)), tall, bevel: 3 * s, skin: 0.1, shine: 0.6, cast: 3 }, liso(f.flame(x, u - 1 * s, 3 * s, 6 * s), '#ff8a2a', tall - 3, 43870 + i, { bevel: 1 })];

// ================================================================== casas

/** El marciano: vino de visita y se quedó por las empanadas. */
function marciano() {
  const W = 356;
  const m = 138;
  return casa(W, '#d8c8f8', 131, [
    // Tres ojos, y ninguno pierde de vista el mate.
    ...ojos(m, 84, 27, 9, 30, 0), pieza(blob(m, 93, 5, 6.4), NEGRO, 37), pieza(blob(m - 2, 97, 1.9), BLANCO, 40), liso(blob(m, 94, 10.6, 11.6), BLANCO, 32, 43001, { bevel: 4 }),
    sonrisa(m, 67, 14, '#2f6a24', 32), ...[-1, 1].map((d) => liso(blob(m + d * 40, 68, 7, 4.6), '#ff9ab4', 28, 43003 + d, { bevel: 2 })),
    ...[-1, 1].flatMap((d) => [liso(blob(m + d * 40, 124, 7), '#ff5aa8', 26, 43006 + d, { bevel: 4, shine: 1, cast: 4 }), liso(curva([[m + d * 22, 104], [m + d * 28, 116], [m + d * 39, 122]], 3), '#4a9a34', 16, 43009 + d, { bevel: 2, cast: 3 })]),
    alto(door(m, 38, 46, '#8a4ae0', { rise: 14, trim: '#ffe08a', seed: 43011 }), 28), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 40, 36, 8, '#ffe08a', 43012 + i), 26)),
    ...[-1, 1].map((d) => liso(join(5, rod(m + d * 56, 40, m + d * 80, 54, 8), ...[-0.3, 0.5, 1.3].map((a) => blob(m + d * (84 + 7 * Math.cos(a)), 56 + 9 * Math.sin(a), 4.6))), '#6ac04a', 23, 43015 + d, { bevel: 6, cast: 5 })),
    liso(join(10, blob(m, 82, 58, 34), blob(m, 34, 52, 44)), VERDE, 18, 43017, { bevel: 16, cast: 9 }),
    windowAt(326, 28, 32, 38, { trim: BLANCO, frame: '#5a3a90', arch: 10, seed: 43019 }), flowerBox(326, 18, 38, 43021, { flowers: ['#ff7ab4', '#8ae05a'] }), ...estrellitas([[20, 72], [262, 74], [292, 66, 3]]),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 43023, cast: 5 }), plinth(0, W, 9, '#7a5ab0', { seed: 43025 }), wall(0, W, 88, '#b89af0', { seed: 43027, damp: 0.1 }), cielo(W, 43029),
  ], { lamps: [{ x: m - 40, up: 36, r: 26, k: 0.9 }, { x: m + 40, up: 36, r: 26, k: 0.9 }, { x: 326, up: 48, r: 30, k: 0.7 }] });
}

/** Saturno: el anillo es para colgar la ropa. */
function saturno() {
  const W = 372;
  const m = 160;
  const aro = (r) => ring(blob(m, 70, 122 * r, 25 * r), blob(m, 72, 90 * r, 13 * r));
  return casa(W, '#c0dcf8', 130, [
    ojos(m, 99, 18, 9, 32, 3), sonrisa(m, 88, 10, '#8a4a1a', 34), alto(door(m, 38, 44, '#3f7fd0', { rise: 13, trim: CREMA, seed: 43041 }), 42),
    [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 38, 34, 8.6, CREMA, 43043 + i), 28)),
    { d: both(aro(1), rect(m - 130, 40, m + 130, 68)), color: (x, y) => mixColor(hex('#ff9ac4'), hex('#b86ae0'), 0.5 + 0.5 * Math.sin((H - y) * 0.9)), tall: 38, bevel: 3, skin: 0.2, shine: 0.6, cast: 8 },
    { d: blob(m, 60, 66, 63), color: (x, y) => { const k = mod(H - y + 0.12 * (x - m) + 3 * Math.sin(x * 0.05), 25); return k < 9 ? hex('#f0a050') : mixColor(hex('#ffd07a'), hex('#ffc060'), k / 25); }, tall: 18, bevel: 22, skin: 0.4, shine: 0.3, cast: 9 },
    { d: aro(1), color: hex('#d880d0'), tall: 11, bevel: 3, skin: 0.2, shine: 0.6, cast: 6 },
    windowAt(342, 26, 32, 38, { trim: BLANCO, frame: '#2f62a8', arch: 10, seed: 43047 }), windowAt(24, 26, 26, 34, { trim: BLANCO, frame: '#2f62a8', arch: 9, seed: 43049 }), ...estrellitas([[302, 78], [46, 78, 3]]),
    molding(0, W, [[84, 92, 4]], BLANCO, { seed: 43051, cast: 5 }), plinth(0, W, 9, '#3a5a90', { seed: 43053 }), wall(0, W, 90, '#6aa4e0', { seed: 43055, damp: 0.1 }), cielo(W, 43057),
  ], { lamps: [{ x: m - 38, up: 34, r: 26, k: 0.9 }, { x: m + 38, up: 34, r: 26, k: 0.9 }, { x: 342, up: 46, r: 30, k: 0.7 }, { x: 24, up: 44, r: 28, k: 0.7 }] });
}

/** El astronauta: no se saca el casco ni para dormir. */
function astronauta() {
  const W = 352;
  const m = 136;
  return casa(W, '#f8d0b8', 131, [
    // La cara adentro del visor.
    ojos(m, 92, 15, 8, 32, 6), sonrisa(m, 79, 10, '#8a4a2a', 32), ...[-1, 1].map((d) => liso(blob(m + d * 25, 83, 5, 3.4), '#ff9a8a', 30, 43061 + d, { bevel: 1.6 })), liso(join(3, blob(m - 12, 107, 12, 6), blob(m + 8, 109, 14, 6)), '#8a4a24', 30, 43063, { bevel: 3 }), liso(blob(m, 90, 32, 23), '#ffd0a4', 26, 43064, { bevel: 6 }), pieza(arco(m, 90, 34, 2.2, 2.9, 2), BLANCO, 27, { shine: 1 }), liso(rect(m - 41, 65, m + 41, 116, 22), '#5a7ac0', 22, 43065, { bevel: 2, shine: 0.9 }), liso(rect(m - 47, 60, m + 47, 121, 27), '#c4d0de', 20, 43066, { bevel: 4, shine: 0.8, cast: 3 }),
    ...[-1, 1].map((d) => liso(blob(m + d * 59, 90, 8, 12), '#ff7a3a', 22, 43067 + d, { bevel: 4 })), liso(blob(m, 89, 58, 40), '#ffffff', 16, 43069, { bevel: 14, cast: 8 }),
    alto(door(m, 38, 44, '#e8603a', { rise: 13, trim: '#c4d0de', seed: 43071 }), 30), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 38, 32, 8, '#c4d0de', 43073 + i), 28)), ...[['#e8432f', -46], ['#ffcf3a', -39], ['#4fae6a', -32]].map(([col, a]) => pieza(blob(m + a, 49, 2.4), col, 30, { shine: 1 })), pieza(rect(m + 30, 46, m + 48, 52, 1), '#3f7fd0', 30),
    ...[-1, 1].map((d) => [liso(blob(m + d * 90, 24, 11), '#ff7a3a', 24, 43075 + d, { bevel: 5 }), liso(rod(m + d * 56, 46, m + d * 86, 30, 12), '#f4f6fa', 20, 43078 + d, { bevel: 8, cast: 6 })]).flat(), liso(join(4, rect(m - 58, -4, m + 58, 56, 16)), '#f4f6fa', 17, 43081, { bevel: 12, cast: 8 }),
    windowAt(322, 28, 32, 38, { trim: BLANCO, frame: '#a8503a', arch: 10, seed: 43083 }), flowerBox(322, 18, 38, 43085, { flowers: ['#ffcf3a', BLANCO] }), ...estrellitas([[18, 76], [256, 76], [288, 70, 3]], '#fff8e0'),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 43087, cast: 5 }), plinth(0, W, 9, '#a85a4a', { seed: 43089 }), wall(0, W, 88, '#f09880', { seed: 43091, damp: 0.1 }), cielo(W, 43093),
  ], { lamps: [{ x: m - 38, up: 32, r: 24, k: 0.9 }, { x: m + 38, up: 32, r: 24, k: 0.9 }, { x: 322, up: 48, r: 30, k: 0.7 }] });
}

/** El satélite: agarra 400 canales, y no hay nada para ver. */
function satelite() {
  const W = 388;
  const m = 194;
  const panel = (d, i) => [alto(windowAt(m + d * 124, 48, 30, 26, { trim: '#dfe8f4', frame: '#2a3f78', seed: 43101 + i * 2, sill: false }), 22), { d: rect(m + d * 124 - 48, 36, m + d * 124 + 48, 88, 2), color: (x, y) => (mod(x - m, 16) < 1 || mod(y, 13) < 1 ? hex('#c4d8f8') : mixColor(hex('#3a62c0'), hex('#2a4494'), 0.5 + 0.5 * Math.sin(x * 0.06 + y * 0.1))), tall: 15, bevel: 2, skin: 0.1, shine: 0.8, cast: 7 }, liso(rect(m + d * 62 - 18, 58, m + d * 62 + 18, 66, 1), PLATA, 13, 43107 + i, { bevel: 2, shine: 0.8 })];
  return casa(W, '#d0f0dc', 131, [
    // La antena de plato, arriba, con su lucecita.
    pieza(blob(m + 22, 124, 4), ROJO, 34, { shine: 1 }), liso(rod(m + 4, 110, m + 21, 122, 1.6), '#8a94a8', 31, 43111, { bevel: 1.4 }), liso(blob(m + 2, 112, 25, 13), '#f4f8ff', 28, 43112, { bevel: 4, shine: 0.6 }), liso(blob(m, 110, 31, 18), '#a8b8cc', 25, 43113, { bevel: 6, shine: 0.7, cast: 6 }), 
    ojos(m, 78, 17, 9, 32, 9), sonrisa(m, 66, 10, '#8a5a10', 32), alto(door(m, 38, 46, '#3fae8a', { rise: 14, trim: CREMA, seed: 43115 }), 28),
    { d: join(3, rect(m - 46, -4, m + 46, 98, 8)), color: (x, y) => mixColor(hex('#ffd860'), hex('#e8a838'), 0.5 + 0.5 * Math.sin(x * 0.21 + 2 * Math.sin(y * 0.16)) * Math.sin(y * 0.24)), tall: 18, bevel: 8, skin: 0.8, shine: 0.7, cast: 9 }, [-1, 1].map((d, i) => panel(d, i)),
    ...[24, 362].map((x) => pieza(f.star(x, 108, 4), '#fff4b0', 3)), copa(m - 130, 0, 22, 20, 43121, { size: 3.6, flowers: ['#ff9ac0', BLANCO], blooms: 8 }), copa(m + 130, 0, 22, 20, 43123, { size: 3.6, flowers: ['#ff9ac0', BLANCO], blooms: 8 }),
    molding(0, W, [[90, 97, 4]], BLANCO, { seed: 43125, cast: 5 }), plinth(0, W, 9, '#4a8a78', { seed: 43127 }), wall(0, W, 95, '#90d4b8', { seed: 43129, damp: 0.1 }), cielo(W, 43131),
  ], { lamps: [-1, 1].map((d) => ({ x: m + d * 124, up: 61, r: 34, k: 0.9 })) });
}

/** El observatorio: de día mira las palomas. */
function observatorio() {
  const W = 360;
  const m = 142;
  const E = (a, b) => [m + 14 + a * Math.cos(0.62) - b * Math.sin(0.62), 92 + a * Math.sin(0.62) + b * Math.cos(0.62)];
  return casa(W, '#c8d0f8', 131, [
    // El telescopio, que se asoma por la cúpula.
    liso(rod(...E(50, -10), ...E(50, 10), 3), ORO, 40, 43141, { bevel: 2, shine: 0.9 }), liso(rod(...E(24, -8.4), ...E(24, 8.4), 2.6), ORO, 40, 43142, { bevel: 2, shine: 0.9 }), liso(join(0, pts(E(-6, -6), E(50, -10), E(50, 10), E(-6, 6))), '#e8603a', 34, 43143, { bevel: 6, shine: 0.6, cast: 7 }),
    liso(pts([m - 6, 74], [m + 34, 74], [m + 40, 108], [m + 12, 121]), '#2a3060', 28, 43144, { bevel: 1 }), ...[-50, -26].map((a) => pieza(curva([[m + a, 74], [m + a * 0.9, 96], [m + a * 0.5, 116]], 1), '#8a9cc0', 27)),
    { d: both(blob(m, 74, 64, 52), rect(m - 70, 72, m + 70, 132)), color: hex('#dfe8f8'), tall: 20, bevel: 16, skin: 0.3, shine: 0.7, cast: 9 }, liso(rect(m - 70, 66, m + 70, 76, 2), ORO, 30, 43147, { bevel: 3, shine: 0.7, cast: 5 }),
    alto(door(m, 38, 46, '#5a4ac0', { rise: 14, trim: CREMA, seed: 43149 }), 28), [-1, 1].map((d, i) => alto(windowAt(m + d * 43, 24, 20, 28, { trim: CREMA, frame: '#5a4ac0', arch: 8, seed: 43151 + i * 2 }), 26)), brickWall(m - 64, m + 64, 68, { seed: 43155, colors: ['#e0a078', '#d08a64', '#eab08a'], mortar: '#fff0e0' }),
    windowAt(330, 28, 32, 38, { trim: BLANCO, frame: '#3f4a9a', arch: 10, seed: 43157 }), flowerBox(330, 18, 38, 43159, { flowers: ['#ffcf3a', '#ff8ab4'] }), ...estrellitas([[24, 74], [44, 58, 3], [248, 72], [286, 76, 3]]),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 43161, cast: 5 }), plinth(0, W, 9, '#4a54a0', { seed: 43163 }), wall(0, W, 88, '#8a98e4', { seed: 43165, damp: 0.1 }), cielo(W, 43167),
  ], { lamps: [{ x: m - 43, up: 40, r: 26, k: 0.9 }, { x: m + 43, up: 40, r: 26, k: 0.9 }, { x: 330, up: 48, r: 30, k: 0.7 }] });
}

/** El sol: se levanta tempranísimo. */
function sol() {
  const W = 348;
  const m = 132;
  return casa(W, '#b8e4f8', 131, [
    ojos(m, 78, 22, 10, 32, 12), ...[-1, 1].map((d) => liso(blob(m + d * 40, 64, 8, 5), '#ff8a6a', 30, 43171 + d, { bevel: 2 })), sonrisa(m, 62, 15, '#b05a10', 32),
    alto(door(m, 38, 44, '#e8432f', { rise: 13, trim: CREMA, seed: 43173 }), 34), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 37, 32, 8, CREMA, 43175 + i), 30)), liso(blob(m, 58, 56, 54), '#ffd23f', 22, 43177, { bevel: 18, shine: 0.4, cast: 8 }),
    ...Array.from({ length: 11 }, (_, k) => { const a = -0.25 + (k * (Math.PI + 0.5)) / 10; const l = k % 2 ? 80 : 92; const P = (r, g) => [m + r * Math.cos(g), 52 + r * Math.min(1, 0.92) * Math.sin(g)]; return liso(pts(P(50, a - 0.17), P(50, a + 0.17), P(l * (Math.sin(a) > 0.8 ? 0.93 : 1), a)), k % 2 ? '#ff9a3a' : '#ffb83a', 14, 43180 + k, { bevel: 4, cast: 6 }); }),
    windowAt(316, 28, 32, 38, { trim: BLANCO, frame: '#2f8ab0', arch: 10, seed: 43195 }), flowerBox(316, 18, 38, 43197, { flowers: ['#ffcf3a', '#ff7a3a'] }),
    molding(0, W, [[76, 84, 4]], BLANCO, { seed: 43199, cast: 5 }), plinth(0, W, 9, '#2f7a9a', { seed: 43201 }), wall(0, W, 82, '#5ab8d8', { seed: 43203, damp: 0.1 }), cielo(W, 43205),
  ], { lamps: [{ x: m - 37, up: 32, r: 24, k: 0.9 }, { x: m + 37, up: 32, r: 24, k: 0.9 }, { x: 316, up: 48, r: 30, k: 0.7 }, { x: m, up: 80, r: 60, k: 0.4 }] });
}

/** El cometa: pasa cada setenta y seis años, y siempre se olvida las llaves. */
function cometa() {
  const W = 384;
  const m = 112;
  const cola = (d, col, tall, i) => liso(join(6, pts(...d)), col, tall, 43211 + i, { bevel: 7, cast: 6 });
  return casa(W, '#e4d0f4', 131, [
    ojos(m, 74, 20, 9.4, 34, 15), sonrisa(m, 60, 13, '#1f5a8a', 34), ...[-1, 1].map((d) => liso(blob(m + d * 36, 62, 7, 4.6), '#ff9ac0', 32, 43215 + d, { bevel: 2 })),
    alto(door(m, 38, 44, '#ff8a3a', { rise: 13, trim: CREMA, seed: 43217 }), 36), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 32, 8, CREMA, 43219 + i), 32)), liso(blob(m, 52, 54, 52), '#7ad0f4', 24, 43221, { bevel: 18, shine: 0.6, cast: 8 }),
    cola([[m + 20, 92], [m + 36, 34], [350, 116]], '#fff0a0', 18, 0), cola([[m + 4, 102], [m + 40, 22], [306, 126], [250, 112]], '#ffc84a', 15, 1), cola([[m - 4, 102], [m + 46, 16], [330, 84], [276, 98], [292, 129]], '#ff8ac0', 12, 2),
    windowAt(344, 26, 34, 38, { trim: BLANCO, frame: '#8a3f9a', arch: 10, seed: 43225 }), flowerBox(344, 16, 40, 43227, { flowers: ['#ffcf3a', BLANCO] }), windowAt(24, 26, 28, 36, { trim: BLANCO, frame: '#8a3f9a', arch: 9, seed: 43229 }), ...estrellitas([[364, 92, 5], [34, 76, 3]], '#fff8d0'),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 43231, cast: 5 }), plinth(0, W, 9, '#9a5a94', { seed: 43233 }), wall(0, W, 88, '#dc98d4', { seed: 43235, damp: 0.1 }), cielo(W, 43237),
  ], { lamps: [{ x: m - 36, up: 32, r: 24, k: 0.9 }, { x: m + 36, up: 32, r: 24, k: 0.9 }, { x: 344, up: 46, r: 32, k: 0.7 }, { x: 24, up: 44, r: 28, k: 0.7 }] });
}

/** El módulo lunar: estacionó en 1969 y nunca le hicieron la multa. */
function modulo() {
  const W = 364;
  const m = 146;
  return casa(W, '#d4dce8', 131, [
    liso(blob(m + 34, 126, 5, 4.4), ROJO, 30, 43241, { bevel: 3, shine: 1 }), liso(rod(m + 34, 104, m + 34, 124, 1.6), '#8a94a8', 20, 43242, { bevel: 1.4 }),
    [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 21, 90, 10, '#5a6478', 43243 + i), 32)), sonrisa(m, 77, 9, '#5a6478', 32), liso(join(3, pts([m - 46, 72], [m + 46, 72], [m + 52, 92], [m + 30, 116], [m - 30, 116], [m - 52, 92])), '#e4eaf2', 22, 43247, { bevel: 8, shine: 0.5, cast: 7 }), liso(rect(m - 22, 112, m + 22, 121, 2), '#a8b4c8', 20, 43248, { bevel: 3, shine: 0.7 }),
    // El piso dorado de papel arrugado, la puerta con su escalera y las patas.
    alto(door(m, 36, 42, '#3f7fd0', { rise: 12, trim: BLANCO, seed: 43249 }), 34), { d: join(2, pts([m - 60, 22], [m - 66, 60], [m - 54, 75], [m + 54, 75], [m + 66, 60], [m + 60, 22])), color: (x, y) => mixColor(hex('#ffdc6a'), hex('#d8962a'), 0.5 + 0.5 * Math.sin(x * 0.19 + 2.4 * Math.sin(y * 0.15)) * Math.sin(y * 0.26 + x * 0.05)), tall: 24, bevel: 7, skin: 0.9, shine: 0.8, cast: 8 },
    ...[-1, 1].flatMap((d) => [liso(blob(m + d * 92, 3, 17, 6), '#c4d0de', 26, 43251 + d, { bevel: 3, shine: 0.7, cast: 4 }), liso(rod(m + d * 60, 58, m + d * 91, 6, 4), '#8a94a8', 22, 43254 + d, { bevel: 3, shine: 0.7, cast: 5 }), liso(rod(m + d * 56, 28, m + d * 80, 24, 2.6), '#a8b4c8', 20, 43257 + d, { bevel: 2, shine: 0.7 })]), liso(pts([m - 40, 24], [m + 40, 24], [m + 30, -3], [m - 30, -3]), '#5a6478', 18, 43260, { bevel: 4 }),
    windowAt(334, 28, 32, 38, { trim: BLANCO, frame: '#5a6a8a', arch: 10, seed: 43261 }), flowerBox(334, 18, 38, 43263, { flowers: [ROJO, '#ffcf3a'] }), ...estrellitas([[22, 74], [270, 74]], '#ffffff'),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 43265, cast: 5 }), plinth(0, W, 9, '#6a7488', { seed: 43267 }), wall(0, W, 88, '#a4b0c4', { seed: 43269, damp: 0.1 }), cielo(W, 43271),
  ], { lamps: [{ x: m - 21, up: 90, r: 28, k: 0.9 }, { x: m + 21, up: 90, r: 28, k: 0.9 }, { x: 334, up: 48, r: 30, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];

/** Meteoritos: cayeron en el patio, y ya que estaban… */
const meteoritos = () => local({
  ...BASE, w: 226, wall: '#e0d4c8', seed: 43400, name: 'METEORITOS', board: { bg: '#5a4a6a', fg: '#ffffff', edge: '#ff9a3a', cap: 10, lit: BLANCO }, stripes: ['#7a6a90', '#fffbf4'], front: '#322840', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, a, b, i) => [...[[-3, 9, 2.4], [4, 6, 1.8], [2, 12.6, 1.5], [-6, 5, 1.4]].map(([p, q, r]) => pieza(blob(x + p * s, u + q * s, r * s, r * 0.8 * s), b, 23)), liso(join(1.6 * s, blob(x, u + 8 * s, 9 * s, 7.4 * s), blob(x - 5 * s, u + 6 * s, 6 * s), blob(x + 5 * s, u + 10 * s, 5.4 * s)), a, 18, 43401 + i, { bevel: 4 * s, skin: 1.2, cast: 4 })];
    return adentro([0.16, 0.5, 0.84].map((k, i) => uno(X(k), u0 + 34, 0.96, ['#a88a70', '#8a94b0', '#c07a5a'][i], ['#6a5440', '#5a6480', '#844a32'][i], i)), uno(X(0.25), u0 + 4, 1.4, '#8a7a9a', '#584a6a', 3), uno(X(0.73), u0 + 4, 1.4, '#7aa88a', '#4a7458', 4), estantes(x0, x1, u0)); },
});
/** Antenas: para mirar la tele de Júpiter. */
const antenas = () => local({
  ...BASE, w: 212, wall: '#c8e0f0', seed: 43430, name: 'ANTENAS', board: { bg: '#2a5a94', fg: '#ffffff', edge: '#ffe08a', cap: 12.6, lit: BLANCO }, stripes: ['#4a86c8', '#fffbf4'], front: '#16325a', back: '#f8fcff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const plato = (x, u, s, col, i) => [pieza(blob(x + 7 * s, u + 19 * s, 1.9 * s), ROJO, 27, { shine: 1 }), pieza(rod(x, u + 12 * s, x + 6.4 * s, u + 18 * s, 0.8 * s), '#5a6478', 25), liso(blob(x + 0.6 * s, u + 13 * s, 8.4 * s, 7 * s), '#ffffff', 22, 43431 + i, { bevel: 2.4, shine: 0.7 }), liso(blob(x, u + 12.6 * s, 10.4 * s, 9 * s), col, 19, 43441 + i, { bevel: 3, shine: 0.6, cast: 3 }), liso(join(1, rod(x, u + 1 * s, x, u + 8 * s, 1.6 * s), rect(x - 6 * s, u, x + 6 * s, u + 2.4 * s, 1)), '#5a6478', 17, 43451 + i, { bevel: 1.4 })];
    const cuernitos = (x, u, i) => [...[-1, 1].flatMap((d) => [pieza(blob(x + d * 13, u + 25, 2.2), '#ffcf3a', 20, { shine: 1 }), pieza(rod(x + d * 2, u + 6, x + d * 13, u + 24, 0.9), '#8a94a8', 18, { shine: 1 })]), liso(join(1, blob(x, u + 4, 8, 5)), '#3a3f58', 20, 43461 + i, { bevel: 3, shine: 0.6, cast: 3 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => plato(X(k), u0 + 34, 0.92, ['#e8567a', '#4fae8a', '#8a5ac0'][i], i)), cuernitos(X(0.17), u0 + 5, 0), plato(X(0.5), u0 + 4, 1.2, '#ff9a3a', 3), cuernitos(X(0.83), u0 + 5, 1), estantes(x0, x1, u0)); },
});
/** Cascos: de vidrio, con respirador y para ir en bici. */
const cascos = () => local({
  ...BASE, w: 206, wall: '#f8dcc0', seed: 43470, name: 'CASCOS', board: { bg: '#d8602a', fg: '#ffffff', edge: '#fff0c0', cap: 13.4, lit: BLANCO }, stripes: ['#f08a4a', '#fffaf0'], front: '#74300f', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, vis, i) => [pieza(arco(x + 1 * s, u + 12 * s, 6 * s, 1.9, 2.8, 1 * s), BLANCO, 27, { shine: 1 }), liso(rect(x - 7 * s, u + 6 * s, x + 9 * s, u + 17.4 * s, 5 * s), vis, 24, 43471 + i, { bevel: 2, shine: 1 }), liso(rect(x - 9 * s, u + 4.2 * s, x + 11 * s, u + 19.2 * s, 6.4 * s), '#dfe6f0', 22, 43481 + i, { bevel: 1.6 }), pieza(blob(x - 10.6 * s, u + 11 * s, 2.6 * s, 3.6 * s), '#ffcf3a', 25), liso(join(1 * s, blob(x, u + 12 * s, 12 * s, 11 * s), rect(x - 9 * s, u, x + 9 * s, u + 4 * s, 1.6 * s)), col, 18, 43491 + i, { bevel: 4 * s, shine: 0.7, cast: 4 })];
    return adentro([0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 35, 0.86, ['#ffffff', '#e8432f', '#4fae6a'][i], ['#3f62b0', '#ffb84a', '#2a3060'][i], i)), [0.25, 0.75].map((k, i) => uno(X(k), u0 + 5, 1.16, ['#8a5ac0', '#ffffff'][i], ['#ff9ac0', '#e8a030'][i], i + 3)), estantes(x0, x1, u0)); },
});
/** Estrellas: por unidad o por constelación. */
const estrellas = () => local({
  ...BASE, w: 220, wall: '#d0ccf4', seed: 43510, name: 'ESTRELLAS', board: { bg: '#3a3a90', fg: '#ffffff', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#5a5ac0', '#fffbf0'], front: '#1e1e54', back: '#2a2c66', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, r, col, i, g = Math.PI / 2) => [...[-1, 1].map((d) => pieza(blob(x + d * r * 0.24, u + r * 0.06, r * 0.09, r * 0.13), NEGRO, 26)), pieza(curva([[x - r * 0.18, u - r * 0.16], [x, u - r * 0.24], [x + r * 0.18, u - r * 0.16]], r * 0.05), NEGRO, 26), liso(f.star(x, u, r, g), col, 18, 43511 + i, { bevel: r * 0.3, shine: 0.8, cast: 3, lit: hex('#fff4b0') })];
    const hilo = (x, u) => pieza(rod(x, u, x, u0 + 62, 0.5), '#c4c8f0', 12);
    return adentro([[0.1, 44, 9, '#ffe14d'], [0.3, 36, 11, '#ffffff'], [0.52, 46, 9, '#ff9ac0'], [0.72, 35, 11, '#ffd23f'], [0.92, 45, 9, '#8ae0f4']].map(([k, u, r, col], i) => [una(X(k), u0 + u, r, col, i), hilo(X(k), u0 + u)]), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 14.6, 11.4, ['#ff9a4a', '#ffe14d', '#b88af4'][i], i + 6)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Marcianitos: de peluche, y uno que dice que no. */
const marcianitos = () => local({
  ...BASE, w: 232, wall: '#d4f0c8', seed: 43540, name: 'MARCIANITOS', board: { bg: '#3f9a4a', fg: '#ffffff', edge: '#ffe08a', cap: 9.4, lit: BLANCO }, stripes: ['#62bc62', '#fffdf4'], front: '#1f4f26', back: '#fafff6',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, n, i) => { const oj = n === 1 ? [[0, 14, 3.8]] : n === 2 ? [[-3, 14, 2.8], [3, 14, 2.8]] : [[-4.4, 13, 2.3], [4.4, 13, 2.3], [0, 16, 2.6]]; return [...oj.flatMap(([a, b, r]) => [pieza(blob(x + a * s, u + b * s, r * 0.5 * s), NEGRO, 28), pieza(blob(x + a * s, u + b * s, r * s), BLANCO, 25)]), pieza(curva([[x - 2.4 * s, u + 9 * s], [x, u + 8 * s], [x + 2.4 * s, u + 9 * s]], 0.6 * s), NEGRO, 26), ...[-1, 1].flatMap((d) => [pieza(blob(x + d * 5 * s, u + 25 * s, 1.7 * s), '#ffcf3a', 20, { shine: 1 }), pieza(rod(x + d * 3 * s, u + 19 * s, x + d * 5 * s, u + 24.4 * s, 0.7 * s), col, 18), liso(rod(x + d * 6 * s, u + 5 * s, x + d * 10 * s, u + 8 * s, 1.9 * s), col, 18, 43541 + i, { bevel: 1.4 })]), liso(join(2 * s, blob(x, u + 13.4 * s, 8.6 * s, 7 * s), blob(x, u + 5 * s, 6.6 * s, 5.6 * s)), col, 20, 43551 + i, { bevel: 4 * s, skin: 0.8, cast: 3 })]; };
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => uno(X(k), u0 + 34, 0.82, ['#7ad05a', '#ff8ac0', '#6ab8f0', '#ffb04a'][i], [1, 2, 3, 2][i], i)), [0.2, 0.5, 0.8].map((k, i) => uno(X(k), u0 + 4, 1.04, ['#b88af4', '#7ad05a', '#ff7a6a'][i], [2, 3, 1][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Cohetitos: no se prenden adentro del local. */
const cohetitos = () => local({
  ...BASE, w: 216, wall: '#f8ccd0', seed: 43570, name: 'COHETITOS', board: { bg: '#c8323a', fg: '#ffffff', edge: '#ffe08a', cap: 10.8, lit: BLANCO }, stripes: ['#e8666a', '#fffaf4'], front: '#641820', back: '#fffafa', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => cohetito(X(k), u0 + 38, 0.72, ['#e8432f', '#3f8fd0', '#ffffff', '#4fae6a'][i], i)), [0.2, 0.5, 0.8].map((k, i) => cohetito(X(k), u0 + 9, 0.8, ['#8a5ac0', '#ff8a3a', '#e8567a'][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Planetas: a escala, salvo Júpiter, que no entra. */
const planetas = () => local({
  ...BASE, w: 210, wall: '#c8ecec', seed: 43600, name: 'PLANETAS', board: { bg: '#1f7a84', fg: '#ffffff', edge: '#ffcf3a', cap: 11.6, lit: BLANCO }, stripes: ['#3fa4ac', '#fffbf0'], front: '#0f3f46', back: '#f6fffe',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const pie = (x, u, i) => liso(join(1, rod(x, u + 1, x, u + 6, 1.3), rect(x - 5, u, x + 5, u + 2.2, 1)), '#a86a38', 15, 43601 + i, { bevel: 1.2 });
    return adentro(planeta(X(0.15), u0 + 45, 6.6, '#e8704a', '#c0482a', 20, 0), planeta(X(0.49), u0 + 46, 7.4, '#ffd07a', '#f0a050', 20, 1, '#d880d0'), planeta(X(0.85), u0 + 45, 7, '#5ab0e8', '#e8f8ff', 20, 2), [0.15, 0.49, 0.85].map((k, i) => pie(X(k), u0 + 34, i)), planeta(X(0.22), u0 + 17, 9.4, '#f0c090', '#c87a4a', 20, 3), planeta(X(0.75), u0 + 16.4, 8.6, '#8ae0d0', '#4ab0a8', 20, 4, '#ffcf3a'), [0.22, 0.75].map((k, i) => pie(X(k), u0 + 4, i + 3)), estantes(x0, x1, u0)); },
});

// ================================================================== paredones

/** Los planetas en fila india, como en el acto de la escuela. */
function paredonPlanetas() {
  const W = 280;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 43651 + i));
  const cara = (x, u, r) => [...[-1, 1].map((d) => P(blob(x + d * r * 0.36, u + r * 0.16, r * 0.12, r * 0.17), NEGRO, 1)), P(curva([[x - r * 0.3, u - r * 0.2], [x, u - r * 0.36], [x + r * 0.3, u - r * 0.2]], Math.max(0.8, r * 0.06)), NEGRO, 1)];
  const piernas = (x, u, col) => [-1, 1].flatMap((d) => [P(blob(x + d * 5 + 2, 5, 4, 2.4), ROJO, 2), P(rod(x + d * 4, u, x + d * 5, 6, 1.3), col, 3)]);
  return casa(W, '#b8c4f0', top, [
    ...[[74, 34, 9, '#c8b0a0'], [104, 40, 13, '#ffc07a'], [142, 40, 14, '#5ab8f0'], [176, 36, 10, '#ff7a5a'], [260, 38, 12, '#7ae0d8']].flatMap(([x, u, r, col], i) => [cara(x, u, r), ...(i === 2 ? [P(join(1, blob(x - 5, u + 8, 5, 3), blob(x + 7, u - 7, 5, 3)), '#6ad06a', 4)] : []), P(blob(x, u, r), col, 5 + i), piernas(x, u - r + 2, BLANCO)]).flat(),
    cara(216, 46, 19), P(both(ring(blob(216, 44, 32, 8), blob(216, 45, 25, 4.4)), rect(180, 30, 252, 44)), '#ff9ad0', 11), P(blob(216, 46, 19), '#ffd86a', 12), P(ring(blob(216, 44, 32, 8), blob(216, 45, 25, 4.4)), '#e880c0', 13), piernas(216, 28, BLANCO),
    cara(20, 48, 34), P(blob(20, 48, 36), '#ffd23f', 14), ...Array.from({ length: 9 }, (_, k) => { const a = -1.3 + k * 0.33; return P(pts([20 + 36 * Math.cos(a - 0.1), 48 + 36 * Math.sin(a - 0.1)], [20 + 36 * Math.cos(a + 0.1), 48 + 36 * Math.sin(a + 0.1)], [20 + 47 * Math.cos(a), 48 + 47 * Math.sin(a)]), NARANJA, 15); }),
    ...[[84, 78], [120, 70], [160, 82], [188, 70], [252, 80], [268, 64]].map(([x, u], i) => P(f.star(x, u, 3 + (i % 2)), '#fff4b0', 16)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 43671, { cast: 4 }), wall(0, W, top, '#3a3f94', { seed: 43673, rough: 0.8 }),
  ]);
}
/** La primera caminata del perro en la Luna. */
function paredonCaminata() {
  const W = 272;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 43681 + i));
  return casa(W, '#c0c8e8', top, [
    // La astronauta, el perro con su casco, y la correa.
    ...[-1, 1].map((d) => P(blob(96 + d * 4 + 2, 60, 1.5, 2), NEGRO, 1)), P(curva([[94, 55], [98, 53.6], [102, 55]], 0.8), NEGRO, 1), P(blob(98, 59, 10, 9), '#ffd0a4', 2), P(blob(98, 59, 13, 11.6), '#6a8ad0', 3), P(blob(96, 59, 16), BLANCO, 4), P(rect(88, 38, 104, 42, 1), ROJO, 5), P(rod(104, 38, 122, 34, 4), BLANCO, 6), P(join(4, rect(84, 24, 108, 46, 6), rod(88, 24, 82, 13, 5), rod(104, 24, 110, 13, 5)), '#f0f4fc', 6), P(rect(74, 26, 86, 46, 3), '#a8b4c8', 7),
    P(curva([[122, 34], [146, 30], [172, 34]], 0.9), ROJO, 8), P(blob(192, 40, 1.4), NEGRO, 1), P(blob(200, 35, 2.2, 1.8), NEGRO, 1), P(join(2, blob(188, 40, 7), blob(196, 36, 5, 3.6)), '#c08448', 9), P(blob(182, 38, 3.4, 6), '#8a5a2c', 9), P(ring(blob(189, 39, 14), blob(189, 39, 12.4)), '#dff0ff', 10), P(join(3, blob(172, 24, 15, 8), rod(162, 20, 160, 12, 2.6), rod(168, 18, 168, 12, 2.6), rod(178, 18, 178, 12, 2.6), rod(184, 22, 186, 12, 2.6)), '#c08448', 11), P(curva([[158, 26], [150, 32], [152, 40]], 2), '#c08448', 11),
    // La bandera con una pelota, la Tierra y los pozos.
    P(blob(44, 60, 5), BLANCO, 12), P(rect(28, 48, 60, 72, 1), '#4fae6a', 13), P(rod(27, 10, 27, 74, 1.2), '#fff0d0', 14), P(join(1, blob(236, 70, 6, 4), blob(246, 60, 5, 5)), '#6ad06a', 15), P(blob(240, 64, 17), '#4aa8f0', 16), ...[[52, 8, 9, 2.4], [134, 6, 12, 3], [222, 9, 13, 3], [258, 5, 8, 2]].map(([x, u, a, b]) => P(blob(x, u, a, b), '#a8aebc', 17)), P(blob(136, -6, 190, 22), '#d4d8e2', 18),
    ...[[16, 82], [62, 86], [130, 80], [152, 62], [206, 84], [262, 88], [120, 60]].map(([x, u], i) => P(f.star(x, u, 3 + (i % 2)), '#fff4b0', 19)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 43701, { cast: 4 }), wall(0, W, top, '#2f2f6a', { seed: 43703, rough: 0.8 }),
  ]);
}
/** El paredón de las retamas, con lugar para una cartelera. */
function paredonRetamas() {
  const W = 208;
  const flores = ['#ffd23f', '#ffe88a'];
  return casa(W, '#d8dcc8', 100, [
    ...[[12, 43711], [196, 43713]].map(([x, s]) => copa(x, 18, 18, 36, s, { size: 4, flowers: flores, blooms: 18 })), copa(56, 102, 44, 8, 43715, { size: 3, flowers: flores, blooms: 22 }), copa(154, 102, 44, 8, 43717, { size: 3, flowers: flores, blooms: 22 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 43719, cast: 4 }),
    { ...plinth(0, W, 8, '#5a6a7a', { seed: 43721 }), soft: true }, brickWall(0, W, 100, { seed: 43723, colors: ['#8aa4bc', '#9ab4ca', '#7a94ae'], mortar: '#e4eef4' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Crepes: finitos como un anillo de Saturno. */
const esquinaCrepes = () => esquina({
  side: 'left', wall: '#f8d4e0', trim: '#ffffff', front: '#6a2448', name: 'CREPES', board: { bg: '#c04a84', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#e07aa8', '#fffdf4'], back: '#fffafc', lit: '#ffeab0', seed: 43740,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 43741 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, salsa, fruta, i) => [...[[-5, 12], [0, 14], [5, 11]].map(([a, b]) => pieza(blob(x + a * s, u + b * s, 1.9 * s), fruta, 26, { shine: 1 })), pieza(curva([[x - 9 * s, u + 6 * s], [x - 4 * s, u + 10 * s], [x + 1 * s, u + 6 * s], [x + 6 * s, u + 10 * s]], 1.1 * s), salsa, 25, { shine: 0.9 }), liso(pts([x - 13 * s, u + 3 * s], [x + 13 * s, u + 3 * s], [x + 7 * s, u + 14 * s], [x - 8 * s, u + 12 * s]), '#f4c878', 20, 43743 + i, { bevel: 2.4 * s, skin: 0.8, cast: 2 }), liso(blob(x, u + 2.4 * s, 15 * s, 2.2 * s), BLANCO, 18, 43753 + i, { bevel: 1.2, shine: 0.8, cast: 3 })];
    return adentro([0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 35, 0.92, ['#6a3418', '#e8567a', '#e8a030'][i], ['#e8432f', '#6a4ac0', '#ffe14d'][i], i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5, 1.14, ['#e8567a', '#6a3418', '#6a3418'][i], ['#ffe14d', '#e8432f', '#8ad05a'][i], i + 3)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Tacos: los de comer, no los de bailar. */
const esquinaTacos = () => esquina({
  side: 'right', wall: '#c8ecd8', trim: '#ffffff', front: '#1f5a3a', name: 'TACOS', board: { bg: '#2f9a62', fg: '#ffffff', edge: '#ffe08a', cap: 13.6, lit: BLANCO }, stripes: ['#e8603a', '#ffffff'], back: '#fbfffa', lit: '#ffeab8', seed: 43780,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 43781, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, i) => { const media = (r, du) => both(blob(x, u + 2 * s + du, r * s), rect(x - 20 * s, u + 2 * s, x + 20 * s, u + 30 * s)); return [...[[-6, 5], [1, 7], [6, 4], [-1, 3.6]].map(([a, b]) => pieza(blob(x + a * s, u + b * s, 0.8 * s), '#d89a3a', 25)), liso(media(12, 0), '#ffd05a', 21, 43783 + i, { bevel: 2.6 * s, skin: 0.6, cast: 2 }), ...[-0.2, 0.3, 0.8, 1.3, 1.8, 2.3, 2.8, 3.3].map((a, k) => pieza(blob(...polar(x, u + 3 * s, 12.4 * s, Math.max(0.12, Math.min(3.02, a))), 2.6 * s), ['#6ad04a', '#e8432f', '#8a4a24', '#8ae05a'][(k + i) % 4], 19)), liso(media(13, 3 * s), '#f0b840', 16, 43793 + i, { bevel: 2 }), liso(rect(x - 14 * s, u, x + 14 * s, u + 2.6 * s, 1), BLANCO, 24, 43803 + i, { bevel: 1, shine: 0.8, cast: 3 })]; };
    return adentro([0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 35, 0.92, i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5, 1.14, i + 3)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const MITRE = {
  'casa-marciano': marciano,
  'casa-saturno': saturno,
  'casa-astronauta': astronauta,
  'casa-satelite': satelite,
  'casa-observatorio': observatorio,
  'casa-sol': sol,
  'casa-cometa': cometa,
  'casa-modulo': modulo,
  meteoritos,
  antenas,
  cascos,
  estrellas,
  marcianitos,
  cohetitos,
  planetas,
  'paredon-planetas': paredonPlanetas,
  'paredon-caminata': paredonCaminata,
  'paredon-retamas': paredonRetamas,
  'esquina-crepes': esquinaCrepes,
  'esquina-tacos': esquinaTacos,
};
