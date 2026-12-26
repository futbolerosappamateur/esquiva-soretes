// La gente que sólo anda por Belgrano: la del Barrio Chino y la de las Barrancas. Todos inventados,
// vestidos como cualquiera que anda por ahí, y ninguno con marcas a la vista.
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { abanico, anda, conAbanico } from './boca.mjs';
import { bandolera, mochila, palma } from './cosas.mjs';
import { add, ball, block, darker, drum, FLOOR, joint, lathe, lighter, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado, flores, rayas } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
/** Algo que cuelga o se apoya de una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Dos vaporeras de bambú, una arriba de la otra, y los pancitos. */
function vaporeras(S, sway = 0) {
  const F = joint(S.chest, [8.4, 2.6, 0], { lean: 0.03 * sway });
  const cana = (x, y, z) => mixColor(rgb('#e6b86a'), rgb('#a8743a'), 0.35 + 0.35 * Math.sin(Math.atan2(z, x) * 14));
  return [
    ...[0, 3.3].flatMap((y) => [
      drum(F, [0, y, 0], 4.6, 1.45, 0.3, { color: cana, skin: 0.5 }),
      ring(F, [0, y + 1.3, 0], 4.5, 0.45, { color: '#c98d4e', skin: 0.4 }),
    ]),
    ...[[1.9, 1.5], [-1.6, 1.7], [0.3, -1.9], [2.6, -1]].flatMap(([x, z]) => [ball(F, [x, 5.4, z], [1.6, 1.25, 1.6], { color: '#fff8ea', skin: 0.5 }), ball(F, [x, 6.6, z], [0.5, 0.45, 0.5], { color: '#fff1d6', skin: 0.4 })]),
  ];
}

/** La sombrilla de papel, abierta contra el sol. */
function sombrilla(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.16 + 0.03 * sway });
  const gajos = (x, y, z) => {
    const r = Math.hypot(x, z);
    return r > 9.2 ? rgb('#ffffff') : mixColor(rgb('#e8567a'), rgb('#ffd0dc'), smooth(0.7, 1, Math.abs(Math.cos(Math.atan2(z, x) * 6))));
  };
  return [
    roll(F, [0, -4, 0], [0, 20, 0], 0.42, 0.42, { color: '#8a5a34', skin: 0.2, g: 'palo' }),
    lathe(F, [[15.4, 10.6, 10.6], [17, 8.6, 8.6], [19, 4.4, 4.4], [20, 0.8, 0.8]], 0.5, { color: gajos, skin: 0.5 }),
    ball(F, [0, 20.8, 0], 0.8, { color: '#f2c23a', shine: 0.6, skin: 0.2 }),
  ];
}

/** El dragón de tela en su palito, con el cuerpo que ondula atrás. */
function dragoncito(S, sway = 0) {
  const F = enMano(S, 0, [2.6, 17, 0]);
  const [rojo, oro] = ['#e0382c', '#f2c23a'];
  const lomo = Array.from({ length: 8 }, (_, i) => [-1.8 - i * 1.75, 0.4 + 1.6 * Math.sin(i * 0.95 + sway * 1.4), 0.5 * Math.cos(i)]);
  return [
    roll(F, [-3.6, -21, 0], [0, -1, 0], 0.45, 0.45, { color: '#8a5a34', skin: 0.2, g: 'palito' }),
    ...lomo.slice(1).map((p, i) => roll(F, lomo[i], p, 1.7 - i * 0.14, 1.6 - i * 0.14, { color: i % 2 ? rojo : lighter(rojo, 0.12), skin: 0.6, g: 'lomo', k: 0.6 })),
    ...lomo.slice(1, 7).map(([x, y, z], i) => ball(F, [x, y + 1.9 - i * 0.12, z], [0.6, 0.9, 0.4], { color: oro, skin: 0.3 })),
    ball(F, [0.6, 0.6, 0], [2.7, 2.3, 2.2], { color: rojo, skin: 0.5, g: 'cabeza', k: 0.8 }),
    ball(F, [3, -0.2, 0], [1.6, 1.1, 1.5], { color: rojo, skin: 0.5, g: 'cabeza', k: 0.8 }),
    ball(F, [2.8, -1.4, 0], [1.4, 0.5, 1.2], { color: '#ffffff', skin: 0.3 }),
    ...[1, -1].flatMap((s) => [
      ball(F, [1.8, 1.9, 1.2 * s], 0.95, { color: '#ffffff', shine: 0.6, skin: 0 }),
      ball(F, [2.5, 2.1, 1.35 * s], 0.45, { color: '#241c20', shine: 0.7, skin: 0 }),
      roll(F, [0, 2.4, 1 * s], [-1.4, 5, 1.6 * s], 0.5, 0.3, { color: oro, skin: 0.2 }),
    ]),
  ];
}

