// Los dibujos del alunizaje, de plastilina → public/assets/alunizaje (npm run alunizaje).
//
//   npm run alunizaje                 todo
//   npm run alunizaje -- luna1        sólo esa pieza (luna0, luna1, luna2) o ese atlas (cosas, astro)
//   npm run alunizaje -- --rapido     una pasada de prueba, con menos detalle
//
// El suelo y las pistas salen de src/alunizaje/terrenos.json, los mismos puntos con los que choca la nave.
import { readFileSync } from 'node:fs';
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model as modelo, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, mixColor } from '../plastilina/plastilina.mjs';
import { ASTRO } from './figuras.mjs';

const TERRENOS = JSON.parse(readFileSync(new URL('../../src/alunizaje/terrenos.json', import.meta.url), 'utf8'));
const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r, g = -Math.PI / 2) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, g + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- la Luna

const LUNAS = [
  { cielo: ['#2a2560', '#1f1b4c'], lejos: ['#5a528c', '#4c457c'], suelo: ['#c4bcd8', '#aba2c4'], canto: '#e6e0f2', pozo: '#8d84aa' },
  { cielo: ['#1f3560', '#17284c'], lejos: ['#3f6a8c', '#345a7a'], suelo: ['#e0b090', '#c8937a'], canto: '#f8d4b4', pozo: '#a8705c' },
  { cielo: ['#1c1838', '#14112a'], lejos: ['#3a3468', '#302a58'], suelo: ['#7a80bc', '#666ca8'], canto: '#a4acdf', pozo: '#4c5088' },
];
const tierra = (x, y, r) => [
  ...[[-0.3, -0.35, 0.36, 0.26], [0.3, 0.1, 0.3, 0.42], [-0.35, 0.5, 0.3, 0.2]].map(([a, b, w, h]) => gordo(both(ball(x + a * r, y + b * r, w * r, h * r), ball(x, y, r * 0.96)), '#6fcf5a', 9, { bevel: 2 })),
  ...[[-0.5, 0.1, 0.4], [0.2, -0.62, 0.36], [0.35, 0.66, 0.4]].map(([a, b, w]) => pieza(both(box(x + a * r, y + b * r, w * r, 1.6, 1.5), ball(x, y, r)), BLANCO, 11)),
  gordo(ball(x, y, r), tono('#3f9ae8', '#2a7fd0', 44020), 6, { bevel: r * 0.5, shine: 0.6 }),
];
const saturno = (x, y, r) => [
  gordo(both(ball(x, y, r), box(x, y - r, r * 2, r, 0)), '#f0b060', 9, { bevel: r * 0.4 }),
  gordo(cut(ball(x, y, r * 2, r * 0.5), ball(x, y, r * 1.45, r * 0.26)), '#e88ad0', 8, { bevel: 1.2 }), gordo(ball(x, y, r), '#ffc878', 6, { bevel: r * 0.4 }),
];
const satelite = (x, y) => [gordo(ball(x, y, 4.4), '#e4e8f0', 9), ...[-1, 1].flatMap((d) => [pieza(stick(x + d * 9, y - 3, x + d * 9, y + 3, 0.4), BLANCO, 9), gordo(box(x + d * 10.6, y, 4.8, 3.2, 0.6), '#4a90e0', 7, { bevel: 0.8 })]), pieza(stick(x - 8, y, x + 8, y, 0.9), '#a8b0c0', 5), pieza(stick(x, y, x + 3, y - 9, 0.6), '#a8b0c0', 5), pieza(ball(x + 3, y - 9, 1.4), '#ff5a4a', 7)];

