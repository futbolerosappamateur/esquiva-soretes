// Las casas de Villa Real, el barrio que parece mentira: la que está patas para arriba, el cuadro, el ojo, la mano, la manzana,
// las escaleras, el bigote y el paraguas; los negocios de lo que no existe, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni personajes de nadie, ni cuadros copiados.
import { both, cut, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, firme, liso, marco, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, ORO] = ['#2b2730', '#ffffff', '#fff3d4', '#ffcf3a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
const ventana = (x, col, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: col, arch: 10, seed: 53000 + i }), flowerBox(x, 18, 38, 53002 + i, { flowers: flores })];
const luces = (lista, x) => ({ lamps: [...lista.map(([a, u, r = 26]) => ({ x: a, up: u, r, k: 0.9 })), { x, up: 48, r: 30, k: 0.7 }] });
/** Una nubecita pintada en la pared. */
const nube = (x, u, s, col = BLANCO) => blando([pieza(join(1.4, blob(x - 7 * s, u, 6 * s, 4 * s), blob(x, u + 2 * s, 7 * s, 5.6 * s), blob(x + 8 * s, u, 6 * s, 4 * s)), col, 5, { cast: 2 })]);
/** Un zócalo de pasto con flores (`d` = -1: colgando). */
const pasto = (x0, x1, u, d, i) => Array.from({ length: Math.round((x1 - x0) / 9) }, (_, k) => { const x = x0 + 4 + k * 9; return [...(k % 3 === 1 ? [pieza(blob(x, u + d * 13, 1.4), ORO, 40), liso(blob(x, u + d * 13, 3.6), ['#ff5a8a', BLANCO, '#a870f0'][k % 9 === 1 ? 0 : k % 9 === 4 ? 1 : 2], 38, 53300 + i + k, { bevel: 1.4 }), pieza(rod(x, u, x, u + d * 11, 0.9), '#3f8a3a', 32)] : []), liso(pts([x - 5, u], [x + 5, u], [x + (k % 2 ? 2 : -2), u + d * (7 + (k % 3)) ]), ['#5ab04a', '#6fc05a', '#4f9f3a'][k % 3], 33, 53340 + i + k, { bevel: 1.4, cast: 2 })]; });

// ================================================================== casas

/** Patas para arriba: para entrar hay que pedir una escalera. */
function alReves() {
  const W = 380;
  const m = 146;
  const L = '#5aa8e0';
  return casa(W, '#ffe4c4', 131, [
    // La cara también está al revés: la boca va arriba de los ojos.
    ojos(m, 58, 15, 8.4, 44, 0), pieza(curva([[m - 11, 71], [m - 6, 75], [m, 76.4], [m + 6, 75], [m + 11, 71]], 1.6), '#1f4a70', 42), cachetes(m, 71, 28, '#ff9ab0', 40, 0),
    // La puerta, colgada del pasto de arriba, y la escalera para llegar.
    pieza(blob(m + 10, 98, 2.2), ORO, 48), ...[-1, 1].map((d) => liso(rect(m + d * 7 - 5, 92, m + d * 7 + 5, 114, 1.4), '#ffb04a', 44, 53011 + d, { bevel: 1.6 })), liso(both(join(0, rect(m - 17, 96, m + 17, 122, 0), blob(m, 97, 17, 12)), rect(m - 30, 80, m + 30, 122, 0)), '#e8703a', 40, 53014, { bevel: 2.6 }), liso(both(join(0, rect(m - 21, 96, m + 21, 122, 0), blob(m, 97, 21, 16)), rect(m - 30, 76, m + 30, 122, 0)), CREMA, 37, 53015, { bevel: 2, cast: 4 }),
    ...[-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 48, 98, 9.4, CREMA, 53016 + i), 38)),
    [-1, 1].map((d) => liso(rod(m + 66 + d * 7, -2, m + 38 + d * 7, 100, 1.9), '#a8683a', 50, 53019 + d, { bevel: 1.4, cast: 5 })), ...Array.from({ length: 8 }, (_, k) => { const t = 0.08 + k * 0.12; return pieza(rod(m + 59 - 28 * t, 102 * t - 2, m + 73 - 28 * t, 102 * t - 2, 1.4), '#c98d4e', 48, { cast: 3 }); }),
    pasto(m - 88, m + 88, 122, -1, 0), liso(rect(m - 90, 120, m + 90, 134, 5), '#5a3a24', 31, 53022, { bevel: 4, skin: 0.9, cast: 6 }),
    // El techo, que le quedó de piso.
    ...[0, 1, 2].flatMap((r) => Array.from({ length: 9 - r * 2 }, (_, k) => liso(blob(m - (8 - r * 2) * 9 + k * 18, 41 - r * 13, 10, 8), ['#e8485a', '#f0606a', '#d83a50'][(k + r) % 3], 32 - r, 53025 + r * 10 + k, { bevel: 3, cast: 4 }))), liso(pts([m - 92, 48], [m + 92, 48], [m + 34, 0], [m - 34, 0]), '#c8304a', 27, 53056, { bevel: 4, cast: 7 }),
    liso(rect(m - 66, -4, m - 46, 24, 2), '#c86a4a', 24, 53057, { bevel: 3, skin: 0.9, cast: 4 }), liso(rect(m - 76, 44, m + 76, 124, 6), L, 24, 53058, { bevel: 7, skin: 0.4, cast: 8 }),
    ventana(342, '#c0502a', ['#ff5a8a', BLANCO], 0), nube(26, 92, 1.1), nube(278, 74, 1), nube(300, 100, 0.8), cierre(W, 82, '#b8783a', '#ffd098', 0),
  ], luces([[m - 48, 98], [m + 48, 98]], 342));
}

