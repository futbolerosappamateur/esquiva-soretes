// Las casas de Núñez: el club de remo, el parlante gigante, el sumergible, la pecera, la del cangrejo, la de la ola, la del
// robot y la del caracol; los negocios para ir al río o a un recital, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni clubes, ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, fondo, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, molding, plinth, pot, rect, ring, rod, wall, wallLamp, windowAt, Y } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de'];
const VIVOS = ['#e8432f', '#3f8fc0', '#ffcf3a', '#4fae6a', '#8a5fc0', '#ff8a3a', '#e8567a', '#3fa8a0'];
const copa = (x, u, rx, ry, seed, more = {}) => bush(x, u, rx, ry, seed, { leaves: Math.round(rx * ry * 0.16) + 40, size: 5, ...more });
const polar = (x, u, r, a) => [x + r * Math.cos(a), u + r * Math.sin(a)];
const curva = (puntos, r) => join(0, ...puntos.slice(1).map((p, i) => rod(...puntos[i], ...p, r)));
const texto = (t, cap, x, u, color, tall) => pieza(letters(t, cap, x, Y(u) - cap / 2), color, tall, { bevel: 0.6 });
/** Todo lo de una lista, más adelante. */
const alto = (parts, k) => [parts].flat(9).map((p) => ({ ...p, tall: (p.tall ?? 1) + k }));

// ================================================================== lo que se repite

/** Una ventana redonda, con su marco y su cruz. */
const ojoDeBuey = (x, u, r, color, seed, tall = 7) => [
  pieza(join(0, rod(x - r, u, x + r, u, 1), rod(x, u - r, x, u + r, 1)), color, tall - 1), liso(ring(blob(x, u, r + 4.6), blob(x, u, r)), color, tall, seed, { bevel: 2, cast: 4 }),
  { d: blob(x, u, r + 1), color: (px, y) => mixColor(hex('#4a6ab0'), hex('#a8d8f8'), Math.min(1, Math.max(0, (H - y - u + r) / (2 * r)))), tall: tall - 4, bevel: 0.6, skin: 0, shine: 0.8, lit: hex('#ffd98c') },
];
/** Dos ojos con brillo y una sonrisa. */
const cara = (x, u, s, tall, { boca = 5, cachete = '#ff9aa0' } = {}) => [
  ...[-1, 1].flatMap((d) => [pieza(blob(x + (d * 6 + 1) * s, u + 1.4 * s, 1 * s), BLANCO, tall + 2), pieza(blob(x + d * 6 * s, u, 2.6 * s, 3.4 * s), NEGRO, tall + 1, { shine: 0.9 }), pieza(blob(x + d * 11 * s, u - 5 * s, 2.6 * s, 1.7 * s), cachete, tall)]),
  pieza(curva([[x - boca * s, u - 5 * s], [x - boca * 0.5 * s, u - 7.4 * s], [x + boca * 0.5 * s, u - 7.4 * s], [x + boca * s, u - 5 * s]], 0.9 * s), NEGRO, tall + 1),
];
/** Un pez con aletas; `d` es para dónde mira. */
const pez = (x, u, s, color, seed, tall, d = 1) => [
  pieza(blob(x + d * 7.4 * s, u + 2 * s, 0.9 * s), NEGRO, tall + 3), pieza(blob(x + d * 7 * s, u + 2 * s, 2.2 * s), BLANCO, tall + 2), ...[0, 1].map((k) => pieza(rod(x + (d * (1 - k * 5)) * s, u - 4.4 * s, x + (d * (1 - k * 5)) * s, u + 4.4 * s, 1 * s), BLANCO, tall + 1)),
  liso(blob(x, u, 11 * s, 7.4 * s), color, tall, seed, { bevel: 3, cast: 3, shine: 0.6 }), liso(join(0.8 * s, pts([x - d * 9 * s, u], [x - d * 18 * s, u + 7 * s], [x - d * 15 * s, u], [x - d * 18 * s, u - 7 * s]), pts([x - 4 * s, u + 5 * s], [x + 4 * s, u + 5 * s], [x - d * 3 * s, u + 12 * s])), color, tall - 2, seed + 1, { bevel: 1.6 }),
];

// ================================================================== casas

/** El club de remo: los botes apilados y los remos cruzados. */
function clubRemo() {
  const W = 338;
  const bote = (x, u, l, color, i) => [pieza(rect(x - l * 0.72, u + 1.4, x + l * 0.72, u + 3, 0.6), BLANCO, 13), liso(join(2, blob(x, u, l, 4.6), rect(x - l * 0.7, u - 3, x + l * 0.7, u + 4, 2)), color, 10, 28001 + i, { bevel: 3, cast: 3, shine: 0.7 })];
  const remo = (x0, u0, x1, u1, i) => [liso(rod(lerp(x0, x1, 0.74), lerp(u0, u1, 0.74), x1, u1, 4.4), i ? '#e8432f' : '#ffcf3a', 15 + i, 28011 + i, { bevel: 2, cast: 4 }), liso(rod(x0, u0, x1, u1, 1.5), '#c98d4e', 14 + i, 28013 + i, { cast: 4 })];
  const porton = [
    adentro([['#e8432f', 16], ['#ffcf3a', 32], ['#3fa8a0', 48], ['#e8567a', 64]].map(([color, u], i) => [bote(104, u, 62 - i * 3, color, i), pieza(join(0, rod(48, u - 5, 160, u - 5, 1.4)), '#8a5a34', 8)]), pieza(join(0, rod(52, -4, 52, 76, 1.8), rod(156, -4, 156, 76, 1.8)), '#8a5a34', 7), fondo(arch(34, -4, 174, 82, 20), '#a87a4a', '#fff0cc', 0, 80)),
    liso(ring(arch(28, -4, 180, 88, 23), arch(34, -6, 174, 82, 20)), BLANCO, 9, 28017, { bevel: 2.4, cast: 5 }),
  ];
  return casa(W, '#4a9ad0', 108, [
    remo(214, 72, 282, 116, 0), remo(282, 72, 214, 116, 1), pieza(blob(248, 94, 5.4), ORO, 18, { shine: 0.9, bevel: 2 }),
    porton, door(248, 38, 52, '#e8432f', { rise: 10, trim: BLANCO, seed: 28021 }), wallLamp(216, 44, -1), wallLamp(280, 44, 1), ojoDeBuey(311, 38, 11, BLANCO, 28023, 9), pot(311, 28025, { flowers: ['#ffcf3a', '#ff8a3a'] }),
    f.flag(14, 104, ['#e8432f', BLANCO, '#e8432f'], { seed: 28027 }),
    molding(0, W, [[103, 109, 4]], BLANCO, { seed: 28029, cast: 5 }), plinth(0, W, 9, '#24588a', { seed: 28031 }), ...Array.from({ length: 6 }, (_, k) => ({ ...liso(rect(-2, 14 + k * 16, W + 2, 21 + k * 16, 0.4), '#f4fbff', 1.6, 28033 + k, { cast: 0.6 }), soft: true })), wall(0, W, 106, '#5aaee0', { seed: 28041, damp: 0.2 }), cielo(W, 28043),
  ], { lamps: [{ x: 104, up: 44, r: 66, k: 0.8 }, { x: 216, up: 46, r: 26, k: 0.9 }, { x: 280, up: 46, r: 26, k: 0.9 }] });
}

