// Las casas de San Nicolás: el Obelisco, los teatros, las librerías y las pizzerías de Corrientes; los
// bancos y las torres de la City; y Tribunales, con sus cafés y las casas de música de Talcahuano.
// Se arman igual que las demás (ver casas.mjs). Todo inventado, menos el Obelisco: ni marcas, ni
// obras, ni murales de nadie.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, bars, blob, blocks, bush, darker, door, flowerBox, H, houseNumber, intercom, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, Y } from './piezas.mjs';

const FULL = 140;
const [ORO, BORDO, PIEDRA] = ['#e0ad45', '#8a2436', '#d6cbb4'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));

// ================================================================== lo que se repite

/** Una hilera de lamparitas de teatro: de noche, prendidas. */
export const lamparas = (x0, x1, u, n, r = 1.5) => ({ d: join(0, ...Array.from({ length: n }, (_, i) => blob(lerp(x0, x1, n === 1 ? 0.5 : i / (n - 1)), u, r))), color: hex('#ffefc0'), tall: 4.6, bevel: 1.4, skin: 0, shine: 0.6, glow: 0.35, lit: hex('#fff3cc'), cast: 1 });

/** Columna de piedra con estrías, base y capitel. */
export const columna = (x, u0, u1, r, color, seed) => [
  { d: join(0, rect(x - r - 2.6, u1 - 5, x + r + 2.6, u1, 1), rect(x - r - 1.4, u1 - 8, x + r + 1.4, u1 - 4.6, 0.8), rect(x - r - 2.6, u0, x + r + 2.6, u0 + 5, 1)), color: painted(color, seed, { damp: 0.1 }), tall: 4.6, bevel: 1.5, skin: 0.5, cast: 3 },
  { d: rect(x - r, u0 + 3, x + r, u1 - 4, 1), color: painted(color, seed + 1, { damp: 0.1 }), h: (px) => 3.6 * Math.sqrt(Math.max(0, 1 - ((px - x) / (r + 0.2)) ** 2)) + 0.35 * Math.sin((px - x) * 3), skin: 0.3, cast: 6 },
];

/** Escalones que suben hacia la puerta. */
export const escalera = (x0, x1, n, h, color, seed) => Array.from({ length: n }, (_, i) => ({ d: rect(x0 + i * 4, i * h - 2, x1 - i * 4, (i + 1) * h, 0.7), color: painted(color, seed + i, { damp: 0.1 }), tall: 5 - i * 0.9, bevel: 1, skin: 0.5, cast: 2.4 }));

/** La cara de una máscara de teatro: contenta o llorona. */
const mascara = (x, u, s, alegre, color, tinta, seed) => [
  pintado(join(0, ...[-1, 1].map((k) => cut(blob(x + 7 * s * k, u + 5 * s, 4.4 * s, 3.4 * s), blob(x + 7 * s * k, u + (alegre ? 2.6 : 3) * s, 4.8 * s, 3 * s)))), tinta, seed),
  pintado(join(0, ...[-1, 1].map((k) => rod(x + 3.4 * s * k, u + (alegre ? 11 : 13) * s, x + 11 * s * k, u + (alegre ? 12 : 9.4) * s, 0.9 * s))), tinta, seed + 1),
  pintado(alegre ? cut(blob(x, u - 5 * s, 9 * s, 8 * s), blob(x, u - 1.4 * s, 10.4 * s, 7 * s)) : cut(blob(x, u - 12 * s, 7.4 * s, 7 * s), blob(x, u - 14.6 * s, 8.4 * s, 6.6 * s)), tinta, seed + 2),
  ...(alegre ? [] : [pintado(join(0, blob(x + 8 * s, u - 1.6 * s, 1.5 * s, 2.6 * s), blob(x + 8.6 * s, u - 8 * s, 1.2 * s, 2 * s)), '#6fc3e8', seed + 3)]),
  // Acá no va una cartelera: taparía la cara.
  { ...pintado(join(5 * s, blob(x, u + 5 * s, 15 * s, 12.6 * s), blob(x, u - 6 * s, 12.4 * s, 13 * s)), color, seed + 4), soft: false },
];

/** Una ventana de oficina de vidrio entero, cada una con su reflejo; algunas quedan prendidas. */
export const vidrios = (x0, x1, u0, u1, cols, rows, color, seed) => {
  const [w, h] = [(x1 - x0) / cols, (u1 - u0) / rows];
  return Array.from({ length: cols * rows }, (_, k) => {
    const [i, j] = [k % cols, Math.floor(k / cols)];
    const on = hash(i, j, seed) > 0.45;
    const tono = hash(i, j, seed + 1);
    return { d: rect(x0 + i * w + 0.9, u0 + j * h + 0.9, x0 + (i + 1) * w - 0.9, u0 + (j + 1) * h - 0.9, 0.7), color: (x, y) => mixColor(mixColor(rgb(color), lighter(color, 0.35), tono), hex('#eaf7fb'), 0.75 * smooth(0.13, 0.05, Math.abs((((x + (H - y) * 0.7) / 74) % 1) - 0.4))), tall: 0.9, bevel: 0.7, skin: 0.1, shine: 0.8, cast: 0.6, ...(on ? { lit: tono > 0.5 ? hex('#ffdc94') : hex('#f7c873') } : {}) };
  });
};

/** La bandera, flameando desde el mástil. */
export const bandera = (x, u, w = 30, h = 19) => {
  const onda = (px) => 1.8 * Math.sin((px - x) * 0.24) * clamp((px - x) / 10);
  return [
    { d: blob(x + w * 0.5, u + h / 2 + onda(x + w * 0.5), 2.7), color: hex('#f2b52e'), tall: 3, bevel: 1.4, skin: 0.2 },
    { d: within((px, y) => Math.min(px - x, x + w - px, H - y - u - onda(px), u + h + onda(px) - (H - y)), [x, Y(u + h + 2), x + w, Y(u - 2)]), color: (px, y) => (Math.abs(H - y - u - h / 2 - onda(px)) < h / 6 ? hex('#ffffff') : hex('#74bfe8')), h: (px) => 1.4 + 0.9 * Math.sin((px - x) * 0.42), skin: 0.4, cast: 2 },
  ];
};

// ================================================================== mercadería

