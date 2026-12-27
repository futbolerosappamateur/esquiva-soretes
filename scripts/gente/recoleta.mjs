// La gente que sólo anda por Recoleta: la señora del sombrero, el botones del gran hotel, la de alta
// costura, el que salió del remate con un cuadro y los de la feria de la plaza. Todos inventados.
import { anda } from './boca.mjs';
import { baston, cordon, palma } from './cosas.mjs';
import { add, ball, block, darker, drum, FLOOR, joint, lathe, lighter, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const ORO = '#e0ad45';
/** Algo que cuelga o se apoya de una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);
/** Bolitas alrededor del cuello, de hombro a hombro. */
const collar = (S, colores, r = 0.72, baja = 0) => [-3, -2, -1, 0, 1, 2, 3].map((i) => ball(S.over(12.8 - baja - (9 - i * i) * 0.13, i * 0.95, 0.35), [0, 0, 0], r, { color: colores[(i + 3) % colores.length], shine: 0.8, skin: 0 }));

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Tres valijas, una arriba de la otra, y la sombrerera de yapa. */
function valijas(S, sway = 0) {
  const F = joint(S.chest, [8.8, -2.4, 0], { lean: 0.04 * sway });
  const una = (y, [x, h, z], color, yaw) => {
    const G = joint(F, [0, y, 0], { yaw });
    return [
      block(G, [0, 0, 0], [x, h, z], 0.8, { color, skin: 0.6, shine: 0.3 }),
      ...[-0.5, 0.5].flatMap((k) => [block(G, [0, 0, z * k], [x + 0.15, h + 0.15, 0.5], 0.25, { color: darker(color, 0.35), skin: 0.3 }), ball(G, [x + 0.1, 0.4, z * k], [0.35, 0.7, 0.8], { color: ORO, shine: 0.8, skin: 0 })]),
    ];
  };
  return [
    una(0, [3.6, 2.3, 6], '#c9563a', 0.05), una(4.5, [3.3, 2, 5.2], '#2f7a8a', -0.09), una(8.3, [3, 1.7, 4.4], '#e0a53a', 0.12),
  ];
}

/** La bandeja de la feria, con collares, piedras y pulseras. */
function bandejaFeria(S, sway = 0) {
  const F = joint(S.chest, [7.8, 1.4, 0], { lean: -0.16 + 0.03 * sway });
  const colores = ['#e8436a', '#3fb8d8', '#ffd23f', '#6fcf6a', '#b58ae0', '#ff9a4a'];
  return [
    block(F, [0, 0, 0], [4.4, 0.6, 6.4], 0.3, { color: '#d9a86a', skin: 0.5 }),
    block(F, [0, 0.5, 0], [3.9, 0.35, 5.9], 0.2, { color: '#4a3a7a', skin: 0.8 }),
    ...[-3.6, 0, 3.6].flatMap((z, i) => [ring(F, [-0.8, 1.1, z], 1.5, 0.42, { color: colores[i * 2], shine: 0.7, skin: 0.1 }), ...[-0.9, 0.9].map((d, j) => ball(F, [2.4, 1.3, z + d], 0.72, { color: colores[(i * 2 + j + 1) % 6], shine: 0.8, skin: 0 }))]),
    ...[1, -1].map((s) => cordon([[0, 0.4, 6.2 * s], [-3.4, 5, 5 * s], [-7, 11, 2.6 * s]].map((p) => add(F.o, [p[0] * F.x[0] + p[1] * F.y[0] + p[2] * F.z[0], p[0] * F.x[1] + p[1] * F.y[1] + p[2] * F.z[1], p[0] * F.x[2] + p[1] * F.y[2] + p[2] * F.z[2]].map((v) => v * F.s))), 0.36, { color: '#e8436a', g: `correa${s}` }, 4)),
  ];
}

/** El títere de guante: un rey con corona, que saluda. */
function titere(S, sway = 0) {
  const F = enMano(S, 0, [0.2, 0.6, 0], { roll: 0.12 * sway, yaw: -0.5 });
  return [
    lathe(F, [[-2, 2.7, 2.6], [1.4, 2.4, 2.2], [4.4, 1.5, 1.4]], 0.4, { color: '#c22f3f', skin: 0.6 }),
    ring(F, [0, -1.7, 0], 2.7, 0.5, { color: '#ffffff', skin: 0.5 }),
    ...[1, -1].flatMap((s) => [roll(F, [0, 3, 1 * s], [0.6, 4 + 0.7 * sway * s, 4.2 * s], 0.95, 0.85, { color: '#c22f3f', skin: 0.4 }), ball(F, [0.7, 4.2 + 0.7 * sway * s, 5 * s], 0.95, { color: '#f4cba4', skin: 0.3 })]),
    ball(F, [0.2, 7.2, 0], [2.9, 2.9, 2.7], { color: '#f4cba4', skin: 0.3 }),
    ball(F, [3.1, 6.9, 0], 0.75, { color: '#e8433a', skin: 0 }),
    ...[1, -1].map((s) => ball(F, [2.55, 8, 1.15 * s], 0.42, { color: '#241c20', shine: 0.8, skin: 0 })),
    ball(F, [1.5, 5.3, 0], [1.7, 1.3, 1.9], { color: '#ffffff', skin: 0.8 }),
    lathe(F, [[9, 2.2, 2.1], [10.8, 2.5, 2.4]], 0.3, { color: ORO, shine: 0.8, skin: 0.1 }),
    ...[0, 1, 2, 3, 4].map((i) => ball(F, [2.3 * Math.cos((i * TAU) / 5), 11.4, 2.2 * Math.sin((i * TAU) / 5)], 0.6, { color: i % 2 ? '#3fb8d8' : '#ffd98a', shine: 0.8, skin: 0 })),
  ];
}

/** El cuadro del remate, debajo del brazo: un perro muy señor. */
function cuadro(S, sway = 0) {
  const F = joint(S.chest, [2.4, 1.2, 7.8], { yaw: -0.2, lean: 0.04 * sway });
  const pinta = (x, y) => {
    const en = (cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry) < 1;
    if (en(-0.9, 1.7, 0.42, 0.5) || en(0.9, 1.7, 0.42, 0.5) || en(0, 0.5, 0.7, 0.5)) return rgb('#241c20');
    if (en(0, 0.1, 1.5, 1)) return rgb('#fff1dc');
    if (en(-2.5, 1.2, 0.8, 1.7) || en(2.5, 1.2, 0.8, 1.7)) return rgb('#8a8fa4');
    if (en(0, 1.2, 2.4, 2.3)) return rgb('#c9cedb');
    if (en(0, -1.6, 2.6, 0.8)) return rgb('#ffffff');
    return en(0, -4.4, 4.4, 3) ? rgb('#8a2436') : rgb('#3f7a6a');
  };
  return [
    block(F, [0, 0, 0], [6, 6.6, 0.8], 0.4, { color: ORO, shine: 0.6, skin: 0.6, bump: (x, y) => 0.12 * Math.sin((x + y) * 3) }),
    block(F, [0, 0, 0.4], [4.7, 5.3, 0.62], 0.1, { color: pinta, skin: 0.4 }),
  ];
}

/** Las sombrereras a rayas, con moño. */
function sombrereras(S, sway = 0) {
  const F = joint(S.chest, [7.8, -1.6, 0], { lean: 0.04 * sway });
  const caja = (y, r, h, a, b) => [
    drum(F, [0, y, 0], r, h, 0.3, { color: (x, _y, z) => (Math.sin(Math.atan2(z, x) * 9) > 0 ? rgb(a) : rgb(b)), skin: 0.3 }),
    drum(F, [0, y + h, 0], r + 0.35, 0.6, 0.25, { color: a, skin: 0.3 }),
  ];
  return [
    caja(0, 5, 2.3, '#e8567a', '#ffffff'), caja(4.9, 4.2, 1.9, '#2f8a9a', '#fff1c4'), caja(8.9, 3.3, 1.5, '#7a4fa0', '#f7d6e4'),
    ...[1, -1].map((s) => ball(F, [0.4, 11.7, 1.4 * s], [0.8, 0.9, 1.5], { color: '#ffd23f', skin: 0.3 })),
    ball(F, [0.4, 11.6, 0], 0.7, { color: '#e0a53a', skin: 0.2 }),
  ];
}

/** El palo de los copos de azúcar. */
function copos(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: -0.04 + 0.02 * sway });
  const nube = (p, r, color, g) => [[0, 0, 0, 1], [0.6, 0.5, 0.4, 0.72], [-0.6, 0.3, 0.5, 0.7], [0.1, -0.6, 0.5, 0.7], [0, 0.7, -0.4, 0.66]].map(([x, y, z, k]) => ball(F, [p[0] + x * r, p[1] + y * r, p[2] + z * r], r * k, { color, g, k: 1, skin: 1.6 }));
  return [
    roll(F, [0, -9, 0], [0, 33, 0], 0.62, 0.55, { color: '#e8c48a', skin: 0.5, g: 'palo' }),
    nube([3.8, 21, 1.6], 2.9, '#ff9ac0', 'c1'), nube([-2.6, 24.4, 1.4], 2.8, '#8fd8f4', 'c2'), nube([4, 27.6, 1], 2.8, '#ffe07a', 'c3'), nube([-2.4, 31, 1.2], 2.7, '#ff9ac0', 'c4'), nube([1.6, 35.4, 0.8], 2.7, '#b8f0b0', 'c5'),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La señora del sombrero con pluma: tapado lila, perlas y bastón con mango de oro. */
const SENORONA = {
  k: 0.95,
  skin: '#f2cdb0',
  hair: { style: 'rodete', color: '#e4e0ea', tie: '#8a5fc0' },
  brows: { color: '#b9b0c0', r: 0.45, y: 4.1 },
  lashes: true,
  lips: '#c22f4f',
  cheeks: 1,
  nose: { r: 1.35 },
  hat: { style: 'ala', color: '#8a5fc0', band: '#ffe08a', brim: 3.6, tall: 4.6, weave: false },
  body: { bust: 1, belly: 0.7, wide: 1.02 },
  top: { kind: 'vestido', color: '#a983d6', sleeve: 'larga', long: 9, trim: '#f7f0fa', cuff: '#f7f0fa' },
  bottom: { kind: 'nada' },
  shoes: { kind: 'zapato', color: '#5a3a8a', sole: '#3a2458' },
  gloves: '#f7f0fa',
  details: (S) => [
    ring(joint(S.chest, [0.4, 13, 0], { lean: 0.18 }), [0, 0, 0], [3.8, 4.3], 1.5, { color: '#f7f0fa', skin: 2 }),
    collar(S, ['#ffffff'], 0.8, 2.2),
    ROPA.botones(S, ORO, 3, 0, 7),
    // La pluma del sombrero.
    ...[0, 1, 2, 3].map((i) => ball(joint(S.head, [-3 - i * 1.5, 7.6 + i * 1.5 - 0.22 * i * i, 5], { lean: 0.7 }), [0, 0, 0], [1.2, 2.1 - i * 0.25, 0.8], { color: i % 2 ? '#ff9ac0' : '#ffb8d4', g: 'pluma', k: 0.8, skin: 0.8 })),
  ],
};

/** El botones: uniforme colorado, gorrito redondo y más valijas que brazos. */
const BOTONES = {
  k: 0.98,
  skin: '#a86f4a',
  hair: { style: 'corto', color: '#241a1c' },
  brows: { r: 0.55, y: 3.9 },
  cheeks: 0.7,
  nose: { r: 1.25 },
  body: { wide: 0.94 },
  top: { kind: 'camisa', color: '#24508a', sleeve: 'larga', long: 1.2, trim: ORO, cuff: ORO },
  bottom: { kind: 'largo', color: '#1f2f52' },
  shoes: { kind: 'zapato', color: '#1f1b22', sole: '#5a5662' },
  details: (S) => [
    ...[1, -1].map((s) => ROPA.botones(S, '#ffd76a', 4, 3, 11, 1.9 * s)),
    ring(joint(S.chest, [0.35, 14, 0], { lean: 0.2 }), [0, 0, 0], [2.6, 2.8], 0.9, { color: ORO, skin: 0.4, shine: 0.3 }),
    drum(joint(S.head, [0.6, 8, 0.6], { lean: -0.2 }), [0, 0, 0], [4.8, 4.8], 1.9, 0.6, { color: '#24508a', skin: 0.6 }),
    drum(joint(S.head, [0.6, 8, 0.6], { lean: -0.2 }), [0, -1.1, 0], [5, 5], 0.55, 0.3, { color: ORO, shine: 0.5, skin: 0.3 }),
  ],
};

/** La artesana de la feria: vincha, vestido teñido a mano y la bandeja. */
const ARTESANA = {
  k: 0.98,
  skin: '#c98a60',
  hair: { style: 'melena', color: '#5a2f24' },
  brows: { r: 0.5, y: 3.9 },
  lashes: true,
  lips: '#c9566a',
  cheeks: 0.8,
  nose: { r: 1.25 },
  hat: { style: 'vincha', color: '#ffd23f' },
  body: { bust: 0.8, wide: 0.96 },
  top: { kind: 'vestido', color: '#2f9a8a', sleeve: 'corta', long: 10.5, trim: '#ffd23f', cuff: '#ffd23f', paint: (x, y, z) => rgb(['#2f9a8a', '#5fc0a0', '#f2c86a', '#5fc0a0'][((Math.floor((Math.hypot(x, y - 3, z) + 40) / 2.4) % 4) + 4) % 4]), sleevePaint: () => rgb('#2f9a8a') },
  bottom: { kind: 'nada' },
  shoes: { kind: 'sandalia', color: '#8a4a2c', sole: '#c98a4a' },
  details: (S) => collar(S, ['#e8436a', '#ffd23f', '#3fb8d8'], 0.75),
};

/** El titiritero de la plaza: chaleco, rayas y el rey en la mano. */
const TITIRITERO = {
  k: 1.02,
  skin: '#eebd94',
  hair: { style: 'rulos', color: '#8a4a2a', r: 1.4, count: 80 },
  brows: { color: '#7a3f24', r: 0.6, y: 3.9 },
  mustache: { color: '#8a4a2a', w: 3.2, r: 0.7 },
  cheeks: 0.9,
  nose: { r: 1.5 },
  body: { wide: 0.98, belly: 0.3 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.6, trim: '#2b3a6a', cuff: '#2b3a6a', paint: (x, y, z) => (Math.abs(z) > 2.4 || x < 0 ? rgb('#2b3a6a') : Math.sin(y * 2.6) > 0 ? rgb('#e8433a') : rgb('#ffffff')), sleevePaint: (x, y) => (Math.sin(y * 2.6) > 0 ? rgb('#e8433a') : rgb('#ffffff')) },
  bottom: { kind: 'largo', color: '#c98a3a' },
  shoes: { kind: 'zapatilla', color: '#2b3a6a', sole: '#ffffff', accent: '#ffd23f' },
};

/** El del remate: bigote, moño y su cuadro nuevo. */
const COLECCIONISTA = {
  k: 1.02,
  skin: '#e2aa84',
  hair: { style: 'pelado', color: '#b9b4b8' },
  brows: { color: '#8f8a90', r: 0.65, y: 3.8 },
  mustache: { color: '#b9b4b8', w: 3.8, r: 0.7 },
  nose: { r: 1.55 },
  glasses: { color: '#3a2a22' },
  body: { belly: 1.6, wide: 1.05 },
  top: { kind: 'camisa', color: '#3f6a52', sleeve: 'larga', long: 2.2, trim: '#2f4f3e', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < Math.max(0, y - 5.4) * 0.36 ? rgb('#ffffff') : rgb('#3f6a52')), sleevePaint: () => rgb('#3f6a52') },
  bottom: { kind: 'largo', color: '#d9c49a' },
  shoes: { kind: 'zapato', color: '#7a3a2a', sole: '#3a1f1a' },
  details: (S) => [
    ...[1, -1].map((s) => ball(S.over(12.9, 1.5 * s, 0.5), [0, 0, 0], [0.6, 1.1, 1.4], { color: '#e8a53a', skin: 0.3 })),
    ball(S.over(12.9, 0, 0.7), [0, 0, 0], 0.65, { color: '#c98a2a', skin: 0.2 }),
    ROPA.botones(S, '#ffe9b8', 2, 2, 5),
  ],
};

