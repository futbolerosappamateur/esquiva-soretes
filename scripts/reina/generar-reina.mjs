// Los dibujos de la pelea final, de plastilina → public/assets/reina (npm run reina).
//
//   npm run reina                    todo
//   npm run reina -- cosas           sólo ese atlas, o el piso
//   npm run reina -- --rapido        una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly } from '../plastilina/formas.mjs';
import { clamp, hash, hex, knead, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { palomita, REINA, YO_CUADROS } from './figuras.mjs';

/** El piso de la plaza: el pasto del fondo, el cordón y las baldosas con sus ruedas claras. Desde y = 158. */
const PISO = { w: 480, h: 112, pasto: 9, cordon: 14 };
const piso = () =>
  clayOf(PISO.w, PISO.h).render((x, y) => {
    const mud = 0.3 * knead(x, y * 2, 9803, 1);
    if (y < PISO.pasto) return { h: 0.8 + mud + 0.5 * noise(x / 1.4, y / 1.8, 9805), color: mixColor(hex('#6fb84f'), hex('#4f9a44'), clamp(0.5 + noise(x / 9, y / 4, 9807))), shine: 0.05 };
    if (y < PISO.cordon) {
      const seam = smooth(0.8, 0.1, Math.min(x % 30, 30 - (x % 30)));
      return { h: 1.5 * smooth(PISO.cordon, PISO.cordon - 1.4, y) + mud - 0.6 * seam, color: mixColor(hex('#f4efe6'), hex('#b8b0b4'), 0.6 * seam + 0.5 * smooth(PISO.cordon - 1.6, PISO.cordon, y)), shine: 0.1 };
    }
    // De frente al Obelisco, las baldosas se agrandan al acercarse.
    const v = y - PISO.cordon;
    const row = Math.sqrt(v * 1.5 + 4) * 1.32;
    const wide = 20 + v * 0.13;
    const u = (x - PISO.w / 2) / wide + (Math.floor(row) % 2) * 0.5;
    const [fu, fr] = [Math.abs(u - Math.round(u)) * wide, Math.abs(row - Math.round(row)) * 7];
    const joint = smooth(0.9, 0.15, Math.min(fu, fr));
    const tone = hash(Math.round(u + 0.5), Math.floor(row), 9811) - 0.5;
    const wheel = Math.hypot((x - PISO.w / 2) / 2.3, y - 60);
    const band = Math.max(smooth(3, 1.6, Math.abs(wheel - 42)), smooth(2.4, 1.2, Math.abs(wheel - 26)));
    const base = mixColor(mixColor(hex('#cfd0de'), hex('#b4b8cf'), 0.5 + tone * 0.9), hex('#f3dcae'), 0.75 * band);
    return { h: mud - 0.6 * joint + 0.12 * noise(x / 1.6, y / 1.6, 9813), color: mixColor(base, hex('#7f82a2'), 0.6 * joint), shade: 0.86 + 0.14 * smooth(0, 14, v), shine: 0.07 };
  });

/** El Obelisco: dos caras (una a la luz), la punta, la puertita y las ventanas de arriba. */
const obelisco = () => {
  const cara = { tall: 3, bevel: 1.2, skin: 0.8 };
  return model(64, 158, [
    { d: box(27, 25.6, 1.5, 2.1, 0.5), color: hex('#6d6a86'), tall: 3.2, bevel: 0.4 },
    { d: box(36.6, 25.6, 1.1, 2, 0.4), color: hex('#5c5878'), tall: 3.2, bevel: 0.4 },
    { d: box(27.6, 139, 3, 5, 0.8), color: hex('#7c6f8a'), tall: 3.4, bevel: 0.6 },
    { d: poly([[33, 3.4], [23.4, 18], [33, 19]], 0.4), color: hex('#ffffff'), ...cara },
    { d: poly([[33, 3.4], [33, 19], [40, 18]], 0.4), color: hex('#d2cfe0'), ...cara },
    { d: poly([[23, 19], [33, 20], [33, 146], [17.6, 145]], 0.5), color: (x, y) => mixColor(hex('#fbf7ee'), hex('#e6dfe2'), clamp(0.5 + noise(x / 5, y / 16, 9821))), ...cara },
    { d: poly([[33, 20], [40.4, 19], [46, 145], [33, 146]], 0.5), color: hex('#c9c5da'), ...cara },
    { d: box(32, 149, 21, 4.4, 1.2), color: hex('#ece6e4'), tall: 5, bevel: 1.4, cast: 2 },
    { d: box(32, 153.6, 27, 3.6, 1.2), color: hex('#d8d2da'), tall: 6, bevel: 1.4, cast: 2 },
  ], { seed: 9820 });
};

const BOMBUCHAS = ['#ff5a7a', '#3fb6f0', '#ffd23f'];
const bombucha = (c) => () =>
  model(16, 20, [
    { d: ball(6, 9, 1.8, 2.6), color: hex('#ffffff'), tall: 5.4, bevel: 1.2, shine: 0.8, skin: 0.1, cast: 0 },
    { d: join(1.4, ball(8, 11.6, 6.4, 6.8), ball(8, 5.6, 2.4, 2.6)), color: hex(c), tall: 4.4, bevel: 5, shine: 0.9, skin: 0.3, cast: 1.4 },
    { d: join(0.6, box(8, 3.4, 1.2, 1, 0.4), ball(8, 1.9, 2.4, 1)), color: mixColor(hex(c), hex('#3a2038'), 0.2), tall: 3, bevel: 0.8 },
  ], { seed: 9830 });

const salpicado = (n, r, seed) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + hash(i, 1, seed);
  const k = r * (0.7 + 0.4 * hash(i, 2, seed));
  return [Math.cos(a) * k, Math.sin(a) * k, 1.6 + 1.6 * hash(i, 3, seed)];
});
/** Lo que tira la Reina (blanco verdoso, de paloma), cayendo y ya en el piso. */
const pegote = () =>
  model(16, 24, [
    { d: ball(6.4, 15, 1.4, 2.2), color: hex('#ffffff'), tall: 5, bevel: 1, shine: 0.8, cast: 0 },
    { d: ball(9.6, 18.4, 2.2, 1.7), color: hex('#a9c486'), tall: 4.8, bevel: 1.2, shine: 0.5, cast: 0 },
    { d: join(4, ball(8, 16, 6.2, 6.4), ball(8.4, 7, 2, 5)), color: hex('#f4f7ea'), tall: 4.4, bevel: 4.6, shine: 0.7, skin: 0.6, cast: 1.4 },
  ], { seed: 9840 });
