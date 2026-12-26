// Las casas de Belgrano: el Barrio Chino, con su portal colorado, los faroles, los dumplings y la
// casa de té; y, subiendo las Barrancas, casonas, casas de estilo inglés y edificios con balcones.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni murales de nadie, y
// los carteles en castellano (nada de letras chinas de mentira).
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, blocks, brickWall, bush, darker, door, flowerBox, foliage, H, houseNumber, intercom, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, Y } from './piezas.mjs';

const FULL = 140;
const [ROJO, ORO, VERDE] = ['#d8342a', '#f2c23a', '#2f8a68'];
const TEJAS = { verde: ['#2f8a68', '#3fa07a', '#27735a'], azul: ['#3a6f9a', '#4a84b0', '#2f5c82'], negras: ['#5a5f6e', '#6b7080', '#4b505e'] };
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));

// ================================================================== lo que se repite

/** Un farol de papel: gajos, tapitas doradas y borla. De noche, prendido. */
const farol = (x, u, s = 1, { color = ROJO, up = 5 } = {}) => [
  { d: join(0, rect(x - 3 * s, u + 5.4 * s, x + 3 * s, u + 7.2 * s, 0.5), rect(x - 3 * s, u - 7.2 * s, x + 3 * s, u - 5.4 * s, 0.5), rod(x, u - 7 * s, x, u - 13 * s, 0.9 * s)), color: hex(ORO), tall: 3, bevel: 0.9, skin: 0.1, shine: 0.6, cast: 1.6 },
  { d: blob(x, u, 7.4 * s, 6.2 * s), color: (px) => mixColor(lighter(color, 0.12), darker(color, 0.24), smooth(0.4, 1, Math.abs(Math.sin(((px - x) / s) * 0.95)))), tall: 3.4, bevel: 5 * s, skin: 0.2, shine: 0.4, lit: lighter(color, 0.35), glow: 0.12, cast: 3 },
  { d: rod(x, u + 7 * s, x, u + (7 + up) * s, 0.4), color: hex('#5a3a34'), tall: 1.4, bevel: 0.4, skin: 0 },
];

/** Una guirnalda de faroles, con su panza. */
const guirnalda = (x0, x1, u, n, s = 0.7, colors = [ROJO]) => {
  const at = (k) => [lerp(x0, x1, k), u - 7 * Math.sin(k * Math.PI)];
  return [
    ...Array.from({ length: n }, (_, i) => { const [x, y] = at((i + 0.5) / n); return farol(x, y - 11 * s, s, { color: colors[i % colors.length], up: 4 }); }),
    { d: join(0, ...Array.from({ length: 10 }, (_, i) => rod(...at(i / 10), ...at((i + 1) / 10), 0.45))), color: hex('#5a3a34'), tall: 1.4, bevel: 0.4, skin: 0, cast: 1.6 },
  ];
};

/** Techo de tejas con las puntas para arriba y la cumbrera dorada. */
const tejado = (x0, x1, u, h, colors, seed, { gold = ORO } = {}) => [
  { d: join(0, ...[[x0, -1], [x1, 1]].flatMap(([x, s]) => [rod(x - s * 7, u + 1, x + s * 1, u + 3, 1.9), rod(x + s * 1, u + 3, x + s * 5, u + 9, 1.6), blob(x + s * 5, u + 9.6, 2.2)])), color: hex(gold), tall: 3.6, bevel: 1.6, skin: 0.2, shine: 0.6, cast: 3 },
  { d: rect(x0 + 3, u + h - 1, x1 - 3, u + h + 3, 1.6), color: hex(gold), tall: 3.2, bevel: 1.6, skin: 0.3, shine: 0.5, cast: 2.6 },
  f.roofTiles(x0, x1, u, u + h, { colors, seed }),
];

/** Columna colorada, redonda, con su base de piedra. */
const columna = (x, u1, r = 4.4, color = ROJO) => [
  { d: join(0, rect(x - r - 2.4, -3, x + r + 2.4, 8, 1.2), rect(x - r - 1.4, 8, x + r + 1.4, 11, 0.8)), color: painted('#d8d2c4', x | 0), tall: 4.2, bevel: 1.6, skin: 0.5, cast: 3 },
  ...[u1 - 5].map((u) => ({ d: rect(x - r - 0.8, u, x + r + 0.8, u + 3, 0.8), color: hex(ORO), tall: 4, bevel: 1, skin: 0.2, shine: 0.6 })),
  { d: rect(x - r, 6, x + r, u1, 0.8), color: (px) => mixColor(rgb(color), px < x ? lighter(color, 0.2) : darker(color, 0.3), clamp(Math.abs(px - x) / r - 0.2)), h: (px) => 3.4 * Math.sqrt(Math.max(0, 1 - ((px - x) / (r + 0.2)) ** 2)), skin: 0.3, shine: 0.45, cast: 4 },
];

/** Una reja o ventana de cuadraditos, de madera. */
const celosia = (x0, u0, x1, u1, color, back = '#fff0c4') => {
  const n = Math.max(2, Math.round((x1 - x0) / 9));
  const m = Math.max(2, Math.round((u1 - u0) / 9));
  return [
    { d: join(0, ring(rect(x0, u0, x1, u1, 0.8), rect(x0 + 2, u0 + 2, x1 - 2, u1 - 2, 0.4)), ...Array.from({ length: n - 1 }, (_, i) => rect(lerp(x0, x1, (i + 1) / n) - 0.7, u0, lerp(x0, x1, (i + 1) / n) + 0.7, u1, 0.3)), ...Array.from({ length: m - 1 }, (_, i) => rect(x0, lerp(u0, u1, (i + 1) / m) - 0.7, x1, lerp(u0, u1, (i + 1) / m) + 0.7, 0.3))), color: rgb(color), tall: 1.8, bevel: 0.8, skin: 0.3, shine: 0.3, cast: 2 },
    { d: rect(x0, u0, x1, u1, 0.5), color: rgb(back), h: () => -1.4, skin: 0.3, flat: true, lit: hex('#ffd98c') },
  ];
};

