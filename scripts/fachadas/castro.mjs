// Las casas de Monte Castro, el barrio más antiguo de todos: el brontosaurio, el triceratops, el estegosaurio, el pterodáctilo,
// el mamut, el cascarón, el volcán y la cueva; los negocios de la prehistoria, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni personajes de nadie, ni edificios copiados.
import { both, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, cierre, media, mod, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [NEGRO, BLANCO, CREMA, HUESO, FUEGO] = ['#2b2730', '#ffffff', '#fff3d4', '#fff4dc', '#ff7a2a'];
const HOJAS = ['#4f9f3a', '#6fc04a', '#3f8a4a'];
/** Los adornos que puede tapar una cartelera. */
const blando = (partes) => partes.flat(9).map((p) => ({ ...p, soft: true }));
/** Un helecho que sale del piso. */
const helecho = (x, n, i, k = 1) => blando(Array.from({ length: n }, (_, j) => { const d = n > 1 ? (j / (n - 1)) * 2 - 1 : 0; return liso(join(1, curva([[x, -3], [x + d * 9 * k, 16 * k], [x + d * 24 * k, (24 - 10 * Math.abs(d)) * k]], 1.6), ...[0.35, 0.6, 0.85].flatMap((t) => [-1, 1].map((s) => rod(x + d * 22 * k * t, 22 * k * t * (1 - 0.3 * Math.abs(d)), x + d * 22 * k * t + s * 5 * k, 22 * k * t * (1 - 0.3 * Math.abs(d)) + 4 * k, 1.3)))), HOJAS[j % 3], 34, 51820 + i + j, { bevel: 1.2, cast: 3 }); }));
/** Las huellas de tres dedos que alguien dejó en la pared. */
const huellas = (lista, col) => blando(lista.map(([x, u0, a = 0.3, s = 1]) => [x, u0 > 74 ? u0 - 36 : u0, a, s]).map(([x, u, a, s]) => pieza(join(1, blob(x, u, 4.4 * s, 4 * s), ...[-0.6, 0, 0.6].map((d) => rod(x, u, ...polar(x, u, 9 * s, Math.PI / 2 + a + d), 1.6 * s))), col, 5)));
const ventana = (x, marco, flores, i) => [windowAt(x, 28, 32, 38, { trim: BLANCO, frame: marco, arch: 10, seed: 51000 + i }), flowerBox(x, 18, 38, 51002 + i, { flowers: flores })];
const hueso = (x, u, l, r, a = 0) => { const [p, q] = [polar(x, u, l, a), polar(x, u, l, a + Math.PI)]; return join(r * 0.6, rod(...p, ...q, r * 0.7), ...[p, q].flatMap((e, k) => [-1, 1].map((d) => blob(...polar(...e, r, a + (k ? Math.PI : 0) + d * 0.95), r)))); };
const luces = (m, d, u, x, r = 26) => ({ lamps: [{ x: m - d, up: u, r, k: 0.9 }, { x: m + d, up: u, r, k: 0.9 }, { x, up: 48, r: 30, k: 0.7 }] });

// ================================================================== casas

/** El brontosaurio: el cartero le deja las cartas en la boca. */
function bronto() {
  const W = 404;
  const m = 184;
  const V = '#5ab0a0';
  return casa(W, '#ffe8c0', 131, [
    ojos(70, 114, 9, 7, 46, 0), sonrisa(60, 100, 10, '#1f5a50', 46), pieza(blob(84, 103, 6, 4), '#ff9a9a', 44), ...[46, 53].map((x) => pieza(blob(x, 109, 1.2), '#2a6a5e', 46)),
    alto(door(m, 36, 46, '#ffb03a', { rise: 13, trim: CREMA, seed: 51011 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 36, 9, CREMA, 51012 + i), 38)),
    ...[[m - 62, 58, 8], [m + 60, 60, 9], [m + 8, 76, 8], [m - 24, 72, 6], [m + 34, 72, 5], [106, 74, 5], [90, 88, 4.4]].map(([x, u, r], i) => liso(blob(x, u, r, r * 0.8), '#3f8f84', 33, 51014 + i, { bevel: 2 })),
    ...[m - 62, m + 58].map((x, i) => [...[-8, 0, 8].map((d) => pieza(blob(x + d, 3, 3, 3.4), HUESO, 40)), liso(rect(x - 16, -4, x + 16, 34, 9), V, 34, 51022 + i, { bevel: 8, cast: 6 })]),
    liso(join(3, blob(64, 108, 25, 17), blob(52, 104, 18, 11)), V, 38, 51025, { bevel: 11, shine: 0.4, cast: 7 }),
    liso(join(10, media(blob(m, 30, 86, 52), m, 86), rod(118, 44, 92, 78, 17), rod(92, 78, 74, 102, 13)), V, 28, 51026, { bevel: 16, shine: 0.3, cast: 9 }), liso(join(5, rod(m + 70, 34, m + 112, 22, 14), rod(m + 112, 22, m + 142, 28, 8), rod(m + 142, 28, m + 158, 40, 4)), V, 24, 51027, { bevel: 8, shine: 0.3, cast: 7 }),
    ventana(374, '#c0602a', ['#ff5a8a', BLANCO], 0), helecho(22, 5, 0), huellas([[24, 60], [322, 70, 0.2], [340, 92, -0.2], [30, 84, -0.3]], '#e8a85a'), cierre(W, 80, '#b8783a', '#ffcf88', 0),
  ], luces(m, 42, 36, 374));
}

/** El triceratops: tres cuernos, tres percheros. */
function tri() {
  const W = 376;
  const m = 146;
  const G = '#f08a4a';
  return casa(W, '#d4ecf8', 131, [
    ojos(m, 88, 21, 8.4, 46, 3), cachetes(m, 73, 31, '#ff7a8a', 42, 3), liso(pts([m - 5, 76], [m + 5, 76], [m, 95]), HUESO, 48, 51031, { bevel: 3, shine: 0.7, cast: 4 }), sonrisa(m, 63, 11, '#7a2f14', 46), pieza(join(1, blob(m - 5, 71, 1.4), blob(m + 5, 71, 1.4)), '#7a2f14', 46),
    ...[-1, 1].map((d) => liso(pts([m + d * 16, 99], [m + d * 29, 95], [m + d * 38, 130]), HUESO, 44, 51032 + d, { bevel: 4, shine: 0.7, cast: 5 })),
    alto(door(m, 34, 44, '#3f8ac8', { rise: 13, trim: CREMA, seed: 51034 }), 40), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 46, 28, 9, CREMA, 51035 + i), 36)),
    liso(join(6, blob(m, 82, 38, 26), blob(m, 70, 26, 18)), G, 36, 51037, { bevel: 12, shine: 0.3, cast: 7 }),
    ...Array.from({ length: 11 }, (_, k) => liso(blob(...polar(m, 78, 60, 0.02 + (k * Math.PI) / 10), 8), k % 2 ? '#ffd05a' : HUESO, 28, 51040 + k, { bevel: 4, cast: 4 })), ...[-1, 1].map((d) => liso(blob(m + d * 46, 92, 7, 11), '#ffd05a', 32, 51052 + d, { bevel: 3 })), liso(both(blob(m, 76, 62, 54), rect(m - 70, 54, m + 70, 140, 0)), '#d8683a', 30, 51054, { bevel: 7, shine: 0.3, cast: 8 }),
    ...[-1, 1].flatMap((d) => [-7, 0, 7].map((q) => pieza(blob(m + d * 66 + q, 3, 3, 3.4), HUESO, 34))), ...[-1, 1].map((d) => liso(rect(m + d * 66 - 15, -4, m + d * 66 + 15, 30, 9), G, 28, 51056 + d, { bevel: 8, cast: 5 })), liso(media(blob(m, 26, 76, 48), m, 76), G, 24, 51058, { bevel: 16, shine: 0.3, cast: 9 }),
    ventana(340, '#2f7a9a', ['#ffcf3a', '#ff5a8a'], 4), helecho(26, 5, 10), helecho(272, 5, 16, 0.9), huellas([[26, 64], [250, 70, 0.2], [276, 92, -0.2], [296, 62]], '#5a9ac0'), cierre(W, 82, '#3a7a9a', '#98d0ec', 4),
  ], luces(m, 46, 28, 340));
}

