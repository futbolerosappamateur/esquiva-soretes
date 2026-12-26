// Los dibujos del barrilete, de plastilina → public/assets/barrilete (npm run barrilete).
//
//   npm run barrilete                    todo
//   npm run barrilete -- cosas           sólo ese atlas, o un fondo
//   npm run barrilete -- --rapido        una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, hash, hex, knead, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { palomita } from '../reina/figuras.mjs';
import { MIO, mono, rombo, YO_CUADROS } from './figuras.mjs';

/** Los fondos se repiten cada tantas unidades. */
const LARGO = 320;
/** Una forma, y sus copias a los costados: lo que se sale por un borde entra por el otro. */
const vuelta = (x, r, make) => [x, ...(x - r < 0 ? [x + LARGO] : []), ...(x + r > LARGO ? [x - LARGO] : [])].flatMap(make);

/** Los Bosques a lo lejos, con el lago. Con aire en los colores, para que no se confundan con lo que se esquiva. */
const bosque = () => {
  const copa = (x, y, r, c, seed) => vuelta(x, r * 1.4, (cx) => [
    { d: join(3, ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + hash(seed, i); return ball(cx + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.42, r * (0.5 + 0.14 * hash(i, seed, 3)), r * 0.44); })), color: hex(c), tall: 3, bevel: 5, skin: 1.5, cast: 1 },
  ]);
  const verdes = ['#8fc79a', '#7fbb92', '#a4d0a0', '#c4b4dc', '#8cc4a4'];
  return model(LARGO, 84, [
    ...Array.from({ length: 9 }, (_, i) => copa(18 + i * 35.6, 40 - 8 * hash(i, 5, 71), 21 + 5 * hash(i, 6, 71), verdes[i % 5], 7100 + i)).flat(),
    ...Array.from({ length: 11 }, (_, i) => copa(4 + i * 29.1, 30 - 7 * hash(i, 7, 71), 19, i % 3 ? '#a9d6bc' : '#b9dcc4', 7120 + i)).flat(),
    // La orilla y el lago, con sus brillos.
    ...Array.from({ length: 12 }, (_, i) => ({ d: box(22 + i * 25 + 6 * hash(i, 1, 72), 63 + 13 * hash(i, 2, 72), 7 + 5 * hash(i, 3, 72), 0.6, 0.5), color: hex('#e2f6ff'), tall: 1.4, bevel: 0.6, shine: 0.6, cast: 0 })),
    { d: box(LARGO / 2, 58, LARGO, 1.8, 0.6), color: hex('#bfe0a8'), tall: 1.8, bevel: 1.2, cast: 1 },
    { d: box(LARGO / 2, 46, LARGO, 13), color: hex('#7fb98e'), tall: 0.6, bevel: 0.2, cast: 0 },
    { d: box(LARGO / 2, 72, LARGO, 14), color: (x, y) => mixColor(hex('#9fdcf0'), hex('#7cc4e4'), clamp((y - 58) / 26)), tall: 0.4, bevel: 0.2, shine: 0.4, cast: 0 },
  ], { seed: 7100 });
};

/** El pasto de adelante, con el sendero de polvo de ladrillo por donde se corre. */
const SUELO = { h: 56, senda: [8, 25] };
const suelo = () =>
  clayOf(LARGO, SUELO.h, { wrap: true }).render((x, y) => {
    const [a, b] = SUELO.senda;
    const borde = 1.3 * noise(x / 16, 3, 7203, 20);
    const senda = Math.min(smooth(a - 0.7, a + 0.7, y + borde), smooth(b + 0.7, b - 0.7, y - borde));
    const mata = noise(x / 2, y / 3, 7205, 160);
    const verde = mixColor(hex('#8fd05c'), hex('#63b04c'), clamp(0.5 + 0.8 * noise(x / 10, y / 5, 7207, 32) + 0.2 * mata + y / 130));
    const polvo = mixColor(hex('#f08a6c'), hex('#e27258'), clamp(0.5 + 0.7 * noise(x / 8, y / 3, 7209, 40)));
    const mud = 0.35 * knead(x, y * 1.6, 7211, 1, LARGO);
    return { h: (1 - senda) * (1.5 + 0.7 * mata) * smooth(0, 1.6, y) + mud, color: mixColor(verde, polvo, senda), shine: 0.06, shade: 0.94 + 0.06 * smooth(0, 10, y) };
  });

