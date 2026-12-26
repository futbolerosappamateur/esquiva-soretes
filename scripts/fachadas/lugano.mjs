// Las casas de Villa Lugano: los monoblocks con la ropa al sol, casas a medio ampliar con los
// fierros esperando el otro piso, talleres (el Autódromo queda ahí nomás), chipá, salteñas y
// cumbia; y la casita suiza y los aviones, por cómo empezó el barrio. Se arman igual que las
// demás (ver casas.mjs). Todo inventado: ni marcas, ni escudos, ni murales de nadie.
import { both, cut, join, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { lamparitas, pintado, pts, soga, tabla } from './boca.mjs';
import { esquina, local } from './casas.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { hormigon, neon } from './palermo.mjs';
import { blob, brickWall, bush, chip, crack, darker, door, flowerBox, foliage, H, houseNumber, intercom, lighter, meter, molding, painted, plinth, pot, rect, rgb, ring, rod, shimmer, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

const FULL = 140;

// ================================================================== materiales

/** Ladrillo hueco sin revocar, con la mezcla que se escapa. */
const huecos = (x0, x1, u0, u1, seed) => brickWall(x0, x1, u1, { from: u0, seed, size: [17, 9], joint: 1.2, colors: ['#c9683f', '#b95a34', '#d67a4e'], mortar: '#b9b2a6' });

/** Bloques de cemento. */
const bloques = (x0, x1, u0, u1, seed) => brickWall(x0, x1, u1, { from: u0, seed, size: [22, 11], joint: 0.9, colors: ['#b7b5ae', '#aaa8a1', '#c3c1ba'], mortar: '#8f8d87' });

/** Azulejitos de colores, los del frente de los sesenta. */
const venecitas = (x0, x1, u0, u1, colors, seed, step = 3.6) => ({
  d: rect(x0, u0, x1, u1, 0.4),
  color: (x, y) => mixColor(rgb(colors[Math.floor(hash(Math.floor(x / step), Math.floor(y / step), seed) * colors.length)]), [1, 1, 1], 0.12 * hash(Math.floor(x / step), Math.floor(y / step), seed + 1)),
  h: (x, y) => {
    const e = (v) => Math.min(((v % step) + step) % step, step - (((v % step) + step) % step));
    return 0.6 * smooth(0.1, 0.6, Math.min(e(x), e(y)));
  },
  skin: 0.2,
  shine: 0.5,
  flat: true,
});

/** Los fierros de las columnas, esperando el piso que falta. */
const fierros = (xs, u) => xs.flatMap((x, i) => [
  { d: join(0, ...[-3, 0, 3].map((dx, k) => rod(x + dx, u, x + dx + 1.4 * (hash(i, k, 7) - 0.5), u + 13 + 5 * hash(i, k, 3), 0.55))), color: hex('#8a4a2c'), tall: 1, bevel: 0.6, skin: 0.4, shine: 0.1, cast: 1.6 },
  { d: rect(x - 5, u - 8, x + 5, u + 2, 0.6), color: painted('#b4b1aa', 2600 + i), tall: 2, bevel: 1, skin: 0.8, cast: 2 },
]);

/** Pared calada: los ladrillos con agujeros de las escaleras de los edificios. */
const calado = (x0, x1, u0, u1, color, step = 9) => {
  const [nx, nu] = [Math.round((x1 - x0) / step), Math.round((u1 - u0) / step)];
  const [sx, su] = [(x1 - x0) / nx, (u1 - u0) / nu];
  const holes = Array.from({ length: nx * nu }, (_, i) => {
    const [cx, cu] = [x0 + ((i % nx) + 0.5) * sx, u0 + (Math.floor(i / nx) + 0.5) * su];
    return rect(cx - sx * 0.31, cu - su * 0.31, cx + sx * 0.31, cu + su * 0.31, 1);
  });
  return [
    { d: cut(rect(x0, u0, x1, u1, 0.8), join(0, ...holes)), color: painted(color, 2611, { damp: 0.1 }), tall: 2, bevel: 1.1, skin: 0.5, cast: 2.4 },
    { d: rect(x0, u0, x1, u1, 0.6), color: hex('#3a3444'), h: () => -2, skin: 0, flat: true, lit: hex('#f2b45e') },
  ];
};

/** Antena de disco. */
const disco = (x, u, s = 1) => [
  { d: join(0, rod(x, u, x + 5 * s, u - 1.6 * s, 0.5), blob(x + 5 * s, u - 1.6 * s, 1.2 * s)), color: hex('#6e6c70'), tall: 2.4, bevel: 0.7, skin: 0.1, cast: 1.6 },
  { d: blob(x, u, 6.4 * s, 7.4 * s), color: (px, py) => mixColor(hex('#e9e6de'), hex('#b8b6b0'), smooth(1, 7 * s, Math.hypot(px - x, py - Y(u)))), tall: 1.8, bevel: 2.4, skin: 0.3, shine: 0.3, cast: 3.4 },
];

/** Latas viejas con plantas, contra la pared. */
const latas = (xs, seed) => xs.flatMap((x, i) => [
  ...bush(x, 16, 6.4, 6, seed + i, { leaves: 18, size: 2.8, flowers: [['#e8433a', '#f0799a'], ['#f4c93a'], ['#ffffff', '#f7a8c4']][i % 3], blooms: 5 }),
  { d: rect(x - 4.6, 0, x + 4.6, 11.4, 0.8), color: (px, py) => mixColor(rgb(['#e8b03a', '#3f8fc4', '#d9483a'][i % 3]), [1, 1, 1], H - py > 4 && H - py < 7.4 ? 0.65 : 0.06), tall: 2.4, bevel: 2.2, skin: 0.3, shine: 0.45, cast: 2.2 },
]);

// ================================================================== autos y aviones

/** Las partes de un auto de carrera de los de antes, de costado: `x` es el medio. */
function formasAuto(x, u, s) {
  const P = (dx, dy) => [x + dx * s, u + dy * s];
  const wheel = (dx) => blob(...P(dx, 5), 5 * s);
  return {
    body: join(0.8 * s, pts(P(-31, 6), P(-30, 13), P(-18, 15), P(16, 14), P(30, 10), P(32, 6), P(28, 4), P(-28, 4)), rect(...P(-30, 5), ...P(30, 11), 2 * s)),
    cabin: join(0.6 * s, pts(P(-17, 14), P(-10, 22), P(5, 22), P(14, 14))),
    glass: join(0, pts(P(-13, 15), P(-8.6, 20.6), P(-3.4, 20.6), P(-3.4, 15)), pts(P(-1.6, 15), P(-1.6, 20.6), P(4, 20.6), P(10.4, 15))),
    wing: join(0, rect(...P(-33, 17.4), ...P(-23, 19.4), 0.6 * s), rod(...P(-28, 13), ...P(-28, 18), 0.8 * s)),
    wheels: join(0, wheel(-18), wheel(19)),
    hubs: join(0, blob(...P(-18, 5), 2.3 * s), blob(...P(19, 5), 2.3 * s)),
    disc: blob(...P(-2, 9), 4.4 * s),
    stripe: both(rect(...P(-32, 7.4), ...P(32, 10), 0.2), join(0.8 * s, pts(P(-31, 6), P(-30, 13), P(-18, 15), P(16, 14), P(30, 10), P(32, 6), P(28, 4), P(-28, 4)))),
    lamp: blob(...P(29, 9.6), 1.6 * s, 1.4 * s),
  };
}

/** Un auto de carrera de verdad (bueno, de plastilina). */
function auto(x, u, s, color, stripe = '#ffffff') {
  const a = formasAuto(x, u, s);
  return [
    { d: a.hubs, color: hex('#d9dde2'), tall: 3.6, bevel: 1.4, skin: 0.1, shine: 0.8 },
    { d: a.wheels, color: hex('#2b2830'), tall: 3.2, bevel: 1.6, skin: 0.5, shine: 0.1, cast: 2.4 },
    { d: a.lamp, color: hex('#ffe9a0'), tall: 3.4, bevel: 1.2, skin: 0, shine: 0.8, lit: hex('#fff3c4') },
    { d: a.disc, color: hex('#ffffff'), tall: 3.1, bevel: 0.8, skin: 0.2 },
    { d: a.stripe, color: rgb(stripe), tall: 2.9, bevel: 0.6, skin: 0.2, shine: 0.4 },
    { d: a.glass, color: hex('#5f8796'), tall: 2.6, bevel: 0.6, skin: 0, shine: 0.8 },
    { d: join(0, a.cabin, a.wing), color: darker(color, 0.06), tall: 2.2, bevel: 1.6, skin: 0.3, shine: 0.6, cast: 2.4 },
    { d: a.body, color: rgb(color), tall: 2.8, bevel: 2.4, skin: 0.3, shine: 0.6, cast: 3 },
  ];
}

/** El mismo auto, pintado en una pared. */
function autoPintado(x, u, s, color, seed, stripe = '#ffffff') {
  const a = formasAuto(x, u, s);
  return [
    pintado(a.hubs, '#e9e6de', seed), pintado(a.wheels, '#2b2830', seed + 1), pintado(a.lamp, '#ffe08a', seed + 2), pintado(a.disc, '#ffffff', seed + 3),
    pintado(a.stripe, stripe, seed + 4), pintado(a.glass, '#bfe0ea', seed + 5), pintado(join(0, a.cabin, a.wing), darker(color, 0.12), seed + 6), pintado(a.body, color, seed + 7),
  ];
}

/** Un biplano de costado, volando para la derecha. */
function formasAvion(x, u, s) {
  const P = (dx, dy) => [x + dx * s, u + dy * s];
  return {
    body: join(1.4 * s, pts(P(-26, 3), P(-26, 6), P(8, 8), P(18, 6), P(18, -4), P(6, -6)), blob(...P(14, 1), 7 * s, 6 * s)),
    tail: join(0.6 * s, pts(P(-28, 3), P(-31, 14), P(-24, 14), P(-18, 5)), rect(...P(-32, 2.4), ...P(-20, 4.4), 0.6 * s)),
    wings: join(0, rect(...P(-7, 15), ...P(15, 18), 1.4 * s), rect(...P(-9, -5), ...P(13, -2), 1.4 * s)),
    struts: join(0, rod(...P(-4, -3), ...P(-2, 16), 0.6 * s), rod(...P(9, -3), ...P(11, 16), 0.6 * s), rod(...P(5, -6), ...P(2, -12), 0.7 * s), rod(...P(5, -6), ...P(9, -12), 0.7 * s)),
    wheel: blob(...P(5.6, -13), 3.4 * s),
    prop: join(0, blob(...P(23, 12), 1.5 * s, 9 * s), blob(...P(23, -10), 1.5 * s, 9 * s), blob(...P(22, 1), 2.4 * s)),
    pilot: blob(...P(-3, 11), 3.6 * s),
    scarf: join(0.4, rod(...P(-6, 8.4), ...P(-14, 10.6), 1.1 * s), rod(...P(-14, 10.6), ...P(-20, 8.6), 0.9 * s)),
  };
}
function avionPintado(x, u, s, color, seed) {
  const a = formasAvion(x, u, s);
  const P = (dx, dy) => [x + dx * s, u + dy * s];
  return [
    pintado(join(0, blob(...P(-1.6, 11.4), 1.3 * s)), '#2b2830', seed), pintado(a.pilot, '#a8683a', seed + 1), pintado(a.scarf, '#e8453a', seed + 2),
    pintado(a.struts, '#5a4a44', seed + 3), pintado(a.wings, lighter(color, 0.25), seed + 4), pintado(a.prop, '#8a5a34', seed + 5), pintado(a.wheel, '#2b2830', seed + 6), pintado(a.tail, lighter(color, 0.25), seed + 7), pintado(a.body, color, seed + 8),
  ];
}

const nube = (x, u, s, seed) => pintado(join(2, blob(x, u, 9 * s, 5 * s), blob(x + 9 * s, u + 2.4 * s, 8 * s, 6 * s), blob(x + 18 * s, u, 8 * s, 4.4 * s)), '#f7f3ea', seed);

/** Bandera a cuadros. */
const aCuadros = (d, step = 4) => ({ d, color: (x, y) => ((Math.floor(x / step) + Math.floor(y / step)) % 2 ? hex('#2b2830') : hex('#f4f1e8')), h: () => 0.4, skin: 0.4, shine: 0.05, flat: true });

// ================================================================== casas

/** Una entrada de vidrio con su marco, para los edificios. */
const entrada = (x0, x1, top, color, seed) => {
  const hall = rect(x0, 2, x1, top, 0.6);
  const m = (x0 + x1) / 2;
  return [
    { d: rect(m + 1.6, 24, m + 3.4, 54, 0.6), color: hex('#e8e4da'), tall: 2, bevel: 0.8, skin: 0, shine: 0.7, cast: 2.4 },
    { d: cut(hall, join(0, rect(x0 + 2.4, 5, m - 1.4, top - 2.4, 0.5), rect(m + 1.4 + 3, 5, x1 - 2.4, top - 2.4, 0.5))), color: rgb(color), tall: 1.6, bevel: 1, skin: 0.3, shine: 0.4, cast: 3 },
    shimmer(hall, { k: 0.34 }),
    ...c.indoors([
      // Los buzones.
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ d: rect(x0 + 6 + (i % 2) * 7, 36 + Math.floor(i / 2) * 6.4, x0 + 12 + (i % 2) * 7, 41 + Math.floor(i / 2) * 6.4, 0.6), color: hex('#c9973c'), tall: 1.2, bevel: 0.8, skin: 0.1, shine: 0.5 })),
      ...pot(x1 - 10, seed, { kind: 'lengua', size: 0.75, color: '#d9604a' }),
    ]),
    { d: hall, color: (x, y) => (H - y < 9 ? hex('#8d8a84') : hex('#e6dcc0')), h: () => -3, skin: 0.2, flat: true, lit: hex('#ffd792') },
  ];
};

