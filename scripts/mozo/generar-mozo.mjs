// Los dibujos del mozo que cruza Corrientes, de plastilina → public/assets/mozo (npm run mozo).
//
//   npm run mozo                    todo
//   npm run mozo -- cosas           sólo ese atlas (yo, cosas) o la avenida
//   npm run mozo -- --rapido        una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { CUADROS, mano } from './figuras.mjs';

// ================================================================== la avenida

const ANCHO = 480;
const ALTO = 224;
/** Desde la línea de las casas: la vereda del teatro, la avenida y la del bar (igual que en mozoTuning.ts). */
const VEREDA = 31;
const CORDON = 5;
const CALLE = [36, 164];
const SENDA = [126, 374];

/** Baldosas de vainillas, como las del centro. */
const baldosas = (x, y, mud) => {
  const [ex, ey] = [Math.min(x % 16, 16 - (x % 16)), Math.min(y % 8, 8 - (y % 8)) * 1.5];
  const joint = smooth(0.8, 0.1, Math.min(ex, ey));
  const tone = hash(Math.floor(x / 16), Math.floor(y / 8), 9105) - 0.5;
  const raya = 0.25 * Math.cos((x % 16) * 1.57);
  return { h: mud - 0.7 * joint + raya * 0.4, color: mixColor(mixColor(hex('#dcd3c6'), hex('#c6bbb0'), 0.5 + tone * 0.6), hex('#8d8488'), 0.55 * joint) };
};
/** Corrientes con su senda peatonal, de cordón a cordón. */
const avenida = () =>
  clayOf(ANCHO, ALTO).render((x, y) => {
    const mud = 0.3 * knead(x, y * 2, 9103, 1, ANCHO);
    if (y < VEREDA) return { ...baldosas(x, y, mud), shade: lerp(0.66, 1, smooth(0, 12, y)), shine: 0.05 };
    if (y > CALLE[1] + CORDON) return { ...baldosas(x, y - 1, mud), shine: 0.05 };
    if (y < CALLE[0] || y > CALLE[1]) {
      const seam = smooth(0.8, 0.1, Math.min(x % 32, 32 - (x % 32)));
      const v = y < CALLE[0] ? y - VEREDA : y - CALLE[1];
      // Los cordones, pintados de amarillo a los costados de la senda.
      const rampa = x > SENDA[0] && x < SENDA[1];
      return { h: 1.5 * smooth(0, 0.8, v) * smooth(CORDON, CORDON - 1.4, v) + mud - 0.6 * seam, color: mixColor(rampa ? hex('#d8d0c6') : hex('#efc244'), hex('#8d8488'), 0.45 * seam), shine: 0.1 };
    }
    const asfalto = mixColor(hex('#6f6b7a'), hex('#615d6c'), clamp(0.5 + fbm(x, y * 2, 50, 3, 9111, ANCHO)));
    const borde = 0.35 * noise(x / 2, y / 2, 9113);
    // La senda: bastones anchos a lo largo del paso de la gente.
    const u = (x - SENDA[0]) % 24;
    const dentro = x > SENDA[0] && x < SENDA[0] + 24 * 10 && y > CALLE[0] + 4 && y < CALLE[1] - 4;
    const baston = dentro ? Math.min(u, 14 - u, y - CALLE[0] - 4, CALLE[1] - 4 - y) + borde : -1;
    // La línea de frenado y las que separan los carriles.
    const freno = Math.min(x - 112, 118 - x, y - CALLE[0] - 3, CALLE[1] - 3 - y) + borde;
    const k = Math.round((y - CALLE[0]) / 32);
    const carril = k > 0 && k < 4 && (x < 104 || x > 384) ? Math.min(1.3 - Math.abs(y - CALLE[0] - k * 32), 9 - Math.abs((x % 34) - 17)) + borde * 0.5 : -1;
    const blanco = smooth(0, 0.7, Math.max(baston, freno, carril));
    const gasto = 0.24 * clamp(0.5 + 1.4 * fbm(x, y, 14, 3, 9117, ANCHO));
    return { h: mud + 0.5 * blanco + 0.12 * noise(x * 1.4, y * 1.4, 9119), color: mixColor(asfalto, hex('#f4f0e6'), blanco * (1 - gasto)), shade: lerp(0.78, 1, smooth(CALLE[0], CALLE[0] + 9, y)), shine: 0.1 };
  });

// ================================================================== lo que lleva la bandeja

