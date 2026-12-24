// Las piezas que se usan en más de un lugar (los íconos de la tienda, el marcador, los avisos de
// la casa): cada función devuelve sus partes, de adelante hacia atrás, para model o place
// (scripts/plastilina/formas.mjs).
import { ball, both, box, cut, join, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, mixColor, noise, range, roundEdge, smooth } from '../plastilina/plastilina.mjs';

const pieza = (w, h, parts, { seed }) => ({ w, h, parts, seed });

/** Abombado de cilindro parado, con el eje en `cx`. */
export const barrel = (cx, r, tall) => (x) => tall * Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2));

// ================================================================== los objetos de la tienda

export function broche() {
  const wood = (seed) => (x, y) => {
    const grain = fbm(x * 2.2, y * 0.35, 1.6, 2, seed);
    return mixColor(hex('#dfa765'), hex('#a8702f'), clamp(0.28 + 0.75 * grain));
  };
  // El hueco del agarre y la boca, entre las dos maderitas.
  const mouth = join(0, ball(7, 11.6, 1.15, 1.5), box(7, 14.6, 0.32, 2.2, 0.2));
  const leg = (dir) => cut(join(0.4, box(7 + dir * 2.05, 8, 1.75, 7.2, 1, dir * 0.09), box(7 + dir * 2.6, 2.6, 1.6, 2, 0.9, dir * 0.16)), mouth);
  return pieza(
    14,
    16,
    [
      // El resorte: vueltas de alambre.
      { d: box(7, 6.7, 5.2, 1.65, 1.1), color: hex('#b4bac6'), h: (x, y, d) => 1.5 * roundEdge(d, 1.4) + 0.5 * Math.abs(Math.sin(x * 2.3)), shine: 0.55, skin: 0.3 },
      { d: leg(-1), color: wood(11), tall: 1.3, bevel: 1.2 },
      { d: leg(1), color: wood(17), tall: 1.3, bevel: 1.2 },
    ],
    { seed: 10 },
  );
}

export function espinaca() {
  const round = barrel(7, 6.4, 2.9);
  const turn = -0.75;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  // La hoja de la etiqueta, en diagonal.
  const along = (x, y) => (x - 7) * c + (y - 8.4) * s;
  const across = (x, y) => -(x - 7) * s + (y - 8.4) * c;
  const leaf = (x, y) => both(ball(0, 2.1, 3.9), ball(0, -2.1, 3.9))(along(x, y), across(x, y));
  return pieza(
    14,
    16,
    [
      { d: stick(4.2, 11.4, 5.4, 10.1, 0.42), color: hex('#d3e98f'), h: (x, y, d) => round(x) + 0.9 + 0.4 * roundEdge(d, 0.4), skin: 0.2 },
      {
        d: leaf,
        color: (x, y) => mixColor(hex('#d8ee96'), hex('#6f9a3c'), 0.85 * smooth(0.3, 0.08, Math.abs(across(x, y)))),
        h: (x, y, d) => round(x) + 0.6 + 0.7 * roundEdge(d, 0.7) - 0.35 * smooth(0.35, 0, Math.abs(across(x, y))) + 0.12 * Math.sin((along(x, y) + Math.abs(across(x, y))) * 5),
        skin: 0.3,
      },
      // Los rebordes de arriba y de abajo.
      { d: box(7, 14.4, 6.05, 0.95, 0.9), color: hex('#aeb5c1'), h: (x, y, d) => round(x) + 0.8 * roundEdge(d, 0.9), shine: 0.5, skin: 0.3 },
      { d: ball(7, 1.95, 5.3, 1.05), color: hex('#d9dde4'), tall: 0.35, bevel: 0.7, shine: 0.4, skin: 0.5 },
      { d: box(7, 2.25, 6.05, 1.35, 1.2), color: hex('#b7bdc8'), h: (x, y, d) => round(x) + 0.8 * roundEdge(d, 0.9), shine: 0.5, skin: 0.3 },
      { d: box(7, 8.35, 5.95, 4.3, 0.5), color: hex('#3c9a48'), h: (x, y, d) => round(x) + 0.45 * roundEdge(d, 0.6), skin: 0.8 },
      { d: box(7, 8.2, 5.7, 6.6, 1), color: hex('#b7bdc8'), h: (x, y) => round(x) + 0.16 * Math.sin(y * 4.4), shine: 0.5, skin: 0.3 },
    ],
    { seed: 40 },
  );
}