/** El parlante gigante: los conos son ventanas y las perillas andan. */
function parlante() {
  const W = 300;
  const cono = (x, u, r, i) => [pieza(blob(x - r * 0.14, u + r * 0.14, r * 0.12), BLANCO, 18, { shine: 1 }), { d: blob(x, u, r * 0.34), color: hex('#ffd23f'), tall: 15, bevel: 5, shine: 0.7, lit: true }, ...[0.62, 0.8].map((k) => pieza(ring(blob(x, u, r * k), blob(x, u, r * k - 1.4)), '#5a5670', 13)), liso(blob(x, u, r * 0.92), '#3a3650', 10, 28051 + i, { bevel: 7, shine: 0.4 }), liso(ring(blob(x, u, r * 1.1), blob(x, u, r * 0.9)), PLATA, 13, 28053 + i, { bevel: 2.4, cast: 5, shine: 0.8 }), ...Array.from({ length: 8 }, (_, k) => pieza(blob(...polar(x, u, r, (k * TAU) / 8 + 0.3), 1.4), NEGRO, 17))];
  const perilla = (x, i) => [pieza(rod(...polar(x, 111, 1.6, 2.2 - i * 0.6), ...polar(x, 111, 6, 2.2 - i * 0.6), 0.9), BLANCO, 19), liso(blob(x, 111, 7), VIVOS[[0, 2, 7, 5, 6][i]], 14, 28061 + i, { bevel: 3, cast: 4, shine: 0.6 })];
  return casa(W, '#7a4ab0', 126, [
    [56, 88, 120].map((x, i) => perilla(x, i)), [212, 244].map((x, i) => perilla(x, i + 3)), pieza(blob(166, 111, 4), '#ff4a3a', 14, { shine: 0.9, lit: true }), liso(rect(26, 100, W - 26, 122, 4), ORO, 9, 28067, { bevel: 2, cast: 4, shine: 0.6 }),
    cono(66, 56, 32, 0), cono(W - 66, 56, 32, 1), door(150, 42, 60, '#ffcf3a', { rise: 14, trim: BLANCO, seed: 28069 }).flat(9).map((p) => ({ ...p, tall: (p.tall ?? 1) + 7 })),
    { d: rect(20, 10, W - 20, 96, 4), color: (x, y) => mixColor(hex('#5a3a8a'), hex('#8a62c4'), (Math.floor(x / 3.2) + Math.floor(y / 3.2)) % 2 ? 0.72 : 0.12), tall: 5, bevel: 1.6, cast: 2 },
    ...[[9, 117], [W - 9, 117], [9, 14], [W - 9, 14]].map(([x, u], i) => liso(blob(x, u, 7), PLATA, 11, 28071 + i, { bevel: 3, shine: 0.9 })), liso(join(2, rod(108, 124, 116, 131, 3), rod(116, 131, 184, 131, 3), rod(184, 131, 192, 124, 3)), '#3a3650', 9, 28075, { cast: 4 }), plinth(0, W, 8, '#4a2a78', { seed: 28077 }), wall(0, W, 126, '#9a6ad4', { seed: 28079, damp: 0.1 }), cielo(W, 28081),
  ], { lamps: [{ x: 66, up: 56, r: 42, k: 0.7 }, { x: W - 66, up: 56, r: 42, k: 0.7 }, { x: 150, up: 60, r: 34, k: 0.5 }, { x: 166, up: 111, r: 18, k: 0.7 }] });
}

/** El sumergible: atracó acá un día de marea alta y se quedó. */
function sumergible() {
  const W = 336;
  const m = 160;
  const R = '#f0503a';
  return casa(W, '#a8d8ec', 104, [
    [62, 108, 212, 256].map((x, i) => ojoDeBuey(x, 50, 12, i % 2 ? '#ffcf3a' : BLANCO, 28101 + i, 26)), ...Array.from({ length: 13 }, (_, k) => pieza(blob(40 + k * 20, 73, 1.6), '#ffcf3a', 20, { shine: 0.8 })),
    alto(door(m, 34, 50, '#3fa8a0', { rise: 15, trim: BLANCO, seed: 28105 }), 23),
    // La torre, con su periscopio y su bandera.
    pieza(blob(m + 33, 128, 2.6, 3.4), '#8ad0f0', 19, { shine: 1, lit: true }), liso(join(1.6, rod(m + 14, 100, m + 14, 126, 3.2), rod(m + 14, 127, m + 28, 128, 3.8)), PLATA, 13, 28107, { bevel: 2, cast: 4, shine: 0.7 }), ojoDeBuey(m - 8, 101, 7, BLANCO, 28109, 18), liso(join(3, rect(m - 32, 76, m + 32, 112, 8)), '#ffcf3a', 11, 28111, { bevel: 6, cast: 5, shine: 0.5 }),
    // La panza y la cola con la hélice.
    liso(rect(20, 22, 288, 27, 2), '#ffcf3a', 19, 28113, { bevel: 1.6 }), liso(join(8, blob(m - 6, 48, 138, 38), rect(56, 14, 262, 82, 24)), R, 14, 28115, { bevel: 22, cast: 8, shine: 0.6 }),
    pieza(blob(313, 48, 5), ORO, 20, { shine: 0.9, bevel: 3 }), liso(join(1, blob(314, 66, 6, 14), blob(314, 30, 6, 14)), PLATA, 15, 28117, { bevel: 3, cast: 4, shine: 0.8 }), liso(pts([268, 60], [300, 92], [304, 48], [300, 8], [268, 36]), '#c83a2a', 9, 28119, { bevel: 4, cast: 5 }),
    ...[[18, 104, 5], [28, 118, 3.6], [14, 126, 2.8]].map(([x, u, r]) => pieza(blob(x, u, r), '#eafaff', 6, { shine: 1, bevel: 2 })), copa(16, 10, 30, 18, 28121, { flowers: ['#ffcf3a', BLANCO], blooms: 8 }), copa(W - 12, 8, 28, 16, 28123, { flowers: ['#e8567a', BLANCO], blooms: 8 }), copa(228, 6, 34, 11, 28125), copa(92, 6, 34, 11, 28127), cielo(W, 28129),
  ], { lamps: [62, 108, 212, 256].map((x) => ({ x, up: 50, r: 26, k: 0.7 })).concat([{ x: m, up: 44, r: 38, k: 0.7 }]) });
}

