// Las casas, una por una: qué piezas llevan y dónde. Cada una devuelve:
//   w       ancho (u); el alto es siempre el mismo (piezas.mjs, H)
//   wall    color de la pared y `top`, su alto: lo que se ve mientras baja el dibujo
//   parts   las partes, de adelante hacia atrás
//   lamps   faroles de pared que de noche alumbran: { x, up, r, k }
//   panel   en los paredones, el centro del lugar para una cartelera apaisada
import { both, cut, join } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { hex } from '../plastilina/plastilina.mjs';
import * as c from './cosas.mjs';
import * as f from './frentes.mjs';
import { arch, bars, blob, blocks, bricks, brickWall, bush, chip, crack, door, flowerBox, H, houseNumber, intercom, knob, meter, molding, painted, plinth, pot, rect, ring, rod, shimmer, stones, wall, wallLamp, windowAt, wood, Y } from './piezas.mjs';

/** La pared llega hasta arriba de todo: la casa sigue más allá de la pantalla. */
const FULL = 140;

// ================================================================== San Telmo: casas

/** Casona de altos: puerta de dos hojas con banderola en arco entre dos ventanas con reja. */
function casona({ wall: color, trim, doorColor, frame, base, number, seed, flowers, postigos = null, extra = [], top = null, lamps = true }) {
  const W = 216;
  const win = (cx, s) => [
    ...(flowers ? flowerBox(cx, 25, 33, s, { flowers }) : []),
    ...windowAt(cx, 34, 32, 64, { arch: postigos ? 0 : 5, trim, frame, bars: postigos ? null : { step: 5.4, hoops: true }, shutter: postigos, lace: true, seed: s, keystone: !postigos }),
  ];
  return {
    w: W,
    wall: color,
    top: FULL,
    parts: [
      ...extra,
      ...houseNumber(141, 74, number),
      ...(lamps ? wallLamp(82, 94, -1) : []),
      ...door(108, 42, 76, doorColor, { leaves: 2, transom: 5, rise: 12, trim, keystone: true, slot: true, rows: [[0.05, 0.3, 1], [0.35, 0.6, 1], [0.65, 0.95, 1]], seed }),
      ...win(42, seed + 11),
      ...win(174, seed + 21),
      ...(top ?? f.cornice(0, W, 121, trim, { seed: seed + 5 })),
      plinth(0, W, 20, base, { seed: seed + 6 }),
      wall(0, W, FULL, color, { seed: seed + 7 }),
    ],
    lamps: lamps ? [{ x: 73, up: 91, r: 46, k: 1 }] : [],
  };
}

const casonaRosa = () =>
  casona({
    wall: '#dc988c',
    trim: '#f0e2c6',
    doorColor: '#2f6d4b',
    frame: '#5c3a24',
    base: '#b9a890',
    number: '1042',
    seed: 3,
    flowers: ['#e8527a', '#f0799a', '#e23f5e'],
    extra: [...chip(150, 42, 8, 10, 31), ...chip(12, 90, 8, 8, 37), crack([[154, 52], [157, 60], [155, 66], [159, 73]]), ...meter(203, 4, 13, 17, '#c9b8a4')],
  });

const casonaCeleste = () =>
  casona({
    wall: '#93b9d2',
    trim: '#f3efe4',
    doorColor: '#7a4526',
    frame: '#f0eadb',
    base: '#a9b0ae',
    number: '758',
    seed: 63,
    flowers: null,
    postigos: '#4d7f9c',
    top: f.balcony(66, 150, 120, { color: '#f3efe4', seed: 66, plants: { dx: 26, flowers: ['#f4c93a', '#f7dd6c'] } }),
    extra: [...f.flag(60, 104, ['#7fb9e0', '#f7f6f0', '#7fb9e0'], { sun: '#f0bd3a', seed: 2, w: 22, h: 15 }), ...pot(80, 71, { kind: 'lengua', color: '#d8d2c4' }), ...chip(204, 30, 8, 9, 77)],
    lamps: false,
  });

/** Casita ocre: puerta simple, una ventana, afiches y revoque saltado. */
function casaOcre() {
  const W = 156;
  const trim = '#efdcb6';
  return {
    w: W,
    wall: '#d2a566',
    top: FULL,
    parts: [
      ...houseNumber(75, 78, '316'),
      ...door(48, 32, 76, '#8a4a2a', { transom: 15, trim, slot: true, rows: [[0.05, 0.3, 2], [0.36, 0.95, 2]], seed: 81 }),
      ...f.poster(86, 34, 21, 29, '#e9d8a6', [['CLASES DE', 2.6, '#7a2a20'], ['GUITARRA', 3.9, '#7a2a20']], [{ d: join(0.8, blob(86, 40.4, 3.4, 3), blob(86, 45, 2.5, 2.3), rod(86, 45, 86, 52.6, 0.7)), color: hex('#a4582c'), h: () => 0.7, skin: 0.2, flat: true }, { d: blob(86, 42.4, 1.1), color: hex('#2f1c14'), h: () => 0.9, skin: 0, flat: true }], { turn: -0.04, seed: 4 }),
      ...windowAt(124, 36, 31, 58, { trim, frame: '#6b4326', bars: { step: 5.2 }, curtain: '#e6d3b0', seed: 91 }),
      ...chip(82, 100, 11, 8, 93),
      ...chip(9, 38, 8, 14, 97),
      crack([[92, 92], [96, 86], [94, 80], [99, 75]]),
      ...molding(0, W, [[126, 134, 3], [121, 126, 2], [113.5, 116, 1]], trim, { seed: 95, cast: 5 }),
      plinth(0, W, 24, '#a48a66', { seed: 96 }),
      wall(0, W, FULL, '#d2a566', { seed: 98 }),
    ],
    lamps: [],
  };
}

/** Casa bordó: portón azul de dos hojas y ventana baja con reja panzona. */
function casaBordo() {
  const W = 180;
  const trim = '#e8cfae';
  return {
    w: W,
    wall: '#a14a40',
    top: FULL,
    parts: [
      ...houseNumber(98, 80, '1187'),
      ...wallLamp(104, 98, 1),
      ...door(62, 44, 80, '#31507e', { leaves: 2, transom: 14, trim, slot: true, rows: [[0.05, 0.38, 1], [0.44, 0.95, 1]], seed: 103 }),
      ...flowerBox(148, 26, 34, 107, { flowers: ['#f6e9f0', '#f2c5d6', '#ffffff'], color: '#8a5a3a' }),
      ...windowAt(148, 35, 33, 60, { arch: 6, trim, frame: '#4b3020', bars: { step: 5.5 }, lace: true, seed: 109, keystone: true }),
      ...pot(20, 111, { kind: 'arbolito', color: '#c9b28a', flowers: ['#f08a24', '#f6a23c'] }),
      ...f.cornice(0, W, 121, trim, { seed: 113 }),
      plinth(0, W, 18, '#8b7a6a', { seed: 114, material: blocks({ seed: 115, size: [30, 9], color: '#a39382' }) }),
      wall(0, W, FULL, '#a14a40', { seed: 116 }),
    ],
    lamps: [{ x: 113, up: 95, r: 46, k: 1 }],
  };
}

/** Casa terracota: dos ventanas altas hasta el piso con postigos verdes y balcón corrido arriba. */
function casaTerracota() {
  const W = 220;
  const trim = '#f1dfc0';
  const tall = (cx, s) => [
    ...bars(cx - 18, 13, cx + 18, 38, { step: 4.5, rails: [15.5, 35.6], cast: 3 }),
    ...windowAt(cx, 12, 30, 88, { trim, frame: '#efe3cc', shutter: '#3f7458', curtain: '#f4ead6', seed: s, sill: true }),
  ];
  return {
    w: W,
    wall: '#cf7c55',
    top: FULL,
    parts: [
      ...houseNumber(138, 66, '529'),
      ...intercom(138, 52),
      ...tall(40, 121),
      ...tall(180, 131),
      ...door(110, 36, 78, '#5a3526', { leaves: 2, transom: 16, trim, rows: [[0.05, 0.3, 1], [0.36, 0.95, 1]], seed: 127 }),
      ...f.balcony(8, W - 8, 119, { color: trim, seed: 129, brackets: 6, plants: { dx: -44, w: 13, flowers: ['#d94f8a', '#e87ab0'] } }),
      ...chip(74, 100, 7, 6, 133),
      plinth(0, W, 11, '#a88f76', { seed: 134 }),
      wall(0, W, FULL, '#cf7c55', { seed: 136 }),
    ],
    lamps: [],
  };
}

/** Pasaje: un arco con reja y, atrás, el patio con plantas y un farol. */
function pasaje() {
  const W = 132;
  const trim = '#e9d9b4';
  const [x0, x1] = [40, 92];
  const hole = arch(x0, 0, x1, 74, 24);
  const inside = [
    ...c.indoors(c.hangingLamp(66, 72, 92, '#2f3b38')),
    ...pot(49, 141, { size: 0.8, flowers: ['#e8527a', '#f4c93a'] }),
    ...pot(82, 143, { size: 0.85, kind: 'lengua' }),
    ...f.garageDoor(57, 75, 44, '#7a4326', { leaves: 2, seed: 145 }),
    { ...wall(52, 80, 66, '#d99a6a', { seed: 147 }), lit: hex('#e8a45c') },
  ];
  return {
    w: W,
    wall: '#e0c98f',
    top: FULL,
    parts: [
      ...houseNumber(110, 62, '641'),
      ...f.tileSign(66, 105, 'PASAJE', 5.4),
      ...bars(x0 + 2, 26, x1 - 2, 71, { step: 5.2, rails: [28, 50, 68], tips: true, cast: 3, color: '#26332f', r: 0.8 }),
      ...f.gate(x0 + 1, x1 - 1, 27, [], { color: '#26332f', low: 0.94, seed: 151, tips: false }).slice(0, 4),
      { d: ring(arch(x0 - 5, -2, x1 + 5, 74, 28.5), hole), color: painted(trim, 153, { damp: 0.25 }), tall: 1.7, bevel: 1.5, skin: 0.7, cast: 5, shine: 0.05 },
      ...inside,
      { d: hole, color: hex('#8a6a4a'), h: () => -4, skin: 0.4, shine: 0, flat: true, lit: hex('#c07a34') },
      ...molding(0, W, [[126, 134, 3], [121, 126, 2]], trim, { seed: 155, cast: 5 }),
      ...chip(18, 60, 9, 13, 157),
      plinth(0, W, 17, '#a99773', { seed: 159 }),
      wall(0, W, FULL, '#e0c98f', { seed: 161 }),
    ],
    lamps: [{ x: 66, up: 70, r: 30, k: 0.8 }],
  };
}

