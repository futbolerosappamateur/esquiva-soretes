// Las casas de La Boca: conventillos de chapa pintada con lo que sobraba de los barcos, escaleras y
// balcones de madera, la cantina, el astillero y los murales del puerto. Se arman igual que las demás
// (ver casas.mjs). Todo inventado: ni escudos, ni marcas, ni cuadros de nadie.
import { both, cut, join, poly, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, noise, range, roundEdge, smooth } from '../plastilina/plastilina.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, brickWall, bush, darker, door, flowerBox, grow, H, houseNumber, knob, lighter, meter, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
/** Altura del piso de arriba: donde van los balcones de madera. */
const ALTOS = 98;

const AZUL = '#23559e';
const ORO = '#f2b92e';

// ================================================================== chapa y madera

/** Relieve de la chapa acanalada. */
const canal = (x, step) => 0.95 * Math.cos((x / step) * Math.PI * 2);

/**
 * Chapa acanalada pintada, de x0 a x1 y de u0 a u1. Se nota dónde empieza cada hoja, los clavos y
 * el óxido, que baja desde las juntas y sube desde la vereda.
 */
export function chapa(x0, x1, u0, u1, color, { seed = 1, step = 5.2, hoja = [31, 47], rust = 0.5, shape = null, ...more } = {}) {
  const base = rgb(color);
  const [dark, light, oxide] = [darker(base, 0.42), lighter(base, 0.34), hex('#a4532c')];
  const sheet = (x, y) => {
    const i = Math.floor((x - x0) / hoja[0]);
    const up = H - y - u0 + 17 * (hash(i, 1, seed) - 0.5);
    return { i, j: Math.floor(up / hoja[1]), left: x - x0 - i * hoja[0], low: ((up % hoja[1]) + hoja[1]) % hoja[1] };
  };
  return {
    d: shape ?? rect(x0, u0, x1, u1, 0.4),
    color: (x, y) => {
      const s = sheet(x, y);
      const tone = hash(s.i, s.j, seed + 2) - 0.5;
      let out = mixColor(base, tone > 0 ? light : dark, Math.abs(tone) * 0.34);
      // El fondo de cada canal es más oscuro, y la pintura está gastada en los lomos.
      out = mixColor(out, dark, 0.34 * smooth(0.1, -1, canal(x, step)));
      out = mixColor(out, light, 0.3 * smooth(0.12, 0.5, fbm(x * 1.6, y * 0.3, 7, 3, seed + 3)) * smooth(0, 1, canal(x, step)));
      const drip = smooth(-0.05, 0.45, fbm(x * 2.2, y * 0.25, 8, 3, seed + 5));
      const edge = Math.max(smooth(9, 0, hoja[1] - s.low), 0.9 * smooth(15, 0, H - y - u0));
      return mixColor(out, oxide, clamp(rust * drip * edge * 1.5));
    },
    h: (x, y) => {
      const s = sheet(x, y);
      // La hoja de arriba monta sobre la de abajo.
      const nail = Math.hypot(((((x / step) % 1) + 1) % 1 - 0.02) * step, s.low - 3);
      return canal(x, step) - 0.9 * smooth(0.9, 0, s.low) + 0.5 * smooth(1.6, 0, s.left) + (s.i % 2 === 0 ? 0.6 * smooth(0.8, 0.3, nail) : 0) + 0.35 * noise(x / 13, y / 13, seed + 7);
    },
    skin: 0.35,
    shine: 0.14,
    flat: true,
    soft: true,
    ...more,
  };
}

/** Tabla de madera pintada, acostada o parada. */
export const tabla = (x0, u0, x1, u1, color, seed = 1, more = {}) => ({ d: rect(x0, u0, x1, u1, 0.8), color: wood(color, seed, { across: x1 - x0 > u1 - u0 }), tall: 1.6, bevel: 1.1, skin: 0.5, shine: 0.1, cast: 2.6, ...more });

/** Balcón corrido de madera: piso, tirantes, baranda de listones y los postes que lo sostienen. */
function balcon(x0, x1, { u = ALTOS, piso = '#8c4a30', baranda = '#f0c23a', postes = [], poste = baranda, seed = 1, listones = 7, cosas = [] } = {}) {
  const n = Math.max(3, Math.round((x1 - x0) / listones));
  const sticks = Array.from({ length: n + 1 }, (_, i) => rect(lerp(x0 + 2, x1 - 2, i / n) - 0.95, u + 3, lerp(x0 + 2, x1 - 2, i / n) + 0.95, u + 24, 0.5));
  const m = Math.round((x1 - x0) / 21);
  const beams = Array.from({ length: m }, (_, i) => lerp(x0 + 5, x1 - 5, i / (m - 1))).map((x) => rect(x - 1.7, u - 6.4, x + 1.7, u - 2, 0.6));
  return [
    ...cosas,
    tabla(x0 - 1, u + 23, x1 + 1, u + 26.4, baranda, seed + 1, { tall: 2.2, cast: 3 }),
    { d: join(0, ...sticks), color: wood(baranda, seed + 2), tall: 1.3, bevel: 0.8, skin: 0.4, shine: 0.1, cast: 2.6 },
    ...postes.map((x, i) => tabla(x - 1.9, -1, x + 1.9, u, poste, seed + 10 + i, { tall: 2, cast: 4 })),
    tabla(x0 - 2, u - 2.4, x1 + 2, u + 3, piso, seed + 3, { tall: 2.8, cast: 9 }),
    { d: join(0, ...beams), color: wood(darker(piso, 0.12), seed + 4), tall: 1.6, bevel: 0.9, skin: 0.4, cast: 5 },
  ];
}

/** Escalera de madera al costado de la casa: sube de (x0, vereda) a (x1, u). */
function escalera(x0, x1, u, { color = '#d9533b', baranda = '#f4e4bd', seed = 1, n = 11 } = {}) {
  const at = (t) => [lerp(x0, x1, t), lerp(0, u, t)];
  const dir = Math.sign(x1 - x0);
  const steps = Array.from({ length: n }, (_, i) => {
    const [x, up] = at((i + 0.5) / n);
    return rect(x - 5.6, up + 1.4, x + 5.6, up + 4, 0.6);
  });
  const posts = [0.03, 0.27, 0.51, 0.75, 0.98].map((t) => {
    const [x, up] = at(t);
    return rect(x - 1.1, up + 1, x + 1.1, up + 29, 0.5);
  });
  const rail = (lift, r) => rod(x0 + dir * 1, lift, x1 - dir * 1, u + lift, r);
  return [
    { d: join(0, rail(29, 1.6), rail(16, 0.9)), color: wood(baranda, seed), tall: 1.8, bevel: 1.2, skin: 0.4, shine: 0.12, cast: 4 },
    { d: join(0, ...posts), color: wood(baranda, seed + 1), tall: 1.5, bevel: 0.9, skin: 0.4, shine: 0.12, cast: 4 },
    { d: join(0, ...steps), color: wood(lighter(color, 0.2), seed + 2, { across: true }), tall: 2.4, bevel: 0.9, skin: 0.4, cast: 3 },
    { d: rod(x0, -1, x1, u - 2, 3), color: wood(color, seed + 3), tall: 1.6, bevel: 1.4, skin: 0.6, cast: 7 },
  ];
}

// ================================================================== la ropa tendida