/** La modista de alta costura: todo de negro, el centímetro al cuello y las cajas. */
const MODISTA = {
  k: 1,
  skin: '#7a4a34',
  hair: { style: 'corto', color: '#f2e6c8' },
  brows: { color: '#5a3424', r: 0.45, y: 4 },
  lashes: true,
  lips: '#e8436a',
  nose: { r: 1.2 },
  glasses: { color: '#e8433a', r: 2.7 },
  body: { bust: 0.7, wide: 0.9, girth: 0.92 },
  top: { kind: 'remera', color: '#33303f', sleeve: 'larga', long: 3, trim: '#e8436a', cuff: '#e8436a' },
  bottom: { kind: 'largo', color: '#33303f' },
  shoes: { kind: 'zapato', color: '#e8436a', sole: '#8a1f3a' },
  details: (S) => [1, -1].map((s) => ROPA.tira(S, s > 0 ? 3.4 : 5.4, 13.4, s * 2, 0.62, { color: '#ffe07a', g: `cm${s}` })),
};

/** El de los copos de azúcar, con gorro a rayas y delantal. */
const COPERO = {
  k: 1,
  skin: '#b87a52',
  hair: { style: 'corto', color: '#2a1f20' },
  brows: { r: 0.6, y: 3.8 },
  cheeks: 0.8,
  nose: { r: 1.45 },
  hat: { style: 'gorra', color: '#ffffff', visor: '#ff7aa8' },
  body: { belly: 1, wide: 1.02 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'corta', long: 1.6, trim: '#ff7aa8', cuff: '#ff7aa8', paint: (x, y, z) => (Math.sin(z * 2.2) > 0 ? rgb('#ff9ac0') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#4f86b8' },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#ff7aa8', accent: '#4f86b8' },
  details: (S) => ROPA.cuello(S, lighter('#ff7aa8', 0.2)),
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const abrazando = (y, face, x = 7.4) => (p, dy = 0) => ({ ...p, arms: [{ hand: [x, y + dy, 4.8], pole: [-0.7, -1, 0.7] }, { hand: [x, y + dy, -4.8], pole: [-0.7, -1, -0.7] }], grips: [false, false], face });
const conBaston = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [7 + 1.4 * Math.cos(TAU * t), 1.6 + dy, 5.4], pole: [-0.7, -1, 0.6] }, { hand: [5.6, 7.4 + dy, -4.6], pole: [-0.7, -1, -0.7] }], grips: [true, false], face: { mouth: 'recta', browUp: 0.5 }, head: { ...p.head, lean: -0.1 } });
const conTitere = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [10.2, 3.6 + dy + 0.8 * Math.sin(TAU * t), 5], pole: [-0.3, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'abierta', browUp: 0.6 } });
const conCuadro = (p, dy = 0) => ({ ...p, arms: [{ hand: [9, 1 + dy, 7.4], pole: [-0.6, -1, 0.6] }, p.arms[1]], grips: [false, false], face: { mouth: 'sonrisa', browUp: 0.4 } });
const conCopos = (p, dy = 0) => ({ ...p, arms: [{ hand: [9, 4.6 + dy, 4.6], pole: [-0.6, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'abierta', browUp: 0.4 } });

export const RECOLETA = {
  senorona: anda(SENORONA, 16, [48, 66], 21, conBaston, (S) => baston(S.arms[0], { color: '#5a3a8a' }), { arms: 0.2 }),
  botones: anda(BOTONES, 21, [50, 64], 20, abrazando(-3.4, { mouth: 'recta', browUp: 0.5 }), (S, f) => valijas(S, mece(f))),
  artesana: anda(ARTESANA, 19, [50, 60], 20, abrazando(0.8, { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => bandejaFeria(S, mece(f))),
  titiritero: anda(TITIRITERO, 21, [50, 64], 20, conTitere, (S, f) => titere(S, mece(f))),
  coleccionista: anda(COLECCIONISTA, 20, [48, 60], 21, conCuadro, (S, f) => cuadro(S, mece(f))),
  modista: anda(MODISTA, 25, [50, 60], 20, abrazando(-2.6, { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => sombrereras(S, mece(f))),
  copero: anda(COPERO, 19, [50, 86], 20, conCopos, (S, f) => copos(S, mece(f))),
};
Object.values(RECOLETA).forEach(conParado);
