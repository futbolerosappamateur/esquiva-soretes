// Los dibujos del nivel del picado, de plastilina → public/assets/picado (npm run picado).
//
//   npm run picado                    todo
//   npm run picado -- cosas           sólo ese atlas, o el piso
//   npm run picado -- --rapido        una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { PIBES, pelota } from './pibes.mjs';

// ================================================================== el piso

const LARGO = 320;
const LAP = 2;
/** Desde las casas: la vereda, el cordón, la calle, el otro cordón y la otra vereda (u desde arriba). */
const CORTES = { vereda: 44, calle: 50, cordon: 172, enfrente: 178, alto: 214 };

/** La calle del pasaje: hormigón en paños, con sus juntas de brea. Se repite cada 320 u. */
const piso = () =>
  clayOf(LARGO + LAP, CORTES.alto).render((px, y) => {
    const x = px % LARGO;
    const mud = 0.3 * knead(x, y * 2, 9603, 1, LARGO);
    const { vereda, calle, cordon, enfrente } = CORTES;
    if (y < vereda || y >= enfrente) {
      // Vainillas amarillitas, como las de las casas bajas.
      const v = y < vereda ? y : y - enfrente;
      const [ex, ey] = [Math.min(x % 16, 16 - (x % 16)), Math.min(v % 9, 9 - (v % 9)) * 1.6];
      const joint = smooth(0.9, 0.1, Math.min(ex, ey));
      const rib = Math.abs(Math.sin((x * Math.PI) / 4));
      const tone = hash(Math.floor(x / 16), Math.floor(v / 9), 9605 + (y < vereda ? 0 : 7)) - 0.5;
      return { h: mud - 0.7 * joint + 0.18 * rib, color: mixColor(mixColor(hex('#ecdcb0'), hex('#d8c08c'), 0.5 + tone * 0.8), hex('#a08c78'), 0.5 * joint), shade: y < vereda ? lerp(0.66, 1, smooth(0, 12, y)) : 1, shine: 0.06 };
    }
    if (y < calle || y >= cordon) {
      const near = y >= cordon;
      const d = near ? y - cordon : y - vereda;
      const seam = smooth(0.8, 0.1, Math.min(x % 32, 32 - (x % 32)));
      const top = near ? smooth(1.4, 2.6, d) : smooth(3.6, 2.6, d);
      return { h: 1.6 * top + mud - 0.6 * seam, color: mixColor(hex('#a7a1a8'), hex('#e6e1d8'), top * (1 - 0.4 * seam)), shine: 0.08 };
    }
    const v = y - calle;
    const wide = 80;
    const [ex, ey] = [Math.min(x % wide, wide - (x % wide)), Math.abs(v - 61)];
    const tar = smooth(1.5, 0.5, Math.min(ex + 0.5 * noise(y / 5, 3, 9611), ey + 0.5 * noise(x / 5, 5, 9613, LARGO / 5)));
    const tone = hash(Math.floor(x / wide), v < 61 ? 0 : 1, 9615) - 0.5;
    const stain = clamp(0.5 + fbm(x, y * 2, 70, 3, 9617, LARGO));
    const grain = 0.1 * noise(x / 1.6, y / 1.6, 9619, LARGO / 1.6);
    const base = mixColor(mixColor(hex('#b9bac6'), hex('#a5a8ba'), 0.5 + tone * 0.9), hex('#8f92a8'), 0.4 * stain);
    return { h: mud + grain + 0.35 * tar, color: mixColor(base, hex('#5f6178'), 0.8 * tar), shade: lerp(0.8, 1, Math.min(smooth(0, 9, v), smooth(0, 7, 122 - v))), shine: 0.07 };
  });

// ================================================================== las cosas

const tiza = (color = '#ffffff') => ({ color: (x, y) => mixColor(hex(color), hex('#c4c8d8'), clamp(0.35 + 0.9 * noise(x / 1.3, y / 1.3, 9631))), tall: 0.5, bevel: 0.5, skin: 0.9, cast: 0 });
/** Dibujado en el piso, con tiza: el círculo del medio, la línea del arco y una rayuela. */
const circulo = () => model(104, 80, [{ d: cut(ball(52, 40, 48, 36), ball(52, 40, 46.2, 34.4)), ...tiza() }, { d: ball(52, 40, 2.6, 2), ...tiza() }], { seed: 9632 });
const linea = () => model(12, 76, [{ d: stick(6, 3, 6, 73, 0.95), ...tiza() }], { seed: 9633 });
const rayuela = () => {
  const cuadro = (x, y, c) => ({ d: cut(box(x, y, 6.6, 5.2, 0.8), box(x, y, 5.1, 3.8, 0.6)), ...tiza(c) });
  return model(100, 26, [cuadro(10, 13, '#e8699c'), cuadro(24, 13, '#f08a2c'), cuadro(38, 7.6, '#3fa860'), cuadro(38, 18.6, '#3f86d0'), cuadro(52, 13, '#e8699c'), cuadro(66, 7.6, '#f08a2c'), cuadro(66, 18.6, '#3fa860'), { d: cut(ball(83, 13, 10, 10), ball(83, 13, 8.5, 8.5)), ...tiza('#3f86d0') }], { seed: 9634 });
};

