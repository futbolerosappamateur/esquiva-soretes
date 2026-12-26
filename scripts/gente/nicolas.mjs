// La gente que sólo anda por San Nicolás: la de los teatros y las pizzerías de Corrientes, la de
// Tribunales y una estatua viviente. Todos inventados, y ninguno con marcas a la vista.
import { smooth } from '../plastilina/plastilina.mjs';
import { anda } from './boca.mjs';
import { bandolera, palma } from './cosas.mjs';
import { add, ball, block, darker, drum, FLOOR, joint, lathe, lighter, piece, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
/** Algo que cuelga o se apoya de una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La linterna del acomodador, prendida. */
function linterna(S) {
  const F = enMano(S, 0, [0.4, 0.4, 0], { lean: 0.3 });
  return [
    roll(F, [-2.6, 0, 0], [2, 0, 0], 0.8, 0.8, { color: '#3a3a46', shine: 0.6, skin: 0.2, g: 'linterna' }),
    roll(F, [2, 0, 0], [3.8, 0, 0], 1, 1.6, { color: '#c9ccd6', shine: 0.7, skin: 0.1, g: 'foco' }),
    ball(F, [4.3, 0, 0], [0.7, 1.35, 1.35], { color: '#fff3b0', skin: 0, shine: 0.6 }),
  ];
}

/** Tres cajas de pizza, calentitas, sobre las dos manos. */
function cajas(S, sway = 0) {
  const F = joint(S.chest, [8.8, 1.6, 0], { lean: 0.04 * sway });
  return [0, 1, 2].flatMap((i) => {
    const cajon = joint(F, [0.3 * (i - 1), i * 2.1, 0.3 * ((i % 2) - 0.5)], { yaw: 0.07 * (i - 1) });
    return [
      block(cajon, [0, 0, 0], [4.9, 0.95, 4.9], 0.25, { color: (x, y, z) => (y < 0.5 && y > -0.2 && Math.abs(z) < 4.2 ? rgb('#c9402f') : rgb('#f3e3c0')), skin: 0.4 }),
      ...(i === 2 ? [drum(cajon, [0, 1.05, 0], 2.6, 0.16, 0.1, { color: '#c9402f', skin: 0.2 })] : []),
    ];
  });
}

/** Una pila de expedientes atados con cinta. */
function expedientes(S, sway = 0) {
  const F = joint(S.chest, [7.6, 3.4, 0], { lean: -0.05 + 0.03 * sway });
  const tapas = ['#c9a86a', '#7fa0c4', '#d9765a', '#e8d9b0', '#86b08a'];
  return [
    ...tapas.flatMap((color, i) => {
      const G = joint(F, [0.25 * ((i % 3) - 1), i * 1.75 - 3, 0], { yaw: 0.09 * ((i % 3) - 1) });
      return [
        block(G, [0, 0, 0], [3.3, 0.8, 4.6], 0.2, { color: (x, y) => (Math.abs(y) > 0.5 ? rgb(color) : rgb('#fffaf0')), bump: (x, y) => 0.06 * Math.sin(y * 14), skin: 0.3 }),
      ];
    }),
    block(F, [0, 0.4, 0], [3.7, 4.5, 0.4], 0.2, { color: '#c22f3f', skin: 0.2 }),
    ball(F, [3.6, 0.6, 0], [0.5, 0.9, 1.2], { color: '#c22f3f', skin: 0.3 }),
  ];
}

/** La varita y la paloma del mago, que se le para en la mano. */
function magia(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.5 + 0.08 * sway });
  const P = enMano(S, 1, [0.4, 2.2, 0]);
  return [
    roll(F, [0, -2, 0], [0, 7.6, 0], 0.42, 0.36, { color: '#241f28', skin: 0.1, shine: 0.5, g: 'varita' }),
    roll(F, [0, 7.4, 0], [0, 9, 0], 0.42, 0.42, { color: '#ffffff', skin: 0.1, g: 'punta' }),
    ...[[0, 11, 0], [1.6, 9.8, 0.8], [-1.4, 10, -0.6]].map((p, i) => ball(F, p, 0.75 - i * 0.12, { color: '#ffd84a', shine: 0.7, skin: 0 })),
    ball(P, [0, 1.6, 0], [2.4, 1.8, 1.7], { color: '#fbf8f4', skin: 0.5, g: 'paloma', k: 0.8 }),
    ball(P, [1.9, 3.7, 0], 1.3, { color: '#ffffff', skin: 0.3, g: 'paloma', k: 0.8 }),
    roll(P, [-1.8, 1.7, 0], [-4.6, 1.2, 0], 1, 0.7, { color: '#ece6ea', skin: 0.4, g: 'paloma', k: 0.6 }),
    ball(P, [3.3, 3.5, 0], [0.8, 0.35, 0.4], { color: '#f2a03a', skin: 0.1 }),
    ...[1, -1].map((s) => ball(P, [2.5, 4.1, 0.95 * s], 0.32, { color: '#241c20', shine: 0.8, skin: 0 })),
  ];
}

