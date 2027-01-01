// Las casas de Villa Soldati, el barrio de los aparatos: el lavarropas, la tele, la tostadora, la licuadora, el
// ventilador, la heladera, la radio y la plancha; los negocios de cosas que se enchufan, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas ni modelos de verdad.
import { both, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, banderines, casa, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, ORO, PLATA] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a', '#c8d0dc'];
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 62000 + i }), flowerBox(x, 18, 38, 62002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
const grande = (d, color, tall, i, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 7, skin: 0.4, shine: 0.5, cast: 8, seed: 62050 + i, ...more });
const fiesta = (x0, x1, u, i) => blando(banderines(x0, u, x1, u, Math.round((x1 - x0) / 15), i, 5));
const puerta = (x, w, h, col, i, tall, trim = CREMA) => alto(door(x, w, h, col, { rise: Math.round(w * 0.35), trim, seed: 62080 + i }), tall);
const redondas = (m, d, u, i, tall, r = 8.4, trim = CREMA) => [-1, 1].map((k, j) => alto(ojoDeBuey(m + k * d, u, r, trim, 62090 + i * 2 + j), tall));
/** Un enchufe que sale del costado de la casa y llega hasta el tomacorriente de la pared. */
const suave = (n, f) => curva(Array.from({ length: n + 1 }, (_, k) => f(k / n)), 2.3);
const cable = (x0, u0, x1, u1, col, i) => blando([[-1, 1].map((d) => pieza(blob(x1 + 5 + d * 2.6, u1 + 1, 1.2, 2), NEGRO, 24)), liso(rect(x1 - 3, u1 - 8, x1 + 13, u1 + 8, 3), '#fffaf0', 14, 62110 + i, { bevel: 2, cast: 3 }), liso(suave(16, (k) => [lerp(x0, x1, k), lerp(u0, u1, k) - 22 * Math.sin(Math.PI * k) ** 0.8]), col, 18, 62120 + i, { bevel: 2, cast: 4 })]);

// ================================================================== casas

/** El lavarropas: los lunes centrifuga con la familia adentro. */
function lavarropas() {
  const W = 392;
  const m = 154;
  return casa(W, '#d4ecfc', 131, [
    ojos(m - 4, 108, 9, 5.4, 56, 0), pieza(blob(m + 44, 108, 2, 2), NEGRO, 60), liso(blob(m + 44, 108, 8), ORO, 52, 62131, { bevel: 2.6, shine: 0.9 }), [58, 72].map((d, i) => liso(rect(m + d - 5, 104, m + d + 5, 112, 2), ['#5ad07a', '#ff5a4a'][i], 52, 62132 + i, { bevel: 2, shine: 1 })), liso(rect(m - 76, 100, m - 32, 117, 4), '#c8dcf0', 50, 62134, { bevel: 2.4 }), liso(rect(m - 64, 107, m - 44, 110, 1), '#6a8ab0', 54, 62135, { bevel: 1 }),
    // La ropa que da vueltas alrededor de la puerta.
    puerta(m, 34, 46, '#ff8a3a', 0, 60), [[-26, 50, 11, '#ff5a8a'], [-20, 30, 10, '#ffcf3a'], [26, 46, 12, '#5ad07a'], [22, 27, 10, '#a870f0'], [0, 68, 12, '#ff6a4a']].map(([d, u, r, col], i) => liso(blob(m + d, u, r, r * 0.8), col, 52, 62136 + i, { bevel: 4, skin: 0.8 })), [[-34, 40, 4], [32, 62, 5], [-16, 70, 4], [34, 32, 3.6]].map(([d, u, r], i) => liso(blob(m + d, u, r), BLANCO, 54, 62142 + i, { bevel: 2, shine: 1 })),
    liso(blob(m, 46, 45, 43), '#8ad4f8', 42, 62147, { bevel: 3, shine: 1 }), liso(ring(blob(m, 46, 55, 52), blob(m, 46, 44, 42)), PLATA, 50, 62148, { bevel: 5, shine: 0.9, cast: 7 }),
    liso(rect(m - 86, 92, m + 86, 96, 1), '#a8bcd4', 46, 62149, { bevel: 1.4 }), grande(rect(m - 86, -4, m + 86, 124, 10), (x) => mixColor(hex('#e8f2fc'), hex('#ffffff'), 0.5 + 0.5 * Math.sin(x * 0.04)), 36, 0, { bevel: 9, shine: 0.7 }),
    cable(m + 84, 40, 284, 46, '#4a5a7a', 0), ventana(354, '#2f6ab0', ['#ff5a8a', ORO], 0), fiesta(250, 330, 112, 0), fiesta(4, 60, 112, 2), cierre(W, 82, '#3a6a98', '#a4cff0', 0),
  ], luces([[m + 26, 46], [m - 26, 46]], 354));
}

