// Los dibujos del nivel del limpiavidrios, de plastilina → public/assets/limpiavidrios (npm run limpiavidrios).
//
//   npm run limpiavidrios                    todo
//   npm run limpiavidrios -- cosas           sólo ese atlas (limpiador, cosas) o la pared, la medianera, la azotea o la entrada
//   npm run limpiavidrios -- --rapido        una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, grown, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, knead, lerp, mixColor, noise, pits, smooth } from '../plastilina/plastilina.mjs';
import { CUADROS } from './limpiador.mjs';

/** Las medidas del edificio (u); las mismas que src/limpiavidrios/limpiaTuning.ts. */
const PISO = 104;
const ANCHO = 416;
const COLS = [48, 128, 208, 288, 368];
const LAP = 2;
/** El vidrio de cada ventana. */
const VW = 46;
const VH = 64;
const CREMA = '#e2cb9e';
const MOLDURA = '#fbf1da';

const mod = (a, n) => ((a % n) + n) % n;

// ================================================================== la pared (se repite en cada piso)

const pared = () =>
  clayOf(ANCHO, PISO + LAP).render((x, py) => {
    const y = py % PISO;
    // Las ventanas son agujeros: la gente de adentro se dibuja atrás.
    if (Math.abs(y - 50) < VH / 2 && COLS.some((c) => Math.abs(x - c) < VW / 2)) return null;
    const tone = fbm(y, x, 34, 3, 5001, PISO);
    let h = 0.5 * knead(y, x, 5003, 1, PISO) - 0.25 * pits(y, x, 5007, 3.4, 0.35, PISO);
    let color = mixColor(hex(CREMA), tone > 0 ? hex('#ecdbb4') : hex('#cdb482'), clamp(Math.abs(tone) * 1.1));
    let shade = 1;
    // Una moldura marca cada piso.
    const m = 3.4 - Math.abs(y - 5);
    if (m > 0) {
      color = hex(MOLDURA);
      h += 1.6 * smooth(0, 1.4, m);
    } else shade = lerp(0.8, 1, smooth(0, 4, y - 8.4 < 0 ? 9 : y - 8.4));
    // Y una pilastra entre ventana y ventana.
    for (const c of [8, 88, 168, 248, 328, 408]) {
      const p = 5 - Math.abs(x - c);
      if (p > -1.6 && m <= 0) {
        if (p > 0) {
          color = mixColor(color, hex(MOLDURA), 0.72);
          h += 1.1 * smooth(0, 1.4, p);
        } else if (x > c) shade *= 0.9;
      }
    }
    return { h, color, shade, shine: 0.08 };
  });

/** La medianera del edificio de al lado: ladrillo a la vista. */
const medianera = () =>
  clayOf(40, PISO + LAP).render((x, py) => {
    const y = py % PISO;
    const row = Math.floor(y / 8);
    const u = mod(x + (row % 2) * 9, 18);
    const v = mod(y, 8);
    const d = Math.min(u - 0.9, 17.1 - u, v - 0.8, 7.2 - v) + 0.3 * noise(y / 2, x / 2, 5101, PISO / 2);
    const id = noise(row * 7.3, Math.floor((x + (row % 2) * 9) / 18) * 5.1, 5103);
    const brick = mixColor(hex('#c8694a'), hex('#a84e38'), clamp(0.5 + 0.8 * id));
    return { h: 1.2 * smooth(0, 1.4, d) + 0.35 * knead(y, x, 5105, 1, PISO), color: d > 0 ? brick : hex('#8f7f78'), shade: d > 0 ? 1 : 0.8, shine: 0.06 };
  });

// ================================================================== azotea y entrada

const azotea = () =>
  model(ANCHO, 46, [
    { d: box(ANCHO / 2, 42, ANCHO / 2 + 2, 4.4, 1), color: hex(MOLDURA), tall: 2.4, bevel: 1.8, cast: 3 },
    { d: box(ANCHO / 2, 12.6, ANCHO / 2 - 1, 3.4, 1.4), color: hex('#d9694c'), tall: 2.4, bevel: 1.8, cast: 3 },
    // Balaustres.
    ...Array.from({ length: 26 }, (_, i) => ({ d: join(1, ball(8 + i * 16, 29, 4.4, 5.6), box(8 + i * 16, 19.6, 2.4, 4, 1), box(8 + i * 16, 36, 3, 2.4, 1)), color: hex(MOLDURA), tall: 2.2, bevel: 2.4, cast: 2 })),
    { d: box(ANCHO / 2, 28, ANCHO / 2 - 2, 14, 1), color: hex('#b8a987'), tall: 0.4, bevel: 0.5, sunk: 2 },
  ], { seed: 5200 });