/** El tutú: tres vueltas de tul, bien paradas. */
function tutu(S, sway = 0) {
  const F = joint(S.pelvis, [0, 1.6, 0], { lean: 0.05 * sway });
  return [0, 1, 2].map((i) =>
    piece(F, (x, y, z) => {
      const r = Math.hypot(x, z);
      const a = Math.atan2(z, x);
      const borde = 11.2 - i * 1.5 + 0.45 * Math.cos(a * 13 + i);
      return Math.max(r - borde, Math.abs(y - (0.9 * i - 0.5) - 0.32 * Math.sin(a * 13 + i) * smooth(4, 10, r)) - 0.42) * 0.7;
    }, 12.5, { color: ['#f7b8cf', '#fbd0de', '#fde4ec'][i], skin: 0.4 }));
}

/** La torre de libros de la librera. */
function pilaDeLibros(S, sway = 0) {
  const F = joint(S.chest, [7.8, 0.6, 0], { lean: 0.03 * sway });
  return ['#b83a34', '#2f6f9a', '#e0ad45', '#3f7a4f', '#7a4a86', '#d9743a'].map((color, i) =>
    block(joint(F, [0.4 * Math.sin(i * 2.1), i * 1.9 - 1, 0.3 * Math.cos(i * 1.7)], { yaw: 0.16 * Math.sin(i * 1.3) }), [0, 0, 0], [2.7, 0.85, 3.9 - 0.12 * i], 0.22, {
      color: (x, y) => (Math.abs(y) < 0.48 && x < 2.3 ? rgb('#fff6e0') : rgb(color)), skin: 0.3, shine: 0.15,
    }));
}

/** El tarrito de la estatua, para las monedas. */
function tarrito(S) {
  const F = enMano(S, 1, [0.2, -1.4, 0]);
  return [
    lathe(F, [[-2.4, 1.7, 1.7], [1.4, 2.1, 2.1]], 0.25, { color: PLATA, skin: 0.3, shine: 0.7 }),
    ring(F, [0, 1.6, 0], 2, 0.35, { color: lighter(PLATA, 0.3), shine: 0.8, skin: 0.1 }),
    ...[[0.5, 1.9, 0.3], [-0.6, 2, -0.5]].map((p) => ball(F, p, [0.95, 0.3, 0.95], { color: '#f2c23a', shine: 0.8, skin: 0 })),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El acomodador del teatro: uniforme bordó con botones dorados y la linterna. */
const ACOMODADOR = {
  k: 1.02,
  skin: '#d99a70',
  hair: { style: 'corto', color: '#c9c4c0', low: -1.4 },
  brows: { color: '#a9a4a0', r: 0.6, y: 3.7 },
  mustache: { color: '#c9c4c0', w: 2.8, r: 0.75 },
  nose: { r: 1.45 },
  hat: { style: 'plato', color: '#9a2438', band: '#e0ad45' },
  body: { belly: 0.7, wide: 1 },
  top: { kind: 'camisa', color: '#9a2438', sleeve: 'larga', long: 1.8, trim: '#e0ad45', cuff: '#e0ad45' },
  bottom: { kind: 'largo', color: '#2b2838' },
  shoes: { kind: 'zapato', color: '#1f1b22', sole: '#3a3640' },
  details: (S) => [
    ...[1, -1].flatMap((s) => [ROPA.botones(S, '#f2c85a', 4, 2, 10.4, 1.7 * s), ball(S.over(12.6, 4.2 * s, 0.2), [0, 0, 0], [1, 0.6, 1.5], { color: '#e0ad45', shine: 0.5, skin: 0.4 })]),
    ROPA.cuello(S, '#e0ad45'),
  ],
};

/** La pizzera: gorro blanco, delantal y tres grandes de muzza. */
const PIZZERA = {
  k: 0.98,
  skin: '#e8b08a',
  hair: { style: 'colita', color: '#5a2f20', tie: '#c9402f' },
  brows: { r: 0.5, y: 3.8 },
  lashes: true,
  cheeks: 1,
  nose: { r: 1.3 },
  hat: { style: 'lana', color: '#ffffff' },
  body: { bust: 0.8, belly: 0.5, wide: 0.98 },
  top: { kind: 'remera', color: '#c9402f', sleeve: 'corta', long: 1.2, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && y < 9.6 && Math.abs(z) < 4 ? rgb('#fffaf0') : rgb('#c9402f')), sleevePaint: () => rgb('#c9402f') },
  bottom: { kind: 'largo', color: '#3f4a5c' },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#c9402f', accent: '#2f7a4f' },
  details: (S) => [...[1, -1].map((s) => ROPA.tira(S, 9.4, 13.2, s * 2.2, 0.45, { color: '#fffaf0', g: `del${s}` }))],
};

/** La abogada, a las corridas con los expedientes. */
const ABOGADA = {
  k: 1,
  skin: '#8f5a3c',
  hair: { style: 'rodete', color: '#241a1c', tie: '#e0ad45' },
  brows: { r: 0.5, y: 3.9 },
  lashes: true,
  lips: '#b83a4a',
  nose: { r: 1.25 },
  glasses: { color: '#7a2436' },
  body: { bust: 0.8, wide: 0.95 },
  top: { kind: 'camisa', color: '#34507a', sleeve: 'larga', long: 2.4, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < Math.max(0, y - 6.4) * 0.34 ? rgb('#ffffff') : rgb('#34507a')), sleevePaint: () => rgb('#34507a') },
  bottom: { kind: 'largo', color: '#34507a' },
  shoes: { kind: 'zapato', color: '#7a2436', sole: '#3a1a22' },
};

