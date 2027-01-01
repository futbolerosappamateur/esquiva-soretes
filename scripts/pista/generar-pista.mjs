// Los dibujos de «La pista de autitos», de plastilina → public/assets/pista (npm run pista).
//
//   npm run pista               todo
//   npm run pista -- cosas      sólo ese atlas (cosas, autos, ella) o esa pieza (circuito0, circuito1, circuito2)
//   npm run pista -- --rapido   una pasada de prueba, con menos detalle
//
// La pista de cada circuito se dibuja sobre los mismos puntos por los que anda el autito (src/pista).
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model as modelo, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor } from '../plastilina/plastilina.mjs';
import { CIRCUITOS, PISTA, TRAZADOS } from '../../src/pista/pistaTuning.ts';
import { ELLA } from './figuras.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const TAU = Math.PI * 2;
const tono = (a, b, s, k = 9) => (x, y) => mixColor(hex(a), hex(b), clamp(0.45 + fbm(x, y, k, 3, s)));
const pieza = (d, color, tall, more = {}) => ({ d, color: typeof color === 'string' ? hex(color) : color, tall, bevel: 1, skin: 0.1, ...more });
const gordo = (d, color, tall, more = {}) => pieza(d, color, tall, { bevel: 3, skin: 0.3, shine: 0.3, cast: 3, ...more });
const linea = (r, ...p) => join(0, ...p.slice(1).map((b, i) => stick(...p[i], ...b, r)));
const [NEGRO, BLANCO, ORO] = ['#2b2730', '#ffffff', '#ffcf3a'];
const COLORES = ['#e8432f', '#ffcf3a', '#4f9af0', '#5ab84a', '#a870f0', '#ff8ab4'];
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const estrella5 = (x, y, r) => poly(Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? r * 0.46 : r, -Math.PI / 2 + (i * TAU) / 10)), 0.4);

// ---------------------------------------------------------------- la pista

/** Dónde cae cada lugar de la mesa respecto de la pista: a qué distancia (con signo) y a qué altura de la vuelta. */
function medidor(t) {
  const m = t.puntos.length;
  const [LADO, COLS] = [4, 122];
  const cerca = new Int32Array(COLS * 70).map((_, c) => {
    const [x, y] = [(c % COLS) * LADO + 2, Math.floor(c / COLS) * LADO + 2];
    let [mejor, cual] = [Infinity, 0];
    for (let i = 0; i < m; i++) { const d = (t.puntos[i].x - x) ** 2 + (t.puntos[i].y - y) ** 2; if (d < mejor) [mejor, cual] = [d, i]; }
    return cual;
  });
  return (x, y) => {
    const c = cerca[clamp(Math.floor(y / LADO), 0, 69) * COLS + clamp(Math.floor(x / LADO), 0, COLS - 1)];
    let [mejor, out] = [Infinity, null];
    for (let q = c - 4; q <= c + 4; q++) {
      const [a, b] = [t.puntos[(q + m) % m], t.puntos[(q + 1 + m) % m]];
      const k = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (t.paso * t.paso));
      const [dx, dy] = [x - a.x - (b.x - a.x) * k, y - a.y - (b.y - a.y) * k];
      const d = Math.hypot(dx, dy);
      if (d < mejor) { mejor = d; out = { d: d * Math.sign(dy * Math.cos(a.a) - dx * Math.sin(a.a) || 1), s: (((q + k) * t.paso) % t.largo + t.largo) % t.largo, k: a.k }; }
    }
    return out;
  };
}
const TODO = [0, 0, 480, 270];
/** La pista de plástico: la ranura, las tiras de metal, los pianitos de las curvas y la meta a cuadros. */
function pista(t) {
  const en = medidor(t);
  const A = PISTA.ancho;
  const franja = (centro, r) => within((x, y) => { const q = en(x, y); return r - Math.abs(Math.abs(q.d) - centro); }, TODO);
  const meta = (x, y) => { const q = en(x, y); const s = q.s > t.largo / 2 ? q.s - t.largo : q.s; return Math.min(4.4 - Math.abs(s), A - 1 - Math.abs(q.d)); };
  return [
    pieza(franja(0, 0.75), '#1c1a24', 12.4, { bevel: 0.3, skin: 0 }),
    pieza(within(meta, TODO), (x, y) => { const q = en(x, y); const s = q.s > t.largo / 2 ? q.s - t.largo : q.s; return hex((Math.floor((s + 44) / 2.93) + Math.floor((q.d + 44) / 2.93)) % 2 ? NEGRO : BLANCO); }, 12.2, { bevel: 0.4, skin: 0.1 }),
    pieza(franja(2.7, 0.62), '#c8d0dc', 12.3, { bevel: 0.4, skin: 0, shine: 1 }),
    pieza(within((x, y) => { const q = en(x, y); return Math.min(1.5 - Math.abs(Math.abs(q.d) - A + 0.7), (Math.abs(q.k) - 0.0125) * 400); }, TODO), (x, y) => hex(Math.floor(en(x, y).s / 7) % 2 ? '#e8432f' : '#fff6ee'), 12.6, { bevel: 0.7, shine: 0.5, cast: 2 }),
    gordo(within((x, y) => A - Math.abs(en(x, y).d), TODO), tono('#565a6c', '#666b7e', 59001, 12), 11, { bevel: 1.6, shine: 0.3, cast: 4 }),
  ];
}