const ENTRADA = 112;
/** La planta baja: la puerta del edificio con su toldo y dos vidrieras. */
const entrada = () => {
  const c = ANCHO / 2;
  const glass = (cx, hw) => [
    { d: box(cx, 60, hw, 26, 1), veil: (x, y) => 0.4 * smooth(3, 0, Math.abs(mod(x + y * 0.7, 46) - 20) - 5), color: hex('#ffffff') },
    ...Array.from({ length: Math.floor(hw / 8) }, (_, i) => ({ d: join(1, ball(cx - hw + 9 + i * 16, 74 - (i % 3) * 3, 5.6, 5), ball(cx - hw + 12 + i * 16, 68 - (i % 3) * 3, 3.4)), color: hex(['#5aa35f', '#e2577c', '#4f8f6a', '#f2a53a'][i % 4]), tall: 1.4, bevel: 1.8 })),
    ...Array.from({ length: Math.floor(hw / 8) }, (_, i) => ({ d: box(cx - hw + 9 + i * 16, 82, 5, 4.6, 1), color: hex('#d9694c'), tall: 1.2, bevel: 1.2 })),
    { d: box(cx, 60, hw, 26, 1), color: (x, y) => mixColor(hex('#ffe2a0'), hex('#f5b768'), smooth(34, 86, y)), h: () => -1.4, sunk: 3, skin: 0.4 },
    { d: box(cx, 60, hw + 3.4, 29.4, 1.6), color: hex(VERDE), tall: 2, bevel: 1.4, cast: 2 },
  ];
  const awning = (cx, hw, a, b) => ({ d: both(box(cx, 25, hw, 9, 1), join(0, ...Array.from({ length: Math.ceil(hw / 5) }, (_, i) => ball(cx - hw + 5 + i * 10, 27, 5.2, 7)), box(cx, 21, hw, 6, 0.5))), color: (x) => (mod(x - (cx - hw), 20) < 10 ? hex(a) : hex(b)), h: (x, y, d) => 2.6 * smooth(0, 2, d) + 0.08 * y, cast: 5 });
  return model(ANCHO, ENTRADA, [
    awning(82, 66, '#e2574c', '#fff4de'),
    awning(ANCHO - 82, 66, '#3f7ac2', '#fff4de'),
    { d: box(c, 14, 48, 8, 2), color: hex(VERDE), tall: 3, bevel: 2, cast: 6 },
    // La puerta de dos hojas, con su manija y el portero eléctrico.
    ...[-1, 1].flatMap((s) => [
      { d: ball(c + s * 3.4, 72, 1.4, 3.6), color: hex('#ffd66b'), tall: 1.6, bevel: 1, shine: 0.7 },
      { d: box(c + s * 13, 62, 7.6, 26, 1), color: (x, y) => mixColor(hex('#9ed3e6'), hex('#dff3f7'), smooth(4, 0, Math.abs(mod(x + y * 0.6, 40) - 18) - 4)), h: () => -0.6, shine: 0.5, sunk: 1.6, skin: 0.3 },
      { d: box(c + s * 13, 69, 12, 41, 1), color: hex('#7a3f2c'), tall: 1.8, bevel: 1.2, skin: 0.8, cast: 1.6 },
    ]),
    { d: box(c + 38, 64, 4.4, 7.4, 1), color: hex('#d8b456'), tall: 1.2, bevel: 0.8, shine: 0.6 },
    { d: box(c, 68, 30, 46, 2), color: hex(MOLDURA), tall: 1.8, bevel: 1.6, cast: 2 },
    ...glass(82, 54),
    ...glass(ANCHO - 82, 54),
    { d: box(c, 104, ANCHO / 2 + 2, 10, 0.5), color: hex('#8e8a92'), tall: 1.6, bevel: 1.2, cast: 1.6 },
    { d: box(c, ENTRADA / 2, ANCHO / 2 + 3, ENTRADA / 2 + 3, 0.2), color: (x, y) => mixColor(hex('#dcc79c'), hex('#cbb283'), clamp(0.5 + noise(x / 20, y / 14, 5303))), h: (x, y) => 0.8 - 0.8 * smooth(1, 0.2, Math.abs(mod(y, 14) - 7) - 6), skin: 1 },
  ], { seed: 5300 });
};
const VERDE = '#1f7f74';

