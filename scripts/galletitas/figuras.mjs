// Quien trabaja en la fábrica de galletitas, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs):
// cofia, delantal y guantes de horno.
import { YO } from '../bochas/figuras.mjs';
import { palma } from '../gente/cosas.mjs';
import { add, drum, FLOOR, joint, muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { con, CORRE, correr, cuadros } from '../gente/poses.mjs';

const LOOK = {
  ...YO,
  hat: { style: 'pintor', color: '#ffffff' },
  gloves: '#ff8a3a',
  top: { kind: 'remera', color: '#2f9ac8', sleeve: 'corta', long: 1.6, trim: '#ffffff', cuff: '#ffffff', paint: (x, y, z) => (x > 0 && Math.abs(z) < 4.6 && y < 9 ? (Math.hypot(y - 5, z) < 1.8 ? rgb('#c8843a') : rgb('#fff4dc')) : rgb('#2f9ac8')), sleevePaint: () => rgb('#2f9ac8') },
  bottom: { kind: 'largo', color: '#4a5a8a' },
};
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [-0.4, -1, Math.sign(z) * 0.8] });
const base = con(PARADO, { head: { yaw: 0.7 }, arms: [mano(9, 7, 5), mano(9, 7, -5)], grips: [false, false], face: { mouth: 'sonrisa', browUp: 0.3 } });
const agarra = con(base, { chest: { lean: 0.12 }, arms: [mano(11.4, 11, 4.4), mano(11.4, 11, -4.4)], face: { mouth: 'recta', brows: 0.3 } });
const pasa = con(base, { chest: { lean: -0.08 }, head: { yaw: 0.7, lean: -0.26 }, arms: [mano(7, 22, 6), mano(7, 22, -6)], face: { mouth: 'abierta', browUp: 0.6 } });
const espanta = con(base, { chest: { lean: 0.06 }, head: { yaw: 0.6, lean: -0.2 }, arms: [mano(8, 20, 10), mano(8, 21, -9)], face: { mouth: 'grito', brows: 0.8 } });
const uy = con(base, { head: { lean: 0.05 }, arms: [{ hand: [3, 16, 8], pole: [0, -0.4, 1] }, { hand: [3, 16, -8], pole: [0, -0.4, -1] }], face: { mouth: 'grito', browUp: 0.9 } });
const triste = con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });
/** Por la escalera, de costado: una mano y un pie por vez. */
const trepa = (s) => con(PARADO, {
  hip: { yaw: 0.2, lean: 0.06, high: 18 }, head: { yaw: 0.6, lean: -0.16 },
  feet: [{ x: 4, y: s ? 7 : 1.4, z: 2.4, pitch: 0.1, yaw: 0.1, weight: 0 }, { x: 4, y: s ? 1.4 : 7, z: -2.4, pitch: 0.1, yaw: 0.1, weight: 0 }],
  arms: [mano(9, s ? 13 : 20, 4.6), mano(9, s ? 20 : 13, -4.6)], grips: [true, true], face: { mouth: 'recta', brows: 0.3 },
});
const { win0, win1 } = cuadros();

export const CUADRO = { w: 66, h: 72, cx: 32, suelo: 67 };
const hace = (p) => () => muneco(LOOK, p, null);
export const PIBE = {
  ...Object.fromEntries(Array.from({ length: CORRE }, (_, i) => [`corre${i}`, hace(con(correr(i, { lean: 0.16 }), { face: { mouth: 'recta', brows: 0.3 } }))])),
  ...Object.fromEntries(Object.entries({ base, agarra, pasa, espanta, uy, triste, trepa0: trepa(0), trepa1: trepa(1), gana0: win0, gana1: win1 }).map(([n, p]) => [n, hace(p)])),
};

/** Con una pila de latas que casi no se ve por dónde va. */
export const RETRATO = () => {
  const P = con(base, { chest: { lean: -0.08 }, arms: [mano(9.4, 5.6, 5.4), mano(9.4, 5.6, -5.4)], face: { mouth: 'abierta', browUp: 0.6 } });
  return muneco(LOOK, P, (S) => {
    const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [1.6, 0, -5]) }, [0, 0, 0], {});
    return ['#d8432f', '#3f8fc0', '#ffcf2e'].map((color, i) => drum(joint(F, [(i % 2) * 1.4, 2.4 + i * 7, 0], { yaw: i * 0.5 }), [0, 0, 0], [6.4, 6.4], 3.2, 0.6, { color: (x, y, z) => (Math.abs(y) > 2.5 ? rgb('#e8ecf2') : x > 0 && Math.hypot(y, z + 1) < 2.3 ? (Math.sin(y * 3 + 1) * Math.sin(z * 3) > 0.5 ? rgb('#5a3018') : rgb('#f0c078')) : rgb(color)), skin: 0.1, shine: 0.7 }));
  });
};