// ---------------------------------------------------------------- lo que hay arriba de la mesa

const taco = (x, y, r, col, giro = 0) => [pieza(ball(x, y - 1, r * 0.42), BLANCO, 9.4, { skin: 0.2 }), gordo(box(x, y - 1, r, r, 1.6, giro), col, 8, { bevel: 2, shine: 0.5, cast: 5 })];
const crayon = (x0, y0, x1, y1, col) => { const a = Math.atan2(y1 - y0, x1 - x0); const p = (k, d) => [x0 + (x1 - x0) * k - Math.sin(a) * d, y0 + (y1 - y0) * k + Math.cos(a) * d]; return [pieza(linea(3.6, p(0.16, 0), p(0.2, 0)), BLANCO, 8.8), pieza(linea(3.6, p(0.74, 0), p(0.78, 0)), BLANCO, 8.8), gordo(linea(3.3, [x0, y0], p(0.9, 0)), col, 8, { bevel: 2.4, shine: 0.5, cast: 4 }), gordo(poly([p(0.9, 2.2), p(0.9, -2.2), p(1.02, 0)], 0.7), col, 7.6, { bevel: 1.4 })]; };
const cono = (x, y) => [pieza(box(x, y - 5, 2.6, 1.3, 0.4), BLANCO, 9.6), gordo(poly([[x - 3.8, y], [x + 3.8, y], [x + 1, y - 11], [x - 1, y - 11]], 0.8), '#ff7a1e', 9, { bevel: 2, cast: 5 }), gordo(box(x, y + 1, 6.4, 2, 1), '#e05a10', 8, { bevel: 1, cast: 3 })];
/** Gomas de mentira, apiladas en la parte de afuera de una curva. */
const gomas = (lista) => lista.map(([x, y], i) => [pieza(ball(x, y, 1.9), '#1c1a24', 9), gordo(ball(x, y, 4.6), i % 2 ? '#fff6ee' : '#e8432f', 8, { bevel: 2.2, cast: 3 })]);
/** El gato, que se durmió en el medio de la carrera. */
const gato = (x, y, a, b) => [
  ...[-1, 1].map((d) => pieza(linea(0.6, [x - 22 + d * 4 - 2, y - 3], [x - 22 + d * 4, y - 2], [x - 22 + d * 4 + 2, y - 3]), NEGRO, 15)), pieza(ball(x - 22, y + 0.6, 1.3, 0.9), '#ff8aa0', 15.4), ...[-1, 1].flatMap((d) => [1, 3.2].map((k) => pieza(stick(x - 22 + d * 4, y + k, x - 22 + d * 12, y + k * 1.5 - 1.5, 0.35), BLANCO, 15))),
  ...[-1, 1].map((d) => gordo(poly([[x - 22 + d * 3, y - 8], [x - 22 + d * 9, y - 6], [x - 22 + d * 8, y - 14]], 0.8), a, 11, { bevel: 2 })), gordo(ball(x - 22, y - 1, 11, 9.4), a, 13, { bevel: 5, skin: 0.9 }),
  ...[-6, 3, 12].map((d) => pieza(linea(1.5, [x + d, y - 15], [x + d + 2, y - 8]), b, 12.4, { skin: 0.8 })), gordo(linea(3.6, [x + 24, y + 4], [x + 16, y + 13], [x, y + 14], [x - 12, y + 11]), b, 12, { bevel: 3, skin: 0.9, cast: 3 }), gordo(ball(x + 4, y, 25, 16), a, 11, { bevel: 9, skin: 0.9, cast: 6 }),
];
/** Público de tacos y bolitas, con su gradita. */
const publico = (x, y, n, s) => [...Array.from({ length: n }, (_, k) => { const [px, py] = [x + (k - (n - 1) / 2) * 11, y - 5 - (k % 2) * 2]; return [[-1, 1].map((d) => pieza(ball(px + d * 1.7, py - 1, 0.7, 1), NEGRO, 12)), pieza(linea(0.5, [px - 1.6, py + 1.6], [px, py + 2.4], [px + 1.6, py + 1.6]), NEGRO, 12), gordo(ball(px, py, 4.6), ['#f4c8a0', '#8e5636', '#e0a878', '#c88a5a'][(k + s) % 4], 9.6, { bevel: 3 }), gordo(box(px, py + 7.4, 4.4, 4, 2), COLORES[(k + s) % 6], 8.8, { bevel: 2 })]; }), gordo(box(x, y + 6, n * 5.5 + 5, 4, 1.4), '#c98d4e', 10, { bevel: 1.4, cast: 5 })];
const madera = (a, b) => (x, y) => { const f = Math.floor(y / 27); const q = fbm(x * 0.12 + f * 31, y * 1.4, 5, 3, 59020 + f); return Math.abs(y - f * 27) < 0.8 || Math.abs(((x + f * 97) % 190) - 1) < 0.8 ? mixColor(hex(a), hex('#3a2014'), 0.45) : mixColor(hex(a), hex(b), clamp(0.5 + q)); };
const alfombra = (x, y, rx, ry, a, b, s) => [pieza(cut(box(x, y, rx - 7, ry - 7, 22), box(x, y, rx - 10, ry - 10, 20)), b, 2.6, { skin: 0.9, bevel: 0.8 }), pieza(box(x, y, rx, ry, 26), tono(a, a, s), 2, { skin: 1, bevel: 1.4, cast: 2 })];