/** La pecera: arriba viven los peces y abajo, los demás. */
function pecera() {
  const W = 304;
  const m = 152;
  const alga = (x, u, h, color, i) => liso(curva([[x, u], [x - 4, u + h * 0.3], [x + 4, u + h * 0.64], [x - 1, u + h]], 2.6), color, 9, 28141 + i, { bevel: 1.8 });
  return casa(W, '#ffe0a0', 78, [
    // Los reflejos del vidrio, los peces y las plantas.
    pieza(curva([[66, 96], [70, 106], [78, 115]], 2.4), BLANCO, 21, { shine: 1 }), pieza(blob(64, 88, 2.2), BLANCO, 21), pez(112, 100, 1.2, '#ff8a2a', 28151, 12), pez(186, 88, 0.96, '#e8567a', 28153, 12, -1), pez(196, 112, 0.74, '#ffd23f', 28155, 12, -1),
    ...[[140, 116, 3], [146, 104, 2.2], [92, 118, 2.4], [160, 122, 2.6], [218, 96, 2.4]].map(([x, u, r]) => pieza(blob(x, u, r), '#e8fbff', 10, { shine: 1, bevel: 1.4 })), alga(82, 72, 30, '#4fae6a', 0), alga(92, 72, 22, '#6ac05a', 1), alga(222, 72, 28, '#4fae6a', 2), alga(150, 72, 18, '#6ac05a', 3), ...Array.from({ length: 15 }, (_, k) => pieza(blob(70 + k * 11.6, 73 + (k % 3) * 1.4, 6, 4), VIVOS[(k * 3) % 8], 10, { bevel: 2 })),
    { d: join(4, blob(m, 100, 104, 36), rect(66, 66, 238, 76, 6)), color: (x, y) => mixColor(hex('#3a9ad0'), hex('#a0e4f8'), Math.min(1, Math.max(0, (H - y - 70) / 60))), tall: 5, bevel: 12, cast: 6, shine: 0.8, lit: hex('#bff2ff') },
    liso(rect(46, 66, W - 46, 74, 3), BLANCO, 14, 28161, { bevel: 2.4, cast: 5 }),
    door(m, 40, 50, '#3f8fc0', { rise: 12, trim: BLANCO, seed: 28163 }), [58, W - 58].map((x, i) => [windowAt(x, 20, 44, 32, { trim: BLANCO, frame: '#e8703a', seed: 28165 + i }), flowerBox(x, 10, 50, 28167 + i, { flowers: ['#e8567a', BLANCO] })]),
    molding(0, W, [[74, 80, 4]], BLANCO, { seed: 28169, cast: 5 }), plinth(0, W, 9, '#d8883a', { seed: 28171 }), wall(0, W, 78, '#ffe8b0', { seed: 28173, damp: 0.2 }), cielo(W, 28175),
  ], { lamps: [{ x: m, up: 100, r: 80, k: 0.6 }, { x: 58, up: 38, r: 30, k: 0.6 }, { x: W - 58, up: 38, r: 30, k: 0.6 }] });
}

/** La del cangrejo, que toma sol en la terraza. */
function cangrejo() {
  const W = 338;
  const x = 170;
  const R = '#f0583a';
  const pinza = (d) => [liso(join(1, pts([x + d * 70, 108], [x + d * 92, 104], [x + d * 96, 128], [x + d * 84, 116]), pts([x + d * 68, 108], [x + d * 62, 130], [x + d * 78, 116])), R, 15, 28181 + d, { bevel: 4, cast: 5, shine: 0.5 }), liso(blob(x + d * 78, 106, 14, 9), R, 14, 28185 + d, { bevel: 6, cast: 5, shine: 0.5 }), liso(curva([[x + d * 34, 92], [x + d * 56, 90], [x + d * 72, 101]], 4.4), '#d8432a', 11, 28189 + d, { bevel: 3, cast: 4 })];
  return casa(W, '#7accc0', 82, [
    pinza(1), pinza(-1), ...[-1, 1].flatMap((d) => [pieza(blob(x + d * 12 + 1.4, 127, 1.6), BLANCO, 24), pieza(blob(x + d * 12, 125, 3, 3.6), NEGRO, 23, { shine: 0.9 }), pieza(blob(x + d * 12, 125, 6.4, 6.8), BLANCO, 21), liso(rod(x + d * 11, 104, x + d * 12, 121, 2.6), '#d8432a', 14, 28193 + d)]),
    ...[-1, 1].map((d) => pieza(blob(x + d * 24, 93, 4, 2.6), '#ff9a80', 21)), pieza(curva([[x - 11, 95], [x - 6, 91], [x + 6, 91], [x + 11, 95]], 1.3), NEGRO, 21), liso(blob(x, 96, 41, 18), R, 15, 28197, { bevel: 12, cast: 6, shine: 0.6 }),
    ...[-1, 1].flatMap((d) => [0, 1, 2].map((k) => liso(curva([[x + d * (22 + k * 8), 88], [x + d * (34 + k * 12), 84 - k], [x + d * (38 + k * 13), 75]], 3), '#d8432a', 13 - k, 28201 + k + d * 4, { bevel: 2, cast: 3 }))),
    door(x, 42, 52, '#ffcf3a', { rise: 13, trim: BLANCO, seed: 28211 }), wallLamp(x - 34, 46, -1), wallLamp(x + 34, 46, 1), [42, W - 42].map((a, i) => [windowAt(a, 24, 46, 36, { trim: BLANCO, frame: '#e8583a', arch: 10, seed: 28213 + i }), flowerBox(a, 14, 52, 28215 + i, { flowers: ['#ffcf3a', '#ff8a3a'] })]),
    molding(0, W, [[75, 82, 4.4]], CREMA, { seed: 28217, cast: 5 }), plinth(0, W, 9, '#3a8a84', { seed: 28219 }), wall(0, W, 79, '#8adccc', { seed: 28221, damp: 0.2 }), copa(306, 86, 30, 10, 28223), copa(30, 86, 28, 10, 28225), cielo(W, 28227),
  ], { lamps: [{ x: x - 34, up: 48, r: 26, k: 0.9 }, { x: x + 34, up: 48, r: 26, k: 0.9 }, { x: 42, up: 42, r: 30, k: 0.5 }, { x: W - 42, up: 42, r: 30, k: 0.5 }] });
}

