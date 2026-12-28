// La gente que sólo anda por Boedo: el de la murga, la escritora, la escultora, el locutor, el de las
// fotos y la de los billares. Todos inventados.
import { mixColor } from '../plastilina/plastilina.mjs';
import { anda } from './boca.mjs';
import { palma } from './cosas.mjs';
import { add, ball, block, drum, FLOOR, joint, rgb, ring, roll } from './muneco.mjs';
import { conParado } from './vecinos.mjs';

const TAU = Math.PI * 2;
const mece = (f) => Math.sin((f.t ?? 0) * TAU);
const [ORO, PLATA, ROJO, BLANCO, NEGRO] = ['#e8b84a', '#dfe5ee', '#d8432f', '#ffffff', '#24202c'];
const enMano = (S, arm, d, turn = {}) => joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[arm]), d) }, [0, 0, 0], turn);

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** El bombo de murga colgado adelante, con el platillo y la maza. */
export function bombo(S, golpe = 0) {
  const F = joint(S.chest, [13.4, 3.6, 0], { lean: Math.PI / 2 });
  const M = enMano(S, 0, [0.4, 0, 0], { lean: 0.9 + 0.3 * golpe });
  return [
    drum(F, [0, 0, 0], [8, 8], 4, 0.8, { color: '#d8342f', skin: 0.2, shine: 0.6 }), ...[1, -1].map((s) => drum(F, [0, s * 4.4, 0], [7.4, 7.4], 0.5, 0.3, { color: '#fff8e8', skin: 0.1 })),
    ...[1, -1].map((s) => ring(F, [0, s * 3.8, 0], [8.1, 8.1], 0.55, { color: ORO, skin: 0, shine: 0.8 })), drum(joint(S.chest, [13.4, 13.4, 0]), [0, 0, 0], [4.4, 4.4], 0.4, 0.3, { color: ORO, skin: 0, shine: 1 }),
    roll(M, [0, -2, 0], [0, 7, 0], 0.6, 0.6, { color: '#8a5a34', skin: 0.3 }), ball(M, [0, 8.4, 0], 2.1, { color: BLANCO, skin: 0.8 }),
  ];
}
/** Un cuaderno abierto y el lápiz. */
const cuaderno = (S, sway = 0) => {
  const F = enMano(S, 1, [1, 2.4, 0], { lean: -0.5 });
  const P = enMano(S, 0, [0.6, 0.6, 0], { lean: 0.5 + 0.12 * sway });
  return [
    ...[1, -1].map((s) => block(joint(F, [0, 0, s * 3.1], { yaw: 0.16 * s }), [0, 0, 0], [0.35, 4.4, 3], 0.2, { color: '#fffdf2', skin: 0 })), block(F, [-0.6, 0, 0], [0.3, 5, 6.4], 0.3, { color: '#3a5aa0', skin: 0.2 }),
    roll(P, [0, -3, 0], [0, 4.6, 0], 0.55, 0.55, { color: '#ffcf2e', skin: 0 }), roll(P, [0, -3, 0], [0, -4.4, 0], 0.5, 0.1, { color: '#f0c890', skin: 0 }), ball(P, [0, 5, 0], 0.65, { color: '#ff8aa0', skin: 0 }),
  ];
};
/** El martillo y, bajo el brazo, una cabecita de mármol. */
function busto(S, sway = 0) {
  const F = enMano(S, 0, [0, 0, 0], { lean: 0.3 + 0.1 * sway });
  const G = enMano(S, 1, [1.6, 4.6, 0], { yaw: -0.3 });
  const marmol = { color: '#fbf8f2', skin: 0.5, g: 'marmol', k: 1.2 };
  return [
    roll(F, [0, -4, 0], [0, 7, 0], 0.7, 0.7, { color: '#a8703a', skin: 0.4 }), block(F, [0, 8, 0], [3.2, 1.6, 1.6], 0.4, { color: '#8a94a4', skin: 0, shine: 0.7 }),
    ball(G, [0, 3.6, 0], [3.6, 4.2, 3.4], marmol), ball(G, [3.4, 3.2, 0], [0.9, 1.1, 0.8], marmol), roll(G, [0, 1, 0], [0, -2.4, 0], 1.8, 2.2, marmol), block(G, [0, -4, 0], [3.4, 1.2, 3.4], 0.4, { color: '#d0c6b8', skin: 0.3 }), ball(G, [-0.6, 6.8, 0], [3.6, 2.2, 3.6], { ...marmol, bump: (x, y, z) => 0.3 * Math.sin(x * 3) * Math.sin(z * 3) }),
    ...[1, -1].map((z) => ball(G, [3.1, 4.8, z * 1.3], 0.42, { color: '#8a7f92', skin: 0 })),
  ];
}
/** El micrófono de radio, antiguo, y los papeles del libreto. */
function microfono(S, sway = 0) {
  const F = enMano(S, 0, [0.4, 0.4, 0], { lean: 0.1 + 0.04 * sway });
  const G = enMano(S, 1, [0.6, 1, 0], { lean: -0.2 });
  return [
    roll(F, [0, -3, 0], [0, 3, 0], 0.9, 0.9, { color: NEGRO, skin: 0 }), ball(F, [0, 6.6, 0], [2.6, 3.8, 2.4], { color: PLATA, skin: 0, shine: 0.9 }), ...[-1.4, 0, 1.4].map((y) => ring(F, [0, 6.6 + y, 0], [2.55 - Math.abs(y) * 0.12, 2.35 - Math.abs(y) * 0.12], 0.3, { color: '#5a6078', skin: 0 })), ring(F, [0, 3.2, 0], [1.5, 1.5], 0.5, { color: ORO, skin: 0 }),
    ...[0, 1].map((k) => block(joint(G, [k * 0.5, k * 0.8, k], { roll: 0.12 * k }), [0, 0, 0], [0.2, 4.6, 3.2], 0.15, { color: k ? '#e8e0d0' : BLANCO, skin: 0 })),
  ];
}
/** La cámara de fuelle, colgada del cuello y en las manos. */
function camara(S) {
  const F = joint(S.chest, [11.4, 9, 0]);
  return [
    block(F, [0, 0, 0], [1.6, 3.4, 4.4], 0.6, { color: '#a8623a', skin: 0.3 }), roll(F, [1.6, 0, 0], [4.4, 0, 0], 2.5, 2.1, { color: (x) => (Math.sin(x * 5) > 0 ? rgb('#3a2f40') : rgb('#6a5a70')), skin: 0.2 }), ball(F, [4.8, 0, 0], [0.9, 2, 2], { color: ORO, skin: 0, shine: 0.8 }), ball(F, [5.5, 0, 0], [0.6, 1.3, 1.3], { color: '#4a7ab0', skin: 0, shine: 1 }),
    block(F, [-0.4, 4.6, 0], [1, 1.2, 1.4], 0.3, { color: NEGRO, skin: 0 }), ball(F, [0, 4.4, 3.4], [0.7, 0.8, 0.7], { color: ROJO, skin: 0 }), ...[1, -1].map((z) => roll(S.chest, [10.4, 11.6, z * 4], [2.4, 15.4, z * 3.4], 0.5, 0.5, { color: '#5a3424', skin: 0.2 })),
  ];
}
/** El taco al hombro y una bola en la otra mano. */
function taco(S) {
  const F = joint(S.chest, [3.4, 12, 8], { lean: -0.72 });
  const G = enMano(S, 1, [0.6, 1.8, 0]);
  return [
    roll(F, [0, -14, 0], [0, 0, 0], 1, 0.85, { color: '#5a2418', skin: 0.1, shine: 0.6 }), roll(F, [0, 0, 0], [0, 20, 0], 0.85, 0.55, { color: '#f0c890', skin: 0.1, shine: 0.5 }), roll(F, [0, 20, 0], [0, 21.4, 0], 0.55, 0.55, { color: '#3f8fc0', skin: 0 }), ring(F, [0, 0, 0], [0.9, 0.9], 0.4, { color: ORO, skin: 0 }),
    ball(G, [0, 0, 0], 2.5, { color: '#ffd23f', skin: 0, shine: 1 }), ball(G, [1.5, 0.8, 1.1], 1.15, { color: BLANCO, skin: 0, shine: 1 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

const brillos = (base) => (x, y, z) => { const a = Math.atan2(z, x) * 6; return Math.hypot((((a % 1.5) + 1.5) % 1.5) - 0.75, ((((y + 20) % 2.8) + 2.8) % 2.8) - 1.4) < 0.4 ? rgb('#ffe14d') : rgb(base); };
/** El de la murga: levita con lentejuelas, galera y guantes blancos. */
export const MURGUERO = {
  k: 1, skin: '#c98a62', cheeks: 1.4,
  hair: { style: 'corto', color: '#2a1e22' }, brows: { color: '#2a1e22', r: 0.7, y: 3.7 }, nose: { r: 1.5 },
  hat: { style: 'ala', color: '#8a3fb0' }, body: { wide: 1.04 }, gloves: BLANCO,
  top: { kind: 'campera', color: '#8a3fb0', sleeve: 'larga', long: 4.4, trim: '#ffe14d', cuff: '#ffe14d', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.2 ? rgb(BLANCO) : brillos('#8a3fb0')(x, y, z)), sleevePaint: (x, y) => (Math.sin(y * 1.6) > 0.7 ? rgb('#ffe14d') : rgb('#8a3fb0')) },
  bottom: { kind: 'largo', color: '#2fa89a' }, shoes: { kind: 'zapatilla', color: BLANCO, sole: '#e8372f', accent: '#ffe14d' },
};
/** La escritora: anteojos, bufanda larga y un lápiz de más en el pelo. */
const ESCRITORA = {
  k: 0.98, skin: '#f0c4a4', cheeks: 1.2,
  hair: { style: 'rodete', color: '#6a3a24' }, brows: { color: '#6a3a24', r: 0.55, y: 3.9 }, lashes: true, glasses: { color: '#c8307a' }, nose: { r: 1.3 }, body: { bust: 0.6, wide: 1 },
  top: { kind: 'campera', color: '#3f6a8a', sleeve: 'larga', long: 3.6, trim: '#2f4f6a', cuff: '#2f4f6a' }, bottom: { kind: 'largo', color: '#8a5a7a' }, shoes: { kind: 'zapato', color: '#7a3a24', sole: '#3a2018' },
  details: (S) => [ring(joint(S.chest, [0.4, 14, 0], { lean: 0.2 }), [0, 0, 0], [2.9, 3.1], 1.2, { color: '#ffb02e', skin: 0.6 }), roll(S.chest, [4.6, 12.6, 1.6], [6, 3, 2.4], 1.2, 1.3, { color: (x, y) => (Math.sin(y * 2.2) > 0 ? rgb('#ffb02e') : rgb('#fff0c8')), skin: 0.6 }), roll(S.head, [-4.4, 8.6, -4], [-6.4, 11.6, 4], 0.5, 0.5, { color: '#4fae6a', skin: 0 })],
};
/** La escultora: pañuelo, delantal con polvo de mármol y mangas arremangadas. */
const ESCULTORA = {
  k: 1.02, skin: '#8a5638', cheeks: 1,
  hair: { style: 'rulos', color: '#241a1c', r: 1.5, count: 90 }, brows: { color: '#241a1c', r: 0.65, y: 3.7 }, lashes: true, nose: { r: 1.4 },
  hat: { style: 'vincha', color: '#ff7a3c' }, body: { bust: 0.7, wide: 1.06 },
  top: { kind: 'remera', color: '#e8d8c0', sleeve: 'corta', long: 1.4, trim: '#c8a878', cuff: '#ffd84f', paint: (x, y, z) => (x > -1 && Math.abs(z) < 5 && y < 11 ? rgb(Math.sin(x * 9 + y * 5) * Math.sin(z * 7) > 0.75 ? BLANCO : '#a8845a') : rgb('#ffd84f')), sleevePaint: () => rgb('#ffd84f') },
  bottom: { kind: 'largo', color: '#3a5a7a' }, shoes: { kind: 'zapato', color: '#8a5a34', sole: '#4a2f20' },
};
/** El locutor: jopo, moño y saco cruzado. */
const LOCUTOR = {
  k: 1.02, skin: '#f0b48a', cheeks: 1.5,
  hair: { style: 'corto', color: '#24181c' }, brows: { color: '#24181c', r: 0.75, y: 3.9 }, mustache: { color: '#24181c', w: 3, r: 0.6 }, nose: { r: 1.5 }, body: { wide: 1.05, belly: 0.9 },
  top: { kind: 'campera', color: '#a8342f', sleeve: 'larga', long: 2.6, trim: '#7a2420', cuff: '#7a2420', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1 + 0.2 * Math.max(0, y - 5) ? rgb('#fff6e4') : rgb('#a8342f')), sleevePaint: () => rgb('#a8342f') },
  bottom: { kind: 'largo', color: '#f0e0c0' }, shoes: { kind: 'zapato', color: '#5a2f1a', sole: '#2f1a10' },
  details: (S) => [ball(S.over(12.6, 0, 0.6), [0, 0, 0], [0.9, 1.1, 1.1], { color: '#2f62b8' }), ...[1, -1].map((s) => ball(S.over(12.6, s * 1.9, 0.5), [0, 0, 0], [0.7, 1.4, 1.5], { color: '#2f62b8' }))],
};
/** El de las fotos: boina y chaleco lleno de bolsillos. */
const FOTOGRAFO = {
  k: 0.99, skin: '#e2a67c', cheeks: 1.3,
  hair: { style: 'corto', color: '#c8702a' }, brows: { color: '#a85a1e', r: 0.65, y: 3.8 }, nose: { r: 1.5 }, hat: { style: 'boina', color: '#2f8a62' }, body: { wide: 1.03 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.8, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.2 ? rgb(BLANCO) : y < 6 && y > 2 && Math.abs(Math.abs(z) - 3.6) < 1.7 && x > 0 ? rgb('#8a7a3a') : rgb('#b8a45a')), sleevePaint: () => rgb('#8ac0e8') },
  bottom: { kind: 'largo', color: '#6a4a8a' }, shoes: { kind: 'zapatilla', color: '#ffcf2e', sole: '#ffffff' },
};
/** La de los billares: chaleco verde de paño, camisa a rayas y tiradores. */
const BILLARISTA = {
  k: 1, skin: '#c98a62', cheeks: 1.1,
  hair: { style: 'melena', color: '#e8e4ea' }, brows: { color: '#a8a4ac', r: 0.55, y: 3.8 }, lashes: true, lips: '#c8504a', nose: { r: 1.4 }, body: { bust: 0.8, wide: 1.04 },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.6, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1 + 0.14 * Math.max(0, y - 6) ? rgb(BLANCO) : rgb('#2f8a5a')), sleevePaint: (x, y) => mixColor(rgb(BLANCO), rgb('#3f8fc0'), Math.sin(y * 2.6) > 0.5 ? 0.8 : 0) },
  bottom: { kind: 'largo', color: '#2f3050' }, shoes: { kind: 'zapato', color: '#d8432f', sole: '#5a1f18' },
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.5, -1, Math.sign(z) * 0.7] });
const dos = (a, b, face, lean = 0) => (p, dy = 0) => ({ ...p, arms: [mano(a[0], a[1] + dy, a[2]), mano(b[0], b[1] + dy, b[2])], grips: [true, true], face, head: { ...p.head, lean } });

