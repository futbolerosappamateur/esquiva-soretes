// Las casas de Balvanera: el Once con sus telas, sus botones y su cotillón; el Abasto con el mercado
// de los arcos y la casa fileteada; el palacio de la cúpula verde, la calesita de la plaza, la escuela,
// la sala de ensayo, los murales y las dos esquinas. Se arman igual que las demás (ver casas.mjs).
// Todo inventado: ni marcas, ni escudos, ni edificios copiados.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { lamparitas, pintado, pts, soga, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { bandera, columna, escalera, lamparas, vidrios } from './nicolas.mjs';
import { arch, blob, brickWall, bush, darker, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const [ORO, CREMA, VERDE, ROJO, AZUL, ROSA] = ['#e0ad45', '#f7ecd2', '#2f7a62', '#d8432f', '#2f5f96', '#e8567a'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));

// ================================================================== lo que se repite

/** Un rollo de tela parado: el tubo, el rayado y la punta que cuelga. */
const rolloTela = (x, u, r, h, color, i = 0, tall = 4) => {
  const claro = lighter(color, 0.55);
  const dibujo = (px, y) => {
    const up = H - y - u;
    if (i % 4 === 1) return Math.sin(up * 1.3) > 0.45 ? claro : rgb(color);
    if (i % 4 === 2) return Math.hypot(((px - x + 40) % 4) - 2, ((up + (Math.floor((px - x + 40) / 4) % 2) * 2) % 4) - 2) < 0.95 ? claro : rgb(color);
    if (i % 4 === 3) return Math.sin((px + up) * 1.2) > 0.5 ? claro : rgb(color);
    return rgb(color);
  };
  return [
    { d: blob(x, u + h, r * 0.42, r * 0.2), color: hex('#8a6a4a'), tall: tall + 3.4, bevel: 0.4, skin: 0 },
    { d: blob(x, u + h, r * 0.96, r * 0.46), color: lighter(color, 0.3), tall: tall + 2.4, bevel: 0.8, skin: 0.3 },
    { d: rect(x - r, u, x + r, u + h, r * 0.5), color: dibujo, h: (px) => tall * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - ((px - x) / r) ** 2))), skin: 0.5, cast: 2 },
  ];
};
/** Un botón con sus agujeritos. */
const boton = (x, u, r, color, tall = 3, n = 4) => [
  { d: join(0, ...Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + Math.PI / 4; return blob(x + r * 0.3 * Math.cos(a), u + r * 0.3 * Math.sin(a), r * 0.13); })), color: darker(color, 0.65), tall: tall + 0.5, bevel: 0.2, skin: 0 },
  { d: ring(blob(x, u, r), blob(x, u, r * 0.72)), color: lighter(color, 0.22), tall: tall + 0.4, bevel: r * 0.14, skin: 0.1, shine: 0.6 },
  { d: blob(x, u, r), color: rgb(color), tall, bevel: r * 0.2, skin: 0.1, shine: 0.6, cast: 1.8 },
];
/** Un globo con su piolín. */
const globo = (x, u, r, color, largo = 14, tall = 4) => [
  { d: blob(x - r * 0.34, u + r * 0.4, r * 0.2, r * 0.28), color: lighter(color, 0.75), tall: tall + 2, bevel: 0.6, skin: 0, lit: true },
  { d: join(0.4, blob(x, u, r, r * 1.16), blob(x, u - r * 1.2, r * 0.18)), color: rgb(color), tall, bevel: r * 0.8, skin: 0.1, shine: 0.7, cast: 2 },
  { d: rod(x, u - r * 1.1, x + 1.2, u - r * 1.1 - largo, 0.3), color: hex('#ffffff'), tall: 1.4, bevel: 0.2, skin: 0 },
];
/** Una voluta del filete: el tallo que se enrosca, con sus hojitas. `dir`, para qué lado. */
const voluta = (x, u, s, dir, color, hoja, seed) => {
  const at = (t) => { const a = t * 5.6; const r = (9.4 - t * 8) * s; return [x + dir * (r * Math.sin(a)), u + r * Math.cos(a) - 9 * s]; };
  const tallo = Array.from({ length: 16 }, (_, i) => rod(...at(i / 16), ...at((i + 1) / 16), (1.8 - i * 0.06) * s));
  return [
    pintado(join(0, ...[0.05, 0.22, 0.4].map((t) => { const [a, b] = at(t); return blob(a + dir * 1.6 * s, b + 2.6 * s, 1.6 * s, 3 * s); })), hoja, seed),
    pintado(join(0, blob(...at(1), 2 * s), ...tallo), color, seed + 1),
    pintado(join(0, ...Array.from({ length: 16 }, (_, i) => { const [a, b] = at(i / 16); const [a1, b1] = at((i + 1) / 16); return rod(a + 0.9 * s, b - 1.1 * s, a1 + 0.9 * s, b1 - 1.1 * s, 1.8 * s); })), '#3a2030', seed + 2),
  ];
};
/** Una flor de cinco pétalos, del filete. */
const florcita = (x, u, r, color, seed) => [
  pintado(blob(x, u, r * 0.34), '#ffd84f', seed),
  pintado(join(0.4, ...Array.from({ length: 5 }, (_, i) => blob(x + r * 0.6 * Math.cos(i * 1.257 + 0.3), u + r * 0.6 * Math.sin(i * 1.257 + 0.3), r * 0.42))), color, seed + 1),
];

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** El palacio de la cúpula verde, con su escalinata y sus columnas. */
function palacio() {
  const W = 268;
  const m = W / 2;
  return casa(W, '#e9dfcc', 104, [
    // La cúpula: gajos de cobre viejo, ventanitas redondas y la aguja.
    { d: join(0, rod(m, 125, m, 131, 0.8), blob(m, 129.4, 1.6)), color: hex(ORO), tall: 6, bevel: 0.9, skin: 0, shine: 0.7 },
    { d: join(0, rect(m - 5, 119, m + 5, 124, 0.6), blob(m, 124, 5.6, 2.6)), color: painted('#6fb09a', 11001, { damp: 0 }), tall: 6, bevel: 1.6, skin: 0.4, cast: 3 },
    [-22, 0, 22].map((d) => [{ d: blob(m + d, 108.6, 2.8), color: hex('#3f5a6a'), tall: 6.6, bevel: 0.6, skin: 0, shine: 0.6, lit: hex('#ffdc94') }, { d: blob(m + d, 108.6, 4.2), color: hex(CREMA), tall: 6, bevel: 1.2, skin: 0.3 }]),
    { d: both(blob(m, 101, 39, 21), rect(0, 104, W, 140, 0)), color: (x, y) => mixColor(painted('#6fb09a', 11003, { damp: 0.1 })(x, y), hex('#3f7a68'), 0.55 * smooth(0.75, 1, Math.abs(Math.sin(Math.asin(clamp((x - m) / 40, -1, 1)) * 5)))), h: (x, y) => 2 + 4 * Math.sqrt(Math.max(0, 1 - ((x - m) / 40) ** 2 - ((H - y - 101) / 40) ** 2)), skin: 0.4, shine: 0.2, cast: 5 },
    { d: rect(m - 43, 98, m + 43, 105, 1), color: painted('#f4ecd8', 11005, { damp: 0 }), tall: 7, bevel: 1.8, skin: 0.4, cast: 4 },
    // El frente con su triángulo y las seis columnas.
    { d: ring(pts([m - 52, 79], [m + 52, 79], [m, 98]), pts([m - 42, 81.4], [m + 42, 81.4], [m, 95])), color: painted('#f7f0de', 11007, { damp: 0 }), tall: 9, bevel: 1.6, skin: 0.4, cast: 4 },
    { d: pts([m - 50, 79], [m + 50, 79], [m, 97]), color: painted('#dccfb4', 11009, { damp: 0 }), tall: 6, bevel: 1, skin: 0.4 },
    { d: blob(m, 86, 4), color: hex(ORO), tall: 8, bevel: 1.6, skin: 0.2, shine: 0.5 },
    { d: rect(m - 53, 74, m + 53, 80, 0.8), color: painted('#f7f0de', 11011, { damp: 0 }), tall: 9, bevel: 1.6, skin: 0.4, cast: 5 },
    [-46, -28, 28, 46].map((d, i) => columna(m + d, 14, 74, 4, '#f7f0de', 11013 + i * 3)),
    door(m, 30, 50, '#6a4128', { leaves: 2, transom: 8, rise: 8, trim: '#f7f0de', seed: 11027 }),
    [-37, 37].map((d, i) => windowAt(m + d, 28, 9, 34, { trim: '#f7f0de', frame: '#4a5a52', seed: 11029 + i, sill: false })),
    escalera(m - 66, m + 66, 3, 4.4, '#ddd2bb', 11031),
    [[34, 0], [W - 34, 1]].map(([x, i]) => [
      windowAt(x, 62, 26, 26, { trim: '#f7f0de', frame: '#4a5a52', arch: 6, seed: 11041 + i }),
      windowAt(x, 20, 30, 28, { trim: '#f7f0de', frame: '#4a5a52', seed: 11043 + i }),
      wallLamp(x + (i ? -23 : 23), 50, i ? -1 : 1),
    ]),
    bandera(8, 118, 28, 17), { d: rod(8, 98, 8, 138, 0.9), color: hex('#d9dee6'), tall: 3, bevel: 0.7, skin: 0, shine: 0.6 },
    f.balustrade(0, W, 100, '#f7f0de', { seed: 11047, h: 12, posts: 6 }).map((p) => ({ ...p, tall: (p.tall ?? 1) * 0.6 })),
    molding(0, W, [[95, 101, 3], [54, 57, 2]], '#f7f0de', { seed: 11049, cast: 4 }),
    plinth(0, W, 13, '#b8ad96', { seed: 11051 }),
    wall(0, W, 100, '#e4d8c0', { seed: 11053 }),
  ], { lamps: [{ x: 57, up: 47, r: 34, k: 1 }, { x: W - 57, up: 47, r: 34, k: 1 }] });
}

