// Modela en plastilina las carteleras del barrio (los marcos) y los avisos de la casa.
//
//   npm run carteleras                → public/assets/carteleras/*.webp
//   npm run carteleras -- avisos-2x1  → sólo ese atlas (marcos, avisos-2x1, avisos-2x3)
//   npm run carteleras -- --rapido    → una pasada rápida, sólo en ×4 (para probar)
//
// Los marcos van con el papel en blanco: el juego pone encima el aviso que toca (de la casa o de
// un anunciante) y el brillo. Las medidas son las de src/data/ads.ts: si cambian acá, cambian allá
// (tests/ads.test.ts lo revisa).
//
// Avisos de la casa: todo original, sin marcas, sin nada para comprar afuera del juego.
//
// Hace falta Python con Pillow (como en npm run suelo).
import { alfajor, bolsita, botas, broche, copa, espinaca, toby, zapatilla } from '../objetos/piezas.mjs';
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { ball, box, join, model, place, stick } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { hash, hex, insideBox, mixColor, range, roundEdge, smooth } from '../plastilina/plastilina.mjs';
import { back, line, PANEL, rays, sparkle } from './afiche.mjs';

// ================================================================== los marcos

const IRON = hex('#2c5a4d');
const IRON_LIGHT = hex('#3d7564');
const PAPER = hex('#e6dfcf');

/** Marco con el papel hundido: `x, y` es la esquina del papel. */
const frame = (x, y, [w, h], edge, r) => {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return [
    { d: box(cx, cy, w / 2, h / 2, 0.3), color: PAPER, h: () => -0.6, skin: 0.5, shine: 0.02 },
    { d: box(cx, cy, w / 2 + 0.7, h / 2 + 0.7, 0.7), color: hex('#d8b25a'), h: (px, py, d) => 0.6 * roundEdge(d, 0.6), shine: 0.4, skin: 0.4 },
    { d: box(cx, cy, w / 2 + edge, h / 2 + edge, r), color: (px, py) => mixColor(IRON_LIGHT, IRON, smooth(y - edge, y + h + edge, py)), tall: 1.9, bevel: 1.5, shine: 0.25 },
  ];
};

/** Cartelera de paredón, apaisada, con dos lamparitas arriba. El papel empieza en (4, 10). */
const cartelera = () => {
  const lamp = (x) => [
    { d: ball(x, 7.3, 1.5, 0.75), color: hex('#fff3c8'), h: () => 2.6, glow: 0.5, skin: 0, flat: true },
    { d: join(0.4, ball(x, 5.6, 2.7, 1.9), box(x, 6.5, 2.7, 0.8, 0.5)), color: hex('#3a3f49'), h: (px, py, d) => 1.6 + 1.3 * roundEdge(d, 1.4), shine: 0.4 },
    { d: join(0.3, stick(x, 4.8, x, 1.6, 0.6), stick(x, 1.6, x + 3.4, 1.6, 0.6), stick(x + 3.4, 1.6, x + 3.4, 7, 0.6)), color: hex('#4a505c'), tall: 1, bevel: 0.6, shine: 0.3 },
  ];
  return model(80, 50, [...lamp(20), ...lamp(56.6), ...frame(4, 10, PANEL['2x1'], 3.4, 2)], { seed: 500 });
};

/** Afichera de pie, vertical. El papel empieza en (4, 4). */
const afichera = () =>
  model(
    40,
    66,
    [
      ...frame(4, 4, PANEL['2x3'], 3.4, 3.2),
      { d: box(20, 63.9, 15.5, 1.7, 1.2), color: hex('#3a3f49'), tall: 1.6, bevel: 1.2, shine: 0.3 },
      { d: join(0, box(9, 59, 1.5, 5.4, 0.6), box(31, 59, 1.5, 5.4, 0.6)), color: IRON, tall: 1.3, bevel: 1, shine: 0.3 },
    ],
    { seed: 520 },
  );

