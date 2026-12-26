// Los dibujos del nivel de la moto, de plastilina → public/assets/moto (npm run moto).
//
//   npm run moto                    todo
//   npm run moto -- cosas           sólo ese atlas (repartidor, cosas) o la avenida
//   npm run moto -- --rapido        una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, knead, lerp, mixColor, noise, pits, smooth } from '../plastilina/plastilina.mjs';
import { CUADROS, rayos } from './repartidor.mjs';

const FLOOR_GAP = 2;

// ================================================================== la avenida

const LARGO = 320;
const LAP = 2;
const ALTO = 138;
/** Entre carriles, desde el borde de arriba (u). */
const LINEAS = [37, 70, 103];

/** Asfalto con sus parches y las rayas blancas gastadas. Se repite cada 320 u. */
const avenida = () =>
  clayOf(LARGO + LAP, ALTO).render((px, y) => {
    const x = px % LARGO;
    const z = y * 2;
    const tone = fbm(x, z, 40, 3, 3001, LARGO);
    let h = 0.5 * knead(x, z, 3003, 1, LARGO) + 0.22 * noise(x * 1.5, z * 1.5, 3005, LARGO * 1.5) - 0.3 * pits(x, z, 3007, 3.2, 0.4, LARGO);
    let color = mixColor(hex('#6a6872'), tone > 0 ? hex('#7c7983') : hex('#565460'), clamp(Math.abs(tone) * 1.1));
    // Remiendos más oscuros, con el borde levantado.
    for (const [cx, cy, hw, hh] of [[70, 20, 24, 9], [214, 88, 30, 10], [292, 52, 14, 8], [130, 118, 26, 9]]) {
      const d = Math.min(hw - Math.abs(x - cx), (hh - Math.abs(y - cy)) * 1.6) + 1.2 * noise(x / 4, y / 3, 3009);
      if (d > 0) color = mixColor(color, hex('#4a4853'), 0.6 * smooth(0, 1, d));
      h += 0.5 * smooth(1.6, 0, Math.abs(d));
    }
    // Rayas de los carriles, cada 40 u.
    for (const line of LINEAS) {
      const u = ((x % 40) + 40) % 40;
      const d = Math.min(1.25 - Math.abs(y - line), (11 - Math.abs(u - 20)) * 0.8) + 0.2 * noise(x / 2, y / 2, 3011);
      if (d > 0 && noise(x / 1.7, y / 1.1, 3013) < 0.55) {
        color = mixColor(color, hex('#f1eee4'), 0.88 * smooth(0, 0.4, d));
        h += 0.4 * smooth(0, 0.6, d);
      }
    }
    // Junto al cordón, la sombra y la mugre.
    return { h, color, shade: lerp(0.62, 1, smooth(0, 9, y)), shine: 0.06 };
  });

// ================================================================== lo que hay en el camino

const boca = (w, h, seed, k = 1) => within((x, y) => (Math.min(w, h) / 2) * (1 - Math.hypot((x - w / 2) / (w / 2 - 1.4), (y - h / 2) / (h / 2 - 1))) * 0.9 + k * noise(x / 3.4, y / 2.4, seed), [0, 0, w, h]);

/** Un bache: el borde roto y, en el fondo, un charquito. */
const bache = (w, h, seed) => {
  const hole = boca(w, h, seed, 1.1);
  const inner = within((x, y) => hole(x, y - 1.2) - 1.6, [0, 0, w, h]);
  const water = within((x, y) => hole(x, y - 1.6) - 3.2, [0, 0, w, h]);
  return model(w, h, [
    { d: water, color: (x, y) => mixColor(hex('#7fa9bd'), hex('#c4dfe6'), smooth(0.1, 0.5, noise(x / 5, y / 1.4, seed + 3))), h: () => -1.4, shine: 0.9, skin: 0.1, flat: true },
    { d: inner, color: hex('#26242c'), h: () => -1.6, skin: 0.6, flat: true, sunk: 2.4 },
    { d: hole, color: hex('#8b8892'), tall: 1.1, bevel: 1.2, skin: 1.2 },
  ], { seed });
};

