// Lo que llevan los vecinos: escoba, manguera, changuito, celular, mochila, cámara... Cada uno
// recibe el esqueleto ya armado (`S`, ver muneco.mjs) y devuelve sus piezas.
import { hash, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { add, at, ball, block, boneFrame, darker, drum, FLOOR, into, joint, lathe, len, lighter, mix3, piece, rgb, ring, roll, sub, unit } from './muneco.mjs';

const WORLD = { ...FLOOR };

/** Un cordón o una manguera: una curva suave que pasa por los puntos (en las medidas del dibujo). */
export function cordon(points, r, opts = {}, steps = 5) {
  const p = [points[0], ...points, points[points.length - 1]];
  const line = [];
  for (let i = 1; i < p.length - 2; i++) {
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
      line.push([0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)));
    }
  }
  line.push(points[points.length - 1]);
  return line.slice(1).map((q, i) => roll(WORLD, line[i], q, r, r, { g: opts.g ?? `cordon${points[0][0].toFixed(2)}`, k: 0.1, skin: 0.4, ...opts }));
}

/** El centro de la palma de una mano. */
export const palma = (arm) => at(arm.frame, 0.4, 1.7, 0);

/**
 * Una escoba entre dos puntos: `top`, la punta del palo, y `foot`, donde barre.
 * Las manos van en el palo: ver `manosEnPalo`.
 */
export function escoba(top, foot, { stick = '#c08a4e', straw = '#e0b85a', band = '#c23a32' } = {}) {
  const F = boneFrame(foot, top);
  const l = len(sub(top, foot));
  const wisps = (x, y, z) => 0.24 * Math.sin(x * 4.6) * smooth(4.6, 1.5, y) + 0.12 * Math.sin(z * 6);
  return [
    roll(F, [0, 5.2, 0], [0, l, 0], 0.62, 0.56, { color: (x, y, z) => mixColor(rgb(stick), darker(stick, 0.3), smooth(0.2, 0.9, Math.sin(y * 0.7 + z * 2 + x))), skin: 0.7 }),
    // Las pajas se abren hacia abajo.
    piece(F, (x, y, z) => {
      const t = smooth(0, 6, y);
      const q = Math.max(Math.abs(x) - lerp(4.4, 1.5, t), Math.abs(z) - lerp(1.35, 1, t), Math.abs(y - 3.1) - 3.1);
      return (q > 0 ? Math.hypot(Math.max(Math.abs(x) - lerp(4.4, 1.5, t), 0), Math.max(Math.abs(z) - lerp(1.35, 1, t), 0), Math.max(Math.abs(y - 3.1) - 3.1, 0)) : q) * 0.8 - 0.15;
    }, 6.4, { mid: [0, 3, 0], color: (x, y) => mixColor(rgb(straw), darker(straw, 0.35), 0.5 + 0.5 * Math.sin(x * 5 + y * 0.3)), bump: wisps, skin: 0.6 }),
    ...[4.6, 5.7].map((y) => block(F, [0, y, 0], [lerp(2.3, 1.75, (y - 4.6) / 1.1), 0.36, 1.45], 0.3, { color: band, skin: 0.4 })),
  ];
}

/** Dónde van las muñecas para agarrar un palo que va de `top` a `foot`: a esas distancias de la punta. */
export const manosEnPalo = (S, top, foot, [a, b]) => {
  const u = unit(sub(foot, top));
  return [a, b].map((d) => into(S.chest, add(add(top, u, d), [-1.1, -0.4, 0])));
};

/** Hacia dónde apunta la manguera: para adelante, por donde va el brazo, y apenas hacia arriba. */
const picoDe = (arm) => {
  const h = palma(arm);
  const a = arm.frame.y;
  return boneFrame(h, add(h, [a[0] * 0.8 + 0.25, 0.14, a[2] * 0.8]));
};
/** La punta del pico, de donde sale el agua. */
export const pico = (arm) => at(picoDe(arm), 0, 4.9, 0);

