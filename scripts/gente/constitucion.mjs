// La gente que sólo anda por Constitución: la cumbiera con sus maracas, el del güiro, la tortillera con la
// canasta, el veraneante que se va a la playa, la colectivera y el heladero. Todos inventados.
import { anda } from './boca.mjs';
import { cordon, palma } from './cosas.mjs';
import { add, at, ball, block, drum, FLOOR, joint, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO] = ['#e8b84a', '#dfe5ee', '#d8432f'];
/** Algo que se tiene en una mano. */
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Una maraca en cada mano, a contratiempo. */
function maracas(S, sway = 0) {
  return [0, 1].flatMap((i) => {
    const F = enMano(S, i, [0, 0, 0], { lean: 0.35 * sway * (i ? -1 : 1) - 0.1 });
    const color = i ? '#3fa8a0' : '#ff5a6a';
    return [
      roll(F, [0, -2.4, 0], [0, 4.4, 0], 0.7, 0.7, { color: '#c98d4e', skin: 0.3 }),
      ball(F, [0, 7.8, 0], [3.5, 4.3, 3.5], { color: (x, y) => (Math.abs(y) < 0.9 ? rgb('#ffe14d') : Math.abs(Math.abs(y) - 2) < 0.4 ? rgb('#ffffff') : rgb(color)), skin: 0.2, shine: 0.7 }),
    ];
  });
}

/** El güiro, con sus rayitas, y el palito que va y viene. */
function guiro(S, sway = 0) {
  const G = enMano(S, 1, [0.6, 0.6, 0], { lean: 0.5, yaw: 0.2 });
  const P = enMano(S, 0, [0, 0, 0], { lean: 1.1 + 0.2 * sway });
  return [
    roll(G, [-6, 0, 0], [6.6, 0, 0], 2.9, 2, { color: (x) => (Math.sin(x * 3.6) > 0.35 ? rgb('#8a4a22') : rgb('#e8a848')), bump: (x) => 0.22 * Math.sin(x * 3.6), skin: 0.1, shine: 0.5 }),
    ball(G, [-7.4, 0, 0], [1, 1.6, 1.6], { color: '#8a4a22', skin: 0.2 }), ring(joint(G, [7.4, 0, 0], { lean: Math.PI / 2 }), [0, 0, 0], [1.6, 1.6], 0.5, { color: ROJO, skin: 0.1 }),
    roll(P, [0, -2, 0], [0, 7.4, 0], 0.5, 0.35, { color: '#f7ecd2', skin: 0.1 }),
  ];
}

/** La canasta con las tortillas, tapada con un repasador. */
function canasta(S) {
  const F = joint(S.chest, [12.6, 0.4, 0], { lean: 0 });
  const tostada = (x, y, z) => (Math.sin(x * 2.1 + z) + Math.sin(z * 2.4) > 0.9 ? rgb('#a85a24') : rgb('#f0c070'));
  return [
    drum(F, [0, 1.6, 0], [6.8, 6], 2.6, 0.8, { color: (x, y, z) => (Math.sin(Math.atan2(z, x) * 22) * Math.sin(y * 3.4) > 0 ? rgb('#c98d4e') : rgb('#a86a34')), skin: 0.4 }),
    ring(joint(F, [0, 4.2, 0], {}), [0, 0, 0], [6.8, 6], 0.7, { color: '#8a5228', skin: 0.4 }),
    ...[[-2.6, 5.4, 1.6, 0.2], [2.4, 5.8, 2, -0.2], [0, 7.2, -1.6, 0.1]].map(([x, y, z, lean]) => drum(joint(F, [x, y, z], { lean, roll: 0.3 }), [0, 0, 0], [4, 4], 0.7, 0.5, { color: tostada, skin: 0.6 })),
    ...[0, 1, 2].map((i) => block(joint(F, [-5.6, 4.6 - i * 1.2, 2 - i * 2], { lean: 0.5 }), [0, 0, 0], [1.9, 0.5, 2.6], 0.4, { color: (x, y, z) => (Math.sin(z * 3) > 0 ? rgb('#ffffff') : rgb(ROJO)), skin: 0.5 })),
  ];
}

