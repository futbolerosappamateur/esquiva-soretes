// Las casas de Villa Devoto, el barrio donde nevó una vez y nunca se derritió: el iglú, el pingüino, el muñeco de nieve, el
// oso polar, la morsa, la bola de cristal, el gorro de lana y el patín; los negocios de invierno, los murales y las esquinas.
// Se arman igual que las demás (ver casas.mjs). Todo inventado: ni marcas, ni personajes de nadie, ni edificios copiados.
import { both, join } from '../plastilina/formas.mjs';
import { hex, lerp, mixColor } from '../plastilina/plastilina.mjs';
import { pintado, pts, tabla } from './boca.mjs';
import { adentro, casa, cielo, firme, liso, pieza } from './boedo.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { cachetes, media, mod, mono, ojos, sonrisa } from './parque.mjs';
import { blob, brickWall, door, flowerBox, H, molding, plinth, rect, ring, rod, wall, windowAt } from './piezas.mjs';
import { alto, copa, curva, ojoDeBuey, polar } from './saavedra.mjs';

const TAU = Math.PI * 2;
const [ORO, NEGRO, BLANCO, CREMA, ROJO, NIEVE] = ['#e8b040', '#2b2730', '#ffffff', '#fff3d4', '#e8432f', '#f4faff'];
/** La nieve que quedó arriba de algo, con sus bordes redondos. */
const nevado = (x0, x1, u, n, tall, i, k = 1) => liso(join(3 * k, rect(x0, u, x1, u + 6 * k, 3 * k), ...Array.from({ length: n }, (_, j) => { const x = lerp(x0 + 4 * k, x1 - 4 * k, n > 1 ? j / (n - 1) : 0.5); return blob(x, u + (1 + 2 * mod(j * 0.62, 1)) * k, 7 * k, (4 + 3 * mod(j * 0.38, 1)) * k); })), NIEVE, tall, 49860 + i, { bevel: 3 * k, skin: 0.5, cast: 4 });
/** Un montón de nieve contra la pared. Como los copos, es un adorno (`soft`): una cartelera puede taparlo. */
const monton = (x, r, i, tall = 34) => liso(join(4, both(blob(x, 0, r, r * 0.5), rect(x - r - 2, -4, x + r + 2, 60, 0)), both(blob(x - r * 0.6, 0, r * 0.55, r * 0.3), rect(x - r * 2, -4, x + r, 60, 0)), both(blob(x + r * 0.66, 0, r * 0.6, r * 0.34), rect(x - r, -4, x + r * 2, 60, 0))), NIEVE, tall, 49880 + i, { bevel: 5, skin: 0.6, cast: 4, soft: true });
const copo = (x, u, r, col = BLANCO, tall = 9) => pieza(join(0, ...[0, 1, 2].flatMap((k) => { const a = (k * Math.PI) / 3 + 0.2; const [p, q] = [polar(x, u, r, a), polar(x, u, r, a + Math.PI)]; return [rod(...p, ...q, r * 0.13), ...[a, a + Math.PI].flatMap((g) => [-0.5, 0.5].map((d) => rod(...polar(x, u, r * 0.55, g), ...polar(x, u, r * 0.9, g + d * 0.9), r * 0.11)))]; })), col, tall);
const copos = (lista) => lista.map(([x, u, r = 6]) => ({ ...copo(x, u, r), soft: true }));
const cierre = (W, u, zoc, pared, i) => [nevado(-4, W + 4, u + 6, Math.round(W / 15), 9, i), molding(0, W, [[u, u + 8, 4]], BLANCO, { seed: 49920 + i, cast: 5 }), plinth(0, W, 9, zoc, { seed: 49921 + i }), wall(0, W, u + 6, pared, { seed: 49922 + i, damp: 0.1 }), cielo(W, 49923 + i)];
const ventana = (x, marco, flores, i) => [nevado(x - 19, x + 19, 66, 4, 30, i, 0.6), windowAt(x, 28, 32, 38, { trim: BLANCO, frame: marco, arch: 10, seed: 49000 + i }), flowerBox(x, 18, 38, 49002 + i, { flowers: flores })];
/** Una bufanda a rayas, con la punta que cuelga. */
const bufanda = (x, u, w, a, b, tall, i, lado = 1) => { const raya = (px, y) => hex(mod(px + (H - y) * 0.4, 12) < 6 ? a : b); return [{ d: join(2, rect(x + lado * w * 0.34 - 7, u - 32, x + lado * w * 0.34 + 7, u, 3), rod(x + lado * w * 0.34 - 4, u - 34, x + lado * w * 0.34 - 4, u - 38, 1.6), rod(x + lado * w * 0.34 + 4, u - 34, x + lado * w * 0.34 + 4, u - 38, 1.6)), color: (px, y) => hex(mod(H - y, 12) < 6 ? a : b), tall: tall - 1, bevel: 3, skin: 0.9, cast: 5, seed: 49940 + i }, { d: join(4, blob(x, u, w, 8), blob(x, u - 2, w * 0.8, 8)), color: raya, tall, bevel: 5, skin: 0.9, cast: 5, seed: 49941 + i }]; };

// ================================================================== casas

/** El iglú: tiene calefacción, pero no la prende por las dudas. */
function iglu() {
  const W = 366;
  const m = 146;
  const cupula = media(blob(m, 6, 90, 98), m, 90);
  const ladrillos = (x, y) => { const u = H - y; const fila = Math.floor(u / 17); const junta = mod(u, 17) < 1.5 || (mod(x - m + (fila % 2) * 15 + 300, 30) < 1.5 && u < 92); return hex(junta ? '#a8cbe6' : (fila + Math.floor((x - m + (fila % 2) * 15 + 300) / 30)) % 3 ? '#eef7ff' : '#dcedfa'); };
  return casa(W, '#c4dcf4', 131, [
    // La chimenea y el humito.
    ojos(m, 79, 18, 9, 36, 0), sonrisa(m, 65, 11, '#3a6a9a', 38), cachetes(m, 67, 32, '#ffa8b8', 34, 0),
    alto(door(m, 34, 40, '#e8563a', { rise: 13, trim: '#cfe4f6', seed: 49013 }), 44), liso(ring(media(blob(m, 14, 34, 40), m, 34), blob(m, 10, 22, 32)), '#dcedfa', 36, 49015, { bevel: 6, cast: 7 }), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 58, 32, 9, '#a8cbe6', 49016 + i), 30)),
    { d: cupula, color: ladrillos, tall: 22, bevel: 16, skin: 0.4, shine: 0.5, cast: 9 },
    liso(rect(m + 40, 84, m + 56, 116, 2), '#c0563a', 14, 49018, { bevel: 2, cast: 5 }), nevado(m + 37, m + 59, 114, 3, 16, 60, 0.7), ...[[m + 52, 126, 4]].map(([x, u, r]) => pieza(blob(x, u, r), '#e4ecf4', 12)),
    ventana(334, '#2f6aa8', [ROJO, BLANCO], 0), monton(20, 26, 0), monton(262, 30, 1), copos([[26, 70], [266, 66, 8], [294, 40], [46, 48, 4.6]]),
    cierre(W, 80, '#4a7ab0', '#8abce8', 0),
  ], { lamps: [{ x: m - 58, up: 32, r: 26, k: 0.9 }, { x: m + 58, up: 32, r: 26, k: 0.9 }, { x: 334, up: 48, r: 30, k: 0.7 }] });
}