/** Un balcón de monoblock: losa, antepecho de color y lo que cada uno puso. */
const balconMono = (x0, x1, color, seed, cosas = []) => [
  ...cosas,
  { d: rect(x0 - 1, 113.4, x1 + 1, 116, 0.7), color: hex('#d8d5cc'), tall: 3.4, bevel: 1, skin: 0.4, cast: 3 },
  { d: rect(x0, 98, x1, 114, 0.8), color: painted(color, seed), tall: 2.8, bevel: 1.2, skin: 0.6, cast: 6 },
  { d: rect(x0 - 2, 93, x1 + 2, 98.4, 0.8), color: painted('#c6c3ba', seed + 1, { damp: 0.1 }), tall: 3.6, bevel: 1.4, skin: 0.6, cast: 9 },
  { d: rect(x0, 98, x1, FULL, 0.4), color: hex('#4a4656'), h: () => -2.4, skin: 0, flat: true, lit: hex('#f6c67a') },
];

/** El monoblock: hormigón, balcones de colores con la ropa al sol y la entrada con los buzones. */
function monoblock() {
  const W = 236;
  return {
    w: W,
    wall: '#c4c1b8',
    top: FULL,
    parts: [
      ...balconMono(8, 72, '#e8a03a', 2621, soga(12, 68, 129, [['camiseta', '#f4efe2'], ['toalla', '#3f8fc4', '#dcecf4'], ['medias', '#e8453a']], 2623)),
      ...balconMono(84, 152, '#d9604a', 2625, [...bush(98, 119, 9, 7, 2627, { leaves: 22, size: 3, flowers: ['#f0799a', '#ffffff'], blooms: 6, drop: 6 }), ...disco(136, 124)]),
      ...balconMono(164, 228, '#3f9a94', 2629, soga(168, 224, 129, [['pantalon', '#4a63a0'], ['camiseta', '#f2c53a', '#2f7f5f'], ['camiseta', '#e8567a']], 2631)),
      ...f.sign(88, 148, 78, 89, 'TIRA 14', { bg: '#2f5f78', fg: '#ffffff', cap: 6.6, seed: 2633, out: 1 }),
      ...intercom(80, 44, 8),
      ...entrada(92, 144, 74, '#2f5f78', 2635),
      ...calado(12, 40, 16, 84, '#d8d2c0', 9.4),
      ...windowAt(62, 40, 26, 32, { trim: '#dedbd2', frame: '#f4f1e8', curtain: '#f6e3b8', seed: 2637 }),
      ...windowAt(176, 40, 30, 32, { trim: '#dedbd2', frame: '#f4f1e8', blind: ['#e4e0d4', 0.45], seed: 2639 }),
      ...windowAt(212, 40, 26, 32, { trim: '#dedbd2', frame: '#f4f1e8', curtain: '#cfe6ea', bars: { step: 5.4 }, seed: 2641 }),
      plinth(0, W, 14, '#8d8a84', { seed: 2643 }),
      hormigon(0, W, -3, FULL, 2645, '#c8c5bc', [58, 46]),
    ],
    lamps: [],
  };
}

