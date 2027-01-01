// Las casas de Parque Avellaneda, el barrio del parque de diversiones: la vuelta al mundo, la montaña rusa, el autito chocador,
// la taza giratoria, el tobogán, el caballito de calesita, el pochoclo y el algodón de azúcar; los negocios de la kermés, los
// murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas ni parques de verdad.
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
const [NEGRO, BLANCO, CREMA, ORO] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a'];
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 57000 + i }), flowerBox(x, 18, 38, 57002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 57050 + i, ...more });
/** Los banderines de la kermés, de punta a punta del frente. */
const fiesta = (x0, x1, u, i) => blando(banderines(x0, u, x1, u, Math.round((x1 - x0) / 15), i, 5));
/** Una lamparita de las del parque. */
const foquito = (x, u, r, i, tall) => liso(blob(x, u, r), ['#fff4a0', '#ffb0d0', '#a8f0ff'][i % 3], tall, 57080 + i, { bevel: r * 0.6, shine: 1 });
/** Rayas paradas (o inclinadas), de dos colores. */
const rayas = (a, b, ancho, k = 0) => (x, y) => hex(Math.floor((x + k * (H - y)) / ancho) & 1 ? a : b);

// ================================================================== casas

/** La vuelta al mundo: se ve hasta la esquina. */
function noria() {
  const W = 396;
  const m = 152;
  const [cx, cu] = [m, 78];
  return casa(W, '#d8e8fc', 131, [
    ojos(m, 84, 12, 8, 60, 0), sonrisa(m, 71, 9, '#8a3a14', 58), cachetes(m, 73, 23, '#ff8a8a', 56, 0), liso(blob(cx, cu, 29), ORO, 50, 57101, { bevel: 9, shine: 0.7, cast: 6 }),
    alto(door(m, 34, 42, '#3f8ac8', { rise: 12, trim: CREMA, seed: 57122 }), 62), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 52, 16, 8, CREMA, 57123 + i), 62)),
    // Las góndolas, los rayos y la rueda.
    ...Array.from({ length: 8 }, (_, k) => { const [x, u] = polar(cx, cu, 51, (k * TAU) / 8 + 0.39); return [liso(both(blob(x, u - 2, 11, 11), rect(x - 20, u - 20, x + 20, u - 1, 0)), COLORES[k % 6], 48, 57103 + k, { bevel: 3, shine: 0.7, cast: 5 }), liso(rect(x - 11, u + 5, x + 11, u + 8.4, 1.4), BLANCO, 47, 57112 + k, { bevel: 1.4 }), pieza(rod(x - 8, u - 2, x - 8, u + 6, 0.9), BLANCO, 45), pieza(rod(x + 8, u - 2, x + 8, u + 6, 0.9), BLANCO, 45)]; }),
    liso(ring(blob(cx, cu, 54), blob(cx, cu, 49.6)), '#e8485a', 40, 57121, { bevel: 2, shine: 0.7, cast: 6 }), ...Array.from({ length: 8 }, (_, k) => pieza(rod(cx, cu, ...polar(cx, cu, 51, (k * TAU) / 8), 1.5), '#ffffff', 38, { cast: 3 })),
    // Las patas y la boletería de abajo.
    grande(rect(m - 76, -4, m + 76, 30, 7), rayas('#ff8ab4', '#fff6f0', 15.2), 54, 0, { bevel: 5 }), ...[-1, 1].map((d) => liso(rod(cx, cu, m + d * 62, 20, 3.6), '#5a6ac8', 36, 57126 + d, { bevel: 2.4, cast: 5 })),
    ventana(360, '#3a6ab0', ['#ff5a8a', BLANCO], 0), fiesta(232, 332, 108, 0), fiesta(4, 72, 108, 2), cierre(W, 82, '#4a6aa8', '#acc8f4', 0),
  ], luces([[m - 52, 16], [m + 52, 16], [cx, cu, 40]], 360));
}

/** La montaña rusa: los gritos son gratis. */
function rusa() {
  const W = 424;
  const m = 160;
  const via = [[m - 128, 18], [m - 104, 50], [m - 76, 94], [m - 50, 106], [m - 24, 100], [m + 2, 84], [m + 28, 82], [m + 56, 94], [m + 82, 100], [m + 104, 78], [m + 124, 34], [m + 138, 14]];
  const carro = (x, u, col, i) => [ojos(x, u + 15, 4.4, 4, 62, i), ...[-5, 5].map((d) => liso(blob(x + d, u - 1, 3), '#3a3a48', 60, 57131 + i * 3 + d, { bevel: 1.4 })), liso(join(3, rect(x - 11, u + 1, x + 11, u + 10, 3), rect(x + 5, u + 6, x + 12, u + 15, 3)), col, 58, 57141 + i, { bevel: 3, shine: 0.8, cast: 5 }), liso(blob(x, u + 14, 8, 8), ['#ffd0a8', '#8e5636', '#e8b08a'][i], 54, 57145 + i, { bevel: 4 })];
  return casa(W, '#fcd8e4', 131, [
    carro(m - 76, 99, '#4f9af0', 0), carro(m - 50, 110, '#ffcf3a', 1), carro(m - 24, 105, '#5ab84a', 2),
    // La vía, con sus durmientes y sus postes.
    liso(curva(via, 3), '#e8432f', 50, 57151, { bevel: 2, shine: 0.8, cast: 6 }), liso(curva(via.map(([x, u]) => [x, u - 9]), 2), '#ff7a5a', 46, 57152, { bevel: 1.4, cast: 4 }), ...via.slice(1).flatMap(([x, u], i) => [0.25, 0.75].map((k) => { const [a, b] = [lerp(via[i][0], x, k), lerp(via[i][1], u, k)]; return pieza(rod(a, b, a, b - 9, 1.1), BLANCO, 48); })),
    ...[[-104, 44], [-76, 88], [-50, 100], [56, 88], [82, 94], [104, 72]].map(([d, u], i) => liso(rod(m + d, -4, m + d, u - 6, 2), BLANCO, 28, 57155 + i, { bevel: 1.4, cast: 5 })),
    ojos(m + 8, 60, 13, 8, 46, 3), sonrisa(m + 8, 48, 9, '#8a3a14', 44), cachetes(m + 8, 50, 27, '#ff8a9a', 42, 3), alto(door(m + 8, 32, 32, '#8a5ac8', { rise: 9, trim: CREMA, seed: 57162 }), 44), [-1, 1].map((d, i) => alto(ojoDeBuey(m + 8 + d * 33, 21, 8, CREMA, 57163 + i), 40)),
    grande(join(4, rect(m - 46, -4, m + 62, 62, 7), rect(m - 36, 54, m + 52, 72, 6)), '#ffb84a', 32, 10), ventana(392, '#b0487a', [ORO, BLANCO], 4), fiesta(306, 374, 112, 4), cierre(W, 82, '#b0587a', '#f8b0c8', 4),
  ], luces([[m - 25, 21], [m + 41, 21]], 392));
}