/** El mercado del Abasto inventado: tres arcos enormes y cajones hasta el techo. */
function mercado() {
  const W = 270;
  const arcos = [[45, 34, 104], [135, 45, 115], [225, 34, 104]];
  const hueco = (x, r, top, k = 0) => arch(x - r - k, -3, x + r + k, top - r * 0.9, (r + k) * 0.94);
  const cajones = (x0, seed, filas) => filas.flatMap((kinds, j) => kinds.map((k, i) => c.crate(x0 + i * 28 + (j % 2) * 5, 1 + j * 17.6, 26, k, seed + j * 5 + i, { h: 11, rows: 1 }))).reverse();
  return casa(W, '#d9cfbf', FULL, [
    f.sign(92, 178, 118, 130, 'MERCADO', { bg: '#a8342a', fg: '#fff0c8', edge: ORO, cap: 8.4, seed: 11101, out: 8, lit: '#fff0c8' }),
    cajones(16, 11110, [['tomate', 'durazno'], ['lechuga', 'naranja'], ['manzana']]),
    cajones(93, 11130, [['naranja', 'zanahoria', 'manzana'], ['limon', 'tomate', 'lechuga'], ['ciruela', 'naranja']]),
    cajones(196, 11150, [['lechuga', 'tomate'], ['manzana', 'zanahoria'], ['limon']]),
    arcos.map(([x, r, top], i) => [
      c.hangingLamp(x, top - 40, top - 8, ['#2f7a62', '#d8432f', '#2f7a62'][i]).map((p) => ({ ...p, lit: true })),
      // El vidrio en cuadritos de cada arco.
      { d: both(join(0, ...Array.from({ length: 9 }, (_, k) => rect(x - r + (k + 1) * (r / 5) - 0.6, top - 40, x - r + (k + 1) * (r / 5) + 0.6, top, 0)), rect(x - r, top - 42, x + r, top - 39, 0.3), rect(x - r, top - 22, x + r, top - 20.6, 0.3)), hueco(x, r, top)), color: hex('#5a5f66'), tall: 1.8, bevel: 0.5, skin: 0, cast: 1.4 },
      { d: hueco(x, r, top), color: (px, y) => (H - y > top - 40 ? mixColor(hex('#8fc0c8'), hex('#eef8f6'), smooth(0.2, 0.05, Math.abs((((px + (H - y)) / 44) % 1) - 0.5))) : mixColor(hex('#8a6a4a'), hex('#c49a64'), smooth(0, 50, H - y))), h: () => -1, flat: true, skin: 0.1, shine: 0.3, lit: hex('#ffd88a') },
      { d: ring(hueco(x, r, top, 6), hueco(x, r, top)), color: painted('#efe6d4', 11171 + i, { damp: 0.2 }), tall: 4, bevel: 2, skin: 0.6, cast: 4 },
    ]),
    [87, 183].map((x, i) => ({ d: rect(x - 4, 0, x + 4, 138, 0.8), color: painted('#efe6d4', 11181 + i, { damp: 0.2 }), tall: 5, bevel: 1.8, skin: 0.5, cast: 4 })),
    molding(0, W, [[133, 139, 3.4]], '#efe6d4', { seed: 11185, cast: 4 }),
    plinth(0, W, 9, '#a39a8a', { seed: 11187 }),
    wall(0, W, FULL, '#cfc4b2', { seed: 11189 }),
  ]);
}

/** Balconcito bajo, de fierro. */
const baranda = (x0, x1, u, seed) => [
  { d: join(0, rod(x0, u + 14, x1, u + 14, 0.9), ...Array.from({ length: 10 }, (_, k) => rod(lerp(x0, x1, k / 9), u, lerp(x0, x1, k / 9), u + 14, 0.5))), color: hex('#ffd84f'), tall: 7, bevel: 0.7, skin: 0.1, cast: 3 },
  { d: rect(x0 - 2, u - 1, x1 + 2, u + 3, 0.8), color: painted('#ffe9a8', seed, { damp: 0 }), tall: 7, bevel: 1.4, skin: 0.4, cast: 5 },
];
/** La casa fileteada: volutas, flores y cintas por todo el frente. */
function casaFilete() {
  const W = 226;
  const v = (x, u, s, dir, i) => voluta(x, u, s, dir, ['#ffd84f', '#ff8a4a', '#8fe0c0'][i % 3], ['#e8566a', '#6fd0a0', '#ffffff'][i % 3], 11200 + i * 5);
  return casa(W, '#2f4f8a', FULL, [
    f.sign(56, 170, 60, 73, 'PASAJE DEL FILETE', { bg: '#a8242f', fg: '#ffe9a8', edge: '#ffd84f', cap: 6.8, seed: 11251, out: 4, lit: '#ffe9a8' }),
    door(113, 32, 52, '#a8242f', { leaves: 2, transom: 8, rise: 7, trim: '#ffd84f', seed: 11253 }),
    [46, 180].map((x, i) => [windowAt(x, 21, 26, 32, { trim: '#ffd84f', frame: '#a8242f', lace: true, seed: 11255 + i }), flowerBox(x, 19, 28, 11257 + i)]),
    [58, 168].map((x, i) => [baranda(x - 19, x + 19, 81, 11259 + i), windowAt(x, 84, 23, 36, { trim: '#ffd84f', frame: '#a8242f', arch: 6, seed: 11261 + i, sill: false })]),
    // El adorno: una voluta para cada lado, y flores en el medio.
    v(19, 75, 1.15, 1, 0), v(W - 19, 75, 1.15, -1, 0), v(97, 117, 1.25, -1, 1), v(129, 117, 1.25, 1, 1), v(18, 117, 1.2, 1, 2), v(W - 18, 117, 1.2, -1, 2),
    florcita(113, 112, 8, '#ff7a9a', 11281), florcita(113, 90, 6, '#ffffff', 11283), florcita(22, 46, 6, '#ff9a5a', 11285), florcita(W - 22, 46, 6, '#ff9a5a', 11287),
    pintado(join(0, rect(3, 77, 34, 78.4, 0.4), rect(W - 34, 77, W - 3, 78.4, 0.4), rect(80, 77, 146, 78.4, 0.4)), '#ffd84f', 11289),
    f.cornice(0, W, 124, '#ffe9a8', { seed: 11291 }),
    plinth(0, W, 13, '#6a2a3a', { seed: 11293 }),
    wall(0, W, FULL, '#33558f', { seed: 11295, damp: 0.1 }),
  ]);
}

/** El depósito de telas: de ladrillo, con el guinche subiendo rollos. */
function deposito() {
  const W = 248;
  const bulto = (x, u) => [
    [0, 1, 2].map((i) => rolloTela(x - 8 + i * 8, u, 4.4, 24, VIVOS[i * 2], i + 1, 7)),
    { d: rect(x - 15, u - 3, x + 15, u, 0.8), color: wood('#c98d4e', 11301, { across: true }), tall: 10, bevel: 1, skin: 0.5, cast: 5 },
    { d: join(0, rod(x - 14, u - 1, x, u + 38, 0.6), rod(x + 14, u - 1, x, u + 38, 0.6), rod(x, u + 38, x, 128, 0.7)), color: hex('#e8d2a0'), tall: 11, bevel: 0.5, skin: 0.2 },
  ];
  return casa(W, '#b8624a', FULL, [
    bulto(196, 66),
    { d: join(0, rod(172, 130, 212, 130, 2), rod(174, 118, 192, 130, 1.4), blob(196, 128, 4)), color: hex('#3f4a52'), tall: 9, bevel: 1.4, skin: 0.3, shine: 0.3, cast: 5 },
    f.sign(24, 146, 108, 122, 'TEXTIL ONCE', { bg: '#f7ecd2', fg: '#24476e', edge: '#24476e', cap: 9, seed: 11303, out: 3, lit: '#ffffff' }),
    // El portón abierto, con los rollos apilados.
    [0, 1, 2, 3, 4, 5, 6].map((i) => rolloTela(35 + i * 11.4, 2, 5, 32 + 7 * hash(i, 1, 9), VIVOS[i % 8], i, 3)).flat().map((p) => ({ ...p, lit: true })),
    { d: rect(26, 0, 114, 56, 0.6), color: (x, y) => mixColor(hex('#6a4a3a'), hex('#d9a868'), smooth(0, 56, H - y)), h: () => -1.4, flat: true, skin: 0.2, lit: hex('#ffcf84') },
    f.frameAround(26, 114, 56, '#d9cbb0', { seed: 11311, border: 5 }),
    [46, 94].map((x, i) => windowAt(x, 72, 34, 26, { trim: '#d9cbb0', frame: '#3f4a52', seed: 11313 + i })),
    windowAt(196, 74, 40, 42, { trim: '#d9cbb0', frame: '#3f4a52', seed: 11317 }),
    door(148, 20, 44, '#24476e', { trim: '#d9cbb0', seed: 11319 }),
    c.crate(182, 0, 26, 'manzana', 11321, { h: 11, rows: 0 }).slice(0, 5), rolloTela(222, 0, 6, 34, '#8a5fc0', 2, 5), rolloTela(235, 0, 5.4, 28, '#f2b62e', 1, 5),
    molding(0, W, [[60, 64, 2.6], [133, 139, 3.2]], '#d9cbb0', { seed: 11323, cast: 4 }),
    brickWall(0, W, FULL, { seed: 11325, colors: ['#b8593e', '#c96a4a', '#a34a34'] }),
  ]);
}