/** Cañas de bambú, con sus nudos y sus hojas. */
const bambu = (xs, u1, seed) => xs.flatMap((x, i) => {
  const top = u1 - 12 * hash(i, 2, seed);
  const lean = 3 * (hash(i, 1, seed) - 0.5);
  return [
    ...[0.5, 0.72, 0.94].flatMap((k, j) => bush(x + lean * k + (j % 2 ? 4 : -4), top * k + 4, 7, 5, seed + i * 7 + j, { leaves: 9, size: 3.4, greens: ['#6fb84a', '#8ccb5a', '#4f9a44'], drop: 5 })),
    { d: rod(x, 0, x + lean, top, 1.7), color: (px, py) => mixColor(hex('#7fb84a'), hex('#d5e08a'), smooth(0.16, 0.04, Math.abs((((H - py) / 11) % 1) - 0.5))), tall: 2.6, bevel: 1.6, skin: 0.2, shine: 0.4, cast: 2.4 },
  ];
});
const cantero = (x0, x1, color, seed) => ({ d: rect(x0, -2, x1, 11, 1.4), color: painted(color, seed, { damp: 0.2 }), tall: 4, bevel: 1.8, skin: 0.5, cast: 3.4 });

/** El entramado de madera oscura de las casas inglesas. */
const vigas = (shape, lines, color, seed) => ({ d: both(join(0, ...lines.map(([x0, u0, x1, u1, r = 1.7]) => rod(x0, u0, x1, u1, r))), shape), color: painted(color, seed, { damp: 0 }), tall: 1.8, bevel: 0.9, skin: 0.6, shine: 0.08, cast: 2 });

// ================================================================== mercadería

/** El gatito que saluda con la pata: trae suerte. */
const gatito = (color = '#ffffff') => (x, u) => ({
  w: 14,
  parts: [
    { d: join(0, blob(x + 5, u + 14.4, 0.7, 0.9), blob(x + 9, u + 14.4, 0.7, 0.9), blob(x + 7, u + 12.8, 0.7, 0.5)), color: hex('#2b2830'), tall: 5, bevel: 0.5, skin: 0, cast: 0 },
    { d: blob(x + 7, u + 5.4, 2.4, 2.8), color: hex(ORO), tall: 5, bevel: 1.2, skin: 0.1, shine: 0.7 },
    { d: rect(x + 3, u + 9, x + 11, u + 10.6, 0.6), color: hex(ROJO), tall: 4.6, bevel: 0.7, skin: 0.1 },
    { d: join(0, pts([x + 3, u + 16], [x + 4, u + 20], [x + 6.4, u + 17]), pts([x + 11, u + 16], [x + 10, u + 20], [x + 7.6, u + 17])), color: mixColor(rgb(color), hex('#f0908a'), 0.35), tall: 3, bevel: 0.8, skin: 0.1 },
    { d: join(0.8, blob(x + 7, u + 13.6, 4.8, 4.2), blob(x + 7, u + 5, 5.4, 5), rod(x + 11.4, u + 9, x + 12.6, u + 17, 1.5)), color: rgb(color), tall: 4, bevel: 3, skin: 0.2, shine: 0.6 },
  ],
});
/** Una tetera panzona. */
const tetera = (color) => (x, u) => ({
  w: 17,
  parts: [
    { d: join(0, blob(x + 8, u + 11.6, 1.1), rect(x + 5, u + 9.4, x + 11, u + 10.6, 0.5)), color: lighter(color, 0.3), tall: 3.6, bevel: 0.8, skin: 0.1, shine: 0.6 },
    { d: join(0.4, blob(x + 8, u + 5, 5.8, 5), pts([x + 12, u + 3], [x + 16.6, u + 9.6], [x + 14.8, u + 10], [x + 11, u + 7]), cut(blob(x + 2.6, u + 5.4, 3.2), blob(x + 2.4, u + 5.4, 1.8))), color: rgb(color), tall: 3, bevel: 3, skin: 0.2, shine: 0.7 },
  ],
});
/** La vaporera de bambú, con los pancitos humeando. */
const vaporera = (pisos = 2) => (x, u) => ({
  w: 21,
  parts: [
    ...[4, 10.5, 17].map((dx) => ({ d: join(0.5, blob(x + dx, u + pisos * 7 + 1.6, 3.4, 2.8), blob(x + dx, u + pisos * 7 + 4.2, 0.9)), color: hex('#fff8ea'), tall: 3, bevel: 2.2, skin: 0.4, shine: 0.2 })),
    ...Array.from({ length: pisos }, (_, i) => ({ d: rect(x, u + i * 7, x + 21, u + i * 7 + 6.4, 1), color: (px, py) => mixColor(hex('#e6b86a'), hex('#a8743a'), H - py > u + i * 7 + 4.8 || H - py < u + i * 7 + 1.4 ? 0.75 : 0.2 + 0.2 * Math.sin(px * 1.4)), tall: 2.6, bevel: 1.4, skin: 0.4, cast: 1.6 })),
  ],
});
/** El plato hondo de fideos, con los palitos. */
const bol = (color = ROJO) => (x, u) => ({
  w: 21,
  parts: [
    { d: join(0, rod(x + 13, u + 9, x + 20, u + 21, 0.6), rod(x + 15.4, u + 9, x + 21.4, u + 19.6, 0.6)), color: hex('#7a4326'), tall: 4, bevel: 0.6, skin: 0.1 },
    { d: join(0, both(blob(x + 7, u + 11, 2.6, 2.8), rect(x, u + 9, x + 21, u + 20, 0.1))), color: hex('#fff3d0'), tall: 3.6, bevel: 1.4, skin: 0.1 },
    { d: both(blob(x + 10, u + 9, 8.6, 4.4), rect(x, u + 8, x + 21, u + 20, 0.1)), color: (px, py) => mixColor(hex('#ffdf86'), hex('#d99a34'), smooth(0.2, 1, Math.sin(px * 2.4 + 1.6 * Math.sin(py)))), tall: 2.4, bevel: 2, skin: 0.4 },
    { d: join(0, both(blob(x + 10, u + 9.4, 10, 9.6), rect(x - 1, u - 1, x + 21, u + 9.4, 0.2)), rect(x + 6, u - 0.4, x + 14, u + 1.6, 0.4)), color: (px, py) => (Math.abs(H - py - u - 7) < 0.8 ? hex(ORO) : rgb(color)), tall: 3, bevel: 3, skin: 0.2, shine: 0.6 },
  ],
});
/** Un pescado acostado en el hielo. */
const pescado = (color) => (x, u) => ({
  w: 24,
  parts: [
    { d: blob(x + 5, u + 5.4, 0.9), color: hex('#2b2830'), tall: 3.6, bevel: 0.6, skin: 0 },
    { d: join(0.6, blob(x + 10, u + 4.4, 9, 4), pts([x + 17, u + 4.4], [x + 24, u + 9], [x + 24, u])), color: (px, py) => mixColor(rgb(color), hex('#f4f8f6'), smooth(u + 5, u + 1.4, H - py)), tall: 2.6, bevel: 2.6, skin: 0.4, shine: 0.8 },
  ],
});
/** Una sombrilla de papel, abierta. */
const sombrilla = (x, u, r, a, b) => [
  { d: blob(x, u, 1.3), color: hex(ORO), tall: 4, bevel: 1, skin: 0.1 },
  { d: blob(x, u, r), color: (px, py) => { const t = Math.atan2(H - py - u, px - x); const k = Math.hypot(px - x, H - py - u) / r; return k > 0.86 || (k > 0.42 && k < 0.5) ? rgb(b) : mixColor(rgb(a), darker(a, 0.3), smooth(0.86, 1, Math.abs(Math.cos(t * 6)))); }, h: (px, py) => 2.6 - 2 * (Math.hypot(px - x, H - py - u) / r), skin: 0.2, shine: 0.25, cast: 2 },
];