// ================================================================== ventanas

/** Lo de adentro: el empapelado, el zócalo y una lámpara. */
const cuarto = (wall, stripe, seed) => () =>
  model(VW, VH, [
    { d: join(0.6, poly([[18, 12], [28, 12], [31, 19], [15, 19]], 0.8)), color: hex('#ffe08a'), tall: 1.2, bevel: 1.2, glow: 0.5 },
    { d: stick(23, 0, 23, 12, 0.6), color: hex('#4a4450'), tall: 0.6, bevel: 0.5 },
    { d: box(VW / 2, VH - 3, VW, 5, 0.4), color: hex('#a87442'), tall: 0.8, bevel: 0.8 },
    { d: box(VW / 2, VH / 2, VW, VH, 0), color: (x, y) => mixColor(mod(x, 10) < 5 ? hex(wall) : hex(stripe), hex('#fff3c0'), 0.4 * smooth(26, 4, Math.hypot(x - 23, y - 17))), h: () => 0, skin: 0.5 },
  ], { seed });

/** El marco blanco con el alféizar y un reflejo en el vidrio. El hueco es transparente. */
const marco = () => {
  const [w, h] = [58, 78];
  const cx = w / 2;
  const cy = 5 + VH / 2;
  const hole = box(cx, cy, VW / 2 - 0.6, VH / 2 - 0.6, 0.8);
  return model(w, h, [
    { d: box(cx, cy - 10, VW / 2, 1.1, 0.3), color: hex('#ffffff'), tall: 1, bevel: 0.8, skin: 0.4 },
    { d: cut(box(cx, cy, VW / 2 + 3.6, VH / 2 + 3.6, 1.4), hole), color: hex('#ffffff'), tall: 1.8, bevel: 1.4, skin: 0.6 },
    { d: box(cx, h - 6, w / 2 - 1, 2.9, 1), color: hex(MOLDURA), tall: 2.6, bevel: 1.6, cast: 3 },
    { d: both(hole, join(0, poly([[34, 7], [42, 7], [20, 54], [12, 54]], 0.3), poly([[45, 7], [48, 7], [26, 54], [23, 54]], 0.2))), color: hex('#ffffff'), a: 0.24, tall: 0.3, bevel: 0.4, skin: 0.1, flat: true, shine: 0 },
  ], { seed: 5400 });
};

/** El vidrio sucio: una capa de mugre y las cagadas de paloma chorreando. Se va borrando al pasar el secador. */
const mugre = (seed, splats) => () =>
  model(VW, VH, [
    ...splats.map(([x, y, r, drip], i) => ({ d: join(1.4, ball(x, y, r, r * 0.86), ball(x - r * 0.8, y + r * 0.3, r * 0.5), ball(x + r * 0.8, y - r * 0.2, r * 0.45), stick(x - r * 0.2, y, x - r * 0.2, y + drip, r * 0.3), stick(x + r * 0.45, y, x + r * 0.45, y + drip * 0.6, r * 0.24)), color: (px, py) => mixColor(hex('#ffffff'), hex('#c9cbb4'), smooth(0.45, 0.1, Math.hypot(px - x, py - y) / r) * 0.8), tall: 2, bevel: 1.8, shine: 0.5, skin: 0.5, cast: 1.4, seed: i })),
    { d: box(VW / 2, VH / 2, VW / 2 + 1, VH / 2 + 1, 0), color: (x, y) => mixColor(hex('#8f927f'), hex('#6c7068'), clamp(0.5 + 0.9 * noise(x / 9, y / 13, seed) + 0.3 * noise(x / 2, y / 9, seed + 1))), h: (x, y) => 0.4 * noise(x / 3, y / 8, seed + 2), a: 0.9, skin: 0.6, shine: 0 },
  ], { seed });

// ================================================================== lo que hay en la fachada

