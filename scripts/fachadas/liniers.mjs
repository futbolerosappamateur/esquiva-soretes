// Las casas de Liniers, el barrio de las herramientas: el martillo, la tenaza, el destornillador, el taladro, la lata de
// pintura, la carretilla, el casco y la cinta métrica; los negocios del taller, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas ni modelos de nadie.
import { both, cut, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar, texto } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, ORO] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 55000 + i }), flowerBox(x, 18, 38, 55002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
/** Madera con sus vetas, parada o acostada. */
const madera = (a, b, acostada = false) => (x, y) => mixColor(hex(a), hex(b), 0.5 + 0.5 * Math.sin((acostada ? y : x) * 0.42 + 1.6 * Math.sin((acostada ? x : y) * 0.05)));
const acero = (a = '#b8c4d4', b = '#dce6f0') => (x, y) => mixColor(hex(a), hex(b), 0.5 + 0.5 * Math.sin((x + y) * 0.07));
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 55050 + i, ...more });
/** Un engranaje pintado en la pared, de los que no muerden. */
const engranaje = (x, u, r, col) => blando([pieza(cut(join(0.6, blob(x, u, r), ...Array.from({ length: 8 }, (_, k) => rod(x, u, ...polar(x, u, r * 1.26, (k * TAU) / 8), r * 0.2))), blob(x, u, r * 0.42)), col, 5, { cast: 2 })]);
/** Una tuerca de seis lados. */
const hexagono = (x, u, r, giro = 0) => pts(...Array.from({ length: 6 }, (_, k) => polar(x, u, r, giro + (k * TAU) / 6)));

// ================================================================== casas

/** El martillo: cuando golpea la puerta, se entera toda la cuadra. */
function martillo() {
  const W = 384;
  const m = 150;
  return casa(W, '#d4ecf4', 131, [
    ojos(m - 22, 102, 15, 9, 50, 0), sonrisa(m - 22, 86, 11, '#4a5a70', 48), cachetes(m - 22, 89, 30, '#ff9aa8', 46, 0),
    alto(door(m, 34, 46, '#3f8ac8', { rise: 13, trim: CREMA, seed: 55011 }), 40), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 34, 50, 7.4, CREMA, 55012 + i), 36)),
    // La cabeza, con la uña para sacar clavos.
    liso(rect(m - 100, 76, m - 82, 126, 5), '#e8432f', 42, 55014, { bevel: 4, shine: 0.7, cast: 6 }), grande(rect(m - 84, 80, m + 34, 122, 8), acero(), 40, 0, { bevel: 9, shine: 0.9 }),
    grande(cut(join(5, rect(m + 20, 84, m + 50, 118, 6), pts([m + 44, 118], [m + 76, 110], [m + 100, 78], [m + 78, 86], [m + 46, 88])), rod(m + 76, 92, m + 104, 78, 2.6)), acero('#a8b4c8', '#ccd8e6'), 38, 1, { shine: 0.9 }),
    // El mango hace de casa.
    grande(rect(m - 48, -4, m + 48, 84, 9), madera('#e8a45a', '#f8c484'), 28, 2), liso(rect(m - 52, 62, m + 52, 72, 3), '#e8432f', 34, 55017, { bevel: 2.6, cast: 4 }),
    ventana(346, '#3a6a9a', ['#ff5a8a', BLANCO], 0), engranaje(26, 100, 12, '#ffffff'), engranaje(284, 96, 14, '#ffffff'), engranaje(304, 68, 9, '#ffe08a'), cierre(W, 82, '#4a7a9a', '#a8d4e8', 0),
  ], luces([[m - 34, 50], [m + 34, 50]], 346));
}

/** La tenaza: abraza fuerte a las visitas. */
function tenaza() {
  const W = 380;
  const m = 148;
  const boca = (d) => cut(both(join(4, blob(m, 94, 46, 40), rect(m - 14, 60, m + 14, 84, 4)), d < 0 ? rect(m - 90, 50, m - 1.6, 150, 0) : rect(m + 1.6, 50, m + 90, 150, 0)), blob(m, 100, 22, 20));
  return casa(W, '#fce8c0', 131, [
    ...[-1, 1].flatMap((d, i) => [pieza(blob(m + d * 33, 97, 4, 5), NEGRO, 58), pieza(blob(m + d * 33 - 1.4, 100, 1.5), BLANCO, 60), liso(blob(m + d * 33, 98, 8.6, 9.4), BLANCO, 52, 55071 + i, { bevel: 3.4 })]), sonrisa(m, 72, 10, '#3a4458', 56),
    // El tornillo del medio y la boca, que agarra una pelota.
    liso(blob(m, 103, 15), '#ff5a8a', 44, 55074, { bevel: 8, shine: 0.9, cast: 4 }), pieza(curva([[m - 14, 103], [m, 99], [m + 14, 103]], 1.4), BLANCO, 47), ...[-1, 1].map((d, i) => grande(boca(d), acero('#a8b8cc', '#d0dcea'), 40, 10 + i, { shine: 0.9 })),
    alto(door(m, 34, 42, '#2f9a7a', { rise: 12, trim: CREMA, seed: 55075 }), 36), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 32, 30, 8, CREMA, 55076 + i), 32)),
    // Los mangos, forrados.
    ...[-1, 1].map((d, i) => grande(curva([[m + d * 10, 66], [m + d * 48, 52], [m + d * 64, 26], [m + d * 62, 2]], 11), '#e8432f', 42, 12 + i, { color: (x, y) => mixColor(hex('#d8321f'), hex('#ff6a4a'), 0.5 + 0.5 * Math.sin(y * 0.6)) })),
    liso(both(blob(m, 0, 62, 66), rect(m - 70, -4, m + 70, 80, 0)), '#ffc85a', 24, 55078, { bevel: 7, cast: 6 }),
    ventana(344, '#a8402a', ['#ffcf3a', BLANCO], 4), engranaje(24, 92, 12, '#ffb05a'), engranaje(258, 104, 11, '#ffb05a'), engranaje(288, 80, 15, '#ffffff'), cierre(W, 82, '#c0703a', '#ffd49a', 4),
  ], luces([[m - 32, 30], [m + 32, 30]], 344));
}

