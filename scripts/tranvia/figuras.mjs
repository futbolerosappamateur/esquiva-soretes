// Quien maneja el tranvía y los pasajeros, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs), y la
// del tranvía, que llama por teléfono.
import { YO } from '../bochas/figuras.mjs';
import { campana, FILATELISTA, FRUTERA, GATERO, RELOJERA, TRANVIARIA, VIOLINISTA } from '../gente/caballito.mjs';
import { palma } from '../gente/cosas.mjs';
import { add, ball, FLOOR, joint, muneco, PARADO, rgb, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const PIBE = {
  ...YO, k: (YO.k ?? 1) * 0.78, hat: { style: 'gorra', color: '#24386a' }, hair: { style: 'corto', color: '#6a3a24' },
  top: { kind: 'camisa', color: '#2f4a8a', sleeve: 'larga', long: 1.6, trim: '#ffcf4a', cuff: '#ffcf4a', paint: (x, y, z) => (x > 0 && Math.abs(Math.abs(z) - 1.8) < 0.7 && Math.abs((((y % 3) + 3) % 3) - 1.5) < 0.7 ? rgb('#ffd65a') : rgb('#2f4a8a')), sleevePaint: () => rgb('#2f4a8a') },
  bottom: { kind: 'largo', color: '#24386a' }, shoes: { kind: 'zapato', color: '#3a2a24', sole: '#24202c' },
};
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
/** La manivela, en la mano de adelante. */
const manivela = (S) => { const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[1]), [0, 0, 0]) }, [0, 0, 0]); return [ball(F, [0, 1.4, 0], 1.6, { color: '#e8432f', skin: 0, shine: 0.7 }), roll(F, [0, 0.4, 0], [0, -5, 0], 0.9, 0.9, { color: '#dfe5ee', skin: 0, shine: 0.9 })]; };
const maneja = (p, more = {}) => con(p, { arms: [mano(9, 12, 5), mano(12, 12.4, -3)], grips: [true, true], head: { yaw: 0.72 }, face: { mouth: 'sonrisa', brows: 0.2 }, ...more });
export const CUADRO = { w: 46, h: 60, cx: 20, suelo: 56 };
const { win0, win1 } = cuadros();
const yo = (p, cosas = manivela) => () => muneco(PIBE, p, cosas);
export const YO_TRANVIA = {
  base0: yo(maneja(PARADO)), base1: yo(maneja(PARADO, { hip: { y: -0.7 }, soft: 0.95 })), acelera: yo(maneja(PARADO, { chest: { lean: 0.2 }, arms: [mano(12, 11.6, 5), mano(15, 12, -3)], face: { mouth: 'sonrisa', brows: 0.5 } })),
  frena: yo(maneja(PARADO, { chest: { lean: -0.2 }, arms: [mano(7, 12, 5), mano(9, 13, -3)], face: { mouth: 'recta', brows: 0.7 } })), campana: yo(maneja(PARADO, { arms: [mano(6, 27, 6), mano(12, 12.4, -3)], face: { mouth: 'abierta', browUp: 0.6 } })),
  uy: yo(con(PARADO, { chest: { lean: -0.12 }, head: { yaw: 0.75, lean: 0.16 }, arms: [mano(3, 23, 6.4), mano(3, 23, -6.4)], face: { mouth: 'grito', browUp: 0.8 } }), null), triste: yo(con(PARADO, { chest: { lean: 0.14 }, head: { yaw: 0.8, lean: 0.34 }, face: { mouth: 'triste', brows: -0.7 } }), null),
  gana0: yo(win0, null), gana1: yo(win1, null),
};

// ---------------------------------------------------------------- los pasajeros

const chico = (q) => ({ ...q, k: (q.k ?? 1) * 0.78 });
const ELENCO = [FILATELISTA, FRUTERA, RELOJERA, VIOLINISTA, GATERO, { ...TRANVIARIA, hat: { style: 'vincha', color: '#4fae6a' }, top: { kind: 'remera', color: '#ff9ac0', sleeve: 'corta', long: 1.4, trim: '#ffffff', cuff: '#ffffff', sleevePaint: () => rgb('#ff9ac0') }, bottom: { kind: 'largo', color: '#4a8a5a' } }].map(chico);
export const PASAJERO = { w: 44, h: 62, cx: 21, suelo: 58 };
export const CABEZA = { w: 28, h: 28, cx: 12, suelo: 44 };
const mira = (p, more) => con(p, { head: { yaw: 0.3 }, face: { mouth: 'sonrisa', browUp: 0.3 }, ...more });
export const PASAJEROS = Object.fromEntries(ELENCO.flatMap((q, i) => [
  [`p${i}a`, () => muneco(q, mira(PARADO), null)], [`p${i}b`, () => muneco(q, mira(PARADO, { arms: [mano(-5, 26, 10), mano(2, 8, -7)], face: { mouth: 'abierta', browUp: 0.6 } }), null)],
]));
export const CABEZAS = Object.fromEntries(ELENCO.flatMap((q, i) => [[`c${i}a`, () => muneco(q, mira(PARADO), null)], [`c${i}b`, () => muneco(q, mira(PARADO, { face: { mouth: 'grito', browUp: 0.9 } }), null)]]));
/** Para el teléfono: la del tranvía, a los campanazos. */
export const RETRATO = () => muneco({ ...TRANVIARIA, k: 0.96 }, con(PARADO, { arms: [mano(13, 11.5, 6.4), mano(9, 3, -6.4)], grips: [true, true], head: { yaw: 0.7 }, face: { mouth: 'abierta', browUp: 0.6 } }), (S) => campana(S, 0.7));
