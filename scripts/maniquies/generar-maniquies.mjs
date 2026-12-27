// Los dibujos de los maniquíes del Once, de plastilina → public/assets/maniquies (npm run maniquies).
//
//   npm run maniquies                 todo
//   npm run maniquies -- cosas        sólo ese atlas (yo, maniquies, cosas) o la pieza (fondo)
//   npm run maniquies -- --rapido     una pasada de prueba, con menos detalle
//
// La galería se ve desde arriba. Los puestos salen del mismo plano que usa el juego.
import { createServer } from 'vite';
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';
import { CUADRO, MANIQUIES as FIGURAS, PIBE } from './figuras.mjs';

const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { MANIQUIES, COLS, ROWS, isOpen } = await vite.ssrLoadModule('/src/maniquies/maniquiesTuning.ts');
await vite.close();

const [W, H] = [480, 270];
const T = MANIQUIES.tile;
const X = (c) => MANIQUIES.corner.x + c * T;
const Y = (r) => MANIQUIES.corner.y + r * T;
const VIVOS = ['#e8483a', '#3f8fe0', '#f2b62e', '#4fb06a', '#8a5fc0', '#e8703a', '#e8567a', '#3fa8a0'];
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const claro = (c, t) => mixColor(hex(c), [1, 1, 1], t);

// ---------------------------------------------------------------- la galería