const PRENDAS = {
  camiseta: (x, u, s) => join(0.6, rect(x - 4.4 * s, u - 12 * s, x + 4.4 * s, u, 1), rod(x - 4 * s, u - 1.6 * s, x - 7.4 * s, u - 5 * s, 1.9 * s), rod(x + 4 * s, u - 1.6 * s, x + 7.4 * s, u - 5 * s, 1.9 * s)),
  pantalon: (x, u, s) => join(0, rect(x - 4.4 * s, u - 4 * s, x + 4.4 * s, u, 0.8), rect(x - 4.4 * s, u - 16 * s, x - 0.4 * s, u - 2 * s, 0.9), rect(x + 0.4 * s, u - 15.4 * s, x + 4.4 * s, u - 2 * s, 0.9)),
  toalla: (x, u, s) => rect(x - 5.4 * s, u - 13 * s, x + 5.4 * s, u, 0.8),
  medias: (x, u, s) => join(0, rect(x - 3.6 * s, u - 7 * s, x - 1 * s, u, 0.8), rect(x + 1 * s, u - 7 * s, x + 3.6 * s, u, 0.8), blob(x - 1.6 * s, u - 7 * s, 2 * s, 1.3 * s), blob(x + 3 * s, u - 7 * s, 2 * s, 1.3 * s)),
};

/** Una soga con ropa, de x0 a x1. `prendas`: [cuál, color, color de las rayas]. */
export function soga(x0, x1, u, prendas, seed = 1, s = 1) {
  const sag = (x) => 2.6 * (1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2);
  const each = (x1 - x0) / prendas.length;
  const line = Array.from({ length: 10 }, (_, i) => [lerp(x0, x1, i / 9), u - sag(lerp(x0, x1, i / 9))]);
  return [
    ...prendas.flatMap(([kind, color, stripe], i) => {
      const x = x0 + (i + 0.5) * each + range(hash(i, 2, seed), -1.2, 1.2);
      const up = u - sag(x) + 0.5;
      const [a, b] = [rgb(color), rgb(stripe ?? color)];
      return [
        { d: join(0, rect(x - 3.4 * s, up - 1.2, x - 2.6 * s, up + 1.4, 0.3), rect(x + 2.6 * s, up - 1.2, x + 3.4 * s, up + 1.4, 0.3)), color: hex('#e8c77e'), tall: 1.4, bevel: 0.4, skin: 0 },
        { d: PRENDAS[kind](x, up, s), color: (px, py) => mixColor(stripe && Math.sin((H - py) * 1.5) > 0.2 ? b : a, darker(a, 0.4), 0.22 * clamp(0.5 + fbm(px, py, 5, 2, seed + i))), h: (px, py, d) => 0.8 * roundEdge(d, 0.8) + 0.5 * Math.sin(px * 1.1 + i), skin: 0.4, shine: 0.04, cast: 3 },
      ];
    }),
    { d: join(0, ...line.slice(1).map((p, i) => rod(...line[i], ...p, 0.34))), color: hex('#efe6cf'), tall: 0.5, bevel: 0.3, skin: 0, cast: 2 },
  ];
}

// ================================================================== cosas del puerto

/** Salvavidas colgado. */
const salvavidas = (x, u, r = 9) => {
  const [red, white] = [hex('#d9432f'), hex('#f6f1e4')];
  return [{ d: ring(blob(x, u, r), blob(x, u, r * 0.54)), color: (px, py) => (Math.cos(Math.atan2(H - py - u, px - x) * 4) > 0.1 ? red : white), tall: 2.2, bevel: r * 0.23, skin: 0.5, shine: 0.25, cast: 2.4 }];
};

/** Ancla de hierro. */
const ancla = (x, u, s = 1, color = '#3d4450') => {
  const at = (i) => {
    const a = lerp(Math.PI * 1.08, Math.PI * 1.92, i / 10);
    return [x + Math.cos(a) * 9 * s, u + 9.6 * s + Math.sin(a) * 9 * s];
  };
  const arc = Array.from({ length: 10 }, (_, i) => rod(...at(i), ...at(i + 1), 1.5 * s));
  return [{ d: join(0.8, ...arc, rod(x, u + 1 * s, x, u + 21 * s, 1.4 * s), rod(x - 5.6 * s, u + 17.6 * s, x + 5.6 * s, u + 17.6 * s, 1.2 * s), ring(blob(x, u + 23.4 * s, 2.8 * s), blob(x, u + 23.4 * s, 1.4 * s)), blob(x - 9 * s, u + 8.4 * s, 2.1 * s, 2.7 * s), blob(x + 9 * s, u + 8.4 * s, 2.1 * s, 2.7 * s)), color: rgb(color), tall: 1.8, bevel: 1.4, skin: 0.6, shine: 0.35, cast: 2.6 }];
};

/** Rollo de soga en el piso. */
const rollo = (x, r = 9) => [0, 1, 2].map((i) => ({ d: rect(x - r + i * 1.3, i * 3.4, x + r - i * 1.3, i * 3.4 + 3.8, 1.8), color: (px, py) => mixColor(hex('#dcc08a'), hex('#a98a54'), 0.5 + 0.5 * Math.sin((px + py * 0.8) * 2.4)), tall: 2.2, bevel: 1.8, skin: 0.5, cast: 2 })).reverse();

/** Guirnalda de lamparitas de colores. */
export function lamparitas(x0, x1, u, seed = 1) {
  const n = Math.round((x1 - x0) / 11);
  const at = (t) => [lerp(x0, x1, t), u - 3.6 * Math.abs(Math.sin(t * Math.PI * 3))];
  const colors = ['#ffd84a', '#ff7a5c', '#7ad0ff', '#9be27a'];
  const wire = Array.from({ length: 28 }, (_, i) => at(i / 27));
  return [
    ...Array.from({ length: n }, (_, i) => {
      const [x, up] = at((i + 0.5) / n);
      const k = hex(colors[(i + seed) % 4]);
      return { d: blob(x, up - 2.2, 1.7, 2.1), color: k, tall: 1.6, bevel: 1.6, skin: 0, shine: 0.6, glow: 0.2, lit: lighter(k, 0.3), cast: 1.6 };
    }),
    { d: join(0, ...wire.slice(1).map((p, i) => rod(...wire[i], ...p, 0.32))), color: hex('#2b2830'), tall: 0.4, bevel: 0.3, skin: 0, cast: 1.6 },
  ];
}

/** Pintado en la pared: sin relieve y un poco gastado. */
export const pintado = (d, color, seed = 1) => ({ d, color: (x, y) => mixColor(rgb(color), lighter(color, 0.4), 0.34 * clamp(fbm(x, y, 7, 3, seed))), h: () => 0.25, skin: 0.4, shine: 0.04, flat: true, soft: true });

export const pts = (...list) => poly(list.map(([x, u]) => [x, Y(u)]));

// ================================================================== casas

/** El conventillo de la postal: abajo amarillo, arriba colorado, con el balcón corrido y ropa al sol. */
function conventilloAmarillo() {
  const W = 220;
  return {
    w: W,
    wall: '#e8b62f',
    top: FULL,
    parts: [
      ...balcon(6, W - 6, { piso: '#2f7f5f', baranda: '#3f9a72', seed: 1101, postes: [8, W - 8], cosas: soga(18, 102, 121, [['camiseta', '#f4efe2'], ['toalla', '#e8567a', '#f8d6de'], ['camiseta', '#3f8fc4', '#f4efe2'], ['medias', '#f4efe2']], 1103) }),
      ...houseNumber(146, 68, '832'),
      ...door(112, 36, 72, '#2768a8', { leaves: 2, transom: 0, trim: '#d8432f', border: 4, rows: [[0.05, 0.36, 1], [0.42, 0.95, 1]], seed: 1105, step: 6 }),
      ...windowAt(48, 36, 32, 42, { trim: '#d8432f', frame: '#f4ead2', shutter: '#2f8a63', lace: true, seed: 1107 }),
      ...flowerBox(178, 26, 32, 1109, { flowers: ['#e8433a', '#f0799a'], color: '#2768a8' }),
      ...windowAt(178, 36, 32, 42, { trim: '#d8432f', frame: '#f4ead2', shutter: '#2f8a63', curtain: '#f7e0e4', seed: 1111 }),
      // Las puertas del piso de arriba.
      ...windowAt(70, ALTOS, 32, 60, { trim: '#f0c23a', frame: '#2768a8', sill: false, seed: 1113 }),
      ...windowAt(158, ALTOS, 32, 60, { trim: '#f0c23a', frame: '#2768a8', sill: false, seed: 1115 }),
      chapa(0, W, ALTOS, FULL, '#cf4433', { seed: 1117, rust: 0.3 }),
      plinth(0, W, 13, '#8d99a0', { seed: 1119 }),
      chapa(0, W, -3, ALTOS, '#ecb92f', { seed: 1121 }),
    ],
    lamps: [],
  };
}