/** El destornillador: la casa da vueltas, pero siempre para el mismo lado. */
function destornillador() {
  const W = 372;
  const m = 142;
  const mango = join(8, rect(m - 58, -4, m + 58, 70, 12), rect(m - 44, 56, m + 44, 90, 10));
  return casa(W, '#e0dcfa', 131, [
    ojos(m, 74, 15, 9, 48, 6), sonrisa(m, 59, 11, '#7a2a0a', 46), cachetes(m, 62, 31, '#ff8a8a', 44, 6),
    alto(door(m, 34, 38, '#3f6ac8', { rise: 11, trim: CREMA, seed: 55091 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 38, 32, 8.4, CREMA, 55092 + i), 40)),
    // Las canaletas, para que no patine.
    ...[-54, 54].map((d) => liso(rod(m + d, 4, m + d, 62, 3), '#d85a14', 38, 55094 + d, { bevel: 2 })), ...[-22, 22].map((d) => liso(rod(m + d, 86, m + d * 0.9, 92, 2), '#d85a14', 38, 55096 + d, { bevel: 1.4 })), grande(mango, (x, y) => mixColor(hex('#ff7a24'), hex('#ffa04a'), 0.5 + 0.5 * Math.sin(x * 0.16 + y * 0.02)), 30, 20, { shine: 0.9, bevel: 10 }),
    liso(rect(m - 24, 86, m + 24, 96, 3), '#3a4458', 28, 55098, { bevel: 2.6, shine: 0.7, cast: 4 }), grande(join(2, rect(m - 8, 92, m + 8, 124, 2), pts([m - 8, 116], [m + 8, 116], [m + 15, 130], [m + 11, 139], [m - 11, 139], [m - 15, 130])), acero(), 26, 21, { bevel: 4, shine: 1 }),
    ventana(336, '#5a4ab0', ['#ff8a3a', BLANCO], 8), engranaje(24, 98, 12, '#ffffff'), engranaje(252, 96, 15, '#ffffff'), engranaje(284, 72, 10, '#ffcf8a'), cierre(W, 82, '#6a5ab0', '#bcb4ee', 8),
  ], luces([[m - 38, 32], [m + 38, 32]], 336));
}

/** El taladro: prohibido a la hora de la siesta. */
function taladro() {
  const W = 408;
  const m = 150;
  return casa(W, '#d8f0d4', 131, [
    ojos(m - 20, 103, 15, 9.4, 50, 9), sonrisa(m - 20, 87, 11, '#0f4a3a', 48), cachetes(m - 20, 90, 30, '#ff9ab0', 46, 9),
    // Las ranuras, el portabrocas y la mecha.
    ...[0, 1, 2].map((k) => pieza(rod(m - 74, 92 + k * 8, m - 62, 92 + k * 8, 1.6), '#0f4a3a', 46)), liso(rect(m + 42, 80, m + 54, 120, 4), ORO, 42, 55111, { bevel: 3, shine: 0.7, cast: 5 }), grande(pts([m + 52, 84], [m + 78, 90], [m + 78, 110], [m + 52, 116]), '#4a5468', 38, 30, { color: acero('#4a5468', '#6a748a'), bevel: 4 }),
    ...[0, 1, 2, 3].map((k) => liso(rod(m + 84 + k * 10, 94, m + 90 + k * 10, 106, 2), BLANCO, 38, 55112 + k, { bevel: 1.4, shine: 1 })), grande(pts([m + 76, 94], [m + 118, 94], [m + 130, 100], [m + 118, 106], [m + 76, 106]), acero('#98a8bc', '#c4d0de'), 34, 31, { bevel: 3, shine: 1 }),
    grande(rect(m - 84, 78, m + 46, 124, 14), '#2fa88a', 36, 32, { color: (x, y) => mixColor(hex('#23987a'), hex('#4cc4a4'), 0.5 + 0.5 * Math.sin(x * 0.05 + y * 0.06)), bevel: 11 }),
    // El gatillo, el mango y la batería.
    liso(join(2, rect(m + 24, 56, m + 36, 76, 4)), '#e8432f', 34, 55118, { bevel: 3, shine: 0.8, cast: 4 }), alto(door(m - 18, 34, 44, '#e8703a', { rise: 13, trim: CREMA, seed: 55119 }), 44), [-1, 1].map((d, i) => alto(ojoDeBuey(m - 18 + d * 42, 13, 7, CREMA, 55120 + i), 42)),
    liso(rect(m - 84, -4, m + 48, 26, 6), '#3a4458', 32, 55122, { bevel: 5, cast: 6 }), grande(rect(m - 54, 10, m + 22, 86, 8), '#23987a', 30, 33),
    ventana(372, '#2f7a5a', ['#ff5a8a', ORO], 12), engranaje(24, 96, 12, '#ffffff'), engranaje(310, 104, 14, '#ffffff'), engranaje(328, 76, 9, '#ffe08a'), engranaje(236, 64, 11, '#ffffff'), cierre(W, 82, '#3a8a5a', '#a4d8a0', 12),
  ], luces([[m - 60, 13, 20], [m + 24, 13, 20]], 372));
}