/** El patio del Abasto: dos pisos de galería, con la ropa al sol. */
function patio() {
  const W = 236;
  return casa(W, '#f0b48a', FULL, [
    soga(18, 112, 58, [['camiseta', '#ffffff', ROJO], ['pantalon', AZUL], ['toalla', '#ffd84f', '#ffffff'], ['medias', '#4fae6a'], ['camiseta', ROSA]], 11401, 1),
    soga(124, 220, 58, [['toalla', '#8fd0e4', '#ffffff'], ['camiseta', '#4fae6a', '#ffffff'], ['medias', ROJO], ['pantalon', '#6a5a8a']], 11403, 1),
    // La galería de arriba.
    { d: join(0, rod(4, 90, W - 4, 90, 1.2), ...Array.from({ length: 36 }, (_, i) => rod(6 + i * 6.4, 74, 6 + i * 6.4, 90, 0.5))), color: hex('#2f6a5a'), tall: 8, bevel: 0.8, skin: 0.1, cast: 3 },
    { d: rect(-1, 69, W + 1, 75, 0.8), color: wood('#a8693a', 11405, { across: true }), tall: 8, bevel: 1.6, skin: 0.5, cast: 7 },
    [8, 80, 156, W - 8].map((x, i) => [{ d: rect(x - 2.4, 0, x + 2.4, 128, 0.8), color: painted('#2f7a68', 11407 + i, { damp: 0 }), tall: 7, bevel: 1.4, skin: 0.4, cast: 4 }, { d: join(0, rod(x, 116, x - 8, 126, 1.3), rod(x, 116, x + 8, 126, 1.3)), color: hex('#2f7a68'), tall: 6, bevel: 1, skin: 0.2 }]),
    [44, 118, 192].map((x, i) => [door(x, 17, 38, ['#3f8fc0', '#d8432f', '#4fae6a'][i], { trim: '#fff0d4', seed: 11411 + i, transom: 6 }).map((p) => p), []]),
    [44, 118, 192].map((x, i) => { const d = door(x, 18, 36, ['#d8432f', '#4fae6a', '#8a5fc0'][i], { trim: '#fff0d4', seed: 11421 + i, transom: 6 }); return d.map((p) => ({ ...p, d: subir(p.d, 74) })); }),
    f.hangingPots([26, 98, 138, 212], 120, 11431),
    pot(66, 11433, { kind: 'lengua', size: 1.1 }), pot(168, 11435, { size: 1.1, flowers: [ROSA, '#ffd84f'] }),
    { d: rect(-2, 126, W + 2, 134, 1), color: (x, y) => mixColor(painted('#c9543a', 11437, { damp: 0 })(x, y), hex('#8f3426'), 0.3 + 0.3 * Math.sin(x * 1.3)), tall: 10, bevel: 2, skin: 0.5, cast: 8 },
    plinth(0, W, 9, '#a87858', { seed: 11439 }),
    wall(0, W, FULL, '#f2ba90', { seed: 11441 }),
  ]);
}
/** El mismo dibujo, `du` más arriba. */
function subir(d, du) {
  const g = (x, y) => d(x, y + du);
  return d.in ? within(g, [d.in[0], d.in[1] - du, d.in[2], d.in[3] - du], d.far) : g;
}

/** La sala de ensayo: el portón levantado, la batería, los equipos y la guitarra. */
const guitarraE = (x, u, s, color, turn = 0) => {
  const R = (a, b) => [x + s * (a * Math.cos(turn) - b * Math.sin(turn)), u + s * (a * Math.sin(turn) + b * Math.cos(turn))];
  return [
    { d: join(0, ...[-0.9, 0, 0.9].map((k) => rod(...R(k, 3), ...R(k * 0.7, 40), 0.22 * s))), color: hex('#f4f4f4'), tall: 9, bevel: 0.2, skin: 0, shine: 0.6 },
    { d: join(0, ...[4, 9].map((b) => rod(...R(-3, b), ...R(3, b), 1.1 * s))), color: hex('#24202c'), tall: 8, bevel: 0.6, skin: 0 },
    { d: join(0.6, rod(...R(0, 41), ...R(1.6, 47), 2.4 * s), rod(...R(0, 12), ...R(0, 41), 1.7 * s)), color: hex('#e0b070'), tall: 7.4, bevel: 1, skin: 0.2, shine: 0.3, cast: 2 },
    { d: join(1.6 * s, blob(...R(0, 3), 8.4 * s), blob(...R(-5, 12), 4 * s), blob(...R(5.6, 13), 3.6 * s), rod(...R(-6, 14), ...R(-7, 19), 1.6 * s), rod(...R(6, 14), ...R(8, 18), 1.6 * s)), color: rgb(color), tall: 6, bevel: 2, skin: 0.2, shine: 0.7, cast: 3 },
  ];
};
function salaEnsayo() {
  const W = 240;
  const equipo = (x, u, w, h) => [
    { d: join(0, ...[0, 1, 2, 3].map((i) => blob(x + w * 0.2 + i * w * 0.2, u + h - 3, 1))), color: hex('#ffd84f'), tall: 5, bevel: 0.5, skin: 0 },
    { d: blob(x + w / 2, u + (h - 6) / 2 + 1, Math.min(w, h) * 0.2), color: hex('#24202c'), tall: 5.4, bevel: 2, skin: 0.1 },
    { d: blob(x + w / 2, u + (h - 6) / 2 + 1, Math.min(w, h) * 0.36), color: hex('#6a6474'), tall: 4.4, bevel: 1.4, skin: 0.4 },
    { d: rect(x, u, x + w, u + h, 1.4), color: hex('#37323f'), tall: 3.6, bevel: 1.4, skin: 0.6, cast: 3 },
  ];
  const tambor = (x, u, rx, ry, color) => [{ d: blob(x, u + ry, rx, 1.6), color: hex('#fff8ea'), tall: 6, bevel: 0.7, skin: 0.1 }, { d: rect(x - rx, u - ry, x + rx, u + ry, 1), color: rgb(color), tall: 5, bevel: 1.6, skin: 0.2, shine: 0.5, cast: 2 }];
  const platillo = (x, u, r) => [{ d: blob(x, u, r, 1.5), color: hex('#f2c84a'), tall: 7, bevel: 0.8, skin: 0, shine: 0.8, cast: 2 }, { d: join(0, rod(x, u, x, 4, 0.7), rod(x, 10, x - 4, 3, 0.6), rod(x, 10, x + 4, 3, 0.6)), color: hex('#c9d2dc'), tall: 3, bevel: 0.5, skin: 0, shine: 0.6 }];
  return casa(W, '#5a4a7a', FULL, [
    f.sign(46, 194, 87, 102, 'SALA DE ENSAYO', { bg: '#24202c', fg: '#ffe14d', edge: '#ff5a8a', cap: 9, seed: 11501, out: 7, lit: '#fff27a' }),
    // El rayo de neón.
    { d: pts([113, 137], [128, 137], [121, 124], [131, 124], [110, 105], [116, 119], [107, 119]), color: hex('#ffe14d'), tall: 6, bevel: 1.6, skin: 0.1, shine: 0.6, glow: 0.3, lit: hex('#fff48a'), cast: 3 },
    adentro(
      guitarraE(62, 8, 0.86, '#e8372f', 0.16), guitarraE(182, 8, 0.86, '#3fa8d8', -0.14),
      platillo(96, 52, 11), platillo(148, 52, 11),
      tambor(108, 38, 8.4, 5.4, '#e8703a'), tambor(135, 38, 8.4, 5.4, '#e8703a'),
      { d: f.star(122, 18, 6), color: hex('#e8703a'), tall: 8, bevel: 0.6, skin: 0.1 }, { d: blob(122, 18, 14), color: hex('#fff8ea'), tall: 7, bevel: 0.8, skin: 0.1 }, { d: blob(122, 18, 16.4), color: hex('#e8703a'), tall: 6, bevel: 1.6, skin: 0.1, shine: 0.6, cast: 3 },
      equipo(30, 2, 24, 30), equipo(190, 2, 24, 30), equipo(74, 2, 22, 22), equipo(150, 2, 22, 22),
      lamparitas(28, 214, 78, 11503),
      { d: rect(24, -2, 216, 3, 0.3), color: painted('#8a3a4a', 11505, { damp: 0 }), tall: 2, bevel: 0.8, skin: 0.8 },
      { d: rect(24, 0, 216, 80, 0.4), color: (x, y) => (Math.abs(((x + H - y) % 9) - 4.5) + Math.abs(((x - H + y + 270) % 9) - 4.5) < 3.4 ? hex('#7a6a9a') : hex('#8f7fb0')), h: () => -2, flat: true, skin: 0.4, lit: hex('#8f70ae') },
    ),
    f.rollShutter(24, 216, 76, 84, '#b8bcc8', { seed: 11507 }).slice(0, 3),
    f.frameAround(24, 216, 82, '#7a6a9a', { seed: 11509, border: 5 }),
    [34, 74, 166, 206].map((x, i) => windowAt(x, 108, 24, 20, { trim: '#c8b8e0', frame: '#24202c', seed: 11511 + i, sill: false })),
    molding(0, W, [[133, 139, 3]], '#c8b8e0', { seed: 11517, cast: 4 }),
    plinth(0, W, 12, '#3a3050', { seed: 11519 }),
    wall(0, W, FULL, '#6a5a8f', { seed: 11521 }),
  ]);
}

