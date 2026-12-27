// Los dibujos de la carrera de sortija, de plastilina → public/assets/sortija (npm run sortija).
//
//   npm run sortija                 todo
//   npm run sortija -- cosas        sólo ese atlas (caballo, yo, cosas) o esa pieza (pista, cerco, fondo)
//   npm run sortija -- --rapido     una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, hash, hex, knead, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { letters, textWidth } from '../plastilina/letras.mjs';
import { CABALLOS, JINETES, MANOS, MONTURA } from './figuras.mjs';

const LARGO = 480;
const vuelta = (x, r, make) => [x, ...(x - r < 0 ? [x + LARGO] : []), ...(x + r > LARGO ? [x - LARGO] : [])].flatMap(make);
const madera = (base, seed, l = 12) => (x, y) => mixColor(hex(base), hex('#8a5a4a'), 0.3 * clamp(0.5 + 0.8 * noise(x / l, y / 1.8, seed)));

/** La pista de tierra clara, con el pasto en los dos bordes. */
const pista = () => clayOf(LARGO, 72, { wrap: true }).render((x, y) => {
  const borde = 7 + 1.6 * noise(x / 12, 2, 9601, 40);
  const abajo = 60 + 1.6 * noise(x / 12, 7, 9603, 40);
  const pasto = Math.max(smooth(borde + 1, borde - 1, y), smooth(abajo - 1, abajo + 1, y));
  const mata = noise(x / 2, y / 3, 9605, 240);
  const tierra = mixColor(hex('#f6dba6'), hex('#e6bd80'), clamp(0.5 + 0.7 * noise(x / 10, y / 2, 9607, 48)));
  const verde = mixColor(hex('#86cc58'), hex('#5cab4c'), clamp(0.5 + 0.6 * mata));
  // Las huellas del galope.
  const [cx, cy] = [Math.floor(x / 24), Math.floor((y - 12) / 12)];
  const [fx, fy] = [(cx + 0.3 + 0.4 * hash(cx, cy, 9609)) * 24, 12 + (cy + 0.3 + 0.4 * hash(cy, cx, 9611)) * 12];
  const pozo = hash(cx, cy, 9613) < 0.5 && cy >= 0 && cy < 4 ? smooth(3, 1.6, Math.hypot((x - fx) / 1.3, y - fy)) : 0;
  return { h: pasto * (1.6 + 0.9 * mata) + 0.4 * knead(x, y, 9615, 1, LARGO) - 1.1 * pozo * (1 - pasto), color: mixColor(mixColor(tierra, hex('#d3a66c'), 0.6 * pozo), verde, pasto), shine: 0.06 };
});

/** El cerco de troncos blancos del borde, con sus banderines. */
const cerco = () => model(LARGO, 44, [
  ...Array.from({ length: 24 }, (_, i) => ({ d: poly([[i * 20 + 3, 8 + 3 * Math.sin((i / 4) * Math.PI) ** 2], [i * 20 + 15, 8 + 3 * Math.sin(((i + 0.6) / 4) * Math.PI) ** 2], [i * 20 + 9, 20 + 3 * Math.sin((i / 4) * Math.PI) ** 2]], 0.6), color: hex(['#ff5a7a', '#ffd23f', '#3fb6f0', '#ffffff'][i % 4]), tall: 7, bevel: 1.2, cast: 1.4 })),
  ...Array.from({ length: 7 }, (_, i) => vuelta(i * 80, 6, (x) => [{ d: join(0.6, stick(x, 8, x, 42, 2.7), ball(x, 6.4, 3.2)), color: madera('#fff6e6', 9620 + (i % 6), 4), tall: 6, bevel: 2.4, skin: 0.6, cast: 2 }])).flat().filter((_, i, a) => i < a.length),
  ...[20, 33].map((y, i) => ({ d: box(LARGO / 2, y, LARGO, 2.4, 1), color: madera('#fdeed6', 9630 + i, 16), tall: 4, bevel: 2, skin: 0.6, cast: 2 })),
], { seed: 9619 });