/** El flotador de patito en la cintura y la sombrilla cerrada al hombro. */
function playa(S, sway = 0) {
  const F = joint(S.chest, [0.4, 0.6, 0], { lean: 0.04 * sway });
  const P = enMano(S, 0, [0, 0, 0], { lean: -0.62 });
  const lona = (x, y) => (Math.sin(y * 1.1 + x * 0.5) > 0 ? rgb('#ffffff') : rgb('#3fa8d8'));
  const N = joint(F, [9.4, 0, 1.6], { yaw: -0.2 });
  return [
    ring(F, [0, 0, 0], [7.4, 7], 2.2, { color: (x, y, z) => (Math.sin(Math.atan2(z, x) * 5) > 0.55 ? rgb('#ffffff') : rgb('#ffd23f')), skin: 0, shine: 0.8 }),
    roll(N, [0, 0, 0], [1.4, 5.4, 0], 1.7, 1.4, { color: '#ffd23f', skin: 0, shine: 0.8 }), ball(N, [1.8, 7, 0], [2.6, 2.4, 2.4], { color: '#ffd23f', skin: 0, shine: 0.8 }),
    roll(N, [4, 6.6, 0], [6, 6.2, 0], 1, 0.7, { color: '#ff8a2a', skin: 0, shine: 0.6 }), ...[1.5, -1.5].map((z) => ball(N, [3, 7.8, z], [0.55, 0.7, 0.55], { color: '#24202c', skin: 0, shine: 0.8 })),
    roll(P, [0, -7, 0], [0, 6, 0], 0.7, 0.7, { color: '#f7ecd2', skin: 0.1 }), roll(P, [0, 6, 0], [0, 21, 0], 2.1, 1.1, { color: lona, skin: 0.4 }), roll(P, [0, 21, 0], [0, 23.4, 0], 0.5, 0.3, { color: ROJO, skin: 0 }),
  ];
}

/** El volante debajo del brazo y el termo. */
function volante(S) {
  const F = joint(S.chest, [2.4, 3, 8.4], { yaw: 0.25, roll: Math.PI / 2 - 0.2 });
  const T = enMano(S, 1, [0.4, -2, 0]);
  return [
    ring(F, [0, 0, 0], [6.6, 6.6], 0.95, { color: (x, y, z) => (Math.sin(Math.atan2(z, x) * 8) > 0.7 ? rgb('#ffffff') : rgb('#24202c')), skin: 0.2, shine: 0.5 }),
    ...[0, 1, 2].map((i) => { const a = i * (TAU / 3) + 0.5; return roll(F, [0, 0, 0], [6.2 * Math.cos(a), 0, 6.2 * Math.sin(a)], 0.8, 0.6, { color: PLATA, skin: 0, shine: 0.8 }); }), ball(F, [0, 0, 0], [1.9, 1, 1.9], { color: ROJO, skin: 0, shine: 0.7 }),
    roll(T, [0, -4, 0], [0, 4, 0], 2.1, 2.1, { color: '#3f8a6a', skin: 0.1, shine: 0.7 }), roll(T, [0, 4, 0], [0, 7, 0], 1.6, 1.4, { color: PLATA, skin: 0, shine: 0.8 }),
  ];
}

