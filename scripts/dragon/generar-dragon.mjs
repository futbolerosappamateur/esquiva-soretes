// Los dibujos de la danza del dragón, de plastilina → public/assets/dragon (npm run dragon).
//
//   npm run dragon                    todo
//   npm run dragon -- cosas           sólo ese atlas (yo, gente, perlera, bicho, cosas) o la calle
//   npm run dragon -- --rapido        una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { aro, cabeza, cola, GENTE } from './figuras.mjs';

const ROJO = '#e8392e';
const ORO = '#ffc933';
const VERDE = '#2f9a74';

// ================================================================== la calle

const LARGO = 320;
const LAP = 2;
const ALTO = 200;
const VEREDA = 25;

/** Arribeños, cortada para la fiesta: la vereda y la calle de ladrillitos, con guardas claras. Se repite cada 320 u. */
const calle = () =>
  clayOf(LARGO + LAP, ALTO).render((px, y) => {
    const x = px % LARGO;
    const mud = 0.3 * knead(x, y * 2, 8503, 1, LARGO);
    if (y < VEREDA) {
      const [ex, ey] = [Math.min(x % 20, 20 - (x % 20)), Math.min(y % 9, 9 - (y % 9)) * 1.6];
      const joint = smooth(0.9, 0.1, Math.min(ex, ey));
      const tone = hash(Math.floor(x / 20), Math.floor(y / 9), 8505) - 0.5;
      return { h: mud - 0.7 * joint, color: mixColor(mixColor(hex('#d9d2c8'), hex('#c4bcb4'), 0.5 + tone * 0.7), hex('#8d8488'), 0.55 * joint), shade: lerp(0.66, 1, smooth(0, 12, y)), shine: 0.05 };
    }
    if (y < VEREDA + 5) {
      const seam = smooth(0.8, 0.1, Math.min(x % 32, 32 - (x % 32)));
      const top = smooth(2.8, 2, y - VEREDA);
      return { h: 1.6 * top + mud - 0.6 * seam, color: mixColor(hex('#a59da0'), hex('#e6e0d6'), top * (1 - 0.4 * seam)), shine: 0.08 };
    }
    const v = y - VEREDA - 5;
    const row = Math.floor(v / 7);
    const u = (x + (row % 2) * 8) % 16;
    const id = Math.floor(((x + (row % 2) * 8) % LARGO) / 16);
    const e = Math.min(u, 16 - u, Math.min(v % 7, 7 - (v % 7)) * 1.4) + 0.35 * noise(x / 2.2, y / 2.2, 8509, LARGO / 2.2);
    const tone = hash(id, row, 8511);
    // Las guardas: rombos grandes, para que se note cómo avanza el desfile.
    const [cx, cy] = [id * 16 + 8 - (row % 2) * 8, row * 7 + 3.5];
    const rombo = Math.abs((((cx % 160) + 160) % 160) - 80) / 80 + Math.abs(cy - 80) / 74;
    const guarda = Math.abs(rombo - 0.82) < 0.09 || cy < 7;
    const base = guarda ? mixColor(hex('#e9d9b8'), hex('#d8c49c'), tone) : mixColor(hex('#c4a19c'), hex('#b18d90'), tone);
    const stain = clamp(0.5 + fbm(x, y * 2, 60, 3, 8513, LARGO));
    return { h: 0.8 * smooth(0.2, 2.2, e) + mud, color: mixColor(mixColor(hex('#8f7f88'), base, smooth(0.3, 1.4, e)), hex('#a08c94'), 0.24 * stain), shade: lerp(0.8, 1, smooth(VEREDA + 4, VEREDA + 14, y)), shine: 0.08 };
  });

// ================================================================== las cosas