// ================================================================== casas

/** El portal del Barrio Chino: columnas coloradas, tejas verdes y, atrás, el pasaje con faroles. */
function portal() {
  const W = 236;
  const hueco = rect(62, -3, 174, 82, 0.6);
  return casa(W, '#d9c4a0', FULL, [
    ['EL PORTAL'].map((t) => f.sign(78, 158, 93, 106, t, { bg: '#1f5f8a', fg: '#ffe28a', edge: ORO, cap: 8.6, seed: 3101, out: 3 })),
    tejado(56, 180, 113, 13, TEJAS.verde, 3103),
    tejado(8, 60, 94, 11, TEJAS.verde, 3105),
    tejado(176, 228, 94, 11, TEJAS.verde, 3107),
    farol(80, 70, 0.95, { up: 6 }), farol(156, 70, 0.95, { up: 6 }),
    [16, 62, 174, 220].map((x) => columna(x, x > 40 && x < 200 ? 112 : 92, 4.8)),
    // La viga pintada.
    { d: rect(56, 84, 180, 112, 0.8), color: (x, y) => { const v = (H - y - 84) / 28; const k = Math.abs((((x - 118) % 15.5) + 15.5) % 15.5 - 7.75); return v < 0.12 || v > 0.88 ? hex(ORO) : k < 2.4 ? hex('#1f8a7a') : hex(ROJO); }, tall: 2.6, bevel: 1.2, skin: 0.4, shine: 0.3, cast: 5 },
    [[10, 62], [174, 226]].map(([a, b], i) => ({ d: rect(a, 76, b, 94, 0.8), color: (x, y) => (H - y < 79 || H - y > 90 ? hex(ORO) : hex(ROJO)), tall: 2.2, bevel: 1.2, skin: 0.4, shine: 0.3, cast: 4, seed: i })),
    celosia(24, 24, 54, 68, '#a82a24'), celosia(182, 24, 212, 68, '#a82a24'),
    adentro(
      guirnalda(66, 170, 80, 5, 0.6, [ROJO, ORO]),
      bambu([72, 82, 154, 164], 62, 3111),
      // El caminito y la fuente.
      { d: join(0.4, blob(118, 16, 15, 3), rect(114, 0, 122, 15, 1), blob(118, 24, 8, 2), rect(116.6, 14, 119.4, 24, 0.6)), color: painted('#d8d2c4', 3113), tall: 2.4, bevel: 1.6, skin: 0.5 },
    ),
    { d: hueco, color: (x, y) => (H - y < 9 ? hex('#cbb894') : mixColor(hex('#a9d6c4'), hex('#e9f0cf'), smooth(12, 74, H - y))), h: () => -3, skin: 0.3, flat: true, lit: hex('#ffca82') },
    plinth(0, W, 14, '#b9a27c', { seed: 3115 }),
    wall(0, W, FULL, '#e6d2ac', { seed: 3117 }),
  ]);
}

/** Casa inglesa: ladrillo abajo, vigas oscuras sobre blanco arriba y el techo bien empinado. */
function casaInglesa() {
  const W = 244;
  const techo = pts([-4, 88], [128, 88], [62, 134]);
  const frente = pts([8, 88], [116, 88], [62, 125]);
  return casa(W, '#b5573a', 108, [
    windowAt(62, 92, 26, 20, { trim: null, frame: '#4a3128', curtain: '#f6e7c4', seed: 3121, sill: false, panes: 3 }),
    vigas(frente, [[8, 89.4, 116, 89.4, 2.2], [36, 88, 36, 125], [88, 88, 88, 125], [36, 90, 16, 104], [88, 90, 108, 104], [44, 116, 80, 116]], '#4a3128', 3123),
    { d: frente, color: painted('#f6eedb', 3125, { damp: 0 }), tall: 1.2, bevel: 0.6, skin: 0.8, cast: 0 },
    { d: techo, color: painted('#7a4a34', 3127, { damp: 0 }), tall: 2.6, bevel: 1.4, skin: 0.6, cast: 5 },
    f.roofTiles(112, W + 3, 90, 110, { colors: TEJAS.negras, seed: 3129 }),
    f.chimney(212, 108, 20),
    houseNumber(216, 66, '2148'),
    wallLamp(166, 74, -1),
    door(190, 36, 62, '#2f5f4a', { rise: 10, trim: '#f0e4c8', rows: [[0.05, 0.4, 2], [0.46, 0.95, 2]], seed: 3131, step: 5, slot: true }),
    windowAt(62, 32, 64, 40, { trim: '#f0e4c8', frame: '#ffffff', curtain: '#f6e7c4', panes: 4, seed: 3133 }),
    flowerBox(62, 28, 60, 3135, { flowers: ['#e8433a', '#ffffff', '#f0799a'] }),
    f.hedge(4, 124, 0, 18, { seed: 3137, bumps: 8 }),
    pot(230, 3139, { kind: 'arbolito', size: 0.9, color: '#4a5f58' }),
    plinth(0, W, 12, '#8f857a', { seed: 3141 }),
    brickWall(0, W, 92, { seed: 3143, colors: ['#b0533a', '#c2674a', '#9c4530'] }),
  ], { lamps: [{ x: 157, up: 71, r: 42, k: 1 }] });
}

