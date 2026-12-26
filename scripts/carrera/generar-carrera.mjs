// Los dibujos del nivel de la carrera, de plastilina → public/assets/carrera (npm run carrera).
//
//   npm run carrera                    todo
//   npm run carrera -- cosas           sólo ese atlas (autos, cosas) o la pista, el pasto o el horizonte
//   npm run carrera -- --rapido        una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, pits, smooth } from '../plastilina/plastilina.mjs';
import { COLORES, cupecita } from './autos.mjs';

// ================================================================== el piso, desenrollado

/**
 * La pista y el pasto se dibujan como si se miraran de arriba; el juego los pone en perspectiva,
 * renglón por renglón. Cada uno se repite para el fondo (src/carrera/pistaTuning.ts, `tile`).
 */
const PISTA = { w: 232, h: 120, medio: 95 };
const pista = () =>
  clayOf(PISTA.w, PISTA.h).render((x, y) => {
    const c = Math.abs(x - PISTA.w / 2);
    // Se repite de arriba a abajo: el ruido va girado para que cierre.
    const n = (size, seed) => fbm(y, x, size, 3, seed, PISTA.h);
    const tone = n(30, 9001);
    let h = 0.4 * knead(y, x, 9003, 1, PISTA.h) - 0.25 * pits(y, x, 9005, 3.2, 0.4, PISTA.h);
    let color = mixColor(hex('#75737e'), tone > 0 ? hex('#85828e') : hex('#64616d'), clamp(Math.abs(tone) * 1.1));
    // La huella que dejan las gomas.
    color = mixColor(color, hex('#4f4c58'), 0.4 * smooth(16, 4, Math.abs(c - 34)));
    // Rayas del medio, cada media vuelta del dibujo.
    const u = y % 60;
    if (c < 1.7 && Math.abs(u - 30) < 15) {
      color = hex('#f4f0e4');
      h += 0.5;
    }
    // Línea blanca y piano rojo y blanco.
    if (c > PISTA.medio - 5 && c < PISTA.medio - 2.4) color = mixColor(color, hex('#f4f0e4'), 0.9);
    if (c >= PISTA.medio) {
      const rojo = Math.floor(y / 15) % 2 === 0;
      const seam = smooth(1, 0.2, Math.min(y % 15, 15 - (y % 15)));
      color = mixColor(rojo ? hex('#e8483a') : hex('#fbf6ea'), hex('#8a5a54'), 0.4 * seam);
      h = 2.2 * smooth(0, 2, c - PISTA.medio) * smooth(12, 9, c - PISTA.medio) - 0.7 * seam + 0.3 * knead(y, x, 9011, 1, PISTA.h);
    }
    return { h, color, a: smooth(11.6, 11, c - PISTA.medio), shine: 0.08 };
  });

/** Pasto en dos franjas, más clara y más oscura: son las que dan la velocidad. */
const pasto = () =>
  clayOf(160, PISTA.h).render((x, y) => {
    const clara = y < PISTA.h / 2;
    const tone = fbm(y, x, 16, 3, 9021, PISTA.h);
    const tuft = noise(y / 2, x / 3, 9023, PISTA.h / 2);
    const base = clara ? hex('#86c659') : hex('#6fb04c');
    return { h: 0.8 * tuft + 0.4 * knead(y, x, 9025, 1, PISTA.h), color: mixColor(base, tone > 0 ? hex('#a2d768') : hex('#589a42'), clamp(Math.abs(tone) * 0.55)), shine: 0.05 };
  });

// ================================================================== el fondo