const CIRCUITO = [
  () => [gato(276, 152, '#ff9a3a', '#e0701a'), publico(172, 118, 5, 0), taco(354, 110, 9, '#4f9af0', 0.2), taco(374, 116, 8, '#ffcf3a', -0.15), taco(363, 98, 7, '#e8432f', 0.4), crayon(176, 190, 230, 200, '#5ab84a'), crayon(352, 196, 392, 176, '#a870f0'), cono(132, 158), gomas([[458, 92], [462, 104], [463, 117]]), alfombra(240, 148, 236, 118, '#8ad0a8', '#e8fff0', 59030)],
  () => [publico(176, 128, 4, 1), taco(184, 176, 8, '#5ab84a', 0.3), cono(140, 106), cono(128, 190), crayon(336, 190, 384, 184, '#e8432f'), crayon(316, 126, 344, 108, '#ffcf3a'), publico(352, 158, 5, 3), gomas([[246, 250], [258, 247], [270, 247], [282, 250]]), taco(266, 62, 7, '#ff8ab4', 0.2), taco(268, 46, 6, '#4f9af0', -0.3), alfombra(240, 148, 236, 118, '#8ab8f0', '#eaf4ff', 59031)],
  () => [crayon(284, 98, 322, 97, '#4f9af0'), crayon(384, 99, 352, 97, '#ffcf3a'), publico(164, 124, 4, 2), taco(160, 168, 9, '#e8432f', 0.2), taco(180, 173, 7, '#ffcf3a', -0.3), taco(168, 153, 6, '#4f9af0', 0.5), cono(164, 206), cono(182, 204), crayon(280, 156, 332, 155, '#5ab84a'), crayon(396, 158, 350, 154, '#ff8ab4'), crayon(300, 211, 366, 212, '#a870f0'), gomas([[460, 84], [463, 96], [461, 108], [460, 199], [463, 211], [461, 223]]), alfombra(240, 148, 236, 118, '#f4b87a', '#fff4e0', 59032)],
];
const circuito = (i) => () => model(480, 270, [pista(TRAZADOS[i]), CIRCUITO[i](), pieza(box(240, 135, 246, 141, 0), madera(['#b8804a', '#a86a4a', '#8a7a9a'][i], ['#cc9660', '#bc805c', '#9e8eae'][i]), 1, { bevel: 0.2, skin: 0.4 })], { seed: 59000 + i });