/** El autito chocador: pide perdón antes de chocar. */
function autito() {
  const W = 392;
  const m = 154;
  return casa(W, '#d4f4e8', 131, [
    ojos(m, 84, 18, 10.4, 52, 6), sonrisa(m, 65, 12, '#5a0a14', 50), cachetes(m, 68, 36, '#ffb0a0', 48, 6),
    // Los faros y el paragolpes de goma, con sus luces.
    ...Array.from({ length: 8 }, (_, k) => k).filter((k) => k < 3 || k > 4).map((k) => foquito(m - 84 + k * 24, 13, 3.4, k, 62)),
    ...[-1, 1].flatMap((d, i) => [liso(blob(m + d * 62, 44, 9), '#fff4b0', 50, 57181 + i, { bevel: 4, shine: 1 }), liso(blob(m + d * 62, 44, 12.4), '#c0ccdc', 46, 57183 + i, { bevel: 2, shine: 0.9 })]), alto(door(m, 34, 42, '#3f8ac8', { rise: 12, trim: CREMA, seed: 57185 }), 54), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 38, 8.4, CREMA, 57186 + i), 46)),
    liso(rect(m - 96, 2, m + 96, 24, 10), '#3a3a48', 48, 57188, { bevel: 7, shine: 0.4, cast: 7 }),
    grande(join(12, rect(m - 86, 10, m + 86, 72, 20), rect(m - 62, 50, m + 62, 104, 18)), (x, y) => mixColor(hex('#d8303f'), hex('#ff6a6a'), 0.5 + 0.5 * Math.sin(x * 0.03 + y * 0.06)), 34, 20, { bevel: 14, shine: 0.8 }),
    // La antena, con su chispita.
    liso(rod(m + 44, 96, m + 44, 132, 2), '#8a94a8', 30, 57189, { bevel: 1.4, shine: 0.8 }), pieza(f.star(m + 44, 130, 8), '#ffe14d', 38, { shine: 1, cast: 3 }),
    ventana(356, '#2f8a70', ['#ff8a3a', BLANCO], 8), fiesta(252, 330, 110, 1), fiesta(4, 58, 110, 3), cierre(W, 82, '#3a8a78', '#a0dcc8', 8),
  ], luces([[m - 36, 38], [m + 36, 38], [m - 62, 44, 22], [m + 62, 44, 22]], 356));
}

/** La taza giratoria: no sirve para el café con leche. */
function taza() {
  const W = 400;
  const m = 150;
  const cuerpo = join(6, both(blob(m, 88, 84, 84), rect(m - 100, 12, m + 100, 88, 0)), rect(m - 40, 4, m + 40, 30, 8));
  return casa(W, '#ece0fc', 131, [
    ojos(m, 74, 17, 9.8, 52, 9), sonrisa(m, 57, 12, '#2a4a8a', 50), cachetes(m, 60, 35, '#ff9ab4', 48, 9),
    alto(door(m, 34, 42, '#e8703a', { rise: 12, trim: CREMA, seed: 57201 }), 48), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 40, 8.6, CREMA, 57202 + i), 44)),
    ...[-84, -60, 60, 84].map((d, i) => foquito(m + d, 4, 3.4, i, 56)),
    // Los que dan vueltas, asomados.
    ...[[-44, '#ffd0a8', '#5a3420'], [44, '#8e5636', '#1c1210']].flatMap(([d, piel, pelo], i) => [ojos(m + d, 106, 5, 4, 38, 12 + i), sonrisa(m + d, 98, 4, '#8a2a2a', 38, 1), liso(blob(m + d, 102, 13, 13), piel, 30, 57204 + i, { bevel: 6 }), liso(blob(m + d, 108, 14.4, 12), pelo, 27, 57206 + i, { bevel: 5, skin: 0.9 })]),
    liso(rect(m - 88, 84, m + 88, 94, 5), BLANCO, 42, 57208, { bevel: 4, shine: 0.8, cast: 6 }), grande(cuerpo, (x, y) => (Math.hypot(((x + 400) % 34) - 17, ((H - y + 400) % 34) - 17) < 7 ? hex('#ffffff') : hex('#5aa8f0')), 34, 30, { bevel: 14, shine: 0.9 }),
    liso(ring(blob(m + 92, 56, 24, 26), blob(m + 92, 56, 13, 15)), '#5aa8f0', 30, 57209, { bevel: 5, shine: 0.9, cast: 6 }), liso(blob(m, 2, 104, 11), '#ffb0d0', 40, 57210, { bevel: 4, shine: 0.7, cast: 6 }),
    ventana(364, '#6a4ab0', ['#ff5a8a', ORO], 12), fiesta(258, 338, 112, 5), fiesta(4, 54, 112, 1), cierre(W, 82, '#6a5ab0', '#c8b4f0', 12),
  ], luces([[m - 42, 40], [m + 42, 40]], 364));
}

