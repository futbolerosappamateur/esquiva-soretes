// Las casas de Villa Urquiza: el bandoneón, el perro salchicha, el cucurucho, la de ajedrez, el zapallo, el barquito de papel, la
// gallina y el club de la pista; los negocios de vereda ancha, los murales y las dos esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni edificios copiados.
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
const GUSTOS = ['#ffb0c8', '#8a5434', '#fff0c0', '#a8e0a0', '#ff8a6a', '#c8a0e8', '#8ad0f0'];
/** Un ojo contento. */
const ojo = (x, u, r, tall) => [pieza(blob(x + r * 0.3, u + r * 0.36, r * 0.24), BLANCO, tall + 4), pieza(blob(x + r * 0.16, u, r * 0.62), NEGRO, tall + 2, { shine: 0.9 }), pieza(blob(x, u, r), BLANCO, tall)];
/** Los rombos del barquillo. */
const barquillo = (x, y) => { const a = (((x + y) / 9) % 1 + 1) % 1; const b = (((x - y) / 9) % 1 + 1) % 1; return hex(a < 0.16 || b < 0.16 ? '#c07a34' : '#eab466'); };

// ================================================================== casas

/** El bandoneón: cuando abren todas las ventanas, suena. */
function bandoneon() {
  const W = 384;
  const m = 192;
  const caja = (d) => [
    ...Array.from({ length: 12 }, (_, k) => pieza(blob(m + d * (126 + (k % 3) * 13), 92 - Math.floor(k / 3) * 7, 2.6), BLANCO, 25, { shine: 0.8 })), ...[84, 178].map((k) => pieza(rod(m + d * (k + 6), 12, m + d * (k + 6), 108, 1.3), ORO, 23, { shine: 0.8 })),
    alto(windowAt(m + d * 139, 22, 40, 34, { trim: ORO, frame: '#6a2a24', arch: 9, seed: 31001 + d }), 17), liso(rect(Math.min(m + d * 82, m + d * 188), 4, Math.max(m + d * 82, m + d * 188), 116, 6), '#7a2f2a', 14, 31005 + d, { bevel: 5, cast: 8, shine: 0.6 }),
  ];
  return casa(W, '#a8d8ec', 118, [
    alto(door(m, 44, 52, '#e8432f', { leaves: 2, rise: 16, trim: ORO, seed: 31009 }), 16),
    caja(1), caja(-1),
    // El fuelle, plegado y con sus puntitas doradas.
    ...Array.from({ length: 11 }, (_, k) => { const x = m - 80 + k * 16; const u = 104 + 9 * Math.sin((k / 10) * Math.PI); return [pieza(pts([x - 4, u - 7], [x + 4, u - 7], [x, u]), ORO, 13, { shine: 0.7 }), liso(rect(x - 7.6, 6, x + 7.6, u, 3), k % 2 ? '#e8d0a0' : '#c8505a', 8 + (k % 2) * 2, 31011 + k, { bevel: 5, cast: 5 })]; }),
    plinth(0, W, 8, '#8a6a5a', { seed: 31031 }), cielo(W, 31033),
  ], { lamps: [{ x: m - 139, up: 40, r: 32, k: 0.8 }, { x: m + 139, up: 40, r: 32, k: 0.8 }, { x: m, up: 52, r: 36, k: 0.7 }] });
}

/** El salchicha: se tarda media cuadra en acariciarlo entero. */
function salchicha() {
  const W = 392;
  const pelo = '#b8683a';
  return casa(W, '#a8d8ec', 112, [
    // La cabeza, a la derecha, con la oreja caída.
    ojo(338, 88, 6, 30), pieza(blob(384, 70, 7), NEGRO, 32, { shine: 1 }), pieza(curva([[358, 60], [368, 56], [378, 59]], 1.3), '#5a2a1a', 28), pieza(blob(352, 68, 6, 4), '#ff9a8a', 27), liso(blob(314, 74, 13, 25), '#7a3f22', 28, 31041, { bevel: 6, cast: 6 }), liso(join(9, blob(332, 82, 27, 25), blob(364, 70, 22, 13)), '#c87a48', 22, 31043, { bevel: 9, cast: 7 }),
    // El collar, con la chapita.
    pieza(blob(300, 38, 6), ORO, 30, { shine: 0.9 }), liso(rod(292, 86, 306, 44, 4.4), '#e8432f', 26, 31045, { bevel: 2.4, cast: 4 }),
    alto(door(180, 42, 50, '#3f8fc0', { rise: 15, trim: CREMA, seed: 31047 }), 20), [92, 244].map((x, i) => alto(windowAt(x, 32, 38, 28, { trim: CREMA, frame: '#3f6a9a', arch: 8, seed: 31049 + i }), 20)),
    // El lomo y las patas cortísimas.
    ...[60, 128, 226, 284].map((x, i) => [...[-5, 0, 5].map((d) => pieza(rod(x + 4 + d, 2, x + 4 + d, 6, 0.8), '#5a2a1a', 25)), liso(join(4, rect(x - 11, -4, x + 11, 26, 6), blob(x + 4, 5, 15, 8)), '#a85a30', 21, 31053 + i, { bevel: 6, cast: 5 })]), liso(join(12, rect(38, 20, 296, 84, 30), rod(286, 58, 318, 80, 16)), pelo, 12, 31059, { bevel: 18, cast: 9 }), liso(curva([[46, 66], [22, 82], [14, 108]], 6), '#a85a30', 10, 31061, { bevel: 4, cast: 4 }),
    copa(20, 2, 24, 12, 31063, { flowers: ['#ffcf3a', BLANCO], blooms: 7 }), copa(364, 2, 34, 13, 31065, { flowers: ['#e8567a', BLANCO], blooms: 9 }), ...[[80, 116, 15], [200, 120, 18]].map(([x, u, r], i) => liso(join(5, blob(x, u, r, r * 0.5), blob(x + r, u - 2, r * 0.7, r * 0.4)), BLANCO, 3, 31067 + i, { bevel: 4, cast: 2 })), cielo(W, 31069),
  ], { lamps: [{ x: 92, up: 46, r: 32, k: 0.8 }, { x: 244, up: 46, r: 32, k: 0.8 }, { x: 180, up: 50, r: 34, k: 0.7 }] });
}