/** Conventillo azul con la escalera de madera por afuera. */
function conventilloEscalera() {
  const W = 236;
  return {
    w: W,
    wall: '#3a7fb8',
    top: FULL,
    parts: [
      ...escalera(136, 220, ALTOS, { color: '#d9533b', baranda: '#f2c53a', seed: 1131 }),
      ...balcon(4, W - 4, { piso: '#d9533b', baranda: '#f2c53a', seed: 1133, postes: [6], cosas: [...f.hangingPots([30, 66], ALTOS + 12, 1135), ...soga(92, 168, 121, [['pantalon', '#4a63a0'], ['camiseta', '#f2b92e', '#23559e'], ['toalla', '#f4efe2', '#5fb39a']], 1137)] }),
      ...houseNumber(121, 66, '1159'),
      ...wallLamp(113, 82, -1),
      ...door(86, 34, 72, '#e07a2c', { trim: '#f4ead2', rows: [[0.05, 0.3, 2], [0.36, 0.95, 2]], seed: 1139, step: 6, slot: true }),
      ...pot(56, 1141, { kind: 'lengua', color: '#d9533b' }),
      ...windowAt(32, 38, 28, 40, { trim: '#f4ead2', frame: '#d9533b', shutter: null, lace: true, seed: 1143 }),
      ...pot(212, 1145, { kind: 'mata', color: '#f2c53a', flowers: ['#e8433a', '#ffffff'] }),
      ...windowAt(186, 34, 26, 32, { trim: '#f4ead2', frame: '#d9533b', seed: 1147 }),
      ...windowAt(60, ALTOS, 34, 60, { trim: '#f4ead2', frame: '#d9533b', sill: false, seed: 1149 }),
      ...windowAt(194, ALTOS, 34, 60, { trim: '#f4ead2', frame: '#d9533b', sill: false, seed: 1151 }),
      chapa(0, W, ALTOS, FULL, '#57a893', { seed: 1153, rust: 0.3 }),
      plinth(0, W, 12, '#7f8a94', { seed: 1155 }),
      chapa(0, W, -3, ALTOS, '#3a80bb', { seed: 1157 }),
    ],
    lamps: [{ x: 104, up: 79, r: 44, k: 1 }],
  };
}

/** Dos familias, dos colores: mitad verde y mitad naranja, cada una con su puerta. */
function conventilloMitades() {
  const W = 196;
  const m = W / 2;
  const half = (x, color, trim, seed, number) => [
    ...houseNumber(x + (x < m ? 46 : -46) * 0.5, 80, number),
    ...door(x + (x < m ? 22 : -22), 32, 71, color, { trim, border: 3.6, rows: [[0.05, 0.4, 1], [0.46, 0.95, 2]], seed, step: 6 }),
    ...windowAt(x + (x < m ? -20 : 20), 38, 26, 38, { trim, frame: color, lace: true, bars: { step: 5.2, color: '#f4ead2' }, seed: seed + 3 }),
  ];
  return {
    w: W,
    wall: '#4f9f68',
    top: FULL,
    parts: [
      tabla(m - 2.4, -1, m + 2.4, 112, '#f4ead2', 1161, { cast: 4 }),
      ...half(m / 2 + 4, '#d8432f', '#f2c53a', 1163, '27'),
      ...half(m + m / 2 - 4, '#2768a8', '#f4ead2', 1171, '29'),
      tabla(-1, 105, W + 1, 112, '#f4ead2', 1179, { cast: 6, tall: 2.4 }),
      ...windowAt(54, 119, 30, 40, { trim: '#f2c53a', frame: '#d8432f', seed: 1181 }),
      ...windowAt(142, 119, 30, 40, { trim: '#f4ead2', frame: '#2768a8', seed: 1183 }),
      plinth(0, W, 12, '#8d99a0', { seed: 1185 }),
      chapa(0, m, -3, FULL, '#54a870', { seed: 1187 }),
      chapa(m, W, -3, FULL, '#ea8a35', { seed: 1189 }),
    ],
    lamps: [],
  };
}

/** Casita baja turquesa, con el techo de chapa a dos aguas. */
function casitaChapa() {
  const W = 168;
  const roof = pts([-2, 88], [W + 2, 88], [W / 2, 126]);
  const gable = pts([8, 88], [W - 8, 88], [W / 2, 119]);
  return {
    w: W,
    wall: '#45b0a8',
    top: 100,
    parts: [
      ...f.cat(136, 90.4, { color: '#4a4650', stripes: false, s: 0.95, dir: -1 }),
      ...houseNumber(108, 66, '564'),
      ...door(80, 32, 71, '#e0b02c', { trim: '#f6efdc', rows: [[0.05, 0.4, 1], [0.46, 0.95, 1]], seed: 1201, step: 5 }),
      ...windowAt(34, 38, 28, 38, { trim: '#f6efdc', frame: '#d8432f', lace: true, seed: 1203 }),
      ...flowerBox(134, 28, 30, 1205, { flowers: ['#f4c93a', '#ffffff'], color: '#d8432f' }),
      ...windowAt(134, 38, 28, 38, { trim: '#f6efdc', frame: '#d8432f', lace: true, seed: 1207 }),
      // El ojo de buey del altillo, traído de algún barco.
      { d: ring(blob(W / 2, 100, 7.4), blob(W / 2, 100, 5)), color: hex('#d9a441'), tall: 1.8, bevel: 1.2, skin: 0.3, shine: 0.6, cast: 2 },
      { d: blob(W / 2, 100, 5.4), color: hex('#4b6a80'), h: () => -0.6, skin: 0, shine: 0.7, lit: hex('#ffcf78') },
      { d: cut(roof, gable), color: wood('#f6efdc', 1209), tall: 2.4, bevel: 1.4, skin: 0.5, shine: 0.08, cast: 5 },
      chapa(0, W, 84, 124, '#e9785a', { seed: 1211, shape: gable, flat: false, rust: 0.3 }),
      tabla(-1, 84, W + 1, 90, '#f6efdc', 1213, { cast: 6, tall: 2.2 }),
      plinth(0, W, 12, '#8d99a0', { seed: 1215 }),
      chapa(0, W, -3, 88, '#46b3ab', { seed: 1217 }),
    ],
    lamps: [],
  };
}

/** Casa lila, baja, con el frente escalonado y una enredadera. */
function casaLila() {
  const W = 184;
  const front = join(0, rect(0, 60, W, 99, 0.6), rect(30, 90, W - 30, 109, 0.6), rect(62, 100, W - 62, 118, 0.6));
  return {
    w: W,
    wall: '#a784c4',
    top: 104,
    parts: [
      ...f.ivy([[14, 88, 12, 12], [10, 70, 8, 14], [32, 97, 12, 6]], 1221, { flowers: ['#f0799a', '#ffd9e2'], rate: 0.1 }),
      ...f.sign(66, W - 66, 100, 113, 'LA LILA', { bg: '#f2c53a', fg: '#7a3a86', edge: '#d8432f', cap: 6.4, seed: 1223 }),
      ...houseNumber(119, 66, '741'),
      ...door(92, 36, 71, '#f0c23a', { leaves: 2, trim: '#3f9a72', rows: [[0.05, 0.36, 1], [0.42, 0.95, 1]], seed: 1225, step: 6 }),
      ...windowAt(42, 38, 30, 38, { trim: '#3f9a72', frame: '#f4ead2', shutter: '#f0c23a', lace: true, seed: 1227 }),
      ...windowAt(146, 38, 30, 38, { trim: '#3f9a72', frame: '#f4ead2', shutter: '#f0c23a', curtain: '#f4e0ee', seed: 1229 }),
      ...pot(174, 1231, { size: 0.8, color: '#2768a8', flowers: ['#e8433a'] }),
      { d: cut(grow(front, 1.6), within((x, y) => front(x, y) - 2, front.in)), color: wood('#f4ead2', 1233), tall: 2, bevel: 1.2, skin: 0.5, cast: 4 },
      plinth(0, W, 12, '#8d99a0', { seed: 1235 }),
      chapa(0, W, 60, 118, '#a986c8', { seed: 1237, shape: front, rust: 0.35 }),
      chapa(0, W, -3, 62, '#a986c8', { seed: 1239 }),
    ],
    lamps: [],
  };
}

