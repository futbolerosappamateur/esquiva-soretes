// El final de la campaña: el desfile de los 48 barrios → public/assets/desfile (npm run desfile).
//
//   npm run desfile               todo
//   npm run desfile -- carroza    sólo ese atlas (carroza) o esa pieza (avenida)
//   npm run desfile -- --rapido   una pasada de prueba, con menos detalle
//   npm run desfile:gente         la lámina de la gente, que se junta con los dibujos de npm run gente
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const estrella = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * TAU) / 10; const q = i % 2 ? r * 0.46 : r; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }), 0.5);
const [ORO, BLANCO, NEGRO] = ['#ffcf3a', '#ffffff', '#2b2730'];
const COLORES = ['#e8432f', '#4f9af0', '#ffcf3a', '#3fa87a', '#a870f0', '#ff8a3a', '#ff8ac0'];

// ---------------------------------------------------------------- la avenida, a la hora en que se prenden las luces

/** Una guirnalda de lamparitas de una punta a la otra. */
const guirnalda = (y, baja, i) => {
  const yy = (x) => y + baja * Math.sin((x / 480) * Math.PI * 3) ** 2;
  return [Array.from({ length: 25 }, (_, k) => { const x = k * 20; return gordo(ball(x, yy(x) + 3.6, 2.4, 3), ['#ffe98a', '#ff9ab4', '#a8ecff', '#b8f08a'][(k + i) % 4], 40, { bevel: 1.6, shine: 1, cast: 1 }); }), pieza(linea(0.5, ...Array.from({ length: 49 }, (_, k) => [k * 10, yy(k * 10)])), '#4a3a5a', 38)];
};
const edificio = (x, w, h, color, i) => [
  Array.from({ length: Math.floor((h - 12) / 13) }, (_, f) => Array.from({ length: Math.floor((w - 6) / 11) }, (_, c) => { const q = x - w / 2 + 8 + c * 11; return gordo(box(q, 176 - h + 10 + f * 13, 2.8, 3.8, 0.8), (f * 3 + c * 5 + i) % 4 ? '#ffe08a' : '#4a3a6e', 12, { bevel: 0.8, cast: 1 }); })),
  gordo(box(x, 176 - h, w / 2 + 1.4, 2.2, 1), '#fff0e0', 12, { bevel: 1.2 }), gordo(box(x, 176 - h / 2, w / 2, h / 2, 1), tono(color, color, 90100 + i, 9), 8, { bevel: 2, cast: 5 }),
];
const avenida = () => model(480, 270, [
  guirnalda(66, 12, 0), guirnalda(84, 10, 2),
  // Los árboles de la avenida.
  [98, 148, 198, 284, 334, 382].map((x, i) => [gordo(join(5, ball(x, 156, 13, 10), ball(x - 8, 161, 9, 7), ball(x + 8, 161, 9, 7)), i % 2 ? '#9a6ad0' : '#8a5ac4', 18, { bevel: 4, cast: 3 }), gordo(stick(x, 164, x, 178, 1.8), '#6a4030', 15, { bevel: 1 })]),
  // El Obelisco, en el medio de todo.
  gordo(box(247, 74, 1.6, 4, 0.5), '#4a3a6e', 24, { bevel: 0.5 }), gordo(box(240, 168, 3.6, 8, 1), '#6a5a8a', 26, { bevel: 1 }), gordo(poly([[240, 40], [249, 60], [240, 60]], 0.4), '#e8d8e0', 21, { bevel: 1 }), gordo(poly([[231, 60], [240, 60], [240, 40]], 0.4), '#fff4ec', 21, { bevel: 1 }),
  gordo(poly([[240, 60], [249, 60], [254, 176], [240, 176]], 0.4), '#dccce0', 20, { bevel: 1 }), gordo(poly([[231, 60], [240, 60], [240, 176], [226, 176]], 0.4), tono('#fff0e8', '#fffaf6', 90140, 8), 20, { bevel: 1, cast: 6 }), gordo(box(240, 176, 24, 4, 1.4), '#f4e4e8', 22, { bevel: 1.6 }),
  [[24, 52, 92, '#c8607a'], [74, 44, 118, '#5a8ac0'], [122, 48, 80, '#e0a050'], [170, 42, 106, '#8a6ac8'], [310, 42, 98, '#58a890'], [358, 48, 122, '#d0705a'], [406, 44, 84, '#6a78c8'], [456, 52, 110, '#c878a8']].map((e, i) => edificio(...e, i)),
  // El asfalto, con sus líneas, y el cordón.
  [0, 1, 2, 3, 4, 5, 6, 7].map((k) => gordo(box(30 + k * 60, 206, 15, 1.8, 0.8), '#fff4dc', 9, { bevel: 0.8, cast: 1 })), gordo(box(240, 181, 250, 3.4, 1), '#d8ccdc', 14, { bevel: 1.4 }), gordo(box(240, 230, 250, 50, 0), tono('#5a5278', '#685f88', 90150, 14), 4, { bevel: 1, cast: 0 }),
  // El cielo.
  [[36, 24, 2.6], [88, 44, 1.8], [140, 18, 2.2], [196, 36, 1.6], [292, 22, 2.4], [340, 48, 1.8], [398, 28, 2.6], [446, 52, 2]].map(([x, y, r]) => gordo(estrella(x, y, r), '#fff6c8', 3, { bevel: 0.8, cast: 1 })),
  pieza(box(240, 135, 246, 142, 0), (x, y) => mixColor(mixColor(hex('#2f2a7a'), hex('#9a4aa8'), clamp(y / 110)), hex('#ff9a7a'), clamp((y - 90) / 95)), 1, { bevel: 0.2, skin: 0.5 }),
], { seed: 90160 });

