// Las casas de Puerto Madero: los docks de ladrillo, la grúa, el puente giratorio, los veleros del
// dique, el barco museo, la torre de vidrio, el hotel y el mirador de la reserva; los negocios de
// la ribera, los murales del río y las dos esquinas. Se arman igual que las demás (ver casas.mjs).
// Todo inventado: ni marcas, ni escudos, ni barcos, ni puentes, ni obras de verdad.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { lamparas, vidrios } from './nicolas.mjs';
import { bici, listones } from './palermo.mjs';
import { arch, blob, brickWall, bush, darker, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const [ORO, CREMA, MARINO, ROJO] = ['#e0ad45', '#f7f0dc', '#24476e', '#d8432f'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));
const metal = (d, more = {}) => ({ d, color: hex('#d5dbe4'), tall: 3, bevel: 1, skin: 0.1, shine: 0.8, cast: 1.8, ...more });
const LADRILLO = ['#b9573a', '#c96c48', '#a54a30'];

// ================================================================== lo que se repite

/** El agua del dique, con sus olitas; del otro lado, la orilla con los docks chiquitos. */
const dique = (W, u, seed, orilla = true) => [
  {
    d: rect(-2, -3, W + 2, u, 0.4),
    color: (x, y) => {
      const k = H - y;
      const ola = Math.sin(x * 0.16 + 5 * fbm(x, y * 2, 26, 2, seed) + k * 0.9);
      return mixColor(mixColor(hex('#3f93b4'), hex('#7cc4d2'), clamp(k / u)), hex('#d6f1ee'), 0.7 * smooth(0.86, 0.98, ola));
    },
    h: (x, y) => 0.6 + 0.5 * Math.sin((H - y) * 1.1 + 2 * Math.sin(x * 0.07 + seed)), skin: 0.5, shine: 0.5,
  },
  ...(orilla ? [
    { d: join(0, ...Array.from({ length: Math.ceil(W / 13) }, (_, i) => rect(4 + i * 13, u + 5, 9 + i * 13, u + 10.6, 1))), color: hex('#fff0c4'), tall: 1.4, bevel: 0.5, skin: 0.1, lit: hex('#ffd98a') },
    { d: join(0, ...Array.from({ length: Math.ceil(W / 62) }, (_, i) => rect(i * 62 + 2, u - 1, i * 62 + 56, u + 15 + 3 * (i % 2), 0.6))), color: painted('#d08a6c', seed + 3, { damp: 0 }), tall: 0.9, bevel: 1, skin: 0.5 },
    { d: rect(-2, u - 2, W + 2, u + 2.4, 0.6), color: painted('#a9b3a4', seed + 4, { damp: 0 }), tall: 1.8, bevel: 0.8, skin: 0.5 },
  ] : []),
];
/** El borde del muelle: granito, y las bitas de hierro para atar los barcos. */
const muelle = (W, h, bitas, seed) => [
  ...bitas.map((x) => ({ d: join(0.6, rect(x - 3, h - 1, x + 3, h + 7, 1), blob(x, h + 8, 5.4, 2.8)), color: hex('#3a4152'), tall: 9, bevel: 2, skin: 0.4, shine: 0.4, cast: 3 })),
  { d: rect(-2, h - 4, W + 2, h, 0.8), color: painted('#d9d4c8', seed, { damp: 0 }), tall: 7, bevel: 1.2, skin: 0.6, cast: 5 },
  { d: rect(-2, -3, W + 2, h - 3, 0.4), color: (x, y) => mixColor(painted('#aeb0ae', seed + 1, { damp: 0.3 })(x, y), hex('#7f8488'), Math.abs((x % 32) - 16) > 15.2 ? 0.7 : 0), tall: 5.6, bevel: 1, skin: 0.8 },
];
const soga = (x0, u0, x1, u1, cae, color = '#f0e2bc', r = 0.6, tall = 8) => ({ d: join(0, ...Array.from({ length: 10 }, (_, i) => { const p = (t) => [lerp(x0, x1, t), lerp(u0, u1, t) - cae * 4 * t * (1 - t)]; return rod(...p(i / 10), ...p((i + 1) / 10), r); })), color: hex(color), tall, bevel: r, skin: 0.1, cast: 1.4 });

/** Un velero amarrado, de costado. `dir`: para dónde apunta la proa. */
const velero = (x, u, s, dir, casco, franja, vela, seed) => {
  const P = (a, b) => [x + a * s * dir, u + b * s];
  return [
    { d: rod(...P(1, 6), ...P(1, 66), 0.95 * s), color: wood('#e2c08c', seed), tall: 6.4, bevel: 0.8, skin: 0.2, shine: 0.3, cast: 2 },
    { d: pts(P(1, 66), P(13, 68.4), P(1, 71)), color: hex(franja), tall: 6.4, bevel: 0.7, skin: 0.3 },
    // Mayor y foque.
    { d: pts(P(-1.6, 62), P(-1.6, 15), P(-25, 15)), color: (px, y) => { const k = (H - y - u) / s; return Math.abs(k - 27) < 2.6 ? rgb(franja) : mixColor(rgb(vela), darker(vela, 0.12), 0.5 + 0.5 * Math.sin(k * 0.55)); }, tall: 4.6, bevel: 2.4, skin: 0.5, cast: 3 },
    { d: pts(P(4, 58), P(4, 13), P(26, 12)), color: painted(vela, seed + 1, { damp: 0 }), tall: 4.8, bevel: 2.4, skin: 0.5, cast: 3 },
    { d: rod(...P(1, 13), ...P(-26, 13), 0.9 * s), color: wood('#d9a868', seed + 2, { across: true }), tall: 5.4, bevel: 0.8, skin: 0.2 },
    // La cabina y el casco.
    { d: join(0, ...[-11, -5].map((a) => blob(...P(a, 8.4), 1.7 * s))), color: hex('#2f4a63'), tall: 6.6, bevel: 0.6, skin: 0, shine: 0.7, lit: hex('#ffd98a') },
    { d: join(1, pts(P(-17, 5), P(4, 5), P(0, 11), P(-15, 11))), color: hex('#fffaf0'), tall: 5.4, bevel: 1.6, skin: 0.3, cast: 2 },
    { d: join(0, pts(P(-28, 6.6), P(32, 7.6), P(31, 4.8), P(-27.6, 3.8))), color: hex(franja), tall: 7, bevel: 0.6, skin: 0.2 },
    { d: join(1.4, pts(P(-27, 7), P(32, 8), P(21, -5), P(-22, -5))), color: painted(casco, seed + 3, { damp: 0.2 }), tall: 6, bevel: 3, skin: 0.4, shine: 0.4, cast: 4 },
  ];
};
/** Viga de fierro en celosía, de un punto a otro. */
const celosia = (x0, u0, x1, u1, w, n, color, seed, tall = 5) => {
  const a = Math.atan2(u1 - u0, x1 - x0);
  const [nx, nu] = [-Math.sin(a) * w, Math.cos(a) * w];
  const p = (t, k) => [lerp(x0, x1, t) + nx * k, lerp(u0, u1, t) + nu * k];
  return { d: join(0, rod(...p(0, 1), ...p(1, 1), 1.3), rod(...p(0, -1), ...p(1, -1), 1.3), ...Array.from({ length: n }, (_, i) => rod(...p(i / n, i % 2 ? 1 : -1), ...p((i + 1) / n, i % 2 ? -1 : 1), 0.8))), color: painted(color, seed, { damp: 0 }), tall, bevel: 1, skin: 0.4, shine: 0.25, cast: 3 };
};
const gaviota = (x, u, s, dir = 1) => [
  { d: join(0, blob(x + 5.4 * s * dir, u + 9 * s, 0.6 * s)), color: hex('#241c20'), tall: 11, bevel: 0.4, skin: 0 },
  { d: pts([x + 7 * s * dir, u + 9.4 * s], [x + 11 * s * dir, u + 7.6 * s], [x + 7 * s * dir, u + 7.4 * s]), color: hex('#f2a22e'), tall: 10, bevel: 0.6, skin: 0.1 },
  { d: join(0.6 * s, blob(x - 3 * s * dir, u + 5 * s, 5.4 * s, 2.4 * s), pts([x - 6 * s * dir, u + 6 * s], [x - 12 * s * dir, u + 4.6 * s], [x - 6 * s * dir, u + 3.6 * s])), color: hex('#a7b3bf'), tall: 10, bevel: 1.4, skin: 0.4 },
  { d: join(1.6 * s, blob(x, u + 4.6 * s, 6.6 * s, 3.6 * s), blob(x + 5 * s * dir, u + 8.4 * s, 3 * s)), color: hex('#ffffff'), tall: 9, bevel: 2, skin: 0.4, cast: 2 },
  { d: join(0, rod(x, u + 2 * s, x, u - 1, 0.5), rod(x + 2 * s, u + 2 * s, x + 2 * s, u - 1, 0.5)), color: hex('#f2a22e'), tall: 8, bevel: 0.4, skin: 0 },
];
const salvavidas = (x, u, r, color = ROJO, tall = 5) => ({ d: ring(blob(x, u, r), blob(x, u, r * 0.52)), color: (px, y) => (Math.cos(2 * Math.atan2(H - y - u, px - x)) ** 2 > 0.72 ? rgb(color) : hex('#ffffff')), tall, bevel: r * 0.24, skin: 0.4, cast: 2.4 });
const ancla = (x, u, s, color, tall = 4) => ({ d: join(0, ring(blob(x, u + 24 * s, 3.4 * s), blob(x, u + 24 * s, 1.9 * s)), rod(x, u + 21 * s, x, u + 2 * s, 1.4 * s), rod(x - 6 * s, u + 17 * s, x + 6 * s, u + 17 * s, 1.1 * s), ...[-1, 1].flatMap((k) => [rod(x, u + 1.6 * s, x + 7 * k * s, u + 4.4 * s, 1.4 * s), rod(x + 7 * k * s, u + 4.4 * s, x + 10 * k * s, u + 9 * s, 1.3 * s), pts([x + 7 * k * s, u + 9 * s], [x + 13 * k * s, u + 7.6 * s], [x + 10.8 * k * s, u + 13.4 * s])])), color: rgb(color), tall, bevel: 1.1 * s, skin: 0.4, shine: 0.4, cast: 2.4 });
/** Timón de madera, con sus manijas. */
const timon = (x, u, r, color = '#b06a38', tall = 4) => [
  { d: blob(x, u, r * 0.2), color: hex(ORO), tall: tall + 1.4, bevel: 1, skin: 0.1, shine: 0.7 },
  { d: join(0, ring(blob(x, u, r), blob(x, u, r * 0.74)), ...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return rod(x, u, x + r * 1.36 * Math.cos(a), u + r * 1.36 * Math.sin(a), r * 0.075); })), color: painted(color, r | 0, { damp: 0 }), tall, bevel: 1.2, skin: 0.4, shine: 0.3, cast: 2.4 },
];
const ojoDeBuey = (x, u, r, trim = ORO) => [
  { d: blob(x, u, r * 0.72), color: (px, y) => mixColor(hex('#3f6f90'), hex('#bfe6f0'), smooth(-0.2, 1, (px - x + H - y - u) / r)), tall: 3, bevel: 0.6, skin: 0, shine: 0.8, lit: hex('#ffdc94') },
  { d: blob(x, u, r), color: rgb(trim), tall: 3.6, bevel: 1.2, skin: 0.2, shine: 0.6, cast: 2 },
];