export function botas() {
  const boot = (dx, dy, light, base, band) => {
    const shaft = box(dx + 3.7, dy + 5.4, 2.75, 5, 1.1);
    const foot = join(0, box(dx + 6, dy + 10.2, 4.7, 2.3, 2.2), ball(dx + 8, dy + 9.9, 3, 2.6));
    return [
      { d: box(dx + 3.7, dy + 1.35, 3.1, 1, 0.85), color: hex(band), tall: 1, bevel: 0.9, shine: 0.25 },
      { d: box(dx + 5.9, dy + 12.35, 5.1, 0.95, 0.75), color: hex(base).map((c) => c * 0.62), tall: 0.9, bevel: 0.8 },
      { d: join(1.6, shaft, foot), color: (x, y) => mixColor(hex(light), hex(base), smooth(dy + 2, dy + 12, y)), h: (x, y, d) => 2.2 * roundEdge(d, 2.3), shine: 0.35 },
    ];
  };
  return pieza(16, 14, [...boot(0.2, 0.3, '#ffd84a', '#f2b11e', '#dd4433'), ...boot(4.6, 0, '#eebb2c', '#d99a18', '#b93528')], { seed: 70 });
}

export function alfajor() {
  const crumbs = (x, y, seed) => 0.28 * fbm(x, y, 1, 2, seed);
  const flakes = Array.from({ length: 34 }, (_, k) => {
    const r = (n) => hash(k, n, 95);
    const x = 8 + range(r(1), -6.2, 6.2);
    const y = 8.75 + range(r(2), -1.25, 1.35);
    const a = r(3) * Math.PI;
    const l = range(r(4), 0.25, 0.6);
    return stick(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.21);
  });
  const cookie = (light, dark, seed) => (x, y) => mixColor(hex(light), hex(dark), clamp(0.35 + 0.7 * fbm(x, y, 2.2, 3, seed)));
  return pieza(
    16,
    15,
    [
      // La tapa, vista un poco de arriba.
      { d: ball(8, 4.35, 6.15, 2.15), color: cookie('#fbe9bf', '#e8c98d', 91), h: (x, y, d) => 0.8 * roundEdge(d, 1.6) + crumbs(x, y, 92), shine: 0.04 },
      { d: join(0, ball(8, 4.6, 6.7, 2.5), box(8, 5.6, 6.7, 1.9, 1.7)), color: cookie('#edcf95', '#cf9f57', 93), h: (x, y, d) => 1.2 * roundEdge(d, 1.5) + crumbs(x, y, 94), shine: 0.04 },
      // El coco rallado, pegado al dulce de leche.
      { d: join(0, ...flakes), color: hex('#fbf6ea'), h: (x, y, d) => 2 + 0.4 * roundEdge(d, 0.25), skin: 0, flat: true },
      { d: join(0.6, box(8, 8.7, 6.35, 1.75, 1.6), ball(4.4, 9.3, 2.2, 1.7), ball(10.8, 9.4, 2.4, 1.7)), color: hex('#ad6428'), tall: 1.7, bevel: 1.6, shine: 0.45 },
      { d: box(8, 11.4, 6.7, 2.25, 1.8), color: cookie('#e8c688', '#c8954c', 97), h: (x, y, d) => 1.3 * roundEdge(d, 1.6) + crumbs(x, y, 98), shine: 0.04 },
    ],
    { seed: 90 },
  );
}

// ================================================================== la moneda del barrio

/** La huellita de un perro: es la moneda del barrio. */
export const paw = join(0, ball(4.5, 5.55, 1.5, 1.2), ball(2.6, 4.25, 0.56, 0.74), ball(3.8, 3.05, 0.58, 0.8), ball(5.2, 3.05, 0.58, 0.8), ball(6.4, 4.25, 0.56, 0.74));