/** La de la ola, que parece que rompe y nunca rompe. */
function ola() {
  const W = 336;
  const espuma = (list, i) => list.map(([x, u, r], k) => liso(blob(x, u, r), BLANCO, 19, 28231 + i * 20 + k, { bevel: 4, cast: 3, shine: 0.4 }));
  const cresta = [[-6, 78], [22, 96], [52, 112], [88, 124], [128, 128], [168, 124], [200, 112], [216, 98]];
  const baja = [[216, 94], [204, 92], [186, 100], [160, 104], [128, 100], [104, 90], [90, 78], [84, 66]];
  return casa(W, '#ffd8a0', 88, [
    espuma([[218, 95, 8], [208, 88, 6], [224, 86, 5], [214, 80, 3.6], [204, 104, 8], [190, 114, 6.4], [226, 76, 2.6]], 0),
    ...[0, 1, 2].map((k) => pieza(curva(cresta.slice(0, 7 - k).map(([x, u]) => [x + 3 + k * 5, u - 8 - k * 8]), 1.5), k % 2 ? '#a8ecf4' : '#e4fcff', 16)),
    { ...liso(pts(...cresta, ...baja, [78, -4], [-6, -4]), '#2fa0d0', 12, 28261, { bevel: 8, cast: 8, shine: 0.7 }), color: (x, y) => mixColor(hex('#1f7ab8'), hex('#5ad4e0'), Math.min(1, Math.max(0, (H - y) / 124))) },
    pieza(rod(270, 20, 270, 74, 1), BLANCO, 13), alto(door(168, 42, 54, '#e8432f', { rise: 14, trim: BLANCO, seed: 28263 }), 2),
    // La tabla, apoyada contra la pared.
    pieza(blob(270, 60, 4), '#ffcf3a', 14), liso(blob(270, 47, 11, 44), '#ff8a3a', 11, 28265, { bevel: 4, cast: 6, shine: 0.7 }), liso(rect(262, 28, 278, 34, 1), BLANCO, 13, 28267), windowAt(226, 26, 38, 36, { trim: BLANCO, frame: '#2f7ab0', seed: 28269 }), flowerBox(226, 16, 44, 28271, { flowers: ['#ffcf3a', BLANCO] }), wallLamp(128, 46, -1),
    molding(0, W, [[82, 89, 4]], BLANCO, { seed: 28273, cast: 5 }), plinth(0, W, 9, '#d89a4a', { seed: 28275 }), wall(0, W, 86, '#ffe2b4', { seed: 28277, damp: 0.2 }), copa(300, 90, 32, 11, 28279), cielo(W, 28281),
  ], { lamps: [{ x: 128, up: 48, r: 26, k: 0.9 }, { x: 226, up: 44, r: 30, k: 0.6 }] });
}

/** La del robot: cuando hay fiesta, prende los ojos de colores. */
function robot() {
  const W = 296;
  const m = 148;
  const ojo = (x, i) => [pieza(blob(x - 6, 92, 4), BLANCO, 27, { shine: 1 }), { d: blob(x, 86, 12), color: (px, y) => mixColor(hex('#ffe14d'), hex('#ff9a2a'), Math.min(1, Math.hypot(px - x, H - y - 86) / 12)), tall: 20, bevel: 5, shine: 0.9, lit: true }, liso(ring(blob(x, 86, 19), blob(x, 86, 12)), '#3a4a6a', 21, 28301 + i, { bevel: 2.6, cast: 4 })];
  return casa(W, '#8ab4cc', 116, [
    ojo(m - 42, 0), ojo(m + 42, 1), pieza(blob(m, 72, 6), '#e8432f', 20, { shine: 0.9, bevel: 4, lit: true }),
    // La boca es la puerta, con los dientes a los costados.
    alto(door(m, 44, 48, '#e8703a', { trim: BLANCO, seed: 28305 }), 16), ...[-1, 1].flatMap((d) => [0, 1, 2].map((k) => liso(rect(m + d * (38 + k * 15) - 6, 24, m + d * (38 + k * 15) + 6, 46, 2), '#f4fbff', 17, 28307 + k + (d + 1) * 2, { bevel: 2, cast: 2, lit: hex('#ffe9a8') }))), liso(rect(m - 82, 19, m + 82, 51, 6), '#3a4a6a', 13, 28315, { bevel: 2 }),
    ...[-1, 1].flatMap((d) => [pieza(blob(m + d * 119, 78, 6), '#ffcf3a', 18, { bevel: 3 }), liso(blob(m + d * 118, 78, 13, 18), '#e8703a', 13, 28317 + d, { bevel: 5, cast: 5 })]), ...[[-92, 104], [92, 104], [-92, 14], [92, 14]].map(([dx, u]) => pieza(blob(m + dx, u, 3), '#5a7a94', 17, { shine: 0.8 })), liso(rect(m - 104, -6, m + 104, 116, 12), '#a4d0e4', 10, 28321, { bevel: 7, cast: 7, shine: 0.4 }),
    pieza(blob(m, 128, 5), '#ff4a3a', 12, { shine: 0.9, bevel: 3, lit: true }), liso(join(1, rod(m, 114, m, 124, 1.8), blob(m, 115, 12, 4)), '#5a7a94', 9, 28323), copa(14, 14, 30, 22, 28325, { flowers: ['#ffcf3a', '#e8567a'], blooms: 10 }), copa(W - 14, 14, 30, 22, 28327, { flowers: ['#ffcf3a', '#e8567a'], blooms: 10 }), cielo(W, 28329),
  ], { lamps: [{ x: m - 42, up: 86, r: 36, k: 0.9 }, { x: m + 42, up: 86, r: 36, k: 0.9 }, { x: m, up: 34, r: 50, k: 0.5 }, { x: m, up: 128, r: 16, k: 0.8 }] });
}

