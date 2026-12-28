// Los dibujos del minigolf, de plastilina → public/assets/minigolf (npm run minigolf).
//
//   npm run minigolf                 todo
//   npm run minigolf -- cosas        sólo ese atlas (yo, canteros, cosas) o la pieza (fondo)
//   npm run minigolf -- --rapido     una pasada de prueba, con menos detalle
//
// Los canteros, la arena y el agua salen de los hoyos de src/minigolf/minigolfTuning.ts: si cambia uno, se
// vuelve a dibujar. La escena los ubica (src/scenes/MinigolfScene.ts).
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { GOLF, HOLES } from '../../src/minigolf/minigolfTuning.ts';
import { CUADRO, YO_GOLF } from './figuras.mjs';

const [W, H] = [480, 270];
const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const { x0, x1, y0, y1 } = GOLF.court;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const VERDES = ['#4f9a3f', '#5fae48', '#418a3a', '#74c055'];
const FLORES = ['#ff6a9a', '#ffffff', '#ffd23f', '#ff8a3a', '#a87ae8'];
const flor = (x, y, r, color) => [pieza(ball(x, y, r * 0.42), color === '#ffd23f' ? '#ff8a3a' : '#ffd23f', 14, { bevel: 0.6 }), pieza(join(0, ...[0, 1, 2, 3, 4].map((k) => ball(x + r * 0.62 * Math.cos((k * TAU) / 5), y + r * 0.62 * Math.sin((k * TAU) / 5), r * 0.46))), color, 12, { bevel: 0.7 })];
/** Hojas sueltas repartidas en un rectángulo. */
const hojas = (ax, ay, bx, by, paso, s, tall = 9) => { const out = []; for (let y = ay; y < by; y += paso) for (let x = ax; x < bx; x += paso) { const [i, j] = [Math.round(x * 3), Math.round(y * 3)]; out.push(pieza(ball(clamp(x + (hash(i, j, s) - 0.5) * paso, ax, bx), clamp(y + (hash(i, j, s + 1) - 0.5) * paso, ay, by), paso * 0.62, paso * 0.44), VERDES[Math.floor(hash(i, j, s + 2) * 4)], tall + hash(i, j, s + 3) * 2, { bevel: 1.2, cast: 1 })); } return out; };

// ---------------------------------------------------------------- el parque

