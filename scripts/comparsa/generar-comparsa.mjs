// Los dibujos de la comparsa, de plastilina → public/assets/comparsa (npm run comparsa).
//
//   npm run comparsa                    todo
//   npm run comparsa -- cosas           sólo ese atlas
//   npm run comparsa -- --rapido        una pasada de prueba, con menos detalle
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { hex, mixColor } from '../plastilina/plastilina.mjs';
import { COMPAÑIA, YO_CUADROS } from './figuras.mjs';

const TINTA = '#4a3657';
const plato = (c, r = 13) => [
  { d: ball(16, 16, r - 2.6), color: mixColor(hex(c), hex('#ffffff'), 0.22), tall: 3, bevel: 2, shine: 0.3, cast: 0 },
  { d: ball(16, 16, r), color: hex(c), tall: 2.4, bevel: 2.4, shine: 0.4, cast: 2 },
];
const ladrillo = (c) => [
  { d: box(16, 16, 10.4, 10.4, 3.4), color: mixColor(hex(c), hex('#ffffff'), 0.22), tall: 3, bevel: 2, shine: 0.3, cast: 0 },
  { d: box(16, 16, 13, 13, 5), color: hex(c), tall: 2.4, bevel: 2.4, shine: 0.4, cast: 2 },
];
/** La mano abierta, y el palo cruzado: redonda una y cuadrado el otro, para no depender del color. */
const manito = (k = 1) => ({ d: join(0.9, box(16, 19.6, 4.2 * k, 4 * k, 2), ...[[-3.2, 9.8], [-1, 8.2], [1.3, 8.4], [3.4, 10.2]].map(([x, y]) => stick(16 + x * 0.86 * k, 18, 16 + x * 1.2 * k, y, 1.15 * k)), stick(13, 20, 8.8, 15.8, 1.3 * k)), color: hex('#fff1d2'), tall: 6, bevel: 1.6, shine: 0.3, cast: 1.4 });
const palito = () => [
  { d: ball(22.4, 9.6, 2.9), color: hex('#ffffff'), tall: 7, bevel: 2, shine: 0.4, cast: 1 },
  { d: stick(9, 23, 21.6, 10.4, 1.7), color: hex('#ffe09a'), tall: 6, bevel: 1.6, shine: 0.3, cast: 1.4 },
];
/** El sorete con cara de susto, y las flechitas de saltar a los costados. */
const caquita = () => [
  ...[-1, 1].flatMap((s) => [
    { d: ball(16 + s * 2.5, 18.2, 0.9, 1.1), color: hex('#2a2440'), tall: 10, bevel: 0.6, shine: 0.7, cast: 0 },
    { d: ball(16 + s * 2.5, 17.8, 1.9, 2.2), color: hex('#ffffff'), tall: 8.6, bevel: 1, cast: 0.5 },
  ]),
  { d: join(1, ball(16, 21.6, 8.2, 3.6), ball(16, 17.2, 6, 3.4), ball(16, 12.8, 3.8, 2.8), stick(16, 11, 17.4, 8, 1.2)), color: hex('#8a5230'), tall: 5, bevel: 3, shine: 0.4, cast: 1.6 },
];
const ficha = (parts, seed) => () => model(32, 32, parts, { seed });

/** La guirnalda de papel picado que cruza la calle. Se repite a lo largo. */
const guirnalda = () => {
  const colores = ['#ff5a7a', '#ffcf2e', '#3fb6f0', '#6fcf6a', '#ff8a3c', '#a98ae6'];
  const y = (x) => 4 + 13 * Math.sin((Math.PI * x) / 160);
  return model(160, 34, [
    ...Array.from({ length: 11 }, (_, i) => {
      const x = 8 + i * 14.4;
      const top = y(x) + 0.4;
      return { d: cut(poly([[x - 5, top], [x + 5, top], [x + 5, top + 12], [x + 2.5, top + 9.6], [x, top + 12.4], [x - 2.5, top + 9.6], [x - 5, top + 12]], 0.3), join(0, ball(x, top + 5.6, 1.7), ball(x - 2.9, top + 3, 0.8), ball(x + 2.9, top + 3, 0.8))), color: hex(colores[i % 6]), tall: 2, bevel: 0.8, skin: 0.5, cast: 1 };
    }),
    { d: join(0, ...Array.from({ length: 20 }, (_, i) => stick(i * 8, y(i * 8), i * 8 + 8, y(i * 8 + 8), 0.6))), color: hex('#fff1d2'), tall: 3, bevel: 0.6, cast: 0.6 },
  ], { seed: 7520 });
};

