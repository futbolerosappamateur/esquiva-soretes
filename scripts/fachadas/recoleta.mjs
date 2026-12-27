// Las casas de Recoleta: los palacios de Alvear, el gran hotel, la embajada (canina), el museo, el
// gomero gigante y la feria de la plaza; la facultad de aires góticos; y los negocios paquetos.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni hoteles, ni
// monumentos, ni obras de verdad.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { columna, escalera, lamparas } from './nicolas.mjs';
import { arch, bars, blob, blocks, brickWall, bush, darker, door, flowerBox, H, houseNumber, intercom, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, Y } from './piezas.mjs';

const FULL = 140;
const [ORO, CREMA, PIZARRA] = ['#e0ad45', '#f6ecd6', '#5f6f86'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));
const oro = (d, more = {}) => ({ d, color: hex(ORO), tall: 3, bevel: 1, skin: 0.1, shine: 0.7, cast: 2, ...more });

// ================================================================== lo que se repite

/** Un perro sentado, de frente. `oreja`: 'caida', 'parada' o 'pompon' (caniche). */
const perro = (x, u, s, color, { oreja = 'caida', orejaColor = darker(color, 0.22), hocico = lighter(color, 0.45), collar = null } = {}) => {
  const h = u + 15 * s;
  const orejas = { caida: [-1, 1].map((k) => blob(x + 5.2 * s * k, h - 0.6 * s, 1.9 * s, 4.2 * s)), parada: [-1, 1].map((k) => pts([x + 1.4 * s * k, h + 3 * s], [x + 5 * s * k, h + 2 * s], [x + 4.6 * s * k, h + 8.4 * s])), pompon: [-1, 1].map((k) => blob(x + 5.6 * s * k, h - 1 * s, 2.9 * s, 3.9 * s)) }[oreja];
  return [
    { d: join(0, blob(x - 1.9 * s, h + 1 * s, 0.75 * s, 0.95 * s), blob(x + 1.9 * s, h + 1 * s, 0.75 * s, 0.95 * s), blob(x, h - 0.9 * s, 1.35 * s, 0.95 * s)), color: hex('#241c22'), tall: 6, bevel: 0.6, skin: 0, shine: 0.8, cast: 0 },
    { d: blob(x, h - 2.2 * s, 2.7 * s, 2.1 * s), color: rgb(hocico), tall: 5, bevel: 1.8 * s, skin: 0.3 },
    ...(oreja === 'pompon' ? [{ d: blob(x, h + 5 * s, 3.6 * s, 3 * s), color: rgb(color), tall: 5, bevel: 2.4 * s, skin: 1.2 }] : []),
    { d: join(0, ...orejas), color: rgb(oreja === 'pompon' ? color : orejaColor), tall: 4.8, bevel: 1.6 * s, skin: oreja === 'pompon' ? 1.2 : 0.5, cast: 1.6 },
    { d: blob(x, h, 5 * s, 4.6 * s), color: rgb(color), tall: 4.2, bevel: 3.4 * s, skin: 0.5, cast: 2 },
    ...(collar ? [{ d: rect(x - 3.6 * s, h - 6 * s, x + 3.6 * s, h - 4.2 * s, 0.8), color: rgb(collar), tall: 4, bevel: 0.8, skin: 0.1, shine: 0.3 }] : []),
    { d: join(0.6, blob(x - 2.4 * s, u + 1.2 * s, 2 * s, 1.5 * s), blob(x + 2.4 * s, u + 1.2 * s, 2 * s, 1.5 * s), rod(x - 2.2 * s, u + 1 * s, x - 2 * s, u + 7 * s, 1.4 * s), rod(x + 2.2 * s, u + 1 * s, x + 2 * s, u + 7 * s, 1.4 * s)), color: lighter(color, 0.12), tall: 3.6, bevel: 1.4 * s, skin: 0.4 },
    { d: blob(x, u + 5.6 * s, 5 * s, 6.2 * s), color: rgb(color), tall: 3, bevel: 3.4 * s, skin: 0.6, cast: 2.4 },
  ];
};
const hueso = (x, u, s, more = {}) => oro(join(0.6 * s, rect(x - 5 * s, u - 1.3 * s, x + 5 * s, u + 1.3 * s, 0.8), ...[-1, 1].flatMap((k) => [blob(x + k * 5.6 * s, u + 1.7 * s, 2.1 * s), blob(x + k * 5.6 * s, u - 1.7 * s, 2.1 * s)])), more);

/** Mansarda de pizarra, con sus chapitas. */
const mansarda = (x0, x1, u0, u1, seed, inset = 7) => [
  oro(rect(x0 + inset - 2, u1 - 1.4, x1 - inset + 2, u1 + 1.6, 0.8), { color: hex('#8c98a8'), shine: 0.4 }),
  { d: pts([x0, u0], [x1, u0], [x1 - inset, u1], [x0 + inset, u1]), color: (x, y) => { const fila = Math.floor((H - y - u0) / 4.6); const k = ((x + (fila % 2) * 3.4) / 6.8) % 1; return mixColor(mixColor(rgb(PIZARRA), hex('#7d8da3'), hash(Math.floor((x + (fila % 2) * 3.4) / 6.8), fila, seed)), hex('#38445a'), Math.max(smooth(0.9, 1, k), smooth(0.84, 1, ((H - y - u0) / 4.6) % 1)) * 0.7); }, tall: 2.6, bevel: 1.4, skin: 0.6, shine: 0.25, cast: 4 },
];
/** Ventanita de la mansarda, redonda. */
const ojo = (x, u, r, seed) => [
  { d: blob(x, u, r * 0.62), color: hex('#5d7480'), tall: 5, bevel: 0.6, skin: 0, shine: 0.7, flat: true, lit: hex('#ffd792') },
  { d: join(1, blob(x, u, r), rect(x - r, u - r - 2, x + r, u - 1, 0.8)), color: painted(CREMA, seed, { damp: 0 }), tall: 4.4, bevel: 1.8, skin: 0.4, cast: 3 },
];
/** Un frontoncito triangular sobre una ventana. */
const fronton = (x, u, w, h, color, seed) => ({ d: join(0, pts([x - w / 2, u], [x + w / 2, u], [x, u + h]), rect(x - w / 2 - 1.6, u - 1.6, x + w / 2 + 1.6, u + 0.8, 0.6)), color: painted(color, seed, { damp: 0 }), tall: 3, bevel: 1.4, skin: 0.4, cast: 3 });
/** Un arbolito podado en bolas, en macetón. */
const topiario = (x, seed, color = '#e8e2d4') => [
  { d: join(0, rect(x - 7, 0, x + 7, 12, 1), rect(x - 8.4, 10.6, x + 8.4, 14, 0.9)), color: painted(color, seed, { damp: 0.2 }), tall: 4.6, bevel: 1.6, skin: 0.4, cast: 3 },
  ...[[22, 7.6], [38.4, 5.8], [51.4, 4]].map(([u, r], i) => bush(x, u, r, r, seed + 1 + i, { leaves: 26 - i * 6, size: 2.8 })).flat(),
  { d: rod(x, 12, x, 46, 1.1), color: hex('#8a6a4c'), tall: 2, bevel: 0.9, skin: 0.3 },
];

// ================================================================== mercadería

