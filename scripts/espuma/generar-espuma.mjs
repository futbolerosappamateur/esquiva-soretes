// Los dibujos de «Guerra de espuma», de plastilina → public/assets/espuma (npm run espuma).
//
//   npm run espuma                 todo
//   npm run espuma -- cosas        sólo ese atlas (yo, murga, cosas) o la pieza (fondo)
//   npm run espuma -- --rapido     una pasada de prueba, con menos detalle
//
// El cordón y la vereda están donde los usa src/scenes/EspumaScene.ts.
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, YO_ESPUMA } from './figuras.mjs';

const [W, H] = [480, 270];
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const [NEGRO, ORO] = ['#24202c', '#ffcf3a'];
const VIVOS = ['#e8432f', '#3f9fd8', '#ffcf2e', '#4fbe6a', '#a05fd8', '#ff8a3a', '#ff6aa0'];
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const estrellita = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.2);

// ---------------------------------------------------------------- la avenida, de noche

const guirnalda = (x0, x1, y, sag, i) => {
  const p = (t) => [x0 + (x1 - x0) * t, y + sag * 4 * t * (1 - t)];
  return [
    ...Array.from({ length: 9 }, (_, k) => { const [x, v] = p((k + 0.5) / 9); return pieza(ball(x, v + 2.4, 2.1, 2.6), VIVOS[(k + i * 2) % 7], 13, { glow: 0.75, skin: 0, bevel: 1.4 }); }),
    pieza(join(0, ...Array.from({ length: 8 }, (_, k) => stick(...p(k / 8), ...p((k + 1) / 8), 0.4))), '#5a4a6a', 11, { bevel: 0.3 }),
  ];
};
/** Quien mira desde el costado: la cabeza y los hombros. */
const publico = (x, y, i, dir) => {
  const [piel, pelo, ropa] = [['#f0b48a', '#c98a62', '#8a5638', '#f0c4a4'][i % 4], ['#2a1e22', '#c8702a', '#e8c060', '#6a3a24', '#e8e4ea'][(i * 3) % 5], VIVOS[(i * 2 + 1) % 7]];
  return [
    pieza(join(0, ball(x + dir * 2.2 - 1.5, y, 0.75), ball(x + dir * 2.2 + 1.7, y, 0.75)), NEGRO, 13, { bevel: 0.3 }), pieza(ball(x + dir * 2.4, y + 3.2, 1.7, 0.9), '#a83a3a', 13, { bevel: 0.4 }),
    { d: ball(x + dir * 1, y, 5.4, 5.8), color: hex(piel), tall: 9, bevel: 3, skin: 0.3, cast: 2 }, { d: ball(x - dir * 0.6, y - 2.2, 6.6, 6), color: tono(pelo, pelo, 21010 + i, 4), tall: 8, bevel: 2.4, skin: 0.9 }, { d: ball(x, y + 12, 9, 7.4), color: tono(ropa, ropa, 21030 + i), tall: 7, bevel: 3, skin: 0.5, cast: 3 },
  ];
};
const fondo = () => {
  const casas = [[-4, 62, 36], [58, 50, 44], [108, 58, 34], [314, 56, 38], [370, 48, 45], [418, 66, 36]];
  const [TONOS, TECHOS] = [['#5a4a8a', '#8a4a6a', '#3f6a8a', '#6a5a9a', '#8a5a4a', '#4a7a7a'], ['#3a2f64', '#5f2f4a', '#264a64', '#443a70', '#5f3a2e', '#2f5454']];
  return model(W, H, [
    ...guirnalda(-8, 122, 30, 9, 0), ...guirnalda(118, 240, 30, 8, 1), ...guirnalda(240, 362, 30, 8, 2), ...guirnalda(358, 488, 30, 9, 3),
    // El escenario del fondo.
    pieza(letters('CORSO', 11, 240, 39), '#fff0a0', 12, { glow: 0.5 }), pieza(box(240, 45, 40, 9.6, 3), tono('#a8242f', '#8a1c28', 21060), 8, { bevel: 1.8, cast: 3 }), pieza(box(240, 45, 42.6, 12, 4), ORO, 7, { bevel: 1.4, shine: 0.6, cast: 3 }),
    ...casas.flatMap(([x, w, h], i) => [
      ...[0.3, 0.72].map((k, j) => pieza(box(x + w * k, 58 - h * 0.4, 5, 6, 0.8), hash(i, j, 21061) > 0.25 ? '#ffd870' : '#2a2a54', 4, { glow: hash(i, j, 21061) > 0.25 ? 0.7 : 0, bevel: 0.7 })),
      pieza(box(x + w / 2, 58 - h, w / 2 + 1, 2, 0.8), TECHOS[i], 5, { cast: 2 }), { d: box(x + w / 2, 58 - h / 2, w / 2 - 0.4, h / 2, 1), color: tono(TONOS[i], TONOS[i], 21070 + i), tall: 2.6, bevel: 1.2, skin: 0.7, cast: 2 },
    ]),
    pieza(box(W / 2, 60.4, W, 2.6, 0.6), tono('#a89ab8', '#94869f', 21080), 4, { cast: 2 }),
    // El público, a los costados, detrás de las vallas.
    ...[0, 1].flatMap((s) => [0, 1, 2, 3, 4, 5].flatMap((i) => [pieza(box(s ? 463 : 17, 86 + i * 22, 1.2, 10, 0.4), '#dfe5ee', 14, { shine: 0.8, bevel: 0.8, cast: 2 }), ...publico(s ? 472 : 8, 78 + i * 22, i + s * 6, s ? -1 : 1)])),
    // Los papelitos y las serpentinas en el asfalto.
    ...Array.from({ length: 90 }, (_, i) => pieza(ball(30 + 420 * hash(i, 1, 21090), 68 + 142 * hash(i, 2, 21090), 1.3, 1), VIVOS[i % 7], 2.4, { bevel: 0.6 })),
    ...Array.from({ length: 7 }, (_, i) => { const [x, y] = [50 + 380 * hash(i, 3, 21091), 80 + 120 * hash(i, 4, 21091)]; return pieza(join(0, ...Array.from({ length: 9 }, (_, k) => { const g = (j) => [x + j * 3, y + 2.6 * Math.sin(j * 1.3 + i)]; return stick(...g(k), ...g(k + 1), 0.8); })), VIVOS[(i * 2) % 7], 2.6, { bevel: 0.7 }); }),
    ...[0, 1, 2, 3].map((i) => pieza(box(240, 80 + i * 38, 2, 10, 0.6), '#8a84a4', 1.8, { bevel: 0.6 })),
    // El cordón, que es la línea que no hay que dejar pasar, y la vereda.
    { d: box(W / 2, 213, W, 3, 0.6), color: (x) => (Math.floor(x / 20) % 2 ? hex('#ffcf2e') : hex('#fff6e4')), tall: 7, bevel: 1.4, skin: 0.3, cast: 3 },
    { d: box(W / 2, 246, W, 32, 0.2), color: (x, y) => ((((x + (Math.floor(y / 14) % 2) * 14) % 28) + 28) % 28 < 0.9 || ((y % 14) + 14) % 14 < 0.9 ? hex('#7a6a8a') : tono('#b0a0b8', '#9c8ca8', 21100, 20)(x, y)), tall: 5, bevel: 1, skin: 0.6 },
    { d: box(W / 2, 140, W, 80, 0), color: (x, y) => mixColor(tono('#5a5478', '#4a4468', 21110, 22)(x, y), hex('#8a7aa0'), 0.35 * smooth(120, 0, Math.hypot(x - 240, (y - 130) * 1.6))), tall: 1, bevel: 0.6, skin: 0.8 },
    ...Array.from({ length: 26 }, (_, i) => pieza(ball(480 * hash(i, 1, 21120), 20 * hash(i, 2, 21120), 0.6), '#fff6d0', 2, { glow: 0.6, bevel: 0.4 })), pieza(ball(292, 15, 7), '#fff0c0', 2, { glow: 0.5, bevel: 2 }),
    { d: box(W / 2, 30, W, 60, 0), color: (x, y) => mixColor(hex('#1c1a4a'), hex('#5a3a7a'), smooth(4, 56, y)), h: () => 0.3, skin: 0.7 },
  ], { seed: 21001 });
};