/** El Planetario: la gran bola sobre sus patas, con el anillo y los banderines de la fiesta. */
const planetario = () => {
  const [cx, cy, r] = [90, 52, 46];
  const colores = ['#ff5a7a', '#ffd23f', '#3fb6f0', '#6fcf6a'];
  return model(180, 128, [
    ...[[4, 40, 46, 26], [134, 26, 176, 40]].flatMap(([x0, y0, x1, y1], k) => [
      { d: join(0, ...Array.from({ length: 6 }, (_, i) => { const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 7 * Math.sin(Math.PI * t)]; return stick(...at(i / 6), ...at((i + 1) / 6), 0.6); })), color: hex('#fff6e0'), tall: 8, bevel: 0.6, cast: 0 },
      ...Array.from({ length: 5 }, (_, i) => { const t = (i + 0.5) / 5; const [x, y] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 7 * Math.sin(Math.PI * t)]; return { d: poly([[x - 3.6, y], [x + 3.6, y], [x, y + 8]], 0.4), color: hex(colores[(i + k) % 4]), tall: 8, bevel: 1, cast: 1 }; }),
    ]),
    { d: box(cx, 77, 63, 4.6, 3), color: hex('#f4f0f8'), tall: 12, bevel: 3.4, cast: 5 },
    ...Array.from({ length: 11 }, (_, i) => ({ d: box(cx - 50 + i * 10, 77, 2.8, 1.5, 0.6), color: hex('#5f86b8'), tall: 12.4, bevel: 0.5, shine: 0.6, cast: 0 })),
    // Las ventanitas redondas de la cúpula.
    ...[[-26, -10], [-13, -22], [4, -26], [20, -18], [30, -4], [-6, -7], [12, -4], [-32, 7]].map(([x, y]) => ({ d: ball(cx + x, cy + y, 3), color: hex('#5f86b8'), tall: 16, bevel: 0.8, shine: 0.7, cast: 0 })),
    { d: ball(cx, cy, r), color: (x, y) => mixColor(hex('#ffffff'), hex('#c9cbe0'), smooth(-0.4, 1, (x - cx) / r * 0.6 + (y - cy) / r * 0.8)), tall: 6, bevel: 26, skin: 0.8, cast: 4 },
    { d: join(1, poly([[56, 80], [66, 80], [48, 120], [39, 120]], 1), poly([[114, 80], [124, 80], [141, 120], [132, 120]], 1), poly([[86, 82], [94, 82], [95, 120], [85, 120]], 1)), color: hex('#d6d4e6'), tall: 4, bevel: 2.6, cast: 3 },
    { d: poly([[66, 84], [84, 84], [82, 120], [54, 120]], 1), color: hex('#8f93b4'), tall: 1, bevel: 1 },
    { d: poly([[97, 84], [113, 84], [128, 120], [98, 120]], 1), color: hex('#8f93b4'), tall: 1, bevel: 1 },
    { d: box(cx, 122, 62, 4, 2), color: hex('#e8e4ee'), tall: 6, bevel: 2, cast: 2 },
  ], { seed: 7250 });
};

/** Lo que se esquiva desde abajo: la copa llega al borde de arriba y el tronco sigue hasta salir de la pantalla. */
const arbol = (tonos, flor, seed) => () => {
  const [w, h, cx] = [80, 190, 40];
  const bolas = [[0, 17, 21, 15], [-15, 26, 19, 16], [15, 26, 19, 16], [-20, 41, 16, 14], [20, 41, 16, 14], [0, 41, 24, 20]];
  return model(w, h, [
    ...Array.from({ length: 16 }, (_, i) => { const a = hash(i, 1, seed) * 6.28; const k = Math.sqrt(hash(i, 2, seed)); return { d: ball(cx + Math.cos(a) * 27 * k, 32 + Math.sin(a) * 21 * k, 2.4, 2.1), color: hex(flor), tall: 9, bevel: 1.8, skin: 0.6, cast: 0.8 }; }),
    ...bolas.slice(0, 5).map(([x, y, rx, ry], i) => ({ d: ball(cx + x, y, rx, ry), color: hex(tonos[i % tonos.length]), tall: 6 + (i % 2), bevel: 11, skin: 1.6, cast: 2 })),
    { d: ball(cx, 41, 24, 20), color: hex(tonos[1]), tall: 4, bevel: 8, skin: 1.6, cast: 2 },
    { d: join(3, stick(cx, 58, cx, h, 6), stick(cx, 74, cx - 17, 50, 3.4), stick(cx, 82, cx + 17, 52, 3.4)), color: (x, y) => mixColor(hex('#9a8fb0'), hex('#7a7096'), clamp(0.5 + noise(x / 3, y / 14, seed + 3))), tall: 3, bevel: 5, skin: 1.4 },
  ], { seed });
};