const disco = (color) => (x, u) => ({
  w: 17,
  parts: [
    { d: blob(x + 8, u + 8, 2.6), color: rgb(color), tall: 3, bevel: 0.8, skin: 0.1, flat: true },
    { d: blob(x + 8, u + 8, 7.8), color: (px, py) => mixColor(hex('#24222b'), hex('#5a5866'), 0.5 + 0.5 * Math.sin(Math.hypot(px - x - 8, H - py - u - 8) * 4)), tall: 2, bevel: 1, skin: 0.1, shine: 0.8 },
  ],
});
const tapa = (a, b) => (x, u) => ({
  w: 16,
  parts: [
    { d: both(rect(x + 0.6, u, x + 15.4, u + 15, 0.5), join(0, blob(x + 8, u + 9, 4), rod(x, u + 2, x + 16, u + 6, 1.4))), color: rgb(b), tall: 2.4, bevel: 0.7, skin: 0.2, flat: true },
    { d: rect(x + 0.4, u, x + 15.6, u + 15.2, 0.6), color: rgb(a), tall: 1.8, bevel: 0.7, skin: 0.3, cast: 1.6 },
  ],
});
/** Un sombrero en su horma: de ala, galera o bombín. */
const sombrero = (color, cinta, tipo = 'ala') => (x, u) => {
  const alto = tipo === 'galera' ? 15 : tipo === 'bombin' ? 8.4 : 9.4;
  const copa = tipo === 'galera' ? pts([x + 5.4, u + 5], [x + 18.6, u + 5], [x + 19.6, u + 5 + alto], [x + 4.4, u + 5 + alto]) : join(0.6, blob(x + 12, u + 7, 6.8, alto), rect(x + 5.4, u + 4, x + 18.6, u + 9, 1));
  const arriba = rect(x, u + 4.6, x + 24, u + 30, 0.1);
  return {
    w: 25,
    parts: [
      { d: both(copa, rect(x, u + 5.4, x + 24, u + 8.6, 0.2)), color: rgb(cinta), tall: 3.4, bevel: 0.7, skin: 0.2 },
      { d: blob(x + 12, u + 4.6, 12, 1.9), color: lighter(color, 0.12), tall: 3.6, bevel: 1.4, skin: 0.4, cast: 2 },
      { d: both(copa, arriba), color: rgb(color), tall: 3, bevel: 2.6, skin: 0.4, shine: 0.2 },
      { d: join(0, rod(x + 12, u, x + 12, u + 5, 1.2), rect(x + 7, u - 0.4, x + 17, u + 1.2, 0.5)), color: hex('#a5672f'), tall: 1.4, bevel: 0.8, skin: 0.2 },
    ],
  };
};
const violin = (x, u, s = 1, color = '#b5602a') => [
  { d: join(0, rod(x, u + 12 * s, x, u + 33 * s, 1.1 * s), blob(x, u + 34 * s, 2 * s)), color: hex('#4a2a20'), tall: 3.4, bevel: 1, skin: 0.1, shine: 0.4 },
  { d: join(0, rect(x - 2.4 * s, u + 5 * s, x + 2.4 * s, u + 6 * s, 0.3), rod(x - 3.6 * s, u + 7 * s, x - 3.6 * s, u + 11 * s, 0.4 * s), rod(x + 3.6 * s, u + 7 * s, x + 3.6 * s, u + 11 * s, 0.4 * s)), color: hex('#3a201a'), tall: 3.6, bevel: 0.4, skin: 0, flat: true },
  { d: join(1.2 * s, blob(x, u + 5 * s, 7 * s, 6 * s), blob(x, u + 15 * s, 5.6 * s, 5 * s)), color: (px, py) => mixColor(lighter(color, 0.2), darker(color, 0.2), clamp(Math.hypot(px - x, H - py - u - 9 * s) / (13 * s))), tall: 2.8, bevel: 2, skin: 0.3, shine: 0.7, cast: 2 },
];
/** El bandoneón: las dos cajas con botones y el fuelle. */
const bandoneon = (x, u, w, h, seed) => [
  ...[0, 1].map((k) => ({ d: join(0, ...Array.from({ length: 9 }, (_, i) => blob(x + (k ? w - 7 : 3) + (i % 3) * 2.2, u + h * 0.3 + Math.floor(i / 3) * 3, 0.75))), color: hex('#fff6e0'), tall: 4, bevel: 0.6, skin: 0, shine: 0.5, flat: true })),
  { d: join(0, rect(x, u, x + 10, u + h, 1), rect(x + w - 10, u, x + w, u + h, 1)), color: hex('#5a2a24'), tall: 3, bevel: 1.4, skin: 0.3, shine: 0.6, cast: 2 },
  { d: rect(x + 9, u + 1, x + w - 9, u + h - 1, 0.6), color: (px) => mixColor(hex('#c9402f'), hex('#f0d9a0'), smooth(0.4, 0.8, Math.abs(Math.sin(px * 0.9)))), h: (px) => 1.6 + 1.2 * Math.abs(Math.sin(px * 0.9)), skin: 0.2, seed },
];
const guitarra = (x, u, s, color) => [
  { d: blob(x, u + 9 * s, 2.3 * s), color: hex('#2a1a18'), tall: 3.2, bevel: 0.4, skin: 0, flat: true },
  { d: join(0, rod(x, u + 15 * s, x, u + 37 * s, 1.2 * s), rect(x - 2 * s, u + 36 * s, x + 2 * s, u + 41 * s, 0.6)), color: hex('#4a2a20'), tall: 3, bevel: 1, skin: 0.1, shine: 0.3 },
  { d: join(1.4 * s, blob(x, u + 6 * s, 8.4 * s, 7 * s), blob(x, u + 16 * s, 6 * s, 5.4 * s)), color: (px, py) => mixColor(lighter(color, 0.2), darker(color, 0.25), clamp(Math.hypot(px - x, H - py - u - 10 * s) / (14 * s))), tall: 2.6, bevel: 1.8, skin: 0.3, shine: 0.6, cast: 2 },
];
/** Una porción en su platito, con el queso que chorrea. */
const porcion = (x, u) => ({
  w: 22,
  parts: [
    { d: join(0, blob(x + 6, u + 6, 1.5), blob(x + 11, u + 5, 1.4)), color: hex('#6f8f3a'), tall: 4, bevel: 1, skin: 0.1 },
    { d: pts([x + 2, u + 9], [x + 2, u + 2.4], [x + 19, u + 4]), color: (px, py) => mixColor(hex('#ffe08a'), hex('#e8703a'), smooth(0.35, 0.9, hash(Math.floor(px / 2.6), Math.floor(py / 2.4), 77))), tall: 3, bevel: 1.2, skin: 0.4, shine: 0.4 },
    { d: rect(x + 0.4, u + 1.6, x + 3.2, u + 10.4, 1.2), color: hex('#c98744'), tall: 3.4, bevel: 1.2, skin: 0.5 },
    { d: blob(x + 10, u + 1, 10.6, 1.8), color: hex('#ffffff'), tall: 2, bevel: 1, skin: 0.1, shine: 0.6 },
  ],
});
const churro = (x, u) => ({
  w: 11,
  parts: [
    { d: join(0, ...[0, 3.4, 6.8].map((k, i) => rod(x + 1.8 + k, u + 7, x + 1 + k * 1.3, u + 21 + (i % 2) * 2.4, 1.6))), color: (px, py) => mixColor(hex('#d99444'), hex('#fff1cf'), hash(Math.floor(px * 1.4), Math.floor(py * 1.4), 91) > 0.75 ? 0.8 : 0.1), tall: 2.2, bevel: 1.4, skin: 0.4 },
    { d: pts([x + 0.4, u + 10], [x + 10, u + 10], [x + 8.4, u], [x + 2, u]), color: (px) => (Math.floor(px / 1.7) % 2 ? hex('#c9402f') : hex('#ffffff')), tall: 3, bevel: 0.9, skin: 0.2 },
  ],
});
const taza = (x, u) => ({
  w: 17,
  parts: [
    { d: join(0, blob(x + 5, u + 14, 1.1, 2.6), blob(x + 9, u + 15.4, 1.1, 2.8)), color: hex('#fff8ec'), tall: 1, bevel: 1, skin: 0.2, a: 0.7, cast: 0 },
    { d: rect(x + 1.6, u + 8.6, x + 12.4, u + 10.4, 0.8), color: hex('#5a2f20'), tall: 3.2, bevel: 0.6, skin: 0.1, shine: 0.6 },
    { d: join(0, rect(x + 1, u + 1, x + 13, u + 9.6, 2.4), ring(blob(x + 13.4, u + 5.4, 3.2), blob(x + 13.4, u + 5.4, 1.8)), rect(x - 0.4, u - 0.4, x + 14.4, u + 1.2, 0.5)), color: hex('#ffffff'), tall: 2.8, bevel: 1.6, skin: 0.2, shine: 0.6 },
  ],
});
/** Un antifaz de fiesta con plumas. */
const antifaz = (x, u, s, color, pluma) => [
  { d: cut(join(1 * s, blob(x - 5 * s, u, 6 * s, 4.4 * s), blob(x + 5 * s, u, 6 * s, 4.4 * s)), join(0, blob(x - 4.8 * s, u, 2.6 * s, 1.6 * s), blob(x + 4.8 * s, u, 2.6 * s, 1.6 * s))), color: rgb(color), tall: 3, bevel: 1.6, skin: 0.3, shine: 0.6, cast: 1.8 },
  { d: join(0, ...[-0.5, -0.1, 0.3, 0.7].map((a) => rod(x + 6 * s * Math.sin(a), u + 4 * s, x + 17 * s * Math.sin(a), u + 15 * s * Math.cos(a), 1.6 * s))), color: rgb(pluma), tall: 1.8, bevel: 1.4, skin: 0.8 },
];