/** El portón abierto del conventillo: el patio del fondo, con sus puertas de colores y la ropa. */
function patio() {
  const W = 192;
  const [a, b] = [52, 140];
  const yard = [
    ...soga(a + 5, b - 5, 78, [['camiseta', '#f4efe2'], ['pantalon', '#3f6fa8'], ['toalla', '#f2c53a', '#f7e6b0'], ['camiseta', '#e8567a'], ['medias', '#5fb39a']], 1241, 0.85),
    ...pot(66, 1243, { size: 0.75, color: '#2768a8', flowers: ['#e8433a'] }),
    ...pot(127, 1245, { size: 0.75, kind: 'lengua', color: '#d8432f' }),
    ...[[84, '#d8432f'], [110, '#2f8a63']].flatMap(([x, k], i) => [knob(x - 5, 30, 0.8), { d: rect(x - 8, 8, x + 8, 54, 0.7), color: wood(k, 1247 + i), tall: 1.2, bevel: 1, skin: 0.4, cast: 1.4, lit: hex('#c98a48') }]),
    { d: rect(a, 0, b, 9, 0.3), ...f.tiles('#d9683f', { size: 5, second: '#ecdfc4', seed: 1249 }), lit: hex('#c98a48') },
    { ...chapa(a, b, 0, 90, '#f0c65a', { seed: 1251, step: 3.8, hoja: [24, 40], rust: 0.25 }), lit: hex('#e8b868') },
  ];
  return {
    w: W,
    wall: '#d8685a',
    top: FULL,
    parts: [
      ...f.sign(62, 130, 101, 114, 'CONVENTILLO', { bg: '#2768a8', fg: '#fff1cf', edge: '#f2c53a', cap: 6, seed: 1253 }),
      f.frameAround(a, b, 90, '#f2c53a', { seed: 1255, border: 5, cast: 6 }),
      // Las dos hojas del portón, abiertas contra la pared.
      ...[[a - 32, a - 6], [b + 6, b + 32]].flatMap(([x0, x1], i) => [
        tabla(x0, 22, x1, 26, '#f4ead2', 1257 + i),
        tabla(x0, 66, x1, 70, '#f4ead2', 1259 + i),
        { d: rect(x0, 1, x1, 88, 0.8), color: wood('#2f8a63', 1261 + i), h: (x, y, d) => 1.2 * roundEdge(d, 1) - 0.8 * smooth(0.7, 0, Math.abs(((x - x0) % 6.5) - 3.25) * -1 + 3.25), skin: 0.5, shine: 0.1, cast: 3 },
      ]),
      ...yard,
      tabla(-1, 118, W + 1, 124, '#f4ead2', 1263, { cast: 6, tall: 2.4 }),
      plinth(0, W, 12, '#8d99a0', { seed: 1265 }),
      chapa(0, W, -3, FULL, '#dc6a5b', { seed: 1267 }),
    ],
    lamps: [],
  };
}

/** Un barquito y su reflejo: lo que pintan todos en el barrio. */
const marina = (sky, sea, hull) => (u, v) => {
  if (v < 0.36) return mixColor(rgb(sea), [1, 0.95, 0.8], 0.35 * smooth(0.5, 1, Math.sin(v * 60 + Math.sin(u * 14))));
  if (v < 0.54 && Math.abs(u - 0.48) < 0.2 + (v - 0.36) * 0.7) return rgb(hull);
  if (v < 0.68 && Math.abs(u - 0.42) < 0.11) return hex('#f6efdc');
  if (v < 0.84 && Math.abs(u - 0.56) < 0.045) return hex('#2b2830');
  return mixColor(rgb(sky), [1, 1, 1], 0.4 * smooth(0.2, 0, Math.hypot(u - 0.7, v - 0.86)));
};
/** Dos que bailan, recortados contra el sol. */
const baile = (u, v) => {
  const near = (x, y, rx, ry) => Math.hypot((u - x) / rx, (v - y) / ry) < 1;
  if (near(0.4, 0.8, 0.075, 0.075) || near(0.4, 0.56, 0.1, 0.19) || (v < 0.42 && v > 0.12 && Math.abs(u - 0.4 + (0.42 - v) * 0.3) < 0.06)) return hex('#2b2830');
  if (near(0.56, 0.75, 0.07, 0.07) || near(0.56, 0.54, 0.08, 0.16) || (v < 0.5 && v > 0.26 && Math.abs(u - 0.58) < 0.06 + (0.5 - v) * 0.5) || (v <= 0.28 && v > 0.12 && Math.abs(u - 0.62) < 0.035)) return hex('#d8432f');
  if (v < 0.13) return hex('#7a4a30');
  return Math.hypot(u - 0.5, (v - 0.56) * 1.2) < 0.4 ? hex('#ffe08a') : hex('#e08a4a');
};
const casitas = (u, v) => {
  const i = Math.floor(u * 4);
  if (v < 0.2) return hex('#c9bfae');
  const top = 0.6 + 0.2 * hash(i, 3);
  if (v > top) return hex('#9fd0ea');
  const fx = u * 4 - i;
  return Math.abs(fx - 0.5) < 0.16 && ((v - 0.2) * 5) % 1 > 0.45 ? hex('#fff1cf') : hex(['#e8b62f', '#d8432f', '#3a80bb', '#54a870'][i]);
};

/** El taller de pintura: ventanal, cuadros a la venta y el caballete en la vereda. */
function atelier() {
  const W = 208;
  return {
    w: W,
    wall: '#e6dcc2',
    top: FULL,
    parts: [
      // El caballete, con un cuadro a medio hacer.
      ...c.painting(166, 26, 194, 50, marina('#f6b27a', '#3a7fa8', '#d8432f'), '#efe6d2'),
      { d: join(0, rod(171, 0, 179, 60, 1), rod(189, 0, 181, 60, 1), rect(165, 23, 195, 25.6, 0.7)), color: wood('#c98d4e', 1271), tall: 1.4, bevel: 0.9, skin: 0.4, cast: 4 },
      ...f.sign(12, 100, 100, 115, 'TALLER DE PINTURA', { bg: '#d8432f', fg: '#fff1cf', edge: '#f2c53a', cap: 7, seed: 1273 }),
      ...f.display(10, 102, 20, 90, c.indoors([
        ...c.painting(16, 54, 44, 80, casitas),
        ...c.painting(50, 50, 72, 78, c.dogPortrait),
        ...c.painting(78, 56, 98, 78, marina('#a8d4ea', '#2f6f8f', '#e8b62f')),
        ...c.painting(18, 24, 48, 47, marina('#f7d58a', '#4f8f8a', '#23559e')),
        ...c.row(56, 97, 23, [c.can('#d8432f'), c.can('#f2c53a'), c.can('#3a80bb'), c.can('#54a870')], 1275),
      ]), { frame: '#2f8a63', back: '#efd9a8', panes: 3, seed: 1277 }),
      ...houseNumber(164, 70, '360'),
      ...door(132, 34, 73, '#2f8a63', { trim: '#d8432f', rows: [[0.05, 0.5, 1], [0.56, 0.95, 2]], seed: 1279, step: 5 }),
      // Pinceladas: el pintor prueba los colores en la pared.
      ...['#e8567a', '#3a80bb', '#f2c53a', '#54a870', '#ea8a35'].map((k, i) => pintado(within((x, y) => rod(160 + i * 7.6, 84 + 3 * hash(i, 1), 162 + i * 7.6, 99 + 5 * hash(i, 2), 3)(x, y) + 1.3 * noise(x / 1.6, y / 5, 1281 + i), [156, 0, 200, 60]), k, 1281 + i)),
      tabla(-1, 118, W + 1, 124, '#d8432f', 1287, { cast: 6, tall: 2.4 }),
      plinth(0, W, 12, '#6f9fb8', { seed: 1289 }),
      wall(0, W, FULL, '#e6dcc2', { seed: 1291, rough: 1.2 }),
    ],
    lamps: [],
  };
}