/** Lo que se esquiva desde arriba: un nubarrón enojado; sigue para arriba hasta salir de la pantalla. */
const nube = (gesto, seed) => () => {
  const [w, h, cx, cy] = [104, 150, 52, 116];
  const gris = (y) => mixColor(hex('#8f94bc'), hex('#5f6592'), smooth(60, 146, y));
  const panza = [[-28, 0, 16, 15], [28, 0, 16, 15], [-12, 10, 18, 17], [13, 10, 18, 17], [0, 2, 26, 24]];
  return model(w, h, [
    ...[-1, 1].flatMap((s) => [
      { d: ball(cx + s * 10 + 0.8, cy - 3 + (gesto ? 1 : 0), 1.9, 2.5), color: hex('#2a2440'), tall: 13, bevel: 1, shine: 0.7, cast: 0 },
      { d: ball(cx + s * 10, cy - 3.4, 4.4, 5), color: hex('#ffffff'), tall: 11, bevel: 2, shine: 0.4, cast: 1 },
      { d: stick(cx + s * 4.4, cy - 8, cx + s * 16, cy - 12.6, 1.7), color: hex('#3f4470'), tall: 13, bevel: 1.4, cast: 1 },
    ]),
    gesto
      ? { d: ball(cx, cy + 9.4, 4.4, 3.6), color: hex('#3a2f58'), tall: 10, bevel: 1, cast: 0 }
      : { d: join(1, stick(cx - 6, cy + 11, cx, cy + 7.6, 1.2), stick(cx, cy + 7.6, cx + 6, cy + 11, 1.2)), color: hex('#3a2f58'), tall: 11, bevel: 0.9, cast: 0 },
    ...panza.map(([x, y, rx, ry], i) => ({ d: ball(cx + x, cy + y, rx, ry), color: (px, py) => gris(py), tall: 6 + (i === 4 ? 1.4 : i % 2), bevel: 10, skin: 1.3, cast: 2 })),
    ...[[-22, -26, 24], [22, -28, 24], [0, -34, 25], [-24, -58, 24], [24, -60, 24], [0, -66, 25], [-22, -90, 24], [22, -90, 24], [0, -98, 25]].map(([x, y, r], i) => ({ d: ball(cx + x, cy + y, r, r * 0.86), color: (px, py) => gris(py), tall: 4 + (i % 3), bevel: 12, skin: 1.3, cast: 2 })),
    { d: poly([[20, 0], [84, 0], [86, 100], [18, 100]], 2), color: hex('#7f85b0'), tall: 1, bevel: 3 },
  ], { seed });
};