/** Otro monoblock, con la franja de colores y los nidos de la escalera. */
function monoblockCeleste() {
  const W = 212;
  return {
    w: W,
    wall: '#a9cfdc',
    top: FULL,
    parts: [
      ...f.airCon(150, 104),
      ...windowAt(38, 104, 34, 40, { trim: '#f4f1e8', frame: '#ffffff', curtain: '#fbe3a8', seed: 2651 }),
      ...windowAt(186, 104, 30, 40, { trim: '#f4f1e8', frame: '#ffffff', blind: ['#e4e0d4', 0.5], seed: 2653 }),
      ...calado(84, 124, 98, FULL, '#f4f1e8', 10),
      ...f.sign(76, 132, 79, 90, 'EDIFICIO 7', { bg: '#f2bf3a', fg: '#2f3f6a', cap: 6, seed: 2655, out: 1 }),
      ...entrada(80, 128, 75, '#e8653f', 2657),
      ...intercom(69, 44, 8),
      ...windowAt(36, 36, 36, 36, { trim: '#f4f1e8', frame: '#ffffff', bars: { step: 5.6, color: '#f4f1e8' }, lace: true, seed: 2659 }),
      ...windowAt(172, 36, 40, 36, { trim: '#f4f1e8', frame: '#ffffff', bars: { step: 5.6, color: '#f4f1e8' }, curtain: '#f7cdb8', seed: 2661 }),
      ...latas([148, 200], 2663),
      // Las tres franjas de colores que cruzan el edificio.
      ...[['#e8653f', 92], ['#f2bf3a', 87.6], ['#3f8fc4', 83.2]].map(([k, u], i) => pintado(rect(0, u, W, u + 4.2, 0.2), k, 2665 + i)),
      plinth(0, W, 14, '#7fa6b4', { seed: 2669 }),
      wall(0, W, FULL, '#aed4e0', { seed: 2671 }),
    ].flat(),
    lamps: [],
  };
}

/** Casa a medio ampliar: abajo pintada y prolija, arriba el ladrillo hueco y los fierros. */
function casaAmpliada() {
  const W = 204;
  return {
    w: W,
    wall: '#7ab86f',
    top: 126,
    parts: [
      ...fierros([10, 74, 138, 194], 128),
      ...houseNumber(121, 68, '4312'),
      ...wallLamp(117, 82, 1),
      ...door(96, 34, 74, '#8a4a2c', { trim: '#f6efdc', rows: [[0.05, 0.4, 1], [0.46, 0.95, 2]], seed: 2681, step: 5 }),
      ...windowAt(42, 36, 38, 40, { trim: '#f6efdc', frame: '#8a4a2c', bars: { step: 5.4, hoops: true }, lace: true, seed: 2683 }),
      ...f.rollShutter(140, 194, 0, 70, '#e4e0d4', { seed: 2685 }),
      f.frameAround(140, 194, 70, '#f6efdc', { seed: 2687, border: 3.4 }),
      ...latas([14, 70], 2689),
      ...disco(166, 110, 0.95),
      // Arriba: el hueco de la ventana, tapado con un nailon.
      { d: rect(56, 100, 98, 124, 0.6), color: (x, y) => mixColor(hex('#8fc4d9'), hex('#dff0f4'), clamp(0.5 + fbm(x, y * 0.6, 7, 3, 2691))), h: (x, y) => 0.7 * fbm(x, y, 6, 2, 2692) - 0.8, skin: 0.1, shine: 0.7, lit: hex('#f6c67a') },
      tabla(53, 97, 101, 100, '#c98d4e', 2693, { cast: 2.4 }),
      f.slab(-1, W + 1, 89, '#c6c3ba', { seed: 2695, thick: 5.6, cast: 6 }),
      huecos(0, W, 92, 126, 2697),
      plinth(0, W, 14, '#5a8f5a', { seed: 2699 }),
      wall(0, W, 92, '#80be74', { seed: 2701 }),
    ].flat(),
    lamps: [{ x: 126, up: 79, r: 44, k: 1 }],
  };
}

