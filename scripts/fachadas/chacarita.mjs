// Las casas de Chacarita, el reino más chico del mundo: el castillo, la dragona, el yelmo, la corona, el unicornio, el príncipe sapo,
// el escudo y la catapulta; los negocios para armar caballeros, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni escudos de nadie, ni edificios copiados.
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
/** Sillares: las piedras grandes de los castillos, cada una con su tono. */
const sillares = (d, a, b, tall, more = {}) => ({
  d,
  color: (x, y) => { const fila = Math.floor(y / 11); const px = x + (fila % 2) * 9; const junta = mod(y, 11) < 1 || mod(px, 18) < 1; return junta ? hex(b) : mixColor(hex(a), hex(b), 0.24 * (1 + Math.sin(fila * 2.7 + Math.floor(px / 18) * 4.1)) * 0.5); },
  tall, bevel: 3, skin: 0.6, cast: 7, ...more,
});
/** Las almenas: los dientes de arriba de un muro. */
const almenas = (x0, x1, u, n, w = 9, h = 9) => join(0.6, ...Array.from({ length: n }, (_, i) => { const x = lerp(x0 + w / 2, x1 - w / 2, i / (n - 1)); return rect(x - w / 2, u - 3, x + w / 2, u + h, 1); }));
/** Un banderín al viento, con su mástil. */
const banderin = (x, u, h, col, i, d = 1) => [liso(pts([x, u + h], [x + d * 19, u + h - 5], [x, u + h - 11]), col, 13, 39900 + i, { bevel: 1.4 }), liso(rod(x, u, x, u + h + 1, 1.2), '#8a5a34', 12, 39920 + i, { bevel: 1 }), pieza(blob(x, u + h + 2.6, 2), ORO, 14, { shine: 0.9 })];
/** El contorno de un escudo, con la punta para abajo. */
const forma = (x, u, w, h) => join(0, pts([x - w, u + h], [x + w, u + h], [x + w, u + h * 0.5], [x + w * 0.8, u + h * 0.27], [x + w * 0.45, u + h * 0.1], [x, u], [x - w * 0.45, u + h * 0.1], [x - w * 0.8, u + h * 0.27], [x - w, u + h * 0.5]));
/** Una corona de cinco puntas, con sus bolitas. */
const coronita = (x, u, s, tall, i, col = ORO) => [
  ...[-1, -0.5, 0, 0.5, 1].map((k) => pieza(blob(x + k * 11 * s, u + (16 - Math.abs(k) * 1.4) * s, 1.9 * s), k % 1 ? '#4fd0e0' : ROJO, tall + 2, { shine: 1 })), ...[-0.6, 0, 0.6].map((k, j) => pieza(blob(x + k * 9.6 * s, u + 3 * s, 1.5 * s), ['#4fd0e0', ROJO, '#6fd08a'][j], tall + 3, { shine: 1 })),
  liso(join(0.6 * s, rect(x - 10 * s, u, x + 10 * s, u + 6 * s, 1 * s), ...[-1, -0.5, 0, 0.5, 1].map((k) => pts([x + (k * 8.4 - 2.6) * s, u + 4 * s], [x + (k * 8.4 + 2.6) * s, u + 4 * s], [x + k * 11 * s, u + (15 - Math.abs(k) * 1.4) * s]))), col, tall, 39940 + i, { bevel: 2 * s, shine: 0.9, cast: 3 }),
];
/** Una espada de madera, con la punta para el lado `g`. */
const espada = (x, u, l, g, col, tall, i, s = 1) => { const E = (a, b) => [x + a * Math.cos(g) - b * Math.sin(g), u + a * Math.sin(g) + b * Math.cos(g)]; return [liso(rod(...E(l * 0.2, -6 * s), ...E(l * 0.2, 6 * s), 1.7 * s), ORO, tall + 2, 39960 + i, { bevel: 1.4, shine: 0.8 }), liso(rod(...E(0, 0), ...E(l * 0.2, 0), 1.8 * s), col, tall + 1, 39970 + i, { bevel: 1.4 }), pieza(blob(...E(-1.4 * s, 0), 2.4 * s), ORO, tall + 2, { shine: 0.9 }), liso(pts(E(l * 0.2, 3 * s), E(l * 0.88, 2.6 * s), E(l, 0), E(l * 0.88, -2.6 * s), E(l * 0.2, -3 * s)), '#e4d0a4', tall, 39980 + i, { bevel: 1.8 * s, cast: 3, shine: 0.3 })]; };

// ================================================================== casas

/** El castillo: el puente se levanta a la hora de la siesta. */
function castillo() {
  const W = 392;
  const m = 196;
  const torre = (x, i) => [
    alto(windowAt(x, 60, 18, 26, { trim: CREMA, frame: '#7a5a8a', arch: 9, seed: 39001 + i, sill: false, border: 3 }), 22), alto(ojoDeBuey(x, 34, 6.4, CREMA, 39003 + i), 22),
    banderin(x, 122, 8, [ROJO, AZUL][i], i, i ? 1 : -1), liso(pts([x - 33, 98], [x + 33, 98], [x, 128]), ['#e0503f', '#4a86d8'][i], 24, 39005 + i, { bevel: 7, cast: 8 }), sillares(join(1, rect(x - 28, -4, x + 28, 98, 2), rect(x - 31, 90, x + 31, 100, 2)), '#e8dcc8', '#b8a890', 18, { bevel: 9, cast: 9 }),
  ];
  return casa(W, '#b8d8f0', 130, [
    // El puente levadizo con sus cadenas, la reja a medio subir y la puerta.
    ...[-1, 1].map((d) => Array.from({ length: 9 }, (_, k) => pieza(blob(m + d * (27 + k * 1.5), 58 - k * 6, 2.3, 2.9), k % 2 ? '#7a8494' : '#a0acbc', 30, { shine: 0.7 }))).flat(), { d: pts([m - 30, 7], [m + 30, 7], [m + 42, -4], [m - 42, -4]), color: (x) => mixColor(hex('#c88a4a'), hex('#7a4a20'), mod(x - m, 9) < 1.2 ? 1 : 0.1), tall: 33, bevel: 3, skin: 0.4, cast: 5 },
    alto(door(m, 40, 48, '#a85a2a', { rise: 20, trim: CREMA, seed: 39011 }), 14), ...[-12, -4, 4, 12].map((k) => pieza(join(0, rod(m + k, 57, m + k, 70, 1.3), pts([m + k - 2, 58], [m + k + 2, 58], [m + k, 53])), '#5a6070', 24, { shine: 0.5 })), liso(arco(m, 48, 27, 0, Math.PI, 4), '#d0b48c', 19, 39013, { bevel: 3 }),
    [0, 1].map((i) => torre(i ? 322 : 70, i)), [-1, 1].map((d, i) => [alto(windowAt(m + d * 60, 34, 22, 28, { trim: CREMA, frame: '#7a5a8a', arch: 11, seed: 39015 + i }), 12), alto(flowerBox(m + d * 60, 25, 30, 39017 + i, { flowers: [ROJO, '#ffcf3a'] }), 12)]),
    // El escudo de la casa, con un hueso.
    pieza(join(0.6, rod(m - 6, 88, m + 6, 88, 1.8), ...[-1, 1].flatMap((d) => [blob(m + d * 7, 90, 2.6), blob(m + d * 7, 86, 2.6)])), BLANCO, 20), liso(forma(m, 76, 14, 22), AZUL, 16, 39019, { bevel: 3, shine: 0.5 }), liso(forma(m, 73, 17, 27), ORO, 14, 39020, { bevel: 3, shine: 0.8, cast: 4 }),
    sillares(join(0, rect(90, -4, 302, 100, 1), almenas(98, 294, 100, 9, 12, 11)), '#f0e4d0', '#c0b098', 9, { bevel: 3, cast: 7 }), Array.from({ length: 20 }, (_, i) => liso(blob(i * 21 - 4, -3, 14, 9), i % 2 ? '#5ab4e4' : '#3f98d0', 28 + (i % 2), 39021 + (i % 4), { bevel: 4, cast: 3, shine: 0.6 })),
    wall(0, W, 22, '#8abc6a', { seed: 39027, damp: 0.1 }), cielo(W, 39029),
  ], { lamps: [{ x: 70, up: 72, r: 30, k: 0.9 }, { x: 322, up: 72, r: 30, k: 0.9 }, { x: m - 60, up: 48, r: 28, k: 0.8 }, { x: m + 60, up: 48, r: 28, k: 0.8 }] });
}

