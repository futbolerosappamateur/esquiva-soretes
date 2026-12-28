// Quien juega a la guerra de espuma, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs), y el
// director de la murga, que llama por teléfono.
import { YO } from '../bochas/figuras.mjs';
import { bombo, MURGUERO } from '../gente/boedo.mjs';
import { add, ball, caminar, drum, FLOOR, joint, muneco, PARADO, rgb, roll } from '../gente/muneco.mjs';
import { palma } from '../gente/cosas.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const K = 0.9;
const PIBE = {
  ...YO, k: (YO.k ?? 1) * K,
  hat: null,
  top: { kind: 'campera', color: '#8a3fb0', sleeve: 'larga', long: 3.4, trim: '#ffe14d', cuff: '#ffe14d', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.3 ? rgb('#ffffff') : rgb('#8a3fb0')), sleevePaint: (x, y) => (Math.sin(y * 1.6) > 0.7 ? rgb('#ffe14d') : rgb('#8a3fb0')) },
  bottom: { kind: 'largo', color: '#2fa89a' }, shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#e8372f', accent: '#ffe14d' },
};
/** El pomo de espuma, apuntando para arriba. */
const pomo = (S, tira = false) => {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0.4, 0, 0]) }, [0, 0, 0], { lean: -0.04 });
  return [
    drum(F, [0, 1, 0], [2.5, 2.5], 4.6, 0.8, { color: (x, y) => (Math.abs(y - 1) < 1.2 ? rgb('#ffe14d') : rgb('#2f8ac0')), skin: 0.1, shine: 0.8 }), drum(F, [0, 6.4, 0], [1.4, 1.4], 1, 0.4, { color: '#ffffff', skin: 0 }), roll(F, [0, 7.4, 0], [0, 9.4, 0], 0.8, 0.6, { color: '#e8372f', skin: 0 }),
    ...(tira ? [ball(F, [0, 11.4, 0], 2.2, { color: '#ffffff', skin: 0.8 }), ball(F, [0.8, 14, 0.6], 1.5, { color: '#ffffff', skin: 0.8 })] : [ball(F, [0, 10, 0], 1, { color: '#ffffff', skin: 0.8 })]),
  ];
};
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const apunta = (p, y = 0) => con(p, { arms: [mano(13, 15.6 + y, 4), mano(11.6, 12.4 + y, -4)], grips: [true, false], head: { yaw: 0.7, lean: -0.24 }, face: { mouth: 'sonrisa', brows: 0.4 } });
export const CUADRO = { w: 50, h: 64, cx: 24, suelo: 60 };
const { win0, win1 } = cuadros();
const yo = (p, cosas = (S) => pomo(S)) => () => muneco(PIBE, p, cosas);
export const YO_ESPUMA = {
  base0: yo(apunta(PARADO)), base1: yo(con(apunta(PARADO), { hip: { y: -0.7 }, soft: 0.95 })), tira: yo(apunta(PARADO, -1.4), (S) => pomo(S, true)),
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`paso${i}`, yo(apunta(caminar(i / 4, { distance: 28, lift: 3.6 })))])),
  uy: yo(con(PARADO, { chest: { lean: -0.16 }, head: { yaw: 0.75, lean: 0.2 }, arms: [mano(6, 16, 9), mano(5, 17, -9)], grips: [true, false], face: { mouth: 'grito', browUp: 0.9 } })),
  triste: yo(con(PARADO, { chest: { lean: 0.14 }, head: { yaw: 0.8, lean: 0.34 }, face: { mouth: 'triste', brows: -0.7 } }), null),
  gana0: yo(win0, null), gana1: yo(win1, null),
};
/** Para el teléfono: el director, a los gritos, con el bombo puesto. */
export const RETRATO = () => muneco({ ...MURGUERO, k: 0.94 }, con(PARADO, { arms: [mano(12.4, 12, 9), mano(12, 9.6, -7.4)], grips: [true, false], head: { yaw: 0.7, lean: -0.1 }, face: { mouth: 'grito', browUp: 0.7 } }), (S) => bombo(S, 0.6));