// ================================================================== casas

/** La plaza del Obelisco: los canteros, las banderas y la ciudad atrás. */
function plazaObelisco() {
  const W = 216;
  const x = 108;
  const lejos = [[0, 26, 70], [22, 52, 58], [48, 78, 74], [74, 96, 54], [120, 146, 60], [142, 170, 76], [166, 192, 62], [188, W, 72]];
  return casa(W, '#a9b4cf', 74, [
    { d: rect(x - 2.4, 19, x + 2.4, 27, 0.6), color: hex('#6d6a86'), tall: 5, bevel: 0.6, skin: 0.1, lit: hex('#ffd58a') },
    { d: rect(x - 1.6, 113, x + 0.6, 115.4, 0.3), color: hex('#6d6a86'), tall: 5, bevel: 0.4, skin: 0, lit: hex('#ffe6a8') },
    // Dos caras: una a la luz y la otra en sombra. De noche, iluminado.
    { d: pts([x - 9.4, 118], [x + 2, 118], [x + 1, 131.4]), color: hex('#ffffff'), tall: 4, bevel: 0.8, skin: 0.4, lit: hex('#c9c4d8'), glow: 0 },
    { d: pts([x + 2, 118], [x + 8.6, 118], [x + 1, 131.4]), color: hex('#d8d3df'), tall: 4, bevel: 0.8, skin: 0.4, lit: hex('#8f8aa6'), glow: 0 },
    { d: pts([x - 14.6, 16], [x + 2, 16], [x + 2, 118.6], [x - 9.4, 118.6]), color: (px, py) => mixColor(hex('#fbf7ee'), hex('#e6dfe2'), clamp(0.5 + fbm(px, py * 0.4, 6, 2, 4001))), tall: 4, bevel: 1, skin: 0.6, cast: 5, lit: hex('#bdb6c9'), glow: 0 },
    { d: pts([x + 2, 16], [x + 13.4, 16], [x + 8.6, 118.6], [x + 2, 118.6]), color: hex('#cbc6d8'), tall: 4, bevel: 1, skin: 0.6, cast: 6, lit: hex('#7f7a98'), glow: 0 },
    { d: rect(x - 21, 9, x + 21, 17, 1.2), color: painted('#efe9e2', 4003), tall: 5, bevel: 1.4, skin: 0.5, cast: 3 },
    bandera(31, 102), bandera(173, 98),
    [30, 172].map((k, i) => ({ d: join(0, rod(k, 2, k, 122 - i * 4, 1), blob(k, 123 - i * 4, 1.8)), color: hex('#d9dbe2'), tall: 2.4, bevel: 0.9, skin: 0.1, shine: 0.6, cast: 2 })),
    f.hedge(0, 70, 0, 25, { seed: 4009, bumps: 6, flowers: ['#e8433a', '#ffffff'], rate: 0.05 }),
    f.hedge(146, W, 0, 25, { seed: 4011, bumps: 6, flowers: ['#f2c23a', '#ffffff'], rate: 0.05 }),
    { d: rect(66, -3, 150, 10, 1), ...blocks({ seed: 4013, size: [21, 7], color: '#d9d0c4' }), tall: 3, cast: 3 },
    [12, 58, 158, 204].map((k, i) => [
      bush(k, 47 + 4 * (i % 2), 17, 16, 4015 + i, { leaves: 44, size: 4, blooms: 0 }),
      { d: rod(k, 0, k, 38, 2.2), color: painted('#7a5a44', 4021 + i), tall: 2.6, bevel: 1.6, skin: 0.6 },
    ]),
    lejos.map(([a, b, t], i) => [
      { d: join(0, ...Array.from({ length: Math.floor((b - a - 5) / 6) * 4 }, (_, k) => { const n = Math.floor((b - a - 5) / 6); return rect(a + 4 + (k % n) * 6, t - 9 - Math.floor(k / n) * 8, a + 6.8 + (k % n) * 6, t - 4.6 - Math.floor(k / n) * 8, 0.3); })), color: hex('#7f8cb4'), tall: 1.4, bevel: 0.4, skin: 0, flat: true, lit: hex(i % 2 ? '#ffd992' : '#f0b868') },
      { d: rect(a, -3, b, t, 0.8), color: painted(['#b9c3dc', '#c9c4d6', '#a9b6d2', '#d2cbd6'][i % 4], 4030 + i, { damp: 0 }), tall: 1 + (i % 2) * 0.6, bevel: 1, skin: 0.6, cast: 1.6 },
    ]),
    { d: rect(0, -3, W, 52, 0.4), color: painted('#b4bdd6', 4041, { damp: 0 }), flat: true, tall: 0.4, skin: 0.4 },
  ]);
}