/** El tobogán: se baja rápido, se sube protestando. */
function tobogan() {
  const W = 404;
  const m = 152;
  const baja = [[m + 30, 92], [m + 52, 86], [m + 74, 60], [m + 96, 30], [m + 116, 12], [m + 138, 8]];
  return casa(W, '#fcf0c0', 131, [
    ojos(m - 20, 76, 14, 8.8, 50, 15), sonrisa(m - 20, 61, 10, '#7a1a2a', 48), cachetes(m - 20, 64, 28, '#ff8a8a', 46, 15),
    alto(door(m - 20, 34, 44, '#3f9a6a', { rise: 13, trim: CREMA, seed: 57221 }), 44), [-1, 1].map((d, i) => alto(ojoDeBuey(m - 20 + d * 34, 32, 8, CREMA, 57222 + i), 42)),
    // Las olas amarillas y quien baja en su alfombrita.
    ojos(m + 76, 75, 4.4, 4, 62, 18), liso(blob(m + 76, 72, 9.4, 9.4), '#e8b08a', 56, 57224, { bevel: 4 }), liso(rod(m + 72, 62, m + 84, 52, 6), '#4f9af0', 54, 57225, { bevel: 3, cast: 4 }), liso(rod(m + 62, 74, m + 94, 36, 2.4), '#ff5a8a', 50, 57226, { bevel: 1.6 }),
    liso(curva(baja, 9), ORO, 40, 57227, { bevel: 5, shine: 0.9, cast: 8 }), liso(curva(baja.map(([x, u]) => [x, u - 7]), 8), '#f0a01a', 36, 57228, { bevel: 4, cast: 6 }), ...[[64, 62], [92, 26]].map(([d, u], i) => liso(rod(m + d, -4, m + d, u, 2.4), BLANCO, 28, 57229 + i, { bevel: 1.6, cast: 4 })),
    // La torre a rayas y su techo.
    liso(blob(m - 20, 133, 5), ORO, 40, 57231, { bevel: 2.4, shine: 0.9 }), liso(pts([m - 78, 96], [m + 38, 96], [m - 20, 134]), '#4f6ad8', 38, 57232, { bevel: 4, cast: 7 }), ...Array.from({ length: 7 }, (_, k) => liso(blob(m - 72 + k * 17.4, 95, 9, 7), k % 2 ? BLANCO : '#4f6ad8', 42, 57233 + k, { bevel: 2, cast: 4 })),
    grande(rect(m - 70, -4, m + 30, 98, 6), rayas('#f0485a', '#fff4ec', 17, 0.5), 30, 40, { bevel: 8 }),
    ventana(370, '#c0702a', ['#5ab0f0', BLANCO], 16), fiesta(290, 348, 112, 2), fiesta(4, 70, 112, 4), cierre(W, 82, '#c08a3a', '#ffe094', 16),
  ], luces([[m - 54, 32], [m + 14, 32]], 370));
}

/** El caballito: sube y baja, pero siempre llega al mismo lugar. */
function caballito() {
  const W = 396;
  const m = 152;
  return casa(W, '#c8ecf4', 131, [
    // La cabeza, con su moño y su crin.
    pieza(blob(m + 67, 98, 2.6, 3.4), NEGRO, 58), pieza(blob(m + 66, 99.4, 1), BLANCO, 60), liso(blob(m + 67, 98, 5.6, 6.4), BLANCO, 54, 57241, { bevel: 2.4 }), pieza(blob(m + 93, 87, 1.5), '#a84a6a', 54), sonrisa(m + 88, 79, 5, '#a84a6a', 54, 1.1), liso(blob(m + 76, 86, 5, 3.4), '#ff8ab4', 52, 57242, { bevel: 1.6 }),
    ...[0, 1, 2, 3, 4].map((k) => liso(blob(m + 50 - k * 4.4, 116 - k * 11, 9, 8), ['#ff8a3a', '#ffcf3a'][k % 2], 50, 57243 + k, { bevel: 4, skin: 0.8, cast: 3 })), liso(pts([m + 54, 112], [m + 66, 112], [m + 58, 128]), '#fff6fa', 46, 57249, { bevel: 2 }),
    grande(join(8, rod(m + 46, 66, m + 62, 98, 17), rod(m + 62, 98, m + 88, 86, 11)), '#fff6fa', 42, 50, { bevel: 9, shine: 0.7 }),
    // La montura, que es la puerta de entrada.
    alto(door(m, 34, 46, '#3f8ac8', { rise: 13, trim: ORO, seed: 57251 }), 56), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 48, 8.4, ORO, 57252 + i), 52)), liso(join(4, both(blob(m, 74, 34, 40), rect(m - 40, -4, m + 40, 84, 0)), rect(m - 26, -4, m + 26, 40, 2)), '#e8432f', 46, 57254, { bevel: 4, shine: 0.6, cast: 5 }), ...Array.from({ length: 7 }, (_, k) => foquito(m - 30 + k * 10, 80, 2.6, k, 50)),
    grande(blob(m, 56, 66, 30), '#fff6fa', 38, 51, { bevel: 14, shine: 0.7 }), ...[[-46, 2, -58], [-30, 4, -24], [30, 4, 26], [48, 8, 66]].map(([d, u, e], i) => [liso(rod(m + e, u, m + e + 3, u, 6.4), ORO, 38, 57255 + i, { bevel: 3, shine: 0.9 }), grande(curva([[m + d, 40], [m + e, u + 6]], 8), i % 3 ? '#f0e4f0' : '#fff6fa', 34, 52 + i, { bevel: 5, cast: 5 })]),
    ...[0, 1, 2].map((k) => liso(curva([[m - 62, 62], [m - 82 - k * 5, 54 - k * 4], [m - 86 - k * 3, 28 - k * 2]], 6 - k), ['#ff8a3a', '#ffcf3a', '#ff6a4a'][k], 34 - k, 57261 + k, { bevel: 3, skin: 0.8, cast: 4 })),
    // El caño dorado.
    { d: rod(m, 82, m, 142, 4), color: rayas('#ffcf3a', '#fff0a8', 5, 1), tall: 30, bevel: 3, shine: 1, cast: 5, seed: 57264 }, liso(blob(m, 88, 7, 4), ORO, 42, 57265, { bevel: 2, shine: 0.9 }),
    ventana(360, '#2f7a9a', ['#ff5a8a', ORO], 20), fiesta(262, 334, 110, 0), fiesta(4, 60, 110, 5), cierre(W, 82, '#3a7a9a', '#98d4e4', 20),
  ], luces([[m - 36, 48], [m + 36, 48]], 360));
}