/** Chapita que identifica un aviso pago. */
const etiqueta = () =>
  model(
    22,
    4,
    [
      { d: letters('PUBLICIDAD', 1.9, 11, 1.05), color: hex('#2b2833'), h: () => 0.9, skin: 0 },
      { d: box(11, 2, 10.7, 1.8, 1), color: hex('#f3efe4'), tall: 0.9, bevel: 0.6, skin: 0.4 },
    ],
    { seed: 530 },
  );

/** La sombra del marco sobre el papel y, en la afichera, el reflejo del vidrio. */
const brillo = ([w, h], glass) =>
  clayOf(w, h, { front: true }).render((x, y) => {
    const edge = 0.5 * smooth(2.6, 0, y) + 0.4 * smooth(2.2, 0, x) + 0.12 * smooth(0.9, 0, h - y) + 0.12 * smooth(0.9, 0, w - x);
    const dark = Math.min(0.6, edge);
    const band = (a, b) => smooth(a, a + 1, x + y * 0.5) * smooth(b + 1, b, x + y * 0.5);
    const light = glass ? 0.13 * band(w * 0.62, w * 0.86) + 0.09 * band(w * 0.95, w * 1.05) : 0;
    const a = dark + light * (1 - dark);
    return a > 0.004 ? { h: 0, color: mixColor(hex('#140d18'), hex('#ffffff'), light / (light + dark || 1)), a, glow: 1, shine: 0 } : null;
  });

// ================================================================== los avisos de la casa