/** Una zanja que cruza toda la calle, con el montoncito de tierra a los costados y las vallas en las puntas. */
const ZANJA = { w: 84, h: 150 };
const zanja = () => {
  const { w, h } = ZANJA;
  const wob = (y, s) => 1.6 * noise(3, y / 6, s) + 0.7 * noise(9, y / 2, s);
  const hole = within((x, y) => Math.min(x - 14 - wob(y, 3101), 70 + wob(y, 3103) - x, y - 14, h - 2 - y), [10, 12, 74, h]);
  const rim = within((x, y) => hole(x, y) + 4.4 + 1.2 * noise(x / 3, y / 3, 3105), [4, 6, 80, h]);
  const valla = (y) => [0, 1].map((i) => ({ d: box(w / 2, y + i * 6.4, 37, 2, 0.7), color: (x) => ((((x + y) % 12) + 12) % 12 < 6 ? hex('#f04a2c') : hex('#fbf3e4')), tall: 1.6, bevel: 0.9, skin: 0.4, cast: 2.6 }));
  return model(w, h, [
    ...valla(2.6),
    ...[9, w - 9].map((x) => ({ d: box(x, 9.4, 1.3, 8.8, 0.6), color: hex('#f2b52e'), tall: 1.4, bevel: 0.9 })),
    // Un caño, allá en el fondo.
    { d: both(join(0, stick(24, 40, 62, 46, 3)), hole), color: hex('#4f93b8'), h: (x, y) => 2.4 * Math.sqrt(Math.max(0, 1 - ((y - 40 - (x - 24) * 0.158) / 3) ** 2)) - 3, shine: 0.5 },
    { d: hole, color: (x, y) => mixColor(hex('#6e6470'), hex('#2a2630'), smooth(0, 9, x - 14) * smooth(0, 5, 70 - x)), h: (x, y, d) => -4 * smooth(0, 4, d) + 0.5 * noise(x / 3, y / 3, 3107), skin: 1, flat: true, sunk: 5 },
    { d: rim, color: (x, y) => mixColor(hex('#d9b26e'), hex('#bd934f'), clamp(0.5 + 0.6 * noise(x / 2.4, y / 2.4, 3109))), tall: 2, bevel: 2.4, skin: 1.6 },
  ], { seed: 3100 });
};

/** Rampa de madera: sube hacia la derecha. El piso de la moto está a 12 u del borde de abajo. */
const rampa = () => {
  const front = poly([[2, 42], [46, 22], [46, 42]], 0.6);
  const top = poly([[2, 42], [46, 22], [54, 8], [10, 28]], 0.6);
  const plank = (x, y) => (x * 20 + y * 44) / 48;
  return model(58, 46, [
    { d: both(top, join(0, ...[0, 1, 2].map((i) => poly([[12 + i * 12, 33 - i * 5.4], [18 + i * 12, 27 - i * 5.4], [22 + i * 12, 18.6 - i * 5.4], [24.4 + i * 12, 17.6 - i * 5.4], [20.6 + i * 12, 27 - i * 5.4], [15 + i * 12, 32 - i * 5.4]], 0.4)))), color: hex('#fff1d2'), tall: 1.8, bevel: 0.5, skin: 0.3, flat: true },
    { d: top, color: (x, y) => mixColor(hex('#e8b264'), hex('#c98a3c'), clamp(0.5 + 0.5 * Math.sin(plank(x, y) * 1.9) + 0.3 * noise(x / 5, y / 1.4, 3201))), h: (x, y) => 1.4 - 0.9 * smooth(0.5, 0.95, Math.abs(Math.sin(plank(x, y) * 0.62))), skin: 0.5, cast: 2 },
    { d: front, color: (x, y) => mixColor(hex('#b97a34'), hex('#94602a'), clamp(0.5 + 0.7 * noise(x / 6, y / 1.2, 3203))), tall: 1.4, bevel: 1, skin: 0.6, cast: 2 },
    { d: box(50, 34, 4, 9, 0.6), color: hex('#7d5226'), tall: 1, bevel: 0.8 },
  ], { seed: 3200 });
};