/** El pochoclo: recién hecho, todos los días. */
function pochoclo() {
  const W = 380;
  const m = 148;
  const balde = pts([m - 54, -4], [m + 54, -4], [m + 70, 88], [m - 70, 88]);
  return casa(W, '#fce0c8', 131, [
    ojos(m, 72, 17, 9.8, 56, 21), sonrisa(m, 55, 12, '#5a1a1a', 54), cachetes(m, 58, 35, '#ff8a9a', 52, 21), liso(blob(m, 66, 46, 25), '#fff8e8', 44, 57271, { bevel: 4, shine: 0.5, cast: 4 }),
    alto(door(m, 34, 38, '#3f8ac8', { rise: 11, trim: CREMA, seed: 57272 }), 50), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 39, 26, 8.4, CREMA, 57273 + i), 46)),
    // Los pochoclos, que rebalsan.
    ...Array.from({ length: 19 }, (_, k) => { const r = k < 8 ? 0 : k < 14 ? 1 : 2; const n = [8, 6, 5][r]; const q = k - [0, 8, 14][r]; const [x, u] = [m + (q - (n - 1) / 2) * 18, 91 + r * 12 + (q % 2) * 4]; return [pieza(blob(x + 2, u - 1, 2.6, 2), '#ffb84a', 40 - r * 3), liso(join(2, blob(x - 5, u, 7), blob(x + 5, u + 1, 7), blob(x, u + 6, 7)), ['#fff6d8', '#ffeeb0', '#fffaf0'][k % 3], 36 - r * 3, 57275 + k, { bevel: 4, skin: 0.6, cast: 5 })]; }), ...[[-88, 112], [84, 118], [104, 96]].map(([d, u], i) => liso(join(2, blob(m + d - 4, u, 5.4), blob(m + d + 4, u + 1, 5.4), blob(m + d, u + 5, 5.4)), '#fff6d8', 14, 57295 + i, { bevel: 3, cast: 4, soft: true })),
    grande(balde, rayas('#e8432f', '#fffaf4', 17.6), 42, 60, { bevel: 7, shine: 0.6 }), liso(rect(m - 73, 83, m + 73, 91, 3), '#e8432f', 46, 57299, { bevel: 3, cast: 4 }),
    ventana(344, '#a8402a', ['#ffcf3a', BLANCO], 24), fiesta(258, 322, 110, 3), fiesta(4, 54, 88, 1), cierre(W, 82, '#b8603a', '#ffc8a0', 24),
  ], luces([[m - 39, 26], [m + 39, 26]], 344));
}

/** El algodón de azúcar: si llueve, hay que hacer otra. */
function algodon() {
  const W = 388;
  const m = 150;
  const nube = [[-46, 74, 30], [-58, 98, 24], [-26, 104, 28], [8, 110, 28], [38, 102, 28], [58, 82, 27], [44, 62, 26], [0, 78, 44], [-34, 58, 24]];
  return casa(W, '#d0f0fc', 131, [
    ojos(m, 92, 17, 9.8, 58, 24), sonrisa(m, 75, 12, '#8a1a5a', 56), cachetes(m, 78, 35, '#ff5a8a', 54, 24),
    alto(door(m, 32, 40, '#8a5ac8', { rise: 11, trim: CREMA, seed: 57301 }), 50), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 48, 66, 8.4, CREMA, 57302 + i), 50)),
    // Las vueltas del azúcar.
    ...[[-50, 88, 14], [50, 92, 15], [-10, 116, 13], [30, 112, 11]].map(([d, u, r], i) => liso(curva(Array.from({ length: 9 }, (_, k) => polar(m + d, u, r * (1 - k * 0.09), k * 0.66 + i)), 1.6), '#ffe4f2', 46, 57304 + i, { bevel: 1.2, skin: 0.8 })), grande(join(7, ...nube.map(([d, u, r]) => blob(m + d, u, r))), (x, y) => mixColor(hex('#ff8ac4'), hex('#ffb8de'), 0.5 + 0.5 * Math.sin(x * 0.07 + 1.4 * Math.sin(y * 0.08))), 40, 70, { bevel: 15, skin: 0.9, shine: 0.3 }),
    grande(pts([m - 40, 56], [m + 40, 56], [m + 27, -4], [m - 27, -4]), rayas('#5ab0f0', '#ffffff', 9, 0.6), 34, 71, { bevel: 7 }),
    ventana(352, '#2f7ab0', ['#ff5a8a', BLANCO], 28), fiesta(254, 328, 112, 2), fiesta(4, 54, 112, 0), cierre(W, 82, '#3a7aa8', '#a4d8f0', 28),
  ], luces([[m - 48, 66], [m + 48, 66]], 352));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Dos ojitos y una sonrisa para las cosas chicas. */
