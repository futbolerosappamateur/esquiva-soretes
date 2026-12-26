// La gente que sólo anda por Villa Lugano. Todos inventados, y ninguno con marcas a la vista.
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { anda, conBalde, conPelota, pelota } from './boca.mjs';
import { cordon, palma } from './cosas.mjs';
import { add, at, ball, block, drum, FLOOR, joint, lathe, lighter, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado, cuadros, flores } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La llave de tuercas, grandota, al hombro. */
function llave(S) {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0, 0, 0]) }, [0, 0, 0], { lean: -0.5 });
  const metal = { color: '#c9d0da', shine: 0.8, skin: 0.15 };
  return [
    roll(F, [0, -3.4, 0], [0, 8, 0], 0.8, 0.8, { ...metal, g: 'llave' }),
    ring(joint(F, [0, -4.6, 0], { lean: Math.PI / 2, yaw: 0 }), [0, 0, 0], 1.35, 0.6, { ...metal, g: 'llave' }),
    ...[1, -1].map((s) => roll(F, [0.2 * s, 8, 0], [1.7 * s, 11.2, 0], 0.95, 0.7, { ...metal, g: 'llave' })),
  ];
}

/** La canasta de chipá, contra la cadera y tapada a medias con el repasador. */
function canasta(S, sway = 0) {
  const F = joint(S.chest, [7.6, 1.6, 0.8], { lean: 0.03 * sway });
  const weave = (x, y, z) => mixColor(rgb('#d9a660'), rgb('#a8743c'), 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 16) * Math.sin(y * 3.4));
  const chipa = (x, y, z, i) => ring(joint(F, [x, y, z], { lean: 0.35 * Math.sin(i * 2.3), roll: 0.3 * Math.cos(i * 1.7) }), [0, 0, 0], 1.1, 0.72, { color: i % 2 ? '#edbb5c' : '#e0a444', skin: 0.6 });
  return [
    lathe(F, [[-2.6, 3.2, 3.2], [1.6, 4.4, 4.4]], 0.4, { color: weave, skin: 0.6 }),
    ring(F, [0, 1.7, 0], 4.3, 0.55, { color: '#c08a4a', skin: 0.6 }),
    drum(F, [0, 1.8, 0], 4, 0.4, 0.2, { color: '#f7f3ea', skin: 0.5 }),
    ...[[-1.9, 2.9, 1.4], [0.8, 2.9, 2], [2.4, 2.9, -0.4], [-0.5, 2.9, -1.6], [0.3, 4.1, 0.4]].map(([x, y, z], i) => chipa(x, y, z, i)),
  ];
}

/** El acordeón, que respira con cada paso. */
function acordeon(S, sway = 0) {
  const F = joint(S.chest, [6, 5.2, 0], { yaw: 0 });
  const open = 3.6 + 0.8 * sway;
  const side = (s) => {
    const G = joint(F, [0, 0, s * (open + 1.1)], { yaw: -0.12 * s });
    return [
      block(G, [0, 0, 0], [2, 3.7, 1.1], 0.4, { color: '#d9322f', shine: 0.6, skin: 0.2 }),
      block(G, [2.1, 0, 0], [0.2, 3.1, 0.7], 0.12, { color: s > 0 ? (x, y) => (Math.sin(y * 5) > -0.3 ? rgb('#ffffff') : rgb('#2b2830')) : '#f7e2a0', skin: 0, shine: 0.4 }),
    ];
  };
  return [
    side(1),
    side(-1),
    ...Array.from({ length: 7 }, (_, i) => block(F, [0, 0, ((i - 3) / 3.5) * open], [1.7, 3.3, (open / 7) * 0.92], 0.2, { color: i % 2 ? '#2b2830' : '#f7f3ea', skin: 0.3 })),
  ];
}