/** El teatro: marquesina con lamparitas, alfombra roja y los afiches de la obra. */
function teatro() {
  const W = 246;
  const afiche = (x, bg, a, b, art, seed) => [
    lamparas(x - 16, x + 16, 79, 6, 1.3),
    f.poster(x, 24, 32, 50, bg, [[a, 5, '#ffe9b8'], [b, 4.2, '#ffe9b8']], art, { seed }).map((p) => ({ lit: p.color, ...p, glow: 0 })),
    { d: rect(x - 19, 20, x + 19, 82, 1), color: hex(ORO), tall: 2, bevel: 1.2, skin: 0.3, shine: 0.5, cast: 3 },
  ];
  return casa(W, '#c9a27a', FULL, [
    // La alfombra y los postes con el cordón.
    { d: join(0, ...[72, 174].flatMap((x) => [rod(x, 0, x, 22, 1.3), blob(x, 24, 2.4), rect(x - 4, -1, x + 4, 2, 0.8)])), color: hex(ORO), tall: 6, bevel: 1.2, skin: 0.1, shine: 0.7, cast: 2 },
    { d: join(0, ...[[72, -1], [174, 1]].flatMap(([x, s]) => Array.from({ length: 6 }, (_, i) => rod(x + s * i * 3, 20 - 5 * Math.sin((i / 6) * Math.PI), x + s * (i + 1) * 3, 20 - 5 * Math.sin(((i + 1) / 6) * Math.PI), 1.3)))), color: hex('#c22f3f'), tall: 5, bevel: 1.1, skin: 0.3 },
    { d: rect(82, -3, 164, 4, 0.6), color: hex('#c22f3f'), tall: 3.4, bevel: 1, skin: 0.8 },
    f.marquee(14, 232, 92, 'TEATRO EL TELÓN', { bg: BORDO, seed: 4051 }),
    lamparas(20, 226, 114, 24, 1.3),
    [104, 142].map((x, i) => f.ironDoor(x, 32, 74, { color: '#8a5a24', trim: null, seed: 4053 + i, lit: '#ffcf80', curls: false })),
    { d: rect(82, -2, 164, 88, 1), color: hex(BORDO), tall: 1.4, bevel: 1, skin: 0.4, shine: 0.3 },
    afiche(40, '#2f4f8a', 'EL PERRO', 'Y LA LUNA', [{ d: cut(blob(49, 51, 5), blob(46.6, 52.4, 4.4)), color: hex('#ffe08a'), tall: 1.6, bevel: 1.2, skin: 0.3 }, { d: blob(39, 38, 9.4, 11), color: (px, py) => c.dogPortrait((px - 39) / 18.8 + 0.5, (H - py - 27) / 22), h: () => 0.8, skin: 0.5, flat: true }], 4057),
    afiche(206, '#3f7a4f', 'UNA NOCHE', 'DE RISAS', [{ d: cut(blob(206, 42, 9, 10), join(0, blob(203, 45, 1.8, 1.4), blob(209, 45, 1.8, 1.4), cut(blob(206, 38.6, 5, 4), blob(206, 41.4, 5.6, 4)))), color: hex('#fff1cf'), tall: 1.4, bevel: 1.6, skin: 0.4 }], 4059),
    [54, 123, 192].map((x, i) => windowAt(x, 119, 40, 34, { trim: '#f3e4c4', frame: BORDO, curtain: '#e8a04a', seed: 4061 + i, sill: false })),
    plinth(0, W, 14, '#8f7358', { seed: 4065 }),
    wall(0, W, FULL, '#d3ad84', { seed: 4067 }),
  ]);
}

/** El banco de la City: columnas, escalones, puerta de bronce y reloj. */
function banco() {
  const W = 238;
  return casa(W, '#cfc8b8', FULL, [
    { d: join(0, rod(119, 124, 119, 128.4, 0.6), rod(119, 124, 122.4, 122.6, 0.6)), color: hex('#3a3430'), tall: 5, bevel: 0.5, skin: 0, flat: true },
    { d: blob(119, 124, 6), color: hex('#fff8e6'), tall: 4, bevel: 1, skin: 0.1, shine: 0.4, lit: hex('#ffe9b0') },
    { d: blob(119, 124, 8), color: hex('#9a6a2c'), tall: 3.6, bevel: 1.6, skin: 0.2, shine: 0.6, cast: 3 },
    f.sign(76, 162, 97, 111, 'BANCO', { bg: '#cfc4a8', fg: '#7a5a24', cap: 9.4, seed: 4071, out: 1 }),
    [30, 78, 160, 208].map((x, i) => columna(x, 14, 90, 6.6, '#e6dfcf', 4073 + i * 2)),
    escalera(8, 230, 3, 4.8, '#c4bba8', 4083),
    { d: join(0, ...Array.from({ length: 12 }, (_, i) => blob(103 + (i % 6) * 6.4 + (i % 6 > 2 ? 1 : 0), 34 + Math.floor(i / 6) * 28, 1.3))), color: hex('#ffd98a'), tall: 3.6, bevel: 0.9, skin: 0.1, shine: 0.8 },
    door(119, 42, 68, '#9a6a2c', { leaves: 2, trim: '#e6dfcf', seed: 4087, step: 14, rows: [[0.05, 0.3, 1], [0.35, 0.62, 1], [0.67, 0.95, 1]] }),
    [54, 184].map((x, i) => windowAt(x, 34, 24, 44, { trim: '#e6dfcf', frame: '#5a5448', bars: { step: 5, color: '#4a4640' }, seed: 4089 + i })),
    f.cornice(0, W, 113, '#e6dfcf', { seed: 4093, big: 1.2 }),
    molding(0, W, [[90, 96, 4], [94, 113, 2.4]], '#ddd5c4', { seed: 4095, cast: 5 }),
    { d: rect(0, -3, W, FULL, 0.4), ...blocks({ seed: 4097, size: [32, 14], color: '#cbc3b2' }), flat: true },
  ]);
}

/** El edificio de la cúpula: pizarra, ventanitas redondas y la aguja dorada. */
function cupula() {
  const W = 262;
  const x = 131;
  const domo = both(join(0, blob(x, 100, 40, 29), rect(x - 40, 92, x + 40, 101, 0.4)), rect(x - 50, 97, x + 50, 140, 0.2));
  return casa(W, '#e2d0b0', 101, [
    { d: join(0, rod(x, 126, x, 131, 0.9), blob(x, 129, 2)), color: hex(ORO), tall: 4, bevel: 1, skin: 0.1, shine: 0.8 },
    [-19, 0, 19].map((d, i) => [
      { d: blob(x + d, 109, 3.8, 4.6), color: hex('#5d7480'), tall: 4.6, bevel: 0.6, skin: 0, shine: 0.7, flat: true, lit: hex('#ffd792'), seed: i },
      { d: blob(x + d, 109, 6, 6.8), color: painted('#f6ecd6', 4101 + i, { damp: 0 }), tall: 4, bevel: 1.6, skin: 0.4, cast: 2 },
    ]),
    { d: domo, color: (px, py) => { const k = (px - x) / Math.max(4, 40 * Math.sqrt(Math.max(0.02, 1 - ((H - py - 100) / 29) ** 2))); return mixColor(hex('#6f8296'), hex('#46566a'), clamp(0.3 + 0.5 * k + 0.5 * smooth(0.86, 1, Math.abs(Math.cos(k * 9))))); }, tall: 3.4, bevel: 8, skin: 0.6, shine: 0.3, cast: 5 },
    [22, 240].map((k, i) => [{ d: join(0.4, blob(k, 112, 5, 6), rect(k - 4, 97, k + 4, 107, 0.8), rod(k, 117, k, 122, 1)), color: painted('#f6ecd6', 4105 + i, { damp: 0 }), tall: 3, bevel: 2, skin: 0.4, cast: 3 }]),
    f.cornice(0, W, 93, '#f6ecd6', { seed: 4107 }),
    wallLamp(104, 74, -1), wallLamp(158, 74, 1),
    f.ironDoor(x, 38, 70, { rise: 9, color: '#3a3444', trim: '#f6ecd6', seed: 4109, keystone: true }),
    [34, 228].map((k, i) => [
      bars(k - 19, 28, k + 19, 45, { step: 4.6, rails: [30, 43], color: '#2e2b33' }),
      windowAt(k, 30, 32, 48, { arch: 6, trim: '#f6ecd6', frame: '#6a4a3a', lace: true, keystone: true, seed: 4111 + i }),
    ]),
    { d: rect(0, -3, W, 18, 0.4), ...blocks({ seed: 4115, size: [27, 9], color: '#bfae90' }), tall: 1.4, cast: 2 },
    wall(0, W, 100, '#e6d5b6', { seed: 4117 }),
  ], { lamps: [{ x: 95, up: 71, r: 42, k: 1 }, { x: 167, up: 71, r: 42, k: 1 }] });
}