/** El estegosaurio: las tejas ya le vienen puestas. */
function estego() {
  const W = 408;
  const m = 188;
  const V = '#7ab84a';
  const placa = (x, u, a, r, i) => liso(pts(polar(x, u, r * 0.7, a - 1.5), polar(x, u, r * 1.05, a - 0.62), polar(x, u, r * 1.7, a), polar(x, u, r * 1.05, a + 0.62), polar(x, u, r * 0.7, a + 1.5)), i % 2 ? '#ff8a3a' : '#ffc04a', 22, 51071 + i, { bevel: 4, shine: 0.4, cast: 5 });
  return casa(W, '#f4dcf4', 126, [
    ojos(72, 50, 10, 7.4, 46, 6), sonrisa(62, 35, 11, '#2f5a1a', 46), pieza(blob(88, 38, 6, 4), '#ff9ab0', 44), ...[45, 52].map((x) => pieza(blob(x, 43, 1.2), '#2f5a1a', 46)),
    alto(door(m, 36, 48, '#8a4ac0', { rise: 13, trim: CREMA, seed: 51081 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 44, 38, 9.4, CREMA, 51082 + i), 38)),
    ...[m - 64, m + 60].map((x, i) => [...[-8, 0, 8].map((d) => pieza(blob(x + d, 3, 3, 3.4), HUESO, 40)), liso(rect(x - 15, -4, x + 15, 28, 9), V, 34, 51084 + i, { bevel: 8, cast: 6 })]),
    liso(join(4, blob(74, 44, 25, 18), blob(58, 38, 17, 11)), V, 38, 51087, { bevel: 11, shine: 0.4, cast: 7 }), ...[[m - 30, 74, 6], [m + 20, 78, 7], [m + 62, 58, 7], [m - 72, 54, 6]].map(([x, u, r], i) => liso(blob(x, u, r, r * 0.8), '#5a9434', 33, 51088 + i, { bevel: 2 })),
    liso(join(9, media(blob(m, 28, 88, 60), m, 88), rod(m - 74, 42, 92, 44, 13)), V, 28, 51093, { bevel: 16, shine: 0.3, cast: 9 }),
    ...[[m + 130, 42, 1.2], [m + 146, 44, 0.6]].map(([x, u, a], i) => liso(pts(polar(x, u, 5, a + 1.5), polar(x, u, 5, a - 1.5), polar(x, u, 20, a)), HUESO, 26, 51094 + i, { bevel: 3, shine: 0.6, cast: 4 })), liso(join(5, rod(m + 72, 36, m + 112, 30, 13), rod(m + 112, 30, m + 146, 42, 7)), V, 24, 51096, { bevel: 7, shine: 0.3, cast: 6 }),
    ...[2.7, 2.27, 1.83, 1.4, 0.97, 0.52].map((a, i) => placa(m + 82 * Math.cos(a), 28 + 54 * Math.sin(a), a, 14 + 5 * Math.sin(a), i)),
    ventana(378, '#7a4ab0', ['#ffcf3a', BLANCO], 8), helecho(20, 5, 22), huellas([[24, 66], [60, 88, -0.2], [336, 82, 0.2]], '#b878c0'), cierre(W, 76, '#8a4a90', '#e4b0e4', 8),
  ], luces(m, 44, 38, 378));
}