/** La calesita de la plaza: el techo a rayas, los caballitos y la sortija. */
function calesita() {
  const W = 258;
  const m = 129;
  const caballito = (x, u, s, color, crin) => [
    { d: rod(x, u - 12 * s, x, 88, 0.9), color: (px, y) => (Math.sin((H - y) * 0.9) > 0 ? hex(ORO) : hex('#fff0c0')), tall: 5, bevel: 0.8, skin: 0, shine: 0.7 },
    { d: blob(x + 11.6 * s, u + 12 * s, 0.9 * s), color: hex('#24202c'), tall: 9, bevel: 0.4, skin: 0 },
    { d: join(0.4, blob(x - 1 * s, u + 4.4 * s, 4.4 * s, 2.6 * s)), color: hex(ROJO), tall: 8.4, bevel: 1.2, skin: 0.2, shine: 0.4 },
    { d: join(0.6, rod(x + 5 * s, u + 6 * s, x + 8.6 * s, u + 15 * s, 1.9 * s), rod(x - 9 * s, u + 2 * s, x - 14 * s, u - 5 * s, 1.7 * s)), color: rgb(crin), tall: 8, bevel: 1.2, skin: 0.8 },
    { d: join(1.4 * s, blob(x, u, 9.4 * s, 5.4 * s), rod(x + 6.4 * s, u + 2 * s, x + 10 * s, u + 12 * s, 3.2 * s), rod(x + 10 * s, u + 12 * s, x + 15 * s, u + 9 * s, 2.2 * s), rod(x + 9 * s, u + 14 * s, x + 9.4 * s, u + 17 * s, 0.9 * s), rod(x + 6 * s, u - 3 * s, x + 12 * s, u - 9 * s, 1.5 * s), rod(x + 12 * s, u - 9 * s, x + 9.4 * s, u - 13 * s, 1.4 * s), rod(x - 6 * s, u - 3 * s, x - 10 * s, u - 9 * s, 1.5 * s), rod(x - 10 * s, u - 9 * s, x - 7.4 * s, u - 13.4 * s, 1.4 * s)), color: painted(color, (x * 3) | 0, { damp: 0 }), tall: 7, bevel: 2.4, skin: 0.4, shine: 0.3, cast: 3 },
  ];
  const gajo = (x, y) => { const t = (x - m) / (8 + (128 - (H - y)) * 2.1); return Math.floor((Math.asin(clamp(t, -1, 1)) / Math.PI) * 12 + 60) % 2 ? painted('#e8483a', 11601, { damp: 0 })(x, y) : hex('#fff3dc'); };
  return casa(W, '#9fd4e6', FULL, [
    // La punta con su banderín y el techo.
    { d: pts([m, 146], [m, 137], [m + 15, 141]), color: hex('#ffd84f'), tall: 8, bevel: 0.8, skin: 0.3 }, { d: rod(m, 126, m, 147, 0.9), color: hex(ORO), tall: 7, bevel: 0.7, skin: 0, shine: 0.7 },
    lamparas(m - 74, m + 74, 90, 17, 1.7),
    { d: join(0, ...Array.from({ length: 13 }, (_, i) => blob(m - 78 + i * 13, 87.4, 6.6, 5))), color: (x) => (Math.floor((x - m + 84.5) / 13) % 2 ? hex('#ffd84f') : hex('#3f8fc0')), tall: 9, bevel: 1.4, skin: 0.4, cast: 5 },
    { d: rect(m - 85, 87, m + 85, 95, 1.4), color: painted('#fff3dc', 11603, { damp: 0 }), tall: 11, bevel: 1.8, skin: 0.4, cast: 4 },
    { d: pts([m - 82, 94], [m + 82, 94], [m + 5, 130], [m - 5, 130]), color: gajo, h: (x) => 9 - 5 * Math.abs(x - m) / 84, bevel: 2, skin: 0.4, cast: 3 },
    caballito(m - 58, 38, 1.15, '#ffffff', '#f2b62e'), caballito(m + 2, 46, 1.15, '#8a5a3a', '#fff0c8'), caballito(m + 56, 36, 1.15, '#f0c8d4', '#8a5fc0'),
    // El tambor del medio, con sus espejos, y la tarima.
    [-16, 0, 16].map((d) => ({ d: blob(m + d - 28, 62, 5, 8), color: (x, y) => mixColor(hex('#9fd0dc'), hex('#ffffff'), smooth(0.2, 0.05, Math.abs((((x + H - y) / 16) % 1) - 0.5))), tall: 3.4, bevel: 0.6, skin: 0, shine: 0.8, lit: hex('#ffe6a8') })),
    { d: rect(m - 52, 20, m + 52, 90, 1), color: (x, y) => mixColor(hex('#f2a23a'), hex('#e8703a'), 0.5 + 0.5 * Math.sin(x * 0.3)), tall: 2, bevel: 1.6, skin: 0.4 },
    { d: rect(m - 82, 11, m + 82, 20, 2), color: (x, y) => (Math.abs(((x - m + 200) % 16) - 8) + Math.abs(H - y - 15.5) < 4 ? hex('#ffd84f') : painted('#a8342a', 11611, { damp: 0 })(x, y)), tall: 10, bevel: 1.8, skin: 0.4, cast: 6 },
    { d: rect(m - 74, 5, m + 74, 12, 1), color: hex('#5a3a4a'), tall: 5, bevel: 1, skin: 0.3 },
    // La sortija en su pera de madera, y el banco.
    { d: ring(blob(230, 52, 3.4), blob(230, 52, 2.1)), color: hex(ORO), tall: 7, bevel: 0.8, skin: 0, shine: 0.8 }, { d: blob(230, 60, 4, 6), color: wood('#a8693a', 11613), tall: 7, bevel: 2.4, skin: 0.4, cast: 3 }, { d: join(0, rod(242, 2, 242, 76, 1.6), rod(242, 75, 230, 72, 1.4), rod(230, 72, 230, 64, 0.8)), color: hex('#2f6a52'), tall: 6, bevel: 1.2, skin: 0.2, cast: 3 },
    bush(16, 14, 17, 14, 11615, { leaves: 46, size: 4, flowers: [ROSA, '#ffd84f'], blooms: 9 }), bush(238, 9, 17, 9, 11617, { leaves: 34, size: 4, flowers: ['#ffffff'], blooms: 6 }),
    bush(14, 58, 26, 17, 11619, { leaves: 90, size: 4.6 }), bush(246, 56, 26, 16, 11621, { leaves: 90, size: 4.6 }), bush(m, 48, 118, 13, 11623, { leaves: 190, size: 4.6 }),
    { d: within((x, y) => 22 + 3 * Math.sin(x / 23) - (H - y), [0, Y(27), W, Y(-3)]), color: painted('#86b552', 11625, { damp: 0 }), tall: 1.4, bevel: 2, skin: 1.4 },
  ], { lamps: [{ x: m, up: 60, r: 70, k: 0.9 }] });
}