const frasco = (color, tapa = ORO, tipo = 0) => (x, u) => {
  const cuerpo = [rect(x + 1, u, x + 13, u + 11, 2.4), blob(x + 7, u + 6, 6.6, 6), pts([x + 2, u], [x + 12, u], [x + 14, u + 6], [x + 7, u + 13], [x, u + 6])][tipo % 3];
  const alto = [11, 12, 12][tipo % 3];
  return {
    w: 15,
    parts: [
      { d: join(0, rect(x + 4.8, u + alto - 0.6, x + 9.2, u + alto + 2.4, 0.4), blob(x + 7, u + alto + 4.4, 2.6)), color: rgb(tapa), tall: 3.4, bevel: 1.2, skin: 0.1, shine: 0.8 },
      { d: both(cuerpo, rect(x + 3.4, u + 3, x + 10.6, u + 7.4, 0.6)), color: hex('#fffaf0'), tall: 3.2, bevel: 0.4, skin: 0.1, flat: true },
      { d: cuerpo, color: (px, py) => mixColor(rgb(color), lighter(color, 0.6), smooth(0.3, 0.9, 1 - (H - py - u) / 12) * 0.6 + 0.3 * smooth(3, 0, Math.abs(px - x - 4))), tall: 2.8, bevel: 2, skin: 0.1, shine: 0.9 },
    ],
  };
};
/** Un busto de terciopelo con su collar. */
const collar = (piedra, fondo = '#2b3358') => (x, u) => ({
  w: 24,
  parts: [
    { d: blob(x + 12, u + 5.4, 2.4, 2.9), color: rgb(piedra), tall: 4.6, bevel: 1.4, skin: 0, shine: 1 },
    { d: join(0, ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.08 + 0.84 * (i / 8)); return blob(x + 12 - 7.4 * Math.cos(a), u + 17 - 9.4 * Math.sin(a), 1.25); })), color: hex('#fff6da'), tall: 4, bevel: 1, skin: 0, shine: 0.9 },
    { d: join(1, blob(x + 12, u + 5, 11, 9), rect(x + 8, u + 10, x + 16, u + 25, 2), rect(x + 4, u - 1, x + 20, u + 3, 1)), color: rgb(fondo), tall: 2.8, bevel: 2.4, skin: 0.4, cast: 2 },
  ],
});
/** El anillo en su cajita abierta. */
const anillo = (piedra, caja = '#8a2436') => (x, u) => ({
  w: 16,
  parts: [
    { d: pts([x + 5, u + 14], [x + 8, u + 10.4], [x + 11, u + 14], [x + 9.6, u + 16], [x + 6.4, u + 16]), color: rgb(piedra), tall: 4.4, bevel: 0.8, skin: 0, shine: 1 },
    oro(ring(blob(x + 8, u + 8, 3.4), blob(x + 8, u + 8, 2.2)), { tall: 4 }),
    { d: rect(x + 1, u, x + 15, u + 6.4, 1), color: rgb(caja), tall: 3.4, bevel: 1.4, skin: 0.4 },
    { d: rect(x + 1.6, u + 6, x + 14.4, u + 18, 1.6), color: lighter(caja, 0.7), tall: 1.6, bevel: 1, skin: 0.2 },
  ],
});
const valija = (color, w = 26, h = 18) => (x, u) => ({
  w: w + 2,
  parts: [
    oro(join(0, rect(x + w * 0.28 - 1.4, u + h * 0.62, x + w * 0.28 + 1.4, u + h * 0.8, 0.4), rect(x + w * 0.72 - 1.4, u + h * 0.62, x + w * 0.72 + 1.4, u + h * 0.8, 0.4)), { tall: 4 }),
    { d: join(0, rect(x + w * 0.22, u, x + w * 0.34, u + h, 0.3), rect(x + w * 0.66, u, x + w * 0.78, u + h, 0.3)), color: darker(color, 0.4), tall: 3.2, bevel: 0.5, skin: 0.2 },
    { d: rect(x, u, x + w, u + h, 2.4), color: rgb(color), tall: 2.6, bevel: 2, skin: 0.4, shine: 0.35, cast: 2 },
    { d: ring(rect(x + w * 0.36, u + h - 2, x + w * 0.64, u + h + 4.4, 1.6), rect(x + w * 0.42, u + h - 2, x + w * 0.58, u + h + 2.6, 0.8)), color: darker(color, 0.4), tall: 2.4, bevel: 0.8, skin: 0.2 },
  ],
});
const cartera = (color, cierre = ORO) => (x, u) => ({
  w: 20,
  parts: [
    oro(blob(x + 9, u + 7, 1.8), { tall: 4, color: rgb(cierre) }),
    { d: pts([x + 2, u + 13], [x + 16, u + 13], [x + 13, u + 6.6], [x + 5, u + 6.6]), color: darker(color, 0.14), tall: 3.2, bevel: 1, skin: 0.3, shine: 0.3 },
    { d: pts([x, u], [x + 18, u], [x + 16, u + 13.4], [x + 2, u + 13.4]), color: rgb(color), tall: 2.6, bevel: 1.8, skin: 0.4, shine: 0.35, cast: 2 },
    { d: ring(blob(x + 9, u + 13, 6, 9), blob(x + 9, u + 13, 4.8, 7.8)), color: darker(color, 0.3), tall: 1.8, bevel: 0.6, skin: 0.2 },
  ],
});
/** Caja de bombones abierta, parada. */
const bombones = (caja, n = 3, m = 2) => (x, u) => {
  const w = n * 7.4 + 4;
  const h = m * 7.4 + 4;
  return {
    w: w + 2,
    parts: [
      ...Array.from({ length: n * m }, (_, i) => { const [bx, bu] = [x + 5.7 + (i % n) * 7.4, u + 5.7 + Math.floor(i / n) * 7.4]; return { d: blob(bx, bu, 2.9), color: (px, py) => (Math.abs(((px - bx + H - py - bu) % 2.6)) < 0.5 && i % 3 === 0 ? hex('#fff1dc') : hex(['#6a3a26', '#e8a0b0', '#f4dcb8', '#8a4a2c'][(i * 5 + 1) % 4])), tall: 3.4, bevel: 2.2, skin: 0.2, shine: 0.6 }; }),
      { d: rect(x + 1.6, u + 1.6, x + w - 1.6, u + h - 1.6, 0.8), color: hex('#fff6ea'), tall: 1.6, bevel: 0.6, skin: 0.2, flat: true },
      { d: rect(x, u, x + w, u + h, 1.4), color: rgb(caja), tall: 2, bevel: 1.2, skin: 0.2, shine: 0.4, cast: 1.8 },
    ],
  };
};
/** Un maniquí con vestido de fiesta. */
const vestido = (x, u, s, color, brillo, tipo) => {
  const falda = [pts([x - 3.4 * s, u + 24 * s], [x + 3.4 * s, u + 24 * s], [x + 13 * s, u + 4 * s], [x - 13 * s, u + 4 * s]), pts([x - 3.4 * s, u + 24 * s], [x + 3.4 * s, u + 24 * s], [x + 6 * s, u + 12 * s], [x + 9.4 * s, u + 3 * s], [x - 9.4 * s, u + 3 * s], [x - 6 * s, u + 12 * s])][tipo % 2];
  return [
    { d: join(0, ...Array.from({ length: 9 }, (_, i) => blob(x + s * 10 * (hash(i, 1, tipo + 9) - 0.5) * (1.4 - i / 12), u + s * (7 + i * 1.7), 0.75 * s))), color: rgb(brillo), tall: 4.4, bevel: 0.6, skin: 0, shine: 1, cast: 0.4 },
    { d: rect(x - 3.8 * s, u + 22.6 * s, x + 3.8 * s, u + 25 * s, 0.6), color: rgb(brillo), tall: 4, bevel: 0.7, skin: 0.1, shine: 0.5 },
    { d: join(1.2 * s, blob(x - 2.4 * s, u + 31 * s, 3.4 * s, 3.4 * s), blob(x + 2.4 * s, u + 31 * s, 3.4 * s, 3.4 * s), rect(x - 3.6 * s, u + 23 * s, x + 3.6 * s, u + 31 * s, 1)), color: rgb(color), tall: 3.4, bevel: 2, skin: 0.3, shine: 0.4, cast: 2 },
    { d: falda, color: (px) => mixColor(rgb(color), darker(color, 0.28), 0.5 + 0.5 * Math.sin(((px - x) / s) * 1.5)), h: (px) => 2.6 + 0.7 * Math.sin(((px - x) / s) * 1.5), skin: 0.3, shine: 0.3, cast: 2 },
    { d: join(0.8 * s, blob(x, u + 34 * s, 5.4 * s, 3.4 * s), rect(x - 1.4 * s, u + 34 * s, x + 1.4 * s, u + 40 * s, 0.6), blob(x, u + 41 * s, 1.7 * s)), color: hex('#ecd9bd'), tall: 2.4, bevel: 1.6, skin: 0.3 },
    { d: join(0, rod(x, u, x, u + 8 * s, 0.9), rect(x - 5 * s, u - 0.6, x + 5 * s, u + 1.4, 0.6)), color: hex('#8a5a34'), tall: 1.6, bevel: 0.8, skin: 0.2 },
  ];
};

/** Un puesto de la feria: toldo a rayas, mesa con mantel y lo que vende. */
const puesto = (x0, x1, [a, b], mantel, cosas, seed) => {
  const mid = (x0 + x1) / 2;
  return [
    f.awning(x0, x1, 62, 78, [a, b], { stripe: 8, seed }),
    cosas,
    { d: rect(x0 + 1, 1, x1 - 1, 27, 1), color: (x) => mixColor(rgb(mantel), darker(mantel, 0.22), 0.5 + 0.5 * Math.sin(x * 0.7 + seed)), h: (x) => 3.4 + 0.5 * Math.sin(x * 0.7 + seed), skin: 0.4, cast: 4 },
    { d: rect(x0 - 1, 25.4, x1 + 1, 28.6, 0.8), color: painted(lighter(mantel, 0.25), seed + 1, { damp: 0 }), tall: 4.4, bevel: 1, skin: 0.4, cast: 2 },
    { d: join(0, rod(x0 + 1.4, 0, x0 + 1.4, 74, 1.2), rod(x1 - 1.4, 0, x1 - 1.4, 74, 1.2)), color: hex('#d9d3c6'), tall: 2.4, bevel: 1, skin: 0.2, shine: 0.3, cast: 2 },
    { d: rect(x0 + 1, 27, x1 - 1, 70, 0.6), color: (x, y) => mixColor(lighter(mantel, 0.62), lighter(mantel, 0.4), clamp((H - y - 30) / 40)), tall: 0.6, bevel: 0.6, skin: 0.5, seed: mid, lit: hex('#ffd592') },
  ];
};

// ================================================================== casas

