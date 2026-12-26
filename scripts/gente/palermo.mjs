// La gente que sólo anda por Palermo. Todos inventados, y ninguno con marcas a la vista.
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { anda } from './boca.mjs';
import { auriculares } from './cabeza.mjs';
import { bandolera, cordon, palma } from './cosas.mjs';
import { add, at, ball, block, darker, drum, FLOOR, joint, lathe, lighter, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado, cuadros, flores, lunares, rayas } from './vecinos.mjs';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Botellita de agua en la mano. */
function botellita(S) {
  const F = { ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0.4, 0.4, 0]) };
  return [
    drum(F, [0, 0.4, 0], 1.25, 2.9, 0.5, { color: '#5fc3e0', shine: 0.8, skin: 0.1 }),
    drum(F, [0, 0.6, 0], 1.32, 0.7, 0.2, { color: '#ffffff', skin: 0.2 }),
    drum(F, [0, 3.8, 0], 0.75, 0.7, 0.25, { color: '#e8567a', skin: 0.2, shine: 0.4 }),
  ];
}

/** La colchoneta de yoga, enrollada abajo del brazo, con el espiral a la vista. */
function colchoneta(S, { color = '#8a63b8' } = {}) {
  const F = joint(S.chest, [0.6, 5.4, 7.4], { lean: Math.PI / 2 - 0.16, yaw: -0.12 });
  const swirl = (x, y, z) => {
    const r = Math.hypot(x, z);
    const line = Math.abs((((r - (Math.atan2(z, x) / TAU) * 1.0) % 1.0) + 1.0) % 1.0 - 0.5);
    return Math.abs(y) > 8.4 ? mixColor(rgb(color), darker(color, 0.45), smooth(0.2, 0.08, line)) : rgb(color);
  };
  return [
    drum(F, [0, 0, 0], 2.9, 9, 0.35, { color: swirl, skin: 0.7 }),
    ...[-4.6, 4.6].map((y) => ring(F, [0, y, 0], 2.95, 0.42, { color: lighter(color, 0.55), skin: 0.4 })),
  ];
}

/** Un café para llevar, con su faja de cartón. */
function cafe(S) {
  const F = { ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0.6, 0.6, 0.1]) };
  return [
    lathe(F, [[-2.2, 1.15, 1.15], [2.8, 1.65, 1.65]], 0.25, { color: (x, y) => (y > -0.9 && y < 1.6 ? rgb('#d9a066') : rgb('#f7f3ea')), skin: 0.3, shine: 0.2 }),
    drum(F, [0, 3.1, 0], 1.8, 0.4, 0.25, { color: '#2f4f4a', skin: 0.2, shine: 0.4 }),
    drum(F, [0, 3.6, 0], 1.35, 0.3, 0.2, { color: '#2f4f4a', skin: 0.2, shine: 0.4 }),
  ];
}

/** Dos bolsas de compras, colgando de la mano. */
function bolsas(S, sway = 0) {
  const h = palma(S.arms[0]);
  return [['#f2bf3a', -1.7, -0.9, 3.4, 4.2], ['#e8567a', 1.9, 0.9, 2.9, 3.5]].flatMap(([color, x, z, w, t], i) => {
    const F = joint({ ...FLOOR, s: S.k, o: add(h, [x, -3.4 - t, z + 0.4]) }, [0, 0, 0], { lean: 0.06 * sway + (i ? -0.05 : 0.05), yaw: 0.12 });
    const mark = (px, py, pz) => mixColor(rgb(color), rgb('#ffffff'), smooth(1.35, 1.15, Math.hypot(px, py)) * (pz > 0 ? 1 : 0));
    return [
      block(F, [0, 0, 0], [w, t, 0.95], 0.3, { color: mark, skin: 0.6, shine: 0.2 }),
      cordon([at(F, -w * 0.5, t - 0.2, 0.3), add(h, [-0.4, -0.3, 0.6]), add(h, [0.5, -0.3, 0.6]), at(F, w * 0.5, t - 0.2, 0.3)], 0.3, { color: darker(color, 0.3), g: `asa${i}` }, 5),
    ];
  });
}