const carita = (x, u, s, tall) => [[-1, 1].map((d) => pieza(blob(x + d * 3 * s, u, 1.1 * s, 1.5 * s), NEGRO, tall)), sonrisa(x, u - 3.4 * s, 2.4 * s, NEGRO, tall, 0.6 * s)];

/** Peluches: se ganan, se compran o se adoptan. */
const peluches = () => local({
  ...BASE, w: 222, wall: '#fcdcc8', seed: 57320, name: 'PELUCHES', board: { bg: '#b85a2a', fg: '#ffffff', edge: '#ffe08a', cap: 11.8, lit: BLANCO }, stripes: ['#ec9a5a', '#fffbf4'], front: '#4a200a', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, k, i) => [carita(x, u + 15 * s, s, 32), liso(blob(x, u + 12 * s, 3.4 * s, 2.4 * s), '#fff4e4', 28, 57321 + i, { bevel: 1 }), liso(blob(x, u + 14 * s, 7.4 * s, 6.6 * s), col, 24, 57331 + i, { bevel: 2.6, skin: 0.9, cast: 3 }), ...[-1, 1].map((d) => liso(k === 1 ? blob(x + d * 3.4 * s, u + 22 * s, 2 * s, 5 * s) : k === 2 ? pts([x + d * 2 * s, u + 19 * s], [x + d * 7 * s, u + 17 * s], [x + d * 6 * s, u + 24 * s]) : blob(x + d * 5.4 * s, u + 20 * s, 2.8 * s), col, 20, 57341 + i * 2 + d, { bevel: 1.2, skin: 0.8 })), liso(blob(x, u + 4 * s, 3.6 * s, 3.4 * s), '#fff4e4', 25, 57365 + i, { bevel: 1.2 }), liso(join(1.6 * s, blob(x, u + 4.4 * s, 6.4 * s, 5.6 * s), ...[-1, 1].flatMap((d) => [blob(x + d * 7 * s, u + 7 * s, 2.6 * s), blob(x + d * 5 * s, u + 1.4 * s, 3 * s, 2 * s)])), col, 21, 57375 + i, { bevel: 2, skin: 0.9, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 36, 0.74, ['#a86a3a', '#ff9ac0', '#8a94a8', '#5ac0e0'][i], [0, 1, 2, 0][i], i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 6, 1, ['#ffffff', '#ffcf5a', '#b88af0'][i], [1, 0, 2][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Molinillos: se paga con un soplido. */
const molinillos = () => local({
  ...BASE, w: 240, wall: '#d4f0dc', seed: 57400, name: 'MOLINILLOS', board: { bg: '#2f9a6a', fg: '#ffffff', edge: '#ffe08a', cap: 10.6, lit: BLANCO }, stripes: ['#6ad09a', '#fffbf4'], front: '#0f4a30', back: '#f6fffa', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, a, b, giro, i) => [pieza(blob(x, u + 18 * s, 1.9 * s), BLANCO, 28, { shine: 1 }), ...Array.from({ length: 4 }, (_, k) => { const t = giro + (k * TAU) / 4; return liso(pts([x, u + 18 * s], polar(x, u + 18 * s, 11 * s, t), polar(x, u + 18 * s, 8.6 * s, t + 0.8)), k % 2 ? b : a, 22, 57401 + i * 4 + k, { bevel: 1.2, shine: 0.7, cast: 3 }); }), liso(rod(x, u, x, u + 18 * s, 1 * s), '#c98d4e', 17, 57441 + i, { bevel: 0.8 })];
    return adentro([0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => uno(X(k), u0 + 31, 0.84, COLORES[i], COLORES[(i + 2) % 6], i * 0.4, i)), [0.15, 0.38, 0.62, 0.85].map((k, i) => uno(X(k), u0 - 1, 1.04, COLORES[(i + 3) % 6], BLANCO, 0.5 + i * 0.3, i + 5)), c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Fichas: sirven para una vuelta más. */
const fichas = () => local({
  ...BASE, w: 206, wall: '#fcecb8', seed: 57460, name: 'FICHAS', board: { bg: '#d08a14', fg: '#ffffff', edge: '#fff0b0', cap: 13, lit: BLANCO }, stripes: ['#f4bc4a', '#fffbf4'], front: '#5a3c08', back: '#fffdf2',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const ficha = (x, u, r, col, i) => [pieza(f.star(x, u, r * 0.5), BLANCO, 27), liso(blob(x, u, r * 0.7), col, 24, 57461 + i, { bevel: 1, shine: 0.7 }), ...Array.from({ length: 6 }, (_, k) => pieza(blob(...polar(x, u, r * 0.86, k * 1.047), r * 0.15), BLANCO, 25)), liso(blob(x, u, r), col, 20, 57471 + i, { bevel: 1.4, shine: 0.8, cast: 4 })];
    const pila = (x, u, n, col, i) => Array.from({ length: n }, (_, k) => liso(rect(x - 8 + (k % 2), u + k * 3.4, x + 8 + (k % 2), u + k * 3.4 + 3, 1.4), k % 2 ? BLANCO : col, 21, 57481 + i * 7 + k, { bevel: 1, shine: 0.7, cast: 2 }));
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => ficha(X(k), u0 + 43, 7.4, COLORES[i], i)), pila(X(0.14), u0 + 6, 6, '#e8432f', 0), pila(X(0.36), u0 + 6, 4, '#4f9af0', 1), ficha(X(0.62), u0 + 16, 10, '#a870f0', 5), pila(X(0.87), u0 + 6, 5, '#3fa87a', 2), estantes(x0, x1, u0)); },
});
/** Boletos: el capicúa se paga doble. */
const boletos = () => local({
  ...BASE, w: 214, wall: '#d8e0fc', seed: 57510, name: 'BOLETOS', board: { bg: '#3a4ab0', fg: '#ffffff', edge: '#ffe08a', cap: 12.6, lit: BLANCO }, stripes: ['#7a8ae4', '#fffbf4'], front: '#161e50', back: '#f6f8ff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [pieza(f.star(x - 4 * s, u, 3.6 * s), ORO, 25), ...[2, 0, -2].map((d) => pieza(rod(x + 3 * s, u + d * 1.5 * s, x + 9 * s, u + d * 1.5 * s, 0.6 * s), NEGRO, 24)), liso(cut(rect(x - 13 * s, u - 7 * s, x + 13 * s, u + 7 * s, 1.4), join(0, blob(x - 13 * s, u, 2.6 * s), blob(x + 13 * s, u, 2.6 * s))), col, 20, 57511 + i, { bevel: 1, cast: 4 })];
    const rollo = (x, u, r, col, i) => [pieza(blob(x, u + r, r * 0.3), NEGRO, 26), liso(ring(blob(x, u + r, r * 0.66), blob(x, u + r, r * 0.58)), BLANCO, 25, 57521 + i, { bevel: 0.6 }), liso(blob(x, u + r, r), col, 21, 57526 + i, { bevel: 2, cast: 4 }), liso(rect(x + r * 0.3, u, x + r * 2.1, u + 3.4, 0.8), col, 20, 57531 + i, { bevel: 1, cast: 2 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 44, 0.96, ['#ffb0c8', '#b8f0c0', '#ffe49a'][i], i)), rollo(X(0.14), u0 + 5.6, 10, '#ff8ab4', 0), rollo(X(0.48), u0 + 5.6, 11.4, '#5ac0e0', 1), rollo(X(0.81), u0 + 5.6, 9, '#ffcf5a', 2), estantes(x0, x1, u0)); },
});
/** Matracas: los vecinos piden que cierre temprano. */
const matracas = () => local({
  ...BASE, w: 226, wall: '#fcd0d8', seed: 57540, name: 'MATRACAS', board: { bg: '#c02a4a', fg: '#ffffff', edge: '#ffe08a', cap: 11.4, lit: BLANCO }, stripes: ['#f07a90', '#fffbf4'], front: '#500c1c', back: '#fff6f8',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, cab, i) => [liso(blob(x, u + 20 * s, 3.4 * s), ORO, 27, 57541 + i, { bevel: 1.4, shine: 0.9 }), ...[0, 1, 2].map((k) => pieza(rod(x + 3 * s, u + (17.4 + k * 2.6) * s, x + 13 * s, u + (17.4 + k * 2.6) * s, 0.7 * s), BLANCO, 26)), liso(rect(x - 4 * s, u + 14 * s, x + 15 * s, u + 26 * s, 2 * s), col, 22, 57551 + i, { bevel: 2, shine: 0.7, cast: 4 }), liso(rod(x, u, x, u + 16 * s, 1.9 * s), cab, 19, 57561 + i, { bevel: 1.4, cast: 3 })];
    return adentro([0.1, 0.35, 0.6, 0.85].map((k, i) => uno(X(k), u0 + 36, 0.76, COLORES[i], '#e8a45a', i)), [0.14, 0.45, 0.77].map((k, i) => uno(X(k), u0 + 6, 0.96, COLORES[(i + 3) % 6], ['#e8a45a', BLANCO, '#e8a45a'][i], i + 5)), estantes(x0, x1, u0)); },
});
/** Premios: el primero, el segundo y el de haber venido. */
const premios = () => local({
  ...BASE, w: 214, wall: '#ccecf8', seed: 57580, name: 'PREMIOS', board: { bg: '#1f7ab0', fg: '#ffffff', edge: '#ffe08a', cap: 12.6, lit: BLANCO }, stripes: ['#5ab4e4', '#fffbf4'], front: '#0c3450', back: '#f4fcff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const roseta = (x, u, s, col, i) => [pieza(f.star(x, u + 15 * s, 3.6 * s), ORO, 28, { shine: 1 }), liso(blob(x, u + 15 * s, 5 * s), BLANCO, 25, 57581 + i, { bevel: 1 }), liso(join(0.6, ...Array.from({ length: 10 }, (_, k) => blob(...polar(x, u + 15 * s, 6.6 * s, k * 0.628), 2.6 * s))), col, 22, 57591 + i, { bevel: 1.4, cast: 4 }), ...[-1, 1].map((d) => liso(pts([x, u + 12 * s], [x + d * 6 * s, u + 11 * s], [x + d * 7.4 * s, u], [x + d * 4 * s, u + 2 * s], [x + d * 1.6 * s, u]), col, 19, 57601 + i * 2 + d, { bevel: 1, cast: 2 }))];
    const copaOro = (x, u, s, col, i) => [carita(x, u + 17 * s, 0.9 * s, 30), liso(rect(x - 6 * s, u, x + 6 * s, u + 4 * s, 1), '#8a4a2a', 24, 57621 + i, { bevel: 1.2 }), liso(join(2 * s, both(blob(x, u + 22 * s, 9 * s, 14 * s), rect(x - 12 * s, u, x + 12 * s, u + 22 * s, 0)), rod(x, u + 4 * s, x, u + 10 * s, 2 * s)), col, 23, 57626 + i, { bevel: 2.4, shine: 1, cast: 4 }), ...[-1, 1].map((d) => liso(ring(blob(x + d * 9 * s, u + 17 * s, 4.4 * s), blob(x + d * 9 * s, u + 17 * s, 2.4 * s)), col, 20, 57631 + i * 2 + d, { bevel: 1, shine: 1 }))];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => roseta(X(k), u0 + 35.4, 0.86, COLORES[[0, 1, 3, 4][i]], i)), copaOro(X(0.18), u0 + 5.4, 0.94, '#c8d0dc', 0), copaOro(X(0.5), u0 + 5.4, 1.14, ORO, 1), copaOro(X(0.82), u0 + 5.4, 0.94, '#d8945a', 2), estantes(x0, x1, u0)); },
});
/** Sonajeros: para grandes, chicos y maestros de música. */
const sonajeros = () => local({
  ...BASE, w: 236, wall: '#e8d8fc', seed: 57650, name: 'SONAJEROS', board: { bg: '#7a3ac0', fg: '#ffffff', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#b07ae8', '#fffbf4'], front: '#301454', back: '#fbf6ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, a, b, i) => [carita(x, u + 20 * s, 0.9 * s, 30), liso(rect(x - 8.4 * s, u + 14.6 * s, x + 8.4 * s, u + 16.4 * s, 0.6), BLANCO, 28, 57651 + i, { bevel: 0.8 }), liso(both(blob(x, u + 19 * s, 8 * s), rect(x - 10 * s, u + 15.4 * s, x + 10 * s, u + 40 * s, 0)), a, 24, 57661 + i, { bevel: 2.6, shine: 0.9, cast: 4 }), liso(blob(x, u + 19 * s, 8 * s), b, 22, 57671 + i, { bevel: 2.6, shine: 0.9, cast: 4 }), liso(rod(x, u + 5 * s, x, u + 12 * s, 1.6 * s), b, 19, 57681 + i, { bevel: 1.2 }), liso(ring(blob(x, u + 3.4 * s, 4 * s), blob(x, u + 3.4 * s, 2 * s)), a, 20, 57691 + i, { bevel: 1, shine: 0.8 })];
    return adentro([0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => uno(X(k), u0 + 35.4, 0.84, COLORES[i], BLANCO, i)), [0.17, 0.39, 0.61, 0.83].map((k, i) => uno(X(k), u0 + 5.4, 1, ['#ff8ab4', '#8ad8ff', '#ffe07a', '#a8f0b8'][i], COLORES[(i + 2) % 6], i + 5)), estantes(x0, x1, u0)); },
});