/** La casona de las Barrancas: columnas, balaustrada y palmeritas. */
function casonaBarrancas() {
  const W = 230;
  const col = (x) => [
    { d: join(0, rect(x - 6, 84, x + 6, 89, 1), rect(x - 6, 10, x + 6, 16, 1)), color: painted('#fffaf0', x), tall: 4, bevel: 1.4, skin: 0.4, cast: 2 },
    { d: rect(x - 4, 14, x + 4, 86, 1), color: painted('#fffaf0', x + 1), h: (px) => 3 * Math.sqrt(Math.max(0, 1 - ((px - x) / 4.2) ** 2)) + 0.3 * Math.sin(px * 3.4), skin: 0.3, cast: 5 },
  ];
  return casa(W, '#f0c9a4', FULL, [
    [80, 150].map(col),
    wallLamp(103, 78, -1), wallLamp(127, 78, 1),
    f.ironDoor(115, 38, 72, { rise: 9, color: '#2f4a44', trim: '#fffaf0', seed: 3151, keystone: true }),
    [36, 194].map((x, i) => windowAt(x, 30, 36, 50, { arch: 8, trim: '#fffaf0', frame: '#5a7f74', shutter: i ? null : null, lace: true, keystone: true, seed: 3153 + i })),
    pot(66, 3157, { kind: 'arbolito', size: 1.1, color: '#7f9a90' }), pot(164, 3159, { kind: 'arbolito', size: 1.1, color: '#7f9a90' }),
    windowAt(115, 114, 40, 34, { trim: '#fffaf0', frame: '#5a7f74', curtain: '#fbe9c8', seed: 3161 }),
    f.balustrade(0, W, 94, '#fffaf0', { seed: 3163 }),
    molding(0, W, [[89, 94, 4], [86, 89.4, 2]], '#fffaf0', { seed: 3165, cast: 6 }),
    { d: rect(0, -3, W, 14, 0.4), ...blocks({ seed: 3167, size: [28, 9], color: '#cbb99c' }), tall: 1.4, cast: 2 },
    wall(0, W, FULL, '#f3cda8', { seed: 3169 }),
  ], { lamps: [{ x: 94, up: 75, r: 42, k: 1 }, { x: 136, up: 75, r: 42, k: 1 }] });
}

/** Una casa común del Barrio Chino: persianas verdes, la guirnalda de faroles y el bambú. */
function casaFaroles() {
  const W = 238;
  return casa(W, '#f2d27a', FULL, [
    guirnalda(0, W, 92, 7, 0.72),
    houseNumber(126, 62, '2061'),
    door(100, 36, 70, ROJO, { trim: '#fff4dc', rows: [[0.05, 0.3, 1], [0.36, 0.95, 2]], seed: 3171, step: 5 }),
    { d: join(0, blob(94, 34, 2), blob(106, 34, 2)), color: hex(ORO), tall: 4, bevel: 1.4, skin: 0.1, shine: 0.7 },
    windowAt(44, 32, 36, 36, { trim: '#fff4dc', frame: VERDE, shutter: VERDE, curtain: '#fbe9c8', seed: 3173 }),
    windowAt(160, 32, 36, 36, { trim: '#fff4dc', frame: VERDE, shutter: VERDE, lace: true, seed: 3175 }),
    [46, 158].map((x, i) => windowAt(x, 108, 34, 40, { trim: '#fff4dc', frame: VERDE, blind: ['#e9e4d6', 0.3 + 0.3 * i], seed: 3177 + i })),
    f.balcony(74, 128, 104, { color: '#fff4dc', iron: '#a82a24', seed: 3181, plants: { dx: 0, flowers: ['#e8433a', ORO] } }),
    molding(0, W, [[96, 99.6, 2.4]], '#fff4dc', { seed: 3183, cast: 4 }),
    plinth(0, W, 13, '#c9a452', { seed: 3185 }),
    wall(0, W, FULL, '#f5d681', { seed: 3187 }),
  ]);
}

/** La casa del tejado: baja, con las tejas azules, la puerta redonda y los peces en el cantero. */
function casaTejado() {
  const W = 196;
  const luna = blob(98, 38, 30, 34);
  return casa(W, '#f7efe0', 112, [
    tejado(4, 192, 88, 20, TEJAS.azul, 3191),
    farol(24, 70, 0.9, { up: 9 }), farol(172, 70, 0.9, { up: 9 }),
    { d: join(0, rect(97.2, 6, 98.8, 70, 0.2), blob(92, 38, 2.6), blob(104, 38, 2.6)), color: hex(ORO), tall: 3, bevel: 1, skin: 0.1, shine: 0.7 },
    { d: ring(blob(98, 38, 34, 38), luna), color: painted('#6f8f9a', 3193), tall: 2.6, bevel: 1.8, skin: 0.5, cast: 4 },
    { d: both(luna, rect(60, 1, 136, 80, 0.2)), color: (x, y) => mixColor(hex('#c23a2c'), hex('#8f241c'), 0.4 * clamp(0.5 + fbm(x * 2, y * 0.3, 6, 2, 3195))), h: () => -0.6, skin: 0.4, shine: 0.35 },
    celosia(16, 30, 48, 58, '#7a3a2a'), celosia(148, 30, 180, 58, '#7a3a2a'),
    bambu([10, 52, 58], 66, 3197), bambu([142, 188], 58, 3201),
    cantero(3, 62, '#8fa8b0', 3203), cantero(136, 193, '#8fa8b0', 3205),
    plinth(0, W, 10, '#b9b0a0', { seed: 3207 }),
    wall(0, W, 92, '#fbf4e6', { seed: 3209 }),
  ]);
}