/** La casita suiza: madera oscura, techo a dos aguas y geranios, como la soñó el que fundó el barrio. */
function casitaSuiza() {
  const W = 192;
  const roof = pts([-4, 84], [W + 4, 84], [W / 2, 132]);
  const gable = pts([12, 84], [W - 12, 84], [W / 2, 123]);
  const corazon = (x, u, s) => join(0.3, blob(x - 1.6 * s, u, 1.9 * s), blob(x + 1.6 * s, u, 1.9 * s), pts([x - 3.3 * s, u - 0.7 * s], [x + 3.3 * s, u - 0.7 * s], [x, u - 4.6 * s]));
  return {
    w: W,
    wall: '#f3ead2',
    top: 104,
    parts: [
      ...houseNumber(124, 66, '1908'),
      ...door(96, 36, 72, '#a8452f', { trim: '#7a4a2c', rise: 8, rows: [[0.05, 0.5, 1], [0.56, 0.9, 1]], seed: 2711, step: 5 }),
      ...flowerBox(38, 28, 40, 2713, { flowers: ['#e8433a', '#f0556a', '#ffffff'], color: '#7a4a2c' }),
      ...windowAt(38, 38, 28, 34, { trim: '#7a4a2c', frame: '#ffffff', shutter: '#3f8f5a', lace: true, seed: 2715 }),
      ...flowerBox(154, 28, 40, 2717, { flowers: ['#e8433a', '#f0556a', '#ffffff'], color: '#7a4a2c' }),
      ...windowAt(154, 38, 28, 34, { trim: '#7a4a2c', frame: '#ffffff', shutter: '#3f8f5a', lace: true, seed: 2719 }),
      // La ventanita del altillo y los corazones calados.
      ...windowAt(96, 90, 24, 20, { trim: '#f3ead2', frame: '#ffffff', curtain: '#f7d0d0', seed: 2721 }),
      ...[60, 132].map((x) => ({ d: corazon(x, 95, 1.1), color: hex('#3a2018'), h: () => -0.8, skin: 0, flat: true, lit: hex('#ffcf78') })),
      { d: cut(roof, gable), color: wood('#8a5434', 2723), tall: 3.4, bevel: 1.6, skin: 0.5, cast: 7 },
      { d: gable, color: (x, y) => mixColor(wood('#9c6238', 2725)(x, y), [0.2, 0.1, 0.05], 0.5 * smooth(0.7, 0.1, Math.abs((((x % 8) + 8) % 8) - 4) < 3.4 ? 1 : 0)), h: (x) => -0.8 * smooth(3.4, 4, Math.abs((((x % 8) + 8) % 8) - 4)), skin: 0.5, shine: 0.08, cast: 2 },
      tabla(-1, 80, W + 1, 86, '#8a5434', 2727, { cast: 5, tall: 2.4 }),
      ...[8, 66, 126, W - 8].map((x, i) => tabla(x - 2.4, 13, x + 2.4, 81, '#8a5434', 2729 + i, { cast: 2 })),
      plinth(0, W, 13, '#a39a8a', { seed: 2735 }),
      wall(0, W, 82, '#f5edd6', { seed: 2737 }),
      ...f.chimney(150, 100, 24),
    ].flat(),
    lamps: [],
  };
}

/** Casa de venecitas celestes y verdes, con la parra en la entrada. */
function casaVenecitas() {
  const W = 196;
  return {
    w: W,
    wall: '#6fb5b0',
    top: 108,
    parts: [
      ...foliage(join(3, blob(60, 98, 32, 7), blob(104, 100, 28, 7), blob(30, 90, 12, 9)), 2741, { size: 4.2, greens: ['#7ab457', '#5a9c46', '#9ccf5a'] }),
      // Los racimos.
      ...[[46, 88], [72, 87], [98, 89]].flatMap(([x, u], i) => [{ d: join(0, ...Array.from({ length: 9 }, (_, k) => { const r = k < 4 ? 0 : k < 7 ? 1 : 2; const n = [k, k - 4, k - 7][r]; return blob(x + (n - [1.5, 1, 0.5][r]) * 2.7, u - r * 2.6, 1.6); })), color: hex(i % 2 ? '#8a4fa8' : '#6f3f8f'), tall: 3, bevel: 1.5, skin: 0.2, shine: 0.5, cast: 2 }]),
      ...[24, 122].map((x, i) => ({ d: rect(x - 1.4, 0, x + 1.4, 98, 0.5), color: hex('#f4f1e8'), tall: 3, bevel: 1.2, skin: 0.3, shine: 0.3, cast: 5, id: i })),
      ...houseNumber(110, 64, '2750'),
      ...door(88, 34, 72, '#e8b03a', { trim: '#f4f1e8', rows: [[0.05, 0.95, 4]], seed: 2743, step: 4 }),
      ...windowAt(46, 36, 30, 38, { trim: '#f4f1e8', frame: '#e8653f', lace: true, bars: { step: 5.4, color: '#f4f1e8' }, seed: 2745 }),
      ...windowAt(160, 34, 46, 42, { trim: '#f4f1e8', frame: '#e8653f', blind: ['#e4e0d4', 0.4], panes: 3, seed: 2747 }),
      ...pot(130, 2749, { kind: 'lengua', size: 0.85, color: '#e8653f' }),
      f.slab(-2, W + 2, 104, '#f4f1e8', { seed: 2751, thick: 5, cast: 8 }),
      venecitas(0, 122, 13, 104, ['#5fb0a8', '#7fc4bc', '#4f9a9a', '#9bd4c8', '#e8e4d0'], 2753),
      plinth(0, W, 13, '#4a7f80', { seed: 2755 }),
      wall(0, W, 106, '#f1ddc0', { seed: 2757 }),
    ].flat(),
    lamps: [],
  };
}

/** La casa del que se quedó con la hélice: rosa viejo, con el avioncito de veleta. */
function casaHelice() {
  const W = 186;
  const a = formasAvion(142, 119, 0.5);
  return {
    w: W,
    wall: '#e79a84',
    top: 104,
    parts: [
      // La veleta.
      { d: join(0, a.prop, a.struts), color: hex('#5a4a44'), tall: 2, bevel: 0.8, skin: 0.2 },
      { d: a.wings, color: hex('#f2bf3a'), tall: 2.2, bevel: 1, skin: 0.3, shine: 0.3 },
      { d: join(0.4, a.body, a.tail), color: hex('#d9483a'), tall: 2, bevel: 1.8, skin: 0.3, shine: 0.4 },
      { d: rod(142, 104, 142, 117, 0.8), color: hex('#5a4a44'), tall: 1.4, bevel: 0.8, skin: 0.1 },
      // La hélice de madera, colgada sobre la puerta.
      { d: blob(92, 89, 2.6), color: hex('#d9b04a'), tall: 3, bevel: 1.8, skin: 0.1, shine: 0.7 },
      { d: join(1, blob(80, 90, 13, 2.6), blob(104, 88, 13, 2.6)), color: wood('#a8642f', 2761, { across: true }), tall: 2.4, bevel: 2, skin: 0.4, shine: 0.45, cast: 3 },
      ...houseNumber(120, 66, '1910'),
      ...door(92, 36, 74, '#2f6f82', { trim: '#fff1dc', rows: [[0.05, 0.36, 2], [0.42, 0.95, 2]], seed: 2763, step: 5, slot: true }),
      ...windowAt(38, 36, 32, 42, { trim: '#fff1dc', frame: '#2f6f82', shutter: '#2f6f82', lace: true, seed: 2765 }),
      ...windowAt(150, 36, 32, 42, { trim: '#fff1dc', frame: '#2f6f82', shutter: '#2f6f82', curtain: '#fbe3a8', seed: 2767 }),
      ...pot(64, 2769, { size: 0.85, color: '#f2bf3a', flowers: ['#ffffff', '#f0799a'] }),
      molding(0, W, [[100, 104, 3], [97.6, 100.4, 1.6]], '#fff1dc', { seed: 2771, cast: 5 }),
      ...chip(18, 74, 8, 8, 2773),
      plinth(0, W, 14, '#c47a68', { seed: 2775 }),
      wall(0, W, 103, '#ea9f88', { seed: 2777 }),
    ].flat(),
    lamps: [],
  };
}

