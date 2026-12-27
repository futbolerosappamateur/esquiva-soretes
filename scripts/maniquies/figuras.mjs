// Los de la galería del Once, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs): el pibe
// con su linterna y su bolsita, y los maniquíes de costura, con botones en lugar de ojos.
import { YO } from '../bochas/figuras.mjs';
import { palma } from '../gente/cosas.mjs';
import { add, ball, block, caminar, darker, drum, FLOOR, joint, lighter, muneco, PARADO, rgb, ring, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const LOOK = {
  ...YO,
  hat: { style: 'gorra', color: '#e8483a', visor: '#b8302a' },
  top: { kind: 'remera', color: '#ffd23f', sleeve: 'corta', long: 1.2, trim: '#2f5f96', cuff: '#2f5f96', paint: (x, y) => (Math.abs(y - 6.4) < 1.5 ? rgb('#2f5f96') : rgb('#ffd23f')), sleevePaint: () => rgb('#ffd23f') },
  bottom: { kind: 'corto', color: '#2f5f96', long: 0.9 },
  socks: { color: '#ffffff', tall: 3.6 },
  shoes: { kind: 'zapatilla', color: '#e8483a', sole: '#ffffff', accent: '#ffffff' },
};
/** La linterna adelante y la bolsita de los botones atrás. */
const lleva = (S) => {
  const F = joint({ ...FLOOR, s: S.k, o: palma(S.arms[0]) }, [0, 0, 0]);
  const B = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[1]), [0, -4, 0]) }, [0, 0, 0]);
  return [
    roll(F, [-2, 0, 0], [4, 0.4, 0], 1.3, 1.3, { color: '#3f4a66', skin: 0.2, shine: 0.4 }), roll(F, [4, 0.4, 0], [6.4, 0.6, 0], 1.7, 2.5, { color: '#e0ad45', skin: 0.1, shine: 0.6 }), ball(F, [7.6, 0.7, 0], [0.9, 2.2, 2.2], { color: '#fff6c0', skin: 0, glow: 0.6 }),
    ball(B, [0, -1, 0], [3.4, 3.8, 3], { color: '#8a5fc0', skin: 0.6 }), ring(joint(B, [0, 2.4, 0]), [0, 0, 0], [1.6, 1.6], 0.5, { color: '#ffd84f', skin: 0.2 }),
  ];
};
const camina = (i) => { const p = caminar(i / 4, { distance: 26, arms: 0.4, lean: 0.12, lift: 3 }); return con(p, { arms: [{ hand: [10, 5.4, 5], pole: [-0.6, -1, 0.6] }, p.arms[1]], grips: [true, true], head: { yaw: 0.6 }, face: { mouth: 'recta', brows: 0.3 } }); };
const base = con(PARADO, { arms: [{ hand: [10, 5.4, 5], pole: [-0.6, -1, 0.6] }, { hand: [2, 1, -6], pole: [-0.7, -1, -0.6] }], grips: [true, true], head: { yaw: 0.6 }, face: { mouth: 'sonrisa', browUp: 0.3 } });
const uy = con(PARADO, { arms: [{ hand: [3, 16, 8], pole: [0, -0.4, 1] }, { hand: [3, 16, -8], pole: [0, -0.4, -1] }], grips: [false, false], head: { yaw: 0.8 }, face: { mouth: 'grito', browUp: 0.9 } });
const triste = con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });
const { win0, win1 } = cuadros();

export const CUADRO = { w: 66, h: 70, cx: 30, suelo: 65 };
const pibe = (p, cosas = lleva) => () => muneco(LOOK, p, cosas);
export const PIBE = { base: pibe(base), ...Object.fromEntries([0, 1, 2, 3].map((i) => [`camina${i}`, pibe(camina(i))])), uy: pibe(uy, null), triste: pibe(triste, null), gana0: pibe(win0, null), gana1: pibe(win1, null) };