/** Edificio de Juramento: balcones redondeados y la entrada de mármol rosado. */
function edificioJuramento() {
  const W = 216;
  const hall = rect(80, 2, 136, 76, 1);
  return casa(W, '#e8ddd0', FULL, [
    [[4, 72, '#e8a08a'], [144, 212, '#7fb0a4']].map(([a, b, k], i) => [
      bush(a + 16, 116, 11, 7, 3211 + i, { leaves: 24, size: 3.2, flowers: ['#ffffff', '#f0799a'], drop: 7 }),
      bush(b - 14, 115, 9, 6, 3213 + i, { leaves: 20, size: 3, drop: 6 }),
      { d: rect(a, 97, b, 113, 7), color: painted(k, 3215 + i, { damp: 0.1 }), tall: 3.4, bevel: 3.4, skin: 0.5, cast: 9 },
      windowAt((a + b) / 2, 110, 46, 42, { trim: '#ffffff', frame: '#5a4a44', curtain: '#fbe9c8', panes: 3, seed: 3217 + i, sill: false }),
    ]),
    f.sign(82, 134, 81, 92, 'JURAMENTO', { bg: '#7a3a44', fg: '#ffe9c4', cap: 5.4, seed: 3221, out: 1 }),
    intercom(144, 46, 7),
    { d: cut(hall, join(0, rect(83, 5, 106.6, 73, 0.6), rect(109.4, 5, 133, 73, 0.6))), color: hex('#c9973c'), tall: 1.6, bevel: 1, skin: 0.2, shine: 0.6, cast: 3 },
    adentro(pot(96, 3223, { kind: 'arbolito', size: 0.85, color: '#ffffff' }), c.mirror(121, 44, 7, 11)),
    { d: hall, color: (x, y) => (H - y < 8 ? hex('#8a6a5a') : hex('#f0d9c0')), h: () => -3, skin: 0.2, flat: true, lit: hex('#ffd792') },
    { d: rect(70, -3, 146, 95, 0.6), color: (x, y) => mixColor(hex('#d99a94'), hex('#fbe6e0'), 0.8 * smooth(0.12, 0.02, Math.abs(fbm(x, y, 20, 3, 3225)))), tall: 1.4, bevel: 1, skin: 0.1, shine: 0.6, cast: 2.4 },
    [34, 182].map((x, i) => windowAt(x, 34, 40, 40, { trim: '#ffffff', frame: '#5a4a44', blind: ['#e9e4d6', 0.35 + 0.2 * i], bars: { step: 5.6, color: '#5a4a44' }, seed: 3227 + i })),
    f.hedge(4, 66, 0, 20, { seed: 3231, bumps: 5 }), f.hedge(150, 212, 0, 20, { seed: 3233, bumps: 5 }),
    plinth(0, W, 10, '#b9a898', { seed: 3235 }),
    wall(0, W, FULL, '#efe5d8', { seed: 3237 }),
  ]);
}

/** Casa de la hiedra, de las que trepan la barranca: verde hasta el techo y la puerta azul. */
function casaHiedra() {
  const W = 190;
  return casa(W, '#cfc6b4', 118, [
    f.ivy([[20, 92, 22, 24], [54, 106, 26, 12], [166, 100, 22, 18], [12, 54, 10, 30], [182, 60, 9, 28], [110, 110, 22, 8]], 3241, { flowers: ['#ffffff', '#8a6fd0'], rate: 0.1, size: 3.8 }),
    houseNumber(124, 66, '1890'),
    door(96, 36, 70, '#2f5f9a', { rise: 9, trim: '#fff8ea', rows: [[0.05, 0.4, 1], [0.46, 0.95, 2]], seed: 3243, step: 5, slot: true }),
    windowAt(42, 34, 34, 42, { arch: 8, trim: '#fff8ea', frame: '#ffffff', lace: true, seed: 3245 }),
    windowAt(152, 34, 34, 42, { arch: 8, trim: '#fff8ea', frame: '#ffffff', curtain: '#f7d9c4', seed: 3247 }),
    pot(68, 3249, { size: 0.85, color: '#2f5f9a', flowers: ['#ffffff', ORO] }),
    f.roofTiles(-2, W + 2, 108, 121, { colors: TEJAS.negras, seed: 3251 }),
    { d: rect(0, -3, W, 14, 0.4), ...blocks({ seed: 3253, size: [22, 8], color: '#a89c88' }), tall: 1.4, cast: 2 },
    wall(0, W, 116, '#d9d0be', { seed: 3255 }),
  ]);
}

// ================================================================== negocios

const BASE = { trim: ORO, stripes: [ROJO, '#fff1cf'], front: '#a82a24' };
/** Arriba del negocio, el alero de tejas. */
const alero = (w, colors, seed) => tejado(5, w - 5, 116, 13, colors, seed).flat(9);

/** Los dumplings: las vaporeras apiladas y el vapor. */
const dumplings = () => local({
  ...BASE, w: 186, wall: '#f7e3b8', seed: 3300, name: 'DUMPLINGS', board: { bg: ROJO, fg: '#ffe9a8', edge: ORO, cap: 9.4, lit: '#ffe9a8' }, back: '#fbe6bc', panes: 1,
  above: alero(186, TEJAS.verde, 3301),
  outside: [farol(16, 74, 0.8, { up: 4 }), c.bistro(150, { table: '#ffffff', chair: ROJO })].flat(9),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 1, [vaporera(3), vaporera(2)], 3303, 2),
    c.row(x0 + 6, x1 - 6, u0 + 40, [bol('#2f7fbf'), tetera(VERDE), vaporera(1)], 3305, 4),
    c.board(x0, x1, u0 + 40, '#8a4a2c'),
  ),
});

/** Fideos: los platos hondos y los farolitos adentro. */
const fideos = () => local({
  ...BASE, w: 172, wall: '#3f7f8a', seed: 3310, name: 'FIDEOS', board: { bg: '#2b2830', fg: ORO, edge: ROJO, cap: 10.4, lit: '#ffe28a' }, stripes: ['#2b2830', '#ffe9c4'], front: '#2b2830', back: '#f0a86a', lit: '#ffb85e', panes: 2, side: 'left',
  outside: c.chalkboard(152, [{ text: 'HOY', color: '#f7d65a', cap: 4.4 }, 'SOPA'], { w: 19, h: 29 }),
  goods: (x0, x1, u0) => adentro(
    [0.18, 0.5, 0.82].map((k) => farol(lerp(x0, x1, k), u0 + 48, 0.8, { up: 10 })),
    c.row(x0 + 4, x1 - 4, u0 + 17, [bol(ROJO), bol('#2f7fbf'), bol('#ffffff')], 3313, 3),
    { d: rect(x0, u0 - 2, x1, u0 + 17, 0.6), color: painted('#8a3a2a', 3315, { damp: 0 }), tall: 1.4, bevel: 1, skin: 0.4, shine: 0.3 },
  ),
});