/** Lomo de burro, de cordón a cordón. */
const lomo = () => {
  const [w, h] = [22, 136];
  return model(w, h, [{ d: box(w / 2, h / 2, 9, h / 2 - 1, 3), color: (x, y) => ((((y + x * 0.9) % 20) + 20) % 20 < 10 ? hex('#f6c62e') : hex('#33303a')), h: (x, y, d) => 3 * Math.sqrt(clamp(1 - ((x - w / 2) / 9) ** 2)) * smooth(0, 3, d), skin: 0.8, shine: 0.15 }], { seed: 3300 });
};

const cono = () =>
  model(16, 20, [
    { d: both(poly([[6.4, 1.5], [9.6, 1.5], [13, 16.5], [3, 16.5]], 0.8), join(0, box(8, 6.3, 8, 1.5, 0.1), box(8, 11.6, 8, 1.7, 0.1))), color: hex('#fbf3e4'), tall: 2.4, bevel: 2.6, skin: 0.3, flat: true, shine: 0.3 },
    { d: poly([[6.4, 1.5], [9.6, 1.5], [13, 16.5], [3, 16.5]], 0.8), color: hex('#f2602a'), tall: 2.2, bevel: 2.6, skin: 0.4, shine: 0.3, cast: 1.6 },
    { d: box(8, 17.2, 7, 1.7, 0.9), color: hex('#d94c1c'), tall: 1.4, bevel: 1, skin: 0.4 },
  ], { seed: 3400 });

/** Triángulo de balizas del que paró en doble fila. */
const baliza = () => {
  const out = poly([[9, 1.5], [17, 15], [1, 15]], 1);
  return model(18, 18, [
    { d: cut(out, poly([[9, 6.2], [12.8, 12.6], [5.2, 12.6]], 0.3)), color: hex('#f0382c'), tall: 1.8, bevel: 1.1, shine: 0.5, skin: 0.3, cast: 1.4 },
    { d: poly([[9, 5.8], [13.2, 13], [4.8, 13]], 0.3), color: hex('#fff1d2'), tall: 0.6, bevel: 0.4, skin: 0.3 },
    { d: join(0, stick(4, 16.4, 14, 16.4, 0.8)), color: hex('#5b5866'), tall: 1, bevel: 0.7 },
  ], { seed: 3500 });
};

/** Cartel de aviso: el rombo amarillo con un dibujo negro. */
const aviso = (sign, seed) =>
  model(30, 30, [
    { d: sign, color: hex('#2b2830'), tall: 1.6, bevel: 0.8, skin: 0.3 },
    { d: poly([[15, 3.4], [26.6, 15], [15, 26.6], [3.4, 15]], 1.4), color: hex('#ffcf2e'), tall: 1.2, bevel: 1, skin: 0.5, shine: 0.25 },
    { d: poly([[15, 1], [29, 15], [15, 29], [1, 15]], 1.8), color: hex('#2b2830'), tall: 1, bevel: 1, skin: 0.3 },
  ], { seed });
const SIGNOS = {
  cuidado: join(0, poly([[13, 7.6], [17, 7.6], [16.2, 17], [13.8, 17]], 0.6), ball(15, 20.6, 1.8)),
  salto: join(0.2, poly([[15, 7], [21.4, 14], [8.6, 14]], 0.5), box(15, 17.4, 2.4, 4.4, 0.5)),
  auto: join(0.3, box(15, 16.6, 7.4, 2.9, 1.2), poly([[10.6, 14.6], [12.4, 10.6], [17.8, 10.6], [20, 14.6]], 0.6), ball(10.8, 19.6, 2), ball(19.2, 19.6, 2)),
};