/** La escuela del barrio: el patio con los dibujos colgados y la campana. */
function escuela() {
  const W = 250;
  const m = W / 2;
  const dibujo = (x, u, i) => [
    [
      [pintado(blob(x, u + 1, 3.4), '#ffb52e', 11701 + i)], [pintado(pts([x - 4.4, u], [x + 4.4, u], [x, u + 5]), ROJO, 11701 + i), pintado(rect(x - 3.4, u - 4.6, x + 3.4, u, 0.2), '#6fb8e0', 11702 + i)],
      [pintado(join(0, blob(x - 2, u + 1, 2.4), blob(x + 2, u + 1, 2.4), pts([x - 4, u], [x + 4, u], [x, u - 5])), ROSA, 11701 + i)], [pintado(f.star(x, u, 5), '#4fae6a', 11701 + i)],
    ][i % 4],
    { d: rect(x - 6.4, u - 7.4, x + 6.4, u + 7.4, 0.5), color: hex('#ffffff'), tall: 1.6, bevel: 0.5, skin: 0.2, cast: 1.6 },
  ];
  return casa(W, '#f2d9a0', FULL, [
    f.sign(m - 48, m + 48, 63, 77, 'ESCUELA', { bg: '#2f6a9a', fg: '#ffffff', edge: '#ffffff', cap: 9.4, seed: 11751, out: 4, lit: '#ffffff' }),
    // La campana en su nicho.
    { d: join(0.8, blob(m, 113, 5.6, 6), rect(m - 7, 106, m + 7, 109, 1.2), blob(m, 105, 1.7)), color: hex(ORO), tall: 5, bevel: 2, skin: 0.2, shine: 0.7, cast: 2 },
    { d: arch(m - 12, 101, m + 12, 113, 10), color: hex('#8a5a3a'), tall: 1, bevel: 1, skin: 0.2 }, { d: arch(m - 16, 97, m + 16, 114, 13), color: painted('#fff6e0', 11753, { damp: 0 }), tall: 3.4, bevel: 1.6, skin: 0.4, cast: 4 },
    door(m, 38, 52, '#2f6a9a', { leaves: 2, transom: 9, rise: 8, trim: '#fff6e0', seed: 11755 }),
    [34, 77, W - 77, W - 34].map((x, i) => [windowAt(x, 84, 26, 36, { trim: '#fff6e0', frame: '#2f6a9a', arch: 8, seed: 11757 + i })]),
    // La soguita con los dibujos de primer grado.
    [18, 35, 52, 69].map((x, i) => [dibujo(x, 40 - (i % 2), i), dibujo(W - x, 40 - (i % 2), i + 1)]),
    { d: join(0, rod(8, 49, 44, 47, 0.4), rod(44, 47, 80, 49, 0.4), rod(W - 8, 49, W - 44, 47, 0.4), rod(W - 44, 47, W - 80, 49, 0.4)), color: hex('#8a5a3a'), tall: 1.2, bevel: 0.3, skin: 0 },
    // La rayuela del zócalo de azulejos.
    { ...plinth(0, W, 24, '#e8f0ee', { seed: 11765 }), color: (x, y) => (H - y > 20 ? hex('#2f6a9a') : (Math.floor(x / 8) + Math.floor((H - y) / 7)) % 2 ? hex('#ffffff') : hex('#8fc8dc')) },
    bandera(10, 118, 27, 16), { d: rod(10, 96, 10, 137, 0.9), color: hex('#d9dee6'), tall: 3, bevel: 0.7, skin: 0, shine: 0.6 },
    molding(0, W, [[78.6, 81.6, 2.4], [130, 136, 3.2]], '#fff6e0', { seed: 11767, cast: 4 }),
    wall(0, W, FULL, '#f0cf8c', { seed: 11769 }),
  ]);
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [VERDE, '#ffffff'], front: VERDE };

const rolloFila = (h) => VIVOS.map((color, i) => (x, u) => ({ w: 11, parts: rolloTela(x + 5, u, 5, h, color, i, 3) }));
/** Telas por metro: rollos parados, y las muestras colgando como banderas. */
const telas = () => local({
  ...BASE, w: 206, wall: '#c9587a', seed: 11800, name: 'TELAS POR METRO', board: { bg: '#fff3dc', fg: '#a8244a', edge: '#a8244a', cap: 9.4 }, stripes: ['#a8244a', '#fff3dc'], front: '#7a1f3a', back: '#ffe9cc', panes: 1,
  goods: (x0, x1, u0) => adentro(
    // El metro de madera sobre el mostrador.
    { d: rect(x0 + 30, u0 + 34.6, x0 + 88, u0 + 37, 0.4), color: (x) => (Math.floor(x / 4) % 2 ? hex('#ffd84f') : hex('#8a5a2a')), tall: 6, bevel: 0.5, skin: 0.1 },
    c.row(x0 + 2, x1 - 2, u0 + 1, rolloFila(29), 11801, 1.2),
    { d: rect(x0, u0 + 32, x1, u0 + 34.6, 0.6), color: wood('#a8693a', 11803, { across: true }), tall: 5, bevel: 1, skin: 0.4, cast: 2 },
    Array.from({ length: 7 }, (_, i) => { const w = (x1 - x0) / 7; const x = x0 + (i + 0.5) * w; return { d: join(0, rect(x - w * 0.43, u0 + 44 - (i % 2) * 5, x + w * 0.43, u0 + 66, 0.6), blob(x - w * 0.2, u0 + 44 - (i % 2) * 5, w * 0.2, 2), blob(x + w * 0.2, u0 + 44 - (i % 2) * 5, w * 0.2, 2)), color: (px, y) => mixColor(rgb(VIVOS[(i * 3 + 1) % 8]), lighter(VIVOS[(i * 3 + 1) % 8], 0.5), 0.5 + 0.5 * Math.sin(px * 1.5)), h: (px) => 2.4 + 0.9 * Math.sin(px * 1.5), skin: 0.4, cast: 2 }; }),
  ),
});

/** La casa de los botones: gigantes, en la vidriera, y los cajoncitos. */
const botones = () => local({
  ...BASE, w: 188, wall: '#6fa88a', seed: 11820, name: 'BOTONES', board: { bg: '#24476e', fg: '#ffffff', edge: ORO, cap: 10.6 }, stripes: ['#24476e', '#fff3dc'], front: '#24476e', back: '#f7ecd6', panes: 1, side: 'left',
  above: [boton(28, 126, 6, ROJO), boton(61, 127, 5, '#ffd84f'), boton(94, 126, 6, '#3f8fc0'), boton(127, 127, 5, '#4fae6a'), boton(160, 126, 6, ROSA), molding(0, 188, [[117.6, 120.4, 1.8]], '#fff8ea', { seed: 11821, cast: 3 })].flat(9),
  goods: (x0, x1, u0) => {
    const at = (k) => lerp(x0, x1, k);
    return adentro(
      [[0.15, 52, 10, ROJO, 4], [0.42, 55, 8, '#ffd84f', 2], [0.66, 51, 10.6, '#3f8fc0', 4], [0.9, 55, 7.4, '#4fae6a', 4], [0.29, 38, 6.4, '#8a5fc0', 4], [0.51, 36, 7, '#e8703a', 4], [0.82, 36, 7, ROSA, 2]].map(([k, u, r, color, n]) => boton(at(k), u0 + u, r, color, 3, n)),
      // El mueble de los cajoncitos: cada uno con su botón de muestra.
      Array.from({ length: 21 }, (_, i) => { const w = (x1 - x0 - 4) / 7; const x = x0 + 2 + (i % 7) * w; const u = u0 + 1 + Math.floor(i / 7) * 8.4; return [boton(x + w / 2, u + 3.8, 2.5, VIVOS[(i * 3) % 8], 4), { d: rect(x + 0.5, u, x + w - 0.5, u + 7.6, 0.7), color: wood('#c98d4e', 11830 + i, { across: true }), tall: 3, bevel: 0.9, skin: 0.4 }]; }),
      { d: rect(x0, u0, x1, u0 + 27, 0.6), color: hex('#7a4a2a'), tall: 1.6, bevel: 1, skin: 0.4 },
    );
  },
});

/** Cotillón: globos, bonetes, guirnaldas y la piñata. */
const bonete = (color, dot) => (x, u) => ({ w: 15, parts: [
  { d: blob(x + 6.6, u + 18.4, 2.1), color: hex('#ffffff'), tall: 5, bevel: 1, skin: 1 },
  { d: pts([x, u], [x + 13.2, u], [x + 6.6, u + 18]), color: (px, y) => (Math.hypot(((px - x + 20) % 4.6) - 2.3, ((H - y - u + 20) % 4.6) - 2.3) < 1.05 ? hex(dot) : hex(color)), tall: 4, bevel: 2, skin: 0.2, shine: 0.4, cast: 2 }] });