/** Casa de hinchas: azul con la franja amarilla, la bandera y la pelota en la ventana. */
function casaAzulOro() {
  const W = 180;
  return {
    w: W,
    wall: AZUL,
    top: 108,
    parts: [
      ...f.flag(52, 92, [AZUL, ORO, AZUL], { w: 30, h: 19, seed: 2 }),
      ...houseNumber(119, 78, '1240'),
      ...door(92, 34, 71, ORO, { trim: '#f4efe2', rows: [[0.05, 0.32, 2], [0.38, 0.95, 2]], seed: 1301, step: 5, slot: true }),
      ...flowerBox(38, 27, 32, 1303, { flowers: ['#f4c93a', '#f7dd6c', '#ffffff'], color: ORO }),
      ...windowAt(38, 37, 30, 40, { trim: '#f4efe2', frame: ORO, lace: true, seed: 1305 }),
      ...f.ballMural(146, 45.5, 13, { a: '#f4efe2', b: '#f4efe2', seed: 1307 }).slice(0, 2),
      ...windowAt(146, 37, 32, 40, { trim: '#f4efe2', frame: ORO, curtain: '#f4efe2', seed: 1309 }),
      ...f.cornice(0, W, 100, ORO, { seed: 1311, big: 0.8 }),
      // La franja, pintada de punta a punta.
      { ...chapa(0, W, 50, 68, ORO, { seed: 1313, rust: 0.12 }), h: (x) => canal(x, 5.2) },
      plinth(0, W, 12, '#dfe2e4', { seed: 1315 }),
      chapa(0, W, -3, 108, AZUL, { seed: 1317, rust: 0.3 }),
      f.antenna(150, 106, 18),
    ],
    lamps: [],
  };
}

/** Abajo ladrillo, arriba chapa verde agua, con el balconcito de madera en el medio. */
function altosDeChapa() {
  const W = 212;
  return {
    w: W,
    wall: '#b0573a',
    top: FULL,
    parts: [
      ...balcon(62, 150, { piso: '#23559e', baranda: '#f4ead2', seed: 1321, cosas: f.hangingPots([76, 106, 136], ALTOS + 12, 1323) }),
      ...houseNumber(142, 68, '490'),
      ...wallLamp(76, 80, -1),
      ...door(106, 38, 72, '#2f8a63', { leaves: 2, trim: '#f4ead2', rows: [[0.05, 0.36, 1], [0.42, 0.95, 1]], seed: 1325, step: 6 }),
      ...windowAt(36, 36, 32, 42, { trim: '#f4ead2', frame: '#2f8a63', bars: { step: 5.6 }, lace: true, seed: 1327 }),
      ...windowAt(176, 36, 32, 42, { trim: '#f4ead2', frame: '#2f8a63', bars: { step: 5.6 }, curtain: '#f4ead2', seed: 1329 }),
      ...windowAt(106, ALTOS, 40, 60, { trim: '#f2c53a', frame: '#d8432f', sill: false, seed: 1331 }),
      ...windowAt(32, 116, 26, 40, { trim: '#f2c53a', frame: '#d8432f', seed: 1333 }),
      ...windowAt(180, 116, 26, 40, { trim: '#f2c53a', frame: '#d8432f', seed: 1335 }),
      tabla(-1, 95, W + 1, 100, '#f4ead2', 1337, { cast: 5, tall: 2 }),
      chapa(0, W, 96, FULL, '#86c9b4', { seed: 1339, rust: 0.35 }),
      ...meter(200, 5, 13, 17, '#c9c2b4'),
      plinth(0, W, 14, '#8d99a0', { seed: 1341 }),
      brickWall(0, W, 98, { seed: 1343 }),
    ],
    lamps: [{ x: 67, up: 77, r: 44, k: 1 }],
  };
}

/** El astillero: portón corredizo de chapa, el ancla, los salvavidas y una soga. */
function astillero() {
  const W = 240;
  const [a, b] = [58, 178];
  return {
    w: W,
    wall: '#7f97a3',
    top: FULL,
    parts: [
      ...f.sign(48, 190, 101, 118, 'ASTILLERO', { bg: '#23559e', fg: '#fff1cf', edge: '#f2c53a', cap: 10, seed: 1351 }),
      ...ancla(28, 34, 1.5),
      ...salvavidas(208, 62, 10),
      ...rollo(210, 11),
      // Adentro, la proa de una lancha en su caballete.
      ...c.indoors([
        ...c.hangingLamp(80, 72, 88, '#c9402f'),
        { d: join(0, rod(72, 1, 80, 22, 1.3), rod(100, 1, 96, 20, 1.3)), color: wood('#c98d4e', 1353), tall: 1.4, bevel: 1, skin: 0.4 },
        { d: pts([60, 57], [112, 60], [101, 47], [60, 45]), color: hex('#f4efe2'), tall: 2, bevel: 1.6, skin: 0.5, shine: 0.3 },
        { d: pts([60, 50], [106, 52], [90, 21], [60, 18]), color: (x, y) => (H - y < 31 ? hex('#d8432f') : hex('#2f8a63')), tall: 3, bevel: 5, skin: 0.6, shine: 0.3 },
      ]),
      ...[a - 6].map((x) => ({ d: rect(x, 90, b + 8, 95, 1), color: hex('#4a4f58'), tall: 2.4, bevel: 1.2, skin: 0.3, shine: 0.35, cast: 5 })),
      ...[[118, 88], [150, 88]].map(([x, u]) => ({ d: blob(x, u, 2.6), color: hex('#2b2830'), tall: 2, bevel: 1.6, skin: 0.2, shine: 0.4, cast: 2 })),
      tabla(114, 38, 178, 43, '#d9a02c', 1355),
      { ...chapa(112, 180, 1, 88, '#d9782f', { seed: 1357, step: 6.4 }), flat: false, cast: 6 },
      { d: rect(a, 0, b, 90, 0.6), color: hex('#5a5048'), h: () => -3, skin: 0.5, shine: 0, flat: true, lit: hex('#d9a35c') },
      f.frameAround(a, b, 90, '#4a5a66', { seed: 1359, border: 4 }),
      plinth(0, W, 12, '#6d7a84', { seed: 1361 }),
      chapa(0, W, -3, FULL, '#86a0ad', { seed: 1363, step: 6.4, rust: 0.8 }),
    ],
    lamps: [],
  };
}

// ================================================================== negocios

/** Un local en un frente de chapa: la pared de atrás (la última parte) se cambia por la chapa. */
const enChapa = (house, color, seed, rust = 0.4) => ({ ...house, parts: [...house.parts.slice(0, -1), chapa(0, house.w, -3, FULL, color, { seed, rust })] });