/** La casa de té. */
const casaDeTe = () => local({
  ...BASE, w: 180, wall: '#8fb87a', seed: 3320, name: 'CASA DE TÉ', board: { bg: '#fff4dc', fg: '#2f6b45', edge: '#8a5a34', cap: 9.2 }, stripes: ['#5f9a5a', '#fff8e6'], front: '#8a5a34', back: '#f0e2b8', panes: 2,
  above: alero(180, TEJAS.azul, 3321),
  outside: [bambu([12, 19], 52, 3322), cantero(4, 27, '#8a5a34', 3323)].flat(9),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 40, [tetera('#c9563a'), c.can(VERDE), c.can(ROJO), tetera('#3f7fae'), c.can(ORO, '#a82a24')], 3325, 2),
    c.board(x0, x1, u0 + 40, '#8a5a34'),
    c.row(x0 + 4, x1 - 4, u0 + 20, [c.jar(['#5f8a3a', '#7fa84a'], ORO), c.jar(['#a8542a', '#c97a3a'], ORO), c.jar(['#e8a0b8', '#c96a8a'], ORO)], 3327, 2),
    c.board(x0, x1, u0 + 20, '#8a5a34'),
    c.row(x0 + 6, x1 - 6, u0 + 1, [tetera('#ffffff'), tetera(VERDE), tetera('#2b2830')], 3329, 4),
  ),
});

/** El bazar: gatitos de la suerte, sombrillas y abanicos. */
const bazarSuerte = () => local({
  ...BASE, w: 202, wall: '#e8567a', seed: 3330, name: 'BAZAR LA SUERTE', board: { bg: ORO, fg: '#a82a24', edge: '#a82a24', cap: 8.8, lit: '#fff3c4' }, stripes: [ORO, '#fff8e6'], front: '#a82a24', back: '#ffe9c4', panes: 2,
  above: [guirnalda(0, 202, 134, 7, 0.62, [ROJO, ORO, '#3f9ab0']), molding(0, 202, [[114, 117.4, 2]], ORO, { seed: 3331, cast: 3 })].flat(9),
  goods: (x0, x1, u0) => adentro(
    [[0.13, ROJO, '#ffffff'], [0.38, '#3f9ab0', ORO], [0.63, '#f08fb0', '#ffffff'], [0.88, '#5f9a5a', '#fff1cf']].map(([k, a, b], i) => sombrilla(lerp(x0, x1, k), u0 + 47 - 3 * (i % 2), 11.4, a, b)),
    c.row(x0 + 4, x1 - 4, u0 + 3, [gatito('#ffffff'), gatito(ORO), gatito('#ffffff'), gatito('#3a3444')], 3333, 2.4),
    c.board(x0, x1, u0 + 3, '#a82a24'),
  ),
});

/** El supermercadito: frascos, latas y verduras. */
const mercadito = () => {
  return local({
    ...BASE, w: 214, wall: '#f2f0e4', seed: 3340, name: 'MERCADO EL BAMBÚ', board: { bg: VERDE, fg: '#ffffff', edge: ORO, cap: 8.6 }, stripes: [VERDE, '#ffffff'], front: VERDE, back: '#fff3d0', panes: 2,
    outside: [farol(200, 72, 0.8, { up: 4 }), bambu([10, 17], 48, 3341), cantero(3, 24, '#c9973c', 3342)].flat(9),
    goods: (x0, x1, u0) => adentro(
      [1, 21, 41].map((dy, i) => [
        c.row(x0 + 3, x1 - 3, u0 + dy, [[c.packet(ROJO, ORO), c.can('#3f9ab0'), c.packet('#f2a03a'), c.jar(['#c9402f', '#8f241c'], ORO)], [c.bottle('#5a2f24', ORO), c.bottle('#8a2a20', '#ffffff'), c.can(VERDE), c.packet('#f08fb0')], [c.jar(['#7fb84a', '#4f8a3a'], ROJO), c.packet('#8a5fb8', ORO), c.can(ORO, ROJO)]][i], 3343 + i, 0.9),
        c.board(x0, x1, u0 + dy, '#c98d4e'),
      ]),
    ),
  });
};

/** La pescadería, con los pescados en el hielo. */
const pescaderia = () => local({
  ...BASE, w: 188, wall: '#6fb8d0', seed: 3350, name: 'PESCADERÍA', board: { bg: '#ffffff', fg: '#1f5f8a', edge: '#e8653f', cap: 9.2 }, stripes: ['#1f5f8a', '#eef8fb'], front: '#1f5f8a', back: '#dff2f6', trim: '#ffffff', panes: 1,
  outside: c.crate(6, 0, 24, 'limon', 3351).flat?.(9) ?? [],
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 6, x1 - 6, u0 + 24, [pescado('#e8765a'), pescado('#6f9fb8'), pescado('#c9a04a')], 3353, 2),
    c.row(x0 + 4, x1 - 8, u0 + 12, [pescado('#6f9fb8'), pescado('#e8765a')], 3355, 3),
    { d: pts([x0, u0 + 34], [x1, u0 + 34], [x1, u0 + 2], [x0, u0 + 2]), color: (x, y) => mixColor(hex('#ffffff'), hex('#a9d6e6'), hash(Math.floor(x / 3.2), Math.floor(y / 3), 3357)), h: (x, y) => 0.9 * hash(Math.floor(x / 3.2), Math.floor(y / 3), 3358), skin: 0.2, shine: 0.8 },
    [0.25, 0.75].map((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 48, u0 + 66, '#e8653f')),
  ),
});

/** Los barriletes y los faroles de papel: todo cuelga. */
const faroleria = () => local({
  ...BASE, w: 176, wall: '#5a3f7a', seed: 3360, name: 'FAROLES', board: { bg: '#2b2040', fg: '#ffd66b', edge: ROJO, cap: 10, lit: '#ffe28a' }, stripes: ['#e8653f', '#ffe9c4'], front: '#e8653f', back: '#f7c98a', lit: '#ffc06a', panes: 1,
  goods: (x0, x1, u0) => adentro(
    [[0.12, 46, 1, ROJO], [0.34, 34, 1.15, ORO], [0.56, 48, 0.95, '#3f9ab0'], [0.8, 38, 1.2, '#e8567a'], [0.18, 17, 0.95, '#5f9a5a'], [0.6, 18, 1.1, ROJO]].map(([k, u, s, color]) => farol(lerp(x0, x1, k), u0 + u, s, { color, up: 12 })),
  ),
});

