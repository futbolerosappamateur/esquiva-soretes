// Modela en plastilina los objetos simples del juego (no salen de ningún dibujo: es todo por cuentas).
//
//   npm run objetos              → public/assets/objetos/*.webp (cada atlas en su proceso)
//   npm run objetos -- iconos    → sólo ese atlas (iconos, monedas, basura, calle, semaforos, cruces, peatonal)
//   npm run objetos -- --rapido  → una pasada rápida, sólo en ×4 y con los bordes sin suavizar (para probar)
//
// Los nombres de cuadro son los que usa el juego (src/graphics/keys.ts): cada pieza reemplaza a
// la provisional del mismo nombre.
//
// Hace falta Python con Pillow para escribir los .webp (como en npm run logo).
import { generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, noise, range, roundEdge, smooth } from '../plastilina/plastilina.mjs';

/** Los íconos se muestran hasta al doble de su tamaño (en la tienda): llevan el doble de detalle. */
const ICON = { zoom: 2 };

/** Abombado de cilindro parado, con el eje en `cx`. */
const barrel = (cx, r, tall) => (x) => tall * Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2));

// ================================================================== los objetos de la tienda

function broche() {
  const wood = (seed) => (x, y) => {
    const grain = fbm(x * 2.2, y * 0.35, 1.6, 2, seed);
    return mixColor(hex('#dfa765'), hex('#a8702f'), clamp(0.28 + 0.75 * grain));
  };
  // El hueco del agarre y la boca, entre las dos maderitas.
  const mouth = join(0, ball(7, 11.6, 1.15, 1.5), box(7, 14.6, 0.32, 2.2, 0.2));
  const leg = (dir) => cut(join(0.4, box(7 + dir * 2.05, 8, 1.75, 7.2, 1, dir * 0.09), box(7 + dir * 2.6, 2.6, 1.6, 2, 0.9, dir * 0.16)), mouth);
  return model(
    14,
    16,
    [
      // El resorte: vueltas de alambre.
      { d: box(7, 6.7, 5.2, 1.65, 1.1), color: hex('#b4bac6'), h: (x, y, d) => 1.5 * roundEdge(d, 1.4) + 0.5 * Math.abs(Math.sin(x * 2.3)), shine: 0.55, skin: 0.3 },
      { d: leg(-1), color: wood(11), tall: 1.3, bevel: 1.2 },
      { d: leg(1), color: wood(17), tall: 1.3, bevel: 1.2 },
    ],
    { ...ICON, seed: 10 },
  );
}

function espinaca() {
  const round = barrel(7, 6.4, 2.9);
  const turn = -0.75;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  // La hoja de la etiqueta, en diagonal.
  const along = (x, y) => (x - 7) * c + (y - 8.4) * s;
  const across = (x, y) => -(x - 7) * s + (y - 8.4) * c;
  const leaf = (x, y) => both(ball(0, 2.1, 3.9), ball(0, -2.1, 3.9))(along(x, y), across(x, y));
  return model(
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
    { ...ICON, seed: 40 },
  );
}

function botas() {
  const boot = (dx, dy, light, base, band) => {
    const shaft = box(dx + 3.7, dy + 5.4, 2.75, 5, 1.1);
    const foot = join(0, box(dx + 6, dy + 10.2, 4.7, 2.3, 2.2), ball(dx + 8, dy + 9.9, 3, 2.6));
    return [
      { d: box(dx + 3.7, dy + 1.35, 3.1, 1, 0.85), color: hex(band), tall: 1, bevel: 0.9, shine: 0.25 },
      { d: box(dx + 5.9, dy + 12.35, 5.1, 0.95, 0.75), color: hex(base).map((c) => c * 0.62), tall: 0.9, bevel: 0.8 },
      { d: join(1.6, shaft, foot), color: (x, y) => mixColor(hex(light), hex(base), smooth(dy + 2, dy + 12, y)), h: (x, y, d) => 2.2 * roundEdge(d, 2.3), shine: 0.35 },
    ];
  };
  return model(16, 14, [...boot(0.2, 0.3, '#ffd84a', '#f2b11e', '#dd4433'), ...boot(4.6, 0, '#eebb2c', '#d99a18', '#b93528')], { ...ICON, seed: 70 });
}

function alfajor() {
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
  return model(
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
    { ...ICON, seed: 90 },
  );
}

// ================================================================== la moneda del barrio

/** La huellita de un perro: es la moneda del barrio. */
const paw = join(0, ball(4.5, 5.55, 1.5, 1.2), ball(2.6, 4.25, 0.56, 0.74), ball(3.8, 3.05, 0.58, 0.8), ball(5.2, 3.05, 0.58, 0.8), ball(6.4, 4.25, 0.56, 0.74));