/** Garage: cortina metálica con una pintada y su cartel. */
function garage() {
  const W = 168;
  const trim = '#f4ecd8';
  const marks = f.graffiti(84, 27, 'AGUANTE', 13, '#f2c230', '#2f2a4a', { seed: 171, max: 74, shade: '#ee7a2c' }).concat(f.graffiti(90, 13, 'EL BARRIO', 9, '#58c4c8', '#2f2a4a', { seed: 173, max: 60, shade: '#d8f3ee' }));
  return {
    w: W,
    wall: '#dccaa2',
    top: FULL,
    parts: [
      ...f.sign(36, 132, 93, 109, 'GARAGE', { bg: '#f2ecdc', fg: '#c8372b', edge: '#c8372b', cap: 9.5, seed: 175 }),
      ...f.rollShutter(34, 134, 1, 84, '#a5a9b2', { seed: 177, marks }),
      f.frameAround(32, 136, 86, trim, { seed: 179, cast: 3 }),
      ...f.poster(153, 40, 18, 26, '#4fa7b8', [['FERIA', 4, '#fff6dc'], ['DOMINGO', 2.8, '#fff6dc']], [{ d: join(0, ...[-5, 0, 5].map((k) => blob(153 + k, 47.5, 2.1))), color: hex('#f4c93a'), h: () => 0.8, skin: 0.2, flat: true }], { turn: 0.05, seed: 6 }),
      ...meter(14, 6, 14, 18, '#c7bda6'),
      ...f.cornice(0, W, 121, trim, { seed: 181 }),
      plinth(0, W, 14, '#a99c82', { seed: 183 }),
      wall(0, W, FULL, '#dccaa2', { seed: 185 }),
    ],
    lamps: [],
  };
}

/** Paredón liso con afiches viejos: lugar para una cartelera. Atrás asoma una enredadera. */
function paredon() {
  const W = 168;
  const top = 86;
  return {
    w: W,
    wall: '#c2b08f',
    top,
    panel: 84,
    parts: [
      ...f.ivy([[8, top - 4, 15, 13], [22, top + 3, 13, 8], [40, top + 4, 11, 5]], 191),
      ...f.poster(23, 24, 20, 28, '#d8573f', [['CIRCO', 5, '#ffe9a8'], ['HOY', 4, '#ffe9a8']], [{ d: f.star(23, 32, 5.6), color: hex('#ffd23f'), h: () => 0.8, skin: 0.2, flat: true }], { turn: 0.05, seed: 1 }),
      ...f.poster(148, 26, 19, 26, '#f0e2bf', [['MILONGA', 3.4, '#2f2a4a'], ['SÁBADO', 2.6, '#a03328']], [{ d: join(0.5, blob(145.6, 33, 1.7, 4.4), blob(145.8, 38.6, 1.4), blob(150.4, 32.4, 2.4, 4), blob(150, 38.2, 1.4)), color: hex('#2f2a4a'), h: () => 0.7, skin: 0.2, flat: true }], { turn: -0.05, seed: 3 }),
      ...chip(128, 70, 11, 8, 193),
      ...molding(0, W, [[top - 1, top + 4.5, 2]], '#d9ccb0', { seed: 195, cast: 4 }),
      plinth(0, W, 13, '#94866f', { seed: 197 }),
      wall(0, W, top, '#c2b08f', { seed: 199, rough: 1.2 }),
      ...f.hedge(96, W - 2, top - 6, top + 27, { seed: 201, bumps: 12 }),
    ],
    lamps: [],
  };
}

/** Paredón con el mural de la pelota y un gato arriba. */
function paredonPelota() {
  const W = 196;
  const top = 92;
  const clip = rect(3, 14, W - 3, top - 2, 0.5);
  return {
    w: W,
    wall: '#d9b877',
    top,
    parts: [
      ...f.cat(150, top + 4.6, { color: '#d98a3c', dir: 1, s: 1.1 }),
      ...pot(174, 211, { kind: 'lengua', color: '#b9b3a6' }),
      ...f.ballMural(92, 50, 46, { seed: 213, clip }),
      ...chip(24, 36, 12, 15, 215),
      ...chip(166, 78, 10, 7, 217),
      ...molding(0, W, [[top - 1, top + 5, 2.2]], '#e6d3a4', { seed: 219, cast: 4 }),
      plinth(0, W, 13, '#a08c66', { seed: 221 }),
      wall(0, W, top, '#d9b877', { seed: 223 }),
      ...f.hedge(14, 84, top - 6, top + 24, { seed: 225, bumps: 11 }),
    ],
    lamps: [],
  };
}

// ================================================================== San Telmo: negocios

/** Un negocio en planta baja: el local, la pared a los costados y lo que hay arriba. */
export function local({ w, wall: color, trim, seed, above, sides = [], lamps = [], foot = '#a89880', margin = 9, ...opts }) {
  return {
    w,
    wall: color,
    top: FULL,
    parts: [
      ...sides,
      ...f.shop(margin, w - margin, { seed, ...opts }),
      ...(above ?? molding(0, w, [[119.5, 124, 2.2], [117.6, 119.8, 1.2]], trim, { seed: seed + 30, cast: 4 })),
      plinth(0, w, 15, foot, { seed: seed + 31 }),
      wall(0, w, FULL, color, { seed: seed + 32 }),
    ],
    lamps,
  };
}

const antiguedades = () =>
  local({
    w: 200,
    wall: '#b9604a',
    trim: '#ecd7b2',
    seed: 240,
    name: 'ANTIGÜEDADES',
    board: { bg: '#33241d', fg: '#e8c25a', edge: '#b98b35', cap: 8.6 },
    stripes: ['#7a2a33', '#ecd9b4'],
    front: '#4a3022',
    back: '#7d5b45',
    lit: '#f0b765',
    above: f.cornice(0, 200, 122, '#ecd7b2', { seed: 241 }),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.gramophone(x0 + 8, u0, 1.05),
        ...c.tableLamp(x0 + 40, u0, 27, '#d8643f'),
        ...c.wallClock(x0 + 58, u0 + 27, 1.15),
        ...c.painting(x0 + 4, u0 + 32, x0 + 27, u0 + 50, c.landscape('#9cc6d8', '#5f8a4a')),
        ...c.painting(x0 + 72, u0 + 30, x0 + 92, u0 + 52, c.dogPortrait),
        // Un jarrón y una valija.
        { d: join(1.4, blob(x0 + 59, u0 + 7, 5, 6), rect(x0 + 57, u0 + 11, x0 + 61, u0 + 17, 0.8), blob(x0 + 59, u0 + 17, 3.2, 1)), color: (x, y) => (Math.abs(H - y - u0 - 7) < 1.3 ? hex('#e8c25a') : hex('#3f7f8a')), tall: 2.4, bevel: 3, skin: 0.5, shine: 0.5 },
        { d: join(0, rect(x0 + 74, u0 + 1, x0 + 75.8, u0 + 14, 0.3), rect(x0 + 88, u0 + 1, x0 + 89.8, u0 + 14, 0.3)), color: hex('#5a3520'), h: () => 1.9, skin: 0.1 },
        { d: rect(x0 + 69, u0, x0 + 95, u0 + 14.6, 1.6), color: wood('#a8693a', 247, { across: true }), tall: 1.6, bevel: 1.4, skin: 0.6 },
        { d: join(0, rod(x0 + 78, u0 + 14, x0 + 78, u0 + 17, 0.7), rod(x0 + 78, u0 + 17, x0 + 86, u0 + 17, 0.7), rod(x0 + 86, u0 + 17, x0 + 86, u0 + 14, 0.7)), color: hex('#5a3520'), tall: 0.8, bevel: 0.7, skin: 0.1 },
        c.board(x0 + 2, x0 + 95, u0 + 0.6, '#6b4226'),
        ...c.chair(x0 + 112, u0, 1.05),
        ...c.mirror(x0 + 112, u0 + 46, 7.6, 10.4),
      ]),
  });

const almacen = () => {
  const cans = [c.can('#c9402f'), c.can('#e0a02c'), c.can('#3f7a4f'), c.can('#37608f'), c.packet('#e8c25a', '#a03328'), c.packet('#d9d2c0', '#37608f')];
  const drinks = [c.bottle('#3d6b38'), c.bottle('#7a4326', '#c9402f'), c.bottle('#d9c98a', '#3d6b38'), c.bottle('#3a6f9c')];
  return local({
    w: 188,
    wall: '#a9b47c',
    trim: '#efe8cc',
    seed: 260,
    name: 'ALMACÉN',
    board: { bg: '#efe2c0', fg: '#8a2f28', edge: '#8a2f28', cap: 9.4 },
    stripes: ['#35608c', '#f1ead6'],
    front: '#4f3a26',
    back: '#d9b878',
    side: 'left',
    panes: 2,
    above: f.balcony(26, 162, 121, { color: '#efe8cc', seed: 262, brackets: 5 }),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.salamis(x0 + 4, x1 - 4, u0 + 62, 263),
        ...c.row(x0 + 4, x1 - 4, u0 + 26, drinks, 265),
        c.board(x0, x1, u0 + 26, '#8a5a34'),
        ...c.cheese()(x0 + 6, u0 + 1).parts,
        ...c.cheese()(x0 + 11, u0 + 6.8).parts,
        ...c.row(x0 + 27, x1 - 26, u0 + 1, cans, 267),
        ...c.jar(['#e8527a', '#f4c93a', '#58b0c8', '#7cc04f'])(x1 - 22, u0 + 1, () => 0.6).parts,
        ...c.jar(['#7a4326', '#a86a3a', '#e8d2a0'], '#3f7a4f')(x1 - 12, u0 + 1, () => 0.4).parts,
      ]),
  });
};

const kiosco = () => {
  const sweets = [c.packet('#e8433a'), c.packet('#4fa3d8', '#fff3d0'), c.packet('#f4c93a', '#c9402f'), c.packet('#7cc04f'), c.packet('#e87ab0', '#ffffff'), c.packet('#8a5ab0', '#f4c93a'), c.packet('#f08a24', '#fff3d0')];
  const sodas = [c.bottle('#f08a24', '#f7f3e8'), c.bottle('#7cc04f', '#f7f3e8'), c.bottle('#b0466a', '#f7f3e8'), c.bottle('#f4d63c', '#3f7a4f')];
  const candy = ['#e8433a', '#f4c93a', '#58b0c8', '#7cc04f', '#e87ab0', '#ffffff'];
  return local({
    w: 144,
    wall: '#e3b750',
    trim: '#fbf0d0',
    seed: 280,
    name: 'KIOSCO',
    board: { bg: '#cf3a30', fg: '#ffe066', edge: '#ffe066', cap: 10.5, lit: '#ffe066' },
    stripes: ['#cf3a30', '#fff3dc'],
    front: '#c9402f',
    back: '#f1dcae',
    base: 27,
    doorW: 26,
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.row(x0 + 2, x1 - 2, u0 + 27.5, sodas, 281),
        c.board(x0, x1, u0 + 27.5, '#e9dfc8'),
        ...c.row(x0 + 2, x1 - 2, u0 + 14, sweets, 283),
        c.board(x0, x1, u0 + 14, '#e9dfc8'),
        ...c.row(x0 + 2, x1 - 2, u0 + 0.6, [c.jar(candy), c.jar(candy, '#3f7ab0'), c.packet('#7a4326', '#f4c93a')], 285),
      ]),
  });
};