/** La lata de pintura: nunca alcanza para la última pared. */
function lata() {
  const W = 388;
  const m = 152;
  const gotas = [[-60, 74], [-44, 88], [-28, 66], [-10, 92], [10, 82], [28, 62], [45, 86], [61, 72]];
  return casa(W, '#fff0d8', 131, [
    ojos(m, 74, 16, 9.4, 50, 12), sonrisa(m, 58, 11, '#2a3a6a', 48), cachetes(m, 61, 32, '#ff9ab0', 46, 12),
    alto(door(m, 34, 38, '#e8432f', { rise: 11, trim: CREMA, seed: 55131 }), 44), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 32, 9, CREMA, 55132 + i), 40)),
    // La pintura, que se escapó un poco.
    grande(join(2, rect(m - 70, 94, m + 70, 104, 3), ...gotas.map(([d, u]) => rod(m + d, 100, m + d, u, 6.6))), '#ff5a9a', 42, 40, { bevel: 5, shine: 1, cast: 6 }), liso(blob(m, 105, 72, 9), '#ff7ab0', 38, 55134, { bevel: 3, shine: 1 }),
    liso(ring(rect(m - 76, 94, m + 76, 110, 7), rect(m - 70, 97, m + 70, 120, 5)), '#c0ccdc', 36, 55135, { bevel: 2.4, shine: 0.9 }),
    // La brocha, puesta a remojar.
    grande(join(2, rod(m + 34, 108, m + 54, 134, 6)), madera('#e0a050', '#f4c080'), 32, 41, { bevel: 4 }),
    ...[-1, 1].map((d, i) => liso(blob(m + d * 74, 84, 6), '#a8b4c8', 44, 55136 + i, { bevel: 3, shine: 0.9 })), pieza(curva([[m - 75, 84], [m - 96, 50], [m - 84, 14]], 1.8), '#a8b4c8', 43, { shine: 0.9 }),
    grande(rect(m - 74, -4, m + 74, 100, 6), (x, y) => (H - y > 14 && H - y < 78 ? hex('#8ad0f4') : mixColor(hex('#c0ccdc'), hex('#e4ecf4'), 0.5 + 0.5 * Math.sin(x * 0.06))), 26, 42, { bevel: 8 }), liso(blob(m + 92, 0, 26, 4), '#ff5a9a', 30, 55138, { bevel: 2, shine: 1 }),
    ventana(352, '#c0483a', ['#5ab0f0', BLANCO], 16), ...[['#5ab84a', 24, 98, 11], ['#4f9af0', 272, 100, 14], [ORO, 298, 76, 9]].map(([col, x, u, r]) => blando([pieza(join(1, blob(x, u, r, r * 0.8), ...[0, 1.3, 2.4, 3.6, 5].map((a) => blob(...polar(x, u, r * 1.25, a), r * 0.24))), col, 5, { shine: 0.7 })])), cierre(W, 82, '#c0803a', '#ffdca0', 16),
  ], luces([[m - 42, 32], [m + 42, 32]], 352));
}

/** La carretilla: se muda sin desarmar nada. */
function carretilla() {
  const W = 404;
  const m = 160;
  const batea = pts([m - 104, 104], [m + 96, 104], [m + 70, 18], [m - 62, 18]);
  return casa(W, '#d4e8fc', 131, [
    ojos(m + 6, 84, 16, 9.4, 50, 15), sonrisa(m + 6, 68, 11, '#0f4a24', 48), cachetes(m + 6, 71, 32, '#ffb0a0', 46, 15),
    alto(door(m + 6, 34, 46, '#e8703a', { rise: 13, trim: CREMA, seed: 55151 }), 44), [-1, 1].map((d, i) => alto(ojoDeBuey(m + 6 + d * 42, 44, 8.4, CREMA, 55152 + i), 40)),
    // La rueda de adelante y la pata de atrás.
    liso(blob(m - 78, 24, 6), ORO, 58, 55154, { bevel: 3, shine: 0.9 }), ...Array.from({ length: 5 }, (_, k) => pieza(rod(m - 78, 24, ...polar(m - 78, 24, 17, k * 1.257 + 0.3), 2), BLANCO, 54)), liso(blob(m - 78, 24, 18), '#e8432f', 50, 55155, { bevel: 3 }), grande(blob(m - 78, 24, 28), '#3a3a48', 46, 50, { bevel: 6, shine: 0.3 }),
    liso(curva([[m + 62, 44], [m + 76, 2], [m + 92, 2]], 4), '#e8a41a', 34, 55156, { bevel: 3, cast: 5 }), liso(curva([[m - 78, 24], [m - 40, 14], [m + 70, 20], [m + 126, 62]], 4.4), '#e8a41a', 36, 55157, { bevel: 3, cast: 5 }), liso(rod(m + 112, 52, m + 130, 65, 6), '#3a3a48', 40, 55158, { bevel: 3 }),
    // La batea, cargada de ladrillos.
    liso(rect(m - 108, 100, m + 100, 108, 3.4), '#8ae0a0', 40, 55159, { bevel: 3, shine: 0.7, cast: 5 }), grande(batea, '#3fb05a', 32, 51, { color: (x, y) => mixColor(hex('#2f9a4a'), hex('#5ac874'), 0.5 + 0.5 * Math.sin(x * 0.04 + y * 0.05)), bevel: 8 }), liso(rect(m - 30, -4, m + 42, 30, 4), '#8a94a8', 28, 55160, { bevel: 4 }),
    ...[[0, 6], [1, 4], [2, 2]].flatMap(([r, n]) => Array.from({ length: n }, (_, k) => liso(rect(m - 4 + (k - n / 2) * 25, 106 + r * 9, m + 19.6 + (k - n / 2) * 25, 114.4 + r * 9, 1.6), ['#e07a4a', '#d06a3a', '#ec8c5c'][(k + r) % 3], 28 - r, 55161 + r * 8 + k, { bevel: 2, skin: 0.9, cast: 4 }))),
    ventana(368, '#2f6ab0', ['#ff5a8a', ORO], 20), engranaje(24, 96, 12, '#ffffff'), engranaje(304, 100, 14, '#ffffff'), engranaje(326, 74, 9, '#ffe08a'), cierre(W, 82, '#3f6aa8', '#a0c8f0', 20),
  ], luces([[m - 36, 44], [m + 48, 44]], 368));
}