/** Dos plantas de ladrillo a la vista, con la escalera por afuera y la reja verde. */
function casaLadrillos() {
  const W = 218;
  return {
    w: W,
    wall: '#b9603f',
    top: FULL,
    parts: [
      ...f.balcony(120, 208, 100, { color: '#e9e4d6', iron: '#2f7f5f', seed: 2781, plants: { dx: 0, flowers: ['#e8433a', '#ffffff'] } }),
      ...windowAt(164, 101, 38, 48, { trim: '#e9e4d6', frame: '#ffffff', sill: false, curtain: '#fbe3a8', seed: 2783 }),
      ...windowAt(50, 108, 40, 40, { trim: '#e9e4d6', frame: '#ffffff', blind: ['#e4e0d4', 0.35], seed: 2785 }),
      ...houseNumber(121, 66, '5021'),
      ...door(98, 34, 74, '#2f7f5f', { trim: '#e9e4d6', rows: [[0.05, 0.3, 1], [0.36, 0.95, 2]], seed: 2787, step: 4 }),
      ...windowAt(44, 36, 42, 38, { trim: '#e9e4d6', frame: '#ffffff', bars: { step: 5.6, color: '#2f7f5f' }, lace: true, seed: 2789 }),
      ...f.garageDoor(138, 206, 72, '#2f7f5f', { leaves: 4, seed: 2791, top: 'recta' }),
      ...meter(76, 34),
      f.slab(-1, W + 1, 90, '#e9e4d6', { seed: 2793, thick: 5, cast: 5 }),
      plinth(0, W, 13, '#8d8a84', { seed: 2795 }),
      brickWall(0, W, FULL, { seed: 2797, colors: ['#b85a38', '#c96c46', '#a34e30'] }),
    ].flat(),
    lamps: [],
  };
}

// ================================================================== negocios

/** El taller: adentro, un auto de carrera al que siempre le falta algo. */
const taller = () =>
  local({
    w: 226,
    wall: '#5f7f9f',
    trim: '#f4f1e8',
    seed: 2800,
    name: 'TALLER EL PISTÓN',
    board: { bg: '#f2bf3a', fg: '#2b2830', edge: '#2b2830', cap: 8.8 },
    front: '#c9402f',
    back: '#d8d2c0',
    lit: '#fff0c8',
    panes: 1,
    awn: {},
    above: [aCuadros(rect(0, 116, 226, 128, 0.2), 4), ...molding(0, 226, [[128, 131, 2]], '#f4f1e8', { seed: 2801, cast: 3 })],
    outside: [...c.tire(18, 9, 9), ...c.tire(18, 25, 8.4)],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...auto(lerp(x0, x1, 0.44), u0 + 1, 1.36, '#d9322f', '#ffffff'),
        ...c.tools(x0 + 8, u0 + 40),
        ...c.tire(x1 - 14, u0 + 44, 9),
        ...c.tire(x1 - 14, u0 + 10, 9),
        ...c.hangingLamp(lerp(x0, x1, 0.52), u0 + 50, u0 + 68, '#3f8f5a'),
        ...c.row(x1 - 58, x1 - 28, u0 + 40, [c.can('#e8453a'), c.can('#f2bf3a'), c.can('#2f7fbf')], 2803),
        c.board(x1 - 60, x1 - 26, u0 + 40, '#8a5a34'),
      ]),
  });

/** Chipá calentito, con la canasta en la puerta. */
const chiperia = () => {
  const chipa = (x, u) => ({ w: 10, parts: [{ d: cut(blob(x + 5, u + 3.4, 4.8, 3.6), blob(x + 5, u + 2.8, 1.3, 1)), color: (px, py) => mixColor(hex('#f0c060'), hex('#c98430'), smooth(u + 1, u + 6, H - py)), tall: 2.2, bevel: 2.4, skin: 0.7, shine: 0.15 }] });
  return local({
    w: 164,
    wall: '#e8553f',
    trim: '#ffffff',
    seed: 2810,
    name: 'CHIPÁ',
    board: { bg: '#2f5fa8', fg: '#ffffff', edge: '#ffffff', cap: 11 },
    stripes: ['#ffffff', '#2f5fa8'],
    front: '#ffffff',
    back: '#fbe2b0',
    panes: 1,
    outside: [
      ...[0, 1, 2, 3, 4].flatMap((i) => chipa(12 + i * 5.4, 15 + (i % 2) * 2.4).parts),
      { d: pts([10, 16], [44, 16], [40, 0], [14, 0]), color: (px, py) => mixColor(hex('#d9a660'), hex('#9a6a34'), 0.5 + 0.5 * Math.sin(px * 1.7) * Math.sin(py * 1.7)), tall: 2.8, bevel: 2, skin: 0.6, cast: 3 },
    ],
    goods: (x0, x1, u0) => c.indoors([
      ...[2, 23, 44].flatMap((dy, i) => [...c.row(x0 + 3, x1 - 3, u0 + dy, i === 1 ? [c.loaf(12, 6), chipa] : [chipa], 2811 + i, 0.8), c.board(x0, x1, u0 + dy, '#c98d4e')]),
    ]),
  });
};

/** Salteñas y empanadas, con el ají en el mostrador. */
const saltenas = () => {
  const empanada = (x, u) => ({
    w: 13,
    parts: [
      { d: join(0, ...Array.from({ length: 6 }, (_, i) => blob(x + 1.6 + i * 2, u + 1.4 + 6 * Math.sin(((i + 0.3) / 5.6) * Math.PI), 1.1))), color: hex('#e8b45a'), tall: 1.8, bevel: 1, skin: 0.4 },
      { d: both(blob(x + 6.5, u + 0.6, 6, 7.4), rect(x, u, x + 13, u + 9, 0.6)), color: (px, py) => mixColor(hex('#eec26a'), hex('#c4802e'), smooth(0.1, 0.6, fbm(px, py, 4, 2, 2821))), tall: 2.4, bevel: 3, skin: 0.6, shine: 0.25 },
    ],
  });
  return local({
    w: 176,
    wall: '#f2b53a',
    trim: '#d9366a',
    seed: 2820,
    name: 'SALTEÑAS',
    board: { bg: '#d9366a', fg: '#fff3c4', edge: '#3f9a6a', cap: 9.4 },
    stripes: ['#3f9a6a', '#fff3c4'],
    front: '#3f7f5a',
    back: '#f7dca8',
    panes: 2,
    side: 'left',
    // La guarda de colores de los aguayos.
    above: [{ d: rect(0, 116, 176, 126, 0.3), color: (x, y) => { const k = Math.floor((H - y - 116) / 2) % 5; const z = Math.abs((((x + k * 3) % 12) + 12) % 12 - 6); return hex(z < 2 ? '#f7f3ea' : ['#d9366a', '#f2783a', '#3f9a6a', '#8a4fa8', '#d9366a'][k]); }, h: () => 0.5, skin: 0.6, flat: true }, ...molding(0, 176, [[126, 129, 2]], '#fff3c4', { seed: 2822, cast: 3 })],
    outside: c.chalkboard(156, [{ text: 'HAY', color: '#f7d65a', cap: 4.4 }, 'API'], { w: 19, h: 29 }),
    goods: (x0, x1, u0) => c.indoors([
      ...c.row(x0 + 4, x1 - 4, u0 + 41, [c.jar(['#e8453a', '#c42a1f'], '#3f9a6a'), c.jar(['#f2bf3a', '#e8a02a'], '#d9366a'), c.jar(['#7a4a9a', '#5a2f7a'], '#f2783a')], 2823, 2),
      c.board(x0, x1, u0 + 41, '#8a5a34'),
      ...[1, 20].flatMap((dy, i) => [...c.row(x0 + 3, x1 - 3, u0 + dy, [empanada], 2825 + i, 0.6), c.board(x0, x1, u0 + dy, '#c98d4e')]),
    ]),
  });
};