const LARGO = 640;
/** Lo que se ve a lo lejos: los monoblocks, los árboles y el tanque de agua. Se repite. */
const horizonte = () => {
  const h = 58;
  const parts = [];
  const lomo = within((x, y) => y - 47 + 3 * Math.sin((x / LARGO) * Math.PI * 4), [0, 40, LARGO, h]);
  parts.push({ d: lomo, color: hex('#78b457'), tall: 2, bevel: 2, skin: 0.6 });
  // Copas de los árboles, por delante de los edificios.
  for (let i = 0; i < 46; i++) {
    const x = ((i + 0.5) / 46) * LARGO + 5 * (hash(i, 1, 9101) - 0.5);
    const r = 5 + 4 * hash(i, 2, 9101);
    if (x < 12 || x > LARGO - 12) continue;
    parts.push({ d: ball(x, 47 - r * 0.4, r * 1.25, r), color: hex(['#4f9a4f', '#5fa856', '#3f8848'][i % 3]), tall: 2.6, bevel: 3, skin: 1, cast: 2 });
  }
  const edificio = (x, w, alto, color, i) => {
    const top = 48 - alto;
    const cols = Math.floor((w - 4) / 6);
    const rows = Math.floor((alto - 5) / 6);
    const ventanas = Array.from({ length: cols * rows }, (_, k) => box(x - w / 2 + 5 + (k % cols) * 6, top + 5 + Math.floor(k / cols) * 6, 1.7, 1.5, 0.3));
    return [
      { d: join(0, ...ventanas), color: hex('#5d7488'), h: () => 0.6, skin: 0, shine: 0.5, flat: true },
      { d: join(0, box(x + w * 0.2, top - 2, 3, 2.4, 0.4), stick(x - w * 0.24, top - 6, x - w * 0.24, top, 0.5)), color: hex('#a8a4a0'), tall: 1.2, bevel: 0.8 },
      { d: box(x, top + alto / 2, w / 2, alto / 2, 0.8), color: (px, py) => mixColor(hex(color), hex('#ffffff'), 0.5 * smooth(1.2, 0.6, Math.abs(((py - top) % 12) - 11))), tall: 2, bevel: 1.2, skin: 0.6, cast: 3, seed: i },
    ];
  };
  [[40, 36, 34, '#d8d2c6'], [84, 30, 26, '#a9cfdc'], [140, 40, 36, '#e3c9a4'], [186, 26, 24, '#d8d2c6'], [262, 44, 32, '#c9b8d4'], [318, 30, 38, '#d8d2c6'], [362, 34, 26, '#f0c0a0'], [436, 40, 35, '#a9cfdc'], [484, 28, 28, '#d8d2c6'], [548, 42, 33, '#e3c9a4'], [600, 30, 25, '#c9b8d4']].forEach(([x, w, a, c], i) => parts.push(...edificio(x, w, a, c, i)));
  // El tanque de agua.
  parts.push({ d: join(0.6, ball(224, 14, 9, 7), box(224, 16, 8.6, 3, 1)), color: (x, y) => (Math.abs(y - 15) < 1.6 ? hex('#e8483a') : hex('#f4efe2')), tall: 2.4, bevel: 3, shine: 0.3, cast: 2 }, { d: join(0, stick(218, 18, 215, 48, 1), stick(230, 18, 233, 48, 1), stick(224, 18, 224, 48, 1), stick(217, 32, 231, 32, 0.7)), color: hex('#8f8b94'), tall: 1.4, bevel: 0.9 });
  return model(LARGO, h, parts, { seed: 9100 });
};

// ================================================================== al costado y en la pista

const cono = () =>
  model(20, 24, [
    { d: both(poly([[8.2, 1.5], [11.8, 1.5], [16, 20], [4, 20]], 0.8), join(0, box(10, 7.4, 9, 1.7, 0.1), box(10, 13.6, 9, 1.9, 0.1))), color: hex('#fbf3e4'), tall: 2.4, bevel: 2.6, skin: 0.3, flat: true, shine: 0.3 },
    { d: poly([[8.2, 1.5], [11.8, 1.5], [16, 20], [4, 20]], 0.8), color: hex('#f2602a'), tall: 2.2, bevel: 2.6, skin: 0.4, shine: 0.3, cast: 1.6 },
    { d: box(10, 20.8, 9, 2, 1), color: hex('#d94c1c'), tall: 1.4, bevel: 1, skin: 0.4 },
  ], { seed: 9200 });