/** La torre de oficinas: toda de vidrio y con puerta giratoria. */
function oficinas() {
  const W = 226;
  return casa(W, '#6fa0b8', FULL, [
    f.sign(76, 150, 84, 95, 'OFICINAS', { bg: '#e8ecee', fg: '#2f4f66', cap: 6.4, seed: 4121, out: 1.4 }),
    // La puerta giratoria, con una hoja a medio girar.
    { d: join(0, rect(112, 4, 114, 78, 0.4), rect(97, 4, 98.6, 78, 0.3), rect(127.4, 4, 129, 78, 0.3), rect(98, 36, 112, 38, 0.3), rect(114, 36, 128, 38, 0.3)), color: hex(ORO), tall: 3.4, bevel: 0.8, skin: 0.1, shine: 0.7, cast: 2 },
    { d: rect(86, 3, 140, 79, 1), color: (x, y) => mixColor(hex('#5d8496'), hex('#d9eef4'), 0.8 * smooth(0.2, 0.08, Math.abs((((x + (H - y) * 0.4) / 50) % 1) - 0.5))), tall: 2, bevel: 6, skin: 0, shine: 0.8, lit: hex('#ffdc9c') },
    { d: rect(80, -2, 146, 84, 1.4), color: hex('#d7dde0'), tall: 1.8, bevel: 1.4, skin: 0.2, shine: 0.6, cast: 4 },
    [22, 60, 166, 204].map((x, i) => pot(x, 4123 + i, { kind: 'arbolito', size: 0.85, color: '#e8ecee' })),
    vidrios(5, 78, 14, 94, 4, 3, '#6fa3bd', 4131), vidrios(148, 221, 14, 94, 4, 3, '#6fa3bd', 4133),
    vidrios(5, 221, 102, 140, 9, 2, '#6fa3bd', 4135),
    { d: rect(0, 94, W, 102, 0.6), color: hex('#e8ecee'), tall: 2.4, bevel: 1.2, skin: 0.2, shine: 0.4, cast: 4 },
    plinth(0, W, 13, '#5a6670', { seed: 4137 }),
    wall(0, W, FULL, '#dfe5e8', { seed: 4139, rough: 0.5 }),
  ]);
}

/** El edificio con la boca del subte: la escalera que baja, los azulejos y el cartel. */
function subte() {
  const W = 246;
  const boca = arch(24, -3, 104, 58, 14);
  return casa(W, '#8fb4a4', FULL, [
    f.sign(30, 98, 82, 96, 'SUBTE', { bg: '#2456a8', fg: '#ffffff', edge: '#ffffff', cap: 9.4, seed: 4151, out: 3, lit: '#ffffff' }),
    adentro(
      // Los pasamanos bajan hacia la luz del andén.
      { d: join(0, rod(29, 26, 55, 15, 1.4), rod(99, 26, 73, 15, 1.4), rod(29, 0, 29, 26, 1.2), rod(99, 0, 99, 26, 1.2)), color: hex('#e8b84a'), tall: 4, bevel: 1, skin: 0.1, shine: 0.7 },
      [0, 1, 2, 3].map((k) => ({ d: rect(26 + k * 7, -3, 102 - k * 7, 7 - k * 0.4 + k * 1.4, 0.5), color: (x, y) => mixColor(hex('#d9d0c0'), hex('#5a5666'), k / 4 + (H - y < 5.2 - k * 0.4 + k * 1.4 ? 0.22 : 0)), tall: 3 - k * 0.5, bevel: 0.7, skin: 0.4 })),
      { d: rect(55, 7, 73, 23, 0.6), color: hex('#ffd98a'), tall: 0.8, bevel: 0.6, skin: 0.1 },
      [0.2, 0.52, 0.78].map((k) => ({ d: rect(64 - 15 * (1 - k), lerp(66, 26, k), 64 + 15 * (1 - k), lerp(66, 26, k) + 3 * (1.1 - k), 0.5), color: hex('#fff6d6'), tall: 1.6, bevel: 0.6, skin: 0, glow: 0.3 })),
      { d: join(0, pts([24, 0], [55, 7], [55, 23], [24, 60]), pts([104, 0], [73, 7], [73, 23], [104, 60])), color: (x, y) => { const k = clamp(Math.abs(x - 64) / 40); const fila = Math.floor((H - y - 15) / (1 + 5 * k)); return fila === 1 ? hex('#2f7a66') : (fila + Math.floor(20 * k)) % 2 ? mixColor(hex('#6f6a72'), hex('#f1ead2'), k) : mixColor(hex('#5f5a66'), hex('#e0d6b8'), k); }, tall: 0.6, bevel: 0.5, skin: 0.1, shine: 0.5 },
      { d: boca, color: (x, y) => mixColor(hex('#5a5666'), hex('#cfc4a8'), smooth(20, 74, H - y)), h: () => -3, skin: 0.3, flat: true },
    ),
    { d: ring(arch(19, -3, 109, 60, 17), boca), color: painted('#f3ead2', 4155), tall: 2.8, bevel: 1.8, skin: 0.5, cast: 5 },
    houseNumber(212, 74, '940'), intercom(158, 46, 5),
    door(186, 38, 72, '#7a3a2a', { rise: 9, trim: '#f3ead2', rows: [[0.05, 0.36, 2], [0.42, 0.95, 2]], seed: 4157, step: 4, slot: true }),
    pot(228, 4159, { size: 0.95, color: '#c9563a', flowers: ['#ffffff', '#f2c23a'] }),
    [40, 104, 186].map((x, i) => windowAt(x, 114, 32, 34, { trim: '#f3ead2', frame: '#7a3a2a', blind: i === 1 ? ['#e9e4d6', 0.5] : null, curtain: '#fbe9c8', seed: 4161 + i })),
    molding(0, W, [[101, 105.6, 3]], '#f3ead2', { seed: 4165, cast: 4 }),
    plinth(0, W, 13, '#6f8f84', { seed: 4167 }),
    wall(0, W, FULL, '#98bcac', { seed: 4169 }),
  ]);
}