/** Una manguera: sale de la mano, baja y hace un rollo en el piso. */
export function manguera(arm, { color = '#3f8a4f', side = -9, nozzle = '#c9a14a' } = {}) {
  const hand = palma(arm);
  const F = picoDe(arm);
  const c = [side, 0.8, 1.5];
  return [
    drum(F, [0, 1.4, 0], 0.95, 2, 0.3, { color: nozzle, shine: 0.5, skin: 0.3 }),
    drum(F, [0, 3.9, 0], 0.72, 0.9, 0.2, { color: darker(nozzle, 0.2), shine: 0.5, skin: 0.3 }),
    cordon([at(F, 0, -0.4, 0), add(hand, [-2.6, -1.4, 1.6]), [hand[0] - 5, hand[1] * 0.62, 8], [side + 6, 4.4, 7.6], [side + 3.4, 1, 5.4], [side + 0.6, 0.8, 5.2]], 0.78, { color, g: 'manguera', shine: 0.35 }, 7),
    ...[0, 1, 2].map((i) => ring(WORLD, [c[0] + hash(i, 2) * 0.6 - 0.3, c[1] + i * 1.25, c[2] + hash(i, 5) * 0.6], [4.6 - i * 0.35, 3.6 - i * 0.3], 0.78, { color: i % 2 ? darker(color, 0.08) : color, shine: 0.35, skin: 0.4 })),
  ];
}

/** Changuito de las compras, escocés, tirado con la mano de atrás. */
export function changuito(arm, { cloth = '#c23a32', line = '#2f6b45', thin = '#f2d36a', turn = 0, lean = -0.42 } = {}) {
  const hand = palma(arm);
  // Se apoya en las ruedas y se inclina hacia quien lo tira.
  const l = 25;
  const axle = [hand[0] - Math.sin(-lean) * l, 2.6, hand[2] - 0.5];
  const F = joint({ ...FLOOR, o: axle }, [0, 0, 0], { lean: -lean, yaw: 0.25 });
  const top = into(F, hand);
  const plaid = (x, y, z) => {
    const u = Math.abs(z) > 3.6 ? x : z;
    const band = (v, w, c, base) => mixColor(base, rgb(c), 0.62 * smooth(w, w - 0.25, Math.abs((((v % 5.2) + 5.2) % 5.2) - 2.6)));
    let c = rgb(cloth);
    c = band(u + 0.6, 0.85, line, c);
    c = band(y, 0.85, line, c);
    c = band(u + 2.4, 0.24, thin, c);
    return band(y + 1.8, 0.24, thin, c);
  };
  const metal = { color: '#a9adb5', skin: 0.3, shine: 0.5 };
  return [
    block(F, [-3.9, 8.6, 0], [3.4, 7.2, 4.5], 1.6, { color: plaid, bump: (x, y) => 0.14 * Math.sin(y * 0.9 + x), skin: 1.1 }),
    // La tapa.
    block(F, [-3.8, 16, 0], [3.7, 0.95, 4.8], 0.9, { color: darker(cloth, 0.14), skin: 1 }),
    ball(F, [-0.2, 14.9, 0], [0.5, 0.85, 0.85], { color: '#e8c65a', shine: 0.6 }),
    ...[1, -1].flatMap((s) => [
      roll(F, [0.1, 0, s * 3.4], [0.1, 17, s * 3.2], 0.42, 0.42, metal),
      roll(F, [0.1, 17, s * 3.2], [top[0], top[1] - 0.4, top[2] + s * 1.6], 0.42, 0.42, metal),
      ring(joint(F, [-0.4, 0, s * 5.1], { roll: Math.PI / 2 }), [0, 0, 0], 1.75, 0.82, { color: '#2a262c', skin: 0.6 }),
      drum(joint(F, [-0.4, 0, s * 5.1], { roll: Math.PI / 2 }), [0, 0, 0], 1.3, 0.35, 0.2, { ...metal, color: spokes(turn) }),
    ]),
    roll(F, [-0.4, 0, -4.6], [-0.4, 0, 4.6], 0.42, 0.42, metal),
    roll(F, [top[0], top[1], top[2] - 2.6], [top[0], top[1], top[2] + 2.6], 0.72, 0.72, { color: '#2f2b33', skin: 0.4 }),
  ];
}

/** Rayos de una rueda, girados `turn`. */
const spokes = (turn) => (x, y, z) => mixColor([0.5, 0.52, 0.56], [0.83, 0.85, 0.88], smooth(0.2, 0.8, Math.cos((Math.atan2(z, x) + turn) * 3)));