/** El casco: lo único del barrio que no se abolla. */
function casco() {
  const W = 388;
  const m = 154;
  const cupula = both(blob(m, 26, 92, 100), rect(m - 110, 26, m + 110, 140, 0));
  return casa(W, '#dcecf8', 131, [
    ojos(m, 76, 17, 9.8, 54, 18), sonrisa(m, 59, 12, '#8a5a0a', 52), cachetes(m, 62, 34, '#ff9a7a', 50, 18),
    alto(door(m, 34, 42, '#3f7ad0', { rise: 12, trim: BLANCO, seed: 55181 }), 50), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 50, 46, 9.4, BLANCO, 55182 + i), 44)),
    // La linterna de la frente.
    liso(blob(m, 108, 9), '#fff8c0', 52, 55184, { bevel: 4, shine: 1 }), liso(blob(m, 108, 13), '#4a5468', 48, 55185, { bevel: 3, shine: 0.7, cast: 5 }),
    liso(rect(m - 112, 16, m + 112, 30, 6), '#f0a81a', 42, 55186, { bevel: 4, shine: 0.7, cast: 8 }), ...[-46, 46].map((d, i) => liso(both(curva([[m + d * 1.34, 28], [m + d * 1.14, 80], [m + d * 0.7, 124]], 5), cupula), '#ffe07a', 40, 55187 + i, { bevel: 4, shine: 0.8 })), liso(both(rect(m - 8, 100, m + 8, 132, 4), rect(0, 0, W, 131, 0)), '#ffe07a', 42, 55189, { bevel: 4, shine: 0.8 }),
    grande(cupula, (x, y) => mixColor(hex('#ffbe1a'), hex('#ffd850'), 0.5 + 0.5 * Math.sin(x * 0.03 + y * 0.04)), 30, 60, { bevel: 16, shine: 0.8 }), liso(rect(m - 78, -4, m + 78, 22, 3), '#e8dcc8', 26, 55190, { bevel: 3 }),
    ventana(352, '#3a6ab0', ['#ff8a3a', BLANCO], 24), engranaje(22, 92, 12, '#ffffff'), engranaje(276, 104, 13, '#ffffff'), engranaje(300, 78, 9, '#ffe08a'), cierre(W, 82, '#4a6a98', '#a8c8e8', 24),
  ], luces([[m - 50, 46], [m + 50, 46], [m, 108, 30]], 352));
}

/** La cinta métrica: mide exactamente lo que mide. */
function cinta() {
  const W = 420;
  const m = 140;
  return casa(W, '#fcdce4', 131, [
    ojos(m, 92, 15, 9.2, 54, 21), sonrisa(m, 77, 11, '#5a3a0a', 52), cachetes(m, 80, 30, '#ff8a9a', 50, 21),
    alto(door(m, 34, 42, '#8a5ac8', { rise: 12, trim: CREMA, seed: 55201 }), 50), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 50, 34, 9, CREMA, 55202 + i), 44)),
    liso(ring(blob(m, 76, 44), blob(m, 76, 38)), '#3a3a48', 42, 55204, { bevel: 3, shine: 0.6 }), liso(blob(m, 76, 40), '#ffe89a', 38, 55205, { bevel: 4 }),
    // La cinta, estirada hasta la otra punta, con su gancho.
    ...[1, 2, 3].map((n) => texto(String(n), 9, m + 74 + n * 32, 15, '#e8432f', 44)), ...Array.from({ length: 15 }, (_, k) => pieza(rod(m + 80 + k * 8, 25, m + 80 + k * 8, k % 4 ? 22.4 : 19.6, 0.7), NEGRO, 44)), liso(rect(m + 196, 2, m + 202, 30, 1.4), '#a8b4c8', 46, 55206, { bevel: 2, shine: 0.9, cast: 4 }), liso(rect(m + 60, 7, m + 198, 26, 1), '#fff6d0', 40, 55207, { bevel: 1.4, cast: 5 }),
    liso(rect(m + 62, 4, m + 82, 32, 3), '#3a3a48', 46, 55208, { bevel: 3 }), liso(rect(m - 40, 118, m - 4, 132, 5), '#e8432f', 28, 55209, { bevel: 4, shine: 0.8, cast: 4 }),
    grande(join(8, rect(m - 78, -4, m + 78, 90, 10), blob(m - 8, 76, 66, 46)), (x, y) => mixColor(hex('#ffb81a'), hex('#ffd45a'), 0.5 + 0.5 * Math.sin(x * 0.04 - y * 0.05)), 30, 70, { bevel: 12, shine: 0.7 }),
    ventana(386, '#b0487a', [ORO, BLANCO], 28), engranaje(22, 104, 11, '#ffffff'), engranaje(256, 98, 14, '#ffffff'), engranaje(296, 74, 10, '#ffffff'), engranaje(334, 102, 12, '#ffcf8a'), cierre(W, 82, '#b0587a', '#f8b4c8', 28),
  ], luces([[m - 50, 34], [m + 50, 34]], 386));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Una latita con cosas asomadas. */
const tarro = (x, u, s, col, i) => [liso(rect(x - 9 * s, u + 3 * s, x + 9 * s, u + 7 * s, 0), BLANCO, 27, 55301 + i, { bevel: 0.7 }), liso(rect(x - 9.4 * s, u, x + 9.4 * s, u + 11 * s, 1.6), col, 24, 55311 + i, { bevel: 1.6, shine: 0.8, cast: 4 })];