/** El mago: galera, moño y la paloma que sale de la nada. */
const MAGO = {
  k: 1.02,
  skin: '#f0c4a0',
  hair: { style: 'corto', color: '#2a2024' },
  brows: { r: 0.6, y: 3.9 },
  mustache: { color: '#2a2024', w: 3.6, r: 0.5 },
  cheeks: 0.8,
  nose: { r: 1.35 },
  hat: { style: 'ala', color: '#2f2838', band: '#c9304a', brim: 2.6, tall: 9.4, weave: false },
  body: { wide: 0.96, girth: 0.95 },
  top: { kind: 'camisa', color: '#4a2f7a', sleeve: 'larga', long: 1.8, trim: '#ffd23f', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.2 + Math.max(0, y - 4) * 0.2 ? rgb('#ffffff') : rgb('#4a2f7a')), sleevePaint: () => rgb('#4a2f7a') },
  bottom: { kind: 'largo', color: '#2f2838' },
  shoes: { kind: 'zapato', color: '#1f1b22', sole: '#5a5662' },
  details: (S) => [
    ...[1, -1].map((s) => ball(S.over(12.9, 1.5 * s, 0.5), [0, 0, 0], [0.6, 1.1, 1.4], { color: '#c9304a', skin: 0.3 })),
    ball(S.over(12.9, 0, 0.7), [0, 0, 0], 0.65, { color: '#a82238', skin: 0.2 }),
    ROPA.botones(S, '#ffd23f', 3, 3, 8.6),
  ],
};

/** La bailarina, camino al ensayo: tutú, rodete y calentadores. */
const BAILARINA = {
  k: 0.96,
  skin: '#f4cdb0',
  hair: { style: 'rodete', color: '#7a3f24', tie: '#f08fb0' },
  brows: { r: 0.45, y: 4 },
  lashes: true,
  lips: '#e0566e',
  cheeks: 1,
  nose: { r: 1.05 },
  body: { bust: 0.6, wide: 0.88, girth: 0.88 },
  top: { kind: 'remera', color: '#f08fb0', sleeve: 'corta', long: 0.8, trim: '#ffffff', cuff: '#ffffff' },
  bottom: { kind: 'calza', color: '#fbe3ea' },
  socks: { color: '#a98fd0', tall: 6 },
  shoes: { kind: 'zapato', color: '#f7b8cf', sole: '#e88aa8' },
};