const verduleria = () => {
  const crates = (x0, list, u, seed, w = 22) => list.flatMap((k, i) => c.crate(x0 + i * (w + 1.6), u, w, k, seed + i * 3));
  return local({
    w: 184,
    wall: '#7fa9a8',
    trim: '#eef0e2',
    seed: 300,
    name: 'VERDULERÍA',
    board: { bg: '#3f7f3c', fg: '#fdf6dc', edge: '#a9d06a', cap: 9.4 },
    stripes: ['#3f8a40', '#f4f3de'],
    front: '#e6dcc0',
    back: '#8a6a45',
    lit: '#f2c074',
    base: 6,
    doorW: 28,
    plate: 'FRESCO',
    outside: [
      ...c.priceTag(33, 18.6, '$50'),
      ...c.priceTag(80, 18.6, '$80', '#a03328'),
      ...crates(15, ['tomate', 'lechuga', 'naranja', 'manzana'], 0.4, 301),
      ...c.priceTag(50, 40, '$30'),
      ...c.priceTag(97, 40, '$20', '#a03328'),
      ...crates(17, ['zanahoria', 'palta', 'banana', 'limon'], 21, 331, 21),
      { d: rect(14, 0, 112, 21, 0.8), color: wood('#7a5230', 303, { across: true }), tall: 1, bevel: 1, skin: 0.4, cast: 2 },
    ],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.row(x0 + 3, x1 - 3, u0 + 58, [c.jar(['#c9402f', '#e0523a']), c.jar(['#7cc04f', '#a9d06a'], '#e0a02c'), c.bottle('#d9b84a')], 305),
        c.board(x0, x1, u0 + 58, '#8a5a34'),
        // Ristras de ajo y morrones colgados.
        ...[14, 34, 74, 92].flatMap((dx, i) => [
          { d: join(0.3, ...[0, 1, 2, 3].flatMap((k) => [blob(x0 + dx - 1.5, u0 + 50 - k * 3, 1.7), blob(x0 + dx + 1.5, u0 + 48.6 - k * 3, 1.7)])), color: hex(i % 2 ? '#c9322a' : '#f3ead8'), tall: 1.6, bevel: 1.6, skin: 0.3, shine: i % 2 ? 0.5 : 0.1 },
          { d: rod(x0 + dx, u0 + 56, x0 + dx, u0 + 44, 0.4), color: hex('#c9b27a'), tall: 0.4, bevel: 0.4, skin: 0 },
        ]),
      ]),
  });
};

const bar = () =>
  local({
    w: 212,
    wall: '#7f93a8',
    trim: '#efe9da',
    seed: 340,
    name: 'BAR EL FAROL',
    board: { bg: '#1f2a26', fg: '#f7e2a0', edge: '#c9973c', cap: 9, curls: true, lit: '#ffe3a0' },
    stripes: ['#24563b', '#ead9b5'],
    front: '#3b2a22',
    back: '#c98a45',
    lit: '#ffc060',
    panes: 3,
    outside: c.bistro(62),
    above: f.balcony(20, 192, 121, { color: '#efe9da', seed: 341, brackets: 6, plants: { dx: 52, w: 12 } }),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.hangingLamp(x0 + 22, u0 + 42, u0 + 66),
        ...c.hangingLamp(x0 + 71, u0 + 42, u0 + 66),
        ...c.hangingLamp(x0 + 120, u0 + 42, u0 + 66),
        ...c.row(x0 + 4, x1 - 4, u0 + 25, [c.bottle('#3d6b38'), c.bottle('#7a4326'), c.bottle('#c9973c', '#c9402f'), c.bottle('#d9d2c0')], 343),
        c.board(x0, x1, u0 + 25, '#6b3f22'),
        // El mostrador, con la máquina de café y tazas.
        ...[70, 80, 90, 100].map((dx) => ({ d: join(0.3, rect(x0 + dx, u0 + 13, x0 + dx + 4.6, u0 + 16.6, 1), blob(x0 + dx + 5.4, u0 + 15, 1)), color: hex('#d9cfba'), tall: 1.1, bevel: 1, skin: 0.1, shine: 0.3 })),
        { d: join(0, blob(x0 + 26, u0 + 20, 1.5), blob(x0 + 34, u0 + 20, 1.5), rod(x0 + 25, u0 + 15.6, x0 + 25, u0 + 13.4, 0.9), rod(x0 + 35, u0 + 15.6, x0 + 35, u0 + 13.4, 0.9)), color: hex('#3a3238'), tall: 1, bevel: 0.9, skin: 0, shine: 0.3 },
        { d: join(1, rect(x0 + 18, u0 + 13, x0 + 42, u0 + 22.6, 1.8), blob(x0 + 30, u0 + 22, 6, 3)), color: (x, y) => (H - y > u0 + 21.4 ? hex('#a03328') : hex('#8e95a0')), tall: 2, bevel: 2, skin: 0.2, shine: 0.7 },
        { d: rect(x0 - 2, u0 - 2, x1 + 2, u0 + 13, 0.6), color: wood('#7a4425', 345, { across: true }), tall: 1.6, bevel: 1.2, skin: 0.4, shine: 0.3 },
      ]),
  });

const pizzeria = () =>
  local({
    w: 176,
    wall: '#e0bd66',
    trim: '#fff3d4',
    seed: 360,
    name: 'PIZZERÍA',
    board: { bg: '#f3d254', fg: '#b83226', edge: '#b83226', cap: 10 },
    stripes: ['#b83226', '#fff3dc'],
    front: '#7a2a22',
    back: '#d98a4a',
    lit: '#ffb950',
    side: 'left',
    outside: c.chalkboard(66, [{ text: 'HOY', color: '#f7d65a', cap: 3.8 }, 'FAINÁ', 'MUZZA'], { w: 20, h: 30 }),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.pizza(x0 + 24, u0 + 22, 12.5, 361),
        ...c.pizza(x0 + 52, u0 + 22, 12.5, 367),
        ...[24, 52].map((dx) => ({ d: rect(x0 + dx - 8, u0 + 7, x0 + dx + 8, u0 + 10.6, 0.8), color: hex('#c3c7cf'), tall: 1.2, bevel: 0.9, skin: 0.1, shine: 0.6 })),
        { d: rect(x0 - 2, u0 - 2, x1 + 2, u0 + 7.4, 0.6), color: hex('#e8e0cc'), tall: 1.4, bevel: 1, skin: 0.4, shine: 0.25 },
        // El horno de barro, con el fuego.
        { d: join(0, f.flame(x0 + 88.6, u0 + 12, 1.7, 7), f.flame(x0 + 92.4, u0 + 12, 2, 9), f.flame(x0 + 96, u0 + 12, 1.5, 6)), color: hex('#ffd94a'), tall: 0.9, bevel: 1.4, skin: 0.1, glow: 0.7, flat: true },
        { d: join(0, f.flame(x0 + 86.4, u0 + 11.4, 2.8, 11), f.flame(x0 + 92, u0 + 11.4, 3.6, 16), f.flame(x0 + 97.6, u0 + 11.4, 2.7, 10)), color: hex('#ee6a26'), tall: 1.1, bevel: 1.8, skin: 0.2, glow: 0.5, flat: true },
        { d: join(0, rod(x0 + 84.6, u0 + 11, x0 + 99.4, u0 + 12.6, 1.3), rod(x0 + 85, u0 + 12.8, x0 + 99, u0 + 11, 1.2)), color: hex('#5a3420'), tall: 1.1, bevel: 1.1, skin: 0.4 },
        { d: arch(x0 + 79, u0 + 9, x0 + 104, u0 + 20, 11), color: hex('#3a1a14'), h: () => -1.5, skin: 0.1, sunk: 1.6 },
        { d: arch(x0 + 74, u0 + 4, x0 + 109, u0 + 22, 16), ...bricks({ seed: 369, size: [8.4, 4.2] }) },
      ]),
  });

const libreria = () => {
  const books = ['#a03328', '#2f6d4b', '#35608c', '#c98a2c', '#6b4a7a', '#3a3238', '#b9603a', '#4f8a8c', '#d9c08a'].map((k) => c.book(k, k === '#d9c08a' ? '#7a4326' : '#f2d58a'));
  return local({
    w: 164,
    wall: '#6f8f86',
    trim: '#efe6cc',
    seed: 380,
    name: 'LIBROS USADOS',
    board: { bg: '#24403c', fg: '#f3dfa8', edge: '#c9a24a', cap: 8 },
    stripes: null,
    front: '#2f5550',
    back: '#a97c4c',
    lit: '#f6c676',
    outside: [
      ...c.row(23, 61, 16, books, 381, 0.1),
      { d: rect(20, 4, 64, 17.4, 0.8), color: wood('#a86a38', 383, { across: true }), tall: 1.5, bevel: 1.1, skin: 0.5, cast: 3 },
      { d: join(0, rect(22, 0, 25, 5, 0.4), rect(59, 0, 62, 5, 0.4)), color: hex('#6b4226'), tall: 1, bevel: 0.8, skin: 0.2 },
    ],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.row(x0 + 2, x1 - 2, u0 + 51, books, 385, 0.1),
        c.board(x0, x1, u0 + 51, '#7a4a2a'),
        ...c.row(x0 + 2, x1 - 2, u0 + 34, books, 387, 0.1),
        c.board(x0, x1, u0 + 34, '#7a4a2a'),
        ...c.row(x0 + 2, x1 - 30, u0 + 17, books, 389, 0.1),
        // Un globo terráqueo.
        { d: blob(x1 - 14, u0 + 25.4, 6.2), color: (x, y) => (Math.sin(x * 0.9 + 1) + Math.sin(y * 1.1 + x * 0.4) > 0.5 ? hex('#7aa84c') : hex('#4a8fb8')), tall: 4, bevel: 6, skin: 0.3, shine: 0.4 },
        { d: join(0.6, rect(x1 - 19, u0 + 17, x1 - 9, u0 + 18.4, 0.6), rod(x1 - 14, u0 + 18, x1 - 14, u0 + 20, 0.8)), color: hex('#7a4a2a'), tall: 1, bevel: 0.8, skin: 0.1 },
        c.board(x0, x1, u0 + 17, '#7a4a2a'),
        ...c.row(x0 + 2, x1 - 2, u0 + 0.6, books, 391, 0.1),
      ]),
  });
};

// ================================================================== Monserrat

const casonaAmarilla = () =>
  casona({
    wall: '#cda04a',
    trim: '#efe4c8',
    doorColor: '#7a2c33',
    frame: '#4b3020',
    base: '#9f9480',
    number: '902',
    seed: 403,
    flowers: ['#ffffff', '#f6e6ee', '#f2c5d6'],
    extra: [...meter(12, 4, 13, 17, '#b9a67e'), ...chip(203, 88, 8, 9, 407)],
  });

/** Edificio de estilo francés: símil piedra, puerta de hierro y vidrio, y sótanos con rejilla. */
function edificioParis() {
  const W = 240;
  const stone = '#c2b69a';
  const trim = '#d6cbb1';
  const win = (cx, s) => [
    ...windowAt(cx, 38, 34, 62, { arch: 7, trim, frame: '#ece4d2', curtain: '#efe6d4', lace: true, seed: s, keystone: true, border: 5 }),
    // La rejilla del sótano, al ras de la vereda.
    ...bars(cx - 13, 5, cx + 13, 14, { step: 3.6, rails: [6, 13], cast: 1.4, r: 0.6 }),
    { d: rect(cx - 14, 4, cx + 14, 15, 1), color: hex('#2a2529'), h: () => -1.5, skin: 0, sunk: 2 },
  ];
  return {
    w: W,
    wall: stone,
    top: FULL,
    parts: [
      ...wallLamp(76, 82, -1),
      ...wallLamp(164, 82, 1),
      ...houseNumber(162, 62, '1265'),
      ...intercom(80, 54, 3),
      ...f.ironDoor(120, 54, 84, { rise: 13, trim, seed: 411, keystone: true }),
      ...win(38, 413),
      ...win(202, 417),
      ...f.balcony(62, 178, 121, { color: trim, seed: 419, brackets: 4 }),
      plinth(0, W, 19, '#a3967c', { seed: 421 }),
      { d: rect(0, -3, W, FULL, 0.5), ...blocks({ seed: 423, size: [40, 17], color: stone }), flat: true },
    ],
    lamps: [{ x: 67, up: 79, r: 44, k: 0.9 }, { x: 173, up: 79, r: 44, k: 0.9 }],
  };
}