// ---------------------------------------------------------------- la carroza

/** La rueda de caramelo, con `a` de vuelta. */
const rueda = (x, y, a) => [gordo(ball(x, y, 3.4), ORO, 40, { bevel: 1.6, shine: 0.9 }), Array.from({ length: 6 }, (_, k) => gordo(stick(x, y, x + 8.6 * Math.cos(a + (k * TAU) / 6), y + 8.6 * Math.sin(a + (k * TAU) / 6), 1.5), '#e8432f', 37, { bevel: 1 })), gordo(ball(x, y, 9.6), '#fff4ec', 34, { bevel: 1.6 }), gordo(ball(x, y, 12), '#3f3a5a', 31, { bevel: 2 })];
/** El sorete de oro, con su corona: el trofeo de la ciudad. */
const trofeo = (x, y) => [
  [-1, 1].map((d) => [pieza(ball(x + d * 5 - 0.8, y - 4, 1.7, 2.2), NEGRO, 62), pieza(ball(x + d * 5, y - 4.4, 3.5, 4), BLANCO, 60)]), pieza(linea(0.7, [x - 5, y + 2], [x - 2.6, y + 4.4], [x, y + 5.2], [x + 2.6, y + 4.4], [x + 5, y + 2]), NEGRO, 62, { bevel: 0.3 }), [-1, 1].map((d) => pieza(ball(x + d * 10.6, y + 2, 2.4, 1.6), '#ff9a5a', 60)),
  [-1, 0, 1].map((d) => gordo(ball(x + 1 + d * 6, y - 29 - (d ? 0 : 2), 1.6), ['#4f9af0', '#e8432f', '#3fa87a'][d + 1], 66, { bevel: 1, shine: 1 })), gordo(poly([[x - 7, y - 19], [x + 9, y - 19], [x + 8, y - 28], [x + 4, y - 23], [x + 1, y - 30], [x - 2, y - 23], [x - 6, y - 28]].reverse(), 0.8), '#fff0a0', 64, { bevel: 1.4, shine: 1 }),
  gordo(ball(x + 1, y - 17, 5.4, 4.6), '#ffd84a', 54, { bevel: 3, shine: 1 }), gordo(ball(x, y - 9, 11, 6.4), '#ffcb2e', 52, { bevel: 4, shine: 1 }), gordo(ball(x, y + 1, 16, 7.6), '#f8bc1e', 50, { bevel: 5, shine: 1 }), gordo(ball(x, y + 11, 20, 7.6), '#eeac12', 48, { bevel: 5, shine: 1 }),
];
const carroza = (k) => () => model(190, 104, [
  trofeo(46, 44), [[34], [152]].map(([x]) => rueda(x, 90, k * 0.52)), gordo(stick(168, 82, 188, 88, 1.8), '#8a5a34', 20, { bevel: 1 }),
  // Los banderines, el cartel de flores y los escalones donde festeja quien juega.
  Array.from({ length: 9 }, (_, i) => gordo(poly([[14 + i * 18, 66], [28 + i * 18, 66], [21 + i * 18, 76]], 0.6), COLORES[i % 7], 34, { bevel: 1.2 })), gordo(box(93, 64.6, 82, 2, 1), ORO, 36, { bevel: 1.2, shine: 0.8 }),
  [70, 86, 102, 118].map((x, i) => [gordo(ball(x, 82, 2), ORO, 42, { bevel: 1 }), Array.from({ length: 5 }, (_, q) => gordo(ball(x + 3.6 * Math.cos((q * TAU) / 5), 82 + 3.6 * Math.sin((q * TAU) / 5), 2.4), COLORES[(i * 2) % 7], 40, { bevel: 1 }))]),
  gordo(box(122, 46, 24, 9, 2), '#ff8ac0', 30, { bevel: 2.4, shine: 0.5 }), gordo(box(122, 38, 26, 2.4, 1), '#fff4ec', 33, { bevel: 1.4 }), gordo(box(122, 58, 38, 8, 2), '#a870f0', 27, { bevel: 2.4, shine: 0.5 }), gordo(box(122, 51, 40, 2.2, 1), '#fff4ec', 31, { bevel: 1.4 }),
  gordo(box(46, 60, 24, 5, 2), '#fff4ec', 32, { bevel: 2 }), gordo(join(6, box(93, 76, 84, 12, 6), box(93, 84, 78, 8, 5)), tono('#3f8ad8', '#5aa4f0', 90170, 9), 24, { bevel: 5, shine: 0.6, cast: 5 }),
], { seed: 90180 + k });

await generar({ script: import.meta.url, carpeta: 'desfile', pieces: { avenida }, atlases: { carroza: { carroza0: carroza(0), carroza1: carroza(1) } } });