/** El cuadro: el paisaje es pintado, la puerta no. */
function cuadro() {
  const W = 404;
  const m = 162;
  const campo = rect(m - 100, 12, m + 100, 116, 0);
  const P = (d, col, tall, i, more = {}) => liso(both(d, campo), col, tall, 53070 + i, { bevel: 2.4, cast: 3, ...more });
  return casa(W, '#c8e4d4', 131, [
    // El marco, con sus firuletes.
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([a, b], i) => { const [x, u] = [m + a * 106, 64 + b * 58]; return [liso(blob(x, u, 6), '#ffe08a', 52, 53061 + i, { bevel: 3, shine: 0.9 }), liso(join(1, ...Array.from({ length: 6 }, (_, k) => blob(...polar(x, u, 9, (k * TAU) / 6), 6))), ORO, 48, 53065 + i, { bevel: 4, shine: 0.8, cast: 5 })]; }),
    { ...marco(m - 97, 15, m + 97, 113, '#ffe89a', 53081, 3), tall: 46 }, { ...marco(m - 100, 12, m + 100, 116, '#e0a42a', 53082, 13), tall: 42, bevel: 5, shine: 0.7, cast: 9 },
    alto(door(m, 34, 48, '#e8485a', { rise: 13, trim: CREMA, seed: 53083 }), 40), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 62, 38, 9, CREMA, 53084 + i), 36)),
    // El sol, que sale siempre a la misma hora.
    ojos(m + 60, 95, 6, 4.6, 34, 3), sonrisa(m + 60, 87, 5, '#a85a14', 34, 1.1), P(blob(m + 60, 92, 15), ORO, 26, 0), ...Array.from({ length: 10 }, (_, k) => P(rod(...polar(m + 60, 92, 18, k * 0.628), ...polar(m + 60, 92, 24, k * 0.628), 2), '#ffb03a', 24, 1 + k)),
    P(join(3, blob(m - 58, 96, 13, 8), blob(m - 44, 100, 14, 10), blob(m - 30, 95, 12, 7)), BLANCO, 25, 12), ...[[-86, 40, 9, 15], [-74, 34, 8, 12], [88, 42, 9, 16]].flatMap(([d, u, rx, ry], i) => [P(blob(m + d, u + 14, rx, ry), ['#3f9a5a', '#5ab04a', '#3f8a4a'][i], 34, 13 + i), P(rod(m + d, 14, m + d, u + 6, 2), '#7a4a2a', 32, 17 + i)]),
    P(join(2, pts([m - 22, 6], [m + 26, 6], [m + 8, 40], [m - 8, 40])), '#f0d8a0', 31, 21), P(blob(m - 50, 4, 88, 40), '#7ac85a', 28, 22, { bevel: 6 }), P(blob(m + 66, 2, 80, 44), '#5ab04a', 26, 23, { bevel: 6 }), P(pts([m - 60, 30], [m - 14, 90], [m + 30, 30]), '#a890d8', 22, 24), P(pts([m - 100, 30], [m - 66, 76], [m - 26, 30]), '#c0a8e8', 21, 25), { d: campo, color: (x, y) => mixColor(hex('#fff0c8'), hex('#7ac4f0'), Math.min(1, Math.max(0, (H - y - 40) / 60))), tall: 17, bevel: 1, skin: 0.6 },
    ...[-1, 1].map((d) => pieza(rod(m + d * 60, 130, m, 146, 1.2), '#7a4a2a', 30)), ventana(368, '#2f7a5a', ['#ffcf3a', '#ff5a8a'], 4), blando([{ ...marco(296, 60, 318, 86, '#e0a42a', 53096, 4), tall: 9 }, liso(blob(307, 71, 6.4, 8), '#ff8ab4', 8, 53097), pieza(rect(295, 59, 319, 87, 0), '#c8f0f8', 5)]), cierre(W, 84, '#3f8a6a', '#a4d8bc', 4),
  ], luces([[m - 62, 38], [m + 62, 38], [m + 60, 92, 34]], 368));
}

/** El ojo: ve quién toca el timbre. */
function ojo() {
  const W = 392;
  const m = 154;
  const forma = both(blob(m, 14, 118, 82), blob(m, 88, 118, 82));
  return casa(W, '#fcd4e0', 131, [
    alto(door(m, 34, 48, NEGRO, { rise: 13, trim: '#8ad8ff', seed: 53101 }), 44), liso(blob(m - 21, 74, 8, 9), BLANCO, 50, 53102, { bevel: 3, shine: 1 }), pieza(blob(m + 24, 32, 3.4, 4), BLANCO, 50, { shine: 1 }),
    liso(blob(m, 50, 26, 28), NEGRO, 40, 53103, { bevel: 4, shine: 0.6 }), ...Array.from({ length: 20 }, (_, k) => pieza(rod(...polar(m, 50, 30, (k * TAU) / 20), ...polar(m, 50, 37, (k * TAU) / 20), 1.4), k % 2 ? '#8ad8ff' : '#1f6aa8', 40)), liso(both(blob(m, 50, 42), forma), '#3f9ae0', 34, 53104, { bevel: 5, shine: 0.8, cast: 4 }),
    ...[-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 64, 50, 9, '#8ad8ff', 53105 + i), 34)), ...[[-88, 44, -78, 50], [-90, 56, -80, 54], [88, 44, 78, 50], [90, 57, 80, 54]].map(([a, b, x, u]) => pieza(rod(m + a, b, m + x, u, 0.7), '#ff8a9a', 32)),
    liso(forma, '#fffaf4', 28, 53108, { bevel: 12, shine: 0.7, cast: 5 }),
    // Los párpados y las pestañas, recién rizadas.
    liso(cut(both(blob(m, 10, 128, 98), rect(m - 130, 46, m + 130, 140, 0)), both(blob(m, 14, 116, 80), blob(m, 88, 118, 82))), '#ff8ab0', 32, 53109, { bevel: 5, shine: 0.4, cast: 7 }), ...Array.from({ length: 9 }, (_, k) => { const a = Math.PI * (0.2 + 0.075 * k); const [x, u] = [m + 112 * Math.cos(a), 12 + 92 * Math.sin(a)]; return liso(curva([[x, u], [x + 8 * Math.cos(a), u + 9], [x + 17 * Math.cos(a), u + 14]], 2.6), '#5a2a5a', 27, 53110 + k, { bevel: 2, cast: 5 }); }),
    liso(cut(both(blob(m, 88, 128, 92), rect(m - 130, -4, m + 130, 54, 0)), both(blob(m, 14, 118, 82), blob(m, 88, 116, 80))), '#f0709a', 30, 53120, { bevel: 4, shine: 0.4, cast: 5 }),
    ventana(356, '#a83a6a', [ORO, BLANCO], 8), nube(20, 96, 0.9), nube(306, 104, 0.9), cierre(W, 84, '#b04a78', '#ffb0cc', 8),
  ], luces([[m - 64, 50], [m + 64, 50]], 356));
}