const cotillon = () => local({
  ...BASE, w: 200, wall: '#ffd06a', seed: 11840, name: 'COTILLÓN', board: { bg: '#e8567a', fg: '#ffffff', edge: '#ffffff', cap: 10.6 }, stripes: ['#e8567a', '#ffffff'], front: '#7a3a9a', back: '#dff2f4', panes: 1,
  outside: [globo(15, 84, 7, '#3f8fc0', 60, 12), globo(8, 72, 6.4, ROJO, 50, 11), globo(20, 68, 6, '#4fae6a', 46, 11)].flat(9),
  goods: (x0, x1, u0) => adentro(
    [0.08, 0.23, 0.38, 0.9, 0.76].map((k, i) => globo(lerp(x0, x1, k), u0 + 51 + (i % 2) * 6, 7.6, VIVOS[(i * 3) % 8], 9, 4)),
    // La piñata: una estrella con flecos.
    { d: f.star(lerp(x0, x1, 0.57), u0 + 47, 13), color: (x, y) => rgb(VIVOS[Math.floor((H - y) / 3.4) % 5]), tall: 5, bevel: 2, skin: 1.4, cast: 3 }, { d: rod(lerp(x0, x1, 0.57), u0 + 58, lerp(x0, x1, 0.57), u0 + 68, 0.4), color: hex('#8a5a3a'), tall: 3, bevel: 0.3, skin: 0 },
    c.row(x0 + 3, x1 - 2, u0 + 1.4, [bonete('#e8567a', '#ffffff'), bonete('#3f8fc0', '#ffd84f'), bonete('#4fae6a', '#ffffff'), bonete('#8a5fc0', '#ffd84f')], 11845, 1.4),
    Array.from({ length: 12 }, (_, i) => { const x = lerp(x0 + 5, x1 - 5, i / 11); const u = u0 + 32 - 4 * Math.sin((i / 11) * Math.PI); return { d: pts([x - 4, u], [x + 4, u], [x, u - 8]), color: rgb(VIVOS[i % 8]), tall: 3, bevel: 0.8, skin: 0.3, cast: 1.6 }; }),
  ),
});

/** Ovillos de lana hasta el techo, con las agujas clavadas. */
const ovillo = (color) => (x, u) => ({ w: 15.4, parts: [
  { d: blob(x + 7, u + 6.6, 7, 6.6), color: (px, y) => { const [a, b] = [px - x - 7, H - y - u - 6.6]; const s = Math.sin((Math.hypot(a, b) < 4 ? a * 0.8 + b * 1.3 : a * 1.2 - b * 0.8) * 1.8); return mixColor(rgb(color), s > 0 ? lighter(color, 0.35) : darker(color, 0.25), Math.abs(s) * 0.8); }, tall: 4.4, bevel: 5, skin: 0.8, cast: 2 }] });
const ovillos = () => local({
  ...BASE, w: 190, wall: '#8fb8d8', seed: 11860, name: 'LANAS Y OVILLOS', board: { bg: '#f7ecd2', fg: '#6a3a8a', edge: '#6a3a8a', cap: 8.8 }, stripes: ['#6a3a8a', '#f7ecd2'], front: '#6a3a8a', back: '#f7e6d0', panes: 1, side: 'left',
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 2, x1 - 2, u0 + 46, ['#e8567a', '#ffd84f', '#3fa8a0', '#8a5fc0'].map(ovillo), 11861), c.board(x0, x1, u0 + 46, '#ffffff'),
    c.row(x0 + 2, x1 - 2, u0 + 26, ['#e8703a', '#4fae6a', '#3f8fc0', '#f4ecd8'].map(ovillo), 11863), c.board(x0, x1, u0 + 26, '#ffffff'),
    // La canasta con la bufanda empezada.
    { d: join(0, rod(x0 + 24, u0 + 14, x0 + 12, u0 + 25, 0.8), rod(x0 + 32, u0 + 14, x0 + 44, u0 + 25, 0.8), blob(x0 + 12, u0 + 25, 1.5), blob(x0 + 44, u0 + 25, 1.5)), color: hex('#d8a45a'), tall: 7, bevel: 0.6, skin: 0.1, shine: 0.4 },
    { d: rect(x0 + 50, u0 + 1, x0 + 66, u0 + 20, 1.2), color: (x, y) => (Math.floor((H - y - u0) / 3.4) % 2 ? hex('#e8483a') : hex('#fff3dc')), h: (x, y) => 4 + 0.7 * Math.sin(x * 2.2) * Math.sin((H - y) * 2), skin: 0.6, cast: 2 },
    [[18, 12, '#e8483a'], [38, 12, '#3f8fc0'], [28, 14, '#ffd84f']].map(([d, u, color]) => ovillo(color)(x0 + d - 7, u0 + u - 6).parts),
    { d: pts([x0 + 6, u0 + 13], [x0 + 50, u0 + 13], [x0 + 45, u0], [x0 + 11, u0]), color: (x, y) => mixColor(hex('#d8a45a'), hex('#9a6a34'), 0.5 + 0.5 * Math.sin(x * 1.6) * Math.sin((H - y) * 1.6)), tall: 6, bevel: 1.6, skin: 0.8, cast: 3 },
    c.row(x0 + 72, x1 - 2, u0 + 1.2, ['#4fae6a', '#e8567a', '#ffd84f'].map(ovillo), 11865),
  ),
});

/** Cocina peruana: las fuentes de ceviche, el choclo gigante y los ajíes. */
const ceviche = (fuente) => (x, u) => ({ w: 31, parts: [
  { d: join(0, ...[0, 1, 2].map((i) => blob(x + 6 + i * 7, u + 9.4, 1.3))), color: hex('#4fae3a'), tall: 7, bevel: 0.7, skin: 0.6 },
  { d: join(0, ...[0, 1, 2, 3].map((i) => rod(x + 5 + i * 5.4, u + 10.4 + (i % 2), x + 9 + i * 5.4, u + 9.4, 0.7))), color: hex('#b8468a'), tall: 6.6, bevel: 0.5, skin: 0, shine: 0.4 },
  { d: join(0, ...Array.from({ length: 6 }, (_, i) => rect(x + 3 + i * 3.8, u + 5.6 + (i % 2) * 1.6, x + 7.4 + i * 3.8, u + 10 + (i % 2) * 1.2, 1))), color: hex('#fff6ea'), tall: 5.6, bevel: 1.1, skin: 0.2, shine: 0.4 },
  { d: blob(x + 25, u + 8, 3.4, 2.4), color: hex('#ff8a3a'), tall: 5.4, bevel: 1.2, skin: 0.3 },
  { d: both(blob(x + 14.4, u + 6.6, 14, 6.6), rect(x - 1, u - 1, x + 30, u + 6.6, 0)), color: hex(fuente), tall: 5, bevel: 1.8, skin: 0.3, shine: 0.5, cast: 2 }] });
const cevicheria = () => local({
  ...BASE, w: 196, wall: '#e8703a', seed: 11880, name: 'CEVICHERÍA', board: { bg: '#fff3dc', fg: '#c23a2a', edge: '#c23a2a', cap: 10 }, stripes: ['#c23a2a', '#fff3dc'], front: '#1f5f6a', back: '#cfeae6', panes: 1,
  outside: c.chalkboard(15, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'PICANTE'], { w: 27, h: 30 }),
  goods: (x0, x1, u0) => adentro(
    // La guarda de colores y los ajíes colgados.
    [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((k, i) => [0, 1, 2].map((j) => ({ d: join(0.4, blob(lerp(x0, x1, k) + (j - 1) * 4, u0 + 57 - (j % 2) * 2, 1.8, 2.4), rod(lerp(x0, x1, k) + (j - 1) * 4, u0 + 56 - (j % 2) * 2, lerp(x0, x1, k) + (j - 1) * 5.4, u0 + 49 - (j % 2) * 2, 1.2)), color: hex(['#e8372f', '#f2a22e', '#4fae3a'][(i + j) % 3]), tall: 5, bevel: 1.2, skin: 0.1, shine: 0.7 }))),
    { d: rect(x0, u0 + 60, x1, u0 + 67, 0.4), color: (x, y) => rgb(['#e8372f', '#ffd84f', '#3fa8a0', '#8a3a8a'][Math.floor((x + Math.abs(((H - y) % 7) - 3.5) * 2) / 5) % 4]), tall: 3, bevel: 0.6, skin: 0.5 },
    c.row(x0 + 3, x1 - 2, u0 + 27, [ceviche('#3f8fc0'), ceviche('#f2b62e')], 11883, 3), c.board(x0, x1, u0 + 27, '#a8693a'),
    // El choclo de granos enormes, y las jarras de chicha morada.
    { d: rod(x0 + 9, u0 + 7, x0 + 33, u0 + 9, 6), color: (x, y) => (Math.hypot(((x - x0 + 40) % 4) - 2, ((H - y - u0 + 40) % 4) - 2) < 1.8 ? hex('#fff0b0') : hex('#d8b45a')), h: (x, y) => 4 + 0.8 * Math.sin(x * 1.57) * Math.sin((H - y) * 1.57), skin: 0.2, shine: 0.3, cast: 2 },
    { d: pts([x0 + 2, u0 + 1], [x0 + 22, u0 + 2], [x0 + 3, u0 + 15]), color: hex('#8fc75a'), tall: 7, bevel: 1.6, skin: 0.6 },
    [0, 1, 2].map((i) => { const x = x0 + 52 + i * 19; return [{ d: rect(x - 5.4, u0 + 1.6, x + 5.4, u0 + 14, 1.4), color: hex('#6a1f5a'), tall: 5, bevel: 1.2, skin: 0, shine: 0.7 }, { d: join(0, rect(x - 6.4, u0 + 0.6, x + 6.4, u0 + 19, 1.8), ring(blob(x + 7, u0 + 11, 4.4, 5.4), blob(x + 7, u0 + 11, 2.6, 3.6))), color: hex('#d8eef4'), tall: 3.4, bevel: 1.2, skin: 0, shine: 0.8, cast: 2 }]; }),
  ),
});