// ================================================================== murales

/** El dragón que cruza todo el paredón. */
function paredonDragon() {
  const W = 236;
  const top = 94;
  const at = (k) => [22 + k * 158, 44 + 17 * Math.sin(k * Math.PI * 3 + 0.4)];
  const N = 40;
  const cuerpo = join(1, ...Array.from({ length: N + 1 }, (_, i) => blob(...at(i / N), 4 + 7.4 * smooth(0, 0.35, i / N))));
  const panza = join(1, ...Array.from({ length: N + 1 }, (_, i) => { const [x, u] = at(i / N); return blob(x, u - 5, 2 + 4 * smooth(0, 0.35, i / N), 3.4); }));
  const [hx, hu] = [194, 50];
  return casa(W, '#2f9a94', top, [
    pintado(join(0, blob(hx + 6, hu + 7, 1.6), blob(hx + 24, hu + 1, 1), blob(hx + 24, hu + 5, 1)), '#2b2830', 3401),
    pintado(blob(hx + 6, hu + 7, 3.8), '#ffffff', 3402),
    pintado(join(0, ...[0, 1, 2, 3].map((i) => pts([hx + 9 + i * 4.4, hu - 5], [hx + 13 + i * 4.4, hu - 5], [hx + 11 + i * 4.4, hu - 10]))), '#ffffff', 3403),
    pintado(join(0.4, rod(hx + 22, hu, hx + 32, hu + 12, 0.9), rod(hx + 32, hu + 12, hx + 38, hu + 8, 0.7), rod(hx + 22, hu - 2, hx + 34, hu - 6, 0.9)), '#fff1cf', 3404),
    pintado(join(0.6, rod(hx, hu + 10, hx - 8, hu + 26, 1.8), rod(hx - 4, hu + 18, hx + 3, hu + 25, 1.3), rod(hx - 7, hu + 6, hx - 18, hu + 19, 1.8)), ORO, 3405),
    // Acá no va una cartelera: taparía la cara.
    { ...pintado(join(2, blob(hx, hu + 3, 13, 12), rect(hx + 4, hu - 5, hx + 27, hu + 6, 4)), '#e8453a', 3406), soft: false },
    pintado(join(1.4, rod(hx - 3, hu - 4, hx + 5, hu - 13, 4), rod(hx + 5, hu - 13, hx + 22, hu - 12, 3.4)), '#e8453a', 3407),
    pintado(rect(hx + 2, hu - 12, hx + 22, hu - 3, 1), '#7a1f24', 3425),
    // La melena y las crestas.
    pintado(join(0, ...Array.from({ length: 7 }, (_, i) => { const a = 1.9 + i * 0.42; return pts([hx + 11 * Math.cos(a - 0.2), hu + 3 + 11 * Math.sin(a - 0.2)], [hx + 11 * Math.cos(a + 0.2), hu + 3 + 11 * Math.sin(a + 0.2)], [hx + 22 * Math.cos(a), hu + 3 + 20 * Math.sin(a)]); })), '#f28a2e', 3408),
    pintado(panza, '#ffd98a', 3409),
    { ...pintado(cuerpo, '#e8453a', 3410), color: (x, y) => mixColor(hex('#e8453a'), hex('#b82a24'), smooth(0.35, 0.1, Math.abs(Math.hypot((((x + (Math.floor(y / 5) % 2) * 3.5) % 7) + 7) % 7 - 3.5, (((y % 5) + 5) % 5) - 1) - 3) / 2)) },
    pintado(join(0, ...Array.from({ length: 15 }, (_, i) => { const [x, u] = at(0.06 + i * 0.062); return pts([x - 4, u + 7], [x + 4, u + 7], [x - 1, u + 18]); })), '#f28a2e', 3411),
    pintado(join(0, ...[[0.42, -1], [0.78, 1]].map(([k, s]) => { const [x, u] = at(k); return join(0.6, rod(x, u - 6, x + 5 * s, u - 18, 2.6), ...[-3, 0, 3].map((d) => rod(x + 5 * s, u - 18, x + 5 * s + 4 + d * 0.5, u - 21 + d, 1.2))); })), '#c9302a', 3412),
    // Las nubes.
    [[30, 80], [96, 78], [150, 16], [44, 14], [222, 84]].map(([x, u], i) => pintado(join(1, blob(x, u, 9, 3.6), blob(x + 7, u + 3, 6, 3.6), blob(x + 14, u, 7, 3)), '#f4fbf6', 3413 + i)),
    tejado(2, W - 2, top - 3, 8, TEJAS.verde, 3420),
    plinth(0, W, 9, '#8d8a84', { seed: 3421 }),
    wall(0, W, top, '#35a49d', { seed: 3423, rough: 0.8 }),
  ]);
}

/** El panda comiendo bambú. */
function paredonPanda() {
  const W = 196;
  const top = 92;
  const [x, u] = [98, 40];
  const caña = (cx, i) => [
    pintado(join(0, ...[20, 38, 56, 72].map((k) => rect(cx - 3.4, k, cx + 3.4, k + 1.6, 0.4))), '#d9ec9a', 3431 + i),
    pintado(rect(cx - 2.6, 9, cx + 2.6, 88, 1), i % 2 ? '#4f9a44' : '#6fb84a', 3441 + i),
    pintado(join(0, ...[30, 50, 68].map((k, j) => { const s = (i + j) % 2 ? 1 : -1; return pts([cx, k], [cx + s * 15, k + 9], [cx + s * 5, k + 8]); })), '#8ccb5a', 3451 + i),
  ];
  return casa(W, '#f7dfa4', top, [
    pintado(join(0, blob(x - 7, u + 24, 1.6), blob(x + 7, u + 24, 1.6)), '#ffffff', 3461),
    pintado(join(0, blob(x, u + 19, 2.8, 2)), '#2b2830', 3462),
    pintado(join(0.6, rod(x - 4, u + 14.6, x, u + 13.4, 0.7), rod(x, u + 13.4, x + 4, u + 14.6, 0.7)), '#2b2830', 3463),
    pintado(join(0, blob(x - 8, u + 23.6, 4.6, 5.4), blob(x + 8, u + 23.6, 4.6, 5.4)), '#2b2830', 3464),
    pintado(rod(x + 4, u - 6, x + 34, u + 22, 2), '#6fb84a', 3465),
    pintado(join(1, rod(x - 20, u + 4, x - 4, u - 6, 6), rod(x + 20, u + 4, x + 10, u - 2, 6), blob(x - 17, u - 24, 9, 7), blob(x + 17, u - 24, 9, 7)), '#2b2830', 3466),
    pintado(blob(x, u + 21, 21, 17.4), '#ffffff', 3467),
    pintado(join(0, blob(x - 16, u + 35, 6.6), blob(x + 16, u + 35, 6.6)), '#2b2830', 3468),
    pintado(blob(x, u - 9, 24, 21), '#ffffff', 3469),
    [14, 34, 160, 182].map(caña),
    // Acá no va una cartelera: taparía al panda.
    { ...pintado(blob(x, u + 6, 50, 42), '#f08a5a', 3470), soft: false },
    tabla(-1, top - 1, W + 1, top + 4, '#a82a24', 3471, { cast: 4 }),
    plinth(0, W, 9, '#8d8a84', { seed: 3472 }),
    wall(0, W, top, '#fae4ae', { seed: 3473, rough: 0.8 }),
  ]);
}