/** La del caracol: la escalera, claro, es caracol. */
function caracol() {
  const W = 330;
  const m = 140;
  const espiral = Array.from({ length: 44 }, (_, k) => polar(m, 68, 8 + k * 1.16, 0.6 + k * 0.33));
  return casa(W, '#a8d8ec', 110, [
    alto(door(m, 36, 46, '#4fae6a', { rise: 16, trim: BLANCO, seed: 28341 }), 25), ojoDeBuey(m - 42, 58, 10, BLANCO, 28343, 25), ojoDeBuey(m + 42, 58, 10, BLANCO, 28344, 25), ojoDeBuey(m, 96, 10, BLANCO, 28345, 25),
    ...espiral.slice(1).map((p, k) => pieza(rod(...espiral[k], ...p, 2.4 + k * 0.045), k % 4 < 2 ? '#ffcf3a' : '#ffe07a', 20, { bevel: 1.8 })), liso(blob(m, 64, 72, 64), '#e8703a', 13, 28347, { bevel: 20, cast: 8, shine: 0.6 }),
    // La cabeza, con los ojos en la punta de los cuernitos.
    ...[-1, 1].flatMap((d) => [pieza(blob(276 + d * 11 + 1.2, 111, 1.3), BLANCO, 22), pieza(blob(276 + d * 11, 109.6, 2.8, 3.4), NEGRO, 21, { shine: 0.9 }), pieza(blob(276 + d * 11, 109.6, 6.4), BLANCO, 19), liso(rod(276 + d * 5, 72, 276 + d * 11, 105, 3), '#f4c890', 11, 28351 + d, { bevel: 2 }), pieza(blob(276 + d * 14, 56, 4, 2.8), '#ff9a90', 18)]), pieza(curva([[267, 58], [271, 53], [281, 53], [285, 58]], 1.4), NEGRO, 18),
    liso(join(10, blob(276, 60, 24, 23), rod(24, 6, 270, 10, 15), blob(272, 24, 20, 26), pts([30, 18], [2, 2], [30, -6])), '#f8d4a0', 11, 28355, { bevel: 12, cast: 7, shine: 0.4 }), copa(20, 20, 26, 14, 28357, { flowers: ['#e8567a', BLANCO], blooms: 8 }), copa(318, 10, 28, 16, 28359, { flowers: ['#e8567a', BLANCO], blooms: 8 }), cielo(W, 28361),
  ], { lamps: [{ x: m, up: 40, r: 40, k: 0.7 }, { x: m - 42, up: 58, r: 24, k: 0.7 }, { x: m + 42, up: 58, r: 24, k: 0.7 }, { x: m, up: 96, r: 24, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };

/** Tablas para las olas del río, que son chiquitas pero son olas. */
const tablas = () => local({
  ...BASE, w: 214, wall: '#f8d088', seed: 28400, name: 'TABLAS', board: { bg: '#1f8ab0', fg: '#ffffff', edge: '#ffcf3a', cap: 12.4, lit: BLANCO }, stripes: ['#2fa8c8', '#fff6dc'], front: '#1f5f80', back: '#fff8e8',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const una = (x, l, a, b, i) => [i % 2 ? pieza(blob(x, u0 + l, 4.6), b, 13) : pieza(rect(x - 1.4, u0 + 6, x + 1.4, u0 + l * 2 - 6, 1), b, 13), pieza(ring(blob(x, u0 + l, 7.4, l - 4), blob(x, u0 + l, 5.6, l - 7)), b, 12.6), liso(blob(x, u0 + l, 10.6, l), a, 9, 28401 + i, { bevel: 3.4, cast: 4, shine: 0.8 })];
    return adentro([['#e8432f', '#ffe14d', 27], ['#ffcf3a', '#3f8fc0', 31], ['#3fa8a0', '#ffffff', 28], ['#ff8a3a', '#fff0c8', 32], ['#e8567a', '#ffffff', 27], ['#8a5fc0', '#ffe14d', 30]].map(([a, b, l], i) => una(X((i + 0.5) / 6), l, a, b, i))); },
});
/** Antiparras para ver abajo del agua (en el río, un poquito). */
const antiparras = () => local({
  ...BASE, w: 230, wall: '#a0dce0', seed: 28420, name: 'ANTIPARRAS', board: { bg: '#e8567a', fg: '#ffffff', edge: '#ffe14d', cap: 10.6, lit: BLANCO }, stripes: ['#f07a98', '#ffffff'], front: '#a83a5a', back: '#f0feff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const par = (x, u, s, color, vidrio, i) => [...[-1, 1].flatMap((d) => [pieza(rod(x + (d * 12 - 4) * s, u + 1 * s, x + (d * 12 + 1) * s, u + 6 * s, 1.2 * s), BLANCO, 16), pieza(blob(x + d * 12 * s, u, 8 * s, 7 * s), vidrio, 13, { shine: 1, bevel: 3 })]), liso(join(1.4 * s, blob(x - 12 * s, u, 11 * s, 10 * s), blob(x + 12 * s, u, 11 * s, 10 * s)), color, 11, 28421 + i, { bevel: 2.6, cast: 4 }), pieza(join(0, rod(x - 20 * s, u, x - 30 * s, u + 5 * s, 2 * s), rod(x + 20 * s, u, x + 30 * s, u + 5 * s, 2 * s)), NEGRO, 8)];
    return adentro(par(X(0.5), u0 + 38, 1.34, '#ffcf3a', '#4ab8f0', 0), par(X(0.17), u0 + 48, 0.7, '#e8432f', '#8af0c8', 1), par(X(0.83), u0 + 48, 0.7, '#4fae6a', '#ffb04a', 2), par(X(0.17), u0 + 14, 0.76, '#8a5fc0', '#ffe14d', 3), par(X(0.5), u0 + 11, 0.76, '#ff8a3a', '#6ad0f0', 4), par(X(0.83), u0 + 14, 0.76, '#3f8fc0', '#ff9ac0', 5)); },
});
/** Baterías: se prueban de a una, por los vecinos. */
const baterias = () => local({
  ...BASE, w: 236, wall: '#d0b0e8', seed: 28440, name: 'BATERÍAS', board: { bg: '#2b2730', fg: '#ffcf3a', edge: '#e8432f', cap: 11.4, lit: '#fff0b0' }, stripes: ['#3a3444', '#ffd84a'], front: '#2f2840', back: '#fff6ee',
  goods: (x0, x1, u0) => { const x = (x0 + x1) / 2;
    const tacho = (a, u, w, h, color, i) => [pieza(blob(a, u + h, w, 3.4), '#fffaf0', 15), ...[-0.6, 0, 0.6].map((k) => pieza(rect(a + k * w - 0.8, u + 2, a + k * w + 0.8, u + h - 2, 0.4), PLATA, 14)), liso(rect(a - w, u, a + w, u + h, 3), color, 12, 28441 + i, { bevel: 4, cast: 4, shine: 0.6 })];
    const plato = (a, u, r, i) => [liso(blob(a, u, r, 3), ORO, 14, 28447 + i, { bevel: 1.6, shine: 0.9, cast: 3 }), pieza(join(0, rod(a, u0, a, u + 3, 0.9), rod(a, u0 + 6, a - 7, u0, 0.9), rod(a, u0 + 6, a + 7, u0, 0.9)), PLATA, 7)];
    return adentro(pieza(f.star(x, u0 + 23, 10), '#ffcf3a', 19), pieza(blob(x, u0 + 23, 18), '#fffaf0', 16), liso(blob(x, u0 + 23, 22.6), '#e8432f', 14, 28451, { bevel: 3, cast: 5, shine: 0.6 }), tacho(x - 18, u0 + 44, 13, 13, '#ff8a3a', 0), tacho(x + 18, u0 + 44, 13, 13, '#3fa8a0', 1), tacho(x - 48, u0 + 8, 15, 20, '#3f8fc0', 2), tacho(x + 48, u0 + 8, 15, 20, '#8a5fc0', 3), plato(x - 62, u0 + 50, 17, 0), plato(x + 62, u0 + 54, 17, 1)); },
});
/** Salvavidas a lunares, a rayas y con forma de rosquilla. */
const salvavidas = () => local({
  ...BASE, w: 226, wall: '#f8b89a', seed: 28460, name: 'SALVAVIDAS', board: { bg: '#e8432f', fg: '#ffffff', edge: '#ffffff', cap: 10.6, lit: BLANCO }, stripes: ['#f0604a', '#ffffff'], front: '#9a2f24', back: '#f4fcff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const aro = (x, u, r, a, b, i) => [...Array.from({ length: i % 2 ? 9 : 4 }, (_, k) => { const g = (k * TAU) / (i % 2 ? 9 : 4) + 0.5; return i % 2 ? pieza(blob(...polar(x, u, r * 0.76, g), r * 0.09), b, 17) : liso(rod(...polar(x, u, r * 0.6, g), ...polar(x, u, r * 0.94, g), r * 0.16), b, 16, 28461 + i * 9 + k, { bevel: 2 }); }), liso(ring(blob(x, u, r), blob(x, u, r * 0.48)), a, 11, 28500 + i, { bevel: 5, cast: 4, shine: 0.7 })];
    return adentro(aro(X(0.5), u0 + 29, 27, '#e8432f', BLANCO, 0), aro(X(0.15), u0 + 18, 17, '#ffb0c8', '#e8432f', 1), aro(X(0.85), u0 + 18, 17, '#3f8fc0', '#ffe14d', 2), aro(X(0.15), u0 + 50, 11, '#4fae6a', BLANCO, 3), aro(X(0.85), u0 + 50, 11, '#ffcf3a', '#ff8a3a', 4)); },
});
/** Ojotas: siempre se pierde la izquierda. */
const ojotas = () => local({
  ...BASE, w: 206, wall: '#c8e89a', seed: 28510, name: 'OJOTAS', board: { bg: '#ff8a3a', fg: '#ffffff', edge: '#ffe14d', cap: 12.4, lit: BLANCO }, stripes: ['#ffa04a', '#fffbe8'], front: '#a8582a', back: '#fbfff0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const una = (x, u, s, suela, tira, i, d) => [pieza(blob(x, u + 23.4 * s, 1.6 * s), BLANCO, 16), pieza(join(0, rod(x, u + 23 * s, x - 6.4 * s, u + 12 * s, 1.7 * s), rod(x, u + 23 * s, x + 6.4 * s, u + 12 * s, 1.7 * s)), tira, 15, { cast: 3 }), liso(join(3 * s, blob(x + d * 0.6 * s, u + 22 * s, 8.4 * s, 9.6 * s), blob(x, u + 7 * s, 6.6 * s, 7 * s)), suela, 10, 28511 + i, { bevel: 2.4, cast: 4 })];
    const par = (x, u, s, a, b, i) => [una(x - 9.4 * s, u, s, a, b, i * 2, 1), una(x + 9.4 * s, u, s, a, b, i * 2 + 1, -1)];
    return adentro(par(X(0.5), u0 + 6, 1.5, '#3f8fc0', '#ffe14d', 0), par(X(0.16), u0 + 2, 0.86, '#e8567a', BLANCO, 1), par(X(0.84), u0 + 2, 0.86, '#4fae6a', '#ffe14d', 2), par(X(0.16), u0 + 35, 0.76, '#8a5fc0', '#ffb04a', 3), par(X(0.84), u0 + 35, 0.76, '#ffcf3a', '#e8432f', 4), c.board(X(0), X(0.3), u0 + 34, '#8a5a34'), c.board(X(0.7), X(1), u0 + 34, '#8a5a34')); },
});
/** Micrófonos: «hola, hola, probando». */
const microfonos = () => local({
  ...BASE, w: 232, wall: '#98b0e0', seed: 28540, name: 'MICRÓFONOS', board: { bg: '#3a3a7a', fg: '#ffe14d', edge: PLATA, cap: 10.4, lit: '#fff6c0' }, stripes: ['#4f56a8', '#f4f6ff'], front: '#28285a', back: '#fff8f0', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const mic = (x, s, color, i) => [...[-0.5, 0, 0.5].map((k) => pieza(rod(x - 8 * s, u0 + (44 + k * 10) * s, x + 8 * s, u0 + (44 + k * 10) * s, 0.6 * s), '#6a7084', 17)), pieza(rect(x - 9.6 * s, u0 + 36 * s, x + 9.6 * s, u0 + 39.6 * s, 1), ORO, 18, { shine: 0.8 }), liso(blob(x, u0 + 46 * s, 10.4 * s, 11 * s), PLATA, 13, 28541 + i, { bevel: 5, cast: 4, shine: 0.9 }), liso(pts([x - 7.4 * s, u0 + 38 * s], [x + 7.4 * s, u0 + 38 * s], [x + 4.4 * s, u0 + 14 * s], [x - 4.4 * s, u0 + 14 * s]), color, 11, 28547 + i, { bevel: 3, cast: 4, shine: 0.6 }), pieza(join(0, rod(x, u0 + 2, x, u0 + 16 * s, 1.4 * s), blob(x, u0 + 1.6, 10 * s, 2 * s)), NEGRO, 9)];
    const nota = (x, u, color) => pieza(join(0, blob(x, u, 3.4, 2.6), rod(x + 3, u, x + 3, u + 12, 0.9), rod(x + 3, u + 12, x + 8, u + 9, 1.2)), color, 8);
    return adentro(mic(X(0.5), 1.14, '#e8432f', 0), mic(X(0.21), 0.86, '#3fa8a0', 1), mic(X(0.79), 0.86, '#ffcf3a', 2), mic(X(0.05), 0.6, '#8a5fc0', 3), mic(X(0.95), 0.6, '#4fae6a', 4), nota(X(0.34), u0 + 50, '#e8567a'), nota(X(0.62), u0 + 54, '#3f8fc0'), nota(X(0.08), u0 + 48, '#ff8a3a'), nota(X(0.89), u0 + 48, '#e8432f')); },
});
/** Veleritos de juguete, para la fuente o la bañadera. */
const veleritos = () => local({
  ...BASE, w: 220, wall: '#a8c8f0', seed: 28560, name: 'VELERITOS', board: { bg: '#24588a', fg: '#ffffff', edge: '#ffcf3a', cap: 11, lit: BLANCO }, stripes: ['#3f7ac0', '#fffdf4'], front: '#1f4468', back: '#eefaff',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const vela = (x, u, s, casco, a, b, i) => [pieza(rect(x - 14 * s, u + 7 * s, x + 14 * s, u + 9 * s, 0.6), BLANCO, 15), liso(pts([x - 18 * s, u + 11 * s], [x + 19 * s, u + 11 * s], [x + 11 * s, u], [x - 12 * s, u]), casco, 12, 28561 + i, { bevel: 3, cast: 4, shine: 0.7 }), liso(pts([x + 2 * s, u + 14 * s], [x + 2 * s, u + 46 * s], [x + 18 * s, u + 15 * s]), a, 11, 28567 + i, { bevel: 1.8, cast: 3 }), liso(pts([x - 2 * s, u + 14 * s], [x - 2 * s, u + 38 * s], [x - 14 * s, u + 15 * s]), b, 11, 28573 + i, { bevel: 1.8, cast: 3 }), pieza(rod(x, u + 10 * s, x, u + 49 * s, 1.1 * s), '#8a5a34', 10)];
    return adentro(vela(X(0.5), u0 + 4, 1.16, '#e8432f', '#ffffff', '#ffcf3a', 0), vela(X(0.14), u0 + 4, 0.6, '#4fae6a', '#ff9ab8', '#ffffff', 1), vela(X(0.86), u0 + 4, 0.6, '#ff8a3a', '#8ad0f0', '#ffffff', 2), vela(X(0.13), u0 + 38, 0.5, '#8a5fc0', '#ffe14d', '#ffffff', 3), vela(X(0.87), u0 + 38, 0.5, '#3f8fc0', '#ffffff', '#e8432f', 4), c.board(X(0), X(0.27), u0 + 37, '#8a5a34'), c.board(X(0.73), X(1), u0 + 37, '#8a5a34'), ...Array.from({ length: 12 }, (_, k) => pieza(blob(lerp(x0, x1, (k + 0.5) / 12), u0 + 1.6, 9, 4.6), k % 2 ? '#5ab8e0' : '#7accec', 19, { bevel: 2, shine: 0.8 }))); },
});