/** Edificio de departamentos: mármol, puerta vidriada, portero con muchos timbres y cantero. */
function edificio() {
  const W = 204;
  const pane = rect(84, 3, 164, 88, 0.8);
  return {
    w: W,
    wall: '#b9b2a4',
    top: FULL,
    parts: [
      ...f.sign(98, 150, 96, 109, '1530', { bg: '#8d8778', fg: '#e8c25a', cap: 8.6, seed: 431, out: 0.8 }),
      // El portero eléctrico, con todos los timbres.
      ...Array.from({ length: 14 }, (_, i) => ({ d: blob(69 + (i % 2) * 5, 62 - Math.floor(i / 2) * 3.6, 0.95), color: hex('#ece6d6'), tall: 0.7, bevel: 0.6, skin: 0, shine: 0.4, flat: true })),
      { d: rect(65, 36, 78, 73, 1), color: hex('#8f949c'), tall: 1, bevel: 0.9, skin: 0.2, shine: 0.6, cast: 1.6 },
      { d: rect(68, 66, 75, 70.6, 0.4), color: hex('#3a3a42'), h: () => 0.6, skin: 0, sunk: 0.8 },
      // Puerta: dos hojas de vidrio con manijas largas.
      { d: join(0, rect(119.6, 26, 121.2, 62, 0.8), rect(126.8, 26, 128.4, 62, 0.8)), color: hex('#d9a441'), tall: 1.4, bevel: 0.8, skin: 0, shine: 0.7, cast: 3 },
      { d: cut(pane, join(0, rect(86.4, 5.4, 102, 85.6, 0.6), rect(104, 5.4, 122.8, 85.6, 0.6), rect(125.2, 5.4, 144, 85.6, 0.6), rect(146, 5.4, 161.6, 85.6, 0.6))), color: hex('#7a6a4a'), tall: 1.3, bevel: 1, skin: 0.3, shine: 0.5, cast: 3 },
      shimmer(pane, { k: 0.34 }),
      ...c.indoors([
        ...pot(95, 433, { kind: 'arbolito', size: 0.95, color: '#d8d2c4' }).map((p) => ({ ...p, d: both(p.d, pane) })),
        ...c.hangingLamp(113, 64, 88, '#c9973c'),
        // Los buzones de los vecinos.
        ...[137, 145, 153].flatMap((x) => [36, 43.4, 50.8].map((u) => ({ d: rect(x - 3.4, u - 3, x + 3.4, u + 3, 0.6), color: hex('#d9ab4c'), tall: 0.9, bevel: 0.7, skin: 0.1, shine: 0.5 }))),
        { d: rect(131, 30, 159, 56.4, 0.8), color: hex('#7a4a2c'), tall: 1.1, bevel: 1, skin: 0.3 },
      ]),
      { d: pane, color: (x, y) => (H - y < 14 ? (Math.floor(x / 9) % 2 ? hex('#3a3238') : hex('#e6dcc6')) : hex('#c9b08a')), h: () => -3, skin: 0.2, shine: 0.1, flat: true, lit: (x, y) => (H - y < 14 ? (Math.floor(x / 9) % 2 ? hex('#6b4a2c') : hex('#f2cf8c')) : hex('#f3c47a')) },
      f.frameAround(82, 166, 90, '#8d8778', { border: 5, seed: 435, cast: 5 }),
      // Cantero.
      ...f.hedge(6, 56, 14, 31, { seed: 437, bumps: 5, flowers: ['#e8433a', '#f0799a'], rate: 0.05 }),
      { d: rect(3, -2, 59, 16, 1), ...blocks({ seed: 439, size: [28, 8.5], color: '#8d8778' }), cast: 3 },
      ...f.airCon(176, 92),
      ...f.balcony(6, 74, 121, { color: '#d6cfc0', seed: 441, brackets: 3, plants: { dx: -10, w: 10 } }),
      plinth(0, W, 12, '#6f6a60', { seed: 443 }),
      { d: rect(0, -3, W, FULL, 0.5), ...blocks({ seed: 445, size: [34, 22], color: '#b9b2a4', depth: 0.6 }), flat: true, shine: 0.2 },
    ],
    lamps: [],
  };
}

/** Hotel de la avenida: marquesina con lamparitas, puerta de vidrio y arbolitos a los costados. */
function hotel() {
  const W = 216;
  const trim = '#ead9b8';
  const win = (cx, s) => windowAt(cx, 36, 30, 58, { trim, frame: '#efe3cc', curtain: '#b8484a', seed: s });
  return {
    w: W,
    wall: '#8a6f86',
    top: FULL,
    parts: [
      ...f.marquee(52, 164, 86, 'HOTEL LUNA', { seed: 451 }),
      ...pot(66, 453, { kind: 'arbolito', color: '#d8d2c4', size: 1.05 }),
      ...pot(150, 455, { kind: 'arbolito', color: '#d8d2c4', size: 1.05 }),
      // La alfombra roja, que baja un escalón.
      { d: rect(88, -2, 128, 3.4, 0.8), color: painted('#a32c34', 457, { damp: 0 }), tall: 2, bevel: 1.4, skin: 0.6, cast: 1.6 },
      ...f.ironDoor(108, 50, 78, { trim, seed: 459, color: '#4b3020', curls: false }),
      ...win(28, 461),
      ...win(188, 463),
      ...f.cornice(0, W, 121, trim, { seed: 465 }),
      plinth(0, W, 20, '#6f5f6c', { seed: 467, material: blocks({ seed: 468, size: [32, 10], color: '#8d8190' }) }),
      wall(0, W, FULL, '#8a6f86', { seed: 469 }),
    ],
    lamps: [{ x: 84, up: 84, r: 60, k: 0.55 }, { x: 132, up: 84, r: 60, k: 0.55 }],
  };
}

const farmacia = () => {
  const boxes = [c.packet('#5aa9d8', '#ffffff'), c.packet('#f2efe4', '#d03a34'), c.packet('#7cc04f', '#ffffff'), c.packet('#f0c04a', '#ffffff'), c.packet('#f2efe4', '#3f7ab0'), c.bottle('#7a4326', '#f2efe4')];
  return local({
    w: 180,
    wall: '#d3ccb8',
    trim: '#efeadb',
    seed: 480,
    name: 'FARMACIA',
    board: { bg: '#f2efe4', fg: '#2f8f4c', edge: '#2f8f4c', cap: 9.8, lit: '#a6f0b0', dx: 9 },
    stripes: ['#2f8f4c', '#f4f3de'],
    front: '#e6e0d0',
    back: '#dfe6da',
    lit: '#eef6d8',
    base: 13,
    above: f.balcony(20, 160, 121, { color: '#efeadb', seed: 482, brackets: 5 }),
    outside: [
      { d: join(0, rect(20.4, 101, 24.8, 113.6, 0.6), rect(16.2, 105, 29, 109.6, 0.6)), color: hex('#35a457'), tall: 3.4, bevel: 1, skin: 0.2, shine: 0.4, cast: 2, lit: hex('#8dffa6') },
    ],
    goods: (x0, x1, u0) =>
      c.indoors([
        ...[36, 18, 0.6].flatMap((du, i) => [...c.row(x0 + 3, x1 - 3, u0 + du, boxes, 483 + i * 2), c.board(x0, x1, u0 + du, '#f4f1e6')]),
      ]),
  });
};

const peluqueria = () =>
  local({
    w: 164,
    wall: '#7f9fae',
    trim: '#efe9da',
    seed: 500,
    name: 'PELUQUERÍA',
    board: { bg: '#2f4a5a', fg: '#f7f1de', edge: '#d9a441', cap: 9 },
    stripes: null,
    front: '#e2d8c2',
    back: '#c9d6d2',
    lit: '#ffe6b0',
    side: 'left',
    outside: c.barberPole(46.5, 44, 30),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.barberSeat(x0 + 24, u0 + 1),
        ...c.barberSeat(x0 + 66, u0 + 1),
        ...c.row(x0 + 37, x0 + 54, u0 + 24, [c.bottle('#5aa9d8', '#f2efe4'), c.bottle('#e87ab0', '#f2efe4'), c.bottle('#7cc04f', '#f2efe4')], 501),
        c.board(x0 + 34, x0 + 56, u0 + 24, '#a86a38'),
        ...c.mirror(x0 + 24, u0 + 46, 9.4, 13),
        ...c.mirror(x0 + 66, u0 + 46, 9.4, 13),
      ]),
  });

const panaderia = () =>
  local({
    w: 188,
    wall: '#cf9f6a',
    trim: '#f3e6c8',
    seed: 520,
    name: 'PANADERÍA',
    board: { bg: '#7a4526', fg: '#ffe6ae', edge: '#e0ad55', cap: 9.4 },
    stripes: ['#b9713a', '#f7ead0'],
    front: '#8a5230',
    back: '#f0d6a0',
    panes: 2,
    above: f.cornice(0, 188, 122, '#f3e6c8', { seed: 521 }),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.row(x0 + 3, x1 - 3, u0 + 41, [c.loaf(11, 5.6), c.loaf(9, 6.2), c.loaf(13, 5)], 523, 1.4),
        c.board(x0, x1, u0 + 41, '#a86a38'),
        ...c.pastries(x0 + 5, x0 + 52, u0 + 24, 525),
        ...c.pastries(x0 + 66, x1 - 8, u0 + 24, 527),
        c.board(x0, x1, u0 + 22.6, '#a86a38'),
        ...c.baguettes(x0 + 4, u0 + 0.6, 529),
        ...c.cake()(x0 + 27, u0 + 1).parts,
        ...c.cake('#8a5434', '#f6e0a8')(x0 + 43, u0 + 1).parts,
        ...c.row(x0 + 64, x1 - 26, u0 + 0.6, [c.loaf(11, 6), c.loaf(9, 6.6)], 531, 1),
        ...c.cake('#fbf1da', '#7cc04f')(x1 - 18, u0 + 1).parts,
      ]),
  });