/** La librera: rulos, saco verde y más libros de los que le entran. */
const LIBRERA = {
  k: 0.97,
  skin: '#d99c74',
  hair: { style: 'rulos', color: '#9a9298', r: 1.4, count: 90 },
  brows: { color: '#7a7278', r: 0.5, y: 3.8 },
  lips: '#c9566a',
  cheeks: 0.9,
  nose: { r: 1.35 },
  glasses: { color: '#2f7a6a', r: 2.6 },
  body: { bust: 0.8, belly: 0.6, wide: 1 },
  top: { kind: 'campera', color: '#3f7a5a', sleeve: 'larga', long: 2.6, trim: '#f2c86a', cuff: '#f2c86a' },
  bottom: { kind: 'largo', color: '#8a5a3a' },
  shoes: { kind: 'zapato', color: '#5a3424', sole: '#2f1c16' },
  details: (S) => ROPA.botones(S, '#f2c86a', 4, 1, 10.6),
};

const PLATA = '#b9bdc9';
const brillo = (c = PLATA) => ({ color: c, skin: 0.5, shine: 0.7 });
/** La estatua viviente, toda plateada, que volvió del recreo. */
const ESTATUA = {
  k: 1.04,
  skin: '#c6cad4',
  hair: { style: 'corto', color: '#9fa4b2' },
  brows: { color: '#8f94a4', r: 0.6, y: 3.8 },
  cheeks: 0,
  lips: '#a4a9b8',
  nose: { r: 1.35, ...brillo('#c6cad4') },
  hat: { style: 'ala', color: PLATA, band: '#8f94a4', brim: 3.4, tall: 7, weave: false },
  body: { wide: 1 },
  top: { kind: 'camisa', color: PLATA, sleeve: 'larga', long: 3, trim: '#9fa4b2', cuff: '#d9dce4' },
  bottom: { kind: 'largo', color: '#a4a9b8' },
  shoes: { kind: 'zapato', color: '#8f94a4', sole: '#7a7f90' },
  details: (S) => [ROPA.botones(S, '#e4e7ee', 4, 1, 9), ROPA.corbata(S, darker(PLATA, 0.18)), ROPA.cuello(S, '#d9dce4')],
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const conLinterna = (p, dy = 0) => ({ ...p, arms: [{ hand: [7.6, 5.4 + dy, 5], pole: [-0.6, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } });
/** Algo pesado abrazado contra el pecho, con las dos manos por debajo. */
const abrazando = (y, face) => (p, dy = 0) => ({ ...p, arms: [{ hand: [7.4, y + dy, 4.8], pole: [-0.7, -1, 0.7] }, { hand: [7.4, y + dy, -4.8], pole: [-0.7, -1, -0.7] }], grips: [false, false], face });
const conMagia = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [7.2, 9.4 + dy + Math.sin(TAU * t), 5.6], pole: [-0.5, -1, 0.7] }, { hand: [8.2, 7 - dy, -4.6], pole: [-0.5, -1, -0.7] }], grips: [true, false], face: { mouth: 'abierta', browUp: 0.6 } });
const deBallet = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [3.6, 14.6 + dy, 7.2], pole: [-0.2, 0.2, 1] }, { hand: [5.6, 6 + Math.sin(TAU * t), -8.4], pole: [-0.4, -0.4, -1] }], grips: [false, false], face: { mouth: 'sonrisa', browUp: 0.4 }, head: { ...p.head, lean: -0.08 } });
const deEstatua = (p) => ({ ...p, arms: [{ hand: [5.4, 13.4, 6.6], pole: [0, -0.6, 1] }, { hand: [6.4, 1.6, -5], pole: [-0.7, -1, -0.7] }], grips: [false, true], face: { mouth: 'recta' } });

export const NICOLAS = {
  acomodador: anda(ACOMODADOR, 21, [46, 62], 20, conLinterna, (S) => linterna(S)),
  pizzera: anda(PIZZERA, 21, [50, 60], 20, abrazando(-0.4, { mouth: 'abierta', browUp: 0.3 }), (S, f) => cajas(S, mece(f))),
  abogada: anda(ABOGADA, 25, [50, 62], 20, abrazando(-1, { mouth: 'abierta', browUp: 0.5 }), (S, f) => [expedientes(S, mece(f)), bandolera(S, { color: '#7a2436', side: -1 })]),
  mago: anda(MAGO, 21, [52, 70], 21, conMagia, (S, f) => magia(S, mece(f))),
  bailarina: anda(BAILARINA, 22, [48, 66], 23, deBallet, (S, f) => tutu(S, mece(f))),
  librera: anda(LIBRERA, 19, [48, 60], 20, abrazando(-1.6, { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => pilaDeLibros(S, mece(f))),
  estatua: anda(ESTATUA, 18, [46, 68], 20, deEstatua, (S) => tarrito(S), { arms: 0.1 }),
};
Object.values(NICOLAS).forEach(conParado);