/** Un celular en la mano, con la pantalla prendida hacia la cara. */
export function celular(arm, S, { color = '#24222b', screen = '#9fd8f4' } = {}) {
  const hand = at(arm.frame, 0.9, 2.6, 0);
  // Mira hacia la cabeza.
  const up = unit(add(sub(S.head.o, hand), [0, -4, 0]));
  const F = boneFrame(hand, add(hand, [up[0] * 0.6 + 0.8, 0.75, up[2] * 0.4 + 0.1]), [0.3, -0.4, -0.9]);
  return [
    block(F, [0, 1.6, 0], [1.75, 3, 0.42], 0.4, { color, shine: 0.5, skin: 0.2 }),
    block(F, [0, 1.7, 0.36], [1.42, 2.45, 0.14], 0.1, { color: screen, glow: 0.7, skin: 0 }),
    block(F, [0, 1.7, -0.36], [1.42, 2.45, 0.14], 0.1, { color: screen, glow: 0.7, skin: 0 }),
  ];
}

/** Mochila con sus correas. */
export function mochila(S, { color = '#c9542f', flap = darker(color, 0.14) } = {}) {
  const F = joint(S.chest, [-6, 8.3, 0], { lean: 0.03 });
  return [
    block(F, [0, 0, 0], [2.6, 4.7, 4], 1.9, { color, skin: 1.1 }),
    block(F, [-1.6, -1.8, 0], [1.7, 2.1, 2.9], 1.1, { color: flap, skin: 0.9 }),
    ring(joint(F, [-0.1, 2.3, 0], { lean: 0.1 }), [0, 0, 0], [2.8, 4.2], 0.42, { color: flap, skin: 0.5 }),
    ring(joint(F, [0, 5, 0], { lean: Math.PI / 2 }), [0, 0, 0], [0.9, 1.3], 0.32, { color: flap }),
    ...[1, -1].map((s) => cordon([[-3.6, 12.4], [-0.6, 14], [2.6, 12.9], [3.8, 10], [3, 6.6], [-1.6, 4.6]].map(([x, y]) => at(S.chest, x + (y > 13 ? 0 : 0.35), y, s * (y > 13.5 ? 3.3 : 3.5))), 0.62, { color: flap, g: `correa${s}` }, 4)),
  ];
}

/** Bandolera: la tira cruzada y el bolso a un costado. */
export function bandolera(S, { color = '#7a4a2c', side = 1, size = [1.6, 2.6, 3], low = 0.5 } = {}) {
  const hip = joint(S.slice(low), [-0.6, 0, side * 6], { yaw: 0 });
  const spots = [[low + 2, side * 4.4], [6, side * 2.4], [9, 0], [11.4, -side * 2.2], [12.8, -side * 3.4]];
  return [
    cordon(spots.map(([y, z]) => S.over(y, z, 0.25).o), 0.46 * S.k, { color, g: 'tira' }, 4),
    block(hip, [0, 0, 0], [size[2], size[1], size[0]], 0.8, { color, skin: 1 }),
    block(hip, [0, size[1] * 0.35, side * 0.5], [size[2] + 0.12, size[1] * 0.72, size[0]], 0.7, { color: darker(color, 0.14), skin: 0.9 }),
    ball(hip, [0, -size[1] * 0.2, side * (size[0] + 0.55)], [0.55, 0.55, 0.3], { color: '#e0b95a', shine: 0.7 }),
  ];
}