/** Los puestos: cada grupo de casilleros pegados es uno solo. */
const puestos = [];
const visto = new Set();
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  if (isOpen(c, r) || visto.has(`${c},${r}`)) continue;
  const grupo = [];
  const cola = [[c, r]];
  visto.add(`${c},${r}`);
  while (cola.length) {
    const [a, b] = cola.pop();
    grupo.push([a, b]);
    for (const [i, j] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (i >= 0 && j >= 0 && i < COLS && j < ROWS && !isOpen(i, j) && !visto.has(`${i},${j}`)) { visto.add(`${i},${j}`); cola.push([i, j]); }
  }
  puestos.push(grupo);
}
const [PC, PR] = MANIQUIES.home;
const esProbador = (g) => g.some(([c, r]) => c === PC && r === PR);
/** La forma de un puesto: los casilleros unidos, con un aire `k` contra el pasillo. */
const forma = (g, k, dy = 0) => join(0, ...g.flatMap(([c, r]) => [
  box(X(c), Y(r) + dy, T / 2 - k, T / 2 - k, 2),
  ...(g.some(([a, b]) => a === c + 1 && b === r) ? [box(X(c) + T / 2, Y(r) + dy, T / 2, T / 2 - k, 0.5)] : []),
  ...(g.some(([a, b]) => a === c && b === r + 1) ? [box(X(c), Y(r) + T / 2 + dy, T / 2 - k, T / 2, 0.5)] : []),
]));
/** Lo que se vende arriba de cada casillero del puesto. */
const mercaderia = (c, r, i) => {
  const [x, y] = [X(c), Y(r) - 2.4];
  const col = (k) => VIVOS[Math.floor(hash(c * 7 + k, r * 5 + i, 31) * 8)];
  const tipo = Math.floor(hash(c, r, 37) * 4);
  if (tipo === 0) return [-4.6, 0, 4.6].map((d, k) => ({ d: box(x, y + d, 7.4, 1.9, 0.9), color: (px, py) => (k === 1 ? (Math.sin(px * 1.6) > 0.2 ? claro(col(k), 0.6) : hex(col(k))) : px > x + 6 ? claro(col(k), 0.5) : hex(col(k))), h: (px, py) => 13 + 2 * Math.sqrt(Math.max(0, 1 - ((py - y - d) / 2) ** 2)), skin: 0.4, cast: 2 }));
  if (tipo === 1) return [[-3.8, -3], [3.6, -3.4], [-3.4, 3.4], [3.8, 3]].map(([a, b], k) => ({ d: ball(x + a, y + b, 3.3), color: (px, py) => mixColor(hex(col(k)), claro(col(k), 0.5), 0.5 + 0.5 * Math.sin((px - x) * 1.7 + (py - y) * (k % 2 ? 1.3 : -1.3))), tall: 14, bevel: 2.6, skin: 0.6, cast: 2 }));
  if (tipo === 2) return [
    ...Array.from({ length: 9 }, (_, k) => ({ d: ball(x - 5 + (k % 3) * 5, y - 4.6 + Math.floor(k / 3) * 4.6, 1.5), color: hex(col(k)), tall: 14.6, bevel: 0.6, shine: 0.6, skin: 0.1 })),
    { d: join(0, ...[-7.4, -2.5, 2.5, 7.4].map((d) => box(x + d, y, 0.5, 7, 0.2)), ...[-7, -2.3, 2.3, 7].map((d) => box(x, y + d, 7.8, 0.5, 0.2))), color: hex('#8a5a34'), tall: 14, bevel: 0.4, skin: 0.2 },
    { d: box(x, y, 7.8, 7.4, 0.8), color: hex('#d8a868'), tall: 12.4, bevel: 0.6, skin: 0.4, cast: 2 },
  ];
  // Sombreros vistos de arriba.
  return [[-3.4, 0.6, 5], [4.6, -2.6, 3.6]].flatMap(([a, b, q], k) => [{ d: ball(x + a, y + b, q * 0.55), color: claro(col(k), 0.15), tall: 17, bevel: 1.6, skin: 0.4, cast: 1.6 }, { d: ball(x + a, y + b, q * 0.68), color: hex('#fff3dc'), tall: 14.8, bevel: 0.5, skin: 0.2 }, { d: ball(x + a, y + b, q), color: hex(col(k)), tall: 13.6, bevel: 1, skin: 0.5, cast: 2 }]);
};
const puesto = (g, i) => {
  const color = VIVOS[(i * 3) % 8];
  const frente = (px, py) => (Math.floor((px + 400) / 4.2) % 2 ? hex(color) : hex('#fff3dc'));
  return [
    ...g.flatMap(([c, r]) => mercaderia(c, r, i)),
    { d: forma(g, 3.4, -2.4), color: tono('#e8d2ac', '#cfb488', 12400 + i, 10), tall: 11, bevel: 1, skin: 0.5 },
    { d: forma(g, 1.6, -2.4), color: claro(color, 0.12), tall: 10.6, bevel: 1.6, skin: 0.4, shine: 0.3 },
    // La pollerita a rayas, que se ve del lado de abajo.
    { d: forma(g, 1.8, 1.4), color: frente, tall: 7, bevel: 1.2, skin: 0.4, cast: 5 },
  ];
};
/** El probador, de donde salen: el piso de madera, las paredes bajas y la cortina. */
const probador = (g) => {
  const [x0, x1] = [X(PC - 1) - T / 2 + 1.6, X(PC + 1) + T / 2 - 1.6];
  const [y0, y1] = [Y(PR) - T / 2 + 1.6, Y(PR + 1) + T / 2 - 1.6];
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return [
    { d: box(cx, y0 + 2.6, 13, 3.6, 1), color: (px) => mixColor(hex('#d8344a'), hex('#7a1a2c'), 0.5 + 0.5 * Math.sin(px * 1.5)), h: (px) => 14 + Math.sin(px * 1.5), skin: 0.4, cast: 4 },
    { d: join(0, ball(cx - 14, y0 + 1.6, 2), ball(cx + 14, y0 + 1.6, 2), stick(cx - 14, y0 + 0.6, cx + 14, y0 + 0.6, 0.8)), color: hex('#e0ad45'), tall: 16, bevel: 1, shine: 0.7, skin: 0 },
    { d: join(0, box(x0 + 1.4, cy, 1.8, (y1 - y0) / 2, 1), box(x1 - 1.4, cy, 1.8, (y1 - y0) / 2, 1), box(cx, y1 - 1.6, (x1 - x0) / 2, 2.2, 1), box((x0 + cx - 14) / 2, y0 + 1.6, (cx - 14 - x0) / 2, 2, 1), box((x1 + cx + 14) / 2, y0 + 1.6, (x1 - cx - 14) / 2, 2, 1)), color: tono('#f4e6cc', '#dcc8a4', 12480), tall: 11, bevel: 1.6, skin: 0.5, cast: 4 },
    { d: box(cx, cy, (x1 - x0) / 2, (y1 - y0) / 2, 1), color: (px, py) => mixColor(tono('#a8703f', '#8a5a30', 12481, 8)(px, py), hex('#5a3a20'), Math.abs((px % 7) - 3.5) > 3 ? 0.6 : 0), tall: 3, bevel: 0.6, skin: 0.4 },
  ];
};
/** Los estantes de los costados: rollos de tela parados. */
const estantes = (x0, x1, s) => {
  const n = Math.floor((x1 - x0) / 9);
  const paso = (x1 - x0) / n;
  return [72, 128, 184, 240].flatMap((y, j) => [
    ...Array.from({ length: n }, (_, i) => {
      const c = VIVOS[Math.floor(hash(i, j, s) * 8)];
      const x = x0 + (i + 0.5) * paso;
      const alto = 19 + 4 * hash(i, j, s + 1);
      const tipo = Math.floor(hash(i, j, s + 2) * 3);
      return [
        { d: ball(x, y - alto * 2 + 20, 3.4, 1.7), color: claro(c, 0.4), tall: 9, bevel: 0.6, skin: 0.2 },
        { d: box(x, y + 20 - alto, 3.7, alto, 1.6), color: (px, py) => (tipo === 1 && Math.sin(py * 1.3) > 0.3) || (tipo === 2 && Math.sin((px + py) * 1.1) > 0.4) ? claro(c, 0.5) : hex(c), h: (px) => 3 + 5 * Math.sqrt(Math.max(0, 1 - ((px - x) / 3.8) ** 2)), skin: 0.5, cast: 2 },
      ];
    }).flat(),
    { d: box((x0 + x1) / 2, y + 21.6, (x1 - x0) / 2 + 1, 1.8, 0.5), color: tono('#b07a46', '#8a5a30', s + 5, 6), tall: 10, bevel: 1, skin: 0.4, cast: 4 },
  ]);
};
const [GX0, GX1] = [X(0) - T / 2, X(COLS - 1) + T / 2];
const [GY0, GY1] = [Y(0) - T / 2, Y(ROWS - 1) + T / 2];
const fondo = () => model(W, H, [
  ...puestos.flatMap((g, i) => (esProbador(g) ? probador(g) : puesto(g, i))),
  // La pared baja que rodea la galería.
  { d: join(0, box((GX0 + GX1) / 2, GY0 - 2.6, (GX1 - GX0) / 2 + 5, 2.4, 1), box((GX0 + GX1) / 2, GY1 + 1.6, (GX1 - GX0) / 2 + 5, 1.8, 1), box(GX0 - 2.8, (GY0 + GY1) / 2, 2.2, (GY1 - GY0) / 2 + 2, 1), box(GX1 + 2.8, (GY0 + GY1) / 2, 2.2, (GY1 - GY0) / 2 + 2, 1)), color: tono('#c9b8dc', '#a894c4', 12490), tall: 9, bevel: 1.6, skin: 0.5, cast: 4 },
  ...estantes(3, GX0 - 7, 12500), ...estantes(GX1 + 7, W - 3, 12520),
  // El piso en damero.
  { d: within((x, y) => Math.min(x - GX0, GX1 - x, y - GY0, GY1 - y), [GX0, GY0, GX1, GY1]), color: (x, y) => { const k = (Math.floor((x - GX0) / (T / 2)) + Math.floor((y - GY0) / (T / 2))) % 2; return mixColor(hex(k ? '#6f6a94' : '#5f5a84'), hex('#8a84ac'), 0.3 * clamp(0.5 + fbm(x, y, 16, 3, 12491))); }, h: (x, y) => (Math.min((((x - GX0) % (T / 2)) + T / 2) % (T / 2), (((y - GY0) % (T / 2)) + T / 2) % (T / 2)) < 0.4 ? 0.5 : 0.9), skin: 0.4, shine: 0.25 },
  { d: box(W / 2, H / 2, W, H, 0), color: tono('#3f3560', '#342c52', 12493, 24), h: () => 0.4, skin: 0.8 },
], { seed: 12400 });

