// Quienes bailan en la milonga a oscuras, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs):
// los maestros, el bandoneonista y quien aprende, que practica con una escoba.
import { YO } from '../bochas/figuras.mjs';
import { escoba } from '../gente/cosas.mjs';
import { BANDONEONISTA, bandoneon, MILONGUERA } from '../gente/cristobal.mjs';
import { at, ball, boneFrame, caminar, muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { MILONGUERO } from '../gente/patricios.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const K = 0.76;
const chico = (look) => ({ ...look, k: (look.k ?? 1) * K });
const PIBE = chico({
  ...YO,
  hat: null,
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1.2, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 1.2 + 0.14 * Math.max(0, y - 6) ? rgb('#ffffff') : rgb('#2fa866')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#3a3a5a' },
  shoes: { kind: 'zapato', color: '#e8443a', sole: '#ffffff' },
});
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.4, -1, Math.sign(z) * 0.8] });

/** La escoba patas para arriba: las pajas son el peinado. */
const compa = (S, x = 14.4) => {
  const [pie, pelo] = [at(S.chest, x + 1, -15, 0), at(S.chest, x, 21, 0)];
  const F = boneFrame(pelo, pie, [1, 0, 0], S.k);
  return [
    ...escoba(pie, pelo, { straw: '#f0c45a', band: '#e8443a' }),
    // Mira a quien baila: los ojos y el moño.
    ...[1, -1].flatMap((s) => [ball(F, [s * 1.5, 3.4, 2.1], [0.95, 1.05, 0.7], { color: '#ffffff', skin: 0, shine: 0.6 }), ball(F, [s * 1.5 - 0.2, 3.6, 2.7], 0.5, { color: '#24202c', skin: 0 })]),
  ];
};
const conEscoba = (p, over = {}) => con(p, { arms: [mano(12.4, 9, 2.4), mano(12.4, 3.6, -2.4)], grips: [true, true], face: { mouth: 'sonrisa', browUp: 0.3 }, ...over });
const paso = (i, over) => conEscoba(caminar(i / 4, { distance: 26, lift: 3.4 }), over);
const quieto = conEscoba(PARADO, { head: { yaw: 0.75 } });
const { win0, win1 } = cuadros();

export const CUADRO = { w: 56, h: 62, cx: 24, suelo: 58 };
const yo = (p, cosas = (S) => compa(S)) => () => muneco(PIBE, p, cosas);
export const YO_BAILA = {
  base0: yo(quieto), base1: yo(con(quieto, { hip: { y: -0.7 }, chest: { roll: 0.05 }, soft: 0.95 })),
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`paso${i}`, yo(paso(i))])),
  // Con un pie en alto: algo pisó.
  uy: yo(conEscoba(PARADO, { chest: { lean: -0.12 }, head: { yaw: 0.75, lean: 0.24 }, feet: [{ x: 5.4, y: 4.6, z: 2.6, yaw: 0.2, pitch: -0.3, weight: 0 }, PARADO.feet[1]], stuck: true, face: { mouth: 'grito', browUp: 0.9 } })),
  triste: yo(conEscoba(PARADO, { chest: { lean: 0.14 }, head: { yaw: 0.8, lean: 0.34 }, face: { mouth: 'triste', brows: -0.7 } })),
  gana0: yo(win0, null), gana1: yo(win1, null),
};

/** El abrazo: cada uno mira al otro; los dibuja por separado y la escena los junta. */
const abrazo = (p, el) => con(p, {
  chest: { lean: 0.04 }, head: { yaw: 0.62, lean: el ? 0.06 : -0.04 },
  arms: [mano(9.6, 9.6, 10), mano(11, el ? 5.6 : 10.4, -4.4)], grips: [false, false],
  face: { mouth: 'sonrisa', browUp: 0.3 },
});
const baila = (look, el) => ({
  base: () => muneco(chico(look), abrazo(PARADO, el), null),
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`paso${i}`, () => muneco(chico(look), abrazo(caminar(((el ? i : 3 - i) / 4 + (el ? 0 : 0.5)) % 1, { distance: 24, lift: 2.6 }), el), null)])),
});
export const EL = baila(MILONGUERO, true);
export const ELLA = baila({ ...MILONGUERA, top: { ...MILONGUERA.top, color: '#e8372f', paint: (x, y, z) => (y < -6.4 && Math.sin(Math.atan2(z, x) * 9) > 0.2 ? rgb('#ff8a7a') : rgb('#e8372f')), sleevePaint: () => rgb('#e8372f') }, shoes: { kind: 'zapato', color: '#ffd84f', sole: '#a8701a' } }, false);

/** El músico, que toca toda la noche. */
export const MUSICO = Object.fromEntries([-1, 0, 1].map((s, i) => [`musico${i}`, () => muneco(chico(BANDONEONISTA), con(PARADO, { hip: { yaw: 0.9 }, chest: { roll: 0.05 * s }, head: { yaw: 1.2, lean: 0.1 }, arms: [mano(7.4, 2.6, 7 + s), mano(7.4, 2.6, -7 - s)], grips: [true, true], face: { mouth: 'sonrisa', brows: 0.2 } }), (S) => bandoneon(S, s * 1.6))]));

/** Para el teléfono: bailando con la escoba, muy en serio. */
export const RETRATO = () => muneco({ ...PIBE, k: 1 }, paso(0, { chest: { lean: -0.05 }, head: { yaw: 0.7, lean: -0.08 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => compa(S));