const farol = (x, y, r, c = ROJO) => [
  { d: join(0, box(x, y - r * 0.9, r * 0.5, 1, 0.4), box(x, y + r * 0.9, r * 0.5, 1, 0.4), stick(x, y + r, x, y + r * 1.8, 0.6)), color: hex(ORO), tall: 3.4, bevel: 0.8, shine: 0.5, skin: 0.2 },
  { d: ball(x, y, r * 1.12, r * 0.94), color: (px) => mixColor(hex(c), hex('#ffe08a'), 0.3 + 0.3 * Math.cos((px - x) * (5.4 / r))), tall: 2.8, bevel: r * 0.7, shine: 0.4, glow: 0.45, skin: 0.3, cast: 1.4 },
];
/** Una hilera de faroles, de vereda a vereda. */
const guirnalda = () => {
  const y = (x) => 3 + 12 * Math.sin((Math.PI * x) / 160);
  return model(160, 42, [
    ...Array.from({ length: 7 }, (_, i) => { const x = 12 + i * 22.6; return [...farol(x, y(x) + 11, 7, [ROJO, ORO, ROJO, '#ff7f5a'][i % 4]), { d: stick(x, y(x), x, y(x) + 5, 0.5), color: hex('#5a3a2a'), tall: 1.4, bevel: 0.5 }]; }).flat(),
    { d: join(0, ...Array.from({ length: 20 }, (_, i) => stick(i * 8, y(i * 8), i * 8 + 8, y(i * 8 + 8), 0.55))), color: hex('#5a3a2a'), tall: 1.4, bevel: 0.5 },
  ], { seed: 8520 });
};

const tejas = (x0, x1, y0, y1, c) => ({ d: poly([[x0 + 5, y0], [x1 - 5, y0], [x1, y1], [x0, y1]], 1), color: (x, y) => mixColor(hex(c), hex('#1f5f4a'), 0.5 * smooth(0.5, 1, Math.cos((x - x0) * 1.05)) + 0.2 * smooth(y0, y1, y)), h: (x) => 2.6 + 0.8 * Math.cos((x - x0) * 1.05), shine: 0.3, skin: 0.3, cast: 3 });
/** Los puestos de la calle: el de los pancitos al vapor y el de los molinetes. */
const puesto = (n) => () => {
  const [w, h] = [66, 66];
  const c = n ? '#2f6fb4' : ROJO;
  const mostrador = [
    { d: box(33, 42.6, 27, 2, 1), color: hex('#ffe3a8'), tall: 4, bevel: 1.4, cast: 2 },
    { d: box(33, 52.6, 25, 9.4, 1.4), color: (x) => mixColor(hex(c), hex('#ffffff'), Math.floor((x - 8) / 6.3) % 2 ? 0.86 : 0), tall: 3, bevel: 1.6, skin: 0.4 },
    ...[12, 54].map((x) => ({ d: ball(x, 61.4, 3.6), color: hex('#4a3a44'), tall: 4, bevel: 1.6, shine: 0.3 })),
  ];
  const cosas = n
    ? [16, 27.4, 38.8, 50].flatMap((x, i) => [
        { d: ball(x, 30, 1.3), color: hex('#ffffff'), tall: 5, bevel: 0.8 },
        ...[0, 1, 2, 3].map((k) => { const a = (k / 4) * Math.PI * 2 + 0.4; return { d: poly([[x, 30], [x + 6 * Math.cos(a), 30 + 6 * Math.sin(a)], [x + 5 * Math.cos(a + 0.8), 30 + 5 * Math.sin(a + 0.8)]], 0.5), color: hex([ORO, '#ff7fa0', '#3fb6d8', '#7fd06a'][(i + k) % 4]), tall: 3.4, bevel: 0.8 }; }),
        { d: stick(x, 30, x, 42, 0.6), color: hex('#d9a066'), tall: 2, bevel: 0.5 },
      ])
    : [17, 33, 49].flatMap((x, i) => [
        ...[-3.6, 0, 3.6].map((dx) => ({ d: ball(x + dx, 29 - (i % 2) * 5, 2.4, 2), color: hex('#fffaf0'), tall: 4.4, bevel: 1.8 })),
        ...(i % 2 ? [38.4, 33.2, 28.4] : [38.4, 33.2]).map((y) => ({ d: box(x, y, 6.6, 2.3, 0.9), color: (px) => mixColor(hex('#eac084'), hex('#b98448'), 0.4 * smooth(0.4, 1, Math.sin(px * 2.4))), tall: 3.4, bevel: 1, skin: 0.3, cast: 1 })),
      ]);
  return model(w, h, [
    ...farol(6, 22, 4.6), ...farol(60, 22, 4.6),
    tejas(1, 65, 4, 14, VERDE),
    { d: join(0.4, stick(3, 14.4, 63, 14.4, 1.2), stick(3, 14.4, 0.8, 11, 1.1), stick(63, 14.4, 65.2, 11, 1.1)), color: hex(ORO), tall: 5, bevel: 1.1, shine: 0.5 },
    ...cosas, ...mostrador,
    ...[9, 57].map((x) => ({ d: stick(x, 14, x, 60, 1.3), color: hex(ROJO), tall: 1.8, bevel: 1.2 })),
  ], { seed: 8530 + n });
};