/** El pingüino: vino por el fin de semana largo de 1987. */
function pinguino() {
  const W = 348;
  const m = 132;
  return casa(W, '#ffe4c8', 131, [
    ojos(m, 98, 13, 8.6, 42, 3), cachetes(m, 86, 25, '#ff9ab0', 40, 3), liso(pts([m - 11, 90], [m + 11, 90], [m, 78]), '#ff9a2a', 46, 49031, { bevel: 4, shine: 0.6, cast: 4 }),
    bufanda(m, 70, 45, ROJO, BLANCO, 46, 0, -1),
    alto(door(m, 34, 42, '#2f8ac8', { rise: 13, trim: '#ffb04a', seed: 49033 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 33, 30, 7.6, '#c8d4e4', 49035 + i), 40)),
    ...[-1, 1].map((d) => liso(join(2, blob(m + d * 30, 1, 17, 7), blob(m + d * 42, 1, 9, 6)), '#ff9a2a', 44, 49037 + d, { bevel: 3, shine: 0.5, cast: 4 })),
    liso(join(4, media(blob(m, 28, 45, 44), m, 45), blob(m - 13, 95, 17, 16), blob(m + 13, 95, 17, 16), blob(m, 86, 24, 15)), '#fafcff', 32, 49040, { bevel: 8, cast: 4 }),
    ...[-1, 1].map((d) => liso(join(2, rod(m + d * 54, 64, m + d * 76, 28, 10), blob(m + d * 77, 24, 9, 12)), '#2f3448', 24, 49042 + d, { bevel: 6, shine: 0.5, cast: 7 })),
    liso(join(10, media(blob(m, 26, 62, 62), m, 62), blob(m, 92, 39, 35)), '#3a4058', 28, 49045, { bevel: 14, shine: 0.6, cast: 9 }),
    ventana(312, '#c0602a', ['#ffcf3a', ROJO], 60), monton(18, 22, 10), monton(236, 28, 11), copos([[22, 68, 7], [226, 72], [254, 46, 8], [276, 74, 5]]),
    cierre(W, 82, '#b8683a', '#ffc088', 4),
  ], { lamps: [{ x: m - 33, up: 30, r: 24, k: 0.9 }, { x: m + 33, up: 30, r: 24, k: 0.9 }, { x: 312, up: 48, r: 30, k: 0.7 }] });
}

/** El muñeco de nieve: en verano atiende por la ventana de atrás. */
function muneco() {
  const W = 372;
  const m = 150;
  return casa(W, '#d8f0dc', 131, [
    // La galera, la cara y la nariz de zanahoria.
    liso(rect(m - 23, 105, m + 23, 110, 1), ROJO, 44, 49061, { bevel: 1.6 }), liso(rect(m - 23, 102, m + 23, 130, 3), '#3a3648', 40, 49062, { bevel: 5, shine: 0.5, cast: 6 }), liso(rect(m - 36, 98, m + 36, 105, 3), '#3a3648', 42, 49063, { bevel: 2.6, shine: 0.5, cast: 6 }),
    ojos(m, 88, 13, 7.4, 40, 6), liso(pts([m - 1, 84], [m - 1, 76], [m + 30, 77]), '#ff8a2a', 46, 49064, { bevel: 3, skin: 0.5, cast: 5 }), sonrisa(m - 3, 70, 10, '#3a3648', 42), cachetes(m, 74, 24, '#ff9ab0', 40, 6),
    bufanda(m, 60, 38, '#3fa85a', '#ffe14d', 46, 4, 1),
    alto(door(m, 34, 42, '#8a4ac0', { rise: 13, trim: CREMA, seed: 49067 }), 42), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 28, 8.6, '#a8c8e0', 49069 + i), 36)),
    // Los brazos de rama.
    ...[-1, 1].map((d) => liso(join(1, rod(m + d * 56, 46, m + d * 94, 66, 2.8), rod(m + d * 80, 59, m + d * 88, 76, 2), rod(m + d * 84, 61, m + d * 100, 58, 2)), '#7a4a2a', 22, 49072 + d, { bevel: 1.6, skin: 0.8, cast: 4 })),
    liso(blob(m, 82, 33, 27), NIEVE, 34, 49075, { bevel: 14, skin: 0.6, cast: 6 }), liso(media(blob(m, 24, 66, 48), m, 66), NIEVE, 28, 49076, { bevel: 18, skin: 0.6, cast: 9 }),
    ventana(338, '#3a8a5a', [ROJO, BLANCO], 64), monton(24, 28, 20), monton(270, 26, 21), copos([[28, 70, 7], [262, 72, 6], [288, 44, 8], [306, 74, 5]]),
    cierre(W, 80, '#3a8060', '#88d0a4', 8),
  ], { lamps: [{ x: m - 42, up: 28, r: 24, k: 0.9 }, { x: m + 42, up: 28, r: 24, k: 0.9 }, { x: 338, up: 48, r: 30, k: 0.7 }] });
}