/** El paredón colorado con tejas: lugar para una cartelera. */
function paredonTejas() {
  const W = 180;
  const top = 86;
  return casa(W, '#c9402f', top, [
    tejado(3, W - 3, top - 2, 9, TEJAS.verde, 3481),
    [0, 1].map((i) => ({ d: cut(blob(16 + i * 148, 44, 9), join(0, blob(16 + i * 148, 44, 6.6), rect(12 + i * 148, 40, 20 + i * 148, 48, 0.6))), color: hex(ORO), tall: 2, bevel: 1.2, skin: 0.3, shine: 0.5 })),
    plinth(0, W, 11, '#d8d2c4', { seed: 3483 }),
    wall(0, W, top, '#cf4634', { seed: 3485, rough: 0.8 }),
  ], { panel: 90 });
}

// ================================================================== esquinas

/** La esquina de Arribeños: el restaurante, con el tejado de punta a punta. */
const esquinaLoto = () => esquina({
  side: 'left', wall: '#d8493a', trim: '#fff1cf', front: '#1f6f5a', name: 'EL LOTO', board: { bg: '#1f6f5a', fg: '#ffe28a', edge: ORO, cap: 10, lit: '#ffe28a' }, stripes: [ORO, '#fff8e6'], back: '#fbdca0', lit: '#ffc468', seed: 3500,
  above: [tejado(4, 192, 117, 13, TEJAS.verde, 3501)].flat(9),
  outside: [farol(47, 90, 0.8, { up: 5 }), farol(188, 90, 0.8, { up: 5 }), c.bistro(118, { table: '#ffffff', chair: '#1f6f5a' })].flat(9),
  goods: (x0, x1, u0) => adentro(
    [0.2, 0.5, 0.8].map((k) => farol(lerp(x0, x1, k), u0 + 47, 0.85, { up: 10 })),
    c.row(x0 + 6, x1 - 6, u0 + 15, [vaporera(2), bol('#2f7fbf'), tetera('#ffffff')], 3503, 5),
    { d: rect(x0, u0 - 2, x1, u0 + 15, 0.6), color: painted('#8a3a2a', 3505, { damp: 0 }), tall: 1.4, bevel: 1, skin: 0.4, shine: 0.3 },
  ),
});

/** La confitería de la plaza, frente a la glorieta. */
const esquinaGlorieta = () => esquina({
  side: 'right', wall: '#a9d0b8', trim: '#ffffff', front: '#7a3a44', name: 'LA GLORIETA', board: { bg: '#7a3a44', fg: '#ffe9c4', edge: '#ffffff', cap: 9.4, curls: true, lit: '#ffe9c4' }, stripes: ['#7a3a44', '#fff4e6'], back: '#f7dcb4', lit: '#ffd08a', seed: 3510,
  above: f.cornice(0, 196, 121, '#ffffff', { seed: 3511 }),
  outside: [c.bistro(48, { table: '#ffffff', chair: '#7a3a44' }), c.bistro(108, { table: '#ffffff', chair: '#7a3a44' })].flat(9),
  goods: (x0, x1, u0) => adentro(
    // La glorieta de adorno, en el medio de las masitas.
    (() => { const m = lerp(x0, x1, 0.5); return [
      { d: join(0, pts([m - 19, u0 + 42], [m + 19, u0 + 42], [m, u0 + 55]), blob(m, u0 + 56, 2)), color: hex('#4f9a7a'), tall: 3, bevel: 1.6, skin: 0.3, shine: 0.4 },
      { d: join(0, ...[-15, -5, 5, 15].map((d) => rod(m + d, u0 + 22, m + d, u0 + 42, 0.9)), rect(m - 18, u0 + 19, m + 18, u0 + 22.4, 0.6), rect(m - 17, u0 + 28, m + 17, u0 + 29.4, 0.4)), color: hex('#ffffff'), tall: 2, bevel: 0.8, skin: 0.2 },
    ]; })(),
    c.cake('#fbe9ef', '#d9738f')(x0 + 6, u0 + 18).parts, c.cake('#f7e6b0', '#7a4326')(x1 - 24, u0 + 18).parts,
    c.board(x0, x1, u0 + 18, '#8a5a34'),
    c.row(x0 + 4, x1 - 4, u0 + 1, [c.medialuna(), c.loaf(12, 6)], 3513, 1),
  ),
});

export const BELGRANO = {
  'portal-chino': portal,
  'casa-inglesa': casaInglesa,
  'casona-barrancas': casonaBarrancas,
  'casa-faroles': casaFaroles,
  'casa-tejado': casaTejado,
  'edificio-juramento': edificioJuramento,
  'casa-hiedra': casaHiedra,
  dumplings,
  fideos,
  'casa-de-te': casaDeTe,
  'bazar-suerte': bazarSuerte,
  mercadito,
  pescaderia,
  faroleria,
  'paredon-dragon': paredonDragon,
  'paredon-panda': paredonPanda,
  'paredon-tejas': paredonTejas,
  'esquina-loto': esquinaLoto,
  'esquina-glorieta': esquinaGlorieta,
};