// ================================================================== casas

// En cuatro de estas queda pared libre a propósito: ahí van las carteleras.
/** Los docks: ladrillo, arcos en fila, balcones de fierro y el guinche del último piso. */
function docks() {
  const W = 262;
  const arcos = [34, 131, 228];
  return casa(W, '#bd5c3e', FULL, [
    // La viga del guinche, con su roldana.
    { d: join(0, rect(127, 121, 135, 126, 0.6), rod(131, 121, 131, 117, 0.5)), color: hex('#2f6a5a'), tall: 8, bevel: 1, skin: 0.2, cast: 4 },
    { d: blob(131, 116.4, 2.6), color: hex('#3a4152'), tall: 8, bevel: 1.4, skin: 0.1, shine: 0.6 },
    f.sign(89, 173, 73, 86, 'DOCK DE LADRILLO', { bg: '#2f6a5a', fg: '#fff0cc', edge: ORO, cap: 6.6, seed: 7003, out: 3, lit: '#fff0cc' }),
    arcos.map((x, i) => [
      // Arriba, la puerta con balcón.
      { d: join(0, rect(x - 19, 90.4, x + 19, 93, 0.6), ...Array.from({ length: 10 }, (_, k) => rod(x - 18 + k * 4, 92, x - 18 + k * 4, 102, 0.5)), rod(x - 19, 102.4, x + 19, 102.4, 0.9)), color: hex('#2f4a4a'), tall: 5, bevel: 0.7, skin: 0.1, cast: 3 },
      windowAt(x, 92, 24, i === 1 ? 17 : 25, { trim: '#e2c9a4', frame: '#2f6a5a', arch: i === 1 ? 0 : 5, seed: 7005 + i, sill: false }),
      // Abajo, el arco del dock.
      i === 1 ? door(x, 34, 52, '#2f6a5a', { leaves: 2, transom: 8, rise: 9, trim: '#e2c9a4', seed: 7011 }) : windowAt(x, 24, 34, 38, { trim: '#e2c9a4', frame: '#2f6a5a', arch: 9, seed: 7013 + i, bars: { step: 6, color: '#2f4a4a' } }),
    ]),
    wallLamp(102, 60, -1), wallLamp(160, 60, 1),
    molding(0, W, [[66.6, 70, 2.6]], '#e2c9a4', { seed: 7021, cast: 3 }),
    molding(0, W, [[126, 130, 3.4], [122.6, 126.4, 1.8]], '#e2c9a4', { seed: 7023, cast: 4 }),
    { d: join(0, ...[82, 180].map((x) => rect(x - 3, -2, x + 3, 123, 0.6))), ...{ color: painted('#a84a30', 7025), tall: 1.4, bevel: 1, skin: 0.5, cast: 1.6 }, soft: true },
    plinth(0, W, 13, '#a59c8e', { seed: 7027 }),
    brickWall(0, W, FULL, { seed: 7029, colors: LADRILLO }),
  ], { lamps: [{ x: 93, up: 57, r: 38, k: 1 }, { x: 169, up: 57, r: 38, k: 1 }] });
}

/** La grúa del puerto: el pórtico amarillo, la cabina y un cajón colgando del gancho. */
function grua() {
  const W = 256;
  const AMA = '#f2b62e';
  return casa(W, '#9fd0e0', FULL, [
    muelle(W, 11, [18, 206, 240], 7101),
    // El cajón, del cable.
    { d: join(0, rod(210, 128, 210, 86, 0.6), rod(210, 86, 198, 74, 0.6), rod(210, 86, 222, 74, 0.6)), color: hex('#3a3642'), tall: 7, bevel: 0.5, skin: 0 },
    { d: blob(210, 87, 3.4), color: hex(ROJO), tall: 8, bevel: 1.4, skin: 0.2 },
    { d: join(0, rect(195, 52, 225, 55, 0.4), rect(195, 71, 225, 74, 0.4), rect(195, 52, 198, 74, 0.4), rect(222, 52, 225, 74, 0.4), rod(198, 55, 222, 71, 1.3)), color: wood('#e0b070', 7105), tall: 7.4, bevel: 0.9, skin: 0.4, cast: 2 },
    listones(196, 53, 224, 73, '#c98d4e', 7107, { step: 5, tall: 6 }),
    // La cabina.
    { d: join(0, rect(69, 78, 81, 92, 1), rect(84, 78, 94, 92, 1)), color: (x, y) => mixColor(hex('#5f9ab8'), hex('#dff4f8'), smooth(0.2, 0.05, Math.abs((((x + H - y) / 22) % 1) - 0.5))), tall: 8, bevel: 0.6, skin: 0, shine: 0.8, lit: hex('#ffe09a') },
    { d: join(0, rect(60, 98, 100, 102, 1.2)), color: painted(darker(AMA, 0.2), 7109, { damp: 0 }), tall: 8, bevel: 1.2, skin: 0.4, cast: 3 },
    { d: rect(63, 68, 97, 99, 2), color: painted(AMA, 7111, { damp: 0.1 }), tall: 7, bevel: 1.8, skin: 0.5, shine: 0.3, cast: 5 },
    { d: rect(36, 70, 64, 90, 1.6), color: painted('#d8432f', 7113, { damp: 0.1 }), tall: 6, bevel: 1.6, skin: 0.5, shine: 0.3, cast: 4 },
    // La pluma y el pórtico.
    celosia(88, 100, 212, 130, 4.4, 15, AMA, 7115, 6),
    { d: join(0, rod(70, 100, 80, 134, 1.3), rod(80, 134, 150, 116, 0.7), rod(90, 101, 80, 134, 1.1)), color: hex('#8a6a2a'), tall: 5, bevel: 0.7, skin: 0.1 },
    { d: join(0, rect(36, 58, 128, 67, 1)), color: painted(darker(AMA, 0.08), 7117, { damp: 0 }), tall: 6.4, bevel: 1.6, skin: 0.5, cast: 5 },
    f.sign(50, 114, 58, 67, 'GRÚA 7', { bg: '#2b3446', fg: '#ffd76a', cap: 5.6, seed: 7119, out: 7.4 }),
    celosia(42, 11, 48, 59, 4, 7, AMA, 7121, 5.6), celosia(122, 11, 116, 59, 4, 7, AMA, 7123, 5.6),
    { d: join(0, rect(32, 8, 54, 14, 2), rect(110, 8, 132, 14, 2)), color: hex('#3a4152'), tall: 9, bevel: 2, skin: 0.3, cast: 3 },
    gaviota(150, 118, 0.8, 1),
    velero(166, 24, 0.5, 1, '#ffffff', '#2f7ab0', '#fff8e8', 7127),
    dique(W, 34, 7129),
  ]);
}