const jugueteria = () =>
  local({
    w: 184,
    wall: '#d9836a',
    trim: '#f6e8cc',
    seed: 540,
    name: 'JUGUETERÍA',
    board: { bg: '#3f7ab0', fg: '#ffe066', edge: '#ffe066', cap: 9.6 },
    stripes: ['#f0b92c', '#3f7ab0'],
    front: '#d03f38',
    back: '#bfe0e8',
    lit: '#ffe9b8',
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.kite(x0 + 16, u0 + 51, 1.15),
        ...c.train(x0 + 32, u0 + 36, 1.05),
        ...c.blocksToy(x0 + 76, u0 + 36, ['T', 'O', 'S'], 6),
        c.beachBall(x0 + 98, u0 + 40.6, 4.8, ['#7cc04f', '#f7f3e8', '#e87ab0', '#f7f3e8', '#58b0c8', '#f7f3e8']),
        c.board(x0 + 28, x1 - 3, u0 + 36, '#a86a38'),
        ...c.teddy(x0 + 12, u0 + 0.6, 1.25),
        ...c.robot(x0 + 34, u0 + 0.6, 1.2),
        c.beachBall(x0 + 55, u0 + 8, 7.6, ['#e8433a', '#f7f3e8', '#3f7ab0', '#f7f3e8', '#f0b92c', '#f7f3e8']),
        ...c.blocksToy(x0 + 68, u0 + 0.6, ['A', 'B', 'C'], 7.4),
        ...c.teddy(x1 - 13, u0 + 0.6, 1, '#e2c9a0'),
      ]),
  });

/** Cerrajería: un local angosto con la llave gigante colgada. */
const cerrajeria = () =>
  local({
    w: 124,
    wall: '#a8a08a',
    trim: '#e6dcc2',
    seed: 560,
    name: 'CERRAJERÍA',
    board: { bg: '#f0c04a', fg: '#2b2833', edge: '#2b2833', cap: 8 },
    stripes: null,
    front: '#3f4a55',
    back: '#b98a55',
    outside: c.hangingSign(6, 74, 10, (cx, u) => [{ d: c.keyShape(cx - 1, u - 3.4, 1.05), color: hex('#ffd964'), tall: 2, bevel: 1, skin: 0.2, shine: 0.6 }], { color: '#2f4a5a' }),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...Array.from({ length: 15 }, (_, i) => ({ d: c.keyShape(x0 + 6 + (i % 5) * ((x1 - x0 - 12) / 4), u0 + 30 + Math.floor(i / 5) * 12.4, 0.82), color: hex(['#d9a441', '#c3c7cf', '#b9773a'][(i * 7) % 3]), tall: 1, bevel: 0.6, skin: 0.1, shine: 0.7 })),
        { d: rect(x0 + 1.6, u0 + 24, x1 - 1.6, u0 + 66, 0.8), color: wood('#8a5a34', 561, { across: true }), tall: 0.9, bevel: 0.8, skin: 0.4 },
        // Candados sobre el mostrador.
        ...[9, 24, 39].flatMap((dx, i) => [
          { d: rect(x0 + dx - 4.6, u0 + 2, x0 + dx + 4.6, u0 + 10, 1.4), color: hex(['#d9a441', '#b8483a', '#5a8fb0'][i]), tall: 1.6, bevel: 1.3, skin: 0.3, shine: 0.6 },
          { d: ring(arch(x0 + dx - 3.4, u0 + 8, x0 + dx + 3.4, u0 + 12.4, 3.4), arch(x0 + dx - 1.9, u0 + 6, x0 + dx + 1.9, u0 + 12.4, 1.9)), color: hex('#aeb6c0'), tall: 1, bevel: 0.7, skin: 0, shine: 0.7 },
        ]),
        c.board(x0, x1, u0 + 2, '#6b4226'),
      ]),
  });

// ================================================================== Versalles: casas bajas

/** Chalet con techo de tejas, base de piedra y ventana en arco con malvones. */
function chalet() {
  const W = 244;
  const trim = '#c98a45';
  return {
    w: W,
    wall: '#dfd2b8',
    top: 96,
    parts: [
      ...f.chimney(172, 109, 21),
      f.roofTiles(6, W - 6, 91, 131, { seed: 601, slope: 46 }),
      ...houseNumber(147, 64, '6420'),
      ...wallLamp(150, 80, 1),
      ...door(116, 34, 70, '#8a4a28', { transom: 0, trim, rows: [[0.05, 0.4, 1], [0.46, 0.95, 2]], seed: 603, step: 5 }),
      ...flowerBox(50, 28, 42, 605, { flowers: ['#e8527a', '#f0799a', '#f6e6ee'] }),
      ...windowAt(50, 37, 40, 44, { arch: 10, trim, frame: '#6b4326', bars: { step: 5.6, hoops: false }, lace: true, seed: 607, border: 5 }),
      ...windowAt(204, 40, 32, 36, { trim, frame: '#6b4326', shutter: '#7a4a2a', lace: true, seed: 611 }),
      ...pot(152, 613, { flowers: ['#f4c93a', '#f7dd6c'] }),
      { d: rect(0, -3, W, 24, 1), ...stones({ seed: 615, size: 13 }), cast: 2.4 },
      { d: rect(0, 86, W, 93, 0.8), color: wood('#6b4226', 617, { across: true }), tall: 1.6, bevel: 1.2, skin: 0.4, cast: 5 },
      wall(0, W, 91, '#dfd2b8', { seed: 619 }),
    ],
    lamps: [{ x: 159, up: 77, r: 44, k: 1, roof: 86 }],
  };
}

/** Casa de ladrillo a la vista con jardincito adelante, murito y persiana a medio bajar. */
function casaLadrillo() {
  const W = 216;
  const top = 102;
  return {
    w: W,
    wall: '#b0573a',
    top: top + 5,
    parts: [
      ...f.fence(2, 138, { color: '#d6cab0', seed: 621, posts: 3, low: 15, top: 32 }),
      ...f.hedge(9, 74, 12, 36, { seed: 623, bumps: 6, flowers: ['#e8433a', '#f4c93a', '#ffffff'], rate: 0.06 }),
      ...bush(104, 34, 17, 13, 625, { leaves: 60, size: 4, greens: ['#5da33f', '#7cb850', '#468a3a'] }),
      ...houseNumber(148, 66, '785'),
      ...wallLamp(149, 82, -1),
      ...door(176, 34, 71, '#5a3a24', { transom: 0, trim: '#e2d6bc', rows: [[0.05, 0.95, 3]], seed: 627, step: 4 }),
      ...windowAt(70, 42, 58, 40, { trim: '#e2d6bc', frame: '#f0eadb', blind: ['#e9e0cb', 0.42], panes: 3, curtain: '#efe6d4', bars: { step: 7.4, color: '#f0eadb', over: 0.5 }, seed: 629 }),
      f.slab(-1, W + 1, top - 1, '#d9ccb0', { seed: 631, thick: 7 }),
      f.antenna(188, top + 5, 18),
      brickWall(0, W, top, { seed: 633 }),
    ],
    lamps: [{ x: 140, up: 79, r: 44, k: 1 }],
  };
}

/** Casa blanca del pasaje: dos ventanas con postigos, losa marrón y murito con baranda. */
function casaBlanca() {
  const W = 224;
  const white = '#d9d0be';
  const win = (cx, s) => windowAt(cx, 41, 31, 36, { trim: null, frame: '#efe8d8', shutter: '#f0eadc', curtain: '#efe6d4', bars: { step: 9, rails: [46, 53, 60, 67, 73], color: '#f0eadc', cast: 1.6, r: 0.5, over: -1.5 }, seed: s });
  return {
    w: W,
    wall: white,
    top: 112,
    parts: [
      ...f.fence(3, 86, { color: '#b8622f', seed: 641, posts: 2, low: 16, top: 32 }),
      ...bush(28, 28, 15, 9, 643, { leaves: 46, size: 3.4, flowers: ['#e87ab0', '#ffffff'], blooms: 6 }),
      ...bush(62, 26, 12, 8, 645, { leaves: 36, size: 3.2 }),
      ...houseNumber(92, 66, '41'),
      ...wallLamp(97, 84, 1),
      ...door(114, 28, 69, '#ece4d2', { trim: '#b8622f', border: 3, slot: true, rows: [[0.05, 0.32, 2], [0.37, 0.6, 1], [0.65, 0.95, 1]], seed: 647, step: 5 }),
      ...win(44, 649),
      ...win(178, 651),
      ...meter(214, 6, 12, 17, '#cfc5b0'),
      f.slab(-1, W + 1, 88, '#9a4f2c', { seed: 653 }),
      ...molding(0, W, [[109, 113, 2]], '#e6dec9', { seed: 655, cast: 3 }),
      wall(0, W, 112, white, { seed: 657, rough: 1.3 }),
      ...f.hedge(120, 214, 104, 127, { seed: 659, bumps: 9 }),
    ],
    lamps: [{ x: 106, up: 81, r: 42, k: 1 }],
  };
}

/** Casa con garage de madera, alero de tejas y terraza; al costado, la reja con el jardín. */
function casaGarage() {
  const W = 236;
  const garden = [
    ...pot(212, 661, { kind: 'lengua', size: 1.25 }),
    ...bush(190, 52, 13, 17, 663, { leaves: 60, size: 4.4, greens: ['#6fae48', '#86c45c', '#4f8f3a'] }),
    { d: rod(190, 0, 190, 42, 1.8), color: hex('#7a5233'), tall: 1.6, bevel: 1.6, skin: 0.7, cast: 2 },
    ...windowAt(206, 46, 22, 30, { trim: '#e6dcc4', frame: '#6b4326', seed: 665, lit: true }),
    brickWall(168, W, 100, { seed: 667 }),
  ];
  return {
    w: W,
    wall: '#a94f31',
    top: 100,
    parts: [
      ...f.hangingPots([26, 70, 128], 108, 669),
      // La baranda de la terraza.
      ...[111, 117.6].map((u, i) => ({ d: rect(2, u, 160, u + 3.4, 0.9), color: wood('#a86a38', 671 + i, { across: true }), tall: 1.5, bevel: 1.1, skin: 0.5, cast: 3 })),
      ...[8, 54, 104, 154].map((x) => ({ d: rect(x - 2.4, 100, x + 2.4, 122.6, 0.9), color: wood('#8a522c', 673 + x), tall: 1.3, bevel: 1.1, skin: 0.5, cast: 3 })),
      f.roofTiles(10, 152, 81, 94, { seed: 675, slope: 5, size: [9, 6.6], cast: 9, colors: ['#5a4d4a', '#6d5f5a', '#463c3a'] }),
      ...houseNumber(158, 60, '2350'),
      ...f.garageDoor(28, 134, 76, '#c07a35', { leaves: 4, seed: 677 }),
      { d: rect(0, 97, 169, 106, 0.9), color: painted('#dccfb4', 679, { damp: 0 }), tall: 1.8, bevel: 1.4, skin: 0.6, cast: 4, shine: 0.05 },
      ...f.gate(170, 230, 74, garden, { color: '#2f4a42', seed: 681, sky: '#8aa06a', lit: '#e0a050' }),
      { d: rect(160, -2, 170, 92, 1), ...bricks({ seed: 683, size: [9.6, 4.7] }), cast: 3 },
      brickWall(0, 169, 100, { seed: 685 }),
      ...f.hedge(172, W - 1, 76, 112, { seed: 687, bumps: 11 }),
    ],
    lamps: [],
  };
}