/** Aire acondicionado, con su reja y la mancha de la gotera. */
const aire = () => {
  const [w, h] = [44, 34];
  const [cx, cy] = [w / 2, 15];
  const fan = (x, y) => Math.hypot(x - 15, y - cy);
  return model(w, h, [
    { d: ball(15, cy, 2, 2), color: hex('#5b5866'), tall: 1.6, bevel: 1 },
    { d: ball(15, cy, 9.4), color: (x, y) => (mod(fan(x, y), 2.6) < 1.1 ? hex('#8a8f98') : hex('#3d3b46')), h: (x, y) => -1 + (mod(fan(x, y), 2.6) < 1.1 ? 1 : 0), sunk: 2, skin: 0.3 },
    ...[0, 1, 2, 3].map((i) => ({ d: box(33, 8.4 + i * 3.6, 5.4, 0.9, 0.4), color: hex('#9aa0aa'), tall: 0.8, bevel: 0.6 })),
    { d: box(cx, cy, 20, 12.6, 2.6), color: hex('#e9ebee'), tall: 3, bevel: 2.2, shine: 0.35, cast: 4 },
    ...[9, 35].map((x) => ({ d: box(x, 29, 1.8, 4, 0.6), color: hex('#5b5866'), tall: 1.4, bevel: 1 })),
  ], { seed: 5500 });
};
const gota = () => model(6, 9, [{ d: join(1, ball(3, 6, 2.2), poly([[3, 1], [4.4, 5], [1.6, 5]], 0.2)), color: hex('#8fd3f0'), tall: 1.4, bevel: 1.4, shine: 0.9 }], { seed: 5510 });

/** Una soga con la ropa tendida. */
const ropa = (set, seed) => () => {
  const w = 84;
  const y0 = (x) => 7 + 3 * (1 - ((x - w / 2) / (w / 2)) ** 2);
  const remera = (x, c) => ({ d: join(0.5, box(x, y0(x) + 12, 7, 11, 1.4), poly([[x - 7, y0(x) + 1], [x - 11.6, y0(x) + 8], [x - 8, y0(x) + 10], [x + 8, y0(x) + 10], [x + 11.6, y0(x) + 8], [x + 7, y0(x) + 1]], 0.8)), color: (px, py) => (mod(py, 7) < 3.2 ? hex(c) : hex('#fff4de')), tall: 1.8, bevel: 1.8, cast: 3 });
  const media = (x, c) => ({ d: join(0.8, box(x, y0(x) + 7, 2.8, 7, 1.2), ball(x + 2, y0(x) + 14, 4.6, 2.8)), color: (px, py) => (py < y0(x) + 3.4 ? hex('#ffffff') : hex(c)), tall: 1.6, bevel: 1.6, cast: 3 });
  const calzon = (x) => ({ d: cut(box(x, y0(x) + 8, 9, 7.4, 1.6), join(0, ball(x - 9.6, y0(x) + 16, 6.4, 6), ball(x + 9.6, y0(x) + 16, 6.4, 6))), color: (px, py) => (Math.hypot(mod(px, 6) - 3, mod(py, 6) - 3) < 1.4 ? hex('#e2574c') : hex('#ffffff')), tall: 1.8, bevel: 1.6, cast: 3 });
  const toalla = (x, c) => ({ d: box(x, y0(x) + 14, 8.4, 13.4, 1), color: (px, py) => (Math.abs(py - y0(x) - 22) < 1.8 ? hex('#ffffff') : hex(c)), h: (px) => 1.6 + 0.7 * Math.sin(px * 0.9), cast: 3 });
  const items = set ? [calzon(17), media(34, '#4f9a5b'), media(43, '#4f9a5b'), remera(64, '#3f7ac2')] : [toalla(15, '#f2a53a'), remera(39, '#e2574c'), calzon(63), media(77, '#8a5cc2')];
  const clips = [12, 22, 34, 43, 58, 70].map((x) => ({ d: box(x, y0(x) - 0.4, 0.9, 2.6, 0.4), color: hex('#ffd23f'), tall: 1.6, bevel: 0.7 }));
  return model(w, 40, [
    ...clips,
    ...items,
    { d: within((x, y) => 0.7 - Math.abs(y - y0(x)), [0, 4, w, 12]), color: hex('#fff4de'), tall: 0.8, bevel: 0.5, cast: 2 },
    ...[1.6, w - 1.6].map((x) => ({ d: box(x, 7, 1.6, 4.4, 0.5), color: hex('#5b5866'), tall: 1.6, bevel: 0.8 })),
  ], { seed });
};