/** A lo lejos: los toldos de la feria, los galpones y la arboleda. */
const fondo = () => {
  const copa = (x, y, r, c, seed) => vuelta(x, r * 1.4, (cx) => [
    { d: join(3, ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + hash(seed, i); return ball(cx + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.42, r * (0.5 + 0.14 * hash(i, seed, 3)), r * 0.44); })), color: hex(c), tall: 3, bevel: 5, skin: 1.5, cast: 1 },
  ]);
  const toldo = (x, c, seed) => [
    ...[0, 1, 2, 3, 4].map((i) => ({ d: join(0.2, box(x - 24 + i * 12, 84, 6, 6, 0.4), ball(x - 24 + i * 12, 90, 6, 4)), color: hex(i % 2 ? '#fff4e4' : c), tall: 7, bevel: 1.6, cast: 1.6 })),
    ...[0, 1, 2, 3].map((i) => ({ d: ball(x - 18 + i * 12, 103, 4.4, 3.4), color: hex(['#ffd23f', '#ff8a5a', '#8fd07a', '#e88ab8', '#7fc4e8'][Math.floor(hash(i, seed) * 5)]), tall: 5, bevel: 2 })),
    { d: box(x, 109, 27, 4, 0.8), color: hex('#d8a878'), tall: 4, bevel: 1.2, cast: 1 },
    { d: box(x, 98, 26, 10, 0.4), color: hex('#b88f8a'), tall: 1, bevel: 0.6 },
  ];
  const galpon = (x, w, c, techo) => [
    { d: join(0, box(x, 92, 9, 14, 7)), color: hex('#8a7f9a'), tall: 4.6, bevel: 1 },
    { d: ball(x, 62, 5), color: hex('#b8d8e8'), tall: 5, bevel: 1, shine: 0.5 },
    { d: poly([[x - w / 2 - 4, 66], [x, 44], [x + w / 2 + 4, 66], [x + w / 2 + 4, 71], [x, 50], [x - w / 2 - 4, 71]], 0.8), color: hex(techo), tall: 6, bevel: 1.6, cast: 2 },
    { d: poly([[x - w / 2, 68], [x, 48], [x + w / 2, 68], [x + w / 2, 112], [x - w / 2, 112]], 1), color: hex(c), tall: 3.4, bevel: 1.6, cast: 2 },
  ];
  return model(LARGO, 150, [
    ...toldo(62, '#e8707a', 3), ...toldo(124, '#5fb0d8', 5), ...toldo(330, '#f0b84a', 7), ...toldo(392, '#7fbf7a', 9),
    ...galpon(222, 84, '#f0bfa8', '#c9808a'), ...galpon(450, 40, '#f4d9b8', '#8f8fb8'),
    ...Array.from({ length: 12 }, (_, i) => copa(10 + i * 40, 88 - 10 * hash(i, 5, 96), 24 + 5 * hash(i, 6, 96), ['#8ccb98', '#7dbf90', '#a2d3a2', '#b4d99a'][i % 4], 9640 + i)).flat(),
    ...Array.from({ length: 12 }, (_, i) => copa(28 + i * 40, 64 - 14 * hash(i, 7, 96), 22, i % 2 ? '#b3dcc4' : '#bfe2cc', 9660 + i)).flat(),
    { d: box(LARGO / 2, 84, LARGO, 24), color: hex('#9ccfa8'), tall: 0.4, bevel: 0.2, cast: 0 },
    { d: box(LARGO / 2, 132, LARGO, 28), color: hex('#a2d38a'), tall: 0.6, bevel: 0.2, cast: 0 },
  ], { seed: 9639 });
};

// ================================================================== lo del camino