/** El puente giratorio: fierro celeste, los faroles prendidos y el agua que pasa por abajo. */
function puente() {
  const W = 264;
  const CEL = '#4f9fb8';
  return casa(W, '#9fd0e0', 116, [
    muelle(W, 9, [16, 248], 7201),
    // La baranda y la calzada.
    { d: join(0, rod(0, 58, W, 58, 1), ...Array.from({ length: 34 }, (_, i) => rod(i * 8, 44, i * 8, 58, 0.55))), color: hex('#fff6e0'), tall: 7, bevel: 0.8, skin: 0.1, cast: 1.6 },
    { d: rect(-2, 37, W + 2, 45, 0.8), color: painted(CEL, 7203, { damp: 0 }), tall: 7, bevel: 1.6, skin: 0.5, cast: 7 },
    { d: join(0, ...Array.from({ length: 21 }, (_, i) => blob(8 + i * 12.4, 41, 1))), color: lighter(CEL, 0.5), tall: 8, bevel: 0.7, skin: 0 },
    // Los arcos de celosía, uno a cada lado de la torre.
    [[4, 118], [146, 260]].map(([a, b], i) => {
      const at = (t) => [lerp(a, b, t), 45 + 44 * Math.sin(Math.PI * t)];
      return { d: join(0, ...Array.from({ length: 12 }, (_, k) => rod(...at(k / 12), ...at((k + 1) / 12), 2)), ...Array.from({ length: 9 }, (_, k) => { const [x, u] = at((k + 1) / 10); return rod(x, 45, x, u, 0.9); }), ...Array.from({ length: 8 }, (_, k) => { const t = (k + 1) / 10; const [x, u] = at(t + (k < 4 ? 0.1 : 0)); return rod(at(t + (k < 4 ? 0 : 0.1))[0], 45, x, u, 0.7); })), color: painted(CEL, 7207 + i, { damp: 0 }), tall: 5, bevel: 1.3, skin: 0.4, shine: 0.3, cast: 4 };
    }),
    // La casilla del que hace girar el puente.
    { d: join(0, rod(132, 108, 132, 116, 0.8)), color: hex('#3a3642'), tall: 5, bevel: 0.6, skin: 0 },
    { d: pts([112, 96], [152, 96], [132, 110]), color: painted(ROJO, 7211, { damp: 0 }), tall: 8, bevel: 1.8, skin: 0.6, cast: 5 },
    { d: join(0, rect(119, 74, 130, 90, 0.8), rect(134, 74, 145, 90, 0.8)), color: (x, y) => mixColor(hex('#5f9ab8'), hex('#dff4f8'), smooth(0.2, 0.05, Math.abs((((x + H - y) / 24) % 1) - 0.5))), tall: 8, bevel: 0.6, skin: 0, shine: 0.8, lit: hex('#ffe09a') },
    { d: rect(115, 45, 149, 97, 1.4), color: painted(CREMA, 7213, { damp: 0.1 }), tall: 7, bevel: 1.6, skin: 0.5, cast: 5 },
    [28, 92, 172, 236].map((x) => [
      { d: blob(x, 79, 4), color: hex('#fff4c8'), tall: 8, bevel: 2.6, skin: 0.1, lit: hex('#ffe6a0') },
      { d: join(0, rod(x, 45, x, 75, 0.9), rect(x - 2.6, 74, x + 2.6, 76, 0.5)), color: hex('#2f4a5a'), tall: 7.6, bevel: 0.8, skin: 0.1 },
    ]),
    // El pilar redondo donde gira.
    { d: rect(110, 9, 154, 38, 2), color: painted('#c2b59a', 7217, { damp: 0.4 }), h: (x) => 5 * Math.sqrt(Math.max(0, 1 - ((x - 132) / 23) ** 2)), skin: 0.7, cast: 5 },
    velero(52, 16, 0.42, -1, '#ffffff', ROJO, '#fff8e8', 7219).filter((_, i) => i > 3),
    { d: join(1, pts([190, 21], [232, 21], [226, 13], [196, 13])), color: painted('#f2b62e', 7221), tall: 3, bevel: 2, skin: 0.4, cast: 2 },
    dique(W, 27, 7223),
  ], { lamps: [28, 92, 172, 236].map((x) => ({ x, up: 79, r: 30, k: 0.9 })) });
}

/** La amarra de los veleros, con la gaviota que cuida. */
function marina() {
  const W = 258;
  return casa(W, '#9fd0e0', 112, [
    muelle(W, 12, [30, 128, 226], 7301),
    gaviota(128, 23, 1.05, -1),
    soga(30, 20, 56, 26, 5), soga(128, 20, 150, 27, 5), soga(226, 20, 212, 27, 3),
    velero(52, 25, 1.14, 1, '#24476e', '#f2b62e', '#fff8e8', 7303),
    velero(134, 27, 1.02, -1, '#ffffff', '#d8432f', '#ffe9c4', 7307),
    velero(210, 25, 1.18, 1, '#2f8a7a', '#ffffff', '#ffffff', 7311),
    dique(W, 36, 7315),
  ]);
}

/** La torre de vidrio: recepción con sillones y plantas, y para arriba, puro reflejo. */
function torre() {
  const W = 246;
  return casa(W, '#7fb4c4', FULL, [
    f.sign(82, 164, 70, 82, 'TORRE DEL RÍO', { bg: '#f4f7f7', fg: '#2f5f74', cap: 7, seed: 7401, out: 6, lit: '#ffffff' }),
    { d: rect(64, 64, 182, 70, 1), color: painted('#eef2f0', 7403, { damp: 0 }), tall: 7, bevel: 1.6, skin: 0.3, cast: 8 },
    // La puerta giratoria.
    { d: join(0, rect(108, 0, 111, 62, 0.6), rect(135, 0, 138, 62, 0.6), rect(121.6, 0, 124.4, 62, 0.6), rect(108, 59, 138, 63, 0.6)), color: hex('#c3ccd2'), tall: 5, bevel: 0.9, skin: 0.1, shine: 0.7, cast: 2 },
    { d: rect(109, 0, 137, 61, 0.6), color: (x, y) => mixColor(hex('#7fb0c0'), hex('#f0fafa'), smooth(0.16, 0.04, Math.abs((((x + (H - y) * 0.6) / 40) % 1) - 0.5))), h: (x) => 1 + 2 * Math.sqrt(Math.max(0, 1 - ((x - 123) / 15) ** 2)), skin: 0.1, shine: 0.7, lit: hex('#ffe3a4') },
    // La recepción.
    f.display(10, 104, 9, 62, adentro(
      { d: join(2, rect(24, 12, 70, 22, 3), rect(24, 20, 70, 31, 3), rect(20, 12, 27, 26, 3), rect(67, 12, 74, 26, 3)), color: hex('#e8703a'), tall: 4, bevel: 3, skin: 0.6, cast: 3 },
      bush(88, 24, 8, 10, 7405, { leaves: 16, size: 4 }), { d: pts([82, 21], [94, 21], [92, 11.4], [84, 11.4]), color: hex('#ffffff'), tall: 4, bevel: 1.4, skin: 0.3 },
      c.painting(30, 38, 64, 56, (u, v) => (v < 0.4 + 0.12 * Math.sin(u * 9) ? hex('#3f93b4') : Math.hypot(u - 0.7, v - 0.72) < 0.12 ? hex('#ffd45a') : hex('#f7c9a4')), '#dfe5ea'),
    ), { frame: '#c3ccd2', back: '#f2e6cf', panes: 2, seed: 7407 }),
    pot(153, 7409, { kind: 'lengua', size: 1.2, color: '#ffffff' }), pot(230, 7411, { kind: 'lengua', size: 1.2, color: '#ffffff' }),
    { d: rect(142, -3, W, 63, 0.4), color: painted('#e6e2d8', 7413, { damp: 0.1 }), tall: 0.8, bevel: 0.8, skin: 0.4, soft: true },
    vidrios(2, W - 2, 84, FULL, 9, 3, '#5fa4bc', 7415).map((p) => ({ ...p, soft: true })),
    wall(0, W, FULL, '#dfe8ea', { seed: 7417 }),
  ]);
}