/** Té frío con perlitas y pajita gorda. */
function teConPerlas(S) {
  const F = enMano(S, 0, [0.6, 0.8, 0.1]);
  return [
    lathe(F, [[-2.8, 1.25, 1.25], [2.6, 1.8, 1.8]], 0.25, { color: (x, y, z) => (y < -1 && Math.sin(Math.atan2(z, x) * 7) * Math.sin(y * 5) > 0.1 ? rgb('#4a2a20') : mixColor(rgb('#d99a6a'), rgb('#f7dcc0'), smooth(-1.4, 2.4, y))), skin: 0.2, shine: 0.6 }),
    drum(F, [0, 2.9, 0], 1.9, 0.35, 0.2, { color: '#ffffff', skin: 0.1, shine: 0.6 }),
    roll(F, [0.2, 2.6, 0], [0.9, 6.4, 0], 0.42, 0.42, { color: '#e8567a', skin: 0.1, shine: 0.4 }),
  ];
}

/** El tablero de ajedrez abajo del brazo. */
function tablero(S) {
  const F = joint(S.chest, [0.8, 4.6, 7.2], { yaw: -0.1, lean: -0.08 });
  return [
    block(F, [0, 0, 0], [5.4, 5.4, 0.7], 0.25, { color: (x, y) => (Math.max(Math.abs(x), Math.abs(y)) > 4.6 ? rgb('#8a5a34') : (Math.floor((x + 9.2) / 1.53) + Math.floor((y + 9.2) / 1.53)) % 2 ? rgb('#5a3424') : rgb('#fbe9c4')), skin: 0.2, shine: 0.3 }),
  ];
}