/** Instrumentos para la cumbia: güiro, acordeón, timbales y teclado. */
const cumbia = () =>
  local({
    w: 190,
    wall: '#7a4fa8',
    trim: '#f2e23a',
    seed: 2830,
    name: 'LA CUMBIERA',
    board: { bg: '#2b2540', fg: '#f7e84a', edge: '#ff5f9a', cap: 9, lit: '#fff3a0' },
    stripes: ['#ff5f9a', '#fff1f4'],
    front: '#2b2540',
    back: '#f6d3e2',
    lit: '#ffc0dc',
    panes: 2,
    above: [...lamparitas(3, 187, 129, 2833), ...molding(0, 190, [[116, 119.4, 2]], '#f2e23a', { seed: 2832, cast: 3 })],
    goods: (x0, x1, u0) => {
      const [q, m, z] = [0.17, 0.5, 0.83].map((k) => lerp(x0, x1, k));
      return c.indoors([
        // El acordeón.
        ...[-1, 1].map((s) => ({ d: rect(q + s * 13 - 5, u0 + 3, q + s * 13 + 5, u0 + 28, 1.6), color: hex('#d9322f'), tall: 2.8, bevel: 1.8, skin: 0.2, shine: 0.6 })),
        { d: join(0, ...Array.from({ length: 7 }, (_, i) => rect(q + 9.6, u0 + 5 + i * 3.1, q + 16, u0 + 7.2 + i * 3.1, 0.4))), color: hex('#ffffff'), h: () => 3.4, skin: 0, flat: true },
        { d: rect(q - 9, u0 + 4.4, q + 9, u0 + 26.6, 0.6), color: (x) => (Math.sin(x * 2.1) > 0 ? hex('#2b2830') : hex('#f7f3ea')), h: (x) => 1.6 + 0.8 * Math.sin(x * 2.1), skin: 0.2 },
        // Los timbales.
        ...[-9, 10].flatMap((dx, i) => [
          { d: blob(m + dx, u0 + 27, 9 - i, 2), color: hex('#fff8ea'), tall: 2.4, bevel: 1, skin: 0.2 },
          { d: rect(m + dx - 9 + i, u0 + 14, m + dx + 9 - i, u0 + 27, 1), color: (x) => mixColor(hex('#e8b84a'), hex('#fff0b0'), smooth(0.2, 1, Math.sin((x - m) * 0.7))), tall: 2.2, bevel: 2, skin: 0.1, shine: 0.7 },
        ]),
        { d: join(0, rod(m, u0 + 15, m - 11, u0, 0.8), rod(m, u0 + 15, m + 11, u0, 0.8), rod(m, u0 + 16, m, u0 + 1, 0.8)), color: hex('#c3c8d0'), tall: 1, bevel: 0.7, skin: 0, shine: 0.7 },
        // El teclado y el güiro.
        { d: rect(z - 16, u0 + 12, z + 16, u0 + 16.4, 0.4), color: (x) => (((x - z + 160) % 3.2) < 0.5 ? hex('#2b2830') : hex('#ffffff')), h: () => 3, skin: 0, flat: true },
        { d: rect(z - 18, u0 + 10, z + 18, u0 + 21, 1.2), color: hex('#2b2830'), tall: 2.4, bevel: 1.4, skin: 0.2, shine: 0.5 },
        { d: join(0, rod(z - 13, u0, z + 11, u0 + 10, 0.8), rod(z + 13, u0, z - 11, u0 + 10, 0.8)), color: hex('#8f8d98'), tall: 1, bevel: 0.7, skin: 0, shine: 0.5 },
        { d: blob(z, u0 + 48, 12, 4), color: (x) => mixColor(hex('#d99a4a'), hex('#8a5426'), Math.abs(x - z) < 8 ? 0.5 + 0.5 * Math.sin(x * 2.6) : 0), tall: 2.4, bevel: 3, skin: 0.3, shine: 0.3 },
        ...[q, m].map((x, i) => ({ d: ring(blob(x, u0 + 49, 8.6), blob(x, u0 + 49, 2)), color: (px, py) => mixColor(hex(i ? '#2fa0b8' : '#2b2830'), [1, 1, 1], 0.14 * (Math.sin(Math.hypot(px - x, H - py - u0 - 49) * 4) > 0 ? 1 : 0)), tall: 1.4, bevel: 0.8, skin: 0, shine: 0.6 })),
      ]);
    },
  });

/** El club del barrio: trofeos y las paletas en la vidriera. */
const club = () => {
  const copa = (color) => (x, u) => ({
    w: 15,
    parts: [
      { d: join(0.4, pts([x + 3, u + 17], [x + 12, u + 17], [x + 9.4, u + 9], [x + 5.6, u + 9]), rod(x + 7.5, u + 4, x + 7.5, u + 10, 1.1), ring(blob(x + 3, u + 14, 2.6), blob(x + 3, u + 14, 1.5)), ring(blob(x + 12, u + 14, 2.6), blob(x + 12, u + 14, 1.5))), color: (px) => mixColor(rgb(color), [1, 1, 1], 0.4 * smooth(0.5, 1, Math.sin((px - x) * 0.9))), tall: 2.2, bevel: 1.6, skin: 0.1, shine: 0.8 },
      { d: rect(x + 3.6, u, x + 11.4, u + 4.4, 0.6), color: hex('#5a3a2a'), tall: 1.8, bevel: 0.9, skin: 0.2 },
    ],
  });
  return local({
    w: 210,
    wall: '#3f8f6a',
    trim: '#ffffff',
    seed: 2840,
    name: 'CLUB EL HANGAR',
    board: { bg: '#ffffff', fg: '#2f6b4f', edge: '#e8653f', cap: 8.8 },
    front: '#e8653f',
    back: '#f1e4c4',
    panes: 2,
    awn: {},
    above: [...avionPintado(168, 121, 0.62, '#e8653f', 2841), ...molding(0, 210, [[134, 138, 2.4]], '#ffffff', { seed: 2850, cast: 3 })],
    goods: (x0, x1, u0) => c.indoors([
      ...c.row(x0 + 4, x1 - 4, u0 + 41, [copa('#e8b83a'), copa('#c3c8d0'), copa('#c98444')], 2851, 3),
      c.board(x0, x1, u0 + 41, '#8a5a34'),
      ...f.ballMural(lerp(x0, x1, 0.14), u0 + 10, 21, { a: '#f1e4c4', b: '#f1e4c4', seed: 2852 }).slice(0, 2),
      ...c.painting(lerp(x0, x1, 0.32), u0 + 6, lerp(x0, x1, 0.62), u0 + 31, (u, v) => (v < 0.42 ? hex('#5aa850') : Math.hypot((u * 7) % 1 - 0.5, (v - 0.72) * 4) < 0.4 ? hex('#d99a70') : (u * 7) % 1 > 0.2 && (u * 7) % 1 < 0.8 && v < 0.64 ? hex(Math.floor(u * 7) % 2 ? '#3f8f6a' : '#4fa07a') : hex('#cfe6ea'))),
      ...c.row(lerp(x0, x1, 0.68), x1 - 4, u0 + 4, [copa('#e8b83a')], 2853, 3),
      c.board(lerp(x0, x1, 0.66), x1, u0 + 4, '#8a5a34'),
    ]),
  });
};

