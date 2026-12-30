// Las casas de Villa Pueyrredón: el ovillo, la oveja, la cama, la luna con gorro de dormir, la máquina de coser, el pulóver, el mate y el
// club del metegol; los negocios de barrio tranquilo, los murales de la siesta y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni clubes ni edificios copiados.
import { join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { lamparitas, pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, wallLamp, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar, texto } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, PLATA, MADERA] = ['#e0ad45', '#2b2730', '#ffffff', '#fff3d4', '#c4d0de', '#a8683a'];
const VIVOS = ['#e8432f', '#3f8fc0', '#ffcf3a', '#4fae6a', '#8a5fc0', '#ff8a3a', '#e8567a', '#3fa8a0'];
const mod = (a, b) => ((a % b) + b) % b;
/** Un ojo cerrado, de siesta. */
const dormido = (x, u, r, tall, color = NEGRO) => pieza(curva([[x - r, u + r * 0.3], [x - r * 0.4, u - r * 0.3], [x + r * 0.4, u - r * 0.3], [x + r, u + r * 0.3]], r * 0.22), color, tall);
/** Las zetas que suben. */
const zetas = (x, u, color, tall) => [0, 1, 2].map((k) => { const s = 3 + k * 1.6; const [a, b] = [x + k * 13, u + k * 9]; return pieza(curva([[a - s, b + s], [a + s, b + s], [a - s, b - s], [a + s, b - s]], 0.8 + k * 0.25), color, tall); });
/** El punto de media: las trencitas en V. */
const punto = (a, b, k = 9) => (x, y) => { const u = H - y; const p = mod(x, k) - k / 2; const q = mod(u - Math.abs(p) * 0.9, k * 0.8); return mixColor(hex(a), hex(b), q < k * 0.22 || Math.abs(p) > k * 0.44 ? 1 : 0.1); };

// ================================================================== casas

/** El ovillo: el gato de la cuadra lo mira desde hace años. */
function ovillo() {
  const W = 352;
  const m = 176;
  const hebra = (r0, giro, color, tall) => Array.from({ length: 7 }, (_, k) => { const d = -42 + k * 14; const L = Math.sqrt(Math.max(0, r0 * r0 - d * d)) * 0.92; const P = (t) => { const bend = 9 * (1 - t * t); const [px, py] = [t * L, d + bend]; return [m + px * Math.cos(giro) - py * Math.sin(giro), 62 + px * Math.sin(giro) + py * Math.cos(giro)]; }; return pieza(curva([-1, -0.6, -0.2, 0.2, 0.6, 1].map(P), 1.3), color, tall); });
  return casa(W, '#a8d8ec', 120, [
    alto(door(m, 42, 50, '#3f8fc0', { rise: 16, trim: CREMA, seed: 33001 }), 26), [-48, 48].map((d, i) => alto(ojoDeBuey(m + d, 62, 11, CREMA, 33003 + i), 22)),
    hebra(58, 0.5, '#c83a62', 17), hebra(58, -0.7, '#ff9ab8', 16), liso(blob(m, 60, 64, 62), '#e8567a', 10, 33007, { bevel: 26, cast: 10 }),
    // Las dos agujas, cruzadas atrás, y la hebra que se escapó.
    ...[-1, 1].flatMap((d) => [liso(blob(m + d * 92, 122, 6.4), d > 0 ? '#ffcf3a' : '#4fae6a', 8, 33011 + d, { bevel: 4, shine: 0.8 }), liso(rod(m - d * 60, 14, m + d * 90, 119, 2.8), '#d8b080', 5, 33013 + d, { bevel: 2, cast: 5 })]),
    pieza(curva([[m + 50, 10], [m + 82, 4], [m + 104, 10], [m + 124, 4], [m + 150, 9], [m + 180, 5]], 2.2), '#e8567a', 25, { bevel: 2 }),
    [38, W - 38].map((x, i) => [windowAt(x, 26, 40, 34, { trim: BLANCO, frame: '#a83a5a', arch: 8, seed: 33017 + i }), flowerBox(x, 16, 46, 33019 + i, { flowers: ['#ffcf3a', BLANCO] })]),
    molding(0, W, [[80, 88, 4]], BLANCO, { seed: 33021, cast: 5 }), plinth(0, W, 9, '#8a7a9a', { seed: 33023 }), wall(0, W, 86, '#ffe0c0', { seed: 33025, damp: 0.1 }), cielo(W, 33027),
  ], { lamps: [{ x: 38, up: 44, r: 32, k: 0.7 }, { x: W - 38, up: 44, r: 32, k: 0.7 }, { x: m - 48, up: 62, r: 26, k: 0.9 }, { x: m + 48, up: 62, r: 26, k: 0.9 }] });
}