/** El oso polar: se acostó un ratito, y ya que estaba le pusieron una puerta. */
function osoPolar() {
  const W = 396;
  const m = 190;
  const [PELO, SOMBRA] = ['#fbfaf4', '#e4e6ec'];
  return casa(W, '#d4d8f8', 124, [
    pieza(blob(m - 118, 52, 7, 5), NEGRO, 48, { shine: 1 }), ojos(m - 94, 72, 13, 7.6, 44, 9), sonrisa(m - 116, 42, 9, '#4a4a6a', 46), pieza(blob(m - 70, 56, 6, 4.4), '#ffa8b8', 42), liso(blob(m - 116, 48, 19, 14), '#ffffff', 40, 49081, { bevel: 7, cast: 4 }),
    ...[-116, -68].map((x, i) => [liso(blob(m + x, 94, 6), '#ffb8c4', 38, 49082 + i, { bevel: 3 }), liso(blob(m + x, 93, 11), PELO, 34, 49084 + i, { bevel: 5, cast: 4 })]), liso(blob(m - 92, 66, 38, 33), PELO, 36, 49086, { bevel: 14, skin: 0.8, cast: 8 }),
    bufanda(m - 60, 32, 26, '#4f8af0', BLANCO, 34, 8, 1).slice(1),
    alto(door(m + 6, 38, 46, '#f0a02a', { rise: 13, trim: '#c8d8ec', seed: 49088 }), 42), [-34, 46].map((d, i) => alto(ojoDeBuey(m + d, 40, 9, '#b8cce0', 49090 + i), 36)),
    ...[-86, 82].map((x, i) => [...[-8, 0, 8].map((d) => pieza(blob(m + x + d, 5, 2.4), '#5a5a78', 42)), liso(join(4, blob(m + x, 6, 20, 11), blob(m + x + 14, 14, 18, 14)), PELO, 38, 49093 + i, { bevel: 7, skin: 0.8, cast: 5 })]),
    liso(blob(m + 104, 46, 10), PELO, 26, 49096, { bevel: 5, skin: 0.8, cast: 4 }), liso(join(12, media(blob(m + 14, 34, 92, 56), m + 14, 92), blob(m + 66, 38, 38, 40)), SOMBRA, 24, 49097, { bevel: 18, skin: 0.8, cast: 9 }),
    ventana(364, '#5a5ab0', ['#ff7ab4', '#ffcf3a'], 68), monton(16, 22, 30, 20), monton(318, 20, 31), copos([[24, 72, 6], [322, 66, 7]]),
    cierre(W, 78, '#5a60a8', '#a4aef0', 12),
  ], { lamps: [{ x: m - 34, up: 40, r: 26, k: 0.9 }, { x: m + 46, up: 40, r: 26, k: 0.9 }, { x: 364, up: 48, r: 30, k: 0.7 }] });
}

/** La morsa: para entrar hay que pasar entre los colmillos, y limpiarse los pies. */
function morsa() {
  const W = 360;
  const m = 140;
  const cuero = (x, y) => mixColor(hex('#b87a6a'), hex('#9a5e54'), 0.5 + 0.4 * Math.sin((H - y) * 0.2 + 2 * Math.sin((x - m) * 0.03)));
  return casa(W, '#c8f0ec', 131, [
    ojos(m, 106, 20, 8.6, 44, 12), pieza(join(2, blob(m - 5, 91, 7, 4.6), blob(m + 5, 91, 7, 4.6)), '#4a2a2a', 50, { shine: 0.8 }), cachetes(m, 94, 44, '#ff9a8a', 40, 12),
    // El bigote y los colmillos.
    ...[-1, 1].flatMap((d) => [...[0, 1, 2].flatMap((k) => [0, 1].map((j) => pieza(blob(m + d * (13 + k * 8), 80 - j * 7 + k, 1.2), '#7a4a40', 48))), ...[0, 1, 2].map((k) => pieza(rod(m + d * 30, 80 - k * 5, m + d * 50, 82 - k * 9, 0.8), '#fff4e0', 47)), liso(blob(m + d * 19, 76, 21, 14), '#d8a08c', 42, 49103 + d, { bevel: 9, cast: 6 }), liso(join(1, rod(m + d * 26, 66, m + d * 27, 30, 7), pts([m + d * 20.2, 32], [m + d * 34, 32], [m + d * 26, 12])), '#fff8e8', 40, 49106 + d, { bevel: 5, shine: 0.8, cast: 6 })]),
    alto(door(m, 34, 46, '#2f7ac0', { rise: 12, trim: '#7a4a40', seed: 49109 }), 32), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 54, 36, 9, CREMA, 49111 + i), 32)),
    ...[-1, 1].map((d) => liso(join(3, rod(m + d * 72, 40, m + d * 92, 10, 11), blob(m + d * 98, 6, 15, 8)), '#8a5048', 32, 49114 + d, { bevel: 6, cast: 6 })), { d: join(12, media(blob(m, 30, 82, 58), m, 82), blob(m, 94, 48, 32)), color: cuero, tall: 24, bevel: 18, skin: 0.8, shine: 0.3, cast: 9 },
    ventana(324, '#1f7a7a', [ROJO, BLANCO], 72), monton(14, 18, 40, 20), monton(264, 24, 41), copos([[22, 72, 6], [250, 74, 7], [282, 50, 6]]),
    cierre(W, 84, '#2f7f80', '#80d4d0', 16),
  ], { lamps: [{ x: m - 54, up: 36, r: 26, k: 0.9 }, { x: m + 54, up: 36, r: 26, k: 0.9 }, { x: 324, up: 48, r: 30, k: 0.7 }] });
}