/** `turn`: cuánto se ve de la cara (1, de frente). `size` agranda la moneda entera. */
export function coin({ turn = 1, back = false, size = 1 } = {}) {
  const c = 4.5 * size;
  const at = (f, dx = 0) => (x, y) => f((x - c - dx) / (turn * size) + 4.5, y / size) * size * Math.max(0.5, turn);
  const disc = ball(4.5, 4.5, 4.25);
  const side = (1 - turn) * 1.9 * size;
  const gold = (x, y, d) => mixColor(hex('#f6c945'), hex('#d9962a'), 0.55 * smooth(0.2, 0.9, d / size) * smooth(1.6, 0.9, d / size));
  // El canto: la misma cara, corrida de a poquito hacia el costado.
  const rim = join(0, ...[-0.5, -0.25, 0, 0.25, 0.5].map((k) => at(disc, k * side)));
  return pieza(
    Math.round(9 * size),
    Math.round(9 * size),
    [
      ...(back || turn < 0.4 ? [] : [{ d: at(paw, -side / 2), color: hex('#ffe07a'), tall: 0.9, bevel: 0.55, shine: 0.5, skin: 0.2 }]),
      { d: at(disc, -side / 2), color: gold, h: (x, y, d) => 1.1 * roundEdge(d, 0.8 * size) - 0.55 * smooth(0.75 * size, 1.25 * size, d), shine: 0.6, skin: 0.5 },
      ...(side > 0 ? [{ d: rim, color: hex('#cf8d25'), tall: 1.2, bevel: 1, shine: 0.4 }] : []),
    ],
    { seed: 120 },
  );
}

// ================================================================== las zapatillas del marcador

export function zapatilla(state) {
  const white = state === 'sucia' ? '#dcd2c1' : '#ebeae6';
  const upper = join(1.8, box(6.2, 6.1, 4.1, 3.9, 1.7), box(11, 8, 6.8, 2.5, 2.2), ball(15.3, 8.2, 3.4, 2.6));
  const mud = join(1.2, ball(13.4, 9.9, 4.8, 2.2), ball(8.2, 10.6, 3.4, 1.7), ball(16.4, 8.7, 2.2, 1.9), ball(4.2, 11, 1.8, 1.1), ball(11.2, 8.4, 1.7, 1.5));
  const laces = [0, 1, 2].map((k) => stick(8.4 + k * 1.55, 4.6 + k * 0.72, 9.9 + k * 1.5, 5.9 + k * 0.6, 0.34));
  const smell = (x0) => (x, y) => 0.4 - Math.abs(x - x0 - 0.6 * Math.sin(y * 1.9)) - Math.max(0, Math.abs(y - 3) - 2.1);
  return pieza(
    20,
    14,
    [
      ...(state === 'sucia'
        ? [
            { d: smell(16.6), color: hex('#9cc94a'), tall: 0.5, bevel: 0.4, skin: 0, flat: true },
            { d: smell(18.8), color: hex('#9cc94a'), tall: 0.5, bevel: 0.4, skin: 0, flat: true },
            { d: mud, color: (x, y) => mixColor(hex('#8a5327'), hex('#5f3516'), clamp(0.4 + fbm(x, y, 2.4, 2, 151))), h: (x, y, d) => 1.7 * roundEdge(d, 1.5) + 0.5 * noise(x / 1.3, y / 1.3, 152), shine: 0.4 },
          ]
        : []),
      { d: join(0, ...laces), color: hex('#4a5266'), tall: 0.6, bevel: 0.35, skin: 0.2 },
      // Un parche en el talón (y nada de rayas al costado: eso es de otros).
      { d: both(upper, ball(1.9, 7.4, 3.5, 4.4)), color: hex('#5fb2e8'), h: (x, y, d) => 2.2 * roundEdge(upper(x, y), 2.4) + 0.5 * roundEdge(d, 0.5), skin: 0.4, shine: 0.15 },
      { d: ball(5.6, 3.05, 2.9, 0.95), color: hex('#5c6578'), tall: 0.2, bevel: 0.5, flat: true },
      { d: box(10.2, 11.2, 8.8, 1.45, 1.2), color: hex(state === 'sucia' ? '#8d7a66' : '#c3cad6'), h: (x, y, d) => 1.5 * roundEdge(d, 1.1) + 0.12 * Math.sin(x * 3.2) },
      { d: upper, color: hex(white), h: (x, y, d) => 2.1 * roundEdge(d, 2.4), shine: 0.15 },
    ],
    { seed: 140 },
  );
}