const charco = (seed) => () =>
  model(44, 28, [
    { d: join(1, ball(19, 13, 5, 2.8), ball(26, 16, 3, 1.8)), color: hex('#a9c486'), tall: 2.4, bevel: 1.2, shine: 0.6, cast: 0 },
    { d: join(2.6, ball(22, 14, 13, 7.4), ...salpicado(9, 15, seed).map(([x, y, r]) => ball(22 + x, 14 + y * 0.6, r * 1.35, r))), color: hex('#f4f7ea'), tall: 1.7, bevel: 1.8, shine: 0.75, skin: 0.5, cast: 0.8 },
  ], { seed });
const agua = (r, seed) => () =>
  model(52, 52, [
    { d: join(0.4, ...salpicado(12, r, seed).map(([x, y, k]) => ball(26 + x, 26 + y, k))), color: hex('#7fdcff'), tall: 3, bevel: 1.6, shine: 1, skin: 0.1, cast: 0 },
    { d: join(2, ball(26, 26, r * 0.45, r * 0.4), ...salpicado(7, r * 0.55, seed + 1).map(([x, y, k]) => ball(26 + x, 26 + y, k * 1.2))), color: hex('#c9f2ff'), tall: 3.4, bevel: 2.4, shine: 1, skin: 0.2, cast: 0 },
  ], { seed });