// ---------------------------------------------------------------- el autito, mirando para cada lado

const C = 18;
/** Las partes, giradas alrededor del centro: la luz queda siempre en el mismo lugar. */
const girar = (partes, a) => { const [c, s] = [Math.cos(a), Math.sin(a)]; const q = (f) => (x, y, ...r) => f(C + (x - C) * c + (y - C) * s, C - (x - C) * s + (y - C) * c, ...r); return partes.flat(9).map((p) => ({ ...p, d: q(p.d), ...(typeof p.color === 'function' ? { color: q(p.color) } : {}) })); };
/** De arriba, con la trompa a la derecha: un fórmula colorado con su piloto. */
const bolido = () => [
  pieza(ball(C + 1.4, C, 1.9, 2.2), '#8ae0ff', 15, { shine: 1 }), gordo(ball(C - 0.4, C, 3.1, 3), ORO, 13, { bevel: 2, shine: 0.9, cast: 2 }), pieza(ball(C + 0.4, C, 4.6, 3.8), '#4a1420', 9.6),
  pieza(box(C + 8, C, 1.9, 1.2, 0.8), BLANCO, 10.4), gordo(box(C - 12.4, C, 1.6, 6.8, 1), ORO, 10, { bevel: 1, shine: 0.7, cast: 3 }), gordo(box(C + 12.4, C, 1.4, 6.4, 1), ORO, 7, { bevel: 1, shine: 0.7, cast: 2 }),
  gordo(join(2, box(C - 3, C, 8.6, 4.3, 3), poly([[C + 2, C - 3], [C + 2, C + 3], [C + 12.6, C + 0.8], [C + 12.6, C - 0.8]], 1), box(C - 3.4, C, 4.4, 5.8, 2.4)), '#e8303a', 9, { bevel: 2.6, shine: 0.9, cast: 3 }),
  ...[[-8.4, 7], [8, 6.4]].flatMap(([x, y]) => [-1, 1].map((d) => gordo(box(C + x, C + d * y, 3.3, 2.1, 1), '#35323e', 7, { bevel: 1.2, shine: 0.3, cast: 3 }))), pieza(box(C - 8.4, C, 0.9, 7, 0.4), '#8a94a8', 5), pieza(box(C + 8, C, 0.8, 6.4, 0.4), '#8a94a8', 5),
];
const GIROS = 32;
const autos = Object.fromEntries(Array.from({ length: GIROS }, (_, k) => [`auto${k}`, () => model(36, 36, girar(bolido(), (k * TAU) / GIROS), { seed: 59040 })]));

// ---------------------------------------------------------------- lo demás