// En estas cuatro queda un pedazo de pared libre a propósito: ahí van las carteleras.
/** El palacio: portón de carruajes, balaustrada y mansarda con ojos de buey. */
function palacio() {
  const W = 254;
  const x = 127;
  return casa(W, '#e6dac2', 126, [
    [-52, 0, 52].map((d, i) => ojo(x + d, 112, i === 1 ? 8 : 6.4, 5001 + i)),
    [-104, 104].map((d, i) => ojo(x + d, 111, 5.4, 5005 + i)),
    mansarda(-2, W + 2, 98, 126, 5009),
    f.cornice(0, W, 92, '#fbf3e0', { seed: 5011, big: 1.1 }),
    wallLamp(95, 70, -1), wallLamp(159, 70, 1),
    // El portón, negro y dorado.
    oro(join(0, ...[-15, -5, 5, 15].map((d) => blob(x + d, 62, 2)), ...[-10, 10].map((d) => ring(blob(x + d, 46, 5.4), blob(x + d, 46, 4))), rect(x - 20, 29, x + 20, 30.6, 0.4)), { tall: 5 }),
    f.ironDoor(x, 42, 66, { rise: 12, color: '#27302f', trim: '#fbf3e0', seed: 5013, keystone: true, step: 2 }),
    [36, 218].map((k, i) => [
      fronton(k, 80, 38, 8, '#fbf3e0', 5015 + i),
      f.balustrade(k - 21, k + 21, 14, '#fbf3e0', { seed: 5017 + i, h: 14 }),
      windowAt(k, 28, 30, 46, { trim: '#fbf3e0', frame: '#6f8a86', lace: true, seed: 5019 + i, sill: false }),
    ]),
    { d: rect(0, -3, W, 13, 0.4), ...blocks({ seed: 5033, size: [30, 8], color: '#c3b59a' }), tall: 1.6, cast: 2 },
    { d: rect(0, -3, W, 100, 0.4), ...blocks({ seed: 5035, size: [36, 12], color: '#e2d6bd' }), flat: true },
  ], { lamps: [{ x: 86, up: 67, r: 42, k: 1 }, { x: 168, up: 67, r: 42, k: 1 }] });
}

/** La Embajada Canina: el escudo con el hueso, las banderas y el guardia en su garita. */
function embajada() {
  const W = 236;
  const bandera = (x, u, dir, seed) => {
    const [a, b] = dir > 0 ? [x, x + 27] : [x - 27, x];
    const onda = (px) => 1.6 * Math.sin((px - a) * 0.26 + seed);
    return [
      { d: join(0, blob((a + b) / 2, u + 6.6 + onda((a + b) / 2), 3, 2.4), ...[-3.4, -1.2, 1.2, 3.4].map((d) => blob((a + b) / 2 + d, u + 10.6 - Math.abs(d) * 0.4 + onda((a + b) / 2), 1.1, 1.4))), color: hex('#fffaf0'), tall: 4.4, bevel: 0.8, skin: 0.1 },
      { d: within((px, y) => Math.min(px - a, b - px, H - y - u - onda(px), u + 17 + onda(px) - (H - y)), [a, Y(u + 20), b, Y(u - 3)]), color: (px, y) => (H - y - u - onda(px) > 14 || H - y - u - onda(px) < 3 ? hex(ORO) : hex('#2f7a8a')), h: (px) => 2.4 + 0.8 * Math.sin((px - a) * 0.4), skin: 0.4, cast: 3 },
      oro(join(0, rod(x, u - 6, x, u + 20, 0.9), blob(x, u + 21, 1.8))),
    ];
  };
  return casa(W, '#f4efe6', FULL, [
    // El guardia: un caniche gris con su morrión.
    { d: join(2, blob(33, 40, 7, 9), rect(26.4, 34, 39.6, 44, 3)), color: hex('#2b2c3a'), tall: 7, bevel: 3, skin: 1.4, cast: 2 },
    perro(33, 4, 1.4, '#dfe3ea', { oreja: 'pompon', collar: '#c22f3f' }),
    { d: arch(18, 2, 48, 46, 9), color: hex('#39404e'), h: () => -1.6, skin: 0.3, flat: true },
    { d: pts([10, 60], [56, 60], [33, 76]), color: hex('#c22f3f'), tall: 4.6, bevel: 1.6, skin: 0.4, cast: 4 },
    { d: rect(13, -2, 53, 61, 1), color: (x, y) => (Math.floor((x + H - y) / 7) % 2 ? hex('#c22f3f') : hex('#ffffff')), tall: 3, bevel: 1.4, skin: 0.3, cast: 5 },
    f.sign(82, 208, 82, 94, 'EMBAJADA CANINA', { bg: '#27506a', fg: '#ffe7a8', edge: ORO, cap: 7, seed: 5051, out: 2, lit: '#ffe7a8' }),
    // El escudo.
    hueso(145, 113, 1.35, { tall: 5 }),
    { d: join(0, both(blob(145, 116, 14, 17), rect(130, 96, 160, 125, 1))), color: hex('#2f7a8a'), tall: 3.6, bevel: 1.6, skin: 0.3, shine: 0.3 },
    oro(both(blob(145, 116, 16.6, 19.6), rect(127, 94, 163, 128, 1.4)), { tall: 2.8, bevel: 1.6, cast: 3 }),
    bandera(98, 104, -1, 1), bandera(192, 104, 1, 2),
    wallLamp(121, 74, -1), wallLamp(169, 74, 1),
    f.ironDoor(145, 40, 68, { rise: 8, color: '#27506a', trim: '#ffffff', seed: 5055, keystone: true }),
    [84].map((x, i) => windowAt(x, 30, 22, 46, { trim: '#ffffff', frame: '#27506a', bars: { step: 5, color: '#39404e' }, curtain: '#fbe9c8', seed: 5057 + i })),
    topiario(116, 5061, '#c9d0d6'),
    molding(0, W, [[96, 100, 3]], '#ffffff', { seed: 5073, cast: 4 }),
    plinth(0, W, 14, '#a9b0b6', { seed: 5075 }),
    wall(0, W, FULL, '#f6f1e8', { seed: 5077 }),
  ], { lamps: [{ x: 112, up: 71, r: 42, k: 1 }, { x: 178, up: 71, r: 42, k: 1 }] });
}

/** El gran hotel: marquesina de hierro y vidrio, alfombra y puerta giratoria. */
function granHotel() {
  const W = 250;
  const x = 125;
  return casa(W, '#efdcc0', FULL, [
    { d: rect(88, -3, 162, 4, 0.6), color: hex('#24507a'), tall: 3.4, bevel: 1, skin: 0.8 },
    // Los faroles y las letras sobre la marquesina.
    lamparas(74, 176, 87, 14, 1.5),
    f.sign(74, 176, 93, 107, 'GRAN HOTEL', { bg: '#24507a', fg: '#ffe7a8', edge: ORO, cap: 9, seed: 5081, out: 4, lit: '#ffe7a8' }),
    { d: join(0, pts([64, 84], [186, 84], [178, 91], [72, 91]), rect(62, 82.6, 188, 85, 0.6)), color: hex('#2b3a4a'), tall: 5, bevel: 1.2, skin: 0.2, shine: 0.5, cast: 9 },
    // La puerta giratoria.
    oro(join(0, rect(x - 1, 4, x + 1, 76, 0.4), rect(x - 17, 4, x - 15.4, 76, 0.3), rect(x + 15.4, 4, x + 17, 76, 0.3), rect(x - 16, 34, x - 1, 36, 0.3), rect(x + 1, 34, x + 16, 36, 0.3)), { tall: 3.6 }),
    { d: rect(x - 26, 3, x + 26, 78, 1), color: (px, y) => mixColor(hex('#6d8896'), hex('#e6f1f2'), 0.7 * smooth(0.2, 0.08, Math.abs((((px + (H - y) * 0.4) / 46) % 1) - 0.5))), tall: 2, bevel: 6, skin: 0, shine: 0.8, lit: hex('#ffdc9c') },
    { d: rect(x - 32, -2, x + 32, 83, 1.4), color: painted('#fff5e2', 5085), tall: 1.8, bevel: 1.4, skin: 0.4, cast: 4 },
    [32, 218].map((k, i) => [
      f.awning(k - 22, k + 22, 74, 90, ['#24507a', '#fff5e2'], { stripe: 7.4, seed: 5087 + i }),
      flowerBox(k, 24, 36, 5089 + i, { flowers: ['#ffffff', '#f0799a'], color: '#8c98a8' }),
      windowAt(k, 28, 32, 48, { trim: '#fff5e2', frame: '#24507a', lace: true, seed: 5091 + i }),
    ]),
    topiario(174, 5107),
    [32, 218].map((k, i) => [f.balcony(k - 22, k + 22, 103, { color: '#fff5e2', seed: 5113 + i }), windowAt(k, 106, 26, 42, { trim: '#fff5e2', frame: '#24507a', curtain: '#fbe9c8', seed: 5115 + i, sill: false })]),
    [100, 150].map((k, i) => windowAt(k, 114, 26, 34, { trim: '#fff5e2', frame: '#24507a', curtain: '#fbe9c8', seed: 5117 + i })),
    { d: rect(0, -3, W, 13, 0.4), ...blocks({ seed: 5119, size: [28, 8], color: '#c9b592' }), tall: 1.4, cast: 2 },
    wall(0, W, FULL, '#f2dfc2', { seed: 5121 }),
  ]);
}