/** El cucurucho: se cayó de punta en 1930 y nadie lo levantó. */
function cucurucho() {
  const W = 344;
  const m = 172;
  return casa(W, '#ffd8e4', 80, [
    // Las bochas, la cereza y el chorreado.
    pieza(curva([[m + 2, 125], [m + 8, 130], [m + 16, 131]], 1), '#4f8a3a', 28), liso(blob(m, 122, 7.6), '#e8283a', 27, 31081, { bevel: 4, shine: 1, cast: 4 }),
    ...Array.from({ length: 20 }, (_, k) => pieza(rod(...polar(m - 44 + ((k * 37) % 90), 87 + ((k * k * 7 + k * 5) % 23), 2.6, k * 1.7), ...polar(m - 44 + ((k * 37) % 90), 87 + ((k * k * 7 + k * 5) % 23), -2.6, k * 1.7), 1.1), VIVOS[k % 8], 25)),
    liso(join(6, blob(m, 98, 34, 22), ...[-24, -8, 10, 26].map((d, i) => rod(m + d, 88, m + d, 78 - (i % 2) * 5, 5))), GUSTOS[2], 21, 31083, { bevel: 11, cast: 7, shine: 0.5 }), liso(join(8, blob(m - 34, 84, 34, 22), ...[-58, -42, -24].map((d, i) => rod(m + d, 76, m + d, 64 - (i % 2) * 6, 5))), GUSTOS[0], 17, 31085, { bevel: 11, cast: 7, shine: 0.5 }), liso(join(8, blob(m + 34, 84, 34, 22), ...[58, 42, 24].map((d, i) => rod(m + d, 76, m + d, 64 - (i % 2) * 6, 5))), GUSTOS[1], 16, 31087, { bevel: 11, cast: 7, shine: 0.5 }),
    alto(door(m, 38, 48, '#e8567a', { rise: 14, trim: BLANCO, seed: 31089 }), 15), { d: pts([m - 66, 72], [m + 66, 72], [m + 34, -6], [m - 34, -6]), color: barquillo, tall: 11, bevel: 6, skin: 0.4, cast: 8 },
    [42, W - 42].map((x, i) => [windowAt(x, 22, 42, 32, { trim: BLANCO, frame: '#c8507a', arch: 9, seed: 31091 + i }), flowerBox(x, 12, 48, 31093 + i, { flowers: ['#e8567a', BLANCO] })]),
    molding(0, W, [[72, 80, 4]], BLANCO, { seed: 31095, cast: 5 }), plinth(0, W, 9, '#c88a9a', { seed: 31097 }), wall(0, W, 78, '#ffe4ec', { seed: 31099, damp: 0.1 }), copa(30, 84, 32, 9, 31101), copa(W - 30, 84, 32, 9, 31103), cielo(W, 31105),
  ], { lamps: [{ x: 42, up: 40, r: 32, k: 0.7 }, { x: W - 42, up: 40, r: 32, k: 0.7 }, { x: m, up: 48, r: 32, k: 0.7 }] });
}

/** La de ajedrez: la partida empezó en 1948 y le toca mover a la vecina. */
function ajedrez() {
  const W = 376;
  const torre = (x, color, i) => [
    alto(windowAt(x, 44, 26, 30, { trim: i ? '#fff3d4' : ORO, frame: '#5a3a24', arch: 10, seed: 31121 + i }), 20), liso(rect(x - 34, 86, x + 34, 94, 2), color, 21, 31123 + i, { bevel: 3, cast: 5 }), ...[-26, 0, 26].map((d) => liso(rect(x + d - 8, 92, x + d + 8, 112, 2), color, 19, 31125 + i * 3 + d, { bevel: 3, cast: 5 })), liso(pts([x - 26, 88], [x + 26, 88], [x + 31, 14], [x - 31, 14]), color, 14, 31131 + i, { bevel: 8, cast: 8, shine: 0.5 }), liso(rect(x - 40, -4, x + 40, 16, 5), color, 20, 31133 + i, { bevel: 5, cast: 5 }),
  ];
  const m = 188;
  return casa(W, '#c8e0c0', 90, [
    torre(52, '#fff0d0', 0), torre(W - 52, '#4a3448', 1),
    // El peón y el caballo del techo.
    liso(join(3, blob(m - 34, 118, 8), pts([m - 40, 112], [m - 28, 112], [m - 23, 94], [m - 45, 94]), rect(m - 47, 88, m - 21, 95, 2)), '#fff0d0', 10, 31135, { bevel: 4, cast: 5 }), pieza(blob(m + 32, 117, 1.8), BLANCO, 14), liso(join(3, blob(m + 34, 114, 9, 8), blob(m + 23, 109, 8, 5), pts([m + 32, 118], [m + 44, 116], [m + 46, 94], [m + 24, 94]), pts([m + 34, 120], [m + 42, 120], [m + 40, 130]), rect(m + 21, 88, m + 49, 95, 2)), '#4a3448', 10, 31137, { bevel: 4, cast: 5 }),
    door(m, 44, 52, '#e8432f', { rise: 15, trim: CREMA, seed: 31139 }), wallLamp(m - 36, 46, -1), wallLamp(m + 36, 46, 1),
    molding(0, W, [[80, 90, 4.4]], CREMA, { seed: 31141, cast: 5 }), plinth(0, W, 9, '#6a5a4a', { seed: 31143 }),
    // El damero de la pared.
    { ...wall(0, W, 88, '#fff3d4', { seed: 31145, damp: 0.1 }), color: (x, y) => mixColor(hex('#7ab08a'), hex('#fff6dc'), (Math.floor(x / 17) + Math.floor((H - y) / 17)) % 2 ? 1 : 0.1) }, cielo(W, 31147),
  ], { lamps: [{ x: m - 36, up: 48, r: 28, k: 0.9 }, { x: m + 36, up: 48, r: 28, k: 0.9 }, { x: 52, up: 58, r: 28, k: 0.7 }, { x: W - 52, up: 58, r: 28, k: 0.7 }] });
}