/** La oveja: los vecinos la cuentan para dormirse, y siempre da una. */
function oveja() {
  const W = 368;
  const m = 170;
  const rulos = Array.from({ length: 16 }, (_, k) => blob(...polar(m, 62, 1, 0).map((v, i) => v + (i ? 40 * Math.sin((k * TAU) / 16) : 92 * Math.cos((k * TAU) / 16))), 21, 18));
  return casa(W, '#a8d8ec', 116, [
    // La cara, dormida, con su flequillo.
    dormido(292, 78, 6, 34), dormido(318, 78, 6, 34), pieza(curva([[299, 58], [305, 55], [311, 58]], 1.2), '#e8a0a8', 34), pieza(join(1, blob(302, 64, 2), blob(308, 64, 2)), '#e8a0a8', 33), zetas(334, 98, '#5a7ac8', 12),
    liso(join(4, blob(290, 100, 13, 10), blob(305, 105, 14, 11), blob(320, 100, 13, 10)), '#fffaf0', 32, 33041, { bevel: 7, cast: 5 }), ...[-1, 1].map((d) => liso(blob(305 + d * 33, 84, 12, 6), '#4a3a48', 25, 33043 + d, { bevel: 3, cast: 4 })), liso(blob(305, 74, 26, 29), '#5a4858', 28, 33047, { bevel: 11, cast: 7 }),
    alto(door(m, 42, 50, '#4fae6a', { rise: 16, trim: '#ffcf3a', seed: 33049 }), 22), [-62, 62].map((d, i) => alto(windowAt(m + d, 34, 34, 32, { trim: '#ffcf3a', frame: '#3f6a4a', arch: 12, seed: 33051 + i }), 22)),
    // Los rulos dibujados en la lana.
    ...Array.from({ length: 7 }, (_, k) => { const [x, u] = [m - 78 + k * 26, 84 + (k % 2) * 6]; return pieza(curva([[x - 5, u], [x - 3, u + 5], [x + 3, u + 5], [x + 5, u], [x + 1, u - 2]], 1), '#d8ccb8', 19); }),
    liso(join(6, blob(m, 62, 94, 42), ...rulos), '#fffaf0', 12, 33055, { bevel: 13, cast: 9 }), ...[-70, -34, 34, 70].map((d, i) => liso(rect(m + d - 9, -4, m + d + 9, 26, 4), '#5a4858', 8, 33057 + i, { bevel: 4, cast: 5 })),
    copa(18, 2, 34, 14, 33061, { flowers: ['#e8567a', BLANCO], blooms: 9 }), copa(350, 2, 30, 16, 33063, { flowers: ['#ffcf3a', BLANCO], blooms: 9 }), cielo(W, 33065),
  ], { lamps: [{ x: m - 62, up: 50, r: 32, k: 0.8 }, { x: m + 62, up: 50, r: 32, k: 0.8 }, { x: m, up: 50, r: 34, k: 0.6 }] });
}

/** La cama: se hace una vez por semana, entre todos. */
function cama() {
  const W = 388;
  const m = 194;
  const parche = (x, y) => { const [p, q] = [Math.floor(x / 26), Math.floor((H - y) / 20)]; const a = mod(x, 26); const b = mod(H - y, 20); const col = VIVOS[mod(p * 3 + q * 5, 8)]; return a < 1.6 || b < 1.6 ? hex('#fff6e0') : mixColor(hex(col), hex('#ffffff'), 0.22 + (mod(p + q, 2) ? 0.14 : 0)); };
  return casa(W, '#c8c0ec', 112, [
    alto(door(m + 34, 44, 50, '#3f8fc0', { rise: 14, trim: CREMA, seed: 33081 }), 26), [m - 46, m + 116].map((x, i) => alto(windowAt(x, 26, 40, 28, { trim: CREMA, frame: '#6a4aa0', arch: 8, seed: 33083 + i }), 26)),
    // La sábana doblada, la frazada de parches y las almohadas.
    liso(join(3, rect(84, 62, 112, 80, 6), rect(84, 0, 104, 76, 5)), BLANCO, 23, 33087, { bevel: 6, cast: 6 }), { d: rect(92, -4, W - 34, 78, 15), color: parche, tall: 15, bevel: 11, skin: 0.6, cast: 9 },
    liso(blob(62, 78, 33, 16), '#fffdf4', 17, 33089, { bevel: 9, cast: 6 }), liso(blob(58, 58, 33, 14), '#ffd8e4', 14, 33091, { bevel: 9, cast: 5 }),
    // La cabecera, los pies y las cuatro bolas.
    ...[[18, 100], [W - 22, 86]].flatMap(([x, u], i) => [liso(blob(x, u + 11, 9), ORO, 21, 33093 + i, { bevel: 5, shine: 0.9 }), liso(rect(x - 7, -4, x + 7, u + 4, 3), '#b8743f', 19, 33095 + i, { bevel: 4, cast: 6 })]), liso(join(4, rect(16, 20, 40, 92, 5), blob(28, 92, 16, 12)), '#c8844a', 9, 33099, { bevel: 5, cast: 6 }), liso(rect(20, 0, W - 22, 36, 3), '#a8653a', 6, 33101, { bevel: 3, cast: 5 }),
    zetas(110, 96, '#ffffff', 5), ...[[214, 104], [276, 114], [330, 104]].map(([x, u], k) => pieza(f.star(x, u, 5 + (k % 2) * 2), '#fff0a0', 4)), cielo(W, 33103),
  ], { lamps: [{ x: m - 46, up: 40, r: 32, k: 0.8 }, { x: m + 116, up: 40, r: 32, k: 0.8 }, { x: m + 34, up: 48, r: 34, k: 0.6 }] });
}

/** La luna, con gorro de dormir. */
function luna() {
  const W = 344;
  const m = 172;
  return casa(W, '#8ab0e8', 122, [
    // El gorro, con el pompón que cuelga.
    liso(blob(m + 66, 84, 8), BLANCO, 30, 33121, { bevel: 5, cast: 5 }), liso(curva([[m - 34, 106], [m, 111], [m + 34, 106]], 6), BLANCO, 28, 33123, { bevel: 4, cast: 5 }), { d: join(3, pts([m - 32, 106], [m + 34, 106], [m + 24, 126], [m - 4, 130]), rod(m + 24, 122, m + 62, 94, 7)), color: (x) => hex(mod(x + 3, 14) < 7 ? '#e8432f' : '#ffcf3a'), tall: 24, bevel: 7, skin: 0.4, cast: 6 },
    dormido(m - 24, 84, 9, 26), dormido(m + 24, 84, 9, 26), ...[-40, 40].map((d) => pieza(blob(m + d, 71, 8, 5), '#ffb06a', 24)), pieza(blob(m, 74, 5, 4), '#f0b840', 25, { bevel: 2 }),
    // La boca es la puerta: ronca cuando se abre.
    alto(door(m, 40, 48, '#5a4aa0', { rise: 18, trim: '#fff6d0', seed: 33127 }), 26), ...[[-50, 40, 6], [52, 46, 7], [-32, 104, 5], [60, 74, 4]].map(([d, u, r]) => pieza(ring(blob(m + d, u, r), blob(m + d, u, r - 1.6)), '#e0b850', 20)),
    liso(blob(m, 60, 72, 60), '#ffe08a', 12, 33129, { bevel: 26, cast: 9 }),
    // Las nubes de los costados, con sus ventanas.
    [38, W - 38].map((x, i) => [alto(windowAt(x, 24, 36, 30, { trim: '#fff6d0', frame: '#5a4aa0', arch: 10, seed: 33131 + i }), 20), liso(join(6, blob(x, 36, 42, 34), blob(x - 18, 60, 22, 16), blob(x + 16, 66, 24, 18), rect(x - 38, -4, x + 38, 22, 8)), '#fdfdff', 10, 33133 + i, { bevel: 10, cast: 7 })]),
    ...[[18, 108, 5], [66, 118, 6], [W - 60, 112, 6], [W - 16, 116, 5]].map(([x, u, r]) => pieza(f.star(x, u, r), '#fff0a0', 5)), cielo(W, 33137),
  ], { lamps: [{ x: 38, up: 40, r: 32, k: 0.9 }, { x: W - 38, up: 40, r: 32, k: 0.9 }, { x: m, up: 60, r: 60, k: 0.6 }] });
}