/** Casa con remate curvo: base de piedra, ventana en arco amarilla y portón verde. */
function casaCurva() {
  const W = 220;
  const trim = '#d9a548';
  const color = '#e0d5bd';
  const top = f.crest(0, W, 96, 19);
  const t = wall(0, W, 100, color, { seed: 701, rough: 1.2 });
  return {
    w: W,
    wall: color,
    top: 98,
    parts: [
      ...houseNumber(112, 66, '918'),
      ...flowerBox(56, 26, 40, 703, { flowers: ['#f0a0b8', '#f7f1e6', '#e87a98'] }),
      ...windowAt(56, 35, 40, 46, { arch: 9, trim, frame: '#5a3a24', bars: { step: 5.4, color: '#29413a' }, lace: true, seed: 705, border: 6 }),
      ...f.garageDoor(132, 206, 74, '#33704f', { leaves: 2, seed: 707, top: 'vidrio' }),
      f.frameAround(130, 208, 75.6, color, { seed: 709, border: 4 }),
      // El medallón y la moldura del remate.
      { d: ring(blob(110, 102, 6), blob(110, 102, 3.8)), color: painted(trim, 711, { damp: 0 }), tall: 1.5, bevel: 1.1, skin: 0.5, cast: 1.8 },
      { d: cut(top, (x, y) => top(x, y + 5.4)), color: painted(trim, 713, { damp: 0 }), tall: 2.2, bevel: 1.6, skin: 0.7, cast: 3.4, shine: 0.05 },
      ...molding(0, W, [[86, 90, 1.8]], trim, { seed: 715, cast: 3 }),
      { d: rect(0, -3, 126, 25, 1), ...stones({ seed: 717, size: 13, colors: ['#a59a8c', '#bdb2a2', '#8b8174'] }), cast: 2.4 },
      { ...t, d: join(0, t.d, top), h: (x, y) => t.h(x, y, 5) },
      ...f.hedge(4, 70, 90, 114, { seed: 719, bumps: 8 }),
    ],
    lamps: [],
  };
}

/** PH: el portoncito del pasillo, con las chapitas de cada departamento, y una ventana. */
function ph() {
  const W = 176;
  const trim = '#f0e8d4';
  const hall = [
    ...pot(125, 721, { size: 0.8, flowers: ['#e8527a'] }),
    ...pot(150, 723, { size: 0.75, kind: 'lengua' }),
    knob(125.4, 28, 0.9),
    ...f.garageDoor(122.5, 141.5, 60, '#3f7f9c', { leaves: 1, seed: 725 }).slice(2),
    ...c.indoors(c.hangingLamp(149.7, 63, 82, '#b8432f')),
    { d: rect(114, 0, 160, 12, 0.3), ...f.tiles('#c9583c', { size: 5, second: '#ecdfc4', seed: 727 }) },
    { ...wall(114, 160, 82, '#e2cf9f', { seed: 729 }), lit: hex('#e8b868') },
  ];
  return {
    w: W,
    wall: '#cbbf9f',
    top: 104,
    parts: [
      ...[0, 1, 2].flatMap((i) => houseNumber(106, 70 - i * 9.4, String(i + 1))),
      ...intercom(106, 38, 3),
      f.frameAround(114, 160, 80, trim, { seed: 733, border: 4.4 }),
      ...f.gate(114, 160, 80, hall, { color: '#35524a', seed: 731, sky: '#d6c08c', lit: '#e8b868', low: 0.3 }),
      ...windowAt(50, 38, 44, 42, { trim, frame: '#6b4326', blind: ['#7a8f62', 0.3], bars: { step: 6 }, curtain: '#efe6d4', seed: 735 }),
      f.slab(-1, W + 1, 98, '#b9ad90', { seed: 737, thick: 6, cast: 5 }),
      ...f.tank(34, 104),
      plinth(0, W, 18, '#8f8468', { seed: 739 }),
      wall(0, W, 104, '#cbbf9f', { seed: 741 }),
    ],
    lamps: [{ x: 149, up: 61, r: 26, k: 0.7 }],
  };
}

/** Casa de hinchas: blanca con todo azul y la bandera con la V. */
function casaFortinera() {
  const W = 212;
  const blue = '#2c5ba6';
  const flagAt = f.flag(64, 92, ['#f2efe6'], { w: 27, h: 19, seed: 3 });
  const vee = f.vMural(81.5, 85, 13, 12.4, { color: blue, seed: 751 });
  return {
    w: W,
    wall: '#dcd7ca',
    top: 104,
    parts: [
      { ...vee, h: (x) => 1.7 + 1.2 * Math.sin((x - 64) / 4.6 + 4.2) },
      ...flagAt,
      ...houseNumber(132, 64, '1910'),
      ...door(108, 33, 71, blue, { transom: 0, trim: '#3f6fb8', rows: [[0.05, 0.32, 2], [0.38, 0.95, 2]], seed: 753, step: 4, slot: true }),
      ...flowerBox(44, 28, 38, 755, { flowers: ['#ffffff', '#6f9fe0', '#4a7fd0'], color: '#3f6fb8' }),
      ...windowAt(44, 37, 36, 42, { trim: '#3f6fb8', frame: '#efe8d8', lace: true, bars: { step: 6 }, seed: 757 }),
      ...windowAt(180, 37, 34, 42, { trim: '#3f6fb8', frame: '#efe8d8', blind: ['#dfe6ee', 0.5], bars: { step: 6 }, seed: 759 }),
      ...pot(76, 761, { kind: 'mata', flowers: ['#ffffff', '#6f9fe0'], color: '#3f6fb8' }),
      ...molding(0, W, [[92, 96, 2], [103, 107, 2.2]], '#3f6fb8', { seed: 763, cast: 4 }),
      plinth(0, W, 17, '#3f6fb8', { seed: 765 }),
      wall(0, W, 105, '#dcd7ca', { seed: 767 }),
    ],
    lamps: [],
  };
}

/** Casa verde con persianas, banquito y el gato en la ventana. */
function casaVerde() {
  const W = 204;
  const trim = '#ece4cc';
  return {
    w: W,
    wall: '#9db486',
    top: 106,
    parts: [
      ...f.cat(141, 44.6, { color: '#57505c', stripes: false, s: 0.95, dir: 1 }),
      ...houseNumber(38, 66, '357'),
      ...door(62, 32, 70, '#3b6a4a', { transom: 0, trim, rows: [[0.05, 0.4, 1], [0.46, 0.7, 1], [0.76, 0.95, 1]], seed: 771, step: 4 }),
      ...windowAt(150, 44, 58, 38, { trim, frame: '#efe8d8', panes: 3, blind: ['#e6dfca', 0.36], curtain: '#efe6d4', seed: 773 }),
      // El banco de madera, contra la pared.
      ...[21, 17].map((u, i) => ({ d: rect(124, u, 178, u + 2.8, 0.8), color: wood('#a86a38', 775 + i, { across: true }), tall: 1.4, bevel: 1, skin: 0.4, cast: 2.6 })),
      { d: rect(122, 10.4, 180, 13.6, 0.9), color: wood('#b87840', 777, { across: true }), tall: 1.8, bevel: 1.2, skin: 0.4, cast: 3.4 },
      { d: join(0, rect(126, 0, 129, 24, 0.7), rect(173, 0, 176, 24, 0.7)), color: hex('#3a3238'), tall: 1.2, bevel: 1, skin: 0.3, cast: 2 },
      ...pot(96, 779, { kind: 'arbolito', flowers: ['#f08a24', '#f6a23c'] }),
      ...f.cornice(0, W, 99, trim, { seed: 781, big: 0.8 }),
      plinth(0, W, 14, '#77885f', { seed: 783 }),
      wall(0, W, 106, '#9db486', { seed: 785 }),
      f.antenna(30, 104, 20),
    ],
    lamps: [],
  };
}

/** Casa de dos plantas: garage blanco abajo y el balcón de arriba con macetas. */
function dosPlantas() {
  const W = 228;
  return {
    w: W,
    wall: '#c08a62',
    top: FULL,
    parts: [
      ...f.hangingPots([30, 84, 140, 190], 111, 791),
      ...bars(6, 106, W - 6, 122, { step: 6.4, rails: [108, 121], color: '#efe8d8', cast: 2.4 }),
      f.slab(-1, W + 1, 96, '#e2d6bc', { seed: 793, thick: 9, cast: 12 }),
      ...houseNumber(136, 62, '4075'),
      ...f.rollShutter(20, 118, 1, 78, '#dcd6c8', { seed: 795, step: 7 }),
      f.frameAround(18, 120, 80, '#e2d6bc', { seed: 797 }),
      ...door(176, 34, 71, '#7a4326', { transom: 0, trim: '#e2d6bc', rows: [[0.05, 0.95, 2]], seed: 799, step: 4, slot: true }),
      ...pot(208, 801, { kind: 'lengua', color: '#d8d2c4', size: 0.9 }),
      // Arriba, la puerta ventana del balcón.
      ...windowAt(110, 105, 60, 40, { trim: '#e2d6bc', frame: '#efe8d8', panes: 3, curtain: '#efe6d4', seed: 803, sill: false }),
      plinth(0, W, 16, '#8a6446', { seed: 805 }),
      wall(0, W, FULL, '#c08a62', { seed: 807 }),
    ],
    lamps: [],
  };
}

/** El paredón con la V azul. */
function paredonFortinero() {
  const W = 188;
  const top = 84;
  return {
    w: W,
    wall: '#d6d1c4',
    top,
    parts: [
      ...f.graffiti(148, 30, 'VAMOS', 9, '#3f6fb8', '#f4f1e6', { seed: 811, max: 52, shade: '#2c5ba6' }),
      ...f.graffiti(150, 18, 'EL FORTÍN', 7, '#3f6fb8', '#f4f1e6', { seed: 813, max: 52, shade: '#2c5ba6' }),
      f.vMural(66, 17, 74, 60, { seed: 815 }),
      ...chip(168, 66, 11, 8, 817),
      ...molding(0, W, [[top - 1, top + 5, 2.2]], '#3f6fb8', { seed: 819, cast: 4 }),
      plinth(0, W, 12, '#8f8a7c', { seed: 821 }),
      wall(0, W, top, '#d6d1c4', { seed: 823, rough: 1.2 }),
      ...f.hedge(70, 176, top - 6, top + 34, { seed: 825, bumps: 14 }),
    ],
    lamps: [],
  };
}

/** Cerco de ligustro sobre un murito de ladrillo. */
function ligustro() {
  const W = 160;
  return {
    w: W,
    wall: '#5a8f3e',
    top: 78,
    parts: [
      ...f.gate(112, 144, 60, [...bush(128, 34, 15, 20, 831, { leaves: 50, size: 4, flowers: ['#f0799a', '#ffffff'], blooms: 6 }), { d: rect(112, 0, 144, 9, 0.4), ...f.tiles('#c9583c', { size: 5, second: '#ecdfc4', seed: 833 }) }], { color: '#2f4a42', seed: 835, sky: '#6f9a5a' }),
      ...[107, 149].flatMap((x) => [
        { d: rect(x - 6.4, 66, x + 6.4, 70, 1), color: painted('#d9cbb0', x, { damp: 0 }), tall: 2, bevel: 1.3, skin: 0.5, cast: 3 },
        { d: rect(x - 5.2, -2, x + 5.2, 67, 0.9), ...bricks({ seed: 837 + x, size: [9.6, 4.7] }), cast: 3 },
      ]),
      ...molding(0, 102, [[25, 29, 1.8]], '#d9cbb0', { seed: 839 }),
      { d: rect(0, -3, 104, 26, 0.8), ...bricks({ seed: 841 }), cast: 3 },
      { d: rect(153, -3, W, 26, 0.8), ...bricks({ seed: 843 }), cast: 3 },
      ...f.hedge(0, 106, 20, 84, { seed: 845, bumps: 7, size: 3.6, step: 3, flowers: ['#f7f1e6', '#f0a0b8'], rate: 0.03 }),
      ...f.hedge(150, W, 20, 80, { seed: 847, bumps: 6, size: 3.6, step: 3 }),
    ],
    lamps: [],
  };
}