/** La mano: saluda a todos, pero no baja a abrir. */
function mano() {
  const W = 372;
  const m = 142;
  const P = '#f4b88a';
  const dedo = (a, b, x, u, r, i, unia) => [liso(blob(x, u - 1, r * 0.56, r * 0.7), unia, 42, 53131 + i, { bevel: 2, shine: 1 }), pieza(curva([[(a + x) / 2 - r * 0.5, (b + u) / 2 + 5], [(a + x) / 2 + r * 0.5, (b + u) / 2 + 5]], 0.7), '#c8845a', 40), liso(rod(a, b, x, u, r), P, 32 - (i % 2), 53136 + i, { bevel: 7, shine: 0.3, cast: 7 })];
  return casa(W, '#c8dcfc', 131, [
    ojos(m, 78, 14, 8.4, 46, 6), sonrisa(m, 64, 10, '#8a4424', 44), cachetes(m, 66, 27, '#ff8a8a', 42, 6),
    alto(door(m, 34, 42, '#3f9a8a', { rise: 13, trim: CREMA, seed: 53141 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 36, 38, 8.4, CREMA, 53142 + i), 38)),
    // El anillo, que no sale más.
    liso(blob(m + 14, 108, 5, 5), '#5ad8f0', 46, 53145, { bevel: 2.4, shine: 1 }), liso(rect(m + 3, 99, m + 25, 105, 2.4), ORO, 44, 53146, { bevel: 2, shine: 0.9, cast: 3 }),
    dedo(m - 36, 80, m - 47, 112, 9.4, 0, '#ff5a8a'), dedo(m - 13, 86, m - 17, 122, 10.4, 1, ORO), dedo(m + 13, 86, m + 15, 124, 10.4, 2, '#5ad0a0'), dedo(m + 35, 80, m + 44, 114, 9.6, 3, '#a870f0'), dedo(m + 40, 36, m + 80, 72, 11, 4, '#ff8a3a'),
    liso(join(6, rect(m - 47, 30, m + 47, 88, 18), rect(m - 38, -4, m + 38, 40, 8)), P, 34, 53147, { bevel: 14, shine: 0.3, cast: 9 }),
    ventana(336, '#2f5aa8', ['#ff5a8a', ORO], 12), nube(24, 86, 1), nube(258, 92, 1.1), nube(288, 66, 0.8), cierre(W, 82, '#3a5a9a', '#98b8ec', 12),
  ], luces([[m - 36, 38], [m + 36, 38]], 336));
}

/** La manzana: con inquilino. */
function manzana() {
  const W = 376;
  const m = 148;
  const verde = (x, y) => mixColor(hex('#a4dc4a'), hex('#5ab02a'), 0.5 + 0.5 * Math.sin((x - m) * 0.03 + (H - y) * 0.02 + 0.8 * Math.sin(x * 0.11)) * 0.9);
  return casa(W, '#ffd8c8', 131, [
    ojos(m - 10, 80, 15, 8.8, 46, 9), sonrisa(m - 10, 64, 11, '#2f6a14', 44), cachetes(m - 10, 67, 28, '#ff8a9a', 42, 9),
    // El gusano, en el balcón.
    ojos(m + 62, 96, 4.4, 4, 60, 12), sonrisa(m + 62, 88, 4, '#a02a4a', 60, 1), liso(blob(m + 62, 92, 10.4, 10), '#ff8ab4', 56, 53161, { bevel: 5, shine: 0.6, cast: 5 }), liso(blob(m + 56, 82, 9, 8), '#ff9ac0', 52, 53162, { bevel: 4, shine: 0.6, cast: 4 }), liso(blob(m + 49, 73, 8.4, 8), '#ff8ab4', 48, 53163, { bevel: 4, shine: 0.6, cast: 4 }), liso(blob(m + 47, 66, 12, 10), '#3a5a14', 44, 53164, { bevel: 2 }),
    alto(door(m, 34, 44, '#e8485a', { rise: 13, trim: CREMA, seed: 53165 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 32, 9.4, CREMA, 53166 + i), 38)), liso(blob(m - 48, 92, 7, 12), '#e4ffb0', 40, 53169, { bevel: 4, shine: 1 }),
    liso(curva([[m, 104], [m + 2, 118], [m + 9, 130]], 4), '#7a4a24', 30, 53170, { bevel: 3, cast: 5 }), pieza(rod(m + 12, 119, m + 36, 124, 0.9), '#2f7a2a', 36), liso(both(blob(m + 22, 136, 26, 22), blob(m + 26, 108, 26, 22)), '#4fa83a', 32, 53171, { bevel: 4, shine: 0.5, cast: 6 }),
    { d: join(10, blob(m - 28, 64, 50, 50), blob(m + 28, 64, 50, 50), both(blob(m, 34, 62, 44), rect(m - 80, -4, m + 80, 80, 0))), color: verde, tall: 26, bevel: 18, shine: 0.7, skin: 0.2, cast: 10, seed: 53172 },
    ventana(340, '#4a8a2a', ['#ff5a8a', BLANCO], 16), nube(24, 92, 0.9), nube(268, 100, 1), nube(292, 74, 0.8), cierre(W, 82, '#c0583a', '#ffb098', 16),
  ], luces([[m - 42, 32], [m + 42, 32]], 340));
}