/** `turn`: cuánto se ve de la cara (1, de frente). `size` agranda la moneda entera. */
function coin({ turn = 1, back = false, size = 1, ...opts }) {
  const c = 4.5 * size;
  const at = (f, dx = 0) => (x, y) => f((x - c - dx) / (turn * size) + 4.5, y / size) * size * Math.max(0.5, turn);
  const disc = ball(4.5, 4.5, 4.25);
  const side = (1 - turn) * 1.9 * size;
  const gold = (x, y, d) => mixColor(hex('#f6c945'), hex('#d9962a'), 0.55 * smooth(0.2, 0.9, d / size) * smooth(1.6, 0.9, d / size));
  // El canto: la misma cara, corrida de a poquito hacia el costado.
  const rim = join(0, ...[-0.5, -0.25, 0, 0.25, 0.5].map((k) => at(disc, k * side)));
  return model(
    Math.round(9 * size),
    Math.round(9 * size),
    [
      ...(back || turn < 0.4 ? [] : [{ d: at(paw, -side / 2), color: hex('#ffe07a'), tall: 0.9, bevel: 0.55, shine: 0.5, skin: 0.2 }]),
      { d: at(disc, -side / 2), color: gold, h: (x, y, d) => 1.1 * roundEdge(d, 0.8 * size) - 0.55 * smooth(0.75 * size, 1.25 * size, d), shine: 0.6, skin: 0.5 },
      ...(side > 0 ? [{ d: rim, color: hex('#cf8d25'), tall: 1.2, bevel: 1, shine: 0.4 }] : []),
    ],
    { seed: 120, ...opts },
  );
}

// ================================================================== las zapatillas del marcador

function zapatilla(state) {
  const white = state === 'sucia' ? '#dcd2c1' : '#ebeae6';
  const upper = join(1.8, box(6.2, 6.1, 4.1, 3.9, 1.7), box(11, 8, 6.8, 2.5, 2.2), ball(15.3, 8.2, 3.4, 2.6));
  const mud = join(1.2, ball(13.4, 9.9, 4.8, 2.2), ball(8.2, 10.6, 3.4, 1.7), ball(16.4, 8.7, 2.2, 1.9), ball(4.2, 11, 1.8, 1.1), ball(11.2, 8.4, 1.7, 1.5));
  const laces = [0, 1, 2].map((k) => stick(8.4 + k * 1.55, 4.6 + k * 0.72, 9.9 + k * 1.5, 5.9 + k * 0.6, 0.34));
  const smell = (x0) => (x, y) => 0.4 - Math.abs(x - x0 - 0.6 * Math.sin(y * 1.9)) - Math.max(0, Math.abs(y - 3) - 2.1);
  return model(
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
      { d: join(0, stick(5.6, 9, 8.3, 6, 0.62), stick(8.6, 9.1, 11, 6.9, 0.62)), color: hex('#5fb2e8'), tall: 0.55, bevel: 0.5, skin: 0.3 },
      { d: ball(5.6, 3.05, 2.9, 0.95), color: hex('#5c6578'), tall: 0.2, bevel: 0.5, flat: true },
      { d: box(10.2, 11.2, 8.8, 1.45, 1.2), color: hex(state === 'sucia' ? '#8d7a66' : '#c3cad6'), h: (x, y, d) => 1.5 * roundEdge(d, 1.1) + 0.12 * Math.sin(x * 3.2) },
      { d: upper, color: hex(white), h: (x, y, d) => 2.1 * roundEdge(d, 2.4), shine: 0.15 },
    ],
    { ...ICON, seed: 140 },
  );
}

/** La pisó un auto: chata y con la marca de la cubierta. */
function zapatillaChata() {
  const body = join(1.4, ball(10, 9, 8.7, 2.6), box(10, 10.6, 9, 1.3, 1.1));
  const tread = (x, y) => 0.55 - Math.abs((((x - Math.abs(y - 8.8) * 0.7) % 3) + 3) % 3 - 1.5);
  const spark = (x, y, a) => stick(x, y, x + Math.cos(a) * 2, y + Math.sin(a) * 2, 0.45);
  return model(
    20,
    14,
    [
      { d: join(0, spark(3.4, 5.4, -2.2), spark(10, 4.4, -1.57), spark(16.6, 5.4, -0.94)), color: hex('#ffd23f'), tall: 0.6, bevel: 0.45, skin: 0, flat: true },
      { d: both(tread, both(body, box(10, 9, 5.6, 4, 1))), color: hex('#4b4754'), h: (x, y, d) => 1.1 - 0.4 * roundEdge(d, 0.4), skin: 0.3, flat: true },
      { d: stick(4.6, 8, 7, 7.2, 0.5), color: hex('#5fb2e8'), h: () => 1.7, skin: 0.2, flat: true },
      { d: body, color: (x, y) => mixColor(hex('#eceaf0'), hex('#aeb4c0'), smooth(9.6, 11, y)), tall: 1.6, bevel: 1.9, shine: 0.1 },
    ],
    { ...ICON, seed: 160 },
  );
}