/** El barco museo: el casco negro y blanco, los ojos de buey, los palos y la planchada. */
function barcoMuseo() {
  const W = 266;
  const palos = [66, 140, 208];
  return casa(W, '#9fd0e0', FULL, [
    muelle(W, 10, [12, 252], 7501),
    // La planchada, para subir.
    { d: join(0, rod(146, 24, 190, 70, 0.7), ...[0, 0.25, 0.5, 0.75, 1].map((t) => rod(lerp(146, 190, t), lerp(10, 57, t), lerp(146, 190, t), lerp(24, 70, t), 0.7))), color: hex('#fff6e0'), tall: 9.6, bevel: 0.6, skin: 0.1 },
    { d: pts([140, 9], [148, 9], [194, 56], [186, 58]), color: wood('#d9a868', 7503, { across: true }), tall: 9, bevel: 1.2, skin: 0.5, cast: 4 },
    soga(12, 18, 26, 50, 4), soga(252, 18, 240, 52, 4),
    f.sign(64, 132, 41, 51, 'MUSEO LA GAVIOTA', { bg: '#24476e', fg: '#ffe9b0', edge: ORO, cap: 5.4, seed: 7505, out: 9, lit: '#ffe9b0' }),
    [44, 64, 84, 104, 124, 206, 226].map((x) => ojoDeBuey(x, 32, 4.4).map((p) => ({ ...p, tall: p.tall + 5 }))),
    salvavidas(212, 62, 6, ROJO, 9), salvavidas(50, 62, 6, ROJO, 9),
    // La borda y el casco.
    { d: join(0, rod(18, 69, 252, 69, 0.9), ...Array.from({ length: 24 }, (_, i) => rod(20 + i * 10, 56, 20 + i * 10, 69, 0.6))), color: hex('#fff6e0'), tall: 7.6, bevel: 0.7, skin: 0.1 },
    { d: pts([8, 58], [260, 60], [259, 54.6], [11, 52.6]), color: hex(ORO), tall: 8.2, bevel: 1, skin: 0.2, shine: 0.5 },
    { d: join(2, pts([8, 56], [260, 58], [238, 6], [34, 6])), color: (x, y) => { const k = H - y; return k > 37 ? painted('#ffffff', 7509, { damp: 0 })(x, y) : k > 25 ? painted('#fff3dc', 7510, { damp: 0 })(x, y) : k > 14 ? painted('#2b3a52', 7511, { damp: 0 })(x, y) : hex('#c23f34'); }, tall: 6.4, bevel: 5, skin: 0.6, shine: 0.3, cast: 6 },
    // La cabina de mando y la chimenea.
    [98, 112, 126].map((x) => ({ d: rect(x - 5, 73, x + 5, 82, 1), color: hex('#6fb0c8'), tall: 5.4, bevel: 0.6, skin: 0, shine: 0.7, lit: hex('#ffdc94') })),
    { d: rect(88, 56, 136, 87, 1.6), color: painted('#fffaf0', 7513, { damp: 0 }), tall: 4.4, bevel: 1.6, skin: 0.4, cast: 4 },
    { d: rect(84, 86, 140, 90, 1), color: painted('#c98d4e', 7515, { damp: 0 }), tall: 5.6, bevel: 1.2, skin: 0.4, cast: 3 },
    // Los palos, las vergas con las velas recogidas, y los banderines.
    palos.map((x, i) => [
      [98, 118].map((u) => ({ d: join(1, ...[-24, -12, 0, 12, 24].map((d) => blob(x + d * (u > 110 ? 0.72 : 0.95), u - 1.6, 7 * (u > 110 ? 0.8 : 1), 3))), color: painted('#fff3da', 7521 + i, { damp: 0 }), tall: 4.4, bevel: 2, skin: 0.8, cast: 2 })),
      { d: join(0, rod(x, 58, x, 138, 1.8), rod(x - 30, 101, x + 30, 101, 1.1), rod(x - 23, 121, x + 23, 121, 1)), color: wood('#c98d4e', 7525 + i), tall: 3.6, bevel: 1.2, skin: 0.3, cast: 2 },
    ]),
    [[20, 60, 66, 132], [66, 132, 140, 132], [140, 132, 208, 132], [208, 132, 254, 62]].map(([a, b, x, u], k) => [
      soga(a, b, x, u, b === u ? 9 : 0, '#6a5644', 0.45, 2.6),
      Array.from({ length: 5 }, (_, i) => { const t = (i + 0.7) / 6; const [px, pu] = [lerp(a, x, t), lerp(b, u, t) - (b === u ? 36 * t * (1 - t) : 0)]; return { d: pts([px - 3.4, pu], [px + 3.4, pu], [px, pu - 7.6]), color: hex(['#d8432f', '#f2b62e', '#3f8fc0', '#ffffff', '#3f9a6a'][(i + k) % 5]), tall: 3, bevel: 0.6, skin: 0.3 }; }),
    ]),
    dique(W, 24, 7531, false),
  ]);
}

/** El hotel del dique: ladrillo claro, toldos colorados y un botes salvavidas por escudo. */
function hotel() {
  const W = 250;
  const TOLDO = ['#c9302f', '#c9302f'];
  return casa(W, '#e6b48a', FULL, [
    f.sign(76, 174, 74, 87, 'HOTEL DEL DIQUE', { bg: '#7a1f2c', fg: '#ffe6b0', edge: ORO, cap: 7.4, seed: 7601, out: 4, lit: '#ffe6b0' }),
    { d: rect(94, 60, 156, 70, 1.4), color: (x) => mixColor(hex('#c9302f'), hex('#9a1f28'), 0.5 + 0.5 * Math.sin(x * 0.5)), tall: 9, bevel: 2, skin: 0.4, cast: 9 },
    { d: join(0, ...Array.from({ length: 16 }, (_, i) => blob(96 + i * 3.9, 59.4, 1.5))), color: hex(ORO), tall: 9, bevel: 1, skin: 0.2, shine: 0.5 },
    door(125, 42, 50, '#7a1f2c', { leaves: 2, transom: 8, rise: 7, trim: '#fff3dc', seed: 7603 }),
    [98, 152].map((x) => [pot(x, 7605 + x, { kind: 'mata', size: 0.8, color: '#ffffff' })]),
    [26, 224].map((x, i) => [
      f.awning(x - 19, x + 19, 58, 70, TOLDO, { seed: 7609 + i }),
      flowerBox(x, 22, 32, 7613 + i),
      windowAt(x, 24, 30, 36, { trim: '#fff3dc', frame: '#7a1f2c', lace: true, seed: 7611 + i }),
    ]),
    [26, 74, 125, 176, 224].map((x, i) => [
      windowAt(x, 97, 20, 23, { trim: '#fff3dc', frame: '#7a1f2c', seed: 7621 + i, sill: true }),
    ]),
    f.flag(226, 90, ['#3f8fc0', '#ffffff', '#d8432f'], { seed: 7631, w: 18, h: 12 }).map((p) => ({ ...p })),
    molding(0, W, [[89, 92.6, 3]], '#fff3dc', { seed: 7633, cast: 3 }),
    f.cornice(0, W, 124, '#fff3dc', { seed: 7635 }),
    plinth(0, W, 14, '#a8927c', { seed: 7637 }),
    brickWall(0, W, FULL, { seed: 7639, colors: ['#e2ab80', '#ecbd95', '#d89c72'], mortar: '#f4e2c8' }),
  ]);
}