/** La tele: la familia se sienta en la vereda a mirar quién entra. */
function tele() {
  const W = 412;
  const m = 166;
  return casa(W, '#fce0cc', 131, [
    [-1, 1].map((d, i) => [liso(blob(m - 16 + d * 30, 127, 4), '#e8432f', 38, 62160 + i, { bevel: 2, shine: 1 }), pieza(rod(m - 16, 108, m - 16 + d * 30, 127, 1.7), PLATA, 24, { shine: 1 })]),
    ojos(m - 18, 84, 17, 9.4, 58, 3), sonrisa(m - 18, 68, 12, '#1a4a6a', 56), cachetes(m - 18, 71, 33, '#ff9ab4', 54, 3),
    puerta(m - 18, 32, 42, '#e8532f', 1, 60), redondas(m - 18, 34, 34, 1, 54, 8), grande(rect(m - 78, 22, m + 42, 100, 18), (x, y) => mixColor(hex('#7ae0f8'), hex('#b4f4ff'), 0.5 + 0.5 * Math.sin(y * 0.35)), 46, 11, { bevel: 4, shine: 1, cast: 0 }), liso(ring(rect(m - 84, 16, m + 48, 106, 20), rect(m - 76, 24, m + 40, 98, 16)), CREMA, 52, 62164, { bevel: 3, shine: 0.5, cast: 4 }),
    [84, 62].map((u, i) => [pieza(rod(m + 70, u, m + 70 + (i ? 5 : -4), u + 6, 1.3), NEGRO, 58), liso(blob(m + 70, u, 9), ORO, 50, 62165 + i, { bevel: 3, shine: 0.9, cast: 4 })]), [44, 38, 32, 26].map((u, i) => liso(rect(m + 59, u - 1.4, m + 81, u + 1.4, 1), '#6a2a14', 46, 62167 + i, { bevel: 0.8 })),
    grande(rect(m - 96, 6, m + 92, 114, 14), (x, y) => mixColor(hex('#c0602a'), hex('#e08a48'), 0.5 + 0.5 * Math.sin(y * 0.4 + 1.6 * Math.sin(x * 0.03))), 36, 10, { bevel: 10 }), [-1, 1].map((d, i) => liso(pts([m + d * 60 - 9, 12], [m + d * 60 + 9, 12], [m + d * 72 + 5, -4], [m + d * 72 - 5, -4]), '#6a3418', 30, 62171 + i, { bevel: 3 })),
    cable(m + 90, 44, 300, 50, '#6a3a2a', 1), ventana(372, '#b0602a', ['#4f9af0', BLANCO], 4), fiesta(266, 346, 112, 1), fiesta(4, 62, 112, 3), cierre(W, 82, '#b8703a', '#ffc89a', 4),
  ], luces([[m - 52, 34], [m + 16, 34]], 372));
}

/** La tostadora: las terrazas suben solas cuando están doradas. */
function tostadora() {
  const W = 398;
  const m = 158;
  const pan = (x, u, i) => [ojos(x, u + 14, 8, 5.6, 46, 6 + i * 3), sonrisa(x, u + 5, 6, '#7a3a14', 44), cachetes(x, u + 7, 16, '#ff9a6a', 42, 6 + i * 3), liso(join(4, rect(x - 24, u - 30, x + 24, u + 17, 6), blob(x - 15, u + 17, 15, 11), blob(x + 15, u + 17, 15, 11)), '#ffdf9a', 30, 62180 + i, { bevel: 3, skin: 0.8 }), liso(join(4, rect(x - 29, u - 30, x + 29, u + 19, 7), blob(x - 17, u + 18, 18, 14), blob(x + 17, u + 18, 18, 14)), '#c87a30', 26, 62182 + i, { bevel: 4, skin: 0.7, cast: 6 })];
  return casa(W, '#fcf0c4', 131, [
    pan(m - 36, 92, 0), pan(m + 36, 92, 1),
    puerta(m, 34, 44, '#e8432f', 2, 58), redondas(m, 44, 36, 2, 52, 9.6), liso(rect(m - 76, 73, m + 76, 79, 3), '#4a5068', 50, 62184, { bevel: 2 }), liso(rect(m + 92, 42, m + 110, 52, 4), NEGRO, 48, 62185, { bevel: 3, shine: 0.6, cast: 5 }), liso(rect(m + 90, 16, m + 95, 62, 2), '#5a6480', 42, 62186, { bevel: 1 }),
    grande(join(8, rect(m - 94, 6, m + 94, 74, 20), rect(m - 80, 50, m + 80, 82, 14)), (x, y) => mixColor(hex('#aebccc'), hex('#f4f8fc'), 0.5 + 0.5 * Math.sin(x * 0.05 + y * 0.03)), 40, 20, { bevel: 13, shine: 1 }), liso(rect(m - 90, 20, m + 90, 26, 2), '#e8432f', 50, 62187, { bevel: 1.4, shine: 0.7 }), [-1, 1].map((d, i) => liso(rect(m + d * 66 - 14, -4, m + d * 66 + 14, 12, 4), '#3a3e50', 36, 62188 + i, { bevel: 4 })),
    cable(m - 88, 30, 12, 40, '#4a4a5a', 2), ventana(360, '#b0862a', ['#ff5a8a', BLANCO], 8), fiesta(272, 336, 112, 2), fiesta(4, 56, 112, 4), cierre(W, 82, '#a8883a', '#f4d88a', 8),
  ], luces([[m - 44, 36], [m + 44, 36]], 360));
}

/** La licuadora: de banana con leche, tres ambientes. */
function licuadora() {
  const W = 384;
  const m = 150;
  return casa(W, '#dcd4fc', 131, [
    ojos(m, 88, 15, 9, 60, 12), sonrisa(m, 73, 11, '#8a1a4a', 58), cachetes(m, 76, 30, '#ff6a9a', 56, 12), [[-34, 92, 5], [30, 62, 4], [-26, 62, 3.6], [36, 98, 4]].map(([d, u, r], i) => liso(blob(m + d, u, r), '#ffd4e4', 52, 62200 + i, { bevel: 2, shine: 1 })),
    liso(both(pts([m - 48, 116], [m + 48, 116], [m + 38, 52], [m - 38, 52]), join(4, rect(m - 60, 40, m + 60, 96, 0), blob(m - 24, 96, 20, 7), blob(m + 22, 96, 22, 6))), '#ff8ab8', 46, 62204, { bevel: 3, shine: 0.7 }), liso(rect(m - 56, 114, m + 56, 124, 4), '#4a3a6a', 54, 62205, { bevel: 4, cast: 5 }), liso(rect(m - 16, 122, m + 16, 131, 4), '#6a5a8a', 50, 62206, { bevel: 3 }),
    grande(pts([m - 56, 117], [m + 56, 117], [m + 44, 48], [m - 44, 48]), '#d4f0fc', 38, 30, { bevel: 6, shine: 1 }), liso(ring(join(0, rect(m + 40, 62, m + 76, 110, 14)), rect(m + 40, 72, m + 66, 100, 8)), '#c0e4f8', 30, 62207, { bevel: 4, shine: 1, cast: 6 }),
    puerta(m, 30, 36, '#5a3ac8', 3, 58), redondas(m, 31, 26, 3, 52, 8), [-52, 52].map((d, i) => liso(blob(m + d, 16, 7), ['#5ad07a', '#ffcf3a'][i], 52, 62208 + i, { bevel: 3, shine: 1 })),
    grande(join(4, pts([m - 50, 50], [m + 50, 50], [m + 72, -4], [m - 72, -4])), '#fff2e0', 42, 31, { bevel: 8, shine: 0.6 }),
    cable(m + 64, 14, 250, 40, '#5a4a8a', 3), ventana(346, '#5a4ab0', [ORO, '#ff5a8a'], 12), fiesta(242, 320, 112, 3), fiesta(4, 76, 112, 5), cierre(W, 82, '#5a50a8', '#bcb2f4', 12),
  ], luces([[m - 31, 26], [m + 31, 26]], 346));
}