/** El pterodáctilo: no usa el ascensor. */
function ptero() {
  const W = 384;
  const m = 152;
  const C = '#8a6ae0';
  return casa(W, '#fff0b8', 131, [
    ojos(m, 97, 13, 8, 46, 9), cachetes(m, 86, 24, '#ff9ac0', 42, 9), liso(pts([m - 11, 90], [m + 11, 90], [m + 2, 60], [m - 2, 60]), '#ffb03a', 50, 51101, { bevel: 5, shine: 0.6, cast: 5 }), pieza(rod(m, 84, m, 66, 0.8), '#a85a14', 56),
    alto(door(m, 34, 42, '#e8568a', { rise: 13, trim: CREMA, seed: 51103 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 29, 40, 6.6, CREMA, 51104 + i), 40)),
    ...[-1, 1].flatMap((d) => [...[-6, 0, 6].map((q) => liso(rod(m + d * 26 + q * 0.6, 6, m + d * 26 + q * 1.4, 0, 2.6), '#ffb03a', 44, 51107 + d + q, { bevel: 1.4, cast: 3 }))]),
    liso(join(4, blob(m, 92, 27, 21), rod(m + 6, 106, m + 34, 126, 7)), C, 36, 51112, { bevel: 11, shine: 0.4, cast: 7 }), liso(media(blob(m, 34, 30, 40), m, 30), '#c8b4fa', 34, 51113, { bevel: 7 }), liso(media(blob(m, 34, 43, 48), m, 43), C, 29, 51114, { bevel: 14, shine: 0.3, cast: 8 }),
    // Las alas, con sus dedos.
    ...[-1, 1].flatMap((d) => [...[[92, 106], [98, 74], [82, 44]].map(([x, u], k) => liso(rod(m + d * 36, 66, m + d * x, u, 3.4), '#6a4ac0', 27, 51116 + d * 4 + k, { bevel: 2.4, cast: 3 })), ...[-4, 4].map((q) => pieza(rod(m + d * 92, 106, m + d * (96 + q), 116, 2), HUESO, 28)), liso(join(1, pts([m + d * 30, 74], [m + d * 92, 106], [m + d * 100, 74], [m + d * 84, 66], [m + d * 82, 42], [m + d * 64, 44], [m + d * 40, 20])), '#b49af4', 22, 51126 + d, { bevel: 4, skin: 0.6, cast: 7 })]),
    ventana(350, '#c07a1a', ['#a870f0', BLANCO], 12), helecho(20, 5, 28), helecho(276, 5, 34), huellas([[26, 92], [270, 88, 0.2], [296, 62, -0.3], [308, 90]], '#d8a83a'), cierre(W, 82, '#b8882a', '#ffdc7a', 12),
  ], luces(m, 29, 40, 350, 22));
}

/** El mamut: no es que tenga frío, es que no encuentra la afeitadora. */
function mamut() {
  const W = 372;
  const m = 146;
  const pelo = (x, y) => mixColor(hex('#a8683a'), hex('#7a4422'), 0.5 + 0.5 * Math.sin(x * 0.9 + 3 * Math.sin((H - y) * 0.13)) * 0.8);
  return casa(W, '#d8f0d0', 131, [
    ojos(m, 92, 18, 8, 48, 12), cachetes(m, 78, 32, '#ff9a8a', 44, 12),
    // La trompa saluda; los colmillos hacen de zaguán.
    ...[0.3, 0.5, 0.7].map((t) => pieza(blob(m + 58 * t, 72 - 10 * Math.sin(t * 3), 1.4, 5), '#6a3a1c', 53)), { d: curva([[m, 82], [m + 6, 68], [m + 28, 60], [m + 50, 68], [m + 58, 84], [m + 50, 94]], 8), color: pelo, tall: 44, bevel: 6, skin: 0.8, cast: 6, seed: 51141 },
    ...[-1, 1].map((d) => liso(curva(Array.from({ length: 13 }, (_, k) => { const [x, u] = polar(0, 50, 25, 2.7 + k * 0.29); return [m + d * (50 + x), u]; }), 5), HUESO, 42, 51143 + d, { bevel: 4, shine: 0.8, cast: 6 })),
    alto(door(m, 34, 48, '#3f9a5a', { rise: 13, trim: CREMA, seed: 51145 }), 36), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 56, 56, 8, CREMA, 51146 + i), 34)),
    ...[-14, -5, 4, 13].map((d, k) => ({ d: rod(m + d, 116, m + d * 1.5 - 4, 104 - (k % 2) * 4, 5), color: pelo, tall: 46, bevel: 3, skin: 1, cast: 3, seed: 51149 + k })), ...[-1, 1].map((d) => ({ d: blob(m + d * 52, 88, 17, 22), color: (x, y) => mixColor(pelo(x, y), hex('#ffb49a'), 0.25), tall: 30, bevel: 7, skin: 0.9, cast: 7, seed: 51155 + d })),
    { d: blob(m, 92, 44, 34), color: pelo, tall: 34, bevel: 14, skin: 1, cast: 8, seed: 51158 }, { d: join(3, media(blob(m, 28, 82, 62), m, 82), ...Array.from({ length: 13 }, (_, k) => rod(m - 78 + k * 13, 10, m - 80 + k * 13.4, -2, 6))), color: pelo, tall: 26, bevel: 16, skin: 1, cast: 9, seed: 51159 },
    ventana(338, '#4a7a2a', ['#ff5a8a', '#ffcf3a'], 16), helecho(18, 5, 40), helecho(268, 5, 46), huellas([[22, 74], [256, 88, 0.2], [286, 66, -0.2], [294, 96]], '#7ab86a'), cierre(W, 82, '#5a8a3a', '#a8d890', 16),
  ], luces(m, 56, 56, 338));
}

/** El cascarón: hace sesenta y cinco millones de años que está por salir. */
function cascaron() {
  const W = 356;
  const m = 138;
  const V = '#8ad05a';
  const zig = (u, d) => pts([m - 80, d > 0 ? 140 : -6], ...Array.from({ length: 13 }, (_, k) => [m - 72 + k * 12, u + (k % 2 ? 7 : -5)]), [m + 80, d > 0 ? 140 : -6]);
  const entero = blob(m, 58, 64, 72);
  return casa(W, '#c8e8fc', 131, [
    ojos(m, 91, 15, 8.6, 40, 15), sonrisa(m, 77, 11, '#2f6a1a', 40), cachetes(m, 79, 28, '#ff9ab0', 38, 15), ...[-3, 3].map((d) => pieza(blob(m + d, 84, 1.2), '#2f6a1a', 40)),
    ...[[-36, 116, 7], [0, 122, 8], [34, 116, 7], [18, 113, 4]].map(([x, u, r], i) => liso(both(blob(m + x, u, r, r * 0.9), entero), '#ff9a5a', 46, 51171 + i, { bevel: 2 })), liso(both(entero, zig(108, 1)), CREMA, 42, 51175, { bevel: 6, shine: 0.6, cast: 7 }),
    ...[-1, 1].map((d) => [...[-4, 0, 4].map((q) => pieza(blob(m + d * 42 + q, 58, 1.8, 2.6), HUESO, 46)), liso(rod(m + d * 42, 72, m + d * 42, 63, 7), V, 42, 51177 + d, { bevel: 4, cast: 4 })]),
    alto(door(m, 34, 44, '#e8703a', { rise: 13, trim: BLANCO, seed: 51180 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 38, 30, 9, BLANCO, 51181 + i), 38)),
    ...[[-54, 46, 6], [54, 50, 7], [-24, 58, 5], [27, 57, 6], [-50, 14, 6], [56, 14, 5]].map(([x, u, r], i) => liso(both(blob(m + x, u, r, r * 0.9), entero), '#ff9a5a', 34, 51184 + i, { bevel: 2 })), liso(both(entero, zig(66, -1)), CREMA, 30, 51191, { bevel: 14, shine: 0.6, cast: 9 }), liso(blob(m, 86, 46, 32), V, 26, 51192, { bevel: 14, shine: 0.3, cast: 6 }),
    ventana(322, '#2f7ab0', ['#ff8a3a', BLANCO], 20), helecho(26, 7, 52), helecho(250, 7, 60), huellas([[26, 64], [232, 80, 0.2], [262, 62, -0.2], [274, 92]], '#5aa0d0'), cierre(W, 82, '#3f7aa8', '#94ccf0', 20),
  ], luces(m, 38, 30, 322));
}