// ================================================================== la vereda

/** Bolsas de consorcio al pie del tacho. */
function bolsas() {
  const bag = (cx, cy, rx, ry, seed) => {
    const neck = cy - ry + 0.3;
    const folds = (x, y) => {
      const a = Math.atan2(y - neck, x - cx);
      const r = Math.hypot(x - cx, y - neck);
      return 0.5 * Math.sin(a * 13 + 3.2 * noise(x / 1.6, y / 1.6, seed)) * smooth(0.3, 1.4, r) * smooth(rx * 1.7, 1.2, r);
    };
    const black = (x, y) => mixColor(hex('#4a4556'), hex('#2d2937'), smooth(neck, cy + ry, y));
    return [
      { d: join(0.3, stick(cx, neck, cx - 1.2, neck - 1.7, 0.55), stick(cx, neck, cx + 1.3, neck - 1.5, 0.5)), color: hex('#4d4859'), tall: 1, bevel: 0.5, shine: 0.4 },
      { d: join(1.4, ball(cx, cy, rx, ry), box(cx, cy + ry * 0.5, rx * 0.95, ry * 0.5, 1.5)), color: black, h: (x, y, d) => 2.8 * roundEdge(d, 3) + folds(x, y), shine: 0.55, skin: 0.8 },
    ];
  };
  return model(20, 15, [...bag(6.2, 10, 5.4, 4.8, 201), ...bag(14.4, 10.6, 5, 4.2, 203), ...bag(11, 7.4, 4.6, 5, 207)], { seed: 200 });
}

/** Parada de colectivo: el poste con la chapa azul. */
function parada() {
  const wheel = (x) => ball(x, 9.1, 1, 1);
  const window = (x) => box(x, 5.4, 1.25, 1.1, 0.4);
  return model(
    16,
    60,
    [
      { d: join(0, window(5), window(8), window(11)), color: hex('#2f6fbf'), tall: 0.3, bevel: 0.3, skin: 0.2 },
      { d: join(0, wheel(5.2), wheel(10.8)), color: hex('#2b2833'), tall: 0.9, bevel: 0.7, skin: 0.2 },
      { d: box(8, 6.3, 5, 2.75, 1), color: hex('#f4f2ec'), tall: 0.8, bevel: 0.6, skin: 0.4 },
      { d: box(8, 12.7, 6, 1.15, 0.6), color: hex('#ffd23f'), tall: 0.6, bevel: 0.5, skin: 0.4 },
      { d: box(8, 8, 6.9, 6.9, 1.3), color: hex('#2f6fbf'), h: () => 0.9 },
      { d: box(8, 8, 7.7, 7.7, 1.9), color: hex('#dfe6ee'), tall: 1.3, bevel: 0.7, shine: 0.25 },
      { d: box(8, 58.6, 3, 1.3, 0.9), color: hex('#5f6570'), tall: 1.2, bevel: 1 },
      { d: box(8, 37, 1.15, 22.5, 0.6), color: hex('#a9afba'), h: barrel(8, 1.15, 1.2), shine: 0.4, skin: 0.5 },
    ],
    { seed: 220 },
  );
}