const luna = (n) => () => {
  const { cielo, lejos, suelo, canto, pozo } = LUNAS[n];
  const { suelo: P, pistas } = TERRENOS[n];
  const alto = (x) => { const i = Math.max(1, P.findIndex((p) => p[0] >= x)); const [[ax, ay], [bx, by]] = [P[i - 1], P[i]]; return ay + ((by - ay) * (x - ax)) / (bx - ax); };
  const tierraFirme = (dy) => poly([[-9, P[0][1] + dy], ...P.map(([x, y]) => [x, y + dy]), [489, P.at(-1)[1] + dy], [489, 280], [-9, 280]], 0);
  const r = (k) => hash(k, n, 44100);
  // Los pozos, todos adentro de la tierra: que no parezcan un lugar donde bajar.
  const pozos = Array.from({ length: 26 }, (_, k) => ({ x: 12 + r(k) * 456, t: r(k + 50), w: 4 + r(k + 100) * 8 })).map((p) => ({ ...p, y: alto(p.x) + 20 + p.t * 50 })).filter((p) => p.y < 264 && [-1, 1].every((d) => alto(Math.max(0, Math.min(480, p.x + d * p.w))) < p.y - 9));
  const pista = ([x0, x1]) => {
    const [c, w, y] = [(x0 + x1) / 2, (x1 - x0) / 2, alto(x1)];
    return [
      ...[-1, 1].map((d) => ({ ...gordo(ball(c + d * (w + 1), y + 2, 2.4), '#ff6a4a', 20, { bevel: 1.6, shine: 1 }), lit: hex('#ff9a7a') })),
      ...Array.from({ length: Math.floor(w / 5) }, (_, i) => c - w + 5 + i * 10).map((x) => pieza(poly([[x - 2, y + 0.8], [x + 2, y + 0.8], [x - 0.4, y + 4.6], [x - 4, y + 4.6]], 0.2), NEGRO, 17)),
      gordo(box(c, y + 2.8, w + 0.6, 2.6, 1), ORO, 15, { bevel: 1, shine: 0.6, cast: 4 }),
    ];
  };
  const cristal = ([x, s, c]) => { const y = alto(x); return [[-3, 7, -0.3], [3, 8, 0.3], [0, 12, 0]].map(([d, h, k]) => ({ ...gordo(poly([[x + d * s - 2 * s, y + 3], [x + d * s + 2 * s, y + 3], [x + (d + k * h + 1) * s, y - h * s * 0.8], [x + (d + k * h) * s, y - h * s]], 0.4), c, 10, { bevel: 1.2, shine: 1 }), lit: mixColor(hex(c), hex(BLANCO), 0.2) })); };
  const astros = [[tierra(388, 66, 24), satelite(110, 74)], [saturno(98, 72, 15), tierra(424, 52, 12)], [saturno(410, 60, 11), satelite(300, 52)]][n];
  return model(480, 270, [
    ...pistas.map(pista), ...(n === 2 ? [[104, 1, '#6ff0d0'], [226, 0.9, '#ff8ae0'], [349, 1, '#6ff0d0'], [468, 0.9, '#ff8ae0'], [7, 0.8, '#ff8ae0']].map(cristal) : []),
    ...pozos.flatMap(({ x, y, w }) => [pieza(ball(x + 0.6, y + 0.7, w * 0.76, w * 0.34), pozo, 12, { cast: 0 }), gordo(ball(x, y, w, w * 0.5), canto, 11, { bevel: 1.4, cast: 1 })]),
    pieza(tierraFirme(5), tono(...suelo, 44030 + n, 16), 9, { bevel: 2, skin: 0.9 }), gordo(tierraFirme(0), canto, 8, { bevel: 2.4, cast: 6 }),
    ...[[40, 236, 90, 74], [180, 246, 80, 96], [300, 240, 74, 70], [430, 250, 96, 92]].map(([x, y, w, h], k) => gordo(ball(x + n * 22, y, w, h), tono(...lejos, 44050 + k, 14), 4 + (k % 2), { bevel: 5, cast: 4 })),
    astros,
    ...Array.from({ length: 54 }, (_, k) => [r(k + 200) * 480, r(k + 300) * 190, r(k + 400)]).map(([x, y, s], k) => ({ ...pieza(s > 0.8 ? estrella5(x, y, 3.2) : ball(x, y, 0.6 + s * 0.7), k % 4 ? '#fff6d0' : '#bfe4ff', 3.4, { cast: 0 }), lit: hex('#fff6d8') })),
    pieza(box(240, 135, 246, 141, 0), tono(...cielo, 44010 + n, 40), 2, { bevel: 0.3, skin: 0.5 }),
  ], { seed: 44000 + n });
};