/** Una mochila parada en el piso, con su bolsillo y sus correas. */
const mochila = (a, b, detail) => () =>
  model(30, 34, [
    ...detail,
    { d: join(0.4, stick(9, 17.6, 21, 17.6, 0.5)), color: hex('#fff4dc'), tall: 3.6, bevel: 0.5, skin: 0.1 },
    { d: box(15, 23, 7.6, 6, 2.4), color: hex(b), tall: 3.4, bevel: 2.6, skin: 0.6, cast: 2 },
    { d: join(1, box(15, 9.4, 9, 3.6, 3)), color: hex(b), tall: 3, bevel: 2.4, skin: 0.6, cast: 1.6 },
    { d: box(15, 19, 11.4, 12.4, 5.4), color: hex(a), tall: 4, bevel: 5, skin: 0.8, cast: 2 },
    { d: cut(ball(15, 6, 4.6, 4.4), ball(15, 6, 3.2, 3)), color: hex(b), tall: 1.8, bevel: 1.2 },
    { d: join(0, stick(4, 12, 2.6, 26, 1.3), stick(26, 12, 27.4, 26, 1.3)), color: hex(b), tall: 1.6, bevel: 1.1 },
  ], { seed: 9640 });
const estrellita = (x, y, r, color) => ({ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3), color: hex(color), tall: 4, bevel: 0.8, skin: 0.2 });

/** La pelota rodando: cada cuadro, un sexto de vuelta más. */
const rodando = (i, barro) => () => sculpt(16, 15, [pelota(i, { barro })], { ground: 12.5, cx: 8, tilt: 0.3 });

/** Lo que espera en casa: la milanesa con papas fritas (el relojito del nivel). */
const plato = () =>
  model(30, 24, [
    { d: ball(11.4, 10.6, 6.4, 4), color: (x, y) => mixColor(hex('#f0b04a'), hex('#d98a2c'), clamp(0.5 + noise(x, y, 9651))), tall: 3, bevel: 2, skin: 1, cast: 1.4 },
    { d: ball(12, 9.6, 1.9, 1.3), color: hex('#ffe76a'), tall: 3.8, bevel: 0.9, shine: 0.4 },
    ...[[18.6, 8, 0.4], [20.6, 10, -0.5], [18.2, 12, 0.2], [22, 12.6, 0.7], [20, 13.6, -0.2]].map(([x, y, a]) => ({ d: stick(x - 2.6 * Math.cos(a), y - 2.2 * Math.sin(a), x + 2.6 * Math.cos(a), y + 2.2 * Math.sin(a), 0.95), color: hex('#ffd84a'), tall: 3, bevel: 0.8, skin: 0.4, cast: 1 })),
    { d: ball(15, 12, 13.6, 9), color: (x, y) => mixColor(hex('#ffffff'), hex('#8fc4e8'), smooth(0.72, 0.8, Math.hypot((x - 15) / 13.6, (y - 12) / 9)) * smooth(0.9, 0.84, Math.hypot((x - 15) / 13.6, (y - 12) / 9))), tall: 2, bevel: 1.8, shine: 0.5, skin: 0.2, cast: 1.4 },
  ], { seed: 9650 });

const estrella = () => model(12, 12, [estrellita(6, 6.3, 5.4, '#ffd23f')], { seed: 9660 });
/** La marca de quien se maneja, en el piso. */
const marca = () => model(34, 16, [{ d: cut(ball(17, 8, 15.4, 6.6), ball(17, 8, 13.2, 5)), color: hex('#fff27a'), tall: 0.8, bevel: 0.8, skin: 0.2, cast: 0 }], { seed: 9670 });
const aviso = () => model(12, 20, [{ d: join(0.2, poly([[3.4, 2], [8.6, 2], [7.4, 12], [4.6, 12]], 0.8), ball(6, 16, 2.3)), color: hex('#ff4a3a'), tall: 2.6, bevel: 1.6, shine: 0.4, cast: 1 }, { d: join(0.2, poly([[2.2, 0.8], [9.8, 0.8], [8.4, 13], [3.6, 13]], 1), ball(6, 16, 3.4)), color: hex('#ffffff'), tall: 1.2, bevel: 1 }], { seed: 9680 });

const CUADRO = [58, 58];
const quien = (nombre) => Object.fromEntries(Object.entries(PIBES[nombre]).map(([n, make]) => [n, () => sculpt(...CUADRO, make(), { ground: CUADRO[1] - 5, cx: CUADRO[0] / 2 })]));
const APOYO = { origin: { x: 0.5, y: (CUADRO[1] - 5) / CUADRO[1] } };

await generar({
  script: import.meta.url,
  carpeta: 'picado',
  recortar: true,
  pieces: { piso },
  atlases: {
    ...Object.fromEntries(Object.keys(PIBES).map((n) => [n, quien(n)])),
    cosas: {
      circulo, linea, rayuela,
      mochila0: mochila('#e8554a', '#ffcf5a', [estrellita(15, 23.4, 3.6, '#ffffff')]),
      mochila1: mochila('#4a7fd6', '#f08fb0', [{ d: ball(15, 23.4, 2.8), color: hex('#ffe76a'), tall: 4, bevel: 1.6, skin: 0.2 }]),
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((i) => [[`pelota${i}`, rodando(i, false)], [`barro${i}`, rodando(i, true)]])),
      plato, estrella, marca, aviso,
    },
  },
  meta: Object.fromEntries(Object.keys(PIBES).map((n) => [n, APOYO])),
});