/** Kiosco de diarios. */
function kiosco() {
  const covers = ['#e8483e', '#ffd23f', '#4fb0f0', '#f3efe6', '#ee86b8', '#62c86a', '#ff9a3c', '#9478d8'];
  const magazines = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const k = Math.floor(hash(col, row, 231) * covers.length);
      const cx = 9.7 + col * 5.32;
      const cy = 20.2 + row * 8.5;
      const ink = hex(covers[(k + 3) % covers.length]);
      magazines.push(
        { d: box(cx, cy - 2.25, 1.6, 0.5, 0.3), color: hex(k === 3 ? '#e8483e' : '#fbf8f0'), tall: 0.5, bevel: 0.3, skin: 0.2 },
        { d: (hash(col, row, 232) < 0.5 ? ball(cx, cy + 1, 1.3, 1.35) : box(cx, cy + 1, 1.35, 1.15, 0.35)), color: ink, tall: 0.5, bevel: 0.45, skin: 0.3 },
        { d: box(cx, cy, 2.3, 3.55, 0.5, range(hash(col, row, 233), -0.05, 0.05)), color: hex(covers[k]), tall: 0.9, bevel: 0.5, skin: 0.5 },
      );
    }
  }
  const shelves = [0, 1, 2].map((row) => ({ d: box(23, 24.4 + row * 8.5, 16.7, 0.65, 0.4), color: hex('#c08a4e'), tall: 1.3, bevel: 0.5 }));
  return model(
    46,
    50,
    [
      { d: letters('DIARIOS', 4.2, 23, 8.6), color: hex('#ffd23f'), tall: 0.8, bevel: 0.45, skin: 0.3 },
      { d: box(23, 10.7, 20.4, 3.4, 1.2), color: hex('#1f5a3f'), tall: 1.6, bevel: 1 },
      { d: box(23, 4.9, 22.6, 2.9, 2), color: hex('#3f9a6a'), tall: 2.4, bevel: 2, shine: 0.25 },
      ...shelves,
      ...magazines,
      { d: box(23, 29.6, 17, 14.2, 0.8), color: hex('#22302c'), h: (x, y, d) => -1.2 * roundEdge(d, 0.8), skin: 0.4 },
      { d: box(23, 48.2, 19.4, 1.7, 0.9), color: hex('#1f5a3f'), tall: 1.4, bevel: 1 },
      { d: box(23, 30.5, 18.8, 19, 1.4), color: hex('#338559'), tall: 1.6, bevel: 1.3, shine: 0.25 },
    ],
    { seed: 230 },
  );
}

/** Lo que hay que juntar en la misión de la basura. */
function basura(kind) {
  if (kind === 'paper') {
    // Caras planas con quiebres entre medio, como un papel abollado.
    const crumple = (x, y) => {
      let top = -9;
      for (let k = 0; k < 13; k++) {
        const r = (n) => hash(k, n, 251);
        top = Math.max(top, 0.9 * r(0) + (x - 10 * r(1)) * range(r(2), -0.75, 0.75) + (y - 8 * r(3)) * range(r(4), -0.75, 0.75) - 0.16 * Math.hypot(x - 10 * r(1), y - 8 * r(3)) ** 2);
      }
      return clamp(top, -1, 1.6);
    };
    return model(10, 8, [{ d: join(0.6, ball(5, 4.4, 4.2, 3.2), ball(3.4, 3.5, 2.4, 2), ball(6.9, 4.8, 2.3, 2.5)), color: hex('#f1eee6'), h: (x, y, d) => 1.6 * roundEdge(d, 1.8) + crumple(x, y), shine: 0.05 }], { ...ICON, seed: 250 });
  }
  if (kind === 'can') {
    return model(
      10,
      8,
      [
        { d: ball(1.75, 4.4, 0.85, 2), color: hex('#dfe3ea'), tall: 0.3, bevel: 0.5, shine: 0.5, skin: 0.3 },
        { d: box(5.3, 4.4, 0.75, 2.45, 0.2), color: hex('#fbf6ea'), h: (x, y) => 1.9 * Math.sqrt(Math.max(0, 1 - ((y - 4.4) / 2.5) ** 2)) + 0.15, skin: 0.4 },
        { d: box(5, 4.4, 4.4, 2.5, 0.9), color: (x) => (x < 2.5 || x > 8.4 ? hex('#bcc2cd') : hex('#f08a2c')), h: (x, y) => 1.9 * Math.sqrt(Math.max(0, 1 - ((y - 4.4) / 2.5) ** 2)), shine: 0.5, skin: 0.7 },
      ],
      { ...ICON, seed: 260 },
    );
  }
  const glass = (y, r) => 1.7 * Math.sqrt(Math.max(0, 1 - ((y - 4.4) / r) ** 2));
  return model(
    10,
    8,
    [
      { d: box(9.1, 4.4, 0.6, 1.1, 0.3), color: hex('#e8c04a'), tall: 1.2, bevel: 0.6, shine: 0.3 },
      { d: box(3.4, 4.4, 1.5, 2.2, 0.3), color: hex('#f1ead8'), h: (x, y) => glass(y, 2.6) + 0.15, skin: 0.4 },
      { d: join(1.1, box(3.4, 4.4, 3.1, 2.4, 1), box(7.2, 4.4, 1.7, 0.95, 0.5)), color: hex('#4c9d5c'), h: (x, y, d) => Math.max(glass(y, 2.6) * smooth(0, 0.6, d), 0.7 * roundEdge(d, 0.9)), shine: 0.7, skin: 0.6 },
    ],
    { ...ICON, seed: 270 },
  );
}

