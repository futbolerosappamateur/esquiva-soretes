// Los dibujos de la mudanza de la milonga, de plastilina → public/assets/mudanza (npm run mudanza).
//
//   npm run mudanza                 todo
//   npm run mudanza -- cosas        sólo ese atlas (yo, jefe, muebles, cosas) o una pieza (fondo, flete)
//   npm run mudanza -- --rapido     una pasada de prueba, con menos detalle
//
// Los muebles se dibujan de frente y ocupan justo los casilleros que dice src/mudanza/mudanzaTuning.ts.
import { createServer } from 'vite';
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { CUADRO, JEFE, PIBE } from './figuras.mjs';

const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { MUDANZA, THINGS } = await vite.ssrLoadModule('/src/mudanza/mudanzaTuning.ts');
await vite.close();

const [W, H] = [480, 270];
const T = MUDANZA.tile;
const { x: BX, y: BY } = MUDANZA.corner;
const [BW, BH] = [MUDANZA.cols * T, MUDANZA.rows * T];
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const claro = (c, t) => mixColor(hex(c), [1, 1, 1], t);
const [ORO, NEGRO, CREMA] = ['#e0ad45', '#2f2838', '#fff3dc'];

// ---------------------------------------------------------------- la calle de noche

const fondo = () => {
  const ventana = (x, y, seed) => [
    // Una pareja que baila atrás del vidrio.
    ...(seed % 2 ? [{ d: join(1, ball(x - 3.4, y - 4, 2.7), ball(x + 3, y - 5.4, 2.7), poly([[x - 6.4, y + 13], [x - 5.4, y - 1], [x - 1, y - 1], [x, y + 13]], 1), poly([[x + 0.4, y + 13], [x + 0.8, y - 2], [x + 5.4, y - 2], [x + 6, y + 13]], 1), stick(x - 3, y, x + 4, y - 1, 1.3)), color: hex('#8a4a5a'), tall: 3.4, bevel: 0.8, skin: 0.3, cast: 0.6 }] : []),
    { d: join(0, box(x, y, 0.7, 14, 0.2), box(x, y - 5, 10, 0.7, 0.2)), color: hex('#8a5a70'), tall: 4.6, bevel: 0.6 },
    { d: box(x, y, 10, 14, 1), color: tono('#ffe08a', '#ffc860', 14500 + seed, 12), tall: 2.4, bevel: 0.6, skin: 0.2, glow: 0.5 },
    { d: box(x, y, 12.4, 16.4, 1.6), color: hex('#f0dcec'), tall: 5, bevel: 1.4, cast: 2 },
  ];
  const casa = (x0, x1, top, c, seed) => [
    ...Array.from({ length: 3 }, (_, j) => Array.from({ length: Math.floor((x1 - x0 - 6) / 16) }, (_, i) => ({ d: box(x0 + 11 + i * 16, top + 18 + j * 34, 4, 7, 0.8), color: hex(hash(i, j, seed) > 0.5 ? '#ffd98a' : '#4a4478'), tall: 2.6, bevel: 0.7, skin: 0.2, cast: 0.5 }))).flat(),
    { d: box((x0 + x1) / 2, top, (x1 - x0) / 2 + 1.5, 2.4, 1), color: claro(c, 0.25), tall: 4, bevel: 1.2, cast: 1.6 },
    { d: box((x0 + x1) / 2, (top + 250) / 2, (x1 - x0) / 2, (250 - top) / 2, 1), color: tono(c, '#5a5490', seed, 24), tall: 2, bevel: 1.4, skin: 0.7, cast: 2 },
  ];
  return model(W, H, [
    // La viga de la roldana, que sale del salón.
    { d: box(BX + BW / 2, 34, BW / 2 + 14, 2.4, 1), color: tono('#b0703a', '#8a5228', 14490, 8), tall: 13, bevel: 1.4, shine: 0.2, cast: 4 },
    ...[BX - 11, BX + BW + 11].map((x) => ({ d: box(x, 34, 2.6, 4.4, 1), color: hex('#5a6478'), tall: 14, bevel: 1.2, shine: 0.5, cast: 2 })),
    // La puerta del salón, abierta y con luz, y su cartel.
    { d: letters('MILONGA', 8.4, 62, 127.6), color: hex('#ffe14d'), tall: 13, bevel: 0.9, glow: 0.3 }, { d: letters('EL FUELLE', 6.4, 62, 139), color: hex('#ffffff'), tall: 13, bevel: 0.7, glow: 0.2 },
    ...Array.from({ length: 22 }, (_, i) => { const t = i / 21; const [x, y] = t < 0.5 ? [22 + t * 160, 121.4] : [22 + (1 - t) * 160, 150]; return { d: ball(x, y, 1.3), color: hex(i % 2 ? '#fff6c0' : '#ff9a5a'), tall: 13, bevel: 0.8, glow: 0.5, skin: 0 }; }),
    { d: box(62, 135.6, 46, 17.4, 4), color: hex('#b8283e'), tall: 10, bevel: 2.4, shine: 0.3, skin: 0.3, cast: 4 },
    { d: join(0, box(34, 203, 2, 42, 0.5), box(90, 203, 2, 42, 0.5)), color: hex('#8a4a5a'), tall: 7, bevel: 1.4, cast: 2 },
    { d: box(62, 203, 27, 42, 1), color: (x, y) => mixColor(hex('#ffd070'), hex('#ff9a6a'), clamp((y - 165) / 80 + 0.2 * fbm(x, y, 10, 2, 14491))), tall: 2, bevel: 0.6, skin: 0.3, glow: 0.45 },
    { d: box(62, 203, 33, 45, 2), color: hex('#f0dcec'), tall: 5, bevel: 1.8, cast: 2 },
    ...ventana(30, 76, 1), ...ventana(62, 76, 2), ...ventana(94, 76, 3),
    // El salón sigue atrás del flete.
    ...[150, 190, 230, 270, 310].flatMap((x, i) => ventana(x, 76, i + 4)),
    { d: box(170, 108, 176, 2.4, 1), color: hex('#d8b4d0'), tall: 6, bevel: 1.4, cast: 2.4 },
    { d: box(170, 30, 178, 4, 1.4), color: hex('#d8b4d0'), tall: 6, bevel: 1.8, cast: 3 },
    { d: box(170, 140, 174, 112, 1), color: tono('#a8628e', '#8e4f7c', 14492, 26), tall: 3, bevel: 1.6, skin: 0.8, cast: 3 },
    // La cuadra que sigue, la luna y el cielo.
    ...casa(346, 402, 92, '#6a66a8', 14494), ...casa(404, 446, 122, '#7a5a9c', 14495), ...casa(448, 484, 104, '#5f74a8', 14496),
    { d: ball(420, 104, 11), color: hex('#fff6d0'), tall: 1.6, bevel: 5, glow: 0.4 },
    ...Array.from({ length: 26 }, (_, i) => ({ d: ball(350 + 128 * hash(i, 1, 14497), 6 + 100 * hash(i, 2, 14497), 0.6 + 0.6 * hash(i, 3, 14497)), color: hex('#fff6d0'), tall: 1, bevel: 0.4, glow: 0.4, skin: 0, cast: 0.1 })),
    // La vereda, el cordón y la calle.
    { d: box(W / 2, 247.6, W, 1.8, 0.6), color: hex('#d8d4e4'), tall: 6, bevel: 1.2, cast: 2 },
    { d: box(W / 2, 243, W, 4, 0.2), color: (x, y) => mixColor(tono('#aaa4c4', '#948eb2', 14498)(x, y), hex('#7a7498'), Math.abs((x % 17) - 8.5) > 8 ? 0.7 : 0), tall: 4, bevel: 0.6, skin: 0.6 },
    { d: box(W / 2, 262, W, 14, 0.2), color: (x, y) => mixColor(tono('#5a5678', '#4a4668', 14499, 10)(x, y), hex('#38345a'), Math.min(Math.abs(((x + (Math.floor(y / 5) % 2) * 5) % 10) - 5) > 4.3 ? 1 : 0, 1) * 0.6 + (y % 5 < 0.7 ? 0.5 : 0)), tall: 2, bevel: 0.6, skin: 0.8 },
    { d: box(W / 2, H / 2, W, H, 0), color: (x, y) => mixColor(hex('#2c2a66'), hex('#6a5aa0'), clamp(y / 200)), h: () => 0.3, skin: 0.6 },
  ], { seed: 14489 });
};