/** El mirador de la reserva: las cortaderas, la laguna con patos y la torrecita de madera. */
function mirador() {
  const W = 250;
  const cortadera = (x, u, s, seed) => [
...Array.from({ length: 6 }, (_, i) => {
      const k = (i - 2.5) * 0.17 + 0.08 * (hash(i, 1, seed) - 0.5);
      const l = 34 + 12 * hash(i, 3, seed);
      const at = (d) => [x + Math.sin(k) * d * s, u + Math.cos(k) * d * s];
      // La pluma: hebras cortas que se abren a los dos lados del tallo.
      const hebras = Array.from({ length: 22 }, (_, j) => { const t = j / 21; const a = k + (j % 2 ? 1 : -1) * 0.5; const q = at(l + t * 23); const w = (6.4 * Math.sin(Math.PI * (0.16 + 0.8 * t)) + 1) * s; return rod(...q, q[0] + Math.sin(a) * w, q[1] + Math.cos(a) * w, 1.05 * s); });
      return [
        { d: join(0.5, rod(...at(l), ...at(l + 25), 1.2 * s), ...hebras), color: painted(i % 2 ? '#fff4dc' : '#f7e2bc', seed + i, { damp: 0 }), tall: 7 + (i % 2), bevel: 1.2, skin: 0.9, cast: 2 },
        { d: rod(...at(6), ...at(l + 2), 0.6 * s), color: hex('#b9b46a'), tall: 5, bevel: 0.5, skin: 0.2 },
      ];
    }).flat(),
    { d: join(0, ...Array.from({ length: 19 }, (_, i) => { const a = (i - 9) * 0.13; const l = (24 + 12 * hash(i, 2, seed)) * s; return pts([x + (i - 9) * 0.6 * s - 1.2, u], [x + (i - 9) * 0.6 * s + 1.2, u], [x + Math.sin(a) * l * 1.2, u + Math.cos(a) * l]); })), color: (px, y) => mixColor(hex('#5f8f3f'), hex('#a4c465'), clamp((H - y - u) / (34 * s))), tall: 6, bevel: 0.8, skin: 0.7, cast: 2.4 },
  ];
  const pato = (x, u, s, dir) => [
    { d: blob(x + 7.4 * s * dir, u + 8.4 * s, 0.6 * s), color: hex('#241c20'), tall: 4, bevel: 0.4, skin: 0 },
    { d: blob(x + 11 * s * dir, u + 7 * s, 2.4 * s, 1 * s), color: hex('#f2a22e'), tall: 3.4, bevel: 0.7, skin: 0.1 },
    { d: blob(x + 7 * s * dir, u + 7.8 * s, 3 * s), color: hex('#2f7a5a'), tall: 3, bevel: 1.8, skin: 0.3 },
    { d: join(1.4 * s, blob(x, u + 2.6 * s, 7.6 * s, 3.8 * s), pts([x - 6 * s * dir, u + 5 * s], [x - 11 * s * dir, u + 7 * s], [x - 6 * s * dir, u + 1 * s])), color: hex('#e8dcc4'), tall: 2.4, bevel: 2, skin: 0.5, cast: 1.6 },
  ];
  return casa(W, '#a8d4dc', 124, [
    f.sign(12, 82, 34, 46, 'RESERVA DEL RÍO', { bg: '#3f6a3a', fg: '#fff1cf', cap: 5.6, seed: 7701, out: 8 }),
    { d: join(0, rod(24, 0, 24, 35, 1.8), rod(70, 0, 70, 35, 1.8)), color: wood('#a8754a', 7703), tall: 7, bevel: 1.4, skin: 0.5, cast: 3 },
    cortadera(108, 1, 0.94, 7705), cortadera(238, 1, 1.02, 7711),
    // La torrecita, con su largavista.
    { d: pts([142, 107], [214, 107], [178, 124]), color: wood('#7fa04a', 7717, { across: true }), tall: 8, bevel: 1.8, skin: 1, cast: 6 },
    { d: join(0.4, rod(168, 86, 186, 90, 2.4), rod(186, 90, 189, 90.6, 3)), color: hex('#3a4152'), tall: 7.6, bevel: 1.4, skin: 0.2, shine: 0.6 },
    { d: join(0, rod(176, 68, 176, 87, 0.9)), color: hex('#3a4152'), tall: 7, bevel: 0.8, skin: 0.1 },
    { d: join(0, rod(148, 80, 208, 80, 1.3), rod(148, 73, 208, 73, 1), ...[148, 208].map((x) => rod(x, 0, x, 108, 2)), rod(150, 6, 206, 62, 1.3), rod(206, 6, 150, 62, 1.3)), color: wood('#b9854e', 7719), tall: 6, bevel: 1.4, skin: 0.6, cast: 3 },
    tabla(142, 63, 214, 68.4, '#c98d4e', 7721, { tall: 7, cast: 5 }),
    // El pastito de la orilla, la laguna y los patos.
    { d: within((x, y) => 9 + 2.6 * Math.sin(x / 17) - (H - y), [0, Y(13), W, Y(-3)]), color: painted('#86b552', 7723, { damp: 0 }), tall: 4, bevel: 1.6, skin: 1.4, cast: 3 },
    pato(46, 17, 1, 1), pato(128, 20, 0.8, -1), pato(196, 16, 0.9, 1),
    { d: rect(-2, -3, W + 2, 32, 0.4), color: (x, y) => mixColor(mixColor(hex('#4f9fae'), hex('#9ad2d2'), clamp((H - y) / 32)), hex('#e2f6ee'), 0.6 * smooth(0.88, 0.98, Math.sin(x * 0.13 + (H - y) * 0.9 + 4 * fbm(x, y * 2, 24, 2, 7725)))), tall: 0.6, bevel: 0.5, skin: 0.5, shine: 0.5 },
    { d: within((x, y) => 44 + 5 * Math.sin(x / 13) + 4 * Math.sin(x / 31 + 2) - (H - y), [0, Y(54), W, Y(28)]), color: painted('#6f9f58', 7727, { damp: 0 }), tall: 0.8, bevel: 2, skin: 1.6 },
  ]);
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [MARINO, '#ffffff'], front: MARINO };

/** Barquitos adentro de botellas. */
const botella = (vela, casco) => (x, u) => ({
  w: 33,
  parts: [
    { d: rect(x + 28, u + 4.6, x + 32, u + 8.6, 0.8), color: hex('#c98d4e'), tall: 5, bevel: 1, skin: 0.4 },
    { d: pts([x + 10, u + 5.4], [x + 10, u + 11.6], [x + 5.4, u + 5.4]), color: hex(vela), tall: 5, bevel: 0.6, skin: 0.1 },
    { d: pts([x + 11.4, u + 5.4], [x + 11.4, u + 12], [x + 17, u + 5.4]), color: hex(vela), tall: 5, bevel: 0.6, skin: 0.1 },
    { d: pts([x + 4.6, u + 5], [x + 18, u + 5], [x + 15.4, u + 2.6], [x + 7, u + 2.6]), color: hex(casco), tall: 5.4, bevel: 0.8, skin: 0.2 },
    { d: join(1.6, rect(x + 0.6, u, x + 22, u + 13, 4), rect(x + 20, u + 4, x + 30, u + 9.2, 1)), color: (px, y) => ((H - y) - u < 3 ? hex('#5fb0c8') : mixColor(hex('#cfeee8'), hex('#ffffff'), smooth(8, 11.4, H - y - u))), tall: 3, bevel: 2.4, skin: 0.1, shine: 0.8, cast: 2 },
  ],
});
const modelismo = () => local({
  ...BASE, w: 196, wall: '#5f9fc0', seed: 7800, name: 'BARCOS EN BOTELLA', board: { bg: '#fff8ea', fg: MARINO, edge: ORO, cap: 8 }, back: '#f4e2bc', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 3, u0 + 44, [botella('#ffffff', '#d8432f'), botella('#ffd76a', '#24476e')], 7801, 4), c.board(x0, x1, u0 + 44, '#a8693a'),
    c.row(x0 + 8, x1 - 3, u0 + 24, [botella('#ff9a8a', '#2f8a7a'), botella('#ffffff', '#8a5fae')], 7803, 7), c.board(x0, x1, u0 + 24, '#a8693a'),
    velero(x0 + 24, u0 + 6, 0.19, 1, '#ffffff', ROJO, '#ffffff', 7805), 
    timon(lerp(x0, x1, 0.52), u0 + 10, 7), c.row(lerp(x0, x1, 0.68), x1 - 2, u0 + 1, [botella('#ffffff', '#f2b62e')], 7807, 2),
  ),
});