/** El ventilador: la única casa con brisa propia. */
function ventilador() {
  const W = 388;
  const m = 152;
  const u = 74;
  return casa(W, '#d0f4e4', 131, [
    puerta(m, 30, 34, '#2f9a7a', 4, 72),
    ojos(m, u + 5, 8, 6, 62, 15), sonrisa(m, u - 5, 6, '#1a5a4a', 60), liso(blob(m, u, 21, 20), '#fff6e4', 52, 62220, { bevel: 7, shine: 0.6, cast: 5 }),
    // Las paletas y la reja.
    ...[0, 1, 2, 3].map((k) => { const a = k * TAU / 4 + 0.5; const p = polar(m, u, 35, a); return grande(join(4, blob(p[0], p[1], 18, 16), rod(m, u, ...polar(m, u, 30, a), 8)), ['#ff8a5a', '#ffcf3a', '#ff8ab4', '#8a9af8'][k], 38, 40 + k, { bevel: 5, shine: 0.7, cast: 5 }); }), ...Array.from({ length: 12 }, (_, k) => pieza(rod(...polar(m, u, 21, k * TAU / 12), ...polar(m, u, 55, k * TAU / 12 + 0.25), 0.9), '#f4fafc', 48, { shine: 1 })), liso(ring(blob(m, u, 61, 57), blob(m, u, 54, 50.4)), PLATA, 50, 62221, { bevel: 3, shine: 1, cast: 6 }), liso(blob(m, u, 56, 52), '#b4e4d8', 22, 62222, { bevel: 2 }),
    redondas(m, 46, 12, 4, 54, 7.4), liso(join(6, rect(m - 72, -4, m + 72, 22, 12), rect(m - 24, 10, m + 24, 34, 8)), '#fff6e4', 46, 62223, { bevel: 7, cast: 7 }),
    // Las cintitas, que vuelan.
    [[-22, '#ff5a8a'], [0, ORO], [20, '#4f9af0']].map(([d, col], i) => blando([liso(suave(18, (k) => [m + 58 + 50 * k, u + d + 4 * Math.sin(k * 9 + i)]), col, 16, 62224 + i, { bevel: 1.4, cast: 3 })])),
    ventana(350, '#2a7a5a', ['#ff8a3a', BLANCO], 16), fiesta(270, 326, 112, 4), fiesta(4, 74, 112, 0), cierre(W, 82, '#3a8a68', '#a0e0c0', 16),
  ], luces([[m - 46, 12], [m + 46, 12]], 350));
}

/** La heladera: en verano se mudan todos los primos. */
function heladera() {
  const W = 386;
  const m = 148;
  const iman = (x, u, d, col, i) => liso(d(x, u), col, 50, 62240 + i, { bevel: 2, shine: 0.8, cast: 3 });
  return casa(W, '#fcd4dc', 131, [
    ojos(m - 6, 106, 15, 8, 56, 18), sonrisa(m - 6, 93, 10, '#1a5a6a', 54), cachetes(m - 6, 95, 29, '#ff8aa0', 52, 18),
    puerta(m - 2, 34, 46, '#ffcf3a', 5, 56), redondas(m - 2, 38, 52, 5, 50, 8.6), [[98, 112], [24, 64]].map(([a, b], i) => liso(rod(m + 56, a, m + 56, b, 3.4), '#eef4fa', 54, 62246 + i, { bevel: 2.4, shine: 1, cast: 5 })),
    // Los imanes y la lista de las compras.
    iman(m - 54, 28, (x, u) => f.star(x, u, 8), ORO, 0), iman(m - 36, 20, (x, u) => blob(x, u, 6), '#ff5a8a', 1), iman(m - 56, 70, (x, u) => blob(x, u, 6, 7), '#5ad07a', 2), iman(m + 36, 70, (x, u) => rect(x - 6, u - 5, x + 6, u + 5, 2), '#a870f0', 3), [18, 24, 30].map((u, i) => pieza(rect(m + 28, u, m + 42, u + 1.6, 0.4), '#6a8ab0', 54)), liso(rect(m + 25, 12, m + 45, 38, 1), '#fffdf0', 48, 62248, { bevel: 1 }),
    liso(rect(m - 74, 82, m + 74, 86, 1), '#3f8a9a', 50, 62249, { bevel: 1.6 }), grande(rect(m - 74, -2, m + 74, 127, 14), (x, y) => mixColor(hex('#5ac4d4'), hex('#8ae0e8'), 0.5 + 0.5 * Math.sin(x * 0.03 + y * 0.02)), 40, 50, { bevel: 11, shine: 0.9 }),
    // Un pingüino que se escapó del congelador.
    blando([[-1, 1].map((d) => pieza(blob(m + 100 + d * 3.4, 28, 1.2, 1.6), NEGRO, 40)), pieza(pts([m + 97, 25], [m + 103, 25], [m + 100, 20]), '#ff9a2a', 42), liso(blob(m + 100, 14, 8, 12), BLANCO, 32, 62250, { bevel: 3 }), liso(join(4, blob(m + 100, 14, 13, 15), blob(m + 100, 27, 10, 9)), '#3a4058', 26, 62251, { bevel: 5, cast: 5 }), [-1, 1].map((d) => liso(blob(m + 100 + d * 5, 0, 5, 3), '#ff9a2a', 30, 62252 + d, { bevel: 1.6 }))]),
    ventana(348, '#b04a5a', ['#4f9af0', BLANCO], 20), fiesta(234, 322, 112, 5), fiesta(4, 68, 112, 1), cierre(W, 82, '#a84a62', '#fcacba', 20),
  ], luces([[m - 40, 52], [m + 36, 52]], 348));
}