/** El flete, cortado para ver la caja por adentro: la esquina de la carga queda en (PX, PY). */
const [PX, PY] = [10, 8];
const flete = () => {
  const [w, h] = [PX + BW + 82, PY + BH + 32];
  const [x1, y1] = [PX + BW, PY + BH];
  const rueda = (x) => [{ d: ball(x, y1 + 15.4, 3), color: hex('#ffd76a'), tall: 14, bevel: 1.2, shine: 0.6 }, { d: ball(x, y1 + 15.4, 6.4), color: hex('#e8ecf4'), tall: 12.4, bevel: 1.4, shine: 0.4 }, { d: ball(x, y1 + 15.4, 11.4), color: hex(NEGRO), tall: 11, bevel: 3, skin: 0.4, cast: 2 }];
  const cx = x1 + 6;
  return model(w, h, [
    ...rueda(PX + 26), ...rueda(PX + 54), ...rueda(cx + 44),
    // El filete del costado, con sus rulos.
    { d: letters('FLETES SAN CRISTÓBAL', 5.4, PX + 122, y1 + 4.2), color: hex('#ffe14d'), tall: 13, bevel: 0.7 },
    ...[[x1 - 6, -1]].map(([x, s]) => ({ d: join(0, cut(ball(x, y1 + 6, 3), ball(x + s, y1 + 6, 1.8)), stick(x + 2 * s, y1 + 8, x + 9 * s, y1 + 5, 0.8)), color: hex('#ff9ab0'), tall: 13, bevel: 0.7 })),
    { d: box(PX + BW / 2, y1 + 6.2, BW / 2 + 6, 6.2, 1.6), color: tono('#2f7a5a', '#25664a', 14510), tall: 10.6, bevel: 1.8, shine: 0.4, skin: 0.4, cast: 3 },
    { d: join(0, box(PX - 4, PY + BH / 2 - 1, 3.6, BH / 2 + 5, 1.4), box(x1 + 4, PY + BH / 2 - 1, 3.6, BH / 2 + 5, 1.4)), color: tono('#3f9a72', '#2f7a5a', 14511), tall: 10, bevel: 1.8, shine: 0.4, skin: 0.4, cast: 3 },
    { d: join(0, ball(PX - 4, PY - 3.4, 3), ball(x1 + 4, PY - 3.4, 3)), color: hex(ORO), tall: 12, bevel: 1.4, shine: 0.7 },
    // El fondo de tablones, con una marquita en cada casillero.
    { d: box(PX + BW / 2, PY + BH / 2, BW / 2, BH / 2, 0.4), color: (x, y) => { const [a, b] = [(x - PX) / T, (y - PY) / T]; const near = Math.min(Math.abs(a - Math.round(a)), Math.abs(b - Math.round(b))); const cross = near < 0.035 && Math.max(Math.abs(a - Math.round(a)), Math.abs(b - Math.round(b))) < 0.5; return mixColor(tono('#8a6248', '#755038', 14512, 9)(x, y * 3), hex('#5a3a2c'), cross ? 0.75 : 0); }, tall: 2.6, bevel: 0.4, skin: 0.5 },
    // La cabina.
    { d: poly([[cx + 28, PY + 62], [cx + 47, PY + 62], [cx + 58, PY + 88], [cx + 28, PY + 88]], 1.4), color: (x, y) => mixColor(hex('#7fa8d8'), hex('#eefafc'), smooth(0.2, 0.05, Math.abs((((x + y) / 18) % 1) - 0.5))), tall: 9.4, bevel: 1, shine: 0.8, skin: 0 },
    { d: ball(cx + 69, y1 - 2, 2.6, 4), color: hex('#fff1b0'), tall: 11, bevel: 1.4, glow: 0.5 },
    { d: box(cx + 34, PY + 95, 3.4, 1.2, 0.8), color: hex('#e8ecf4'), tall: 10.4, bevel: 0.7, shine: 0.6 },
    { d: box(cx + 38, y1 - 6, 32, 1.4, 0.6), color: hex('#ffe14d'), tall: 9.6, bevel: 0.7 },
    { d: box(cx + 66, y1 + 9, 6.4, 2.8, 1.4), color: hex('#dfe5ee'), tall: 11, bevel: 1.4, shine: 0.7, cast: 2 },
    { d: join(4, box(cx + 38, y1 - 6, 32, 17, 6), poly([[cx + 8, PY + 54], [cx + 50, PY + 54], [cx + 67, PY + 100], [cx + 67, y1 - 6], [cx + 10, y1 - 6]], 4)), color: tono('#e8563f', '#d04532', 14513), tall: 7, bevel: 4, shine: 0.5, skin: 0.5, cast: 3 },
    { d: box(PX + BW / 2 + 34, y1 + 13, BW / 2 + 26, 2.6, 1), color: hex('#4a4a60'), tall: 6, bevel: 1.2 },
  ], { seed: 14509 });
};