// ================================================================== la esquina

/** Chapa con el nombre de la calle, vacía (las letras las pone el juego), de cada ancho. */
const PLATE_WIDTHS = [30, 38, 46, 54, 62, 70, 78, 86, 94, 102, 110];
const chapa = (w) =>
  model(
    w,
    13,
    [
      { d: box(w / 2, 6.4, w / 2 - 1.5, 4.9, 1), color: hex('#26222e'), h: () => 0.75, shine: 0.25, skin: 0.45 },
      { d: box(w / 2, 6.4, w / 2 - 0.35, 6.05, 1.7), color: hex('#ece9e1'), tall: 1.3, bevel: 0.8 },
    ],
    { seed: 280 + w },
  );
const poste = (h) =>
  model(
    5,
    h,
    [
      { d: box(2.5, h - 1.3, 2.3, 1.1, 0.8), color: hex('#5c626d'), tall: 1.1, bevel: 0.9 },
      { d: box(2.5, h / 2 - 0.6, 1.2, h / 2 - 0.7, 0.6), color: hex('#8f95a0'), h: barrel(2.5, 1.2, 1.2), shine: 0.35, skin: 0.6 },
    ],
    { seed: 290 },
  );

const HOUSING = hex('#33303c');
/** Semáforo de los autos. Las luces prendidas tienen luz propia (de noche no se apagan). */
function semaforo(lit) {
  const lamp = (y, name, on, off) => [
    { d: ball(3.8, y - 0.75, 0.5, 0.4), color: hex('#ffffff'), a: 1, h: () => 2, glow: lit === name ? 1 : 0.1, skin: 0, flat: true, ...(lit === name ? {} : { d: () => -9 }) },
    { d: cut(ball(4.5, y - 0.2, 2.75, 2.6), ball(4.5, y + 0.75, 2.75, 2.75)), color: hex('#1d1a24'), tall: 1.8, bevel: 0.6, skin: 0.3 },
    { d: ball(4.5, y, 2.05), color: hex(lit === name ? on : off), tall: 1.1, bevel: 1.6, shine: 0.5, glow: lit === name ? 0.85 : 0, skin: 0.3 },
  ];
  return model(
    9,
    21,
    [
      ...lamp(4.1, 'red', '#ff4f3d', '#5e2a2a'),
      ...lamp(10.5, 'yellow', '#ffce35', '#5c4d24'),
      ...lamp(16.9, 'green', '#4dff80', '#22492f'),
      { d: box(4.5, 10.5, 4.2, 10.2, 1.7), color: HOUSING, tall: 1.6, bevel: 1.2, shine: 0.2 },
    ],
    { seed: 300 },
  );
}

/** Semáforo peatonal: la mano (esperá) o quien camina (cruzá). */
function peatonal(state, zoom = 1) {
  const hand = join(0.5, box(6, 8.4, 2.35, 2.1, 1.1), stick(4.15, 7.4, 4, 4.4, 0.52), stick(5.4, 7, 5.35, 3.4, 0.54), stick(6.65, 7, 6.75, 3.5, 0.54), stick(7.85, 7.4, 8.1, 4.5, 0.5), stick(4.2, 9, 2.75, 7.4, 0.55));
  const walker = join(
    0.35,
    ball(6.4, 3.6, 1.05),
    stick(6.2, 5.4, 5.9, 7.7, 1.05),
    stick(5.9, 8, 7.5, 9.6, 0.62),
    stick(7.5, 9.6, 7.9, 11, 0.55),
    stick(5.8, 8, 5, 9.8, 0.62),
    stick(5, 9.8, 3.6, 10.8, 0.55),
    stick(6.6, 5.4, 8.6, 6.9, 0.5),
    stick(5.9, 5.4, 4, 7, 0.5),
  );
  const sign = state === 'stop' ? { d: hand, color: hex('#ff5a3a'), glow: 0.55 } : { d: walker, color: hex(state === 'walk' ? '#dcfbe8' : '#3b3945'), glow: state === 'walk' ? 0.55 : 0 };
  return model(
    12,
    14,
    [
      { ...sign, tall: 1.1, bevel: 0.75, skin: 0.4 },
      { d: box(6, 7, 4.7, 5.7, 1), color: hex('#17141d'), h: (x, y, d) => 0.9 - 0.6 * roundEdge(d, 0.5), skin: 0.5 },
      { d: box(6, 7, 5.7, 6.7, 1.7), color: HOUSING, tall: 1.5, bevel: 0.9, shine: 0.2 },
    ],
    { zoom, seed: 320 },
  );
}