/** La dragona: echa humo solamente cuando hace tostadas. */
function dragona() {
  const W = 384;
  const m = 170;
  const V = ['#5fc06a', '#4aa858', '#d8f0a0'];
  const pua = (x, u, g, r, i) => liso(pts(polar(x, u, r, g), polar(x, u, r * 0.7, g + 2), polar(x, u, r * 0.7, g - 2)), '#ffb03a', 11, 39041 + (i % 6), { bevel: 2.4, cast: 3 });
  const ala = (d, i) => [...[0, 1, 2].map((k) => liso(rod(m + d * 44, 66, m + d * (66 + k * 22), 122 - k * 17, 2.4), V[1], 9, 39047 + k + i * 3, { bevel: 2 })), liso(join(3, pts([m + d * 40, 56], [m + d * 62, 124], [m + d * 80, 100]), pts([m + d * 40, 56], [m + d * 88, 108], [m + d * 98, 84]), pts([m + d * 40, 50], [m + d * 112, 90], [m + d * 84, 56])), '#ff9a4a', 6, 39053 + i, { bevel: 3, cast: 7 })];
  return casa(W, '#f4d8e8', 130, [
    // La cabeza, apoyada al lado de la puerta, con un ojo abierto.
    ...[266, 300].map((x, i) => [pieza(blob(x + 1, 66, 2.4, 4.4), NEGRO, 48), pieza(blob(x + 2, 68, 1.3), BLANCO, 50), liso(blob(x, 66, 8, 9), '#fff2a8', 44, 39055 + i, { bevel: 3 }), liso(blob(x, 68, 11.4, 12), V[0], 41, 39057 + i, { bevel: 5 }), liso(pts([x - 6, 78], [x + 6, 78], [x + (i ? 11 : -11), 98]), CREMA, 36, 39059 + i, { bevel: 3, cast: 3 })]), ...[270, 298].map((x) => pieza(blob(x, 38, 2.8, 3.6), '#2f7a42', 46)),
    pieza(curva([[250, 26], [262, 21], [284, 19], [306, 21], [318, 26]], 1.4), '#2f7a42', 45), ...[262, 306].map((x) => pieza(pts([x - 3, 22], [x + 3, 22], [x, 15]), BLANCO, 46)), liso(join(10, blob(284, 30, 38, 20), blob(283, 56, 31, 24)), V[0], 32, 39061, { bevel: 14, cast: 9 }),
    // El corazón de humo.
    ...[[332, 50, 5], [342, 64, 7]].map(([x, u, r], i) => liso(blob(x, u, r), '#f8f4ff', 20, 39063 + i, { bevel: 4 })), liso(join(3, blob(340, 90, 9), blob(355, 90, 9), pts([332, 86], [363, 86], [347, 70])), '#fff4fa', 20, 39065, { bevel: 6, cast: 4 }),
    // La panza con la puerta y las ventanas.
    alto(door(m, 38, 46, '#e8567a', { rise: 14, trim: '#fff0b0', seed: 39067 }), 26), alto(ojoDeBuey(m - 40, 52, 9, '#fff0b0', 39069), 26), alto(ojoDeBuey(m + 40, 52, 9, '#fff0b0', 39070), 26), ...[0, 1, 2, 3].map((k) => pieza(arco(m, 20, 40 + k * 9, 0.9, Math.PI - 0.9, 0.9), '#a8d078', 22)), liso(blob(m, 28, 58, 56), V[2], 17, 39071, { bevel: 10 }), ...Array.from({ length: 9 }, (_, i) => { const a = 0.42 + i * 0.29; return pua(m + 82 * Math.cos(a), 26 + 76 * Math.sin(a), a, 13, i); }), liso(blob(m, 26, 82, 74), V[0], 13, 39073, { bevel: 18, cast: 9 }),
    // La cola, que da la vuelta, y las patas.
    liso(pts([14, 74], [36, 70], [26, 50]), '#ffb03a', 25, 39075, { bevel: 4, cast: 4 }), liso(join(3, curva([[92, 8], [58, 8], [34, 16], [22, 34], [25, 56]], 9)), V[1], 22, 39076, { bevel: 7, cast: 7 }), ...[-1, 1].flatMap((d) => [...[-8, 0, 8].map((k) => pieza(blob(m + d * 54 + k, 0, 3.4, 4), CREMA, 36)), liso(blob(m + d * 54, 6, 17, 12), V[1], 30, 39077 + d, { bevel: 7, cast: 5 })]), ala(-1, 0), ala(1, 1),
    windowAt(354, 14, 26, 32, { trim: BLANCO, frame: '#a85a8a', seed: 39081 }), molding(0, W, [[76, 84, 4]], BLANCO, { seed: 39083, cast: 5 }), plinth(0, W, 9, '#b87a9a', { seed: 39085 }), wall(0, W, 82, '#f4b4d0', { seed: 39087, damp: 0.1 }), cielo(W, 39089),
  ], { lamps: [{ x: m - 40, up: 52, r: 24, k: 0.9 }, { x: m + 40, up: 52, r: 24, k: 0.9 }, { x: 354, up: 30, r: 24, k: 0.7 }] });
}

