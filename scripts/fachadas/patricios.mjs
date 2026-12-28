// Las casas de Parque Patricios: el taller de los globos aerostáticos, la escuela palacio, el museo de
// los bichos, el hospital de juguetes, la fábrica de robots, el gimnasio de box, las casas con jardín y
// el salón de baile; los negocios, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { lamparitas, pintado, pts, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { bandera, columna, escalera, vidrios } from './nicolas.mjs';
import { arch, blob, brickWall, bush, door, flowerBox, H, lighter, molding, painted, plinth, pot, rect, rgb, ring, rod, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;
const TAU = Math.PI * 2;
const [ORO, CREMA, AZUL, VERDE, ROJO, NEGRO] = ['#e0ad45', '#f7ecd2', '#2f5f96', '#2f7a62', '#d8432f', '#2b2730'];
const VIVOS = ['#d8432f', '#3f8fc0', '#f2b62e', '#4fae6a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const casa = (w, color, top, parts, more = {}) => ({ w, wall: color, top, parts: parts.flat(9), lamps: [], ...more });
const adentro = (...parts) => c.indoors(parts.flat(9));
const firme = (p) => ({ ...p, soft: false });
const cielo = (W, seed) => wall(0, W, FULL, '#a8d8ec', { seed, damp: 0 });
/** El fondo de un ambiente: más claro arriba. */
const fondo = (d, a, b, u0 = 6, u1 = 66) => ({ d, color: (x, y) => mixColor(hex(a), hex(b), smooth(u0, u1, H - y)), h: () => -2, flat: true, skin: 0.2 });

// ================================================================== lo que se repite

/** Un globo aerostático, con sus gajos, las sogas y la canasta. `plano`: pintado en una pared. */
const globo = (x, u, r, colores, i, { tall = 6, plano = false } = {}) => {
  const forma = join(r * 0.3, blob(x, u, r, r * 1.06), pts([x - r * 0.62, u - r * 0.62], [x + r * 0.62, u - r * 0.62], [x + r * 0.2, u - r * 1.32], [x - r * 0.2, u - r * 1.32]));
  const gajos = (px, y) => { const ancho = r * Math.sqrt(Math.max(0.04, 1 - ((H - y - u) / (r * 1.4)) ** 2)); const k = Math.asin(clamp((px - x) / ancho, -1, 1)) / Math.PI + 0.5; return rgb(colores[Math.min(6, Math.floor(k * 7)) % colores.length]); };
  const [a, b] = [u - r * 1.32, u - r * 1.95];
  const partes = [
    { d: join(0, rect(x - r * 0.3, b, x + r * 0.3, b + r * 0.1, 0.5), rect(x - r * 0.24, b - r * 0.34, x + r * 0.24, b, r * 0.08)), color: wood('#b8783a', 18600 + i, { across: true }), tall: tall - 1, bevel: 1.2, skin: 0.4, cast: 2 },
    { d: join(0, rod(x - r * 0.2, a, x - r * 0.26, b, 0.4), rod(x + r * 0.2, a, x + r * 0.26, b, 0.4)), color: hex('#5a4a3a'), tall: tall - 2, bevel: 0.4, skin: 0 },
    { d: forma, color: gajos, tall, bevel: Math.min(6, r * 0.5), skin: 0.4, shine: 0.4, cast: 3 },
  ];
  return plano ? partes.map((p, k) => firme({ ...pintado(p.d, '#ffffff', 18610 + i * 3 + k), color: p.color })) : partes;
};
/** Una pareja que baila, de perfil y a contraluz. */
const pareja = (x, u, s, vestido, dir = 1, { traje = '#2f2a44', tall = 5 } = {}) => {
  const [B, R] = [(a, b, r, q) => blob(x + dir * a * s, u + b * s, r * s, (q ?? r) * s), (a, b, a1, b1, r) => rod(x + dir * a * s, u + b * s, x + dir * a1 * s, u + b1 * s, r * s)];
  return [
    { d: R(-2, 26, 11, 27, 1.2), color: hex(traje), tall: tall + 2, bevel: 1, skin: 0.2 },
    { d: join(0, B(-4, 35, 3.6), B(5, 33.6, 3.4)), color: (px) => (dir * (px - x) < 0.6 * s ? hex('#e2a67c') : hex('#c98a62')), tall: tall + 1, bevel: 1.8, skin: 0.2 },
    { d: join(0, B(-5, 37, 3.4, 2.6), B(6.4, 35, 3.2, 3.4), B(9, 34, 2)), color: (px) => (dir * (px - x) < 0.6 * s ? hex('#3a2422') : hex('#a8502a')), tall: tall + 1.6, bevel: 1.2, skin: 0.4 },
    { d: join(0.6, B(-4, 25, 3.8, 6.6), R(-5, 19, -8, 2, 1.8), R(-3, 19, -1, 2, 1.8)), color: hex(traje), tall, bevel: 1.8, skin: 0.3, cast: 2 },
    { d: join(0.6, B(5, 25, 3.2, 5.6), pts([x + dir * 2 * s, u + 22 * s], [x + dir * 8 * s, u + 22 * s], [x + dir * 13 * s, u + 9 * s], [x + dir * 1 * s, u + 10 * s])), color: hex(vestido), tall: tall + 0.6, bevel: 1.8, skin: 0.3, cast: 2 },
    { d: join(0, R(4, 10, 4, 2, 1.3), R(9, 11, 15, 7, 1.3)), color: hex('#c98a62'), tall: tall - 1, bevel: 1, skin: 0.2 },
  ];
};
/** Una huella de zapato de baile, pintada. */
const huella = (x, u, s, turn, color, seed) => {
  const P = (a, b) => [x + s * (a * Math.cos(turn) - b * Math.sin(turn)), u + s * (a * Math.sin(turn) + b * Math.cos(turn))];
  return firme(pintado(join(0.8 * s, blob(...P(0, 3), 3 * s, 4.4 * s), rod(...P(0, 0), ...P(0, -5), 1.5 * s), blob(...P(0, -5.4), 2.2 * s, 2.4 * s)), color, seed));
};

// ================================================================== casas
// En varias queda pared libre a propósito: ahí van las carteleras.

/** El taller de los globos: uno inflándose adentro del galpón y otro que ya asoma por el techo. */
function taller() {
  const W = 284;
  const m = W / 2;
  return casa(W, '#c8d4dc', FULL, [
    f.sign(m - 78, m + 78, 91, 106, 'TALLER DE GLOBOS', { bg: '#7a2438', fg: '#ffe9b0', edge: ORO, cap: 10, seed: 18701, out: 7, lit: '#fff0c0' }),
    adentro(
      globo(m, 55, 23, ['#e8372f', '#ffd84f', '#ffffff'], 1, { tall: 7 }),
      globo(m - 52, 44, 12, ['#3f8fc0', '#ffffff'], 2, { tall: 5 }), globo(m + 52, 44, 12, ['#4fae6a', '#ffe9b0'], 3, { tall: 5 }),
      [m - 60, m + 60].map((x, i) => ({ d: rect(x - 9, -2, x + 9, 13, 1), color: wood('#b8783a', 18703 + i, { across: true }), tall: 6, bevel: 1.4, skin: 0.4, cast: 2 })),
      fondo(arch(m - 74, -3, m + 74, 82, 30), '#7a5a5a', '#ffe6b4', 4, 74),
    ),
    { d: ring(arch(m - 80, -3, m + 80, 88, 33), arch(m - 74, -3, m + 74, 82, 30)), color: painted('#7a8a9a', 18705, { damp: 0.1 }), tall: 5, bevel: 1.6, skin: 0.3, shine: 0.4, cast: 5 },
    [30, W - 30].map((x, i) => [windowAt(x, 40, 26, 34, { trim: CREMA, frame: '#3a4a5a', bars: { step: 6 }, seed: 18707 + i }), pot(x, 18709 + i, { size: 0.95, flowers: ['#ffd84f', '#e8567a'] })]),
    // El techo curvo, de chapa, y el globo que se asoma.
    { d: within((x, y) => 108 + 16 * Math.sqrt(Math.max(0, 1 - ((x - m) / (m + 8)) ** 2)) - (H - y), [0, Y(127), W, Y(100)]), color: (x) => (Math.sin(x * 0.9) > 0 ? hex('#8a9cac') : hex('#a4b4c2')), tall: 4, bevel: 1.6, skin: 0.4, shine: 0.4, cast: 4 },
    globo(56, 134, 17, ['#8a5fc0', '#ffd84f'], 4, { tall: 2.4 }), globo(W - 62, 138, 20, ['#ff8a3a', '#ffffff', '#3fa8a0'], 5, { tall: 2.4 }),
    plinth(0, W, 10, '#5f7080', { seed: 18711 }),
    brickWall(0, W, 108, { seed: 18713, colors: ['#d8b49a', '#e4c4aa', '#c8a288'], mortar: '#f4e8d8' }),
    cielo(W, 18715),
  ], { lamps: [{ x: m, up: 44, r: 90, k: 0.8 }] });
}

/** La escuela palacio: la galería de arcos, la torre del reloj y la bandera. */
function escuela() {
  const W = 296;
  const m = W / 2;
  const PIEDRA = '#fff4dc';
  return casa(W, '#e8b48a', FULL, [
    f.sign(m - 44, m + 44, 77, 91, 'ESCUELA', { bg: AZUL, fg: '#ffffff', edge: ORO, cap: 10, seed: 18725, out: 7, lit: '#ffffff' }),
    // La torre, con el reloj.
    { d: join(0, rod(m, 112, m, 118, 0.9), rod(m, 112, m + 4.4, 110, 0.9)), color: hex(NEGRO), tall: 9, bevel: 0.4, skin: 0 }, { d: blob(m, 112, 9), color: hex('#fffdf2'), tall: 7, bevel: 1, skin: 0.1, lit: hex('#ffe9a0') }, { d: blob(m, 112, 11.6), color: hex(ORO), tall: 6.4, bevel: 1.4, skin: 0, shine: 0.7, cast: 3 },
    { d: join(0, rect(m - 27, 125, m + 27, 129, 1), rect(m - 25, 96, m + 25, 99, 0.8)), color: painted(PIEDRA, 18721, { damp: 0 }), tall: 6, bevel: 1.4, skin: 0.4, cast: 4 },
    { d: rect(m - 23, 80, m + 23, 127, 0.8), color: painted('#e8a878', 18723, { damp: 0 }), tall: 4, bevel: 1.4, skin: 0.5, cast: 4, soft: false },
    bandera(m + 1, 129, 22, 10).slice(1), { d: rod(m, 128, m, 141, 0.8), color: hex('#c98d4e'), tall: 5, bevel: 0.6, skin: 0 },
    // La entrada, con su escalera.
    escalera(m - 34, m + 34, 3, 4, PIEDRA, 18727),
    door(m, 34, 64, AZUL, { leaves: 2, transom: 10, rise: 13, trim: PIEDRA, seed: 18729 }), [m - 27, m + 27].map((x, i) => wallLamp(x, 46, i ? -1 : 1)),
    // La galería: arcos con columnas; adentro, los dibujos del grado y las mochilas colgadas.
    [0, 1].map((lado) => {
      const xs = [28, 62, 96].map((x) => (lado ? W - x : x));
      return [
        xs.map((x, i) => [
          adentro(
            { d: rect(x - 8, 26, x + 8, 40, 0.8), color: (px, y) => { const [a, b] = [(px - x) / 8, (H - y - 33) / 7]; return i % 3 === 0 ? (Math.hypot(a, b - 0.2) < 0.45 ? hex('#ffd23f') : b < -0.4 ? hex('#4fae6a') : hex('#bfe8f4')) : i % 3 === 1 ? (Math.abs(a) < 0.45 && b < 0.1 ? hex('#e8703a') : Math.abs(a) < 0.7 - b && b > 0.05 ? hex('#d8432f') : hex('#fff8e0')) : Math.hypot(a, b) < 0.55 && Math.hypot(a, b) > 0.25 ? hex(VIVOS[Math.floor((Math.atan2(b, a) / TAU + 1) * 6) % 6]) : hex('#ffffff'); }, tall: 2, bevel: 0.6, skin: 0.1, cast: 1 },
            fondo(arch(x - 13, 10, x + 13, 58, 13), '#c08a68', '#ffe9c0', 12, 54),
          ),
          { d: ring(arch(x - 17, 8, x + 17, 62, 17), arch(x - 13, 10, x + 13, 58, 13)), color: painted(PIEDRA, 18731 + i + lado * 3, { damp: 0.1 }), tall: 4, bevel: 1.3, skin: 0.4, cast: 4 },
          windowAt(x, 74, 21, 24, { trim: PIEDRA, frame: '#6a4a3a', seed: 18737 + i + lado * 3 }),
        ]),
        [45, 79].map((x, i) => columna(lado ? W - x : x, 8, 48, 2.8, PIEDRA, 18743 + i + lado * 2)),
      ];
    }),
    f.balustrade(0, m - 25, 106, PIEDRA, { seed: 18747, h: 11, posts: 4 }), f.balustrade(m + 25, W, 106, PIEDRA, { seed: 18749, h: 11, posts: 4 }),
    molding(0, W, [[102, 107, 3.4], [66, 69, 2.4]], PIEDRA, { seed: 18751, cast: 4 }),
    plinth(0, W, 9, '#b87a5a', { seed: 18753 }), wall(0, W, 107, '#eab890', { seed: 18755, damp: 0.2 }), cielo(W, 18757),
  ], { lamps: [{ x: m - 27, up: 48, r: 26, k: 0.9 }, { x: m + 27, up: 48, r: 26, k: 0.9 }] });
}

/** El museo de los bichos: un dinosaurio entero en la vidriera, y mariposas. */
function museo() {
  const W = 272;
  const HUESO = '#fff6e0';
  const [x0, x1] = [70, 254];
  const o = 164;
  const hueso = (d, i, tall = 6) => ({ d, color: painted(HUESO, 18770 + i, { damp: 0 }), tall, bevel: 1.4, skin: 0.4, cast: 2 });
  const mariposa = (x, u, s, a, b) => [
    { d: rod(x, u - 3 * s, x, u + 3.6 * s, 0.7 * s), color: hex(NEGRO), tall: 6, bevel: 0.5, skin: 0 },
    { d: join(0, ...[-1, 1].map((k) => blob(x + k * 3 * s, u + 2.6 * s, 1.2 * s))), color: hex(b), tall: 5.4, bevel: 0.5, skin: 0 },
    { d: join(0, ...[-1, 1].flatMap((k) => [blob(x + k * 3.6 * s, u + 2.4 * s, 3.4 * s, 3 * s), blob(x + k * 2.8 * s, u - 2 * s, 2.4 * s)])), color: hex(a), tall: 4, bevel: 1, skin: 0.2, cast: 2 }];
  return casa(W, '#4f8a7a', FULL, [
    f.sign(74, 250, 88, 103, 'MUSEO DE LOS BICHOS', { bg: '#24403a', fg: '#ffe9b0', edge: ORO, cap: 9.6, seed: 18761, out: 6, lit: '#fff0c0' }),
    adentro(
      // El esqueleto: cráneo, cuello, espinazo con costillas, cola y patas.
      { d: join(0, blob(o + 58, 64, 1.8), rect(o + 60, 55.6, o + 72, 56.6, 0.3)), color: hex('#5a4438'), tall: 9, bevel: 0.4, skin: 0 },
      hueso(join(1, blob(o + 59, 62, 7, 5.4), rect(o + 60, 54, o + 74, 62, 2.4)), 0, 7),
      hueso(join(0, ...Array.from({ length: 9 }, (_, i) => { const t = i / 8; return blob(lerp(o + 28, o + 54, t), lerp(42, 60, t ** 0.8), 2.8); })), 1),
      hueso(join(0, ...Array.from({ length: 8 }, (_, i) => blob(o - 14 + i * 6, 42 + 3 * Math.sin((i / 7) * Math.PI), 3.2))), 2),
      hueso(join(0, ...Array.from({ length: 11 }, (_, i) => blob(o - 20 - i * 5.6, 41 - 1.7 * i + 0.16 * i * i, 2.8 - i * 0.18))), 3),
      hueso(join(0, ...Array.from({ length: 6 }, (_, i) => rod(o - 8 + i * 6, 42, o - 5 + i * 6, 26 + Math.abs(i - 2.5) * 1.6, 1))), 4, 5),
      hueso(join(0, rod(o - 14, 40, o - 7, 27, 2.4), rod(o - 7, 27, o - 14, 16.6, 2), rod(o - 14, 16.6, o - 5, 15.6, 1.8), rod(o + 27, 40, o + 33, 27, 2), rod(o + 33, 27, o + 28, 16.6, 1.8), rod(o + 28, 16.6, o + 36, 15.6, 1.6)), 5),
      { d: rect(x0 + 8, 9, x1 - 8, 14.4, 1), color: hex('#7a4a34'), tall: 7, bevel: 1.2, skin: 0.3, cast: 2 },
      fondo(rect(x0, 9, x1, 76, 0.6), '#6a9a8a', '#f0f6d0', 12, 70),
    ),
    { d: ring(rect(x0 - 5, 4, x1 + 5, 81, 1.6), rect(x0, 9, x1, 76, 0.6)), color: painted(CREMA, 18781, { damp: 0.1 }), tall: 5, bevel: 1.6, skin: 0.4, cast: 5 },
    door(32, 31, 66, '#7a4a34', { leaves: 2, transom: 10, rise: 12, trim: CREMA, seed: 18783 }),
    mariposa(20, 98, 1.7, '#ff8a3a', '#ffe9b0'), mariposa(46, 101, 1.4, '#6fc0f0', '#ffffff'),
    f.cornice(0, W, 122, CREMA, { seed: 18785 }), [20, 252].map((x, i) => bush(x, 136, 20, 8, 18787 + i, { leaves: 50, size: 3.4 })),
    molding(0, W, [[110, 112.6, 2]], CREMA, { seed: 18789, cast: 3 }), plinth(0, W, 9, '#386a5c', { seed: 18791 }),
    wall(0, W, 124, '#5a9886', { seed: 18793, damp: 0.2 }), cielo(W, 18795),
  ], { lamps: [{ x: 162, up: 46, r: 84, k: 0.7 }] });
}

/** El hospital de juguetes: los osos con venda esperan turno en la ventana. */
function hospital() {
  const W = 262;
  const m = 122;
  const venda = (x, u, s) => [{ d: join(0, rect(x - 1 * s, u - 2.4 * s, x + 1 * s, u + 2.4 * s, 0.2), rect(x - 2.4 * s, u - 1 * s, x + 2.4 * s, u + 1 * s, 0.2)), color: hex(ROJO), tall: 11, bevel: 0.4, skin: 0 }, { d: rect(x - 6.4 * s, u - 3 * s, x + 6.4 * s, u + 3 * s, 1), color: hex('#ffffff'), tall: 9, bevel: 0.8, skin: 0.2 }];
  return casa(W, '#f4b8c0', FULL, [
    f.sign(m - 86, m + 86, 78, 93, 'HOSPITAL DE JUGUETES', { bg: '#ffffff', fg: '#2f7a9a', edge: '#e8567a', cap: 8.8, seed: 18801, out: 6, lit: '#ffffff' }),
    // La cruz con un corazón.
    { d: join(0.4, blob(m - 3, 113, 3.6), blob(m + 3, 113, 3.6), pts([m - 6.4, 112], [m + 6.4, 112], [m, 104.6])), color: hex('#ffffff'), tall: 8, bevel: 1.2, skin: 0.1 },
    { d: join(0, rect(m - 6.4, 99, m + 6.4, 125, 1.6), rect(m - 13, 105.6, m + 13, 118.4, 1.6)), color: painted('#e8483a', 18803, { damp: 0 }), tall: 5, bevel: 2, skin: 0.3, shine: 0.4, cast: 4 },
    [[44, 2], [196, 3]].map(([x, n], k) => [
      adentro(
        n === 2 ? [venda(x, 47.6, 1), c.teddy(x, 22, 1.5, '#b97a42')] : [c.robot(x - 9, 22, 1.4, '#6fa9c9'), venda(x + 11, 41, 0.8), c.teddy(x + 11, 22, 1.1, '#e8c08a')],
        c.board(x - 24, x + 24, 21.6, '#ffffff'), fondo(rect(x - 24, 16, x + 24, 62, 1), '#8ac0d0', '#f4fcf4', 20, 58),
      ),
      { d: ring(rect(x - 28.6, 11.6, x + 28.6, 66.4, 1.6), rect(x - 24, 16, x + 24, 62, 1)), color: painted('#ffffff', 18805 + k, { damp: 0 }), tall: 5, bevel: 1.5, skin: 0.4, cast: 4 },
    ]),
    door(m, 33, 62, '#3f9ab8', { leaves: 2, transom: 10, trim: '#ffffff', seed: 18809 }), wallLamp(m - 27, 48, 1), wallLamp(m + 27, 48, -1),
    [44, 196].map((x, i) => windowAt(x, 98, 26, 20, { trim: '#ffffff', frame: '#3f9ab8', seed: 18811 + i })),
    f.cornice(0, W, 127, '#ffffff', { seed: 18815 }), molding(0, W, [[71, 73.4, 2]], '#ffffff', { seed: 18817, cast: 3 }),
    plinth(0, W, 9, '#d08a9a', { seed: 18819 }), wall(0, W, FULL, '#f8c4ca', { seed: 18821, damp: 0.2 }),
  ], { lamps: [{ x: m - 27, up: 50, r: 26, k: 0.9 }, { x: m + 27, up: 50, r: 26, k: 0.9 }] });
}

/** La fábrica de robots: vidrio de punta a punta y uno enorme que saluda desde el techo. */
function robots() {
  const W = 280;
  const tuerca = (x, u, r, color) => ({ d: ring(join(0, blob(x, u, r), ...Array.from({ length: 8 }, (_, i) => blob(x + r * Math.cos(i * TAU / 8), u + r * Math.sin(i * TAU / 8), r * 0.22))), blob(x, u, r * 0.42)), color: hex(color), tall: 5, bevel: 1.2, skin: 0, shine: 0.7, cast: 2 });
  const R = 216;
  return casa(W, '#5a7a9a', FULL, [
    f.sign(24, 152, 74, 90, 'FÁBRICA DE ROBOTS', { bg: '#1f2c44', fg: '#7af0e0', edge: '#7af0e0', cap: 8.8, seed: 18831, out: 7, lit: '#a8fff0' }),
    adentro(
      // La línea de montaje: cada uno un poco más armado que el anterior.
      [46, 82, 118, 154].map((x, i) => [i === 0 ? [{ d: rect(x - 6, 27, x + 6, 38, 1.4), color: hex('#aeb6c0'), tall: 5, bevel: 1.4, skin: 0, shine: 0.6 }] : c.robot(x, 27, 1.24 + i * 0.06, VIVOS[[0, 1, 2, 4][i]])]),
      { d: rect(24, 21, 176, 26, 1.6), color: hex('#3a3f54'), tall: 7, bevel: 1.2, skin: 0.2, cast: 2 }, { d: join(0, ...Array.from({ length: 10 }, (_, i) => blob(30 + i * 15.6, 17.6, 2.8))), color: hex('#c8d0da'), tall: 6, bevel: 1, skin: 0, shine: 0.7 },
      { d: join(0, rod(64, 66, 64, 58, 1.4), rod(64, 58, 58, 52, 1.2), rod(64, 58, 70, 52, 1.2), rod(100, 66, 100, 60, 1.4), rod(100, 60, 94, 54, 1.2), rod(100, 60, 106, 54, 1.2)), color: hex('#ff8a3a'), tall: 6, bevel: 0.9, skin: 0, shine: 0.6 },
      fondo(rect(20, 10, 180, 66, 0.6), '#4a6a8a', '#d8f4f4', 14, 62),
    ),
    { d: join(0, rect(73, 10, 74.6, 66, 0.1), rect(126, 10, 127.6, 66, 0.1)), color: hex('#dfe8ee'), tall: 8, bevel: 0.5, skin: 0 },
    { d: ring(rect(16, 6, 184, 70, 1.4), rect(20, 10, 180, 66, 0.6)), color: hex('#dfe8ee'), tall: 5, bevel: 1.4, skin: 0.2, shine: 0.6, cast: 4 },
    // El robot gigante es la puerta: las piernas, la panza y la mano que saluda.
    { d: join(0, blob(R - 9, 109, 4.2), blob(R + 9, 109, 4.2)), color: hex('#ffe14d'), tall: 12, bevel: 1.6, skin: 0, glow: 0.4, lit: hex('#fff6a0') },
    { d: both(blob(R, 101, 9, 5), rect(R - 12, 94, R + 12, 101, 0)), color: hex('#24304a'), tall: 12, bevel: 0.6, skin: 0 },
    { d: join(0, rod(R, 119, R, 128, 1), blob(R, 130, 3)), color: hex(ROJO), tall: 8, bevel: 1.2, skin: 0, glow: 0.3 },
    { d: rect(R - 20, 91, R + 20, 119, 5), color: painted('#ffb02e', 18833, { damp: 0 }), tall: 8, bevel: 2.4, skin: 0.2, shine: 0.6, cast: 4 },
    { d: rect(R - 8, 85, R + 8, 92, 1), color: hex('#8a94a4'), tall: 5, bevel: 1.4, skin: 0, shine: 0.7 },
    door(R, 32, 58, '#24476e', { leaves: 2, transom: 8, trim: '#dfe8ee', seed: 18835 }),
    { d: join(0, ...[0, 1, 2].map((i) => blob(R - 13 + i * 13, 74, 3))), color: (x) => hex(['#ff5a4a', '#ffe14d', '#6fe07a'][clamp(Math.floor((x - R + 19) / 13), 0, 2)]), tall: 11, bevel: 1.2, skin: 0, glow: 0.3 },
    { d: join(0, rod(R - 32, 80, R - 40, 56, 4), blob(R - 41, 50, 6)), color: painted('#8a94a4', 18837, { damp: 0 }), tall: 7, bevel: 2.4, skin: 0, shine: 0.6, cast: 3 }, { d: join(0, rod(R + 31, 80, R + 46, 100, 4), blob(R + 48, 105, 6.4)), color: painted('#8a94a4', 18839, { damp: 0 }), tall: 7, bevel: 2.4, skin: 0, shine: 0.6, cast: 3 },
    { d: rect(R - 31, -3, R + 31, 86, 6), color: painted('#ff9a2e', 18841, { damp: 0 }), tall: 4, bevel: 2.4, skin: 0.2, shine: 0.5, cast: 4 },
    vidrios(6, 176, 94, 122, 8, 2, '#7ac0d8', 18843), tuerca(12, 82, 8, '#f2b62e'), tuerca(163, 82, 7, '#c8d0da'),
    molding(0, W, [[123, 128, 3.4], [90, 92.6, 2]], '#dfe8ee', { seed: 18845, cast: 4 }), plinth(0, W, 9, '#3a5470', { seed: 18847 }), wall(0, W, 126, '#6a8cae', { seed: 18849, damp: 0.1 }), cielo(W, 18851),
  ], { lamps: [{ x: 100, up: 42, r: 84, k: 0.7 }] });
}

/** El gimnasio de box: el ring adentro, la bolsa y los guantes en el cartel. */
function gimnasio() {
  const W = 268;
  const guante = (x, u, s, dir, i) => [
    { d: rect(x - 5 * s, u - 11 * s, x + 5 * s, u - 5.6 * s, 1.4), color: hex('#ffffff'), tall: 8, bevel: 1.4, skin: 0.1, cast: 2 },
    { d: join(1.4 * s, blob(x + dir * 1 * s, u + 1 * s, 8 * s, 7.4 * s), blob(x - dir * 6 * s, u - 1 * s, 3.4 * s, 4.4 * s), rect(x - 5 * s, u - 7 * s, x + 5 * s, u + 1 * s, 2)), color: painted('#e8372f', 18860 + i, { damp: 0 }), tall: 7, bevel: 3, skin: 0.1, shine: 0.8, cast: 3 }];
  return casa(W, '#d8b26a', 120, [
    f.sign(46, 156, 84, 99, 'GIMNASIO', { bg: '#24303a', fg: '#ffe07a', edge: ROJO, cap: 10.6, seed: 18861, out: 6, lit: '#fff0b0' }), guante(30, 94, 1.1, 1, 0), guante(172, 94, 1.1, -1, 1),
    adentro(
      // La bolsa y la pera.
      { d: join(0, rod(60, 72, 60, 58, 0.5), rod(150, 72, 150, 60, 0.6)), color: hex('#8a94a4'), tall: 5, bevel: 0.4, skin: 0 }, { d: join(0, rect(53, 48, 67, 50.4, 0.4), rect(53, 30, 67, 32.4, 0.4)), color: hex('#ffffff'), tall: 9, bevel: 0.6, skin: 0 }, { d: rect(52, 22, 68, 58, 5), color: painted('#8a3a2a', 18863, { damp: 0 }), tall: 7, bevel: 3, skin: 0.3, shine: 0.5, cast: 3 },
      { d: join(1, blob(150, 52, 5.4, 6.4), blob(150, 58, 2.4)), color: hex('#d8432f'), tall: 7, bevel: 2.4, skin: 0.1, shine: 0.7, cast: 2 },
      // El ring: las sogas y las esquinas.
      { d: join(0, rect(82, 14, 86, 44, 0.8), rect(128, 14, 132, 44, 0.8)), color: (x) => (x < 100 ? hex('#3f8fc0') : hex('#e8372f')), tall: 8, bevel: 1.2, skin: 0.1, shine: 0.5 }, { d: join(0, ...[24, 32, 40].map((u) => rect(84, u, 130, u + 1.8, 0.4))), color: (x, y) => hex(['#ffffff', '#e8372f', '#ffffff'][clamp(Math.floor((H - y - 22) / 8), 0, 2)]), tall: 6, bevel: 0.6, skin: 0.1 }, { d: rect(78, 8, 136, 16, 1), color: hex('#5a8ab0'), tall: 7, bevel: 1.2, skin: 0.2, cast: 2 },
      fondo(rect(44, 8, 158, 72, 0.6), '#8a6a4a', '#ffeaba', 12, 68),
    ),
    { d: ring(rect(39, 3, 163, 77, 1.6), rect(44, 8, 158, 72, 0.6)), color: painted('#24303a', 18865, { damp: 0 }), tall: 5, bevel: 1.4, skin: 0.3, cast: 4 },
    door(20, 25, 60, '#a8342a', { transom: 9, trim: CREMA, seed: 18867 }),
    // De acá a la punta, la pared libre.
    windowAt(218, 88, 30, 18, { trim: CREMA, frame: '#24303a', bars: { step: 5 }, seed: 18869 }), wallLamp(182, 60, 1),
    molding(0, W, [[114, 121, 3.4], [80, 82, 1.4]], CREMA, { seed: 18871, cast: 4 }), plinth(0, W, 10, '#a8803a', { seed: 18873 }), wall(0, W, 118, '#e4c07a', { seed: 18875, damp: 0.25 }),
  ], { lamps: [{ x: 100, up: 44, r: 60, k: 0.7 }, { x: 182, up: 62, r: 26, k: 0.9 }] });
}

/** Las casas con jardín: dos pisos alrededor de un patio; por el portón se ven los canteros. */
function jardin() {
  const W = 288;
  const m = W / 2;
  return casa(W, '#a8c88a', 128, [
    // El patio, al aire: de noche queda oscuro.
    [
      [m - 11, m + 11].map((x, i) => bush(x, 15, 9, 9, 18881 + i, { leaves: 40, size: 2.8, flowers: ['#ff6ab0', '#ffd84f'], blooms: 6 })),
      { d: pts([m - 5, -3], [m + 5, -3], [m + 2.4, 26], [m - 2.4, 26]), color: hex('#f0d8b0'), tall: 1, bevel: 0.5, skin: 0.5 }, bush(m, 40, 12, 9, 18885, { leaves: 40, size: 3 }), { d: rod(m, 24, m, 36, 1.6), color: hex('#8a5a34'), tall: 3, bevel: 1, skin: 0.4 },
      fondo(arch(m - 25, -3, m + 25, 62, 24), '#7ab05a', '#fff6cc', 6, 46),
    ],
    { d: ring(arch(m - 31, -3, m + 31, 68, 29), arch(m - 25, -3, m + 25, 62, 24)), color: painted('#fffaf0', 18887, { damp: 0.1 }), tall: 5, bevel: 1.6, skin: 0.4, cast: 5 },
    // Los balcones de arriba, con malvones y ropa tendida.
    [34, 106, 182, W - 34].map((x, i) => [flowerBox(x, 80, 32, 18893 + i, { flowers: [VIVOS[(i * 3) % 8], '#ffffff'] }), windowAt(x, 82, 25, 28, { trim: '#fffaf0', frame: '#7a4a34', shutter: i % 3 ? null : '#d8604a', seed: 18889 + i })]),
    door(30, 25, 56, '#d8604a', { transom: 8, trim: '#fffaf0', seed: 18897 }), door(W - 30, 25, 56, '#3f8fa8', { transom: 8, trim: '#fffaf0', seed: 18899 }),
    // Y entre cada puerta y el portón, pared libre.
    f.roofTiles(0, W, 116, 132, { seed: 18901 }), molding(0, W, [[70.6, 73.4, 2.4]], '#fffaf0', { seed: 18903, cast: 3 }),
    plinth(0, W, 10, '#7a9a5e', { seed: 18905 }), wall(0, W, 120, '#b4d496', { seed: 18907, damp: 0.25 }),
  ]);
}

/** El salón de baile: las parejas giran atrás de los ventanales. */
function salon() {
  const W = 258;
  const m = W / 2;
  return casa(W, '#6a3a6a', FULL, [
    f.sign(m - 66, m + 66, 84, 100, 'SALÓN LA RONDA', { bg: '#2a1c3a', fg: '#ffd84f', edge: '#ff7aa8', cap: 10, seed: 18911, out: 7, lit: '#fff0a0' }), lamparitas(6, W - 6, 109, 18913),
    [46, W - 46].map((x, i) => [
      adentro(
        pareja(x, 12, 1.24, ['#e8372f', '#3fa8a0'][i], i ? -1 : 1),
        { d: join(0, ...Array.from({ length: 10 }, (_, k) => blob(x - 28 + hash(k, i, 18915) * 56, 34 + hash(k, i, 18916) * 36, 1.1))), color: hex('#fff6c8'), tall: 2, bevel: 0.5, skin: 0, glow: 0.4 },
        { d: rect(x - 31, 6, x + 31, 13, 0.2), color: wood('#c8804a', 18917 + i, { across: true }), tall: 1, bevel: 0.4, skin: 0.2 }, fondo(arch(x - 31, 6, x + 31, 74, 22), '#c8504a', '#ffd890', 12, 66),
      ),
      { d: ring(arch(x - 36, 1, x + 36, 79, 26), arch(x - 31, 6, x + 31, 74, 22)), color: painted('#ffe9c8', 18919 + i, { damp: 0.1 }), tall: 5, bevel: 1.6, skin: 0.4, cast: 5 },
    ]),
    door(m, 33, 64, '#a8243e', { leaves: 2, transom: 10, rise: 13, trim: '#ffe9c8', seed: 18921 }),
    [40, m, W - 40].map((x, i) => (i === 1 ? [{ d: f.star(x, 125, 8), color: hex('#ffd84f'), tall: 7, bevel: 1.8, skin: 0.1, shine: 0.7, cast: 3, lit: hex('#fff0a0') }] : [])),
    f.cornice(0, W, 116, '#ffe9c8', { seed: 18923 }), plinth(0, W, 9, '#4a2a4c', { seed: 18925 }), wall(0, W, FULL, '#7a4678', { seed: 18927, damp: 0.2 }),
  ], { lamps: [{ x: 46, up: 40, r: 46, k: 0.9 }, { x: W - 46, up: 40, r: 46, k: 0.9 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', stripes: [VERDE, '#ffffff'], front: VERDE };

/** Videojuegos: tres máquinas prendidas. */
const videojuegos = () => local({
  ...BASE, w: 204, wall: '#5a5aa8', seed: 18940, name: 'VIDEOJUEGOS', board: { bg: '#1c1a34', fg: '#7af0e0', edge: '#ff5aa0', cap: 9.6, lit: '#a8fff0' }, stripes: ['#ff5aa0', '#1c1a34'], front: '#2a2450', back: '#c8c0f0', panes: 1,
  goods: (x0, x1, u0) => adentro([0.18, 0.5, 0.82].map((k, i) => {
    const x = lerp(x0, x1, k); const [a, b] = [['#e8372f', '#ffd84f'], ['#3f8fc0', '#ffffff'], ['#4fae6a', '#ffe14d']][i];
    // La pantalla: un fantasmita, una nave o una víbora de cuadraditos.
    const dibujos = [[' ## ', '####', '# ##', '####', '#  #'], ['  # ', ' ## ', '####', '# # ', '    '], ['### ', '  # ', '  ##', '   #', '####']];
    return [
      { d: rect(x - 9, u0 + 30, x + 9, u0 + 45, 1), color: (px, y) => { const [p, q] = [Math.floor((px - x + 7) / 3.5), Math.floor((u0 + 44 - H + y) / 2.8)]; return dibujos[i][q]?.[p] === '#' ? hex(b) : hex('#1c2440'); }, tall: 7, bevel: 0.6, skin: 0, glow: 0.3 },
      { d: join(0, blob(x - 4, u0 + 26, 1.8), blob(x + 3, u0 + 25, 1.3), blob(x + 6.6, u0 + 25, 1.3)), color: hex(b), tall: 10, bevel: 0.8, skin: 0, shine: 0.6 },
      { d: rect(x - 11, u0 + 50, x + 11, u0 + 57, 1.2), color: hex(b), tall: 8, bevel: 1, skin: 0, glow: 0.2 }, { d: pts([x - 13, u0 + 22], [x + 13, u0 + 22], [x + 11, u0 + 28], [x - 11, u0 + 28]), color: hex(NEGRO), tall: 8, bevel: 1, skin: 0.1, cast: 2 },
      { d: rect(x - 12.6, u0, x + 12.6, u0 + 60, 3), color: painted(a, 18941 + i, { damp: 0 }), tall: 5, bevel: 2, skin: 0.2, shine: 0.5, cast: 3 },
    ];
  })),
});

/** Pochoclos: la máquina de vidrio y las cajas a rayas. */
const pochoclos = () => local({
  ...BASE, w: 200, wall: '#f0a87a', seed: 18960, name: 'POCHOCLOS', board: { bg: '#d8342f', fg: '#ffffff', edge: '#ffd84f', cap: 11, lit: '#ffffff' }, stripes: ['#d8342f', '#ffffff'], front: '#a8242a', back: '#fff2d0', panes: 1, side: 'left',
  goods: (x0, x1, u0) => {
    const pila = (x, u, w, h, i, n) => ({ d: join(0.4, ...Array.from({ length: n }, (_, k) => blob(x + (hash(k, i, 18961) - 0.5) * w, u + hash(k, i, 18962) * h * (1 - Math.abs(hash(k, i, 18961) - 0.5)), 2.8))), color: (px, y) => mixColor(hex('#fff6d8'), hex('#ffd878'), hash(Math.floor(px / 2), Math.floor(y / 2), 18963)), tall: 7, bevel: 1.8, skin: 0.6 });
    const caja = (x, s, i) => [pila(x, u0 + 21 * s, 14 * s, 7 * s, i, 16), { d: pts([x - 8 * s, u0 + 22 * s], [x + 8 * s, u0 + 22 * s], [x + 6 * s, u0], [x - 6 * s, u0]), color: (px) => (Math.floor((px - x + 40) / (2.8 * s)) % 2 ? hex('#ffffff') : hex('#e8372f')), tall: 6, bevel: 1.4, skin: 0.2, cast: 3 }];
    const m = lerp(x0, x1, 0.4);
    return adentro(
      pila(m, u0 + 27, 34, 14, 1, 46), { d: join(0, rect(m - 21, u0 + 22, m - 19.6, u0 + 54, 0.2), rect(m + 19.6, u0 + 22, m + 21, u0 + 54, 0.2)), color: hex(ORO), tall: 7, bevel: 0.6, skin: 0, shine: 0.8 },
      { d: join(0.6, rect(m - 8, u0 + 44, m + 8, u0 + 50, 2), rod(m, u0 + 50, m, u0 + 55, 0.8)), color: hex('#c8d0da'), tall: 6, bevel: 1.6, skin: 0, shine: 0.8 },
      { d: rect(m - 23, u0 + 54, m + 23, u0 + 60, 1.6), color: hex('#e8372f'), tall: 7, bevel: 1.4, skin: 0.1, cast: 2 }, { d: rect(m - 23, u0 + 12, m + 23, u0 + 22, 1.6), color: hex('#e8372f'), tall: 7, bevel: 1.4, skin: 0.1, cast: 2 }, { d: join(0, ring(blob(m - 13, u0 + 7, 8), blob(m - 13, u0 + 7, 6)), ring(blob(m + 13, u0 + 7, 8), blob(m + 13, u0 + 7, 6))), color: hex(ORO), tall: 8, bevel: 0.8, skin: 0, shine: 0.8 },
      { d: rect(m - 20, u0 + 22, m + 20, u0 + 54, 0.4), color: hex('#ffe6a8'), tall: 1, bevel: 0.4, skin: 0, glow: 0.2 },
      caja(x1 - 12, 1, 2), caja(x1 - 31, 0.8, 3),
    );
  },
});

/** Patines y patinetas, colgados y en fila. */
const patin = (color, s, i) => (x, u) => ({ w: 25 * s, parts: [
  { d: join(0, ...[4, 10, 16, 21].map((a) => blob(x + a * s, u + 2.6 * s, 2.5 * s))), color: hex(['#ffd84f', '#ffffff', '#ff8ac0'][i % 3]), tall: 7, bevel: 1, skin: 0, shine: 0.6 }, { d: rect(x + 2 * s, u + 4.6 * s, x + 23 * s, u + 6.8 * s, 0.5), color: hex('#c8d0da'), tall: 5, bevel: 0.7, skin: 0, shine: 0.8 },
  { d: join(0, ...[0, 1, 2].map((k) => rod(x + 9.6 * s, u + (12 + k * 3.6) * s, x + 13.6 * s, u + (12.6 + k * 3.6) * s, 0.7 * s))), color: hex('#ffffff'), tall: 8, bevel: 0.5, skin: 0 },
  { d: join(1.4 * s, rect(x + 2.4 * s, u + 7 * s, x + 12.6 * s, u + 24 * s, 2), rect(x + 3 * s, u + 7 * s, x + 23 * s, u + 13 * s, 2.4)), color: painted(color, 18980 + i, { damp: 0 }), tall: 6, bevel: 2.4, skin: 0.2, shine: 0.6, cast: 2 }] });
const patines = () => local({
  ...BASE, w: 198, wall: '#7ad0c0', seed: 18980, name: 'PATINES', board: { bg: '#e8487a', fg: '#ffffff', edge: '#ffe14d', cap: 11.6, lit: '#ffffff' }, stripes: ['#ffe14d', '#e8487a'], front: '#2f7a8a', back: '#f0fffa', panes: 1,
  goods: (x0, x1, u0) => adentro(
    c.row(x0 + 2, x1 - 1, u0 + 33, [patin('#e8372f', 0.94, 0), patin('#3f8fc0', 0.94, 1), patin('#8a5fc0', 0.94, 2)], 18981, 3), c.board(x0, x1, u0 + 33, '#c98d4e'),
    // Las patinetas, paradas.
    [0.12, 0.31, 0.5, 0.69, 0.88].map((k, i) => { const x = lerp(x0, x1, k); return [{ d: join(0, blob(x - 5.4, u0 + 6, 1.8, 2.4), blob(x + 5.4, u0 + 6, 1.8, 2.4), blob(x - 5.4, u0 + 22, 1.8, 2.4), blob(x + 5.4, u0 + 22, 1.8, 2.4)), color: hex('#ffffff'), tall: 5, bevel: 1, skin: 0 }, { d: f.star(x, u0 + 14, 3), color: hex('#ffffff'), tall: 8, bevel: 0.5, skin: 0 }, { d: rect(x - 5, u0, x + 5, u0 + 28, 5), color: painted(VIVOS[(i * 3 + 1) % 8], 18985 + i, { damp: 0 }), tall: 6, bevel: 1.6, skin: 0.1, shine: 0.6, cast: 2 }]; }),
  ),
});

/** Telescopios: la luna, los planetas y uno apuntando al cielo. */
const telescopios = () => local({
  ...BASE, w: 206, wall: '#3f5a8a', seed: 19000, name: 'TELESCOPIOS', board: { bg: '#16203c', fg: '#ffe9a0', edge: '#8ab4f0', cap: 9.4, lit: '#fff6c8' }, stripes: ['#16203c', '#8ab4f0'], front: '#16203c', back: '#31508a', lit: '#5a86d0', panes: 1, side: 'left',
  goods: (x0, x1, u0) => {
    const X = (k) => lerp(x0, x1, k);
    return adentro(
      { d: join(0, ...Array.from({ length: 14 }, (_, i) => blob(X(hash(i, 1, 19001)), u0 + 26 + 34 * hash(i, 2, 19001), 0.9))), color: hex('#fff6c8'), tall: 2, bevel: 0.4, skin: 0, glow: 0.5 },
      { d: join(0, blob(X(0.14) - 3, u0 + 52, 2), blob(X(0.14) + 3, u0 + 47, 1.5)), color: hex('#d8c890'), tall: 7, bevel: 0.5, skin: 0 }, { d: blob(X(0.14), u0 + 49, 9), color: hex('#fff0c0'), tall: 5, bevel: 3, skin: 0.5, glow: 0.2 },
      { d: ring(blob(X(0.56), u0 + 53, 13, 4), blob(X(0.56), u0 + 53, 10, 2.4)), color: hex('#ffd84f'), tall: 7, bevel: 0.7, skin: 0 }, { d: blob(X(0.56), u0 + 53, 7), color: hex('#ff8a5a'), tall: 5, bevel: 2.6, skin: 0.3 }, { d: blob(X(0.88), u0 + 47, 5.6), color: hex('#6ad0c0'), tall: 5, bevel: 2, skin: 0.3 },
      // El grande, con trípode, y dos chicos.
      [[0.36, 1.1, ORO, '#a8342a'], [0.72, 0.82, '#c8d0da', '#3f8fc0'], [0.93, 0.6, ORO, '#4fae6a']].map(([k, s, a, b], i) => { const x = X(k); return [
        { d: rod(x - 6 * s, u0 + 22 * s, x + 4 * s, u0 + 29 * s, 3.9 * s), color: hex(b), tall: 8, bevel: 2, skin: 0.1, shine: 0.6, cast: 2 }, { d: join(0, rod(x + 4 * s, u0 + 29 * s, x + 15 * s, u0 + 36.6 * s, 4.8 * s), rod(x - 12 * s, u0 + 18 * s, x - 6 * s, u0 + 22 * s, 2.2 * s)), color: hex(a), tall: 7, bevel: 2, skin: 0, shine: 0.9, cast: 2 },
        { d: join(0, rod(x, u0 + 22 * s, x - 10 * s, u0, 1.2 * s), rod(x, u0 + 22 * s, x + 10 * s, u0, 1.2 * s), rod(x, u0 + 22 * s, x + 1 * s, u0, 1.2 * s)), color: wood('#c98d4e', 19003 + i), tall: 5, bevel: 0.9, skin: 0.2, cast: 2 }]; }),
    );
  },
});

/** La huerta: cajones de verdura recién sacada, con las hojas para afuera. */
const zanahoria = (x, u, s) => [{ d: join(0, ...[-1, 0, 1].map((k) => rod(x, u + 13 * s, x + k * 3 * s, u + 20 * s, 1 * s))), color: hex('#4fae4a'), tall: 5, bevel: 0.9, skin: 0.3 }, { d: pts([x - 3.4 * s, u + 13 * s], [x + 3.4 * s, u + 13 * s], [x, u]), color: painted('#ff8a2e', 19020, { damp: 0 }), tall: 6, bevel: 2, skin: 0.4, cast: 2 }];
const huerta = () => local({
  ...BASE, w: 202, wall: '#d8d07a', seed: 19020, name: 'LA HUERTA', board: { bg: '#2f7a3f', fg: '#ffffff', edge: '#ffd84f', cap: 11, lit: '#ffffff' }, stripes: ['#4fae4a', '#fffbe0'], front: '#2f5a34', back: '#fdf8d8', panes: 1,
  goods: (x0, x1, u0) => {
    const X = (k) => lerp(x0, x1, k); const w = (x1 - x0) / 3;
    const cajon = (x, u, i, ...que) => [{ d: join(0, rect(x - w * 0.45, u, x + w * 0.45, u + 3.8, 0.5), rect(x - w * 0.45, u + 5, x + w * 0.45, u + 9, 0.5)), color: wood('#d8a45a', 19021 + i, { across: true }), tall: 8, bevel: 1, skin: 0.4, cast: 2 }, ...que];
    const bola = (x, u, r, color) => ({ d: blob(x, u, r), color: painted(color, 19031, { damp: 0 }), tall: 5, bevel: r * 0.7, skin: 0.2, shine: 0.6 });
    return adentro(
      cajon(X(0.18), u0 + 31, 0, ...[-8, 0, 8].map((d) => zanahoria(X(0.18) + d, u0 + 35, 0.9))), cajon(X(0.5), u0 + 31, 1, ...[-10, 0, 10].map((d) => bola(X(0.5) + d, u0 + 43, 5.6, '#e8372f')), ...[-5, 5].map((d) => bola(X(0.5) + d, u0 + 50, 5.2, '#ff5a3a'))),
      cajon(X(0.82), u0 + 31, 2, ...[-8, 8].map((d, i) => bush(X(0.82) + d, u0 + 44, 7.4, 6, 19033 + i, { leaves: 26, size: 3, greens: ['#7ac84a', '#a0e06a', '#5aae3a'] }))), c.board(x0, x1, u0 + 30, '#8a5a34'),
      cajon(X(0.18), u0, 3, ...[-9, 0, 9].map((d) => bola(X(0.18) + d, u0 + 12, 5.4, '#7a3a8a'))),
      // El zapallo, partido al medio en gajos.
      { d: rod(X(0.5), u0 + 18, X(0.5) + 2, u0 + 24, 1.4), color: hex('#5a8a3a'), tall: 7, bevel: 1, skin: 0.3 }, { d: join(1, blob(X(0.5) - 8, u0 + 10, 7, 9), blob(X(0.5) + 8, u0 + 10, 7, 9), blob(X(0.5), u0 + 10, 7, 10)), color: painted('#ff9a2e', 19037, { damp: 0 }), tall: 7, bevel: 3, skin: 0.3, shine: 0.4, cast: 3 },
      cajon(X(0.82), u0, 4, ...[-10, -3, 4, 11].map((d) => ({ d: rod(X(0.82) + d - 1, u0 + 6, X(0.82) + d + 1, u0 + 21, 2.2), color: (px, y) => (H - y > u0 + 16 ? hex('#5aae4a') : hex('#fff6e0')), tall: 5, bevel: 1.4, skin: 0.2 }))),
    );
  },
});

/** Tortas de cumpleaños, de varios pisos. */
const torta = (x, u, s, [a, b, d], n, i) => [
  { d: join(0, ...[-1, 0, 1].map((k) => rod(x + k * 4 * s, u + n * 10 * s, x + k * 4 * s, u + (n * 10 + 6) * s, 0.8 * s))), color: hex('#ffffff'), tall: 7, bevel: 0.6, skin: 0 }, { d: join(0, ...[-1, 0, 1].map((k) => blob(x + k * 4 * s, u + (n * 10 + 7.4) * s, 1.1 * s, 1.8 * s))), color: hex('#ffb02e'), tall: 7.4, bevel: 0.7, skin: 0, glow: 0.5 },
  ...Array.from({ length: n }, (_, k) => { const w = (6 + (n - 1 - k) * 5) * s + 3; const y0 = u + k * 10 * s; return [
    { d: join(0.6, rect(x - w, y0 + 7 * s, x + w, y0 + 10 * s, 1.2), ...Array.from({ length: Math.round(w / 3) + 1 }, (_, j) => blob(lerp(x - w + 2, x + w - 2, j / Math.round(w / 3)), y0 + 6.6 * s, 1.6 * s, 2.4 * s))), color: hex(k % 2 ? a : b), tall: 8, bevel: 1.4, skin: 0.2, shine: 0.6 },
    { d: rect(x - w, y0, x + w, y0 + 9 * s, 1.4), color: painted(k % 2 ? b : d, 19050 + i * 4 + k, { damp: 0 }), tall: 6, bevel: 1.8, skin: 0.4, cast: 2 }]; }).flat(),
  { d: rect(x - (8 + n * 5) * s, u - 1.6, x + (8 + n * 5) * s, u + 0.6, 0.6), color: hex('#c8d0da'), tall: 9, bevel: 0.7, skin: 0, shine: 0.8 },
];
const tortas = () => local({
  ...BASE, w: 200, wall: '#b8a0e0', seed: 19050, name: 'TORTAS', board: { bg: '#ffffff', fg: '#c83a7a', edge: '#ffb0d0', cap: 12, lit: '#ffffff' }, stripes: ['#ff9ac0', '#ffffff'], front: '#8a4a8a', back: '#fff4f8', panes: 1,
  goods: (x0, x1, u0) => adentro(
    torta(lerp(x0, x1, 0.5), u0 + 2, 1.26, ['#ff7ab0', '#ffffff', '#ffd0e0'], 4, 0),
    [[0.15, '#7ad0f0', '#fff0c0', 34, 2], [0.85, '#8a5434', '#ffd0a0', 34, 2], [0.15, '#ffd84f', '#ffffff', 2, 2], [0.85, '#4fae8a', '#ffffff', 2, 2]].map(([k, a, b, u, n], i) => torta(lerp(x0, x1, k), u0 + u, 0.78, [a, b, lighter(a, 0.4)], n, i + 1)),
    [0.15, 0.85].map((k) => c.board(lerp(x0, x1, k) - 15, lerp(x0, x1, k) + 15, u0 + 32, '#d8a0c0')),
  ),
});

/** Juegos de mesa: el dado gigante, las fichas y el tablero. */
const dado = (x, u, r, n, color, i, turn = 0) => {
  const P = (a, b) => [x + r * (a * Math.cos(turn) - b * Math.sin(turn)), u + r * (a * Math.sin(turn) + b * Math.cos(turn))];
  const puntos = { 1: [[0, 0]], 3: [[-0.5, 0.5], [0, 0], [0.5, -0.5]], 4: [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]], 5: [[-0.5, 0.5], [0.5, 0.5], [0, 0], [-0.5, -0.5], [0.5, -0.5]] }[n];
  return [{ d: join(0, ...puntos.map(([a, b]) => blob(...P(a, b), r * 0.18))), color: hex(NEGRO), tall: 9, bevel: 0.6, skin: 0 }, { d: rect(x - r, u - r, x + r, u + r, r * 0.3, -turn), color: painted(color, 19070 + i, { damp: 0 }), tall: 7, bevel: 2, skin: 0.1, shine: 0.6, cast: 3 }];
};
const juegos = () => local({
  ...BASE, w: 208, wall: '#e87a5a', seed: 19070, name: 'JUEGOS DE MESA', board: { bg: '#24603f', fg: '#ffe9b0', edge: ORO, cap: 8.6, lit: '#fff0c0' }, stripes: ['#24603f', '#ffe9b0'], front: '#5a2a2a', back: '#fff4dc', panes: 1, side: 'left',
  goods: (x0, x1, u0) => {
    const X = (k) => lerp(x0, x1, k);
    return adentro(
      dado(X(0.16), u0 + 13, 11, 5, '#ffffff', 0, 0.16), dado(X(0.34), u0 + 9, 8, 3, '#ff6a5a', 1, -0.12),
      // El tablero de damas, parado, con sus fichas.
      Array.from({ length: 7 }, (_, i) => ({ d: blob(X(0.66) - 21 + (Math.floor(hash(i, 1, 19075) * 6) + 0.5) * 7, u0 + 6 + (Math.floor((i / 7) * 6) + 0.5) * 7, 2.6), color: hex(i % 2 ? '#e8372f' : '#ffffff'), tall: 8, bevel: 1, skin: 0, shine: 0.6, cast: 1.4 })),
      { d: rect(X(0.66) - 21, u0 + 6, X(0.66) + 21, u0 + 48, 0.4), color: (px, y) => ((Math.floor((px - X(0.66) + 21) / 7) + Math.floor((H - y - u0 - 6) / 7)) % 2 ? hex('#f4dca8') : hex('#6a3a24')), tall: 5, bevel: 0.6, skin: 0.2 }, { d: rect(X(0.66) - 24.6, u0 + 2, X(0.66) + 24.6, u0 + 52, 1.4), color: wood('#8a4a2a', 19077), tall: 4.6, bevel: 1.4, skin: 0.3, cast: 3 },
      // Las cajas, apiladas en el estante.
      [0, 1, 2].map((i) => { const u = u0 + 38 + i * 6.6; return [{ d: rect(X(0.08) + i * 2, u, X(0.36) - i * 2, u + 6, 0.8), color: (px, y) => (Math.abs(H - y - u - 3) < 1 && px < X(0.24) ? hex('#ffffff') : hex(VIVOS[[1, 2, 3][i]])), tall: 6, bevel: 1, skin: 0.2, cast: 2 }]; }), c.board(x0, X(0.42), u0 + 37.6, '#8a5a34'),
      // Un peón y un caballo de ajedrez.
      { d: join(0.6, blob(X(0.93), u0 + 21, 4.4), pts([X(0.93) - 3, u0 + 18], [X(0.93) + 3, u0 + 18], [X(0.93) + 6, u0 + 4], [X(0.93) - 6, u0 + 4]), rect(X(0.93) - 7, u0, X(0.93) + 7, u0 + 5, 1.4)), color: hex('#3a2a3a'), tall: 7, bevel: 2.2, skin: 0.1, shine: 0.7, cast: 2 },
    );
  },
});

// ================================================================== murales

/** El cielo lleno de globos, sobre las copas del parque. */
function paredonGlobos() {
  const W = 256;
  const top = 96;
  return casa(W, '#7ac8f0', top, [
    ...globo(52, 64, 19, ['#e8372f', '#ffffff'], 11, { plano: true }), ...globo(128, 72, 15, ['#ffd84f', '#ff8a3a'], 12, { plano: true }), ...globo(202, 60, 20, ['#8a5fc0', '#ffb0d4', '#ffffff'], 13, { plano: true }),
    ...[[90, 42, 1], [160, 34, 1.1], [18, 84, 0.8], [236, 84, 0.7]].map(([x, u, s], i) => pintado(join(2, blob(x - 7 * s, u, 6 * s, 4 * s), blob(x + 1 * s, u + 3 * s, 7 * s, 5.4 * s), blob(x + 9 * s, u, 6 * s, 4 * s)), '#ffffff', 19101 + i)),
    pintado(join(1, ...Array.from({ length: 12 }, (_, i) => blob(8 + i * 22, 8 + 5 * hash(i, 1, 19105), 14, 9 + 4 * hash(i, 2, 19105)))), '#3f9a5a', 19107), pintado(join(1, ...Array.from({ length: 10 }, (_, i) => blob(-4 + i * 28, 14 + 6 * hash(i, 3, 19105), 16, 10))), '#6ac06a', 19109),
    tabla(-1, top - 1, W + 1, top + 4, '#ffffff', 19111, { cast: 4 }), wall(0, W, top, '#8ad2f4', { seed: 19113, rough: 0.8 }),
  ]);
}
/** Los pasos de la milonga, pintados como en los libros: huellas numeradas y flechas. */
function paredonPasos() {
  const W = 246;
  const top = 94;
  const pasos = [[24, 30, 0.2], [44, 52, -0.2], [70, 36, 0.3], [92, 64, -0.4], [120, 46, 0], [146, 68, 0.4], [170, 40, -0.3], [198, 58, 0.2], [222, 34, -0.2]];
  return casa(W, '#ffc44a', top, [
    ...pasos.map(([x, u, a], i) => huella(x, u, 1.7, a, i % 2 ? '#d8304a' : '#2a2444', 19121 + i)),
    ...pasos.slice(1).map(([x, u], i) => { const [px, pu] = pasos[i]; const [mx, mu] = [(x + px) / 2, (u + pu) / 2 + 9]; return pintado(join(0, rod(lerp(px, x, 0.3), lerp(pu, u, 0.3) + 8, mx, mu, 0.9), rod(mx, mu, lerp(px, x, 0.7), lerp(pu, u, 0.7) + 8, 0.9), blob(lerp(px, x, 0.72), lerp(pu, u, 0.72) + 7.6, 2)), '#ffffff', 19131 + i); }),
    ...[[20, 76], [112, 82], [214, 80]].map(([x, u], i) => pintado(join(0, blob(x, u - 6, 3.4, 2.6), rod(x + 3, u - 6, x + 3, u + 5, 1), rod(x + 3, u + 5, x + 8, u + 2, 1.3)), '#8a3a7a', 19141 + i)),
    pintado(within((x, y) => 12 + 3 * Math.sin(x / 18) - (H - y), [0, Y(17), W, Y(-3)]), '#e8703a', 19145),
    tabla(-1, top - 1, W + 1, top + 4, '#8a3a7a', 19147, { cast: 4 }), wall(0, W, top, '#ffcc5a', { seed: 19149, rough: 0.8 }),
  ]);
}
/** La medianera del parque, con la enredadera arriba. Con lugar para una cartelera. */
function paredonParque() {
  const W = 206;
  return casa(W, '#d8c8a4', 100, [
    molding(0, W, [[95, 101, 3]], '#fff8e8', { seed: 19161, cast: 4 }), bush(16, 104, 22, 9, 19163, { leaves: 60, size: 3.4 }), bush(W - 18, 104, 24, 9, 19165, { leaves: 60, size: 3.4 }),
    { ...plinth(0, W, 10, '#a89468', { seed: 19167 }), soft: true }, wall(0, W, 100, '#e4d4b0', { seed: 19169, damp: 0.25 }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** El bar de la esquina del parque. */
const esquinaGlobo = () => esquina({
  side: 'left', wall: '#e8a04a', trim: '#fff4dc', front: '#7a2438', name: 'BAR EL GLOBO', board: { bg: '#7a2438', fg: '#ffe9b0', edge: ORO, cap: 9, lit: '#fff0b0' }, stripes: ['#e8372f', '#ffffff'], back: '#ffe4b0', lit: '#ffc878', seed: 19200,
  above: f.cornice(0, 196, 121, '#fff4dc', { seed: 19201 }),
  goods: (x0, x1, u0) => adentro(
    [0.17, 0.5, 0.83].map((k, i) => globo(lerp(x0, x1, k), u0 + 52, 8, [['#e8372f', '#ffffff'], ['#3f8fc0', '#ffd84f'], ['#4fae6a', '#ffffff']][i], 20 + i, { tall: 5 })),
    [0.18, 0.5, 0.82].map((k) => c.chair(lerp(x0, x1, k), u0 + 1, 0.94, '#2f5f96')),
  ),
});
/** La chocolatería de la otra punta. */
const esquinaChocolate = () => esquina({
  side: 'right', wall: '#a8d0b8', trim: '#ffffff', front: '#4a2a1c', name: 'CHOCOLATE', board: { bg: '#4a2a1c', fg: '#ffe0a8', edge: ORO, cap: 10, lit: '#fff0c0' }, stripes: ['#6a3a24', '#fff0d4'], back: '#fff0d8', lit: '#ffd890', seed: 19220,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 19221, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => adentro(
    // La taza humeante, y las tabletas.
    (() => { const m = lerp(x0, x1, 0.5); return [{ d: join(0.8, rod(m - 5, u0 + 36, m - 3, u0 + 44, 1.4), rod(m + 4, u0 + 36, m + 7, u0 + 46, 1.4)), color: hex('#ffffff'), tall: 3, bevel: 1.2, skin: 0.4 }, { d: blob(m, u0 + 31, 14, 3), color: hex('#7a4426'), tall: 8, bevel: 0.8, skin: 0 }, { d: ring(blob(m + 16, u0 + 21, 6.4, 7), blob(m + 16, u0 + 21, 3.6, 4.2)), color: hex('#e8567a'), tall: 5, bevel: 1.2, skin: 0, shine: 0.6 }, { d: join(1, both(blob(m, u0 + 31, 16, 24), rect(m - 18, u0 + 8, m + 18, u0 + 31, 0)), blob(m, u0 + 31, 16, 4)), color: painted('#e8567a', 19223, { damp: 0 }), tall: 7, bevel: 3, skin: 0.1, shine: 0.7, cast: 3 }, { d: blob(m, u0 + 6, 20, 3.4), color: hex('#ffffff'), tall: 8, bevel: 1.2, skin: 0, shine: 0.6 }]; })(),
    [0.14, 0.86].map((k, i) => { const x = lerp(x0, x1, k); return { d: rect(x - 9, u0 + 4, x + 9, u0 + 34, 1.4), color: (px, y) => (Math.min((((px - x + 9) % 6) + 6) % 6, (((H - y - u0 - 4) % 7.5) + 7.5) % 7.5) < 0.9 ? hex('#4a2614') : hex(['#7a4426', '#f0d8b0'][i])), tall: 6, bevel: 1.4, skin: 0.1, shine: 0.6, cast: 3 }; }),
    [0.14, 0.86].map((k, i) => { const x = lerp(x0, x1, k); return [0, 1, 2].map((j) => ({ d: blob(x - 7 + j * 7, u0 + 45, 3), color: hex([['#7a4426', '#fff0d4', '#5a2a18'], ['#fff0d4', '#7a4426', '#e8567a']][i][j]), tall: 6, bevel: 2, skin: 0.1, shine: 0.7 })); }), [0.14, 0.86].map((k) => c.board(lerp(x0, x1, k) - 12, lerp(x0, x1, k) + 12, u0 + 42, '#8a5a34')),
  ),
});

export const PATRICIOS = {
  'taller-globos': taller,
  'escuela-palacio': escuela,
  'museo-bichos': museo,
  'hospital-juguetes': hospital,
  'fabrica-robots': robots,
  'gimnasio-box': gimnasio,
  'casas-jardin': jardin,
  'salon-ronda': salon,
  videojuegos,
  pochoclos,
  patines,
  telescopios,
  huerta,
  tortas,
  'juegos-mesa': juegos,
  'paredon-globos': paredonGlobos,
  'paredon-pasos': paredonPasos,
  'paredon-parque': paredonParque,
  'esquina-globo': esquinaGlobo,
  'esquina-chocolate': esquinaChocolate,
};