/** Bolsa de tela colgada del hombro, con el pan y la verdura asomando. */
export function bolsaTela(S, { color = '#f0e6cf', mark = '#5aa35f', side = 1 } = {}) {
  const F = joint(S.slice(1.6), [-1.2, 0, side * 6.9], { yaw: -0.12 * side, lean: 0.04 });
  const shoulder = at(S.chest, 0.1, 14.1, side * 4.3);
  const stamp = (x, y, z) => mixColor(rgb(color), rgb(mark), smooth(1.75, 1.5, Math.hypot(x, y + 0.6)) * (z * side > 0 ? 1 : 0));
  return [
    block(F, [0, 0, 0], [4, 4, 1.5], 1.1, { color: stamp, skin: 1.1 }),
    // El pan, y las hojas de verde.
    roll(F, [1.6, 2, 0], [3.2, 8.4, 0.1], 1.15, 0.95, { color: (x, y, z) => mixColor([0.86, 0.6, 0.3], [0.96, 0.82, 0.55], smooth(0.5, 0.9, Math.sin(y * 2.2 + x))), skin: 0.8 }),
    ...[[-2.4, 6.6, -0.4], [-1, 7.4, 0.3], [0.2, 6.2, -0.2]].map(([x, y, z], i) => ball(F, [x, y - 0.6, z], [1, 1.9, 0.7], { color: i % 2 ? '#6fb04a' : '#4f8f3f', g: 'verde', k: 0.4, bump: (px) => 0.16 * Math.sin(px * 5) })),
    ...[1.7, -1.7].map((x) => cordon([at(F, x, 3.6, 0.6 * side), add(at(F, x * 0.6, 8.6, 0.2 * side), [0, 0, 0]), shoulder], 0.42 * S.k, { color, g: `asa${x}` }, 5)),
  ];
}

/** Bastón: de la mano al piso. */
export function baston(arm, { color = '#7a4a2a' } = {}) {
  const h = palma(arm);
  const foot = [h[0] + 1.4, 0.3, h[2] + 0.5];
  return [
    roll(WORLD, foot, [h[0], h[1] + 0.8, h[2]], 0.52, 0.56, { color, g: 'baston', k: 0.6, skin: 0.6 }),
    roll(WORLD, [h[0], h[1] + 0.8, h[2]], [h[0] - 2.2, h[1] + 1.3, h[2]], 0.66, 0.6, { color, g: 'baston', k: 0.6, skin: 0.6 }),
    ball(WORLD, foot, [0.8, 0.6, 0.8], { color: '#2f2a30' }),
  ];
}

/** El termo abajo del brazo y el mate en la mano, con su bombilla. */
export function matear(arm, S, { termo = '#3d7a63', mate = '#8a4f2c' } = {}) {
  const side = arm.side;
  // Va apretado entre el brazo y las costillas, con el pico para adelante.
  const T = joint(S.chest, [1.2, 8.6, side * 6], { lean: 1.4, yaw: -0.1 * side });
  const metal = { color: '#c3c8d0', shine: 0.8, skin: 0.15 };
  const h = palma(arm);
  const M = { ...FLOOR, s: S.k, o: add(h, [0.5, 1.9, 0.2]) };
  return [
    drum(T, [0, 0, 0], 1.75, 4.2, 0.5, { color: termo, shine: 0.45, skin: 0.3 }),
    drum(T, [0, 4.5, 0], 1.45, 0.55, 0.25, metal),
    drum(T, [0, 5.7, 0], 1.15, 0.8, 0.35, { color: '#2c2a32', skin: 0.3 }),
    drum(T, [0, -4.1, 0], 1.8, 0.35, 0.2, metal),
    ball(M, [0, 0, 0], [1.6, 1.75, 1.6], { color: mate, skin: 0.8, cut: (x, y) => 1.25 - y }),
    ring(M, [0, 1.15, 0], 1.05, 0.34, metal),
    ball(M, [0, 1, 0], [0.95, 0.45, 0.95], { color: '#7d9a45', bump: (x, y, z) => 0.12 * Math.sin(x * 7) * Math.sin(z * 7) }),
    roll(M, [-0.1, 0.9, 0], [-1.7, 4.1, 0.2], 0.24, 0.24, { ...metal, g: 'bombilla', k: 0.2 }),
    roll(M, [-1.7, 4.1, 0.2], [-2.5, 4.5, 0.2], 0.24, 0.2, { ...metal, g: 'bombilla', k: 0.2 }),
  ];
}