const AVISOS = {
  // Por un barrio más limpio.
  'casa-perro': {
    '2x1': (P) => [
      ...place(toby(), 2.5, 5.5, 1.16),
      ...place(bolsita(), 60.5, 22.4, 1.05),
      line('LEVANTÁ', 51, 5.4, 6.4, 37, '#ffd84a'),
      line('LO DE TU', 51, 14.9, 4.7, 37, '#fffaf0'),
      line('PERRO', 45.5, 23.6, 6.4, 27, '#fffaf0'),
      { d: ball(16.5, 18.5, 14.6), color: hex('#5cc7b8'), h: (x, y, d) => 0.5 * roundEdge(d, 1), skin: 0.8, flat: true },
      back(P, '#1f8f8a', '#1a7a7c'),
    ],
    '2x3': (P) => [
      ...place(toby(), 4, 2.6, 1),
      line('LEVANTÁ', 16, 28, 4.6, 27.5, '#ffd84a'),
      line('LO DE TU', 16, 34.8, 3.5, 27.5, '#fffaf0'),
      line('PERRO', 16, 40.4, 4.9, 27.5, '#fffaf0'),
      { d: ball(16, 13.4, 12.2), color: hex('#5cc7b8'), h: (x, y, d) => 0.5 * roundEdge(d, 1), skin: 0.8, flat: true },
      back(P, '#1f8f8a', '#1a7a7c'),
    ],
  },
  // La tienda del juego.
  'casa-tienda': {
    '2x1': (P) => [
      ...awning(72, 8),
      line('LA TIENDA', 36, 9.4, 6, 60, '#ffd84a'),
      line('DEL BARRIO', 36, 17.8, 4, 60, '#fffaf0'),
      ...place(broche(), 9, 23.6, 0.72),
      ...place(espinaca(), 24, 23.6, 0.72),
      ...place(botas(), 38.4, 24.4, 0.72),
      ...place(alfajor(), 53, 23.9, 0.74),
      back(P, '#6d47a6', '#543586'),
    ],
    '2x3': (P) => [
      ...awning(32, 6),
      line('LA TIENDA', 16, 9.2, 4.5, 27.5, '#ffd84a'),
      line('DEL BARRIO', 16, 15.8, 3.1, 27.5, '#fffaf0'),
      ...place(broche(), 3.6, 21, 0.76),
      ...place(espinaca(), 18, 21, 0.76),
      ...place(botas(), 2.8, 35.4, 0.76),
      ...place(alfajor(), 17, 35, 0.78),
      back(P, '#6d47a6', '#543586'),
    ],
  },
  // Un comercio de mentira que en este barrio trabajaría mucho.
  'casa-lavadero': {
    '2x1': (P) => [
      ...place(zapatilla('limpia'), 2.6, 9.6, 1.42),
      sparkle(27, 9, 3.4),
      sparkle(5.6, 11.2, 2.4),
      sparkle(30.4, 27.4, 2.2),
      line('LAVADERO', 52, 5.2, 5.6, 36, '#fffaf0'),
      line('DE ZAPATILLAS', 52, 13.2, 3.8, 36, '#fffaf0'),
      line('¡QUEDAN COMO', 52, 21.6, 3.3, 36, '#ffe15c'),
      line('NUEVAS!', 52, 27, 4.4, 36, '#ffe15c'),
      ...bubbles([33, 36], 11),
      back(P, '#3f9be0', '#2f7fc4'),
    ],
    '2x3': (P) => [
      ...place(zapatilla('limpia'), 3.2, 5, 1.26),
      sparkle(25.4, 4.8, 3),
      sparkle(5.4, 6, 2.2),
      line('LAVADERO', 16, 26.4, 4.4, 27.5, '#fffaf0'),
      line('DE ZAPATILLAS', 16, 32.6, 3, 27.5, '#fffaf0'),
      line('¡QUEDAN', 16, 38.2, 2.9, 27.5, '#ffe15c'),
      line('COMO NUEVAS!', 16, 42.4, 2.9, 27.5, '#ffe15c'),
      ...bubbles([32, 25], 12),
      back(P, '#3f9be0', '#2f7fc4'),
    ],
  },
  // Para quien quiera anunciar.
  'casa-tu-aviso': {
    '2x1': (P) => [
      line('TU AVISO', 36, 4.4, 8, 56, '#2b2833'),
      line('ACÁ', 36, 16.6, 8, 40, '#d8402f'),
      arrow(12.5, 16.4, 9),
      arrow(59.5, 16.4, 9),
      line('ESQUIVASORETES.COM.AR', 36, 29.6, 2.9, 62, '#2b2833', { tall: 0.6, bevel: 0.35 }),
      rays(36, 18, 18, '#ffdb66', 60),
      back(P, '#ffc22e', '#ffb31f'),
    ],
    '2x3': (P) => [
      line('TU', 16, 4.6, 7.4, 27, '#2b2833'),
      line('AVISO', 16, 15.4, 6.6, 27, '#2b2833'),
      line('ACÁ', 16, 26.4, 7.4, 27, '#d8402f'),
      arrow(16, 37.4, 7.6),
      rays(16, 24, 18, '#ffdb66', 60),
      back(P, '#ffc22e', '#ffb31f'),
    ],
  },
  // El perro perdido de la misión.
  'casa-toby': {
    '2x1': (P) => [
      ...place(toby(), 4.6, 6.4, 0.98),
      ...photo(3, 4, 27, 28),
      line('SE BUSCA', 51.5, 5, 6.2, 37, '#d8402f'),
      line('TOBY', 51.5, 14.6, 7, 34, '#2b2833'),
      line('SI LO VES, AVISÁ', 51.5, 26.4, 3.3, 37, '#2b2833', { tall: 0.6, bevel: 0.35 }),
      back(P, '#f0e4c8', '#e6d6b4'),
    ],
    '2x3': (P) => [
      line('SE BUSCA', 16, 3, 5, 27.5, '#d8402f'),
      ...place(toby(), 4.6, 11.6, 0.95),
      ...photo(3.4, 10.2, 25.2, 25.4),
      line('TOBY', 16, 38.6, 6, 26, '#2b2833'),
      back(P, '#f0e4c8', '#e6d6b4'),
    ],
  },
  // Los rankings.
  'casa-ranking': {
    '2x1': (P) => [
      ...place(copa(), 4.5, 4.4, 1.5),
      line('¿QUIÉN CORRE', 51, 5.6, 4.6, 38, '#fffaf0'),
      line('MÁS RÁPIDO?', 51, 12.8, 4.6, 38, '#fffaf0'),
      line('MIRÁ', 51, 21.4, 3.6, 38, '#ffd84a'),
      line('EL RANKING', 51, 26.8, 4.2, 38, '#ffd84a'),
      ...stars([32, 36], 8),
      rays(16.5, 17, 14, '#36458f', 24),
      back(P, '#27336f', '#1d2657'),
    ],
    '2x3': (P) => [
      ...place(copa(), 6, 2.6, 1.25),
      line('¿QUIÉN CORRE', 16, 27, 3.4, 27.5, '#fffaf0'),
      line('MÁS RÁPIDO?', 16, 32, 3.4, 27.5, '#fffaf0'),
      line('MIRÁ', 16, 38, 2.9, 27.5, '#ffd84a'),
      line('EL RANKING', 16, 42.2, 3.3, 27.5, '#ffd84a'),
      ...stars([32, 26], 8),
      rays(16, 13, 14, '#36458f', 20),
      back(P, '#27336f', '#1d2657'),
    ],
  },
};