/** El zapallo: en otoño dan sopa a toda la cuadra. */
function zapallo() {
  const W = 344;
  const m = 172;
  const gajo = (d, rx, tall, color, i) => liso(blob(m + d, 52, rx, 62), color, tall, 31161 + i, { bevel: 15, cast: 6, shine: 0.3 });
  return casa(W, '#a8d8ec', 116, [
    // El cabo y los zarcillos.
    liso(curva([[m, 108], [m - 2, 120], [m + 12, 129]], 6), '#5a8a3a', 25, 31151, { bevel: 4, cast: 5 }), pieza(curva([[m + 10, 114], [m + 30, 122], [m + 42, 114], [m + 34, 108], [m + 28, 114]], 1.3), '#6aa84a', 22), liso(join(2, blob(m - 26, 114, 17, 8), blob(m - 38, 109, 10, 7)), '#5aa84a', 23, 31153, { bevel: 4, cast: 4 }),
    alto(door(m, 42, 50, '#5a8a3a', { rise: 18, trim: '#ffe9a0', seed: 31155 }), 26), [-66, 66].map((d, i) => alto(windowAt(m + d, 34, 34, 34, { trim: '#ffe9a0', frame: '#7a4a1a', arch: 14, seed: 31157 + i }), 24)),
    gajo(0, 34, 18, '#ff9a3a', 0), gajo(-42, 34, 16, '#f58a2a', 1), gajo(42, 34, 16, '#f58a2a', 2), gajo(-80, 34, 13, '#e87a20', 3), gajo(80, 34, 13, '#e87a20', 4), gajo(-108, 24, 9, '#d86a18', 5), gajo(108, 24, 9, '#d86a18', 6),
    // Los zapallitos de la vereda.
    ...[[24, 11, '#ffb04a'], [W - 26, 13, '#ff9a3a']].flatMap(([x, r, col], i) => [pieza(rod(x, r * 1.6, x + 3, r * 1.6 + 6, 1.8), '#5a8a3a', 22), ...[-0.5, 0.5, 0].map((d, k) => liso(blob(x + d * r, r * 0.8, r * 0.66, r * 0.84), col, 17 + k, 31171 + i * 3 + k, { bevel: 4, cast: 4 }))]),
    copa(30, 14, 34, 20, 31181, { flowers: ['#ffcf3a'], blooms: 8 }), copa(W - 30, 14, 34, 20, 31183, { flowers: ['#ffcf3a'], blooms: 8 }), copa(20, 92, 30, 12, 31185), copa(W - 20, 96, 30, 12, 31187), cielo(W, 31189),
  ], { lamps: [{ x: m - 66, up: 52, r: 32, k: 0.9 }, { x: m + 66, up: 52, r: 32, k: 0.9 }, { x: m, up: 50, r: 34, k: 0.6 }] });
}

/** El barquito de papel: se hizo con el diario del domingo. */
function barquito() {
  const W = 380;
  const m = 190;
  const diario = (x, y) => { const u = H - y; const l = Math.floor(u / 4.4); return hex(((u / 4.4) % 1 + 1) % 1 < 0.42 && (((Math.floor(x / 5) * 7 + l * 13) % 9) + 9) % 9 > 1 && (((x / 46) % 1) + 1) % 1 > 0.08 ? '#c8ccd8' : '#fdfdf8'); };
  return casa(W, '#a8d8ec', 118, [
    // La vela: el triángulo, con la banderita.
    pieza(pts([m, 131], [m + 18, 127], [m, 122]), '#e8432f', 20), pieza(rod(m, 112, m, 131, 1.1), MADERA, 19), ojoDeBuey(m, 80, 10, '#e8432f', 31201, 18), pieza(rod(m, 114, m, 60, 0.6), '#a8b0c4', 17), { d: pts([m - 62, 58], [m, 118], [m + 62, 58]), color: diario, tall: 10, bevel: 3, skin: 0.4, cast: 7 },
    alto(door(m, 44, 46, '#e8432f', { leaves: 2, rise: 12, trim: BLANCO, seed: 31203 }), 20), [-92, 92].map((d, i) => alto(windowAt(m + d, 24, 40, 28, { trim: '#e8432f', frame: '#3f6a9a', seed: 31205 + i }), 20)),
    // El casco, con las dos puntas dobladas.
    { d: pts([m - 146, 66], [m - 60, 60], [m - 84, 34]), color: hex('#e4e8f0'), tall: 17, bevel: 2, skin: 0.4, cast: 5 }, { d: pts([m + 146, 66], [m + 60, 60], [m + 84, 34]), color: hex('#d8dce8'), tall: 17, bevel: 2, skin: 0.4, cast: 5 }, { d: pts([m - 150, 68], [m - 60, 58], [m + 60, 58], [m + 150, 68], [m + 106, 0], [m - 106, 0]), color: diario, tall: 13, bevel: 3, skin: 0.4, cast: 8 },
    // El charco, con sus olitas.
    ...Array.from({ length: 13 }, (_, k) => liso(blob(k * 32, 4 + (k % 2) * 2, 21, 9), k % 2 ? '#4a9ad8' : '#6ab8ec', 22 + (k % 2), 31211 + k, { bevel: 4, cast: 3, shine: 0.7 })), copa(16, 14, 24, 22, 31231), copa(W - 16, 14, 24, 22, 31233), cielo(W, 31235),
  ], { lamps: [{ x: m - 92, up: 38, r: 32, k: 0.8 }, { x: m + 92, up: 38, r: 32, k: 0.8 }, { x: m, up: 80, r: 26, k: 0.8 }] });
}