/** La bandeja del mozo, sobre la palma: dos cafés, un vaso de soda y medialunas. */
export function bandeja(arm, S) {
  const h = palma(arm);
  const T = { ...FLOOR, s: S.k, o: add(h, [0.6, 2.3, 0]) };
  const metal = { color: '#bcc2cc', shine: 0.8, skin: 0.1 };
  const cup = (x, z) => [
    drum(T, [x, 0.75, z], 1.75, 0.16, 0.12, { color: '#f7f3ea', skin: 0.2, shine: 0.3 }),
    lathe(joint(T, [x, 0.9, z], {}), [[0, 0.8, 0.8], [0.9, 1.15, 1.15], [1.9, 1.3, 1.3]], 0.25, { color: '#f7f3ea', skin: 0.2, shine: 0.4 }),
    drum(T, [x, 2.78, z], 1.02, 0.16, 0.08, { color: '#5a3320', skin: 0.1, shine: 0.4 }),
    ring(joint(T, [x + 1.55, 1.95, z], { lean: Math.PI / 2, yaw: Math.PI / 2 }), [0, 0, 0], 0.55, 0.22, { color: '#f7f3ea', skin: 0.1 }),
  ];
  const croissant = (x, z, turn) => {
    const F = joint(T, [x, 1.15, z], { yaw: turn });
    return [-0.95, -0.35, 0.35, 0.95].slice(1).map((a, i) => roll(F, [Math.sin([-0.95, -0.35, 0.35, 0.95][i]) * 1.5, 0, Math.cos([-0.95, -0.35, 0.35, 0.95][i]) * 1.5 - 1.2], [Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5 - 1.2], i === 0 ? 0.45 : 0.8, i === 2 ? 0.45 : 0.8, { color: (px) => mixColor([0.8, 0.5, 0.2], [0.93, 0.7, 0.36], 0.5 + 0.5 * Math.sin(px * 6)), g: `medialuna${x}`, k: 0.4, skin: 0.6, shine: 0.3 }));
  };
  return [
    drum(T, [0, 0, 0], 6.2, 0.26, 0.2, metal),
    ring(T, [0, 0.35, 0], 6.05, 0.34, metal),
    cup(-2.9, 1.6),
    cup(2.6, 2.4),
    // El vasito de soda.
    lathe(joint(T, [0.3, 0.4, -2.6], {}), [[0, 0.95, 0.95], [3.4, 1.2, 1.2]], 0.2, { color: '#cfe6ee', shine: 0.9, skin: 0 }),
    croissant(0.2, 2.9, 0.4),
    croissant(3.6, -1.4, 1.2),
  ];
}

/** La guitarra en su funda, colgada en la espalda. */
export function guitarra(S, { color = '#6a4a34', trim = '#e0b95a' } = {}) {
  // De canto no se reconoce: cuelga un poco al costado, con la tapa hacia quien mira.
  const F = joint(S.chest, [-6.8, 3.6, 0.5], { yaw: -0.62, lean: -0.24 });
  const T = 1.5;
  const outline = (x, y) => {
    // La caja (dos curvas), el mástil y el clavijero.
    const low = Math.hypot(x / 1.02, y + 1.2) - 5;
    const high = Math.hypot(x, y - 5.6) - 3.7;
    const k = 3.2;
    const t = Math.max(0, k - Math.abs(low - high)) / k;
    const body = Math.min(low, high) - t * t * k * 0.18;
    const neck = Math.max(Math.abs(x) - 1.35, Math.abs(y - 13.5) - 6);
    const head = Math.max(Math.abs(x) - 1.9, Math.abs(y - 20.2) - 2.1);
    return Math.min(body, neck, head);
  };
  const flat = (x, y, z) => {
    // De frente (z) se ve la forma; de costado, el espesor.
    const a = outline(x, y) + 0.7;
    const b = Math.abs(z) - T + 0.7;
    return (Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.7) * 0.9;
  };
  const strap = [S.over(4, -2.6, 0.2).o, S.over(8, -0.6, 0.35).o, S.over(11.6, 1.8, 0.35).o, at(S.chest, 0.2, 14.4, 3.4), at(S.chest, -3, 13.4, 3.6)];
  return [
    piece(F, flat, 24, { mid: [0, 7, 0], color, skin: 1, shine: 0.25 }),
    // El vivo del borde y dos calcomanías.
    piece(F, (x, y, z) => Math.hypot(outline(x, y), Math.abs(z) - T + 0.25) - 0.3, 24, { mid: [0, 7, 0], color: darker(color, 0.35), skin: 0.4 }),
    ball(F, [-1.6, -1.6, T], [1.5, 1.5, 0.3], { color: '#e8653f', skin: 0.3 }),
    ball(F, [1.8, 0.7, T], [1.15, 1.15, 0.3], { color: '#56b0c4', skin: 0.3 }),
    ball(F, [0.9, -3.6, T], [0.95, 0.95, 0.3], { color: trim, skin: 0.3 }),
    cordon(strap, 0.62 * S.k, { color: darker(color, 0.3), g: 'cinta' }, 4),
  ];
}