/** Un avioncito inventado, gordito, que vuela para la izquierda. */
const avion = (helice) => () =>
  model(86, 44, [
    { d: ball(5.4, 23, 1.3, helice ? 11 : 6), color: hex('#5c6078'), tall: 9, bevel: 0.8, shine: 0.3 },
    { d: ball(6.6, 23, 3, 3.2), color: hex('#ffd23f'), tall: 8, bevel: 2, shine: 0.5 },
    { d: ball(17.4, 19.6, 1.8, 2.4), color: hex('#2a2440'), tall: 11, bevel: 0.8, shine: 0.8, cast: 0 },
    { d: ball(18.6, 19.4, 4, 4.4), color: hex('#ffffff'), tall: 9.4, bevel: 1.6, shine: 0.4, cast: 0.8 },
    { d: cut(ball(17, 27, 5, 3.6), box(17, 24, 8, 3)), color: hex('#a8304a'), tall: 8, bevel: 0.6, cast: 0 },
    ...[34, 43, 52, 61].map((x) => ({ d: ball(x, 18.6, 2.4), color: hex('#3f7fc0'), tall: 8, bevel: 0.8, shine: 0.8, cast: 0 })),
    { d: poly([[36, 26], [50, 26], [64, 40], [52, 41]], 1.6), color: hex('#ff8a3c'), tall: 11, bevel: 2, shine: 0.3, cast: 3 },
    { d: poly([[69, 17], [76, 2.4], [83.4, 2.4], [81, 20]], 1.4), color: hex('#ff8a3c'), tall: 5, bevel: 2, shine: 0.3, cast: 2 },
    { d: box(43, 24.6, 31, 1.4, 0.8), color: hex('#ff8a3c'), tall: 7.4, bevel: 0.8, cast: 0 },
    { d: join(3, ball(24, 22.6, 17, 11.4), box(46, 21.6, 22, 9, 6), poly([[62, 12.6], [83, 14.4], [82, 20], [62, 31]], 2)), color: hex('#fff6e6'), tall: 5, bevel: 8, shine: 0.35, cast: 3 },
  ], { seed: 7320 });
/** Una ráfaga: un rulo de aire que apunta para arriba (el juego lo da vuelta). */
const rafaga = () =>
  model(30, 40, [
    { d: join(0.6, stick(15, 37, 15, 13, 2), poly([[15, 2], [24, 14], [6, 14]], 1.2), stick(7, 32, 7, 22, 1.3), stick(23, 34, 23, 24, 1.3)), color: hex('#f4fcff'), tall: 2.4, bevel: 1.8, shine: 0.5, skin: 0.3, cast: 0.8 },
  ], { seed: 7330 });

const cinco = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3);
const estrella = () => model(12, 12, [{ d: cinco(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 7340 });
const aviso = () => model(14, 22, [{ d: join(0.2, poly([[4.4, 3], [9.6, 3], [8.4, 13], [5.6, 13]], 0.8), ball(7, 17.4, 2.3)), color: hex('#ff4a3a'), tall: 3, bevel: 1.6, shine: 0.4, cast: 1 }], { seed: 7341 });

const [W, H] = [60, 66];
await generar({
  script: import.meta.url,
  carpeta: 'barrilete',
  recortar: true,
  pieces: { bosque, suelo },
  atlases: {
    yo: Object.fromEntries(Object.entries(YO_CUADROS).map(([n, make]) => [n, () => sculpt(W, H, make(), { ground: H - 5, cx: W / 2 })])),
    cosas: {
      planetario,
      arbol0: arbol(['#6cc06a', '#4fa858', '#5cb460'], '#ffe76a', 7260),
      arbol1: arbol(['#a98ae6', '#8a68d0', '#9a79dc'], '#d9c4ff', 7264),
      arbol2: arbol(['#ff9ac0', '#f0709e', '#fa86b0'], '#fff0f6', 7268),
      nube0: nube(false, 7280), nube1: nube(true, 7290),
      barrilete: rombo(MIO), susto: rombo(MIO, { susto: true }),
      otro0: rombo(['#6fcf6a', '#fff1d2', '#6fcf6a', '#fff1d2'], { cara: false }, 7301),
      otro1: rombo(['#8a5fd0', '#ff9ac0', '#8a5fd0', '#ff9ac0'], { cara: false }, 7302),
      otro2: rombo(['#ff7a3c', '#3fb6f0', '#fff1d2', '#ffd23f'], { cara: false }, 7303),
      mono0: mono('#ff5a7a', 7310), mono1: mono('#ffd23f', 7311), mono2: mono('#3fb6f0', 7312),
      avion0: avion(false), avion1: avion(true),
      ...Object.fromEntries([0.7, 0.1, -0.5].map((up, i) => [`paloma${i}`, () => sculpt(44, 36, palomita(up), { ground: 30, cx: 22, tilt: 0.2 })])),
      rafaga, estrella, aviso,
    },
  },
  meta: { yo: { origin: { x: 0.5, y: (H - 5) / H } } },
});