/** El yelmo: para mirar quién toca el timbre hay que levantar la visera. */
function yelmo() {
  const W = 344;
  const m = 132;
  return casa(W, '#d8e0f0', 128, [
    alto(door(m, 38, 44, '#c8323a', { rise: 13, trim: '#ffe08a', seed: 39101 }), 32),
    // La visera, con las ranuras por donde se ve la luz.
    ...[-1, 1].map((d) => [0, 1].map((k) => ({ d: rect(m + d * 25 - 17, 74 + k * 10, m + d * 25 + 17, 79 + k * 10, 2.2), color: hex('#3a3f58'), tall: 34, bevel: 0.6, lit: hex('#ffd98c') }))).flat(), ...[-1, 1].flatMap((d) => [liso(blob(m + d * 58, 76, 7), ORO, 38, 39103 + d, { bevel: 4, shine: 0.9 }), ...[0, 1, 2].map((k) => pieza(blob(m + d * (30 + k * 8), 58, 1.8), '#4a5068', 34))]), liso(rect(m - 2.4, 56, m + 2.4, 112, 1.4), ORO, 35, 39107, { bevel: 2, shine: 0.9 }),
    liso(join(6, rect(m - 56, 62, m + 56, 94, 12), pts([m - 46, 66], [m + 46, 66], [m, 48])), '#b8c6d8', 28, 39109, { bevel: 9, shine: 0.8, cast: 7 }), liso(join(10, blob(m, 80, 58, 44), rect(m - 58, 30, m + 58, 80, 8)), '#93a4bc', 18, 39111, { bevel: 18, shine: 0.8, cast: 9 }), liso(rect(m - 72, -4, m + 72, 28, 7), '#a8b8cc', 24, 39113, { bevel: 7, shine: 0.7, cast: 7 }), ...[-60, -42, 42, 60].map((k) => pieza(blob(m + k, 21, 2.6), ORO, 34, { shine: 0.9 })),
    // El penacho.
    ...[0, 1, 2, 3, 4].map((k) => liso(curva([[m, 118], [m + 14 + k * 9, 128 - k * 2.4], [m + 34 + k * 11, 126 - k * 9], [m + 48 + k * 9, 114 - k * 14]], 6 - k * 0.4), k % 2 ? '#ff6a5a' : ROJO, 15 - k, 39115 + k, { bevel: 5, cast: 4 })),
    windowAt(28, 28, 28, 38, { trim: BLANCO, frame: '#5a6a9a', arch: 10, seed: 39121 }), flowerBox(28, 18, 34, 39123, { flowers: [ROJO, '#ffcf3a'] }), windowAt(320, 28, 28, 38, { trim: BLANCO, frame: '#5a6a9a', arch: 10, seed: 39125 }),
    molding(0, W, [[78, 86, 4]], BLANCO, { seed: 39127, cast: 5 }), plinth(0, W, 9, '#7a88b0', { seed: 39129 }), wall(0, W, 84, '#b4c4ec', { seed: 39131, damp: 0.1 }), cielo(W, 39133),
  ], { lamps: [{ x: 28, up: 48, r: 28, k: 0.7 }, { x: 320, up: 48, r: 28, k: 0.7 }, { x: m - 25, up: 81, r: 24, k: 0.7 }, { x: m + 25, up: 81, r: 24, k: 0.7 }] });
}

/** La corona: queda un poco grande, pero ya va a crecer. */
function corona() {
  const W = 356;
  const m = 142;
  const punta = (k, i) => [liso(blob(m + k * 47, 116 - Math.abs(k) * 5, 7), ['#4fd0e0', ROJO, '#ffffff', ROJO, '#4fd0e0'][i], 24, 39141 + i, { bevel: 5, shine: 1, cast: 3 }), liso(pts([m + k * 41 - 17, 70], [m + k * 41 + 17, 70], [m + k * 47, 112 - Math.abs(k) * 5]), '#f0b83a', 17 + (i % 2), 39147 + i, { bevel: 6, shine: 0.8, cast: 6 })];
  return casa(W, '#f0dcf4', 126, [
    alto(door(m, 38, 46, '#8a4ab0', { rise: 14, trim: CREMA, seed: 39153 }), 30), [-2, -1, 0, 1, 2].map((k, i) => punta(k, i)),
    // Las piedras preciosas, que son ventanas.
    [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 44, 45, 11, '#ff9ab8', 39155 + i), 24)), ...[-1, 1].flatMap((d) => [liso(blob(m + d * 72, 45, 5, 8), '#4fd0a0', 26, 39157 + d, { bevel: 4, shine: 1 }), liso(pts([m + d * 20, 78], [m + d * 26, 72], [m + d * 20, 66], [m + d * 14, 72]), '#4fd0e0', 27, 39159 + d, { bevel: 3, shine: 1 })]), ...Array.from({ length: 13 }, (_, i) => pieza(blob(m - 84 + i * 14, 23, 2.8), '#fff4d0', 28, { shine: 1 })),
    liso(rect(m - 90, 18, m + 90, 28, 3), '#ffd05a', 25, 39161, { bevel: 4, shine: 0.9, cast: 4 }), liso(rect(m - 90, 62, m + 90, 70, 3), '#ffd05a', 25, 39163, { bevel: 4, shine: 0.9, cast: 4 }), liso(rect(m - 86, 18, m + 86, 72, 6), '#e8a830', 20, 39165, { bevel: 8, shine: 0.7, cast: 8 }), liso(blob(m, 74, 70, 26), '#c8323a', 12, 39167, { bevel: 14 }),
    // El almohadón.
    ...[-1, 1].flatMap((d) => [...[-5, 0, 5].map((k) => pieza(rod(m + d * 108 + k * 0.5, 6, m + d * 110 + k, -4, 1.6), ORO, 30)), liso(blob(m + d * 108, 9, 6), ORO, 31, 39169 + d, { bevel: 4, shine: 0.8 })]), liso(join(6, rect(m - 104, -4, m + 104, 16, 9)), '#d83a5a', 22, 39173, { bevel: 9, cast: 7 }),
    windowAt(330, 26, 28, 38, { trim: BLANCO, frame: '#8a5aa8', arch: 10, seed: 39175 }), flowerBox(330, 16, 34, 39177, { flowers: ['#ff8ab4', BLANCO] }),
    molding(0, W, [[76, 84, 4]], BLANCO, { seed: 39179, cast: 5 }), plinth(0, W, 9, '#9a78b0', { seed: 39181 }), wall(0, W, 82, '#d4b0e4', { seed: 39183, damp: 0.1 }), cielo(W, 39185),
  ], { lamps: [{ x: m - 44, up: 45, r: 28, k: 0.9 }, { x: m + 44, up: 45, r: 28, k: 0.9 }, { x: 330, up: 46, r: 28, k: 0.7 }] });
}

/** El unicornio: el cuerno es la antena de la tele. */
function unicornio() {
  const W = 356;
  const m = 178;
  const CRIN = ['#ff8ab4', '#ffcf5a', '#8adcc0', '#8ab8f8', '#c8a0f0'];
  const cuerno = (k) => [lerp(104, 84, k), lerp(108, 130, k)];
  return casa(W, '#c8ecf0', 130, [
    // La crin, un rulo de cada color.
    ...CRIN.flatMap((col, i) => [liso(curva([[142 + i * 7, 116 - i * 2], [166 + i * 9, 110 - i * 4], [184 + i * 9, 86 - i * 3], [192 + i * 9, 58], [204 + i * 9, 30], [214 + i * 10, 12]], 7), col, 24 - i, 39201 + i, { bevel: 5, cast: 5 })]), liso(curva([[134, 116], [122, 108], [118, 96]], 6), CRIN[0], 36, 39207, { bevel: 4 }), liso(curva([[140, 118], [130, 112], [128, 100]], 5), CRIN[1], 35, 39208, { bevel: 4 }),
    // La cara, de costado.
    pieza(blob(119, 86, 4.6, 6), NEGRO, 40), pieza(blob(117.6, 88.4, 1.8), BLANCO, 42), ...[-1, 0, 1].map((k) => pieza(rod(123 + k * 0.6, 91 + k * 3, 129, 94 + k * 4, 0.9), NEGRO, 40)), liso(blob(127, 72, 6.4, 4), '#ffb4c8', 33, 39209, { bevel: 2 }), pieza(blob(76, 62, 2.4, 3), '#d88aa4', 38), pieza(curva([[74, 51], [84, 48], [95, 52]], 1.2), '#c87a94', 38), liso(blob(80, 58, 17, 15), '#ffd8e2', 33, 39210, { bevel: 7 }),
    ...[0.12, 0.34, 0.56, 0.78].map((k) => { const [x, u] = cuerno(k); const r = 6.6 * (1 - k * 0.8); return pieza(rod(x - r * 0.7, u - r * 0.8, x + r, u + r * 0.3, 1), '#e09a20', 38); }), liso(pts([97, 103], [111, 110], cuerno(1)), '#ffcf4a', 34, 39211, { bevel: 4, shine: 0.9, cast: 4 }), liso(pts([132, 104], [146, 102], [146, 124]), '#fdf6ff', 33, 39212, { bevel: 4, cast: 4 }),
    alto(door(m - 20, 38, 46, '#8a6ad0', { rise: 14, trim: '#ffe08a', seed: 39213 }), 30), liso(join(16, blob(124, 86, 32, 27), blob(86, 62, 25, 20), pts([116, 96], [160, 104], [206, -4], [112, -4])), '#fbf4ff', 26, 39215, { bevel: 14, cast: 9 }),
    windowAt(46, 14, 32, 30, { trim: BLANCO, frame: '#5a9ab0', seed: 39221 }), windowAt(306, 28, 38, 40, { trim: BLANCO, frame: '#5a9ab0', arch: 10, seed: 39223 }), flowerBox(306, 18, 44, 39225, { flowers: CRIN }), ...[[40, 66], [334, 74], [270, 72]].map(([x, u], i) => pieza(f.star(x, u, 5), '#fff4b0', 5)),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 39227, cast: 5 }), plinth(0, W, 9, '#6aa8b4', { seed: 39229 }), wall(0, W, 88, '#98d8e0', { seed: 39231, damp: 0.1 }), cielo(W, 39233),
  ], { lamps: [{ x: 46, up: 28, r: 26, k: 0.7 }, { x: 306, up: 48, r: 32, k: 0.7 }] });
}