/** El color de la tela de cada uno. */
export const TELAS = ['#e8483a', '#3f8fe0', '#4fb06a', '#f2a22e'];
/** Un ojo de botón. */
const ojo = (H, z, susto) => [
  ball(H, [6.2, 1.2, z], [1, susto ? 2.5 : 1.9, susto ? 2.5 : 1.9], { color: susto ? '#ffffff' : '#24202c', skin: 0, shine: 0.7 }),
  ...(susto ? [ball(H, [7, 1.2, z], [0.5, 0.8, 0.8], { color: '#24202c', skin: 0 })] : [-0.6, 0.6].map((d) => ball(H, [7, 1.2 + d, z], [0.4, 0.34, 0.34], { color: '#fff3dc', skin: 0 }))),
];
/** Un maniquí de costura sobre ruedas. `cara`: enojo o susto; `vestido`: ya con el sacón y el sombrero. */
function maniqui(i, { lean = 0, cara = 'enojo', vestido = false, giro = 0 } = {}) {
  const susto = cara === 'susto';
  const color = susto ? '#8fb8ff' : TELAS[i];
  const claro = lighter(color, 0.5);
  const paint = (x, y, z) => (Math.abs(Math.abs(z) - 2.6 - 0.05 * y) < 0.28 || Math.abs(y - 1) < 0.28 ? rgb('#fff3dc') : i === 1 && !susto && Math.sin(y * 2) > 0.5 ? claro : i === 2 && !susto && Math.sin(z * 2.4) > 0.6 ? claro : i === 3 && !susto && Math.hypot(((y + 20) % 4) - 2, ((z + 20) % 4) - 2) < 0.9 ? claro : rgb(color));
  const B = joint(FLOOR, [0, 0, 0], { yaw: 0.62 });
  const T = joint(B, [0, 20, 0], { lean });
  const H = joint(T, [0.6, 24.6, 0], { lean: susto ? -0.16 : 0.06 });
  const madera = { color: '#b0703a', skin: 0.3, shine: 0.4 };
  const cuerpo = (c, r, o = {}) => ball(T, c, r, { color: paint, skin: 0.5, g: 'cuerpo', k: 3, ...o });
  return [
    // La base: tres patas con rueditas.
    ...[0, 1, 2].flatMap((k) => { const a = k * 2.094 + 0.5; const [x, z] = [7.4 * Math.cos(a), 7.4 * Math.sin(a)]; return [roll(B, [0, 5, 0], [x, 3.4, z], 1.2, 1, madera), ball(joint(B, [x, 1.8, z], { lean: giro + k }), [0, 0, 0], [1.8, 1.8, 1.1], { color: '#2b2f3c', skin: 0.2 })]; }),
    roll(B, [0, 4.6, 0], [0, 21, 0], 1.1, 1.1, madera), ball(B, [0, 5.4, 0], 2, madera),
    // El torso, con sus costuras.
    cuerpo([0, 1.4, 0], [5.4, 4.4, 6]), cuerpo([0, 7, 0], [4.2, 4, 4.6]), cuerpo([0.7, 12.4, 0], [5.6, 4.6, 6.4]), cuerpo([0, 15.4, 0], [4, 2.6, 6.8]),
    drum(T, [0, 18.8, 0], [2.1, 2.1], 1.5, 0.6, { color: '#f4e6d0', skin: 0.4 }),
    ...[1, -1].map((s) => ball(T, [0, 14.8, 7.6 * s], [1.9, 2.4, 1.2], madera)),
    // La cabeza de tela, con los ojos de botón y la boca cosida.
    ball(H, [0, 0, 0], [6.6, 7.4, 6.2], { color: '#f7ecdc', skin: 0.7 }),
    ...ojo(H, 2.5, susto), ...ojo(H, -2.5, susto),
    ...(susto ? [ball(H, [6.1, -3.8, 0], [0.6, 1.4, 1.2], { color: '#7a2a33', skin: 0 })] : [-1.8, -0.6, 0.6, 1.8].map((z) => roll(H, [6, -3.2 + 0.16 * z * z, z], [6, -4.6 + 0.16 * z * z, z], 0.3, 0.3, { color: '#7a2a33', skin: 0 }))),
    ...(susto || vestido ? [] : [1, -1].map((s) => roll(H, [6.4, 3.4, 1.1 * s], [5.9, 4.7, 4 * s], 0.55, 0.55, { color: '#24202c', skin: 0 }))),
    // El centímetro colgado o, ya vestido, el sombrero y la bufanda.
    ...(vestido
      ? [drum(H, [0, 5.4, 0], [9, 9], 0.7, 0.4, { color: '#3a2a4a', skin: 0.4 }), drum(H, [0, 8.6, 0], [5.6, 5.6], 2.8, 1, { color: '#3a2a4a', skin: 0.4 }), ring(H, [0, 6.6, 0], [5.7, 5.7], 0.8, { color: '#ffd84f', skin: 0.2 }),
        ring(T, [0, 17, 0], [3.4, 3.8], 1.7, { color: '#e8567a', skin: 0.8 }), block(T, [4.4, 12.4, 2], [0.8, 4.4, 1.6], 0.6, { color: '#e8567a', skin: 0.8 })]
      : [ring(T, [0, 17, 0], [3, 3.4], 0.6, { color: '#ffe14d', skin: 0.1 }), block(T, [6, 12.6, 2.4], [0.3, 3.6, 0.7], 0.2, { color: '#ffe14d', skin: 0.1 }), block(T, [5.8, 13.6, -2.4], [0.3, 2.6, 0.7], 0.2, { color: '#ffe14d', skin: 0.1 })]),
  ];
}
export const MANIQUIES = {
  ...Object.fromEntries(TELAS.flatMap((_, i) => [[`rueda${i}a`, () => maniqui(i, { lean: 0.1 })], [`rueda${i}b`, () => maniqui(i, { lean: 0.02, giro: 0.5 })], [`vestido${i}`, () => maniqui(i, { vestido: true })]])),
  susto0: () => maniqui(0, { cara: 'susto', lean: -0.12 }),
  susto1: () => maniqui(0, { cara: 'susto', lean: -0.02, giro: 0.5 }),
};
export const RETRATO = () => [
  ...maniqui(0, { lean: 0.08 }),
  ...[[20, 7, 8, 6.4, '#ffd23f'], [27, 4, 12, 3.8, '#3f8fe0']].flatMap(([x, y, z, r, color]) => [ball(FLOOR, [x, y, z], [r, r, 1.6], { color, skin: 0.1, shine: 0.7 }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ball(FLOOR, [x + a * r * 0.28, y + b * r * 0.28, z + 1.5], [r * 0.14, r * 0.14, 0.6], { color: darker(color, 0.6), skin: 0 }))]),
];