const arbol = (x, y, r, s) => [...hojas(x - r, y - r * 0.6, x + r, y + r * 0.5, 6, s, 7), { d: join(2, ball(x, y, r * 1.06, r * 0.72), ball(x - r * 0.5, y + 2, r * 0.6, r * 0.5), ball(x + r * 0.5, y + 2, r * 0.6, r * 0.5)), color: tono('#418a3a', '#357a34', s), tall: 5, bevel: 3, skin: 0.8, cast: 2 }];
const fondo = () => model(W, H, [
  // El cartel, colgado de sus postes.
  pieza(letters('MINIGOLF', 12, 402, 17), '#fff0a0', 15), pieza(box(402, 23, 54, 10, 3), tono('#e8432f', '#d0382a', 24011), 12, { bevel: 1.8, cast: 3 }), pieza(box(402, 23, 56.4, 12.4, 4), '#ffffff', 11, { bevel: 1.2, cast: 3 }), pieza(join(0, box(356, 34, 1.8, 14, 0.6), box(448, 34, 1.8, 14, 0.6)), '#8a5a34', 9),
  // El borde de la cancha: tablones redondeados.
  { d: cut(box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + 8, (y1 - y0) / 2 + 8, 5), box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 1)), color: (x, y) => mixColor(hex('#c98448'), hex('#a8622f'), clamp(0.5 + fbm(x * 0.4, y * 0.4, 5, 3, 24013) + ((Math.floor(x / 44) + Math.floor(y / 44)) % 2 ? 0.12 : -0.12))), tall: 9, bevel: 2.6, skin: 0.6, cast: 4 },
  // El pasto cortado a franjas.
  { d: box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + 1, (y1 - y0) / 2 + 1, 0), color: (x, y) => mixColor(mixColor(hex('#7ccf5a'), hex('#6abf4e'), Math.floor((x - x0) / 27.5) % 2 ? 1 : 0), hex('#8adc66'), clamp(0.2 + 0.6 * fbm(x, y, 9, 3, 24015))), tall: 1.4, bevel: 0.6, skin: 0.7 },
  // Abajo, el caminito y las flores.
  ...Array.from({ length: 24 }, (_, i) => flor(8 + i * 20.4 + 6 * hash(i, 1, 24021), 264 - 4 * hash(i, 2, 24021), 4, FLORES[i % 5])).flat(), ...hojas(0, 262, W, 270, 7, 24023, 5),
  { d: box(W / 2, 248, W, 11, 3), color: tono('#f0d8a8', '#e0c08a', 24025, 10), tall: 4, bevel: 1.6, skin: 0.8 },
  // Atrás: los árboles y la autopista, que pasa por arriba.
  arbol(24, 40, 22, 24031), arbol(84, 42, 20, 24033), arbol(148, 40, 22, 24035), arbol(214, 42, 20, 24037), arbol(282, 40, 24, 24039), arbol(338, 42, 17, 24041), arbol(470, 40, 18, 24043),
  ...[[60, '#e8432f'], [176, '#ffcf3a'], [312, '#3f8fc0']].flatMap(([x, c]) => [...[-4, 4].map((d) => pieza(ball(x + d, 13.4, 1.8), '#2b2730', 10)), pieza(join(0.6, box(x, 11, 8, 2.2, 1), box(x - 0.6, 8, 4.4, 2, 1)), c, 8, { shine: 0.6 })]),
  pieza(box(W / 2, 18, W, 4, 0.4), tono('#d0cad4', '#bab2c0', 24045), 6, { cast: 4 }), ...[40, 160, 260, 330].map((x) => pieza(poly([[x - 9, 21], [x + 9, 21], [x + 4, 30], [x + 4, 46], [x - 4, 46], [x - 4, 30]], 0.6), '#c0b8c6', 4)),
  { d: box(W / 2, 150, W, 124, 0), color: tono('#5fae48', '#54a040', 24047), tall: 0.8, bevel: 0.4, skin: 0.8 }, { d: box(W / 2, 20, W, 40, 0), color: (x, y) => mixColor(hex('#6ac0f0'), hex('#d8f4ff'), smooth(0, 40, y)), h: () => 0.2, skin: 0.5 },
], { seed: 24001 });

// ---------------------------------------------------------------- lo que cambia de un hoyo a otro