/** La llegada: un arco de globos con su cartel de luces, en la plaza. */
const arco = () => {
  const [w, h, cx] = [190, 176, 95];
  const colores = ['#ff5a7a', '#ffcf2e', '#3fb6f0', '#ff8a3c', '#a98ae6', '#6fcf6a'];
  const globos = Array.from({ length: 34 }, (_, i) => {
    const a = Math.PI * (i / 33);
    const [x, y] = [cx - 80 * Math.cos(a), 88 - 74 * Math.sin(a)];
    return [x + (i % 2 ? 3.4 : -3.4), y + (i % 3 ? 2.6 : -2.6), 8 + (i % 3), colores[i % 6]];
  });
  const patas = [-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => [cx + s * (80 + (i % 2 ? 3.6 : -3.6)), 96 + i * 8.6, 8 + ((i + 1) % 3), colores[(i * 2 + (s > 0 ? 3 : 0)) % 6]]));
  return model(w, h, [...globos, ...patas].flatMap(([x, y, r, c], i) => [
    { d: ball(x - r * 0.34, y - r * 0.4, r * 0.2, r * 0.26), color: hex('#ffffff'), tall: 11 + (i % 2), bevel: 1, shine: 0.8, cast: 0 },
    { d: ball(x, y, r, r * 1.08), color: hex(c), tall: 4 + (i % 2) * 2, bevel: r * 0.8, shine: 0.6, skin: 0.4, cast: 2 },
  ]), { seed: 7530 });
};

const cinco = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 0.3);
const estrella = () => model(12, 12, [{ d: cinco(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 7540 });
/** La cara de la alegría, para la barra de arriba. */
const cara = (feliz) => () =>
  model(18, 18, [
    ...[-1, 1].map((s) => ({ d: ball(9 + s * 2.7, 7.4, 1, 1.4), color: hex(TINTA), tall: 7, bevel: 0.7, cast: 0 })),
    feliz ? { d: cut(ball(9, 10.4, 4.4, 3.8), box(9, 7.6, 7, 3)), color: hex(TINTA), tall: 6, bevel: 0.6, cast: 0 } : { d: join(0.6, stick(5.8, 13, 9, 11.2, 0.8), stick(9, 11.2, 12.2, 13, 0.8)), color: hex(TINTA), tall: 6, bevel: 0.6, cast: 0 },
    { d: ball(9, 9, 7.8), color: hex(feliz ? '#ffd23f' : '#8fb4e8'), tall: 3, bevel: 4, shine: 0.4 },
  ], { seed: 7550 });

const [W, H] = [64, 74];
const figuras = (list, w = W, h = H, cx = 27) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 5, cx })]));
await generar({
  script: import.meta.url,
  carpeta: 'comparsa',
  recortar: true,
  atlases: {
    yo: figuras(YO_CUADROS),
    jefe: figuras(COMPAÑIA.jefe),
    cuerda: figuras(COMPAÑIA.cuerda),
    personajes: figuras(COMPAÑIA.personajes, 64, 92, 28),
    vecinos: figuras(COMPAÑIA.vecinos),
    cosas: {
      mano: ficha([manito(), ...plato('#ff5a7a')], 7500),
      palo: ficha([...palito(), ...ladrillo('#2f8fe0')], 7501),
      sorete: ficha([...caquita(), ...plato('#7fd06a', 14.4)], 7502),
      guirnalda, arco, estrella,
      feliz: cara(true), triste: cara(false),
    },
  },
  meta: Object.fromEntries(['yo', 'jefe', 'cuerda', 'vecinos'].map((n) => [n, { origin: { x: 27 / W, y: (H - 5) / H } }]).concat([['personajes', { origin: { x: 28 / 64, y: 87 / 92 } }]])),
});