// ================================================================== los que cruzan

const GLASS = hex('#6fa6c4');
/** Vidrio: más claro arriba, con un reflejo en diagonal. */
const glass = (x, y) => mixColor(GLASS, hex('#d6eef8'), 0.75 * smooth(0.35, 0.05, Math.abs((((x + y * 0.8) / 9) % 1 + 1) % 1 - 0.4)));

/**
 * Auto visto un poco de arriba: arriba el techo y abajo la cara que mira a la cámara (la
 * trompa si viene para acá, la cola si se va). `L` es el largo en el piso y `H` el alto.
 * Alrededor queda lugar para la sombra: CROSS_MARGIN de src/data/vehicles.ts.
 */
const SIDE = 4;
const FOOT = 3;
const shade = (c, total, hw, L) => ({ d: box(c + 0.9, total - L / 2 - 0.4, hw + 0.4, L / 2 + 0.6, 4), soft: 2.6, dark: 0.5 });
function auto({ body, roof, facing, taxi = false, seed, L = 42, H = 14 }) {
  const W = 28 + SIDE * 2;
  const c = W / 2;
  const total = L + H;
  const front = facing === 'front';
  const paint = hex(body);
  const deep = paint.map((v) => v * 0.72);
  const top = hex(roof ?? body);
  // Desde la cámara: primero la tapa más cercana (capó o baúl), después el vidrio, el techo y el otro vidrio.
  const lid = front ? 12 : 9.5;
  const near = L - lid;
  const far = front ? 7.5 : 10.5;
  const face = L + 1.5;
  const pair = (f) => join(0, f(-1), f(1));
  const lightY = face + 4.2;
  const nearGlass = both(box(c, near - 2.6, 10.6, 3.7, 1.8), (x, y) => 12.3 - Math.abs(x - c) - (near + 1.1 - y) * 0.34);
  const farGlass = box(c, far + 2.2, 9.2, 2.2, 1.4);
  const cabin = join(0, box(c, (far + near) / 2, 11.7, (near - far) / 2 + 1.6, 4.6));
  return model(
    W,
    total + FOOT,
    [
      // La cara: faros, parrilla, patente y paragolpes.
      { d: pair((s) => ball(c + s * 9.6, lightY, 1.5, 1.4)), color: hex(front ? '#fffbe6' : '#ff8a6a'), h: () => 3.4, glow: 0.35, skin: 0, flat: true },
      { d: pair((s) => ball(c + s * 9.4, lightY + 0.1, 2.75, 2.5)), color: hex(front ? '#ffe9a6' : '#e23a30'), h: (x, y, d) => 2.2 + 1.3 * roundEdge(d, 1.8), shine: 0.7, glow: 0.12, skin: 0.2 },
      { d: pair((s) => ball(c + s * 9.4, lightY + 0.1, 3.4, 3.15)), color: hex('#d3d7de'), h: (x, y, d) => 1.7 + 0.9 * roundEdge(d, 0.6), shine: 0.6, skin: 0.2 },
      { d: box(c, total - 4.1, 3.7, 1.25, 0.5), color: hex('#f3f1ea'), h: (x, y, d) => 2.6 + 0.5 * roundEdge(d, 0.4), skin: 0.4 },
      { d: box(c, total - 3.9, 13.7, 1.75, 1.6), color: hex('#ccd1d9'), h: (x, y, d) => 1.2 + 1.5 * roundEdge(d, 1.5), shine: 0.65, skin: 0.4 },
      ...(front ? [{ d: box(c, lightY + 0.2, 4.6, 1.5, 1.1), color: (x) => (((x - c + 30) % 1.6) < 0.8 ? hex('#2a2730') : hex('#8b919c')), h: () => 1.2, shine: 0.3, skin: 0.2 }] : [{ d: box(c, lightY - 1.4, 2.2, 0.55, 0.5), color: hex('#d3d7de'), h: (x, y, d) => 1.8 + 0.7 * roundEdge(d, 0.4), shine: 0.6, skin: 0.1 }]),
      // El cartelito del taxi.
      ...(taxi
        ? [
            { d: letters('TAXI', 2.7, c, (far + near) / 2 - 2.9), color: hex('#2b2833'), h: () => 7.4, skin: 0 },
            { d: box(c, (far + near) / 2 - 1.5, 5.4, 2.5, 1), color: hex('#fdfaf0'), h: (x, y, d) => 5.6 + 1.5 * roundEdge(d, 0.9), skin: 0.4 },
          ]
        : []),
      // Vidrios, techo y parantes.
      { d: nearGlass, color: glass, h: (x, y, d) => 2.6 + 0.35 * roundEdge(d, 0.8) + (near - y) * 0.22, shine: 0.75, skin: 0.35, flat: true },
      { d: farGlass, color: (x, y) => glass(x + 3, y).map((v) => v * 0.8), h: (x, y, d) => 2.8 + 0.3 * roundEdge(d, 0.7), shine: 0.6, skin: 0.35, flat: true },
      { d: box(c, (far + 4.2 + near - 6) / 2, 10.3, (near - 6 - far - 4.2) / 2 + 0.6, 3), color: top, h: (x, y, d) => 4 + 1.9 * roundEdge(d, 3.2), shine: 0.35 },
      { d: cabin, color: roof ? top : paint, h: (x, y, d) => 2 + 1.6 * roundEdge(d, 2.4), shine: 0.3 },
      { d: pair((s) => ball(c + s * 13, front ? near - 2.4 : far + 3.2, 1.75, 1.35)), color: deep, h: (x, y, d) => 2.4 + 1.2 * roundEdge(d, 1.1), shine: 0.35 },
      // La línea del capó o del baúl y la carrocería, que abajo dobla hacia la cara.
      { d: both(box(c, L - lid / 2 + 1, 9.4, lid / 2 - 0.4, 3), (x, y) => 0.35 - Math.abs(box(c, L - lid / 2 + 1, 9.2, lid / 2 - 0.6, 3)(x, y))), color: deep, h: () => 1.75, skin: 0, flat: true },
      { d: box(c, total / 2 - 0.9, 14, total / 2 - 1.6, 5.5), color: (x, y) => mixColor(paint, deep, 0.55 * smooth(L - 0.5, L + 5, y)), h: (x, y, d) => 2.4 * roundEdge(d, 4) - 0.32 * Math.max(0, y - L), shine: 0.35 },
      { d: pair((s) => box(c + s * 10.6, total - 2.6, 2.3, 2.5, 1.2)), color: hex('#24212b'), tall: 1, bevel: 0.9 },
    ],
    { seed, floor: shade(c, total, 14, L) },
  );
}