// ---------------------------------------------------------------- lo suelto
const boton = (color, nacar = false) => () => model(13, 13, [
  { d: join(0, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ball(6.5 + a * 1.1, 6.5 + b * 1.1, 0.62))), color: mixColor(hex(color), hex('#1a1424'), 0.7), tall: 5.6, bevel: 0.2, skin: 0 },
  { d: ball(6.5, 6.5, 2.7), color: nacar ? (x, y) => mixColor(hex('#ffffff'), hex(x > y ? '#ffd0ec' : '#c8f0ff'), 0.5) : hex(color), tall: 4.6, bevel: 0.6, skin: 0.1, shine: 0.6 },
  { d: ball(6.5, 6.5, nacar ? 4.8 : 4), color: nacar ? hex('#fff6fb') : claro(color, 0.3), tall: 5, bevel: 1, skin: 0.1, shine: 0.8, cast: 1.6 },
], { seed: 12540 });
const percha = () => model(26, 22, [
  { d: join(0, stick(13, 9, 13, 6, 0.9), ...Array.from({ length: 7 }, (_, i) => { const g = (k) => [13 + 2.6 * Math.cos(1.57 - k * 0.62) , 3.8 - 2.6 * Math.sin(1.57 - k * 0.62) + 0]; return stick(...g(i), ...g(i + 1), 0.9); })), color: hex('#fff0b0'), tall: 7, bevel: 0.7, shine: 0.8, skin: 0 },
  { d: join(0.6, stick(13, 9, 3.4, 16, 1.7), stick(13, 9, 22.6, 16, 1.7), stick(3.4, 16.4, 22.6, 16.4, 1.3)), color: hex('#ffc52e'), tall: 6, bevel: 1.4, shine: 0.9, skin: 0.1, cast: 2 },
], { seed: 12550 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

const parado = (list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })]));
const origin = { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h };
await generar({
  script: import.meta.url,
  carpeta: 'maniquies',
  recortar: true,
  pieces: { fondo },
  atlases: { yo: parado(PIBE), maniquies: parado(FIGURAS), cosas: { boton0: boton('#ff6a5a'), boton1: boton('#5fb0f0'), boton2: boton('#ffd23f'), boton3: boton('#6fd08a'), nacar: boton('#f0e0ec', true), percha, corazon, estrella } },
  meta: { yo: { origin }, maniquies: { origin } },
});