// ================================================================== paredones

/** El trencito: los bichos gritan en la bajada. */
function paredonBajada() {
  const W = 288;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 57701 + i));
  const via = [[-6, 22], [40, 40], [84, 70], [118, 78], [150, 64], [186, 36], [224, 24], [262, 36], [296, 56]];
  const bicho = (x, u, piel, orejas, carro) => [[-1, 1].map((d) => [P(blob(x + d * 4, u + 19, 1.4, 1.8), '#2f2a3a', 0), P(blob(x + d * 4, u + 19.4, 2.8, 3.2), BLANCO, 1)]), P(blob(x, u + 13, 3, 2.4), '#a82a3a', 1), P(blob(x, u + 17, 9, 8), piel, 2), P(join(0, ...[-1, 1].map((d) => (orejas === 'largas' ? blob(x + d * 4, u + 29, 2.4, 7) : orejas === 'puntas' ? pts([x + d * 2, u + 22], [x + d * 9, u + 20], [x + d * 8, u + 30]) : blob(x + d * 7, u + 24, 3.6)))), piel, 3), ...[-1, 1].map((d) => P(rod(x + d * 8, u + 11, x + d * 13, u + 24, 2), piel, 3)), P(rect(x - 13, u + 1, x + 13, u + 12, 4), carro, 1)];
  return casa(W, '#c8e4fc', top, [
    bicho(66, 60, '#ffb04a', 'puntas', '#e8432f'), bicho(104, 79, '#ff9ac0', 'largas', '#ffcf3a'), bicho(146, 68, '#a8784a', 'redondas', '#5ab84a'),
    P(curva(via, 2.6), '#d8305a', 4), P(curva(via.map(([x, u]) => [x, u - 8]), 1.6), '#ff7a9a', 5), ...[20, 62, 104, 146, 190, 232, 274].map((x) => P(rod(x, 0, x, 20 + 46 * Math.max(0, Math.cos((x - 112) * 0.022)), 1.8), BLANCO, 6)),
    ...[[226, 74, 0], [256, 86, 1], [26, 82, 2], [198, 88, 3]].map(([x, u, k]) => P(f.star(x, u, 6), ['#ffe14d', '#ff8ab4', '#ffe14d', '#8af0e0'][k], 6)), P(rect(-2, 0, W + 2, 7, 0), '#5ab06a', 6),
    tabla(-1, top - 1, W + 1, top + 4, '#5a5ab8', 57721, { cast: 4 }), wall(0, W, top, '#6a8ae0', { seed: 57723, rough: 0.6 }),
  ]);
}
/** Los fuegos artificiales: silenciosos, así los perros duermen. */
function paredonFuegos() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 57731 + i));
  const flor = (x, u, r, n, a, b) => [P(blob(x, u, r * 0.12), BLANCO, 1), ...Array.from({ length: n }, (_, k) => { const t = (k * TAU) / n; return [P(blob(...polar(x, u, r, t), r * 0.09), k % 2 ? a : b, 2), P(rod(...polar(x, u, r * 0.28, t), ...polar(x, u, r * 0.82, t), r * 0.035 + 0.5), k % 2 ? a : b, 3)]; })];
  const perro = (x, s, col) => [P(blob(x + 13 * s, 11 * s, 1.7 * s), '#2f2a3a', 1), P(curva([[x + 3 * s, 14 * s], [x + 5 * s, 12.6 * s], [x + 7 * s, 14 * s]], 0.7 * s), '#2f2a3a', 1), P(blob(x - 1 * s, 13 * s, 3.4 * s, 6 * s), '#6a3a2a', 2), P(join(2, blob(x + 5 * s, 13 * s, 8 * s, 7 * s), blob(x + 10 * s, 11 * s, 4 * s, 3.4 * s)), col, 3), P(blob(x - 14 * s, 9 * s, 16 * s, 9 * s), col, 4)];
  return casa(W, '#3a3a78', top, [
    perro(60, 1, '#e8a45a'), perro(226, 0.9, '#c8c0d0'), flor(62, 62, 27, 14, '#ff8ab4', '#ffe07a'), flor(144, 54, 34, 18, '#8af0e0', '#ffffff'), flor(224, 64, 26, 14, '#ffb04a', '#ff6a5a'), flor(104, 86, 9, 8, '#ffe07a', '#ffe07a'), flor(188, 86, 9, 8, '#b8a0ff', '#b8a0ff'), flor(266, 84, 8, 8, '#8af0a0', '#8af0a0'), flor(16, 84, 8, 8, '#8ac8ff', '#8ac8ff'),
    P(join(0, blob(60, -12, 90, 22), blob(210, -14, 100, 24)), '#2f6a5a', 6), tabla(-1, top - 1, W + 1, top + 4, '#8a6ac0', 57751, { cast: 4 }), wall(0, W, top, '#3a3a88', { seed: 57753, rough: 0.6 }),
  ]);
}
/** El paredón de las hortensias, con lugar para una cartelera. */
function paredonHortensias() {
  const W = 216;
  const flores = ['#6a9af0', '#a8c4ff', '#f0a8e0'];
  return casa(W, '#e4e0f0', 100, [
    ...[[13, 57761], [203, 57763]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 26 })), ...[[60, 57765], [158, 57767]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 18 })), molding(0, W, [[94, 100, 3]], '#e4dcd0', { seed: 57769, cast: 4 }),
    { ...plinth(0, W, 8, '#6a5a6a', { seed: 57771 }), soft: true }, brickWall(0, W, 100, { seed: 57773, colors: ['#e8c098', '#f0cca8', '#dcb088'], mortar: '#fcf2e4' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Copos: de azúcar, que los de nieve se derriten antes. */
const esquinaCopos = () => esquina({
  side: 'left', wall: '#fcd8ec', trim: '#ffffff', front: '#6a1a4a', name: 'COPOS', board: { bg: '#e0489a', fg: '#ffffff', edge: '#fff0b0', cap: 13, lit: BLANCO }, stripes: ['#ff9ad0', '#fffdfa'], back: '#fff8fc', lit: '#ffe0f0', seed: 57780,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 57781 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, claro, i) => [liso(curva(Array.from({ length: 8 }, (_, k) => polar(x, u + 15 * s, 5.6 * s * (1 - k * 0.1), k * 0.8 + i)), 0.9 * s), claro, 27, 57783 + i, { bevel: 0.8 }), liso(join(2 * s, blob(x, u + 15 * s, 8.4 * s, 8 * s), blob(x - 5 * s, u + 11 * s, 5 * s), blob(x + 5 * s, u + 12 * s, 5.4 * s), blob(x, u + 20 * s, 5.4 * s)), col, 22, 57793 + i, { bevel: 3, skin: 1, cast: 4 }), liso(pts([x - 2.4 * s, u + 9 * s], [x + 2.4 * s, u + 9 * s], [x, u]), BLANCO, 19, 57803 + i, { bevel: 1, cast: 3 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 35.4, 0.84, ['#ff9ad0', '#8ad8ff', '#ffe49a', '#c8a8ff'][i], BLANCO, i)), [0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 5.4, 1.1, ['#a8f0c8', '#ff8ac4', '#8ac8ff'][i], BLANCO, i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Manzanitas: acarameladas, con babero incluido. */
const esquinaManzanitas = () => esquina({
  side: 'right', wall: '#fce0c0', trim: '#ffffff', front: '#5a140a', name: 'MANZANITAS', board: { bg: '#c8301f', fg: '#ffffff', edge: '#ffe08a', cap: 9.4, lit: BLANCO }, stripes: ['#f06a4a', '#ffffff'], back: '#fffaf2', lit: '#ffe4c0', seed: 57830,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 57831, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, col, pochoclo, i) => [...(pochoclo ? [-5, -2, 1.4, 4.6].map((d, k) => pieza(blob(x + d * s, u + (5 + (k % 2) * 2.6) * s, 1.9 * s, 1.6 * s), '#fff4d0', 29)) : []), pieza(blob(x - 3.4 * s, u + 11 * s, 1.5 * s, 2.2 * s), BLANCO, 28, { shine: 1 }), liso(rod(x, u + 13 * s, x, u + 24 * s, 1 * s), '#f0d8a8', 18, 57833 + i, { bevel: 0.8 }), liso(join(2 * s, blob(x - 3 * s, u + 7.4 * s, 6 * s, 7 * s), blob(x + 3 * s, u + 7.4 * s, 6 * s, 7 * s)), col, 23, 57843 + i, { bevel: 3, shine: 1, cast: 4 }), liso(blob(x, u + 0.8 * s, 9 * s, 1.6 * s), BLANCO, 20, 57853 + i, { bevel: 0.8 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => una(X(k), u0 + 35.4, 0.8, ['#e02a2a', '#c8202a', '#e8432f', '#d8242a'][i], i % 2, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.06, ['#d8242a', '#4fb84a', '#e8432f'][i], i !== 1, i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const AVELLANEDA = {
  'casa-noria': noria,
  'casa-montana-rusa': rusa,
  'casa-autito': autito,
  'casa-taza': taza,
  'casa-tobogan': tobogan,
  'casa-caballito': caballito,
  'casa-pochoclo': pochoclo,
  'casa-algodon': algodon,
  peluches,
  molinillos,
  fichas,
  boletos,
  matracas,
  premios,
  sonajeros,
  'paredon-bajada': paredonBajada,
  'paredon-fuegos': paredonFuegos,
  'paredon-hortensias': paredonHortensias,
  'esquina-copos': esquinaCopos,
  'esquina-manzanitas': esquinaManzanitas,
};