/** El príncipe sapo: el beso, con turno previo. */
function principe() {
  const W = 364;
  const m = 140;
  const V = ['#7ac84a', '#5aa838', '#e4f4a8'];
  return casa(W, '#f8e4b8', 130, [
    coronita(m, 104, 1.7, 40, 0), ...[-1, 1].flatMap((d) => [pieza(blob(m + d * 33, 99, 5, 6), NEGRO, 40), pieza(blob(m + d * 31, 102, 1.8), BLANCO, 43), liso(blob(m + d * 33, 99, 11), BLANCO, 35, 39241 + d, { bevel: 4 }), liso(blob(m + d * 34, 98, 16), V[0], 30, 39243 + d, { bevel: 8, cast: 5 }), liso(blob(m + d * 52, 72, 7, 5), '#ff9a8a', 31, 39245 + d, { bevel: 2 }), pieza(blob(m + d * 5, 86, 1.4, 2), '#3f7a28', 34)]),
    pieza(curva([[m - 46, 78], [m - 28, 69], [m, 66], [m + 28, 69], [m + 46, 78]], 1.8), '#3f7a28', 34), liso(join(12, blob(m, 80, 62, 25)), V[0], 24, 39247, { bevel: 14, cast: 8 }),
    // La capa y la panza, con la puerta y dos botones que son ventanas.
    alto(door(m, 38, 44, '#3f7fd0', { rise: 13, trim: '#ffe08a', seed: 39249 }), 26), alto(ojoDeBuey(m - 35, 38, 7.6, '#ffe08a', 39251), 24), alto(ojoDeBuey(m + 35, 38, 7.6, '#ffe08a', 39252), 24), liso(blob(m, 26, 48, 38), V[2], 18, 39253, { bevel: 8 }),
    ...[-1, 1].flatMap((d) => [...[-10, 0, 10].map((k) => liso(blob(m + d * 74 + k, 0, 6, 5), V[0], 32, 39255 + k + 10, { bevel: 3 })), liso(blob(m + d * 66, 16, 23, 20), V[1], 24, 39257 + d, { bevel: 10, cast: 7 })]), liso(blob(m, 28, 68, 48), V[0], 13, 39259, { bevel: 14 }), liso(rect(m - 60, 58, m + 60, 66, 4), ORO, 12, 39261, { bevel: 3, shine: 0.8 }), liso(join(4, pts([m - 60, 66], [m + 60, 66], [m + 104, -4], [m - 104, -4])), '#d8323f', 8, 39263, { bevel: 7, cast: 8 }),
    windowAt(324, 28, 34, 38, { trim: BLANCO, frame: '#c8783a', arch: 10, seed: 39265 }), flowerBox(324, 18, 40, 39267, { flowers: [ROJO, '#ffffff'] }),
    molding(0, W, [[80, 88, 4]], BLANCO, { seed: 39269, cast: 5 }), plinth(0, W, 9, '#c89a5a', { seed: 39271 }), wall(0, W, 86, '#ffd07a', { seed: 39273, damp: 0.1 }), cielo(W, 39275),
  ], { lamps: [{ x: m - 35, up: 38, r: 22, k: 0.9 }, { x: m + 35, up: 38, r: 22, k: 0.9 }, { x: 324, up: 48, r: 30, k: 0.7 }] });
}

/** El escudo: el lema de la familia es «cierren que entra frío». */
function escudo() {
  const W = 348;
  const m = 136;
  const cuarto = (d, col, i) => ({ d, color: hex(col), tall: 20, bevel: 1.4, skin: 0.4, cast: 0, shine: 0.3, seed: i });
  return casa(W, '#d8ecd0', 130, [
    alto(door(m, 36, 42, '#ffcf3a', { rise: 13, trim: CREMA, seed: 39281 }), 32),
    // Los cuarteles: una pata, un mate, un hueso y una luna.
    ...[[0, 0], [-7, 7], [0, 10], [7, 7]].map(([x, u], i) => pieza(blob(m - 32 + x, 92 + u, i ? 3 : 6, i ? 3.6 : 5), BLANCO, 26)), pieza(rod(m + 34, 98, m + 42, 114, 1.4), PLATA, 27, { shine: 1 }), liso(join(1, blob(m + 32, 93, 9), rect(m + 26, 98, m + 38, 102, 1)), '#8a4a24', 26, 39283, { bevel: 4 }), pieza(blob(m + 32, 102, 6, 2), '#8ac84a', 28),
    pieza(join(0.6, rod(m - 40, 52, m - 28, 60, 2.2), blob(m - 42, 53, 3), blob(m - 39, 49, 3), blob(m - 29, 63, 3), blob(m - 26, 59, 3)), CREMA, 26), pieza(ring(blob(m + 35, 56, 9), blob(m + 39, 59, 8)), '#fff0a0', 26),
    ...[[-1, 1, ROJO], [1, 1, '#4fae6a'], [-1, -1, AZUL], [1, -1, '#7a4ab0']].map(([dx, du, col], i) => { const lado = dx > 0 ? [m + 3, m + 60] : [m - 60, m - 3]; const b = [lado, du > 0 ? [79, 124] : [-4, 73]]; const caja = rect(b[0][0], b[1][0], b[0][1], b[1][1], 0); const g = forma(m, 2, 58, 118); return cuarto(both(g, caja), col, i); }),
    liso(forma(m, -5, 66, 132), ORO, 17, 39285, { bevel: 5, shine: 0.8, cast: 9 }),
    // Las dos espadas cruzadas, por atrás.
    espada(m - 92, 20, 128, 0.72, '#8a4a24', 8, 0, 2), espada(m + 92, 20, 128, Math.PI - 0.72, '#8a4a24', 8, 1, 2),
    windowAt(322, 28, 32, 38, { trim: BLANCO, frame: '#5a8a4a', arch: 10, seed: 39291 }), flowerBox(322, 18, 38, 39293, { flowers: [ROJO, '#ffcf3a'] }),
    molding(0, W, [[80, 88, 4]], BLANCO, { seed: 39295, cast: 5 }), plinth(0, W, 9, '#7aa068', { seed: 39297 }), wall(0, W, 86, '#b4dca0', { seed: 39299, damp: 0.1 }), cielo(W, 39301),
  ], { lamps: [{ x: 322, up: 48, r: 30, k: 0.7 }, { x: m, up: 24, r: 40, k: 0.4 }] });
}