/** El museo: columnas blancas sobre rojo pompeyano y el pendón de la muestra. */
function museo() {
  const W = 246;
  const x = 123;
  const pendon = (k, color, dibujo, seed) => [
    dibujo,
    { d: join(0, rect(k - 11, 32, k + 11, 78, 0.6), pts([k - 11, 33], [k + 11, 33], [k, 26])), color: (px) => mixColor(rgb(color), darker(color, 0.16), 0.5 + 0.5 * Math.sin(px * 0.5)), h: (px) => 2 + 0.5 * Math.sin(px * 0.5), skin: 0.3, cast: 3 },
    oro(rod(k - 13, 78.4, k + 13, 78.4, 1.1), { seed }),
  ];
  return casa(W, '#c96a52', 128, [
    f.sign(82, 164, 94, 107, 'MUSEO', { bg: '#f3e8d2', fg: '#8a3a2c', cap: 9.4, seed: 5131, out: 1 }),
    { d: pts([62, 110], [184, 110], [x, 129]), color: painted('#f8efdc', 5133), tall: 3.4, bevel: 2, skin: 0.5, cast: 5 },
    [72, 100, 146, 174].map((k, i) => columna(k, 13, 90, 5.4, '#fbf3e2', 5135 + i * 2)),
    escalera(52, 194, 3, 4.6, '#d8cbb0', 5145),
    f.ironDoor(x, 32, 62, { color: '#5a3426', trim: null, seed: 5149, step: 15, curls: false }),
    pendon(218, '#3f7a5a', [{ d: pts([211, 48], [225, 48], [218, 66]), color: hex('#ff9a6a'), tall: 3, bevel: 1, skin: 0.3 }, { d: blob(218, 42, 5), color: hex('#ffe9b8'), tall: 3, bevel: 1.4, skin: 0.3 }], 5153),
    molding(0, W, [[90, 95, 5], [95, 108, 2.6], [107, 111, 4.4]], '#f8efdc', { seed: 5155, cast: 5 }),
    plinth(0, W, 13, '#d8cbb0', { seed: 5157 }),
    f.balustrade(0, 62, 111, '#f8efdc', { seed: 5159, h: 13 }), f.balustrade(184, W, 111, '#f8efdc', { seed: 5161, h: 13 }),
    wall(0, W, 111, '#cf7058', { seed: 5163 }),
  ]);
}

/** El fondo de la plaza: los edificios de enfrente, lejos. */
const lejos = (W, base, seed) => [
  Array.from({ length: 6 }, (_, i) => {
    const [a, b] = [(i * W) / 6 - 3, ((i + 1) * W) / 6 + 3];
    const t = 62 + 18 * hash(i, 1, seed);
    const n = Math.floor((b - a - 8) / 7);
    return [
      { d: join(0, ...Array.from({ length: n * 3 }, (_, k) => rect(a + 6 + (k % n) * 7, t - 12 - Math.floor(k / n) * 9, a + 9 + (k % n) * 7, t - 6.6 - Math.floor(k / n) * 9, 0.3))), color: hex('#8b9abb'), tall: 1.6, bevel: 0.4, skin: 0, flat: true, lit: hex(i % 2 ? '#ffd992' : '#f0b868') },
      { d: join(0, rect(a, -3, b, t, 0.8), pts([a + 1, t - 1], [b - 1, t - 1], [b - 6, t + 7], [a + 6, t + 7])), color: painted(['#cfd3e0', '#dcd3d0', '#c1cade', '#d8d6da'][i % 4], seed + i, { damp: 0 }), tall: 1 + (i % 2) * 0.6, bevel: 1, skin: 0.5, cast: 1.4 },
    ];
  }),
  { d: rect(0, -3, W, 50, 0.4), color: painted(base, seed + 9, { damp: 0 }), flat: true, tall: 0.4, skin: 0.4 },
];

/** El gomero gigante: raíces como paredes, y la rama larguísima apoyada en un puntal. */
function plazaGomero() {
  const W = 242;
  const corteza = (x, y) => mixColor(hex('#a08c7c'), hex('#6f6058'), clamp(0.5 + 0.9 * fbm(x * 1.6, y * 0.3, 6, 3, 5171)));
  const copa = join(9, blob(120, 118, 92, 24), blob(46, 104, 44, 17), blob(196, 104, 44, 16), blob(120, 100, 50, 14));
  return casa(W, '#9fc4b0', 98, [
    // El banco de la plaza.
    { d: join(0, rect(14, 12.6, 60, 15.6, 0.8), rect(14, 19, 60, 22, 0.8), rect(14, 24, 60, 27, 0.8)), color: painted('#3f8a5f', 5173), tall: 5, bevel: 1, skin: 0.4, cast: 3 },
    { d: join(0, rod(20, 0, 20, 27, 1.2), rod(54, 0, 54, 27, 1.2)), color: hex('#39404e'), tall: 4, bevel: 1, skin: 0.2 },
    // Las hojas grandes que caen por delante.
    [[30, 96], [70, 92], [166, 92], [212, 95]].map(([x, u], i) => bush(x, u, 22, 8, 5175 + i, { leaves: 34, size: 5, greens: ['#2f7a45', '#4a9a52', '#25663c', '#6cb35e'], drop: 5 })),
    // El puntal de la rama.
    { d: join(0, rod(206, 0, 203, 78, 1.9), rod(214, 0, 203, 78, 1.6), rect(196, 76, 210, 79, 0.8)), color: painted('#d9b98a', 5181), tall: 4, bevel: 1.2, skin: 0.4, cast: 3 },
    f.ivy([[50, 106, 47, 18], [120, 112, 64, 25], [192, 106, 47, 18]], 5183, { size: 5.6, step: 4, greens: ['#2f7a45', '#4a9a52', '#25663c', '#6cb35e', '#3a8a4c'] }),
    // El tronco con sus contrafuertes y las ramas.
    { d: join(7, rect(104, 6, 136, 84, 8), pts([110, 52], [130, 52], [172, -2], [70, -2]), rod(120, 66, 60, 90, 6), rod(120, 70, 206, 84, 5.4), rod(120, 76, 120, 100, 9)), color: corteza, h: (x, y) => 4 + 1.6 * Math.sin((x - 120) * (0.42 + 0.3 * clamp((60 - (H - y)) / 60)) + 0.6 * Math.sin(y * 0.1)), skin: 1, cast: 6 },
    { d: copa, color: hex('#25603a'), tall: 2, bevel: 6, skin: 1.2, cast: 5 },
    f.hedge(0, 70, 0, 22, { seed: 5185, bumps: 5, flowers: ['#f0799a', '#ffffff'], rate: 0.05 }),
    f.hedge(170, W, 0, 22, { seed: 5187, bumps: 5, flowers: ['#f2c23a', '#ffffff'], rate: 0.05 }),
    lejos(W, '#8fb89a', 5189),
  ]);
}

