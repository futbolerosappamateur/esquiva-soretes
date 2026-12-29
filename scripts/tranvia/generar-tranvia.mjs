// Los dibujos del tranvía, de plastilina → public/assets/tranvia (npm run tranvia).
//
//   npm run tranvia                 todo
//   npm run tranvia -- cosas        sólo ese atlas (yo, gente, coche, cosas) o la pieza (calle)
//   npm run tranvia -- --rapido     una pasada de prueba, con menos detalle
//
// Las casas de atrás son las del barrio (scripts/fachadas). La escena arma el tranvía con sus partes y las
// ubica con las medidas de acá (src/scenes/TranviaScene.ts, COCHE).
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';
import { CABEZA, CABEZAS, CUADRO, PASAJERO, PASAJEROS, YO_TRANVIA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 14) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
/** Un rectángulo de esquina a esquina. */
const R = (x0, y0, x1, y1, r = 1) => box((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, r);
const [ORO, NEGRO, CREMA, ROJO] = ['#ffcf4a', '#2b2730', '#fff3d4', '#c8402f'];

// ---------------------------------------------------------------- la calle (se repite cada 480)

const CW = 480;
/** Adoquines que calzan de un lado al otro: 40 por fila. */
const adoquin = (x, y, s) => { const j = Math.floor(y / 8); const a = 12; const px = x + (j % 2 ? a / 2 : 0); const i = ((Math.floor(px / a) % 40) + 40) % 40; const [u, v] = [Math.abs(px / a - Math.floor(px / a) - 0.5) * a, Math.abs(y / 8 - j - 0.5) * 8]; return { t: hash(i, j, s), borde: Math.max(u - a / 2, v - 4) }; };
const calle = () => model(CW, 130, [
  // El andén de este lado, con su cordón amarillo.
  { d: R(-4, 104, CW + 4, 134, 0), color: (x, y) => { const i = ((Math.floor(x / 24) % 20) + 20) % 20; return Math.min(x - Math.floor(x / 24) * 24, (y - 104) % 13) < 0.9 ? hex('#a8988a') : mixColor(hex('#e8d8c0'), hex('#d4c0a4'), hash(i, Math.floor((y - 104) / 13), 25101)); }, tall: 8, bevel: 0.6, skin: 0.3, cast: 3 }, { d: R(-4, 100, CW + 4, 105, 0), color: (x) => (Math.floor(x / 20) % 2 ? hex('#ffd23f') : hex('#fff8ea')), tall: 9, bevel: 0.8, skin: 0.2, cast: 3 },
  // Los rieles.
  ...[76, 90].flatMap((y) => [pieza(R(-4, y - 1.4, CW + 4, y + 1.4, 0), '#dfe5ee', 5, { shine: 0.9, bevel: 1 }), pieza(R(-4, y - 2.8, CW + 4, y + 2.8, 0), '#6a6474', 3)]),
  { d: R(-4, 20, CW + 4, 102, 0), color: (x, y) => { const { t, borde } = adoquin(x, y, 25103); return borde > -0.9 ? hex('#4a4456') : mixColor(hex('#8a8496'), hex('#6c6678'), t); }, h: (x, y) => { const { borde } = adoquin(x, y, 25103); return Math.min(1.4, Math.max(0, -borde)); }, tall: 1, bevel: 0.4, skin: 0.4 },
  // La vereda de las casas.
  { d: R(-4, 15, CW + 4, 21, 0), color: hex('#cfc4b4'), tall: 6, bevel: 1.2, skin: 0.3, cast: 3 }, { d: R(-4, -4, CW + 4, 17, 0), color: (x, y) => (Math.min(x - Math.floor(x / 16) * 16, ((y + 4) % 10)) < 0.8 ? hex('#a89888') : mixColor(hex('#dccdb4'), hex('#cdbca0'), hash(((Math.floor(x / 16) % 30) + 30) % 30, Math.floor((y + 4) / 10), 25105))), tall: 5, bevel: 0.6, skin: 0.3 },
], { seed: 25100 });

// ---------------------------------------------------------------- el tranvía (210 × 104, el riel en y = 98)

const VENTANAS = [24, 51, 78, 105];
const coche = (abierto) => () => model(210, 104, [
  // El farol, el paragolpes y los filetes.
  pieza(ball(200, 66, 4), '#fff6c0', 16, { shine: 0.9 }), pieza(ball(199, 66, 6), ORO, 14, { shine: 0.9 }), pieza(R(196, 80, 206, 84, 1.6), NEGRO, 12), pieza(R(2, 80, 10, 84, 1.6), NEGRO, 12),
  pieza(letters('BARRIO', 7, 63, 69), ORO, 13, { bevel: 0.4, shine: 0.6 }), pieza(letters('2', 12, 180, 67), ORO, 14, { bevel: 0.5, shine: 0.6 }), pieza(join(0, R(9, 61, 119, 63, 0.4), R(9, 83, 119, 84.6, 0.4), R(161, 61, 196, 63, 0.4)), ORO, 12, { shine: 0.7 }),
  // La puerta: cerrada, o corrida y con los escalones.
  ...(abierto
    ? [pieza(R(124, 84, 148, 88, 1), '#c98d4e', 13, { cast: 3 }), pieza(R(121.4, 32, 126, 82, 1), CREMA, 11, { cast: 3 }), pieza(R(146, 32, 150, 82, 1), CREMA, 11), { d: R(125, 32, 147, 86, 1), color: (x, y) => mixColor(hex('#ffd98a'), hex('#a8683a'), clamp((y - 34) / 50)), tall: 1.4, bevel: 0.4, skin: 0.1 }]
    : [pieza(ball(133, 62, 1.2), ORO, 14), pieza(ball(139, 62, 1.2), ORO, 14), ...[129.6, 142.4].map((x) => pieza(R(x - 4, 36, x + 4, 56, 1), '#c8ecf6', 9, { shine: 0.9 })), pieza(R(135.5, 33, 136.5, 82, 0), '#8a5a34', 13), { d: R(123, 32, 149, 82, 1.4), color: tono('#d8984a', '#b8783a', 25111, 6), tall: 11, bevel: 1.6, skin: 0.4, cast: 2 }]),
  // Las ventanas: el vidrio es un hueco (atrás van los pasajeros), con su marco y la persiana de madera arriba.
  ...VENTANAS.flatMap((x) => [{ d: cut(R(x - 11.6, 33.4, x + 11.6, 57.6, 2), R(x - 9.8, 35, x + 9.8, 56, 1.4)), color: hex('#8a5a34'), tall: 11, bevel: 0.8, skin: 0.2 }]),
  { d: cut(R(8, 30, 160, 60, 2), join(0, ...VENTANAS.map((x) => R(x - 10, 35, x + 10, 56, 1.4)))), color: tono(CREMA, '#f0dcb4', 25113), tall: 9, bevel: 2, skin: 0.3, cast: 2 }, { d: join(1, R(8, 58, 162, 84, 3), R(158, 58, 201, 84, 6)), color: tono(ROJO, '#b03426', 25115), tall: 10, bevel: 3, skin: 0.3, shine: 0.6, cast: 3 },
  // Los parantes de la plataforma y el techo.
  ...[163, 197].map((x) => pieza(R(x - 1.6, 28, x + 1.6, 60, 0.6), ORO, 10, { shine: 0.8 })), pieza(letters('CABALLITO', 5.4, 100, 17.8), CREMA, 16, { bevel: 0.3 }), pieza(R(64, 16, 136, 25, 1.6), '#24503f', 14, { cast: 3 }), { d: join(2, R(2, 24, 207, 31, 3.4), R(26, 18, 178, 28, 5)), color: tono('#8a5a34', '#74472a', 25117), tall: 12, bevel: 3, skin: 0.4, cast: 5 },
  pieza(R(20, 84, 186, 91, 2), '#4a4456', 6),
], { seed: 25110 });
/** Lo de adentro: el fondo de las ventanas y de la plataforma. */
const adentro = () => model(210, 104, [
  ...[163, 200].map((x) => pieza(R(x - 1, 28, x + 1, 80, 0.4), '#c89a3a', 6)), { d: R(160, 76, 200, 84, 1), color: tono('#a8703a', '#8a5a2a', 25121), tall: 5, bevel: 1, skin: 0.4 }, { d: R(12, 32, 158, 60, 1), color: (x, y) => mixColor(hex('#ffe4a8'), hex('#d89a5a'), clamp((y - 32) / 26)), tall: 2, bevel: 0.6, skin: 0.2 },
], { seed: 25120 });
const rueda = () => model(20, 20, [pieza(ball(10, 10, 2), ORO, 9, { shine: 0.8 }), ...[0, 1, 2, 3].map((k) => { const a = (k * TAU) / 8; return pieza(stick(10 - 6 * Math.cos(a), 10 - 6 * Math.sin(a), 10 + 6 * Math.cos(a), 10 + 6 * Math.sin(a), 0.9), '#dfe5ee', 7); }), { d: cut(ball(10, 10, 8.6), ball(10, 10, 6)), color: hex('#8a8898'), tall: 8, bevel: 1.2, skin: 0.1, shine: 0.7 }, pieza(ball(10, 10, 8), '#3a3444', 4)], { seed: 25125 });
/** El trole: la vara que toca el cable. */
const trole = () => model(60, 30, [pieza(ball(6, 5, 2.4), NEGRO, 9), pieza(stick(6, 5, 52, 26, 1.2), '#4a4456', 7), pieza(ball(52, 26, 3), '#6a6474', 8)], { seed: 25127 });

// ---------------------------------------------------------------- lo de la calle

const parada = () => model(46, 84, [pieza(letters('PARADA', 6.4, 23, 9.8), CREMA, 13, { bevel: 0.4 }), pieza(R(3, 6, 43, 20, 3), tono('#2f6ab8', '#2458a0', 25131), 10, { bevel: 1.6, cast: 3 }), pieza(R(1.4, 4.4, 44.6, 21.6, 4), CREMA, 8), { d: join(1, ball(23, 34, 5.6, 4.6), R(18, 33, 28, 38, 1)), color: hex(ORO), tall: 9, bevel: 2, skin: 0, shine: 0.9 }, pieza(ball(23, 40, 1.6), NEGRO, 9), pieza(R(21.4, 20, 24.6, 80, 0.6), '#4a5a6a', 6, { cast: 3 }), pieza(R(16, 76, 30, 82, 2), '#4a5a6a', 8)], { seed: 25130 });
const flecha = () => model(26, 24, [{ d: join(0.8, R(9, 2, 17, 12, 1), poly([[3, 11], [23, 11], [13, 21]], 1)), color: hex('#ffd23f'), tall: 9, bevel: 2, skin: 0.1, shine: 0.6, cast: 3 }], { seed: 25135 });
/** La marca de la parada, pintada en la calle: la del medio es la justa. */
const marca = () => model(68, 16, [{ d: R(25, 2, 43, 14, 1.4), color: hex('#ffd23f'), tall: 4, bevel: 0.8, skin: 0.5 }, { d: R(3, 3, 65, 13, 1.4), color: (x) => (Math.floor(x / 6) % 2 ? hex('#ffffff') : hex('#c8e8f8')), tall: 3, bevel: 0.6, skin: 0.5 }], { seed: 25137 });
const semaforo = (n) => () => model(24, 84, [
  ...['#e8432f', '#ffc83a', '#4fd06a'].flatMap((color, i) => [pieza(ball(12, 10 + i * 11, 4.2), i === n ? color : mixColor(hex(color), hex('#24202c'), 0.72), 11, { shine: i === n ? 1 : 0.3 }), pieza(ball(12, 10 + i * 11, 5.2), '#1a1620', 9)]), { d: R(4, 2, 20, 40, 3.4), color: hex('#ffb83a'), tall: 8, bevel: 2, skin: 0.2, cast: 3 }, pieza(R(10.4, 38, 13.6, 80, 0.6), '#4a5a6a', 5, { cast: 3 }), pieza(R(6, 76, 18, 82, 2), '#4a5a6a', 7),
], { seed: 25140 });
/** La senda, del cordón de allá al de acá, con la línea donde hay que parar. */
const senda = () => model(52, 78, [pieza(R(2, 1, 6, 77, 0.6), '#ffffff', 3, { skin: 0.5 }), ...[0, 1, 2, 3, 4, 5].map((k) => pieza(R(14, 4 + k * 12.4, 50, 10.6 + k * 12.4, 0.8), '#f4f0ea', 3, { skin: 0.6 }))], { seed: 25145 });
const MARRON = (s) => tono('#9a6636', '#7a4c26', s, 5);
const sorete = () => model(24, 24, [pieza(join(0, ball(9.6, 13.4, 0.9), ball(14.4, 13.4, 0.9)), '#24202c', 14, { bevel: 0.3 }), pieza(join(0, ball(9.6, 13, 1.9), ball(14.4, 13, 1.9)), '#ffffff', 12, { bevel: 0.6 }), { d: join(0.5, ball(12.6, 4.4, 1.6, 2), ball(12, 8.6, 4.4, 3), ball(12, 13.4, 7, 3.6), ball(12, 18.4, 9, 3.8)), color: MARRON(24185), tall: 7, bevel: 2.6, shine: 0.6, skin: 0.4, cast: 2 }], { seed: 24185 });
const salpicon = () => model(44, 20, [{ d: join(1.4, ball(22, 11, 15, 4.6), ball(6, 8, 2.6, 1.8), ball(38, 7, 3, 2), ball(22, 4, 2.2, 1.6), ball(11, 15, 2.8, 1.6), ball(35, 15, 2.6, 1.6)), color: MARRON(21300), tall: 4, bevel: 2, shine: 0.7, skin: 0.4 }], { seed: 21300 });
const punto = () => model(18, 12, [{ d: poly([[2, 2], [8, 2], [15, 6], [8, 10], [2, 10], [8, 6]], 0.8), color: hex('#8af0ff'), tall: 5, bevel: 1.2, skin: 0, shine: 0.6 }], { seed: 25150 });
const tilin = () => model(30, 26, [{ d: join(0, ...[-1, 0, 1].map((k) => stick(8 + 6 * Math.cos(k * 0.8), 13 + 6 * Math.sin(k * 0.8), 8 + 16 * Math.cos(k * 0.6), 13 + 14 * Math.sin(k * 0.6), 1.6))), color: hex('#ffe14d'), tall: 6, bevel: 1.4, skin: 0, shine: 0.7 }], { seed: 25152 });
const corazon = () => model(16, 15, [{ d: join(0.6, ball(5.2, 5.4, 3.7), ball(10.8, 5.4, 3.7), poly([[1.9, 7], [14.1, 7], [8, 13.6]], 0.4)), color: hex('#e8483a'), tall: 5, bevel: 2.4, shine: 0.6, skin: 0.3 }], { seed: 9793 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 });

const figuras = (lista, q) => Object.fromEntries(Object.entries(lista).map(([n, make]) => [n, () => sculpt(q.w, q.h, make(), { ground: q.suelo, cx: q.cx })]));
await generar({
  script: import.meta.url,
  carpeta: 'tranvia',
  recortar: true,
  pieces: { calle },
  atlases: {
    yo: figuras(YO_TRANVIA, CUADRO),
    gente: { ...figuras(PASAJEROS, PASAJERO), ...figuras(CABEZAS, CABEZA) },
    coche: { cerrado: coche(false), abierto: coche(true), adentro, rueda, trole },
    cosas: { parada, flecha, marca, semaforo0: semaforo(0), semaforo1: semaforo(1), semaforo2: semaforo(2), senda, sorete, salpicon, punto, tilin, corazon, estrella },
  },
  meta: { yo: { origin: { x: CUADRO.cx / CUADRO.w, y: CUADRO.suelo / CUADRO.h } } },
});