/** La gallina: empolla la casa desde hace tres generaciones. */
function gallina() {
  const W = 348;
  const m = 160;
  return casa(W, '#a8d8ec', 118, [
    // La cresta, el pico y la barba.
    ojo(262, 98, 5, 28), pieza(pts([276, 100], [296, 92], [276, 86]), '#ffb02a', 27, { bevel: 2 }), liso(join(1, blob(274, 80, 5, 8), blob(268, 78, 4, 7)), '#e8432f', 25, 31241, { bevel: 2.4 }), liso(join(1, blob(244, 122, 7, 8), blob(256, 125, 7, 8), blob(268, 121, 6, 7)), '#e8432f', 18, 31243, { bevel: 3, cast: 4 }), liso(join(12, blob(258, 98, 20, 21), rod(252, 92, 232, 56, 22)), '#fffaf0', 20, 31245, { bevel: 9, cast: 6 }),
    // El ala y las plumas de la cola.
    alto(door(m, 42, 50, '#e8432f', { rise: 16, trim: '#ffcf3a', seed: 31247 }), 24), ojoDeBuey(m - 56, 50, 12, '#ffcf3a', 31249, 24),
    ...[[46, 100, 0.2], [36, 84, 0], [40, 66, -0.3]].map(([x, u], i) => liso(join(4, blob(x, u, 25, 10), rod(x + 10, u, 92, 56, 9)), ['#f0dcc0', '#fff4e0', '#f0dcc0'][i], 9 + i, 31251 + i, { bevel: 5, cast: 5 })), ...Array.from({ length: 13 }, (_, k) => pieza(curva([[76 + (k % 7) * 27 - 5, 80 - Math.floor(k / 7) * 58], [76 + (k % 7) * 27, 76 - Math.floor(k / 7) * 58], [76 + (k % 7) * 27 + 5, 80 - Math.floor(k / 7) * 58]], 1.1), '#e8d0a8', 19)), liso(join(6, blob(m, 46, 106, 52)), '#fffaf0', 13, 31255, { bevel: 18, cast: 9 }),
    // El nido y los pollitos.
    ...Array.from({ length: 34 }, (_, k) => pieza(rod(26 + k * 8.2, 5 + (k % 3) * 4, 40 + k * 8.2, 11 - (k % 3) * 3, 1.6), ['#e8c060', '#d8a840', '#f4d480'][k % 3], 22 + (k % 2))), liso(rect(28, -4, 300, 16, 8), '#d8a840', 18, 31257, { bevel: 5, cast: 6 }), ...[306, 330].flatMap((x, i) => [pieza(pts([x + 7, 18], [x + 13, 15.6], [x + 7, 13.6]), '#ff8a2a', 26), pieza(blob(x + 3, 18, 1.4), NEGRO, 27), liso(join(2, blob(x, 9, 9, 8), blob(x + 2, 17, 6.4)), '#ffd84a', 22, 31259 + i, { bevel: 4, cast: 4 })]),
    copa(8, 4, 24, 16, 31263, { flowers: ['#e8567a', BLANCO], blooms: 8 }), copa(334, 30, 24, 18, 31265), cielo(W, 31267),
  ], { lamps: [{ x: m - 56, up: 50, r: 28, k: 0.9 }, { x: m, up: 50, r: 34, k: 0.6 }] });
}