/** El volcán: calefacción central. */
function volcan() {
  const W = 392;
  const m = 156;
  const roca = (x, y) => mixColor(hex('#8a5a48'), hex('#5e3a30'), 0.5 + 0.4 * Math.sin((H - y) * 0.16 + 2 * Math.sin(x * 0.05)));
  const lava = (d, i, tall = 34) => ({ d, color: (x, y) => mixColor(hex('#ffb02a'), hex('#f0401a'), 0.5 + 0.5 * Math.sin((H - y) * 0.22 + x * 0.12)), lit: hex('#ffb04a'), tall, bevel: 4, skin: 0.2, shine: 0.9, cast: 4, seed: 51211 + i });
  return casa(W, '#ffdcd0', 131, [
    ojos(m, 80, 15, 8.4, 44, 18), sonrisa(m, 66, 11, '#ffb04a', 44), cachetes(m, 68, 28, '#ff7a5a', 42, 18),
    alto(door(m, 34, 44, '#ffb03a', { rise: 13, trim: '#c89a84', seed: 51201 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 48, 28, 9.4, '#c89a84', 51202 + i), 38)),
    lava(join(4, blob(m, 108, 40, 8), rod(m - 32, 106, m - 39, 78, 6), rod(m - 14, 106, m - 13, 96, 6), rod(m + 13, 106, m + 16, 100, 6), rod(m + 32, 106, m + 44, 62, 6.4), rod(m + 44, 62, m + 50, 52, 4)), 0), lava(blob(m - 45, 65, 3.6, 5), 1), ...[[m - 28, 126, 4], [m + 6, 129, 5], [m + 34, 124, 3.6]].map(([x, u, r], i) => lava(blob(x, u, r), 2 + i, 12)),
    { d: join(6, pts([m - 112, -6], [m + 112, -6], [m + 40, 106], [m - 40, 106]), blob(m - 92, 4, 26, 18), blob(m + 90, 4, 28, 20)), color: roca, tall: 26, bevel: 14, skin: 1, cast: 9, seed: 51206 }, liso(join(3, blob(m - 12, 116, 14, 9), blob(m + 14, 118, 15, 10)), '#c8c0c4', 9, 51207, { bevel: 6, skin: 0.6 }),
    ventana(360, '#a83a2a', ['#ffcf3a', BLANCO], 24), helecho(18, 5, 68), helecho(302, 5, 74, 0.9), huellas([[26, 62], [40, 92, -0.2], [276, 88, 0.2], [306, 66], [316, 94, -0.3]], '#e08a70'), cierre(W, 82, '#a84a3a', '#ffb49c', 24),
  ], { lamps: [{ x: m, up: 104, r: 56, k: 0.9 }, { x: m - 48, up: 28, r: 26, k: 0.9 }, { x: m + 48, up: 28, r: 26, k: 0.9 }, { x: 360, up: 48, r: 30, k: 0.7 }] });
}