/** La porción que marca cuánto calor le queda al pedido. */
const porcion = () => {
  const slice = poly([[2.4, 6], [23.6, 6], [13, 26.4]], 1.2);
  return model(26, 29, [
    { d: join(0, ball(9.4, 11, 2.3), ball(16, 12, 2.4), ball(12.8, 18.4, 2.1)), color: hex('#cf3328'), tall: 1.1, bevel: 0.9, shine: 0.35, skin: 0.5 },
    { d: join(0, ball(13, 8.6, 1), ball(12.6, 14.4, 1), ball(18.4, 9, 0.9)), color: hex('#4f8f3f'), tall: 0.9, bevel: 0.7, skin: 0.4 },
    { d: join(1.2, stick(3, 5.4, 23, 5.4, 3)), color: (x, y) => mixColor(hex('#e8a94e'), hex('#c07a2c'), clamp(0.5 + 0.6 * noise(x / 3, y / 2, 3603))), tall: 2.6, bevel: 2.4, skin: 0.8 },
    { d: join(0.6, slice, stick(8, 17, 8, 22, 1.2)), color: hex('#ffd04a'), tall: 1.6, bevel: 1.4, shine: 0.35 },
  ], { seed: 3600 });
};

/** Fueguito: devuelve calor. */
const fuego = () => {
  const flame = (s, y0) => within((x, y) => { const u = (x - 9) / s; const v = (y0 - y) / (s * 2.1); return v < 0 ? s * 0.6 - Math.hypot(x - 9, (y - y0) * 1.1) + s * 0.24 : (0.84 * Math.max(0, 1 - v) ** 0.72 * (1 + 0.4 * v) - Math.abs(u + 0.2 * Math.sin(v * 5))) * s * 0.7; }, [0, 0, 18, 24]);
  return model(18, 24, [
    { d: flame(3, 18.6), color: hex('#fff3b0'), tall: 1.4, bevel: 1.2, glow: 0.5, skin: 0.3 },
    { d: flame(5.4, 17.6), color: hex('#ffc02e'), tall: 1.6, bevel: 1.6, glow: 0.35, skin: 0.4 },
    { d: flame(8.2, 16), color: hex('#f2581e'), tall: 2, bevel: 2, glow: 0.2, skin: 0.6, shine: 0.3 },
  ], { seed: 3700 });
};

/** La flecha que señala la puerta del cliente. */
const flecha = () => model(30, 36, [{ d: join(0.4, box(15, 11, 5.4, 9.4, 1.4), poly([[2, 18], [28, 18], [15, 34]], 1.2)), color: hex('#57c765'), tall: 2.6, bevel: 2, shine: 0.45 }, { d: join(0.4, box(15, 11, 6.8, 10.4, 1.8), poly([[0.6, 16.6], [29.4, 16.6], [15, 35.6]], 1)), color: hex('#ffffff'), tall: 1, bevel: 1, skin: 0.3 }], { seed: 3800 });

/** Estrellitas del golpe. */
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 2.4 : 5.4; return [6 + r * Math.cos(a), 6 + r * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 1.6, bevel: 1.2, shine: 0.5, glow: 0.2 }], { seed: 3900 });

await generar({
  script: import.meta.url,
  carpeta: 'moto',
  pieces: { avenida },
  atlases: {
    repartidor: {
      ...Object.fromEntries(Object.entries(CUADROS).map(([name, [w, h, cx, make]]) => [name, () => sculpt(w, h, make(), { ground: h - FLOOR_GAP, cx })])),
      rayos: () => sculpt(12, 12, rayos(), { ground: 12, cx: 6, tilt: 0 }),
    },
    cosas: {
      bache0: () => bache(44, 18, 3051),
      bache1: () => bache(52, 20, 3057),
      zanja, rampa, lomo, cono, baliza, porcion, fuego, flecha, estrella,
      ...Object.fromEntries(Object.entries(SIGNOS).map(([name, sign], i) => [`aviso-${name}`, () => aviso(sign, 3550 + i)])),
    },
  },
});