// ---------------------------------------------------------------- los que vienen marchando

const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);
const ojos = (x, y, r = 2, sep = 2.7, mira = 0.4) => [pieza(join(0, ball(x - sep, y + mira, r * 0.44), ball(x + sep, y + mira, r * 0.44)), NEGRO, 14, { bevel: 0.3 }), pieza(join(0, ball(x - sep, y, r), ball(x + sep, y, r)), '#ffffff', 13, { bevel: 0.7 })];
/** Una patada para cada lado y los guantes blancos en alto, a la murga. */
const cuerpo = (t, s, vivo) => {
  const d = t ? 1 : -1;
  return [
    pieza(join(0, ball(19 + d * 12, 13.4, 2.2), ball(19 - d * 11, 20.6, 2.2)), '#ffffff', 11, { bevel: 1.4 }), pieza(join(0, stick(19 + d * 6, 19, 19 + d * 11, 14.4, 1.3), stick(19 - d * 7, 20, 19 - d * 10.4, 20.4, 1.3)), vivo, 9),
    pieza(join(0, ball(19 + d * 9.4, 30, 3, 2), ball(19 - d * 4, 32.6, 3, 1.9)), '#ffffff', 10, { bevel: 1.2, cast: 2 }),
  ];
};
const lomo = (s, x = 19, dy = 0) => ({ d: join(0.6, ball(x + 0.6, 8 + dy, 2, 2.6), ball(x, 14 + dy, 6, 4.2), ball(x, 20 + dy, 8.6, 4.6), ball(x, 26 + dy, 9.6, 4.6)), color: MARRON(s), tall: 7, bevel: 3, shine: 0.6, skin: 0.4, cast: 2 });
const espuma = (x, y, k, i) => ({ d: join(1, ...[[0, 0, 4.4], [-4.4, 1.4, 3.2], [4.6, 1.2, 3.4], [1.4, -3, 3]].map(([a, b, r]) => ball(x + a * k, y + b * k, r * k))), color: tono('#ffffff', '#dcecff', 21200 + i, 5), tall: 11, bevel: 2.2, skin: 0.6, cast: 2 });
const boca = (x, y, s = 1) => pieza(join(0, ball(x, y, 2.6 * s, 1.5 * s)), '#5a1f24', 13, { bevel: 0.5 });
const monio = (vivo) => [pieza(ball(19, 23.6, 1.2), '#ffffff', 13), pieza(join(0, poly([[19, 23.6], [14.4, 21.4], [14.4, 25.8]], 0.4), poly([[19, 23.6], [23.6, 21.4], [23.6, 25.8]], 0.4)), vivo, 11, { shine: 0.5 })];
const comun = (t) => () => model(38, 36, [...ojos(19, 15.4), boca(19, 19.8), ...monio('#ffcf2e'), ...cuerpo(t, 0, '#e8432f'), lomo(21210)], { seed: 21210 + t });
const conGalera = (t) => () => model(38, 44, [
  ...[pieza(estrellita(19, 10.8, 2.4), '#ffe14d', 14, { bevel: 0.5 }), pieza(box(19, 14.6, 6.2, 1.2, 0.3), '#ffe14d', 13), pieza(box(19, 10.4, 6, 6, 1), tono('#a05fd8', '#8a4ac4', 21221), 11, { bevel: 1.6, shine: 0.5, cast: 2 }), pieza(ball(19, 16.6, 10.4, 2), tono('#a05fd8', '#8a4ac4', 21222), 12, { cast: 2 })],
  ...[...ojos(19, 15.4), boca(19, 19.8), ...monio('#a05fd8'), ...cuerpo(t, 1, '#3f9fd8'), lomo(21220)].map((p) => ({ ...p, d: baja(p.d, 8), color: typeof p.color === 'function' ? (x, y, d) => p.color(x, y - 8, d) : p.color })),
], { seed: 21220 + t });
/** La misma forma, `k` más abajo. */
function baja(d, k) {
  const out = (x, y) => d(x, y - k);
  return d.in ? Object.assign(out, { in: [d.in[0], d.in[1] + k, d.in[2], d.in[3] + k], far: d.far }) : out;
}
/** El de galera, después del primer chorrito: sin galera y con espuma en la cabeza. */
const mojado = (t) => () => model(38, 44, [
  espuma(19, 14, 1.1, 1), ...[...ojos(19, 16, 2.2, 2.9, 0), boca(19, 20.6, 1.2), ...monio('#a05fd8'), ...cuerpo(t, 1, '#3f9fd8'), lomo(21230)].map((p) => ({ ...p, d: baja(p.d, 8), color: typeof p.color === 'function' ? (x, y, d) => p.color(x, y - 8, d) : p.color })),
], { seed: 21230 + t });
/** El Rey Momo de los soretes, con corona, capa y cetro. */
const rey = (t) => () => {
  const d = t ? 1 : -1;
  return model(84, 66, [
    ...[-9, 0, 9].map((k, i) => pieza(ball(42 + k, i === 1 ? 5 : 8, 1.9), ['#3f9fd8', '#e8432f', '#4fbe6a'][i], 16, { shine: 0.9 })), pieza(box(42, 17, 11.4, 2, 0.6), '#fff6e4', 15), pieza(poly([[30, 18], [54, 18], [55, 9], [48, 13.4], [42, 6], [36, 13.4], [29, 9]], 0.6), ORO, 14, { shine: 0.9, bevel: 1.4, cast: 3 }),
    ...ojos(42, 28, 4, 5.4, 0.6), pieza(join(0, stick(31, 21.4, 39, 23.4, 1.1), stick(53, 21.4, 45, 23.4, 1.1)), '#4a2c14', 15), boca(42, 37, 2),
    pieza(join(0, ball(42 + d * 32, 27, 4)), '#ffffff', 12, { bevel: 2 }), pieza(ball(42 + d * 32, 12, 3.6), '#ff6aa0', 13, { shine: 0.9, bevel: 2 }), pieza(stick(42 + d * 32, 14, 42 + d * 32, 42, 1.3), ORO, 11, { shine: 0.7 }), pieza(ball(42 - d * 28, 46, 4), '#ffffff', 12, { bevel: 2 }), pieza(join(0, stick(42 + d * 20, 38, 42 + d * 30, 29, 2.4), stick(42 - d * 20, 42, 42 - d * 27, 45, 2.4)), '#e8432f', 9),
    pieza(join(0, ball(42 + d * 17, 60, 6, 3.6), ball(42 - d * 11, 61.6, 6, 3.4)), '#ffffff', 12, { bevel: 2, cast: 2 }),
    { d: join(1.4, ball(42, 29, 14, 11), ball(42, 42, 20, 10), ball(42, 53, 23, 9)), color: MARRON(21240), tall: 8, bevel: 5, shine: 0.6, skin: 0.4, cast: 3 },
    { d: poly([[27, 32], [57, 32], [74, 62], [10, 62]], 3), color: (x, y) => (y > 57 ? (Math.sin(x * 1.3) > 0.8 ? hex(NEGRO) : hex('#fff6ea')) : tono('#a8242f', '#8a1a26', 21241)(x, y)), tall: 4, bevel: 2, skin: 0.4, cast: 2 },
  ], { seed: 21240 + t });
};