/** El club de la pista: de día se juega al básquet y de noche se baila. */
function clubPista() {
  const W = 388;
  const m = 194;
  return casa(W, '#4a8ac0', 104, [
    // El cartel, con el zapato de baile y la pelota.
    texto('CLUB LA PISTA', 13, m, 91, BLANCO, 24), liso(rect(m - 84, 80, m + 84, 102, 4), '#c8323a', 19, 31281, { bevel: 3, cast: 6 }),
    ...[0, 1, 2].map((k) => pieza(k ? curva([[m + 104 - 10, 110 + (k - 1.5) * 12], [m + 104, 110 + (k - 1.5) * 5], [m + 104 + 10, 110 + (k - 1.5) * 12]], 0.9) : rod(m + 104, 97, m + 104, 123, 0.9), '#6a2f1a', 22)), liso(blob(m + 104, 110, 14), '#f08a3a', 17, 31283, { bevel: 7, cast: 5 }),
    pieza(rod(m - 131, 105, m - 128, 120, 1.7), '#a8242f', 18), liso(join(5, blob(m - 127, 122, 7, 5), rod(m - 124, 119, m - 110, 110, 4.6), blob(m - 101, 108, 12, 4.8)), '#e8283a', 19, 31285, { bevel: 3, cast: 5, shine: 1 }),
    door(m, 62, 56, '#c8323a', { leaves: 2, rise: 8, trim: BLANCO, seed: 31287 }), wallLamp(m - 46, 50, -1), wallLamp(m + 46, 50, 1), [44, W - 44].map((x, i) => windowAt(x, 28, 50, 32, { trim: BLANCO, frame: '#24507a', bars: 'recta', seed: 31289 + i })), lamparitas(4, W - 4, 74, 31291),
    molding(0, W, [[96, 104, 4.4]], BLANCO, { seed: 31293, cast: 5 }), { ...wall(0, W, 24, '#c8323a', { seed: 31295, damp: 0.2 }), tall: 2 }, wall(0, W, 102, '#5a9ad0', { seed: 31297, damp: 0.1 }), cielo(W, 31299),
  ], { lamps: [{ x: m - 46, up: 52, r: 30, k: 0.9 }, { x: m + 46, up: 52, r: 30, k: 0.9 }, { x: 44, up: 44, r: 32, k: 0.6 }, { x: W - 44, up: 44, r: 32, k: 0.6 }, { x: m, up: 90, r: 60, k: 0.5 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);

/** Cucuruchos: de uno, de dos o de los que aguantes. */
const cucuruchos = () => local({
  ...BASE, w: 226, wall: '#ffb8cc', seed: 31400, name: 'CUCURUCHOS', board: { bg: '#d8406a', fg: '#ffffff', edge: '#fff0a0', cap: 10.4, lit: BLANCO }, stripes: ['#ff7a9a', '#fffbf4'], front: '#8a2f4a', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, n, i) => [...Array.from({ length: n }, (_, k) => liso(blob(x, u + (24 + k * 10) * s, 8.6 * s, 7.4 * s), GUSTOS[(i * 2 + k) % 7], 16 - k, 31401 + i * 5 + k, { bevel: 4 * s, cast: 2, shine: 0.5 })), { d: pts([x - 7.4 * s, u + 21 * s], [x + 7.4 * s, u + 21 * s], [x, u]), color: barquillo, tall: 12, bevel: 2, skin: 0.2, cast: 3 }];
    return adentro(uno(X(0.5), u0 + 5, 0.92, 4, 0), uno(X(0.27), u0 + 5, 1, 3, 1), uno(X(0.73), u0 + 5, 1, 3, 2), uno(X(0.08), u0 + 5, 0.9, 2, 3), uno(X(0.92), u0 + 5, 0.9, 2, 4), c.board(x0, x1, u0 + 9, '#e8567a', 3)); },
});
/** Rompecabezas: la última pieza se vende aparte. */
const rompecabezas = () => local({
  ...BASE, w: 236, wall: '#a8d8c0', seed: 31430, name: 'ROMPECABEZAS', board: { bg: '#3a5aa0', fg: '#ffffff', edge: '#ffcf3a', cap: 9, lit: BLANCO }, stripes: ['#5a7ac8', '#fff8e4'], front: '#24386a', back: '#f8f4ff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, r, color, i) => liso(join(0.8, rect(x - r, u - r, x + r, u + r, 1), blob(x + r * 1.24, u, r * 0.42), blob(x, u + r * 1.24, r * 0.42)), color, 12 + (i % 3), 31431 + i, { bevel: 2.4, cast: 3, shine: 0.4 });
    return adentro(...[0, 1, 2, 3, 4].flatMap((k) => [0, 1].map((q) => (k === 3 && q === 1 ? [] : una(X(0.5) - 27 + k * 13.2, u0 + 12.4 + q * 13.2, 6.2, VIVOS[(k * 3 + q * 2) % 8], k * 2 + q)))), una(X(0.5) + 13, u0 + 40, 6.2, VIVOS[2], 11), [0.09, 0.91].map((k, i) => [una(X(k), u0 + 36, 6.4, VIVOS[i + 4], 13 + i), liso(rect(X(k) - 13, u0, X(k) + 13, u0 + 24, 1.4), i ? '#e8432f' : '#ffcf3a', 11, 31447 + i, { bevel: 2, cast: 3 }), pieza(rect(X(k) - 9, u0 + 6, X(k) + 9, u0 + 18, 0.6), '#d8f4ff', 14)]), c.board(X(0.22), X(0.78), u0 + 4, '#c98d4e', 2.6)); },
});
/** Pantuflas: para salir a la vereda como en casa. */
const pantuflas = () => local({
  ...BASE, w: 214, wall: '#d8c8f0', seed: 31460, name: 'PANTUFLAS', board: { bg: '#6a4a9a', fg: '#ffffff', edge: '#ffcf3a', cap: 11, lit: BLANCO }, stripes: ['#8a6ac0', '#fff8ea'], front: '#43306a', back: '#fffaf0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, s, color, orejas, i) => [...[-1, 1].map((d) => pieza(blob(x + (8 + d * 2.6) * s, u + 10 * s, 1.1 * s), NEGRO, 18)), pieza(blob(x + 13 * s, u + 7 * s, 1.8 * s, 1.4 * s), '#ff8a9a', 19), ...[-3, 4].map((d, k) => liso(blob(x + (6 + d) * s, u + (orejas ? 18 : 14) * s, 2.4 * s, (orejas ? 6.4 : 3.6) * s), color, 14, 31461 + i * 2 + k, { bevel: 1.4 })), liso(blob(x - 7 * s, u + 7 * s, 7 * s, 3.4 * s), '#6a4a5a', 15, 31475 + i, {}), liso(join(3 * s, blob(x + 6 * s, u + 7 * s, 9.4 * s, 7 * s), blob(x - 6 * s, u + 5 * s, 10 * s, 5 * s)), color, 12, 31481 + i, { bevel: 4 * s, cast: 3 })];
    return adentro([[0.16, 36, '#ffb8cc', 1], [0.5, 36, '#ffcf3a', 0], [0.84, 36, '#8ad0f0', 1], [0.16, 4, '#a8e0a0', 0], [0.5, 4, '#fffaf0', 1], [0.84, 4, '#ff9a6a', 0]].map(([k, u, col, o], i) => una(X(k), u0 + u, 1.1, col, o, i)), c.board(x0, x1, u0 + 36, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Velas: para apagones, cumpleaños y cartas de amor. */
const velas = () => local({
  ...BASE, w: 206, wall: '#f8d8a0', seed: 31500, name: 'VELAS', board: { bg: '#8a3a5a', fg: '#ffffff', edge: '#ffcf3a', cap: 13, lit: BLANCO }, stripes: ['#b0547a', '#fff8ea'], front: '#5a2440', back: '#4a3a5a', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const una = (x, u, h, r, color, i) => [{ d: blob(x, u + h + 6, 1.4, 2.6), color: hex('#fff8d0'), tall: 17, bevel: 1, lit: true }, { d: join(1, blob(x, u + h + 5.4, 3, 4), pts([x - 1.6, u + h + 7], [x + 1.6, u + h + 7], [x, u + h + 13])), color: hex('#ffa82a'), tall: 15, bevel: 1.4, lit: true }, pieza(rod(x, u + h, x, u + h + 3, 0.6), NEGRO, 14), ...[1, 3].map((k) => pieza(rect(x - r, u + (h * k) / 5, x + r, u + (h * k) / 5 + 2, 0.4), '#ffffff', 15, {})), liso(join(1, rect(x - r, u, x + r, u + h, 1.6), rod(x + r * 0.5, u + h, x + r * 0.7, u + h * 0.72, 1.6)), color, 12, 31501 + i, { bevel: 2.6, cast: 3, shine: 0.6 }), liso(blob(x, u, r + 4, 2.6), ORO, 16, 31511 + i, { bevel: 1.4, shine: 0.8 })];
    return adentro([[0.08, 18, 5.4, '#ffb8cc'], [0.24, 28, 6, '#8ad0f0'], [0.42, 22, 6.6, '#ffcf3a'], [0.6, 30, 6, '#ff8a6a'], [0.77, 24, 6.6, '#a8e0a0'], [0.92, 17, 5.4, '#c8a0e8']].map(([k, h, r, col], i) => una(X(k), u0 + 4, h, r, col, i))); },
});
/** Jabones: huelen desde la otra cuadra, por suerte. */
const jabones = () => local({
  ...BASE, w: 216, wall: '#b8e4f0', seed: 31530, name: 'JABONES', board: { bg: '#2f8a9a', fg: '#ffffff', edge: '#ffe9a0', cap: 12, lit: BLANCO }, stripes: ['#4aa8b8', '#fff8ff'], front: '#1f5a66', back: '#fff8fc',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, color, forma, i) => [pieza(forma % 3 === 0 ? f.star(x, u + 9, 4) : forma % 3 === 1 ? join(1, blob(x - 2, u + 10, 2.6), blob(x + 2, u + 10, 2.6), pts([x - 4, u + 9.4], [x + 4, u + 9.4], [x, u + 4.6])) : blob(x, u + 9, 4, 3), BLANCO, 16), liso(rect(x - 12, u, x + 12, u + 17, 6), color, 12, 31531 + i, { bevel: 4, cast: 3, shine: 0.7 })];
    const pompas = [[0.06, 60, 4], [0.2, 66, 3], [0.36, 63, 5], [0.55, 67, 3.4], [0.7, 62, 4.6], [0.9, 65, 4]].map(([k, u, r], i) => [pieza(blob(X(k) - r * 0.3, u0 + u + r * 0.3, r * 0.26), BLANCO, 12), { d: ring(blob(X(k), u0 + u, r), blob(X(k), u0 + u, r - 1)), color: hex(['#8ad8f0', '#ffb0d8', '#c8b0ff'][i % 3]), tall: 9, bevel: 0.6, shine: 1 }]);
    return adentro(pompas, [0.12, 0.37, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 36, GUSTOS[i], i, i)), [0.12, 0.37, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 6, GUSTOS[(i + 4) % 7], i + 1, 4 + i)), c.board(x0, x1, u0 + 36, '#c98d4e'), c.board(x0, x1, u0 + 6, '#c98d4e')); },
});
/** Moños: de gala, de regalo y de milonga. */
const monios = () => local({
  ...BASE, w: 204, wall: '#ffc8a8', seed: 31560, name: 'MOÑOS', board: { bg: '#a82f3a', fg: '#ffffff', edge: '#ffcf3a', cap: 12.4, lit: BLANCO }, stripes: ['#d8505a', '#fff8ea'], front: '#6a1f2a', back: '#fffaf4', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, color, vivo, i) => [liso(rect(x - 3.4 * s, u - 4 * s, x + 3.4 * s, u + 4 * s, 1.6), color, 17, 31561 + i, { bevel: 2, cast: 2 }), ...[-1, 1].flatMap((d) => [...[[8, 3], [12, -3], [8, -3.4], [13, 3.4]].map(([a, b]) => pieza(blob(x + d * a * s, u + b * s, 1.3 * s), vivo, 16)), liso(pts([x + d * 1 * s, u + 2 * s], [x + d * 17 * s, u + 9 * s], [x + d * 17 * s, u - 9 * s], [x + d * 1 * s, u - 2 * s]), color, 13, 31567 + i * 2 + d, { bevel: 4 * s, cast: 3, shine: 0.5 })])];
    return adentro(uno(X(0.5), u0 + 17, 1.45, '#e8432f', '#ffffff', 0), uno(X(0.2), u0 + 41, 0.74, '#3f8fc0', '#ffcf3a', 1), uno(X(0.5), u0 + 41, 0.74, NEGRO, '#ffffff', 2), uno(X(0.8), u0 + 41, 0.74, '#4fae6a', '#fff0a0', 3), uno(X(0.1), u0 + 14, 0.62, '#8a5fc0', '#ffffff', 4), uno(X(0.9), u0 + 14, 0.62, '#ff8a3a', '#ffffff', 5), pieza(rod(x0, u0 + 66, x1, u0 + 66, 1), ORO, 6)); },
});
/** Dominó: el que pierde barre la vereda. */
const domino = () => local({
  ...BASE, w: 210, wall: '#c8e0a0', seed: 31600, name: 'DOMINÓ', board: { bg: '#2f3a4a', fg: '#ffffff', edge: '#ffcf3a', cap: 12, lit: BLANCO }, stripes: ['#4a5a70', '#fffbe8'], front: '#1f2834', back: '#fff4e0',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const P = { 0: [], 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
    const una = (x, u, s, a, b, i) => [...[[a, 23], [b, 8]].flatMap(([n, v]) => P[n].map(([p, q]) => pieza(blob(x + p * 3.8 * s, u + (v + q * 4) * s, 1.7 * s), VIVOS[(n + 7) % 8], 16))), pieza(rect(x - 6 * s, u + 15 * s, x + 6 * s, u + 16.4 * s, 0.3), '#8a8a9a', 15), liso(rect(x - 8.4 * s, u, x + 8.4 * s, u + 31 * s, 2.4), '#fffdf4', 11, 31601 + i, { bevel: 2.6, cast: 4, shine: 0.5 })];
    return adentro([[0.08, 1, 2], [0.29, 6, 3], [0.5, 5, 5], [0.71, 4, 6], [0.92, 3, 1]].map(([k, a, b], i) => una(X(k), u0 + 3, 1.14 + (i === 2 ? 0.24 : 0), a, b, i)), c.board(x0, x1, u0 + 3, '#8a5a34')); },
});