/** La bola de cristal: cada vez que pasa el colectivo, nieva. */
function bolaNieve() {
  const W = 358;
  const m = 138;
  const globo = blob(m, 80, 50, 50);
  return casa(W, '#f4d8f0', 131, [
    ...[[-30, 96, 4], [-18, 112, 3], [22, 106, 4], [36, 82, 3], [-38, 74, 3], [8, 118, 3], [-6, 98, 3.4], [30, 62, 3]].map(([x, u, r]) => pieza(blob(m + x, u, r), BLANCO, 40)), pieza(curva(Array.from({ length: 9 }, (_, k) => polar(m, 80, 42, 2 + k * 0.1)), 2.4), BLANCO, 42, { shine: 1 }),
    // Adentro: una casita, dos pinos y el suelo nevado.
    pieza(rect(m - 5, 54, m + 5, 67, 1), '#6a3a24', 39), ...[-12, 12].map((d) => pieza(rect(m + d - 3.4, 62, m + d + 3.4, 69, 0.6), '#ffe08a', 39, { lit: hex('#fff0a8') })), liso(pts([m - 25, 74], [m + 25, 74], [m, 94]), ROJO, 37, 49121, { bevel: 3 }), nevado(m - 12, m + 12, 87, 3, 38, 61, 0.5), liso(rect(m - 19, 52, m + 19, 76, 1), '#ffd8a0', 35, 49122, { bevel: 2 }), ...[-34, 34].map((d, i) => liso(join(1, pts([m + d - 10, 62], [m + d + 10, 62], [m + d, 80]), pts([m + d - 8, 72], [m + d + 8, 72], [m + d, 88])), '#3f9a5a', 34, 49124 + i, { bevel: 2 })), liso(both(globo, rect(m - 60, 20, m + 60, 60, 0)), NIEVE, 32, 49126, { bevel: 4 }),
    { d: globo, color: (x, y) => mixColor(hex('#9ad8f8'), hex('#5aa8e4'), Math.min(1, (H - y - 40) / 84)), tall: 27, bevel: 12, skin: 0.1, shine: 1, cast: 9 },
    // El pie, con la puerta.
    alto(door(m, 34, 29, '#3f9a5a', { rise: 9, trim: CREMA, seed: 49128 }), 46), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 42, 18, 8, CREMA, 49130 + i), 40)), liso(rect(m - 58, 36, m + 58, 44, 3), ORO, 38, 49132, { bevel: 3, shine: 0.8, cast: 5 }), liso(join(2, pts([m - 74, -6], [m + 74, -6], [m + 60, 40], [m - 60, 40])), '#a84a6a', 32, 49133, { bevel: 6, shine: 0.5, cast: 8 }),
    ventana(322, '#8a3a7a', ['#ffcf3a', BLANCO], 76), monton(16, 22, 50), monton(256, 26, 51), copos([[24, 70, 7], [230, 74, 6], [258, 50, 8], [286, 76, 5]]),
    cierre(W, 82, '#8a4a80', '#e0a0dc', 20),
  ], { lamps: [{ x: m, up: 72, r: 58, k: 0.8 }, { x: m - 42, up: 18, r: 22, k: 0.9 }, { x: m + 42, up: 18, r: 22, k: 0.9 }, { x: 322, up: 48, r: 30, k: 0.7 }] });
}

/** El gorro de lana: lo tejió la abuela de alguien muy grande. */
function gorro() {
  const W = 350;
  const m = 136;
  const punto = (x, y) => { const u = H - y; const z = u + 5 * Math.abs(mod((x - m) / 14, 2) - 1); const k = Math.floor(z / 13); return mixColor(hex(['#e8432f', '#fff4e4', '#2f8a6a', '#fff4e4'][mod(k, 4)]), hex('#5a1a1a'), 0.1 + 0.1 * Math.sin((x - m) * 1.6) * Math.sin(u * 1.2)); };
  return casa(W, '#fff0c4', 131, [
    ojos(m, 76, 17, 9, 42, 15), sonrisa(m, 63, 10, '#5a1a1a', 42), cachetes(m, 64, 31, '#ff9a9a', 40, 15),
    ...Array.from({ length: 12 }, (_, k) => liso(blob(...polar(m, 117, 8.4, (k * TAU) / 12), 5.6, 5.2), k % 2 ? '#ffffff' : '#ffe08a', 30, 49141 + k, { bevel: 3, skin: 1, cast: 3 })), liso(blob(m, 117, 9), '#fff4d0', 33, 49153, { bevel: 5, skin: 1 }),
    alto(door(m, 34, 38, '#3f8fd0', { rise: 12, trim: CREMA, seed: 49154 }), 44), [-1, 1].map((d, i) => alto(ojoDeBuey(m + d * 46, 17, 8.4, CREMA, 49156 + i), 40)),
    ...Array.from({ length: 13 }, (_, k) => liso(rect(m - 78 + k * 12, -4, m - 67 + k * 12, 34, 5), k % 2 ? '#2f8a6a' : '#38a07c', 32, 49158 + k, { bevel: 4.4, skin: 0.9, cast: 3 })),
    { d: media(join(4, blob(m, 30, 68, 82), blob(m, 60, 56, 48)), m, 74), color: punto, tall: 24, bevel: 18, skin: 1, shine: 0.1, cast: 9 },
    ventana(314, '#a8642a', [ROJO, '#4fb8f0'], 80), monton(14, 20, 60), monton(248, 26, 61), copos([[22, 72, 7], [226, 74, 6], [252, 48, 8], [278, 74, 5]]),
    cierre(W, 84, '#b07a2a', '#ffd478', 24),
  ], { lamps: [{ x: m - 46, up: 17, r: 24, k: 0.9 }, { x: m + 46, up: 17, r: 24, k: 0.9 }, { x: 314, up: 48, r: 30, k: 0.7 }] });
}

/** El patín: el otro está en Villa Real, y nunca se pusieron de acuerdo. */
function patin() {
  const W = 390;
  const m = 118;
  const BOTA = '#f8f4ff';
  return casa(W, '#cfe4fc', 131, [
    // La cara, en la caña; los cordones y el pompón.
    ojos(m + 2, 101, 15, 8.4, 42, 18), sonrisa(m + 2, 87, 10, '#5a4a8a', 42), cachetes(m + 2, 88, 27, '#ff9ab8', 40, 18),
    ...[[m + 48, 72], [m + 62, 60], [m + 78, 52]].map(([x, u], i) => [liso(rod(x - 9, u - 7, x + 7, u + 9, 2.4), '#ff7ab0', 42, 49181 + i, { bevel: 1.6, cast: 3 }), pieza(blob(x - 10, u - 8, 2.6), ORO, 43, { shine: 1 })]), mono(m + 50, 84, 0.7, '#ff7ab0', 44, 30),
    alto(door(m, 34, 44, '#e8568a', { rise: 13, trim: '#c8b8ec', seed: 49186 }), 42), [[-32, 42], [36, 34]].map(([d, u], i) => alto(ojoDeBuey(m + d, u, 7.6, '#c8b8ec', 49188 + i), 40)),
    ...[[m + 82, 34], [m + 104, 28]].map(([x, u], i) => alto(ojoDeBuey(x, u, 7, '#c8b8ec', 49190 + i), 40)),
    liso(join(3, rod(m - 38, 122, m + 42, 122, 8)), '#ffffff', 36, 49192, { bevel: 6, skin: 1, cast: 5 }),
    // La bota, la suela y la cuchilla.
    liso(join(8, rect(m - 42, 12, m + 44, 122, 10), blob(m + 78, 34, 52, 26), rect(m - 40, 12, m + 116, 40, 8)), BOTA, 26, 49193, { bevel: 12, shine: 0.6, cast: 9 }), liso(rect(m - 48, 8, m + 130, 16, 3), '#7a5ac0', 32, 49194, { bevel: 3, cast: 5 }),
    ...[[m - 30, 0], [m + 70, 0], [m + 112, 0]].map(([x], i) => liso(rect(x - 5, 0, x + 5, 12, 1), '#a8b4c8', 28, 49195 + i, { bevel: 2, shine: 0.8 })), liso(join(3, rod(m - 56, 1, m + 136, 1, 3.4), curva([[m + 134, 1], [m + 146, 6], [m + 144, 16]], 3)), '#c8d4e4', 34, 49199, { bevel: 2, shine: 1, cast: 3 }),
    ventana(356, '#3a5ab0', ['#ff7ab4', BLANCO], 84), monton(20, 24, 70), monton(300, 24, 71), copos([[26, 72, 7], [286, 70, 8], [308, 46, 5], [226, 74, 6]]),
    cierre(W, 80, '#4a68b8', '#94b8f0', 28),
  ], { lamps: [{ x: m - 32, up: 42, r: 22, k: 0.9 }, { x: m + 36, up: 34, r: 22, k: 0.9 }, { x: m + 82, up: 34, r: 20, k: 0.8 }, { x: m + 104, up: 28, r: 20, k: 0.8 }, { x: 356, up: 48, r: 30, k: 0.7 }] });
}