/** El arco de donde cuelga la argolla: la soga y la argolla las pone el juego. */
const arco = (oro) => () => model(112, 150, [
  ...[-2, -1, 0, 1, 2].flatMap((i) => [{ d: poly([[56 + i * 18 - 7, 17], [56 + i * 18 + 7, 17], [56 + i * 18, 28]], 0.6), color: hex(oro ? (i % 2 ? '#ffffff' : '#ff5a7a') : ['#ffd23f', '#3fb6f0', '#ff5a7a'][(i + 3) % 3]), tall: 8, bevel: 1.2, cast: 1.2 }]),
  { d: box(56, 12, 53, 4.6, 1.6), color: oro ? hex('#ffd23f') : madera('#f0a45a', 9680, 12), tall: 8, bevel: 2.6, skin: 0.4, shine: oro ? 0.7 : 0.25, cast: 3 },
  ...[8, 104].flatMap((x) => [
    { d: ball(x, 6, 5), color: hex(oro ? '#ff5a7a' : '#ffd23f'), tall: 10, bevel: 3, shine: 0.6 },
    { d: box(x, 78, 3.6, 69, 1.2), color: (_, y) => (Math.floor((y + x * 0.4) / 11) % 2 ? hex('#ffffff') : hex(oro ? '#ffb52e' : '#4f9fd8')), tall: 6, bevel: 2.8, shine: 0.3, cast: 2 },
  ]),
], { seed: 9681 });
const argolla = (c, brillo) => () => model(22, 22, [{ d: cut(ball(11, 11, 9), ball(11, 11, 5.4)), color: hex(c), tall: 5, bevel: 1.9, shine: 0.9, skin: 0.1 }, ...(brillo ? [{ d: ball(11, 1.8, 1.8), color: hex('#ff5a7a'), tall: 7, bevel: 1.2 }] : [])], { seed: 9683 });
const palillo = () => model(30, 6, [{ d: join(0.4, stick(2, 3, 26, 3, 1.3), ball(27, 3, 1.4)), color: hex('#fff1c9'), tall: 4, bevel: 1.3, shine: 0.4 }, { d: box(4, 3, 3, 1.9, 0.6), color: hex('#e8486a'), tall: 5, bevel: 1.2 }], { seed: 9685 });
const fardo = () => model(34, 26, [
  ...[10, 24].map((x) => ({ d: box(x, 13.6, 1, 10, 0.5), color: hex('#e8574a'), tall: 9, bevel: 0.8 })),
  { d: box(17, 13.6, 15.4, 9.8, 3.2), color: (x, y) => mixColor(hex('#ffe08a'), hex('#eabf55'), clamp(0.5 + noise(x / 7, y / 1.2, 9687))), h: (x, y) => 0.6 * noise(x / 6, y, 9688), tall: 5, bevel: 4, skin: 1.4 },
], { seed: 9686 });
/** Una valla baja, pintada de colores, como las de salto. */
const tronco = () => model(36, 28, [
  ...[5, 31].map((x) => ({ d: join(1, box(x, 15, 2.4, 11, 0.8), box(x, 25, 4.6, 1.8, 0.8)), color: hex('#ffffff'), tall: 7, bevel: 1.8, cast: 2 })),
  ...[9, 17].map((y) => ({ d: box(18, y, 14, 2.6, 1.2), color: (x) => hex(Math.floor(x / 6) % 2 ? '#e8574a' : '#ffffff'), tall: 4, bevel: 2, shine: 0.3, cast: 2 })),
], { seed: 9689 });
const largada = (texto, fondo_, tinta) => () => {
  const alto = Math.min(12, (12 * 88) / textWidth(texto, 12));
  return model(112, 150, [
    { d: letters(texto, alto, 56, 14 - alto / 2), color: hex(tinta), tall: 10, bevel: 1, shine: 0.3, cast: 0.8 },
    { d: box(56, 14, 50, 11, 2.4), color: hex(fondo_), tall: 8, bevel: 2.4, shine: 0.3, cast: 3 },
    ...[8, 104].map((x) => ({ d: box(x, 78, 3.4, 70, 1), color: (_, y) => hex(Math.floor((y + x) / 9) % 2 ? '#ffffff' : '#e8443a'), tall: 5, bevel: 2.4, shine: 0.3, cast: 2 })),
  ], { seed: 9690 });
};
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9691 });
const polvito = () => model(12, 12, [{ d: join(1, ball(6, 6, 3.6), ball(3.6, 7, 2.4), ball(8.6, 7, 2.4)), color: hex('#fff0cf'), tall: 3, bevel: 3, skin: 0.8 }], { seed: 9692 });

const C = { w: 104, h: 80, suelo: 72, cx: 50 };
const J = { w: 60, h: 66, suelo: 56, cx: 26 };
const cuadros = (K, list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(K.w, K.h, make(), { ground: K.suelo, cx: K.cx })]));
// Las manos se anotan al armar cada pose.
Object.values(JINETES).forEach((make) => make());
await generar({
  script: import.meta.url,
  carpeta: 'sortija',
  recortar: true,
  pieces: { pista, cerco, fondo },
  atlases: {
    caballo: cuadros(C, CABALLOS),
    yo: cuadros(J, JINETES),
    cosas: { arco: arco(false), arcoOro: arco(true), argolla: argolla('#dfe5ee'), argollaOro: argolla('#ffc93a', true), palillo, fardo, tronco, largada: largada('LARGADA', '#3f8fd8', '#ffffff'), llegada: largada('LLEGADA', '#ffd23f', '#a8243a'), estrella, polvito },
  },
  meta: {
    caballo: { origin: { x: C.cx / C.w, y: C.suelo / C.h }, spots: { parado: { hand: { x: MONTURA[0], y: MONTURA[1] } } } },
    yo: { origin: { x: J.cx / J.w, y: J.suelo / J.h }, spots: Object.fromEntries(Object.entries(MANOS).map(([i, [x, y]]) => [`apunta${i}`, { hand: { x: +x.toFixed(1), y: +y.toFixed(1) } }])) },
  },
});