/** Cámara de fotos colgada del cuello. */
export function camara(S) {
  const F = joint(S.over(5.6, 0.3, 1.5), [0, 0, 0], { lean: 0.08 });
  return [
    block(F, [0, 0, 0], [1.3, 1.75, 2.7], 0.6, { color: '#2c2930', skin: 0.5, shine: 0.3 }),
    block(F, [0, 1.8, 0.3], [0.9, 0.6, 1], 0.3, { color: '#3c3842', skin: 0.4 }),
    drum(joint(F, [1.7, -0.1, 0], { lean: Math.PI / 2 }), [0, 0, 0], 1.4, 0.9, 0.3, { color: '#46424c', skin: 0.3, shine: 0.4 }),
    drum(joint(F, [2.6, -0.1, 0], { lean: Math.PI / 2 }), [0, 0, 0], 0.98, 0.16, 0.1, { color: '#7fb6d6', skin: 0, shine: 1 }),
    ball(F, [0.3, 1.8, 1.8], [0.45, 0.4, 0.45], { color: '#c9463c' }),
    ...[1, -1].map((s) => cordon([at(F, -0.2, 1, s * 2.5), S.over(9, s * 2.7, 0.35).o, S.over(12.4, s * 2.6, 0.45).o, at(S.chest, -1.2, 14.6, s * 2.2)], 0.36 * S.k, { color: '#3a3038', g: `tirita${s}` }, 5)),
  ];
}

/** Maletín en la mano. */
export function maletin(arm, { color = '#6a4128' } = {}) {
  const hand = palma(arm);
  const F = joint({ ...FLOOR, o: add(hand, [0.1, -4.4, 0]) }, [0, 0, 0], { yaw: 0.2 });
  return [
    block(F, [0, -0.6, 0], [4.7, 3.1, 1.25], 0.6, { color, skin: 0.9, shine: 0.3 }),
    block(F, [0, 0.6, 0], [4.78, 1.9, 1.33], 0.55, { color: darker(color, 0.12), skin: 0.8, shine: 0.3 }),
    ...[-2.6, 2.6].map((x) => block(F, [x, -1, 1.3], [0.5, 0.75, 0.3], 0.2, { color: '#e0b95a', shine: 0.7, skin: 0.2 })),
    cordon([at(F, -1.7, 2.4, 0), at(F, -1.4, 3.9, 0), at(F, 1.4, 3.9, 0), at(F, 1.7, 2.4, 0)], 0.42, { color: darker(color, 0.25), g: 'manija' }, 4),
  ];
}

/** Manojo de llaves en la cintura. */
export const llaves = (S) => {
  const F = joint(S.slice(0.4), [2.4, 0, 5], {});
  return [
    ring(joint(F, [0, -0.6, 0.4], { roll: Math.PI / 2 }), [0, 0, 0], 0.85, 0.26, { color: '#c9ccd4', shine: 0.7, skin: 0.1 }),
    ...[-0.5, 0.1, 0.6].map((x, i) => roll(F, [x, -1.5, 0.6 + i * 0.12], [x * 2.1, -3.6 + (i % 2) * 0.5, 0.6 + i * 0.16], 0.4, 0.28, { color: i === 1 ? '#c9ccd4' : '#e0b43f', shine: 0.7, skin: 0.1 })),
  ];
};

/** Una correa de perro en la mano, sin perro. */
export const correa = (arm, { color = '#3f7ac2' } = {}) => {
  const h = palma(arm);
  return [
    cordon([add(h, [-0.3, 0.8, 1.6]), add(h, [1.6, -2.6, 2]), add(h, [0.4, -7.6, 2.2]), add(h, [1.9, -11, 2.1])], 0.4, { color, g: 'correa' }, 6),
    ring(joint({ ...FLOOR, o: add(h, [2.3, -13, 2.1]) }, [0, 0, 0], { roll: Math.PI / 2 - 0.5 }), [0, 0, 0], 1.8, 0.5, { color: darker(color, 0.15) }),
  ];
};

export { lathe, lighter, mix3 };