/** La galería: un pasaje con techo de vidrio que se pierde en el fondo. */
function galeria() {
  const W = 232;
  const hueco = arch(60, -3, 172, 70, 22);
  const fondo = (k) => [lerp(60, 108, k), lerp(172, 124, k), lerp(0, 26, k)];
  return casa(W, '#e3a98a', FULL, [
    f.sign(66, 166, 100, 113, 'GALERÍA DEL CENTRO', { bg: '#2f5f5a', fg: '#ffe7a8', edge: ORO, cap: 7.4, seed: 4171, out: 3, lit: '#ffe7a8' }),
    adentro(
      c.hangingLamp(116, 64, 92, ORO),
      // Las vidrieras de los costados, cada vez más chicas.
      [0.06, 0.36, 0.62].map((k, i) => { const [a, b, u] = fondo(k); const [a2, b2, u2] = fondo(k + 0.24); const t = lerp(58, 46, k); return [
        { d: pts([a + 1, u + 8], [a2 - 1, u2 + 7], [a2 - 1, t - 3], [a + 1, t]), color: hex(['#ffe2a0', '#f7b8a0', '#bfe3d6'][i]), tall: 1.4, bevel: 0.8, skin: 0.1, shine: 0.5 },
        { d: pts([b - 1, u + 8], [b2 + 1, u2 + 7], [b2 + 1, t - 3], [b - 1, t]), color: hex(['#cfe3f0', '#ffe2a0', '#f0b8cc'][i]), tall: 1.4, bevel: 0.8, skin: 0.1, shine: 0.5 },
      ]; }),
      { d: rect(108, 26, 124, 52, 0.4), color: hex('#fff1cf'), tall: 0.8, bevel: 0.5, skin: 0.1 },
      { d: join(0, pts([60, 1], [108, 26], [108, 66], [60, 72]), pts([172, 1], [124, 26], [124, 66], [172, 72])), color: hex('#a8644a'), tall: 0.6, bevel: 0.5, skin: 0.4 },
      // El piso en damero, en perspectiva.
      { d: pts([60, 0], [172, 0], [124, 26], [108, 26]), color: (x, y) => { const u = H - y; const k = clamp(u / 26, 0, 0.99); const v = (x - 116) / lerp(56, 8, k); return (Math.floor(v * 4 + 40) + Math.floor(6 * (k / (1.15 - k)))) % 2 ? hex('#fff4dc') : hex('#4a5f66'); }, tall: 0.3, bevel: 0.4, skin: 0.1, shine: 0.6 },
      // La bóveda de vidrio.
      { d: join(0, ...[-48, -28, -9, 9, 28, 48].map((d) => rod(116 + d, 72 + 18 * Math.sqrt(1 - (d / 58) ** 2), 116 + d * 0.16, 62, 0.8)), ...[0.4, 0.72].map((k) => rod(116 - 52 * k, 66 + 9 * k, 116 + 52 * k, 66 + 9 * k, 0.7))), color: hex('#3f6f68'), tall: 1.4, bevel: 0.6, skin: 0.1 },
    ),
    { d: hueco, color: (x, y) => mixColor(hex('#cfe9ea'), hex('#8fc3cc'), smooth(60, 94, H - y)), h: () => -3, skin: 0.1, shine: 0.4, flat: true, lit: hex('#ffd792') },
    { d: ring(arch(54, -3, 178, 72, 25), hueco), color: painted('#fff1dc', 4175), tall: 3, bevel: 2, skin: 0.5, cast: 6 },
    [28, 204].map((x, i) => [
      flowerBox(x, 27, 32, 4181 + i, { flowers: ['#ffffff', '#e8433a'] }),
      windowAt(x, 30, 32, 42, { trim: '#fff1dc', frame: '#2f5f5a', curtain: '#fbe9c8', seed: 4177 + i }),
      windowAt(x, 104, 32, 40, { trim: '#fff1dc', frame: '#2f5f5a', lace: true, seed: 4185 + i }),
    ]),
    molding(0, 56, [[91, 95.4, 2.6]], '#fff1dc', { seed: 4189, cast: 4 }), molding(178, W, [[91, 95.4, 2.6]], '#fff1dc', { seed: 4191, cast: 4 }),
    plinth(0, W, 14, '#b07a62', { seed: 4193 }),
    wall(0, W, FULL, '#eab497', { seed: 4195 }),
  ]);
}

/** Tribunales: pilares altos, escalinata y la balanza arriba de la puerta. */
function tribunales() {
  const W = 248;
  const x = 124;
  return casa(W, '#c2b59c', FULL, [
    // La balanza.
    { d: join(0, rod(x, 108, x, 129, 1.1), rod(x - 15, 126, x + 15, 126, 1), rect(x - 6, 106, x + 6, 109, 0.6), blob(x, 130, 1.8), ...[-15, 15].flatMap((d) => [rod(x + d, 126, x + d - 5, 116, 0.4), rod(x + d, 126, x + d + 5, 116, 0.4), both(blob(x + d, 116, 6.6, 4.4), rect(x + d - 8, 110, x + d + 8, 116, 0.2))])), color: hex(ORO), tall: 4, bevel: 1.1, skin: 0.1, shine: 0.7, cast: 3 },
    f.sign(70, 178, 90, 103, 'TRIBUNALES', { bg: '#b8a98c', fg: '#4a3f30', cap: 8.4, seed: 4201, out: 1 }),
    [16, 60, 98, 150, 188, 232].map((k, i) => [
      { d: join(0, rect(k - 8, 80, k + 8, 87, 1), rect(k - 8, 16, k + 8, 23, 1)), color: painted('#dccfb4', 4203 + i), tall: 4.4, bevel: 1.5, skin: 0.5, cast: 3 },
      { d: rect(k - 6, 18, k + 6, 84, 0.8), color: painted('#d3c5a8', 4211 + i), tall: 3.6, bevel: 1.8, skin: 0.6, cast: 6 },
    ]),
    escalera(4, 244, 4, 4.4, '#cbbfa6', 4221),
    f.ironDoor(x, 32, 60, { color: '#4a3324', trim: null, seed: 4227, step: 17, curls: false }),
    [38, 210].map((k, i) => windowAt(k, 34, 22, 42, { trim: '#dccfb4', frame: '#4a3f30', bars: { step: 5, color: '#4a3f30' }, seed: 4231 + i })),
    [79, 169].map((k, i) => windowAt(k, 34, 18, 42, { trim: null, frame: '#4a3f30', blind: ['#e4dac2', 0.4 + i * 0.2], seed: 4235 + i })),
    [30, 74, 174, 218].map((k, i) => windowAt(k, 112, 24, 34, { trim: '#dccfb4', frame: '#4a3f30', seed: 4239 + i })),
    molding(0, W, [[86, 90, 5], [88, 104, 3], [103, 107.4, 4.4]], '#dccfb4', { seed: 4245, cast: 5 }),
    { d: rect(0, -3, W, FULL, 0.4), ...blocks({ seed: 4247, size: [30, 13], color: '#c0b298' }), flat: true },
  ]);
}

// ================================================================== negocios

const BASE = { trim: '#fff1d6', stripes: ['#b83226', '#fff3dc'], front: '#6a2a24' };

/** La pizza al corte, de parado en la barra. */
const pizzaAlCorte = () => local({
  ...BASE, w: 206, wall: '#f0d9a8', seed: 4300, name: 'PIZZA AL CORTE', board: { bg: '#c9302a', fg: '#ffe9a8', edge: ORO, cap: 9.4, lit: '#ffe9a8' }, stripes: ['#2f7a4f', '#fff6e4'], back: '#f2b26a', lit: '#ffb950', panes: 2,
  above: [lamparas(10, 196, 121, 20, 1.6), molding(0, 206, [[124, 128, 2.6]], ORO, { seed: 4301, cast: 3 })].flat(9),
  outside: c.chalkboard(22, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'FUGAZZA'], { w: 25, h: 30 }),
  goods: (x0, x1, u0) => adentro(
    [0.2, 0.5, 0.8].map((k, i) => c.pizza(lerp(x0, x1, k), u0 + 38, 12, 4303 + i * 6)),
    c.row(x0 + 4, x1 - 4, u0 + 9, [porcion], 4309, 3),
    { d: rect(x0, u0 - 2, x1, u0 + 9, 0.6), color: hex('#e8e0d2'), tall: 1.6, bevel: 1, skin: 0.3, shine: 0.6 },
  ),
});

/** Libros usados: estantes hasta el techo y las mesas en la vereda. */
const librosUsados = () => {
  const libro = ['#b83a34', '#2f5f8a', '#e0ad45', '#3f7a4f', '#7a4a86', '#d9743a', '#e8dcc0', '#2b3a4a'].map((k, i) => c.book(k, i % 2 ? '#f6ecd0' : '#e8c25a'));
  return local({
    ...BASE, w: 210, wall: '#4f7a6a', seed: 4320, name: 'LIBROS USADOS', board: { bg: '#f4e6c4', fg: '#5a2f24', edge: '#5a2f24', cap: 9.2 }, stripes: ['#5a2f24', '#f4e6c4'], front: '#5a3a24', back: '#c98d4e', panes: 2,
    outside: [
      c.row(10, 60, 24, libro, 4321, 0.5),
      c.priceTag(34, 14, '3 X 2', '#c9302a'),
      { d: join(0, rect(6, 19, 64, 24, 0.8), rect(9, 0, 12, 20, 0.5), rect(58, 0, 61, 20, 0.5)), color: painted('#a5672f', 4323), tall: 4, bevel: 1.2, skin: 0.5, cast: 4 },
    ].flat(9),
    goods: (x0, x1, u0) => adentro([1, 21, 41].map((dy, i) => [c.row(x0 + 2, x1 - 2, u0 + dy, libro, 4325 + i, 0.4), c.board(x0, x1, u0 + dy, '#8a5a34')])),
  });
};

