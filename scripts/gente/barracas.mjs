// La gente que sólo anda por Barracas: la galletitera con su lata, la mosaiquista, la mama vieja y el
// escobero del candombe, la arquera del club y el de la oveja a upa. Todos inventados.
import { mixColor } from '../plastilina/plastilina.mjs';
import { abanico, anda, conPelota, pelota } from './boca.mjs';
import { cordon, escoba, palma } from './cosas.mjs';
import { add, at, ball, block, drum, FLOOR, joint, rgb, ring, roll, ROPA } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** La lata abierta, llena de galletitas. */
function lata(S) {
  const F = joint(S.chest, [12, 0.6, 0], { lean: 0 });
  const chips = (x, y, z) => (Math.sin(x * 2.3 + 1) * Math.sin(z * 2.5) > 0.45 ? rgb('#5a3018') : rgb('#e8b46a'));
  return [
    drum(F, [0, 0, 0], [6.4, 6.4], 4.2, 0.6, { color: (x, y, z) => (Math.abs(y) < 1.7 && x > 0 && Math.abs(z) < 3.6 ? rgb('#fff0cc') : Math.abs(y) > 3.2 ? rgb(ORO) : rgb(ROJO)), skin: 0.1, shine: 0.7 }),
    ...[[-2.6, 5, 2.2, 0.5], [2.4, 5.2, 2.6, -0.4], [0.2, 5.8, -2.6, 0.3], [3, 6.8, -0.4, -0.7], [-2.4, 7, 0, 0.6]].map(([x, y, z, lean], i) => drum(joint(F, [x, y, z], { lean, roll: 0.4 - i * 0.2 }), [0, 0, 0], [2.9, 2.9], 0.6, 0.4, { color: i % 3 === 1 ? '#ff9ac0' : chips, skin: 0.4 })),
  ];
}

/** El panel con el sol de cerámica partida y el martillito. */
function mosaico(S) {
  const F = joint(S.chest, [3.6, 1.6, 9], { yaw: 0.16 });
  const M = enMano(S, 1, [0, 0, 0], { lean: -0.3 });
  const partido = (x, y, z) => {
    if (z < 0) return rgb('#c98d4e');
    const [a, b] = [x + 0.5 * Math.sin(y * 1.4), y + 0.5 * Math.sin(x * 1.4)];
    if (Math.min(((a % 2) + 2) % 2, ((b % 2) + 2) % 2) < 0.32) return rgb('#f4ecdc');
    const r = Math.hypot(x, y);
    return r < 3 ? rgb('#ffc02e') : r < 5.6 && Math.sin(Math.atan2(y, x) * 8) > 0 ? rgb('#e8703a') : rgb('#2f8ac8');
  };
  return [
    block(F, [0, 0, 0], [7.4, 7.4, 0.8], 0.5, { color: partido, skin: 0.2, shine: 0.6 }),
    roll(M, [0, -2.4, 0], [0, 7, 0], 0.65, 0.6, { color: '#c98d4e', skin: 0.3 }), block(M, [0.6, 7.6, 0], [2.8, 1.2, 1.2], 0.4, { color: PLATA, skin: 0, shine: 0.8 }),
  ];
}

/** La escobita del candombe, que gira en la mano. */
function escobita(S, t = 0) {
  const h = palma(S.arms[0]);
  const a = 0.5 * Math.sin(t * TAU) + 1.1;
  const u = [Math.cos(a), Math.sin(a), 0.3];
  return escoba(add(h, u, 10), add(h, u, -9), { stick: BLANCO, straw: '#ffcf2e', band: '#7a3fb0' });
}