// ================================================================== negocios

const BASE = { trim: '#fff8ea', panes: 1 };
const FRIOS = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a'];
const X_ = (x0, x1) => (k) => lerp(x0, x1, k);
const estantes = (x0, x1, u0) => [c.board(x0, x1, u0 + 34, '#8a5a34'), c.board(x0, x1, u0 + 4, '#8a5a34')];

/** Trineos: con patente y todo. */
const trineos = () => local({
  ...BASE, w: 236, wall: '#ffdcc4', seed: 49400, name: 'TRINEOS', board: { bg: '#c0402f', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#e0685a', '#fffbf4'], front: '#5a1c14', back: '#fffaf4',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [...[-9, 7].map((d) => liso(rect(x + d * s - 1.4 * s, u + 2 * s, x + d * s + 1.4 * s, u + 9 * s, 0.6), '#a86a3a', 20, 49401 + i, { bevel: 1 })), liso(rect(x - 15 * s, u + 8 * s, x + 13 * s, u + 12 * s, 1.6), col, 23, 49411 + i, { bevel: 1.6, shine: 0.5, cast: 3 }), liso(join(1, rod(x - 16 * s, u + 1.6 * s, x + 14 * s, u + 1.6 * s, 1.6 * s), curva([[x + 14 * s, u + 1.6 * s], [x + 20 * s, u + 6 * s], [x + 18 * s, u + 13 * s]], 1.5 * s)), '#c89a5a', 19, 49421 + i, { bevel: 1.2, cast: 3 })];
    return adentro([0.16, 0.5, 0.84].map((k, i) => uno(X(k), u0 + 34, 0.94, FRIOS[i], i)), [0.26, 0.74].map((k, i) => uno(X(k), u0 + 4, 1.28, FRIOS[i + 3], i + 4)), estantes(x0, x1, u0)); },
});
/** Esquíes: la montaña no está incluida. */
const esquies = () => local({
  ...BASE, w: 218, wall: '#cfe4fa', seed: 49430, name: 'ESQUÍES', board: { bg: '#2a68b8', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#5a90d8', '#fffbf4'], front: '#143460', back: '#f8fcff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const par = (x, col, b, i) => [-3.6, 3.6].map((d) => [pieza(rect(x + d - 1.6, u0 + 28, x + d + 1.6, u0 + 33, 0.4), NEGRO, 23), { d: join(1, rect(x + d - 2.6, u0 + 4, x + d + 2.6, u0 + 54, 1), blob(x + d, u0 + 54, 2.6, 6)), color: (px, y) => hex(mod(H - y + px, 16) < 5 ? b : col), tall: 19, bevel: 1.4, skin: 0.1, shine: 0.7, cast: 3, seed: 49431 + i }]);
    const baston = (x, i) => [liso(rect(x - 1.6, u0 + 46, x + 1.6, u0 + 54, 1), NEGRO, 19, 49441 + i, { bevel: 1 }), pieza(rod(x, u0 + 4, x, u0 + 47, 0.8), '#a8b4c8', 17, { shine: 1 }), pieza(ring(blob(x, u0 + 10, 4.4, 2), blob(x, u0 + 10, 3, 1)), NEGRO, 18)];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => par(X(k), FRIOS[i], [BLANCO, '#ffe08a', ROJO, BLANCO][i], i)), [0.245, 0.5, 0.755].map((k, i) => [baston(X(k) - 3, i), baston(X(k) + 3, i + 3)]), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Mitones: se venden de a uno, para los distraídos. */
const mitones = () => local({
  ...BASE, w: 220, wall: '#f8d0dc', seed: 49460, name: 'MITONES', board: { bg: '#c84a7a', fg: '#ffffff', edge: '#ffe08a', cap: 12.4, lit: BLANCO }, stripes: ['#e87aa4', '#fffbf4'], front: '#5e1e38', back: '#fffafc',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, b, d, i) => [copo(x, u + 14 * s, 4 * s, b, 24), ...[-4, -1.3, 1.3, 4].map((k) => liso(rect(x + k * 1.4 * s - 1.6 * s, u, x + k * 1.4 * s + 1.6 * s, u + 5 * s, 0.8), BLANCO, 22, 49461 + i, { bevel: 1 })), liso(join(1.6 * s, rect(x - 7 * s, u + 4 * s, x + 7 * s, u + 16 * s, 3), blob(x, u + 17 * s, 7 * s, 6 * s), rod(x + d * 6 * s, u + 9 * s, x + d * 10.6 * s, u + 15 * s, 2.8 * s)), col, 18, 49471 + i, { bevel: 3 * s, skin: 0.9, cast: 3 })];
    return adentro([0.12, 0.37, 0.63, 0.88].map((k, i) => uno(X(k), u0 + 34, 0.94, FRIOS[i], BLANCO, i % 2 ? -1 : 1, i)), [0.18, 0.5, 0.82].map((k, i) => uno(X(k), u0 + 4, 1.12, FRIOS[(i + 4) % 6], '#fff4d0', i % 2 ? 1 : -1, i + 5)), estantes(x0, x1, u0)); },
});
/** Cubitos: el freezer está afuera. */
const cubitos = () => local({
  ...BASE, w: 212, wall: '#c8f0f4', seed: 49500, name: 'CUBITOS', board: { bg: '#1f94a8', fg: '#ffffff', edge: '#d8f8ff', cap: 12.4, lit: BLANCO }, stripes: ['#54bccc', '#fbffff'], front: '#0f4650', back: '#eefcff', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const cubo = (x, u, s, i, dentro) => [pieza(rod(x - 5 * s, u + 11 * s, x - 1 * s, u + 11 * s, 0.9 * s), BLANCO, 25, { shine: 1 }), dentro ? pieza(blob(x + 0.6 * s, u + 6 * s, 3 * s, 3.4 * s), dentro, 22) : [], liso(rect(x - 7 * s, u, x + 7 * s, u + 13.6 * s, 2), i % 2 ? '#b8e8fa' : '#cdf0fc', 18, 49501 + i, { bevel: 2.4 * s, shine: 1, cast: 3 })];
    return adentro([0.1, 0.26, 0.42, 0.58, 0.74, 0.9].map((k, i) => cubo(X(k), u0 + 34, 1, i, [ROJO, '', '#ffcf3a', '', '#6fc04a', ''][i])), [[0.2, 0], [0.32, 0], [0.26, 1], [0.68, 0], [0.8, 0], [0.74, 1]].map(([k, f0], i) => cubo(X(k), u0 + 4 + f0 * 15, 1.1, i + 6, ['', '#ff8ab4', '', '#ffa04a', '', ''][i])), estantes(x0, x1, u0)); },
});
/** Orejeras: ¿cómo? ¡Orejeras! */
const orejeras = () => local({
  ...BASE, w: 234, wall: '#e0d8fa', seed: 49540, name: 'OREJERAS', board: { bg: '#6a4ac0', fg: '#ffffff', edge: '#ffe08a', cap: 11.4, lit: BLANCO }, stripes: ['#9478dc', '#fffbf4'], front: '#30206a', back: '#fcfaff',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [...[-1, 1].map((d) => [liso(blob(x + d * 11 * s, u + 7 * s, 3 * s), BLANCO, 24, 49541 + i, { bevel: 1.6, skin: 1 }), liso(blob(x + d * 11 * s, u + 7 * s, 6.6 * s, 7.4 * s), col, 20, 49551 + i, { bevel: 3 * s, skin: 1, cast: 4 })]), liso(curva(Array.from({ length: 11 }, (_, k) => [x - 11 * s * Math.cos((k / 10) * Math.PI), u + 10 * s + 13 * s * Math.sin((k / 10) * Math.PI)]), 1.7 * s), '#4a4458', 17, 49561 + i, { bevel: 1.2, shine: 0.6, cast: 3 })];
    return adentro([0.14, 0.38, 0.62, 0.86].map((k, i) => uno(X(k), u0 + 34, 0.98, FRIOS[(i + 1) % 6], i)), [0.2, 0.5, 0.8].map((k, i) => uno(X(k), u0 + 4, 1.12, ['#ff7ab4', '#8ad0f8', '#ffb04a'][i], i + 4)), estantes(x0, x1, u0)); },
});
/** Estufas: el muñeco de la otra cuadra cruza de vereda. */
const estufas = () => local({
  ...BASE, w: 226, wall: '#ffe0a8', seed: 49580, name: 'ESTUFAS', board: { bg: '#d8642a', fg: '#ffffff', edge: '#ffe08a', cap: 12, lit: BLANCO }, stripes: ['#f08c4a', '#fffbf4'], front: '#642a0c', back: '#fff6e8', side: 'left',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const uno = (x, u, s, col, i) => [...[-4, 0, 4].map((d) => pieza(f.flame(x + d * s, u + 12 * s, 2.6 * s, (6 + (d ? 0 : 3)) * s), '#ffcf3a', 26, { lit: hex('#fff0a0') })), pieza(rect(x - 9 * s, u + 8 * s, x + 9 * s, u + 22 * s, 2), '#8a2a14', 23, { lit: hex('#ff8a3a') }), ...[-7, 7].map((d) => liso(rect(x + d * s - 1.6 * s, u, x + d * s + 1.6 * s, u + 5 * s, 0.6), NEGRO, 17, 49581 + i, { bevel: 1 })), liso(rect(x - 14 * s, u + 27 * s, x + 14 * s, u + 31 * s, 1.4), col, 22, 49591 + i, { bevel: 1.4, shine: 0.6 }), liso(rect(x - 12.6 * s, u + 4 * s, x + 12.6 * s, u + 28 * s, 3), col, 19, 49601 + i, { bevel: 3, shine: 0.7, cast: 5 }), liso(rect(x - 3 * s, u + 30 * s, x + 3 * s, u + 62 * s, 1), '#7a8494', 14, 49611 + i, { bevel: 2, shine: 0.7 })];
    return adentro([0.17, 0.5, 0.83].map((k, i) => uno(X(k), u0 + 4, 1, ['#e8432f', '#3f8a7a', '#5a6ac0'][i], i)), c.board(x0, x1, u0 + 4, '#8a5a34')); },
});
/** Palas: también sirven para lo otro. */
const palas = () => local({
  ...BASE, w: 198, wall: '#d4ecc4', seed: 49620, name: 'PALAS', board: { bg: '#3f8a3a', fg: '#ffffff', edge: '#ffe08a', cap: 13.4, lit: BLANCO }, stripes: ['#6cb464', '#fffbf4'], front: '#1c4a1a', back: '#fbfff6',
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const pala = (x, col, i) => [liso(join(1, rod(x - 5, u0 + 58, x + 5, u0 + 58, 1.6), rod(x - 5, u0 + 58, x, u0 + 52, 1.3), rod(x + 5, u0 + 58, x, u0 + 52, 1.3)), col, 22, 49621 + i, { bevel: 1.2 }), liso(rod(x, u0 + 24, x, u0 + 52, 1.7), '#b8783a', 18, 49631 + i, { bevel: 1.2, cast: 3 }), pieza(rod(x - 5, u0 + 9, x - 5, u0 + 20, 0.9), BLANCO, 25, { shine: 1 }), liso(join(1.6, rect(x - 10, u0 + 8, x + 10, u0 + 25, 2), blob(x, u0 + 8, 10, 4)), col, 20, 49641 + i, { bevel: 2, shine: 0.7, cast: 4 })];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => pala(X(k), FRIOS[i], i)), c.board(x0, x1, u0 + 3, '#8a5a34')); },
});