/** Una hoja de postigo (la otra es la misma, dada vuelta). */
const postigo = () =>
  model(26, 70, [
    ...Array.from({ length: 11 }, (_, i) => ({ d: box(13, 8 + i * 5.3, 8, 1.9, 0.8), color: hex('#3fa06a'), tall: 1.6, bevel: 1.2 })),
    { d: box(13, 35, 11.6, 33.4, 1.2), color: hex('#2c7d50'), tall: 1.8, bevel: 1.4, cast: 5, skin: 0.7 },
  ], { seed: 5600 });

/** Un balcón de dos ventanas, con plantas y una reja de fierro. */
const balcon = () => {
  const [w, h] = [160, 62];
  const plant = (x, c, s = 1) => [
    ...[[-4, -6], [4, -7], [0, -11], [-7, -2], [7, -2]].map(([dx, dy], i) => ({ d: ball(x + dx * s, 20 + dy * s, 5 * s, 4 * s), color: hex(i % 2 ? '#4f9a5b' : '#63b06a'), tall: 2, bevel: 2, cast: 1.4 })),
    ...[[-3, -9], [5, -5], [1, -13]].map(([dx, dy]) => ({ d: ball(x + dx * s, 20 + dy * s, 2.2), color: hex(c), tall: 2.6, bevel: 1.4 })),
  ];
  return model(w, h, [
    { d: box(w / 2, 24, w / 2 - 3, 2, 0.8), color: hex('#2f2b36'), tall: 2.2, bevel: 1.2, shine: 0.4, cast: 2 },
    ...Array.from({ length: 16 }, (_, i) => ({ d: join(0.6, box(9.5 + i * 9.4, 37, 0.9, 13, 0.4), ball(9.5 + i * 9.4, 36, 2.1, 3.2)), color: hex('#2f2b36'), tall: 1.8, bevel: 1, shine: 0.4, cast: 2 })),
    ...plant(26, '#e2577c').reverse(), ...plant(76, '#ffd23f', 1.1).reverse(), ...plant(132, '#f0683a').reverse(),
    { d: box(w / 2, 54, w / 2 - 1, 6, 1.4), color: hex(MOLDURA), tall: 3.4, bevel: 2, cast: 5 },
    { d: box(w / 2, 37, w / 2 - 5, 13, 0), color: hex('#231c2a'), a: 0.3, tall: 0, bevel: 0.1, flat: true, skin: 0, shine: 0 },
  ], { seed: 5700 });
};

/** La cornisa que cruza todo el edificio: hay que patear la pared para pasarla. */
const cornisa = () =>
  model(ANCHO, 28, [
    { d: box(ANCHO / 2, 7, ANCHO / 2 + 2, 5.4, 1.4), color: (x) => (mod(x, 26) < 13 ? hex('#f04a2c') : hex('#fff4de')), tall: 3, bevel: 2, cast: 2 },
    ...Array.from({ length: 21 }, (_, i) => ({ d: join(1, box(8 + i * 20, 17, 4, 4, 1), ball(8 + i * 20, 22, 4, 3.4)), color: hex(MOLDURA), tall: 2.6, bevel: 2, cast: 3 })),
    { d: box(ANCHO / 2, 14.6, ANCHO / 2 + 2, 3.4, 1), color: hex('#e5d3ab'), tall: 2, bevel: 1.4, cast: 5 },
  ], { seed: 5800 });

const maceta = () =>
  model(24, 30, [
    ...[[8, 8], [16, 7], [12, 4.4]].map(([x, y], i) => ({ d: ball(x, y, 3), color: hex(['#e2577c', '#ffd23f', '#ffffff'][i]), tall: 2, bevel: 1.6 })),
    { d: join(1, ball(8, 11, 4.4, 3.6), ball(16, 11, 4.4, 3.6), ball(12, 9, 4.4)), color: hex('#4f9a5b'), tall: 2, bevel: 2 },
    { d: box(12, 16.4, 9, 2.6, 1), color: hex('#e8794e'), tall: 2.4, bevel: 1.6, cast: 1.6 },
    { d: poly([[4.6, 17], [19.4, 17], [16.6, 28], [7.4, 28]], 0.8), color: hex('#d9603a'), tall: 2.2, bevel: 2 },
  ], { seed: 5900 });