/** El lavadero de autos, con la espuma hasta la vereda. */
const lavadero = () =>
  local({
    w: 200,
    wall: '#4fa8d0',
    trim: '#ffffff',
    seed: 2860,
    name: 'LAVADERO',
    board: { bg: '#ffffff', fg: '#2f6fa8', edge: '#4fa8d0', cap: 10 },
    stripes: ['#2f6fa8', '#eaf6fb'],
    front: '#2f6fa8',
    back: '#d6ecf4',
    panes: 1,
    outside: [{ d: join(1.2, ...Array.from({ length: 9 }, (_, i) => blob(74 + i * 7.6, 2 + 3 * hash(i, 1, 2861), 5.4 + 2 * hash(i, 2, 2861), 4 + 2 * hash(i, 3, 2861)))), color: hex('#ffffff'), tall: 3, bevel: 3.4, skin: 0.3, shine: 0.5, cast: 2 }],
    goods: (x0, x1, u0) => {
      const m = lerp(x0, x1, 0.5);
      return c.indoors([
        ...[[-26, 25, 5], [-14, 33, 6.4], [2, 34, 5], [16, 29, 6], [28, 20, 5], [-32, 14, 4.6]].map(([dx, u, r]) => ({ d: blob(m + dx, u0 + u, r, r * 0.8), color: hex('#ffffff'), tall: 4.6, bevel: 3, skin: 0.2, shine: 0.6 })),
        ...auto(m, u0 + 1, 1.3, '#f2bf3a', '#2f6fa8'),
        // Los cepillos que giran, a los costados.
        ...[x0 + 9, x1 - 9].flatMap((x, i) => [{ d: rect(x - 6.4, u0, x + 6.4, u0 + 58, 4), color: (px, py) => mixColor(hex(i ? '#e8453a' : '#3f9a6a'), [1, 1, 1], 0.35 * smooth(0.2, 1, Math.sin((H - py) * 1.1 + px * 0.9))), h: (px, py) => 2 + 0.9 * Math.sin((H - py) * 1.1 + px * 0.9), skin: 0.9 }]),
        ...Array.from({ length: 12 }, (_, i) => ({ d: rod(m - 34 + i * 6, u0 + 62 - 4 * (i % 2), m - 34.6 + i * 6, u0 + 55 - 4 * (i % 2), 0.6), color: hex('#8fd0f0'), tall: 1.6, bevel: 0.6, skin: 0, shine: 0.8 })),
      ]);
    },
  });

/** Los choripanes, con la parrilla a la vista. */
const choripan = () =>
  local({
    w: 172,
    wall: '#f1e4c8',
    trim: '#c9402f',
    seed: 2870,
    name: 'EL CHORI',
    board: { bg: '#c9402f', fg: '#fff3c4', edge: '#f2bf3a', cap: 9.8, lit: '#fff3c4' },
    stripes: ['#f2bf3a', '#fffaf0'],
    front: '#7a3a24',
    back: '#a85a3a',
    lit: '#ff9a4a',
    panes: 1,
    side: 'left',
    outside: c.bistro(148, { table: '#ffffff', chair: '#c9402f' }),
    goods: (x0, x1, u0) => {
      const w = x1 - x0;
      return c.indoors([
        // Los choris en fila, la parrilla y las brasas.
        ...Array.from({ length: 7 }, (_, i) => ({ d: join(0.4, blob(x0 + 10 + i * ((w - 20) / 6), u0 + 25, 5.6, 2.6)), color: (x, y) => mixColor(hex('#b8452a'), hex('#6b2418'), smooth(0.3, 0.9, Math.sin(x * 1.3 + y))), tall: 3.4, bevel: 2.4, skin: 0.4, shine: 0.6 })),
        { d: join(0, rect(x0 + 2, u0 + 20.6, x1 - 2, u0 + 22, 0.4), ...Array.from({ length: 12 }, (_, i) => rect(x0 + 4 + (i * (w - 8)) / 11 - 0.4, u0 + 20, x0 + 4 + (i * (w - 8)) / 11 + 0.4, u0 + 23, 0.2))), color: hex('#5a5862'), tall: 2, bevel: 0.7, skin: 0.1, shine: 0.6 },
        ...Array.from({ length: 6 }, (_, i) => ({ d: f.flame(x0 + 12 + i * ((w - 24) / 5), u0 + 9, 4.4, 8 + 3 * hash(i, 3, 2871)), color: (x, y) => mixColor(hex('#ffd84a'), hex('#f0602a'), smooth(u0 + 8, u0 + 18, H - y)), tall: 1.8, bevel: 1.6, skin: 0, shine: 0.3, glow: 0.4 })),
        { d: join(0.8, ...Array.from({ length: 12 }, (_, i) => blob(x0 + 6 + (i * (w - 12)) / 11, u0 + 5 + 1.6 * hash(i, 1, 2873), 5, 3.4))), color: (x, y) => mixColor(hex('#3a2a28'), hex('#f0602a'), smooth(0.05, 0.5, fbm(x, y, 3.4, 2, 2875))), tall: 1.8, bevel: 2, skin: 0.8, glow: 0.2 },
        ...c.row(x0 + 4, x1 - 4, u0 + 42, [c.loaf(13, 6), c.bottle('#c9402f', '#ffffff'), c.bottle('#5a8a3a', '#ffffff'), c.loaf(13, 6)], 2877, 2),
        c.board(x0, x1, u0 + 42, '#c98d4e'),
      ]);
    },
  });

// ================================================================== murales

/** El mural de la carrera: dos autos cabeza a cabeza. */
function paredonCarrera() {
  const W = 226;
  const top = 92;
  return {
    w: W,
    wall: '#f0a23a',
    top,
    parts: [
      ...autoPintado(154, 27, 1.5, '#d9322f', 2901),
      ...autoPintado(60, 33, 1.4, '#2f7fbf', 2911, '#f2e23a'),
      // Las rayitas de velocidad y el polvo.
      pintado(join(0, ...[[4, 60, 26], [92, 66, 22], [96, 52, 14], [2, 46, 10]].map(([x, u, l]) => rod(x, u, x + l, u, 0.9))), '#fff6e0', 2921),
      aCuadros(rect(0, 76, W, 88, 0.2), 6),
      pintado(rect(0, 18, W, 22, 0.2), '#fff6e0', 2923),
      pintado(rect(0, 9, W, 34, 0.2), '#5a5862', 2925),
      tabla(-1, top - 1, W + 1, top + 4, '#c9402f', 2927, { cast: 4 }),
      plinth(0, W, 9, '#8d8a84', { seed: 2929 }),
      wall(0, W, top, '#f4aa42', { seed: 2931, rough: 0.8 }),
    ],
    lamps: [],
  };
}