// ---------------------------------------------------------------- los muebles

const mad = (c, s, k = 9) => (x, y) => mixColor(hex(c), hex('#3a2020'), 0.3 * clamp(0.5 + fbm(x * 0.5, y * 2.4, k, 3, s)));
const pata = (x, y0, y1, r, c) => ({ d: box(x, (y0 + y1) / 2, r, (y1 - y0) / 2, 0.8), color: hex(c), tall: 4, bevel: 1, shine: 0.3 });
/** El cartelito de lo que no se puede aplastar. */
const fragil = (x, y) => [{ d: join(0, box(x, y - 1, 0.8, 1.9, 0.3), ball(x, y + 2.4, 0.9)), color: hex('#ffffff'), tall: 12, bevel: 0.4 }, { d: box(x, y, 3.2, 4.2, 0.9), color: hex('#e8303a'), tall: 10.6, bevel: 0.7, cast: 1.4 }];
const PIEZAS = {
  piano: () => [
    ...Array.from({ length: 13 }, (_, i) => ({ d: box(7.4 + i * 4, 24.4, 1.75, 2.6, 0.4), color: hex('#ffffff'), tall: 12, bevel: 0.5, skin: 0.1 })),
    ...[0, 1, 3, 4, 5, 7, 8, 10, 11].map((i) => ({ d: box(9.4 + i * 4, 23.2, 1, 1.6, 0.3), color: hex(NEGRO), tall: 13.6, bevel: 0.5, skin: 0 })),
    { d: box(31.5, 28.4, 29.6, 1.9, 0.8), color: mad('#7a3038', 14521), tall: 12.4, bevel: 1, shine: 0.6, cast: 3 },
    ...[15, 48].map((x) => ({ d: join(0, box(x, 13.4, 0.9, 4, 0.3), ball(x, 8.6, 1.5, 2.4)), color: (px, y) => hex(y < 11.4 ? '#ffd23f' : CREMA), tall: 11, bevel: 0.8, glow: 0.2 })),
    { d: box(31.5, 13, 9.6, 5.6, 0.8), color: (x, y) => mixColor(hex(CREMA), hex('#5a4a5a'), y % 2.6 < 0.7 && Math.abs(x - 31.5) < 8 ? 0.6 : 0), tall: 10.4, bevel: 0.6, cast: 1.4 },
    { d: box(31.5, 3, 30.6, 2.2, 1), color: mad('#a84450', 14522), tall: 11, bevel: 1.2, shine: 0.6, cast: 2 },
    { d: join(0, ball(27.4, 38, 1.7, 1.2), ball(35.6, 38, 1.7, 1.2)), color: hex(ORO), tall: 11, bevel: 0.7, shine: 0.8 },
    { d: join(0, box(4.4, 33, 2.8, 8, 0.8), box(58.6, 33, 2.8, 8, 0.8)), color: mad('#a84450', 14523), tall: 10, bevel: 1.2, shine: 0.5 },
    { d: box(31.5, 21, 30, 20.2, 1.6), color: mad('#8e3642', 14524), tall: 7, bevel: 1.8, shine: 0.6, skin: 0.4 },
  ],
  ropero: () => [
    ...[18.6, 23.4].map((x) => ({ d: ball(x, 33, 1.2, 1.7), color: hex(ORO), tall: 11, bevel: 0.8, shine: 0.8 })),
    { d: ball(31, 24, 6.4, 13), color: (x, y) => mixColor(hex('#9fd0e8'), hex('#f4fcff'), smooth(0.2, 0.05, Math.abs((((x + y) / 16) % 1) - 0.5))), tall: 9, bevel: 0.8, shine: 0.8, skin: 0 }, { d: ball(31, 24, 7.6, 14.2), color: hex(ORO), tall: 9.4, bevel: 1, shine: 0.5 },
    { d: cut(box(11, 30, 6.6, 20, 1), box(11, 30, 5, 18.4, 0.8)), color: mad('#d8904a', 14530), tall: 9.4, bevel: 0.8 },
    { d: box(21, 30, 0.6, 23, 0.2), color: hex('#6a3a20'), tall: 8.6, bevel: 0.4 },
    { d: join(1, box(21, 4, 19.6, 2.6, 1), ball(21, 4, 7, 3.2)), color: mad('#d8904a', 14531), tall: 10, bevel: 1.4, shine: 0.4, cast: 2 },
    { d: box(21, 58.6, 19.6, 2.6, 1), color: mad('#d8904a', 14532), tall: 10, bevel: 1.2, shine: 0.4 },
    { d: box(21, 31, 18.8, 29.6, 1.4), color: mad('#b8703a', 14533), tall: 7, bevel: 1.6, shine: 0.4, skin: 0.5 },
  ],
  // La mesita redonda del salón, con mantel, velador y copa.
  mesa: () => [
    { d: join(0, box(31.5, 7, 0.9, 3, 0.2), ball(31.5, 3.6, 1.6, 2.2)), color: (x, y) => hex(y < 5.4 ? '#ffb03a' : CREMA), tall: 12, bevel: 0.8, glow: 0.3 },
    ...[16, 47].map((x) => ({ d: join(0, poly([[x - 2.6, 2.4], [x + 2.6, 2.4], [x, 7]], 0.2), stick(x, 6, x, 9.4, 0.5), box(x, 9.6, 1.9, 0.5, 0.3)), color: hex('#e0506a'), tall: 11, bevel: 0.6, shine: 0.8, skin: 0 })),
    { d: poly([[2, 9.6], [61, 9.6], [61, 18.6], ...Array.from({ length: 13 }, (_, i) => [58.6 - i * 4.5, i % 2 ? 18 : 20.8]), [2, 18.6]], 0.6), color: (x, y) => mixColor(hex('#d8344a'), hex(CREMA), Math.abs(y - 16.8) < 0.8 ? 1 : 0), h: (x) => 8 + 0.8 * Math.sin(x * 1.4), skin: 0.4, cast: 3 },
    { d: box(31.5, 9.4, 30, 1.8, 1), color: hex('#f0506a'), tall: 9.6, bevel: 1.2, cast: 1.6 },
    { d: join(2, box(31.5, 29, 2.8, 11, 1), box(31.5, 39.4, 9.4, 2, 1)), color: hex(ORO), tall: 6, bevel: 1.8, shine: 0.6 },
  ],
  sillon: () => [
    { d: box(56.6, 28.6, 5, 5, 3), color: tono('#4fc0b0', '#3fa898', 14540), tall: 12, bevel: 2.4, cast: 2 },
    { d: box(37, 28.4, 14.6, 5.4, 2.6), color: tono('#5fd0c0', '#48b4a4', 14541), tall: 11, bevel: 2.6, cast: 2 },
    ...[[6.6, 9], [14.4, 9], [10.5, 16], [6.6, 23], [14.4, 23]].map(([x, y]) => ({ d: ball(x, y, 1.1), color: hex(ORO), tall: 11, bevel: 0.7, shine: 0.7 })),
    { d: join(3, box(10.5, 20, 9, 18.6, 5), box(32, 34, 29.8, 4.6, 2)), color: tono('#3fa898', '#2f8a7c', 14542), tall: 8, bevel: 3.4, skin: 0.6 },
    ...[5.6, 57].map((x) => pata(x, 36, 41, 1.8, '#8a5228')),
  ],
  // El cartel de la puerta, en dos tablas con lamparitas.
  cartel: () => [
    { d: letters('TANGO', 7.2, 42, 7.6), color: hex('#ffe14d'), tall: 11, bevel: 0.9, glow: 0.4 }, { d: letters('HOY', 7.6, 21, 28.4), color: hex('#ffffff'), tall: 11, bevel: 0.9, glow: 0.3 },
    ...[[42, 10.5], [21, 31.5]].flatMap(([x, y]) => Array.from({ length: 14 }, (_, i) => ({ d: ball(x - 16.8 + (i % 7) * 5.6, y + (i < 7 ? -7.4 : 7.4), 1.1), color: hex(i % 2 ? '#fff6c0' : '#8af0ff'), tall: 10, bevel: 0.7, glow: 0.5, skin: 0 }))),
    { d: box(42, 10.5, 19.8, 9.4, 2), color: tono('#3f5fc0', '#334ea4', 14550), tall: 7, bevel: 1.6, shine: 0.4, cast: 2 }, { d: box(21, 31.5, 19.8, 9.4, 2), color: tono('#c03f8a', '#a43274', 14551), tall: 7, bevel: 1.6, shine: 0.4, cast: 2 },
    { d: box(31.5, 21, 9, 6, 0.6), color: hex('#5a6478'), tall: 4, bevel: 1 },
  ],
  alfombra: () => [
    ...[24, 60].map((x) => ({ d: box(x, 10.5, 1.6, 9.8, 0.6), color: hex(CREMA), h: (px, y) => 10.6 * Math.sqrt(Math.max(0.05, 1 - ((y - 10.5) / 10) ** 2)) + 1, skin: 0.2 })),
    { d: ball(77, 10.5, 1.4, 2.4), color: hex('#7a2434'), tall: 13, bevel: 0.6 }, { d: cut(ball(77, 10.5, 3.6, 6.2), ball(77, 10.5, 2.6, 4.6)), color: hex('#ffd8a0'), tall: 13, bevel: 0.5 }, { d: ball(77, 10.5, 5.4, 8.8), color: hex('#e8603a'), tall: 11.6, bevel: 1 },
    { d: box(40, 10.5, 38.6, 9.2, 3), color: (x, y) => { const u = Math.abs(((x + 200) % 12) - 6) + Math.abs(y - 10.5) * 0.7; return hex(x < 5 ? CREMA : u < 2.4 ? '#ffd23f' : u < 4.2 ? '#3f5fc0' : '#c8344a'); }, h: (x, y) => 10 * Math.sqrt(Math.max(0, 1 - ((y - 10.5) / 9.6) ** 2)), skin: 0.6 },
  ],
  contrabajo: () => [
    ...[-1.2, -0.4, 0.4, 1.2].map((d) => ({ d: stick(10.5 + d * 0.7, 8, 10.5 + d * 1.6, 52, 0.22), color: hex('#ffffff'), tall: 13, bevel: 0.2, skin: 0 })),
    { d: box(10.5, 47.6, 4, 1, 0.4), color: hex(CREMA), tall: 12, bevel: 0.5 }, { d: poly([[9, 50], [12, 50], [13, 57], [8, 57]], 0.4), color: hex(NEGRO), tall: 11.4, bevel: 0.6 },
    ...[1, -1].map((s) => ({ d: join(0, stick(10.5 + 4.8 * s, 41, 10.5 + 5.4 * s, 47, 0.55), ball(10.5 + 4.3 * s, 40.6, 0.8), ball(10.5 + 5.9 * s, 47.2, 0.8)), color: hex('#4a2418'), tall: 9.6, bevel: 0.3 })),
    { d: box(10.5, 20.6, 1.7, 17.4, 0.6), color: hex(NEGRO), tall: 11, bevel: 0.8, shine: 0.4 },
    ...[4.4, 8].flatMap((y) => [1, -1].map((s) => ({ d: join(0, stick(10.5, y, 10.5 + 4.8 * s, y, 0.6), ball(10.5 + 5 * s, y, 1.3)), color: hex(ORO), tall: 9, bevel: 0.7, shine: 0.7 }))),
    { d: join(0.6, ball(10.5, 2.8, 2.2), box(10.5, 6, 1.9, 4, 0.6)), color: mad('#8a4420', 14560), tall: 10, bevel: 1, shine: 0.5 },
    { d: join(2.4, ball(10.5, 30.6, 7.6, 7.4), ball(10.5, 50.4, 9.6, 10.4), box(10.5, 40, 6, 6, 2)), color: mad('#d8803a', 14561, 12), tall: 7.6, bevel: 2.6, shine: 0.7, skin: 0.4 },
    { d: join(2.4, ball(10.5, 30.6, 8.4, 8.2), ball(10.5, 50.4, 10, 11), box(10.5, 40, 6.8, 6, 2)), color: mad('#8a4420', 14562), tall: 5, bevel: 1.4 },
  ],
  silla: () => [
    { d: box(24, 25, 16.4, 3.4, 2), color: tono('#ff8a4a', '#e87034', 14570), tall: 11, bevel: 2, cast: 2 },
    ...[8, 14].map((y) => ({ d: box(10.5, y, 6.6, 1.5, 0.8), color: mad('#d8b04a', 14571), tall: 7, bevel: 1, shine: 0.4 })),
    { d: join(0.4, box(4, 20.6, 2, 19.6, 0.8), box(17, 13.4, 2, 12, 0.8), box(10.5, 3, 8.6, 2, 1), box(21.4, 29, 19.2, 1.8, 0.8), box(38, 34, 2, 7, 0.8), box(20, 36.6, 17, 1.3, 0.6)), color: mad('#e8c05a', 14572), tall: 8, bevel: 1.4, shine: 0.5, skin: 0.3 },
  ],
  parlante: () => [
    ...[[12, 5], [29.6, 7.4]].flatMap(([y, r]) => [{ d: ball(10.5, y, r * 0.34), color: hex('#ffd23f'), tall: 12, bevel: 1.2, shine: 0.6 }, { d: ball(10.5, y, r * 0.8), color: hex('#5a5470'), h: (x, py) => 7 + 4 * Math.hypot(x - 10.5, py - y) / r, skin: 0.2 }, { d: ball(10.5, y, r), color: hex('#d8dce8'), tall: 11, bevel: 0.8, shine: 0.6 }]),
    ...[6.6, 10.5, 14.4].map((x, i) => ({ d: ball(x, 4.4, 1), color: hex(['#ff5a4a', '#6fe07a', '#8ad8ff'][i]), tall: 10, bevel: 0.6, glow: 0.4 })),
    { d: box(10.5, 21, 9.4, 20, 1.8), color: tono('#5a4a8a', '#4a3c76', 14580), tall: 7, bevel: 1.6, skin: 0.5 },
  ],
  gramofono: (roto) => [
    ...(roto ? [{ d: join(0, stick(4, 6, 9, 13, 0.7), stick(9, 13, 7, 19, 0.7), stick(14, 5, 12, 11, 0.6)), color: hex('#5a3420'), tall: 13, bevel: 0.4, skin: 0 }] : fragil(15.6, 36)),
    { d: ball(10.5, 11, 3), color: hex('#7a4420'), tall: 5, bevel: 1.4 },
    { d: join(0, ...Array.from({ length: 8 }, (_, i) => ball(10.5 + 5.4 * Math.cos(i * 0.785), 10.4 + 5.4 * Math.sin(i * 0.785), 4))), color: (x, y) => mixColor(hex('#ffd860'), hex('#e09a2e'), 0.5 + 0.5 * Math.sin(8 * Math.atan2(y - 10.4, x - 10.5))), h: (x, y) => 4 + 0.7 * Math.hypot(x - 10.5, y - 10.4), shine: 0.8, skin: 0.1, cast: 2 },
    { d: join(1, stick(10.5, 18, 6, 26, 1.7)), color: hex(ORO), tall: 5, bevel: 1.4, shine: 0.7 },
    { d: box(10.5, 27.6, 8.6, 1.4, 0.6), color: hex(NEGRO), tall: 10, bevel: 0.8, shine: 0.5 },
    { d: box(10.5, 35, 9.4, 6.2, 1), color: mad('#a85a30', 14590), tall: 8, bevel: 1.4, shine: 0.5, skin: 0.4 },
  ],
  bola: (roto) => [
    ...(roto ? [{ d: join(0, stick(4, 7, 10, 11, 0.7), stick(10, 11, 8, 18, 0.7), stick(10, 11, 16, 9, 0.7)), color: hex('#4a3a6a'), tall: 14, bevel: 0.4, skin: 0 }] : fragil(10.5, 12)),
    { d: box(10.5, 1.8, 2.4, 1.5, 0.6), color: hex(ORO), tall: 9, bevel: 0.8, shine: 0.7 },
    { d: ball(10.5, 11.4, 9.2), color: (x, y) => { const [a, b] = [Math.floor(x / 3), Math.floor(y / 3)]; const edge = x % 3 < 0.4 || y % 3 < 0.4; return mixColor(hex(['#ffffff', '#a8d8f8', '#f0b8e0', '#ffe6a0', '#c8c0f0'][Math.floor(hash(a, b, 14595) * 5)]), hex('#6a6490'), edge ? 0.7 : 0); }, h: (x, y) => 9 * Math.sqrt(Math.max(0, 1 - ((x - 10.5) ** 2 + (y - 11.4) ** 2) / 88)), shine: 1, skin: 0 },
  ],
};
const mueble = (kind, seed, roto = false) => () => model(THINGS[kind][0].length * T, THINGS[kind].length * T, PIEZAS[kind](roto), { seed: 14600 + seed });