const M = 5;
const seco = (w, h) => () => model(w + 2 * M, h + 2 * M, [
  ...Array.from({ length: Math.max(2, Math.round((w * h) / 620)) }, (_, i) => flor(M + 7 + (w - 14) * hash(i, w, 24101), M + 7 + (h - 14) * hash(i, h, 24102), 3.8, FLORES[Math.floor(hash(i, w + h, 24103) * 5)])).flat(),
  ...hojas(M + 4, M + 4, M + w - 4, M + h - 4, 6.4, 24105), { d: box(M + w / 2, M + h / 2, w / 2 - 2, h / 2 - 2, 3), color: hex('#3a7a34'), tall: 6, bevel: 2 },
  { d: box(M + w / 2, M + h / 2, w / 2, h / 2, 2), color: tono('#b8743c', '#9a5a2c', 24107, 7), tall: 6.6, bevel: 1.6, skin: 0.5, cast: 4 },
], { seed: 24100 + w + h });
const arena = (w, h) => () => model(w + 2 * M, h + 2 * M, [
  ...Array.from({ length: Math.round((w * h) / 130) }, (_, i) => pieza(ball(M + 6 + (w - 12) * hash(i, 1, 24121), M + 6 + (h - 12) * hash(i, 2, 24121), 0.8), '#d8b06a', 3, { bevel: 0.4 })),
  { d: box(M + w / 2, M + h / 2, w / 2 - 1, h / 2 - 1, 10), color: (x, y) => mixColor(hex('#f8e2a8'), hex('#e8c880'), 0.5 + 0.5 * Math.sin(y * 0.9 + 1.6 * Math.sin(x * 0.12))), tall: 1.6, bevel: 1, skin: 0.7 }, { d: box(M + w / 2, M + h / 2, w / 2 + 1.4, h / 2 + 1.4, 12), color: hex('#58a83e'), tall: 1.2, bevel: 1, skin: 0.6 },
], { seed: 24120 + w });
const agua = (w, h) => () => model(w + 2 * M, h + 2 * M, [
  // Una hoja de nenúfar con su flor, y las piedras de la orilla.
  flor(M + w * 0.66, M + h * 0.4, 4.4, '#ff9ac4'), pieza(ball(M + w * 0.62, M + h * 0.45, 8, 5.4), '#5fae48', 6, { cast: 2 }), pieza(ball(M + w * 0.3, M + h * 0.68, 6, 4), '#74c055', 6, { cast: 2 }),
  ...Array.from({ length: Math.round((w + h) / 4.4) }, (_, i) => { const n = Math.round((w + h) / 4.4); let t = (i / n) * 2 * (w + h); const p = t < w ? [t, 0] : (t -= w) < h ? [w, t] : (t -= h) < w ? [w - t, h] : [0, h - (t - w)]; return pieza(ball(M + p[0], M + p[1], 4.6 + hash(i, 1, 24141), 3.6 + hash(i, 2, 24141)), ['#c8c0b8', '#a8a0a0', '#dcd4c8'][i % 3], 8, { bevel: 2, cast: 2, skin: 0.4 }); }),
  { d: box(M + w / 2, M + h / 2, w / 2, h / 2, 4), color: (x, y) => mixColor(hex('#3fa8dc'), hex('#c8f2ff'), Math.sin(x * 0.42 + 2 * Math.sin(y * 0.34)) > 0.8 ? 0.7 : 0.08), tall: 2, bevel: 1, skin: 0.2, shine: 0.9 },
], { seed: 24140 + h });
const canteros = {};
for (const h of HOLES) for (const [tipo, hacer, lista] of [['seco', seco, h.walls], ['arena', arena, h.sand], ['agua', agua, h.water]]) for (const [a, b, c, d] of lista ?? []) canteros[`${tipo}${c - a}x${d - b}`] = hacer(c - a, d - b);

// ---------------------------------------------------------------- lo suelto