/** La máquina de coser: cose la vereda cuando nadie mira. */
function maquina() {
  const W = 384;
  const oro = (d, tall) => pieza(d, ORO, tall, { shine: 0.8 });
  return casa(W, '#c0e0d0', 114, [
    // El brazo, el cabezal con la aguja y la rueda.
    oro(curva([[150, 92], [168, 97], [186, 91], [204, 97], [222, 91], [240, 97]], 1.3), 27), oro(f.star(262, 92, 6), 27), liso(blob(338, 82, 7), ORO, 31, 33151, { bevel: 4, shine: 0.9 }), { d: ring(blob(338, 82, 23), blob(338, 82, 15)), color: hex(PLATA), tall: 27, bevel: 4, shine: 0.9, cast: 6 }, liso(blob(338, 82, 17), '#3a3448', 25, 33153, { bevel: 3 }),
    pieza(rod(92, 44, 92, 60, 1.6), PLATA, 30, { shine: 1 }), pieza(rect(82, 38, 102, 43, 1.6), PLATA, 28, { shine: 1 }), pieza(rod(92, 60, 92, 70, 3.4), PLATA, 26, { shine: 1 }), ...[0, 1].map((k) => liso(blob(78, 88 + k * 12, 4), k ? '#e8432f' : '#ffcf3a', 28, 33155 + k, { bevel: 2, shine: 0.8 })),
    liso(join(8, rect(68, 66, 110, 112, 9), rect(80, 78, 320, 108, 13), rect(270, 30, 322, 104, 12)), '#3a3448', 20, 33159, { bevel: 9, cast: 9, shine: 0.6 }),
    // El carretel de hilo, arriba.
    ...[[196, '#e8567a'], [236, '#3f8fc0']].flatMap(([x, col], i) => [pieza(rect(x - 10, 126, x + 10, 129, 1), MADERA, 14), pieza(rect(x - 10, 107, x + 10, 111, 1), MADERA, 14), { d: rect(x - 8, 109, x + 8, 128, 1), color: (a, y) => mixColor(hex(col), hex('#ffffff'), mod(y, 2.6) < 0.8 ? 0.4 : 0), tall: 10, bevel: 4, cast: 4 }]),
    // La casa, abajo del brazo: la mesa de coser.
    alto(door(186, 46, 48, '#e8432f', { leaves: 2, rise: 8, trim: ORO, seed: 33163 }), 14), alto(windowAt(238, 34, 32, 30, { trim: ORO, frame: '#7a4a2a', seed: 33165 }), 14), alto(windowAt(134, 34, 32, 30, { trim: ORO, frame: '#7a4a2a', seed: 33167 }), 14),
    alto(windowAt(296, 40, 26, 30, { trim: ORO, frame: '#7a4a2a', arch: 8, seed: 33169 }), 23),
    liso(rect(26, 20, 358, 32, 4), '#b8743f', 12, 33171, { bevel: 4, cast: 7 }), ...[40, 330].map((x, i) => liso(rect(x - 12, -4, x + 26, 24, 3), '#9a5a30', 9, 33173 + i, { bevel: 4, cast: 5 })), wall(26, 358, 82, '#ffe8c0', { seed: 33175, damp: 0.1 }),
    copa(8, 8, 26, 24, 33177, { flowers: ['#e8567a', BLANCO], blooms: 8 }), copa(376, 8, 24, 26, 33179, { flowers: ['#ffcf3a', BLANCO], blooms: 8 }), cielo(W, 33181),
  ], { lamps: [{ x: 134, up: 50, r: 30, k: 0.8 }, { x: 238, up: 50, r: 30, k: 0.8 }, { x: 296, up: 56, r: 28, k: 0.8 }, { x: 186, up: 46, r: 34, k: 0.6 }] });
}

