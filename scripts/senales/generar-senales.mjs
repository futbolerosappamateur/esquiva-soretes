// Los dibujos de la cabina de señales, de plastilina → public/assets/senales (npm run senales).
//
//   npm run senales                 todo
//   npm run senales -- cosas        sólo ese atlas (yo, cosas) o la pieza (fondo)
//   npm run senales -- --rapido     una pasada de prueba, con menos detalle
//
// Se ve desde arriba, como una maqueta. Las vías salen del mismo recorrido que siguen los trenes.
import { createServer } from 'vite';
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, POSES } from './figuras.mjs';

const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { pointAt, REACH } = await vite.ssrLoadModule('/src/senales/SenalesRun.ts');
const { SENALES } = await vite.ssrLoadModule('/src/senales/senalesTuning.ts');
await vite.close();

const [W, H] = [480, 270];
const COLORES = ['#e8483a', '#3f8fe0', '#f2b62e', '#4fae5a'];
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));

/** El dibujito de cada andén: se distinguen también sin mirar el color. */
const simbolo = (i, x, y, r) => [
  () => ball(x, y, r),
  () => box(x, y, r * 0.88, r * 0.88, 0.5),
  () => poly([[x, y - r * 1.1], [x + r * 1.1, y + r * 0.85], [x - r * 1.1, y + r * 0.85]], 0.3),
  () => poly(Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2 - Math.PI / 2; const q = (k % 2 ? 0.52 : 1.2) * r; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }), 0.3),
][i]();

/** Un camino de rieles por esos puntos. */
const tramo = (p, from, to) => Array.from({ length: Math.ceil((to - from) / 5) + 1 }, (_, i) => pointAt(p, Math.min(to, from + i * 5)));
const lado = (q, k) => [q.x - Math.sin(q.angle) * k, q.y + Math.cos(q.angle) * k];
const rieles = (list) => [-4.2, 4.2].flatMap((k) => list.slice(1).map((q, i) => stick(...lado(list[i], k), ...lado(q, k), 0.85)));
const TRAMOS = [[0, 0, REACH[0].first], [0, REACH[0].first, REACH[0].second], [2, REACH[2].first, REACH[2].second], ...[0, 1, 2, 3].map((p) => [p, REACH[p].second, REACH[p].stop + 100])].map((t) => tramo(...t));

const arbol = (x, y, r, seed) => [
  ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4; const d = r * 0.62 * Math.sqrt(i / 9); return { d: ball(x + d * Math.cos(a), y + d * Math.sin(a), r * 0.42), color: hex(['#5f9f3f', '#7ab84f', '#8fca5f'][Math.floor(hash(i, 1, seed) * 3)]), tall: 9 + 3 * hash(i, 2, seed), bevel: r * 0.3, skin: 1.2, cast: 1.6 }; }),
  { d: ball(x, y, r * 0.95), color: hex('#4f8a38'), tall: 6, bevel: 4, skin: 1, cast: 5 },
];
const casita = (x, y, w, h, color, seed) => [
  { d: box(x - w * 0.22, y - h * 0.2, 2.2, 2.6, 0.5), color: hex('#d8b48a'), tall: 13, bevel: 0.8, cast: 2 },
  { d: box(x, y, w / 2, 0.9, 0.4), color: hex('#fff3dc'), tall: 12, bevel: 0.6, cast: 1 },
  { d: box(x, y, w / 2, h / 2, 1.4), color: (px, py) => mixColor(tono(color, '#7a3a2a', seed, 20)(px, py), hex(color), py < y ? 0.9 : 0.5), h: (px, py) => 11 - 6 * (Math.abs(py - y) / (h / 2)) + 0.4 * Math.sin(px * 1.6), skin: 0.6, cast: 5 },
];