const tiesto = () => model(12, 11, [{ d: poly([[2, 3], [9, 1.6], [10, 7], [4, 9]], 0.6), color: hex('#d9603a'), tall: 1.8, bevel: 1.4 }], { seed: 5910 });

/** La alfombra que sacude la vecina. */
const alfombra = (k) => () => {
  const [w, h] = [44, 54];
  const bend = (y) => k * 4 * Math.sin((y / h) * 4.4);
  const d = within((x, y) => Math.min(17 - Math.abs(x - w / 2 - bend(y)), y - 1.4, h - 5 - y), [0, 0, w, h]);
  return model(w, h, [
    ...Array.from({ length: 9 }, (_, i) => ({ d: stick(7 + i * 3.8 + bend(48), 48, 7 + i * 3.8 + bend(53), 52, 0.8), color: hex('#ffd66b'), tall: 1, bevel: 0.8 })),
    { d, color: (x, y) => { const u = Math.abs(x - w / 2 - bend(y)); const v = Math.abs(y - 25); return u > 13.4 || y < 5 || y > h - 9 ? hex('#ffd66b') : Math.abs(u + v * 0.6 - 9) < 1.8 ? hex('#fff4de') : u + v * 0.6 < 5 ? hex('#3f7ac2') : hex('#b8345a'); }, h: (x, y) => 2 + 1.1 * Math.sin((y / h) * 9 + k * 2), skin: 1, cast: 5 },
  ], { seed: 6000 });
};

/** El rollo de soga: devuelve una hebra. */
const ovillo = () =>
  model(26, 24, [
    { d: ball(13, 12, 3.6, 3), color: hex('#6b5636'), tall: 0.4, bevel: 0.6, sunk: 2 },
    { d: ball(13, 12, 11.4, 10), color: (x, y) => mixColor(hex('#ffe9b0'), hex('#c89b4c'), smooth(0.3, 1, Math.abs(Math.sin(Math.hypot((x - 13) / 1.14, y - 12) * 1.55)))), h: (x, y) => 2 + 1.3 * Math.abs(Math.cos(Math.hypot((x - 13) / 1.14, y - 12) * 1.55)), skin: 0.5, shine: 0.25 },
    { d: grown(ball(13, 12, 11.4, 10), 1), color: hex('#ffffff'), tall: 0.6, bevel: 0.6 },
  ], { seed: 6100 });

/** Un tramo de soga, que se repite para arriba. */
const soga = () =>
  model(5, 40, [{ d: within((x) => 1.5 - Math.abs(x - 2.5), [0, -2, 5, 42]), color: (x, y) => mixColor(hex('#fbeac0'), hex('#b98f4e'), smooth(0.2, 0.95, Math.sin(((y + x * 1.4) / 4) * Math.PI * 2))), h: (x, y) => 1 + 0.6 * Math.sin(((y + x * 1.4) / 4) * Math.PI * 2), skin: 0.1 }], { seed: 6200 });

await generar({
  script: import.meta.url,
  carpeta: 'limpiavidrios',
  pieces: { pared, medianera, azotea, entrada, cornisa },
  atlases: {
    limpiador: Object.fromEntries(Object.entries(CUADROS).map(([name, [w, h, cx, make]]) => [name, () => sculpt(w, h, make(), { ground: h - 2, cx })])),
    cosas: {
      cuarto0: cuarto('#f2b8a0', '#e8a48c', 5411),
      cuarto1: cuarto('#a9d6c4', '#93c7b3', 5413),
      cuarto2: cuarto('#c9b6e4', '#b8a2d8', 5415),
      marco,
      mugre0: mugre(5421, [[15, 17, 6, 20], [32, 38, 5, 13], [30, 10, 3, 8]]),
      mugre1: mugre(5423, [[30, 20, 6.4, 22], [12, 34, 4.4, 16], [16, 9, 3, 6]]),
      aire, gota, ropa0: ropa(0, 5521), ropa1: ropa(1, 5523),
      postigo, balcon, maceta, tiesto,
      alfombra0: alfombra(-1), alfombra1: alfombra(1),
      ovillo, soga,
    },
  },
});