const LOZA = hex('#fbf6ea');
const plato = (w, y, x = 10) => ({ d: box(x, y, w, 0.9, 0.9), color: LOZA, tall: 4, bevel: 0.9, shine: 0.4, skin: 0.2 });
/** Todo mide 20 de ancho y apoya abajo de todo; el juego sabe cuánto sube cada uno (ALTURAS, en MozoScene). */
const cosa = (h, seed, shapes) => () => model(20, h, shapes, { seed });
const COSAS = {
  // Un café con leche en su plato.
  cosa0: cosa(9, 9201, [
    { d: ball(10, 1.9, 4.2, 0.8), color: hex('#7a4a2c'), tall: 5, bevel: 0.5, shine: 0.4, skin: 0.1 },
    { d: poly([[5.6, 2.2], [14.4, 2.2], [12.6, 6.4], [7.4, 6.4]], 0.9), color: LOZA, tall: 4.4, bevel: 2, shine: 0.45, skin: 0.2 },
    { d: join(0, stick(15, 3, 17, 3.6, 0.7), stick(17, 3.6, 14.4, 5.6, 0.7)), color: LOZA, tall: 3, bevel: 0.6 },
    plato(8.4, 8),
  ]),
  // Medialunas.
  cosa1: cosa(8, 9202, [
    ...[[5.4, 0], [14.2, 1]].map(([x, i]) => ({ d: join(1, ball(x - 2.4, 5, 1.9, 1.4), ball(x, 3.7, 2.4, 2.2), ball(x + 2.4, 5, 1.9, 1.4)), color: (px) => mixColor(hex('#e8a24a'), hex('#b9702a'), 0.5 + 0.5 * Math.sin(px * 2.6 + i)), tall: 4.8, bevel: 1.8, shine: 0.45 })),
    plato(8.8, 7),
  ]),
  // Un tostado de jamón y queso.
  cosa2: cosa(8.5, 9203, [
    ...[[5.9, '#e0a45a'], [4.8, '#ffd23f'], [4, '#f09aa4'], [2.6, '#d9944a']].map(([y, c], i) => ({ d: box(10, y, 6.6 - (i === 3 ? 0.5 : 0), i === 0 || i === 3 ? 0.95 : 0.6, 0.6), color: hex(c), tall: 4 + (i === 2 ? 0.4 : 0), bevel: 0.8, shine: 0.2 })),
    { d: ball(10, 1.2, 0.9), color: hex('#6fae4a'), tall: 5, bevel: 0.7, shine: 0.5 },
    plato(8.4, 7.6),
  ]),
  // Un flan con dulce de leche: más clarito que un sorete, y con su cereza.
  cosa3: cosa(10, 9204, [
    { d: ball(10, 1.4, 1.2), color: hex('#e8364a'), tall: 5.4, bevel: 1, shine: 0.7 },
    { d: join(0.6, box(10, 3.2, 4.6, 0.9, 0.9), ball(6.6, 4.6, 0.9, 1.4), ball(12.6, 4.8, 0.9, 1.6)), color: hex('#d98a3a'), tall: 5, bevel: 0.9, shine: 0.6 },
    { d: poly([[6.2, 3.6], [13.8, 3.6], [15, 7.4], [5, 7.4]], 0.8), color: hex('#ffdf8a'), tall: 4.4, bevel: 1.8, shine: 0.4 },
    plato(8.4, 9),
  ]),
  // Un vaso petiso de naranjada, con su posavasos.
  cosa4: cosa(10, 9205, [
    { d: ball(14, 2.2, 2.1), color: hex('#ffb12e'), tall: 5, bevel: 1, shine: 0.5 },
    { d: poly([[6, 2.4], [14, 2.4], [13, 7.6], [7, 7.6]], 0.7), color: (x, y) => mixColor(hex('#ff9a2e'), hex('#d6eef6'), smooth(3.8, 3, y)), tall: 4, bevel: 1.8, shine: 0.9, skin: 0.1 },
    { d: box(10, 9.1, 7.6, 0.8, 0.8), color: hex('#3fa7a0'), tall: 3.6, bevel: 0.8 },
  ]),
};
const bandeja = () => model(30, 6, [
  { d: ball(15, 1.7, 13.6, 1.3), color: mixColor(hex('#c3c9d4'), hex('#ffffff'), 0.35), tall: 3.6, bevel: 0.8, shine: 0.9, skin: 0.1 },
  { d: ball(15, 2.6, 14.6, 2.5), color: hex('#aab2c0'), tall: 3, bevel: 1.4, shine: 0.8, skin: 0.1 },
], { seed: 9210 });

// ================================================================== el bar