// ================================================================== paredones

/** El clásico de pingüinos: va cero a cero desde 1987. */
function paredonHockey() {
  const W = 284;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 49701 + i));
  const pingu = (x, u, bufa, d, s = 1) => [...[-1, 1].map((k) => P(blob(x + k * 3 * s, u + 27 * s, 1.1 * s, 1.5 * s), NEGRO, 1)), P(pts([x + d * 1 * s, u + 25.4 * s], [x + d * 1 * s, u + 21 * s], [x + d * 11 * s, u + 22.6 * s]), '#ff9a2a', 1), P(rect(x - 9 * s, u + 16 * s, x + 9 * s, u + 20 * s, 2), bufa, 2), P(rod(x - d * 7 * s, u + 17 * s, x - d * 16 * s, u + 21 * s, 2.4 * s), bufa, 2), P(join(3, blob(x, u + 9 * s, 7 * s, 9 * s), blob(x, u + 26 * s, 6 * s, 5 * s)), BLANCO, 3), P(join(1, rod(x + d * 6 * s, u + 13 * s, x + d * 17 * s, u - 1 * s, 1.1 * s), rod(x + d * 17 * s, u - 1 * s, x + d * 23 * s, u - 1 * s, 1.4 * s)), '#b8703a', 2), P(join(4, blob(x, u + 10 * s, 11 * s, 12 * s), blob(x, u + 26 * s, 9 * s, 8.6 * s)), '#2f3a5a', 4), ...[-1, 1].map((k) => P(blob(x + k * 5 * s, u - 2 * s, 5 * s, 2.2 * s), '#ff9a2a', 5))];
  return casa(W, '#c8e4f8', top, [
    pingu(58, 32, ROJO, 1), pingu(122, 18, '#ffcf3a', 1, 1.12), pingu(200, 34, '#4fc08a', -1), P(blob(162, 15, 5, 2.4), NEGRO, 1),
    // El arco, con el que ataja.
    ...[0, 1, 2, 3, 4].map((k) => P(rod(244 + k * 7, 22, 244 + k * 7, 62, 0.4), '#8ab0d0', 5)), ...[0, 1, 2, 3].map((k) => P(rod(240, 28 + k * 9, 274, 28 + k * 9, 0.4), '#8ab0d0', 5)), pingu(256, 22, '#a870f0', -1, 0.86), P(join(0, rod(240, 20, 240, 64, 1.8), rod(240, 64, 276, 64, 1.8), rod(276, 20, 276, 64, 1.8)), ROJO, 6),
    P(rect(0, 26, W, 28.4, 0), '#ff8a8a', 7), P(ring(blob(140, 24, 40, 17), blob(140, 24, 38, 15.4)), '#6aa8e8', 7), P(rect(0, -3, W, 52, 0), '#eaf6ff', 8),
    ...Array.from({ length: 15 }, (_, k) => [P(blob(10 + k * 19, 66 + (k % 2) * 6, 6.4, 7), ['#5a6a9a', '#4a5a88'][k % 2], 8), P(blob(10 + k * 19, 58 + (k % 2) * 6, 8, 3), FRIOS[k % 6], 7)]), ...[[24, 86], [80, 82], [150, 88], [214, 84], [264, 88]].map(([x, u]) => P(copo(x, u, 5).d, BLANCO, 7)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 49721, { cast: 4 }), wall(0, W, top, '#4f84c8', { seed: 49723, rough: 0.8 }),
  ]);
}
/** La aurora boreal, que acá se ve desde la plaza. */
function paredonAurora() {
  const W = 280;
  const top = 96;
  const P = (d, color, i) => firme(pintado(d, color, 49731 + i));
  const cinta = (u, amp, fase, col, i) => P(join(0, ...Array.from({ length: 47 }, (_, k) => { const x = k * 6; const y = u + amp * Math.sin(k * 0.2 + fase); return rect(x - 3.4, y, x + 3.4, y + 11 + 5 * Math.sin(k * 0.5 + fase), 0); })), col, i);
  const perro = (x, u, col) => [P(blob(x + 11, u + 13, 0.9), NEGRO, 1), P(join(2, blob(x, u + 7, 9, 4.4), blob(x + 11, u + 12, 4.6, 4), rod(x + 14, u + 11, x + 17, u + 10.4, 1.6), rod(x - 5, u + 4, x - 8, u - 2, 1.3), rod(x + 5, u + 4, x + 9, u - 1, 1.3), rod(x - 8, u + 9, x - 13, u + 15, 1.6), pts([x + 8, u + 15], [x + 11, u + 15], [x + 9, u + 20])), col, 2)];
  return casa(W, '#b8c0f0', top, [
    perro(150, 12, '#e8ecf4'), perro(184, 15, '#c8a078'), perro(218, 12, '#8a94a8'), P(join(0, rod(96, 20, 150, 18, 0.7), rod(150, 18, 216, 18, 0.7)), '#ffe08a', 3),
    // El trineo, con la que maneja y la bolsa.
    P(blob(70, 50, 6), '#f0c098', 1), P(join(1, blob(70, 54, 7, 5), blob(70, 60, 2.6)), ROJO, 2), P(join(2, blob(70, 34, 8, 11), rod(74, 38, 88, 32, 2.2)), '#4fb8f0', 2), P(blob(52, 28, 9, 8), '#8a5a34', 3), P(join(1, rect(42, 16, 90, 21, 2), curva([[90, 18], [99, 22], [97, 32]], 1.8), rod(46, 10, 46, 17, 1.2), rod(84, 10, 84, 17, 1.2), rod(38, 9, 94, 9, 1.6)), '#c8783a', 3),
    P(join(6, rect(-4, -4, W + 4, 9, 0), blob(40, 6, 50, 9), blob(190, 5, 60, 10)), '#f0f6ff', 5), ...[16, 122, 256].map((x, i) => P(join(0, pts([x - 9, 14], [x + 9, 14], [x, 34]), pts([x - 7, 25], [x + 7, 25], [x, 42])), '#1f4a5a', 6 + (i % 2))), P(join(8, blob(60, 4, 80, 30), blob(200, 2, 90, 36)), '#5a68b0', 9),
    cinta(60, 6, 0, '#7af0b0', 10), cinta(70, 5, 1.6, '#5ac8e8', 11), cinta(76, 5, 3, '#c08af0', 12), ...[[20, 90], [64, 54], [110, 88], [160, 52], [206, 90], [246, 56], [268, 86]].map(([x, u]) => P(blob(x, u, 1.4), '#fff6d0', 9)),
    tabla(-1, top - 1, W + 1, top + 4, BLANCO, 49751, { cast: 4 }), wall(0, W, top, '#28305e', { seed: 49753, rough: 0.8 }),
  ]);
}
/** El paredón nevado, con sus dos pinos en maceta y lugar para una cartelera. */
function paredonNevado() {
  const W = 212;
  const flores = ['#ffffff', '#f0f8ff', '#dcecfa'];
  return casa(W, '#d8e4f0', 100, [
    ...[[12, 49761], [200, 49763]].map(([x, s]) => copa(x, 18, 18, 38, s, { size: 4, flowers: flores, blooms: 30 })), nevado(-4, W + 4, 98, 15, 12, 80, 1), molding(0, W, [[94, 100, 3]], CREMA, { seed: 49769, cast: 4 }),
    { ...plinth(0, W, 8, '#5a6a88', { seed: 49771 }), soft: true }, brickWall(0, W, 100, { seed: 49773, colors: ['#a8bcd8', '#b8cce4', '#98aecc'], mortar: '#eef4fb' }),
  ], { panel: 104 });
}