/** La cantina: mesas con mantel a cuadros, jamones colgados y las lamparitas de colores. */
const cantina = () =>
  enChapa(
    local({
      w: 216,
      wall: '#cf4433',
      trim: '#f2c53a',
      seed: 1370,
      name: 'CANTINA',
      board: { bg: '#24463c', fg: '#ffd66b', edge: '#d8432f', cap: 10.4, curls: true, lit: '#ffd66b' },
      stripes: ['#2f8a63', '#f4ead2'],
      front: '#2f6f52',
      back: '#e0a860',
      lit: '#ffc468',
      panes: 3,
      above: balcon(8, 208, { u: 121, piso: '#f2c53a', baranda: '#2768a8', seed: 1371 }),
      outside: [...lamparitas(6, 210, 100, 1), ...c.chalkboard(180, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'RAVIOLES', 'FUGAZZA'], { w: 24, h: 33 })],
      goods: (x0, x1, u0) => {
        const cloth = (x, y) => ((Math.floor(x / 2.2) + Math.floor(y / 2.2)) % 2 ? hex('#d8432f') : hex('#f7f1e2'));
        return c.indoors([
          ...c.salamis(x0 + 4, x1 - 4, u0 + 63, 1373),
          ...[0.24, 0.76].flatMap((k) => {
            const x = lerp(x0, x1, k);
            return [
              ...c.bottle('#2f6b38')(x - 9, u0 + 21, () => 0.6).parts,
              { d: blob(x + 4, u0 + 22.4, 7, 1.7), color: hex('#f7f1e2'), tall: 1.4, bevel: 1.2, skin: 0.2, shine: 0.4 },
              { d: join(0.6, ...[0, 1, 2, 3, 4].map((i) => blob(x + i * 2, u0 + 24.4 + (i % 2) * 1.2, 2, 1.5))), color: hex('#e8a83a'), tall: 1.4, bevel: 1.3, skin: 0.5, shine: 0.3 },
              { d: rect(x - 18, u0 + 8, x + 18, u0 + 21.4, 1), color: cloth, h: (px) => 1.4 + 0.5 * Math.sin(px * 0.9), skin: 0.3, cast: 1.6 },
              ...c.chair(x - 22, u0 - 2, 0.95, '#6b3522').slice(1),
              ...c.chair(x + 22, u0 - 2, 0.95, '#6b3522').slice(1),
            ];
          }),
          ...c.painting(lerp(x0, x1, 0.5) - 13, u0 + 30, lerp(x0, x1, 0.5) + 13, u0 + 50, marina('#f6b27a', '#3a7fa8', '#d8432f')),
        ]);
      },
    }),
    '#d24a38',
    1379,
  );

/** Regalos para turistas: casitas de colores, mates, imanes y platos fileteados. */
const recuerdos = () => {
  const casita = (wallColor, roofColor) => (x, u) => ({
    w: 10,
    parts: [
      { d: join(0, rect(x + 3.8, u, x + 6, u + 4.4, 0.3), rect(x + 1.4, u + 5.6, x + 3.4, u + 8, 0.3), rect(x + 6.6, u + 5.6, x + 8.6, u + 8, 0.3)), color: hex('#fff1cf'), h: () => 1.5, skin: 0, flat: true },
      { d: pts([x - 0.4, u + 9.6], [x + 10.4, u + 9.6], [x + 5, u + 14]), color: rgb(roofColor), tall: 1.6, bevel: 1, skin: 0.3 },
      { d: rect(x + 0.4, u, x + 9.6, u + 10, 0.6), color: rgb(wallColor), tall: 1.3, bevel: 1, skin: 0.3, shine: 0.2 },
    ],
  });
  const mate = (color) => (x, u) => ({
    w: 7,
    parts: [
      { d: rod(x + 4, u + 6, x + 6.4, u + 12, 0.45), color: hex('#d3d7de'), tall: 0.8, bevel: 0.4, skin: 0, shine: 0.7 },
      { d: rect(x + 1, u + 6, x + 6, u + 7.4, 0.6), color: hex('#d3d7de'), tall: 1.7, bevel: 0.7, skin: 0, shine: 0.7 },
      { d: blob(x + 3.5, u + 3.6, 3.4, 3.7), color: rgb(color), tall: 1.8, bevel: 2.4, skin: 0.4, shine: 0.3 },
    ],
  });
  return enChapa(
    local({
      w: 172,
      wall: '#f0c23a',
      trim: '#d8432f',
      seed: 1380,
      name: 'RECUERDOS',
      board: { bg: '#2768a8', fg: '#ffe38a', edge: '#d8432f', cap: 9.4, curls: true, lit: '#ffe38a' },
      stripes: ['#d8432f', '#f2c53a'],
      front: '#d8432f',
      back: '#f3dca6',
      panes: 2,
      side: 'left',
      goods: (x0, x1, u0) =>
        c.indoors([
          ...[0.18, 0.5, 0.82].flatMap((k, i) => {
            const x = lerp(x0, x1, k);
            return [
              { d: f.star(x, u0 + 52, 4), color: hex(['#f2c53a', '#f4efe2', '#d8432f'][i]), h: () => 1.4, skin: 0.1, flat: true },
              { d: ring(blob(x, u0 + 52, 7.4), blob(x, u0 + 52, 6.4)), color: hex('#f2c53a'), h: () => 1.4, skin: 0, flat: true },
              { d: blob(x, u0 + 52, 8.6), color: hex(['#23559e', '#d8432f', '#2f8a63'][i]), tall: 1.2, bevel: 1.2, skin: 0.2, shine: 0.45 },
            ];
          }),
          ...c.row(x0 + 3, x1 - 3, u0 + 23, [mate('#7a4a86'), mate('#d8432f'), mate('#2f8a63'), mate('#e07a2c')], 1383, 2),
          c.board(x0, x1, u0 + 23, '#a86a38'),
          ...c.row(x0 + 3, x1 - 3, u0 + 0.6, [casita('#f0c23a', '#d8432f'), casita('#3a80bb', '#f0c23a'), casita('#54a870', '#d8432f'), casita('#e8567a', '#2768a8')], 1385, 2),
        ]),
    }),
    '#f0c338',
    1389,
  );
};

/** La tanguería: marquesina con lamparitas, puerta de hierro y afiches de la función. */
function tangueria() {
  const W = 200;
  const pareja = (x, u, k) => [{ d: join(0.5, blob(x - 3, u + 8, 2.2, 6), blob(x - 2.6, u + 16, 1.9), rod(x - 4, u + 3, x - 6.4, u - 3, 1), blob(x + 3, u + 7, 2.8, 5), blob(x + 2.2, u + 14.6, 1.8), rod(x + 4, u + 3, x + 9, u - 1, 0.9), rod(x - 2, u + 11, x + 4, u + 10, 0.9)), color: hex(k), h: () => 0.8, skin: 0.2, flat: true }];
  return {
    w: W,
    wall: '#4a3a6a',
    top: FULL,
    parts: [
      ...f.marquee(26, 174, 96, 'TANGUERÍA', { bg: '#8a2436', fg: '#ffe7a8', seed: 1391 }),
      ...f.ironDoor(100, 46, 80, { color: '#2c2436', trim: '#d9a441', border: 5, seed: 1393, lit: '#ffb870' }),
      ...f.poster(40, 26, 40, 54, '#8a2436', [['NOCHE DE', 4.6, '#ffe7a8'], ['TANGO', 8, '#ffe7a8']], pareja(40, 36, '#1f1826'), { seed: 21 }),
      ...f.poster(160, 26, 40, 54, '#e0a62c', [['BAILE Y', 5, '#3a1c2a'], ['BANDONEÓN', 6, '#3a1c2a']], [
        ...[0, 1, 2, 3, 4, 5].map((i) => ({ d: rect(150 + i * 3.4, 38, 152.4 + i * 3.4, 52, 0.6), color: hex(i % 2 ? '#f4efe2' : '#8a2436'), tall: 1.2, bevel: 1, skin: 0.1, flat: true })),
        { d: join(0, rect(143.6, 36.6, 150, 53.4, 1), rect(170, 36.6, 176.4, 53.4, 1)), color: hex('#2c2436'), tall: 1.6, bevel: 1, skin: 0.2, flat: true },
      ], { seed: 23 }),
      plinth(0, W, 14, '#6a5a8a', { seed: 1395 }),
      chapa(0, W, -3, FULL, '#55437a', { seed: 1397, rust: 0.3 }),
    ],
    lamps: [],
  };
}