/** La radio: si se golpea la puerta, cambia de emisora. */
function radio() {
  const W = 424;
  const m = 168;
  return casa(W, '#e0e8c4', 131, [
    [liso(blob(m + 112, 128, 3.6), '#e8432f', 30, 62260, { bevel: 2, shine: 1 }), pieza(rod(m + 76, 92, m + 112, 127, 1.7), PLATA, 22, { shine: 1 })],
    // El parlante es la cara.
    ojos(m - 46, 66, 14, 8.6, 58, 21), sonrisa(m - 46, 51, 11, '#6a3a14', 56), cachetes(m - 46, 54, 27, '#ff8a6a', 54, 21), ...[-2, -1, 0, 1, 2].map((k) => liso(rod(m - 46 + k * 13, 24 + Math.abs(k) * 4, m - 46 + k * 13, 90 - Math.abs(k) * 4, 1.2), '#e4cfa0', 48, 62262 + k, { bevel: 0.8 })), liso(blob(m - 46, 57, 42, 41), '#fff0cc', 44, 62265, { bevel: 4 }), liso(ring(blob(m - 46, 57, 47, 46), blob(m - 46, 57, 41, 40)), ORO, 50, 62266, { bevel: 2.4, shine: 0.9, cast: 4 }),
    // El dial.
    pieza(rect(m + 54, 77, m + 57, 95, 0.6), '#e8432f', 56), ...Array.from({ length: 9 }, (_, k) => pieza(rect(m + 22 + k * 8, 80, m + 23.4 + k * 8, k % 2 ? 86 : 91, 0), '#6a5a3a', 52)), liso(rect(m + 14, 76, m + 94, 96, 5), '#fff8d8', 46, 62267, { bevel: 2, shine: 0.6 }),
    puerta(m + 54, 32, 42, '#3f8ac8', 6, 56), [24, 86].map((d, i) => alto(ojoDeBuey(m + d, 40, 8, CREMA, 62268 + i), 50)),
    grande(rect(m - 106, 4, m + 106, 106, 22), (x, y) => mixColor(hex('#3f8a4a'), hex('#6ab85a'), 0.5 + 0.5 * Math.sin(x * 0.02 + y * 0.05)), 38, 60, { bevel: 12, shine: 0.7 }), liso(ring(rect(m - 66, 84, m + 46, 126, 14), rect(m - 54, 84, m + 34, 115, 8)), '#8a5a34', 28, 62270, { bevel: 4, cast: 6 }), [-70, 70].map((d, i) => liso(rect(m + d - 14, -4, m + d + 14, 10, 4), '#4a3424', 34, 62271 + i, { bevel: 3 })),
    ventana(386, '#5a8a3a', ['#ff5a8a', ORO], 24), fiesta(296, 360, 112, 0), fiesta(4, 60, 112, 4), cierre(W, 82, '#5a8a4a', '#bce0a0', 24),
  ], luces([[m + 24, 40], [m + 86, 40]], 386));
}