// ================================================================== paredones

/** El helado más largo del mundo, y la fila para probarlo. */
function paredonHelados() {
  const W = 264;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 31641 + i));
  const nene = (x, u, piel, pelo, ropa, i) => [...[-2.6, 2.6].map((d) => P(blob(x + d, u + 21, 1.2), NEGRO, i)), P(blob(x + 1, u + 16.6, 2.6, 1.6), '#c8323a', i), P(blob(x, u + 27, 7.4, 4), pelo, i), P(blob(x, u + 20, 7, 8), piel, i), P(rect(x - 7, u - 4, x + 7, u + 12, 3), ropa, i)];
  return casa(W, '#fff0d0', top, [
    // El cucurucho acostado, con sus bochas en fila.
    ...GUSTOS.map((g, k) => P(blob(92 + k * 23, 66 + 4 * Math.sin(k * 1.1), 15, 14), g, k)), ...[34, 48, 62, 76].map((x) => P(rod(x, 60, x + 7, 72, 0.9), '#c07a34', 9)), P(pts([88, 80], [88, 52], [22, 64]), '#eab466', 8), P(blob(248, 78, 5), '#e8283a', 10),
    nene(60, 16, '#f8c8a0', '#5a3424', '#3f8fc0', 11), nene(104, 13, '#a86a46', '#24202c', '#ffcf3a', 12), nene(150, 17, '#e0a070', '#c8743a', '#4fae6a', 13), nene(196, 13, '#7a4a34', '#1f1618', '#e8567a', 14), P(rect(0, -3, W, 11, 0), '#f08a9a', 15),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 31661, { cast: 4 }), wall(0, W, top, '#a8e0f0', { seed: 31663, rough: 0.8 }),
  ]);
}
/** La pareja de zapatos que baila sola. */
function paredonBailarines() {
  const W = 262;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 31671 + i));
  const zapato = (x, u, d, color, taco, i) => [P(rod(x - d * 15, u + 12, x - d * 15, u, taco), color, i), P(join(2, pts([x - d * 19, u + 24], [x - d * 8, u + 23], [x + d * 8, u + 11], [x + d * 24, u + 8], [x + d * 24, u], [x + d * 6, u], [x - d * 8, u + 9], [x - d * 18, u + 10])), color, i), P(blob(x - d * 9, u + 27, 4, 10), i % 2 ? '#24202c' : '#f8c8a0', i)];
  const nota = (x, u, color, i) => [P(blob(x, u, 5, 4), color, i), P(rod(x + 4, u, x + 4, u + 18, 1.1), color, i), P(rod(x + 4, u + 18, x + 12, u + 13, 1.6), color, i)];
  return casa(W, '#f8c8d8', top, [
    zapato(84, 20, 1, '#e8283a', 1.8, 0), zapato(140, 16, -1, '#2f2a3c', 4, 1), zapato(196, 24, 1, '#2f2a3c', 4, 3), nota(34, 60, '#8a5fc0', 4), nota(116, 68, '#3f8fc0', 5), nota(222, 62, '#e8432f', 6), ...[60, 88, 160, 186].map((x, k) => P(f.star(x, 78 - (k % 2) * 8, 5), '#ffcf3a', 7)), P(rect(0, -3, W, 14, 0), '#c88a5a', 9), ...Array.from({ length: 11 }, (_, k) => P(rect(k * 25, -3, k * 25 + 1.6, 14, 0), '#a86a40', 10)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 31691, { cast: 4 }), wall(0, W, top, '#ffdca8', { seed: 31693, rough: 0.8 }),
  ]);
}
/** El paredón de la santa rita, con lugar para una cartelera. */
function paredonSantaRita() {
  const W = 208;
  return casa(W, '#e0c0a0', 100, [
    ...[[12, 31701], [196, 31703]].map(([x, s]) => copa(x, 20, 18, 38, s, { size: 4, flowers: ['#d83a9a', '#f07ac8'], blooms: 14 })), copa(54, 102, 46, 8, 31705, { size: 3, flowers: ['#d83a9a', '#ff9ad8'], blooms: 20 }), copa(152, 102, 46, 8, 31707, { size: 3, flowers: ['#d83a9a', '#ff9ad8'], blooms: 20 }), molding(0, W, [[94, 100, 3]], CREMA, { seed: 31709, cast: 4 }),
    { ...plinth(0, W, 8, '#8a6a4a', { seed: 31711 }), soft: true }, brickWall(0, W, 100, { seed: 31713, colors: ['#d8a070', '#e4b080', '#c89060'], mortar: '#f8e8d0' }),
  ], { panel: 103 });
}