/** Casa de náutica: sogas, faroles de barco, salvavidas y cajas de pesca. */
const nautica = () =>
  enChapa(
    local({
      w: 184,
      wall: '#54a870',
      trim: '#f4ead2',
      seed: 1400,
      name: 'NÁUTICA',
      board: { bg: '#f4ead2', fg: '#23559e', edge: '#d8432f', cap: 10 },
      stripes: ['#23559e', '#f4ead2'],
      front: '#23559e',
      back: '#cfe0dc',
      panes: 2,
      outside: rollo(20, 9),
      goods: (x0, x1, u0) => {
        const m = (x0 + x1) / 2;
        return c.indoors([
          ...salvavidas(x0 + 14, u0 + 45, 10),
          ...ancla(m, u0 + 30, 1.05),
          ...salvavidas(x1 - 14, u0 + 45, 10),
          ...c.row(x0 + 3, x1 - 3, u0 + 0.6, [c.can('#d8432f'), c.can('#f2c53a'), c.pan('#3a80bb'), c.packet('#f4ead2', '#23559e'), c.can('#2f8a63')], 1403),
          c.board(x0, x1, u0 + 24, '#a86a38'),
        ]);
      },
    }),
    '#58ad75',
    1409,
  );

/** La parrillita: choripanes en la ventana, con el humo y todo. */
const parrilla = () =>
  enChapa(
    local({
      w: 164,
      wall: '#ea8a35',
      trim: '#f4ead2',
      seed: 1410,
      name: 'EL CHORI',
      board: { bg: '#2b2830', fg: '#ffb03a', edge: '#d8432f', cap: 10, lit: '#ffb03a' },
      stripes: ['#d8432f', '#f4ead2'],
      front: '#3f6f8a',
      back: '#e8c48a',
      base: 26,
      outside: c.chalkboard(22, [{ text: 'CHORI', color: '#f7d65a', cap: 4 }, 'CON', 'CHIMI'], { w: 20, h: 32 }),
      goods: (x0, x1, u0) => {
        const n = Math.floor((x1 - x0 - 10) / 9);
        return c.indoors([
          ...Array.from({ length: n }, (_, i) => ({ d: rod(x0 + 8 + i * 9, u0 + 9, x0 + 13 + i * 9, u0 + 10.4, 2), color: (x) => mixColor(hex('#c4502e'), hex('#7a2a1e'), smooth(0.3, 0.8, Math.sin(x * 2.4))), tall: 1.8, bevel: 1.8, skin: 0.4, shine: 0.45 })),
          { d: rect(x0 + 2, u0 + 5.6, x1 - 2, u0 + 7, 0.5), color: hex('#3a3a42'), tall: 1.2, bevel: 0.6, skin: 0, shine: 0.4 },
          { d: join(1, ...Array.from({ length: n + 2 }, (_, i) => blob(x0 + 5 + i * 8, u0 + 2, 5, 2.6))), color: (x, y) => mixColor(hex('#ff8a2a'), hex('#4a2a26'), smooth(-0.1, 0.3, fbm(x, y, 3, 2, 1413))), tall: 1.6, bevel: 1.6, skin: 0.7, glow: 0.2 },
          ...c.row(x0 + 4, x1 - 4, u0 + 32, [c.loaf(11, 5.4), c.bottle('#d8432f'), c.loaf(11, 5.4), c.bottle('#e8b62f')], 1415),
          c.board(x0, x1, u0 + 32, '#a86a38'),
        ]);
      },
    }),
    '#ec8f3b',
    1419,
  );

// ================================================================== paredones

/** El mural del puerto: el puente de hierro, los barcos y el humo, sobre el río. */
function paredonPuerto() {
  const W = 212;
  const top = 92;
  const field = rect(4, 13, W - 4, top - 3, 0.5);
  const inside = (p) => ({ ...p, d: both(p.d, field) });
  const ship = (x, u, s, hull, band) => [
    pintado(join(2, blob(x + 18 * s, u + 40 * s, 5 * s, 3.4 * s), blob(x + 25 * s, u + 45 * s, 7 * s, 4.4 * s), blob(x + 35 * s, u + 49 * s, 9 * s, 5 * s)), '#f4ead2', 1421),
    pintado(rect(x + 12 * s, u + 31 * s, x + 19 * s, u + 34 * s, 0.3), '#f2c53a', 1422),
    pintado(rect(x + 12 * s, u + 22 * s, x + 19 * s, u + 38 * s, 0.4), '#2b2830', 1423),
    ...[0, 1, 2].map((i) => pintado(blob(x - 4 * s + i * 7 * s, u + 20 * s, 1.6 * s), '#2b4a66', 1424)),
    pintado(rect(x - 9 * s, u + 15 * s, x + 24 * s, u + 25 * s, 0.6), '#f7f1e2', 1425),
    pintado(pts([x - 30 * s, u + 13 * s], [x + 38 * s, u + 15 * s], [x + 37 * s, u + 11.4 * s], [x - 28 * s, u + 9.6 * s]), band, 1426),
    pintado(pts([x - 31 * s, u + 17 * s], [x + 39 * s, u + 17 * s], [x + 31 * s, u], [x - 21 * s, u]), hull, 1427),
  ];
  const lattice = (x) => [rod(x - 5, 26, x - 5, 82, 1.1), rod(x + 5, 26, x + 5, 82, 1.1), ...Array.from({ length: 6 }, (_, i) => rod(x + (i % 2 ? 5 : -5), 28 + i * 9, x + (i % 2 ? -5 : 5), 37 + i * 9, 0.6))];
  const deck = Array.from({ length: 15 }, (_, i) => rod(24 + i * 11, i % 2 ? 82 : 75, 35 + i * 11, i % 2 ? 75 : 82, 0.6));
  return {
    w: W,
    wall: '#e2d6b8',
    top,
    parts: [
      ...[...ship(64, 25, 0.86, '#d8432f', '#f4ead2'), ...ship(150, 20, 0.74, '#2f8a63', '#f2c53a'),
        pintado(join(0, ...lattice(30), ...lattice(182), ...deck, rod(22, 82, 190, 82, 1.2), rod(22, 75, 190, 75, 1)), '#34424f', 1431),
        // El río, con los brillos del sol.
        { d: rect(4, 13, W - 4, 31, 0.3), color: (x, y) => mixColor(hex('#2f7f9f'), hex('#f6c77a'), 0.75 * smooth(0.35, 0.75, Math.sin(y * 1.3 + 1.6 * noise(x / 9, y / 5, 1433)) * noise(x / 7, y / 3, 1435) + 0.25)), h: (x, y) => 0.3 * Math.sin(y * 1.3 + noise(x / 9, y / 5, 1433)), skin: 0.4, shine: 0.05, flat: true, soft: true },
        pintado(blob(112, 62, 11), '#fff0b0', 1437),
        { d: rect(4, 28, W - 4, top - 3, 0.3), color: (x, y) => mixColor(hex('#f4a65a'), hex('#5fa8c9'), smooth(36, 84, H - y + 7 * noise(x / 20, y / 6, 1439))), h: () => 0.15, skin: 0.4, shine: 0.04, flat: true, soft: true }].map(inside),
      ...f.sign(8, 48, 3, 12, 'EL PUERTO', { bg: '#2768a8', fg: '#fff1cf', cap: 4, seed: 1441, out: 0.8 }),
      tabla(-1, top - 1, W + 1, top + 4.5, '#d8432f', 1443, { cast: 4, tall: 2.2 }),
      plinth(0, W, 12, '#8d99a0', { seed: 1445 }),
      wall(0, W, top, '#e2d6b8', { seed: 1447, rough: 1.1 }),
      ...f.hedge(20, 90, top - 6, top + 22, { seed: 1449, bumps: 11 }),
    ],
    lamps: [],
  };
}