export const BOEDO = {
  murguero: anda(MURGUERO, 22, [66, 70], 25, (p, dy = 0) => ({ ...p, arms: [mano(13, 9.4 + dy * 1.4, 9), mano(12, 9.6, -7.4)], grips: [true, false], face: { mouth: 'abierta', browUp: 0.5 }, head: { ...p.head, lean: -0.08 } }), (S, f) => bombo(S, mece(f))),
  escritora: anda(ESCRITORA, 19, [56, 68], 24, dos([11.4, 7.4, 3.6], [10.6, 5.4, -4], { mouth: 'sonrisa', browUp: 0.3 }, 0.12), (S, f) => cuaderno(S, mece(f))),
  escultora: anda(ESCULTORA, 21, [60, 68], 25, dos([10, 5.4, 7.4], [9.6, 4.4, -7], { mouth: 'sonrisa', brows: 0.2 }), (S, f) => busto(S, mece(f))),
  locutor: anda(LOCUTOR, 20, [56, 68], 23, dos([9.4, 9.6, 4.6], [10.4, 4.4, -6], { mouth: 'abierta', browUp: 0.6 }, -0.06), (S, f) => microfono(S, mece(f))),
  fotografo: anda(FOTOGRAFO, 20, [58, 66], 24, dos([10.6, 6.4, 5], [10.6, 6.4, -5], { mouth: 'sonrisa', browUp: 0.4 }), (S) => camara(S)),
  billarista: anda(BILLARISTA, 21, [74, 78], 38, dos([7, 8.4, 8.4], [10, 5.4, -6.4], { mouth: 'sonrisa', brows: 0.3 }), (S) => taco(S)),
};
Object.values(BOEDO).forEach(conParado);