// ---------------------------------------------------------------- la nave (32 × 34: las patas apoyan en y = 32)

const PIEL = '#d89a70';
const cara = (gesto) => {
  const [x, y] = [17, 13.4];
  return [
    ...[-1, 1].flatMap((d) => (gesto === 'bien' ? [pieza(cut(ball(x + d * 2.3, y - 0.2, 1.3, 1.3), ball(x + d * 2.3, y + 0.9, 1.3, 1.2)), NEGRO, 24)] : [pieza(ball(x + d * 2.3 + (gesto === 'uy' ? 0 : 0.3), y - 0.3, 0.75, 0.95), NEGRO, 24), pieza(ball(x + d * 2.3, y - 0.3, 1.6, gesto === 'uy' ? 2.1 : 1.8), BLANCO, 22)])),
    ...[-1, 1].map((d) => pieza(ball(x + d * 3.8, y + 2, 1.1, 0.8), '#f07a6a', 21)),
    gesto === 'uy' ? pieza(ball(x, y + 3.2, 1.2, 1.5), '#7a2430', 22) : pieza(cut(ball(x, y + 2, 2.2, 2), box(x, y + 0.5, 3, 1.7, 0)), '#7a2430', 22),
    gordo(both(ball(x, y - 4.4, 6, 3.2), ball(x, y, 6.2)), '#4a2a1a', 20, { bevel: 1.4 }), gordo(ball(x, y + 0.4, 5.6, 5.4), PIEL, 18, { bevel: 2.4 }),
  ];
};
const nave = (gesto) => () => model(32, 34, [
  cara(gesto),
  pieza(ball(17, 13.2, 6.5), '#6ac8ec', 14), gordo(cut(ball(17, 13.2, 8.4), ball(17, 13.2, 6.4)), '#ff7a3a', 19, { bevel: 1.4, shine: 0.6 }),
  gordo(ball(16, 1.8, 1.6), '#e8432f', 18, { shine: 1, bevel: 1.2 }),
  ...[8, 13, 19, 24].map((x) => pieza(ball(x, 24.4, 0.9), ORO, 17)), gordo(box(16, 24.4, 11.4, 1.9, 1.4), '#e8567a', 15, { bevel: 1.2 }),
  gordo(join(3, ball(16, 13.6, 13.4, 11.6), box(16, 21, 10.6, 4.4, 3)), tono('#fbfcff', '#e6eaf4', 44210), 11, { bevel: 6, shine: 0.6 }),
  ...[-1, 1].flatMap((d) => [gordo(ball(16 + d * 13.4, 18.6, 2.4, 2.8), '#8a94a8', 9, { bevel: 1.6 }), gordo(ball(16 + d * 12, 31, 3.4, 1.6), '#8a94a8', 10, { bevel: 1 }), gordo(stick(16 + d * 7, 24, 16 + d * 12, 30.4, 1.3), '#b4bccc', 7, { bevel: 1 })]),
  gordo(poly([[11, 25], [21, 25], [23, 29.6], [9, 29.6]], 0.6), '#5a6478', 6, { bevel: 1.4 }),
], { seed: 44210 });

const llama = (h) => () => model(14, 24, [
  { ...gordo(join(1, ball(7, 4, 2.2, 3), poly([[5, 4], [9, 4], [7, 4 + h * 0.5]], 0.4)), '#fff6c0', 9, { bevel: 1.6, cast: 0 }), lit: hex('#fffbe0') },
  { ...gordo(join(1.4, ball(7, 4, 3.6, 3.8), poly([[3.8, 5], [10.2, 5], [7, 4 + h * 0.78]], 0.6)), '#ffc83a', 7, { bevel: 2, cast: 0 }), lit: hex('#ffdc6a') },
  { ...gordo(join(2, ball(7, 4.4, 5, 4.2), poly([[2.6, 6], [11.4, 6], [7, 4 + h]], 0.8)), '#ff7a2a', 5, { bevel: 2, cast: 0 }), lit: hex('#ff9a4a') },
], { seed: 44220 });

// ---------------------------------------------------------------- lo demás