/** La mancha de aceite, tornasolada. */
const aceite = () => {
  const [w, h] = [60, 18];
  const d = within((x, y) => 8 * (1 - Math.hypot((x - w / 2) / 27, (y - h / 2) / 7.2)) + 0.9 * noise(x / 6, y / 3, 9211), [0, 0, w, h]);
  return model(w, h, [{ d, color: (x, y) => { const t = fbm(x, y * 3, 14, 2, 9213); return mixColor(hex('#2b2833'), hex(t > 0.12 ? '#6a4fb0' : t < -0.12 ? '#2f8f94' : '#3d3a48'), clamp(Math.abs(t) * 2.2)); }, tall: 0.8, bevel: 1.4, shine: 0.95, skin: 0.1 }], { seed: 9210 });
};

/** Pila de gomas pintadas. */
const gomas = () =>
  model(40, 40, [0, 1, 2, 3].map((i) => ({ d: box(20 + (i % 2 ? 1 : -1), 6.6 + i * 9, 16.4, 4.8, 4.4), color: (x) => mixColor(hex(i % 2 ? '#fbf3e4' : '#e8483a'), hex('#2b2830'), 0.28 * smooth(0.5, 1, Math.sin(x * 1.5))), h: (x, y, d) => 3 * smooth(0, 4, d) + 0.4 * Math.sin(x * 1.5), skin: 0.5, cast: 2 })), { seed: 9220 });

/** El cartel de la curva: las flechas van para la derecha. */
const curva = () =>
  model(74, 44, [
    { d: join(0, ...[13, 33, 53].map((x) => poly([[x - 5, 4], [x + 2, 4], [x + 10, 15], [x + 2, 26], [x - 5, 26], [x + 3, 15]], 0.4))), color: hex('#ffd23f'), tall: 2, bevel: 1, skin: 0.3 },
    { d: box(37, 15, 36, 13.6, 2), color: hex('#2b2830'), tall: 1.8, bevel: 1.4, skin: 0.4, cast: 2 },
    ...[14, 60].map((x) => ({ d: stick(x, 26, x, 42, 1.8), color: hex('#a8a4a0'), tall: 1.6, bevel: 1.2 })),
  ], { seed: 9230 });

const gente = (x, y, i) => {
  const piel = ['#f0c0a0', '#c98a62', '#8a5a3c', '#e0a680'][i % 4];
  const ropa = ['#e8554a', '#3f8fc4', '#f2c53a', '#57b06a', '#c07ae0', '#ffffff', '#f2812e'][Math.floor(hash(i, 3, 9241) * 7)];
  const arriba = hash(i, 5, 9241) > 0.6;
  return [
    { d: ball(x, y - 1.2, 2.7, 1.9), color: hex(['#3a2320', '#2b1f1b', '#d9b04a', '#8a4a2a', '#e8554a'][Math.floor(hash(i, 7, 9241) * 5)]), tall: 3, bevel: 1.2, skin: 0.4 },
    { d: ball(x, y, 2.5), color: hex(piel), tall: 2.6, bevel: 1.6, skin: 0.3 },
    ...(arriba ? [{ d: join(0, stick(x - 2.6, y + 4, x - 5, y - 3.4, 1), stick(x + 2.6, y + 4, x + 5, y - 3.4, 1)), color: hex(piel), tall: 2.2, bevel: 0.9 }] : []),
    { d: box(x, y + 6, 3.6, 4, 2), color: hex(ropa), tall: 2, bevel: 1.8, skin: 0.5 },
  ];
};
/** La tribuna, con la hinchada saltando (dos cuadros). */
const tribuna = (salto) => () => {
  const [w, h] = [170, 84];
  const filas = [0, 1, 2].flatMap((f) => [
    ...Array.from({ length: 16 }, (_, i) => gente(10 + i * 10 + (f % 2) * 3, 53 - f * 15 - (hash(i, f, 9251) > 0.5 === salto ? 2.4 : 0), i + f * 16)).flat(),
    { d: box(w / 2, 64 - f * 15, 82, 4, 1), color: hex(['#e8e2d4', '#d8d2c4', '#c8c2b6'][f]), tall: 2.4, bevel: 1.2, skin: 0.5, cast: 3 },
  ]);
  return model(w, h, [
    { d: box(w / 2, 73, 83, 7.6, 1), color: (x, y) => (Math.floor(x / 9) % 2 ? hex('#3f8fc4') : hex('#fbf6ea')), tall: 3, bevel: 1.2, skin: 0.5, cast: 3 },
    ...filas,
    { d: box(w / 2, 5, 84, 4, 1.6), color: hex('#e8483a'), tall: 3, bevel: 1.6, cast: 5 },
    { d: join(0, ...[6, 60, 110, 164].map((x) => stick(x, 6, x, 70, 1.3))), color: hex('#a8a4a0'), tall: 1.4, bevel: 1 },
    { d: box(w / 2, 40, 80, 34, 1), color: hex('#6f6a7c'), h: () => -2, skin: 0.2, flat: true },
  ], { seed: 9240 });
};