/** La feria de la plaza: tres puestos de artesanos, con guirnaldas y los árboles atrás. */
function feria() {
  const W = 252;
  const barrilete = (x, u, s, a, b, seed) => [
    { d: rod(x, u - 9 * s, x + 2, u - 17 * s, 0.5), color: rgb(b), tall: 4, bevel: 0.4, skin: 0 },
    { d: pts([x, u + 9 * s], [x + 6.4 * s, u + 1 * s], [x, u - 9 * s], [x - 6.4 * s, u + 1 * s]), color: (px, y) => ((px > x) === (H - y > u + 1 * s) ? rgb(a) : rgb(b)), tall: 3.4, bevel: 1, skin: 0.3, cast: 2, seed },
  ];
  const titere = (x, u, color, pelo) => [
    { d: join(0, blob(x - 1.5, u + 13, 0.6), blob(x + 1.5, u + 13, 0.6)), color: hex('#241c22'), tall: 6, bevel: 0.4, skin: 0 },
    { d: blob(x, u + 11.6, 0.9), color: hex('#e8433a'), tall: 6, bevel: 0.7, skin: 0 },
    { d: join(0, blob(x, u + 16, 4.2, 2.6)), color: rgb(pelo), tall: 5, bevel: 1.6, skin: 0.9 },
    { d: blob(x, u + 12.6, 4), color: hex('#f4cba4'), tall: 4.4, bevel: 2.6, skin: 0.3 },
    { d: join(0.6, pts([x - 2.4, u + 9.4], [x + 2.4, u + 9.4], [x + 5.4, u], [x - 5.4, u]), rod(x - 2, u + 7, x - 7, u + 9.4, 1.4), rod(x + 2, u + 7, x + 7, u + 9.4, 1.4)), color: rgb(color), tall: 3.6, bevel: 1.6, skin: 0.4, cast: 2 },
  ];
  const mate = (color) => (x, u) => ({ w: 11, parts: [{ d: rod(x + 6, u + 7, x + 9, u + 15, 0.6), color: hex('#d9dce4'), tall: 5, bevel: 0.5, skin: 0, shine: 0.8 }, { d: join(0, rect(x + 1.6, u + 7, x + 8.4, u + 8.8, 0.6)), color: hex('#e4e7ee'), tall: 5, bevel: 0.6, skin: 0, shine: 0.8 }, { d: blob(x + 5, u + 4.4, 4.8, 4.8), color: rgb(color), tall: 4.4, bevel: 3, skin: 0.4, shine: 0.4 }] });
  const vasija = (color, raya) => (x, u) => ({ w: 14, parts: [{ d: join(1, blob(x + 6.4, u + 5.6, 6.2, 5.6), rect(x + 3.4, u + 9, x + 9.4, u + 14, 1)), color: (px, y) => (Math.abs(((H - y - u) % 5) - 2.5) < 0.7 ? rgb(raya) : rgb(color)), tall: 4.6, bevel: 3, skin: 0.4, shine: 0.3 }] });
  return casa(W, '#9cc3a6', 92, [
    lamparas(4, W - 4, 88, 22, 1.5),
    { d: rod(0, 89.4, W, 89.4, 0.5), color: hex('#5a4a44'), tall: 4, bevel: 0.4, skin: 0 },
    puesto(8, 82, ['#e8567a', '#fff6e6'], '#7a4fa0', [
      c.row(13, 78, 28.6, [mate('#c9563a'), mate('#2f8a7a'), mate('#e0ad45')], 5201, 2),
      barrilete(24, 53, 0.85, '#ffd23f', '#e8433a', 5203), barrilete(45, 53, 0.85, '#5fb8e8', '#ffffff', 5204), barrilete(66, 53, 0.85, '#6fbf5a', '#ff9a4a', 5205),
    ], 5207),
    puesto(90, 162, ['#2f8a9a', '#fff6e6'], '#e0a53a', [titere(104, 29, '#e8433a', '#5a3a2a'), titere(126, 29, '#2f7a5a', '#f2c23a'), titere(148, 29, '#7a4fa0', '#c9402f'),
      { d: join(0, ...[100, 114, 128, 142, 154].flatMap((x, i) => [rod(x, 62, x, 56 - (i % 2) * 2, 0.35), blob(x, 53 - (i % 2) * 2, 2.6)])), color: (x) => [hex('#e8567a'), hex('#5fb8e8'), hex('#6fbf5a'), hex('#ff9a4a'), hex('#b58ae0')][Math.min(4, Math.floor((x - 93) / 14))], tall: 3, bevel: 1.6, skin: 0.2, shine: 0.5 }], 5209),
    puesto(170, 244, ['#f2b23a', '#fff6e6'], '#3f7a9a', [
      c.row(175, 240, 28.6, [vasija('#d9764a', '#fff1dc'), vasija('#3f9a94', '#ffe08a'), vasija('#c9486a', '#ffffff')], 5211, 2),
      c.painting(178, 45, 202, 61, c.landscape('#8fd0f2', '#5a9a5a')), c.painting(210, 45, 234, 61, c.landscape('#f7b98a', '#7a5a9a', '#fff1b0')),
    ], 5213),
    [28, 88, 166, 226].map((x, i) => [bush(x, 74 + 3 * (i % 2), 30, 15, 5215 + i, { leaves: 54, size: 4.4 }), { d: rod(x, 0, x, 66, 2.4), color: painted('#8a7464', 5221 + i), tall: 2, bevel: 1.6, skin: 0.6 }]),
    lejos(W, '#9cc3a6', 5231),
  ]);
}

/** El edificio de categoría: hall de mármol, bronce y balcones con plantas. */
function edificio() {
  const W = 220;
  const hall = rect(80, 2, 140, 77, 1);
  return casa(W, '#d6cdbd', FULL, [
    houseNumber(154, 66, '1910'),
    intercom(154, 44, 8),
    { d: cut(hall, join(0, rect(83, 5, 108.6, 74, 0.6), rect(111.4, 5, 137, 74, 0.6))), color: hex('#c9973c'), tall: 1.8, bevel: 1, skin: 0.2, shine: 0.7, cast: 3 },
    oro(join(0, rod(105.6, 30, 105.6, 48, 1.1), rod(114.4, 30, 114.4, 48, 1.1)), { tall: 4 }),
    adentro(c.hangingLamp(96, 58, 76, ORO), pot(94, 5241, { kind: 'arbolito', size: 0.8, color: '#ffffff' }), c.painting(118, 34, 134, 54, c.dogPortrait)),
    { d: hall, color: (x, y) => (H - y < 9 ? ((Math.floor(x / 6) + Math.floor((H - y) / 3)) % 2 ? hex('#f4ecdc') : hex('#4a4a52')) : hex('#eadbc0')), h: () => -3, skin: 0.2, flat: true, lit: hex('#ffd792') },
    { d: rect(68, -3, 152, 92, 0.6), color: (x, y) => mixColor(hex('#4f6a62'), hex('#dfeae2'), 0.7 * smooth(0.1, 0.02, Math.abs(fbm(x, y, 20, 3, 5243)))), tall: 1.4, bevel: 1, skin: 0.1, shine: 0.7, cast: 2.4 },
    [34, 186].map((x, i) => [
      f.balcony(x - 26, x + 26, 101, { color: '#fff8ea', seed: 5245 + i, plants: { dx: i ? 8 : -8, w: 13, flowers: ['#f0799a', '#ffffff'] } }),
      windowAt(x, 104, 38, 44, { trim: '#fff8ea', frame: '#3f4a48', curtain: '#fbe9c8', panes: 3, seed: 5247 + i, sill: false }),
      windowAt(x, 32, 38, 44, { trim: '#fff8ea', frame: '#3f4a48', blind: ['#ece6d8', 0.3 + 0.25 * i], bars: { step: 5.6, color: '#3f4a48' }, seed: 5249 + i }),
      f.hedge(x - 30, x + 30, 0, 21, { seed: 5251 + i, bumps: 5 }),
    ]),
    windowAt(110, 108, 40, 34, { trim: '#fff8ea', frame: '#3f4a48', lace: true, seed: 5253 }),
    { d: rect(0, -3, W, FULL, 0.4), ...blocks({ seed: 5255, size: [40, 16], color: '#dcd3c3' }), flat: true },
  ]);
}

/** Un arco en punta, de los góticos. */
const ojiva = (x, u0, w, u1, alto) => within((px, y) => {
  const u = H - y;
  const r = (w * w) / 4 / w + (alto * alto) / w;
  const lado = u < u1 ? w / 2 - Math.abs(px - x) : r - Math.hypot(Math.abs(px - x) + r - w / 2, u - u1);
  return Math.min(lado, u - u0);
}, [x - w / 2, Y(u1 + alto), x + w / 2, Y(u0)]);

/** La facultad que parece una catedral: ojivas, rosetón y pináculos. */
function facultad() {
  const W = 240;
  const x = 120;
  const vitral = (k, u0, w, u1, alto, seed) => [
    { d: both(ojiva(k, u0, w, u1, alto), join(0, rect(k - 0.7, u0, k + 0.7, u1 + alto, 0.2), ...[0.3, 0.6].map((t) => rect(k - w, lerp(u0, u1, t) - 0.6, k + w, lerp(u0, u1, t) + 0.6, 0.2)))), color: hex('#4a4250'), tall: 2.6, bevel: 0.5, skin: 0.1 },
    { d: ojiva(k, u0, w, u1, alto), color: (px, y) => mixColor(hex(['#5f8fb8', '#e8b85a', '#c9566a', '#5f9a7a'][Math.floor(hash(Math.floor(px / 4.4), Math.floor(y / 6), seed) * 4)]), hex('#2f3a56'), 0.2), h: () => -1, skin: 0.2, shine: 0.7, flat: true, lit: hex('#ffcf86') },
    { d: ojiva(k, u0 - 3, w + 7, u1, alto + 4.4), color: painted('#e6dcc8', seed), tall: 2.8, bevel: 1.6, skin: 0.5, cast: 4 },
  ];
  const pinaculo = (k, u, h) => ({ d: join(0, rect(k - 5, 0, k + 5, u, 0.8), pts([k - 6.4, u - 1], [k + 6.4, u - 1], [k, u + h]), blob(k, u + h, 1.6), ...[0.34, 0.66].map((t) => rect(k - 6.4 * (1 - t) - 1, u + h * t - 1, k + 6.4 * (1 - t) + 1, u + h * t + 0.8, 0.5))), color: painted('#ddd2bc', k), tall: 4.4, bevel: 1.8, skin: 0.6, cast: 5 });
  return casa(W, '#a8604a', 122, [
    // El rosetón.
    { d: join(0, ...Array.from({ length: 8 }, (_, i) => rod(x, 104, x + 9 * Math.cos((i * Math.PI) / 4), 104 + 9 * Math.sin((i * Math.PI) / 4), 0.7)), blob(x, 104, 2.2)), color: hex('#ddd2bc'), tall: 5, bevel: 0.7, skin: 0.2 },
    { d: blob(x, 104, 9.4), color: (px, y) => hex(['#e8b85a', '#5f8fb8', '#c9566a', '#5f9a7a'][(Math.floor(((Math.atan2(H - y - 104, px - x) + Math.PI) / Math.PI) * 4) % 4 + 4) % 4]), tall: 3.6, bevel: 0.6, skin: 0.1, shine: 0.7, flat: true, lit: hex('#ffcf86') },
    { d: blob(x, 104, 12.6), color: painted('#e6dcc8', 5261), tall: 3.8, bevel: 1.8, skin: 0.4, cast: 3 },
    f.sign(82, 158, 74, 86, 'FACULTAD', { bg: '#e6dcc8', fg: '#5a3426', cap: 8, seed: 5263, out: 3 }),
    [5, 74, 166, 235].map((k, i) => pinaculo(k, i % 3 ? 112 : 104, 19)),
    escalera(84, 156, 3, 4, '#cfc4ae', 5265),
    // La puerta, en punta.
    oro(join(0, blob(x - 4, 34, 1.5), blob(x + 4, 34, 1.5)), { tall: 5 }),
    { d: both(ojiva(x, 11, 38, 44, 22), join(0, rect(x - 0.7, 0, x + 0.7, 80, 0.2), ...[20, 34, 48].map((u) => rect(x - 20, u - 0.9, x + 20, u + 0.9, 0.3)))), color: hex('#3a2a28'), tall: 3.4, bevel: 0.6, skin: 0.2 },
    { d: ojiva(x, 11, 38, 44, 22), color: painted('#8a4a34', 5269), tall: 2, bevel: 1, skin: 0.6, shine: 0.2 },
    { d: ojiva(x, 8, 50, 45, 29), color: painted('#e6dcc8', 5271), tall: 2.6, bevel: 2.2, skin: 0.5, cast: 4 },
    [26, 53, 187, 214].map((k, i) => vitral(k, 28, 14, 66, 13, 5273 + i)),
    molding(0, W, [[90, 94, 3.4]], '#e6dcc8', { seed: 5281, cast: 4 }),
    { d: pts([70, 94], [170, 94], [x, 132]), color: painted('#b56a50', 5283), tall: 2, bevel: 1.6, skin: 0.7, cast: 5 },
    f.balustrade(0, 68, 94, '#ddd2bc', { seed: 5285, h: 13 }), f.balustrade(172, W, 94, '#ddd2bc', { seed: 5287, h: 13 }),
    { d: rect(0, -3, W, 15, 0.4), ...blocks({ seed: 5289, size: [26, 8], color: '#c3b8a2' }), tall: 1.6, cast: 2 },
    brickWall(0, W, 96, { seed: 5291, colors: ['#a8573e', '#b9684c', '#964a34'] }),
  ]);
}