/** Pelucas: las cabezas de telgopor, cada una con un peinado más loco. */
const peluca = (color, tipo) => (x, u) => {
  const m = x + 11;
  const pelo = [
    () => join(0.8, ...Array.from({ length: 11 }, (_, i) => blob(m + 8.4 * Math.cos((i / 10) * Math.PI * 1.24 - 0.38), u + 16 + 8.4 * Math.sin((i / 10) * Math.PI * 1.24 - 0.38), 4))),
    () => join(1, both(blob(m, u + 17, 9, 9), rect(m - 10, u + 17, m + 10, u + 28, 0)), rect(m - 9, u + 4, m - 5.4, u + 19, 1.6), rect(m + 5.4, u + 4, m + 9, u + 19, 1.6)),
    () => join(0.6, both(blob(m, u + 17, 8, 8), rect(m - 10, u + 18, m + 10, u + 28, 0)), ...[-2, -1, 0, 1, 2].map((k) => pts([m + k * 3.4 - 2.4, u + 22], [m + k * 3.4 + 2.4, u + 22], [m + k * 5, u + 33 - Math.abs(k) * 2]))),
  ][tipo]();
  return { w: 24, parts: [
    { d: pelo, color: (px, y) => mixColor(rgb(color), lighter(color, 0.4), 0.5 + 0.5 * Math.sin(px * 1.7 + (H - y) * 0.5)), tall: 6, bevel: 2, skin: 0.9, cast: 2 },
    { d: join(1.4, blob(m, u + 14.6, 6, 7.6), rect(m - 2.4, u + 3, m + 2.4, u + 9, 0.6), rect(m - 5.4, u, m + 5.4, u + 3.6, 1)), color: hex('#fbf4ec'), tall: 4, bevel: 3, skin: 0.8, cast: 2 }] };
};
const pelucas = () => local({
  ...BASE, w: 194, wall: '#a88fd0', seed: 11900, name: 'PELUCAS', board: { bg: '#24202c', fg: '#ff9ac0', edge: '#ff9ac0', cap: 10.6, lit: '#ffb0d0' }, stripes: ['#24202c', '#ff9ac0'], front: '#3a2a4a', back: '#ffe0ec', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 1, u0 + 30, [peluca('#ff5a8a', 0), peluca('#ffd23f', 1), peluca('#3fa8d8', 2)], 11901, 2), c.board(x0, x1, u0 + 30, '#ffffff'),
    c.row(x0 + 3, x1 - 1, u0 + 1.2, [peluca('#4fc07a', 2), peluca('#8a5fc0', 0), peluca('#e8483a', 1)], 11903, 2),
  ),
});

/** La casa de las luces: arañas, veladores y globos de papel. */
const luces = () => local({
  ...BASE, w: 192, wall: '#4f7a8a', seed: 11920, name: 'TODO EN LUCES', board: { bg: '#ffe14d', fg: '#24324a', edge: '#24324a', cap: 9.4, lit: '#fff27a' }, stripes: ['#24324a', '#ffe14d'], front: '#24324a', back: '#3a4a6a', lit: '#6a6a8a', panes: 1, side: 'left',
  above: [lamparas(12, 180, 125, 15, 2.2), molding(0, 192, [[117.6, 121, 1.8]], '#fff8ea', { seed: 11921, cast: 3 })].flat(9),
  goods: (x0, x1, u0) => {
    const at = (k) => lerp(x0, x1, k);
    const farol = (x, u, r, color) => [{ d: blob(x, u, r, r * 0.9), color: (px, y) => mixColor(rgb(color), lighter(color, 0.6), 0.5 + 0.5 * Math.cos((H - y - u) * 2.2)), tall: 5, bevel: r * 0.7, skin: 0.2, glow: 0.2, cast: 2 }, { d: join(0, rect(x - r * 0.3, u + r * 0.8, x + r * 0.3, u + r, 0.3), rod(x, u + r, x, u0 + 68, 0.4)), color: hex('#e0ad45'), tall: 4, bevel: 0.4, skin: 0 }];
    // La araña de caireles.
    const arana = (x, u) => [
      { d: join(0, ...[-12, -6, 0, 6, 12].map((d) => blob(x + d, u + 5.6 - Math.abs(d) * 0.06, 1.7, 2.6))), color: hex('#fff6c8'), tall: 7, bevel: 1, skin: 0, glow: 0.4 },
      { d: join(0, ...[-12, -8, -4, 0, 4, 8, 12].map((d) => blob(x + d, u - 6 + Math.abs(d) * 0.3, 1, 1.9))), color: hex('#bfe8f8'), tall: 6, bevel: 0.6, skin: 0, shine: 0.9 },
      { d: join(0.4, rod(x - 13, u + 1.6, x, u - 2, 0.9), rod(x + 13, u + 1.6, x, u - 2, 0.9), rod(x, u - 3, x, u0 + 68, 0.8), blob(x, u - 2, 2.4)), color: hex(ORO), tall: 5, bevel: 0.8, skin: 0, shine: 0.8, cast: 2 }];
    return adentro(
      arana(at(0.5), u0 + 48), farol(at(0.13), u0 + 50, 9, '#ff7a5a'), farol(at(0.87), u0 + 50, 9, '#7ad0ff'), farol(at(0.29), u0 + 40, 6.4, '#ffd84f'), farol(at(0.71), u0 + 40, 6.4, '#9be27a'),
      c.tableLamp(at(0.12), u0 + 1, 25, '#e8566a'), c.tableLamp(at(0.36), u0 + 1, 22, '#ffd84f'), c.tableLamp(at(0.62), u0 + 1, 24, '#4fae9a'), c.tableLamp(at(0.88), u0 + 1, 22, '#8a6fd0'),
      c.board(x0, x1, u0 + 1.2, '#c98d4e'),
    );
  },
});

// ================================================================== murales