/** Clavos: el que sobra siempre es el torcido. */
const clavos = () => local({
  ...BASE, w: 206, wall: '#dce4f0', seed: 55320, name: 'CLAVOS', board: { bg: '#4a5a78', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#7a8cb0', '#fffbf4'], front: '#242e44', back: '#f6f9ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const clavo = (x, u, s, a, i) => { const p = (d) => polar(x, u, d * s, Math.PI / 2 + a); return [liso(rod(p(18)[0] - 3.4 * s * Math.cos(a), p(18)[1] - 3.4 * s * Math.sin(a), p(18)[0] + 3.4 * s * Math.cos(a), p(18)[1] + 3.4 * s * Math.sin(a), 1.5 * s), '#8a98b0', 21, 55321 + i, { bevel: 1, shine: 0.9 }), liso(rod(...p(0), ...p(18), 1.3 * s), '#b4c0d4', 19, 55341 + i, { bevel: 1, shine: 0.9, cast: 3 })]; };
    return adentro([0.17, 0.5, 0.83].map((k, i) => [tarro(X(k), u0 + 35.4, 1, COLORES[i], i), [-0.4, -0.1, 0.16, 0.44].map((a, j) => clavo(X(k) + a * 10, u0 + 40, 0.9, -a * 0.7, i * 4 + j))]), [0.14, 0.36, 0.58, 0.8].map((k, i) => clavo(X(k) + 3, u0 + 6, [1, 1.24, 1.1, 1.3][i], [0.1, -0.12, 0.16, -0.06][i], 13 + i)), estantes(x0, x1, u0)); },
});
/** Tornillos: vienen con rosca, pero no de las de comer. */
const tornillos = () => local({
  ...BASE, w: 236, wall: '#fce8b8', seed: 55370, name: 'TORNILLOS', board: { bg: '#c8801a', fg: '#ffffff', edge: '#fff0b0', cap: 11, lit: BLANCO }, stripes: ['#f0b04a', '#fffbf4'], front: '#5a380a', back: '#fffcf0', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [pieza(rod(x - 4 * s, u + 20.4 * s, x + 4 * s, u + 20.4 * s, 0.8 * s), NEGRO, 26), ...[3, 7, 11, 15].map((q) => pieza(rod(x - 3.6 * s, u + q * s, x + 3.6 * s, u + (q + 1.6) * s, 0.8 * s), BLANCO, 25, { shine: 1 })), liso(both(blob(x, u + 18 * s, 7 * s, 5 * s), rect(x - 9 * s, u + 17.6 * s, x + 9 * s, u + 30 * s, 0)), col, 23, 55371 + i, { bevel: 1.8, shine: 0.9, cast: 3 }), liso(pts([x - 3.6 * s, u + 18 * s], [x + 3.6 * s, u + 18 * s], [x + 2.6 * s, u + 3 * s], [x, u - 0.4], [x - 2.6 * s, u + 3 * s]), col, 19, 55391 + i, { bevel: 1.4, shine: 0.9, cast: 4 })];
    const tuerca = (x, u, r, col, i) => liso(cut(hexagono(x, u, r), blob(x, u, r * 0.44)), col, 20, 55411 + i, { bevel: 2, shine: 0.9, cast: 4 });
    return adentro([0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => uno(X(k), u0 + 35.6, 0.86, COLORES[(i + 1) % 6], i)), uno(X(0.18), u0 + 6, 1.08, '#8a98b0', 6), uno(X(0.82), u0 + 6, 1.08, '#8a98b0', 7), [0.37, 0.52, 0.66].map((k, i) => tuerca(X(k), u0 + 13 + (i === 1 ? 2 : 0), i === 1 ? 9 : 7, [ORO, '#4f9af0', '#e8432f'][i], i)), estantes(x0, x1, u0)); },
});
/** Martillos: se prueban afuera, por favor. */
const martillos = () => local({
  ...BASE, w: 236, wall: '#fcd8cc', seed: 55430, name: 'MARTILLOS', board: { bg: '#b83a24', fg: '#ffffff', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#ec7a5a', '#fffbf4'], front: '#4a1408', back: '#fff8f4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, cab, man, i) => [liso(join(1, rect(x - 9 * s, u + 19 * s, x + 4 * s, u + 27 * s, 1.6), pts([x + 3 * s, u + 27 * s], [x + 12 * s, u + 20 * s], [x + 3 * s, u + 20.6 * s])), cab, 23, 55431 + i, { bevel: 2, shine: 0.9, cast: 4 }), liso(rod(x - 1 * s, u, x - 1 * s, u + 22 * s, 2.1 * s), man, 19, 55445 + i, { bevel: 1.6, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 36, 0.78, ['#a8b4c8', '#e8432f', '#3f9a5a', '#a8b4c8'][i], ['#e8a45a', '#4f9af0', ORO, '#a870f0'][i], i)), [0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 6, 0.9, ['#4f9af0', '#a8b4c8', ORO][i], ['#e8a45a', '#e8432f', '#3a4458'][i], i + 5)), estantes(x0, x1, u0)); },
});
/** Pinceles: finitos, gordos y despeinados. */
const pinceles = () => local({
  ...BASE, w: 222, wall: '#d4f4dc', seed: 55460, name: 'PINCELES', board: { bg: '#2f9a5a', fg: '#ffffff', edge: '#ffe08a', cap: 11.8, lit: BLANCO }, stripes: ['#6ac88a', '#fffbf4'], front: '#124a28', back: '#f6fff8', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, a, col, i) => [liso(join(1, rect(x - a * s, u + 14 * s, x + a * s, u + 19 * s, 0), blob(x, u + 21 * s, a * s, 5 * s)), col, 20, 55461 + i, { bevel: 1.6, skin: 1, cast: 4 }), liso(rect(x - a * 1.06 * s, u + 11 * s, x + a * 1.06 * s, u + 15 * s, 0.6), '#c0ccdc', 23, 55475 + i, { bevel: 1, shine: 0.9 }), liso(rod(x, u, x, u + 11 * s, 1.5 * s), '#c98d4e', 19, 55489 + i, { bevel: 1, cast: 3 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => [tarro(X(k), u0 + 35.4, 0.96, COLORES[(i + 3) % 6], i + 4), [-6, 0, 6].map((d, j) => uno(X(k) + d, u0 + 38, 0.82, 2.6, COLORES[(i + j) % 6], i * 3 + j))]), [0.14, 0.38, 0.62, 0.86].map((k, i) => uno(X(k), u0 + 5.6, 0.98, 6.6, COLORES[i + 1], i + 9)), estantes(x0, x1, u0)); },
});
/** Candados: la llave se vende al lado, en otro barrio. */
const candados = () => local({
  ...BASE, w: 226, wall: '#e8dcf8', seed: 55520, name: 'CANDADOS', board: { bg: '#6a3ab0', fg: '#ffffff', edge: '#ffe08a', cap: 11.4, lit: BLANCO }, stripes: ['#a07ad8', '#fffbf4'], front: '#2c1250', back: '#fbf7ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i, cara) => [...(cara ? [[-1, 1].map((d) => pieza(blob(x + d * 3.4 * s, u + 8 * s, 1.1 * s, 1.5 * s), NEGRO, 27)), sonrisa(x, u + 4 * s, 2.6 * s, NEGRO, 27, 0.7)] : [pieza(join(0, blob(x, u + 7.6 * s, 1.9 * s), rod(x, u + 7 * s, x, u + 3.4 * s, 0.9 * s)), NEGRO, 26)]), liso(rect(x - 8.4 * s, u, x + 8.4 * s, u + 13 * s, 2.4 * s), col, 22, 55521 + i, { bevel: 2.2, shine: 0.9, cast: 4 }), liso(both(ring(blob(x, u + 14 * s, 6.4 * s, 9 * s), blob(x, u + 14 * s, 3.6 * s, 6.2 * s)), rect(x - 9 * s, u + 11 * s, x + 9 * s, u + 30 * s, 0)), '#b4c0d4', 18, 55535 + i, { bevel: 1.2, shine: 0.9 })];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 35.6, 0.88, [ORO, '#4f9af0', '#e8432f', '#5ab84a'][i], i, i % 2)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5.6, [0.96, 1.16, 0.96][i], ['#ff8ab4', ORO, '#a870f0'][i], i + 5, i === 1)), estantes(x0, x1, u0)); },
});
/** Resortes: cuidado al abrir la caja. */
const resortes = () => local({
  ...BASE, w: 222, wall: '#c8f0f4', seed: 55550, name: 'RESORTES', board: { bg: '#1f8aa0', fg: '#ffffff', edge: '#ffe08a', cap: 11.8, lit: BLANCO }, stripes: ['#5ac0d0', '#fffbf4'], front: '#0c404c', back: '#f4feff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, n, col, i, sale) => [...(sale ? [[-1, 1].map((d) => [pieza(blob(x + d * 2.6 * s, u + (n * 3.6 + 6.4) * s, 0.9 * s, 1.2 * s), NEGRO, 29)]), liso(blob(x, u + (n * 3.6 + 5.4) * s, 6 * s), sale, 24, 55551 + i, { bevel: 2.6, shine: 0.6, cast: 3 })] : []), ...Array.from({ length: n }, (_, k) => [liso(rod(x - 6 * s, u + (k * 3.6 + 1.4) * s, x + 6 * s, u + (k * 3.6 + 3) * s, 1.3 * s), col, 22, 55565 + i * 8 + k, { bevel: 1, shine: 0.9, cast: 2 })])];
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => uno(X(k), u0 + 35.4, 0.96, [5, 3, 5, 4][i], COLORES[i], i, i === 1 ? '#ffd0a8' : i === 3 ? '#8ad05a' : null)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5.4, 1.16, [5, 4, 5][i], COLORES[(i + 3) % 6], i + 4, i === 1 ? '#ffcf3a' : null)), estantes(x0, x1, u0)); },
});
/** Overoles: con un bolsillo para cada cosa que se pierde. */
const overoles = () => local({
  ...BASE, w: 222, wall: '#cce0fc', seed: 55640, name: 'OVEROLES', board: { bg: '#2f5ab8', fg: '#ffffff', edge: '#ffe08a', cap: 11.8, lit: BLANCO }, stripes: ['#6a94e0', '#fffbf4'], front: '#122a5a', back: '#f4f8ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [...[-1, 1].map((d) => pieza(blob(x + d * 4.6 * s, u + 32 * s, 1.3 * s), ORO, 27, { shine: 1 })), liso(rect(x - 3.6 * s, u + 24 * s, x + 3.6 * s, u + 29 * s, 0.8), BLANCO, 26, 55641 + i, { bevel: 0.8 }), ...[-1, 1].map((d) => liso(rod(x + d * 4.6 * s, u + 32 * s, x + d * 5.4 * s, u + 42 * s, 1.4 * s), col, 20, 55651 + i * 2 + d, { bevel: 1 })), liso(join(1, rect(x - 6.4 * s, u + 20 * s, x + 6.4 * s, u + 34 * s, 1.4), pts([x - 9 * s, u + 22 * s], [x + 9 * s, u + 22 * s], [x + 10 * s, u], [x + 2 * s, u], [x, u + 12 * s], [x - 2 * s, u], [x - 10 * s, u])), col, 22, 55665 + i, { bevel: 2, skin: 0.6, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 12, [1.06, 0.84, 1.06, 0.84][i], ['#3f6ac8', '#e8432f', '#3fa87a', '#ff8a3a'][i], i)), pieza(rod(x0 + 2, u0 + 57, x1 - 2, u0 + 57, 1.2), '#8a5a34', 16), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});

// ================================================================== paredones

/** La orquesta: serrucho, tachos y una llave que desafina. */
function paredonOrquesta() {
  const W = 290;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 55701 + i));
  const cara = (x, u, s = 1) => [[-1, 1].map((d) => [P(blob(x + d * 5 * s + 1, u + 0.6, 1.5 * s), BLANCO, 0), P(blob(x + d * 5 * s, u, 3 * s, 3.8 * s), '#2f2a3a', 1)]), P(curva([[x - 4 * s, u - 6 * s], [x, u - 8 * s], [x + 4 * s, u - 6 * s]], 1.1 * s), '#2f2a3a', 1)];
  const nota = (x, u, col) => P(join(0, blob(x, u, 4, 3), rod(x + 3.4, u, x + 3.4, u + 13, 1), rod(x + 3.4, u + 13, x + 9, u + 10, 1.4)), col, 5);
  return casa(W, '#f4dcc0', top, [
    // El serrucho, que canta con el arco.
    cara(60, 48), P(rod(24, 30, 96, 76, 1.6), '#8a4a24', 2), P(join(0, rect(44, 8, 76, 26, 6)), '#e8a45a', 3), P(pts([46, 24], [74, 24], [70, 88], [56, 88], ...Array.from({ length: 8 }, (_, k) => [k % 2 ? 50 : 45, 84 - k * 7.6])), '#dce6f0', 4),
    // Los tachos.
    cara(146, 30, 1.1), ...[-1, 1].map((d) => P(rod(146 + d * 34, 78, 146 + d * 14, 56, 1.8), '#e8a45a', 1)), P(blob(146, 50, 29, 6), '#fff6e0', 2), P(rect(118, 4, 174, 50, 5), '#e8432f', 4), ...[[104, '#4f9af0'], [188, '#5ab84a']].flatMap(([x, col]) => [P(blob(x, 30, 15, 4), '#fff6e0', 3), P(rect(x - 15, 4, x + 15, 30, 3), col, 5)]),
    // La llave.
    cara(238, 46, 0.9), P(rod(252, 40, 268, 54, 2.4), '#8a98b0', 3), P(cut(join(2, rect(228, 4, 248, 62, 7), blob(238, 74, 18, 16)), rect(232, 74, 244, 96, 2)), '#a8b8d0', 4),
    nota(98, 74, '#a83a8a'), nota(206, 70, '#2f7ab8'), nota(18, 60, '#2f9a5a'), nota(272, 74, '#d8405a'), P(rect(-2, 0, W + 2, 12, 0), '#c8804a', 7),
    tabla(-1, top - 1, W + 1, top + 4, '#a86a3a', 55721, { cast: 4 }), wall(0, W, top, '#ffe0a0', { seed: 55723, rough: 0.6 }),
  ]);
}
/** La obra: las hormigas terminan antes de lo prometido. */
function paredonObra() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 55731 + i));
  const hormiga = (x, u, s, carga) => [P(blob(x + 9.4 * s, u + 10 * s, 1.1 * s), BLANCO, 0), P(both(blob(x + 9 * s, u + 11 * s, 6 * s), rect(x, u + 12 * s, x + 20 * s, u + 24 * s, 0)), ORO, 1), P(join(0, blob(x - 9 * s, u + 7 * s, 7 * s, 5 * s), blob(x, u + 7 * s, 4 * s), blob(x + 9 * s, u + 9 * s, 5.4 * s), ...[-6, 0, 5].flatMap((d) => [rod(x + d * s, u + 5 * s, x + (d - 2) * s, u, 0.8 * s)]), rod(x + 11 * s, u + 13 * s, x + 16 * s, u + 18 * s, 0.7 * s)), '#8a2f24', 3), ...(carga ? [P(rect(x - 12 * s, u + 13 * s, x + 2 * s, u + 20 * s, 1), carga, 2)] : [])];
  return casa(W, '#c8e8f4', top, [
    hormiga(36, 8, 1.1, '#e8703a'), hormiga(84, 8, 1, '#ffcf3a'), hormiga(126, 8, 1.1, '#e8703a'), hormiga(198, 60, 0.9, null), hormiga(262, 8, 1, null),
    // La casita a medio hacer, con su escalera y su grúa de ramitas.
    ...[0, 1, 2, 3, 4, 5].flatMap((r) => Array.from({ length: 5 - Math.max(0, r - 3) }, (_, k) => P(rect(162 + k * 16 + (r % 2) * 4, 8 + r * 8.4, 176 + k * 16 + (r % 2) * 4, 15 + r * 8.4, 1), (k + r) % 2 ? '#e8784a' : '#d8683a', 4))), P(join(0, rod(150, 6, 158, 60, 1.4), rod(140, 6, 148, 60, 1.4), ...[1, 2, 3, 4, 5].map((k) => rod(140 + k * 1.5, 6 + k * 9, 151 + k * 1.5, 6 + k * 9, 1.2))), '#a8683a', 3),
    P(join(0, rod(252, 30, 252, 84, 2), rod(252, 84, 206, 90, 1.8), rod(212, 89, 212, 78, 0.8)), '#8a5a2a', 5), P(blob(56, 74, 12), '#ffe07a', 6), ...[[104, 76], [150, 84]].map(([x, u]) => P(join(2, blob(x - 9, u, 9, 5), blob(x + 2, u + 2, 10, 7), blob(x + 12, u, 8, 5)), BLANCO, 6)), P(rect(-2, 0, W + 2, 9, 0), '#7ab84a', 7),
    tabla(-1, top - 1, W + 1, top + 4, '#3f7a98', 55751, { cast: 4 }), wall(0, W, top, '#8ad0f0', { seed: 55753, rough: 0.6 }),
  ]);
}
/** El paredón de las dalias, con lugar para una cartelera. */
function paredonDalias() {
  const W = 216;
  const flores = ['#ff6a4a', '#ffb04a', '#ff8ab4'];
  return casa(W, '#dce4e0', 100, [
    ...[[13, 55761], [203, 55763]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 22 })), ...[[60, 55765], [158, 55767]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 16 })), molding(0, W, [[94, 100, 3]], '#d8d0c0', { seed: 55769, cast: 4 }),
    { ...plinth(0, W, 8, '#6a5a4a', { seed: 55771 }), soft: true }, brickWall(0, W, 100, { seed: 55773, colors: ['#d8a888', '#e0b494', '#cc9a7a'], mortar: '#f4e8dc' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Salteñas: se comen paradas y con cuidado, que chorrean. */
const esquinaSaltenas = () => esquina({
  side: 'left', wall: '#fce0b4', trim: '#ffffff', front: '#5a2a0a', name: 'SALTEÑAS', board: { bg: '#c8581a', fg: '#ffffff', edge: '#fff0b0', cap: 11, lit: BLANCO }, stripes: ['#ffa04a', '#fffdf4'], back: '#fffaf0', lit: '#ffe0a8', seed: 55780,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 55781 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, i) => [liso(join(0, ...Array.from({ length: 8 }, (_, k) => { const a = Math.PI * (0.06 + k * 0.126); return blob(x + 11 * s * Math.cos(a), u + 1 * s + 9 * s * Math.sin(a), 2.1 * s); })), '#e8a04a', 25, 55783 + i, { bevel: 1.2 }), liso(both(blob(x, u + 1 * s, 11.6 * s, 9.6 * s), rect(x - 20 * s, u, x + 20 * s, u + 20 * s, 0)), ['#f4b85a', '#eca846', '#f8c470'][i % 3], 20, 55793 + i, { bevel: 3.4, shine: 0.8, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => una(X(k), u0 + 35.6, 0.86, i)), [0.17, 0.5, 0.83].map((k, i) => [una(X(k) - 5, u0 + 7, 0.84, i + 4), una(X(k) + 5, u0 + 7, 0.84, i + 8), una(X(k), u0 + 15, 0.84, i + 12), liso(blob(X(k), u0 + 6.2, 19, 2), BLANCO, 27, 55813 + i, { bevel: 1, shine: 0.7 })]), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Sándwiches: el almuerzo de la obra, de tres pisos. */
const esquinaSanguches = () => esquina({
  side: 'right', wall: '#d8f0c4', trim: '#ffffff', front: '#1f4a14', name: 'SÁNGUCHES', board: { bg: '#4a9a2a', fg: '#ffffff', edge: '#ffe08a', cap: 10, lit: BLANCO }, stripes: ['#8ad05a', '#ffffff'], back: '#f8fff4', lit: '#e8ffd0', seed: 55830,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 55831, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const capas = (x, u, s, lista, i) => { let y = u; return lista.map(([col, h, w = 11], k) => { const r = rect(x - w * s, y, x + w * s, y + h * s, Math.min(1.6, h * s * 0.45)); y += h * s * 0.92; return liso(r, col, 20 + (k % 3), 55833 + i * 9 + k, { bevel: 1.3, skin: 0.6, cast: 3 }); }); };
    const [PAN, VERDE, TOMATE, QUESO, JAMON] = [['#e8b46a', 4], ['#6ac04a', 1.8, 12.4], ['#e8432f', 2.2], ['#ffd84a', 1.8, 12], ['#ff9ab0', 2.2, 11.6]];
    const tapa = (x, u, s, i) => [...[-5, 0, 5].map((d, k) => pieza(blob(x + d * s, u + (k === 1 ? 4.6 : 3.4) * s, 0.9 * s, 0.6 * s), '#fff4d8', 27)), liso(both(blob(x, u, 11.6 * s, 7 * s), rect(x - 20 * s, u, x + 20 * s, u + 9 * s, 0)), '#eab05c', 22, 55893 + i, { bevel: 2.4, shine: 0.7 })];
    return adentro([0.16, 0.5, 0.84].map((k, i) => [capas(X(k), u0 + 35.6, 0.94, [PAN, [VERDE, JAMON, QUESO][i], [TOMATE, QUESO, VERDE][i]], i), tapa(X(k), u0 + 42.6, 0.94, i)]), [0.19, 0.5, 0.81].map((k, i) => [capas(X(k), u0 + 5.4, 1, [PAN, VERDE, TOMATE, QUESO, JAMON, VERDE], i + 3), tapa(X(k), u0 + 18, 1, i + 4)]), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const LINIERS = {
  'casa-martillo': martillo,
  'casa-tenaza': tenaza,
  'casa-destornillador': destornillador,
  'casa-taladro': taladro,
  'casa-lata': lata,
  'casa-carretilla': carretilla,
  'casa-casco': casco,
  'casa-cinta': cinta,
  clavos,
  tornillos,
  martillos,
  pinceles,
  candados,
  resortes,
  overoles,
  'paredon-orquesta': paredonOrquesta,
  'paredon-hormigas': paredonObra,
  'paredon-dalias': paredonDalias,
  'esquina-saltenas': esquinaSaltenas,
  'esquina-sanguches': esquinaSanguches,
};