/** La plancha: dejó la vereda sin una arruga. */
function plancha() {
  const W = 418;
  const m = 166;
  return casa(W, '#d4e0fc', 131, [
    ojos(m - 20, 74, 15, 8, 60, 24), sonrisa(m - 20, 60, 10, '#ffffff', 58), cachetes(m - 20, 62, 29, '#ff8a9a', 56, 24), liso(blob(m + 44, 70, 10), ORO, 54, 62280, { bevel: 3.6, shine: 0.9, cast: 4 }), pieza(rod(m + 44, 70, m + 49, 76, 1.5), NEGRO, 60),
    puerta(m - 20, 32, 40, '#ffcf3a', 7, 62), redondas(m - 20, 36, 28, 7, 56, 8), alto(ojoDeBuey(m + 54, 32, 8.4, CREMA, 62281), 56), liso(rect(m - 90, -4, m + 128, 14, 3), PLATA, 50, 62282, { bevel: 4, shine: 1, cast: 6 }),
    // La manija y el vapor.
    liso(ring(join(4, rect(m - 76, 78, m + 46, 128, 20)), rect(m - 54, 76, m + 24, 110, 11)), '#3a4262', 34, 62283, { bevel: 7, shine: 0.6, cast: 7 }),
    grande(pts([m - 84, 10], [m + 124, 10], [m + 96, 40], [m + 62, 78], [m + 30, 88], [m - 74, 88]), (x, y) => mixColor(hex('#4f6ae0'), hex('#7a9af8'), 0.5 + 0.5 * Math.sin(x * 0.03 - y * 0.04)), 40, 70, { bevel: 12, shine: 0.9 }),
    blando([[142, 22, 9], [154, 36, 11], [146, 54, 8], [158, 68, 6.4]].map(([d, u, r], i) => liso(join(2, blob(m + d, u, r), blob(m + d - r * 0.8, u - 2, r * 0.6), blob(m + d + r * 0.8, u - 2, r * 0.6)), BLANCO, 20 - i, 62284 + i, { bevel: 4, cast: 4 }))),
    ventana(380, '#3a52a8', ['#ff8ab4', ORO], 28), fiesta(262, 354, 112, 1), fiesta(4, 76, 112, 3), cierre(W, 82, '#4a5298', '#b0b8f0', 28),
  ], luces([[m - 56, 28], [m + 16, 28], [m + 54, 32]], 380));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
/** Dos ojitos y una sonrisa para las cosas chicas. */
const carita = (x, u, s, tall, col = NEGRO) => [[-1, 1].map((d) => pieza(blob(x + d * 3 * s, u, 1.1 * s, 1.5 * s), col, tall)), sonrisa(x, u - 3.4 * s, 2.4 * s, col, tall, 0.6 * s)];
const chapa = (bg, cap, edge = '#ffe08a') => ({ bg, fg: '#ffffff', edge, cap, lit: BLANCO });
/** Cuatro arriba, tres abajo. */
const filas = (x0, x1, u0, una, arriba, abajo, n = 4) => { const X = X_(x0, x1); const K = n === 4 ? [0.12, 0.37, 0.63, 0.88] : [0.17, 0.5, 0.83]; return adentro(K.map((k, i) => una(X(k), u0 + 35.4, arriba, i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, abajo, i + n)), estantes(x0, x1, u0)); };

/** Enchufes: para encontrarse con alguien. */
const enchufes = () => local({
  ...BASE, w: 226, wall: '#fce0c4', seed: 62400, name: 'ENCHUFES', board: chapa('#c85a1a', 11.6), stripes: ['#f09a5a', '#fffbf4'], front: '#4a200a', back: '#fffaf4',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 10 * s, 0.9 * s, 30, i === 2 ? NEGRO : BLANCO), [-1, 1].map((d) => liso(rect(x + d * 3.6 * s - 1.1 * s, u + 15 * s, x + d * 3.6 * s + 1.1 * s, u + 22.6 * s, 0.6 * s), PLATA, 22, 62401 + i * 2 + d, { bevel: 0.8, shine: 1 })), liso(rod(x, u + 1 * s, x, u + 4 * s, 2 * s), NEGRO, 21, 62421 + i, { bevel: 1 }), liso(join(2 * s, rect(x - 7.4 * s, u + 9 * s, x + 7.4 * s, u + 16.4 * s, 2.4 * s), blob(x, u + 8 * s, 6 * s, 5 * s)), COLORES[i % 6], 25, 62431 + i, { bevel: 2.4, shine: 0.7, cast: 4 })], 0.94, 1.16),
});
/** Ventiladores: la prueba es gratis y despeina. */
const ventiladores = () => local({
  ...BASE, w: 248, wall: '#d4f0fc', seed: 62450, name: 'VENTILADORES', board: chapa('#1f7ab8', 9), stripes: ['#6ab8ec', '#fffbf4'], front: '#0a2c48', back: '#f4fbff', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 15.4 * s, 0.62 * s, 33), liso(blob(x, u + 15 * s, 3.8 * s), CREMA, 30, 62451 + i, { bevel: 1.4 }), ...[0, 1, 2].map((k) => { const p = polar(x, u + 15 * s, 5.6 * s, k * TAU / 3 + i * 0.6); return liso(blob(p[0], p[1], 3.4 * s), COLORES[i % 6], 27, 62461 + i * 3 + k, { bevel: 1.2, shine: 0.7 }); }), liso(ring(blob(x, u + 15 * s, 10 * s), blob(x, u + 15 * s, 8.5 * s)), PLATA, 29, 62491 + i, { bevel: 1, shine: 1, cast: 3 }), liso(blob(x, u + 15 * s, 9 * s), '#eef6fa', 22, 62501 + i, { bevel: 1 }), pieza(rod(x, u + 2 * s, x, u + 6 * s, 1.4 * s), PLATA, 21), liso(rect(x - 6 * s, u, x + 6 * s, u + 3 * s, 1.2 * s), COLORES[i % 6], 24, 62511 + i, { bevel: 1 })], 0.92, 1.12),
});
/** Tostadoras: el que avisa no quema. */
const tostadoras = () => local({
  ...BASE, w: 236, wall: '#fcf0b8', seed: 62550, name: 'TOSTADORAS', board: chapa('#b88a0a', 10.4, '#fff0b0'), stripes: ['#f0cc4a', '#fffbf4'], front: '#4a3804', back: '#fffdf2',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 8.6 * s, 1.05 * s, 31, i === 2 ? NEGRO : BLANCO), [-1, 1].map((d) => liso(join(1, rect(x + d * 4.6 * s - 3.4 * s, u + 12 * s, x + d * 4.6 * s + 3.4 * s, u + 19 * s, 1.4 * s), blob(x + d * 4.6 * s, u + 19 * s, 4 * s, 2.6 * s)), '#e8a04a', 20, 62551 + i * 2 + d, { bevel: 1.4, skin: 0.6 })), liso(rect(x + 11 * s, u + 7 * s, x + 14 * s, u + 9.4 * s, 0.8 * s), NEGRO, 24, 62571 + i, { bevel: 0.8 }), liso(rect(x - 11.6 * s, u + 1 * s, x + 11.6 * s, u + 14.4 * s, 4.4 * s), COLORES[(i + 3) % 6], 25, 62581 + i, { bevel: 3, shine: 0.9, cast: 4 }), [-1, 1].map((d) => pieza(rect(x + d * 7 * s - 2 * s, u, x + d * 7 * s + 2 * s, u + 2 * s, 0.4), NEGRO, 22))], 1, 1.3, 3),
});
/** Pilas: se cargan con una siesta. */
const pilas = () => local({
  ...BASE, w: 200, wall: '#e0d8fc', seed: 62600, name: 'PILAS', board: chapa('#6a3ac0', 14), stripes: ['#a884f0', '#fffbf4'], front: '#281254', back: '#faf6ff', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 7.4 * s, 0.84 * s, 31, BLANCO), pieza(join(0, rect(x - 2.4 * s, u + 16 * s, x + 2.4 * s, u + 17.2 * s, 0), rect(x - 0.6 * s, u + 14.2 * s, x + 0.6 * s, u + 19 * s, 0)), NEGRO, 31), liso(rect(x - 2.4 * s, u + 20 * s, x + 2.4 * s, u + 23 * s, 1 * s), PLATA, 24, 62601 + i, { bevel: 1, shine: 1 }), liso(rect(x - 6.4 * s, u + 13 * s, x + 6.4 * s, u + 21 * s, 1.6 * s), ORO, 27, 62611 + i, { bevel: 2, shine: 1 }), liso(rect(x - 6.4 * s, u, x + 6.4 * s, u + 20 * s, 1.6 * s), ['#3a3a4a', '#e8432f', '#3fa87a', '#4f9af0', '#a870f0', '#ff8a3a', '#3a3a4a'][i], 25, 62621 + i, { bevel: 2.4, shine: 0.8, cast: 4 })], 0.96, 1.16),
});
/** Parlantes: se alquilan con vecino paciente. */
const parlantes = () => local({
  ...BASE, w: 230, wall: '#fcd4e4', seed: 62650, name: 'PARLANTES', board: chapa('#c82a6a', 11), stripes: ['#f07aa8', '#fffbf4'], front: '#500c2a', back: '#fff6fa',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 8.6 * s, 0.8 * s, 34), liso(blob(x, u + 7.8 * s, 5.4 * s), '#fff4dc', 30, 62651 + i, { bevel: 1.6 }), liso(blob(x, u + 7.8 * s, 6.6 * s), NEGRO, 28, 62661 + i, { bevel: 1 }), liso(blob(x, u + 18.6 * s, 2 * s), ORO, 31, 62671 + i, { bevel: 1, shine: 0.9 }), liso(blob(x, u + 18.6 * s, 3.6 * s), NEGRO, 28, 62681 + i, { bevel: 1 }), liso(rect(x - 8.6 * s, u, x + 8.6 * s, u + 24 * s, 2 * s), COLORES[(i + 1) % 6], 24, 62691 + i, { bevel: 2, shine: 0.5, cast: 4 })], 0.9, 1.1),
});
/** Planchas: también para el pelo del sauce. */
const planchas = () => local({
  ...BASE, w: 222, wall: '#ccf0e8', seed: 62700, name: 'PLANCHAS', board: chapa('#1f8a7a', 11.6), stripes: ['#5ac8b4', '#fffbf4'], front: '#083c34', back: '#f2fffc', side: 'left',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => { const d = i % 2 ? -1 : 1; return [carita(x - d * 1 * s, u + 7.6 * s, 0.9 * s, 31, i === 2 ? NEGRO : BLANCO), liso(rect(x - 12 * s, u, x + 12 * s, u + 2.4 * s, 0.8 * s), PLATA, 27, 62701 + i, { bevel: 1, shine: 1 }), liso(pts([x - d * 11 * s, u + 2 * s], [x + d * 13 * s, u + 2 * s], [x + d * 7 * s, u + 11 * s], [x - d * 9 * s, u + 12 * s]), COLORES[i % 6], 25, 62711 + i, { bevel: 2.4, shine: 0.8, cast: 4 }), liso(ring(rect(x - 8 * s - d * 1 * s, u + 9 * s, x + 7 * s - d * 1 * s, u + 18 * s, 4 * s), rect(x - 5 * s - d * 1 * s, u + 9 * s, x + 4 * s - d * 1 * s, u + 15 * s, 2 * s)), NEGRO, 22, 62721 + i, { bevel: 1.4, cast: 3 })]; }, 1, 1.28, 3),
});
/** Veladores: no duermen nunca. */
const veladores = () => local({
  ...BASE, w: 228, wall: '#fcd0cc', seed: 62750, name: 'VELADORES', board: chapa('#c8281f', 11), stripes: ['#f0786a', '#fffbf4'], front: '#500a08', back: '#fff7f5',
  goods: (x0, x1, u0) => filas(x0, x1, u0, (x, u, s, i) => [carita(x, u + 17 * s, 0.9 * s, 31), liso(pts([x - 8.6 * s, u + 11.6 * s], [x + 8.6 * s, u + 11.6 * s], [x + 5 * s, u + 23.4 * s], [x - 5 * s, u + 23.4 * s]), ['#ffe48a', '#ffb0c8', '#a8e4f8', '#c8f0a8', '#ffd0a0', '#e0c8fc', '#ffe48a'][i], 25, 62751 + i, { bevel: 2, shine: 0.7, cast: 4 }), i % 2 ? liso(blob(x, u + 6.6 * s, 4.6 * s, 5 * s), COLORES[i % 6], 22, 62761 + i, { bevel: 2.4, shine: 0.8 }) : liso(rod(x, u + 2 * s, x, u + 12 * s, 1.5 * s), PLATA, 21, 62761 + i, { bevel: 1, shine: 1 }), liso(blob(x, u + 1.8 * s, 6 * s, 1.9 * s), i % 2 ? '#8a5a34' : COLORES[i % 6], 23, 62771 + i, { bevel: 1.2 })], 0.96, 1.18),
});