/** La cueva: tres ambientes, sin expensas. */
function cueva() {
  const W = 400;
  const m = 150;
  const piedra = (x, y) => mixColor(hex('#a8a4b0'), hex('#7e7a8c'), 0.5 + 0.45 * Math.sin(x * 0.07 + 2 * Math.sin((H - y) * 0.06)));
  const roca = (d, tall, i) => ({ d, color: piedra, tall, bevel: 12, skin: 1, cast: 7, seed: 51231 + i });
  const x = 292;
  return casa(W, '#e0f0c0', 131, [
    ojos(m, 96, 17, 9, 46, 21), cachetes(m, 82, 32, '#ff9a9a', 42, 21), liso(hueso(m, 71, 22, 5.4), HUESO, 50, 51241, { bevel: 4, shine: 0.6, cast: 5 }),
    alto(door(m, 34, 46, '#a8683a', { rise: 13, trim: '#5a5668', seed: 51242 }), 40), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 58, 34, 10, '#5a5668', 51243 + i), 38)), liso(join(4, rect(m - 27, -4, m + 27, 40, 4), blob(m, 40, 27, 22)), '#3a3644', 30, 51245, { bevel: 2 }),
    roca(blob(m, 98, 44, 26), 34, 0), roca(blob(m - 50, 74, 36, 26), 30, 1), roca(blob(m + 52, 72, 38, 26), 30, 2), roca(both(blob(m - 66, 22, 44, 44), rect(m - 120, -4, m, 90, 0)), 28, 3), roca(both(blob(m + 68, 22, 44, 42), rect(m, -4, m + 130, 90, 0)), 28, 4), roca(join(8, rect(m - 60, -4, m + 60, 90, 20), blob(m, 88, 60, 30)), 24, 5),
    // La fogata, siempre prendida.
    ...blando([[-6, 9, 5, 9, '#ffcf3a'], [6, 10, 5, 10, '#ffcf3a'], [0, 9, 9, 22, '#ff8a2a']].map(([d, u, r, h, col], i) => pieza(f.flame(x + d, u, r, h), col, 40 - i * 4, { lit: hex('#ffd070') }))), ...blando([[-1, 51250], [1, 51251]].map(([d, s]) => liso(rod(x - d * 15, 1, x + d * 13, 9, 3.4), '#8a5a34', 32 + d, s, { bevel: 2, skin: 0.6, cast: 3 }))), ...blando([-18, -9, 0, 9, 18].map((d, i) => liso(blob(x + d, 1, 5.4, 4.4), '#9a96a4', 42, 51253 + i, { bevel: 2.4, cast: 3 }))),
    ventana(368, '#5a7a2a', ['#ff5a8a', BLANCO], 28), helecho(20, 5, 80), huellas([[18, 74], [40, 96, -0.2], [262, 92, 0.2], [292, 62], [318, 92, -0.3]], '#94b85a'), cierre(W, 82, '#6a8a3a', '#bcdc80', 28),
  ], { lamps: [{ x: m - 58, up: 34, r: 26, k: 0.9 }, { x: m + 58, up: 34, r: 26, k: 0.9 }, { x, up: 18, r: 44, k: 0.9 }, { x: 368, up: 48, r: 30, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];
const manchado = (a, b, k = 7) => (x, y) => { const u = H - y; const f0 = Math.floor(u / k); const d = Math.hypot(mod(x + (f0 % 2) * k * 0.5, k) - k / 2, mod(u, k) - k / 2); return hex(d < k * 0.3 && d > k * 0.12 ? b : a); };

/** Huesos: para el caldo, para el perro o para la guitarra. */
const huesos = () => local({
  ...BASE, w: 214, wall: '#d8e4f4', seed: 51400, name: 'HUESOS', board: { bg: '#4a6a9a', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#7a9ac8', '#fffbf4'], front: '#243850', back: '#e8f0fa',
  goods: (x0, x1, u0) => { const X = X_(x0, x1); const uno = (x, u, l, r, a, i) => liso(hueso(x, u, l, r, a), HUESO, 20, 51401 + i, { bevel: r * 0.6, shine: 0.6, cast: 4 });
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 43, 11, 3.6, [0.3, -0.25, 0.3][i], i)), [0.12, 0.26, 0.4].map((k, i) => uno(X(k), u0 + 17, 8, 3, 1.57, i + 4)), uno(X(0.74), u0 + 14, 22, 6, 0.14, 8), estantes(x0, x1, u0)); },
});
/** Garrotes: de mano y de vestir. */
const garrotes = () => local({
  ...BASE, w: 226, wall: '#fce0bc', seed: 51420, name: 'GARROTES', board: { bg: '#9a5a2a', fg: '#fff4d8', edge: '#ffe08a', cap: 11.8, lit: BLANCO }, stripes: ['#c8864a', '#fffbf4'], front: '#4e2a10', back: '#fff8ec', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, col, i) => [...[[-3, 40], [4, 45], [-2, 51], [3.4, 34]].map(([d, u]) => liso(blob(x + d, u0 + u, 2), i % 2 ? HUESO : '#5a3014', 25, 51421 + i, { bevel: 1.2 })), pieza(rect(x - 3.4, u0 + 6, x + 3.4, u0 + 13, 1), COLORES[i], 22), liso(join(4, rod(x, u0 + 6, x, u0 + 30, 2.6), blob(x, u0 + 44, 8, 14)), col, 18, 51431 + i, { bevel: 4, skin: 0.8, cast: 5 })];
    return adentro([0.1, 0.3, 0.5, 0.7, 0.9].map((k, i) => uno(X(k), ['#a8683a', '#c8864a', '#8a5228', '#b8783a', '#d09a5a'][i], i)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Ruedas: recién inventadas. */
const ruedas = () => local({
  ...BASE, w: 222, wall: '#e0e0ea', seed: 51440, name: 'RUEDAS', board: { bg: '#5a5a72', fg: '#ffffff', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#8a8aa8', '#fffbf4'], front: '#2a2a3a', back: '#f8f8ff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const rueda = (x, u, r, col, i) => [pieza(curva([[x - r * 0.7, u + r * 0.5], [x - r * 0.45, u + r * 0.4], [x - r * 0.4, u + r * 0.2]], 0.6), '#5a5a68', 24), liso(ring(blob(x, u, r), blob(x, u, r * 0.28)), col, 19, 51441 + i, { bevel: r * 0.25, skin: 1, cast: 5 }), pieza(blob(x, u, r * 0.3), '#3a3a48', 16)];
    return adentro([0.13, 0.38, 0.63, 0.87].map((k, i) => rueda(X(k), u0 + 44, 8, ['#b4b0bc', '#9a96a4', '#c4bcb4', '#a8a4b0'][i], i)), [0.2, 0.52, 0.83].map((k, i) => rueda(X(k), u0 + 17, 12, ['#a8a4b0', '#c0b4a4', '#9a96a4'][i], i + 5)), [['#ff8a8a', 0.355], ['#8ac0ff', 0.68]].map(([col, k]) => pieza(rect(X(k) - 5, u0 + 7, X(k) + 5, u0 + 14, 1), col, 18)), estantes(x0, x1, u0)); },
});
/** Fósiles: mercadería fresca de anteayer. */
const fosiles = () => local({
  ...BASE, w: 228, wall: '#f4e4c4', seed: 51460, name: 'FÓSILES', board: { bg: '#b8863a', fg: '#ffffff', edge: '#fff0b0', cap: 12.4, lit: BLANCO }, stripes: ['#dcb068', '#fffbf4'], front: '#5a3e14', back: '#fffaf0', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const caracol = (x, u, s) => liso(curva(Array.from({ length: 26 }, (_, k) => polar(x, u, (1 + k * 0.29) * s, k * 0.62)), 1.5 * s), '#8a5a2a', 25, 51461, { bevel: 1.2 });
    const pez = (x, u, s) => pieza(join(0, rod(x - 8 * s, u, x + 6 * s, u, 0.9 * s), blob(x - 8.6 * s, u, 3 * s, 2.6 * s), ...[-4, -1, 2].flatMap((d) => [rod(x + d * s, u, x + (d + 1.6) * s, u + 4.4 * s, 0.7 * s), rod(x + d * s, u, x + (d + 1.6) * s, u - 4.4 * s, 0.7 * s)]), pts([x + 5 * s, u], [x + 10 * s, u + 4.4 * s], [x + 10 * s, u - 4.4 * s])), '#8a5a2a', 25);
    const huella = (x, u, s) => pieza(join(1, blob(x, u - 2 * s, 3.4 * s), ...[-0.6, 0, 0.6].map((d) => rod(x, u - 2 * s, ...polar(x, u - 2 * s, 8 * s, Math.PI / 2 + d), 1.3 * s))), '#8a5a2a', 25);
    const losa = (x, u, w, h, dibujo, i) => [dibujo, liso(join(1, rect(x - w, u - h, x + w, u + h, 4), blob(x + w * 0.5, u, w * 0.6, h * 1.06)), ['#d8c4a0', '#c8b898', '#e0ccac'][i % 3], 18, 51471 + i, { bevel: 2.4, skin: 1, cast: 5 })];
    const [a, b] = [u0 + 44, u0 + 17];
    return adentro(losa(X(0.17), a, 13, 9.4, pez(X(0.17), a, 0.96), 0), losa(X(0.5), a, 10, 9.4, caracol(X(0.5), a, 0.86), 1), losa(X(0.83), a, 12, 9.4, huella(X(0.83), a, 0.9), 2), losa(X(0.24), b, 14, 12, caracol(X(0.24), b, 1.12), 3), losa(X(0.7), b, 24, 12, [pez(X(0.7) - 10, b, 1.1), huella(X(0.7) + 14, b, 1)], 4), estantes(x0, x1, u0)); },
});
/** Piedras: mascotas que no ladran. */
const piedras = () => local({
  ...BASE, w: 218, wall: '#d0ecdc', seed: 51490, name: 'PIEDRAS', board: { bg: '#2f8a6a', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#5ab894', '#fffbf4'], front: '#144434', back: '#f6fffa',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const mascota = (x, u, r, col, i) => [...[-1, 1].flatMap((d) => [pieza(blob(x + d * r * 0.36, u + r * 0.9, r * 0.12, r * 0.15), NEGRO, 28), pieza(blob(x + d * r * 0.36, u + r * 0.92, r * 0.27, r * 0.3), BLANCO, 26)]), pieza(curva([[x - r * 0.3, u + r * 0.42], [x, u + r * 0.3], [x + r * 0.3, u + r * 0.42]], 0.7), NEGRO, 26), liso(both(blob(x, u + r * 0.66, r * 1.1, r * 0.86), rect(x - r * 2, u, x + r * 2, u + r * 3, 0)), col, 19, 51491 + i, { bevel: r * 0.4, skin: 0.8, cast: 4 })];
    return adentro([0.11, 0.36, 0.62, 0.87].map((k, i) => mascota(X(k), u0 + 35, 9, ['#b4b0bc', '#c8a88a', '#8ab4c8', '#d0a0b0'][i], i)), [0.18, 0.5, 0.82].map((k, i) => mascota(X(k), u0 + 5, 12, ['#a8c090', '#a8a4b0', '#d8b888'][i], i + 5)), estantes(x0, x1, u0)); },
});
/** Taparrabos: la temporada dura diez mil años. */
const taparrabos = () => local({
  ...BASE, w: 248, wall: '#fcd8c8', seed: 51510, name: 'TAPARRABOS', board: { bg: '#d0582a', fg: '#ffffff', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#ec8a58', '#fffbf4'], front: '#5e220c', back: '#fff8f4', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const prenda = (x, a, b, i) => [pieza(join(0, rod(x, u0 + 52, x, u0 + 57, 0.8), rod(x - 11, u0 + 48, x, u0 + 53, 1), rod(x + 11, u0 + 48, x, u0 + 53, 1)), '#8a5a34', 17), { d: join(0.6, pts([x - 11, u0 + 49], [x - 3, u0 + 49], [x + 12, u0 + 30], [x - 12, u0 + 30]), pts([x - 12, u0 + 32], [x + 12, u0 + 32], [x + 14, u0 + 12], [x + 8, u0 + 17], [x + 3, u0 + 10], [x - 3, u0 + 16], [x - 9, u0 + 10], [x - 14, u0 + 16])), color: manchado(a, b), tall: 20, bevel: 2, skin: 0.8, cast: 5, seed: 51511 + i }];
    return adentro([[0.12, '#ffb04a', '#7a3a14'], [0.37, '#f4e4c4', '#5a4a3a'], [0.63, '#c8845a', '#4a2410'], [0.88, '#ff9ab4', '#a02a5a']].map(([k, a, b], i) => prenda(X(k), a, b, i)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Dinos: de peluche, que son los que quedan. */
const dinos = () => local({
  ...BASE, w: 206, wall: '#e4dcfc', seed: 51530, name: 'DINOS', board: { bg: '#7a4ac8', fg: '#ffffff', edge: '#ffe08a', cap: 13.4, lit: BLANCO }, stripes: ['#a47ce4', '#fffbf4'], front: '#34206a', back: '#fcfaff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const cuello = (x, u, s, col, i) => [pieza(blob(x - 9.6 * s, u + 20.6 * s, 1 * s), NEGRO, 26), pieza(blob(x - 9.4 * s, u + 20.8 * s, 2 * s), BLANCO, 24), liso(join(2 * s, blob(x + 1 * s, u + 7 * s, 9 * s, 6 * s), rod(x - 5 * s, u + 8 * s, x - 9 * s, u + 19 * s, 2.6 * s), blob(x - 11 * s, u + 20 * s, 4.6 * s, 3.2 * s), rod(x + 8 * s, u + 6 * s, x + 15 * s, u + 3 * s, 1.8 * s), ...[-4, 5].map((d) => rod(x + d * s, u + 5 * s, x + d * s, u + 1.8 * s, 2.4 * s))), col, 18, 51531 + i, { bevel: 2.6 * s, skin: 0.9, cast: 4 })];
    const placas = (x, u, s, col, b, i) => [pieza(blob(x - 11 * s, u + 8 * s, 1 * s), NEGRO, 26), pieza(blob(x - 10.8 * s, u + 8.2 * s, 2 * s), BLANCO, 24), liso(join(2 * s, blob(x, u + 7.6 * s, 9 * s, 7 * s), blob(x - 11 * s, u + 6.6 * s, 4.4 * s, 3.4 * s), rod(x + 7 * s, u + 7 * s, x + 14 * s, u + 5 * s, 2 * s), ...[-4, 5].map((d) => rod(x + d * s, u + 5 * s, x + d * s, u + 1.8 * s, 2.4 * s))), col, 18, 51541 + i, { bevel: 2.6 * s, skin: 0.9, cast: 4 }), ...[-5, 0, 5].map((d, k) => liso(pts([x + (d - 3) * s, u + 13 * s], [x + (d + 3) * s, u + 13 * s], [x + d * 1.2 * s, u + 20 * s]), b, 15, 51551 + i + k, { bevel: 1.4 }))];
    return adentro(cuello(X(0.2), u0 + 35, 0.84, '#ff8ab4', 0), placas(X(0.52), u0 + 35, 0.92, '#8ad05a', '#ff9a3a', 1), cuello(X(0.86), u0 + 35, 0.84, '#ffcf3a', 2), placas(X(0.26), u0 + 5, 1.1, '#5ab0f0', '#ffcf3a', 4), cuello(X(0.74), u0 + 5, 1.06, '#5ab894', 5), estantes(x0, x1, u0)); },
});

// ================================================================== paredones

/** Pintura rupestre: la caza del sorete gigante. */
function paredonRupestre() {
  const W = 286;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 51601 + i));
  const R = '#8a3a1c';
  const mano = (x, u, col, s = 1) => P(join(1, blob(x, u, 5 * s, 5.4 * s), ...[-0.7, -0.24, 0.2, 0.62].map((a) => rod(x, u, ...polar(x, u, 12 * s, Math.PI / 2 + a), 1.5 * s)), rod(x, u, x - 9 * s, u + 1 * s, 1.6 * s)), col, 3);
  const cazador = (x, u, s = 1) => P(join(0, blob(x, u + 26 * s, 3.4 * s), rod(x, u + 24 * s, x + 1 * s, u + 11 * s, 1.8 * s), rod(x + 1 * s, u + 11 * s, x + 7 * s, u, 1.5 * s), rod(x + 1 * s, u + 11 * s, x - 6 * s, u + 1 * s, 1.5 * s), rod(x, u + 21 * s, x + 9 * s, u + 24 * s, 1.3 * s), rod(x, u + 21 * s, x - 7 * s, u + 15 * s, 1.3 * s), rod(x - 2 * s, u + 21 * s, x + 21 * s, u + 28 * s, 0.8 * s)), R, 2);
  return casa(W, '#f0d8a8', top, [
    ...[-1, 1].map((d) => P(blob(203 + d * 7, 40, 2.4, 3), '#f4dcae', 1)), P(curva([[196, 30], [203, 27], [210, 30]], 1.2), '#f4dcae', 1), P(join(2, blob(203, 20, 25, 10), blob(203, 36, 18, 10), blob(204, 50, 11, 8), rod(204, 56, 210, 66, 2.6)), '#6a2c14', 2), ...[[-32, 30], [31, 36], [-24, 56], [26, 58]].map(([x, u]) => P(rod(203 + x, u, 203 + x * 1.24, u + 5, 1), '#6a2c14', 2)),
    cazador(58, 12, 1.1), cazador(98, 18), cazador(136, 11, 1.1), mano(24, 66, '#c8642a'), mano(262, 26, '#c8642a', 1.1), mano(252, 72, '#e8c07a', 0.9), P(ring(blob(150, 74, 9), blob(150, 74, 6)), '#d8842a', 3), ...Array.from({ length: 8 }, (_, k) => P(rod(...polar(150, 74, 12, k * 0.785), ...polar(150, 74, 16, k * 0.785), 1), '#d8842a', 3)),
    P(join(2, blob(86, 72, 14, 9), blob(70, 74, 6, 7), curva([[65, 72], [60, 64], [64, 60]], 1.4), ...[78, 84, 91, 97].map((x) => rod(x, 68, x, 58, 1.8))), '#a85a2a', 4), tabla(-1, top - 1, W + 1, top + 4, '#a87a4a', 51621, { cast: 4 }), wall(0, W, top, '#ecc888', { seed: 51623, rough: 1.4 }),
  ]);
}
/** La estampida: salió uno corriendo y los demás por las dudas. */
function paredonEstampida() {
  const W = 288;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 51631 + i));
  const ojo = (x, u) => [P(blob(x + 0.6, u, 1.2), NEGRO, 1), P(blob(x, u, 2.6), BLANCO, 2)];
  const largo = (x, u, s, col) => [ojo(x + 24 * s, u + 39 * s), P(join(2, blob(x, u + 14 * s, 17 * s, 9 * s), rod(x + 11 * s, u + 17 * s, x + 21 * s, u + 36 * s, 4 * s), blob(x + 25 * s, u + 38 * s, 7 * s, 4.6 * s), rod(x - 13 * s, u + 14 * s, x - 31 * s, u + 22 * s, 2.6 * s), rod(x - 9 * s, u + 9 * s, x - 16 * s, u, 3 * s), rod(x + 9 * s, u + 9 * s, x + 17 * s, u + 1 * s, 3 * s)), col, 4)];
  const plac = (x, u, s, col, b) => [ojo(x + 21 * s, u + 14 * s), P(join(2, blob(x, u + 14 * s, 16 * s, 11 * s), blob(x + 20 * s, u + 12 * s, 7 * s, 5 * s), rod(x - 12 * s, u + 14 * s, x - 27 * s, u + 19 * s, 2.8 * s), rod(x - 8 * s, u + 7 * s, x - 14 * s, u, 3 * s), rod(x + 7 * s, u + 7 * s, x + 14 * s, u + 1 * s, 3 * s)), col, 4), ...[-10, -2, 6].map((d, k) => P(pts([x + (d - 5) * s, u + 21 * s], [x + (d + 5) * s, u + 22 * s], [x + (d - 1) * s, u + (34 + (k === 1 ? 3 : 0)) * s]), b, 5))];
  return casa(W, '#ffd0a0', top, [
    largo(52, 12, 1.1, '#5ab894'), plac(134, 14, 1.1, '#e8568a', '#ffcf3a'), largo(206, 13, 0.94, '#8a6ae0'), plac(262, 16, 0.74, '#ffb03a', '#e8432f'), ...Array.from({ length: 16 }, (_, k) => P(blob(6 + k * 18, 11 + (k % 3) * 2, 8, 5), k % 2 ? '#fff0d0' : '#f4dcb0', 6)),
    P(rect(0, -3, W, 18, 0), '#d8a05a', 7), P(join(2, pts([92, 16], [172, 16], [142, 58], [124, 58])), '#a85a4a', 8), P(join(1, pts([124, 59], [142, 59], [138, 44], [133, 50], [128, 42])), '#ff6a2a', 7), ...[[136, 68, 6], [144, 78, 8], [158, 86, 7]].map(([x, u, r]) => P(blob(x, u, r), '#d8a8a0', 9)), P(blob(238, 72, 13), '#fff0a0', 9), P(join(6, blob(40, 14, 60, 22), blob(250, 12, 70, 24)), '#e08a5a', 9),
    tabla(-1, top - 1, W + 1, top + 4, '#a87a4a', 51651, { cast: 4 }), wall(0, W, top, '#ffa86a', { seed: 51653, rough: 0.8 }),
  ]);
}
/** El paredón de los helechos, con lugar para una cartelera. */
function paredonHelechos() {
  const W = 214;
  const verdes = ['#8ad860', '#a8e070', '#6fc04a'];
  return casa(W, '#dce4c8', 100, [
    ...[[13, 51661], [201, 51663]].map(([x, s]) => copa(x, 20, 18, 42, s, { size: 5, flowers: verdes, blooms: 20 })), ...[[60, 51665], [156, 51667]].map(([x, s]) => copa(x, 102, 42, 9, s, { size: 4, flowers: verdes, blooms: 14 })), molding(0, W, [[94, 100, 3]], '#c8c0b0', { seed: 51669, cast: 4 }),
    { ...plinth(0, W, 8, '#6a6a4a', { seed: 51671 }), soft: true }, brickWall(0, W, 100, { seed: 51673, colors: ['#c0b8a8', '#d0c8b8', '#b0a898'], mortar: '#ece8dc' }),
  ], { panel: 105 });
}

// ================================================================== esquinas

/** Volcanes: de chocolate, y con la lava adentro. */
const esquinaVolcanes = () => esquina({
  side: 'left', wall: '#fcc8c0', trim: '#ffffff', front: '#5a1f18', name: 'VOLCANES', board: { bg: '#b83a2a', fg: '#fff4d8', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#ff8a3a', '#fffdf4'], back: '#fff8f0', lit: '#ffe0a8', seed: 51680,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 51681 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, lava, i) => [liso(join(1.4 * s, blob(x, u + 14 * s, 6.4 * s, 2.4 * s), rod(x - 4 * s, u + 13 * s, x - 6 * s, u + 7 * s, 1.8 * s), rod(x + 3.6 * s, u + 13 * s, x + 5.6 * s, u + 4 * s, 1.9 * s)), lava, 23, 51683 + i, { bevel: 1.6, shine: 1 }), liso(pts([x - 10 * s, u + 2 * s], [x + 10 * s, u + 2 * s], [x + 6.4 * s, u + 14 * s], [x - 6.4 * s, u + 14 * s]), '#6a3418', 19, 51693 + i, { bevel: 2.4, skin: 0.9, cast: 4 }), liso(blob(x, u + 1.4 * s, 13 * s, 2 * s), BLANCO, 16, 51703 + i, { bevel: 1, shine: 0.7 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 35, 0.96, ['#ff6a2a', '#ff5a8a', '#ffcf3a'][i], i)), [0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 5, 1.1, ['#ffcf3a', '#ff6a2a', '#a8e070'][i], i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Costillas: de mamut, con papas. */
const esquinaCostillas = () => esquina({
  side: 'right', wall: '#dce8b8', trim: '#ffffff', front: '#34501a', name: 'COSTILLAS', board: { bg: '#5a8a2a', fg: '#ffffff', edge: '#ffe08a', cap: 10.4, lit: BLANCO }, stripes: ['#e8432f', '#ffffff'], back: '#fffff4', lit: '#fff0b8', seed: 51720,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 51721, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const costillar = (x, u, s, i) => [...[-9, -3, 3, 9].map((d) => liso(join(0.6 * s, rod(x + d * s, u + 8 * s, x + d * 1.2 * s, u + 18 * s, 1.3 * s), blob(x + d * 1.2 * s - 1 * s, u + 18.6 * s, 1.6 * s), blob(x + d * 1.2 * s + 1 * s, u + 18.6 * s, 1.6 * s)), HUESO, 17, 51723 + i, { bevel: 1, shine: 0.6 })), ...[-6, 0, 6].map((d) => pieza(rod(x + d * s, u + 4 * s, x + (d + 1) * s, u + 9 * s, 0.7 * s), '#5a2010', 24)), liso(rect(x - 13 * s, u + 2.4 * s, x + 13 * s, u + 11 * s, 4 * s), '#a8482a', 20, 51733 + i, { bevel: 2.6, shine: 0.8, skin: 0.5, cast: 4 }), liso(blob(x, u + 1.6 * s, 16 * s, 2.2 * s), BLANCO, 16, 51743 + i, { bevel: 1, shine: 0.7 })];
    const pata = (x, u, s, i) => [liso(hueso(x + 7 * s, u + 7 * s, 8 * s, 2 * s, 0.35), HUESO, 18, 51753 + i, { bevel: 1.2, shine: 0.6 }), liso(blob(x - 3 * s, u + 7.4 * s, 9 * s, 6.6 * s), '#b8582a', 20, 51763 + i, { bevel: 3, shine: 0.9, cast: 4 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => pata(X(k), u0 + 35, 0.94, i)), [0.17, 0.5, 0.83].map((k, i) => costillar(X(k), u0 + 5, 0.94, i)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const CASTRO = {
  'casa-brontosaurio': bronto,
  'casa-triceratops': tri,
  'casa-estegosaurio': estego,
  'casa-pterodactilo': ptero,
  'casa-mamut': mamut,
  'casa-cascaron': cascaron,
  'casa-volcan': volcan,
  'casa-cueva': cueva,
  huesos,
  garrotes,
  ruedas,
  fosiles,
  piedras,
  taparrabos,
  dinos,
  'paredon-rupestre': paredonRupestre,
  'paredon-estampida': paredonEstampida,
  'paredon-helechos': paredonHelechos,
  'esquina-volcanes': esquinaVolcanes,
  'esquina-costillas': esquinaCostillas,
};