/** Una ovejita a upa. */
function oveja(S, sway = 0) {
  const F = joint(S.chest, [9.6, 1.4, 0.6], { yaw: 0.5, roll: 0.04 * sway });
  const lana = (x, y, z) => mixColor(rgb('#fffaf0'), rgb('#e4d8c4'), 0.5 + 0.5 * Math.sin(x * 2.4 + Math.sin(z * 2)) * Math.sin(y * 2.4));
  const C = joint(F, [6, 5.6, 1.6], { yaw: -0.3, lean: 0.06 * sway });
  return [
    ball(F, [-1, 1, 0], [7.4, 5.2, 4.8], { color: lana, skin: 0.6, bump: (x, y, z) => 0.5 * Math.sin(x * 2) * Math.sin(y * 2) * Math.sin(z * 2 + 1) }),
    ball(C, [0, 0, 0], [3, 3.5, 2.9], { color: '#5a4a48', skin: 0.3 }), ball(C, [-0.6, 3, 0], [2.6, 1.7, 2.6], { color: lana, skin: 0.6 }),
    ...[1, -1].flatMap((z) => [ball(C, [2.2, 0.9, z * 1.5], [0.7, 0.9, 0.7], { color: BLANCO, skin: 0, shine: 0.6 }), ball(C, [2.8, 0.9, z * 1.5], 0.42, { color: '#24202c', skin: 0, shine: 0.8 }), ball(C, [-0.6, 1, z * 3.6], [0.9, 0.8, 1.9], { color: '#5a4a48', skin: 0.3 })]),
    ...[[-5, 1.6], [-2.4, -1.4], [2.6, 1.6], [4, -1.4]].map(([x, z]) => roll(F, [x, -2.6, z], [x + 0.8, -7.4, z], 1, 0.9, { color: '#5a4a48', skin: 0.3 })),
    ring(joint(C, [-0.6, -3, 0], { lean: -0.3 }), [0, 0, 0], [2.3, 2.3], 0.5, { color: ROJO, skin: 0.1 }), ball(C, [1.8, -4, 0], [0.9, 1, 0.9], { color: ORO, skin: 0, shine: 0.8 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** La galletitera: de guardapolvo celeste y cofia. */
const GALLETITERA = {
  k: 0.98, skin: '#e8b08a', cheeks: 1.4,
  hair: { style: 'rodete', color: '#a8502a' }, brows: { color: '#8a3a1a', r: 0.55, y: 3.8 }, lashes: true, lips: '#d8504a', nose: { r: 1.3 },
  hat: { style: 'pintor', color: BLANCO },
  body: { bust: 0.9, wide: 1.06, belly: 0.4 },
  top: { kind: 'vestido', color: '#7ac0e8', sleeve: 'corta', long: 10, flare: 1.4, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => (x > 0 && Math.abs(z) < 4.6 && y < 9.4 ? rgb(BLANCO) : rgb('#7ac0e8')), sleevePaint: () => rgb('#7ac0e8') },
  shoes: { kind: 'zapatilla', color: BLANCO, sole: '#e8567a', accent: '#e8567a' },
};
/** La mosaiquista: jardinero salpicado y pañuelo. */
const MOSAIQUISTA = {
  k: 1, skin: '#c98a62', cheeks: 0.9,
  hair: { style: 'rulos', color: '#3a2422', r: 1.5, count: 90 }, brows: { color: '#3a2422', r: 0.6, y: 3.7 }, lashes: true, lips: '#b8504a', nose: { r: 1.4 },
  hat: { style: 'vincha', color: '#ffcf2e' },
  body: { bust: 0.8, wide: 1.02 },
  top: { kind: 'remera', color: '#ffe9c8', sleeve: 'corta', long: 1, trim: '#e8703a', cuff: '#e8703a', paint: (x, y, z) => (Math.abs(z) < 5 && y < 9 ? (Math.sin(x * 5 + y * 3.1) * Math.sin(z * 4.3 + y) > 0.72 ? rgb('#ffcf2e') : rgb('#3f7a9a')) : rgb('#ffe9c8')), sleevePaint: () => rgb('#ffe9c8') },
  bottom: { kind: 'largo', color: '#3f7a9a' }, shoes: { kind: 'zapato', color: '#e8703a', sole: '#7a3a1a' },
  details: (S) => [1, -1].map((z) => cordon([S.over(9, z * 3.6, 0.4).o, at(S.chest, 1.4, 13.6, z * 4), at(S.chest, -3.6, 9, z * 3.4)], 0.8 * S.k, { color: '#3f7a9a', g: 'tirador' }, 4)),
};
/** La mama vieja: vestido ancho a lunares, pañuelo y abanico. */
const MAMA = {
  k: 0.97, skin: '#7d4c30', cheeks: 0.6,
  hair: { style: 'rodete', color: '#ded9d6' }, brows: { color: '#d9d4d0', r: 0.5, y: 3.9 }, lashes: true, lips: '#c4404e', earring: ORO, nose: { r: 1.35 },
  hat: { style: 'vincha', color: BLANCO },
  body: { belly: 2, bust: 1.7, wide: 1.12 },
  top: { kind: 'vestido', color: '#2f6ab8', sleeve: 'corta', long: 13, flare: 2.4, trim: BLANCO, cuff: BLANCO, paint: (x, y, z) => { const u = (Math.atan2(z, x) * 5) / Math.PI; const j = Math.floor(y / 3.4); const du = (((u + (j % 2) * 0.5) % 1) + 1) % 1 - 0.5; return Math.hypot(du * 3.2, y - (j + 0.5) * 3.4) < 0.9 ? rgb(BLANCO) : rgb('#2f6ab8'); }, sleevePaint: () => rgb('#2f6ab8') },
  shoes: { kind: 'zapato', color: BLANCO, sole: '#c8c0b4' },
  details: (S) => [ROPA.cinto(S, 3.4, BLANCO, ORO)],
};
/** El escobero: el que baila adelante haciendo girar la escobita. */
const ESCOBERO = {
  k: 1, skin: '#a5683f', cheeks: 0.8,
  hair: { style: 'corto', color: '#241a1c' }, brows: { r: 0.7, y: 3.7 }, nose: { r: 1.4 },
  hat: { style: 'boina', color: '#7a3fb0' },
  body: { wide: 1 },
  top: { kind: 'remera', color: '#ff7a3c', sleeve: 'larga', long: 1.6, trim: '#ffcf2e', cuff: '#ffcf2e', paint: (x, y) => (Math.sin(y * 1.8) > 0.4 ? rgb('#ffcf2e') : rgb('#ff7a3c')), sleevePaint: () => rgb('#ff7a3c') },
  bottom: { kind: 'corto', color: '#7a3fb0', long: 0.9 }, socks: { color: BLANCO, tall: 5 }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#ffcf2e', accent: '#ff7a3c' },
};
/** La arquera del club: buzo verde y guantes. */
const ARQUERA = {
  k: 0.94, skin: '#f0b48a', cheeks: 1.2,
  hair: { style: 'colita', color: '#e0a83a' }, brows: { color: '#a87a2a', r: 0.55, y: 3.8 }, lashes: true, nose: { r: 1.2 },
  hat: { style: 'vincha', color: ROJO },
  body: { bust: 0.5, wide: 1 },
  gloves: '#ffcf2e',
  top: { kind: 'buzo', color: '#2fa06a', sleeve: 'larga', long: 1.4, trim: BLANCO, cuff: BLANCO, paint: (x, y) => (Math.abs(y - 8) < 1.3 ? rgb(BLANCO) : rgb('#2fa06a')), sleevePaint: () => rgb('#2fa06a') },
  bottom: { kind: 'corto', color: '#24303a', long: 0.8 }, socks: { color: '#2fa06a', tall: 6 }, shoes: { kind: 'zapatilla', color: '#24202c', sole: BLANCO, accent: '#ffcf2e' },
};
/** El de la oveja: de poncho corto y boina, como los que traían la lana. */
const OVEJERO = {
  k: 1.03, skin: '#d89a70', cheeks: 1.2,
  hair: { style: 'corto', color: '#c8c0b8' }, brows: { color: '#c8c0b8', r: 0.8, y: 3.7 }, mustache: { color: '#c8c0b8', w: 4, r: 0.9 }, nose: { r: 1.7 },
  hat: { style: 'boina', color: '#7a2438' },
  body: { wide: 1.08, belly: 1 },
  top: { kind: 'campera', color: '#8a5a34', sleeve: 'larga', long: 2.6, trim: '#fff0d4', cuff: '#fff0d4', paint: () => rgb('#8a5a34'), sleevePaint: () => rgb('#8a5a34') },
  bottom: { kind: 'largo', color: '#4a5a6a' }, shoes: { kind: 'zapato', color: '#5a3420', sole: '#3a2418' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const brazos = (a, b, grips, face, head = 0) => (p, dy = 0) => ({ ...p, arms: [{ hand: [a[0], a[1] + dy, a[2]], pole: [-0.6, -1, 0.7] }, { hand: [b[0], b[1] + dy, b[2]], pole: [-0.6, -1, -0.7] }], grips, face, head: { ...p.head, lean: head } });
const pasea = (p, dy = 0) => ({ ...p, arms: [{ hand: [8.4, 11.4 + dy * 3, 6.4], pole: [-0.5, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa', browUp: 0.3 }, head: { ...p.head, lean: -0.06 } });

export const BARRACAS = {
  galletitera: anda(GALLETITERA, 20, [52, 62], 21, brazos([8.4, 0.6, 6.2], [8.4, 0.6, -6.2], [true, true], { mouth: 'sonrisa', browUp: 0.4 }), (S) => lata(S)),
  mosaiquista: anda(MOSAIQUISTA, 21, [52, 64], 22, brazos([4.6, -3.6, 9.8], [8.4, 7, -7], [true, true], { mouth: 'sonrisa', brows: 0.2 }), (S) => mosaico(S)),
  mamavieja: anda(MAMA, 18, [54, 62], 23, pasea, (S) => abanico(S, { a: '#ffcf2e', b: '#e8567a' })),
  escobero: anda(ESCOBERO, 23, [72, 76], 34, brazos([9.4, 12.4, 6.6], [-3.4, 12, -9], [true, false], { mouth: 'abierta', browUp: 0.5 }), (S, f) => escobita(S, f.t ?? 0), { lift: 4 }),
  arquera: anda(ARQUERA, 22, [48, 58], 21, conPelota, (S) => pelota(S)),
  ovejero: anda(OVEJERO, 21, [60, 64], 23, brazos([10.4, -2.4, 6.4], [11, -1.4, -5], [true, true], { mouth: 'sonrisa', browUp: 0.3 }), (S, f) => oveja(S, mece(f))),
};
Object.values(BARRACAS).forEach(conParado);