/** La pisó un auto: chata y con la marca de la cubierta. */
export function zapatillaChata() {
  const body = join(1.4, ball(10, 9, 8.7, 2.6), box(10, 10.6, 9, 1.3, 1.1));
  const tread = (x, y) => 0.55 - Math.abs((((x - Math.abs(y - 8.8) * 0.7) % 3) + 3) % 3 - 1.5);
  const spark = (x, y, a) => stick(x, y, x + Math.cos(a) * 2, y + Math.sin(a) * 2, 0.45);
  return pieza(
    20,
    14,
    [
      { d: join(0, spark(3.4, 5.4, -2.2), spark(10, 4.4, -1.57), spark(16.6, 5.4, -0.94)), color: hex('#ffd23f'), tall: 0.6, bevel: 0.45, skin: 0, flat: true },
      { d: both(tread, both(body, box(10, 9, 5.6, 4, 1))), color: hex('#4b4754'), h: (x, y, d) => 1.1 - 0.4 * roundEdge(d, 0.4), skin: 0.3, flat: true },
      { d: both(body, ball(1.6, 9.2, 2.9, 3)), color: hex('#5fb2e8'), h: (x, y, d) => 1.5 * roundEdge(body(x, y), 1.9) + 0.3 * roundEdge(d, 0.4), skin: 0.3, flat: true },
      { d: body, color: (x, y) => mixColor(hex('#eceaf0'), hex('#aeb4c0'), smooth(9.6, 11, y)), tall: 1.6, bevel: 1.9, shine: 0.1 },
    ],
    { seed: 160 },
  );
}

// ================================================================== para los avisos de la casa

/** Toby, el perro perdido: salchicha, de orejas largas. */
export function toby() {
  const fur = (light, dark, seed) => (x, y) => mixColor(hex(light), hex(dark), clamp(0.3 + 0.7 * fbm(x, y, 3, 2, seed)));
  const pair = (f) => join(0, f(-1), f(1));
  return pieza(
    24,
    23,
    [
      { d: pair((s) => ball(12 + s * 3.7 - 0.5, 7.9, 0.55, 0.6)), color: hex('#ffffff'), h: () => 6.4, glow: 0.5, skin: 0, flat: true },
      { d: pair((s) => ball(12 + s * 3.7, 8.5, 1.35, 1.6)), color: hex('#241a20'), h: (x, y, d) => 5 + 1 * roundEdge(d, 1), shine: 0.8, skin: 0 },
      { d: ball(12, 11.9, 2.1, 1.5), color: hex('#2b2027'), h: (x, y, d) => 6 + 1.3 * roundEdge(d, 1.1), shine: 0.8, skin: 0.1 },
      { d: join(0.2, stick(12, 13, 12, 15.3, 0.28), ...[-1, 1].flatMap((s) => [stick(12, 15.3, 12 + s * 1.5, 16.3, 0.28), stick(12 + s * 1.5, 16.3, 12 + s * 3, 15.1, 0.28)])), color: hex('#5c3216'), h: () => 5.2, skin: 0, flat: true },
      { d: ball(12, 14.2, 4.6, 3.8), color: fur('#e7b57c', '#d39a5e', 171), h: (x, y, d) => 3.4 + 2.2 * roundEdge(d, 2.6), shine: 0.15 },
      { d: ball(12.4, 18, 1.55, 2), color: hex('#f0808c'), h: (x, y, d) => 3 + 1 * roundEdge(d, 0.9), shine: 0.4, skin: 0.2 },
      { d: pair((s) => ball(12 + s * 8.6, 11.4, 2.9, 7)), color: fur('#8f5128', '#6f3b1a', 172), h: (x, y, d) => 2.6 + 2 * roundEdge(d, 2), shine: 0.15 },
      { d: ball(12, 9.4, 7.7, 7.9), color: fur('#b8713a', '#9c5a2a', 173), h: (x, y, d) => 3.4 * roundEdge(d, 4), shine: 0.15 },
      { d: join(0, ball(12, 21.6, 1.1, 1.1)), color: hex('#ffd23f'), tall: 2.4, bevel: 0.8, shine: 0.6, skin: 0.1 },
      { d: box(12, 19.6, 5.6, 1.4, 1.2), color: hex('#d8402f'), tall: 1.6, bevel: 1, shine: 0.3 },
    ],
    { seed: 170 },
  );
}