// ================================================================== esquinas

/** Cacao: con malvaviscos, y sin apuro. */
const esquinaCacao = () => esquina({
  side: 'left', wall: '#ffd8b8', trim: '#ffffff', front: '#5a2c18', name: 'CACAO', board: { bg: '#8a4a2a', fg: '#fff4d8', edge: '#ffe08a', cap: 13, lit: BLANCO }, stripes: ['#e8432f', '#fffdf4'], back: '#fffaf0', lit: '#ffeab0', seed: 49780,
  above: [f.cornice(0, 196, 121, '#ffffff', { seed: 49781 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const taza = (x, u, s, col, i) => [...[-4, 1, 5].map((d, k) => liso(rect(x + d * s - 2.2 * s, u + (13.4 + (k % 2)) * s, x + d * s + 2.2 * s, u + (17 + (k % 2)) * s, 1), k % 2 ? '#ffd0dc' : BLANCO, 23, 49783 + i, { bevel: 1 })), pieza(blob(x, u + 14 * s, 8 * s, 2 * s), '#7a3e20', 21), copo(x, u + 7 * s, 3.6 * s, BLANCO, 24), liso(ring(blob(x + 10 * s, u + 8 * s, 5 * s), blob(x + 10 * s, u + 8 * s, 2.6 * s)), col, 17, 49793 + i, { bevel: 1.2 }), liso(rect(x - 9 * s, u, x + 9 * s, u + 14.4 * s, 3), col, 19, 49803 + i, { bevel: 2.4, shine: 0.8, cast: 4 })];
    return adentro([0.13, 0.38, 0.62, 0.87].map((k, i) => taza(X(k), u0 + 35, 0.9, FRIOS[i], i)), [0.18, 0.5, 0.82].map((k, i) => taza(X(k), u0 + 5, 1.1, ['#4f9af0', '#e8568a', '#3fa87a'][i], i + 5)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});
/** Fondue: el que pierde el pancito, paga. */
const esquinaFondue = () => esquina({
  side: 'right', wall: '#d0dcf8', trim: '#ffffff', front: '#2a3a74', name: 'FONDUE', board: { bg: '#3f5ab8', fg: '#ffffff', edge: '#ffe08a', cap: 12.6, lit: BLANCO }, stripes: ['#ffcf3a', '#ffffff'], back: '#fffdf4', lit: '#ffeab8', seed: 49810,
  above: [molding(0, 196, [[120, 125, 3], [117.8, 120.4, 1.6]], '#ffffff', { seed: 49811, cast: 4 })].flat(9),
  goods: (x0, x1, u0) => { const X = X_(x0, x1);
    const olla = (x, u, s, col, i) => [...[-1, 1].map((d) => [liso(rect(x + d * 9 * s - 2.4 * s, u + 23 * s, x + d * 9 * s + 2.4 * s, u + 27.6 * s, 1), '#f0c070', 22, 49813 + i, { bevel: 1.2, skin: 0.6 }), pieza(rod(x + d * 3 * s, u + 14 * s, x + d * 11 * s, u + 29 * s, 0.7 * s), '#c8d0dc', 18, { shine: 1 })]), liso(join(1.4 * s, blob(x, u + 16 * s, 10 * s, 2.6 * s), rod(x - 5 * s, u + 15 * s, x - 5 * s, u + 10 * s, 1.8 * s), rod(x + 4 * s, u + 15 * s, x + 4 * s, u + 11.6 * s, 1.8 * s)), '#ffd23f', 24, 49823 + i, { bevel: 1.8, shine: 0.8 }), liso(both(blob(x, u + 15 * s, 11 * s, 11 * s), rect(x - 12 * s, u + 3 * s, x + 12 * s, u + 16 * s, 0)), col, 20, 49833 + i, { bevel: 3, shine: 0.8, cast: 4 }), pieza(f.flame(x, u + 1.6 * s, 2 * s, 3.4 * s), '#ff8a2a', 17, { lit: hex('#ffd08a') }), ...[-7, 7].map((d) => pieza(rod(x + d * s, u + 6 * s, x + d * 1.2 * s, u, 0.8 * s), NEGRO, 16))];
    return adentro([0.17, 0.5, 0.83].map((k, i) => olla(X(k), u0 + 35, 0.86, FRIOS[[0, 3, 4][i]], i)), [0.26, 0.74].map((k, i) => olla(X(k), u0 + 5, 0.96, ['#4f9af0', '#ff8a3a'][i], i + 4)), c.board(x0, x1, u0 + 34, '#c98d4e'), c.board(x0, x1, u0 + 4, '#c98d4e', 2.6)); },
});

export const DEVOTO = {
  'casa-iglu': iglu,
  'casa-pinguino': pinguino,
  'casa-muneco-nieve': muneco,
  'casa-oso-polar': osoPolar,
  'casa-morsa': morsa,
  'casa-bola-nieve': bolaNieve,
  'casa-gorro-lana': gorro,
  'casa-patin': patin,
  trineos,
  esquies,
  mitones,
  cubitos,
  orejeras,
  estufas,
  palas,
  'paredon-hockey': paredonHockey,
  'paredon-aurora': paredonAurora,
  'paredon-nevado': paredonNevado,
  'esquina-cacao': esquinaCacao,
  'esquina-fondue': esquinaFondue,
};