/** Toldo a rayas, con la punta redondeada. */
function awning(w, h) {
  const n = Math.round(w / 8);
  const s = w / n;
  const strip = (odd) => (x, y) => {
    let best = -9;
    for (let k = odd; k < n; k += 2) best = Math.max(best, insideBox(x - (k + 0.5) * s, y - (h / 2 - 2), s / 2 + 0.02, h / 2 + 2, s * 0.42));
    return best;
  };
  const relief = (x, y, d) => 1.5 * roundEdge(d, 1.6);
  return [
    { d: strip(0), color: hex('#e2483c'), h: relief },
    { d: strip(1), color: hex('#f3ede0'), h: relief },
  ];
}
function bubbles([w, h], seed) {
  return Array.from({ length: 13 }, (_, k) => {
    const r = (n) => hash(k, n, seed);
    const size = range(r(3), 0.7, 2.3);
    return { d: ball(range(r(1), 2, w - 2), range(r(2), 2, h - 2), size), color: hex('#a5dcff'), tall: 0.6 * size, bevel: size, shine: 0.8, skin: 0.1 };
  });
}
function stars([w, h], count) {
  return Array.from({ length: count }, (_, k) => sparkle(range(hash(k, 1, 77), 2, w - 2), range(hash(k, 2, 77), 2, h - 2), range(hash(k, 3, 77), 1, 1.9), '#ffe9a0'));
}
/** Flecha gorda hacia abajo. */
function arrow(cx, y, h) {
  return { d: join(0.4, box(cx, y + h * 0.3, h * 0.17, h * 0.3, 0.5), stick(cx, y + h * 0.92, cx - h * 0.36, y + h * 0.56, h * 0.13), stick(cx, y + h * 0.92, cx + h * 0.36, y + h * 0.56, h * 0.13)), color: hex('#d8402f'), tall: 1.1, bevel: 0.9, skin: 0.4 };
}
/** La foto pegada: el cielo de fondo y el borde blanco. */
function photo(x, y, w, h) {
  return [
    { d: box(x + w / 2, y + h / 2, w / 2 - 1.3, h / 2 - 1.3, 0.4), color: (px, py) => mixColor(hex('#8fd0f0'), hex('#c9ecf8'), smooth(y, y + h, py)), h: () => 0.4, skin: 0.6 },
    { d: box(x + w / 2, y + h / 2, w / 2, h / 2, 0.7), color: hex('#fdfaf2'), tall: 0.8, bevel: 0.5, skin: 0.5 },
  ];
}

// ================================================================== salida

const avisos = (format) => Object.fromEntries(Object.entries(AVISOS).map(([id, art], k) => [id, () => model(...PANEL[format], art[format](PANEL[format]), { seed: 600 + k * 40 })]));

const atlases = {
  marcos: {
    cartelera,
    afichera,
    etiqueta,
    'brillo-2x1': () => brillo(PANEL['2x1'], false),
    'brillo-2x3': () => brillo(PANEL['2x3'], true),
  },
  'avisos-2x1': avisos('2x1'),
  'avisos-2x3': avisos('2x3'),
};

await generar({ script: import.meta.url, carpeta: 'carteleras', atlases });