/** Una planta de hojas grandes en su maceta, abrazada. */
function planta(S, sway = 0) {
  const F = joint(S.chest, [8.8, 3.4, 1], { lean: -0.05 });
  const leaf = (a, tilt, l, s, i) => {
    const G = joint(joint(F, [0, 3, 0], { yaw: a }), [0, 0, 0], { lean: tilt + 0.03 * sway });
    const c = ['#3f8f4a', '#5aa850', '#2f7a45'][i % 3];
    return [
      roll(G, [0, 0, 0], [0, l, 0], 0.36, 0.28, { color: '#6fae4a', skin: 0.3, g: `tallo${i}` }),
      ball(G, [0, l + s * 0.8, 0], [s * 0.86, s * 1.15, 0.5], { color: (x, y) => mixColor(rgb(c), lighter(c, 0.4), smooth(0.22, 0.08, Math.min(Math.abs(x), Math.abs(((y - l) * 0.8 - Math.abs(x) + 20) % 1.7 - 0.85)))), skin: 0.4, shine: 0.35 }),
    ];
  };
  return [
    lathe(F, [[-3, 2.3, 2.3], [2.4, 3.2, 3.2]], 0.35, { color: (x, y, z) => (y > 0.2 && y < 1.3 ? rgb('#ffffff') : rgb('#e0704a')), skin: 0.7 }),
    ring(F, [0, 2.6, 0], 3.1, 0.55, { color: '#e0704a', skin: 0.6 }),
    drum(F, [0, 2.6, 0], 2.8, 0.3, 0.15, { color: '#5a4038', skin: 1 }),
    leaf(0, 0.12, 6.4, 3, 0),
    leaf(0.2, -0.72, 4.8, 2.7, 1),
    leaf(-0.2, 0.72, 4.2, 2.4, 2),
    leaf(0.9, -0.3, 2.4, 2.3, 3),
    leaf(-0.9, 0.42, 2, 2.1, 4),
  ];
}

