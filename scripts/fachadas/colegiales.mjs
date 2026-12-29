// Las casas de Colegiales: el mercado de pulgas, el estudio de cine, los silos donde ahora vive gente, la cámara
// gigante, la tetera, la del dinosaurio, la del pulpo y la de los cubos; los negocios, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios, ni personajes copiados.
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
/** Pasa una curva suave por los puntos. */
const suave = (p, n = 5) => p.slice(1).flatMap((b, i) => {
  const [a, z, d] = [p[i], p[i - 1] ?? p[i], p[i + 2] ?? b];
  return Array.from({ length: n }, (_, k) => (k + 1) / n).map((t) => [0, 1].map((j) => 0.5 * (2 * a[j] + (b[j] - z[j]) * t + (2 * z[j] - 5 * a[j] + 4 * b[j] - d[j]) * t * t + (3 * a[j] - z[j] - 3 * b[j] + d[j]) * t * t * t)));
});
const texto = (t, cap, x, u, color, tall) => pieza(letters(t, cap, x, Y(u) - cap / 2), color, tall, { bevel: 0.6 });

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
/** Una pulga simpática, con sus patas de saltar. `P(d, color, i)` pone cada parte. */
const pulga = (x, u, s, P) => [
  P(join(0, blob(x + 13 * s, u + 19 * s, 1.7 * s), blob(x + 20 * s, u + 19 * s, 1.7 * s)), NEGRO, 0), P(join(0, blob(x + 12.6 * s, u + 19 * s, 3.6 * s), blob(x + 19.6 * s, u + 19 * s, 3.4 * s)), BLANCO, 1), P(curva([[x + 13 * s, u + 12 * s], [x + 17 * s, u + 10 * s], [x + 21 * s, u + 12 * s]], 0.8 * s), NEGRO, 1),
  P(join(0, ...[-8, -2, 4].map((d) => rod(x + d * s, u + 8 * s, x + (d + 1.4) * s, u + 22 * s, 0.7 * s))), '#7a3a20', 2),
  P(join(2 * s, blob(x - 1 * s, u + 15 * s, 13 * s, 10 * s), blob(x + 15 * s, u + 16 * s, 8 * s, 7.4 * s)), '#b8623a', 3),
  P(join(0, curva([[x - 8 * s, u + 9 * s], [x - 19 * s, u + 17 * s], [x - 14 * s, u + 2 * s], [x - 20 * s, u]], 1.7 * s), curva([[x + 1 * s, u + 8 * s], [x + 3 * s, u + 1 * s], [x + 7 * s, u]], 1.4 * s), curva([[x + 9 * s, u + 9 * s], [x + 12 * s, u + 2 * s], [x + 16 * s, u + 1 * s]], 1.4 * s), curva([[x + 17 * s, u + 22 * s], [x + 21 * s, u + 29 * s], [x + 25 * s, u + 30 * s]], 0.9 * s)), '#8a4426', 4),
];
/** Un patito de goma. */
const patito = (x, u, s, color, i, d = 1) => [
  pieza(blob(x + d * 9.4 * s, u + 23.4 * s, 0.7 * s), BLANCO, 17), pieza(blob(x + d * 9 * s, u + 22.6 * s, 1.7 * s), NEGRO, 16), liso(join(0.6, blob(x + d * 15.6 * s, u + 19.4 * s, 4 * s, 1.7 * s), blob(x + d * 14.6 * s, u + 17.4 * s, 3 * s, 1.3 * s)), '#ff8a2a', 15, 26501 + i, { bevel: 1.2 }), liso(blob(x - d * 4 * s, u + 9.4 * s, 6 * s, 4 * s), mixColorHex(color, '#e08a1a', 0.3), 14, 26505 + i, { bevel: 2 }),
  liso(join(2 * s, blob(x, u + 7.6 * s, 13 * s, 7.6 * s), blob(x + d * 7 * s, u + 20 * s, 7.4 * s), pts([x - d * 9 * s, u + 11 * s], [x - d * 17 * s, u + 17 * s], [x - d * 12 * s, u + 6 * s])), color, 10, 26509 + i, { bevel: 5, cast: 4, shine: 0.7 }),
];
function mixColorHex(a, b, t) {
  return '#' + mixColor(hex(a), hex(b), t).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

// ================================================================== casas

/** El mercado de pulgas: dos portones llenos de cosas viejas. */
function mercado() {
  const W = 330;
  const m = W / 2;
  const cuadro = (x, u, w, h, cielo_, loma) => c.painting(x, u, x + w, u + h, c.landscape(cielo_, loma));
  const porton = (x, cosas, i) => [
    adentro(...cosas, fondo(arch(x - 56, -4, x + 56, 82, 22), '#c89a62', '#fff0cc', 0, 80)), liso(ring(arch(x - 62, -4, x + 62, 88, 25), arch(x - 56, -6, x + 56, 82, 22)), '#fff3d4', 8, 26521 + i, { bevel: 2.4, cast: 5 }),
  ];
  return casa(W, '#d8583a', 118, [
    f.sign(m - 84, m + 84, 95, 112, 'MERCADO DE PULGAS', { bg: '#2f5a4a', fg: '#ffe14d', edge: ORO, cap: 10.6, seed: 26525, out: 9, lit: '#fff0b0' }),
    porton(78, [
      c.gramophone(34, 26, 1.5), cuadro(68, 48, 24, 18, '#8ac8e8', '#4f9a5a'), cuadro(98, 44, 18, 24, '#ffb870', '#8a4a8a'), c.wallClock(58, 46, 1.2), c.tableLamp(122, 26, 26, '#e8567a'), c.chair(40, -2, 0.92, '#3f8fc0'), c.chair(116, -2, 0.92, '#8a4b26'), c.teddy(94, 26, 0.86), c.robot(70, 26, 0.86), c.board(24, 132, 26, '#8a5a34', 2.6), liso(rect(60, -3, 98, 16, 2), '#a8522a', 8, 26527, { bevel: 2 }), pieza(join(0, rod(68, -3, 68, 16, 1.2), rod(90, -3, 90, 16, 1.2)), ORO, 10),
    ], 0),
    porton(W - 78, [
      c.hangingLamp(W - 112, 54, 78, '#e8432f'), c.hangingLamp(W - 78, 58, 80, '#ffcf3a'), c.hangingLamp(W - 44, 54, 78, '#3fa8a0'), patito(W - 112, 26, 0.72, '#ffd23f', 0), c.tableLamp(W - 84, 26, 25, '#4fae6a'), c.gramophone(W - 66, 26, 1.2), c.wallClock(W - 34, 26, 1.1), c.board(W - 132, W - 24, 26, '#8a5a34', 2.6),
      c.chair(W - 40, -2, 0.92, '#e8703a'), c.train(W - 124, 2, 1), cuadro(W - 88, 1, 26, 20, '#ffd890', '#c8583a'),
    ], 1),
    // La pulga de la casa, en el medio.
    pulga(m - 2, 50, 0.86, (d, color, i) => liso(d, color, 15 - i * 1.4, 26531 + i, { bevel: i === 3 ? 4 : 1.2, cast: 3, shine: 0.5 })), wallLamp(m, 32, 1),
    molding(0, W, [[113, 119, 4]], CREMA, { seed: 26537, cast: 5 }), plinth(0, W, 9, '#7a3426', { seed: 26539 }), brickWall(0, W, 115, { seed: 26541, colors: ['#d8643f', '#e87a50', '#c4502f'], mortar: '#f4d0a8' }), copa(290, 118, 40, 12, 26543), cielo(W, 26545),
  ], { lamps: [{ x: 78, up: 46, r: 62, k: 0.8 }, { x: W - 78, up: 46, r: 62, k: 0.8 }, { x: m, up: 34, r: 26, k: 0.9 }] });
}

/** El estudio de cine: la claqueta es la puerta del galpón. */
function estudio() {
  const W = 334;
  const m = 167;
  const raya = (x0, u0, largo, i, giro) => pts(...[[i * 20, 0], [i * 20 + 10, 0], [i * 20 + 16, 12], [i * 20 + 6, 12]].map(([a, b]) => [x0 + a * Math.cos(giro) - b * Math.sin(giro), u0 + a * Math.sin(giro) + b * Math.cos(giro)]));
  const reflector = (x, d, i) => [
    pieza(blob(x + d * 13, 100, 6.4, 7.6), '#fff2b0', 14, { lit: true, shine: 0.9 }), liso(join(1, blob(x + d * 12, 100, 8.4, 9.6), rect(x - 8, 92, x + 8, 108, 4)), '#3a3f54', 12, 26551 + i, { bevel: 3, cast: 4 }), pieza(join(0, rod(x, 84, x, 94, 1.6), rod(x - 7, 84, x + 7, 84, 1.6)), '#5a6078', 9),
  ];
  return casa(W, '#5a6ad0', 88, [
    reflector(46, 1, 0), reflector(W - 46, -1, 1),
    // La claqueta: el brazo levantado y la pizarra con la toma.
    ...[0, 1, 2, 3, 4, 5].map((i) => pieza(raya(m - 58, 100, 120, i, 0.13), BLANCO, 16)), liso(rect(m - 60, 104, m + 62, 116, 1, -0.13), NEGRO, 14, 26555, { cast: 5 }),
    ...[0, 1, 2, 3, 4, 5].map((i) => pieza(raya(m - 58, 84, 120, i, 0), BLANCO, 14)), liso(rect(m - 60, 84, m + 60, 96, 1), NEGRO, 12, 26557, { cast: 4 }), pieza(blob(m - 56, 97, 3), PLATA, 18, { shine: 0.9 }),
    texto('ESCENA 1', 9, m, 71, BLANCO, 13), texto('TOMA 27', 7, m, 58, '#ffe14d', 13), pieza(rect(m - 48, 64, m + 48, 65, 0.4), BLANCO, 12), liso(rect(m - 60, 50, m + 60, 85, 1.4), '#33303c', 10, 26559, { cast: 5 }),
    door(m, 58, 46, '#e8432f', { leaves: 2, trim: BLANCO, seed: 26561 }), pieza(rect(m + 38, 40, m + 54, 48, 2), '#e8322f', 8, { lit: true, shine: 0.7 }), wallLamp(m - 46, 36, -1),
    [34, W - 34].map((x, i) => [windowAt(x, 26, 42, 36, { trim: BLANCO, frame: '#33449a', seed: 26563 + i }), flowerBox(x, 16, 48, 26565 + i, { flowers: ['#ffe14d', '#ff8a3a'] })]),
    molding(0, W, [[80, 86, 4]], '#ffcf3a', { seed: 26567, cast: 5 }), plinth(0, W, 9, '#3a489a', { seed: 26569 }), wall(0, W, 83, '#6f80e0', { seed: 26571, damp: 0.2 }), cielo(W, 26573),
  ], { lamps: [{ x: 60, up: 98, r: 40, k: 1 }, { x: W - 60, up: 98, r: 40, k: 1 }, { x: m + 46, up: 44, r: 22, k: 0.7 }, { x: m - 46, up: 38, r: 22, k: 0.8 }] });
}

/** Los silos del granero, que ahora son casas con ventanas redondas. */
function silos() {
  const W = 296;
  const xs = [38, 112, 186, 260];
  const tonos = ['#f4e4c0', '#f0c8a0', '#d8e8d0', '#f4d8d8'];
  return casa(W, '#f0e0c0', 116, [
    ...door(112, 34, 44, '#3f8a8a', { rise: 14, trim: BLANCO, seed: 26597 }).flat(9).map((p) => ({ ...p, tall: (p.tall ?? 1) + 22 })),
    ...xs.flatMap((x, i) => {
      const alto = [108, 118, 104, 114][i];
      return [
        i === 1 ? [] : ojoDeBuey(x, 32, 13, BLANCO, 26581 + i, 22), ojoDeBuey(x, i === 1 ? 82 : 74, 12, i % 2 ? '#e8703a' : '#3f8a8a', 26585 + i, 22), ...[14, 53, 94].map((u) => pieza(rect(x - 35, u, x + 35, u + 1.8, 0.6), '#b8a888', 20)),
        liso(join(3, blob(x, alto - 2, 35, 12), rect(x - 3, alto + 6, x + 3, alto + 13, 1)), ['#e8703a', '#3f8a8a', '#e8567a', '#ffcf3a'][i], 17, 26589 + i, { bevel: 7, cast: 4 }), liso(rect(x - 34, -6, x + 34, alto, 2), tonos[i], 8, 26593 + i, { bevel: 15, cast: 6, skin: 0.6 }),
      ];
    }),
    copa(148, 100, 30, 14, 26599), copa(4, 90, 26, 16, 26601), cielo(W, 26603),
  ].flat(9), { lamps: xs.map((x) => ({ x, up: 74, r: 30, k: 0.7 })) });
}

/** La cámara de fotos gigante: el lente mira a todos los que pasan. */
function camara() {
  const W = 318;
  const m = 160;
  return casa(W, '#e8e4ee', 112, [
    // El lente, con su brillo.
    pieza(blob(m - 9, 78, 5.4, 4.4), BLANCO, 24, { shine: 0.9 }), pieza(blob(m + 8, 62, 2.6), '#c8e8ff', 24), { d: blob(m, 69, 21), color: (x, y) => mixColor(hex('#1f2f6a'), hex('#5ac0f0'), Math.min(1, Math.hypot(x - m, H - y - 69) / 21)), tall: 18, bevel: 8, skin: 0, shine: 1, lit: true },
    liso(ring(blob(m, 69, 28), blob(m, 69, 20)), '#3a3644', 22, 26611, { bevel: 3, cast: 3, shine: 0.5 }), liso(ring(blob(m, 69, 36), blob(m, 69, 27)), PLATA, 17, 26613, { bevel: 3, cast: 5, shine: 0.9 }), ...Array.from({ length: 16 }, (_, k) => pieza(rod(...polar(m, 69, 31, (k * TAU) / 16), ...polar(m, 69, 34, (k * TAU) / 16), 0.7), '#5a6078', 23)),
    // El flash, el visor y el botón.
    pieza(rect(W - 62, 92, W - 26, 107, 2), '#fff6c8', 15, { lit: true, shine: 0.9 }), liso(rect(W - 67, 88, W - 21, 111, 4), '#3a3644', 12, 26615, { cast: 4 }), liso(rect(40, 112, 74, 121, 3), '#e8432f', 9, 26617, { bevel: 3, cast: 4 }), pieza(rect(100, 100, 122, 110, 2), '#8ad0f0', 14, { shine: 0.9, lit: true }), liso(rect(95, 96, 127, 114, 3), '#3a3644', 11, 26619, { cast: 3 }), liso(join(2, rect(118, 104, 202, 124, 4)), '#a8a4b8', 8, 26620, { bevel: 4 }),
    door(52, 38, 56, '#e8432f', { rise: 10, trim: BLANCO, seed: 26621 }), wallLamp(84, 52, 1), windowAt(274, 24, 44, 40, { trim: BLANCO, frame: '#3a3644', seed: 26623 }), flowerBox(274, 14, 50, 26625, { flowers: ['#e8432f', '#ffcf3a'] }), pot(92, 26627, { flowers: ['#ffcf3a'] }),
    // La tira de colores.
    ...['#e8432f', '#ff9a3a', '#ffcf3a', '#4fae6a', '#3f8fc0'].map((color, k) => liso(rect(-2, 26 + k * 4, 28, 30 + k * 4, 0.4), color, 4, 26629 + k)),
    { ...liso(rect(-2, 14, W + 2, 88, 1), '#4a4658', 3, 26635, { skin: 1.4, bevel: 1.6, cast: 3 }), soft: false }, molding(0, W, [[108, 113, 3]], PLATA, { seed: 26637, cast: 4 }), plinth(0, W, 14, '#c8c4d4', { seed: 26639 }), wall(0, W, 110, '#eceaf2', { seed: 26641, damp: 0.1 }), cielo(W, 26643),
  ], { lamps: [{ x: m, up: 69, r: 44, k: 0.6 }, { x: W - 44, up: 100, r: 40, k: 1 }, { x: 84, up: 54, r: 24, k: 0.8 }] });
}

/** La casa tetera, siempre calentita. */
function tetera() {
  const W = 310;
  const m = 150;
  const P = '#5ab0d8';
  return casa(W, '#a8d8ec', 110, [
    cara(m, 84, 1.7, 21, { boca: 6 }), door(m, 34, 46, '#e8567a', { rise: 16, trim: BLANCO, seed: 26651 }).flat(9).map((p) => ({ ...p, tall: (p.tall ?? 1) + 20 })), ojoDeBuey(m - 52, 46, 13, BLANCO, 26653, 24), ojoDeBuey(m + 52, 46, 13, BLANCO, 26654, 24),
    ...[[-72, 74], [72, 74], [-36, 96], [36, 96], [-74, 22], [74, 22], [-30, 22], [30, 22]].map(([dx, u], i) => pieza(blob(m + dx, u, 4.6), i % 2 ? '#ffe14d' : BLANCO, 21)),
    pieza(blob(m, 127, 6.4), '#ffcf3a', 24, { bevel: 4, shine: 0.7 }), liso(blob(m, 112, 36, 9), '#e8567a', 21, 26655, { bevel: 5, cast: 4, shine: 0.6 }), liso(blob(m, 48, 94, 66), P, 12, 26657, { bevel: 24, cast: 8, shine: 0.6 }),
    // El pico, con su vapor, y el asa.
    ...[[290, 112, 5], [298, 122, 6.4], [286, 129, 5]].map(([x, u, r], i) => liso(blob(x, u, r), '#ffffff', 9, 26661 + i, { bevel: 3 })), liso(join(3, curva([[m + 78, 40], [m + 104, 54], [m + 118, 82], [m + 130, 96]], 10), blob(m + 132, 98, 11, 5)), P, 9, 26665, { bevel: 7, cast: 6, shine: 0.6 }), liso(ring(blob(48, 56, 40, 42), blob(50, 56, 25, 27)), '#e8567a', 8, 26667, { bevel: 5, cast: 5, shine: 0.6 }),
    // El platito y la verja.
    liso(rect(-2, -4, W + 2, 9, 3), '#fff6e4', 7, 26669, { bevel: 3, cast: 4 }), copa(16, 18, 30, 16, 26671, { flowers: ['#ff8ab4', '#ffffff'], blooms: 8 }), copa(290, 18, 34, 18, 26673, { flowers: ['#ffe14d', '#ffffff'], blooms: 8 }), copa(230, 12, 26, 12, 26675), cielo(W, 26677),
  ], { lamps: [{ x: m, up: 40, r: 40, k: 0.7 }, { x: m - 52, up: 46, r: 28, k: 0.7 }, { x: m + 52, up: 46, r: 28, k: 0.7 }] });
}

/** La del dinosaurio, que se asoma por la terraza a ver quién pasa. */
function dinosaurio() {
  const W = 336;
  const G = '#6ac05a';
  const x = 214;
  const espina = (a, u, r, i) => liso(pts([a - r, u - r * 0.4], [a + r, u - r * 0.4], [a, u + r * 1.5]), '#ff9a3a', 9, 26681 + i, { bevel: 1.6, cast: 2 });
  return casa(W, '#ffd070', 82, [
    // La cabeza: la sonrisa, los dientes y el ojo.
    pieza(blob(x - 1, 121, 1.2), BLANCO, 26), pieza(blob(x - 2, 119.6, 3, 3.6), NEGRO, 25, { shine: 0.9 }), pieza(blob(x - 1, 119, 5.4, 6), BLANCO, 23), pieza(blob(x - 34, 115, 1.4), '#3f8a3a', 23), pieza(blob(x - 9, 107, 4, 2.4), '#ff9aa0', 22), ...[0, 1, 2, 3].map((k) => pieza(pts([x - 36 + k * 7, 105.6 + k * 0.2], [x - 31 + k * 7, 105.6 + k * 0.2], [x - 33.5 + k * 7, 101]), BLANCO, 23)), pieza(curva([[x - 39, 107], [x - 24, 104.6], [x - 8, 105], [x - 4, 109]], 1), '#2f6a2a', 22),
    liso(join(4, blob(x - 2, 114, 15, 13), blob(x - 26, 109, 17, 9.6)), G, 16, 26685, { bevel: 8, cast: 5 }), ...[[x + 14, 120, 6], [x + 20, 108, 6.4], [x + 24, 95, 6.4]].map(([a, u, r], i) => espina(a, u, r, i)), liso(join(6, rod(x + 6, 112, x + 8, 78, 13), blob(x + 8, 82, 30, 16)), G, 11, 26689, { bevel: 9, cast: 5 }),
    // Las manos, agarradas de la cornisa, y la cola del otro lado.
    ...[x - 28, x + 42].flatMap((a, i) => [...[-5, 0, 5].map((d) => pieza(blob(a + d, 74, 1.8, 2.2), BLANCO, 22)), liso(join(1.5, ...[-5, 0, 5].map((d) => rod(a + d, 86, a + d, 77, 3.2))), G, 17, 26691 + i, { bevel: 3, cast: 4 })]),
    ...[[70, 99, 6], [52, 113, 5.4], [36, 124, 4.4]].map(([a, u, r], i) => espina(a, u, r, 3 + i)), liso(join(2, rod(86, 80, 62, 94, 10), rod(62, 94, 44, 108, 7.4), rod(44, 108, 30, 120, 5), rod(30, 120, 20, 125, 3)), G, 8, 26695, { bevel: 6, cast: 5 }),
    door(168, 40, 54, '#3f8a5a', { rise: 10, trim: BLANCO, seed: 26697 }), wallLamp(136, 48, -1), wallLamp(200, 48, 1), [44, 292].map((a, i) => [windowAt(a, 24, 46, 36, { trim: BLANCO, frame: '#3f8a5a', arch: 10, seed: 26699 + i }), flowerBox(a, 14, 52, 26703 + i, { flowers: ['#e8567a', '#ffffff'] })]),
    molding(0, W, [[75, 82, 4.4]], BLANCO, { seed: 26705, cast: 5 }), plinth(0, W, 9, '#d89a3a', { seed: 26707 }), wall(0, W, 79, '#ffdc8a', { seed: 26709, damp: 0.2 }), copa(296, 86, 34, 12, 26711), cielo(W, 26713),
  ], { lamps: [{ x: 136, up: 50, r: 26, k: 0.9 }, { x: 200, up: 50, r: 26, k: 0.9 }, { x: 44, up: 42, r: 30, k: 0.5 }, { x: 292, up: 42, r: 30, k: 0.5 }] });
}

/** La del pulpo: ocho brazos para abrir todas las ventanas. */
function pulpo() {
  const W = 306;
  const m = 153;
  const V = '#c86ad0';
  const brazos = [
    [[14, 80], [34, 70], [58, 74], [78, 88], [82, 104], [70, 112], [62, 104]], [[18, 74], [40, 58], [62, 52], [92, 54], [112, 46], [118, 34], [108, 28]],
    [[22, 86], [44, 94], [66, 108], [92, 116], [112, 110], [116, 98], [106, 94]], [[12, 72], [26, 56], [30, 40], [44, 30], [58, 34]],
  ];
  return casa(W, '#4ac0c0', FULL, [
    cara(m, 92, 1.5, 24, { boca: 4.4, cachete: '#ff8ac0' }), ...[[-14, 108], [-4, 116], [12, 112]].map(([dx, u], i) => pieza(blob(m + dx, u, 3 - i * 0.4), '#e8a0f0', 23)), liso(join(4, blob(m, 98, 29, 25), blob(m, 78, 22, 12)), V, 16, 26721, { bevel: 12, cast: 6, shine: 0.6 }),
    ...[-1, 1].flatMap((d) => brazos.flatMap((b, i) => {
      const p = b.map(([a, u]) => [m + d * a, u]);
      return [...p.slice(1, -1).map(([a, u], k) => pieza(blob(a, u - 1.6, 1.9 - k * 0.15), '#ffc0e8', 17)), liso(join(1.2, ...((l) => l.slice(1).map((q, k) => rod(...l[k], ...q, lerp(6.4, 2.6, k / l.length))))([p[0], ...suave(p)])), i % 2 ? '#b85ac0' : V, 12 - i * 0.6, 26723 + i, { bevel: 4, cast: 5, shine: 0.5 })];
    })),
    door(m, 40, 50, '#ffcf3a', { rise: 14, trim: BLANCO, seed: 26731 }), [38, W - 38].map((x, i) => [windowAt(x, 78, 38, 34, { trim: BLANCO, frame: '#e8567a', arch: 10, seed: 26733 + i }), windowAt(x, 18, 44, 38, { trim: BLANCO, frame: '#e8567a', arch: 10, seed: 26735 + i }), flowerBox(x, 8, 50, 26737 + i, { flowers: ['#ffcf3a', '#ff8a3a'] })]),
    pot(m - 34, 26739, { flowers: ['#ffcf3a'] }), pot(m + 34, 26740, { flowers: ['#ffcf3a'] }), molding(0, W, [[119, 124, 3.4]], BLANCO, { seed: 26741, cast: 4 }), plinth(0, W, 9, '#2f8a94', { seed: 26743 }), wall(0, W, FULL, '#5ad0cc', { seed: 26745, damp: 0.2 }),
  ], { lamps: [{ x: m, up: 56, r: 40, k: 0.7 }, { x: 38, up: 92, r: 28, k: 0.6 }, { x: W - 38, up: 92, r: 28, k: 0.6 }, { x: 38, up: 38, r: 30, k: 0.5 }, { x: W - 38, up: 38, r: 30, k: 0.5 }] });
}

/** La de los cubos de letras, apilados como en el jardín. */
function cubos() {
  const L = 58;
  const W = L * 5 + 4;
  const cubo = (x, u, i, adentroDe) => {
    const color = VIVOS[i % 8];
    return [adentroDe, liso(ring(rect(x - 27, u + 2, x + 27, u + L - 2, 5), rect(x - 20, u + 9, x + 20, u + L - 9, 3)), color, 12, 26751 + i, { bevel: 3, cast: 4, shine: 0.4 }), liso(rect(x - 28, u + 1, x + 28, u + L - 1, 5), '#fff3d8', 7, 26761 + i, { bevel: 3, cast: 5 })];
  };
  const X = (k) => 2 + L * (k + 0.5);
  const letra = (t, x, u, i) => texto(t, 26, x, u + L / 2, VIVOS[(i + 1) % 8], 12);
  const alto = (parts) => parts.flat(9).map((p) => ({ ...p, tall: (p.tall ?? 1) + 13 }));
  const v = (x, u, i) => alto([windowAt(x, u + 12, 28, 30, { trim: BLANCO, frame: VIVOS[(i + 1) % 8], sill: false, seed: 26771 + i })]);
  return casa(W, '#ffe9c0', 116, [
    // Arriba de todo, un cubo torcido y la pelota.
    pieza(f.star(X(1), 124, 8), '#ffe14d', 9, { cast: 3 }), liso(blob(X(3) + 6, 128, 13), '#e8567a', 8, 26781, { bevel: 7, cast: 4, shine: 0.6 }),
    cubo(X(0), L, 0, letra('A', X(0), L, 0)), cubo(X(1), L, 1, v(X(1), L, 1)), cubo(X(2), L, 2, letra('B', X(2), L, 2)), cubo(X(3), L, 3, v(X(3), L, 3)), cubo(X(4), L, 4, letra('C', X(4), L, 4)),
    cubo(X(0), 0, 5, v(X(0), 0, 5)), cubo(X(1), 0, 6, letra('1', X(1), 0, 6)), alto([door(X(2), 34, 48, '#4fae6a', { trim: BLANCO, seed: 26785 })]), cubo(X(2), 0, 7, []), cubo(X(3), 0, 0, letra('2', X(3), 0, 0)), cubo(X(4), 0, 1, v(X(4), 0, 1)),
    copa(70, 120, 36, 10, 26787), cielo(W, 26789),
  ], { lamps: [X(1), X(3)].map((x) => ({ x, up: L + 28, r: 30, k: 0.7 })).concat([X(0), X(4)].map((x) => ({ x, up: 28, r: 30, k: 0.7 }))) });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };

/** Lámparas de todos los colores, prendidas todo el día. */
const lamparas = () => local({
  ...BASE, w: 212, wall: '#f8d890', seed: 26800, name: 'LÁMPARAS', board: { bg: '#8a3a6a', fg: '#fff0b0', edge: ORO, cap: 11, lit: '#fff6d0' }, stripes: ['#a84a80', '#ffe9b0'], front: '#5a2a48', back: '#fff6e0',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const velador = (x, u, s, color, i) => [liso(pts([x - 9 * s, u + 20 * s], [x + 9 * s, u + 20 * s], [x + 5 * s, u + 33 * s], [x - 5 * s, u + 33 * s]), color, 11, 26801 + i, { bevel: 3, cast: 3 }), pieza(rect(x - 9.6 * s, u + 19 * s, x + 9.6 * s, u + 21 * s, 0.8), '#fff6c8', 12), pieza(join(0.6, rod(x, u + 2 * s, x, u + 20 * s, 1 * s), blob(x, u + 9 * s, 3 * s, 4 * s), blob(x, u + 1.4 * s, 6 * s, 1.8 * s)), i % 2 ? ORO : PLATA, 9, { shine: 0.8 })];
    return adentro(velador(X(0.5), u0, 1.3, '#e8432f', 0), velador(X(0.24), u0, 0.96, '#3f8fc0', 1), velador(X(0.76), u0, 0.96, '#4fae6a', 2), velador(X(0.06), u0, 0.72, '#ff8a3a', 3), velador(X(0.94), u0, 0.72, '#8a5fc0', 4), c.hangingLamp(X(0.14), u0 + 42, u0 + 66, '#e8567a'), c.hangingLamp(X(0.34), u0 + 48, u0 + 66, '#ffcf3a'), c.hangingLamp(X(0.68), u0 + 48, u0 + 66, '#3fa8a0'), c.hangingLamp(X(0.88), u0 + 42, u0 + 66, '#e8703a')); },
});
/** Sillas, y ninguna igual a la otra. */
const sillas = () => local({
  ...BASE, w: 216, wall: '#a8d0c0', seed: 26820, name: 'SILLAS', board: { bg: '#2f5a6a', fg: '#ffffff', edge: '#ffcf3a', cap: 12.4, lit: BLANCO }, stripes: ['#3f7a8a', '#f0fbf4'], front: '#24485a', back: '#f8fdf8', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const silla = (x, u, s, color, tapa, i) => [liso(rect(x - 9 * s, u + 12 * s, x + 9 * s, u + 16 * s, 2 * s), tapa, 13, 26821 + i, { bevel: 1.8, cast: 3 }), pieza(join(0, rod(x - 7.4 * s, u, x - 7 * s, u + 13 * s, 1.3 * s), rod(x + 7.4 * s, u, x + 7 * s, u + 13 * s, 1.3 * s)), color, 11), i % 3 === 0 ? liso(join(2, blob(x, u + 27 * s, 8.4 * s, 10 * s), rect(x - 3 * s, u + 14 * s, x + 3 * s, u + 20 * s, 1)), color, 10, 26827 + i, { bevel: 2.4, cast: 3 }) : i % 3 === 1 ? pieza(join(0, ...[-6, 0, 6].map((d) => rod(x + d * s, u + 14 * s, x + d * s, u + 35 * s, 1.4 * s)), rod(x - 7 * s, u + 35 * s, x + 7 * s, u + 35 * s, 2 * s)), color, 10, { cast: 3 }) : liso(ring(rect(x - 8 * s, u + 15 * s, x + 8 * s, u + 37 * s, 5 * s), rect(x - 4.6 * s, u + 19 * s, x + 4.6 * s, u + 33 * s, 3 * s)), color, 10, 26833 + i, { bevel: 2, cast: 3 })];
    return adentro(silla(X(0.5), u0, 1.36, '#e8432f', '#ffcf3a', 0), silla(X(0.24), u0, 1, '#3f8fc0', '#ff9a3a', 1), silla(X(0.76), u0, 1, '#4fae6a', '#e8567a', 2), silla(X(0.05), u0 + 6, 0.72, '#8a5fc0', '#ffe14d', 3), silla(X(0.95), u0 + 6, 0.72, '#ff8a3a', '#3fa8a0', 4), c.board(X(0), X(0.12), u0 + 6, '#c98d4e'), c.board(X(0.88), X(1), u0 + 6, '#c98d4e')); },
});
/** Tocadiscos, con el disco girando. */
const tocadiscos = () => local({
  ...BASE, w: 224, wall: '#f0a890', seed: 26840, name: 'TOCADISCOS', board: { bg: '#2b2730', fg: '#ffcf3a', edge: '#e8567a', cap: 10.4, lit: '#fff0b0' }, stripes: ['#3a3444', '#ffd0c0'], front: '#3a2f48', back: '#fff4ee',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const disco = (x, u, r, color, i) => [pieza(blob(x, u, r * 0.1), BLANCO, 14), pieza(blob(x, u, r * 0.36), color, 13), ...[0.56, 0.74, 0.9].map((k) => pieza(ring(blob(x, u, r * k), blob(x, u, r * k - 0.7)), '#5a5468', 12.4)), liso(blob(x, u, r), NEGRO, 11, 26841 + i, { bevel: 1.4, cast: 3, shine: 0.9 })];
    const aparato = (x, u, s, color, i) => [disco(x - 6 * s, u + 22 * s, 13 * s, '#ffcf3a', i), pieza(join(0, blob(x + 15 * s, u + 33 * s, 2.4 * s), curva([[x + 15 * s, u + 33 * s], [x + 13 * s, u + 20 * s], [x + 5 * s, u + 15 * s]], 1 * s)), PLATA, 17, { shine: 0.9 }), ...[0, 1].map((k) => pieza(blob(x + (12 + k * 6) * s, u + 12 * s, 1.9 * s), k ? '#ffcf3a' : BLANCO, 13)), liso(rect(x - 23 * s, u + 3 * s, x + 23 * s, u + 39 * s, 4), color, 8, 26847 + i, { bevel: 3, cast: 4, shine: 0.5 }), pieza(join(0, rect(x - 18 * s, u, x - 12 * s, u + 4 * s, 1), rect(x + 12 * s, u, x + 18 * s, u + 4 * s, 1)), NEGRO, 7)];
    return adentro(aparato(X(0.5), u0 + 1, 1.2, '#e8432f', 0), aparato(X(0.13), u0 + 1, 0.7, '#3fa8a0', 1), aparato(X(0.87), u0 + 1, 0.7, '#8a5fc0', 2), disco(X(0.1), u0 + 46, 9, '#e8567a', 3), disco(X(0.26), u0 + 50, 7, '#4fae6a', 4), disco(X(0.76), u0 + 50, 7, '#ff8a3a', 5), disco(X(0.91), u0 + 46, 9, '#3f8fc0', 6)); },
});
/** Patitos de goma para la bañadera. */
const patitos = () => local({
  ...BASE, w: 208, wall: '#a0d8f0', seed: 26860, name: 'PATITOS', board: { bg: '#2f7ac0', fg: '#ffe14d', edge: BLANCO, cap: 11.6, lit: '#fff6c0' }, stripes: ['#4a9ad8', '#fffbe0'], front: '#24588a', back: '#f0faff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    return adentro(patito(X(0.46), u0 + 4, 1.7, '#ffd23f', 0), patito(X(0.13), u0 + 4, 0.8, '#ff9ab8', 1), patito(X(0.86), u0 + 4, 0.8, '#8ad06a', 2, -1), patito(X(0.12), u0 + 38, 0.7, '#8ac8f0', 3), patito(X(0.86), u0 + 38, 0.7, '#ffb04a', 4, -1), ...Array.from({ length: 13 }, (_, k) => pieza(blob(lerp(x0, x1, (k + 0.5) / 13), u0 + 3 + (k % 2) * 1.6, 6, 4.4), k % 3 ? '#d8f0ff' : '#ffffff', 18, { bevel: 3, shine: 0.9 })), ...[[0.3, 44, 3], [0.68, 52, 4], [0.62, 60, 2.6], [0.33, 58, 3.6]].map(([k, u, r]) => pieza(blob(X(k), u0 + u, r), '#c8ecff', 8, { shine: 1, bevel: 2 })), c.board(X(0), X(0.25), u0 + 38, '#8a5a34'), c.board(X(0.74), X(1), u0 + 38, '#8a5a34')); },
});
/** Muñecas que guardan otra adentro, y otra, y otra. */
const mamushkas = () => local({
  ...BASE, w: 218, wall: '#e8b0c8', seed: 26880, name: 'MAMUSHKAS', board: { bg: '#a82f3a', fg: '#ffffff', edge: '#ffcf3a', cap: 10.6, lit: BLANCO }, stripes: ['#c8424a', '#fff0d8'], front: '#7a2430', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const muneca = (x, u, s, manto, falda, i) => [
      ...[-1, 1].map((d) => pieza(blob(x + d * 2.4 * s, u + 32 * s, 0.9 * s, 1.2 * s), NEGRO, 17)), ...[-1, 1].map((d) => pieza(blob(x + d * 4.4 * s, u + 29.4 * s, 1.3 * s), '#ff9aa0', 16)), pieza(blob(x, u + 28.4 * s, 1.4 * s, 0.7 * s), '#d8322f', 17), pieza(join(0, blob(x - 3 * s, u + 36.6 * s, 3.4 * s, 1.6 * s), blob(x + 3 * s, u + 36.6 * s, 3.4 * s, 1.6 * s)), '#8a5230', 16), pieza(blob(x, u + 32 * s, 6.6 * s, 7 * s), '#ffe0c8', 14),
      pieza(blob(x, u + 11 * s, 1.6 * s), '#ffe14d', 17), ...[0, 1, 2, 3, 4].map((k) => pieza(blob(...polar(x, u + 11 * s, 3.4 * s, (k * TAU) / 5 + 0.3), 2.1 * s), i % 2 ? '#ffffff' : '#e8567a', 16)), liso(blob(x, u + 11 * s, 9 * s, 9.6 * s), falda, 13, 26881 + i, { bevel: 2 }),
      liso(join(3 * s, blob(x, u + 13 * s, 13 * s, 13 * s), blob(x, u + 32 * s, 9.6 * s, 10 * s), rect(x - 9 * s, u, x + 9 * s, u + 6 * s, 2)), manto, 8, 26887 + i, { bevel: 5, cast: 4, shine: 0.7 }),
    ];
    return adentro(muneca(X(0.14), u0, 1.36, '#e8432f', '#ffcf3a', 0), muneca(X(0.38), u0, 1.12, '#3f8fc0', '#ff9ab8', 1), muneca(X(0.59), u0, 0.9, '#4fae6a', '#ffe9a0', 2), muneca(X(0.76), u0, 0.7, '#8a5fc0', '#ffb04a', 3), muneca(X(0.9), u0, 0.5, '#ff8a3a', '#a8e0f0', 4)); },
});
/** Globos terráqueos: el mundo entero en una vidriera. */
const terraqueos = () => local({
  ...BASE, w: 214, wall: '#c8c0ec', seed: 26900, name: 'EL MUNDO', board: { bg: '#24486a', fg: '#ffffff', edge: '#8ad0f0', cap: 11.4, lit: BLANCO }, stripes: ['#3f6a9a', '#eef6ff'], front: '#1f3a5a', back: '#f4f8ff', side: 'left',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const globo = (x, u, s, mar, tierra, i) => [
      pieza(blob(x - 6 * s, u + 38 * s, 2.4 * s, 1.8 * s), BLANCO, 19, { shine: 1 }), ...[[-4, 32, 6, 4], [-1, 27, 3.4, 4.4], [1, 20, 3, 5], [9, 33, 4, 5], [10, 25, 3, 3.4], [-10, 24, 2.4, 2]].map(([dx, du, rx, ry]) => pieza(blob(x + dx * s, u + du * s, rx * s, ry * s), tierra, 18, { bevel: 1.6 })), liso(blob(x, u + 28 * s, 15 * s), mar, 11, 26901 + i, { bevel: 9, cast: 4, shine: 0.8 }),
      pieza(ring(blob(x, u + 28 * s, 18.6 * s), blob(x + 2 * s, u + 29 * s, 17 * s)), ORO, 9, { shine: 0.9 }), pieza(join(0.8, rod(x, u + 2 * s, x, u + 10 * s, 1.8 * s), blob(x, u + 2 * s, 9 * s, 2.4 * s)), '#8a4b26', 10),
    ];
    return adentro(globo(X(0.5), u0, 1.24, '#4a9ae0', '#5ab04a', 0), globo(X(0.14), u0, 0.84, '#e8c890', '#a8703a', 1), globo(X(0.86), u0, 0.84, '#8a6ad0', '#ffd84a', 2), globo(X(0.08), u0 + 40, 0.42, '#3fb0a8', '#fff0c0', 3), globo(X(0.92), u0 + 40, 0.42, '#ff8ab0', '#fff0c0', 4), c.board(X(0), X(0.17), u0 + 40, '#8a5a34'), c.board(X(0.83), X(1), u0 + 40, '#8a5a34')); },
});
/** Lupas: con una se ve un ojo enorme, y con otra, una pulga. */
const lupas = () => local({
  ...BASE, w: 204, wall: '#b8e0a0', seed: 26920, name: 'LUPAS', board: { bg: '#3a6a34', fg: '#ffffff', edge: '#ffe14d', cap: 13, lit: BLANCO }, stripes: ['#5a9a4a', '#fbfff0'], front: '#2f5230', back: '#f8fff4',
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const lupa = (x, u, r, a, color, i) => [liso(ring(blob(x, u, r), blob(x, u, r * 0.82)), color, 14, 26921 + i, { bevel: 2, cast: 4, shine: 0.8 }), liso(rod(...polar(x, u, r * 1.02, a), ...polar(x, u, r * 2, a), r * 0.15), '#8a4b26', 12, 26927 + i, { bevel: 2.4, cast: 4 }), pieza(blob(x, u, r * 0.84), '#d8f4ff', 9, { shine: 1, bevel: 2 })];
    const P = (d, color, i) => pieza(d, color, 13 - i * 0.5);
    return adentro(pieza(blob(X(0.3) + 3, u0 + 41, 2.6), BLANCO, 13), pieza(blob(X(0.3), u0 + 38, 5.4), NEGRO, 12, { shine: 0.9 }), pieza(blob(X(0.3), u0 + 38, 9.4), '#4fae6a', 11), pieza(blob(X(0.3), u0 + 38, 16, 13), '#ffffff', 10), lupa(X(0.3), u0 + 38, 21, -2.1, ORO, 0), pulga(X(0.72) - 1, u0 + 30, 0.62, P), lupa(X(0.72), u0 + 40, 19, -1, '#e8432f', 1), lupa(X(0.08), u0 + 24, 8, -1.6, '#3f8fc0', 2), lupa(X(0.94), u0 + 24, 8, -1.6, '#8a5fc0', 3), lupa(X(0.52), u0 + 20, 7, -1.6, PLATA, 4)); },
});