/** Una tira de petardos, para cruzar la calle de punta a punta. */
const petardo = () => model(14, 13, [
  { d: join(0, stick(9, 3, 11.4, 1.4, 0.5)), color: hex('#fff1d2'), tall: 3, bevel: 0.4 },
  { d: join(0, box(4.4, 9.6, 1, 2, 0.4), box(9.4, 4, 2, 1, 0.4)), color: hex(ORO), tall: 5, bevel: 0.8, shine: 0.5 },
  { d: stick(4.6, 9.2, 9.2, 4.4, 2.9), color: hex(ROJO), tall: 3.4, bevel: 2.4, shine: 0.4, cast: 1.4 },
], { seed: 8540 });
/** El buscapié: una ruedita que viene echando chispas. */
const buscapie = (i) => () => {
  const [x, y] = [10, 11];
  return model(38, 22, [
    ...[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + i * 1.05; return { d: stick(x, y, x + 5.4 * Math.cos(a), y + 5.4 * Math.sin(a), 1), color: hex(ORO), tall: 5, bevel: 0.9, shine: 0.5 }; }),
    { d: ball(x, y, 7.4), color: (px, py) => (Math.sin(Math.atan2(py - y, px - x) * 3 + i * 3 + Math.hypot(px - x, py - y) * 0.7) > 0 ? hex('#ff5a7a') : hex('#8a4fe0')), tall: 3, bevel: 3, shine: 0.5, cast: 1 },
    ...Array.from({ length: 9 }, (_, k) => ({ d: ball(19 + k * 1.9 + 2 * hash(k, i, 8551), y + (hash(k, i + 3, 8551) - 0.5) * (6 + k * 1.3), 2.5 - k * 0.2), color: hex(['#fff3b0', ORO, '#ff8a2e'][k % 3]), tall: 2.4, bevel: 1.2, glow: 0.6, skin: 0.2 })),
  ], { seed: 8550 + i });
};
const luz = () => model(15, 15, [
  { d: ball(7.5, 7.5, 2.6), color: hex('#fffbe0'), tall: 4, bevel: 2, glow: 0.6 },
  { d: poly(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; const r = i % 2 ? 4 : 6.6; return [7.5 + r * Math.cos(a), 7.5 + r * Math.sin(a)]; }), 0.6), color: hex('#ffd54a'), tall: 2.4, bevel: 1.6, glow: 0.5, shine: 0.4 },
], { seed: 8560 });
const aviso = () => model(24, 24, [
  { d: join(0, box(12, 10.6, 1.7, 4.4, 1), ball(12, 18, 1.9)), color: hex('#ffffff'), tall: 5, bevel: 1.2 },
  { d: poly([[12, 1.6], [23, 21.6], [1, 21.6]], 1.8), color: hex('#ff4a3a'), tall: 3, bevel: 2, shine: 0.4 },
], { seed: 8570 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 8580 });