/** Sushi: piezas gigantes de goma en la vidriera, como en las de verdad. */
const sushi = () => local({
  ...BASE, w: 206, wall: '#3f4a5e', seed: 7820, name: 'SUSHI DEL DIQUE', board: { bg: '#fff8ea', fg: '#c9302f', edge: '#c9302f', cap: 8.8, lit: '#ffffff' }, stripes: ['#c9302f', '#fff8ea'], front: '#2a2f3c', back: '#f7dfb8', lit: '#ffd9a0', panes: 1, side: 'left',
  above: [lamparas(12, 194, 124, 14, 2)],
  goods: (x0, x1, u0) => {
    const roll = (color) => (x, u) => ({ w: 18, parts: [
      { d: blob(x + 8, u + 8, 3), color: hex(color), tall: 5, bevel: 1.4, skin: 0.4, shine: 0.4 },
      { d: blob(x + 8, u + 8, 6.4), color: (px, y) => mixColor(hex('#ffffff'), hex('#e6e2d4'), smooth(0.1, 0.4, fbm(px, y, 1.6, 2, 7823))), tall: 4, bevel: 1.4, skin: 0.9 },
      { d: blob(x + 8, u + 8, 7.8), color: hex('#24483a'), tall: 3.6, bevel: 1, skin: 0.4, cast: 2 }] });
    const niguiri = (color) => (x, u) => ({ w: 26, parts: [
      { d: join(2, blob(x + 11.6, u + 9, 11, 4.4)), color: (px, y) => (Math.sin((px + (H - y) * 0.6) * 1.05) > 0.62 ? lighter(color, 0.55) : rgb(color)), tall: 4.6, bevel: 2.4, skin: 0.3, shine: 0.6 },
      { d: rect(x + 1.6, u + 0.6, x + 21.6, u + 9, 4), color: hex('#ffffff'), tall: 3.6, bevel: 2.6, skin: 1, cast: 2 }] });
    const tablita = (u) => [c.board(x0 + 2, x1 - 2, u, '#c98d4e')];
    return adentro(
      c.row(x0 + 5, x1 - 3, u0 + 41, [roll('#ff8a5a'), roll('#8fc75a'), roll('#ffd23f')], 7825, 3), tablita(u0 + 41),
      c.row(x0 + 5, x1 - 3, u0 + 22, [niguiri('#ff8a5a'), niguiri('#e8566a')], 7827, 4), tablita(u0 + 22),
      c.row(x0 + 5, x1 - 3, u0 + 1.4, [roll('#e8566a'), roll('#ff8a5a'), niguiri('#ffb05a')], 7829, 3),
    );
  },
});

const patin = (x, u, s, color) => [
  { d: join(0, ...[0, 1, 2, 3].map((i) => blob(x + (2 + i * 4.6) * s, u + 2.2 * s, 2.2 * s))), color: (px) => (Math.floor(px) % 2 ? hex('#ffd23f') : hex('#ffb52e')), tall: 5, bevel: 1.4, skin: 0.2, shine: 0.4 },
  { d: rect(x, u + 3.6 * s, x + 18 * s, u + 6 * s, 0.6), color: hex('#3a4152'), tall: 5.4, bevel: 0.8, skin: 0.1 },
  { d: join(0, ...[0, 1, 2].map((i) => rod(x + 3 * s, u + (13 + i * 3.4) * s, x + 9 * s, u + (13 + i * 3.4) * s, 0.7 * s))), color: hex('#ffffff'), tall: 5, bevel: 0.6, skin: 0 },
  { d: join(2 * s, rect(x + 0.6 * s, u + 6 * s, x + 10 * s, u + 23 * s, 2 * s), blob(x + 12 * s, u + 8.6 * s, 6 * s, 3.4 * s)), color: hex(color), tall: 4, bevel: 2.4, skin: 0.4, shine: 0.4, cast: 2.4 },
];
const casco = (color) => (x, u) => ({ w: 17, parts: [
  { d: join(0, ...[0, 1, 2].map((i) => rod(x + 4 + i * 3.4, u + 5, x + 5 + i * 2.4, u + 9.4, 0.8))), color: darker(color, 0.55), tall: 4.6, bevel: 0.5, skin: 0 },
  { d: both(blob(x + 7.6, u + 2, 7.6, 9.6), rect(x - 1, u + 1.4, x + 17, u + 14, 0.6)), color: hex(color), tall: 4, bevel: 2.6, skin: 0.3, shine: 0.6, cast: 2 }] });
const rollers = () => local({
  ...BASE, w: 212, wall: '#f2c84a', seed: 7840, name: 'BICIS Y ROLLERS', board: { bg: '#e8436a', fg: '#ffffff', edge: '#ffffff', cap: 9 }, stripes: ['#e8436a', '#ffffff'], front: '#2f6f8a', back: '#e4f2ee', panes: 1,
  above: molding(0, 212, [[119.5, 124, 2.4]], '#ffffff', { seed: 7841, cast: 4 }),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 40, [casco('#e8436a'), casco('#3f9fc0'), casco('#8fc75a'), casco('#ffffff')], 7843, 4), c.board(x0, x1, u0 + 40, '#c98d4e'),
    patin(x0 + 5, u0 + 1, 1.05, '#e8436a'), patin(x0 + 31, u0 + 1, 1.05, '#3f9fc0'),
    bici(x0 + 98, u0 + 1, { color: '#2f8a7a', s: 0.92, seed: 7845 }),
  ),
});

const gimnasio = () => local({
  ...BASE, w: 194, wall: '#6fc4b4', seed: 7860, name: 'GIMNASIO', board: { bg: '#2b3446', fg: '#d6f25a', edge: null, cap: 10.4, lit: '#e6ff8a' }, stripes: null, front: '#2b3446', back: '#f0eee6', panes: 2, side: 'left',
  above: molding(0, 194, [[119.5, 124, 2.4]], '#ffffff', { seed: 7861, cast: 4 }),
  goods: (x0, x1, u0) => {
    const pesa = (x, u, s, color) => [metal(rect(x - 8 * s, u - 1 * s, x + 8 * s, u + 1 * s, 0.5)), { d: join(0, ...[-1, 1].flatMap((k) => [rect(x + k * 8 * s - 2 * s, u - 5.4 * s, x + k * 8 * s + 2 * s, u + 5.4 * s, 1), rect(x + k * 11.6 * s - 1.4 * s, u - 3.6 * s, x + k * 11.6 * s + 1.4 * s, u + 3.6 * s, 0.8)])), color: hex(color), tall: 5, bevel: 1.2, skin: 0.3, shine: 0.3, cast: 2 }];
    const m = lerp(x0, x1, 0.3);
    const b = lerp(x0, x1, 0.76);
    return adentro(
      // La bolsa de boxeo.
      { d: rect(b - 8, u0 + 14, b + 8, u0 + 48, 4), color: (px, y) => (Math.abs(H - y - u0 - 31) < 4 ? hex('#ffffff') : hex('#d8432f')), h: (px) => 2 + 4 * Math.sqrt(Math.max(0, 1 - ((px - b) / 8.4) ** 2)), skin: 0.4, shine: 0.4, cast: 4 },
      { d: join(0, rod(b - 6, u0 + 48, b, u0 + 58, 0.6), rod(b + 6, u0 + 48, b, u0 + 58, 0.6), rod(b, u0 + 58, b, u0 + 66, 0.7)), color: hex('#6f7480'), tall: 3, bevel: 0.5, skin: 0 },
      // Las mancuernas y las pelotas.
      pesa(m, u0 + 52, 1, '#e8436a'), pesa(m, u0 + 38, 1.1, '#3f9fc0'), pesa(m, u0 + 24, 1.2, '#f2a22e'),
      [45, 30.4, 15].map((d) => c.board(x0 + 2, x0 + (x1 - x0) * 0.55, u0 + d, '#6f7480')),
      c.beachBall(m - 11, u0 + 8, 7, ['#d6f25a', '#ffffff']), c.beachBall(m + 8, u0 + 7, 6, ['#8a6fd0', '#ffffff']),
    );
  },
});

const lentes = (color, vidrio, forma = 0) => (x, u) => ({ w: 26, parts: [
  { d: join(0, ...[6, 18].map((d) => (forma ? rect(x + d - 4, u + 1.6, x + d + 4, u + 8.6, 1.4) : blob(x + d, u + 5, 4.3)))), color: (px, y) => mixColor(rgb(vidrio), hex('#ffffff'), 0.7 * smooth(0.14, 0.02, Math.abs((((px + H - y) / 13) % 1) - 0.5))), tall: 4.4, bevel: 0.6, skin: 0, shine: 0.8 },
  { d: join(0, ...[6, 18].map((d) => (forma ? rect(x + d - 5.6, u, x + d + 5.6, u + 10.2, 2) : blob(x + d, u + 5, 5.7))), rod(x + 11, u + 6.6, x + 13, u + 6.6, 0.9)), color: hex(color), tall: 4, bevel: 1, skin: 0.2, shine: 0.5, cast: 2 }] });