/** El sorete a cuerda, de costado, con su llave y sus patitas (22 × 25; los pies, en y = 22). */
const cuerda = (k) => () => { const y = k ? 0.6 : 0; return model(24, 25, [
  pieza(linea(0.7, [9.6, 14.4 - y], [12, 15.6 - y], [14.4, 14.4 - y]), '#3a1a10', 20), [-1, 1].flatMap((d) => [pieza(ball(12 + d * 2.6, 10.8 - y, 0.9, 1.2), NEGRO, 20), pieza(ball(12 + d * 2.6, 10.8 - y, 1.9, 2.2), BLANCO, 18)]),
  gordo(join(0.6, ball(12.4, 3.4 - y, 1.7, 1.9), stick(12.4, 3 - y, 13.8, 1.8 - y, 0.7)), '#8a5630', 15, { bevel: 1.2, shine: 0.6 }), gordo(ball(12, 7.4 - y, 4.6, 2.9), '#84502c', 14, { bevel: 2, shine: 0.6 }), gordo(ball(12, 12 - y, 6.6, 3.6), '#7e4a28', 13, { bevel: 2.4, shine: 0.6, cast: 2 }), gordo(ball(12, 17 - y, 8, 4), '#724020', 12, { bevel: 2.6, shine: 0.6, cast: 2 }),
  gordo(cut(ball(21, 11 - y, 2.8, 3.6), ball(21, 11 - y, 1, 1.7)), ORO, 9, { bevel: 1, shine: 1 }), gordo(stick(17, 13 - y, 21, 13 - y, 0.9), ORO, 8, { bevel: 0.7, shine: 1 }),
  ...[-1, 1].map((d) => gordo(ball(12 + d * 4, 21.6 - ((d > 0) === (k > 0) ? 1.6 : 0), 3, 1.7), '#ff8a3a', 8, { bevel: 1.2, shine: 0.6 })),
], { seed: 59050 }); };
const cosas = {
  cuerda0: cuerda(0), cuerda1: cuerda(1),
  sombra: () => model(28, 18, [pieza(box(14, 9, 12, 7, 4), '#1a1626', 1, { bevel: 0.2, skin: 0, flat: true })], { seed: 59053 }),
  humo: () => model(12, 12, [gordo(join(1, ball(6, 6, 3.6), ball(3.6, 7, 2.4), ball(8.4, 7.2, 2.4), ball(6.6, 3.8, 2.4)), '#f4f0fa', 5, { bevel: 2.4, skin: 0.8 })], { seed: 59054 }),
  vida: () => model(18, 14, [pieza(ball(8.4, 4.8, 1.7, 1.5), '#8ae0ff', 14, { shine: 1 }), gordo(ball(7.4, 5, 2.9, 2.8), ORO, 12, { bevel: 1.6, shine: 0.8 }), ...[4.4, 13].map((x) => [pieza(ball(x, 10.4, 1.1), '#c8d0dc', 14), gordo(ball(x, 10.4, 2.7), '#35323e', 12, { bevel: 1.2 })]), gordo(box(2, 5, 1.4, 1.6, 0.5), ORO, 10, { bevel: 0.8 }), gordo(join(1, box(7, 8.4, 5.6, 2, 1.4), poly([[9, 7], [9, 10], [17, 10]], 0.5)), '#e8303a', 10, { bevel: 1.6, shine: 0.9 })], { seed: 59055 }),
  rayo: () => model(10, 14, [gordo(poly([[6.4, 1.4], [2, 8], [4.8, 8], [3.6, 12.6], [8.2, 5.8], [5.4, 5.8]], 0.6), ORO, 8, { bevel: 1.2, shine: 0.9 })], { seed: 59056 }),
  star: () => model(12, 12, [{ d: estrella5(6, 6.3, 5.4), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9870 }),
};
const suelto = (w, h, cx) => (o) => Object.fromEntries(Object.entries(o).map(([n, make]) => [n, () => sculpt(w, h, make(), { ground: h - 3, cx })]));
await generar({ script: import.meta.url, carpeta: 'pista', pieces: Object.fromEntries(CIRCUITOS.map((_, i) => [`circuito${i}`, circuito(i)])), atlases: { cosas, autos, ella: suelto(108, 132, 46)(ELLA) } });