/** Colectivo, con la misma mirada. */
function colectivo(facing) {
  const W = 34 + SIDE * 2;
  const L = 80;
  const H = 26;
  const c = W / 2;
  const total = L + H;
  const front = facing === 'front';
  const paint = hex('#2f8fd0');
  const deep = paint.map((v) => v * 0.74);
  const white = hex('#e6e2d9');
  const pair = (f) => join(0, f(-1), f(1));
  const lightY = total - 7.4;
  const vent = (y) => [
    { d: join(0, ...[-1.6, 0, 1.6].map((k) => box(c, y + k, 6.4, 0.4, 0.3))), color: hex('#8d95a1'), h: () => 3.7, skin: 0.1, flat: true },
    { d: box(c, y, 8.4, 3.6, 1.4), color: hex('#d5d9df'), h: (x, yy, d) => 3 + 1.2 * roundEdge(d, 1.1), shine: 0.2 },
  ];
  return model(
    W,
    total + FOOT,
    [
      { d: pair((s) => ball(c + s * 12.4, lightY, 1.4, 1.3)), color: hex(front ? '#fffbe6' : '#ff8a6a'), h: () => 3.4, glow: 0.35, skin: 0, flat: true },
      { d: pair((s) => ball(c + s * 12.2, lightY + 0.1, 2.5, 2.3)), color: hex(front ? '#ffe9a6' : '#e23a30'), h: (x, y, d) => 2.2 + 1.2 * roundEdge(d, 1.6), shine: 0.7, glow: 0.12, skin: 0.2 },
      { d: box(c, total - 4.3, 3.9, 1.3, 0.5), color: hex('#f3f1ea'), h: (x, y, d) => 2.6 + 0.5 * roundEdge(d, 0.4), skin: 0.4 },
      { d: box(c, total - 3.8, 16.6, 1.9, 1.7), color: hex('#ccd1d9'), h: (x, y, d) => 1.2 + 1.5 * roundEdge(d, 1.5), shine: 0.65, skin: 0.4 },
      { d: letters(front ? 'CENTRO' : 'BARRIO', 2.5, c, L + 1.9), color: hex('#ffc53d'), h: () => 2.2, glow: 0.45, skin: 0 },
      { d: box(c, L + 3.1, 11, 2.1, 0.9), color: hex('#211e29'), h: () => 1.6, skin: 0.3 },
      ...(front ? [{ d: box(c, L + 10.2, 0.4, 4.4, 0.3), color: hex('#3a3743'), h: () => 1.8, skin: 0 }] : []),
      { d: box(c, L + 10.2, 14.6, 4.4, 1.7), color: glass, h: (x, y, d) => 1 + 0.4 * roundEdge(d, 0.8), shine: 0.75, skin: 0.35 },
      // El techo, con las rejillas y la franja.
      ...vent(16),
      ...vent(61),
      { d: box(c, 38.5, 16.3, 1.5, 0.6), color: hex('#e2483c'), h: () => 3.3, skin: 0.6, flat: true },
      { d: box(c, L / 2 - 0.6, 15.6, L / 2 - 1.9, 4.6), color: white, h: (x, y, d) => 1.7 + 1.7 * roundEdge(d, 3), shine: 0.25 },
      { d: pair((s) => ball(c + s * 16.4, front ? L + 3.5 : 5, 1.4, 2.3)), color: hex('#2b2833'), h: (x, y, d) => 2.4 + 1.2 * roundEdge(d, 1), shine: 0.4 },
      { d: box(c, total / 2 - 0.7, 16.9, total / 2 - 1.4, 5), color: (x, y) => mixColor(paint, deep, 0.45 * smooth(L, L + 8, y)), h: (x, y, d) => 2.4 * roundEdge(d, 3.4) - 0.14 * Math.max(0, y - L), shine: 0.35 },
      { d: pair((s) => box(c + s * 13, total - 2.7, 2.6, 2.6, 1.2)), color: hex('#24212b'), tall: 1, bevel: 0.9 },
    ],
    { seed: 460, floor: shade(c, total, 17, L) },
  );
}