// ================================================================== negocios

const BASE = { trim: '#fff6e6', stripes: ['#2b3358', '#fff6e6'], front: '#2b3358' };

const bomboneria = () => local({
  ...BASE, w: 184, wall: '#f3b9c4', seed: 5300, name: 'BOMBONERÍA', board: { bg: '#5a2f2a', fg: '#ffe3c0', edge: '#ffb8c8', cap: 9.4, lit: '#ffe3c0' }, stripes: ['#c9486a', '#fff6e6'], front: '#5a2f2a', back: '#ffe6d2', panes: 1, side: 'left',
  above: f.cornice(0, 184, 122, '#fff6e6', { seed: 5301 }),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 38, [bombones('#c9486a', 3, 2), c.cake('#fbe9ef', '#7a4326'), bombones('#e0ad45', 3, 2)], 5303, 4),
    c.board(x0, x1, u0 + 38, '#5a2f2a'),
    c.row(x0 + 4, x1 - 4, u0 + 17, [c.jar(['#e8567a', '#ffd23f', '#5fb8e8'], ORO), c.jar(['#6a3a26', '#f4dcb8'], ORO), c.jar(['#7fcf8a', '#ffffff'], ORO)], 5305, 3),
    c.board(x0, x1, u0 + 17, '#5a2f2a'),
    c.row(x0 + 3, x1 - 3, u0 + 1, [bombones('#2f7a8a', 4, 1)], 5307, 3),
  ),
});

/** La galería de arte: cuadros, y una escultura que nadie entiende. */
const galeriaArte = () => local({
  ...BASE, w: 214, wall: '#f2f0ec', seed: 5320, name: 'GALERÍA DE ARTE', board: { bg: '#2b2b33', fg: '#ffffff', cap: 8.6, lit: '#ffffff' }, stripes: null, front: '#2b2b33', back: '#fbf8f2', lit: '#fff0cc', panes: 1,
  above: [lamparas(24, 190, 121, 9, 1.8), molding(0, 214, [[124, 128, 2.4]], '#ffffff', { seed: 5321, cast: 3 })].flat(9),
  goods: (x0, x1, u0) => {
    const manchas = (pal, s) => (u, v) => rgb(pal[Math.min(pal.length - 1, Math.floor(clamp(0.5 + 1.1 * fbm(u * 20, v * 20, 7, 2, s)) * pal.length))]);
    const lunas = (u, v) => { const k = Math.hypot((u - 0.42) * 1.15, v - 0.5); return Math.hypot(u - 0.82, v - 0.78) < 0.1 ? rgb('#ff9a4a') : rgb(['#ffe08a', '#e8567a', '#7a4fa0', '#2f6f8a'][Math.min(3, Math.floor(k * 6.5))]); };
    return adentro(
      // La escultura: tres aros en equilibrio.
      { d: join(0, ring(blob(x1 - 22, u0 + 25, 8), blob(x1 - 22, u0 + 25, 4.4)), ring(blob(x1 - 15, u0 + 38, 6), blob(x1 - 15, u0 + 38, 3)), blob(x1 - 24, u0 + 40, 3.4)), color: hex('#e8703a'), tall: 4, bevel: 2, skin: 0.3, shine: 0.5, cast: 2 },
      { d: rect(x1 - 32, u0 - 1, x1 - 10, u0 + 17, 0.8), color: hex('#ffffff'), tall: 3, bevel: 1, skin: 0.2, cast: 2 },
      c.painting(x0 + 5, u0 + 14, x0 + 41, u0 + 54, manchas(['#2f6f8a', '#ffd76a', '#e8567a', '#fff6e6', '#3f9a7a'], 5323)),
      c.painting(x0 + 49, u0 + 28, x0 + 79, u0 + 54, lunas),
      c.painting(x0 + 52, u0 + 3, x0 + 76, u0 + 23, c.landscape('#8fd0f2', '#5a9a5a')),
      c.painting(x0 + 86, u0 + 20, x0 + 110, u0 + 52, c.dogPortrait),
    );
  },
});

const joyeria = () => local({
  ...BASE, w: 176, wall: '#3f5a86', seed: 5340, name: 'JOYERÍA', board: { bg: '#1f2a4a', fg: '#ffdf8a', edge: ORO, cap: 10.4, lit: '#ffdf8a' }, stripes: ['#1f2a4a', '#ffe9b8'], front: '#1f2a4a', back: '#efe4f4', lit: '#fff0c4', panes: 1,
  above: f.cornice(0, 176, 122, '#e8d9b0', { seed: 5341 }),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 29, [collar('#4fb8e8'), collar('#e8436a'), collar('#5fcf8a')], 5343, 5),
    c.board(x0, x1, u0 + 29, '#c9b8d8'),
    c.row(x0 + 4, x1 - 4, u0 + 3, [anillo('#dff4ff'), anillo('#ff7a9a', '#2f6f5a'), anillo('#7fe0ff', '#7a4fa0')], 5345, 5),
    c.board(x0, x1, u0 + 3, '#c9b8d8'),
  ),
});

const perfumeria = () => local({
  ...BASE, w: 186, wall: '#b9a4d6', seed: 5360, name: 'PERFUMERÍA', board: { bg: '#fff6ff', fg: '#6a3f9a', edge: '#b58ae0', cap: 9.2 }, stripes: ['#8a5fc0', '#fff6ff'], front: '#6a4a8a', back: '#fdeef6', panes: 2,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 42, [frasco('#f08fb0', ORO, 1), frasco('#7fd0e0', '#ffffff', 0), frasco('#ffd06a', '#8a2436', 2)], 5361, 4),
    c.board(x0, x1, u0 + 42, '#e8d6f0'),
    c.row(x0 + 4, x1 - 4, u0 + 21, [frasco('#9ad68a', ORO, 2), frasco('#c98ae8', '#ffffff', 1), frasco('#ff9a7a', ORO, 0)], 5363, 4),
    c.board(x0, x1, u0 + 21, '#e8d6f0'),
    c.row(x0 + 4, x1 - 4, u0 + 1, [frasco('#5fa0e8', ORO, 0), frasco('#f7b8d0', '#6a3f9a', 2), frasco('#8ae0c0', ORO, 1)], 5365, 4),
  ),
});

const altaCostura = () => local({
  ...BASE, w: 206, wall: '#dfe0d2', seed: 5380, name: 'ALTA COSTURA', board: { bg: '#8a2436', fg: '#ffe9c4', edge: ORO, cap: 9.2, lit: '#ffe9c4' }, stripes: ['#8a2436', '#fff6e6'], front: '#8a2436', back: '#f7e4d0', panes: 1,
  goods: (x0, x1, u0) => adentro(
    vestido(lerp(x0, x1, 0.17), u0 + 1, 1.22, '#e8436a', '#ffe08a', 0), vestido(lerp(x0, x1, 0.5), u0 + 1, 1.22, '#2f8a9a', '#dff4ff', 1), vestido(lerp(x0, x1, 0.83), u0 + 1, 1.22, '#f2c23a', '#ffffff', 2),
    { d: join(0, pts([x0 - 1, u0 + 70], [x0 + 10, u0 + 70], [x0 + 2, u0 + 4], [x0 - 1, u0 + 4]), pts([x1 + 1, u0 + 70], [x1 - 10, u0 + 70], [x1 - 2, u0 + 4], [x1 + 1, u0 + 4])), color: (x) => mixColor(hex('#c9a08a'), hex('#fff0dc'), 0.5 + 0.5 * Math.sin(x * 1.6)), h: (x) => 1.4 + 0.8 * Math.sin(x * 1.6), skin: 0.3 },
  ),
});