/** La catapulta: reparte el diario en toda la cuadra. */
function catapulta() {
  const W = 376;
  const m = 150;
  const madera = (d, tall, more = {}) => ({ d, color: (x, y) => mixColor(hex('#c8884a'), hex('#8a5426'), mod(y + Math.sin(x * 0.08) * 2, 8) < 1 ? 1 : 0.15), tall, bevel: 3.4, skin: 0.4, cast: 6, ...more });
  const rueda = (x, i) => [liso(blob(x, 16, 5), ORO, 40, 39311 + i, { bevel: 3, shine: 0.9 }), ...Array.from({ length: 8 }, (_, k) => pieza(rod(x, 16, ...polar(x, 16, 15, (k * TAU) / 8 + 0.2), 1.8), '#a86a30', 36, { bevel: 1.4 })), liso(ring(blob(x, 16, 21), blob(x, 16, 14)), '#7a4620', 37, 39313 + i, { bevel: 4, cast: 6 }), liso(blob(x, 16, 15), '#f0dcb8', 30, 39315 + i)];
  return casa(W, '#ffe0c8', 130, [
    [m - 84, m + 84].map((x, i) => rueda(x, i)), alto(door(m, 38, 46, '#3f9a8a', { rise: 14, trim: CREMA, seed: 39317 }), 28), [-1, 1].map((d, i) => alto(windowAt(m + d * 44, 32, 24, 22, { trim: CREMA, frame: '#7a4620', seed: 39319 + i, sill: false }), 24)),
    // El brazo, con el balde lleno de espuma, y las sogas.
    ...[[214, 122, 8], [226, 124, 9], [238, 118, 7]].map(([x, u, r], i) => liso(blob(x, u, r), i % 2 ? '#d8f0ff' : '#f4fbff', 18 + i, 39323 + i, { bevel: 6, shine: 1, cast: 3 })), liso(pts([204, 118], [248, 110], [238, 92], [212, 97]), '#e8432f', 22, 39327, { bevel: 5, cast: 6 }), liso(rod(212, 107, 242, 101, 1.6), ORO, 25, 39328, { shine: 0.8 }), liso(rod(m - 44, 60, 222, 98, 5), '#a86a30', 17, 39329, { bevel: 4, cast: 7 }), liso(blob(m + 14, 76, 6), ORO, 27, 39331, { bevel: 4, shine: 0.8 }), ...[-1, 1].map((d, i) => liso(rod(m + 14 + d * 30, 58, m + 14, 78, 4.4), '#8a5426', 22, 39333 + i, { bevel: 3, cast: 6 })), pieza(curva([[m - 44, 60], [m - 56, 50], [m - 60, 38]], 1.5), '#f0e0b8', 23),
    madera(rect(m - 108, 18, m + 108, 60, 4), 18, { bevel: 6, cast: 9 }), ...[-98, 98].map((k, i) => liso(blob(m + k, 50, 4), ORO, 26, 39335 + i, { bevel: 3, shine: 0.9 })), madera(rect(m - 100, -4, m + 100, 20, 1), 12, {}),
    windowAt(334, 28, 36, 40, { trim: BLANCO, frame: '#a8583a', arch: 10, seed: 39337 }), flowerBox(334, 18, 42, 39339, { flowers: ['#ffcf3a', ROJO] }),
    molding(0, W, [[82, 90, 4]], BLANCO, { seed: 39341, cast: 5 }), plinth(0, W, 9, '#b87a5a', { seed: 39343 }), wall(0, W, 88, '#ffb48a', { seed: 39345, damp: 0.1 }), cielo(W, 39347),
  ], { lamps: [{ x: m - 44, up: 42, r: 28, k: 0.8 }, { x: m + 44, up: 42, r: 28, k: 0.8 }, { x: 334, up: 48, r: 32, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];

/** Coronas: de fiesta, de entrecasa y de cumpleaños. */
const coronas = () => local({
  ...BASE, w: 212, wall: '#f8d8e4', seed: 39400, name: 'CORONAS', board: { bg: '#a82f5a', fg: '#ffffff', edge: '#ffe08a', cap: 12.6, lit: BLANCO }, stripes: ['#d8507a', '#fffaf4'], front: '#5f1634', back: '#fffafc',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const cojin = (x, u, w, col, i) => liso(rect(x - w, u, x + w, u + 7, 3.4), col, 15, 39401 + i, { bevel: 3 });
    return adentro([0.24, 0.75].map((k, i) => [coronita(X(k), u0 + 41, 0.96, 18, i, ['#d4dce6', ORO][i]), cojin(X(k), u0 + 34, 14.6, ['#3f7fd0', '#8a4ab0'][i], i)]), [0.17, 0.5, 0.83].map((k, i) => [coronita(X(k), u0 + 11, 0.98, 18, i + 2, ['#ff9a4a', ORO, '#6ac8a0'][i]), cojin(X(k), u0 + 4, 14, [ROJO, '#4fae6a', '#e8567a'][i], i + 2)]), estantes(x0, x1, u0)); },
});
/** Escudos: contra la lluvia y las indirectas. */
const escudos = () => local({
  ...BASE, w: 208, wall: '#c8dcf4', seed: 39430, name: 'ESCUDOS', board: { bg: '#2a4a9a', fg: '#ffffff', edge: '#ffcf3a', cap: 12.6, lit: BLANCO }, stripes: ['#4a72c8', '#fffbf0'], front: '#1a2c60', back: '#f8faff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, w, h, a, b, dib, i) => [dib === 0 ? pieza(f.star(x, u + h * 0.58, w * 0.5), ORO, 24, { shine: 0.8 }) : dib === 1 ? pieza(rect(x - w * 0.9, u + h * 0.5, x + w * 0.9, u + h * 0.68, 0.6), b, 22) : dib === 2 ? pieza(join(0.4, blob(x - w * 0.26, u + h * 0.64, w * 0.3), blob(x + w * 0.26, u + h * 0.64, w * 0.3), pts([x - w * 0.52, u + h * 0.58], [x + w * 0.52, u + h * 0.58], [x, u + h * 0.32])), b, 23) : pieza(blob(x, u + h * 0.58, w * 0.4), b, 23), liso(forma(x, u + h * 0.08, w * 0.84, h * 0.84), a, 19, 39431 + i, { bevel: 2, shine: 0.4 }), liso(forma(x, u, w, h), PLATA, 16, 39441 + i, { bevel: 2, shine: 0.9, cast: 4 })];
    return adentro(uno(X(0.24), u0 + 5, 22, 51, ROJO, BLANCO, 0, 0), uno(X(0.6), u0 + 36, 10, 21, '#4fae6a', '#ffe14d', 1, 1), uno(X(0.86), u0 + 36, 10, 21, '#8a4ab0', '#ffb0d0', 2, 2), uno(X(0.6), u0 + 5, 11.4, 25, '#ffb03a', '#c8323a', 2, 3), uno(X(0.86), u0 + 5, 11.4, 25, AZUL, '#fff0a0', 3, 4), c.board(X(0.46), x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Yelmos: se prueban sin apuro, y a veces no salen. */
const yelmos = () => local({
  ...BASE, w: 214, wall: '#d4e8d8', seed: 39460, name: 'YELMOS', board: { bg: '#3a5a4a', fg: '#ffffff', edge: '#ffcf3a', cap: 13.6, lit: BLANCO }, stripes: ['#5a8a72', '#fffbf0'], front: '#203a2e', back: '#f8fffa',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, metal, pluma, i) => [...[0, 1].map((k) => ({ d: rect(x - 6 * s, u + (13 + k * 4.4) * s, x + 6 * s, u + (15.2 + k * 4.4) * s, 0.8), color: hex('#2f3448'), tall: 25, bevel: 0.6 })), pieza(rect(x - 0.9 * s, u + 5 * s, x + 0.9 * s, u + 25 * s, 0.6), ORO, 27, { shine: 0.9 }), liso(join(2 * s, rect(x - 9.4 * s, u + 11 * s, x + 9.4 * s, u + 21 * s, 2 * s), pts([x - 7 * s, u + 13 * s], [x + 7 * s, u + 13 * s], [x, u + 5 * s])), metal, 21, 39461 + i, { bevel: 2.4 * s, shine: 0.9 }), liso(join(2 * s, blob(x, u + 16 * s, 10 * s, 11 * s), rect(x - 9 * s, u, x + 9 * s, u + 12 * s, 2 * s)), metal, 17, 39471 + i, { bevel: 5 * s, shine: 0.8, cast: 4 }), liso(curva([[x, u + 26 * s], [x + 6 * s, u + 31 * s], [x + 13 * s, u + 27 * s], [x + 15 * s, u + 19 * s]], 2.8 * s), pluma, 14, 39481 + i, { bevel: 2.4 })];
    return adentro(uno(X(0.22), u0 + 34, 0.72, '#c4d0de', ROJO, 0), uno(X(0.74), u0 + 34, 0.72, '#e8c050', AZUL, 1), uno(X(0.15), u0 + 4, 0.88, '#9ab0c8', '#ffcf3a', 2), uno(X(0.48), u0 + 4, 0.88, '#c4d0de', '#e8567a', 3), uno(X(0.81), u0 + 4, 0.88, '#d8a890', '#4fae6a', 4), estantes(x0, x1, u0)); },
});
/** Capas: ondean solas en la puerta. */
const capas = () => local({
  ...BASE, w: 200, wall: '#e4d4f4', seed: 39500, name: 'CAPAS', board: { bg: '#6a3a9a', fg: '#ffffff', edge: '#ffe08a', cap: 15, lit: BLANCO }, stripes: ['#8a5ac0', '#fffbf4'], front: '#3a1c5a', back: '#fcf8ff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, w, h, col, vivo, i) => [pieza(blob(x, u + h - 3, 2.4), ORO, 25, { shine: 0.9 }), liso(rect(x - w * 0.52, u + h - 6, x + w * 0.52, u + h, 2.4), vivo, 22, 39501 + i, { bevel: 2 }), { d: join(2, pts([x - w * 0.46, u + h - 3], [x + w * 0.46, u + h - 3], [x + w, u + 3], [x - w, u + 3]), ...[-0.72, -0.24, 0.24, 0.72].map((k) => blob(x + k * w, u + 3, w * 0.27, 3.4))), color: (px) => mixColor(hex(col), hex(NEGRO), 0.16 + 0.16 * Math.sin((px - x) * 0.62)), tall: 17, bevel: 3.4, skin: 0.3, cast: 4 }, pieza(rod(x, u + h, x, u0 + 68, 0.8), '#8a94a4', 14)];
    return adentro(uno(X(0.19), u0 + 6, 19, 50, ROJO, ORO, 0), uno(X(0.52), u0 + 6, 19, 50, AZUL, BLANCO, 1), uno(X(0.84), u0 + 6, 18, 50, '#3f9a5a', '#ffe14d', 2), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Espadas: de madera, con garantía de cosquillas. */
const espadas = () => local({
  ...BASE, w: 210, wall: '#f8e0b8', seed: 39530, name: 'ESPADAS', board: { bg: '#b85a1f', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#e0883a', '#fffaf0'], front: '#6a300c', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    return adentro(espada(X(0.5), u0 + 52, 60, 0, ROJO, 18, 2, 0.94), espada(X(0.95), u0 + 41.6, 60, Math.PI, AZUL, 18, 3, 0.94),
      // El barril lleno, y las más cortas paradas.
      [9, 20].map((k) => pieza(rect(X(0.26) - 17, u0 + k, X(0.26) + 17, u0 + k + 2.6, 1), '#7a8494', 23, { shine: 0.6 })), { d: join(3, rect(X(0.26) - 15, u0 + 4, X(0.26) + 15, u0 + 28, 2), blob(X(0.26), u0 + 16, 18, 11)), color: (x) => mixColor(hex('#c08448'), hex('#7a4a20'), mod(x, 6) < 0.9 ? 1 : 0.1), tall: 19, bevel: 5, skin: 0.4, cast: 4 }, ...[-0.26, -0.09, 0.09, 0.26].map((g, i) => espada(X(0.26) + g * 66, u0 + 46 - Math.abs(g) * 10, 34, -Math.PI / 2 - g * 0.9, ['#4fae6a', ROJO, '#8a4ab0', AZUL][i], 13, i + 4, 0.7)),
      [0.6, 0.76, 0.92].map((k, i) => espada(X(k), u0 + 33, 28, -Math.PI / 2, ['#e8567a', '#4fae6a', ROJO][i], 16, i + 8 - 8 * (i === 2), 0.9)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Estandartes: con el dibujo que uno elija, menos el del vecino. */
const estandartes = () => local({
  ...BASE, w: 226, wall: '#b8e4e0', seed: 39560, name: 'ESTANDARTES', board: { bg: '#1f6a72', fg: '#ffffff', edge: '#ffcf3a', cap: 9.4, lit: BLANCO }, stripes: ['#3f9aa0', '#fffbf0'], front: '#0f4046', back: '#f6ffff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, h, w, a, b, dib, i) => [dib === 0 ? pieza(f.star(x, u0 + 40, 7), ORO, 24) : dib === 1 ? pieza(join(0.5, blob(x - 3, u0 + 42, 3.6), blob(x + 3, u0 + 42, 3.6), pts([x - 6.4, u0 + 41], [x + 6.4, u0 + 41], [x, u0 + 32])), BLANCO, 24) : [pieza(blob(x, u0 + 37, 4.6, 3.8), BLANCO, 24), ...[-5, 0, 5].map((k) => pieza(blob(x + k, u0 + (k ? 43 : 45), 2, 2.4), BLANCO, 24))], { d: join(0, pts([x - w, u0 + 60], [x + w, u0 + 60], [x + w, u0 + 60 - h], [x, u0 + 70 - h], [x - w, u0 + 60 - h])), color: (px) => hex(px < x ? a : b), tall: 17, bevel: 2, skin: 0.4, cast: 4 }, liso(rod(x - w - 3, u0 + 60, x + w + 3, u0 + 60, 1.8), '#a86a30', 21, 39561 + i, { bevel: 1.4 }), ...[-1, 1].map((d) => pieza(blob(x + d * (w + 4), u0 + 60, 2.6), ORO, 23, { shine: 0.9 }))].flat();
    return adentro(uno(X(0.18), 50, 15, ROJO, '#c8323a', 0, 0), uno(X(0.5), 54, 16, AZUL, '#2f62b0', 1, 1), uno(X(0.82), 50, 15, '#4fae6a', '#3a8f54', 2, 2), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Pergaminos: los contratos salen con moño. */
const pergaminos = () => local({
  ...BASE, w: 222, wall: '#ecdcc0', seed: 39600, name: 'PERGAMINOS', board: { bg: '#7a4a1f', fg: '#ffffff', edge: '#ffe08a', cap: 10.4, lit: BLANCO }, stripes: ['#a8703a', '#fffaf0'], front: '#42240c', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const abierto = (x, u, w, h, i) => [liso(blob(x + w * 0.5, u + 7, 4.6), '#d8323f', 24, 39601 + i, { bevel: 3, shine: 0.8 }), ...[0.76, 0.64, 0.52, 0.4].map((k, j) => pieza(rod(x - w * 0.7, u + h * k, x + w * (j === 3 ? 0.1 : 0.7), u + h * k, 0.7), '#8a6a4a', 21)), liso(rect(x - w, u, x + w, u + h, 1), '#fff0cc', 15, 39603 + i, { bevel: 1.4, cast: 4 }), ...[0, 1].map((k) => liso(rod(x - w - 2, u + k * h, x + w + 2, u + k * h, 3), '#f0d8a0', 19, 39605 + i * 2 + k, { bevel: 2.4, cast: 2 }))];
    const rollo = (x, u, l, col, i) => [pieza(blob(x + l, u, 1.3, 1.8), '#a8803a', 24), liso(rect(x - 2.4, u - 4.6, x + 2.4, u + 4.6, 1), col, 23, 39611 + i, { bevel: 1.4 }), liso(rod(x - l, u, x + l, u, 4.4), i % 2 ? '#fff0cc' : '#f4dca8', 18, 39621 + i, { bevel: 3.4, cast: 3 })];
    const tintero = (x, u) => [liso(curva([[x + 2, u + 12], [x + 8, u + 24], [x + 17, u + 32]], 2.4), BLANCO, 20, 39631, { bevel: 1.8 }), liso(join(1, blob(x, u + 6, 9, 6.4), rect(x - 4, u + 9, x + 4, u + 14, 1)), '#3a4a9a', 18, 39633, { bevel: 4, shine: 0.9, cast: 3 })];
    return adentro(abierto(X(0.24), u0 + 10, 23, 48, 0), [[0.62, 9], [0.86, 9], [0.74, 17.4]].map(([k, u], i) => rollo(X(k), u0 + u, 12, [ROJO, AZUL, '#4fae6a'][i], i)), tintero(X(0.6), u0 + 38), rollo(X(0.86), u0 + 43, 11, '#8a4ab0', 3), c.board(X(0.47), x1, u0 + 38, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});

// ================================================================== paredones

/** La justa: dos caballeros en perro salchicha, con lanzas de pan. */
function paredonJusta() {
  const W = 276;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 39651 + i));
  const jinete = (x, d, perro, casaca, i) => [
    P(rod(x + d * 6, 56, x + d * 52, 60, 2.8), '#e8b060', 1), ...[0.4, 0.6, 0.8].map((k) => P(rod(x + d * (6 + 46 * k), 59 + k * 3, x + d * (9 + 46 * k), 55 + k * 3, 0.7), '#a86a2a', 2)), P(rect(x - 6, 72, x + 6, 74.6, 0.6), NEGRO, 3), P(join(2, blob(x, 74, 9, 10), rect(x - 8, 63, x + 8, 72, 2)), '#d4dce6', 4), P(curva([[x, 84], [x - d * 7, 89], [x - d * 14, 85]], 2.6), casaca, 5), P(forma(x + d * 5, 44, 7, 16), '#ffcf3a', 6), P(pts([x - 8, 64], [x + 8, 64], [x + 10, 42], [x - 10, 42]), casaca, 7),
    P(blob(x + d * 38, 47, 1.7), NEGRO, 8), P(blob(x + d * 50, 43, 2.6), NEGRO, 8), P(blob(x + d * 31, 42, 4.6, 9), i ? '#5a3418' : '#a8642a', 9), P(join(4, blob(x + d * 38, 45, 9, 7), blob(x + d * 45, 42, 7, 4.6)), perro, 10), P(rect(x - 14, 26, x + 14, 43, 2), casaca, 11), P(join(4, rod(x - 26, 33, x + 26, 33, 9), rod(x + d * 26, 34, x + d * 34, 42, 6)), perro, 12), ...[-24, -16, 17, 25].map((k) => P(rod(x + k, 28, x + k + d * 2, 15, 3.4), perro, 13)), P(curva([[x - d * 32, 36], [x - d * 41, 42], [x - d * 44, 51]], 2), perro, 14),
  ];
  return casa(W, '#c8e8f8', top, [
    jinete(62, 1, '#c8803a', ROJO, 0), jinete(214, -1, '#8a5630', AZUL, 1), ...Array.from({ length: 10 }, (_, i) => P(pts([i * 28 - 2, 94], [i * 28 + 22, 94], [i * 28 + 10, 82]), ['#ffcf3a', ROJO, '#4fae6a', AZUL, '#ff8ab4'][i % 5], 15)), P(rect(-4, -4, W + 4, 15, 0), '#6ab04a', 16), P(rect(124, 12, 152, 24, 1), '#ffffff', 17), ...[0, 1, 2].map((k) => P(rect(124 + k * 10, 12, 129 + k * 10, 24, 0), ROJO, 18)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 39671, { cast: 4 }), wall(0, W, top, '#8accec', { seed: 39673, rough: 0.8 }),
  ]);
}
/** La dragona de las pompas: quiso echar fuego y le salió jabón. */
function paredonPompas() {
  const W = 268;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 39681 + i));
  return casa(W, '#f0d8f8', top, [
    P(blob(77, 63, 3), NEGRO, 1), P(blob(77, 63, 6), BLANCO, 2), P(blob(100, 56, 1.6), '#2f7a42', 3), P(curva([[86, 46], [96, 46], [106, 49]], 1.1), '#2f7a42', 3), P(pts([60, 70], [68, 72], [54, 86]), CREMA, 4), P(join(6, blob(76, 60, 16, 14), blob(96, 52, 14, 9)), '#6ad07a', 5), P(blob(48, 26, 14, 18), '#dcf4a8', 6), P(join(6, blob(44, 28, 26, 26), rod(56, 44, 70, 56, 11)), '#6ad07a', 7), P(pts([30, 44], [6, 84], [2, 52]), '#ff9a4a', 8), P(pts([30, 44], [30, 86], [8, 76]), '#ffb05a', 8), P(join(0, rod(24, 12, 60, 12, 6)), '#4aa858', 9),
    // Las pompas, cada una con su brillo, y el castillo adentro de la más grande.
    ...[[126, 56, 7], [142, 72, 10], [148, 42, 8], [172, 84, 7], [244, 78, 9], [254, 48, 7], [166, 26, 6]].flatMap(([x, u, r], i) => [P(blob(x - r * 0.34, u + r * 0.36, r * 0.24), BLANCO, 10), P(blob(x, u, r), ['#c8f0ff', '#ffd8ec', '#e0d8ff'][i % 3], 11)]),
    P(blob(188, 66, 3, 5), BLANCO, 10), ...[196, 210, 224].flatMap((x, i) => [P(pts([x - 7, i === 1 ? 64 : 54], [x + 7, i === 1 ? 64 : 54], [x, i === 1 ? 77 : 66]), [ROJO, AZUL, ROJO][i], 12), P(rect(x - 5.4, 30, x + 5.4, i === 1 ? 64 : 54, 0), '#fff0d0', 13)]), P(rect(205, 30, 215, 42, 4), '#8a5a34', 11), P(blob(210, 50, 32, 33), '#d0ecff', 14), P(blob(210, 50, 34, 35), '#a8d4f4', 15),
    P(rect(-4, -4, W + 4, 9, 0), '#5fa84a', 16), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 39701, { cast: 4 }), wall(0, W, top, '#c8a0e8', { seed: 39703, rough: 0.8 }),
  ]);
}
/** El paredón de los malvones, con lugar para una cartelera. */
function paredonMalvon() {
  const W = 208;
  const flores = ['#ff5a7a', '#ff9ab4'];
  return casa(W, '#d8c8b8', 100, [
    ...[[12, 39711], [196, 39713]].map(([x, s]) => copa(x, 18, 18, 36, s, { size: 4, flowers: flores, blooms: 16 })), copa(56, 102, 44, 8, 39715, { size: 3, flowers: flores, blooms: 20 }), copa(154, 102, 44, 8, 39717, { size: 3, flowers: flores, blooms: 20 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 39719, cast: 4 }),
    { ...plinth(0, W, 8, '#6a6472', { seed: 39721 }), soft: true }, brickWall(0, W, 100, { seed: 39723, colors: ['#c8b8a8', '#d8c8b4', '#b8a898'], mortar: '#f4ece0' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Banquete: se come con la mano y se brinda parado. */
const esquinaBanquete = () => esquina({
  side: 'left', wall: '#f8d0b0', trim: '#ffffff', front: '#6a2414', name: 'BANQUETE', board: { bg: '#c8402a', fg: '#ffffff', edge: '#ffe08a', cap: 10.6, lit: BLANCO }, stripes: ['#e8604a', '#fffdf4'], back: '#fffaf2', lit: '#ffe4b0', seed: 39740,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 39741 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const pollo = (x, u, s) => [pieza(blob(x - 4 * s, u + 14 * s, 4 * s, 2 * s), '#ffd08a', 24), ...[-1, 1].flatMap((d) => [pieza(blob(x + d * 20 * s, u + 13 * s, 2.6 * s), CREMA, 23), liso(rod(x + d * 10 * s, u + 8 * s, x + d * 17 * s, u + 11.6 * s, 3.6 * s), '#c8702a', 21, 39743 + d, { bevel: 3, shine: 0.7 })]), liso(blob(x, u + 9 * s, 13 * s, 9 * s), '#d8843a', 19, 39745, { bevel: 7, shine: 0.8, cast: 4 }), ...Array.from({ length: 7 }, (_, i) => pieza(blob(x + (i - 3) * 6.6 * s, u + 2.6 * s, 4 * s, 3 * s), i % 2 ? '#6ab04a' : '#8ac85a', 25)), liso(blob(x, u + 1 * s, 25 * s, 3 * s), PLATA, 22, 39747, { bevel: 1.6, shine: 1, cast: 3 })];
    const copon = (x, u, s, col, i) => [pieza(blob(x, u + 21 * s, 5.4 * s, 1.5 * s), col, 22), pieza(blob(x, u + 14 * s, 1.5 * s), ROJO, 24, { shine: 1 }), liso(join(1.4 * s, pts([x - 7 * s, u + 21 * s], [x + 7 * s, u + 21 * s], [x + 4 * s, u + 10 * s], [x - 4 * s, u + 10 * s]), rod(x, u + 10 * s, x, u + 2 * s, 1.5 * s), blob(x, u + 1.4 * s, 6 * s, 1.7 * s)), ORO, 19, 39751 + i, { bevel: 2, shine: 0.9, cast: 3 })];
    const queso = (x, u, s) => [...[[-6, 5], [3, 8], [8, 3.6]].map(([a, b]) => pieza(blob(x + a * s, u + b * s, 1.9 * s), '#e0a020', 23)), liso(pts([x - 14 * s, u], [x + 14 * s, u], [x + 14 * s, u + 7 * s], [x - 6 * s, u + 15 * s], [x - 14 * s, u + 11 * s]), '#ffd04a', 19, 39757, { bevel: 2.6, cast: 3 })];
    return adentro(pollo(X(0.36), u0 + 36, 0.98), copon(X(0.84), u0 + 35, 0.92, '#8a2f5a', 0), copon(X(0.16), u0 + 5, 1.2, '#f0b040', 1), queso(X(0.5), u0 + 5, 1.3), copon(X(0.85), u0 + 5, 1.2, '#8a2f5a', 2), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Cubanitos: rellenos hasta la punta, palabra de rey. */
const esquinaCubanitos = () => esquina({
  side: 'right', wall: '#d8c8f0', trim: '#ffffff', front: '#4a2a7a', name: 'CUBANITOS', board: { bg: '#7a4ab8', fg: '#ffffff', edge: '#ffe08a', cap: 10, lit: BLANCO }, stripes: ['#9a70d0', '#ffffff'], back: '#fcfaff', lit: '#ffeab8', seed: 39780,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 39781, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, l, g, choco, i) => { const E = (a) => [x + a * Math.cos(g), u + a * Math.sin(g)]; return [liso(blob(...E(l), 4, 4), choco ? '#5a2f1a' : '#c87a34', 22, 39783 + (i % 8), { bevel: 2.6, shine: 0.8 }), ...[0.18, 0.4, 0.62, 0.84].map((k) => { const [a, b] = E(l * k); return pieza(rod(a - 3.4 * Math.sin(g + 0.5), b + 3.4 * Math.cos(g + 0.5), a + 3.4 * Math.sin(g + 0.5), b - 3.4 * Math.cos(g + 0.5), 0.6), '#b87a34', 21); }), liso(rod(...E(0), ...E(l), 4), '#eab868', 17, 39791 + (i % 8), { bevel: 3, cast: 3 })]; };
    const pila = (x, u) => [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0], [-1, 1], [0, 1], [1, 1], [-0.5, 2], [0.5, 2]].flatMap(([k, r], i) => [pieza(blob(x + k * 10, u + 5 + r * 8.6, 2.6), i % 3 ? '#a8602a' : '#5a2f1a', 23), pieza(blob(x + k * 10, u + 5 + r * 8.6, 4), '#c88a40', 21), liso(blob(x + k * 10, u + 5 + r * 8.6, 5), '#f0c070', 18, 39801 + (i % 5), { bevel: 2, cast: 2 })]);
    const vaso = (x, u, col, i) => [[-0.34, -0.12, 0.1, 0.32].map((g, k) => uno(x + g * 24, u + 10, 22 + (k % 2) * 4, Math.PI / 2 - g, k % 2, i * 4 + k)), liso(pts([x - 14, u + 19], [x + 14, u + 19], [x + 10, u], [x - 10, u]), col, 25, 39807 + i, { bevel: 3, cast: 4 })];
    return adentro(vaso(X(0.2), u0 + 5, ROJO, 0), vaso(X(0.8), u0 + 5, AZUL, 1), pila(X(0.5), u0 + 42), [0.2, 0.8].map((k, i) => uno(X(k) - 12, u0 + 48, 24, 0.1, i, i + 3)), pieza(blob(X(0.5), u0 + 15, 3.4, 4.2), '#c8702a', 25, { shine: 0.8 }), pieza(rect(X(0.5) - 8, u0 + 9, X(0.5) + 8, u0 + 21, 2), '#fff6e0', 23), liso(rect(X(0.5) - 9.4, u0 + 25, X(0.5) + 9.4, u0 + 30, 1.6), ROJO, 24, 39815, { bevel: 2 }), liso(rect(X(0.5) - 11, u0 + 4, X(0.5) + 11, u0 + 26, 4), '#b8682a', 19, 39816, { bevel: 4, shine: 0.9, cast: 4 }), c.board(x0, x1, u0 + 41, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const CHACARITA = {
  'casa-castillo': castillo,
  'casa-dragona': dragona,
  'casa-yelmo': yelmo,
  'casa-corona': corona,
  'casa-unicornio': unicornio,
  'casa-principe': principe,
  'casa-escudo': escudo,
  'casa-catapulta': catapulta,
  coronas,
  escudos,
  yelmos,
  capas,
  espadas,
  estandartes,
  pergaminos,
  'paredon-justa': paredonJusta,
  'paredon-pompas': paredonPompas,
  'paredon-malvon': paredonMalvon,
  'esquina-banquete': esquinaBanquete,
  'esquina-cubanitos': esquinaCubanitos,
};