// ================================================================== paredones

/** La película del barrio: cada cuadrito, un vecino distinto. */
function paredonCinta() {
  const W = 264;
  const top = 96;
  const P = (n) => (d, color, i = 0) => firme(pintado(d, color, 26941 + n * 7 + i));
  const cuadros = [
    (x) => [P(0)(join(0, blob(x - 6, 52, 1.8, 2.4), blob(x + 6, 52, 1.8, 2.4)), NEGRO), P(0)(blob(x, 46, 2.4, 1.7), '#e8567a', 1), P(0)(join(0, blob(x, 48, 16, 14), pts([x - 15, 52], [x - 13, 70], [x - 3, 60]), pts([x + 15, 52], [x + 13, 70], [x + 3, 60])), '#ff9a3a', 2)],
    (x) => [P(1)(blob(x + 6, 58, 1.8), NEGRO), P(1)(pts([x + 13, 58], [x + 24, 54], [x + 13, 51]), '#ff8a2a', 1), P(1)(join(0, blob(x - 3, 42, 16, 11), blob(x + 5, 56, 9.4), pts([x - 14, 46], [x - 26, 54], [x - 17, 38])), '#8a9ac0', 2)],
    (x) => [P(2)(join(0, blob(x - 6, 54, 1.9, 2.4), blob(x + 6, 54, 1.9, 2.4)), NEGRO), P(2)(blob(x, 47, 4, 3), NEGRO, 1), P(2)(blob(x, 45, 8, 6), '#ffe9c8', 2), P(2)(join(0, blob(x - 16, 48, 5, 11), blob(x + 16, 48, 5, 11)), '#7a4a2a', 3), P(2)(blob(x, 50, 14, 15), '#b8783f', 4)],
  ];
  const fondos = ['#8ad0e8', '#ffd84a', '#ff9ab8'];
  return casa(W, '#e8567a', top, [
    ...[44, 132, 220].flatMap((x, i) => [...cuadros[i](x), P(4)(rect(x - 36, 26, x + 36, 74, 3), fondos[i], i)]), ...Array.from({ length: 15 }, (_, k) => [15, 80].map((u) => P(5)(rect(5 + k * 18, u, 15 + k * 18, u + 6, 1.4), '#fff6e0', k % 5))).flat(), P(6)(rect(-2, 11, W + 2, 90, 0), '#2f2a38'),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 26961, { cast: 4 }), wall(0, W, top, '#f07a98', { seed: 26963, rough: 0.8 }),
  ]);
}
/** La pulga campeona de salto en largo. */
function paredonPulga() {
  const W = 256;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 26971 + i));
  const salto = Array.from({ length: 17 }, (_, k) => k / 16).map((t) => [24 + 176 * t, 16 + 200 * t * (1 - t)]);
  return casa(W, '#7ad0a0', top, [
    pulga(196, 16, 1.5, P), ...salto.slice(0, 15).map(([x, u], k) => P(blob(x, u, 2.4), k % 2 ? BLANCO : '#ffe14d', 6)), ...[[22, 1], [82, 2], [142, 3]].map(([x, n], i) => [P(rect(x - 14, 0, x + 14, 14 + (i === 1 ? 8 : 0), 0), VIVOS[i], 7)]).flat(),
    ...[[40, 78], [150, 84], [228, 76]].map(([x, u], i) => P(f.star(x, u, 6), '#ffffff', 8 + i)), P(rect(0, -3, W, 7, 0), '#4a9a6a', 12), tabla(-1, top - 1, W + 1, top + 4, BLANCO, 26985, { cast: 4 }), wall(0, W, top, '#8adcb0', { seed: 26987, rough: 0.8 }),
  ]);
}
/** El paredón de la santa rita anaranjada, con lugar para una cartelera. */
function paredonFlores() {
  const W = 206;
  const flores = ['#ff8a3a', '#ffb04a', '#ff6a4a'];
  return casa(W, '#e0c0a0', 100, [
    bush(30, 99, 32, 9, 26991, { leaves: 60, size: 3.4, flowers: flores, blooms: 20 }), bush(110, 100, 36, 7, 26993, { leaves: 60, size: 3.4, flowers: flores, blooms: 18 }), bush(180, 98, 28, 10, 26995, { leaves: 60, size: 3.4, flowers: flores, blooms: 18 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 26997, cast: 4 }), bush(14, 5, 15, 8, 26999, { leaves: 40, size: 3, flowers: flores, blooms: 6 }),
    { ...plinth(0, W, 8, '#a8806a', { seed: 27301 }), soft: true }, brickWall(0, W, 100, { seed: 27303, colors: ['#e0b090', '#eec4a4', '#d0a080'], mortar: '#fff0e0' }),
  ], { panel: 96 });
}