// ================================================================== salida

const atlases = {
  /** Objetos de la tienda, moneda y zapatillas (ICON_FRAMES y UI_FRAMES). */
  iconos: {
    'item-broche': broche,
    'item-espinaca': espinaca,
    'item-botas': botas,
    'item-alfajor': alfajor,
    coin: () => coin({ ...ICON }),
    'sneaker-clean': () => zapatilla('limpia'),
    'sneaker-dirty': () => zapatilla('sucia'),
    'sneaker-flat': zapatillaChata,
  },
  /** La moneda de la vereda, girando. */
  monedas: {
    c0: () => coin({ size: 10 / 9 }),
    c1: () => coin({ size: 10 / 9, turn: 0.66 }),
    c2: () => coin({ size: 10 / 9, turn: 0.16 }),
    c3: () => coin({ size: 10 / 9, turn: 0.66, back: true }),
  },
  /** Lo que se junta en la misión de la basura. */
  basura: { paper: () => basura('paper'), can: () => basura('can'), bottle: () => basura('bottle') },
  /** La vereda y la esquina. */
  calle: {
    bolsas,
    parada,
    kiosco,
    'poste-chapa': () => poste(56),
    ...Object.fromEntries(PLATE_WIDTHS.map((w) => [`chapa-${w}`, () => chapa(w)])),
  },
  /** Los semáforos de los cruces (SIGNAL_FRAMES). */
  semaforos: {
    'veh-red': () => semaforo('red'),
    'veh-yellow': () => semaforo('yellow'),
    'veh-green': () => semaforo('green'),
    'veh-off': () => semaforo('off'),
    'ped-stop': () => peatonal('stop'),
    'ped-walk': () => peatonal('walk'),
    'ped-off': () => peatonal('off'),
    pole: () => poste(52),
  },
  /** Los vehículos de las calles que cruzan (src/data/vehicles.ts): `front`, los que vienen; `rear`, los que se van. */
  cruces: Object.fromEntries(
    ['front', 'rear'].flatMap((facing) => [
      [`car-red-${facing}`, () => auto({ body: '#d8392e', facing, seed: 400 })],
      [`car-blue-${facing}`, () => auto({ body: '#3a78b8', facing, seed: 410 })],
      [`car-white-${facing}`, () => auto({ body: '#ddd8cb', facing, seed: 420 })],
      [`car-green-${facing}`, () => auto({ body: '#4c9a5e', facing, seed: 430, L: 40 })],
      [`taxi-${facing}`, () => auto({ body: '#33303b', roof: '#ffc938', facing, seed: 440, taxi: true })],
      [`bus-${facing}`, () => colectivo(facing)],
    ]),
  ),
  /** El semáforo peatonal del marcador, al doble de tamaño. */
  peatonal: { 'ped-stop': () => peatonal('stop', 2), 'ped-walk': () => peatonal('walk', 2), 'ped-off': () => peatonal('off', 2) },
};

await generar({ script: import.meta.url, carpeta: 'objetos', atlases, zoom: { iconos: 2, basura: 2 }, grow: { peatonal: 2 } });