/** El mural de los primeros vuelos. */
function paredonAvion() {
  const W = 208;
  const top = 96;
  return {
    w: W,
    wall: '#6fb8dc',
    top,
    parts: [
      ...avionPintado(118, 56, 1.35, '#e8653f', 2941),
      nube(18, 72, 1, 2951), nube(156, 80, 0.8, 2953), nube(166, 40, 1, 2955), nube(28, 40, 0.7, 2957),
      pintado(within((x, y) => 22 + 5 * Math.sin(x / 26) - (H - y), [0, Y(30), W, Y(6)]), '#7fbf5a', 2959),
      pintado(within((x, y) => 32 + 6 * Math.sin(x / 34 + 2) - (H - y), [0, Y(42), W, Y(6)]), '#4f9a5c', 2961),
      tabla(-1, top - 1, W + 1, top + 4, '#ffffff', 2963, { cast: 4 }),
      plinth(0, W, 9, '#8d8a84', { seed: 2965 }),
      wall(0, W, top, '#74bde0', { seed: 2967, rough: 0.8 }),
    ],
    lamps: [],
  };
}

/** Paredón de bloques con pintadas: lugar para una cartelera. */
function paredonBloques() {
  const W = 176;
  const top = 88;
  return {
    w: W,
    wall: '#b7b5ae',
    top,
    panel: 88,
    parts: [
      ...f.graffiti(W - 25, 58, 'CUMBIA', 10, '#f2e23a', '#5a2f7a', { seed: 2971, max: 44, shade: '#ff5f9a' }),
      ...f.poster(20, 34, 26, 36, '#f2e23a', [['BAILE', 5, '#d9322f'], ['SÁBADO', 4.4, '#2b2540']], [], { turn: 0.04, seed: 2973 }),
      crack([[60, 80], [66, 66], [62, 54]]),
      { d: rect(-1, top - 1, W + 1, top + 4, 0.8), color: painted('#c9c6be', 2975), tall: 2.4, bevel: 1.2, skin: 0.5, cast: 4 },
      plinth(0, W, 9, '#8d8a84', { seed: 2977 }),
      bloques(0, W, -3, top, 2979),
    ].flat(),
    lamps: [],
  };
}

// ================================================================== esquinas

/** El bar de la esquina: cuadros de carrera y mesas afuera. */
const esquinaCurva = () =>
  esquina({
    side: 'left',
    wall: '#e8c25a',
    trim: '#ffffff',
    front: '#2f5fa8',
    name: 'LA CURVA',
    board: { bg: '#2b2830', fg: '#f7e84a', edge: '#ffffff', cap: 10, lit: '#f7e84a' },
    stripes: ['#2b2830', '#f7f3ea'],
    back: '#d8b890',
    lit: '#ffc878',
    seed: 2980,
    above: [aCuadros(rect(0, 117, 196, 125, 0.2), 4), ...molding(0, 196, [[125, 128, 2]], '#ffffff', { seed: 2981, cast: 3 })],
    outside: [...c.bistro(92, { table: '#ffffff', chair: '#2f5fa8' }), ...c.bistro(150, { table: '#ffffff', chair: '#d9322f' })],
    goods: (x0, x1, u0) => c.indoors([
      ...[0.2, 0.5, 0.8].flatMap((k) => c.hangingLamp(lerp(x0, x1, k), u0 + 46, u0 + 62, '#d9322f')),
      ...auto(lerp(x0, x1, 0.5), u0 + 25, 0.72, '#3f9a6a', '#ffffff'),
      ...c.row(x0 + 6, lerp(x0, x1, 0.26), u0 + 25, [c.bottle('#3d6b38'), c.bottle('#c9402f')], 2983),
      ...c.row(lerp(x0, x1, 0.74), x1 - 6, u0 + 25, [c.bottle('#e8a03a', '#ffffff'), c.bottle('#3d6b38')], 2985),
      c.board(x0 + 2, x1 - 2, u0 + 25, '#8a5a34'),
    ]),
  });

/** La bailanta de la esquina: violeta y rosa, con su nota de neón. */
const esquinaBailanta = () =>
  esquina({
    side: 'right',
    wall: '#d94f8a',
    trim: '#f7e84a',
    front: '#4a2f7a',
    name: 'TROPICAL',
    board: { bg: '#4a2f7a', fg: '#f7e84a', edge: '#5fe0d0', cap: 10, lit: '#fff3a0' },
    back: '#6a3f9a',
    lit: '#ff9ad0',
    seed: 2990,
    above: [...lamparitas(2, 194, 131, 2991), ...molding(0, 196, [[116, 119, 2]], '#f7e84a', { seed: 2992, cast: 3 })],
    outside: lamparitas(4, 156, 92, 2993),
    goods: (x0, x1, u0) => {
      const m = lerp(x0, x1, 0.5);
      const palmera = (x, k) => [
        neon(join(0.4, ...[0.3, 1, 2.1, 2.8].map((a) => rod(x, u0 + 40, x + 11 * Math.cos(a), u0 + 40 + 9 * Math.sin(a), 1.1))), '#4fd08a'),
        neon(join(0, rod(x, u0 + 40, x + k * 2, u0 + 22, 1), rod(x + k * 2, u0 + 22, x + k, u0 + 6, 1.1)), '#f2a03a'),
      ];
      return c.indoors([
        // La bola de espejos.
        { d: blob(m, u0 + 47, 11), color: (x, y) => mixColor(hex(['#ffffff', '#ff9ad0', '#8fe8f0', '#f7e84a'][Math.floor(hash(Math.floor(x / 2.6), Math.floor(y / 2.6), 2994) * 4)]), hex('#8f8d98'), 0.3), h: (x, y) => 4 * Math.sqrt(Math.max(0, 1 - (Math.hypot(x - m, y - Y(u0 + 47)) / 11) ** 2)) + 0.4 * Math.sin(x * 2.4) * Math.sin(y * 2.4), skin: 0, shine: 0.9 },
        { d: rod(m, u0 + 57, m, u0 + 66, 0.5), color: hex('#c3c8d0'), tall: 0.8, bevel: 0.5, skin: 0 },
        ...palmera(lerp(x0, x1, 0.16), 1),
        ...palmera(lerp(x0, x1, 0.84), -1),
        // Dos parlantes.
        ...[-13, 13].flatMap((dx) => [
          ...[7, 20].map((u) => ({ d: ring(blob(m + dx, u0 + u, 5.4), blob(m + dx, u0 + u, 2)), color: hex('#8f8d98'), tall: 3, bevel: 1.6, skin: 0.1, shine: 0.4 })),
          { d: rect(m + dx - 9, u0, m + dx + 9, u0 + 28, 1.2), color: hex('#2b2830'), tall: 2.2, bevel: 1.4, skin: 0.3 },
        ]),
      ]);
    },
  });

export const LUGANO = {
  monoblock,
  'monoblock-celeste': monoblockCeleste,
  'casa-ampliada': casaAmpliada,
  'casita-suiza': casitaSuiza,
  'casa-venecitas': casaVenecitas,
  'casa-helice': casaHelice,
  'casa-ladrillos': casaLadrillos,
  taller,
  chiperia,
  saltenas,
  cumbia,
  club,
  lavadero,
  choripan,
  'paredon-carrera': paredonCarrera,
  'paredon-avion': paredonAvion,
  'paredon-bloques': paredonBloques,
  'esquina-curva': esquinaCurva,
  'esquina-tropical': esquinaBailanta,
};