const cuerpo = (x, y, s) => join(1.2, ball(x + 0.4 * s, y - 6.4 * s, 1.5 * s), ball(x, y - 3.4 * s, 4 * s, 2.6 * s), ball(x, y + 0.6 * s, 6.4 * s, 3 * s), ball(x, y + 4.4 * s, 8 * s, 2.8 * s));
const ojos = (x, y, s) => [-1, 1].flatMap((d) => [pieza(ball(x + d * 2.2 * s, y, 0.9 * s, 1.1 * s), NEGRO, 26), pieza(ball(x + d * 2.2 * s, y - 0.2 * s, 1.9 * s, 2.1 * s), BLANCO, 24)]);
const MARRON = tono('#8a5228', '#6e3e1c', 44230, 5);
const flota = (a) => () => model(28, 28, [
  { ...pieza(ball(8.4, 7.6, 2.6, 1.8), BLANCO, 34), a: 0.9 }, { ...pieza(cut(ball(14, 14, 13), ball(14, 14, 11.6)), '#c8f0ff', 30, { shine: 1 }), a: 0.95 },
  ojos(14, 13.4, 1), pieza(ball(14, 17.6, 1.2, a ? 1.5 : 0.8), '#3a1a10', 24), gordo(cuerpo(14, 14.6, 0.98), MARRON, 18, { bevel: 3, shine: 0.7 }), { ...pieza(ball(14, 14, 12.4), '#8ac8f0', 3, { cast: 0 }), a: 0.4 },
], { seed: 44230 });
const bandera = (a) => () => model(30, 34, [
  pieza(estrella5(16, 9.4 + a * 0.8, 3.4), ORO, 14), gordo(poly([[6, 3], [17, 3 + a * 2], [27, 3 - a], [27, 15 - a], [17, 15 + a * 2], [6, 15]], 0.8), '#e8567a', 10, { bevel: 1.6 }), gordo(ball(5.4, 2.4, 1.7), ORO, 13, { shine: 1, bevel: 1 }), gordo(stick(5.4, 3, 5.4, 33, 0.9), '#f0e4c8', 8, { bevel: 0.8 }),
], { seed: 44240 });
const cosas = {
  nave: nave('normal'), naveUy: nave('uy'), naveBien: nave('bien'), llama0: llama(13), llama1: llama(18),
  chorro: () => model(12, 8, [{ ...gordo(join(1, ball(3.4, 4, 2.6, 2.4), poly([[3, 1.8], [3, 6.2], [11, 4]], 0.4)), '#d8f4ff', 6, { bevel: 1.6, cast: 0 }), lit: hex('#f0fbff') }], { seed: 44222 }),
  flota0: flota(0), flota1: flota(1),
  sorete: () => model(24, 20, [ojos(12, 11, 0.96), pieza(cut(ball(12, 14.2, 2, 1.6), box(12, 12.8, 3, 1.4, 0)), '#3a1a10', 24), gordo(cuerpo(12, 11.8, 1.12), MARRON, 14, { bevel: 3.4, shine: 0.7 })], { seed: 44232 }),
  bandera0: bandera(0), bandera1: bandera(1),
  polvo: () => model(12, 12, [gordo(join(2, ball(5, 7, 3.4), ball(8, 6, 2.8), ball(6, 4, 2.6)), '#e8e2f2', 5, { bevel: 2.4, cast: 0 })], { seed: 44250 }),
  gancho: () => model(16, 18, [gordo(join(0, stick(8, 9, 8, 12, 1.2), cut(ball(6, 13, 4.4), join(0, ball(6, 13, 2.2), box(4, 10, 3.6, 3, 0)))), '#c4ccd8', 8, { bevel: 1, shine: 0.8 }), gordo(box(8, 5, 4.4, 4, 1.4), ORO, 9, { bevel: 1.4 })], { seed: 44252 }),
  flecha: () => model(18, 14, [gordo(poly([[2, 2], [16, 2], [9, 12]], 1), '#ffe14d', 8, { bevel: 2, shine: 0.8, cast: 2 })], { seed: 42318 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};

const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'alunizaje', pieces: { luna0: luna(0), luna1: luna(1), luna2: luna(2) }, atlases: { cosas, astro: suelto(46, 58, 22)(ASTRO) } });