/** Copa del ranking, con una estrella. */
export function copa() {
  const gold = (x, y) => mixColor(hex('#ffd756'), hex('#dd9a26'), smooth(3, 13, y));
  const bowl = both(ball(8, 2.6, 5, 8.6), (x, y) => y - 2.6);
  const handle = (s) => cut(ball(8 + s * 4.9, 5.4, 2.9, 3), ball(8 + s * 4.9, 5.4, 1.6, 1.75));
  const star = (cx, cy, r) => (x, y) => {
    const a = Math.atan2(x - cx, -(y - cy));
    const k = Math.abs(((((a / (Math.PI * 2)) * 5) % 1) + 1) % 1 - 0.5) * 2;
    return r * (0.48 + 0.52 * k ** 1.3) - Math.hypot(x - cx, y - cy);
  };
  return pieza(
    16,
    18,
    [
      { d: star(8, 6, 2.5), color: hex('#fff6d6'), h: (x, y, d) => 3.4 + 0.7 * roundEdge(d, 0.6), skin: 0.2 },
      { d: box(8, 2.5, 5.7, 0.95, 0.9), color: hex('#ffe07a'), h: (x, y, d) => 2.4 + 0.8 * roundEdge(d, 0.8), shine: 0.6, skin: 0.4 },
      { d: bowl, color: gold, h: (x, y, d) => 2.8 * Math.sqrt(Math.max(0, 1 - ((x - 8) / 5.2) ** 2)) + 0.3 * roundEdge(d, 1), shine: 0.6, skin: 0.6 },
      { d: join(0, handle(-1), handle(1)), color: gold, tall: 1.4, bevel: 0.8, shine: 0.5, skin: 0.4 },
      { d: join(0.8, box(8, 12.6, 0.95, 2, 0.6), box(8, 14.3, 2.3, 0.7, 0.6)), color: hex('#e2a22c'), tall: 1.5, bevel: 0.9, shine: 0.5, skin: 0.4 },
      { d: box(8, 16.2, 4.3, 1.5, 0.7), color: hex('#6b4a8c'), tall: 1.8, bevel: 0.9, shine: 0.2 },
    ],
    { seed: 180 },
  );
}

/** Bolsita para levantar lo del perro, con el nudo. */
export function bolsita() {
  return pieza(
    9,
    11,
    [
      { d: join(0.3, stick(4.5, 3.3, 2.7, 0.9, 0.62), stick(4.5, 3.3, 6.4, 1, 0.62)), color: hex('#8fdc6a'), tall: 1, bevel: 0.6, shine: 0.4 },
      { d: join(1, ball(4.5, 7, 3.9, 3.7), ball(4.5, 4, 1.4, 1.4)), color: (x, y) => mixColor(hex('#8fdc6a'), hex('#4fa544'), smooth(3, 11, y)), h: (x, y, d) => 2 * roundEdge(d, 2.2) + 0.3 * Math.sin(Math.atan2(y - 3, x - 4.5) * 12), shine: 0.55 },
    ],
    { seed: 190 },
  );
}