const cinco = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3);
const estrella = () => model(12, 12, [{ d: cinco(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9860 });
const marca = () => model(34, 16, [{ d: cut(ball(17, 8, 15.4, 6.6), ball(17, 8, 13.2, 5)), color: hex('#fff27a'), tall: 0.8, bevel: 0.8, skin: 0.2, cast: 0 }], { seed: 9861 });
const corazon = () => model(16, 15, [{ d: ball(5, 4.6, 1.5, 1.1), color: hex('#ffd0d8'), tall: 5, bevel: 0.9, shine: 0.8, cast: 0 }, { d: join(1, ball(5.1, 5.4, 3.9, 3.8), ball(10.9, 5.4, 3.9, 3.8), poly([[1.8, 7], [14.2, 7], [8, 13.8]], 0.8)), color: hex('#ff4a5a'), tall: 4, bevel: 3, shine: 0.6, cast: 1 }], { seed: 9865 });
/** Dónde va a caer, y por dónde pasa: rojos, para que avisen. */
const blanco = () => model(42, 26, [{ d: join(0, cut(ball(21, 13, 19, 11.6), ball(21, 13, 16, 9.4)), ball(21, 13, 4.4, 2.6)), color: hex('#ff4a5a'), tall: 0.9, bevel: 0.8, skin: 0.2, shine: 0.3, cast: 0 }], { seed: 9862 });
const flecha = () => model(26, 18, [{ d: join(0, poly([[3, 3], [9, 3], [15, 9], [9, 15], [3, 15], [9, 9]], 0.6), poly([[12, 3], [18, 3], [24, 9], [18, 15], [12, 15], [18, 9]], 0.6)), color: hex('#ff4a5a'), tall: 1.4, bevel: 1, skin: 0.2, shine: 0.4, cast: 0.6 }], { seed: 9863 });
const corona = () =>
  model(20, 14, [
    ...[[3, 4.4], [10, 2.6], [17, 4.4]].map(([x, y], i) => ({ d: ball(x, y, 1.6), color: hex(i === 1 ? '#e23c50' : '#ffffff'), tall: 3, bevel: 1.2, shine: 0.6 })),
    { d: poly([[3, 5], [6.6, 8.4], [10, 3.4], [13.4, 8.4], [17, 5], [15.8, 12.4], [4.2, 12.4]], 0.6), color: hex('#ffc928'), tall: 2.6, bevel: 1.2, shine: 0.7 },
  ], { seed: 9864 });

const [RW, RH, RG] = [128, 104, 94];
const [YW, YH] = [58, 62];
const apoyo = (g, h) => ({ origin: { x: 0.5, y: g / h } });
await generar({
  script: import.meta.url,
  carpeta: 'reina',
  recortar: true,
  pieces: { piso },
  atlases: {
    reina: Object.fromEntries(Object.entries(REINA).map(([n, make]) => [n, () => sculpt(RW, RH, make(), { ground: RG, cx: RW / 2, tilt: 0.12 })])),
    yo: Object.fromEntries(Object.entries(YO_CUADROS).map(([n, make]) => [n, () => sculpt(YW, YH, make(), { ground: YH - 5, cx: YW / 2 })])),
    cosas: {
      obelisco,
      ...Object.fromEntries(BOMBUCHAS.map((c, i) => [`bombucha${i}`, bombucha(c)])),
      pegote, charco0: charco(9841), charco1: charco(9845), agua0: agua(12, 9850), agua1: agua(21, 9854),
      ...Object.fromEntries([0.7, 0.1, -0.5].map((up, i) => [`palomita${i}`, () => sculpt(44, 36, palomita(up), { ground: 30, cx: 22, tilt: 0.2 })])),
      estrella, corazon, marca, blanco, flecha, corona,
    },
  },
  meta: { reina: apoyo(RG, RH), yo: apoyo(YH - 5, YH) },
});