/** La maqueta: el pasto, las vías, los andenes y la mesa donde está la palanca. */
const fondo = () => model(W, H, [
  // Los andenes: el cartel, el techito y la vereda.
  ...SENALES.stops.flatMap(({ x, y }, i) => {
    const up = y - 15;
    return [
      { d: simbolo(i, x + 65, up, 5), color: hex('#ffffff'), tall: 14, bevel: 1, skin: 0.1 },
      { d: ball(x + 65, up, 9.4), color: hex(COLORES[i]), tall: 12, bevel: 1.8, shine: 0.4, skin: 0.4, cast: 3 },
      { d: box(x + 20, up + 6.6, 60, 1.3, 0.4), color: hex('#fff0b8'), tall: 7.6, bevel: 0.6, skin: 0.2 },
      { d: box(x + 20, up, 61, 8.4, 1.6), color: tono('#e4dccb', '#cfc5b0', 9700 + i), tall: 7, bevel: 1.6, skin: 0.6, cast: 4 },
    ];
  }),
  // Las vías.
  { d: join(0, ...TRAMOS.flatMap(rieles)), color: hex('#c9d2dc'), tall: 6, bevel: 0.7, shine: 0.7, skin: 0.1, cast: 1.4 },
  { d: join(0, ...TRAMOS.flatMap((list) => list.filter((_, i) => i % 2 === 0).map((q) => stick(...lado(q, -7), ...lado(q, 7), 1.5)))), color: tono('#8f6040', '#6f452c', 9711, 6), tall: 4, bevel: 1.2, skin: 0.7, cast: 1.4 },
  { d: join(3, ...TRAMOS.flatMap((list) => list.slice(1).map((q, i) => stick(list[i].x, list[i].y, q.x, q.y, 10)))), color: (x, y) => mixColor(hex('#a39a90'), hex('#d8cfc2'), clamp(0.5 + 1.4 * fbm(x, y, 2.6, 2, 9713))), h: (x, y) => 1.6 + 1.2 * fbm(x, y, 2.6, 2, 9715), skin: 0.8, cast: 1 },
  // El barrio alrededor.
  ...[[186, 60, 12], [214, 48, 9], [330, 135, 9], [222, 250, 11], [160, 232, 8], [306, 250, 9], [20, 96, 9], [124, 92, 8]].flatMap(([x, y, r], i) => arbol(x, y, r, 9720 + i)),
  ...[[52, 58, 44, 26, '#c9583f'], [106, 54, 36, 24, '#4f8fb0'], [326, 46, 38, 22, '#d99a3a'], [264, 137, 42, 24, '#c9583f'], [186, 246, 34, 22, '#5f9a7a']].flatMap(([x, y, w, h, c], i) => casita(x, y, w, h, c, 9740 + i)),
  // La cabina, abierta de adelante: el piso de tablas donde se para quien maneja.
  { d: letters('CABINA 9', 6, 62, 259), color: hex('#ffffff'), tall: 13, bevel: 0.7 }, { d: box(62, 261, 56, 6.4, 1.4), color: hex('#24476e'), tall: 11.6, bevel: 1.4, cast: 2 },
  { d: cut(box(62, 208, 60, 50, 2), box(62, 209, 54, 45, 1)), color: hex('#fff3dc'), tall: 11, bevel: 1.8, skin: 0.5, cast: 5 },
  { d: box(62, 244, 55, 10, 0.4), color: (x, y) => mixColor(tono('#c98d4e', '#a8703a', 9751, 9)(x, y), hex('#7a4a24'), Math.abs((x % 13) - 6.5) > 6 ? 0.7 : 0), tall: 5, bevel: 0.6, skin: 0.5 },
  ...[34, 62, 90].map((x) => ({ d: box(x, 184, 11, 13, 1), color: (px, py) => mixColor(hex('#8fd0e4'), hex('#f2fcfc'), smooth(0.2, 0.05, Math.abs((((px + py) / 30) % 1) - 0.5))), tall: 5, bevel: 0.6, shine: 0.6, skin: 0 })),
  { d: join(0, ...[34, 62, 90].map((x) => box(x, 184, 13, 15, 1.4))), color: hex('#fff3dc'), tall: 4, bevel: 1.2, skin: 0.4, cast: 2 },
  { d: box(62, 208, 58, 48, 1), color: tono('#7fb0a4', '#6a9c92', 9753, 20), tall: 2, bevel: 1, skin: 0.7 },
  { d: box(W / 2, H / 2, W, H, 0), color: tono('#93c25c', '#7fb04a', 9755, 34), h: (x, y) => 1.4 * fbm(x, y, 12, 3, 9757), skin: 1.3, tall: 0.6 },
], { seed: 9700 });