/** El spa canino: un caniche en la bañadera, con espuma hasta las orejas. */
const spaCanino = () => local({
  ...BASE, w: 204, wall: '#8fd0c8', seed: 5400, name: 'SPA CANINO', board: { bg: '#f0799a', fg: '#ffffff', edge: '#ffffff', cap: 10.2, lit: '#ffffff' }, stripes: ['#f0799a', '#ffffff'], front: '#2f7a7a', back: '#e4f6f4', panes: 1, side: 'left',
  above: [hueso(102, 126, 1.6, { color: hex('#ffffff'), shine: 0.3 }), molding(0, 204, [[116, 119.6, 2]], '#ffffff', { seed: 5401, cast: 3 })].flat(9),
  outside: c.chalkboard(178, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'RULOS'], { w: 22, h: 30 }),
  goods: (x0, x1, u0) => {
    const m = lerp(x0, x1, 0.42);
    const burbuja = (x, u, r) => ({ d: blob(x, u, r), color: (px, y) => mixColor(hex('#ffffff'), hex('#a8e0f4'), clamp(Math.hypot(px - x + r * 0.3, H - y - u - r * 0.3) / r)), tall: 6, bevel: r, skin: 0, shine: 0.9, cast: 1 });
    return adentro(
      [[-22, 25, 5], [-13, 27, 6], [-4, 25, 5], [6, 27, 6.4], [15, 25.4, 5.4], [23, 26, 4.4], [-27, 38, 2.4], [28, 42, 3], [20, 52, 2.2], [-20, 50, 2.8]].map(([d, u, r]) => burbuja(m + d, u0 + u, r)),
      oro(join(0, blob(m - 20, u0 + 1.6, 2.6), blob(m + 20, u0 + 1.6, 2.6)), { tall: 4 }),
      { d: join(1, both(blob(m, u0 + 22, 29, 20), rect(m - 30, u0 + 1, m + 30, u0 + 21, 1)), rect(m - 31, u0 + 19, m + 31, u0 + 23, 1.6)), color: hex('#ffffff'), tall: 5, bevel: 3, skin: 0.2, shine: 0.6, cast: 3 },
      perro(m, u0 + 17, 1.7, '#f7c3d2', { oreja: 'pompon', hocico: '#fff1f4' }),
      c.row(x1 - 34, x1 - 3, u0 + 40, [frasco('#7fd0e0', '#ffffff', 0), frasco('#ffd06a', '#ffffff', 1)], 5405, 2),
      c.board(x1 - 36, x1, u0 + 40, '#2f7a7a'),
      c.row(x1 - 34, x1 - 3, u0 + 18, [frasco('#9ad68a', '#ffffff', 1), frasco('#c98ae8', '#ffffff', 0)], 5407, 2),
      c.board(x1 - 36, x1, u0 + 18, '#2f7a7a'),
    );
  },
});

const marroquineria = () => local({
  ...BASE, w: 196, wall: '#d9b48a', seed: 5420, name: 'MARROQUINERÍA', board: { bg: '#3f5a4a', fg: '#ffe9b8', edge: ORO, cap: 8.4, lit: '#ffe9b8' }, stripes: ['#3f5a4a', '#fff1d6'], front: '#3f5a4a', back: '#f7e6c8', panes: 2,
  above: f.cornice(0, 196, 122, '#fff1d6', { seed: 5421 }),
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 4, x1 - 4, u0 + 36, [cartera('#c9302a'), cartera('#2f6f8a'), cartera('#e0a53a', '#ffffff'), cartera('#3f8a5a')], 5423, 3),
    c.board(x0, x1, u0 + 36, '#8a5a34'),
    c.row(x0 + 4, x1 - 4, u0 + 1, [valija('#b5602a'), valija('#2f5f7a', 22, 24), valija('#8a2436')], 5425, 3),
  ),
});

// ================================================================== murales

const gatoMural = (x, u, s, color, ojos, dir, seed) => [
  pintado(join(0, ...[-1.7, 1.7].map((d) => blob(x + d * s, u + 13.4 * s, 0.4 * s, 1 * s))), '#241c2c', seed),
  pintado(join(0, ...[-1.7, 1.7].map((d) => blob(x + d * s, u + 13.4 * s, 1.15 * s))), ojos, seed + 1),
  { ...pintado(join(1.4 * s, blob(x, u + 5 * s, 5.2 * s, 5.6 * s), blob(x, u + 13 * s, 4.4 * s, 3.8 * s), ...[-1, 1].map((k) => pts([x + 1 * s * k, u + 15 * s], [x + 4.3 * s * k, u + 14 * s], [x + 3.9 * s * k, u + 20 * s])), rod(x + 4 * s * dir, u + 1.6 * s, x + 9 * s * dir, u + 2 * s, 1.1 * s), rod(x + 9 * s * dir, u + 2 * s, x + 10.4 * s * dir, u + 9 * s, 1 * s)), color, seed + 2), soft: false },
];
/** Los gatos de Recoleta, dueños de la noche: la luna, los cipreses y las cúpulas. */
function paredonGatos() {
  const W = 232;
  const top = 94;
  const cipres = (x, h, s) => pintado(within((px, y) => { const t = (H - y - 24) / h; return t < 0 || t > 1 ? -1 : 7.4 * Math.sin(Math.PI * Math.pow(t, 0.62)) ** 0.8 - Math.abs(px - x); }, [x - 8, Y(24 + h), x + 8, Y(24)]), '#1f5a5a', s);
  return casa(W, '#3a3f86', top, [
    gatoMural(38, 28, 1.7, '#f2a04a', '#d8f08a', -1, 5441), gatoMural(82, 28, 1.35, '#f4efe6', '#7fd0f0', 1, 5445), gatoMural(122, 28, 1.85, '#2a2440', '#ffe08a', 1, 5449), gatoMural(166, 28, 1.4, '#a8adc0', '#ffd23f', -1, 5453), gatoMural(200, 28, 1.7, '#e8708a', '#d8f08a', 1, 5457),
    pintado(rect(-2, 22, W + 2, 28, 0.6), '#f3e4c4', 5461),
    pintado(join(0, ...Array.from({ length: 12 }, (_, i) => rect(i * 20 + 3, 8, i * 20 + 13, 23, 1))), '#cdbce0', 5463),
    pintado(cut(blob(143, 76, 13), blob(149, 80, 11)), '#ffe9a0', 5465),
    pintado(join(0, ...[[18, 82], [62, 76], [104, 84], [180, 82], [218, 74], [84, 68]].map(([x, u]) => f.star(x, u, 3.4, x))), '#ffe9a0', 5467),
    [12, 60, 102, 146, 184, 222].map((x, i) => cipres(x, [44, 36, 48, 38, 46, 40][i], 5469 + i)),
    tabla(-1, top - 1, W + 1, top + 4, '#f3e4c4', 5477, { cast: 4 }),
    plinth(0, W, 9, '#8d8a84', { seed: 5479 }),
    wall(0, W, top, '#41479a', { seed: 5481, rough: 0.8 }),
  ]);
}