// ================================================================== paredones

/** Los robots que salieron a pasear al perro, que también es robot. */
function paredonRobots() {
  const W = 292;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 62801 + i));
  const robot = (x, u, s, a, b) => [[-1, 1].map((d) => [P(blob(x + d * 5 * s, u + 45 * s, 1.5 * s, 1.9 * s), '#2f2a3a', 0), P(blob(x + d * 5 * s, u + 45 * s, 3.4 * s), BLANCO, 1)]), P(rect(x - 5 * s, u + 37 * s, x + 5 * s, u + 39 * s, 0), BLANCO, 1), P(rect(x - 12 * s, u + 34 * s, x + 12 * s, u + 52 * s, 4 * s), a, 2), P(rod(x, u + 52 * s, x, u + 58 * s, 1 * s), '#4a5068', 3), P(blob(x, u + 60 * s, 2.6 * s), '#ff5a4a', 2), ...[-4, 0, 4].map((d, i) => P(blob(x + d * s, u + 24 * s, 1.5 * s), ['#ff5a4a', '#ffcf3a', '#5ad07a'][i], 1)), P(rect(x - 7 * s, u + 20 * s, x + 7 * s, u + 28 * s, 1.4 * s), '#33405a', 2), P(rect(x - 10 * s, u + 12 * s, x + 10 * s, u + 33 * s, 3 * s), b, 3), [-1, 1].map((d) => [P(rod(x + d * 10 * s, u + 29 * s, x + d * 17 * s, u + 20 * s, 2 * s), '#8a98b0', 4), P(blob(x + d * 17.4 * s, u + 18.6 * s, 3.2 * s), a, 3), P(rod(x + d * 5 * s, u + 3 * s, x + d * 5 * s, u + 13 * s, 2.2 * s), '#8a98b0', 4), P(rect(x + d * 5.6 * s - 5 * s, u, x + d * 5.6 * s + 5 * s, u + 4.6 * s, 1.6 * s), a, 3)])];
  return casa(W, '#e4dcfc', top, [
    robot(48, 9, 1.16, '#ff8a5a', '#ffcf9a'), robot(112, 9, 0.86, '#4fb8e8', '#b4e8fc'),
    // El perro, con su llave.
    P(blob(188, 33, 1.5, 1.9), '#2f2a3a', 0), P(blob(188, 33, 3.2), BLANCO, 1), P(blob(203, 27, 2.6), '#2f2a3a', 1), P(rect(180, 21, 203, 41, 4), '#ffcf3a', 2), P(pts([180, 38], [188, 40], [182, 50]), '#e8a02a', 3), P(rect(146, 14, 184, 32, 4), '#ffe08a', 3), ...[152, 164, 178].map((x, i) => P(rect(x - 3, 6, x + 3, 16, 1), '#e8a02a', 4)), P(curva([[147, 28], [139, 34], [142, 40]], 1.8), '#8a98b0', 4), P(join(0, blob(162, 41, 3.4), blob(170, 41, 3.4), rod(166, 31, 166, 40, 1.4)), '#e8432f', 4), P(curva([[127, 25], [150, 36], [176, 24]], 0.9), '#e8432f', 1),
    robot(246, 9, 1.06, '#ff8ab4', '#ffd0e0'),
    ...[[84, 84], [150, 78], [200, 86], [18, 84], [276, 86]].map(([x, u], i) => P(i % 2 ? f.star(x, u, 5) : join(0, blob(x, u, 9, 4), blob(x + 7, u - 1, 6, 3.4)), i % 2 ? '#fff0a0' : BLANCO, 5)), P(rect(-2, 0, W + 2, 12, 0), '#7a70b0', 6), ...[0, 1, 2, 3, 4, 5, 6].map((k) => P(rect(k * 44 + 8, 4, k * 44 + 28, 6.4, 0), '#c4bcf0', 5)),
    tabla(-1, top - 1, W + 1, top + 4, '#e8532f', 62821, { cast: 4 }), wall(0, W, top, '#a8c8f8', { seed: 62823, rough: 0.6 }),
  ]);
}
/** El día de lavado: la soga cruza toda la cuadra. */
function paredonLavado() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 62831 + i));
  const soga = (x) => 78 - 7 * Math.sin((Math.PI * x) / W);
  const broche = (x) => P(rect(x - 1.4, soga(x) - 4, x + 1.4, soga(x) + 4, 0.6), '#e8a02a', 0);
  return casa(W, '#c8ecfc', top, [
    // Un lavarropas que mira orgulloso.
    [-1, 1].map((d) => [P(blob(38 + d * 6, 33, 1.7, 2.1), '#2f2a3a', 0), P(blob(38 + d * 6, 33.4, 3.8, 4.2), BLANCO, 1)]), P(curva([[32, 24], [38, 21], [44, 24]], 1.3), BLANCO, 1), P(blob(38, 28, 15), '#3f9ad8', 2), P(blob(38, 28, 18), '#c4d4e4', 3), P(blob(54, 53, 3), '#e8432f', 2), P(rect(18, 50, 42, 56, 2), '#c4d4e4', 2), P(rect(12, 6, 64, 62, 5), '#ffffff', 4),
    // La ropa: una remera, unas medias, un pantalón y una sábana con un gato que juega.
    broche(92), broche(110), P(f.star(101, soga(101) - 16, 6), BLANCO, 1), P(join(1, rect(90, soga(101) - 31, 112, soga(101) - 1, 2), pts([92, soga(101) - 1], [80, soga(101) - 10], [84, soga(101) - 17], [93, soga(101) - 11]), pts([110, soga(101) - 1], [122, soga(101) - 10], [118, soga(101) - 17], [109, soga(101) - 11])), '#ff6a8a', 2),
    ...[136, 150].map((x, i) => [broche(x), P(rect(x - 3.6, soga(x) - 6, x + 3.6, soga(x) - 2, 0), BLANCO, 1), P(join(1, rect(x - 3.6, soga(x) - 20, x + 3.6, soga(x), 1), blob(x + 3.6, soga(x) - 19, 6, 3.6)), ['#5ad07a', '#a870f0'][i], 2)]),
    broche(168), broche(184), P(join(0, rect(165, soga(176) - 9, 187, soga(176), 1), pts([165, soga(176) - 6], [175.4, soga(176) - 6], [173, soga(176) - 36], [164, soga(176) - 36]), pts([176.6, soga(176) - 6], [187, soga(176) - 6], [188, soga(176) - 36], [179, soga(176) - 36])), '#4f7ae0', 2),
    broche(206), broche(252), [-1, 1].map((d) => [P(blob(229 + d * 5, 33, 1.6, 2), '#2f2a3a', 0), P(pts([229 + d * 3, 41], [229 + d * 11, 38], [229 + d * 10, 49]), '#ffa04a', 1)]), P(curva([[225, 27], [229, 25.4], [233, 27]], 1), '#8a3a14', 0), P(blob(229, 32, 12, 11), '#ffb45a', 2), P(pts([202, soga(206)], [256, soga(252)], [254, 24], [206, 22]), '#fff4b0', 3), P(curva([[250, 20], [264, 16], [268, 28]], 2.6), '#ffa04a', 4), ...[221, 237].map((x) => P(rect(x - 3, 9, x + 3, 24, 1.6), '#ffb45a', 4)),
    P(curva(Array.from({ length: 13 }, (_, k) => [k * 24 - 2, soga(k * 24 - 2)]), 0.9), '#8a6a4a', 4), ...[[88, 88], [176, 90]].map(([x, u]) => P(join(0, blob(x, u, 10, 4), blob(x + 8, u - 1, 7, 3.4)), BLANCO, 5)), P(rect(-2, 0, W + 2, 9, 0), '#6ab06a', 6),
    tabla(-1, top - 1, W + 1, top + 4, '#3fa87a', 62851, { cast: 4 }), wall(0, W, top, '#8ad8f0', { seed: 62853, rough: 0.6 }),
  ]);
}
/** El paredón de las gazanias, con lugar para una cartelera. */
function paredonGazanias() {
  const W = 216;
  const flores = ['#ff8a1e', '#ffcf3a', '#e8432f'];
  return casa(W, '#f4e8d4', 100, [
    ...[[13, 62861], [203, 62863]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 26 })), ...[[60, 62865], [158, 62867]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 18 })), molding(0, W, [[94, 100, 3]], '#e4dcd0', { seed: 62869, cast: 4 }),
    { ...plinth(0, W, 8, '#4a5a6a', { seed: 62871 }), soft: true }, brickWall(0, W, 100, { seed: 62873, colors: ['#8a9ab4', '#9cacc4', '#7c8ca8'], mortar: '#e4e8f0' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Arreglos: si anda, no lo toques; si no anda, traelo. */
const esquinaArreglos = () => esquina({
  side: 'left', wall: '#d4e0f4', trim: '#ffffff', front: '#14284a', name: 'ARREGLOS', board: { bg: '#2a4a8a', fg: '#ffffff', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#ff8a3a', '#fffdfa'], back: '#f6f9ff', lit: '#e0ecff', seed: 62900,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 62901 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const caja = (x, u, s, col, i) => [carita(x, u + 8 * s, s, 31, BLANCO), liso(rect(x - 2.4 * s, u + 11.4 * s, x + 2.4 * s, u + 14.6 * s, 0.8 * s), ORO, 30, 62903 + i, { bevel: 1, shine: 1 }), liso(rect(x - 11 * s, u, x + 11 * s, u + 14 * s, 2 * s), col, 25, 62913 + i, { bevel: 2, shine: 0.7, cast: 4 }), liso(ring(rect(x - 6 * s, u + 11 * s, x + 6 * s, u + 20 * s, 3 * s), rect(x - 4 * s, u + 11 * s, x + 4 * s, u + 17.6 * s, 2 * s)), NEGRO, 21, 62923 + i, { bevel: 1 })];
    const foco = (x, u, s, col, i) => [carita(x, u + 15 * s, 0.9 * s, 31), liso(rect(x - 3.6 * s, u, x + 3.6 * s, u + 6.4 * s, 1.2 * s), PLATA, 26, 62933 + i, { bevel: 1.2, shine: 1 }), liso(join(3 * s, blob(x, u + 14.6 * s, 8 * s), rect(x - 3.4 * s, u + 5 * s, x + 3.4 * s, u + 10 * s, 1)), col, 24, 62943 + i, { bevel: 3, shine: 1, cast: 4 })];
    return adentro([0.14, 0.39, 0.64, 0.88].map((k, i) => (i % 2 ? foco(X(k), u0 + 35.4, 0.96, ['', '#fff08a', '', '#a8f0c0'][i], i) : caja(X(k), u0 + 35.4, 0.84, ['#e8432f', '', '#3fa87a'][i], i))), [0.18, 0.5, 0.82].map((k, i) => (i === 1 ? foco(X(k), u0 + 5.4, 1.2, '#ffc0d4', 5) : caja(X(k), u0 + 5.4, 1, ['#a870f0', '', '#ff8a3a'][i], i + 4))), c.board(x0, x1, u0 + 34, '#8a94a8'), c.board(x0, x1, u0 + 4, '#8a94a8', 2.6)); },
});
/** Controles: todos los que se perdieron en un sillón. */
const esquinaControles = () => esquina({
  side: 'right', wall: '#fcecc0', trim: '#ffffff', front: '#5a3404', name: 'CONTROLES', board: { bg: '#b87a0a', fg: '#ffffff', edge: '#fff0b0', cap: 10, lit: BLANCO }, stripes: ['#f4bc3a', '#ffffff'], back: '#fffcf0', lit: '#fff0c0', seed: 62950,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 62951, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [carita(x, u + 19 * s, 0.84 * s, 32, i === 1 ? NEGRO : BLANCO), ...Array.from({ length: 6 }, (_, k) => pieza(blob(x - 3.2 * s + (k % 3) * 3.2 * s, u + (3.4 + Math.floor(k / 3) * 4) * s, 1.2 * s), ['#ff5a4a', '#ffffff', '#5ad07a', '#ffcf3a', '#ffffff', '#8ad8ff'][k], 30, { shine: 0.8 })), liso(rect(x - 6 * s, u, x + 6 * s, u + 24 * s, 3 * s), col, 25, 62953 + i, { bevel: 2.4, shine: 0.7, cast: 4 })];
    return adentro([0.13, 0.38, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 35.4, 0.88, ['#3a3a4a', '#ffb84a', '#4f7ae0', '#3a3a4a'][i], i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 5.4, 1.1, ['#a84ac0', '#c83a4a', '#2f8a6a'][i], i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const SOLDATI = {
  'casa-lavarropas': lavarropas,
  'casa-tele': tele,
  'casa-tostadora': tostadora,
  'casa-licuadora': licuadora,
  'casa-ventilador': ventilador,
  'casa-heladera': heladera,
  'casa-radio': radio,
  'casa-plancha': plancha,
  enchufes,
  ventiladores,
  tostadoras,
  pilas,
  parlantes,
  planchas,
  veladores,
  'paredon-robots': paredonRobots,
  'paredon-lavado': paredonLavado,
  'paredon-gazanias': paredonGazanias,
  'esquina-arreglos': esquinaArreglos,
  'esquina-controles': esquinaControles,
};