const optica = () => local({
  ...BASE, w: 184, wall: '#f28a6a', seed: 7880, name: 'ANTEOJOS DE SOL', board: { bg: '#ffd84f', fg: '#5a2f6a', edge: '#5a2f6a', cap: 8.4 }, stripes: ['#ffd84f', '#ffffff'], front: '#5a2f6a', back: '#fff0dc', panes: 2,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 3, u0 + 49, [lentes('#e8436a', '#5a3a6a'), lentes('#2b2830', '#4a6a7a', 1)], 7881, 3), c.board(x0, x1, u0 + 49, '#ffffff'),
    c.row(x0 + 3, x1 - 3, u0 + 33, [lentes('#3f9fc0', '#2f4a6a', 1), lentes('#ffb52e', '#7a4a3a')], 7883, 3), c.board(x0, x1, u0 + 33, '#ffffff'),
    c.row(x0 + 3, x1 - 3, u0 + 17, [lentes('#8fc75a', '#2f5a4a'), lentes('#ffffff', '#5a3a6a', 1)], 7885, 3), c.board(x0, x1, u0 + 17, '#ffffff'),
    c.row(x0 + 3, x1 - 3, u0 + 1.4, [lentes('#8a5fae', '#3a2a5a', 1), lentes('#d8432f', '#4a2a3a')], 7887, 3),
  ),
});

const mapas = () => local({
  ...BASE, w: 200, wall: '#8fb08a', seed: 7900, name: 'MAPAS Y BRÚJULAS', board: { bg: '#2f4a3a', fg: '#ffe6a8', edge: ORO, cap: 8.4, lit: '#ffe6a8' }, stripes: ['#2f4a3a', '#fff3dc'], front: '#2f4a3a', back: '#e8c890', panes: 1, side: 'left',
  above: f.cornice(0, 200, 122, '#fff3dc', { seed: 7901 }),
  goods: (x0, x1, u0) => {
    const globo = (x, u, r, seed) => [
      { d: blob(x, u, r), color: (px, y) => (fbm(px, y, r * 0.7, 2, seed) > 0.12 ? hex('#8fc06a') : hex('#5fa8d0')), tall: 4.6, bevel: r * 0.7, skin: 0.3, shine: 0.4, cast: 3 },
      { d: join(0, ring(blob(x, u, r + 2.2), blob(x, u, r + 1)), rod(x, u - r - 1, x, u - r - 5, 1), rect(x - 6, u - r - 6.4, x + 6, u - r - 4.4, 0.8)), color: hex(ORO), tall: 3.4, bevel: 0.8, skin: 0.2, shine: 0.6 },
    ];
    const brujula = (x, u, r) => [
      { d: pts([x - r * 0.16, u], [x + r * 0.16, u], [x + r * 0.4, u + r * 0.6]), color: hex(ROJO), tall: 5, bevel: 0.4, skin: 0 },
      { d: pts([x - r * 0.16, u], [x + r * 0.16, u], [x - r * 0.4, u - r * 0.6]), color: hex(MARINO), tall: 5, bevel: 0.4, skin: 0 },
      { d: blob(x, u, r * 0.78), color: hex('#fffaf0'), tall: 4, bevel: 0.5, skin: 0.1, shine: 0.3 },
      { d: join(0, blob(x, u, r), blob(x, u + r, r * 0.24)), color: hex(ORO), tall: 3.6, bevel: 1.2, skin: 0.2, shine: 0.7, cast: 2 },
    ];
    const mapa = (u, v) => (Math.abs(((u * 6) % 1) - 0.5) > 0.47 || Math.abs(((v * 4) % 1) - 0.5) > 0.46 ? hex('#d9bc84') : fbm(u * 40, v * 26, 9, 2, 7903) > 0.08 ? hex('#a8c480') : hex('#f7ecc8'));
    return adentro(
      c.painting(x0 + 6, u0 + 36, x0 + 54, u0 + 58, mapa, '#8a5632'),
      brujula(x0 + 76, u0 + 45, 9), brujula(x1 - 15, u0 + 45, 7.4),
      globo(x0 + 18, u0 + 20, 12, 7905), globo(x1 - 18, u0 + 18, 10.4, 7907),
      // El catalejo, en su trípode.
      { d: join(0.4, rod(x0 + 48, u0 + 20, x0 + 62, u0 + 26, 2.6), rod(x0 + 62, u0 + 26, x0 + 74, u0 + 31, 3.6)), color: (px) => (Math.floor(px / 5) % 3 ? hex('#a8603a') : hex(ORO)), tall: 5, bevel: 2, skin: 0.2, shine: 0.6, cast: 2 },
      { d: join(0, ...[-8, 0, 8].map((d) => rod(x0 + 61, u0 + 24, x0 + 61 + d, u0, 0.9))), color: hex('#8a5632'), tall: 3, bevel: 0.8, skin: 0.2 },
    );
  },
});

const waffle = (dulce, crema) => (x, u) => ({ w: 20, parts: [
  { d: blob(x + 8, u + 13.4, 3), color: hex(dulce), tall: 6, bevel: 1.6, skin: 0.2, shine: 0.6 },
  { d: join(1, blob(x + 4.6, u + 11, 3.4, 2.6), blob(x + 11, u + 11, 3.6, 2.8)), color: hex(crema), tall: 5, bevel: 2, skin: 0.5 },
  { d: rect(x + 0.4, u, x + 16, u + 11, 2.4), color: (px, y) => (((px - x) % 4 + 4) % 4 < 1.4 || ((H - y - u) % 4 + 4) % 4 < 1.4 ? hex('#f2bb62') : hex('#d28f3e')), h: (px, y) => (((px - x) % 4 + 4) % 4 < 1.4 || ((H - y - u) % 4 + 4) % 4 < 1.4 ? 4 : 3), skin: 0.3, cast: 2 }] });
const wafles = () => local({
  ...BASE, w: 188, wall: '#b8a0dc', seed: 7920, name: 'WAFLES', board: { bg: '#fff3dc', fg: '#c2407a', edge: '#c2407a', cap: 11 }, stripes: ['#ff9ac0', '#ffffff'], front: '#c2407a', back: '#fff0d8', panes: 1,
  outside: c.chalkboard(14, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'FRUTILLA'], { w: 23, h: 30 }).map((p) => p),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 42, [waffle('#e8436a', '#ffffff'), waffle('#5a7fd0', '#fff3c4')], 7921, 4), c.board(x0, x1, u0 + 42, '#ffffff'),
    c.row(x0 + 4, x1 - 4, u0 + 21.6, [waffle('#8a3a5a', '#ffd3e0'), waffle('#e8436a', '#ffffff')], 7923, 4), c.board(x0, x1, u0 + 21.6, '#ffffff'),
    c.row(x0 + 16, x1 - 3, u0 + 1.4, [waffle('#f2a22e', '#ffffff'), waffle('#e8436a', '#ffd3e0')], 7925, 4),
  ),
});

// ================================================================== murales

const firme = (p) => ({ ...p, soft: false });
/** La ballena que se perdió y subió por el río, con un barquito arriba del chorro. */
function paredonBallena() {
  const W = 246;
  const top = 94;
  const ola = (u, amp, paso, color, seed) => pintado(within((x, y) => u + amp * Math.abs(Math.sin(x / paso + seed)) - (H - y), [0, Y(u + amp + 1), W, Y(6)]), color, seed);
  return casa(W, '#7fc6da', top, [
    ola(15, 5, 11, '#2f7fa4', 8001),
    pintado(blob(84, 40, 2.4, 3), '#22303f', 8003), pintado(blob(85, 41, 0.9), '#ffffff', 8004),
    pintado(join(0, ...Array.from({ length: 9 }, (_, i) => rod(48 + i * 3.2, 33 - 0.5 * i + 0.22 * i * i * 0.4, 51 + i * 3.2, 32.8 - 0.5 * i + 0.22 * (i + 1) ** 2 * 0.4, 0.8))), '#22405a', 8005),
    pintado(join(0, ...[0, 1, 2, 3].map((i) => rod(54 + i * 9, 27 - i, 66 + i * 10, 18, 0.7))), '#b9d4dc', 8006),
    pintado(both(blob(100, 34, 58, 25), blob(76, 10, 52, 19)), '#eaf4f2', 8007),
    firme(pintado(join(4, blob(100, 34, 60, 27), rod(150, 34, 184, 42, 9), rod(184, 42, 194, 58, 4.4), pts([192, 56], [174, 70], [184, 74], [196, 62]), pts([194, 56], [214, 68], [206, 74], [194, 62])), '#3f6f9a', 8009)),
    // El chorro y el barquito de papel.
    firme(pintado(join(0, pts([84, 84], [116, 84], [110, 76], [90, 76]), pts([93, 84], [107, 84], [100, 92.6])), '#ffffff', 8011)),
    pintado(join(1, rod(100, 58, 100, 73, 2), rod(100, 72, 90, 75, 2.4), rod(100, 72, 110, 75, 2.4), blob(84, 68, 1.6, 2.2), blob(117, 66, 1.6, 2.2), blob(121, 73, 1.2, 1.7)), '#e4f6fa', 8013),
    ola(19, 5, 13, '#57a8c4', 8015),
    [[22, 70, 12], [228, 82, 11], [150, 82, 9]].map(([x, u, r], i) => pintado(join(1, blob(x, u, r, r * 0.42), blob(x + r * 0.4, u + 3, r * 0.5, r * 0.4)), '#f4fbfa', 8017 + i)),
    tabla(-1, top - 1, W + 1, top + 4, '#24607a', 8023, { cast: 4 }),
    plinth(0, W, 8, '#8d8a84', { seed: 8025 }),
    wall(0, W, top, '#8ed0e0', { seed: 8027, rough: 0.8 }),
  ]);
}