// ---------------------------------------------------------------- lo suelto

const carroza = () => model(66, 40, [
  ...[14, 52].map((x) => pieza(ball(x, 34, 2), ORO, 13)), ...[14, 52].map((x) => pieza(ball(x, 34, 5), NEGRO, 11, { bevel: 1.6, cast: 2 })),
  pieza(estrellita(33, 11, 7), ORO, 12, { bevel: 1.6, shine: 0.7, cast: 2 }), ...[[16, 14, '#ff6aa0'], [50, 14, '#3f9fd8'], [8, 19, '#4fbe6a'], [58, 19, '#ff8a3a']].flatMap(([x, y, c]) => [{ d: ball(x, y, 5.4), color: (px, py) => (Math.sin(Math.atan2(py - y, px - x) * 2 + Math.hypot(px - x, py - y) * 1.4) > 0 ? hex(c) : hex('#ffffff')), tall: 9, bevel: 1.6, skin: 0, shine: 0.7, cast: 2 }, pieza(stick(x, y + 4, x, 27, 0.8), '#ffffff', 6)]),
  ...[0, 1, 2, 3, 4, 5].map((i) => pieza(ball(8 + i * 10, 31, 1.5), '#fff0a0', 12, { glow: 0.6 })), { d: poly([[2, 23], [64, 23], [60, 35], [6, 35]], 2), color: (x) => (Math.floor(x / 8) % 2 ? hex('#e8432f') : hex('#ffcf2e')), tall: 8, bevel: 2, skin: 0.3, cast: 3 },
], { seed: 21250 });
const valla = (golpes) => () => model(50, 26, [
  // El barro que le fue quedando.
  ...[[12, 8, 6], [36, 11, 7], [24, 6, 6]].slice(0, golpes).map(([x, y, r], i) => ({ d: join(1, ball(x, y, r, r * 0.8), ball(x - r * 0.6, y + 5, 1.8, 3), ball(x + r * 0.5, y + 6, 1.6, 3.4)), color: MARRON(21260 + i), tall: 11, bevel: 2, shine: 0.6, skin: 0.4 })),
  pieza(join(0, box(25, 4, 23, 1.6, 0.6), box(25, 17, 23, 1.4, 0.6)), '#dfe5ee', 9, { shine: 0.8, cast: 2 }), pieza(join(0, ...[4, 11, 18, 25, 32, 39, 46].map((x) => box(x, 10.6, 1, 7, 0.3))), '#c0c8d4', 7, { shine: 0.7 }), pieza(join(0, stick(8, 17, 5, 24, 1.3), stick(42, 17, 45, 24, 1.3), stick(8, 17, 11, 24, 1.3), stick(42, 17, 39, 24, 1.3)), '#a8b2c0', 8, { cast: 2 }),
], { seed: 21260 + golpes });
const chorro = () => model(16, 20, [{ d: join(1.4, ball(8, 6, 4.6), ball(6.4, 11, 3.4), ball(9.4, 14.6, 2.4)), color: tono('#ffffff', '#d4e8ff', 21271, 4), tall: 7, bevel: 2.4, skin: 0.6, glow: 0.15 }], { seed: 21270 });
const nube = () => model(48, 40, [{ d: join(1.6, ...[[24, 20, 11], [12, 22, 7.6], [36, 22, 8], [18, 11, 7], [31, 11, 7.4], [18, 30, 6.4], [30, 31, 6.4]].map(([x, y, r]) => ball(x, y, r))), color: tono('#ffffff', '#d4e6ff', 21281, 7), tall: 8, bevel: 4, skin: 0.7, cast: 1.4 }], { seed: 21280 });
const barro = () => model(14, 15, [{ d: join(1, ball(7, 8.6, 4.6), stick(7, 7, 7, 2.6, 1)), color: MARRON(21290), tall: 6, bevel: 2.4, shine: 0.8, skin: 0.4 }], { seed: 21290 });
const salpicon = () => model(36, 24, [{ d: join(1.4, ball(18, 13, 11, 6), ball(6, 9, 2.6, 2), ball(30, 8, 3, 2.2), ball(18, 4, 2.2), ball(9, 18, 2.8, 1.8), ball(29, 18, 2.6, 1.8)), color: MARRON(21300), tall: 4, bevel: 2, shine: 0.7, skin: 0.4 }], { seed: 21300 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });
const origin = { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h };

await generar({
  script: import.meta.url,
  carpeta: 'espuma',
  recortar: true,
  pieces: { fondo },
  atlases: {
    yo: Object.fromEntries(Object.entries(YO_ESPUMA).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })])),
    murga: { comun0: comun(0), comun1: comun(1), galera0: conGalera(0), galera1: conGalera(1), mojado0: mojado(0), mojado1: mojado(1), rey0: rey(0), rey1: rey(1) },
    cosas: { carroza, valla0: valla(0), valla1: valla(1), valla2: valla(2), valla3: valla(3), chorro, nube, barro, salpicon, corazon, estrella },
  },
  meta: { yo: { origin } },
});