/** La disquería: vinilos y tapas de discos inventados. */
const disqueria = () => local({
  ...BASE, w: 184, wall: '#5a4a86', seed: 4340, name: 'DISCOS', board: { bg: '#2b2440', fg: '#ff9a5a', edge: '#ff9a5a', cap: 11, lit: '#ffb37a' }, stripes: ['#ff8a4a', '#fff1dc'], front: '#2b2440', back: '#f0c48a', panes: 1, side: 'left',
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 41, [tapa('#e8567a', '#ffe08a'), disco('#f2c23a'), tapa('#2f8a9a', '#ffffff')], 4341, 3),
    c.board(x0, x1, u0 + 41, '#5a3a24'),
    c.row(x0 + 4, x1 - 4, u0 + 21, [disco('#e8433a'), tapa('#f2a03a', '#7a2a4a'), disco('#6fc3e8'), tapa('#4f9a5a', '#fff1cf')], 4343, 3),
    c.board(x0, x1, u0 + 21, '#5a3a24'),
    c.gramophone(x0 + 24, u0 + 1, 0.62),
    c.row(x0 + 48, x1 - 4, u0 + 1, [tapa('#8a5fb8', '#ffe08a'), tapa('#e8433a', '#ffffff')], 4345, 2),
  ),
});

/** La casa de música de Talcahuano: guitarras, violines y un bandoneón. */
const casaDeMusica = () => local({
  ...BASE, w: 214, wall: '#d98a5a', seed: 4360, name: 'CASA DE MÚSICA', board: { bg: '#3a2430', fg: '#ffdf9a', edge: ORO, cap: 9, curls: false, lit: '#ffdf9a' }, stripes: ['#3a2430', '#ffe9c4'], front: '#7a3a24', back: '#f3d6a0', panes: 1,
  goods: (x0, x1, u0) => adentro(
    [[0.1, '#d98a3a'], [0.29, '#8a3a24'], [0.48, '#e8b45a']].map(([k, color]) => guitarra(lerp(x0, x1, k), u0 + 15, 0.98, color)),
    [0.67, 0.85].map((k, i) => violin(lerp(x0, x1, k), u0 + 25, 0.95, i ? '#8a3a20' : '#c9702f')),
    bandoneon(x0 + 14, u0 - 1, 50, 13, 4363),
    bandoneon(x1 - 52, u0 + 1, 44, 15, 4365),
  ),
});

/** Disfraces y magia: antifaces, galera y la capa del telón. */
const disfraces = () => local({
  ...BASE, w: 188, wall: '#c9486a', seed: 4380, name: 'DISFRACES', board: { bg: '#ffd23f', fg: '#7a1f5a', edge: '#7a1f5a', cap: 10 }, stripes: ['#7a1f8a', '#ffd23f'], front: '#4a2060', back: '#e8a0c0', lit: '#ffc08a', panes: 1,
  goods: (x0, x1, u0) => adentro(
    antifaz(lerp(x0, x1, 0.17), u0 + 44, 1.15, '#f2c23a', '#e8433a'), antifaz(lerp(x0, x1, 0.52), u0 + 38, 1.2, '#2f9a94', '#ffd23f'), antifaz(lerp(x0, x1, 0.85), u0 + 44, 1.1, '#e8433a', '#ffffff'),
    c.row(x0 + 6, x1 - 6, u0 + 3, [sombrero('#2b2830', '#c9302a', 'galera'), sombrero('#7a3aa8', ORO, 'bombin'), sombrero('#3f8a4f', '#ffd23f', 'galera')], 4381, 4),
    c.board(x0, x1, u0 + 3, '#4a2060'),
    // El telón que asoma a los costados.
    { d: join(0, pts([x0 - 1, u0 + 70], [x0 + 13, u0 + 70], [x0 + 3, u0 + 4], [x0 - 1, u0 + 4]), pts([x1 + 1, u0 + 70], [x1 - 13, u0 + 70], [x1 - 3, u0 + 4], [x1 + 1, u0 + 4])), color: (x) => mixColor(hex('#a8243a'), hex('#6a1424'), 0.5 + 0.5 * Math.sin(x * 1.6)), h: (x) => 1.4 + 0.8 * Math.sin(x * 1.6), skin: 0.3 },
  ),
});

/** Chocolate con churros. */
const churros = () => local({
  ...BASE, w: 178, wall: '#f4b8a0', seed: 4400, name: 'CHURROS', board: { bg: '#5a2f20', fg: '#ffe0a8', edge: '#ffffff', cap: 10.4, lit: '#ffe0a8' }, stripes: ['#5a2f20', '#ffe9d2'], front: '#5a2f20', back: '#ffe2bc', panes: 1, side: 'left',
  outside: c.bistro(148, { table: '#ffffff', chair: '#c9563a' }),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 5, x1 - 5, u0 + 34, [churro], 4401, 4),
    c.board(x0, x1, u0 + 34, '#8a5a34'),
    c.row(x0 + 5, x1 - 5, u0 + 14, [taza], 4403, 3),
    c.board(x0, x1, u0 + 14, '#8a5a34'),
    c.row(x0 + 4, x1 - 4, u0, [c.medialuna()], 4405, 1),
  ),
});

/** La sombrerería. */
const sombrereria = () => local({
  ...BASE, w: 196, wall: '#8fa3b8', seed: 4420, name: 'SOMBRERERÍA', board: { bg: '#24303f', fg: '#f2d9a0', edge: '#f2d9a0', cap: 9, curls: false, lit: '#f2d9a0' }, stripes: ['#24303f', '#e8edf2'], front: '#3a2a24', back: '#ead9b8', panes: 2,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 3, x1 - 3, u0 + 33, [sombrero('#b0835a', '#4a2a20'), sombrero('#2b2830', '#7a7886', 'bombin'), sombrero('#5a6f8a', '#24303f')], 4421, 3),
    c.board(x0, x1, u0 + 33, '#8a5a34'),
    c.row(x0 + 3, x1 - 3, u0 + 1, [sombrero('#2b2830', '#c9302a', 'galera'), sombrero('#e8d2a0', '#c9302a'), sombrero('#6a4a3a', ORO)], 4423, 3),
  ),
});

// ================================================================== murales