/** Paredón de los hinchas: azul con la franja amarilla y las pintadas. */
function paredonAzulOro() {
  const W = 180;
  const top = 86;
  return {
    w: W,
    wall: AZUL,
    top,
    parts: [
      ...f.cat(156, top + 4.6, { color: '#d98a3c', dir: -1, s: 1.05 }),
      ...f.graffiti(90, 42, 'DALE CAMPEÓN', 14, AZUL, '#f7f1e2', { seed: 1451, max: 150, shade: '#17407c' }),
      ...f.graffiti(60, 20, 'LA BOCA', 9, ORO, '#17407c', { seed: 1453, max: 70, shade: '#f7dd6c' }),
      ...f.ballMural(146, 23, 20, { seed: 1455 }).slice(0, 2),
      pintado(rect(0, 36, W, 64, 0.4), ORO, 1457),
      tabla(-1, top - 1, W + 1, top + 5, ORO, 1459, { cast: 4, tall: 2.2 }),
      plinth(0, W, 11, '#dfe2e4', { seed: 1461 }),
      wall(0, W, top, AZUL, { seed: 1463, rough: 1.2 }),
      ...f.hedge(16, 96, top - 6, top + 25, { seed: 1465, bumps: 12 }),
    ],
    lamps: [],
  };
}

/** Cerco de chapas de todos colores: lugar para una cartelera. */
function paredonChapas() {
  const W = 168;
  const top = 86;
  const colors = ['#3a80bb', '#ecb92f', '#d24a38', '#58ad75', '#ec8f3b', '#a986c8'];
  const each = W / 6;
  return {
    w: W,
    wall: '#ecb92f',
    top,
    panel: 84,
    parts: [
      ...f.ivy([[W - 9, top - 5, 13, 14], [W - 24, top + 3, 12, 7]], 1471),
      ...f.poster(18, 26, 20, 27, '#f0e2bf', [['MURGA', 4.6, '#7a3a86'], ['EN LA PLAZA', 2.4, '#a03328']], [{ d: f.star(18, 33, 5), color: hex('#7a3a86'), h: () => 0.7, skin: 0.2, flat: true }], { turn: 0.05, seed: 31 }),
      tabla(-1, top - 2, W + 1, top + 3, '#f4ead2', 1473, { cast: 4, tall: 2 }),
      ...colors.map((k, i) => chapa(i * each, (i + 1) * each + 0.4, -3, top - 2 * hash(i, 2), k, { seed: 1475 + i, hoja: [each, 58] })),
      ...f.hedge(84, W - 2, top - 6, top + 27, { seed: 1483, bumps: 12 }),
    ],
    lamps: [],
  };
}

// ================================================================== esquinas

/** Una esquina con las paredes (las dos últimas partes) de chapa. */
const esquinaChapa = ({ corner = 34, ...opts }, color, side2, seed) => {
  const house = esquina({ corner, ...opts });
  const { w } = house;
  const left = opts.side === 'left';
  const [a, b] = left ? [0, corner] : [w - corner, w];
  return { ...house, parts: [...house.parts.slice(0, -2), chapa(a, b, -3, FULL, side2, { seed, step: 4.2 }), chapa(left ? corner : 0, left ? w : w - corner, -3, FULL, color, { seed: seed + 1 })] };
};

/** El bar del puerto: la esquina azul y amarilla donde arranca la cuadra. */
const esquinaPuerto = () =>
  esquinaChapa(
    {
      side: 'left',
      wall: '#3a80bb',
      trim: '#f2c53a',
      front: '#d8432f',
      name: 'BAR DEL PUERTO',
      board: { bg: '#f2c53a', fg: '#23559e', edge: '#d8432f', cap: 9.4 },
      stripes: ['#d8432f', '#f4ead2'],
      back: '#e0b070',
      lit: '#ffc468',
      seed: 1490,
      above: balcon(40, 194, { u: 119, piso: '#d8432f', baranda: '#f2c53a', seed: 1491 }),
      outside: c.bistro(116, { chair: '#2f8a63' }),
      goods: (x0, x1, u0) =>
        c.indoors([
          ...c.hangingLamp(lerp(x0, x1, 0.3), u0 + 46, u0 + 62, '#d8432f'),
          ...c.hangingLamp(lerp(x0, x1, 0.7), u0 + 46, u0 + 62, '#d8432f'),
          ...c.painting(lerp(x0, x1, 0.5) - 14, u0 + 26, lerp(x0, x1, 0.5) + 14, u0 + 45, marina('#a8d4ea', '#2f6f8f', '#d8432f')),
          ...salvavidas(x1 - 13, u0 + 34, 8),
          ...c.row(x0 + 4, x0 + 38, u0 + 26, [c.bottle('#3d6b38'), c.bottle('#7a4326'), c.bottle('#c9973c', '#c9402f')], 1493),
          c.board(x0, x0 + 42, u0 + 26, '#a86a38'),
        ]),
    },
    '#3d84c0',
    '#ecb92f',
    1495,
  );

/** La milonga: la esquina colorada y verde donde termina. */
const esquinaMilonga = () =>
  esquinaChapa(
    {
      side: 'right',
      wall: '#54a870',
      trim: '#f4ead2',
      front: '#7a3a86',
      name: 'MILONGA',
      board: { bg: '#7a2a4a', fg: '#ffe08a', edge: '#f2c53a', cap: 10.4, lit: '#ffe08a' },
      stripes: ['#7a3a86', '#f2c53a'],
      back: '#c9605a',
      lit: '#ffb870',
      seed: 1500,
      above: balcon(2, 156, { u: 119, piso: '#7a3a86', baranda: '#f4ead2', seed: 1501 }),
      goods: (x0, x1, u0) =>
        c.indoors([
          ...c.painting((x0 + x1) / 2 - 11, u0 + 12, (x0 + x1) / 2 + 11, u0 + 38, baile),
          ...c.gramophone(x0 + 20, u0 + 0.6, 1.2),
          ...c.chair(x1 - 18, u0 - 2, 1, '#6b3522'),
          // Banderines de punta a punta.
          ...Array.from({ length: 9 }, (_, i) => ({ d: pts([lerp(x0 + 6, x1 - 14, i / 8), u0 + 50], [lerp(x0 + 6, x1 - 14, i / 8) + 9, u0 + 50], [lerp(x0 + 6, x1 - 14, i / 8) + 4.5, u0 + 41]), color: hex(['#f2c53a', '#3a80bb', '#f4ead2'][i % 3]), tall: 0.9, bevel: 0.7, skin: 0.2 })),
        ]),
    },
    '#58ad75',
    '#d24a38',
    1505,
  );

export const BOCA = {
  'conventillo-amarillo': conventilloAmarillo,
  'conventillo-escalera': conventilloEscalera,
  'conventillo-mitades': conventilloMitades,
  'casita-chapa': casitaChapa,
  'casa-lila': casaLila,
  'patio-conventillo': patio,
  atelier,
  'casa-azul-oro': casaAzulOro,
  'altos-de-chapa': altosDeChapa,
  astillero,
  cantina,
  recuerdos,
  tangueria,
  nautica,
  parrilla,
  'paredon-puerto': paredonPuerto,
  'paredon-azul-oro': paredonAzulOro,
  'paredon-chapas': paredonChapas,
  'esquina-puerto': esquinaPuerto,
  'esquina-milonga': esquinaMilonga,
};