/** El ramo de flores de la feria, envuelto en papel. */
function ramo(S, sway = 0) {
  const F = joint(S.chest, [7.4, 4.4, 2], { lean: -0.12 + 0.03 * sway });
  return [
    lathe(F, [[-4.4, 0.9, 0.9], [2.4, 3.3, 3.3]], 0.35, { color: rayas('#fff1d2', '#e9cf9a', 1.8), skin: 0.6 }),
    ...[[0, 4.6, 0, '#f2c23a'], [2, 3.8, 1.2, '#ffffff'], [-1.8, 4, 1.6, '#e8567a'], [1.4, 4, -1.8, '#8a6fd0'], [-1.6, 3.8, -1.5, '#ffffff'], [0.4, 3.4, 2.8, '#f28a4a']].flatMap(([x, y, z, c]) => [
      ball(F, [x, y, z], [1.5, 1.2, 1.5], { color: c, skin: 0.4, bump: (px, py, pz) => 0.25 * Math.sin(Math.atan2(pz, px) * 6) }),
      ball(F, [x, y + 1, z], [0.6, 0.4, 0.6], { color: darker(c, 0.35), skin: 0.4 }),
    ]),
    ...[[2.8, 2.6, -0.6], [-2.6, 2.8, 0.4], [0.2, 2.8, -2.9]].map(([x, y, z]) => ball(F, [x, y, z], [1.5, 0.6, 1], { color: '#5aa04a', skin: 0.5 })),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El cocinero de los dumplings: chaqueta blanca, pañuelo rojo y las vaporeras recién salidas. */
const COCINERO = {
  k: 1,
  skin: '#eec39a',
  hair: { style: 'corto', color: '#241c20' },
  brows: { r: 0.65, y: 3.7 },
  cheeks: 0.8,
  nose: { r: 1.4 },
  hat: { style: 'lana', color: '#ffffff' },
  body: { belly: 1.2, wide: 1.02 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.6, trim: '#d8342a', cuff: '#d8342a' },
  bottom: { kind: 'largo', color: '#3a4460' },
  shoes: { kind: 'zapato', color: '#2b2830', sole: '#5a5862' },
  details: (S) => [ROPA.botones(S, '#d8342a', 4, 2, 10.6, 1.3), ROPA.cuello(S, '#d8342a')],
};

/** La de la sombrilla: pelo negro cortito, vestido turquesa con flores y sandalias. */
const PASEANTE = {
  k: 0.96,
  skin: '#f2c9a4',
  hair: { style: 'melena', color: '#2a2024' },
  brows: { r: 0.45, y: 3.9 },
  lashes: true,
  lips: '#d9485a',
  cheeks: 0.9,
  nose: { r: 1.15 },
  body: { bust: 0.8, wide: 0.92, girth: 0.94 },
  top: { kind: 'vestido', color: '#2fa39a', sleeve: 'corta', long: 9, trim: '#f2c23a', cuff: '#f2c23a', paint: flores('#2fa39a', ['#ffffff', '#ffb0c4'], { size: 1, step: 3.8 }) },
  shoes: { kind: 'sandalia', color: '#e8567a', sole: '#d9a066' },
};

/** El nene del dragón: buzo amarillo y las rodillas al aire. */
const NENE = {
  k: 0.74,
  big: 1.15,
  skin: '#e2a878',
  hair: { style: 'corto', color: '#3a2620' },
  brows: { r: 0.5, y: 3.6 },
  cheeks: 1,
  nose: { r: 1.1 },
  body: { wide: 0.92, girth: 0.94 },
  top: { kind: 'remera', color: '#f2b52e', sleeve: 'larga', long: 1.4, trim: '#d8342a', cuff: '#d8342a', paint: (x, y) => (Math.abs(y - 6) < 1.1 ? rgb('#d8342a') : rgb('#f2b52e')), sleevePaint: () => rgb('#f2b52e') },
  bottom: { kind: 'corto', color: '#3f6fb0', long: 0.9 },
  socks: { color: '#ffffff', tall: 4 },
  shoes: { kind: 'zapatilla', color: '#d8342a', sole: '#ffffff', accent: '#ffffff' },
};

/** La estudiante, con la mochila violeta y su té con perlas. */
const ESTUDIANTE = {
  k: 0.95,
  skin: '#f0c4a0',
  hair: { style: 'colita', color: '#2a2024', tie: '#8a6fd0' },
  brows: { r: 0.45, y: 3.9 },
  cheeks: 0.9,
  nose: { r: 1.1 },
  glasses: { color: '#3a3444' },
  body: { bust: 0.7, wide: 0.92, girth: 0.92 },
  top: { kind: 'campera', color: '#f08fb0', sleeve: 'larga', long: 1.4, trim: '#ffffff', cuff: '#ffffff' },
  bottom: { kind: 'largo', color: '#4a63a0' },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#e8567a', accent: '#8a6fd0' },
  details: (S) => ROPA.cierre(S, '#ffffff', 1, 12),
};

/** El que juega al ajedrez en la plaza: chaleco, sombrerito y barba blanca. */
const AJEDRECISTA = {
  k: 0.98,
  skin: '#e8b48e',
  hair: { style: 'corto', color: '#e4e0da', low: -1.2 },
  brows: { color: '#d9d4ce', r: 0.75, y: 3.6 },
  mustache: { color: '#e9e5df', w: 3.1, r: 0.95 },
  lids: 0.15,
  nose: { r: 1.6 },
  hat: { style: 'ala', color: '#8f7a5a', band: '#2f5f4a', brim: 3.6, tall: 4.8 },
  body: { belly: 1, wide: 1 },
  top: { kind: 'camisa', color: '#2f5f4a', sleeve: 'larga', long: 0.8, trim: '#fff1d2', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.5 + Math.max(0, y - 6) * 0.32 ? rgb('#fff1d2') : rgb('#2f5f4a')), sleevePaint: () => rgb('#fff1d2') },
  bottom: { kind: 'largo', color: '#9a8668' },
  shoes: { kind: 'zapato', color: '#6a3f28', sole: '#3a241a' },
};

/** La señora que hace taichí en las Barrancas: conjunto blanco, rodete y el abanico colorado. */
const TAICHI = {
  k: 0.94,
  skin: '#ecc096',
  hair: { style: 'rodete', color: '#c9c6cc', tie: '#d8342a' },
  brows: { color: '#a9a4aa', r: 0.5, y: 3.8 },
  lips: '#c9566a',
  cheeks: 0.9,
  nose: { r: 1.25 },
  body: { bust: 0.8, belly: 0.4, wide: 0.96 },
  top: { kind: 'camisa', color: '#f7f3ea', sleeve: 'larga', long: 3, trim: '#7fb0c9', cuff: '#7fb0c9' },
  bottom: { kind: 'largo', color: '#f7f3ea' },
  shoes: { kind: 'zapato', color: '#2b2830', sole: '#ffffff' },
  details: (S) => ROPA.botones(S, '#7fb0c9', 5, 1, 11.4),
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const conVaporeras = (p, dy = 0) => ({ ...p, arms: [{ hand: [8, 0.4 + dy, 4.8], pole: [-0.7, -1, 0.7] }, { hand: [8, 0.4 + dy, -4.8], pole: [-0.7, -1, -0.7] }], grips: [false, false], face: { mouth: 'abierta', browUp: 0.3 } });
const conSombrilla = (p, dy = 0) => ({ ...p, arms: [{ hand: [5.6, 8 + dy, 5.4], pole: [-0.5, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } });
const conDragon = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [8, 11.5 + 2 * dy + 0.8 * Math.sin(TAU * t), 6], pole: [-0.4, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'abierta', browUp: 0.5 } });
const conTe = (p, dy = 0) => ({ ...p, arms: [{ hand: [7.4, 9 + dy, 4.6], pole: [-0.5, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } });
const conTablero = (p) => ({ ...p, arms: [{ hand: [3.2, 0.2, 8.4], pole: [-1, 0, 0.7] }, p.arms[1]], grips: [false, false], face: { mouth: 'sonrisa', brows: 0.2 } });

export const BELGRANO = {
  cocinero: anda(COCINERO, 20, [50, 60], 20, conVaporeras, (S, f) => vaporeras(S, mece(f))),
  sombrilla: anda(PASEANTE, 20, [58, 74], 24, conSombrilla, (S, f) => [sombrilla(S, mece(f)), bandolera(S, { color: '#f2c23a', side: -1 })]),
  dragoncito: anda(NENE, 24, [60, 72], 26, conDragon, (S, f) => dragoncito(S, mece(f))),
  estudiante: anda(ESTUDIANTE, 22, [46, 58], 21, conTe, (S) => [mochila(S, { color: '#8a6fd0' }), teConPerlas(S)]),
  ajedrecista: anda(AJEDRECISTA, 20, [46, 62], 20, conTablero, (S) => tablero(S)),
  taichi: anda(TAICHI, 20, [48, 60], 20, conAbanico, (S) => abanico(S, { a: '#d8342a', b: '#f2c23a' })),
  florista: anda({ ...PASEANTE, k: 1, skin: '#a8683f', hair: { style: 'rulos', color: '#241a1c', r: 1.5, count: 90 }, lips: '#b8404a', top: { kind: 'camisa', color: '#f28a4a', sleeve: 'corta', long: 2, trim: '#ffffff', cuff: '#ffffff' }, bottom: { kind: 'largo', color: '#3f7f6a' }, shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#d9a066', accent: '#f28a4a' } }, 21, [48, 60], 20, (p, dy = 0) => ({ ...p, arms: [{ hand: [6.8, 1.4 + dy, 5], pole: [-0.7, -1, 0.7] }, { hand: [7.2, 1.6 + dy, -2.4], pole: [-0.7, -1, -0.7] }], grips: [true, false], face: { mouth: 'sonrisa' } }), (S, f) => ramo(S, mece(f))),
};
Object.values(BELGRANO).forEach(conParado);