// ---------------------------------------------------------------- los trenes, desde arriba (miran a la derecha)
const coche = (i, trompa, tipo) => () => {
  const [w, h] = [26, 20];
  const c = hex(COLORES[i]);
  const claro = mixColor(c, [1, 1, 1], 0.45);
  const oscuro = mixColor(c, hex('#1a1424'), 0.35);
  const borde = { d: trompa ? join(1.4, box(11, 10, 9, 6.6, 1.4), box(18, 10, 5.4, 5.8, 3.4)) : box(13, 10, 10.6, 6.6, 1.8), tall: 6, bevel: 2.4, shine: 0.4, skin: 0.4, cast: 2 };
  if (trompa) return model(w, h, [
    { d: join(0, ball(22.4, 6.6, 1.4), ball(22.4, 13.4, 1.4)), color: hex('#fff6c4'), tall: 9, bevel: 0.8, shine: 0.7, skin: 0 },
    ...(tipo === 'expreso' ? [{ d: poly([[13, 6.6], [19, 10], [13, 13.4], [14.6, 10]], 0.3), color: hex('#ffffff'), tall: 10, bevel: 0.7, skin: 0 }, { d: join(0, box(8, 7, 3, 0.9, 0.3), box(8, 13, 3, 0.9, 0.3)), color: hex('#ffffff'), tall: 9, bevel: 0.5, skin: 0 }]
      : [{ d: ball(18, 10, 1.5), color: hex('#24202c'), tall: 13, bevel: 0.6, skin: 0 }, { d: ball(18, 10, 2.7), color: hex('#4a4656'), tall: 12, bevel: 0.9, skin: 0.2, cast: 2 }, { d: box(7.6, 10, 4, 5, 1), color: oscuro, tall: 10, bevel: 1.2, skin: 0.3, cast: 1.6 }]),
    { ...borde, color: c },
  ], { seed: 9760 + i });
  // Cada vagón lleva pintado su dibujito.
  if (tipo === 'carguero') return model(w, h, [
    { d: simbolo(i, 13, 10, 3.2), color: hex('#ffffff'), tall: 12, bevel: 0.7, skin: 0.1 },
    ...Array.from({ length: 12 }, (_, k) => ({ d: ball(5.4 + (k % 6) * 3, 7.2 + Math.floor(k / 6) * 5.4 + hash(k, i), 2.2), color: hex(hash(k, 5) > 0.5 ? '#6a5f6e' : '#7d7282'), tall: 8, bevel: 1.4, skin: 0.6 })),
    { ...borde, color: c },
  ], { seed: 9770 + i });
  return model(w, h, [
    { d: simbolo(i, 13, 10, 3.8), color: hex('#ffffff'), tall: 10, bevel: 0.8, skin: 0.1 },
    { d: join(0, box(4.6, 10, 0.8, 5, 0.3), box(21.4, 10, 0.8, 5, 0.3)), color: oscuro, tall: 7.6, bevel: 0.5, skin: 0 },
    { d: join(0, box(13, 4.6, 9.4, 0.8, 0.3), box(13, 15.4, 9.4, 0.8, 0.3)), color: claro, tall: 7.4, bevel: 0.5, skin: 0 },
    { ...borde, color: c },
  ], { seed: 9780 + i });
};
/** El disco del cambio: la flecha dice para dónde manda. */
const disco = (elegido) => () => model(34, 34, [
  { d: join(0.4, stick(11, 17, 20, 17, 2.1), poly([[18.4, 11.4], [26.4, 17], [18.4, 22.6]], 0.6)), color: hex('#ffffff'), tall: 11, bevel: 1.2, shine: 0.3, skin: 0.2, cast: 1.2 },
  { d: ball(17, 17, 11.4), color: hex(elegido ? '#d8432f' : '#3f4a66'), tall: 8, bevel: 2.6, shine: 0.4, skin: 0.4 },
  { d: ball(17, 17, 14), color: hex(elegido ? '#ffe27a' : '#cdd5e2'), tall: 6, bevel: 1.8, shine: 0.6, skin: 0.3, cast: 2.4 },
], { seed: elegido ? 9790 : 9791 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

await generar({
  script: import.meta.url,
  carpeta: 'senales',
  recortar: true,
  pieces: { fondo },
  atlases: {
    yo: Object.fromEntries(Object.entries(POSES).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })])),
    cosas: { ...Object.fromEntries([0, 1, 2, 3].flatMap((i) => [[`loco${i}`, coche(i, true, 'comun')], [`bala${i}`, coche(i, true, 'expreso')], [`vagon${i}`, coche(i, false, 'comun')], [`carga${i}`, coche(i, false, 'carguero')]])), disco0: disco(false), disco1: disco(true), corazon, estrella },
  },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } } },
});