/** El perrito a upa, con su pulóver: mira para adelante, muy pancho. */
function perritoUpa(S, sway = 0) {
  const F = joint(S.chest, [6.2, 5.8, 2.2], { yaw: -0.25 });
  const H = joint(F, [3.6, 5.1, 0.2], { lean: 0.06 * sway });
  const [pelo, claro] = ['#f0d2a0', '#fff3dc'];
  const black = { color: '#241c20', shine: 0.7, skin: 0 };
  return [
    roll(F, [-2.6, -0.4, 0], [2.4, 1.6, 0], 2.5, 2.4, { color: (x, y) => (Math.sin(y * 2.6) > 0 ? rgb('#e8453a') : rgb('#fff1dc')), skin: 0.8 }),
    ring(joint(F, [2.7, 3, 0], { lean: -0.45 }), [0, 0, 0], 1.75, 0.6, { color: '#e8453a', skin: 0.6 }),
    ...[0.9, -0.9].map((z) => roll(F, [2.8, 0.4, z], [4.2, -1.9, z * 1.2], 0.8, 0.85, { color: pelo, skin: 0.5 })),
    roll(F, [-4.4, 0, 0.4], [-6.2, 2 + 0.5 * sway, 0.8], 0.75, 0.4, { color: pelo, skin: 0.5 }),
    ball(H, [0, 0, 0], [2.5, 2.35, 2.3], { color: pelo, g: 'cara', k: 0.8, skin: 0.5 }),
    ball(H, [2.1, -0.75, 0], [1.6, 1.05, 1.15], { color: claro, g: 'cara', k: 0.8, skin: 0.5 }),
    ball(H, [3.5, -0.35, 0], [0.55, 0.5, 0.6], black),
    ...[1.1, -1.1].map((z) => ball(H, [1.75, 0.65, z], [0.5, 0.62, 0.45], black)),
    ...[1, -1].map((s) => ball(joint(H, [-0.8, 2.3, s * 1.6], { roll: s * 0.35, lean: 0.12 }), [0, 0.9, 0], [0.75, 2, 1.25], { color: (x) => (x > 0.35 ? rgb('#f3b0a0') : darker(pelo, 0.2)), skin: 0.4 })),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La que sale a correr al Rosedal: vincha, auriculares y calzas de colores. */
const CORREDORA = {
  k: 0.98,
  skin: '#c98a60',
  hair: { style: 'colita', color: '#3a2320', tie: '#f2e23a' },
  brows: { r: 0.45, y: 3.9 },
  lashes: true,
  cheeks: 0.8,
  nose: { r: 1.15 },
  hat: { style: 'vincha', color: '#f2e23a' },
  body: { bust: 0.9, wide: 0.9, girth: 0.92, shoulders: 0.94 },
  top: { kind: 'remera', color: '#ff6f61', sleeve: 'corta', long: 0.8, cuff: '#ffd9c8', trim: '#ffd9c8', paint: (x, y) => (Math.abs(y - 6.4) < 0.7 ? rgb('#fff4e6') : rgb('#ff6f61')), sleevePaint: () => rgb('#ff6f61') },
  bottom: { kind: 'calza', color: '#3b3f8f', long: 0.62 },
  socks: { color: '#ffffff', tall: 2.4 },
  shoes: { kind: 'zapatilla', color: '#f2e23a', sole: '#ffffff', accent: '#ff6f61' },
};

/** La de yoga: rodete, musculosa verde agua y la colchoneta abajo del brazo. */
const YOGA = {
  k: 0.97,
  skin: '#f0b896',
  hair: { style: 'rodete', color: '#8a4a2a', tie: '#7fd0c0' },
  brows: { r: 0.45, y: 3.9 },
  lashes: true,
  lips: '#d9686a',
  cheeks: 0.7,
  nose: { r: 1.1 },
  body: { bust: 1, wide: 0.91, girth: 0.92, shoulders: 0.92 },
  top: { kind: 'remera', color: '#6fcbb8', sleeve: 'corta', long: 1.4, cuff: '#4fa896', trim: '#4fa896' },
  bottom: { kind: 'calza', color: '#5a3f7a', long: 0.8 },
  shoes: { kind: 'sandalia', color: '#d9a066', sole: '#a8713f' },
  details: (S) => ring(joint(S.chest, [0.4, 13.6, 0], { lean: 0.3 }), [0, 0, 0], [3, 3.3], 0.34, { color: '#e0a83a', shine: 0.4 }),
};

/** El del café: barba larga, anteojos redondos, camisa a cuadros y pantalón arremangado. */
const BARBUDO = {
  k: 1.03,
  skin: '#eab394',
  hair: { style: 'corto', color: '#9a4a24' },
  beard: { color: '#a8522a', long: 1.5 },
  mustache: { color: '#8f4322', w: 3.2, r: 0.75, droop: -0.1 },
  brows: { color: '#8f4322', r: 0.65, y: 3.9 },
  glasses: { color: '#2b2830', r: 2.4 },
  body: { wide: 0.98 },
  top: { kind: 'camisa', color: '#2f7f7a', sleeve: 'larga', long: 1.8, trim: '#24625e', cuff: '#24625e', paint: cuadros('#2f7f7a', '#f4e6b8', { step: 3, w: 0.4 }), sleevePaint: cuadros('#2f7f7a', '#f4e6b8', { step: 3, w: 0.4 }) },
  bottom: { kind: 'largo', color: '#c9a066' },
  shoes: { kind: 'zapatilla', color: '#e8653f', sole: '#ffffff', accent: '#ffffff' },
  details: (S) => [ROPA.botones(S, '#f4e6b8', 4, 1.4, 10.4), ROPA.cuello(S, '#24625e')],
  wears: (S) => bandolera(S, { color: '#e0b04a', side: -1 }),
};

/** La diseñadora: flequillo rosa, anteojos enormes, vestido de lunares y las bolsas. */
const DISENADORA = {
  k: 0.99,
  skin: '#f4c4a4',
  hair: { style: 'melena', color: '#e8609a', low: -1.4 },
  brows: { color: '#a83a68', r: 0.45, y: 4.2 },
  lashes: true,
  lips: '#d92a4a',
  nose: { r: 1.1 },
  earring: '#2f7fbf',
  glasses: { color: '#2f7fbf', r: 2.75 },
  body: { bust: 1, wide: 0.92, girth: 0.9, shoulders: 0.93 },
  top: { kind: 'vestido', color: '#2b2f45', sleeve: 'corta', long: 8.6, trim: '#f2e23a', cuff: '#f2e23a', paint: lunares('#2b2f45', '#fff4e0', { r: 0.7, step: 3 }), sleevePaint: lunares('#2b2f45', '#fff4e0', { r: 0.7, step: 3 }) },
  bottom: { kind: 'calza', color: '#f2b53a', long: 1 },
  shoes: { kind: 'zapato', color: '#d92a4a', sole: '#7a1a2c' },
  details: (S) => [0, 1, 2, 3, 4].map((i) => ball(S.over(12.4 - 0.9 * Math.cos((i - 2) * 0.7), (i - 2) * 1.25, 0.6), [0, 0, 0], [0.75, 0.85, 0.85], { color: ['#f2e23a', '#e8609a', '#ffffff', '#5fc3e0', '#f2e23a'][i], shine: 0.5, skin: 0.3 })),
};

/** El de las plantas: jardinero verde, remera a rayas y gorra violeta. */
const PLANTAS = {
  k: 0.98,
  skin: '#b87850',
  hair: { style: 'rulos', color: '#2b1f1b' },
  brows: { y: 3.8 },
  cheeks: 0.6,
  nose: { r: 1.45 },
  hat: { style: 'gorra', color: '#8a63b8', visor: '#6a4796' },
  body: { wide: 0.98, belly: 0.5 },
  top: { kind: 'remera', color: '#ffffff', sleeve: 'corta', long: 0.4, cuff: '#e8653f', trim: '#e8653f', paint: rayas('#fff8ea', '#e8653f', 2), sleevePaint: rayas('#fff8ea', '#e8653f', 2) },
  bottom: { kind: 'largo', color: '#4f8f5f' },
  shoes: { kind: 'zapatilla', color: '#8a63b8', sole: '#ffffff', accent: '#ffffff' },
  details: (S) => [
    ...[1, -1].map((s) => ROPA.tira(S, 0.4, 12.4, s * 2.5, 0.7, { color: '#4f8f5f', g: `tirador${s}` })),
    ROPA.bolsillo(S, 6.2, 0, '#4f8f5f', [2.6, 2.9]),
  ],
};

/** La del perrito a upa: campera violeta, pañuelo de flores y rulos canosos. */
const UPA = {
  k: 0.95,
  skin: '#f0bfa2',
  hair: { style: 'rulos', color: '#e4ddd8' },
  brows: { color: '#b0a8a4', r: 0.5, y: 3.9 },
  lips: '#c9486a',
  cheeks: 0.9,
  nose: { r: 1.35 },
  earring: '#f2c53a',
  glasses: { color: '#d9368a', r: 2.3 },
  body: { bust: 1.1, belly: 0.8, wide: 0.98 },
  top: { kind: 'campera', color: '#7a5ab0', sleeve: 'larga', long: 3, trim: '#5f4490', cuff: '#5f4490' },
  bottom: { kind: 'largo', color: '#f0e6d4' },
  shoes: { kind: 'zapatilla', color: '#3f9a94', sole: '#ffffff', accent: '#f2c53a' },
  details: (S) => ring(joint(S.chest, [0.4, 13.8, 0], { lean: 0.22 }), [0, 0, 0], [2.9, 3.1], 1.2, { color: flores('#f2bf3a', ['#ffffff', '#e8567a'], { size: 0.9, step: 2.6 }), skin: 0.7 }),
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

/** Al trote suave: los codos doblados y el cuerpo hacia adelante. */
const trotando = (p, dy = 0, t = 0) => {
  const s = Math.cos(TAU * t);
  return { ...p, arms: [{ hand: [5.6 - 3 * s, 6.4 - 1.2 * s, 6], pole: [-1, -0.7, 0.4] }, { hand: [5.6 + 3 * s, 6.4 + 1.2 * s, -5.6], pole: [-1, -0.7, -0.4] }], grips: [true, true], face: { mouth: 'abierta', browUp: 0.2 } };
};
const conColchoneta = (p) => ({ ...p, arms: [{ hand: [3, 3, 9.4], pole: [-1, 0, 0.7] }, p.arms[1]], grips: [false, false], face: { mouth: 'sonrisa', lids: 0.2 } });
const conCafe = (p, dy = 0) => ({ ...p, arms: [{ hand: [7.4, 8 + dy, 5], pole: [-0.6, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } });
const conBolsas = (p) => ({ ...p, arms: [{ swing: 0.08, bend: 0.3, out: 0.26 }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' }, head: { ...p.head, lean: -0.06 } });
const abrazando = (y, x = 8.6) => (p, dy = 0) => ({ ...p, arms: [{ hand: [x, y + dy, 4.4], pole: [-0.7, -1, 0.7] }, { hand: [x, y - 0.6 + dy, -2.4], pole: [-0.7, -1, -0.7] }], grips: [false, false], face: { mouth: 'sonrisa', browUp: 0.2 } });

const mece = (f) => Math.sin((f.t ?? 0) * TAU);

export const PALERMO = {
  corredora: anda({ ...CORREDORA, wears: (S) => auriculares(S.head, '#ffffff') }, 25, [48, 58], 21, trotando, (S) => botellita(S), { lift: 3.6, lean: 0.12 }),
  yoga: anda(YOGA, 21, [48, 58], 21, conColchoneta, (S) => colchoneta(S)),
  barbudo: anda(BARBUDO, 23, [46, 60], 20, conCafe, (S) => cafe(S)),
  disenadora: anda(DISENADORA, 21, [46, 58], 20, conBolsas, (S, f) => bolsas(S, mece(f))),
  plantas: anda(PLANTAS, 21, [50, 62], 20, abrazando(1.4), (S, f) => planta(S, mece(f))),
  upa: anda(UPA, 20, [48, 58], 20, abrazando(3.4, 6.6), (S, f) => perritoUpa(S, mece(f))),
};
Object.values(PALERMO).forEach(conParado);