/** La heladera de telgopor colgada, con los palitos asomados, y uno en la mano. */
function heladerita(S, sway = 0) {
  const F = joint(S.chest, [10.4, 0.4, 0], { lean: 0.02 * sway });
  const M = enMano(S, 0, [0, 0, 0], { lean: -0.1 });
  return [
    block(F, [0, 0, 0], [4.8, 4, 6.4], 0.9, { color: (x, y) => (Math.abs(y + 0.4) < 1.1 ? rgb('#3fb8e8') : rgb('#ffffff')), skin: 0.3 }), block(F, [0, 4.4, 0], [5.2, 0.9, 6.8], 0.6, { color: '#3fb8e8', skin: 0.2, shine: 0.4 }),
    ...[[-3.6, '#ff6a8a'], [0, '#ffd84f'], [3.6, '#8a5030']].flatMap(([z, color]) => [roll(F, [0, 6.4, z], [0, 9.2, z], 1.4, 1.4, { color, skin: 0, shine: 0.7 }), roll(F, [0, 5, z], [0, 6.6, z], 0.4, 0.4, { color: '#f0d8a8', skin: 0 })]),
    cordon([S.over(4, 5, 0.4).o, S.over(9, 4.4, 0.4).o, at(S.chest, 0.4, 13.6, 3.2)], 0.7 * S.k, { color: '#2f6ab0', g: 'correa' }, 4), cordon([S.over(4, -5, 0.4).o, S.over(9, -4.4, 0.4).o, at(S.chest, 0.4, 13.6, -3.2)], 0.7 * S.k, { color: '#2f6ab0', g: 'correa' }, 4),
    roll(M, [0, -1, 0], [0, 3.4, 0], 0.5, 0.5, { color: '#f0d8a8', skin: 0 }), roll(M, [0, 4.6, 0], [0, 9, 0], 2, 1.9, { color: (x, y) => (y > 6.6 ? rgb('#ff6a8a') : rgb('#fff0c8')), skin: 0, shine: 0.7 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La cumbiera: vestido con flecos y una flor enorme. */
const CUMBIERA = {
  k: 1, skin: '#b87850', cheeks: 1.1,
  hair: { style: 'melena', color: '#24181c' }, brows: { color: '#24181c', r: 0.5, y: 3.9 }, lashes: true, lips: '#e8305a', nose: { r: 1.2 },
  body: { bust: 0.9, wide: 1.02 },
  top: { kind: 'vestido', color: '#ff7a2a', sleeve: 'corta', long: 9, flare: 2, trim: '#ffe14d', cuff: '#ffe14d', paint: (x, y, z) => (y < -2 && Math.sin(y * 2.2) > 0.1 ? rgb('#ffe14d') : y > 9 && Math.sin(Math.atan2(z, x) * 14) > 0.4 ? rgb('#ffe14d') : rgb('#ff7a2a')), sleevePaint: () => rgb('#ff7a2a') },
  shoes: { kind: 'zapato', color: '#e8305a', sole: '#7a1430' },
  details: (S) => [ROPA.cinto(S, 0.8, '#e8305a', '#ffe14d'), ...[0, 1, 2, 3, 4].map((i) => ball(S.head, [1.4 + 1.7 * Math.cos(i * 1.257), 6 + 1.7 * Math.sin(i * 1.257), 5.8], [1.3, 1.3, 0.8], { color: '#ff5a9a', skin: 0.2 })), ball(S.head, [1.4, 6, 6.6], [0.9, 0.9, 0.6], { color: '#ffe14d', skin: 0 })],
};
/** El del güiro: camisa con volados celestes y sombrero vueltiao. */
const GUIRERO = {
  k: 1.02, skin: '#8a5638', cheeks: 0.9,
  hair: { style: 'corto', color: '#1e1618' }, brows: { color: '#1e1618', r: 0.7, y: 3.7 }, mustache: { color: '#1e1618', w: 3.6, r: 0.7 }, nose: { r: 1.5 },
  hat: { style: 'ala', color: '#f7ecd2', band: '#24202c', brim: 5, tall: 4.8, weave: true },
  body: { wide: 1.04, belly: 0.8 },
  top: { kind: 'camisa', color: '#2fb0b8', sleeve: 'larga', long: 2.6, trim: '#ffffff', cuff: '#ffe14d', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.6 && Math.sin(y * 2.6) > 0 ? rgb('#ffffff') : rgb('#2fb0b8')), sleevePaint: (x, y) => (Math.sin(y * 2.4) > 0.5 ? rgb('#ffe14d') : rgb('#2fb0b8')) },
  bottom: { kind: 'largo', color: '#ffffff' }, shoes: { kind: 'zapato', color: '#24202c', sole: '#ffffff' },
};
/** La tortillera: pañuelo, delantal a cuadros y las manos con harina. */
const TORTILLERA = {
  k: 0.96, skin: '#c98a62', cheeks: 1.4,
  hair: { style: 'rodete', color: '#4a4048' }, brows: { color: '#4a4048', r: 0.6, y: 3.7 }, nose: { r: 1.5 }, lips: '#c8504a',
  hat: { style: 'vincha', color: ROJO },
  body: { bust: 1, wide: 1.14, belly: 1 },
  top: { kind: 'vestido', color: '#6a5ab8', sleeve: 'corta', long: 11, flare: 1.4, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 4.8 && y < 9.6 ? ((Math.sin(y * 2) > 0) !== (Math.sin(z * 2) > 0) ? rgb('#ffffff') : rgb('#f0a090')) : rgb('#6a5ab8')), sleevePaint: () => rgb('#6a5ab8') },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: ROJO, accent: ROJO },
};
/** El veraneante: ya está en la playa, con ojotas y anteojos. */
const VERANEANTE = {
  k: 1.03, skin: '#f0b89a', cheeks: 1.5,
  hair: { style: 'corto', color: '#c8843a' }, brows: { color: '#a8642a', r: 0.6, y: 3.8 }, nose: { r: 1.7 },
  hat: { style: 'pintor', color: '#ffffff' },
  body: { wide: 1.12, belly: 1.5 },
  top: { kind: 'camisa', color: '#e8406a', sleeve: 'corta', long: 1.6, trim: '#ffffff', cuff: '#e8406a', paint: (x, y, z) => (Math.sin(y * 1.3 + 2 * Math.sin(z * 0.9)) + Math.sin(z * 1.5 + x) > 1.1 ? rgb('#ffffff') : rgb('#e8406a')), sleevePaint: () => rgb('#e8406a') },
  bottom: { kind: 'corto', color: '#2f8ac8', long: 0.9 }, shoes: { kind: 'sandalia', color: '#ffd23f', sole: '#2f8a6a' },
};
/** La colectivera: camisa celeste, corbata y los anteojos en la frente. */
const COLECTIVERA = {
  k: 1.01, skin: '#d89a70', cheeks: 0.9,
  hair: { style: 'colita', color: '#7a3a22' }, brows: { color: '#5a2a1a', r: 0.6, y: 3.7 }, lashes: true, lips: '#c8504a', nose: { r: 1.3 },
  hat: { style: 'gorra', color: '#2f4a8a', visor: '#24366a' },
  body: { bust: 0.7, wide: 1.04 },
  top: { kind: 'camisa', color: '#a8d8f0', sleeve: 'larga', long: 1.4, trim: '#ffffff', cuff: '#ffffff', paint: () => rgb('#a8d8f0'), sleevePaint: () => rgb('#a8d8f0') },
  bottom: { kind: 'largo', color: '#2f4a8a' }, shoes: { kind: 'zapato', color: '#24202c', sole: '#4a4456' },
  details: (S) => [ROPA.corbata(S, ROJO), ROPA.cinto(S, 0.8, '#24202c', ORO), ROPA.bolsillo(S, 8, 3, '#8ac4e0', [1.4, 1.4])],
};
/** El heladero: todo de blanco, con moñito y gorro. */
const HELADERO = {
  k: 1, skin: '#e2a67c', stubble: 0.3, cheeks: 1.1,
  hair: { style: 'corto', color: '#2a1e20' }, brows: { r: 0.7, y: 3.7 }, nose: { r: 1.4 },
  hat: { style: 'plato', color: '#ffffff', band: '#3fb8e8', visor: '#3fb8e8', badge: '#ff6a8a' },
  body: { wide: 1.04, belly: 0.4 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'corta', long: 2, trim: '#3fb8e8', cuff: '#3fb8e8', paint: () => rgb('#ffffff'), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#ffffff' }, shoes: { kind: 'zapatilla', color: '#3fb8e8', sole: '#ffffff', accent: '#ff6a8a' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const brazos = (a, b, grips, face, head = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [a[0], a[1] + dy, a[2]], pole: [-0.6, -1, 0.7] }, { hand: [b[0], b[1] + dy, b[2]], pole: [-0.6, -1, -0.7] }], grips, face, head: { ...p.head, lean: head } });
/** Las maracas suben y bajan, una por vez. */
const bailando = (p, dy = 0, t = 0) => {
  const s = Math.sin(t * TAU * 2) * 1.6;
  return { ...p, arms: [{ hand: [9.6, 5 + s + dy, 7.6], pole: [-0.4, -1, 0.8] }, { hand: [10.4, 6.4 - s + dy, -7], pole: [-0.2, -1, -0.8] }], grips: [true, true], face: { mouth: 'abierta', browUp: 0.5 } };
};

export const CONSTITUCION = {
  cumbiera: anda(CUMBIERA, 21, [54, 64], 24, bailando, (S, f) => maracas(S, mece(f))),
  guirero: anda(GUIRERO, 21, [58, 64], 24, brazos([9.4, 8.4, 4], [9, 4, -5.4], [true, true], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => guiro(S, mece(f))),
  tortillera: anda(TORTILLERA, 19, [58, 60], 21, brazos([8.6, 0.8, 5.8], [8.6, 0.8, -5.8], [true, true], { mouth: 'sonrisa', browUp: 0.4 }), (S) => canasta(S)),
  veraneante: anda(VERANEANTE, 20, [64, 76], 32, brazos([5.4, 7, 7.4], [3.4, 5.4, -9], [true, false], { mouth: 'abierta', browUp: 0.4 }), (S, f) => playa(S, mece(f))),
  colectivera: anda(COLECTIVERA, 23, [50, 62], 22, brazos([3.4, -0.4, 9.6], [8.6, 3.4, -6], [true, true], { mouth: 'sonrisa', brows: 0.3 }), (S) => volante(S)),
  heladero: anda(HELADERO, 21, [56, 66], 22, brazos([9.4, 12, 7.4], [9, 3.4, -7.4], [true, false], { mouth: 'abierta', browUp: 0.5 }), (S, f) => heladerita(S, mece(f))),
};
Object.values(CONSTITUCION).forEach(conParado);