// ================================================================== esquinas

/** Granizado, en vaso grande y con dos pajitas. */
const esquinaGranizado = () => esquina({
  side: 'left', wall: '#f4c0d0', trim: '#fffdf4', front: '#7a2f5a', name: 'GRANIZADO', board: { bg: '#b83a7a', fg: '#ffffff', edge: '#ffe9a0', cap: 10.8, lit: BLANCO }, stripes: ['#e0609a', '#fff8f4'], back: '#f4fcff', lit: '#ffe0a0', seed: 31730,
  above: [f.cornice(0, 196, 121, '#fffdf4', { seed: 31731 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const vaso = (x, u, s, color, i) => [pieza(rod(x + 2 * s, u + 26 * s, x + 9 * s, u + 48 * s, 1.3 * s), i % 2 ? '#ffcf3a' : '#e8432f', 12), ...Array.from({ length: 9 }, (_, k) => pieza(rect(x + (((k * 5) % 13) - 7) * s, u + (27 + ((k * 7) % 9)) * s, x + (((k * 5) % 13) - 3) * s, u + (30.4 + ((k * 7) % 9)) * s, 0.6), BLANCO, 17, { shine: 1 })), liso(blob(x, u + 27 * s, 10 * s, 10 * s), color, 13, 31733 + i, { bevel: 5, shine: 0.7 }), pieza(rect(x - 6 * s, u + 9 * s, x + 6 * s, u + 14 * s, 1), BLANCO, 18), liso(pts([x - 10.6 * s, u + 26 * s], [x + 10.6 * s, u + 26 * s], [x + 7.4 * s, u], [x - 7.4 * s, u]), ['#3f8fc0', '#4fae6a', '#ff8a3a'][i], 15, 31741 + i, { bevel: 3, cast: 4, shine: 0.8 })];
    return adentro(vaso(X(0.5), u0 + 3, 1.24, '#ff5a7a', 0), vaso(X(0.18), u0 + 3, 1, '#8ae05a', 1), vaso(X(0.82), u0 + 3, 1, '#ffc02a', 2), c.board(x0, x1, u0 + 3, '#c98d4e', 2.6)); },
});
/** Barquillos: vienen con ruleta. */
const esquinaBarquillos = () => esquina({
  side: 'right', wall: '#c8e4b0', trim: '#ffffff', front: '#8a4a1a', name: 'BARQUILLOS', board: { bg: '#c8622a', fg: '#ffffff', edge: '#ffe9a0', cap: 9.8, lit: BLANCO }, stripes: ['#e8843a', '#ffffff'], back: '#fffaf0', lit: '#ffe9b0', seed: 31790,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 31791, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const rollo = (x, u, h, i) => [pieza(blob(x, u + h, 4, 1.8), '#8a4a1a', 15), { d: rect(x - 4, u, x + 4, u + h, 1.4), color: barquillo, tall: 12, bevel: 3, skin: 0.2, cast: 3 }];
    const m = X(0.5);
    // El tambor del barquillero, con su ruleta arriba.
    return adentro(pieza(pts([m - 2, u0 + 45], [m + 2, u0 + 45], [m, u0 + 32]), NEGRO, 22), ...Array.from({ length: 8 }, (_, k) => pieza(blob(...polar(m, u0 + 37, 8, (k * TAU) / 8), 2.4), VIVOS[k], 20)), liso(blob(m, u0 + 37, 12), '#fff3d4', 16, 31793, { bevel: 2, cast: 3 }), texto('¡RICO!', 6, m, u0 + 14, BLANCO, 20), ...[3, 23].map((u) => pieza(rect(m - 21, u0 + u, m + 21, u0 + u + 3, 0.6), ORO, 18, { shine: 0.8 })), liso(rect(m - 20, u0, m + 20, u0 + 29, 5), '#d8432f', 13, 31795, { bevel: 6, cast: 5, shine: 0.6 }), [0.08, 0.17, 0.26, 0.74, 0.83, 0.92].map((k, i) => rollo(X(k), u0 + 14, 26 + ((i * 7) % 3) * 6, i)), [0.17, 0.83].map((k, i) => liso(rect(X(k) - 16, u0, X(k) + 16, u0 + 18, 3), i ? '#3f8fc0' : '#4fae6a', 17, 31799 + i, { bevel: 3, cast: 4 }))); },
});

export const URQUIZA = {
  'casa-bandoneon': bandoneon,
  'casa-salchicha': salchicha,
  'casa-cucurucho': cucurucho,
  'casa-ajedrez': ajedrez,
  'casa-zapallo': zapallo,
  'casa-barquito': barquito,
  'casa-gallina': gallina,
  'club-pista': clubPista,
  cucuruchos,
  rompecabezas,
  pantuflas,
  velas,
  jabones,
  monios,
  domino,
  'paredon-helados': paredonHelados,
  'paredon-bailarines': paredonBailarines,
  'paredon-santa-rita': paredonSantaRita,
  'esquina-granizado': esquinaGranizado,
  'esquina-barquillos': esquinaBarquillos,
};