/** Siete perros, siete correas y una mano sola. */
function paredonCorreas() {
  const W = 244;
  const top = 92;
  const lista = [[24, 1.15, '#f4efe6', 'pompon'], [54, 1.5, '#5a6a8a', 'parada'], [86, 1.0, '#f2a04a', 'parada'], [114, 1.55, '#e8708a', 'caida'], [146, 1.1, '#ffd76a', 'caida'], [172, 1.4, '#2a2440', 'caida']];
  const cara = (x, s, color, oreja, seed) => {
    const h = 14 + 19 * s;
    const orejas = { caida: [-1, 1].map((k) => blob(x + 8 * s * k, h - 1 * s, 2.8 * s, 6.4 * s)), parada: [-1, 1].map((k) => pts([x + 2 * s * k, h + 5 * s], [x + 8 * s * k, h + 3 * s], [x + 7.4 * s * k, h + 13 * s])), pompon: [...[-1, 1].map((k) => blob(x + 8.6 * s * k, h - 1 * s, 4.2 * s, 5.4 * s)), blob(x, h + 8 * s, 5.4 * s, 4.4 * s)] }[oreja];
    return [
      pintado(join(0, blob(x - 3 * s, h + 1.4 * s, 1.1 * s, 1.5 * s), blob(x + 3 * s, h + 1.4 * s, 1.1 * s, 1.5 * s), blob(x, h - 2 * s, 2 * s, 1.4 * s)), oreja === 'caida' && color === '#2a2440' ? '#ffe9a0' : '#241c2c', seed),
      pintado(join(0, blob(x, h - 7 * s, 1.9 * s, 2.6 * s)), '#ff8a9a', seed + 1),
      pintado(blob(x, h - 3.6 * s, 4.6 * s, 3.8 * s), color === '#2a2440' ? '#6a5f8a' : '#fffaf0', seed + 2),
      pintado(rect(x - 6.4 * s, h - 11 * s, x + 6.4 * s, h - 8 * s, 1.2), '#e8433a', seed + 3),
      { ...pintado(join(0.6, ...orejas), oreja === 'caida' ? darker(color, 0.25) : color, seed + 4), soft: false },
      { ...pintado(join(2 * s, blob(x, h, 8 * s, 7.4 * s), blob(x, 12 + 5 * s, 8 * s, 9 * s)), color, seed + 5), soft: false },
    ];
  };
  const mano = [220, 62];
  return casa(W, '#7fcfe0', top, [
    // La mano, con todas las correas.
    pintado(join(0.6, ...[0, 1, 2, 3].map((i) => rect(mano[0] - 9, mano[1] - 7 + i * 4.4, mano[0] + 2, mano[1] - 3.4 + i * 4.4, 1.6))), '#e8a878', 5501),
    { ...pintado(join(2, blob(mano[0] + 2, mano[1] + 1, 8, 9.4), rod(mano[0] + 4, mano[1] + 2, W + 6, mano[1] + 12, 6)), '#f0b888', 5503), soft: false },
    lista.map(([x, s, color, oreja], i) => cara(x, s, color, oreja, 5505 + i * 7)),
    lista.map(([x, s], i) => pintado(rod(x, 14 + 10 * s, mano[0] - 4, mano[1] - 4 + i * 2, 0.9), ['#e8433a', '#7a4fa0', '#2f7a5a', '#e8433a', '#7a4fa0', '#2f7a5a'][i], 5551 + i)),
    pintado(within((x, y) => 17 + 2.4 * Math.sin(x / 13) - (H - y), [0, Y(21), W, Y(8)]), '#5fb85a', 5561),
    pintado(join(1, blob(40, 80, 11, 4), blob(50, 83, 8, 4), blob(150, 82, 12, 4), blob(162, 79, 8, 3.4)), '#ffffff', 5563),
    tabla(-1, top - 1, W + 1, top + 4, '#2f7a8a', 5565, { cast: 4 }),
    plinth(0, W, 9, '#8d8a84', { seed: 5567 }),
    wall(0, W, top, '#8ad6e6', { seed: 5569, rough: 0.8 }),
  ]);
}

/** El muro del palacio: piedra, balaustrada y la enredadera que se asoma. Con lugar para una cartelera. */
function paredonPiedra() {
  const W = 188;
  return casa(W, '#d9cdb4', 98, [
    f.ivy([[10, 84, 16, 9], [178, 82, 16, 11]], 5581, { flowers: ['#f0799a', '#ffffff'], rate: 0.1 }),
    f.balustrade(0, W, 78, '#f6ecd6', { seed: 5583, posts: 3, h: 16 }),
    molding(0, W, [[73, 79, 3.4]], '#f6ecd6', { seed: 5585, cast: 4 }),
    plinth(0, W, 11, '#b3a68c', { seed: 5587 }),
    { d: rect(0, -3, W, 76, 0.4), ...blocks({ seed: 5589, size: [31, 13], color: '#d9cdb4' }), flat: true, soft: true },
    f.hedge(0, W, 70, 92, { seed: 5591, bumps: 6 }),
  ], { panel: 94 });
}

// ================================================================== esquinas

const tazaFina = (color) => (x, u) => ({
  w: 17,
  parts: [
    { d: rect(x + 1, u + 6.4, x + 13, u + 7.6, 0.4), color: hex(ORO), tall: 3.4, bevel: 0.4, skin: 0, shine: 0.7 },
    { d: join(0, both(blob(x + 7, u + 8.4, 6.4, 7.6), rect(x, u + 1, x + 14, u + 8.4, 0.4)), ring(blob(x + 13.4, u + 5.4, 2.8), blob(x + 13.4, u + 5.4, 1.5)), rect(x - 0.4, u - 0.4, x + 14.4, u + 1.2, 0.5)), color: rgb(color), tall: 2.8, bevel: 1.6, skin: 0.2, shine: 0.6 },
  ],
});

/** El café de la plaza, con las mesitas debajo del gomero. */
const esquinaGomero = () => esquina({
  side: 'left', wall: '#f0d8a8', trim: '#fffaf0', front: '#2f5f4a', name: 'CAFÉ DEL GOMERO', board: { bg: '#2f5f4a', fg: '#fff1c4', edge: ORO, cap: 8.8, lit: '#fff1c4' }, stripes: ['#2f7a5a', '#fffaf0'], back: '#f7dca4', lit: '#ffd08a', seed: 5600,
  above: f.cornice(0, 196, 121, '#fffaf0', { seed: 5601 }),
  outside: [c.bistro(72, { table: '#ffffff', chair: '#2f7a5a' }), topiario(112, 5603), c.bistro(152, { table: '#ffffff', chair: '#2f7a5a' })].flat(9),
  goods: (x0, x1, u0) => adentro(
    [0.2, 0.5, 0.8].map((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 50, u0 + 64, ORO)),
    c.row(x0 + 5, x1 - 5, u0 + 28, [tazaFina('#ffffff'), c.medialuna(), tazaFina('#f7c3d2')], 5609, 3),
    c.board(x0, x1, u0 + 28, '#8a5a34'),
    c.row(x0 + 5, x1 - 5, u0 + 6, [c.cake('#fbe9ef', '#c9486a'), c.loaf(12, 6), c.cake('#f7e6b0', '#7a4326')], 5611, 3),
    c.board(x0, x1, u0 + 6, '#8a5a34'),
  ),
});

/** La casa de remates: arañas, relojes, sillones y el martillo. */
const esquinaRemates = () => esquina({
  side: 'right', wall: '#8a3a44', trim: '#f3e2bc', front: '#3a2430', name: 'REMATES Y TESOROS', board: { bg: '#3a2430', fg: '#ffdf9a', edge: ORO, cap: 8, lit: '#ffdf9a' }, stripes: ['#3a2430', '#f3e2bc'], back: '#e8cfa0', lit: '#ffc878', seed: 5620,
  above: f.cornice(0, 196, 121, '#f3e2bc', { seed: 5621 }),
  goods: (x0, x1, u0) => {
    const arana = (x, u) => [
      { d: join(0, ...[-9, -4.6, 0, 4.6, 9].map((d) => f.flame(x + d, u + 3 - Math.abs(d) * 0.1, 1.2, 4))), color: hex('#fff0b8'), tall: 4, bevel: 0.8, skin: 0, glow: 0.4 },
      oro(join(0.4, ...[-9, -4.6, 4.6, 9].map((d) => rod(x, u - 3, x + d, u + 1.6, 0.7)), rod(x, u - 4, x, u + 14, 0.7), blob(x, u - 4.6, 1.8))),
    ];
    return adentro(
      arana(lerp(x0, x1, 0.24), u0 + 47), arana(lerp(x0, x1, 0.76), u0 + 47),
      c.painting(lerp(x0, x1, 0.5) - 13, u0 + 28, lerp(x0, x1, 0.5) + 13, u0 + 60, c.dogPortrait),
      c.gramophone(x0 + 5, u0, 0.8),
      c.tableLamp(x0 + 56, u0, 24, '#2f7a6a'),
      // El sillón de los reyes.
      oro(ring(join(1, blob(x1 - 26, u0 + 26, 9, 10), rect(x1 - 35, u0 + 12, x1 - 17, u0 + 26, 1)), join(1, blob(x1 - 26, u0 + 26, 7, 8), rect(x1 - 33, u0 + 13, x1 - 19, u0 + 26, 1))), { tall: 3.4 }),
      { d: join(0, rect(x1 - 38, u0 + 10, x1 - 14, u0 + 15, 1.6), join(1, blob(x1 - 26, u0 + 26, 7.6, 8.6), rect(x1 - 33.6, u0 + 13, x1 - 18.4, u0 + 26, 1))), color: hex('#c22f3f'), tall: 2.8, bevel: 1.6, skin: 0.6 },
      oro(join(0, rod(x1 - 36, u0, x1 - 35, u0 + 11, 1.2), rod(x1 - 16, u0, x1 - 17, u0 + 11, 1.2)), { tall: 2.4 }),
    );
  },
});

export const RECOLETA = {
  'palacio-alvear': palacio,
  'embajada-canina': embajada,
  'gran-hotel': granHotel,
  museo,
  'plaza-gomero': plazaGomero,
  'feria-artesanos': feria,
  'edificio-marmol': edificio,
  facultad,
  bomboneria,
  'galeria-arte': galeriaArte,
  joyeria,
  perfumeria,
  'alta-costura': altaCostura,
  'spa-canino': spaCanino,
  marroquineria,
  'paredon-gatos': paredonGatos,
  'paredon-correas': paredonCorreas,
  'paredon-piedra': paredonPiedra,
  'esquina-gomero': esquinaGomero,
  'esquina-remates': esquinaRemates,
};