/** Las escaleras: suben, bajan y no llegan a ningún lado. */
function escaleras() {
  const W = 400;
  const m = 160;
  const tramo = (x0, u0, n, s, col, tall, i, dir = 1) => Array.from({ length: n }, (_, k) => [liso(rect(Math.min(x0 + dir * k * 11, x0 + dir * (k + 1) * 11), u0 + s * (k * 8 + 6), Math.max(x0 + dir * k * 11, x0 + dir * (k + 1) * 11) + 1, u0 + s * (k * 8 + 6) + 3.4, 0.6), BLANCO, tall + 4, 53181 + i * 10 + k, { bevel: 1, cast: 3 }), liso(rect(Math.min(x0 + dir * k * 11, x0 + dir * (k + 1) * 11), Math.min(u0 + s * (k * 8 - 6), u0 + s * (k * 8 + 6)), Math.max(x0 + dir * k * 11, x0 + dir * (k + 1) * 11) + 0.6, Math.max(u0 + s * (k * 8 - 6), u0 + s * (k * 8 + 6)), 0), col, tall, 53231 + i * 10 + k, { bevel: 1.4, cast: 4 })]);
  const puertita = (x, u, col, i) => [pieza(blob(x + 5, u + 11, 1.3), ORO, 40), liso(join(0, rect(x - 8, u, x + 8, u + 18, 0), blob(x, u + 18, 8, 7)), col, 36, 53271 + i, { bevel: 2 }), liso(join(0, rect(x - 11, u, x + 11, u + 18, 0), blob(x, u + 18, 11, 10)), CREMA, 33, 53275 + i, { bevel: 2, cast: 4 })];
  return casa(W, '#dcd0f8', 131, [
    alto(door(m, 34, 44, '#ffb03a', { rise: 13, trim: CREMA, seed: 53279 }), 42), ojos(m, 88, 15, 9, 46, 15), sonrisa(m, 73, 11, '#5a2a8a', 44), cachetes(m, 76, 30, '#ff9ac0', 42, 15),
    // Una sube, la otra también, y la tercera se fue al techo.
    tramo(m - 104, 2, 6, 1, '#ff8a9a', 34, 0), puertita(m - 45, 60, '#e8485a', 0), tramo(m + 104, 2, 6, 1, '#5ac8c0', 34, 1, -1), puertita(m + 45, 60, '#3f8ac8', 1),
    tramo(m - 104, 126, 5, -1, '#ffd05a', 32, 2), tramo(m + 104, 126, 5, -1, '#8ac85a', 32, 3, -1),
    ...[-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 86, 74, 8, CREMA, 53283 + i), 30)), liso(rect(m - 108, -4, m + 108, 134, 8), '#b89af0', 24, 53286, { bevel: 7, skin: 0.4, cast: 8 }),
    ventana(364, '#6a3ab0', ['#ff5a8a', ORO], 20), nube(24, 92, 0.9), nube(298, 100, 1), nube(322, 78, 0.7), cierre(W, 82, '#6a4aa8', '#c4aaf4', 20),
  ], luces([[m - 86, 74], [m + 86, 74], [m - 45, 74, 20], [m + 45, 74, 20]], 364));
}

/** El bigote: el dueño vive atrás. */
function bigote() {
  const W = 380;
  const m = 148;
  const pelo = (x, y) => mixColor(hex('#5a3420'), hex('#8a5430'), 0.5 + 0.5 * Math.sin((x - m) * 0.5 * Math.sign(x - m) + (H - y) * 0.7));
  const lado = (d) => join(4, rod(m + d * 8, 62, m + d * 32, 58, 11), rod(m + d * 32, 58, m + d * 58, 58, 8), rod(m + d * 58, 58, m + d * 78, 70, 5.4), rod(m + d * 78, 70, m + d * 80, 84, 3.6), rod(m + d * 80, 84, m + d * 71, 87, 2.8));
  return casa(W, '#d0f0ec', 131, [
    ojos(m, 100, 21, 9, 46, 18), ...[-1, 1].map((d) => ({ d: curva([[m + d * 10, 115], [m + d * 21, 120], [m + d * 34, 115]], 3.6), color: pelo, tall: 46, bevel: 2.4, skin: 0.9, cast: 3, seed: 53291 + d })),
    // El monóculo, por si llega correspondencia.
    liso(ring(blob(m + 21, 99.6, 16), blob(m + 21, 99.6, 13)), ORO, 58, 53293, { bevel: 1.6, shine: 0.9, cast: 4 }), pieza(curva([[m + 36, 95], [m + 44, 82], [m + 52, 78], [m + 58, 66]], 0.9), ORO, 57),
    liso(join(3, blob(m, 80, 13, 11), blob(m - 9, 75, 6), blob(m + 9, 75, 6)), '#f49a7a', 56, 53294, { bevel: 7, shine: 0.6, cast: 6 }), ...[-1, 1].map((d) => ({ d: lado(d), color: pelo, tall: 48, bevel: 5, skin: 1, shine: 0.5, cast: 8, seed: 53296 + d })), cachetes(m, 82, 42, '#ff8a8a', 40, 18),
    alto(door(m, 34, 44, '#3f8ac8', { rise: 13, trim: CREMA, seed: 53298 }), 40), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 44, 28, 9.4, CREMA, 53299 + i), 36)),
    ...[-1, 1].flatMap((d) => [liso(blob(m + d * 74, 84, 6, 9), '#e89a78', 28, 53303 + d, { bevel: 3 }), liso(blob(m + d * 74, 84, 11, 15), '#f8c09a', 24, 53306 + d, { bevel: 5, cast: 5 })]), ...[-18, -6, 6, 18].map((d, k) => ({ d: curva([[m + d, 126], [m + d * 1.6, 133], [m + d * 2.2 + 5, 136]], 4.4), color: pelo, tall: 34, bevel: 3, skin: 0.9, cast: 4, seed: 53309 + k })),
    liso(join(6, blob(m, 88, 66, 44), rect(m - 62, -4, m + 62, 90, 14)), '#f8c8a4', 26, 53314, { bevel: 14, shine: 0.3, cast: 9 }),
    ventana(344, '#2f8a80', ['#ff8a3a', BLANCO], 24), nube(24, 100, 0.9), nube(266, 98, 1), nube(292, 72, 0.8), cierre(W, 82, '#3a8a80', '#a0dcd4', 24),
  ], luces([[m - 44, 28], [m + 44, 28]], 344));
}