const cuadros = (d, step) => ({ d, color: (x, y) => ((Math.floor(x / step) + Math.floor(y / step)) % 2 ? hex('#2b2830') : hex('#fbf6ea')), tall: 1.6, bevel: 1, skin: 0.4, cast: 2 });
/** El arco de la largada: se agranda en el juego (va de lado a lado de la pista). */
const arco = () => {
  const [w, h] = [250, 82];
  return model(w, h, [
    cuadros(box(w / 2, 14, 118, 9, 0.4), 6),
    { d: box(w / 2, 14, 121, 12, 1.6), color: hex('#e8483a'), tall: 1.8, bevel: 1.4, skin: 0.4, cast: 4 },
    ...[8, w - 8].map((x) => ({ d: box(x, 50, 4.6, 31, 1), color: (px, y) => (Math.floor(y / 9) % 2 ? hex('#e8483a') : hex('#fbf6ea')), tall: 2.4, bevel: 2, skin: 0.4, cast: 2 })),
  ], { seed: 9260 });
};

/** Cartel de publicidad inventada: puro dibujo, sin letras. */
const cartel = (fondo, dibujo, seed) =>
  model(64, 40, [
    ...dibujo,
    { d: box(32, 14, 29, 11.4, 1), color: hex(fondo), tall: 1.6, bevel: 1, skin: 0.4 },
    { d: box(32, 14, 31, 13.4, 1.6), color: hex('#fbf6ea'), tall: 1.4, bevel: 1.2, cast: 2 },
    ...[12, 52].map((x) => ({ d: stick(x, 26, x, 38, 1.5), color: hex('#8f8b94'), tall: 1.4, bevel: 1 })),
  ], { seed });
const rueda = (x, y, r) => [{ d: ball(x, y, r * 0.42), color: hex('#cfd5de'), tall: 3, bevel: 1.4, shine: 0.7 }, { d: ball(x, y, r), color: hex('#2b2830'), tall: 2.4, bevel: 2, skin: 0.4 }];
const mate = [{ d: stick(32, 14, 39, 4, 1), color: hex('#cfd5de'), tall: 2.6, bevel: 0.8, shine: 0.8 }, { d: ball(30, 11, 6.6, 1.8), color: hex('#6fae4a'), tall: 3, bevel: 1 }, { d: join(1.4, ball(30, 16.6, 7.6, 6.6), box(30, 11.6, 6, 1.4, 1)), color: hex('#c98444'), tall: 2.4, bevel: 3, shine: 0.3 }];

const bandera = () =>
  model(34, 46, [cuadros(within((x, y) => Math.min(x - 5, 32 - x, y - 3 - 1.4 * Math.sin(x / 4), 23 + 1.4 * Math.sin(x / 4) - y), [5, 0, 33, 26]), 4.6), { d: stick(5, 2, 5, 44, 1.3), color: hex('#e0b04a'), tall: 2, bevel: 1, shine: 0.4 }], { seed: 9290 });