/** El avioncito de juguete, en la mano y bien arriba. */
function avioncito(S, sway = 0) {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [2.2, 3, 0]) }, [0, 0, 0], { lean: 0.16 + 0.1 * sway });
  const [rojo, amarillo] = ['#e0483a', '#f2c53a'];
  return [
    roll(F, [-5, 0.7, 0], [3.4, 0, 0], 0.8, 1.7, { color: rojo, shine: 0.5, skin: 0.3 }),
    ...[1.9, -1.5].map((y) => block(F, [1.2, y, 0], [1.5, 0.35, 5.2], 0.2, { color: amarillo, skin: 0.3, shine: 0.4 })),
    ...[2.8, -2.8].map((z) => roll(F, [1.2, -1.5, z], [1.2, 1.9, z], 0.28, 0.28, { color: '#5a4a44', skin: 0.2 })),
    block(F, [-4.8, 2, 0], [0.9, 1.5, 0.3], 0.2, { color: amarillo, skin: 0.3 }),
    block(F, [-4.8, 0.9, 0], [0.9, 0.3, 2], 0.2, { color: amarillo, skin: 0.3 }),
    roll(joint(F, [4.6, 0, 0], { roll: 0.5 + sway }), [0, -3, 0], [0, 3, 0], 0.5, 0.5, { color: '#ffffff', skin: 0.2 }),
    ball(F, [4.9, 0, 0], [0.7, 0.7, 0.7], { color: '#2b2830', shine: 0.6 }),
  ];
}