/** El portal de la llegada: columnas coloradas, tejas verdes y faroles (inventado, no copia el de verdad). */
const portal = () => {
  const [w, h] = [210, 178];
  const col = (x, y0, r) => [
    { d: box(x, 171, r + 3, 6, 1.4), color: hex('#d9d2c6'), tall: 6, bevel: 2, cast: 2 },
    { d: box(x, (y0 + 168) / 2, r, (168 - y0) / 2, 1), color: (px) => mixColor(hex('#ff5a48'), hex('#b8242a'), smooth(-r, r, px - x)), tall: 5, bevel: r * 0.8, shine: 0.35, skin: 0.5, cast: 3 },
  ];
  const techo = (x0, x1, y) => [
    { d: join(0.6, stick(x0 + 6, y - 14, x1 - 6, y - 14, 2), stick(x0, y + 1.6, x1, y + 1.6, 1.8), stick(x0, y + 1.6, x0 - 4, y - 5, 1.8), stick(x1, y + 1.6, x1 + 4, y - 5, 1.8)), color: hex(ORO), tall: 9, bevel: 1.6, shine: 0.5, cast: 2 },
    tejas(x0, x1, y - 13, y, VERDE),
  ];
  return model(w, h, [
    ...techo(40, 170, 24), ...techo(6, 60, 52), ...techo(150, 204, 52),
    ...[70, 140].flatMap((x) => farol(x, 72, 9)), ...farol(105, 76, 11, ORO),
    { d: box(105, 43, 38, 8, 2), color: hex('#1f4f8f'), tall: 6, bevel: 1.6, shine: 0.3 },
    { d: box(105, 43, 41, 10.6, 3), color: hex(ORO), tall: 5, bevel: 1.6, shine: 0.4, cast: 2 },
    { d: box(105, 43, 60, 15, 1), color: (x, y) => mixColor(hex(ROJO), hex(VERDE), Math.abs(y - 43) > 11 && Math.floor(x / 7) % 2 ? 1 : 0), tall: 3, bevel: 1.6 },
    ...[34, 176].map((x) => ({ d: box(x, 61, 21, 7, 1), color: hex('#c92f2a'), tall: 2.6, bevel: 1.4 })),
    ...col(50, 26, 6), ...col(160, 26, 6), ...col(16, 54, 5), ...col(194, 54, 5),
  ], { seed: 8590 });
};

const CUADRO = { w: 46, h: 70, suelo: 66, cx: 19 };
const persona = (make) => () => sculpt(CUADRO.w, CUADRO.h, make(), { ground: CUADRO.suelo, cx: CUADRO.cx });
const figuras = (list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, persona(make)]));
await generar({
  script: import.meta.url,
  carpeta: 'dragon',
  recortar: true,
  pieces: { calle },
  atlases: {
    yo: figuras(GENTE.yo),
    gente: figuras(GENTE.gente),
    perlera: figuras(GENTE.perlera),
    // El dragón se cuelga de su centro: 12 u por encima de donde termina el palo.
    bicho: {
      cabeza0: () => sculpt(60, 56, cabeza(0), { ground: 46, cx: 24, tilt: 0.12 }),
      cabeza1: () => sculpt(60, 56, cabeza(1), { ground: 46, cx: 24, tilt: 0.12 }),
      aro0: () => sculpt(20, 32, aro(0), { ground: 29, cx: 10, tilt: 0.12 }),
      aro1: () => sculpt(20, 32, aro(1), { ground: 29, cx: 10, tilt: 0.12 }),
      cola: () => sculpt(40, 34, cola(), { ground: 30, cx: 28, tilt: 0.12 }),
    },
    cosas: { guirnalda, puesto0: puesto(0), puesto1: puesto(1), petardo, buscapie0: buscapie(0), buscapie1: buscapie(1), luz, aviso, estrella, portal },
  },
  meta: Object.fromEntries(['yo', 'gente', 'perlera'].map((n) => [n, { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } }])),
});