// ================================================================== esquinas

/** Budines con glasé, cortados en rodajas. */
const esquinaBudines = () => esquina({
  side: 'left', wall: '#f8d8a0', trim: '#fff6e4', front: '#6a3a5a', name: 'BUDINES', board: { bg: '#8a4a78', fg: '#fff4dc', edge: ORO, cap: 11.4, lit: '#fff0b0' }, stripes: ['#b86aa0', '#fff6e4'], back: '#fffaf0', lit: '#ffd890', seed: 27310,
  above: [f.cornice(0, 196, 121, '#fff6e4', { seed: 27311 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const budin = (x, u, s, masa, glase, i) => [...[-9, -1, 7].map((d, k) => pieza(blob(x + d * s, u + 23 * s, 1.6 * s), VIVOS[(i + k) % 8], 17)), liso(join(2, rect(x - 17 * s, u + 17 * s, x + 15 * s, u + 22 * s, 3), ...[-13, -5, 4, 11].map((d, k) => rod(x + d * s, u + 18 * s, x + d * s, u + (12 + (k % 2) * 2.4) * s, 2.4 * s))), glase, 14, 27313 + i, { bevel: 2.4, shine: 0.7 }), liso(rect(x - 17 * s, u + 3 * s, x + 15 * s, u + 20 * s, 4), masa, 10, 27317 + i, { bevel: 4, cast: 4 }), liso(rect(x + 18 * s, u + 3 * s, x + 23 * s, u + 19 * s, 2), '#ffe9b0', 11, 27321 + i, { bevel: 1.6 }), liso(rect(x - 24 * s, u, x + 27 * s, u + 3.4 * s, 1.2), BLANCO, 9, 27325 + i, { shine: 0.7 })];
    return adentro(budin(X(0.27), u0 + 16, 1, '#c8843f', '#fff6fa', 0), budin(X(0.76), u0 + 16, 0.9, '#7a4426', '#ffb0d0', 3), c.hangingLamp(X(0.5), u0 + 48, u0 + 62, '#e8567a'), c.board(x0, x1, u0 + 16, '#c98d4e', 2.6), [0.2, 0.5, 0.8].map((k) => pieza(rect(X(k) - 2, u0, X(k) + 2, u0 + 13, 0.4), '#8a5a34', 6))); },
});
/** La limonada, en jarras grandes. */
const esquinaLimonada = () => esquina({
  side: 'right', wall: '#d0ec90', trim: '#fffef0', front: '#4a8a3a', name: 'LIMONADA', board: { bg: '#4a9a3f', fg: '#fff6a0', edge: '#ffffff', cap: 10.4, lit: '#fffbd0' }, stripes: ['#ffe14d', '#ffffff'], back: '#fffff4', lit: '#fff0a8', seed: 27340,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#fffef0', { seed: 27341, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = (k) => lerp(x0, x1, k);
    const limon = (x, u, r, i) => [pieza(blob(x + r * 0.9, u + r * 1.1, r * 0.6, r * 0.3), '#5ab04a', 13), liso(join(1, blob(x, u, r * 1.15, r * 0.9), blob(x + r * 1.1, u, r * 0.34, r * 0.28)), '#ffe02a', 11, 27343 + i, { bevel: 3, cast: 3, shine: 0.6 })];
    const rodaja = (x, u, r) => [...[0, 1, 2, 3, 4, 5].map((k) => pieza(rod(...polar(x, u, r * 0.2, (k * TAU) / 6), ...polar(x, u, r * 0.6, (k * TAU) / 6), r * 0.13), '#ffe84a', 17)), pieza(blob(x, u, r * 0.8), '#fffbd0', 16), pieza(blob(x, u, r), '#ffd81a', 15)];
    const jarra = (x, u, s, i) => [rodaja(x - 3 * s, u + 20 * s, 6 * s), pieza(rod(x + 5 * s, u + 26 * s, x + 11 * s, u + 45 * s, 1.1 * s), '#e8432f', 8), ...[[5, 12], [-6, 9], [4, 25]].map(([dx, du]) => pieza(rect(x + (dx - 2.6) * s, u + (du - 2.6) * s, x + (dx + 2.6) * s, u + (du + 2.6) * s, 1, 0.3), '#ffffff', 14, { shine: 1 })), liso(rect(x - 12 * s, u + 2 * s, x + 12 * s, u + 30 * s, 3), '#fff08a', 11, 27351 + i, { bevel: 3.4, shine: 0.9 }), liso(rect(x - 13.6 * s, u, x + 13.6 * s, u + 38 * s, 3), '#e4f8ff', 9, 27355 + i, { bevel: 2.4, shine: 1, cast: 3 }), pieza(ring(blob(x + 14 * s, u + 20 * s, 8 * s, 10 * s), blob(x + 14 * s, u + 20 * s, 5 * s, 7 * s)), '#d0ecf8', 8, { shine: 1 })];
    return adentro(jarra(X(0.2), u0 + 14, 0.94, 0), jarra(X(0.72), u0 + 14, 0.94, 1), limon(X(0.44), u0 + 19, 6, 0), limon(X(0.52), u0 + 19, 6, 1), limon(X(0.48), u0 + 28, 6, 2), c.board(x0, x1, u0 + 14, '#f0f4d8', 2.6), [0.14, 0.38, 0.62, 0.86].map((k, i) => limon(X(k), u0 + 5, 4.6, 3 + i))); },
});

export const COLEGIALES = {
  'mercado-pulgas': mercado,
  'estudio-cine': estudio,
  'silos-loft': silos,
  'casa-camara': camara,
  'casa-tetera': tetera,
  'casa-dinosaurio': dinosaurio,
  'casa-pulpo': pulpo,
  'casa-cubos': cubos,
  lamparas,
  sillas,
  tocadiscos,
  patitos,
  mamushkas,
  terraqueos,
  lupas,
  'paredon-cinta': paredonCinta,
  'paredon-pulga': paredonPulga,
  'paredon-flores': paredonFlores,
  'esquina-budines': esquinaBudines,
  'esquina-limonada': esquinaLimonada,
};
