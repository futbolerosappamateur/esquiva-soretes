// Los dibujos del partido de bochas, de plastilina → public/assets/bochas (npm run bochas).
//
//   npm run bochas                    todo
//   npm run bochas -- cosas           sólo ese atlas (yo, roque, cosas) o la cancha
//   npm run bochas -- --rapido        una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { bocha, COLORES, CUADRO, GENTE } from './figuras.mjs';

// ================================================================== la cancha

/** De arriba para abajo: la pared del club, las baldosas, el tablón, el polvo de ladrillo, el otro tablón y el pasto (u). */
const Y = { zocalo: 70, piso: 84, tabla: 101, cancha: 107, fin: 213, pasto: 220, alto: 270 };
/** Los costados de la cancha, y las líneas de tiza. */
const X = { izq: 13, der: 467, tiro: 74, medio: 240, ancho: 480 };

const cancha = () =>
  clayOf(X.ancho, Y.alto).render((x, y) => {
    const mud = 0.3 * knead(x, y, 9903, 1);
    if (y < Y.piso) {
      // Revoque crema, con el zócalo verde del club.
      if (y >= Y.zocalo) return { h: 1 + mud, color: mixColor(hex('#2f9a62'), hex('#24804f'), smooth(Y.zocalo, Y.piso, y)), shine: 0.25 };
      const spot = clamp(0.5 + fbm(x, y, 60, 3, 9905));
      const rim = smooth(3, 1.4, Math.abs(y - Y.zocalo + 1));
      return { h: mud + 1.4 * rim, color: mixColor(mixColor(hex('#ffeec2'), hex('#f3d795'), spot), hex('#ffffff'), 0.7 * rim), shade: lerp(0.86, 1, smooth(0, 40, y)), shine: 0.08 };
    }
    if (y < Y.tabla) {
      const v = y - Y.piso;
      const joint = smooth(0.8, 0.1, Math.min(x % 17, 17 - (x % 17), Math.min(v % 8.5, 8.5 - (v % 8.5)) * 1.5));
      const dark = (Math.floor(x / 17) + Math.floor(v / 8.5)) % 2;
      return { h: mud - 0.6 * joint, color: mixColor(hex(dark ? '#e9a19a' : '#fbeedd'), hex('#a08c98'), 0.45 * joint), shade: lerp(0.68, 1, smooth(0, 7, v)), shine: 0.2 };
    }
    if (y >= Y.pasto) {
      const blade = noise(x / 1.5, y / 3.4, 9911);
      const patch = clamp(0.5 + fbm(x, y, 44, 3, 9913));
      return { h: mud + 0.8 * blade, color: mixColor(mixColor(hex('#7cc653'), hex('#5aa944'), patch), hex('#a9dd68'), 0.4 * clamp(blade)), shade: lerp(0.72, 1, smooth(0, 6, y - Y.pasto)), shine: 0.06 };
    }
    const side = x < X.izq || x > X.der;
    if (side || y < Y.cancha || y >= Y.fin) {
      // Los tablones, celestes y gastados.
      const d = side ? Math.min(x < X.izq ? X.izq - x : x - X.der, 7) : y < Y.cancha ? Math.min(y - Y.tabla, Y.cancha - y) : Math.min(y - Y.fin, Y.pasto - y);
      const seam = side ? smooth(0.7, 0.1, Math.min(y % 53, 53 - (y % 53))) : smooth(0.7, 0.1, Math.min(x % 96, 96 - (x % 96)));
      const grain = side ? noise(x, y / 14, 9921) : noise(x / 14, y, 9923);
      return { h: 2.4 * smooth(0, 1.6, d) + mud - 0.8 * seam, color: mixColor(mixColor(hex('#6fbbe0'), hex('#4c97c4'), clamp(0.5 + 0.6 * grain)), hex('#2f5f86'), 0.6 * seam), shine: 0.22 };
    }
    // El polvo de ladrillo, alisado con la rastra.
    const v = y - Y.cancha;
    const comb = 0.12 * Math.sin(v * 2.1 + 0.6 * noise(x / 40, v / 9, 9931));
    const base = mixColor(hex('#f0956a'), hex('#de7d55'), clamp(0.5 + fbm(x, y * 1.6, 62, 3, 9933)));
    const grain = 0.12 * noise(x / 1.4, y / 1.4, 9935);
    const tone = mixColor(base, hex('#ffb98f'), 0.3 * smooth(0.55, 0.9, hash(Math.floor(x * 1.3), Math.floor(y * 1.3), 9937)));
    const chalk = Math.max(smooth(1.1, 0.5, Math.abs(x - X.tiro)), 0.75 * smooth(0.9, 0.4, Math.abs(x - X.medio))) * clamp(0.75 + 0.6 * noise(x, y / 2, 9939));
    const edge = Math.min(smooth(0, 7, v), smooth(0, 4, Y.fin - y) * 0.3 + 0.7, smooth(0, 5, x - X.izq) * 0.3 + 0.7);
    return { h: 0.7 * mud + comb + grain + 0.3 * chalk, color: mixColor(tone, hex('#fff8ec'), chalk), shade: lerp(0.74, 1, edge), shine: 0.04 };
  });