/** El balde de mezcla, con la cuchara clavada. */
function mezcla(S, sway = 0) {
  const h = palma(S.arms[0]);
  const F = joint({ ...FLOOR, s: S.k, o: add(h, [0.1, -8.6, 0.3]) }, [0, 0, 0], { lean: 0.05 * sway });
  const G = joint(F, [-0.6, 4, 0], { lean: 0.3 });
  return [
    lathe(F, [[-3, 2.5, 2.5], [3.6, 3.5, 3.5]], 0.35, { color: '#2f7fbf', skin: 0.4, shine: 0.4 }),
    ring(F, [0, 3.7, 0], 3.4, 0.5, { color: lighter('#2f7fbf', 0.25), skin: 0.3 }),
    ball(F, [0, 3.7, 0], [3.1, 1.3, 3.1], { color: '#b9b6ae', skin: 1.2 }),
    roll(G, [0, 1, 0], [0, 2.8, 0], 0.4, 0.4, { color: '#c9d0da', shine: 0.7, skin: 0 }),
    roll(G, [0, 2.8, 0], [0, 6, 0], 0.75, 0.6, { color: '#e8453a', skin: 0.3, shine: 0.3 }),
    cordon([at(F, -3.4, 3.7, 0), add(h, [-0.5, -0.4, 0.2]), add(h, [0.5, -0.4, 0.2]), at(F, 3.4, 3.7, 0)], 0.3, { color: '#8f8d98', g: 'manija' }, 5),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La mecánica: mameluco azul, pañuelo rojo en el pelo y la llave al hombro. */
const MECANICA = {
  k: 1,
  skin: '#d59a72',
  hair: { style: 'rodete', color: '#2b1f1b', tie: '#e8453a' },
  brows: { r: 0.55, y: 3.8 },
  lashes: true,
  cheeks: 0.7,
  nose: { r: 1.2 },
  hat: { style: 'vincha', color: '#e8453a' },
  body: { bust: 0.8, wide: 0.96, shoulders: 0.98 },
  top: { kind: 'camisa', color: '#3f6fb0', sleeve: 'corta', long: 1, trim: '#2f558c', cuff: '#2f558c' },
  bottom: { kind: 'largo', color: '#3f6fb0' },
  shoes: { kind: 'zapato', color: '#f2bf3a', sole: '#6a5320' },
  details: (S) => [ROPA.cierre(S, '#f2e6c8', 1, 12), ROPA.bolsillo(S, 8, 2.6, '#2f558c'), ROPA.cinto(S, 0.8, '#2b2830', '#c9d0da')],
};

/** La del chipá: delantal blanco, trenza y la canasta calentita. */
const CHIPERA = {
  k: 0.95,
  skin: '#c88a62',
  hair: { style: 'colita', color: '#33211d', tie: '#e8567a' },
  brows: { r: 0.5, y: 3.8 },
  lips: '#c9484a',
  cheeks: 0.9,
  nose: { r: 1.35 },
  earring: '#f2c53a',
  body: { bust: 1.1, belly: 0.9, wide: 1 },
  top: { kind: 'vestido', color: '#d9405f', sleeve: 'corta', long: 9, trim: '#ffffff', cuff: '#ffffff', paint: (() => { const f = flores('#d9405f', ['#ffffff', '#f2c53a'], { size: 1, step: 3.6 }); return (x, y, z) => (x > 0 && Math.abs(z) < 3.4 && y < 8.4 ? rgb('#fbf7ee') : typeof f === 'function' ? f(x, y, z) : rgb(f)); })() },
  shoes: { kind: 'sandalia', color: '#ffffff', sole: '#d9a066' },
};

/** El del acordeón: camisa violeta brillante, sombrero claro y bigote. */
const ACORDEONISTA = {
  k: 1,
  skin: '#c68358',
  hair: { style: 'melena', color: '#241a1c', low: -1.6 },
  brows: { r: 0.7, y: 3.7 },
  mustache: { color: '#241a1c', w: 3, r: 0.7, droop: 0.1 },
  nose: { r: 1.5 },
  hat: { style: 'ala', color: '#f4ecd8', band: '#7a3fa8' },
  body: { belly: 0.9, wide: 1 },
  top: { kind: 'camisa', color: '#7a3fa8', sleeve: 'larga', long: 1.4, trim: '#f2d23a', cuff: '#f2d23a' },
  bottom: { kind: 'largo', color: '#f4f1e8' },
  shoes: { kind: 'zapato', color: '#ffffff', sole: '#8f8d98' },
  details: (S) => ROPA.cuello(S, '#f2d23a'),
};

/** La piba del potrero: camiseta verde y naranja, rodilleras de tierra y la pelota. */
const FUTBOLERA = {
  k: 0.9,
  big: 1.06,
  skin: '#e0a680',
  hair: { style: 'colita', color: '#7a3f22', tie: '#ffffff' },
  brows: { r: 0.5, y: 3.8 },
  cheeks: 1,
  nose: { r: 1.1 },
  body: { wide: 0.94, girth: 0.94 },
  top: { kind: 'remera', color: '#3f9a6a', sleeve: 'corta', long: 1.6, cuff: '#f2783a', trim: '#f2783a', paint: (x, y, z) => (Math.abs(z) < 1.7 ? rgb('#f2783a') : rgb('#3f9a6a')), sleevePaint: () => rgb('#3f9a6a') },
  bottom: { kind: 'corto', color: '#ffffff', long: 0.85 },
  socks: { color: '#f2783a', tall: 5.6 },
  shoes: { kind: 'zapatilla', color: '#2b2f45', sole: '#ffffff', accent: '#f2e23a' },
};

/** El albañil del piso de arriba: gorra amarilla, camisa a cuadros y el balde de mezcla. */
const ALBANIL = {
  k: 1.02,
  skin: '#b97a50',
  hair: { style: 'corto', color: '#2b1f1b' },
  stubble: 0.4,
  brows: { r: 0.7, y: 3.6 },
  nose: { r: 1.6 },
  hat: { style: 'gorra', color: '#f2bf3a', visor: '#d99a24' },
  body: { wide: 1.05, belly: 0.7 },
  top: { kind: 'camisa', color: '#e07a4a', sleeve: 'corta', long: 1.6, trim: '#b85a30', cuff: '#b85a30', paint: cuadros('#e07a4a', '#fff1dc', { step: 3.2, w: 0.45 }), sleevePaint: cuadros('#e07a4a', '#fff1dc', { step: 3.2, w: 0.45 }) },
  bottom: { kind: 'largo', color: '#6f8fae' },
  shoes: { kind: 'zapato', color: '#d9a94a', sole: '#7a5a24' },
  details: (S) => [ROPA.botones(S, '#fff1dc', 4, 1.4, 10.4), ROPA.cuello(S, '#b85a30')],
};

/** La abuela aviadora: antiparras en la frente, pañuelo blanco al viento y su avioncito. */
const AVIADORA = {
  k: 0.96,
  skin: '#f0c0a2',
  hair: { style: 'melena', color: '#eceae6', low: -1.2 },
  brows: { color: '#c9c4be', r: 0.55, y: 3.7 },
  lips: '#d9485a',
  cheeks: 1,
  nose: { r: 1.4 },
  hat: { style: 'lana', color: '#c98a4a' },
  body: { bust: 1, belly: 0.6, wide: 0.98 },
  top: { kind: 'campera', color: '#c9803f', sleeve: 'larga', long: 1.6, trim: '#fbf3e0', cuff: '#fbf3e0' },
  bottom: { kind: 'largo', color: '#5a7f9a' },
  shoes: { kind: 'zapato', color: '#e0483a', sole: '#6a2420' },
  details: (S) => [
    ring(joint(S.chest, [0.4, 13.8, 0], { lean: 0.2 }), [0, 0, 0], [2.9, 3.1], 1.15, { color: '#ffffff', skin: 0.6 }),
    roll(S.chest, [-2.6, 13.4, 1], [-7.4, 11.4, 2], 1.5, 1.3, { color: '#ffffff', skin: 0.6 }),
    roll(S.chest, [-7.4, 11.4, 2], [-10.8, 12.6, 1.4], 1.3, 1.5, { color: '#ffffff', skin: 0.6 }),
  ],
};

/** Las antiparras, apoyadas en el gorro. */
const antiparras = (S) => {
  const H = joint(S.head, [6.6, 6.2, 0], { lean: 0.35 });
  return [1, -1].flatMap((s) => [
    ring(joint(H, [0, 0, s * 2.1], { lean: Math.PI / 2 }), [0, 0, 0], 2, 0.62, { color: '#e8b84a', shine: 0.7, skin: 0.1 }),
    ball(H, [0, 0, s * 2.1], [0.8, 1.85, 1.85], { color: '#8fd0e8', shine: 0.9, skin: 0 }),
  ]);
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const alHombro = (p, dy = 0) => ({ ...p, arms: [{ hand: [4.6, 8.4 + dy, 5.4], pole: [-0.5, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } });
const conCanasta = (p, dy = 0) => ({ ...p, arms: [{ hand: [7.4, -0.6 + dy, 4.8], pole: [-0.7, -1, 0.7] }, { hand: [7.4, -0.6 + dy, -3.4], pole: [-0.7, -1, -0.7] }], grips: [false, false], face: { mouth: 'abierta', browUp: 0.3 } });
const tocando = (p, dy = 0, t = 0) => {
  const o = 0.8 * Math.sin(TAU * t);
  return { ...p, arms: [{ hand: [6.4, 4.6 + dy, 6.4 + o], pole: [-0.8, -0.6, 1] }, { hand: [6.4, 4.6 + dy, -6.4 - o], pole: [-0.8, -0.6, -1] }], grips: [true, true], face: { mouth: 'sonrisa', lids: 0.35 }, head: { ...p.head, lean: 0.06 * Math.sin(2 * TAU * t) } };
};
const volando = (p, dy = 0, t = 0) => ({ ...p, arms: [{ hand: [10, 8.6 + dy + 0.8 * Math.sin(TAU * t), 5.6], pole: [-0.4, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'abierta', browUp: 0.35 } });

export const LUGANO = {
  mecanica: anda(MECANICA, 22, [46, 62], 20, alHombro, (S) => llave(S)),
  chipera: anda(CHIPERA, 20, [48, 58], 20, conCanasta, (S, f) => canasta(S, mece(f))),
  acordeonista: anda(ACORDEONISTA, 21, [48, 60], 20, tocando, (S, f) => acordeon(S, mece(f))),
  futbolera: anda(FUTBOLERA, 22, [44, 56], 20, conPelota, (S) => pelota(S)),
  albanil: anda(ALBANIL, 21, [46, 60], 20, conBalde, (S, f) => mezcla(S, mece(f)), { arms: 0.35 }),
  aviadora: anda({ ...AVIADORA, wears: antiparras }, 20, [52, 64], 22, volando, (S, f) => avioncito(S, mece(f))),
};
Object.values(LUGANO).forEach(conParado);