/** El faro y las gaviotas, de noche. */
function paredonFaro() {
  const W = 238;
  const top = 94;
  const x = 78;
  const vuela = (a, u, s, seed) => pintado(join(0, rod(a, u, a - 7 * s, u + 4 * s, 1.1 * s), rod(a - 7 * s, u + 4 * s, a - 13 * s, u + 1.6 * s, 0.9 * s), rod(a, u, a + 7 * s, u + 4 * s, 1.1 * s), rod(a + 7 * s, u + 4 * s, a + 13 * s, u + 1.6 * s, 0.9 * s)), '#ffffff', seed);
  return casa(W, '#3a4f86', top, [
    pintado(blob(x, 73, 4.4), '#fff6c4', 8101),
    firme(pintado(join(0, pts([x - 9, 80], [x + 9, 80], [x, 88])), '#d8432f', 8103)),
    pintado(join(0, rect(x - 8, 66, x - 6.4, 80, 0.3), rect(x + 6.4, 66, x + 8, 80, 0.3), rect(x - 11, 63.6, x + 11, 66.6, 0.6)), '#2a2f4a', 8105),
    firme({ ...pintado(pts([x - 9.4, 64], [x + 9.4, 64], [x + 15, 16], [x - 15, 16]), '#ffffff', 8107), color: (px, y) => (Math.floor((H - y - 16) / 9.6) % 2 ? hex('#d8432f') : hex('#fff6ea')) }),
    pintado(join(3, blob(x, 13, 34, 9), blob(x + 20, 11, 20, 8)), '#2a3558', 8109),
    pintado(pts([x + 6, 75], [W + 2, 90], [W + 2, 56], [x + 6, 71]), '#ffe58a', 8111),
    pintado(pts([x - 6, 75], [-2, 86], [-2, 62], [x - 6, 71]), '#ffe58a', 8113),
    firme(vuela(146, 46, 1, 8115)), firme(vuela(184, 36, 0.8, 8117)), firme(vuela(26, 46, 0.8, 8119)),
    { ...pintado(within((px, y) => 20 + 3.4 * Math.sin(px / 9) - (H - y), [0, Y(24), W, Y(6)]), '#4f8fc0', 8121) },
    [[16, 53], [40, 57], [108, 88], [132, 90], [120, 58], [140, 54], [164, 52], [200, 50], [226, 48], [52, 90], [100, 52], [212, 44]].map(([a, u], i) => pintado(f.star(a, u, 1.9), '#fff2b8', 8123 + i)),
    tabla(-1, top - 1, W + 1, top + 4, '#24305a', 8141, { cast: 4 }),
    plinth(0, W, 8, '#8d8a84', { seed: 8143 }),
    { ...wall(0, W, top, '#3f5690', { seed: 8145, rough: 0.8 }), color: (px, y) => mixColor(hex('#e88a9a'), hex('#3a4a8a'), smooth(18, 62, H - y)) },
  ]);
}

/** Los contenedores apilados. Con lugar para una cartelera. */
function paredonContenedores() {
  const W = 192;
  const caja = (x0, x1, u0, u1, color, seed) => [
    { d: cut(rect(x0, u0, x1, u1, 0.8), rect(x0 + 2.6, u0 + 2.6, x1 - 2.6, u1 - 2.6, 0.4)), color: painted(darker(color, 0.14), seed, { damp: 0 }), tall: 1.7, bevel: 0.9, skin: 0.4, shine: 0.2, soft: true },
    { d: rect(x0, u0, x1, u1, 0.6), color: painted(color, seed + 1, { damp: 0.15 }), h: (x) => 0.5 + 0.5 * Math.tanh(3 * Math.sin((x - x0) * 1.15)), skin: 0.4, shine: 0.2, soft: true },
  ];
  return casa(W, '#d8683f', 98, [
    caja(0, W, 0, 49, '#e07a48', 8201),
    caja(0, W * 0.5, 49.6, 97, '#4f9fb8', 8203), caja(W * 0.5 + 0.6, W, 49.6, 97, '#f0c050', 8205),
    wall(0, W, 98, '#7a4a3a', { seed: 8207 }),
  ], { panel: 94 });
}

// ================================================================== esquinas

const mesitas = (x0, x1, u0) => [0.16, 0.5, 0.84].flatMap((k) => {
  const x = lerp(x0, x1, k);
  return [c.hangingLamp(x, u0 + 44, u0 + 66, '#d8432f'), { d: join(0, rect(x - 11, u0 + 15.4, x + 11, u0 + 17.8, 0.9), rect(x - 1.2, u0, x + 1.2, u0 + 16, 0.4), rect(x - 6, u0, x + 6, u0 + 1.6, 0.5)), color: hex('#c98d4e'), tall: 3, bevel: 0.9, skin: 0.3 }, { d: join(0, rect(x - 3, u0 + 17.6, x + 2, u0 + 22, 1), ring(blob(x + 2.6, u0 + 20, 1.8), blob(x + 2.6, u0 + 20, 0.9))), color: hex('#ffffff'), tall: 4, bevel: 0.9, skin: 0.1, shine: 0.4 }];
});
/** El café del faro: a rayas, como los faros. */
const esquinaFaro = () => esquina({
  side: 'left', wall: '#fff3e4', trim: '#d8432f', front: '#d8432f', name: 'CAFÉ DEL FARO', board: { bg: '#d8432f', fg: '#ffffff', edge: '#ffffff', cap: 9, lit: '#ffffff' }, stripes: ['#d8432f', '#ffffff'], back: '#f4d8a8', lit: '#ffd08a', seed: 8300,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#d8432f', { seed: 8301, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => adentro(mesitas(x0, x1, u0), salvavidas(lerp(x0, x1, 0.33), u0 + 38, 6), salvavidas(lerp(x0, x1, 0.67), u0 + 38, 6)),
});
/** La cantina del ancla: azul marino, con el timón y las redes. */
const esquinaAncla = () => esquina({
  side: 'right', wall: '#2f5f8a', trim: '#f7f0dc', front: '#1f3f60', name: 'ANCLA Y TIMÓN', board: { bg: '#f7f0dc', fg: '#1f3f60', edge: ORO, cap: 9, lit: '#ffffff' }, stripes: ['#f2b62e', '#ffffff'], back: '#e8c088', lit: '#ffc878', seed: 8320,
  above: f.cornice(0, 196, 121, '#f7f0dc', { seed: 8321 }),
  goods: (x0, x1, u0) => adentro(
    timon(lerp(x0, x1, 0.5), u0 + 30, 15), ancla(lerp(x0, x1, 0.16), u0 + 12, 1.3, '#3a5a7a'), ancla(lerp(x0, x1, 0.84), u0 + 12, 1.3, '#3a5a7a'),
    { d: join(0, ...Array.from({ length: 12 }, (_, i) => rod(lerp(x0, x1, i / 11), u0 + 68, lerp(x0, x1, clamp((i + 2) / 11)), u0 + 54, 0.4)), ...Array.from({ length: 12 }, (_, i) => rod(lerp(x0, x1, i / 11), u0 + 68, lerp(x0, x1, clamp((i - 2) / 11)), u0 + 54, 0.4))), color: hex('#f4e6c0'), tall: 3, bevel: 0.4, skin: 0.1 },
    c.row(lerp(x0, x1, 0.32), lerp(x0, x1, 0.7), u0 + 1, [c.bottle('#3f7a4a'), c.bottle('#5f8fb0'), c.bottle('#d9a03a')], 8325, 4),
  ),
});

export const MADERO = {
  'docks-ladrillo': docks,
  'grua-puerto': grua,
  'puente-giratorio': puente,
  'marina-veleros': marina,
  'torre-vidrio': torre,
  'barco-museo': barcoMuseo,
  'hotel-dique': hotel,
  'mirador-reserva': mirador,
  modelismo,
  sushi,
  rollers,
  gimnasio,
  'anteojos-sol': optica,
  'mapas-brujulas': mapas,
  wafles,
  'paredon-ballena': paredonBallena,
  'paredon-faro': paredonFaro,
  'paredon-contenedores': paredonContenedores,
  'esquina-faro': esquinaFaro,
  'esquina-ancla': esquinaAncla,
};