// ================================================================== paredones

/** La nadadora del barrio, que cruzó el río y volvió para la merienda. */
function paredonNadadora() {
  const W = 268;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 28601 + i));
  const x = 136;
  return casa(W, '#5ab8d8', top, [
    P(join(0, blob(x + 12, 55, 5, 4.4), blob(x + 23, 54, 4, 4)), '#3a4a8a', 0), P(rod(x - 4, 57, x + 28, 54, 2), NEGRO, 1), P(curva([[x + 12, 42], [x + 17, 39.6], [x + 22, 42]], 1.3), '#a83a3a', 2), P(blob(x + 28, 48, 4, 3), '#f0a884', 3), P(pts([x - 8, 58], [x - 4, 72], [x + 10, 76], [x + 24, 70], [x + 28, 59]), '#ffcf3a', 4), P(blob(x + 10, 54, 19, 18), '#f8c0a0', 5),
    P(join(1, curva([[x - 16, 38], [x - 26, 66], [x + 2, 84], [x + 26, 82]], 5.4), blob(x + 32, 81, 7, 5)), '#f0b090', 6), P(blob(x - 28, 36, 28, 12), '#e8432f', 7), P(join(0, blob(x - 82, 36, 9, 6), rod(x - 60, 36, x - 80, 36, 5)), '#f0b090', 8),
    ...[[x - 96, 50, 5], [x - 86, 58, 3.6], [x - 104, 60, 3], [x + 50, 60, 3.6], [x + 60, 50, 3]].map(([a, u, r], i) => P(blob(a, u, r), BLANCO, 9 + i)), ...Array.from({ length: 10 }, (_, k) => P(blob(12 + k * 27, 27, 17, 7), '#ffffff', 14 + k)), P(rect(0, -3, W, 30, 0), '#2f7ab8', 24), ...[0, 1].flatMap((r) => Array.from({ length: 9 }, (_, k) => P(rod(12 + k * 30 + r * 14, 8 + r * 9, 26 + k * 30 + r * 14, 8 + r * 9, 1.2), '#7ac8e8', 25))).map((p) => ({ ...p, tall: 0.4 })).reverse(),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 28631, { cast: 4 }), wall(0, W, top, '#8adcf0', { seed: 28633, rough: 0.8 }),
  ]);
}
/** El cardumen: todos para un lado, menos uno. */
function paredonPeces() {
  const W = 258;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 28641 + i));
  const uno = (x, u, s, color, d, i) => [P(blob(x + d * 7 * s, u + 2 * s, 1.1 * s), NEGRO, i), P(blob(x + d * 6.6 * s, u + 2 * s, 2.7 * s), BLANCO, i), P(rod(x - d * 1 * s, u - 6 * s, x - d * 1 * s, u + 6 * s, 1.3 * s), BLANCO, i), P(join(0, blob(x, u, 13 * s, 8 * s), pts([x - d * 10 * s, u], [x - d * 21 * s, u + 8 * s], [x - d * 21 * s, u - 8 * s])), color, i)];
  const lugares = [[40, 72], [92, 76], [146, 72], [200, 76], [66, 48], [122, 46], [178, 50], [232, 48], [40, 22], [94, 24], [216, 22]];
  return casa(W, '#f0a06a', top, [
    ...lugares.flatMap(([x, u], i) => uno(x, u, 1, ['#3f8fc0', '#3fa8a0', '#4a7ad0'][i % 3], 1, i)), ...uno(156, 23, 1.15, '#e8432f', -1, 12), ...[[16, 50, 3], [22, 58, 2], [116, 88, 2.4], [172, 88, 2]].map(([x, u, r], i) => P(blob(x, u, r), BLANCO, 14 + i)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 28661, { cast: 4 }), wall(0, W, top, '#ffc48a', { seed: 28663, rough: 0.8 }),
  ]);
}
/** El paredón de los juncos, con lugar para una cartelera. */
function paredonJuncos() {
  const W = 206;
  const junco = (x, h, i) => [liso(rod(x, h - 12, x + 1, h, 2.6), '#8a5230', 9, 28681 + i, { bevel: 2, cast: 3 }), pieza(rod(x - 2, -2, x, h - 10, 0.9), '#5a9a4a', 7, { cast: 2 })];
  return casa(W, '#d8c0a8', 100, [
    ...[[8, 60], [17, 74], [25, 54], [183, 58], [191, 76], [199, 62]].flatMap(([x, h], i) => junco(x, h, i)), bush(16, 6, 20, 12, 28691, { leaves: 50, size: 3.4 }), bush(191, 6, 20, 12, 28693, { leaves: 50, size: 3.4 }), bush(60, 101, 40, 6, 28695, { leaves: 60, size: 3, flowers: ['#ffffff', '#ffe14d'], blooms: 14 }), bush(150, 101, 40, 6, 28697, { leaves: 60, size: 3, flowers: ['#ffffff', '#ffe14d'], blooms: 14 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 28699, cast: 4 }),
    { ...plinth(0, W, 8, '#8a7a6a', { seed: 28701 }), soft: true }, brickWall(0, W, 100, { seed: 28703, colors: ['#d0b8a0', '#dcc8b0', '#c0a890'], mortar: '#f4ecdc' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Rabas en cucurucho, con limón. */
const esquinaRabas = () => esquina({
  side: 'left', wall: '#a8dce8', trim: '#ffffff', front: '#24688a', name: 'RABAS', board: { bg: '#e8703a', fg: '#ffffff', edge: '#ffe14d', cap: 12.4, lit: BLANCO }, stripes: ['#3f9ac8', '#ffffff'], back: '#fffaf0', lit: '#ffe0a0', seed: 28720,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 28721 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const cono = (x, u, s, i) => [...[[-7, 32], [0, 35], [7, 32], [-4, 39], [4, 39]].map(([dx, du], k) => liso(ring(blob(x + dx * s, u + du * s, 5 * s), blob(x + dx * s, u + du * s, 2 * s)), k % 2 ? '#f0b04a' : '#e89a34', 14 + (k % 3), 28723 + i * 5 + k, { bevel: 1.8, cast: 2 })), ...[-4, 2].map((dx) => pieza(rod(x + dx * s, u + 8 * s, x + (dx - 2) * s, u + 26 * s, 0.9 * s), '#e8432f', 20)), liso(pts([x - 12 * s, u + 30 * s], [x + 12 * s, u + 30 * s], [x + 2 * s, u + 1 * s], [x - 2 * s, u + 1 * s]), '#fff8e8', 18, 28735 + i, { bevel: 2, cast: 4 })];
    const limon = (x, i) => liso(join(1, blob(x, u0 + 5, 6.4, 5), blob(x + 6.4, u0 + 5, 2, 1.6)), '#ffe02a', 11, 28741 + i, { bevel: 3, cast: 3, shine: 0.6 });
    return adentro(cono(X(0.24), u0 + 15, 0.86, 0), cono(X(0.76), u0 + 15, 0.86, 1), c.hangingLamp(X(0.5), u0 + 46, u0 + 62, '#e8703a'), c.board(x0, x1, u0 + 14, '#c98d4e', 2.6), [0.14, 0.38, 0.62, 0.86].map((k, i) => limon(X(k), i))); },
});
/** Sandías caladas, en tajadas. */
const esquinaSandias = () => esquina({
  side: 'right', wall: '#ffc8b0', trim: '#fffdf0', front: '#2f7a4a', name: 'SANDÍAS', board: { bg: '#2f9a54', fg: '#ffffff', edge: '#ff6a6a', cap: 11.4, lit: BLANCO }, stripes: ['#e8504f', '#f4fff0'], back: '#fffff4', lit: '#ffe9b0', seed: 28750,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fffdf0', { seed: 28751, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const entera = (x, u, r, i) => [...[-0.62, -0.2, 0.24, 0.64].map((k) => pieza(curva([[x + k * r * 1.1, u + r * 0.68 * Math.sqrt(1 - k * k)], [x + k * r * 1.36, u], [x + k * r * 1.1, u - r * 0.68 * Math.sqrt(1 - k * k)]], r * 0.07), '#1f6a34', 16)), liso(blob(x, u, r * 1.24, r), '#5ab84a', 11, 28753 + i, { bevel: 7, cast: 5, shine: 0.7 })];
    const tajada = (x, u, s, i) => { const media = (r, w) => pts(...Array.from({ length: 13 }, (_, k) => polar(x, u + 22 * s, r * s, Math.PI + (k / 12) * Math.PI)), [x + w * s, u + 22 * s]); return [...[[-9, 15], [-3, 11], [3, 15], [9, 14], [0, 18]].map(([dx, du]) => pieza(blob(x + dx * s, u + du * s, 0.9 * s, 1.5 * s), NEGRO, 17)), liso(media(17, 17), '#f04a4a', 14, 28761 + i, { bevel: 2, shine: 0.5 }), pieza(media(19, 19), '#f4ffd8', 12), liso(media(22, 22), '#3f9a44', 10, 28765 + i, { bevel: 2, cast: 4 })]; };
    return adentro(tajada(X(0.24), u0 + 16, 1.06, 0), tajada(X(0.76), u0 + 16, 1.06, 1), entera(X(0.5), u0 + 27, 12, 0), c.board(x0, x1, u0 + 15, '#f0f4d8', 2.6), [0.16, 0.5, 0.84].map((k, i) => entera(X(k), u0 + 6, 6.4, 1 + i))); },
});

export const NUNEZ = {
  'club-remo': clubRemo,
  'casa-parlante': parlante,
  'casa-sumergible': sumergible,
  'casa-pecera': pecera,
  'casa-cangrejo': cangrejo,
  'casa-ola': ola,
  'casa-robot': robot,
  'casa-caracol': caracol,
  tablas,
  antiparras,
  baterias,
  salvavidas,
  ojotas,
  microfonos,
  veleritos,
  'paredon-nadadora': paredonNadadora,
  'paredon-peces': paredonPeces,
  'paredon-juncos': paredonJuncos,
  'esquina-rabas': esquinaRabas,
  'esquina-sandias': esquinaSandias,
};