// ---------------------------------------------------------------- lo suelto
const carro = () => model(26, 14, [
  ...[7, 19].map((x) => ({ d: ball(x, 4, 3), color: hex('#5a6478'), tall: 8, bevel: 1.4, shine: 0.5 })), { d: ball(13, 9, 3.4), color: hex('#ffd76a'), tall: 9, bevel: 1.4, shine: 0.7 },
  { d: box(13, 7, 11, 4, 2), color: hex('#d8432f'), tall: 5, bevel: 1.8, shine: 0.5, cast: 2 },
], { seed: 14620 });
const gancho = () => model(14, 12, [{ d: join(0.4, box(7, 3, 3.4, 2, 0.8), stick(7, 4, 7, 7, 1.1), stick(7, 7, 9.4, 8.6, 1), stick(9.4, 8.6, 6.4, 10.6, 1), stick(6.4, 10.6, 4, 8.6, 0.8)), color: hex('#dfe5ee'), tall: 5, bevel: 1, shine: 0.8 }], { seed: 14621 });
/** Lo que quedó de lo que se cayó. */
const pedazos = (i) => () => model(34, 18, [
  ...Array.from({ length: 7 }, (_, k) => ({ d: box(6 + 22 * hash(k, i, 14622), 13 - 7 * hash(k, i, 14623), 4.4, 1.3, 0.4, 3 * hash(k, i, 14624)), color: hex(['#c98d4e', '#a8653a', '#e8b46a'][k % 3]), tall: 7 + k * 0.4, bevel: 0.8, skin: 0.4, cast: 1.4 })),
  { d: ball(17, 15, 14, 3), color: hex('#8a5a3a'), tall: 3, bevel: 1.6 },
], { seed: 14625 + i });
const astilla = () => model(8, 8, [{ d: poly([[1.4, 5], [6.4, 1.6], [6, 4.4], [2.6, 6.6]], 0.2), color: hex('#ffffff'), tall: 3, bevel: 0.8, shine: 0.5 }], { seed: 14630 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

const parado = (list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })]));
const origin = { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h };
await generar({
  script: import.meta.url,
  carpeta: 'mudanza',
  recortar: true,
  pieces: { fondo, flete },
  atlases: {
    yo: parado(PIBE),
    jefe: parado(JEFE),
    muebles: { ...Object.fromEntries(Object.keys(THINGS).map((k, i) => [k, mueble(k, i)])), gramofonoRoto: mueble('gramofono', 20, true), bolaRoto: mueble('bola', 21, true) },
    cosas: { carro, gancho, pedazos0: pedazos(0), pedazos1: pedazos(1), pedazos2: pedazos(2), astilla, corazon, estrella },
  },
  meta: { yo: { origin }, jefe: { origin } },
});