// ================================================================== lo del club

/** El cartel (el nombre lo escribe el juego encima). */
const cartel = () => model(214, 24, [
  ...[8, 206].map((x) => ({ d: ball(x, 12, 1.7), color: hex('#ffd66b'), tall: 5, bevel: 1.2, shine: 0.7 })),
  { d: box(107, 12, 98, 7.4, 2), color: hex('#1f6f46'), tall: 2.4, bevel: 1.2, shine: 0.25, cast: 0 },
  { d: box(107, 12, 103, 10, 3), color: hex('#fff4d8'), tall: 3, bevel: 1.8, shine: 0.3, cast: 2.4 },
], { seed: 9950 });
/** La ventana del bufet, con sus botellas y sus copas. */
const ventana = () => model(66, 44, [
  { d: box(33, 41, 31, 2.2, 0.8), color: hex('#ffffff'), tall: 3, bevel: 1.4, cast: 2 },
  ...[[12, '#3fa86a'], [18.6, '#e8b23a'], [48, '#e2574c'], [54.6, '#3fa86a']].map(([x, c]) => ({ d: join(0.8, box(x, 31, 2.3, 6.4, 1), box(x, 22.4, 0.9, 3.4, 0.5)), color: hex(c), tall: 2.4, bevel: 1.6, shine: 0.8, cast: 1 })),
  ...[30, 38].map((x) => ({ d: join(0.4, poly([[x - 4, 18], [x + 4, 18], [x + 1.6, 27], [x - 1.6, 27]], 0.6), stick(x, 27, x, 33, 0.9), box(x, 35, 3, 1.6, 0.4)), color: hex('#ffcf3a'), tall: 3, bevel: 1.4, shine: 0.8, cast: 1 })),
  { d: cut(box(33, 21, 31, 19, 1.6), box(33, 21, 27.6, 16, 0.8)), color: hex('#2f9a62'), tall: 2.6, bevel: 1.4, cast: 1.4 },
  { d: box(33, 21, 29, 17, 0.8), color: (x, y) => mixColor(hex('#ffe9a8'), hex('#f2b45a'), smooth(4, 38, y)), h: () => -0.4, shine: 0.3, skin: 0.3 },
], { seed: 9960 });
/** La parra, que cuelga de arriba con sus uvas. */
const parra = (seed) => () => {
  const hojas = Array.from({ length: 13 }, (_, i) => {
    const [x, y] = [7 + i * 7.2, 7 + 5 * hash(i, 1, seed)];
    return { d: join(1, ball(x, y, 4.6, 3.8), ball(x - 3, y + 2.6, 2.6), ball(x + 3, y + 2.6, 2.6)), color: mixColor(hex('#6fc04e'), hex('#3f9a44'), hash(i, 2, seed)), tall: 3 + hash(i, 3, seed), bevel: 2, skin: 0.6, cast: 1.6 };
  });
  const uvas = [22, 66].flatMap((x, k) => [[-2.6, 0], [0, 0], [2.6, 0], [-1.4, 2.6], [1.4, 2.6], [0, 5]].map(([dx, dy]) => ({ d: ball(x + dx + 4 * hash(k, 5, seed), 14 + dy, 1.7), color: hex('#8a4fc0'), tall: 5, bevel: 1.5, shine: 0.7, cast: 0.8 })));
  return model(100, 26, [...uvas, ...hojas, { d: stick(0, 5, 100, 5, 1.2), color: hex('#b58a5a'), tall: 1.6, bevel: 1 }], { seed });
};
const banco = () => model(66, 20, [
  { d: box(33, 5, 30, 2.6, 1.2), color: hex('#ffffff'), tall: 3, bevel: 1.6, cast: 2 },
  ...[10, 56].map((x) => ({ d: box(x, 12, 2.4, 6.4, 1), color: hex('#c9ced8'), tall: 2.4, bevel: 1.4, cast: 1.4 })),
], { seed: 9980 });

const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9990 });

const rodando = (colores, i, barro) => () => sculpt(20, 19, [bocha(6.6, colores, i, barro)], { ground: 15.6, cx: 10, tilt: 0.3 });
const SEIS = [0, 1, 2, 3, 4, 5];
await generar({
  script: import.meta.url,
  carpeta: 'bochas',
  recortar: true,
  pieces: { cancha },
  atlases: {
    ...Object.fromEntries(Object.entries(GENTE).map(([n, frames]) => [n, Object.fromEntries(Object.entries(frames).map(([f, make]) => [f, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })]))])),
    cosas: {
      ...Object.fromEntries(Object.entries(COLORES).flatMap(([n, c]) => SEIS.flatMap((i) => [[`${n}${i}`, rodando(c, i, false)], [`${n}-barro${i}`, rodando(c, i, true)]]))),
      bochin: () => sculpt(13, 13, [bocha(3.8, ['#ffffff', '#ffffff'])], { ground: 9.8, cx: 6.5, tilt: 0.3 }),
      cartel, ventana, parra0: parra(9971), parra1: parra(9975), banco, estrella,
    },
  },
  meta: Object.fromEntries(Object.keys(GENTE).map((n) => [n, { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } }])),
});