/** El paraguas: abajo llueve, afuera no. */
function paraguas() {
  const W = 392;
  const m = 152;
  const cupula = both(blob(m, 74, 104, 60), rect(m - 110, 74, m + 110, 140, 0));
  const gajos = [[0, 26, '#ffcf3a', 6], [0, 62, '#e8485a', 3], [0, 110, '#ffcf3a', 0]];
  return casa(W, '#d4f0fc', 131, [
    ojos(m, 98, 15, 8.8, 56, 21), sonrisa(m, 85, 10, '#8a4a14', 54),
    ...gajos.map(([, r, col, t], i) => liso(both(blob(m, 74, r, 62), cupula), i === 1 ? '#5ab0f0' : i === 2 ? '#e8485a' : col, 40 + t, 53321 + i, { bevel: 6, shine: 0.6, cast: 5 })), ...[-88, -44, 0, 44, 88].map((d, i) => liso(both(blob(m + d, 73, 21, 9), rect(m - 112, 60, m + 112, 74.6, 0)), ['#e8485a', '#5ab0f0', ORO, '#5ab0f0', '#e8485a'][i], 38, 53325 + i, { bevel: 2, cast: 7 })), liso(rod(m, 130, m, 142, 3), '#a8683a', 36, 53331, { bevel: 2 }),
    // El mango, y la lluvia de adentro.
    liso(curva([[m + 62, 72], [m + 62, 12], [m + 66, 4], [m + 74, 3], [m + 79, 9], [m + 79, 15]], 4), '#a8683a', 44, 53332, { bevel: 3, shine: 0.6, cast: 6 }), ...Array.from({ length: 13 }, (_, k) => { const x = m - 88 + k * 14.4; const u = 14 + ((k * 19) % 46); return pieza(join(0.6, blob(x, u, 2, 2.4), rod(x, u, x, u + 5, 0.7)), '#4fb0f0', 50, { shine: 1 }); }),
    alto(door(m, 34, 46, '#8a5ac8', { rise: 13, trim: CREMA, seed: 53333 }), 34), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 40, 36, 9.4, CREMA, 53334 + i), 30)), liso(rect(m - 60, -4, m + 54, 80, 6), '#ffb88a', 24, 53337, { bevel: 7, skin: 0.4, cast: 7 }),
    ...[-1, 1].map((d) => liso(blob(m - 4 + d * 74, 0, 18, 3.4), '#6ac0f0', 28, 53338 + d, { bevel: 1.6, shine: 1 })),
    ventana(356, '#2f7ab0', [ORO, '#ff5a8a'], 28), nube(20, 100, 0.8), nube(286, 104, 1), nube(306, 78, 0.8), cierre(W, 84, '#3f7aa8', '#a0d4f0', 28),
  ], luces([[m - 40, 36], [m + 40, 36]], 356));
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];