/** Un estrellón, humo del trompo y el rayo del turbo. */
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 2.4 : 5.4; return [6 + r * Math.cos(a), 6 + r * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 1.6, bevel: 1.2, shine: 0.5, glow: 0.2 }], { seed: 9300 });
const rayo = () => model(18, 24, [{ d: poly([[11, 1], [2, 13], [8, 13], [6, 23], [16, 9.6], [10, 9.6]], 0.6), color: hex('#ffd23f'), tall: 2.2, bevel: 1.4, shine: 0.5, glow: 0.25 }], { seed: 9310 });
const llama = (s) => () => {
  const flame = (k) => within((x, y) => { const v = (y - 3) / (s * 2.1 * k); const u = (x - 9) / (s * k); return v < 0 ? s * k * 0.5 - Math.hypot(x - 9, y - 3) : (0.7 * Math.max(0, 1 - v) ** 0.7 - Math.abs(u)) * s * k * 0.7; }, [0, 0, 18, 26]);
  return model(18, 26, [{ d: flame(0.4), color: hex('#fffbe0'), tall: 1.4, bevel: 1.2, glow: 0.6, skin: 0.1 }, { d: flame(0.72), color: hex('#7fd8ff'), tall: 1.6, bevel: 1.6, glow: 0.45, skin: 0.2 }, { d: flame(1), color: hex('#3f8fe8'), tall: 2, bevel: 2, glow: 0.3, skin: 0.3 }], { seed: 9320 });
};
const semaforo = (n) => () => {
  const luz = (i) => ball(16 + i * 18, 14, 6.6);
  return model(68, 28, [...[0, 1, 2].map((i) => ({ d: luz(i), color: hex(n === 4 ? '#57e06a' : i < n ? '#ff4a3a' : '#4a3440'), tall: 2.4, bevel: 3, shine: 0.6, glow: n === 4 || i < n ? 0.45 : 0, skin: 0.1 })), { d: box(34, 14, 32, 12, 5), color: hex('#2b2830'), tall: 2.4, bevel: 2, cast: 2 }], { seed: 9330 });
};

const W = 92;
const H = 66;
/** Lo que asoma por debajo del medio del auto, visto un poco de arriba. */
const APOYO = 16;
const auto = (c, giro, inclina = 0) => () => sculpt(W, H, cupecita(c, giro, inclina), { ground: H - APOYO, cx: W / 2, tilt: 0.3 });
/** Derecho, doblando poco y doblando mucho (el otro lado es el espejo). */
const DOBLA = { recto: [0, 0], poco: [0.2, 0.03], mucho: [0.42, 0.06] };
const cuadrosDe = (id, c) => Object.fromEntries(Object.entries(DOBLA).map(([name, [g, i]]) => [`${id}-${name}`, auto(c, g, i)]));
const TROMPO = [1, 2, 3, 4, 5, 6, 7];

await generar({
  script: import.meta.url,
  carpeta: 'carrera',
  pieces: { pista, pasto, horizonte },
  atlases: {
    autos: {
      ...Object.assign({}, ...Object.entries(COLORES).map(([id, c]) => cuadrosDe(id, c))),
      ...Object.fromEntries(TROMPO.map((i) => [`jugador-trompo${i}`, auto(COLORES.jugador, (i / 8) * Math.PI * 2)])),
    },
    cosas: {
      cono, aceite, gomas, curva, arco, bandera, estrella, rayo,
      tribuna0: tribuna(false), tribuna1: tribuna(true),
      cartel0: () => cartel('#3f8fc4', rueda(32, 14, 9.4), 9270),
      cartel1: () => cartel('#f2c53a', mate, 9275),
      cartel2: () => cartel('#57b06a', [{ d: join(0, ...[0, 1, 2].map((i) => stick(16 + i * 11, 20, 26 + i * 11, 8, 2.4))), color: hex('#fbf6ea'), tall: 2.4, bevel: 1.6 }], 9280),
      llama0: llama(7), llama1: llama(5.8),
      ...Object.fromEntries([0, 1, 2, 3, 4].map((n) => [`luces${n}`, semaforo(n)])),
    },
  },
});