const puente = () => model(84, 42, [pieza(join(0, box(42, 4, 40, 2, 1), box(42, 38, 40, 2, 1)), '#8a4f28', 9, { cast: 3 }), ...Array.from({ length: 10 }, (_, i) => pieza(box(6 + i * 8, 21, 3.7, 17, 0.8), tono(i % 2 ? '#d8a05a' : '#c98d4e', '#b87a40', 24150 + i, 5), 3, { skin: 0.5 }))], { seed: 24150 });
const molino = () => model(56, 66, [
  pieza(ball(28, 24, 3), '#ffcf2e', 14, { shine: 0.8 }), pieza(ball(28, 42, 4.4), '#4a7ab0', 11, { shine: 0.8 }), pieza(ball(28, 42, 6), '#ffffff', 10), pieza(poly([[12, 24], [44, 24], [28, 5]], 2), tono('#e8432f', '#c8342a', 24161), 10, { bevel: 2, cast: 4 }),
  { d: poly([[15, 22], [41, 22], [46, 60], [10, 60]], 2), color: (x, y) => (Math.floor(y / 9) % 2 ? hex('#fff6e4') : hex('#ffe0b0')), tall: 8, bevel: 3, skin: 0.4, cast: 4 },
], { seed: 24160 });
const aspas = () => model(64, 64, [pieza(ball(32, 32, 3.6), '#ffcf2e', 12, { shine: 0.8 }), ...[0, 1, 2, 3].flatMap((k) => { const a = (k * TAU) / 4; const p = (r, s) => [32 + r * Math.cos(a) - s * Math.sin(a), 32 + r * Math.sin(a) + s * Math.cos(a)]; return [pieza(stick(...p(0, 0), ...p(29, 0), 1), '#8a5a34', 9), pieza(poly([p(8, 0), p(29, 0), p(29, 8), p(8, 6)], 0.6), k % 2 ? '#3f8fc0' : '#ffffff', 7, { cast: 2 })]; })], { seed: 24165 });
const puerta = () => model(20, 48, [{ d: box(10, 24, 7, 21, 2), color: (x, y) => (Math.floor((x + y) / 7) % 2 ? hex('#e8432f') : hex('#ffffff')), tall: 8, bevel: 2, skin: 0.2, cast: 4 }], { seed: 24168 });
const maceta = () => model(30, 34, [...[[9, 9], [20, 8], [15, 14], [8, 16], [22, 15]].flatMap(([x, y], i) => flor(x, y, 4.6, FLORES[i])), ...hojas(6, 6, 24, 18, 5, 24171, 7), pieza(box(15, 20, 10, 2.4, 1.2), '#e8804a', 9, { cast: 2 }), pieza(poly([[6.4, 20], [23.6, 20], [21, 31], [9, 31]], 1.4), tono('#d8703a', '#c05a2a', 24173), 7, { bevel: 2.4, cast: 3 })], { seed: 24170 });
const hoyo = () => model(22, 18, [pieza(ball(11, 9, 6.4, 5), '#1a1420', 4, { bevel: 0.4 }), pieza(ball(11, 9, 8.4, 6.8), '#ffffff', 3, { bevel: 1.2, cast: 1 })], { seed: 24175 });
const bandera = (t) => () => model(30, 44, [{ d: poly(t ? [[6, 2], [16, 4], [26, 2], [24, 9], [26, 16], [16, 14], [6, 16]] : [[6, 2], [16, 1], [27, 5], [25, 10], [27, 17], [16, 13], [6, 16]], 0.8), color: tono('#e8432f', '#c8342a', 24181), tall: 7, bevel: 1.4, cast: 2 }, pieza(stick(5, 2, 5, 42, 1.1), '#ffffff', 8, { cast: 2 })], { seed: 24180 });
const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);
const sorete = () => model(24, 24, [pieza(join(0, ball(9.6, 13.4, 0.9), ball(14.4, 13.4, 0.9)), '#24202c', 14, { bevel: 0.3 }), pieza(join(0, ball(9.6, 13, 1.9), ball(14.4, 13, 1.9)), '#ffffff', 12, { bevel: 0.6 }), { d: join(0.5, ball(12.6, 4.4, 1.6, 2), ball(12, 8.6, 4.4, 3), ball(12, 13.4, 7, 3.6), ball(12, 18.4, 9, 3.8)), color: MARRON(24185), tall: 7, bevel: 2.6, shine: 0.6, skin: 0.4, cast: 2 }], { seed: 24185 });
const pelota = () => model(12, 12, [{ d: ball(6, 6, 4), color: hex('#ffffff'), tall: 7, bevel: 3, skin: 0, shine: 0.7, cast: 2 }], { seed: 24190 });
const salpicon = () => model(36, 24, [{ d: join(1.4, ball(18, 13, 11, 6), ball(6, 9, 2.6, 2), ball(30, 8, 3, 2.2), ball(18, 4, 2.2), ball(9, 18, 2.8, 1.8), ball(29, 18, 2.6, 1.8)), color: MARRON(21300), tall: 4, bevel: 2, shine: 0.7, skin: 0.4 }], { seed: 21300 });
const chapoteo = () => model(36, 30, [{ d: join(0.8, ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return stick(18 + 5 * Math.cos(a), 22 + 2 * Math.sin(a), 18 + 13 * Math.cos(a), 22 + 16 * Math.sin(a), 1.5); }), ball(18, 23, 11, 3)), color: tono('#d8f6ff', '#8adcf8', 24195, 4), tall: 6, bevel: 1.6, skin: 0.2, shine: 0.9 }], { seed: 24195 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });
const origin = { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h };

await generar({
  script: import.meta.url,
  carpeta: 'minigolf',
  recortar: true,
  pieces: { fondo },
  atlases: {
    yo: Object.fromEntries(Object.entries(YO_GOLF).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })])),
    canteros,
    cosas: { puente, molino, aspas, puerta, maceta, hoyo, bandera0: bandera(0), bandera1: bandera(1), sorete, pelota, salpicon, chapoteo, corazon, estrella },
  },
  meta: { yo: { origin } },
});