/** Paredón bajo de ladrillo: lugar para una cartelera. */
function paredonLadrillo() {
  const W = 164;
  const top = 82;
  return {
    w: W,
    wall: '#b0573a',
    top,
    panel: 82,
    parts: [
      ...f.ivy([[W - 10, top - 6, 15, 17], [W - 26, top + 3, 13, 8]], 851),
      ...f.poster(20, 28, 19, 25, '#f0e2bf', [['BAILE', 4.4, '#2c5ba6'], ['EN EL CLUB', 2.4, '#a03328']], [{ d: f.star(20, 34, 4.6), color: hex('#2c5ba6'), h: () => 0.7, skin: 0.2, flat: true }], { turn: -0.05, seed: 9 }),
      ...molding(0, W, [[top - 1, top + 5, 2.2]], '#d9cbb0', { seed: 853, cast: 4 }),
      plinth(0, W, 11, '#a99c82', { seed: 855 }),
      brickWall(0, W, top, { seed: 857 }),
      ...f.hedge(6, 92, top - 6, top + 36, { seed: 859, bumps: 15 }),
    ],
    lamps: [],
  };
}

// ------------------------------------------------------------------ Versalles: negocios

const ferreteria = () => {
  const tins = [c.can('#c9402f'), c.can('#3f7ab0'), c.can('#f0b92c'), c.can('#3f7a4f'), c.pan('#8e95a0')];
  return {
    ...local({
      w: 180,
      wall: '#b7a27c',
      trim: '#e2d6bc',
      seed: 870,
      name: 'FERRETERÍA',
      board: { bg: '#35608c', fg: '#fff1cf', edge: '#f0b92c', cap: 9 },
      stripes: ['#f0b92c', '#35608c'],
      front: '#5a6a72',
      back: '#c9a878',
      side: 'left',
      outside: [
        // Escobas y un rastrillo en un tacho.
        ...[0, 1, 2].map((i) => ({ d: join(0, rod(164 + i * 3.4, 8, 160 + i * 5.4, 60 + i * 3, 0.8)), color: hex(['#c98d4e', '#d03a34', '#3f7a4f'][i]), tall: 0.9, bevel: 0.8, skin: 0.2, cast: 3 })),
        ...[0, 2].map((i) => ({ d: rect(155 + i * 5.4, 60 + i * 3, 165 + i * 5.4, 72 + i * 3, 1.6), color: (x) => (Math.sin(x * 5) > 0.2 ? hex('#e2bd6a') : hex('#c79a45')), tall: 1.4, bevel: 1.2, skin: 0.4, cast: 3 })),
        { d: rect(158, 0, 176, 20, 1.4), color: hex('#8fa3ad'), h: (x, y) => 2.4 * Math.sqrt(Math.max(0, 1 - ((x - 167) / 9.6) ** 2)) + 0.25 * Math.sin(y * 1.5), skin: 0.3, shine: 0.5, cast: 3 },
      ],
      goods: (x0, x1, u0) =>
        c.indoors([
          ...c.tools(x0 + 12, u0 + 34),
          ...c.tools(x0 + 60, u0 + 34),
          { d: rect(x0 + 3, u0 + 28, x1 - 3, u0 + 56, 0.8), color: wood('#c98d4e', 871, { across: true }), tall: 0.8, bevel: 0.8, skin: 0.4 },
          ...c.row(x0 + 4, x1 - 4, u0 + 12, tins, 873),
          c.board(x0, x1, u0 + 12, '#8a5a34'),
          ...c.row(x0 + 4, x1 - 4, u0 + 0.6, [c.packet('#d9d2c0', '#c9402f'), c.packet('#8a5a34', '#f0d9a8')], 875),
        ]),
    }),
  };
};

const heladeria = () =>
  local({
    w: 160,
    wall: '#e3b3b8',
    trim: '#fbf3e4',
    seed: 880,
    name: 'HELADERÍA',
    board: { bg: '#f7f1e2', fg: '#d0567a', edge: '#7cc4c0', cap: 9.4, lit: '#ff8fb4' },
    stripes: ['#7cc4c0', '#fbf3e4'],
    front: '#e9dcc4',
    back: '#f6dfe2',
    lit: '#ffe9c8',
    base: 26,
    outside: c.iceCream(16, 3, 1.18),
    goods: (x0, x1, u0) =>
      c.indoors([
        // Los baldes de helado, con su montaña.
        ...['#f6b8cb', '#fbe6b0', '#8a5434', '#b9dca0', '#f7f3e8', '#e87a98'].flatMap((k, i) => {
          const x = x0 + 9 + i * ((x1 - x0 - 18) / 5);
          return [
            { d: rect(x - 6.4, u0, x + 6.4, u0 + 7, 0.8), color: hex('#c3c7cf'), tall: 1.4, bevel: 1, skin: 0.1, shine: 0.6 },
            { d: join(1.4, blob(x, u0 + 8, 6, 4.4), blob(x - 2.4, u0 + 10.4, 3, 2.6), blob(x + 2, u0 + 11, 2.8, 2.6)), color: hex(k), tall: 2.4, bevel: 3, skin: 0.8, shine: 0.25 },
          ];
        }),
        ...['CHOCOLATE', 'FRUTILLA', 'DULCE DE LECHE'].map((t, i) => ({ d: letters(t, 3, (x0 + x1) / 2, Y(u0 + 40 - i * 6.4)), color: hex('#7a3a52'), h: () => 0.9, skin: 0, flat: true })),
        { d: rect(x0 + 10, u0 + 21, x1 - 10, u0 + 44, 1.4), color: hex('#fdf6e6'), tall: 0.9, bevel: 0.8, skin: 0.3 },
      ]),
  });

/** Gomería: el portón abierto, las cubiertas apiladas y el cartel. */
function gomeria() {
  const W = 192;
  const top = 104;
  return {
    w: W,
    wall: '#b9a981',
    top: top + 5,
    parts: [
      ...f.sign(30, 162, 86, 101, 'GOMERÍA', { bg: '#f0c04a', fg: '#2b2833', edge: '#2b2833', cap: 9.6, seed: 891 }),
      ...c.tire(20, 9.4, 9.4),
      ...c.tire(20, 27.6, 9.2),
      ...c.tire(20, 45.4, 9),
      ...c.tire(174, 9.6, 9.6),
      ...c.tire(38, 9, 9),
      // Adentro del taller.
      ...c.indoors([
        ...c.tire(70, 34, 8),
        ...c.tire(88, 34, 8),
        ...c.tire(106, 34, 8),
        ...c.tire(124, 34, 8),
        c.board(58, 138, 25, '#6b4226'),
        ...c.tools(60, 50),
        ...c.tools(108, 50),
        // El tarro de agua para buscar la pinchadura.
        { d: blob(98, 16.4, 13, 2.2), color: hex('#7fb7cc'), tall: 0.4, bevel: 1, skin: 0.1, shine: 0.7 },
        { d: join(0.6, rect(85, 1, 111, 15, 3), blob(98, 16, 14.4, 3)), color: hex('#5a6a72'), tall: 2.2, bevel: 2, skin: 0.4, shine: 0.3 },
        ...c.tire(130, 9, 8.6),
        ...c.hangingLamp(98, 72, 84, '#c9402f'),
      ]),
      { d: rect(50, 0, 146, 82, 0.8), color: (x, y) => (H - y < 6 ? hex('#6b6258') : hex('#8a7458')), h: () => -3, skin: 0.5, shine: 0, flat: true, lit: (x, y) => (H - y < 6 ? hex('#a07a48') : hex('#d9a35c')) },
      f.frameAround(48, 148, 83, '#e2d6bc', { seed: 893, cast: 7 }),
      ...f.poster(172, 48, 20, 26, '#c9402f', [['AIRE', 5, '#fff1cf'], ['GRATIS', 3, '#ffe066']], [], { turn: 0.04, seed: 7 }),
      f.slab(-1, W + 1, top - 1, '#8f8468', { seed: 895, thick: 6, cast: 5 }),
      plinth(0, W, 15, '#7d7258', { seed: 897 }),
      wall(0, W, top, '#b9a981', { seed: 899 }),
    ],
    lamps: [],
  };
}

// ================================================================== esquinas

/**
 * Edificio de esquina. `side`: de qué lado está la ochava (el que da a la calle que cruza), con su
 * puerta; el resto es el local, con la vidriera y el toldo.
 */
export function esquina({ side, w = 196, wall: color, trim, front, name, board, stripes, goods, back, lit, seed, corner = 34, top = FULL, above, outside = [], extra = [] }) {
  const left = side === 'left';
  const [a, b] = left ? [0, corner] : [w - corner, w];
  const cx = (a + b) / 2;
  const [x0, x1] = left ? [corner + 9, w - 9] : [9, w - corner - 9];
  // La ochava mira para el costado: a la izquierda le da el sol y a la derecha queda en sombra.
  const tone = painted(color, seed + 3);
  const edge = left ? corner : w - corner;
  const quoins = Array.from({ length: 9 }, (_, i) => rect(edge - (i % 2 ? 4.4 : 6), i * 15.6 + 0.5, edge + (i % 2 ? 4.4 : 6), i * 15.6 + 14.9, 1)).filter((q) => Y(0) - q.in[3] < top);
  const shade2 = left ? 0 : 0.26;
  return {
    w,
    wall: color,
    top,
    parts: [
      ...extra,
      ...outside,
      ...f.shop(x0, x1, { name, board, stripes, front, side: null, goods, back, lit, panes: 3, seed, base: 17 }),
      // El canto de la esquina, en bloques de piedra.
      { d: join(0, ...quoins), color: painted(trim, seed + 5, { damp: 0.25 }), tall: 1.7, bevel: 1.3, skin: 0.6, cast: 2.6, shine: 0.05 },
      // La puerta de la ochava, angosta porque se la ve de costado.
      ...f.sign(a + 3.4, b - 3.4, 99, 109, name.split(' ')[0], { ...board, cap: 5, curls: false, seed: seed + 7 }),
      ...f.ironDoor(cx + (left ? -1 : 1), 21, 80, { color: front, seed: seed + 9, trim, border: 3.4, lit: lit ?? '#ffd58a', curls: false }),
      ...(above ?? []),
      plinth(0, w, 16, '#a3957c', { seed: seed + 11 }),
      { ...wall(a, b, top, color, { seed: seed + 13 }), color: (x, y) => { const c2 = tone(x, y); return left ? c2.map((v) => Math.min(1, v * 1.06)) : c2.map((v) => v * (1 - shade2)); } },
      wall(left ? corner : 0, left ? w : w - corner, top, color, { seed: seed + 15 }),
    ],
    lamps: [],
  };
}