/** El pulóver: la abuela calculó mal el talle. */
function pulover() {
  const W = 372;
  const m = 186;
  const lana = (x, y) => { const u = H - y; if (u > 62 && u < 80) return mod(Math.floor(x / 6) + Math.floor(u / 6), 2) ? hex('#ffffff') : hex('#e8432f'); if (u > 58 && u < 84) return hex('#ffcf3a'); return punto('#3f8fc0', '#2f74a0')(x, y); };
  const elastico = (a, b) => (x) => mixColor(hex(a), hex(b), mod(x, 7) < 2.6 ? 1 : 0);
  return casa(W, '#f4e4c0', 122, [
    // El cuello, los puños y la cintura, de elástico.
    { d: rect(m - 32, 102, m + 32, 124, 8), color: elastico('#e8432f', '#b8281f'), tall: 22, bevel: 6, skin: 0.4, cast: 6 }, { d: rect(m - 74, -4, m + 74, 14, 4), color: elastico('#e8432f', '#b8281f'), tall: 24, bevel: 4, skin: 0.4, cast: 5 },
    ...[-1, 1].map((d) => ({ d: rod(m + d * 138, 14, m + d * 146, 0, 17), color: elastico('#e8432f', '#b8281f'), tall: 21, bevel: 5, skin: 0.4, cast: 5 })),
    alto(door(m, 42, 50, '#fff3d4', { rise: 14, trim: '#ffcf3a', seed: 33191 }), 26), [-50, 50].map((d, i) => alto(windowAt(m + d, 24, 32, 28, { trim: BLANCO, frame: '#24507a', seed: 33193 + i }), 24)), ojoDeBuey(m, 90, 8, BLANCO, 33197, 24),
    ...[-1, 1].map((d) => ({ d: rod(m + d * 72, 92, m + d * 134, 24, 23), color: punto('#3f8fc0', '#2f74a0'), tall: 11, bevel: 11, skin: 0.4, cast: 8 })), { d: join(8, rect(m - 78, 0, m + 78, 104, 12), blob(m, 98, 74, 14)), color: lana, tall: 16, bevel: 11, skin: 0.4, cast: 9 },
    // La percha: nadie la sacó.
    pieza(curva([[m, 112], [m, 128], [m + 7, 130], [m + 9, 124]], 1.6), PLATA, 10, { shine: 1 }), copa(16, 4, 26, 20, 33199, { flowers: [BLANCO, '#ff8a3a'], blooms: 9 }), copa(W - 16, 4, 26, 20, 33201, { flowers: [BLANCO, '#ff8a3a'], blooms: 9 }), cielo(W, 33203),
  ], { lamps: [{ x: m - 50, up: 38, r: 30, k: 0.9 }, { x: m + 50, up: 38, r: 30, k: 0.9 }, { x: m, up: 90, r: 24, k: 0.8 }] });
}

/** El mate, con la pava al lado: siempre está por enfriarse. */
function mate() {
  const W = 376;
  const [a, b] = [122, 274];
  return casa(W, '#f8d8a0', 120, [
    // La bombilla y la yerba.
    pieza(rod(a + 12, 86, a + 40, 128, 3), PLATA, 14, { shine: 1 }), pieza(rod(a + 38, 126, a + 50, 129, 3), ORO, 15, { shine: 1 }), ...Array.from({ length: 16 }, (_, k) => liso(blob(a - 40 + k * 5.4, 92 + (k % 3) * 3, 6, 4), k % 2 ? '#7aa84a' : '#5a8a3a', 17 + (k % 2), 33211 + k, { bevel: 2 })),
    alto(door(a, 40, 50, '#3f8fc0', { rise: 16, trim: CREMA, seed: 33231 }), 26), ...[-46, 46].map((d, i) => alto(ojoDeBuey(a + d, 56, 9, ORO, 33233 + i), 24)), liso(rect(a - 46, 82, a + 46, 92, 4), PLATA, 23, 33237, { bevel: 4, cast: 5, shine: 1 }), liso(join(6, blob(a, 44, 70, 46), rect(a - 42, 50, a + 42, 88, 8)), '#a8623a', 14, 33239, { bevel: 18, cast: 9, shine: 0.5 }),
    // La pava, con su vaporcito.
    ...[0, 1, 2].map((k) => pieza(blob(W - 10 - k * 7, 106 + k * 8, 7 + k * 2, 5 + k), BLANCO, 5)), pieza(blob(b, 107, 6), NEGRO, 22, { shine: 0.8 }), liso(blob(b, 98, 26, 7), '#d8432f', 20, 33243, { bevel: 4, cast: 4 }), alto(windowAt(b, 34, 46, 34, { trim: CREMA, frame: '#7a241c', arch: 10, seed: 33245 }), 22),
    { d: ring(blob(b, 92, 42, 34), blob(b, 92, 34, 26)), color: hex('#3a3040'), tall: 9, bevel: 4, cast: 6 }, liso(curva([[b + 46, 46], [b + 70, 66], [b + 78, 88]], 9), '#d8432f', 11, 33247, { bevel: 5, cast: 6 }), liso(join(6, blob(b, 48, 56, 50), rect(b - 48, -4, b + 48, 26, 8)), '#e8543f', 14, 33249, { bevel: 18, cast: 9, shine: 0.7 }),
    liso(rect(-2, -4, W + 2, 7, 1), '#c8d8b0', 28, 33251, { bevel: 2, cast: 4 }), copa(22, 10, 26, 22, 33253, { flowers: [BLANCO, '#ffcf3a'], blooms: 9 }), copa(198, 10, 18, 16, 33255), copa(W - 10, 10, 24, 18, 33257), cielo(W, 33259),
  ], { lamps: [{ x: a - 46, up: 56, r: 26, k: 0.9 }, { x: a + 46, up: 56, r: 26, k: 0.9 }, { x: b, up: 52, r: 38, k: 0.9 }, { x: a, up: 46, r: 30, k: 0.5 }] });
}

