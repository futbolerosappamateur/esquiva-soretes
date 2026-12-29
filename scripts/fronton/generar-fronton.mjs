// Los dibujos del frontón, de plastilina → public/assets/fronton (npm run fronton).
//
//   npm run fronton                 todo
//   npm run fronton -- cosas        sólo ese atlas (yo, cosas) o la pieza (cancha)
//   npm run fronton -- --rapido     una pasada de prueba, con menos detalle
//
// El tamaño de cada sorete y la altura de la paleta salen de src/fronton/frontonTuning.ts.
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';
import { CUADRO, YO_FRONTON } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
/** Un rectángulo de esquina a esquina. */
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const CREMA = '#fff3d4';

// ---------------------------------------------------------------- la cancha (480 × 270)

const PISO = 188;
const cancha = () => model(480, 270, [
  // El reflector: uno solo, a la derecha, donde los marcadores no lo tapan.
  ...[424].flatMap((x) => [...[-7, 7].map((d) => pieza(ball(x + d, 13, 4.4), '#fff6c0', 13, { shine: 0.9 })), pieza(R(x - 14, 7, x + 14, 19, 2.4), '#4a5464', 10, { cast: 3 }), pieza(R(x - 1.6, 18, x + 1.6, 36, 0.4), '#4a5464', 6)]),
  // El borde de arriba y las rayas de la pared.
  { d: R(-4, 32, 484, 40, 1.6), color: tono(CREMA, '#ecd8b0', 26001), tall: 12, bevel: 2.4, skin: 0.4, cast: 5 }, pieza(R(-4, 176, 484, 181, 0.4), '#d8432f', 5, { skin: 0.4 }), ...[96, 192, 288, 384].map((x) => pieza(R(x - 1.2, 166, x + 1.2, 176, 0.3), '#ffffff', 5, { skin: 0.4 })),
  pieza(letters('ALMAGRO', 11, 240, 156), '#8ad4b0', 4, { bevel: 0.5 }),
  ...[0, 1].map((k) => ({ d: R(k ? 470 : -4, 36, k ? 484 : 10, 200, 1), color: tono('#3f8a6a', '#35785c', 26003 + k), tall: 13, bevel: 3, skin: 0.4, cast: 6 })),
  { d: R(-4, 36, 484, PISO, 0), color: tono('#5ab890', '#4ca680', 26005, 40), tall: 3, bevel: 0.4, skin: 0.9 },
  // El piso, con sus rayas que se abren.
  ...[-2, -1, 0, 1, 2].map((k) => pieza(poly([[240 + k * 78 - 1.2, PISO], [240 + k * 78 + 1.2, PISO], [240 + k * 112 + 2, 274], [240 + k * 112 - 2, 274]]), '#fff4e4', 3, { skin: 0.5 })), pieza(R(-4, 221, 484, 224, 0), '#fff4e4', 3, { skin: 0.5 }), pieza(R(-4, PISO - 2, 484, PISO + 3, 0.6), '#a84a30', 6),
  { d: R(-4, PISO, 484, 274, 0), color: (x, y) => mixColor(hex('#d8764e'), hex('#e88a5c'), clamp((y - PISO) / 80) * 0.7 + 0.3 * hash(Math.floor(x / 60), Math.floor((y - PISO) / 24), 26007)), tall: 2, bevel: 0.4, skin: 0.7 },
  // Por arriba de la pared se asoman los árboles y las terrazas.
  ...Array.from({ length: 17 }, (_, i) => ({ d: ball(i * 30 + 6 * hash(i, 1, 26009), 30 + 5 * hash(i, 2, 26009), 22, 13), color: tono(['#6ab04a', '#5a9a42', '#7ac05a'][i % 3], '#4a8a3a', 26010 + i, 5), tall: 3 + (i % 3), bevel: 5, skin: 1.2, cast: 2 })),
  { d: R(-4, -4, 484, 60, 0), color: (x, y) => mixColor(hex('#8ad0f0'), hex('#d4f0fa'), clamp(y / 36)), tall: 0, bevel: 0.3, skin: 0.4 },
], { seed: 26000 });

// ---------------------------------------------------------------- lo que hay (los soretes, de 36 × 26)