const firme = (p) => ({ ...p, soft: false });
/** La guitarra gigante que navega: el mástil es la vela y las cuerdas, el viento. */
function paredonGuitarra() {
  const W = 244;
  const top = 94;
  const R = (a, b) => { const t = -1.05; return [92 + a * Math.cos(t) - b * Math.sin(t), 40 + a * Math.sin(t) + b * Math.cos(t)]; };
  return casa(W, '#f2a24a', top, [
    pintado(join(0, ...[-2, 0, 2].map((k) => rod(...R(k, -8), ...R(k * 0.8, 104), 0.4))), '#ffffff', 12001),
    pintado(join(0, ...[-6, 10].map((b) => rod(...R(-6, b), ...R(6, b), 1.6))), '#24202c', 12003),
    firme(pintado(join(1, rod(...R(0, 100), ...R(2, 116), 5), rod(...R(0, 24), ...R(0, 100), 3.6)), '#7a4a2a', 12005)),
    pintado(join(0, ...[38, 50, 62, 74, 86].map((b) => rod(...R(-3, b), ...R(3, b), 0.6))), '#ffe0a0', 12007),
    firme(pintado(join(4, blob(...R(0, 0), 21), blob(...R(-13, 18), 9), blob(...R(13, 20), 9)), '#e8372f', 12009)),
    firme(pintado(join(4, blob(...R(0, 0), 23.4), blob(...R(-13, 18), 11.4), blob(...R(13, 20), 11.4)), '#fff3dc', 12011)),
    // Las notas, las estrellas y el agua.
    [[30, 76, ROSA], [52, 86, '#3fa8a0'], [206, 48, '#8a5fc0'], [226, 66, '#e8372f']].map(([x, u, col], i) => pintado(join(0, blob(x, u, 3.6, 2.8), rod(x + 3, u, x + 3, u + 12, 0.9), rod(x + 3, u + 12, x + 8, u + 9, 1.2)), col, 12013 + i)),
    [[16, 60], [66, 76], [222, 84], [176, 34]].map(([x, u], i) => pintado(f.star(x, u, 3), '#fff6c8', 12021 + i)),
    ['#1f5f8a', '#3f8fc0', '#8fd0e4'].map((col, i) => firme(pintado(within((x, y) => 14 + i * 6 + 3 * Math.sin(x / 9 + i * 1.7) - (H - y), [0, Y(36), W, Y(-3)]), col, 12031 + i))),
    tabla(-1, top - 1, W + 1, top + 4, '#5a2a4a', 12041, { cast: 4 }),
    { ...wall(0, W, top, '#f2a24a', { seed: 12043, rough: 0.8 }), color: (px, y) => mixColor(hex('#ffd86a'), hex('#e8608a'), smooth(26, 92, H - y)) },
  ]);
}
/** El barrio cosido con retazos: cada casita, de una tela distinta. */
function paredonRetazos() {
  const W = 238;
  const top = 94;
  const tela = (i) => (x, y) => {
    const a = rgb(VIVOS[i % 8]);
    const b = lighter(VIVOS[i % 8], 0.55);
    const u = H - y;
    return [Math.sin(x * 1.1) > 0.3, Math.hypot((x % 6) - 3, (u % 6) - 3) < 1.6, Math.sin((x + u) * 0.9) > 0.3, Math.sin(x * 1.1) > 0.5 || Math.sin(u * 1.1) > 0.5][i % 4] ? b : a;
  };
  const casita = (x, w, h, i) => [
    pintado(rect(x + w * 0.36, 14, x + w * 0.64, 14 + h * 0.4, 0.6), '#fff3dc', 12101 + i), pintado(rect(x + w * 0.3, 18 + h * 0.52, x + w * 0.7, 18 + h * 0.76, 0.6), '#fff6c8', 12121 + i),
    { ...firme(pintado(pts([x - 3, 14 + h], [x + w + 3, 14 + h], [x + w / 2, 14 + h + 15]), VIVOS[(i + 3) % 8], 12141 + i)), color: tela(i + 3) },
    { ...firme(pintado(rect(x, 13, x + w, 15 + h, 0.6), VIVOS[i % 8], 12161 + i)), color: tela(i) },
    // Las puntadas.
    pintado(join(0, ...Array.from({ length: Math.floor(h / 6) }, (_, k) => rect(x - 1.6, 17 + k * 6, x + 1.6, 18.2 + k * 6, 0.2))), '#ffffff', 12181 + i),
  ];
  return casa(W, '#cfe4ea', top, [
    // La aguja y el hilo que cose el cielo.
    pintado(join(0, rod(196, 84, 224, 72, 1.3), ring(blob(195, 84.4, 3.4, 2.4), blob(195, 84.4, 1.8, 1.1))), '#8a94a8', 12191),
    pintado(join(0, ...Array.from({ length: 24 }, (_, i) => { const g = (k) => [10 + k * 7.7, 84 + 4 * Math.sin(k * 0.7)]; return i % 2 ? rod(...g(i), ...g(i + 0.8), 0.9) : rod(...g(i), ...g(i + 0.3), 0.9); })), '#d8432f', 12193),
    [[12, 34, 34], [54, 28, 46], [90, 40, 30], [138, 30, 48], [176, 46, 32]].map(([x, w, h], i) => casita(x, w, h, i)),
    { ...pintado(rect(0, 0, W, 14, 0), '#4fae6a', 12195), color: (x, y) => (Math.floor(x / 17) % 2 ? hex('#5fae6a') : hex('#8fc85a')) },
    tabla(-1, top - 1, W + 1, top + 4, '#6a4a8a', 12197, { cast: 4 }),
    wall(0, W, top, '#d8ecf2', { seed: 12199, rough: 0.8 }),
  ]);
}
/** Las persianas del Once un domingo: todas bajas. Con lugar para una cartelera. */
function paredonPersianas() {
  const W = 196;
  return casa(W, '#9aa2ac', 100, [
    molding(0, W, [[95, 101, 3]], '#c9c2b4', { seed: 12201, cast: 4 }),
    [[8, 94], [102, 188]].map(([a, b], i) => f.rollShutter(a, b, 1, 90, ['#8fa4b4', '#a4aeb4'][i], { seed: 12203 + i * 9 }).map((p) => ({ ...p, soft: true }))),
    wall(0, W, 100, '#b8ae9e', { seed: 12221 }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El café de los que escriben canciones: servilletas con letras y una guitarra colgada. */
const esquinaRima = () => esquina({
  side: 'left', wall: '#8a3a4a', trim: '#f7e6c4', front: '#3a1f2a', name: 'BAR LA RIMA', board: { bg: '#3a1f2a', fg: '#ffd86a', edge: ORO, cap: 9.4, lit: '#ffe08a' }, stripes: ['#3a1f2a', '#f2b62e'], back: '#f0c88a', lit: '#ffc878', seed: 12300,
  above: f.cornice(0, 196, 121, '#f7e6c4', { seed: 12301 }),
  goods: (x0, x1, u0) => adentro(
    guitarraE(lerp(x0, x1, 0.5), u0 + 27, 0.62, '#e8703a', 0.5),
    [0.17, 0.83].map((k) => { const x = lerp(x0, x1, k); return [{ d: join(0, ...[0, 1, 2].map((i) => rect(x - 6, u0 + 47 - i * 4, x + 6 - (i % 2) * 4, u0 + 48.2 - i * 4, 0.3))), color: hex('#6a5a7a'), tall: 3, bevel: 0.3, skin: 0 }, { d: rect(x - 9, u0 + 35, x + 9, u0 + 52, 0.6), color: hex('#fffaf0'), tall: 2, bevel: 0.6, skin: 0.3 }, { d: rect(x - 11, u0 + 33, x + 11, u0 + 54, 0.8), color: hex(ORO), tall: 1.4, bevel: 0.8, skin: 0.2, shine: 0.5 }]; }),
    [0.16, 0.5, 0.84].flatMap((k) => { const x = lerp(x0, x1, k); return [{ d: join(0, rect(x - 2.6, u0 + 17.6, x + 2.2, u0 + 22, 1), ring(blob(x + 2.8, u0 + 20, 1.8), blob(x + 2.8, u0 + 20, 0.9))), color: hex('#ffffff'), tall: 4, bevel: 0.9, skin: 0.1, shine: 0.4 }, { d: join(0, rect(x - 11, u0 + 15.4, x + 11, u0 + 17.8, 0.9), rect(x - 1.2, u0, x + 1.2, u0 + 16, 0.4), rect(x - 6, u0, x + 6, u0 + 1.6, 0.5)), color: hex('#7a4a2a'), tall: 3, bevel: 0.9, skin: 0.3 }]; }),
  ),
});
/** Granos y especias: las bolsas abiertas, con su palita. */
const esquinaGranos = () => esquina({
  side: 'right', wall: '#e0a83f', trim: '#fff6e0', front: '#5a3a1f', name: 'GRANOS Y ESPECIAS', board: { bg: '#2f6a4a', fg: '#fff3c8', edge: ORO, cap: 7, lit: '#ffffff' }, stripes: ['#2f6a4a', '#fff3c8'], back: '#f7e0b0', lit: '#ffd08a', seed: 12320,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fff6e0', { seed: 12321, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => {
    const w = (x1 - x0) / 5;
    const bolsa = (x, color, i) => [
      { d: join(0, rod(x + 1, u0 + 21, x + 6, u0 + 28, 0.9), blob(x + 0.6, u0 + 20.4, 2.6, 1.8)), color: hex('#d9dee6'), tall: 9, bevel: 0.7, skin: 0, shine: 0.6 },
      { d: blob(x, u0 + 18, w * 0.38, 5), color: (px, y) => mixColor(rgb(color), darker(color, 0.4), clamp(0.5 + 1.6 * fbm(px, y, 1.6, 2, 12330 + i))), h: (px, y) => 7 + fbm(px, y, 1.4, 2, 12340 + i), skin: 1 },
      { d: join(1.4, rect(x - w * 0.42, u0 + 0.6, x + w * 0.42, u0 + 17, 3), blob(x, u0 + 16.6, w * 0.46, 3)), color: painted('#d8b88a', 12350 + i, { damp: 0 }), tall: 6, bevel: 3, skin: 1.2, cast: 3 },
    ];
    return adentro(
      ['#d8432f', '#f2b62e', '#5a3a2a', '#8fae4a', '#f7ecd2'].map((color, i) => bolsa(x0 + (i + 0.5) * w, color, i)),
      c.row(x0 + 3, x1 - 3, u0 + 34, [c.jar(['#d8432f', '#e8703a'], '#c98d4e'), c.jar(['#f2b62e', '#ffd84f'], '#c98d4e'), c.jar(['#4fae3a', '#8fc75a'], '#c98d4e'), c.jar(['#6a4128', '#a8693a'], '#c98d4e')], 12361, 3), c.board(x0, x1, u0 + 34, '#a8693a'),
      c.row(x0 + 3, x1 - 3, u0 + 51, [c.jar(['#8a5fc0', '#e8567a'], '#c98d4e'), c.jar(['#f7ecd2', '#e0c8a0'], '#c98d4e'), c.jar(['#e8703a', '#ffd84f'], '#c98d4e')], 12363, 3), c.board(x0, x1, u0 + 51, '#a8693a'),
    );
  },
});

export const BALVANERA = {
  'palacio-cupula': palacio,
  'mercado-arcos': mercado,
  'casa-filete': casaFilete,
  'deposito-telas': deposito,
  'patio-abasto': patio,
  'sala-ensayo': salaEnsayo,
  'calesita-plaza': calesita,
  'escuela-once': escuela,
  telas,
  botones,
  cotillon,
  ovillos,
  cevicheria,
  pelucas,
  luces,
  'paredon-guitarra': paredonGuitarra,
  'paredon-retazos': paredonRetazos,
  'paredon-persianas': paredonPersianas,
  'esquina-rima': esquinaRima,
  'esquina-granos': esquinaGranos,
};