/** Espejos: el cliente siempre se lleva puesto. */
const espejos = () => local({
  ...BASE, w: 222, wall: '#d8e8f4', seed: 53400, name: 'ESPEJOS', board: { bg: '#3a6a9a', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#6a9ac8', '#fffbf4'], front: '#1c3450', back: '#f4faff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, rx, ry, col, i) => [...[-0.25, 0.1].map((d) => pieza(rod(x + (d - 0.3) * rx, u - ry * 0.2, x + (d + 0.25) * rx, u + ry * 0.5, 0.9), BLANCO, 25, { shine: 1 })), liso(blob(x, u, rx, ry), '#b4e4f8', 20, 53401 + i, { bevel: 1, shine: 1 }), liso(join(1, blob(x, u, rx + 2.6, ry + 2.6), blob(x, u + ry + 2.4, 3, 2.6)), col, 17, 53411 + i, { bevel: 2, shine: 0.6, cast: 5 })];
    return adentro(uno(X(0.16), u0 + 43, 9, 5.6, COLORES[0], 0), uno(X(0.5), u0 + 45, 11, 7, ORO, 1), uno(X(0.84), u0 + 43, 9, 5.6, COLORES[3], 2), uno(X(0.14), u0 + 18, 6.4, 10, COLORES[4], 3), uno(X(0.42), u0 + 18, 9, 10, COLORES[5], 4), uno(X(0.68), u0 + 18, 5, 10, COLORES[1], 5), uno(X(0.9), u0 + 18, 5, 8, '#ff8ab4', 6), estantes(x0, x1, u0)); },
});
/** Bigotes: de quita y pon. */
const bigotes = () => local({
  ...BASE, w: 222, wall: '#fce4c8', seed: 53430, name: 'BIGOTES', board: { bg: '#8a4a2a', fg: '#fff4d8', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#c07a4a', '#fffbf4'], front: '#4a2410', back: '#fff8ee', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, k, i) => [liso(join(1.4 * s, ...[-1, 1].flatMap((d) => (k === 0 ? [rod(x + d * 2 * s, u, x + d * 9 * s, u - 1 * s, 3 * s), rod(x + d * 9 * s, u - 1 * s, x + d * 14 * s, u + 4 * s, 1.5 * s)] : k === 1 ? [rod(x + d * 2 * s, u + 1 * s, x + d * 10 * s, u - 5 * s, 3.4 * s)] : [rod(x + d * 1.4 * s, u, x + d * 12 * s, u, 1.8 * s)]))), col, 24, 53431 + i, { bevel: 1.6, skin: 0.9, cast: 4 }), liso(rect(x - 16 * s, u - 9 * s, x + 16 * s, u + 9 * s, 2), i % 2 ? '#ffffff' : '#fff0c8', 17, 53445 + i, { bevel: 1.2, cast: 3 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 44, 0.86, ['#3a2a24', '#c8642a', '#8a8494'][i], i, i)), [0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 17, 0.94, ['#e0a83a', '#3a2a24', '#7a4424'][i], (i + 1) % 3, i + 4)), estantes(x0, x1, u0)); },
});
/** Narices: para meter donde a uno no lo llaman. */
const narices = () => local({
  ...BASE, w: 222, wall: '#d4f0dc', seed: 53460, name: 'NARICES', board: { bg: '#2f8a5a', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#5ab884', '#fffbf4'], front: '#14442c', back: '#f6fff8',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, col, k, i) => [...(k === 2 ? [] : [-1, 1].map((d) => pieza(blob(x + d * 3 * s, u + 2.4 * s, 1.4 * s, 1 * s), '#7a3a2a', 27))), liso(k === 2 ? blob(x, u + 8 * s, 8 * s) : join(1.6 * s, rod(x, u + 17 * s, x, u + 7 * s, (k ? 3.8 : 2.6) * s), blob(x, u + 6 * s, (k ? 7.6 : 5) * s, 5.4 * s), ...[-1, 1].map((d) => blob(x + d * (k ? 6.6 : 4.6) * s, u + 4.4 * s, 3.4 * s))), col, 20, 53461 + i, { bevel: 3 * s, shine: k === 2 ? 1 : 0.5, cast: 5 })];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => una(X(k), u0 + 36, 0.98, ['#f4b88a', '#e8432f', '#c88858', '#ffd0a8'][i], [0, 2, 1, 0][i], i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 6, 1.24, ['#8e5636', '#f0a078', '#e8432f'][i], [1, 0, 2][i], i + 5)), estantes(x0, x1, u0)); },
});
/** Manzanas: ésta no es una verdulería. */
const manzanas = () => local({
  ...BASE, w: 236, wall: '#fcd4d0', seed: 53490, name: 'MANZANAS', board: { bg: '#c8303a', fg: '#ffffff', edge: '#ffe08a', cap: 11.6, lit: BLANCO }, stripes: ['#ec6a6a', '#fffbf4'], front: '#5a1218', back: '#fff6f4', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, r, col, i) => [pieza(blob(x - r * 0.45, u + r * 1.2, r * 0.18, r * 0.3), BLANCO, 27, { shine: 1 }), liso(blob(x + r * 0.5, u + r * 2.1, r * 0.44, r * 0.2), '#4fa83a', 25, 53491 + i, { bevel: 1 }), pieza(rod(x, u + r * 1.6, x + r * 0.1, u + r * 2.2, 0.9), '#7a4a24', 24), liso(join(r * 0.3, blob(x - r * 0.36, u + r * 0.94, r * 0.72, r * 0.86), blob(x + r * 0.36, u + r * 0.94, r * 0.72, r * 0.86)), col, 20, 53505 + i, { bevel: r * 0.4, shine: 0.9, cast: 4 })];
    return adentro([0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => una(X(k), u0 + 35.4, 8, ['#8ad05a', '#e8432f', '#5ab0f0', ORO, '#a870f0'][i], i)), [0.16, 0.5, 0.84].map((k, i) => una(X(k), u0 + 5.4, 10.4, ['#e8432f', '#ff8ab4', '#8ad05a'][i], i + 6)), estantes(x0, x1, u0)); },
});
/** Llaves: de sol, de paso, de la felicidad y del baño. */
const llaves = () => local({
  ...BASE, w: 210, wall: '#fcecc0', seed: 53520, name: 'LLAVES', board: { bg: '#c08a1a', fg: '#ffffff', edge: '#fff0b0', cap: 13, lit: BLANCO }, stripes: ['#e8bc5a', '#fffbf4'], front: '#5a400a', back: '#fffcf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, col, k, i) => liso(join(0, ring(k === 1 ? join(1, blob(x - 3.4 * s, u, 5 * s), blob(x + 3.4 * s, u, 5 * s), blob(x, u + 4.4 * s, 5 * s)) : k === 2 ? rect(x - 6 * s, u - 5 * s, x + 6 * s, u + 7 * s, 2) : blob(x, u, 7 * s), blob(x, u + 0.6 * s, 3 * s)), rod(x, u - 6 * s, x, u - 25 * s, 1.7 * s), rod(x, u - 24 * s, x + 6 * s, u - 24 * s, 1.7 * s), rod(x, u - 18.6 * s, x + 4.6 * s, u - 18.6 * s, 1.5 * s)), col, 20, 53521 + i, { bevel: 1.6, shine: 0.9, cast: 5 });
    return adentro([0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => una(X(k), u0 + (i % 2 ? 44 : 48), i % 2 ? 1 : 1.3, [ORO, '#e8432f', '#8ab4c8', '#5ab884', '#ff8ab4'][i], i % 3, i)), pieza(rod(x0 + 2, u0 + 58, x1 - 2, u0 + 58, 1.2), '#8a5a34', 16), [0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => pieza(rod(X(k), u0 + 58, X(k), u0 + (i % 2 ? 50 : 56), 0.6), '#8a8494', 15)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Galeras: con conejo o sin conejo. */
const galeras = () => local({
  ...BASE, w: 222, wall: '#e4d8f8', seed: 53540, name: 'GALERAS', board: { bg: '#5a3a8a', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#8a6ac0', '#fffbf4'], front: '#2a1650', back: '#faf6ff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, col, cinta, i, conejo) => [liso(rect(x - 7.6 * s, u + 4 * s, x + 7.6 * s, u + 7 * s, 0), cinta, 25, 53541 + i, { bevel: 0.9 }), liso(rect(x - 13 * s, u, x + 13 * s, u + 3.6 * s, 1.8 * s), col, 26, 53550 + i, { bevel: 1.4, shine: 0.6, cast: 4 }), liso(pts([x - 7 * s, u + 2 * s], [x + 7 * s, u + 2 * s], [x + 8.4 * s, u + 18 * s], [x - 8.4 * s, u + 18 * s]), col, 21, 53560 + i, { bevel: 2, shine: 0.6, cast: 5 }), ...(conejo ? [...[-1, 1].flatMap((d) => [pieza(blob(x + d * 2 * s, u + 21 * s, 1 * s, 1.3 * s), NEGRO, 20), pieza(rod(x + d * 3 * s, u + 25 * s, x + d * 3.6 * s, u + 31 * s, 0.9 * s), '#ff9ab4', 20), liso(rod(x + d * 3 * s, u + 24 * s, x + d * 3.8 * s, u + 32 * s, 2 * s), BLANCO, 17, 53570 + i + d, { bevel: 1.4 })]), liso(blob(x, u + 20 * s, 6 * s), BLANCO, 17, 53580 + i, { bevel: 2.6 })] : [])];
    return adentro([0.17, 0.5, 0.83].map((k, i) => una(X(k), u0 + 35.6, 0.94, ['#3a3448', '#e8485a', '#3f8ac8'][i], ['#e8432f', BLANCO, ORO][i], i)), una(X(0.24), u0 + 5.4, 0.82, '#5a3a8a', ORO, 4, true), una(X(0.72), u0 + 5.4, 1.2, '#3a3448', '#ff8ab4', 6), estantes(x0, x1, u0)); },
});
/** Nubes: en frasco, para llevar. */
const nubes = () => local({
  ...BASE, w: 206, wall: '#c8ecfc', seed: 53600, name: 'NUBES', board: { bg: '#3a9ad8', fg: '#ffffff', edge: '#ffe08a', cap: 13.4, lit: BLANCO }, stripes: ['#74c0ec', '#fffbf4'], front: '#124a70', back: '#f4fcff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, col, k, i) => [...(k === 1 ? [-3, 0, 3].map((d) => pieza(rod(x + d * s, u + 7 * s, x + (d - 0.8) * s, u + 4 * s, 0.7 * s), '#3f9ae0', 24)) : k === 2 ? [pieza(pts([x + 1 * s, u + 8 * s], [x - 3 * s, u + 4 * s], [x, u + 4 * s], [x - 1 * s, u + 0.6 * s], [x + 3.4 * s, u + 5 * s], [x + 0.6 * s, u + 5 * s]), ORO, 24)] : []), ...[-1, 1].map((d) => pieza(blob(x + d * 2.4 * s, u + 11 * s, 0.9 * s, 1.2 * s), NEGRO, 26)), liso(join(1, blob(x - 4 * s, u + 10 * s, 3.8 * s, 3 * s), blob(x, u + 12 * s, 4.6 * s, 4 * s), blob(x + 4 * s, u + 10 * s, 3.8 * s, 3 * s)), col, 22, 53601 + i, { bevel: 2, skin: 0.8 }), liso(rect(x - 6.6 * s, u + 17.6 * s, x + 6.6 * s, u + 21 * s, 1), COLORES[i % 6], 25, 53615 + i, { bevel: 1.2, cast: 3 }), liso(rect(x - 9 * s, u, x + 9 * s, u + 18.6 * s, 3.6 * s), '#b4e0f4', 17, 53625 + i, { bevel: 1.6, shine: 1, cast: 5 })];
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => una(X(k), u0 + 35.4, 0.98, [BLANCO, '#ffd0e0', BLANCO, '#c8c4d8'][i], [0, 1, 0, 2][i], i)), [0.18, 0.5, 0.82].map((k, i) => una(X(k), u0 + 5.4, 1.22, ['#c8c4d8', BLANCO, '#fff0c0'][i], [1, 2, 0][i], i + 5)), estantes(x0, x1, u0)); },
});

// ================================================================== paredones

/** La ilusión: si la mirás fijo, te marea. */
function paredonIlusion() {
  const W = 288;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 53651 + i));
  const giro = (x, u, R, cols) => { const n = Math.round(R / 6); return Array.from({ length: n }, (_, k) => { const r = 5 + k * 6; const a = k * 0.7; return P(blob(x + (R - r) * 0.12 * Math.cos(a), u + (R - r) * 0.12 * Math.sin(a), r), cols[k % cols.length], 1 + k); }); };
  return casa(W, '#e8e0f8', top, [
    [-1, 1].map((d) => [P(blob(144 + d * 9 + 2, 47, 2.4, 3), BLANCO, 0), P(blob(144 + d * 9, 46, 5, 6), '#2f2a3a', 1)]), P(curva([[136, 33], [144, 30], [152, 33]], 1.8), '#2f2a3a', 1),
    giro(144, 44, 40, ['#ffcf3a', '#ff8a3a', '#e8485a', '#a83a8a']), giro(46, 44, 36, [BLANCO, '#3a3448']), giro(242, 44, 36, ['#5ad0c0', '#2f5aa8']),
    ...Array.from({ length: 24 }, (_, k) => P(pts([k * 12, 0], [k * 12 + 12, 0], [k * 12 + 12 + 8 * Math.sin(k), 96], [k * 12 + 8 * Math.sin(k - 1), 96]), k % 2 ? '#d8c8f4' : '#f8f4ff', 11)),
    tabla(-1, top - 1, W + 1, top + 4, '#8a6ab0', 53671, { cast: 4 }), wall(0, W, top, '#e8dcfc', { seed: 53673, rough: 0.6 }),
  ]);
}
/** El cielo: se abre de nueve a dieciocho. */
function paredonCielo() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 53681 + i));
  const nubecita = (x, u, s) => P(join(2, blob(x - 12 * s, u, 11 * s, 6 * s), blob(x, u + 4 * s, 12 * s, 9 * s), blob(x + 13 * s, u, 11 * s, 6 * s)), BLANCO, 5);
  const pez = (x, u, s, col, d) => [P(blob(x + d * 8 * s, u + 2 * s, 1.6 * s), NEGRO, 1), P(blob(x + d * 8 * s, u + 2 * s, 3.2 * s), BLANCO, 2), ...[-4, 1].map((q) => P(rod(x + d * q * s, u - 6 * s, x + d * q * s, u + 6 * s, 1.1 * s), BLANCO, 2)), P(join(1, blob(x, u, 14 * s, 8 * s), pts([x - d * 11 * s, u], [x - d * 22 * s, u + 8 * s], [x - d * 22 * s, u - 8 * s])), col, 3)];
  return casa(W, '#bce4fc', top, [
    // La puerta entreabierta: del otro lado es de noche.
    P(blob(158, 40, 1.8), ORO, 0), P(pts([148, 8], [168, 2], [168, 82], [148, 76]), '#e8703a', 1), ...[[128, 62], [138, 50], [126, 38], [140, 68]].map(([x, u]) => P(blob(x, u, 1.4), '#fff4b0', 1)), P(cut(blob(134, 26, 7), blob(138, 28, 6)), '#fff0a0', 1), P(rect(118, 8, 148, 76, 0), '#2a2458', 2), P(rect(113, 6, 150, 81, 0), CREMA, 3),
    ...[0, 1, 2, 3].map((k) => P(rect(96 - k * 13, 2 - 0 * k, 112 - k * 13, 9 - k * 2, 0), k % 2 ? '#ff9ab4' : '#ff7a9a', 4)), pez(50, 58, 1.2, '#ff8a3a', 1), pez(226, 66, 1.1, '#a870f0', -1), pez(212, 26, 0.9, '#ff5a8a', -1),
    nubecita(26, 28, 1), nubecita(92, 78, 0.9), nubecita(196, 46, 0.8), nubecita(258, 34, 1.1), nubecita(250, 84, 0.7), tabla(-1, top - 1, W + 1, top + 4, '#3f7aa8', 53691, { cast: 4 }), wall(0, W, top, '#7ac4f0', { seed: 53693, rough: 0.6 }),
  ]);
}
/** El paredón de los azahares, con lugar para una cartelera. */
function paredonAzahares() {
  const W = 214;
  const flores = [BLANCO, '#fff4d0', '#ffb04a'];
  return casa(W, '#dce8d4', 100, [
    ...[[13, 53701], [201, 53703]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: flores, blooms: 20 })), ...[[60, 53705], [156, 53707]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: flores, blooms: 14 })), molding(0, W, [[94, 100, 3]], '#d0c8d8', { seed: 53709, cast: 4 }),
    { ...plinth(0, W, 8, '#5a5a7a', { seed: 53711 }), soft: true }, brickWall(0, W, 100, { seed: 53713, colors: ['#c4b4d0', '#d0c4dc', '#b4a4c4'], mortar: '#eee8f4' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Omelettes: con vuelta en el aire incluida. */
const esquinaOmelettes = () => esquina({
  side: 'left', wall: '#fcf0b0', trim: '#ffffff', front: '#5a440a', name: 'OMELETTES', board: { bg: '#d89a1a', fg: '#ffffff', edge: '#fff0b0', cap: 10.4, lit: BLANCO }, stripes: ['#ffcf3a', '#fffdf4'], back: '#fffdf0', lit: '#ffeaa8', seed: 53720,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 53721 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const omelette = (x, u, s, i) => [...[-6, 0, 5].map((d, k) => pieza(blob(x + d * s, u + 6 * s + (k % 2) * 2 * s, 1.3 * s), ['#4fa83a', '#e8432f', '#4fa83a'][k], 26)), liso(both(blob(x, u + 2 * s, 13 * s, 11 * s), rect(x - 20 * s, u + 2 * s, x + 20 * s, u + 20 * s, 0)), '#ffd04a', 20, 53723 + i, { bevel: 3, shine: 0.7, skin: 0.6, cast: 4 }), liso(blob(x, u + 1.6 * s, 16 * s, 2.2 * s), BLANCO, 16, 53733 + i, { bevel: 1, shine: 0.7 })];
    const huevo = (x, u, s, i) => [pieza(blob(x - 1 * s, u + 7.4 * s, 1.4 * s, 1 * s), BLANCO, 28, { shine: 1 }), liso(blob(x, u + 6 * s, 5 * s, 3.8 * s), '#ffb02a', 24, 53743 + i, { bevel: 2.4, shine: 1 }), liso(join(2, blob(x - 4 * s, u + 4 * s, 9 * s, 3.4 * s), blob(x + 5 * s, u + 4.6 * s, 8 * s, 3 * s)), '#fffdf6', 19, 53753 + i, { bevel: 1.6, shine: 0.7, cast: 3 }), liso(join(0, blob(x, u + 1.8 * s, 14 * s, 2.4 * s), rod(x + 12 * s, u + 2 * s, x + 21 * s, u + 3 * s, 1.3 * s)), '#3a3a48', 16, 53763 + i, { bevel: 1, shine: 0.5 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => huevo(X(k) - 2, u0 + 35, 0.84, i)), [0.17, 0.5, 0.83].map((k, i) => omelette(X(k), u0 + 5, 0.98, i)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Gaseosas: hacen cosquillas en la nariz de al lado. */
const esquinaGaseosas = () => esquina({
  side: 'right', wall: '#ccf0e8', trim: '#ffffff', front: '#0f4a44', name: 'GASEOSAS', board: { bg: '#1f9a8a', fg: '#ffffff', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#5ad0c0', '#ffffff'], back: '#f4fffc', lit: '#d8fff0', seed: 53780,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 53781, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const vaso = (x, u, s, col, i) => [...[[-2, 5], [2, 9], [-1, 12], [3, 4]].map(([d, q]) => pieza(blob(x + d * s, u + q * s, 0.9 * s), BLANCO, 25, { shine: 1 })), pieza(rod(x + 2 * s, u + 14 * s, x + 6 * s, u + 23 * s, 1 * s), COLORES[i % 6], 16), liso(blob(x, u + 16 * s, 7 * s, 2.4 * s), '#fffaf0', 24, 53783 + i, { bevel: 1.4 }), liso(pts([x - 5 * s, u], [x + 5 * s, u], [x + 7 * s, u + 16 * s], [x - 7 * s, u + 16 * s]), col, 20, 53793 + i, { bevel: 1.8, shine: 1, cast: 4 })];
    const botella = (x, u, s, col, i) => [liso(rect(x - 5 * s, u + 5 * s, x + 5 * s, u + 11 * s, 0), BLANCO, 24, 53803 + i, { bevel: 0.6 }), pieza(blob(x, u + 8 * s, 2 * s), col, 26), liso(rect(x - 2.4 * s, u + 22 * s, x + 2.4 * s, u + 24.6 * s, 0.6), ORO, 23, 53813 + i, { bevel: 0.8 }), liso(join(2 * s, rect(x - 5 * s, u, x + 5 * s, u + 14 * s, 2 * s), rod(x, u + 13 * s, x, u + 21 * s, 2 * s)), col, 19, 53823 + i, { bevel: 2, shine: 1, cast: 4 })];
    return adentro([0.12, 0.31, 0.5, 0.69, 0.88].map((k, i) => botella(X(k), u0 + 35, 0.82, ['#ff8a3a', '#5ab84a', '#a870f0', '#e8432f', '#4f9af0'][i], i)), [0.17, 0.39, 0.61, 0.83].map((k, i) => vaso(X(k), u0 + 5, 0.98, ['#ff5a8a', '#ffb03a', '#5ac8f0', '#8ad05a'][i], i)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const REAL = {
  'casa-al-reves': alReves,
  'casa-cuadro': cuadro,
  'casa-ojo': ojo,
  'casa-mano': mano,
  'casa-manzana': manzana,
  'casa-escaleras': escaleras,
  'casa-bigote': bigote,
  'casa-paraguas': paraguas,
  espejos,
  bigotes,
  narices,
  manzanas,
  llaves,
  galeras,
  nubes,
  'paredon-ilusion': paredonIlusion,
  'paredon-cielo': paredonCielo,
  'paredon-azahares': paredonAzahares,
  'esquina-omelettes': esquinaOmelettes,
  'esquina-gaseosas': esquinaGaseosas,
};