/** El club: hay metegol, truco y un perro que es socio vitalicio. */
function clubMetegol() {
  const W = 392;
  const m = 196;
  const jugador = (x, col, i) => [pieza(blob(x, 121, 4.4), '#f0c09a', 24), liso(rect(x - 5.4, 102, x + 5.4, 117, 3), col, 23, 33271 + i, { bevel: 3, cast: 4 }), pieza(rect(x - 4, 95, x + 4, 103, 1.6), i % 2 ? '#24407a' : BLANCO, 22)];
  return casa(W, '#ffe4a8', 104, [
    // La varilla gigante, con sus cuatro jugadores.
    [m - 136, m - 104, m + 104, m + 136].map((x, i) => jugador(x, i % 2 ? '#3f8fc0' : '#e8432f', i)), pieza(rod(8, 110, W - 8, 110, 2), PLATA, 20, { shine: 1 }), ...[8, W - 8].map((x, i) => liso(rect(x - 7, 104, x + 7, 116, 4), NEGRO, 24, 33277 + i, { bevel: 3 })),
    texto('CLUB EL METEGOL', 11.4, m, 88, BLANCO, 26), liso(rect(m - 86, 78, m + 86, 99, 4), '#2f7a4a', 21, 33281, { bevel: 3, cast: 6 }),
    door(m, 60, 54, '#2f7a4a', { leaves: 2, rise: 8, trim: '#ffcf3a', seed: 33283 }), wallLamp(m - 45, 50, -1), wallLamp(m + 45, 50, 1), [48, W - 48].map((x, i) => windowAt(x, 28, 52, 32, { trim: BLANCO, frame: '#2f7a4a', bars: 'recta', seed: 33285 + i })), lamparitas(4, W - 4, 74, 33289),
    molding(0, W, [[96, 104, 4.4]], BLANCO, { seed: 33291, cast: 5 }), { ...wall(0, W, 24, '#2f7a4a', { seed: 33293, damp: 0.2 }), tall: 2 }, wall(0, W, 102, '#fff0c8', { seed: 33295, damp: 0.1 }), cielo(W, 33297),
  ], { lamps: [{ x: m - 45, up: 52, r: 30, k: 0.9 }, { x: m + 45, up: 52, r: 30, k: 0.9 }, { x: 48, up: 44, r: 32, k: 0.6 }, { x: W - 48, up: 44, r: 32, k: 0.6 }, { x: m, up: 88, r: 60, k: 0.5 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);

/** Pijamas: también de salir. */
const pijamas = () => local({
  ...BASE, w: 214, wall: '#c8d0f8', seed: 33400, name: 'PIJAMAS', board: { bg: '#4a4a9a', fg: '#ffffff', edge: '#ffe08a', cap: 12, lit: BLANCO }, stripes: ['#6a6ac8', '#fffbf4'], front: '#2f2f6a', back: '#fff8f0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, col, vivo, dibujo, i) => { const tela = dibujo ? (a, y) => hex(mod(a - x, 6) < 2.4 ? vivo : col) : (a, y) => { const [p, q] = [mod(a - x + 3, 7) - 3.5, mod(y, 7) - 3.5]; return hex(p * p + q * q < 2.6 ? vivo : col); };
      return [pieza(curva([[x, u0 + 58], [x, u0 + 64], [x + 3, u0 + 65]], 0.9), PLATA, 10), ...[0, 1, 2].map((k) => pieza(blob(x, u0 + 50 - k * 6, 1), BLANCO, 18)), { d: join(2, rect(x - 9, u0 + 30, x + 9, u0 + 57, 3), ...[-1, 1].map((d) => rod(x + d * 9, u0 + 53, x + d * 17, u0 + 37, 4))), color: tela, tall: 14, bevel: 3, skin: 0.3, cast: 3 }, { d: join(1, ...[-1, 1].map((d) => rect(x + (d < 0 ? -9 : 0.6), u0 + 3, x + (d < 0 ? -0.6 : 9), u0 + 31, 2))), color: tela, tall: 11, bevel: 3, skin: 0.3, cast: 3 }]; };
    return adentro(uno(X(0.16), '#8ad0f0', '#ffffff', 1, 0), uno(X(0.5), '#ffd0dc', '#e8567a', 0, 1), uno(X(0.84), '#4a5ab8', '#ffe08a', 0, 2), pieza(rod(x0, u0 + 65, x1, u0 + 65, 1), ORO, 8)); },
});
/** Mates: el de la vidriera está recién cebado. */
const mates = () => local({
  ...BASE, w: 200, wall: '#c0dca0', seed: 33430, name: 'MATES', board: { bg: '#4a7a3a', fg: '#ffffff', edge: '#ffcf3a', cap: 13, lit: BLANCO }, stripes: ['#6a9a4a', '#fff8e4'], front: '#2f5224', back: '#fff6e0', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [pieza(rod(x + 2 * s, u + 20 * s, x + 9 * s, u + 33 * s, 1.1 * s), PLATA, 11, { shine: 1 }), pieza(blob(x, u + 20 * s, 7 * s, 2.4 * s), '#6a9a3a', 13), pieza(rect(x - 8 * s, u + 16 * s, x + 8 * s, u + 19.6 * s, 1.4 * s), PLATA, 17, { shine: 1 }), pieza(i % 2 ? f.star(x, u + 8 * s, 3.4 * s) : blob(x, u + 8 * s, 3 * s), '#fff3d4', 18), liso(blob(x, u + 9 * s, 10.4 * s, 9.6 * s), col, 14, 33431 + i, { bevel: 5 * s, cast: 3, shine: 0.6 })];
    return adentro([[0.14, '#a8623a'], [0.5, '#e8432f'], [0.86, '#3f8fc0']].map(([k, col], i) => uno(X(k), u0 + 37, 0.94, col, i)), uno(X(0.5), u0 + 4, 1.02, '#8a5fc0', 3), uno(X(0.14), u0 + 4, 0.94, '#ffb02a', 4), uno(X(0.86), u0 + 4, 0.94, '#4fae6a', 5), c.board(x0, x1, u0 + 37, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Despertadores: enemigos del barrio. */
const despertadores = () => local({
  ...BASE, w: 240, wall: '#ffc0a8', seed: 33460, name: 'DESPERTADORES', board: { bg: '#c83a2f', fg: '#ffffff', edge: '#ffcf3a', cap: 8.8, lit: BLANCO }, stripes: ['#e8584a', '#fff8ea'], front: '#7a2018', back: '#f4fcff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, r, col, h, i) => [pieza(blob(x, u + r * 1.2, r * 0.1), NEGRO, 21), pieza(rod(x, u + r * 1.2, ...polar(x, u + r * 1.2, r * 0.42, h), 0.8), NEGRO, 20), pieza(rod(x, u + r * 1.2, ...polar(x, u + r * 1.2, r * 0.6, h + 2.2), 0.8), '#e8432f', 20), ...[0, 1, 2, 3].map((k) => pieza(blob(...polar(x, u + r * 1.2, r * 0.62, (k * TAU) / 4), r * 0.07), NEGRO, 19)), liso(blob(x, u + r * 1.2, r * 0.8), '#fffdf4', 16, 33461 + i, { bevel: 1.4 }), liso(blob(x, u + r * 1.2, r), col, 13, 33471 + i, { bevel: 3, cast: 3, shine: 0.8 }), ...[-1, 1].flatMap((d) => [liso(blob(x + d * r * 0.6, u + r * 2.2, r * 0.42, r * 0.32), ORO, 14, 33481 + i * 2 + d, { bevel: 2, shine: 1 }), pieza(rod(x + d * r * 0.6, u + r * 0.4, x + d * r * 0.86, u, r * 0.11), NEGRO, 11)]), pieza(rod(x, u + r * 2.1, x, u + r * 2.5, r * 0.1), PLATA, 12)];
    return adentro([[0.12, 34, 9, '#3f8fc0'], [0.37, 34, 9, '#ffcf3a'], [0.63, 34, 9, '#4fae6a'], [0.88, 34, 9, '#e8567a'], [0.18, 4, 10.4, '#8a5fc0'], [0.5, 4, 11.2, '#e8432f'], [0.82, 4, 10.4, '#3fa8a0']].map(([k, u, r, col], i) => uno(X(k), u0 + u, r, col, 0.9 + i * 0.8, i)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e')); },
});
/** Metegoles: se prueban antes de comprar, tres o cuatro horas. */
const metegoles = () => local({
  ...BASE, w: 230, wall: '#a8e0b8', seed: 33500, name: 'METEGOLES', board: { bg: '#24487a', fg: '#ffffff', edge: '#ffcf3a', cap: 11, lit: BLANCO }, stripes: ['#3f6aa8', '#fff8ea'], front: '#182f52', back: '#fffaf0', side: 'left',
  goods: (x0, x1, u0) => { const m = (x0 + x1) / 2; const a = (x1 - x0) / 2 - 12;
    return adentro(
      pieza(blob(m + 6, u0 + 30, 2.6), BLANCO, 24, { shine: 0.8 }), Array.from({ length: 6 }, (_, k) => { const x = m - a + 12 + (k * (2 * a - 24)) / 5; const col = k % 2 ? '#3f8fc0' : '#e8432f'; return [pieza(blob(x, u0 + 41, 3.4), '#f0c09a', 23), liso(rect(x - 4, u0 + 27, x + 4, u0 + 38, 2), col, 22, 33501 + k, { bevel: 2, cast: 3 }), pieza(rod(x, u0 + 33, x, u0 + 66, 0.9), PLATA, 19, { shine: 1 })]; }),
      liso(rect(m - a, u0 + 24, m + a, u0 + 29, 1.6), '#5ab85a', 17, 33511, { bevel: 1.6 }), liso(rect(m - a - 4, u0 + 8, m + a + 4, u0 + 26, 3), '#c8844a', 18, 33513, { bevel: 3, cast: 5 }), pieza(rect(m - 13, u0 + 12, m + 13, u0 + 21, 1.4), '#ffcf3a', 21), ...[-1, 1].map((d, i) => liso(pts([m + d * a - 6, u0 + 10], [m + d * a + 6, u0 + 10], [m + d * (a - 1) + 4, u0 - 2], [m + d * (a - 1) - 4, u0 - 2]), '#a8653a', 14, 33515 + i, { bevel: 2, cast: 4 }))); },
});
/** Plumeros: el que lo prueba estornuda. */
const plumeros = () => local({
  ...BASE, w: 212, wall: '#f8b8d0', seed: 33530, name: 'PLUMEROS', board: { bg: '#8a3a7a', fg: '#ffffff', edge: '#ffe08a', cap: 11, lit: BLANCO }, stripes: ['#b0589a', '#fff8ff'], front: '#5a2450', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, col, claro, up, i) => [...Array.from({ length: 9 }, (_, k) => pieza(rod(x, u0 + up + 6, ...polar(x, u0 + up + 14, 11 + (k % 2) * 3, -0.5 + (k * 4.1) / 8), 1), claro, 16)), liso(join(3, ...Array.from({ length: 9 }, (_, k) => blob(...polar(x, u0 + up + 14, 9, -0.5 + (k * 4.1) / 8), 5.4)), blob(x, u0 + up + 10, 8)), col, 12, 33531 + i, { bevel: 4, cast: 3 }), pieza(rect(x - 2.6, u0 + up - 2, x + 2.6, u0 + up + 5, 1), ORO, 15, { shine: 0.8 }), liso(rod(x, u0 + 6, x, u0 + up, 1.7), i % 2 ? '#e8432f' : '#3f8fc0', 10, 33541 + i, { bevel: 1.4 })];
    return adentro([['#ff9a3a', '#ffd08a', 24], ['#8a5fc0', '#c8a8f0', 31], ['#4fae6a', '#a8e8b0', 24], ['#e8567a', '#ffb8cc', 31], ['#3fa8d8', '#a8e4ff', 24]].map(([a, b, up], i) => uno(X(0.1 + i * 0.2), a, b, up, i)), liso(rect(x0 + 4, u0, x1 - 4, u0 + 17, 3), '#c98d4e', 18, 33551, { bevel: 3, cast: 5 })); },
});
/** Hilos: de todos los colores que hay y de dos que no. */
const hilos = () => local({
  ...BASE, w: 202, wall: '#f8e0a0', seed: 33560, name: 'HILOS', board: { bg: '#2f7a8a', fg: '#ffffff', edge: '#ffcf3a', cap: 13, lit: BLANCO }, stripes: ['#4a9aaa', '#fffbe8'], front: '#1c4f5a', back: '#fff8ee', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, col, i) => [...[0, 14].map((d) => pieza(rect(x - 6.4, u + d, x + 6.4, u + d + 2.6, 1), '#c8844a', 15)), { d: rect(x - 5, u + 2, x + 5, u + 15, 0.8), color: (a, y) => mixColor(hex(col), hex('#ffffff'), mod(y + a * 0.2, 2.2) < 0.7 ? 0.42 : 0), tall: 12, bevel: 3, skin: 0.1, cast: 3, shine: 0.4 }];
    return adentro([0, 1, 2].flatMap((q) => [0, 1, 2, 3, 4].map((k) => uno(X(0.09 + k * 0.205), u0 + 3 + q * 22.4, VIVOS[(k * 3 + q * 2) % 8], q * 5 + k))), [0, 1, 2].map((q) => c.board(x0, x1, u0 + 3 + q * 22.4, '#a8683a'))); },
});
/** Panchos: con todo. */
const panchos = () => local({
  ...BASE, w: 208, wall: '#ffd878', seed: 33600, name: 'PANCHOS', board: { bg: '#d8432f', fg: '#ffffff', edge: '#ffcf3a', cap: 12, lit: BLANCO }, stripes: ['#e8583f', '#fff8e0'], front: '#8a2418', back: '#fff8ea',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, L, s, i) => [pieza(curva(Array.from({ length: 9 }, (_, k) => [x - L + (k * L) / 4, u + (11 + (k % 2 ? 2.4 : -2.4)) * s]), 1.2 * s), i % 2 ? '#e8432f' : '#ffcf3a', 20), liso(rod(x - L - 3 * s, u + 10 * s, x + L + 3 * s, u + 10 * s, 5 * s), '#c8563a', 16, 33601 + i, { bevel: 4 * s, shine: 0.8, cast: 2 }), liso(rod(x - L, u + 5 * s, x + L, u + 5 * s, 6 * s), '#eab066', 18, 33611 + i, { bevel: 5 * s, cast: 3 }), liso(rod(x - L, u + 12 * s, x + L, u + 12 * s, 6 * s), '#d89a50', 11, 33621 + i, { bevel: 5 * s, cast: 3 })];
    return adentro(uno(X(0.5), u0 + 6, (x1 - x0) * 0.3, 1.5, 0), uno(X(0.26), u0 + 41, (x1 - x0) * 0.13, 0.94, 1), uno(X(0.74), u0 + 41, (x1 - x0) * 0.13, 0.94, 2), c.board(x0, x1, u0 + 39, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});

// ================================================================== paredones

/** La siesta de la cuadra: el gato, el perro, el gallo y la vecina, todos abajo de la misma frazada. */
function paredonSiesta() {
  const W = 268;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 33641 + i));
  const ojos = (x, u, i) => [-6, 6].map((d) => P(curva([[x + d - 3, u + 1], [x + d, u - 1], [x + d + 3, u + 1]], 0.8), NEGRO, i));
  return casa(W, '#c0c8f0', top, [
    // La frazada, de punta a punta, y las cabezas en la almohada.
    ...Array.from({ length: 10 }, (_, k) => P(blob(18 + k * 27, 14, 4.4), VIVOS[k % 8], k)), P(rect(8, -3, W - 8, 27, 8), '#5a7ac8', 11), P(rect(8, 24, W - 8, 33, 4), '#fffdf4', 12),
    ojos(46, 48, 13), P(blob(46, 43, 2, 1.4), '#e8567a', 13), P(blob(46, 46, 15, 13), '#ff9a3a', 14), ...[-1, 1].map((d) => P(pts([46 + d * 14, 50], [46 + d * 4, 58], [46 + d * 13, 66]), '#e87a20', 15)),
    ojos(106, 48, 16), P(blob(106, 42, 4, 3), NEGRO, 16), P(blob(106, 46, 15, 14), '#c89060', 17), ...[-1, 1].map((d) => P(blob(106 + d * 15, 47, 5, 11), '#8a5a34', 18)),
    ojos(166, 50, 19), P(blob(166, 40, 4, 2), '#c8323a', 19), P(blob(166, 47, 13, 14), '#f8c8a0', 20), ...[-14, -5, 5, 14].map((d) => P(blob(166 + d, 60, 6, 5), '#ff9ad0', 21)), P(blob(166, 52, 18, 14), '#b8b0b8', 22),
    ojos(226, 50, 23), P(pts([222, 45], [230, 45], [226, 38]), '#ffb02a', 23), P(blob(226, 48, 12, 14), '#fffaf0', 24), ...[-7, 0, 7].map((d) => P(blob(226 + d, 63, 4.6, 6), '#e8432f', 25)),
    P(rect(18, 28, W - 18, 58, 12), '#ffe4ec', 26), ...zetas(118, 70, '#ffffff', 1).map((z, k) => firme({ ...z, tall: 0.6, k })), P(blob(30, 80, 8), '#ffe08a', 27), P(f.star(214, 82, 5), '#ffe08a', 28), P(f.star(72, 80, 4), '#ffe08a', 29),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 33661, { cast: 4 }), wall(0, W, top, '#7a8ad8', { seed: 33663, rough: 0.8 }),
  ]);
}
/** Las ovejas que saltan la tranquera, de a una. */
function paredonOvejas() {
  const W = 264;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 33671 + i));
  const una = (x, u, giro, i) => { const Q = (a, b) => [x + a * Math.cos(giro) - b * Math.sin(giro), u + a * Math.sin(giro) + b * Math.cos(giro)]; return [P(blob(...Q(19, 5), 1.1), BLANCO, i), P(blob(...Q(18, 3), 6, 7), '#4a3a48', i), P(join(3, blob(...Q(0, 0), 13, 10), ...[0, 1, 2, 3, 4, 5, 6].map((k) => blob(...Q(13 * Math.cos((k * TAU) / 7), 9 * Math.sin((k * TAU) / 7)), 6))), '#fffaf0', i), ...[-9, -3, 5, 10].map((d) => P(rod(...Q(d, -6), ...Q(d + (giro ? 3 : 0), -18), 1.7), '#4a3a48', i))]; };
  return casa(W, '#a8d8ec', top, [
    una(42, 32, 0, 0), una(100, 62, 0.5, 1), una(168, 64, -0.3, 2), una(222, 32, 0, 3),
    // La tranquera, el pasto y el sol.
    ...[118, 150].map((x) => P(rect(x - 2.6, 6, x + 2.6, 44, 1), '#a8683a', 5)), ...[16, 26, 36].map((u) => P(rect(112, u, 156, u + 4, 1), '#c8844a', 6)), ...Array.from({ length: 14 }, (_, k) => P(pts([k * 20 + 2, 10], [k * 20 + 10, 10], [k * 20 + 6, 19]), '#4f9a3a', 7)), P(rect(0, -3, W, 13, 0), '#6ab84a', 8),
    P(texto1('1', 26, 84), '#fff0a0', 9), P(texto1('2', 80, 88), '#fff0a0', 9), P(texto1('3', 206, 82), '#fff0a0', 9),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 33691, { cast: 4 }), wall(0, W, top, '#5a9ad8', { seed: 33693, rough: 0.8 }),
  ]);
}
/** Un número pintado a mano. */
function texto1(n, x, u) {
  const P = { 1: [[x - 3, u - 1], [x, u + 4], [x, u - 8]], 2: [[x - 4, u + 2], [x - 1, u + 5], [x + 4, u + 2], [x - 4, u - 8], [x + 5, u - 8]], 3: [[x - 4, u + 4], [x + 3, u + 4], [x - 1, u - 1], [x + 4, u - 5], [x - 1, u - 9], [x - 5, u - 6]] };
  return curva(P[n], 1.5);
}
/** El paredón de la madreselva, con lugar para una cartelera. */
function paredonMadreselva() {
  const W = 208;
  return casa(W, '#e8d0b0', 100, [
    ...[[12, 33701], [196, 33703]].map(([x, s]) => copa(x, 20, 18, 38, s, { size: 4, flowers: ['#fff3a0', '#ffd0a0'], blooms: 14 })), copa(54, 102, 46, 8, 33705, { size: 3, flowers: ['#fff3a0', '#ffb87a'], blooms: 20 }), copa(152, 102, 46, 8, 33707, { size: 3, flowers: ['#fff3a0', '#ffb87a'], blooms: 20 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 33709, cast: 4 }),
    { ...plinth(0, W, 8, '#7a6a5a', { seed: 33711 }), soft: true }, brickWall(0, W, 100, { seed: 33713, colors: ['#c87a5a', '#d88a68', '#b86a4a'], mortar: '#f4e0c8' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Mate cocido, en jarrito enlozado. */
const esquinaMateCocido = () => esquina({
  side: 'left', wall: '#b8dcb0', trim: '#fffdf4', front: '#2f5a3a', name: 'MATE COCIDO', board: { bg: '#3f7a4a', fg: '#ffffff', edge: '#ffe08a', cap: 9.4, lit: BLANCO }, stripes: ['#5a9a62', '#fff8f4'], back: '#fffaf0', lit: '#ffe0a0', seed: 33730,
  above: [f.cornice(0, 196, 121, '#fffdf4', { seed: 33731 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const jarro = (x, u, s, col, i) => [...[0, 1].map((k) => pieza(blob(x - 3 * s + k * 6 * s, u + (32 + k * 6) * s, 3 * s, 4 * s), '#ffffff', 8)), pieza(blob(x, u + 25 * s, 10 * s, 2.4 * s), '#7a9a3a', 16), pieza(rect(x - 11.4 * s, u + 23 * s, x + 11.4 * s, u + 25.4 * s, 1), '#24407a', 18), liso(rect(x - 11 * s, u, x + 11 * s, u + 25 * s, 3 * s), col, 13, 33733 + i, { bevel: 5 * s, cast: 4, shine: 0.8 }), { d: ring(blob(x + 13 * s, u + 13 * s, 7 * s, 8 * s), blob(x + 13 * s, u + 13 * s, 4 * s, 5 * s)), color: hex(col), tall: 11, bevel: 1.6, cast: 3 }];
    return adentro(jarro(X(0.5) - 3, u0 + 4, 1.24, '#ffffff', 0), jarro(X(0.16), u0 + 4, 0.96, '#8ad0f0', 1), jarro(X(0.82), u0 + 4, 0.96, '#ffcf3a', 2), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Bizcochitos, por kilo o por puñado. */
const esquinaBizcochitos = () => esquina({
  side: 'right', wall: '#f8d0a0', trim: '#ffffff', front: '#6a3a24', name: 'BIZCOCHITOS', board: { bg: '#a8562a', fg: '#ffffff', edge: '#ffe9a0', cap: 9.4, lit: BLANCO }, stripes: ['#c8743a', '#ffffff'], back: '#fffaf0', lit: '#ffe9b0', seed: 33790,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 33791, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, r, i) => [...[[-0.4, 0.2], [0.3, 0.36], [0, -0.34], [0.44, -0.2]].map(([a, b]) => pieza(blob(x + a * r, u + b * r, r * 0.13), '#a8682a', 18)), liso(blob(x, u, r, r * 0.86), i % 3 ? '#eab860' : '#f4cc80', 13 + (i % 3), 33793 + i, { bevel: r * 0.4, cast: 3 })];
    const fuente = (m, u, n) => [...Array.from({ length: n }, (_, k) => uno(m - (n - 1) * 5 + k * 10, u + 5, 6.4, k)), ...Array.from({ length: n - 1 }, (_, k) => uno(m - (n - 2) * 5 + k * 10, u + 13, 6.4, k + 5)), ...Array.from({ length: n - 2 }, (_, k) => uno(m - (n - 3) * 5 + k * 10, u + 21, 6.4, k + 9))];
    return adentro(fuente(X(0.5), u0 + 37, 5), fuente(X(0.24), u0 + 4, 4), fuente(X(0.76), u0 + 4, 4), c.board(x0, x1, u0 + 36, '#c98d4e'), c.board(x0, x1, u0 + 3, '#c98d4e')); },
});

export const PUEYRREDON = {
  'casa-ovillo': ovillo,
  'casa-oveja': oveja,
  'casa-cama': cama,
  'casa-luna': luna,
  'casa-maquina-coser': maquina,
  'casa-pulover': pulover,
  'casa-mate': mate,
  'club-metegol': clubMetegol,
  pijamas,
  mates,
  despertadores,
  metegoles,
  plumeros,
  hilos,
  panchos,
  'paredon-siesta': paredonSiesta,
  'paredon-ovejas': paredonOvejas,
  'paredon-madreselva': paredonMadreselva,
  'esquina-mate-cocido': esquinaMateCocido,
  'esquina-bizcochitos': esquinaBizcochitos,
};