const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);
const SECO = (s) => tono('#c4a47c', '#a8865e', s, 5);
const ojos = (y, boca) => [pieza(join(0, ball(14, y + 0.4, 1), ball(22, y + 0.4, 1)), '#24202c', 16, { bevel: 0.3 }), pieza(join(0, ball(14, y, 2.4), ball(22, y, 2.4)), '#ffffff', 14, { bevel: 0.8 }), boca ? pieza(boca, '#4a2a18', 14, { bevel: 0.3 }) : []];
const cuerpo = join(1.2, ball(18, 5.4, 4, 3), ball(18, 10, 9, 4.6), ball(18, 17, 14.6, 6));
const sorete = () => model(36, 26, [ojos(12, stick(15.6, 18, 20.4, 18, 0.8)), { d: cuerpo, color: MARRON(26101), tall: 8, bevel: 3, shine: 0.6, skin: 0.4, cast: 4 }], { seed: 26100 });
const seco = (roto) => () => model(36, 26, [ojos(12, stick(15, 18.6, 21, 17.4, 0.8)), roto ? pieza(join(0, stick(9, 10, 13, 15, 0.7), stick(13, 15, 9, 20, 0.7), stick(25, 8, 27, 14, 0.7), stick(27, 14, 31, 18, 0.7)), '#5a4030', 12, { bevel: 0.2 }) : [], ...[[8, 15], [28, 18], [24, 8]].map(([x, y]) => pieza(ball(x, y, 1.2), '#8a6a48', 11, { bevel: 0.4 })), { d: cuerpo, color: SECO(26103), tall: 8, bevel: 2.6, shine: 0.05, skin: 0.9, cast: 4 }], { seed: 26102 });
const pelota = () => model(14, 14, [{ d: ball(7, 7, 5.4), color: tono('#ffffff', '#ece4d4', 26111, 4), tall: 8, bevel: 5, skin: 0.4, shine: 0.4 }], { seed: 26110 });
/** La estela del paletazo. */
const fuego = () => model(22, 22, [{ d: ball(11, 11, 5), color: hex('#fff6b0'), tall: 6, bevel: 4, skin: 0, shine: 0.6 }, { d: ball(11, 11, 8.6), color: hex('#ff9a2a'), tall: 3, bevel: 5, skin: 0.4 }], { seed: 26112 });
const gota = () => model(12, 16, [pieza(join(0, ball(4.4, 9.4, 0.7), ball(7.6, 9.4, 0.7)), '#24202c', 11, { bevel: 0.2 }), { d: join(1, ball(6, 10, 4.2), poly([[3, 8], [9, 8], [6, 1.4]], 0.6)), color: MARRON(26115), tall: 6, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 26114 });
const salpicon = () => model(44, 20, [{ d: join(1.4, ball(22, 11, 15, 4.6), ball(6, 8, 2.6, 1.8), ball(38, 7, 3, 2), ball(22, 4, 2.2, 1.6), ball(11, 15, 2.8, 1.6), ball(35, 15, 2.6, 1.6)), color: MARRON(21300), tall: 4, bevel: 2, shine: 0.7, skin: 0.4 }], { seed: 21300 });
const limpio = () => model(30, 26, [{ d: join(0, ...[0, 1, 2, 3].map((k) => { const a = (k * TAU) / 4; return poly([[15 + 11 * Math.cos(a), 13 + 11 * Math.sin(a)], [15 + 2.6 * Math.cos(a + 1.2), 13 + 2.6 * Math.sin(a + 1.2)], [15 + 2.6 * Math.cos(a - 1.2), 13 + 2.6 * Math.sin(a - 1.2)]], 0.3); }), ball(15, 13, 2.8)), color: hex('#ffffff'), tall: 5, bevel: 1.4, skin: 0, shine: 0.9 }], { seed: 26116 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

const figuras = (lista, q) => Object.fromEntries(Object.entries(lista).map(([n, make]) => [n, () => sculpt(q.w, q.h, make(), { ground: q.suelo, cx: q.cx })]));
await generar({
  script: import.meta.url,
  carpeta: 'fronton',
  recortar: true,
  pieces: { cancha },
  atlases: { yo: figuras(YO_FRONTON, CUADRO), cosas: { sorete, seco0: seco(false), seco1: seco(true), pelota, fuego, gota, salpicon, limpio, corazon, estrella } },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } } },
});