/** Las dos máscaras del teatro, entre telones. */
function paredonMascaras() {
  const W = 228;
  const top = 94;
  const telon = (s) => { const x = s > 0 ? W : 0; return { ...pintado(pts([x, 90], [x - s * 44, 90], [x - s * 34, 60], [x - s * 14, 34], [x - s * 20, 8], [x, 8]), '#c22f3f', 4501), color: (px) => mixColor(hex('#c93444'), hex('#8a1c2c'), 0.5 + 0.5 * Math.sin(px * 0.75)) }; };
  return casa(W, '#2f3f7a', top, [
    mascara(84, 48, 1.55, true, '#ffd76a', '#3a2430', 4503),
    mascara(147, 45, 1.5, false, '#f4f0e6', '#3a2430', 4511),
    pintado(join(0, ...[[46, 78], [115, 84], [186, 76], [116, 16], [60, 14], [178, 16]].map(([x, u]) => f.star(x, u, 4.4, x))), '#ffe08a', 4519),
    [-1, 1].map(telon),
    { d: rect(-1, 87, W + 1, 92, 1), color: hex(ORO), tall: 2, bevel: 1.2, skin: 0.3, shine: 0.4, cast: 2 },
    tabla(-1, top - 1, W + 1, top + 4, '#8a5a34', 4521, { cast: 4 }),
    plinth(0, W, 9, '#8d8a84', { seed: 4523 }),
    wall(0, W, top, '#34478a', { seed: 4525, rough: 0.8 }),
  ]);
}

/** El bandoneón que se estira por todo el paredón, con las notas que se escapan. */
function paredonBandoneon() {
  const W = 236;
  const top = 92;
  const at = (k) => [lerp(66, 170, k), 40 + 15 * Math.sin(k * Math.PI)];
  const pliegues = Array.from({ length: 15 }, (_, i) => { const [x, u] = at((i + 0.5) / 15); return { ...pintado(rect(x - 4, u - 19, x + 4, u + 19, 1.4, (0.5 - (i + 0.5) / 15) * 0.7), i % 2 ? '#e8433a' : '#ffd98a', 4531 + i), soft: false }; });
  const caja = (x, s, seed) => [
    pintado(join(0, ...Array.from({ length: 12 }, (_, i) => blob(x - 5 + (i % 3) * 5, 28 + Math.floor(i / 3) * 6.4, 1.5))), '#fff6e0', seed),
    { ...pintado(rect(x - 13, 17, x + 13, 61, 3, s * 0.16), '#4a2430', seed + 1), soft: false },
    pintado(rect(x - 15, 15, x + 15, 63, 3, s * 0.16), ORO, seed + 2),
  ];
  const nota = (x, u, s, color, seed) => pintado(join(0.3, blob(x, u, 3.6 * s, 2.8 * s), rod(x + 3 * s, u, x + 3 * s, u + 13 * s, 0.8 * s), rod(x + 3 * s, u + 13 * s, x + 8 * s, u + 9 * s, 1 * s)), color, seed);
  return casa(W, '#f0c15a', top, [
    caja(50, 1, 4551), caja(186, -1, 4555),
    pliegues,
    nota(22, 62, 1.2, '#4a2430', 4561), nota(86, 72, 1, '#c9302a', 4562), nota(210, 66, 1.3, '#4a2430', 4563), nota(152, 74, 0.9, '#2f7a8a', 4564), nota(16, 24, 1, '#2f7a8a', 4565), nota(214, 20, 1, '#c9302a', 4566),
    tabla(-1, top - 1, W + 1, top + 4, '#4a2430', 4569, { cast: 4 }),
    plinth(0, W, 9, '#8d8a84', { seed: 4571 }),
    wall(0, W, top, '#f5cb6c', { seed: 4573, rough: 0.8 }),
  ]);
}

/** El cerco de una obra: tablones pintados y lugar para una cartelera. */
function paredonObra() {
  const W = 184;
  const top = 86;
  return casa(W, '#4f8a6f', top, [
    [16, 168].map((x) => ({ d: rect(x - 8, 58, x + 8, 66, 1), color: (px, py) => (Math.floor((px + H - py) / 4) % 2 ? hex('#f2c23a') : hex('#2b2830')), tall: 2, bevel: 0.8, skin: 0.2, cast: 1.6 })),
    tabla(-1, 80, W + 1, 87, '#f2c23a', 4581, { cast: 4 }),
    Array.from({ length: 12 }, (_, i) => ({ ...tabla(i * 15.34, -2, (i + 1) * 15.34 - 0.6, 82, i % 5 === 3 ? '#6aa586' : '#4f9072', 4583 + i), flat: true, soft: true })),
    wall(0, W, 84, '#3f6f5a', { seed: 4599 }),
  ], { panel: 92 });
}

// ================================================================== esquinas

/** El bar que nunca cierra. */
const esquinaTrasnoche = () => esquina({
  side: 'left', wall: '#7a3a5a', trim: '#f7e2c0', front: '#2f2440', name: 'BAR TRASNOCHE', board: { bg: '#2f2440', fg: '#ff9ac0', edge: '#ff9ac0', cap: 9.4, lit: '#ffc0d8' }, stripes: ['#2f2440', '#f7e2c0'], back: '#e8a468', lit: '#ffb464', seed: 4600,
  above: [lamparas(40, 188, 122, 16, 1.5), molding(0, 196, [[125, 129, 2.6]], '#f7e2c0', { seed: 4601, cast: 3 })].flat(9),
  outside: [c.bistro(74, { table: '#ffffff', chair: '#2f2440' }), c.bistro(150, { table: '#ffffff', chair: '#2f2440' })].flat(9),
  goods: (x0, x1, u0) => adentro(
    [0.2, 0.5, 0.8].map((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 48, u0 + 64, '#ff9a5a')),
    c.row(x0 + 6, x1 - 6, u0 + 27, [c.bottle('#3f7a4f'), c.bottle('#8a2a20'), c.bottle(ORO, '#5a2f24'), c.bottle('#2f5f8a')], 4603, 3),
    c.board(x0, x1, u0 + 27, '#5a3a24'),
    c.row(x0 + 5, x1 - 5, u0 + 4, [taza, c.cake('#fbe9ef', '#7a4326')], 4605, 4),
    c.board(x0, x1, u0 + 4, '#5a3a24'),
  ),
});

/** El café de los abogados, frente a la plaza. */
const esquinaTribunales = () => esquina({
  side: 'right', wall: '#d9c08a', trim: '#fff6e0', front: '#2f5a44', name: 'CAFÉ LA BALANZA', board: { bg: '#2f5a44', fg: '#ffe7a8', edge: ORO, cap: 9, lit: '#ffe7a8' }, stripes: ['#2f5a44', '#fff6e0'], back: '#f3cf94', lit: '#ffc878', seed: 4620,
  above: f.cornice(0, 196, 121, '#fff6e0', { seed: 4621 }),
  outside: c.bistro(76, { table: '#ffffff', chair: '#2f5a44' }),
  goods: (x0, x1, u0) => adentro(
    [0.2, 0.5, 0.8].map((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 48, u0 + 64, '#2f5a44')),
    c.row(x0 + 5, x1 - 5, u0 + 22, [taza, c.medialuna()], 4623, 3),
    c.board(x0, x1, u0 + 22, '#8a5a34'),
    c.row(x0 + 5, x1 - 5, u0 + 2, [c.loaf(12, 6), c.cake('#f7e6b0', '#c9563a'), c.medialuna()], 4625, 3),
  ),
});

export const NICOLAS = {
  'plaza-obelisco': plazaObelisco,
  'teatro-telon': teatro,
  banco,
  'edificio-cupula': cupula,
  oficinas,
  'boca-subte': subte,
  galeria,
  tribunales,
  'pizza-al-corte': pizzaAlCorte,
  'libros-usados': librosUsados,
  disqueria,
  'casa-de-musica': casaDeMusica,
  disfraces,
  churros,
  sombrereria,
  'paredon-mascaras': paredonMascaras,
  'paredon-bandoneon': paredonBandoneon,
  'paredon-obra': paredonObra,
  'esquina-trasnoche': esquinaTrasnoche,
  'esquina-tribunales': esquinaTribunales,
};