const cafeGoods = (seed) => (x0, x1, u0) =>
  c.indoors([
    ...[0.24, 0.5, 0.76].flatMap((k) => c.hangingLamp(x0 + (x1 - x0) * k, u0 + 42, u0 + 66, '#7a2a33')),
    ...[0.2, 0.52, 0.84].flatMap((k) => {
      const cx = x0 + (x1 - x0) * k;
      return [
        { d: rect(cx - 2, u0 + 17.4, cx + 2, u0 + 20.4, 1), color: hex('#d9cfba'), tall: 1.1, bevel: 1, skin: 0.1, shine: 0.3 },
        { d: rect(cx - 10, u0 + 15.4, cx + 10, u0 + 17.6, 0.9), color: hex('#6b3f22'), tall: 1.3, bevel: 0.9, skin: 0.3, shine: 0.3 },
        { d: rod(cx, u0, cx, u0 + 16, 0.9), color: hex('#3a3238'), tall: 0.9, bevel: 0.8, skin: 0.1 },
        ...c.chair(cx - 13, u0 - 2, 0.86, '#6b3522').slice(1),
      ];
    }),
    ...c.painting(x0 + 3, u0 + 29, x0 + 23, u0 + 45, c.landscape('#e8b98a', '#5a6f5c', '#f7e2a0')),
    ...c.painting(x1 - 21, u0 + 28, x1 - 4, u0 + 46, c.dogPortrait),
    ...c.row(x0 + (x1 - x0) * 0.36, x0 + (x1 - x0) * 0.64, u0 + 31, [c.bottle('#3d6b38'), c.bottle('#7a4326'), c.bottle('#c9973c', '#c9402f')], seed),
    c.board(x0 + (x1 - x0) * 0.35, x0 + (x1 - x0) * 0.65, u0 + 31, '#6b3f22'),
  ]);

const esquinaCafe = () =>
  esquina({
    side: 'left',
    wall: '#c4a372',
    trim: '#e9dab8',
    front: '#4a2c22',
    name: 'CAFÉ',
    board: { bg: '#2a2026', fg: '#ffd66b', edge: '#c9973c', cap: 10, curls: true, lit: '#ffd66b' },
    stripes: ['#8a2a30', '#ecdcb8'],
    back: '#d39a55',
    lit: '#ffc468',
    seed: 910,
    goods: cafeGoods(911),
    outside: c.bistro(118),
    above: f.cornice(0, 196, 121, '#e9dab8', { seed: 913 }),
  });

const esquinaBar = () =>
  esquina({
    side: 'right',
    wall: '#b98476',
    trim: '#ead8bc',
    front: '#24463c',
    name: 'BODEGÓN',
    board: { bg: '#24463c', fg: '#ffe3a0', edge: '#c9973c', cap: 9.6, curls: true, lit: '#ffe3a0' },
    stripes: ['#2f5f4c', '#ecdcb8'],
    back: '#c98a50',
    lit: '#ffbe62',
    seed: 930,
    goods: cafeGoods(931),
    outside: c.chalkboard(140, [{ text: 'MENÚ', color: '#f7d65a', cap: 3.8 }, 'GUISO', 'FLAN'], { w: 20, h: 31 }),
    above: f.cornice(0, 196, 121, '#ead8bc', { seed: 933 }),
  });

const esquinaConfiteria = () =>
  esquina({
    side: 'left',
    wall: '#9fb0a4',
    trim: '#e9e2cc',
    front: '#7a3a44',
    name: 'CONFITERÍA',
    board: { bg: '#f0e4c8', fg: '#8a2f44', edge: '#8a2f44', cap: 9 },
    stripes: ['#c9667c', '#f4ead2'],
    back: '#edd3a8',
    lit: '#ffdc98',
    seed: 950,
    above: f.balcony(44, 186, 121, { color: '#e9e2cc', seed: 951, brackets: 5 }),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.row(x0 + 4, x1 - 4, u0 + 44, [c.jar(['#f6b8cb', '#fbe6b0', '#b9dca0']), c.jar(['#7a4326', '#a86a3a'], '#c9973c'), c.packet('#c9667c', '#f4ead2')], 953),
        c.board(x0, x1, u0 + 44, '#a86a38'),
        ...c.row(x0 + 6, x1 - 6, u0 + 25, [c.cake(), c.cake('#8a5434', '#f6e0a8'), c.cake('#fbf1da', '#7cc04f'), c.cake('#f7dd8a', '#e8527a')], 955, 5),
        c.board(x0, x1, u0 + 23.6, '#a86a38'),
        ...c.pastries(x0 + 6, x1 - 8, u0 + 1.4, 957),
      ]),
  });

const esquinaTeatro = () =>
  esquina({
    side: 'right',
    wall: '#a8885f',
    trim: '#ecdcb8',
    front: '#5a2430',
    name: 'TEATRO',
    board: { bg: '#5a2430', fg: '#ffe08a', edge: '#d9a441', cap: 10.6, lit: '#ffe08a' },
    stripes: null,
    back: '#8a3a40',
    lit: '#ffb870',
    seed: 970,
    above: f.cornice(0, 196, 121, '#ecdcb8', { seed: 971 }),
    goods: (x0, x1, u0) => {
      const w = (x1 - x0) / 3;
      const card = (i, bg, a, b2, art) => f.poster(x0 + w * (i + 0.5), u0 + 6, w - 12, 50, bg, [[a, 5.4, '#ffe9b8'], [b2, 4, '#ffe9b8']], art, { seed: 40 + i });
      const [m0, m1, m2] = [0, 1, 2].map((i) => x0 + w * (i + 0.5));
      return c.indoors([
        ...card(0, '#7a2a4a', 'EL TANGO', 'DEL PERRO', [{ d: blob(m0, u0 + 23.4, 9.4, 11.4), color: (x, y) => c.dogPortrait((x - m0) / 18.8 + 0.5, (H - y - u0 - 12) / 22.8), h: () => 0.8, skin: 0.5, flat: true }]),
        ...card(1, '#2f4f7a', 'LA LUNA', 'Y EL FAROL', [{ d: cut(blob(m1, u0 + 24, 9), blob(m1 + 4.4, u0 + 26, 7.6)), color: hex('#ffe08a'), tall: 1.4, bevel: 1.6, skin: 0.4 }]),
        ...card(2, '#3f6f4a', 'GRAN', 'COMEDIA', [{ d: cut(blob(m2, u0 + 24, 8, 9), join(0, blob(m2 - 3, u0 + 27, 1.8, 1.2), blob(m2 + 3, u0 + 27, 1.8, 1.2), cut(blob(m2, u0 + 21.6, 4.6, 3.8), blob(m2, u0 + 24.4, 5, 3.6)))), color: hex('#f4e6c4'), tall: 1.4, bevel: 1.6, skin: 0.4 }]),
      ]);
    },
  });

const esquinaAlmacen = () =>
  esquina({
    side: 'left',
    wall: '#c9b68e',
    trim: '#e9dfc4',
    front: '#3f6a55',
    name: 'DESPENSA',
    board: { bg: '#f0e4c8', fg: '#3f6a55', edge: '#c9402f', cap: 9.4 },
    stripes: ['#3f7a5c', '#f4ead2'],
    back: '#dfc08a',
    seed: 990,
    above: f.cornice(0, 196, 118, '#e9dfc4', { seed: 991, big: 0.7 }),
    outside: c.crate(48, 0.4, 24, 'naranja', 993).concat(c.crate(74, 0.4, 24, 'manzana', 995)),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.salamis(x0 + 8, x1 - 8, u0 + 61, 997),
        ...c.row(x0 + 4, x1 - 4, u0 + 26, [c.bottle('#3d6b38'), c.bottle('#d9c98a', '#3d6b38'), c.packet('#e8c25a', '#a03328'), c.jar(['#7cc04f', '#a9d06a'])], 999),
        c.board(x0, x1, u0 + 26, '#8a5a34'),
        ...c.row(x0 + 4, x1 - 4, u0 + 0.6, [c.can('#c9402f'), c.can('#e0a02c'), c.can('#37608f'), c.cheese(), c.packet('#d9d2c0', '#37608f')], 1001),
      ]),
  });

const esquinaBazar = () =>
  esquina({
    side: 'right',
    wall: '#a9bccb',
    trim: '#ece6d6',
    front: '#35608c',
    name: 'BAZAR',
    board: { bg: '#35608c', fg: '#ffe9b0', edge: '#ffe9b0', cap: 10.6 },
    stripes: ['#e0a02c', '#f4ead2'],
    back: '#e6cfa0',
    seed: 1010,
    above: f.cornice(0, 196, 118, '#ece6d6', { seed: 1011, big: 0.7 }),
    outside: c.bucket(24, 1013, ['#e8527a', '#f0799a', '#ffffff']).concat(c.bucket(38, 1015, ['#f4c93a', '#f08a24'], { color: '#c98d4e' })),
    goods: (x0, x1, u0) =>
      c.indoors([
        ...c.row(x0 + 5, x1 - 5, u0 + 42, [c.pan('#c9402f'), c.pan('#3f7ab0'), c.pan('#8e95a0'), c.pan('#e0a02c')], 1017, 1.6),
        c.board(x0, x1, u0 + 42, '#8a5a34'),
        ...c.row(x0 + 5, x1 - 5, u0 + 22, [c.jar(['#f7f3e8', '#e8dcc0']), c.can('#f7f3e8', '#3f7ab0'), c.bottle('#cfe6ee', '#c98d4e'), c.can('#e0a02c')], 1019),
        c.board(x0, x1, u0 + 22, '#8a5a34'),
        ...c.tableLamp(x0 + 14, u0 + 0.6, 19, '#d8643f'),
        ...c.row(x0 + 28, x1 - 5, u0 + 0.6, [c.pan('#3f7a4f'), c.pan('#c9402f'), c.packet('#e8c25a')], 1021, 1.6),
      ]),
  });

export const CASAS = {
  // San Telmo
  'casona-rosa': casonaRosa,
  'casona-celeste': casonaCeleste,
  'casa-ocre': casaOcre,
  'casa-bordo': casaBordo,
  'casa-terracota': casaTerracota,
  pasaje,
  garage,
  paredon,
  'paredon-pelota': paredonPelota,
  antiguedades,
  almacen,
  kiosco,
  verduleria,
  bar,
  pizzeria,
  libreria,
  // Monserrat
  'casona-amarilla': casonaAmarilla,
  'edificio-paris': edificioParis,
  edificio,
  hotel,
  farmacia,
  peluqueria,
  panaderia,
  jugueteria,
  cerrajeria,
  // Versalles
  chalet,
  'casa-ladrillo': casaLadrillo,
  'casa-blanca': casaBlanca,
  'casa-garage': casaGarage,
  'casa-curva': casaCurva,
  ph,
  'casa-fortinera': casaFortinera,
  'casa-verde': casaVerde,
  'dos-plantas': dosPlantas,
  'paredon-fortinero': paredonFortinero,
  ligustro,
  'paredon-ladrillo': paredonLadrillo,
  ferreteria,
  heladeria,
  gomeria,
  // Esquinas
  'esquina-cafe': esquinaCafe,
  'esquina-bodegon': esquinaBar,
  'esquina-confiteria': esquinaConfiteria,
  'esquina-teatro': esquinaTeatro,
  'esquina-despensa': esquinaAlmacen,
  'esquina-bazar': esquinaBazar,
};