/** La barra, del lado de la calle: el mármol, la cafetera, la campana de medialunas y los banderines. */
const barra = () => {
  const [w, h] = [170, 66];
  const y0 = 32;
  return model(w, h, [
    // La cafetera.
    ...[25, 32.4, 39.6, 47].map((x, i) => ({ d: poly([[x - 2, 5.4], [x + 2, 5.4], [x + 1.4, 8.6], [x - 1.4, 8.6]], 0.8), color: i % 2 ? hex('#ffd23f') : LOZA, tall: 6, bevel: 1.4, shine: 0.5 })),
    { d: join(0.5, box(29, 21.6, 3, 1.4, 0.6), box(43, 21.6, 3, 1.4, 0.6), stick(29, 22, 29, 26, 0.8), stick(43, 22, 43, 26, 0.8)), color: hex('#2b2430'), tall: 8, bevel: 0.9, shine: 0.4 },
    { d: join(0, box(36, 14.4, 12, 1.8, 1.2)), color: hex('#ffd23f'), tall: 8, bevel: 0.9, shine: 0.6 },
    { d: box(36, 19, 17, 9.6, 3), color: hex('#d4384a'), tall: 5, bevel: 3, shine: 0.6, cast: 2 },
    { d: box(36, 29.6, 19, 2.6, 1), color: hex('#aab2c0'), tall: 6, bevel: 1.2, shine: 0.8 },
    // Las medialunas, bajo su campana.
    ...[128, 137, 146].map((x, i) => ({ d: join(1, ball(x - 2.6, 27, 2.2, 1.8), ball(x, 25.4 - (i % 2) * 2, 2.8, 2.6), ball(x + 2.6, 27, 2.2, 1.8)), color: (px) => mixColor(hex('#e8a24a'), hex('#b9702a'), 0.5 + 0.5 * Math.sin(px * 2.4)), tall: 5, bevel: 1.8, shine: 0.4 })),
    { d: ball(137, 10.4, 2), color: hex('#ffd23f'), tall: 6, bevel: 1.4, shine: 0.6 },
    { d: box(137, 30, 18, 1.6, 1), color: hex('#fbf6ea'), tall: 5.6, bevel: 1, shine: 0.4 },
    { d: poly([[121, 28], [122, 17], [130, 12.4], [144, 12.4], [152, 17], [153, 28]], 1), color: hex('#bfe0e6'), tall: 2, bevel: 3, shine: 1, skin: 0.1 },
    // El mármol y el frente de madera pintada.
    { d: box(85, y0 + 3, 82, 3.4, 1.8), color: (x, y) => mixColor(hex('#f4efe6'), hex('#c9c2c8'), 0.6 * smooth(0.62, 0.8, 0.5 + 0.5 * Math.sin(x * 0.12 + 3 * noise(x / 14, y / 5, 9220)))), tall: 7, bevel: 1.8, shine: 0.6, cast: 3 },
    { d: box(85, 47.6, 24, 7, 2), color: hex('#ffd23f'), tall: 5.2, bevel: 1.6, shine: 0.3 },
    ...[20, 47, 123, 150].map((x) => ({ d: box(x, 50, 10, 11, 1.4), color: hex('#2f8f86'), tall: 4.6, bevel: 1.6, shine: 0.25 })),
    { d: box(85, 51, 79, 14.6, 1.6), color: hex('#1f6f6a'), tall: 3.6, bevel: 2, skin: 0.5 },
  ], { seed: 9221 });
};
/** El globito del que espera su pedido, y la flecha de a dónde hay que ir. */
const globo = () => model(30, 27, [
  { d: join(0, box(14, 13.4, 4.2, 3.4, 1.4)), color: hex('#e8574a'), tall: 5, bevel: 1.6, shine: 0.5 },
  { d: join(0, stick(18, 12, 20.4, 13, 0.8), stick(20.4, 13, 18, 15.4, 0.8)), color: hex('#e8574a'), tall: 4.6, bevel: 0.7 },
  { d: box(14.4, 18.4, 7, 0.9, 0.8), color: hex('#8a7fa0'), tall: 4.4, bevel: 0.7 },
  ...[11.6, 15.6].map((x) => ({ d: join(0.4, stick(x, 8.4, x + 1.2, 6.6, 0.7), stick(x + 1.2, 6.6, x, 4.8, 0.7)), color: hex('#b9a6cc'), tall: 4.4, bevel: 0.6 })),
  { d: join(1.4, box(15, 12, 13.4, 10.4, 6), poly([[11, 21], [19, 21], [15, 25.6]], 0.6)), color: hex('#fffaf0'), tall: 3, bevel: 2, shine: 0.2 },
], { seed: 9230 });
const flecha = () => model(20, 20, [{ d: join(0.8, poly([[3, 10.4], [17, 10.4], [10, 18]], 1.2), box(10, 6, 3, 5, 1.2)), color: hex('#ffd23f'), tall: 4, bevel: 2.4, shine: 0.5, glow: 0.3 }], { seed: 9240 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9250 });
/** Lo que queda de un pocillo. */
const cacho = () => model(9, 9, [{ d: poly([[1.6, 2], [7, 1.4], [6, 7], [3.4, 5.6]], 0.8), color: LOZA, tall: 3, bevel: 1.2, shine: 0.4 }], { seed: 9260 });

const CUADRO = { w: 48, h: 60, suelo: 56, cx: 20 };
if (process.argv.includes('--mano')) console.log('mano', mano());
await generar({
  script: import.meta.url,
  carpeta: 'mozo',
  recortar: true,
  pieces: { avenida },
  atlases: {
    yo: Object.fromEntries(Object.entries(CUADROS).map(([n, make]) => [n, () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx })])),
    cosas: { ...COSAS, bandeja, barra, globo, flecha, estrella, cacho },
  },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } } },
});
